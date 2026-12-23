/* Server-side Automatic Audio-to-Video Pipeline (Gemini + FFmpeg)
 * Turns a single uploaded Hindi MP3/WAV into a complete 1080x1920 9:16 2D Indian cartoon MP4.
 *
 * Designed for Render Free constraints:
 *   - Uses disk-based temp files (never holds full video/audio buffers in RAM).
 *   - Encodes one scene clip at a time (low memory) and concatenates via stream copy (-c copy).
 *   - Muxes original uploaded audio with optional low-volume horror ambience (-c:v copy).
 *   - Validates every step with ffprobe and fails loudly if any real AI/render step fails.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import {
  checkRsvgAvailable,
  inferLocationType,
  inferCharacterArchetype,
  renderLocalCartoonSceneAssets
} from "./cartoon-renderer.js";

export { checkRsvgAvailable, renderLocalCartoonSceneAssets };

export function isQuotaOrBillingError(err) {
  const status = Number(err?.httpStatus) || 0;
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    status === 402 ||
    status === 403 ||
    status === 429 ||
    msg.includes("quota") ||
    msg.includes("limit: 0") ||
    msg.includes("billing") ||
    msg.includes("payment required") ||
    msg.includes("resource_exhausted")
  );
}

export const INDIAN_STYLE_LOCK =
  "2D Indian cartoon illustration style matching professional Indian animated horror storytelling videos, crisp dark ink outlines, clean flat cel-shaded colors, rich atmospheric evening/night lighting, expressive Indian faces and traditional clothing, cohesive palette, zero text, zero subtitles, zero watermark, zero logo";

const VALID_CAMERAS = new Set(["static", "zoomIn", "zoomOut", "panLeft", "panRight", "dramaticPush", "shake"]);
const VALID_MOODS = new Set(["neutral", "nightBlue", "warmLamp", "crimson", "storm", "sepia"]);
const VALID_EFFECTS = new Set(["none", "fog", "rain", "flicker", "lightning", "dust"]);
const VALID_TRANSITIONS = new Set(["fade", "dip", "cut"]);
const VALID_PROPS = new Set([
  "prop_door_closed", "prop_door_ajar", "prop_window", "prop_charpai", "prop_table",
  "prop_chair", "prop_almirah", "prop_chai", "prop_thali", "prop_samosa",
  "prop_matka", "prop_utensils", "prop_kadhai", "prop_lantern", "prop_diya",
  "prop_clock", "prop_bulb"
]);

export function runProcess(cmd, args, { cwd, timeoutMs = 180_000 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd,
      stdio: ["ignore", "pipe", "pipe"]
    });
    let stdout = "";
    let stderr = "";
    let killed = false;
    const timer = timeoutMs
      ? setTimeout(() => {
          killed = true;
          child.kill("SIGKILL");
        }, timeoutMs)
      : null;

    child.stdout.on("data", (chunk) => {
      if (stdout.length < 128_000) stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk) => {
      if (stderr.length < 128_000) stderr += chunk.toString("utf8");
    });
    child.on("error", (err) => {
      if (timer) clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      if (timer) clearTimeout(timer);
      if (killed) {
        reject(new Error(`${cmd} timed out after ${Math.round(timeoutMs / 1000)}s.`));
        return;
      }
      if (code !== 0) {
        const tail = stderr.trim().split("\n").slice(-8).join(" | ");
        reject(new Error(`${cmd} exited with code ${code}: ${tail || stdout.trim() || "Unknown error"}`));
        return;
      }
      resolve({ stdout, stderr });
    });
  });
}

export async function checkSystemCapabilities() {
  const caps = {
    ffmpegAvailable: false,
    ffprobeAvailable: false,
    rsvgAvailable: false,
    devanagariFontAvailable: false,
    ffmpegVersion: ""
  };
  try {
    const { stdout } = await runProcess("ffmpeg", ["-version"], { timeoutMs: 5000 });
    caps.ffmpegAvailable = true;
    caps.ffmpegVersion = (stdout.split("\n")[0] || "").trim().slice(0, 80);
  } catch (_err) {
    caps.ffmpegAvailable = false;
  }
  try {
    await runProcess("ffprobe", ["-version"], { timeoutMs: 5000 });
    caps.ffprobeAvailable = true;
  } catch (_err) {
    caps.ffprobeAvailable = false;
  }
  caps.rsvgAvailable = await checkRsvgAvailable().catch(() => false);
  try {
    const { stdout } = await runProcess("fc-list", [":lang=hi", "family"], { timeoutMs: 5000 });
    caps.devanagariFontAvailable = stdout.trim().length > 0;
  } catch (_err) {
    caps.devanagariFontAvailable = false;
  }
  return caps;
}

export async function probeMedia(filePath) {
  const { stdout } = await runProcess(
    "ffprobe",
    [
      "-v", "error",
      "-print_format", "json",
      "-show_format",
      "-show_streams",
      filePath
    ],
    { timeoutMs: 20_000 }
  );
  const info = JSON.parse(stdout || "{}");
  const streams = Array.isArray(info.streams) ? info.streams : [];
  const videoStream = streams.find((s) => s.codec_type === "video") || null;
  const audioStream = streams.find((s) => s.codec_type === "audio") || null;
  const durationSec = Number(info?.format?.duration) || Number(audioStream?.duration) || Number(videoStream?.duration) || 0;
  return {
    durationSec: Math.round(durationSec * 1000) / 1000,
    sizeBytes: Number(info?.format?.size) || 0,
    formatName: info?.format?.format_name || "",
    hasVideo: Boolean(videoStream),
    hasAudio: Boolean(audioStream),
    width: Number(videoStream?.width) || 0,
    height: Number(videoStream?.height) || 0,
    videoCodec: videoStream?.codec_name || "",
    audioCodec: audioStream?.codec_name || "",
    sampleRate: Number(audioStream?.sample_rate) || 0,
    channels: Number(audioStream?.channels) || 0
  };
}

function geminiEndpoint(model) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
}

function parseJsonLoose(rawText) {
  const clean = String(rawText || "").trim();
  if (!clean) throw new Error("Gemini returned an empty response.");
  try {
    return JSON.parse(clean);
  } catch (_err) {
    const stripped = clean.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    try {
      return JSON.parse(stripped);
    } catch (_err2) {
      const start = stripped.indexOf("{");
      const end = stripped.lastIndexOf("}");
      if (start !== -1 && end > start) {
        return JSON.parse(stripped.slice(start, end + 1));
      }
      throw new Error("Gemini returned non-JSON storyboard output.");
    }
  }
}

async function fetchWithRetry(url, options, { retries = 2, baseDelayMs = 1500, timeoutMs = 120_000 } = {}) {
  let lastErr = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      if ((res.status === 429 || res.status === 500 || res.status === 503 || res.status === 504) && attempt < retries) {
        const wait = baseDelayMs * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, wait));
        continue;
      }
      return res;
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      if (attempt < retries) {
        const wait = baseDelayMs * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, wait));
        continue;
      }
    }
  }
  throw lastErr || new Error("Network request to Gemini failed.");
}

/* Upload large audio (> 8 MB) via Gemini Files API so inline payload caps don't fail */
async function uploadAudioToGeminiFiles(filePath, mimeType, displayName, apiKey) {
  const stat = await fsp.stat(filePath);
  const startRes = await fetchWithRetry(
    "https://generativelanguage.googleapis.com/upload/v1beta/files",
    {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "X-Goog-Upload-Protocol": "resumable",
        "X-Goog-Upload-Command": "start",
        "X-Goog-Upload-Header-Content-Length": String(stat.size),
        "X-Goog-Upload-Header-Content-Type": mimeType,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ file: { display_name: displayName || "hindi-story.mp3" } })
    },
    { retries: 1, timeoutMs: 30_000 }
  );
  if (!startRes.ok) {
    const body = await startRes.text().catch(() => "");
    throw new Error(`Gemini Files upload init failed (HTTP ${startRes.status}): ${body.slice(0, 200)}`);
  }
  const uploadUrl = startRes.headers.get("x-goog-upload-url");
  if (!uploadUrl) {
    throw new Error("Gemini Files API did not return an upload URL.");
  }

  const fileBuf = await fsp.readFile(filePath);
  const uploadRes = await fetchWithRetry(
    uploadUrl,
    {
      method: "POST",
      headers: {
        "Content-Length": String(fileBuf.length),
        "X-Goog-Upload-Offset": "0",
        "X-Goog-Upload-Command": "upload, finalize"
      },
      body: fileBuf
    },
    { retries: 1, timeoutMs: 120_000 }
  );
  const meta = await uploadRes.json().catch(() => ({}));
  if (!uploadRes.ok || !meta?.file?.uri) {
    throw new Error(meta?.error?.message || `Gemini Files upload finalize failed (HTTP ${uploadRes.status}).`);
  }

  // Wait briefly if processing
  let fileObj = meta.file;
  const maxWaitMs = 45_000;
  const started = Date.now();
  while (fileObj.state === "PROCESSING" && Date.now() - started < maxWaitMs) {
    await new Promise((r) => setTimeout(r, 1500));
    const pollRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/${fileObj.name}`, {
      headers: { "x-goog-api-key": apiKey }
    });
    if (pollRes.ok) {
      const next = await pollRes.json().catch(() => null);
      if (next?.state) fileObj = next;
    }
  }
  if (fileObj.state === "FAILED") {
    throw new Error("Gemini could not process the uploaded audio file.");
  }
  return fileObj;
}

async function deleteGeminiFile(fileName, apiKey) {
  if (!fileName) return;
  try {
    await fetch(`https://generativelanguage.googleapis.com/v1beta/${fileName}`, {
      method: "DELETE",
      headers: { "x-goog-api-key": apiKey }
    });
  } catch (_err) {
    // non-fatal cleanup
  }
}

