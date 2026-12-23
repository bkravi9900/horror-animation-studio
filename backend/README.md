# Horror Animation Studio — Free Automatic Audio-to-MP4 Backend (Render + GitHub Pages)

The frontend stays hosted **free on GitHub Pages** (`https://bkravi9900.github.io/horror-animation-studio/`).
This containerized Node.js + **FFmpeg** + **librsvg** backend runs on **Render** (`render.yaml` at repository root) so `GEMINI_API_KEY` stays strictly server-side and is **never** exposed in frontend code.

## Zero-Billing Automatic Pipeline
1. **Hindi Audio Analysis (`ffprobe`):** Verifies exact duration, sample rate, and codec.
2. **Hindi Story Understanding (`gemini-3.5-flash-lite` free tier):** Transcribes narration/dialogue in Devanagari, extracts consistent characters (with locked visual DNA + archetype), emotions, camera moves, props, and contiguous timestamps spanning 100% of the audio. Auto-falls back from deprecated `gemini-2.5-flash` to `gemini-3.5-flash-lite` if needed.
3. **2D Indian Cartoon Scene Creation (`IMAGE_PROVIDER=auto`):**
   - If the configured Gemini API key has paid image quota, uses Gemini image generation.
   - If the key is on **Free Tier** (`429` / `limit: 0` / no billing), **automatically switches with zero charges** to the built-in **Free 2D Indian Cartoon Vector Engine** (`backend/cartoon-renderer.js` powered by `librsvg` / `rsvg-convert`), generating 12 distinct Indian horror locations (temple/मंदिर, village lane, haveli, forest, riverbank, kitchen, bedroom, courtyard, veranda, tea stall, road, cremation ground) and consistent articulated characters (`chudail`, `pujari`, `woman_saree`, `woman_kurti`, `man_kurta`, `elder_woman`, `boy`, `shadow_entity`) with separate A/B pose frames for real animation.
4. **Animation & MP4 Rendering (`ffmpeg` + `libass` + Noto Sans Devanagari):** Multi-plane parallax camera motion (`zoompan`), alternating animated pose/talk/hair frames, sinusoidal bob/walk/float/shake overlays, lighting mood grades, atmospheric effects (`fog`/`rain`/`flicker`/`lightning`), smooth transitions, balanced Devanagari subtitles, original uploaded Hindi audio at 100% clarity, and optional low-volume horror drone (`-20 dB`). Outputs verified `1080×1920`, `24fps`, H.264 `yuv420p` + AAC `128k` MP4 (`-movflags +faststart`).

## Async Endpoints
- `GET /api/health` — reports `aiConfigured`, `ffmpegAvailable`, `ffprobeAvailable`, `rsvgAvailable`, `devanagariFontAvailable`, `imageProvider`, and `capabilities`.
- `POST /api/jobs/generate-video` — `multipart/form-data` (`audio` up to 50 MB, optional `title`, `includeMusic`, `burnSubtitles`). Returns `202 Accepted` with `{ jobId, stages }`.
- `GET /api/jobs/:jobId` — live status across 5 stages, transcript/scenes summary, `visualEngine`, errors, and verified MP4 metadata.
- `GET /api/jobs/:jobId/video` — HTTP Range (`206`) MP4 stream; add `?download=1` for download.
- `DELETE /api/jobs/:jobId` — cancel or delete temp files.

## Render Free Storage Notes
- Encodes one scene clip at a time and concatenates via `-c copy` for low RAM on Render Free (512 MB).
- Finished MP4s are kept in `/tmp/horror-studio-jobs` for 2 hours (`MAX_STORED_JOBS=8`) and cleared on restart/redeploy.
