# Horror Animation Studio — AI Backend Proxy (Render + GitHub Pages)

The frontend stays hosted **free on GitHub Pages** (`https://bkravi9900.github.io/horror-animation-studio/`).
This containerized Node.js backend runs on **Render** (`render.yaml` at repository root) so `GEMINI_API_KEY` stays strictly server-side and is **never** exposed in frontend code.

## Active Models (December 2026)
- **Hindi Audio Transcription, Speakers & Scene Breakdown:** `gemini-2.5-flash` (`generateContent`)
- **`9:16` 2D Indian Cartoon Backgrounds & Characters:** `gemini-2.5-flash-image` (`generateContent` with `responseModalities: ["IMAGE"]` and `imageConfig.aspectRatio`)
  *(Note: Imagen 3 and Imagen 4 endpoints were shut down on August 17, 2026.)*

## One-Click Render Deployment (Free Plan)
1. Sign in to [Render](https://dashboard.render.com/) with GitHub.
2. Click **New → Blueprint** and select **`bkravi9900/horror-animation-studio`**.
3. Render automatically detects root **`render.yaml`** (`plan: free`, `region: singapore`, `runtime: docker`, `rootDir: backend`).
4. When prompted for **`GEMINI_API_KEY`**, paste your key from [Google AI Studio](https://aistudio.google.com/apikey) (`sync: false` keeps it out of Git).
5. Wait for the build and health check (`/api/health`) to turn **Live**, then copy your `https://horror-animation-studio-api.onrender.com` URL.
6. Open your GitHub Pages app → **AI** tab → paste that HTTPS URL → tap **Check Connection**.

## Local Docker Test
```bash
cd backend
docker build -t horror-studio-api .
docker run --rm -p 8080:8080 -e GEMINI_API_KEY=your_key_here horror-studio-api
```
