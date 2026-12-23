/* Production-Ready Backend Proxy for Horror Animation Studio — AI Audio-to-Animation Pipeline
 * Hosted on Render (Docker); frontend remains on GitHub Pages.
 * Security:
 *   - GEMINI_API_KEY is read strictly from server env vars and sent via `x-goog-api-key` header (never in URLs).
 *   - Strict CORS allowlist for GitHub Pages origin (plus localhost if configured).
 *   - In-memory rate limiting, upload size limit (20 MB), security headers, and graceful shutdown.
 */
import express from "express";
import cors from "cors";
import multer from "multer";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

const PORT = Number(process.env.PORT) || 8080;
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || "").trim();
const GEMINI_TEXT_MODEL = (process.env.GEMINI_TEXT_MODEL || "gemini-2.5-flash").trim();
const GEMINI_IMAGE_MODEL = (process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image").trim();
const RATE_LIMIT_PER_MIN = Math.max(1, Number(process.env.RATE_LIMIT_PER_MIN) || 20);

const allowedOrigins = (
  process.env.ALLOWED_ORIGINS ||
  "https://bkravi9900.github.io,http://127.0.0.1:4173,http://localhost:4173"
)
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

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
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type"],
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

// Periodically prune stale IP entries
setInterval(() => {
  const cutoff = Date.now() - 60_000;
  for (const [ip, hits] of rateBuckets.entries()) {
    const active = hits.filter((ts) => ts >= cutoff);
    if (active.length === 0) rateBuckets.delete(ip);
    else rateBuckets.set(ip, active);
  }
}, 5 * 60_000).unref();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 } // 20 MB cap
});

function requireKey(_req, res, next) {
  if (!GEMINI_API_KEY) {
    return res.status(503).json({
      ok: false,
      error: "Backend is live, but GEMINI_API_KEY is not configured in Render environment variables."
    });
  }
  return next();
}

const INDIAN_STYLE_LOCK =
  "2D Indian cartoon illustration style matching professional Indian animated storytelling videos, crisp clean dark outlines, flat cel-shaded colors, moody dramatic evening lighting, cohesive color palette, no text, no watermark";

function geminiEndpoint(model) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
}

app.get("/", (_req, res) => {
  res.json({
    ok: true,
    service: "horror-animation-studio-ai-backend",
    health: "/api/health"
  });
});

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
    imageModel: GEMINI_IMAGE_MODEL
  });
});

/* Stage 2 + 3 + 6 + 7: Hindi MP3/WAV -> Transcription, Speakers & 9:16 Scene Breakdown JSON */
app.post(
  "/api/analyze-audio",
  rateLimit,
  requireKey,
  (req, res, next) => {
    upload.single("audio")(req, res, (err) => {
      if (err) {
        const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        const msg = err.code === "LIMIT_FILE_SIZE"
          ? "Audio file exceeds the 20 MB server limit. Trim or compress the MP3 and retry."
          : err.message || "Invalid audio upload.";
        return res.status(status).json({ ok: false, error: msg });
      }
      return next();
    });
  },
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ ok: false, error: "No audio file provided (expected field 'audio')." });
      }
      const lowerName = (req.file.originalname || "").toLowerCase();
      const mimeType = req.file.mimetype && req.file.mimetype.startsWith("audio/")
        ? req.file.mimetype
        : lowerName.endsWith(".wav")
          ? "audio/wav"
          : "audio/mpeg";
      const audioBase64 = req.file.buffer.toString("base64");
      const hintTitle = String(req.body.title || "").slice(0, 80);

      const prompt = `
You are an expert director for 2D Indian cartoon horror storytelling YouTube Shorts / Reels (vertical 9:16).
Listen carefully to the attached Hindi audio${hintTitle ? ` titled "${hintTitle}"` : ""}.

Perform all steps accurately and return STRICT JSON only (no markdown fences):
1. Transcribe the full Hindi audio (in Devanagari script) with approximate startSec/endSec timestamps.
2. Separate narration vs dialogue and identify every distinct speaker (e.g., Narrator, बहू, सास, Raju, etc.).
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

      const response = await fetch(geminiEndpoint(GEMINI_TEXT_MODEL), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": GEMINI_API_KEY
        },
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

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return res.status(response.status).json({
          ok: false,
          error: data?.error?.message || "Gemini audio analysis failed."
        });
      }

      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      let parsed;
      try {
        parsed = JSON.parse(rawText);
      } catch (_parseErr) {
        return res.status(502).json({
          ok: false,
          error: "Gemini returned non-JSON storyboard output. Please retry."
        });
      }
      return res.json({ ok: true, story: parsed });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message || "Audio analysis failed." });
    }
  }
);

/* Active Gemini native image generation (Imagen 3/4 endpoints shut down Aug 17, 2026) */
async function generateImageWithGemini(promptText, aspectRatio = "9:16") {
  const response = await fetch(geminiEndpoint(GEMINI_IMAGE_MODEL), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": GEMINI_API_KEY
    },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: promptText }]
        }
      ],
      generationConfig: {
        responseModalities: ["IMAGE"],
        imageConfig: { aspectRatio }
      }
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || `Gemini image API failed (HTTP ${response.status}).`);
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const imgPart = parts.find((p) => p?.inlineData?.data || p?.inline_data?.data);
  const inline = imgPart?.inlineData || imgPart?.inline_data;
  if (!inline?.data) {
    throw new Error("Image generation model returned no image bytes.");
  }
  return {
    base64: inline.data,
    mimeType: inline.mimeType || inline.mime_type || "image/png"
  };
}

/* Stage 4: Generate 9:16 2D Indian Cartoon Background */
app.post("/api/generate-background", rateLimit, requireKey, async (req, res) => {
  try {
    const prompt = String(req.body.prompt || "").trim().slice(0, 800);
    if (!prompt) {
      return res.status(400).json({ ok: false, error: "Background prompt is required." });
    }
    const aspectRatio = req.body.aspectRatio === "16:9" ? "16:9" : "9:16";
    const fullPrompt = `${INDIAN_STYLE_LOCK}. Vertical ${aspectRatio} background scene ONLY (no characters, no people): ${prompt}`;
    const img = await generateImageWithGemini(fullPrompt, aspectRatio);
    return res.json({ ok: true, ...img });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || "Background generation failed." });
  }
});

/* Stage 5: Generate Consistent 2D Indian Cartoon Character on Solid White Backdrop (for transparent cutout) */
app.post("/api/generate-character", rateLimit, requireKey, async (req, res) => {
  try {
    const prompt = String(req.body.prompt || "").trim().slice(0, 800);
    const name = String(req.body.name || "Character").trim().slice(0, 60);
    if (!prompt) {
      return res.status(400).json({ ok: false, error: "Character visual prompt is required." });
    }
    const fullPrompt = `${INDIAN_STYLE_LOCK}. Full-body single character portrait of ${name}: ${prompt}. Isolated cleanly centered on a pure flat solid white background (#FFFFFF) with no scenery and no shadows for transparent cutout.`;
    const img = await generateImageWithGemini(fullPrompt, "3:4");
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
