/* Secure Backend Proxy for Horror Animation Studio — AI Audio-to-Animation Pipeline
 * Keeps GEMINI_API_KEY strictly on the server (never exposed in GitHub Pages frontend).
 */
import express from "express";
import cors from "cors";
import multer from "multer";

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const GEMINI_TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || "gemini-2.5-flash";
const IMAGEN_MODEL = process.env.IMAGEN_MODEL || "imagen-3.0-generate-002";

const allowedOrigins = (process.env.ALLOWED_ORIGINS || "https://bkravi9900.github.io,http://127.0.0.1:4173,http://localhost:4173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, cb) {
    if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
      return cb(null, true);
    }
    return cb(new Error("Origin not allowed by ALLOWED_ORIGINS"));
  }
}));
app.use(express.json({ limit: "2mb" }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 } // 20 MB audio upload cap
});

function requireKey(_req, res, next) {
  if (!GEMINI_API_KEY) {
    return res.status(503).json({
      ok: false,
      error: "AI backend is running, but GEMINI_API_KEY is not configured on the server."
    });
  }
  return next();
}

const INDIAN_STYLE_LOCK =
  "2D Indian cartoon illustration style matching professional Indian animated storytelling videos, crisp clean dark outlines, flat cel-shaded colors, moody dramatic evening lighting, cohesive color palette, no text, no watermark";

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "horror-animation-studio-ai-backend",
    aiConfigured: Boolean(GEMINI_API_KEY),
    capabilities: {
      transcription: Boolean(GEMINI_API_KEY),
      storyBreakdown: Boolean(GEMINI_API_KEY),
      backgroundGeneration: Boolean(GEMINI_API_KEY),
      characterGeneration: Boolean(GEMINI_API_KEY)
    },
    textModel: GEMINI_TEXT_MODEL,
    imageModel: IMAGEN_MODEL
  });
});

/* Stage 2 + 3 + 6 + 7: Hindi MP3/WAV -> Transcription, Speakers & 9:16 Scene Breakdown JSON */
app.post("/api/analyze-audio", requireKey, upload.single("audio"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ ok: false, error: "No audio file provided (expected field 'audio')." });
    }
    const mimeType = req.file.mimetype || (req.file.originalname.toLowerCase().endsWith(".wav") ? "audio/wav" : "audio/mpeg");
    const audioBase64 = req.file.buffer.toString("base64");
    const hintTitle = String(req.body.title || "").slice(0, 80);

    const prompt = `
You are an expert director for 2D Indian cartoon horror storytelling YouTube Shorts / Reels (vertical 9:16).
Listen carefully to the attached Hindi audio${hintTitle ? ` titled "${hintTitle}"` : ""}.

Perform all steps accurately and return STRICT JSON only (no markdown fences):
1. Transcribe the full Hindi audio (in Devanagari script) with approximate startSec/endSec timestamps.
2. Separate narration vs dialogue and identify every distinct speaker (e.g., Narrator, Bahu, Saas, Raju, etc.).
3. Extract a consistent cast of reusable characters appearing in the story.
4. Break the story into sequential vertical 9:16 scenes that cover the full audio duration cleanly (typically 4 to 10 seconds per scene).
5. For each scene, specify:
   - title (short)
   - startSec, endSec (numbers)
   - duration (endSec - startSec, minimum 2)
   - caption (short Devanagari Hindi line spoken/narrated during this scene)
   - speaker (who is speaking or "Narrator")
   - type ("narration" | "dialogue")
   - backgroundPrompt (vivid English prompt describing a 2D Indian cartoon vertical 9:16 setting matching the scene, NO characters, NO text)
   - camera ("static" | "zoomIn" | "zoomOut" | "panLeft" | "panRight" | "dramaticPush" | "shake")
   - mood ("neutral" | "nightBlue" | "warmLamp" | "crimson" | "storm" | "sepia")
   - effect ("none" | "fog" | "rain" | "flicker" | "lightning" | "dust")
   - transition ("fade" | "dip" | "cut")
   - characters: array of { name, expression ("neutral"|"scared"|"shocked"|"speaking"|"worried"|"suspicious"), pose ("idle"|"walking"|"pointing"|"scared"|"running"), motion ("none"|"bob"|"walkAcross"|"sway"|"shake"|"fadeIn"|"slideInLeft"|"slideInRight"), x (0.2-0.8), y (0.45-0.82), scale (0.7-1.25) }
   - props: array of optional prop IDs from ["prop_door_closed","prop_door_ajar","prop_window","prop_charpai","prop_table","prop_chair","prop_almirah","prop_chai","prop_thali","prop_samosa","prop_matka","prop_utensils","prop_kadhai","prop_lantern","prop_diya","prop_clock","prop_bulb"]

Output JSON shape:
{
  "title": "short story title",
  "language": "hi",
  "transcript": [{ "startSec": 0, "endSec": 4, "speaker": "Narrator", "type": "narration", "text": "..." }],
  "characters": [{ "name": "...", "role": "...", "visualPrompt": "English description of outfit/age/hair for consistent 2D Indian cartoon illustration", "outfit": "kurti|kurta|saree|boy|hooded", "skin": "#c98b5b", "primary": "#2a6f6b", "secondary": "#d9a23b", "glasses": false, "bindi": false, "mustache": false }],
  "scenes": []
}`.trim();

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_TEXT_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: audioBase64 } }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.35,
          responseMimeType: "application/json"
        }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        ok: false,
        error: data?.error?.message || "Gemini audio analysis failed."
      });
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = JSON.parse(rawText);
    return res.json({ ok: true, story: parsed });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || "Audio analysis failed." });
  }
});