export function normalizeStoryTimestamps(rawStory, audioDurationSec, maxScenes = 16) {
  const dur = Math.max(1, Number(audioDurationSec) || 10);
  const story = rawStory && typeof rawStory === "object" ? { ...rawStory } : {};

  story.title = String(story.title || "Hindi Horror Story").trim().slice(0, 80);
  story.language = "hi";
  story.audioDurationSec = Math.round(dur * 1000) / 1000;
  story.musicMood = String(story.musicMood || "eerie_drone").trim().slice(0, 40);

  // Clean characters
  const rawChars = Array.isArray(story.characters) ? story.characters : [];
  story.characters = rawChars
    .filter((c) => c && String(c.name || "").trim())
    .slice(0, 8)
    .map((c) => {
      const normalized = {
        name: String(c.name).trim().slice(0, 40),
        role: String(c.role || "Character").trim().slice(0, 32),
        archetype: String(c.archetype || "").trim().slice(0, 30),
        visualPrompt: String(
          c.visualPrompt || `Indian 2D cartoon character named ${c.name}, consistent traditional outfit and facial features`
        ).trim().slice(0, 500),
        outfit: ["kurti", "kurta", "saree", "boy", "hooded"].includes(c.outfit) ? c.outfit : "kurti",
        skin: /^#[0-9a-f]{6}$/i.test(c.skin || "") ? c.skin : "#c98b5b",
        primary: /^#[0-9a-f]{6}$/i.test(c.primary || "") ? c.primary : "#2a6f6b",
        secondary: /^#[0-9a-f]{6}$/i.test(c.secondary || "") ? c.secondary : "#d9a23b",
        glasses: Boolean(c.glasses),
        bindi: Boolean(c.bindi),
        mustache: Boolean(c.mustache)
      };
      normalized.archetype = inferCharacterArchetype(normalized);
      return normalized;
    });

  // Clean transcript
  story.transcript = (Array.isArray(story.transcript) ? story.transcript : [])
    .filter((t) => t && String(t.text || "").trim())
    .map((t) => ({
      startSec: Math.max(0, Math.min(dur, Number(t.startSec) || 0)),
      endSec: Math.max(0, Math.min(dur, Number(t.endSec) || 0)),
      speaker: String(t.speaker || "Narrator").trim().slice(0, 40),
      type: t.type === "dialogue" ? "dialogue" : "narration",
      text: String(t.text).trim().slice(0, 400)
    }));

  // Clean & normalize scenes so timestamps ALWAYS span [0 .. dur] contiguously with zero gaps
  let rawScenes = (Array.isArray(story.scenes) ? story.scenes : []).filter((s) => s && typeof s === "object");
  if (!rawScenes.length) {
    throw new Error("Gemini returned zero scenes from the audio analysis.");
  }
  if (rawScenes.length > maxScenes) {
    rawScenes = rawScenes.slice(0, maxScenes);
  }

  // Compute raw durations and rescale proportionally to match exact audio duration
  const weights = rawScenes.map((s, idx) => {
    const start = Number(s.startSec);
    const end = Number(s.endSec);
    const d = Number(s.duration);
    if (Number.isFinite(end) && Number.isFinite(start) && end > start) return end - start;
    if (Number.isFinite(d) && d > 0) return d;
    return idx === rawScenes.length - 1 ? 4 : 5;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0) || rawScenes.length;

  const anglePool = [
    "wide establishing shot from low angle",
    "medium cinematic over-the-shoulder shot",
    "dramatic close-up framing with deep shadows",
    "side tracking perspective along pathway",
    "high-angle suspenseful framing looking down",
    "framed doorway perspective with foreground depth"
  ];
  const seenPrompts = new Set();
  let cursor = 0;

  story.scenes = rawScenes.map((s, idx) => {
    const rawDur = (weights[idx] / totalWeight) * dur;
    const isLast = idx === rawScenes.length - 1;
    const startSec = Math.round(cursor * 1000) / 1000;
    const endSec = isLast ? Math.round(dur * 1000) / 1000 : Math.round((cursor + rawDur) * 1000) / 1000;
    const duration = Math.max(0.5, Math.round((endSec - startSec) * 1000) / 1000);
    cursor = endSec;

    let bgPrompt = String(s.backgroundPrompt || "").trim().slice(0, 600);
    if (!bgPrompt) {
      bgPrompt = `Vertical 9:16 Indian storytelling scene matching: ${String(s.caption || s.title || "dramatic night village moment")}`;
    }
    const normKey = bgPrompt.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (seenPrompts.has(normKey)) {
      const variedAngle = anglePool[idx % anglePool.length];
      bgPrompt = `${bgPrompt}. Distinct scene variation: ${variedAngle}, different lighting composition and props placement.`;
    }
    seenPrompts.add(bgPrompt.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim());

    const sceneChars = (Array.isArray(s.characters) ? s.characters : [])
      .filter((c) => c && String(c.name || "").trim())
      .slice(0, 4)
      .map((c) => ({
        name: String(c.name).trim().slice(0, 40),
        expression: String(c.expression || "neutral").trim().slice(0, 30),
        pose: String(c.pose || "idle").trim().slice(0, 30),
        action: String(c.action || "").trim().slice(0, 120),
        motion: String(c.motion || "bob").trim().slice(0, 30),
        x: typeof c.x === "number" ? Math.max(0.1, Math.min(0.9, c.x)) : 0.5,
        y: typeof c.y === "number" ? Math.max(0.3, Math.min(0.9, c.y)) : 0.68,
        scale: typeof c.scale === "number" ? Math.max(0.5, Math.min(1.5, c.scale)) : 1.0
      }));

    const sceneProps = (Array.isArray(s.props) ? s.props : []).filter((p) => VALID_PROPS.has(p));

    const sceneObj = {
      index: idx,
      title: String(s.title || `Scene ${idx + 1}`).trim().slice(0, 60),
      locationType: String(s.locationType || "").trim().slice(0, 30),
      startSec,
      endSec,
      duration,
      speaker: String(s.speaker || "Narrator").trim().slice(0, 40),
      type: s.type === "dialogue" ? "dialogue" : "narration",
      emotion: String(s.emotion || "suspense").trim().slice(0, 30),
      caption: String(s.caption || "").trim().slice(0, 220),
      cameraAngle: String(s.cameraAngle || anglePool[idx % anglePool.length]).trim().slice(0, 80),
      backgroundPrompt: bgPrompt,
      camera: VALID_CAMERAS.has(s.camera) ? s.camera : ["zoomIn", "panLeft", "dramaticPush", "zoomOut", "panRight"][idx % 5],
      mood: VALID_MOODS.has(s.mood) ? s.mood : "nightBlue",
      effect: VALID_EFFECTS.has(s.effect) ? s.effect : "fog",
      transition: VALID_TRANSITIONS.has(s.transition) ? s.transition : "fade",
      characters: sceneChars,
      props: sceneProps
    };
    sceneObj.locationType = inferLocationType(sceneObj);
    return sceneObj;
  });

  return story;
}

export async function analyzeHindiAudio({ filePath, mimeType, fileName, audioDurationSec, hintTitle, apiKey, textModel, maxScenes = 16 }) {
  const stat = await fsp.stat(filePath);
  const useFilesApi = stat.size > 8 * 1024 * 1024;
  let uploadedFile = null;

  const targetSceneCount = Math.max(2, Math.min(maxScenes, Math.ceil(audioDurationSec / 6)));
  const minSceneSec = audioDurationSec < 12 ? 2 : 4;
  const maxSceneSec = Math.max(minSceneSec + 2, Math.min(9, Math.ceil(audioDurationSec / targetSceneCount) + 2));

  const prompt = `
You are an expert director for 2D Indian cartoon horror storytelling YouTube Shorts / Reels (vertical 9:16).
Listen carefully to the ENTIRE attached Hindi audio${hintTitle ? ` titled "${hintTitle}"` : ""}.
The EXACT audio duration is ${audioDurationSec.toFixed(2)} seconds.

STRICT RULES:
- Understand the ACTUAL Hindi narration, dialogue, characters, emotions, and story in this audio.
- NEVER invent a different story. NEVER skip or omit important dialogue or events.
- Return STRICT JSON only (no markdown fences, no commentary).
- Transcribe the FULL Hindi audio accurately in Devanagari script with timestamps from 0 to ${audioDurationSec.toFixed(2)}.
- Identify every distinct character appearing or mentioned in the story, with a locked, detailed English visual appearance description (age, hair, face, clothing colors, jewelry/bindi/glasses/mustache, horror traits if supernatural like chudail/ghost/witch) so they look IDENTICAL in every scene.
- Divide the ENTIRE audio from 0.0 to ${audioDurationSec.toFixed(2)} seconds into ${Math.max(2, Math.min(maxScenes, targetSceneCount))} sequential scenes (approx ${minSceneSec}–${maxSceneSec}s each) with NO gaps and NO overlaps. The last scene MUST end at ${audioDurationSec.toFixed(2)}.
- Each scene MUST have a unique, story-accurate Indian 2D cartoon location/composition matching the narration at that exact timestamp. Do NOT repeat the exact same background or camera angle back-to-back.
- For each scene, describe the exact character poses, facial expressions, physical actions, framing/camera angle, Indian props, lighting mood, atmosphere effect, camera movement, and transition.

Output JSON shape:
{
  "title": "short story title matching the audio",
  "language": "hi",
  "musicMood": "eerie_drone|tense_temple|monsoon_night|whisper_silence",
  "transcript": [
    { "startSec": 0.0, "endSec": 4.2, "speaker": "Narrator", "type": "narration", "text": "exact Devanagari Hindi text" }
  ],
  "characters": [
    {
      "name": "character name (e.g. चुड़ैल, बहू, पुजारी)",
      "role": "protagonist|entity|elder|villager|narrator",
      "archetype": "chudail|pujari|woman_saree|woman_kurti|man_kurta|elder_woman|boy|shadow_entity",
      "visualPrompt": "Detailed locked English 2D Indian cartoon visual design: age, hair, outfit style & exact colors, skin tone, distinctive traits",
      "outfit": "kurti|kurta|saree|boy|hooded",
      "skin": "#c98b5b",
      "primary": "#2a6f6b",
      "secondary": "#d9a23b",
      "glasses": false,
      "bindi": false,
      "mustache": false
    }
  ],
  "scenes": [
    {
      "title": "short scene title",
      "locationType": "temple|village_lane|haveli|forest|kitchen|bedroom|veranda|courtyard|riverbank|road|tea_stall|cremation_ground",
      "startSec": 0.0,
      "endSec": 5.0,
      "duration": 5.0,
      "speaker": "Narrator",
      "type": "narration",
      "emotion": "suspense|fear|shock|sad|mysterious|calm",
      "caption": "exact short Devanagari Hindi line spoken/narrated during this scene",
      "cameraAngle": "wide low-angle establishing shot|medium shot|dramatic close-up|over-the-shoulder",
      "backgroundPrompt": "Vivid English description of the 2D Indian cartoon vertical 9:16 setting, architecture, props, lighting, and atmosphere matching this exact narration beat",
      "camera": "static|zoomIn|zoomOut|panLeft|panRight|dramaticPush|shake",
      "mood": "neutral|nightBlue|warmLamp|crimson|storm|sepia",
      "effect": "none|fog|rain|flicker|lightning|dust",
      "transition": "fade|dip|cut",
      "characters": [
        {
          "name": "must match a name from top-level characters array",
          "expression": "neutral|scared|shocked|speaking|worried|suspicious|angry|eerie",
          "pose": "idle|walking|pointing|scared|running|praying|floating",
          "action": "specific visual action matching this narration moment",
          "motion": "none|bob|walkAcross|sway|shake|fadeIn|slideInLeft|slideInRight",
          "x": 0.5,
          "y": 0.68,
          "scale": 1.0
        }
      ],
      "props": ["prop_lantern"]
    }
  ]
}`.trim();

  try {
    let audioPart;
    if (useFilesApi) {
      uploadedFile = await uploadAudioToGeminiFiles(filePath, mimeType, fileName, apiKey);
      audioPart = { file_data: { mime_type: uploadedFile.mimeType || mimeType, file_uri: uploadedFile.uri } };
    } else {
      const audioBase64 = (await fsp.readFile(filePath)).toString("base64");
      audioPart = { inline_data: { mime_type: mimeType, data: audioBase64 } };
    }

    const candidateModels = [textModel];
    if (!candidateModels.includes("gemini-3.5-flash-lite")) {
      candidateModels.push("gemini-3.5-flash-lite");
    }

    let lastErr = null;
    let data = null;
    let usedModel = textModel;
    for (const modelName of candidateModels) {
      const res = await fetchWithRetry(
        geminiEndpoint(modelName),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [{ text: prompt }, audioPart]
              }
            ],
            generationConfig: {
              temperature: 0.25,
              responseMimeType: "application/json"
            }
          })
        },
        { retries: 2, timeoutMs: 120_000 }
      );

      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        data = json;
        usedModel = modelName;
        lastErr = null;
        break;
      }

      const errMsg = json?.error?.message || `Gemini audio analysis failed (HTTP ${res.status}).`;
      lastErr = new Error(errMsg);
      lastErr.httpStatus = res.status;

      // Retry seamlessly with gemini-3.5-flash-lite if configured model is deprecated/removed for this key
      if (res.status === 404 || /no longer available|not found|deprecated/i.test(errMsg)) {
        continue;
      }
      throw lastErr;
    }

    if (lastErr || !data) {
      throw lastErr || new Error("Gemini audio analysis failed.");
    }

    const rawText = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
    const parsed = parseJsonLoose(rawText);
    const normalized = normalizeStoryTimestamps(parsed, audioDurationSec, maxScenes);
    normalized.textModelUsed = usedModel;
    return normalized;
  } finally {
    if (uploadedFile?.name) {
      await deleteGeminiFile(uploadedFile.name, apiKey);
    }
  }
}

