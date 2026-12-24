/* Production-Ready Backend for Horror Animation Studio — Automatic Audio-to-MP4 Pipeline
 * Hosted on Render (Docker); frontend remains on GitHub Pages.
 * Security:
 *   - GEMINI_API_KEY is read strictly from server env vars and sent via `x-goog-api-key` header (never in URLs or frontend).
 *   - Strict CORS allowlist for GitHub Pages origin (plus localhost if configured).
 *   - Disk-based multer uploads (50 MB max), job ID regex validation, rate limiting, security headers, TTL cleanup.
 *   - Async job queue (202 Accepted + polling + HTTP Range video streaming) prevents browser timeouts.
 */
import express from "express";
import cors from "cors";
import multer from "multer";
import crypto from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  INDIAN_STYLE_LOCK,
  checkSystemCapabilities,
  isQuotaOrBillingError,
  probeMedia,
  analyzeHindiAudio,
  generateImageWithGemini,
  generateCharacterReference,
  generateComposedSceneImage,
  renderLocalCartoonSceneAssets,
  renderAnimatedVideoMp4
} from "./video-pipeline.js";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

const PORT = Number(process.env.PORT) || 8080;
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || "").trim();
const GEMINI_TEXT_MODEL = (process.env.GEMINI_TEXT_MODEL || "gemini-3.5-flash-lite").trim();
const GEMINI_IMAGE_MODEL = (process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image").trim();
// "local_cartoon" uses the free built-in 2D Indian cartoon engine with zero paid image API calls. Override via env var ("auto" or "gemini").
const IMAGE_PROVIDER = (process.env.IMAGE_PROVIDER || "local_cartoon").trim().toLowerCase();
const RATE_LIMIT_PER_MIN = Math.max(1, Number(process.env.RATE_LIMIT_PER_MIN) || 20);
const MAX_UPLOAD_MB = Math.max(10, Math.min(100, Number(process.env.MAX_UPLOAD_MB) || 50));
const JOB_TTL_MS = Math.max(15 * 60_000, Number(process.env.JOB_TTL_MS) || 2 * 60 * 60_000);
const MAX_STORED_JOBS = Math.max(2, Number(process.env.MAX_STORED_JOBS) || 8);
const MAX_SCENES_DEFAULT = Math.max(2, Math.min(20, Number(process.env.MAX_SCENES) || 14));
const JOBS_ROOT = process.env.JOBS_DIR || path.join(os.tmpdir(), "horror-studio-jobs");

const allowedOrigins = (
  process.env.ALLOWED_ORIGINS ||
  "https://bkravi9900.github.io,http://127.0.0.1:4173,http://localhost:4173"
)
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

// Ensure jobs storage directory exists
fs.mkdirSync(JOBS_ROOT, { recursive: true });

// Detect system binaries (ffmpeg, ffprobe, rsvg-convert, Noto Sans Devanagari) at startup
let systemCaps = {
  ffmpegAvailable: false,
  ffprobeAvailable: false,
  rsvgAvailable: false,
  devanagariFontAvailable: false,
  ffmpegVersion: ""
};
const capsReady = checkSystemCapabilities()
  .then((c) => {
    systemCaps = c;
    console.log("System capabilities:", JSON.stringify(c));
  })
  .catch(() => {});

// Security headers
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

// Strict CORS for GitHub Pages <-> Render communication
const corsOptions = {
  origin(origin, cb) {
    if (!origin) return cb(null, true); // curl / Render health check / server-to-server
    const normalized = origin.replace(/\/+$/, "");
    if (allowedOrigins.includes(normalized)) {
      return cb(null, true);
    }
    return cb(null, false);
  },
  methods: ["GET", "POST", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Range"],
  exposedHeaders: ["Content-Length", "Content-Range", "Content-Disposition", "Accept-Ranges"],
  maxAge: 600
};
app.use(cors(corsOptions));
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && !allowedOrigins.includes(origin.replace(/\/+$/, ""))) {
    return res.status(403).json({
      ok: false,
      error: `Origin "${origin}" is not permitted by ALLOWED_ORIGINS.`
    });
  }
  return next();
});

app.use(express.json({ limit: "2mb" }));

