# Horror Animation Studio — AI Backend Proxy

GitHub Pages hosts only static frontend files, so secret AI API keys **must not** be placed inside `js/*.js`.

This lightweight Express backend keeps `GEMINI_API_KEY` strictly on the server and exposes:
- `GET /api/health` — checks connection & enabled capabilities (never exposes secrets)
- `POST /api/analyze-audio` — Hindi MP3/WAV transcription, speaker detection, dialogue/narration tagging, and `9:16` scene-by-scene JSON breakdown via Gemini
- `POST /api/generate-background` — consistent `9:16` 2D Indian cartoon background via Imagen
- `POST /api/generate-character` — full-body character illustration on solid white backdrop for transparent cutout

## Local Run
```bash
cd backend
npm install
cp .env.example .env
# Add GEMINI_API_KEY inside .env (never commit .env)
npm start
```

## Cloud Hosting Options
Deploy this `backend/` folder to any HTTPS Node.js host with `GEMINI_API_KEY` set as a server secret:
- **Google Cloud Run** (free tier / Starter Tier)
- **Render** / **Railway** / **Fly.io**

Then paste your backend HTTPS URL (for example `https://your-service.run.app`) into the **AI Studio** tab of the web app and tap **Check Connection**.