function extFromMime(mimeType) {
  const m = String(mimeType || "").toLowerCase();
  if (m.includes("jpeg") || m.includes("jpg")) return "jpg";
  if (m.includes("webp")) return "webp";
  return "png";
}

export async function generateImageWithGemini({ parts, aspectRatio = "9:16", apiKey, imageModel }) {
  const res = await fetchWithRetry(
    geminiEndpoint(imageModel),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          responseModalities: ["IMAGE"],
          imageConfig: { aspectRatio }
        }
      })
    },
    { retries: 2, baseDelayMs: 1800, timeoutMs: 120_000 }
  );

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = data?.error?.message || `Gemini image API failed (HTTP ${res.status}).`;
    const err = new Error(errMsg);
    err.httpStatus = res.status;
    throw err;
  }

  const resParts = data?.candidates?.[0]?.content?.parts || [];
  const imgPart = resParts.find((p) => p?.inlineData?.data || p?.inline_data?.data);
  const inline = imgPart?.inlineData || imgPart?.inline_data;
  if (!inline?.data) {
    const finishReason = data?.candidates?.[0]?.finishReason || "unknown";
    throw new Error(`Image generation model returned no image bytes (finishReason=${finishReason}).`);
  }

  return {
    base64: inline.data,
    mimeType: inline.mimeType || inline.mime_type || "image/png"
  };
}