// Simple per-IP sliding window rate limiter for AI endpoints
const rateBuckets = new Map();
function rateLimit(req, res, next) {
  const now = Date.now();
  const windowMs = 60_000;
  const ip = req.ip || "unknown";
  const hits = (rateBuckets.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (hits.length >= RATE_LIMIT_PER_MIN) {
    return res.status(429).json({
      ok: false,
      error: `Rate limit exceeded (${RATE_LIMIT_PER_MIN} requests/minute). Please wait a moment.`
    });
  }
  hits.push(now);
  rateBuckets.set(ip, hits);
  return next();
}

// Memory-friendly upload handlers
const memUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }
});

const jobDiskUpload = multer({
  storage: multer.diskStorage({
    destination(req, _file, cb) {
      const jobId = newJobId();
      const jobDir = path.join(JOBS_ROOT, jobId);
      fs.mkdir(jobDir, { recursive: true }, (err) => {
        if (err) return cb(err);
        req.allocatedJobId = jobId;
        req.allocatedJobDir = jobDir;
        cb(null, jobDir);
      });
    },
    filename(_req, file, cb) {
      const orig = String(file.originalname || "story.mp3").toLowerCase();
      const ext = orig.endsWith(".wav") ? ".wav" : orig.endsWith(".m4a") ? ".m4a" : orig.endsWith(".ogg") ? ".ogg" : ".mp3";
      cb(null, `input_audio${ext}`);
    }
  }),
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024 }
});

function newJobId() {
  return `job_${Date.now().toString(36)}_${crypto.randomBytes(4).toString("hex")}`;
}

function isValidJobId(id) {
  return typeof id === "string" && /^job_[a-z0-9]{4,16}_[a-f0-9]{8}$/.test(id);
}

