/* IndexedDB storage for custom uploaded Backgrounds, Transparent PNG Characters & Props */
(function (global) {
  "use strict";

  const DB_NAME = "horror_studio_media_v1";
  const STORE_NAME = "media_assets";
  const DB_VERSION = 1;

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in global)) {
        reject(new Error("IndexedDB is not available in this browser."));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("Could not open media store."));
    });
  }

  async function saveImage(id, blob, meta = {}) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put({
        id,
        blob,
        name: meta.name || id,
        kind: meta.kind || "asset",
        mimeType: meta.mimeType || blob.type || "image/png",
        savedAt: Date.now()
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error("Failed to save image locally."));
    });
  }

  async function loadImage(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error("Failed to load image."));
    });
  }

  async function deleteImage(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error("Failed to delete image."));
    });
  }

  /* Optional client-side background cutout: removes solid color matching top-left corner */
  async function removeSolidBackgroundToPng(fileOrBlob, tolerance = 46) {
    const url = URL.createObjectURL(fileOrBlob);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Could not decode image for background removal."));
        el.src = url;
      });

      const maxDim = 900;
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      if (w > maxDim || h > maxDim) {
        const s = maxDim / Math.max(w, h);
        w = Math.round(w * s);
        h = Math.round(h * s);
      }

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);

      const imageData = ctx.getImageData(0, 0, w, h);
      const d = imageData.data;

      // Sample corner color (top-left) as backdrop key
      const kr = d[0];
      const kg = d[1];
      const kb = d[2];
      const tolSq = tolerance * tolerance * 3;

      for (let i = 0; i < d.length; i += 4) {
        const dr = d[i] - kr;
        const dg = d[i + 1] - kg;
        const db = d[i + 2] - kb;
        const distSq = dr * dr + dg * dg + db * db;
        if (distSq <= tolSq) {
          d[i + 3] = 0;
        } else if (distSq <= tolSq * 1.65) {
          const factor = (Math.sqrt(distSq) - Math.sqrt(tolSq)) / (Math.sqrt(tolSq * 1.65) - Math.sqrt(tolSq));
          d[i + 3] = Math.round(d[i + 3] * Math.max(0, Math.min(1, factor)));
        }
      }

      ctx.putImageData(imageData, 0, 0);
      return await new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error("PNG conversion failed."))),
          "image/png"
        );
      });
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  global.StudioMediaStore = {
    saveImage,
    loadImage,
    deleteImage,
    removeSolidBackgroundToPng,
    downloadBlob
  };
})(window);