export async function generateCharacterReference({ character, outDir, apiKey, imageModel }) {
  const promptText = [
    INDIAN_STYLE_LOCK,
    `Full-body single character turnaround portrait of "${character.name}" (${character.role}).`,
    `Exact appearance: ${character.visualPrompt}.`,
    "Front-facing neutral standing pose, cleanly centered on a plain solid light neutral background, no scenery, no extra characters, no text."
  ].join(" ");

  const img = await generateImageWithGemini({
    parts: [{ text: promptText }],
    aspectRatio: "3:4",
    apiKey,
    imageModel
  });

  const filePath = path.join(outDir, `char_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.${extFromMime(img.mimeType)}`);
  await fsp.writeFile(filePath, Buffer.from(img.base64, "base64"));
  return { name: character.name, filePath, base64: img.base64, mimeType: img.mimeType };
}

export async function generateComposedSceneImage({ scene, storyTitle, characterRefs, priorLocations, outPathPrefix, apiKey, imageModel }) {
  const activeRefs = [];
  const sceneCharDescriptions = [];
  for (const sc of (scene.characters || [])) {
    const key = String(sc.name || "").trim().toLowerCase();
    const ref = characterRefs.get(key);
    if (ref && activeRefs.length < 3) {
      activeRefs.push(ref);
    }
    sceneCharDescriptions.push(
      `${sc.name}: expression=${sc.expression}, pose=${sc.pose}${sc.action ? `, action="${sc.action}"` : ""}`
    );
  }

  const refNote = activeRefs.length
    ? `Use the ${activeRefs.length} attached reference character image(s) to keep exact consistent face, hair, skin tone, clothing, and colors for: ${activeRefs.map((r) => r.name).join(", ")}.`
    : "If characters are mentioned, depict them in consistent 2D Indian cartoon designs.";

  const antiRepeat = priorLocations.length
    ? `IMPORTANT: Do NOT repeat these earlier scene compositions/backgrounds: ${priorLocations.slice(-3).join(" | ")}. Give this scene a clearly distinct framing/setting/props.`
    : "";

  const promptText = [
    INDIAN_STYLE_LOCK,
    `Vertical 9:16 portrait animated cartoon movie frame for Hindi story "${storyTitle}", Scene ${scene.index + 1}: "${scene.title}".`,
    `Camera framing/angle: ${scene.cameraAngle}.`,
    `Environment & props: ${scene.backgroundPrompt}.`,
    `Mood/lighting: ${scene.mood}, atmosphere: ${scene.effect}.`,
    sceneCharDescriptions.length
      ? `Characters in frame: ${sceneCharDescriptions.join("; ")}. ${refNote}`
      : "No characters required in frame; atmospheric storytelling establishing shot.",
    scene.caption ? `Visual storytelling beat matching narration: "${scene.caption}".` : "",
    antiRepeat,
    "Full-bleed vertical 9:16 composition filling the entire frame edge to edge. Keep lower 18% slightly uncluttered for captions. NO text, NO speech bubbles, NO Hindi/English letters, NO watermarks."
  ].filter(Boolean).join(" ");

  const parts = [{ text: promptText }];
  for (const ref of activeRefs) {
    parts.push({
      inline_data: {
        mime_type: ref.mimeType,
        data: ref.base64
      }
    });
  }

  const img = await generateImageWithGemini({
    parts,
    aspectRatio: "9:16",
    apiKey,
    imageModel
  });

  const filePath = `${outPathPrefix}.${extFromMime(img.mimeType)}`;
  await fsp.writeFile(filePath, Buffer.from(img.base64, "base64"));
  return filePath;
}