async function callImagen(promptText, aspectRatio = "9:16") {
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(IMAGEN_MODEL)}:predict?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      instances: [{ prompt: promptText }],
      parameters: {
        sampleCount: 1,
        aspectRatio
      }
    })
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || "Image generation API failed.");
  }
  const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
  const mime = data?.predictions?.[0]?.mimeType || "image/png";
  if (!b64) {
    throw new Error("Image model returned no image bytes.");
  }
  return { base64: b64, mimeType: mime };
}

/* Stage 4: Generate 9:16 2D Indian Cartoon Background */
app.post("/api/generate-background", requireKey, async (req, res) => {
  try {
    const prompt = String(req.body.prompt || "").trim();
    if (!prompt) {
      return res.status(400).json({ ok: false, error: "Background prompt is required." });
    }
    const aspectRatio = req.body.aspectRatio === "16:9" ? "16:9" : "9:16";
    const fullPrompt = `${INDIAN_STYLE_LOCK}. Vertical ${aspectRatio} background scene ONLY (no characters, no people): ${prompt}`;
    const img = await callImagen(fullPrompt, aspectRatio);
    return res.json({ ok: true, ...img });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || "Background generation failed." });
  }
});

/* Stage 5: Generate Consistent 2D Indian Cartoon Character on Solid White Backdrop (for cutout) */
app.post("/api/generate-character", requireKey, async (req, res) => {
  try {
    const prompt = String(req.body.prompt || "").trim();
    const name = String(req.body.name || "Character").trim();
    if (!prompt) {
      return res.status(400).json({ ok: false, error: "Character visual prompt is required." });
    }
    const fullPrompt = `${INDIAN_STYLE_LOCK}. Full-body single character portrait of ${name}: ${prompt}. Isolated cleanly centered on a pure flat solid white background (#FFFFFF) with no scenery and no shadows for transparent cutout.`;
    const img = await callImagen(fullPrompt, "3:4");
    return res.json({ ok: true, name, ...img });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || "Character generation failed." });
  }
});

app.listen(PORT, () => {
  console.log(`Horror Animation Studio AI backend listening on :${PORT} (aiConfigured=${Boolean(GEMINI_API_KEY)})`);
});
