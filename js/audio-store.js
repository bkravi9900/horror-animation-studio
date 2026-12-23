/* Local IndexedDB audio blob persistence + waveform helper (no external APIs) */
(function (global) {
  const DB_NAME = "horror_animation_studio_audio_v1";
  const STORE_NAME = "audio_blobs";
  const DB_VERSION = 1;

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in global)) {
        reject(new Error("IndexedDB is not supported in this browser."));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "projectId" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("Failed to open audio database."));
    });
  }

  async function saveBlob(projectId, blob, fileName, mimeType) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put({
        projectId,
        blob,
        fileName,
        mimeType: mimeType || blob.type || "audio/mpeg",
        savedAt: Date.now()
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error("Could not save audio locally."));
    });
  }

  async function loadBlob(projectId) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(projectId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error("Could not read saved audio."));
    });
  }

  async function deleteBlob(projectId) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.delete(projectId);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error("Could not remove saved audio."));
    });
  }

  function generateHorrorDroneWav(durationSeconds = 3.5) {
    const sampleRate = 22050;
    const numSamples = Math.floor(sampleRate * durationSeconds);
    const numChannels = 1;
    const bytesPerSample = 2;
    const dataSize = numSamples * numChannels * bytesPerSample;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    const writeString = (offset, str) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeString(0, "RIFF");
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, "WAVE");
    writeString(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
    view.setUint16(32, numChannels * bytesPerSample, true);
    view.setUint16(34, 16, true);
    writeString(36, "data");
    view.setUint32(40, dataSize, true);

    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      const env = Math.min(1, t / 0.45) * Math.min(1, (durationSeconds - t) / 0.65);
      const low = Math.sin(2 * Math.PI * 55 * t) * 0.42;
      const dissonant = Math.sin(2 * Math.PI * 58.3 * t) * 0.25;
      const shimmer = Math.sin(2 * Math.PI * 165.4 * t) * (0.08 + 0.05 * Math.sin(2 * Math.PI * 1.4 * t));
      const rumble = (Math.random() * 2 - 1) * 0.03;
      const sample = Math.max(-1, Math.min(1, (low + dissonant + shimmer + rumble) * env));
      view.setInt16(44 + i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    }

    return new Blob([buffer], { type: "audio/wav" });
  }

  async function drawWaveformFromArrayBuffer(canvas, arrayBuffer) {
    if (!canvas) return false;
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) {
      drawFallbackWaveform(canvas, "Waveform preview unavailable");
      return false;
    }

    let ctx;
    try {
      ctx = new AudioCtx();
      const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
      const channel = decoded.getChannelData(0);
      renderBars(canvas, channel);
      return true;
    } catch (_err) {
      drawFallbackWaveform(canvas, "Audio ready (waveform decode skipped)");
      return false;
    } finally {
      if (ctx && typeof ctx.close === "function") {
        ctx.close().catch(() => {});
      }
    }
  }

  function renderBars(canvas, samples) {
    const g = canvas.getContext("2d");
    if (!g) return;
    const w = canvas.width;
    const h = canvas.height;
    g.clearRect(0, 0, w, h);

    g.fillStyle = "#0b0c0f";
    g.fillRect(0, 0, w, h);

    const bars = 72;
    const step = Math.max(1, Math.floor(samples.length / bars));
    const barGap = 2;
    const barW = Math.max(2, (w - barGap * (bars - 1)) / bars);

    g.fillStyle = "#b8292f";
    for (let i = 0; i < bars; i++) {
      let peak = 0;
      const start = i * step;
      const end = Math.min(samples.length, start + step);
      for (let j = start; j < end; j++) {
        const v = Math.abs(samples[j]);
        if (v > peak) peak = v;
      }
      const barH = Math.max(4, peak * (h - 16));
      const x = i * (barW + barGap);
      const y = (h - barH) / 2;
      g.fillRect(x, y, barW, barH);
    }

    g.strokeStyle = "rgba(236, 233, 228, 0.12)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    g.stroke();
  }

  function drawFallbackWaveform(canvas, label) {
    if (!canvas) return;
    const g = canvas.getContext("2d");
    if (!g) return;
    const w = canvas.width;
    const h = canvas.height;
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#0b0c0f";
    g.fillRect(0, 0, w, h);

    g.fillStyle = "rgba(184, 41, 47, 0.45)";
    const bars = 56;
    const gap = 3;
    const barW = Math.max(2, (w - gap * (bars - 1)) / bars);
    for (let i = 0; i < bars; i++) {
      const pseudo = Math.abs(Math.sin(i * 0.48) * Math.cos(i * 0.19));
      const barH = Math.max(6, pseudo * (h - 32));
      g.fillRect(i * (barW + gap), (h - barH) / 2, barW, barH);
    }

    if (label) {
      g.fillStyle = "rgba(236, 233, 228, 0.78)";
      g.font = "12px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText(label, w / 2, h - 10);
    }
  }

  global.StudioAudioStore = {
    saveBlob,
    loadBlob,
    deleteBlob,
    generateHorrorDroneWav,
    drawWaveformFromArrayBuffer,
    drawFallbackWaveform
  };
})(window);