/* Format ASS timestamp: H:MM:SS.cc */
function toAssTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const whole = Math.floor(s % 60);
  const cs = Math.min(99, Math.round((s - Math.floor(s)) * 100));
  return `${h}:${String(m).padStart(2, "0")}:${String(whole).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function escapeAssText(text) {
  return String(text || "")
    .replace(/\\/g, " ")
    .replace(/[{}]/g, "")
    .replace(/\r?\n/g, "\\N")
    .trim();
}

function wrapHindiCaption(text, maxChars = 38) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const full = words.join(" ");
  if (full.length <= maxChars) return full;
  // Balanced split across 2 lines when it fits cleanly to avoid lonely orphan words
  if (full.length <= maxChars * 2) {
    const mid = Math.ceil(full.length / 2);
    let bestIdx = 1;
    let bestDiff = Infinity;
    let acc = 0;
    for (let i = 0; i < words.length - 1; i++) {
      acc += (i > 0 ? 1 : 0) + words[i].length;
      const diff = Math.abs(acc - mid);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i + 1;
      }
    }
    return `${words.slice(0, bestIdx).join(" ")}\\N${words.slice(bestIdx).join(" ")}`;
  }
  const lines = [];
  let cur = "";
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + " " + w).length <= maxChars) cur += " " + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > 3) {
    return [lines[0], lines[1], lines.slice(2).join(" ")].join("\\N");
  }
  return lines.join("\\N");
}

function writeSceneAssFile(filePath, captionText, durationSec, fontName = "Noto Sans Devanagari") {
  const wrapped = wrapHindiCaption(escapeAssText(captionText), 38);
  if (!wrapped) return false;
  const end = toAssTime(Math.max(0.4, durationSec - 0.08));
  const content = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${fontName},52,&H00FFFFFF,&H000000FF,&H0012141A,&H96000000,-1,0,0,0,100,100,0,0,1,4.5,2.5,2,64,64,210,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.08,${end},Default,,0,0,0,,{\\fad(180,180)}${wrapped}
`;
  fs.writeFileSync(filePath, content, "utf8");
  return true;
}

