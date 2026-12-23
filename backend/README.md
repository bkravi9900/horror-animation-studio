# Horror Animation Studio — Automatic Audio-to-MP4 Backend (Render + GitHub Pages)

The frontend stays hosted **free on GitHub Pages** (`https://bkravi9900.github.io/horror-animation-studio/`).
This containerized Node.js + **FFmpeg** backend runs on **Render** (`render.yaml` at repository root) so `GEMINI_API_KEY` stays strictly server-side and is **never** exposed in frontend code.

## Active Models (December 2026)
- **Hindi Audio Understanding, Transcription & Storyboard:** `gemini-2.5-flash` (`generateContent`, uses Gemini Files API automatically for audio > 8 MB)
- **Consistent Character References & `9:16` 2D Indian Cartoon Scenes:** `gemini-2.5-flash-image` (`generateContent` with `responseModalities: ["IMAGE"]`, `imageConfig.aspectRatio`, and reference character images attached)
- **Server-Side Video Rendering:** `ffmpeg` (`1080×1920`, `24fps`, H.264 `yuv420p` + AAC `128k`, `-movflags +faststart`), animated camera moves (`zoompan`), lighting mood grades, transitions, optional low-volume procedural horror ambience, and Devanagari subtitles via `libass` + **Noto Sans Devanagari**.

## Async Audio-to-Video Endpoints
- `GET /api/health` — reports `aiConfigured`, `ffmpegAvailable`, `ffprobeAvailable`, `devanagariFontAvailable`, `videoGeneration` capability, and limits.
- `POST /api/jobs/generate-video` — accepts `multipart/form-data` (`audio` up to 50 MB, optional `title`, `includeMusic`, `burnSubtitles`, `maxScenes`). Immediately returns `202 Accepted` with `{ jobId, status, stages }`.
- `GET /api/jobs/:jobId` — live status across 5 stages (`audioAnalysis`, `storyUnderstanding`, `sceneCreation`, `animation`, `videoRendering`), storyboard summary, errors, and output metadata.
- `GET /api/jobs/:jobId/video` — streams finished MP4 with HTTP Range (`206 Partial Content`) support; add `?download=1` for attachment download.
- `DELETE /api/jobs/:jobId` — cancels running job or deletes temporary files.

Legacy endpoints (`/api/analyze-audio`, `/api/generate-background`, `/api/generate-character`) remain active for the AI Studio tab.

## Render Free Storage & Resource Notes
- Encodes **one scene clip at a time** and concatenates via `-c copy` to keep RAM usage low on Render Free (512 MB).
- Uses disk-based `multer.diskStorage` (never holds large audio/MP4 blobs in Node heap memory).
- Intermediate scene PNGs/clips are deleted immediately after final MP4 assembly; finished MP4s are stored on Render's ephemeral disk with a 2-hour TTL and `MAX_STORED_JOBS=8`. Download generated MP4s promptly (restarts/redeploys clear `/tmp`). For permanent retention later, add S3/Cloudflare R2 upload support.

## Local Docker Test
```bash
cd backend
docker build -t horror-studio-api .
docker run --rm -p 8080:8080 -e GEMINI_API_KEY=your_key_here horror-studio-api
```