function safeDownloadFilename(title) {
  const ascii = String(title || "horror-story")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${ascii || "hindi-horror-story"}-9x16.mp4`;
}

function requireKey(_req, res, next) {
  if (!GEMINI_API_KEY) {
    return res.status(503).json({
      ok: false,
      error: "Backend is live, but GEMINI_API_KEY is not configured in Render environment variables."
    });
  }
  return next();
}

/* ---------- IN-MEMORY + ON-DISK JOB REGISTRY (EPHEMERAL RENDER STORAGE SAFE) ---------- */
const jobs = new Map();

function createInitialStages() {
  return {
    audioAnalysis: { label: "Audio Analysis", status: "pending", detail: "Waiting to start" },
    storyUnderstanding: { label: "Story Understanding", status: "pending", detail: "Waiting for audio probe" },
    sceneCreation: { label: "Scene Creation", status: "pending", detail: "Waiting for storyboard" },
    animation: { label: "Animation", status: "pending", detail: "Waiting for scene art" },
    videoRendering: { label: "Video Rendering", status: "pending", detail: "Waiting for animated clips" }
  };
}

function publicJobView(job) {
  return {
    ok: true,
    jobId: job.id,
    status: job.status,
    currentStage: job.currentStage,
    progress: job.progress,
    message: job.message,
    title: job.title,
    audioFileName: job.audioFileName,
    audioDurationSec: job.audioDurationSec,
    includeMusic: job.includeMusic,
    burnSubtitles: job.burnSubtitles,
    stages: job.stages,
    story: job.storySummary || null,
    characters: job.characters || [],
    assetsGenerated: job.assetsGenerated || 0,
    totalAssets: job.totalAssets || 0,
    output: job.output || null,
    failedStage: job.failedStage || null,
    error: job.error || null,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    elapsedSec: Math.round((Date.now() - job.createdAt) / 1000)
  };
}

async function persistJobMeta(job) {
  job.updatedAt = Date.now();
  try {
    await fsp.writeFile(path.join(job.dir, "meta.json"), JSON.stringify(publicJobView(job), null, 2), "utf8");
  } catch (_err) {
    // ignore if job dir was already removed
  }
}

function setStage(job, stageKey, status, detail, overallProgress, message) {
  if (job.stages[stageKey]) {
    job.stages[stageKey].status = status;
    if (detail) job.stages[stageKey].detail = detail;
  }
  job.currentStage = stageKey;
  if (typeof overallProgress === "number") {
    job.progress = Math.max(0, Math.min(100, Math.round(overallProgress)));
  }
  if (message) job.message = message;
  job.updatedAt = Date.now();
}

async function removeJobFiles(jobId) {
  if (!isValidJobId(jobId)) return;
  const dir = path.join(JOBS_ROOT, jobId);
  jobs.delete(jobId);
  await fsp.rm(dir, { recursive: true, force: true }).catch(() => {});
}

async function pruneOldJobs() {
  const now = Date.now();
  const entries = Array.from(jobs.values()).sort((a, b) => a.createdAt - b.createdAt);
  for (const job of entries) {
    const expired = job.status !== "running" && job.status !== "queued" && now - job.updatedAt > JOB_TTL_MS;
    if (expired) {
      await removeJobFiles(job.id);
    }
  }
  // Enforce hard cap on stored jobs so Render Free ephemeral disk never fills up
  const remaining = Array.from(jobs.values())
    .filter((j) => j.status !== "running" && j.status !== "queued")
    .sort((a, b) => a.createdAt - b.createdAt);
  while (jobs.size > MAX_STORED_JOBS && remaining.length > 0) {
    const oldest = remaining.shift();
    await removeJobFiles(oldest.id);
  }
}

setInterval(() => {
  pruneOldJobs().catch(() => {});
}, 10 * 60_000).unref();

// Prune periodic rate limit buckets
setInterval(() => {
  const cutoff = Date.now() - 60_000;
  for (const [ip, hits] of rateBuckets.entries()) {
    const active = hits.filter((ts) => ts >= cutoff);
    if (active.length === 0) rateBuckets.delete(ip);
    else rateBuckets.set(ip, active);
  }
}, 5 * 60_000).unref();

async function runVideoJob(job) {
  job.status = "running";
  await persistJobMeta(job);

  try {
    await capsReady;
    if (!systemCaps.ffmpegAvailable || !systemCaps.ffprobeAvailable) {
      throw new Error(
        "FFmpeg / ffprobe is not installed on this server yet. Deploy the updated backend/Dockerfile to Render to enable 1080x1920 MP4 rendering."
      );
    }

    // 1. Audio Analysis (exact duration + format check via ffprobe)
    setStage(job, "audioAnalysis", "running", "Inspecting audio duration, sample rate & format...", 5, "Analyzing uploaded Hindi audio...");
    const audioInfo = await probeMedia(job.audioPath);
    if (!audioInfo.hasAudio || audioInfo.durationSec < 0.5) {
      throw new Error("Uploaded file does not contain a valid playable audio track.");
    }
    job.audioDurationSec = audioInfo.durationSec;
    setStage(
      job,
      "audioAnalysis",
      "done",
      `Verified ${audioInfo.durationSec.toFixed(1)}s ${audioInfo.audioCodec || "audio"} (${audioInfo.sampleRate || "?"} Hz)`,
      12,
      `Audio verified (${audioInfo.durationSec.toFixed(1)}s). Understanding Hindi story...`
    );
    await persistJobMeta(job);

    if (job.cancelled) throw new Error("Job cancelled by user.");

    // 2. Story Understanding (Gemini listens to full audio & outputs exact timestamped Hindi storyboard)
    setStage(
      job,
      "storyUnderstanding",
      "running",
      `Transcribing Hindi narration, dialogue, speakers & scenes (0s–${audioInfo.durationSec.toFixed(1)}s)...`,
      18,
      "Gemini is listening to your Hindi audio and creating a timestamped storyboard..."
    );
    const story = await analyzeHindiAudio({
      filePath: job.audioPath,
      mimeType: job.audioMimeType,
      fileName: job.audioFileName,
      audioDurationSec: audioInfo.durationSec,
      hintTitle: job.title,
      apiKey: GEMINI_API_KEY,
      textModel: GEMINI_TEXT_MODEL,
      maxScenes: job.maxScenes
    });

    job.title = story.title || job.title;
    job.characters = story.characters.map((c) => ({ name: c.name, role: c.role }));
    job.storySummary = {
      title: story.title,
      language: story.language,
      musicMood: story.musicMood,
      audioDurationSec: story.audioDurationSec,
      sceneCount: story.scenes.length,
      transcript: story.transcript,
      scenes: story.scenes.map((s) => ({
        index: s.index,
        title: s.title,
        startSec: s.startSec,
        endSec: s.endSec,
        duration: s.duration,
        speaker: s.speaker,
        type: s.type,
        emotion: s.emotion,
        caption: s.caption,
        camera: s.camera,
        cameraAngle: s.cameraAngle,
        mood: s.mood,
        effect: s.effect,
        transition: s.transition,
        backgroundPrompt: s.backgroundPrompt,
        characters: s.characters
      }))
    };

    setStage(
      job,
      "storyUnderstanding",
      "done",
      `Created ${story.scenes.length} contiguous scenes & ${story.characters.length} character(s) covering 100% of audio.`,
      30,
      `Story ready: "${story.title}" (${story.scenes.length} scenes, ${story.characters.length} characters). Generating 2D cartoon art...`
    );
    await persistJobMeta(job);

    if (job.cancelled) throw new Error("Job cancelled by user.");

    // 3. Scene Creation (auto: try Gemini image once if configured; fall back immediately to free local 2D Indian cartoon engine)
    const charsDir = path.join(job.dir, "chars");
    await fsp.mkdir(charsDir, { recursive: true });
    const charMap = new Map();
    for (const ch of story.characters) {
      charMap.set(String(ch.name || "").trim().toLowerCase(), ch);
    }

    const totalAssets = story.scenes.length;
    job.totalAssets = totalAssets;
    job.assetsGenerated = 0;

    let useLocalCartoon = IMAGE_PROVIDER === "local_cartoon";
    let visualEngine = useLocalCartoon ? "local_cartoon" : "gemini_image";
    let fallbackNote = "";

    const characterRefs = new Map();
    if (!useLocalCartoon && story.characters.length > 0) {
      setStage(
        job,
        "sceneCreation",
        "running",
        `Checking image model & creating character "${story.characters[0].name}"...`,
        32,
        `Creating consistent character "${story.characters[0].name}"...`
      );
      try {
        for (let i = 0; i < story.characters.length; i++) {
          if (job.cancelled) throw new Error("Job cancelled by user.");
          const ch = story.characters[i];
          const ref = await generateCharacterReference({
            character: ch,
            outDir: charsDir,
            apiKey: GEMINI_API_KEY,
            imageModel: GEMINI_IMAGE_MODEL
          });
          characterRefs.set(ch.name.trim().toLowerCase(), ref);
        }
      } catch (err) {
        if (IMAGE_PROVIDER !== "gemini" && isQuotaOrBillingError(err) && systemCaps.rsvgAvailable) {
          useLocalCartoon = true;
          visualEngine = "local_cartoon";
          fallbackNote = "Gemini image API has no free quota on this key — switched automatically to built-in free 2D Indian Cartoon Vector Engine (zero billing).";
          characterRefs.clear();
        } else {
          throw err;
        }
      }
    } else if (!useLocalCartoon && story.characters.length === 0) {
      // No characters to probe; will probe on scene 1 below
    }

    if (useLocalCartoon && !systemCaps.rsvgAvailable) {
      throw new Error("Local 2D cartoon renderer (rsvg-convert / librsvg) is not installed on this server yet.");
    }

    const sceneImages = [];
    const priorLocations = [];
    for (let i = 0; i < story.scenes.length; i++) {
      if (job.cancelled) throw new Error("Job cancelled by user.");
      const scene = story.scenes[i];
      const pct = 34 + Math.round((job.assetsGenerated / Math.max(1, totalAssets)) * 34);
      setStage(
        job,
        "sceneCreation",
        "running",
        `${useLocalCartoon ? "Free 2D Cartoon" : "Gemini Image"} — Scene ${i + 1}/${story.scenes.length}: "${scene.title}" (${scene.locationType || "scene"})`,
        pct,
        `Creating 9:16 scene ${i + 1}/${story.scenes.length}: "${scene.title}"...`
      );

      if (!useLocalCartoon) {
        try {
          const imgPath = await generateComposedSceneImage({
            scene,
            storyTitle: story.title,
            characterRefs,
            priorLocations,
            outPathPrefix: path.join(job.dir, `scene_${String(i).padStart(2, "0")}`),
            apiKey: GEMINI_API_KEY,
            imageModel: GEMINI_IMAGE_MODEL
          });
          sceneImages.push(imgPath);
          priorLocations.push(`${scene.title}: ${scene.backgroundPrompt.slice(0, 120)}`);
        } catch (err) {
          if (IMAGE_PROVIDER !== "gemini" && isQuotaOrBillingError(err) && systemCaps.rsvgAvailable) {
            useLocalCartoon = true;
            visualEngine = "local_cartoon";
            fallbackNote = "Gemini image API has no free quota on this key — switched automatically to built-in free 2D Indian Cartoon Vector Engine (zero billing).";
            const layered = await renderLocalCartoonSceneAssets({
              scene,
              characterMap: charMap,
              jobDir: job.dir,
              sceneIndex: i
            });
            sceneImages.push(layered);
          } else {
            throw err;
          }
        }
      } else {
        const layered = await renderLocalCartoonSceneAssets({
          scene,
          characterMap: charMap,
          jobDir: job.dir,
          sceneIndex: i
        });
        sceneImages.push(layered);
      }
      job.assetsGenerated += 1;
    }

    // Free base64 character refs from heap memory right before FFmpeg encoding
    characterRefs.clear();

    setStage(
      job,
      "sceneCreation",
      "done",
      `Created ${sceneImages.length} animated 9:16 cartoon scene(s) via ${visualEngine === "local_cartoon" ? "Free 2D Indian Cartoon Engine" : GEMINI_IMAGE_MODEL}.${fallbackNote ? " " + fallbackNote : ""}`,
      68,
      "All 2D cartoon scenes created! Starting layered animation & camera motion..."
    );
    await persistJobMeta(job);

    if (job.cancelled) throw new Error("Job cancelled by user.");

    // 4 + 5. Animation + Video Rendering (FFmpeg 1080x1920 H.264 MP4 + synced original audio)
    const { outputPath, mediaInfo } = await renderAnimatedVideoMp4({
      jobDir: job.dir,
      audioPath: job.audioPath,
      audioDurationSec: audioInfo.durationSec,
      story,
      sceneImages,
      includeMusic: job.includeMusic,
      burnSubtitles: job.burnSubtitles,
      devanagariFontAvailable: systemCaps.devanagariFontAvailable,
      onProgress({ phase, sceneIndex, sceneCount, message }) {
        if (phase === "animation") {
          const pct = 70 + Math.round(((sceneIndex || 0) / Math.max(1, sceneCount || 1)) * 18);
          setStage(job, "animation", "running", message, pct, message);
        } else if (phase === "videoRendering") {
          setStage(job, "animation", "done", `Animated all ${story.scenes.length} scene clips (1080x1920 @ 18fps).`, 90, message);
          setStage(job, "videoRendering", "running", message, 92, message);
        }
      }
    });

    // Remove intermediate character/scene PNGs and input audio to minimize Render ephemeral disk use
    const cleanupPaths = [job.audioPath];
    for (const item of sceneImages) {
      if (typeof item === "string") cleanupPaths.push(item);
      else if (item) {
        if (item.bgPngPath) cleanupPaths.push(item.bgPngPath);
        if (Array.isArray(item.fgPaths)) cleanupPaths.push(...item.fgPaths);
        if (Array.isArray(item.composedFrames)) cleanupPaths.push(...item.composedFrames);
      }
    }
    await Promise.all([
      fsp.rm(charsDir, { recursive: true, force: true }).catch(() => {}),
      ...cleanupPaths.map((p) => fsp.unlink(p).catch(() => {}))
    ]);

    const downloadName = safeDownloadFilename(story.title);
    job.output = {
      path: outputPath,
      filename: downloadName,
      videoUrl: `/api/jobs/${job.id}/video`,
      downloadUrl: `/api/jobs/${job.id}/video?download=1`,
      durationSec: mediaInfo.durationSec,
      audioDurationSec: audioInfo.durationSec,
      width: mediaInfo.width,
      height: mediaInfo.height,
      sizeBytes: mediaInfo.sizeBytes,
      videoCodec: mediaInfo.videoCodec,
      audioCodec: mediaInfo.audioCodec,
      subtitlesBurned: Boolean(job.burnSubtitles && systemCaps.devanagariFontAvailable),
      musicIncluded: job.includeMusic,
      visualEngine,
      textModelUsed: story.textModelUsed || GEMINI_TEXT_MODEL,
      engineNote: fallbackNote || ""
    };
    setStage(
      job,
      "videoRendering",
      "done",
      `Verified MP4: ${mediaInfo.width}x${mediaInfo.height}, ${mediaInfo.durationSec.toFixed(1)}s, ${(mediaInfo.sizeBytes / (1024 * 1024)).toFixed(2)} MB.`,
      100,
      `Complete 9:16 animated MP4 ready (${mediaInfo.durationSec.toFixed(1)}s)!`
    );
    job.status = "completed";
    await persistJobMeta(job);
    await pruneOldJobs();
  } catch (err) {
    const failedStage = job.currentStage || "audioAnalysis";
    job.status = job.cancelled ? "cancelled" : "failed";
    job.failedStage = failedStage;
    job.error = String(err?.message || err || "Unknown video generation error.");
    if (job.stages[failedStage]) {
      job.stages[failedStage].status = "failed";
      job.stages[failedStage].detail = job.error;
    }
    job.message = `Failed at ${job.stages[failedStage]?.label || failedStage}: ${job.error}`;
    await persistJobMeta(job);
  }
}

/* ---------- ROUTES ---------- */
app.get("/", (_req, res) => {
  res.json({
    ok: true,
    service: "horror-animation-studio-ai-backend",
    health: "/api/health",
    videoJobEndpoint: "/api/jobs/generate-video"
  });
});

app.get("/api/health", async (_req, res) => {
  await capsReady;
  const activeJobs = Array.from(jobs.values()).filter((j) => j.status === "running" || j.status === "queued").length;
  res.json({
    ok: true,
    service: "horror-animation-studio-ai-backend",
    aiConfigured: Boolean(GEMINI_API_KEY),
    ffmpegAvailable: systemCaps.ffmpegAvailable,
    ffprobeAvailable: systemCaps.ffprobeAvailable,
    rsvgAvailable: systemCaps.rsvgAvailable,
    devanagariFontAvailable: systemCaps.devanagariFontAvailable,
    imageProvider: IMAGE_PROVIDER,
    maxUploadMb: MAX_UPLOAD_MB,
    activeJobs,
    jobTtlMinutes: Math.round(JOB_TTL_MS / 60_000),
    storageMode: "ephemeral_disk",
    capabilities: {
      transcription: Boolean(GEMINI_API_KEY),
      storyBreakdown: Boolean(GEMINI_API_KEY),
      backgroundGeneration: Boolean(GEMINI_API_KEY || systemCaps.rsvgAvailable),
      characterGeneration: Boolean(GEMINI_API_KEY || systemCaps.rsvgAvailable),
      videoGeneration: Boolean(GEMINI_API_KEY && systemCaps.ffmpegAvailable && systemCaps.ffprobeAvailable)
    },
    textModel: GEMINI_TEXT_MODEL,
    imageModel: GEMINI_IMAGE_MODEL
  });
});

/* Async Automatic Hindi Audio -> Complete 1080x1920 9:16 Animated MP4 */
app.post(
  "/api/jobs/generate-video",
  rateLimit,
  requireKey,
  (req, res, next) => {
    jobDiskUpload.single("audio")(req, res, (err) => {
      if (err) {
        if (req.allocatedJobDir) {
          fsp.rm(req.allocatedJobDir, { recursive: true, force: true }).catch(() => {});
        }
        const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        const msg =
          err.code === "LIMIT_FILE_SIZE"
            ? `Audio file exceeds the ${MAX_UPLOAD_MB} MB server limit. Compress the MP3 and retry.`
            : err.message || "Invalid audio upload.";
        return res.status(status).json({ ok: false, error: msg });
      }
      return next();
    });
  },
  async (req, res) => {
    await capsReady;
    if (!req.file) {
      if (req.allocatedJobDir) {
        await fsp.rm(req.allocatedJobDir, { recursive: true, force: true }).catch(() => {});
      }
      return res.status(400).json({ ok: false, error: "No audio file provided (expected form field 'audio')." });
    }

    const activeCount = Array.from(jobs.values()).filter((j) => j.status === "running" || j.status === "queued").length;
    if (activeCount >= 2) {
      await fsp.rm(req.allocatedJobDir, { recursive: true, force: true }).catch(() => {});
      return res.status(429).json({
        ok: false,
        error: "Two video generation jobs are already running on this server. Please wait for one to finish."
      });
    }

    if (!systemCaps.ffmpegAvailable || !systemCaps.ffprobeAvailable) {
      await fsp.rm(req.allocatedJobDir, { recursive: true, force: true }).catch(() => {});
      return res.status(503).json({
        ok: false,
        error: "FFmpeg is not available on the server yet. Redeploy Render with the updated backend/Dockerfile to enable MP4 video rendering."
      });
    }

    const jobId = req.allocatedJobId;
    const jobDir = req.allocatedJobDir;
    const lowerName = (req.file.originalname || "").toLowerCase();
    const audioMimeType =
      req.file.mimetype && req.file.mimetype.startsWith("audio/")
        ? req.file.mimetype
        : lowerName.endsWith(".wav")
          ? "audio/wav"
          : lowerName.endsWith(".m4a")
            ? "audio/mp4"
            : "audio/mpeg";

    const rawIncludeMusic = String(req.body.includeMusic ?? "true").toLowerCase();
    const rawBurnSubtitles = String(req.body.burnSubtitles ?? "true").toLowerCase();
    const maxScenes = Math.max(2, Math.min(20, Number(req.body.maxScenes) || MAX_SCENES_DEFAULT));

    const job = {
      id: jobId,
      dir: jobDir,
      status: "queued",
      currentStage: "audioAnalysis",
      progress: 2,
      message: "Audio uploaded. Starting automatic video pipeline...",
      title: String(req.body.title || path.parse(req.file.originalname || "Hindi Story").name).trim().slice(0, 80),
      audioPath: req.file.path,
      audioFileName: req.file.originalname || "story.mp3",
      audioMimeType,
      audioDurationSec: 0,
      includeMusic: rawIncludeMusic !== "false" && rawIncludeMusic !== "0",
      burnSubtitles: rawBurnSubtitles !== "false" && rawBurnSubtitles !== "0",
      maxScenes,
      stages: createInitialStages(),
      storySummary: null,
      characters: [],
      assetsGenerated: 0,
      totalAssets: 0,
      output: null,
      failedStage: null,
      error: null,
      cancelled: false,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    jobs.set(jobId, job);
    await persistJobMeta(job);

    // Fire asynchronously so browser immediately receives 202 and polls without timeouts
    setImmediate(() => {
      runVideoJob(job).catch((err) => {
        console.error(`Unhandled error in job ${jobId}:`, err);
      });
    });

    return res.status(202).json(publicJobView(job));
  }
);

app.get("/api/jobs/:jobId", (req, res) => {
  const { jobId } = req.params;
  if (!isValidJobId(jobId)) {
    return res.status(400).json({ ok: false, error: "Invalid job ID." });
  }
  const job = jobs.get(jobId);
  if (!job) {
    return res.status(404).json({
      ok: false,
      error: "Video job not found or expired (Render Free clears temporary files after restart or TTL)."
    });
  }
  return res.json(publicJobView(job));
});

app.get("/api/jobs/:jobId/video", (req, res) => {
  const { jobId } = req.params;
  if (!isValidJobId(jobId)) {
    return res.status(400).json({ ok: false, error: "Invalid job ID." });
  }
  const job = jobs.get(jobId);
  if (!job || job.status !== "completed" || !job.output?.path) {
    return res.status(404).json({ ok: false, error: "Rendered MP4 is not ready or has expired." });
  }
  if (!fs.existsSync(job.output.path)) {
    return res.status(410).json({ ok: false, error: "Rendered MP4 file is no longer available on disk." });
  }

  const download = req.query.download === "1" || req.query.download === "true";
  const filename = job.output.filename || "horror-story-9x16.mp4";
  res.setHeader("Content-Type", "video/mp4");
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader(
    "Content-Disposition",
    `${download ? "attachment" : "inline"}; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`
  );
  return res.sendFile(job.output.path);
});

app.delete("/api/jobs/:jobId", async (req, res) => {
  const { jobId } = req.params;
  if (!isValidJobId(jobId)) {
    return res.status(400).json({ ok: false, error: "Invalid job ID." });
  }
  const job = jobs.get(jobId);
  if (!job) {
    return res.status(404).json({ ok: false, error: "Job not found." });
  }
  if (job.status === "running" || job.status === "queued") {
    job.cancelled = true;
    job.message = "Cancellation requested...";
    return res.json({ ok: true, cancelling: true, jobId });
  }
  await removeJobFiles(jobId);
  return res.json({ ok: true, deleted: true, jobId });
});

/* ---------- EXISTING ENDPOINTS (PRESERVED FOR AI STUDIO & MANUAL WORKFLOW) ---------- */
app.post(
  "/api/analyze-audio",
  rateLimit,
  requireKey,
  (req, res, next) => {
    memUpload.single("audio")(req, res, (err) => {
      if (err) {
        const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        const msg =
          err.code === "LIMIT_FILE_SIZE"
            ? "Audio file exceeds the 20 MB limit on /api/analyze-audio. Use /api/jobs/generate-video for larger files."
            : err.message || "Invalid audio upload.";
        return res.status(status).json({ ok: false, error: msg });
      }
      return next();
    });
  },
  async (req, res) => {
    const tmpDir = path.join(JOBS_ROOT, `ana_${crypto.randomBytes(4).toString("hex")}`);
    try {
      if (!req.file) {
        return res.status(400).json({ ok: false, error: "No audio file provided (expected field 'audio')." });
      }
      await fsp.mkdir(tmpDir, { recursive: true });
      const lowerName = (req.file.originalname || "").toLowerCase();
      const ext = lowerName.endsWith(".wav") ? ".wav" : ".mp3";
      const filePath = path.join(tmpDir, `audio${ext}`);
      await fsp.writeFile(filePath, req.file.buffer);
      const mimeType =
        req.file.mimetype && req.file.mimetype.startsWith("audio/")
          ? req.file.mimetype
          : ext === ".wav"
            ? "audio/wav"
            : "audio/mpeg";
      let durationSec = 30;
      if (systemCaps.ffprobeAvailable) {
        const info = await probeMedia(filePath).catch(() => null);
        if (info?.durationSec > 0) durationSec = info.durationSec;
      }
      const story = await analyzeHindiAudio({
        filePath,
        mimeType,
        fileName: req.file.originalname || "story.mp3",
        audioDurationSec: durationSec,
        hintTitle: String(req.body.title || "").slice(0, 80),
        apiKey: GEMINI_API_KEY,
        textModel: GEMINI_TEXT_MODEL
      });
      return res.json({ ok: true, story });
    } catch (err) {
      const code = Number(err?.httpStatus) || 500;
      return res.status(code >= 400 && code < 600 ? code : 500).json({
        ok: false,
        error: err.message || "Audio analysis failed."
      });
    } finally {
      await fsp.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }
);

app.post("/api/generate-background", rateLimit, requireKey, async (req, res) => {
  try {
    const prompt = String(req.body.prompt || "").trim().slice(0, 800);
    if (!prompt) {
      return res.status(400).json({ ok: false, error: "Background prompt is required." });
    }
    const aspectRatio = req.body.aspectRatio === "16:9" ? "16:9" : "9:16";
    const fullPrompt = `${INDIAN_STYLE_LOCK}. Vertical ${aspectRatio} background scene ONLY (no characters, no people): ${prompt}`;
    const img = await generateImageWithGemini({
      parts: [{ text: fullPrompt }],
      aspectRatio,
      apiKey: GEMINI_API_KEY,
      imageModel: GEMINI_IMAGE_MODEL
    });
    return res.json({ ok: true, ...img });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || "Background generation failed." });
  }
});

app.post("/api/generate-character", rateLimit, requireKey, async (req, res) => {
  try {
    const prompt = String(req.body.prompt || "").trim().slice(0, 800);
    const name = String(req.body.name || "Character").trim().slice(0, 60);
    if (!prompt) {
      return res.status(400).json({ ok: false, error: "Character visual prompt is required." });
    }
    const fullPrompt = `${INDIAN_STYLE_LOCK}. Full-body single character portrait of ${name}: ${prompt}. Isolated cleanly centered on a pure flat solid white background (#FFFFFF) with no scenery and no shadows for transparent cutout.`;
    const img = await generateImageWithGemini({
      parts: [{ text: fullPrompt }],
      aspectRatio: "3:4",
      apiKey: GEMINI_API_KEY,
      imageModel: GEMINI_IMAGE_MODEL
    });
    return res.json({ ok: true, name, ...img });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || "Character generation failed." });
  }
});

app.use((_req, res) => {
  res.status(404).json({ ok: false, error: "Endpoint not found." });
});

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`Horror Animation Studio AI backend listening on 0.0.0.0:${PORT} (aiConfigured=${Boolean(GEMINI_API_KEY)})`);
});

function shutdown(signal) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