function buildZoompanFilter(camera, frames, fps) {
  const d = Math.max(12, Math.round(frames));
  const p = `(on/${Math.max(1, d - 1)})`;
  switch (camera) {
    case "zoomOut":
      return `zoompan=z='1.14-0.13*${p}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${d}:s=1080x1920:fps=${fps}`;
    case "panLeft":
      return `zoompan=z='1.12':x='(iw-iw/zoom)*(1-${p})':y='ih/2-(ih/zoom/2)':d=${d}:s=1080x1920:fps=${fps}`;
    case "panRight":
      return `zoompan=z='1.12':x='(iw-iw/zoom)*${p}':y='ih/2-(ih/zoom/2)':d=${d}:s=1080x1920:fps=${fps}`;
    case "dramaticPush":
      return `zoompan=z='1.0+0.18*${p}*${p}':x='iw/2-(iw/zoom/2)':y='ih*0.44-(ih/zoom*0.44)':d=${d}:s=1080x1920:fps=${fps}`;
    case "shake":
      return `zoompan=z='1.08':x='iw/2-(iw/zoom/2)+sin(on*0.95)*10':y='ih/2-(ih/zoom/2)+cos(on*1.25)*8':d=${d}:s=1080x1920:fps=${fps}`;
    case "static":
      return `zoompan=z='1.03':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${d}:s=1080x1920:fps=${fps}`;
    case "zoomIn":
    default:
      return `zoompan=z='1.0+0.13*${p}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${d}:s=1080x1920:fps=${fps}`;
  }
}

function buildMoodFilter(mood) {
  switch (mood) {
    case "nightBlue":
      return "colorbalance=bs=0.10:bm=0.05:rs=-0.04,eq=brightness=-0.04:contrast=1.06:saturation=0.94";
    case "warmLamp":
      return "colorbalance=rs=0.08:gs=0.02:bs=-0.06,eq=brightness=-0.02:contrast=1.06:saturation=1.05";
    case "crimson":
      return "colorbalance=rs=0.12:gm=-0.04:bs=-0.04,eq=brightness=-0.05:contrast=1.09:saturation=1.04";
    case "storm":
      return "colorbalance=bs=0.08:rs=-0.06,eq=brightness=-0.06:contrast=1.11:saturation=0.82";
    case "sepia":
      return "colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131,eq=contrast=1.05:brightness=-0.03";
    case "neutral":
    default:
      return "eq=contrast=1.03";
  }
}

function buildEffectFilter(effect) {
  switch (effect) {
    case "flicker":
      return "eq=brightness='-0.03+0.05*sin(18*t)*sin(5*t)':eval=frame";
    case "lightning":
      return "eq=brightness='if(lt(mod(t,3.4),0.12),0.26,0)':eval=frame";
    case "dust":
    case "fog":
      return "vignette=PI/4.6";
    case "rain":
      return "noise=alls=5:allf=t,vignette=PI/4.5";
    default:
      return "vignette=PI/5.2";
  }
}

