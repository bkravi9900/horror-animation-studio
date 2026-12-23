/* Real AI Audio-to-Animation Pipeline Client
 * Talks ONLY to the configured HTTPS backend proxy (never stores secret API keys on GitHub Pages).
 */
(function (global) {
  "use strict";

  const BACKEND_URL_KEY = "horror_studio_ai_backend_url";
  const DEFAULT_BACKEND_URL = "https://horror-animation-studio-api.onrender.com";

  function getBackendUrl() {
    try {
      const saved = (localStorage.getItem(BACKEND_URL_KEY) || "").trim().replace(/\/+$/, "");
      return saved || DEFAULT_BACKEND_URL;
    } catch (_err) {
      return DEFAULT_BACKEND_URL;
    }
  }

  function setBackendUrl(url) {
    const clean = String(url || "").trim().replace(/\/+$/, "");
    try {
      if (clean) localStorage.setItem(BACKEND_URL_KEY, clean);
      else localStorage.removeItem(BACKEND_URL_KEY);
    } catch (_err) {
      // ignore storage errors
    }
    return clean || DEFAULT_BACKEND_URL;
  }

  function resetBackendUrl() {
    return setBackendUrl("");
  }

  function validateBackendUrl(raw) {
    const clean = String(raw || "").trim().replace(/\/+$/, "");
    if (!clean) throw new Error("Enter your backend HTTPS URL first (e.g., https://horror-animation-studio-api.onrender.com).");
    const u = new URL(clean);
    if (!["https:", "http:"].includes(u.protocol)) {
      throw new Error("Backend URL must start with https:// (or http://localhost for local testing).");
    }
    return clean;
  }

  async function checkHealth(url) {
    const base = validateBackendUrl(url || getBackendUrl());
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 65000) : null;
    try {
      const res = await fetch(`${base}/api/health`, {
        method: "GET",
        signal: controller ? controller.signal : undefined
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.ok) {
        throw new Error((data && data.error) || `Backend returned HTTP ${res.status}.`);
      }
      return {
        url: base,
        aiConfigured: Boolean(data.aiConfigured),
        ffmpegAvailable: Boolean(data.ffmpegAvailable),
        ffprobeAvailable: Boolean(data.ffprobeAvailable),
        rsvgAvailable: Boolean(data.rsvgAvailable),
        devanagariFontAvailable: Boolean(data.devanagariFontAvailable),
        imageProvider: data.imageProvider || "auto",
        maxUploadMb: Number(data.maxUploadMb) || 20,
        activeJobs: Number(data.activeJobs) || 0,
        jobTtlMinutes: Number(data.jobTtlMinutes) || 120,
        storageMode: data.storageMode || "ephemeral_disk",
        capabilities: data.capabilities || {},
        textModel: data.textModel || "",
        imageModel: data.imageModel || ""
      };
    } catch (err) {
      if (err && err.name === "AbortError") {
        throw new Error("Health check timed out after 65s. If Render Free is waking up, tap Check Connection again.");
      }
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /* Async automatic Audio -> Complete 1080x1920 9:16 Animated MP4 */
  async function startVideoJob(backendUrl, audioBlob, fileName, options = {}) {
    const base = validateBackendUrl(backendUrl);
    const fd = new FormData();
    fd.append("audio", audioBlob, fileName || "story.mp3");
    if (options.title) fd.append("title", options.title);
    fd.append("includeMusic", options.includeMusic === false ? "false" : "true");
    fd.append("burnSubtitles", options.burnSubtitles === false ? "false" : "true");
    if (options.maxScenes) fd.append("maxScenes", String(options.maxScenes));

    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 90000) : null;
    try {
      const res = await fetch(`${base}/api/jobs/generate-video`, {
        method: "POST",
        body: fd,
        signal: controller ? controller.signal : undefined
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.ok || !data.jobId) {
        if (res.status === 404) {
          throw new Error(
            "The live Render backend does not have /api/jobs/generate-video yet. Push & redeploy the updated backend Dockerfile to Render."
          );
        }
        throw new Error((data && data.error) || `Could not start video job (HTTP ${res.status}).`);
      }
      return data;
    } catch (err) {
      if (err && err.name === "AbortError") {
        throw new Error("Upload timed out while sending audio to backend. Check connection or try a smaller MP3.");
      }
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function getVideoJob(backendUrl, jobId) {
    const base = validateBackendUrl(backendUrl);
    const res = await fetch(`${base}/api/jobs/${encodeURIComponent(jobId)}`, { method: "GET" });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok) {
      const err = new Error((data && data.error) || `Failed to fetch job status (HTTP ${res.status}).`);
      err.httpStatus = res.status;
      throw err;
    }
    return data;
  }

  async function cancelVideoJob(backendUrl, jobId) {
    const base = validateBackendUrl(backendUrl);
    const res = await fetch(`${base}/api/jobs/${encodeURIComponent(jobId)}`, { method: "DELETE" });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok) {
      throw new Error((data && data.error) || `Failed to cancel job (HTTP ${res.status}).`);
    }
    return data;
  }

  function getVideoUrl(backendUrl, jobId, download = false) {
    const base = validateBackendUrl(backendUrl);
    return `${base}/api/jobs/${encodeURIComponent(jobId)}/video${download ? "?download=1" : ""}`;
  }

  /* Legacy synchronous helpers preserved for AI Studio tab */
  async function analyzeAudio(backendUrl, audioBlob, fileName, title = "") {
    const base = validateBackendUrl(backendUrl);
    const fd = new FormData();
    fd.append("audio", audioBlob, fileName || "story.mp3");
    if (title) fd.append("title", title);

    const res = await fetch(`${base}/api/analyze-audio`, {
      method: "POST",
      body: fd
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok || !data.story) {
      throw new Error((data && data.error) || `Audio analysis failed (HTTP ${res.status}).`);
    }
    return data.story;
  }

  function base64ToBlob(b64, mimeType = "image/png") {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mimeType });
  }

  async function generateBackground(backendUrl, prompt, aspectRatio = "9:16") {
    const base = validateBackendUrl(backendUrl);
    const res = await fetch(`${base}/api/generate-background`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, aspectRatio })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok || !data.base64) {
      throw new Error((data && data.error) || `Background generation failed (HTTP ${res.status}).`);
    }
    return base64ToBlob(data.base64, data.mimeType || "image/png");
  }

  async function generateCharacter(backendUrl, name, prompt) {
    const base = validateBackendUrl(backendUrl);
    const res = await fetch(`${base}/api/generate-character`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, prompt })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok || !data.base64) {
      throw new Error((data && data.error) || `Character generation failed (HTTP ${res.status}).`);
    }
    return base64ToBlob(data.base64, data.mimeType || "image/png");
  }

  /* Match AI character name with an existing reusable character (preserves uploaded PNGs like "बहू") */
  function matchExistingCharacter(characters, name) {
    const norm = String(name || "").trim().toLowerCase();
    if (!norm) return null;
    return characters.find((c) => String(c.name || "").trim().toLowerCase() === norm) || null;
  }

  global.StudioAIPipeline = {
    DEFAULT_BACKEND_URL,
    getBackendUrl,
    setBackendUrl,
    resetBackendUrl,
    validateBackendUrl,
    checkHealth,
    startVideoJob,
    getVideoJob,
    cancelVideoJob,
    getVideoUrl,
    analyzeAudio,
    generateBackground,
    generateCharacter,
    matchExistingCharacter
  };
})(window);