function buildOverlayMotionExpr(scene, dur) {
  const firstMotion = scene?.characters?.[0]?.motion || "bob";
  const d = Math.max(0.5, dur).toFixed(3);
  switch (firstMotion) {
    case "walkAcross":
      return { x: `-120+240*(t/${d})`, y: `abs(sin(t*7))*-10` };
    case "slideInLeft":
      return { x: `if(lt(t,1.1),-260*(1-t/1.1),0)`, y: `sin(t*3.2)*8` };
    case "slideInRight":
      return { x: `if(lt(t,1.1),260*(1-t/1.1),0)`, y: `sin(t*3.2)*8` };
    case "shake":
      return { x: `sin(t*36)*7`, y: `cos(t*29)*5` };
    case "sway":
      return { x: `sin(t*2.1)*14`, y: `sin(t*3.0)*8` };
    case "none":
      return { x: `0`, y: `0` };
    case "bob":
    default:
      return { x: `sin(t*1.2)*8`, y: `sin(t*2.8)*12` };
  }
}

export async function renderSceneClip({
  imagePath,
  fgPaths = null,
  scene,
  outClipPath,
  jobDir,
  fps = 24,
  burnSubtitles = true,
  devanagariFontAvailable = false
}) {
  const dur = Math.max(0.5, Number(scene.duration) || 4);
  const frames = Math.max(12, Math.round(dur * fps));
  const fadeDur = Math.min(0.32, Math.max(0.12, dur * 0.14));

  const postFilters = [
    buildMoodFilter(scene.mood),
    buildEffectFilter(scene.effect)
  ];

  // Smooth transitions without losing exact duration
  if (scene.transition !== "cut") {
    const fadeOutStart = Math.max(0, dur - fadeDur);
    postFilters.push(`fade=t=in:st=0:d=${fadeDur.toFixed(3)}`);
    postFilters.push(`fade=t=out:st=${fadeOutStart.toFixed(3)}:d=${fadeDur.toFixed(3)}`);
  }

  let assRel = null;
  if (burnSubtitles && scene.caption && devanagariFontAvailable) {
    assRel = `sub_${scene.index}.ass`;
    const wrote = writeSceneAssFile(path.join(jobDir, assRel), scene.caption, dur, "Noto Sans Devanagari");
    if (wrote) {
      postFilters.push(`ass=${assRel}`);
    }
  }
  postFilters.push("format=yuv420p");

  const hasLayeredFg = Array.isArray(fgPaths) && fgPaths.length === 2 && fs.existsSync(fgPaths[0]) && fs.existsSync(fgPaths[1]);

  let ffmpegArgs;
  if (hasLayeredFg) {
    const mot = buildOverlayMotionExpr(scene, dur);
    const bgChain = `[0:v]scale=1240:2204:force_original_aspect_ratio=increase,crop=1240:2204,setsar=1,${buildZoompanFilter(scene.camera, frames, fps)},trim=duration=${dur.toFixed(3)},setpts=PTS-STARTPTS[bg]`;
    const filterComplex = [
      bgChain,
      `[bg][1:v]overlay=x='${mot.x}':y='${mot.y}':eval=frame:enable='lt(mod(t,0.72),0.36)'[tmp1]`,
      `[tmp1][2:v]overlay=x='${mot.x}':y='${mot.y}':eval=frame:enable='gte(mod(t,0.72),0.36)'[comp]`,
      `[comp]${postFilters.join(",")}[vout]`
    ].join(";");

    ffmpegArgs = [
      "-y",
      "-hide_banner",
      "-loglevel", "error",
      "-i", path.basename(imagePath),
      "-loop", "1", "-t", dur.toFixed(3), "-i", path.basename(fgPaths[0]),
      "-loop", "1", "-t", dur.toFixed(3), "-i", path.basename(fgPaths[1]),
      "-filter_complex", filterComplex,
      "-map", "[vout]",
      "-r", String(fps),
      "-frames:v", String(frames),
      "-an",
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-crf", "24",
      "-tune", "animation",
      "-threads", "2",
      "-pix_fmt", "yuv420p",
      path.basename(outClipPath)
    ];
  } else {
    const filters = [
      "scale=1240:2204:force_original_aspect_ratio=increase",
      "crop=1240:2204",
      "setsar=1",
      buildZoompanFilter(scene.camera, frames, fps),
      `trim=duration=${dur.toFixed(3)}`,
      "setpts=PTS-STARTPTS",
      ...postFilters
    ];
    ffmpegArgs = [
      "-y",
      "-hide_banner",
      "-loglevel", "error",
      "-i", path.basename(imagePath),
      "-vf", filters.join(","),
      "-r", String(fps),
      "-frames:v", String(frames),
      "-an",
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-crf", "24",
      "-tune", "animation",
      "-threads", "2",
      "-pix_fmt", "yuv420p",
      path.basename(outClipPath)
    ];
  }

  await runProcess("ffmpeg", ffmpegArgs, { cwd: jobDir, timeoutMs: 120_000 });

  if (assRel) {
    await fsp.unlink(path.join(jobDir, assRel)).catch(() => {});
  }
  return outClipPath;
}

export async function renderAnimatedVideoMp4({
  jobDir,
  audioPath,
  audioDurationSec,
  story,
  sceneImages,
  includeMusic = true,
  burnSubtitles = true,
  devanagariFontAvailable = false,
  onProgress
}) {
  const fps = 24;
  const clipNames = [];
  const total = story.scenes.length;

  // Step 1: Render each animated scene clip independently (low RAM on Render Free)
  for (let i = 0; i < total; i++) {
    const scene = story.scenes[i];
    const asset = sceneImages[i];
    const imagePath = typeof asset === "string" ? asset : asset?.bgPngPath;
    const fgPaths = typeof asset === "string" ? null : asset?.fgPaths || null;
    if (!imagePath || !fs.existsSync(imagePath)) {
      throw new Error(`Missing generated image for scene ${i + 1}.`);
    }
    const clipName = `clip_${String(i).padStart(2, "0")}.mp4`;
    const clipPath = path.join(jobDir, clipName);
    if (onProgress) {
      onProgress({
        phase: "animation",
        sceneIndex: i,
        sceneCount: total,
        message: `Animating scene ${i + 1}/${total} (${scene.locationType || "scene"}, ${scene.camera}${fgPaths ? ", animated characters" : ""})...`
      });
    }
    await renderSceneClip({
      imagePath,
      fgPaths,
      scene,
      outClipPath: clipPath,
      jobDir,
      fps,
      burnSubtitles,
      devanagariFontAvailable
    });
    clipNames.push(clipName);
  }

  // Step 2: Concatenate all animated scene clips via stream copy (instant, near-zero RAM)
  if (onProgress) {
    onProgress({
      phase: "videoRendering",
      message: "Combining animated scenes & synchronizing full Hindi audio into 1080x1920 MP4..."
    });
  }
  const concatListPath = path.join(jobDir, "concat.txt");
  const concatBody = clipNames.map((n) => `file '${n}'`).join("\n") + "\n";
  await fsp.writeFile(concatListPath, concatBody, "utf8");

  const mergedVideoPath = path.join(jobDir, "merged_video.mp4");
  await runProcess(
    "ffmpeg",
    [
      "-y",
      "-hide_banner",
      "-loglevel", "error",
      "-f", "concat",
      "-safe", "0",
      "-i", "concat.txt",
      "-c", "copy",
      "merged_video.mp4"
    ],
    { cwd: jobDir, timeoutMs: 90_000 }
  );

  // Step 3: Mux original uploaded audio (primary soundtrack, 100% clarity) + optional low-volume horror ambience
  const outputPath = path.join(jobDir, "output.mp4");
  const durStr = audioDurationSec.toFixed(3);
  const fadeOutSt = Math.max(0, audioDurationSec - 1.5).toFixed(3);

  const audioRel = path.basename(audioPath);
  let ffmpegArgs;
  if (includeMusic) {
    // Low-volume eerie procedural drone (-20 dB approx), never overpowers narration
    const baseFreq = story.musicMood === "tense_temple" ? 65.4 : story.musicMood === "monsoon_night" ? 49 : 55;
    const droneExpr = `0.06*sin(2*PI*${baseFreq}*t)+0.04*sin(2*PI*${(baseFreq * 1.06).toFixed(2)}*t)+0.02*sin(2*PI*${(baseFreq * 2).toFixed(1)}*t)`;
    ffmpegArgs = [
      "-y",
      "-hide_banner",
      "-loglevel", "error",
      "-i", "merged_video.mp4",
      "-i", audioRel,
      "-f", "lavfi",
      "-t", durStr,
      "-i", `aevalsrc=${droneExpr}:s=44100:c=stereo`,
      "-f", "lavfi",
      "-t", durStr,
      "-i", "anoisesrc=color=pink:amplitude=0.04:r=44100",
      "-filter_complex",
      `[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=1.0[voice];` +
        `[2:a]lowpass=f=260,volume=0.14,afade=t=in:st=0:d=1.2,afade=t=out:st=${fadeOutSt}:d=1.5[drone];` +
        `[3:a]aformat=channel_layouts=stereo,lowpass=f=420,highpass=f=80,volume=0.08,afade=t=in:st=0:d=1.2,afade=t=out:st=${fadeOutSt}:d=1.5[air];` +
        `[voice][drone][air]amix=inputs=3:duration=first:normalize=0[aout]`,
      "-map", "0:v:0",
      "-map", "[aout]",
      "-c:v", "copy",
      "-c:a", "aac",
      "-b:a", "128k",
      "-ar", "44100",
      "-ac", "2",
      "-t", durStr,
      "-movflags", "+faststart",
      "output.mp4"
    ];
  } else {
    ffmpegArgs = [
      "-y",
      "-hide_banner",
      "-loglevel", "error",
      "-i", "merged_video.mp4",
      "-i", audioRel,
      "-map", "0:v:0",
      "-map", "1:a:0",
      "-c:v", "copy",
      "-c:a", "aac",
      "-b:a", "128k",
      "-ar", "44100",
      "-ac", "2",
      "-t", durStr,
      "-movflags", "+faststart",
      "output.mp4"
    ];
  }

  await runProcess("ffmpeg", ffmpegArgs, { cwd: jobDir, timeoutMs: 120_000 });

  // Verify output MP4 strictly with ffprobe
  const mediaInfo = await probeMedia(outputPath);
  if (!mediaInfo.hasVideo || !mediaInfo.hasAudio || mediaInfo.sizeBytes < 10_000) {
    throw new Error("Rendered MP4 failed verification (missing video/audio stream or file too small).");
  }

  // Cleanup heavy intermediate clips & merged video so ephemeral disk stays lean
  const toDelete = [...clipNames, "concat.txt", "merged_video.mp4"];
  await Promise.all(toDelete.map((n) => fsp.unlink(path.join(jobDir, n)).catch(() => {})));

  return { outputPath, mediaInfo };
}
