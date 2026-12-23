/* Shared Canvas 2D Renderer for Interactive Stage, Storyboard Playback & Video Export */
(function (global) {
  "use strict";

  const imgCache = new Map();

  function getCachedImage(src) {
    if (!src) return null;
    if (imgCache.has(src)) return imgCache.get(src);
    const img = new Image();
    img.crossOrigin = "anonymous";
    const entry = { img, loaded: false, failed: false };
    img.onload = () => {
      entry.loaded = true;
    };
    img.onerror = () => {
      entry.failed = true;
    };
    img.src = src;
    imgCache.set(src, entry);
    return entry;
  }

  function registerImageBlobUrl(key, objectUrl) {
    if (!key || !objectUrl) return Promise.resolve(null);
    if (imgCache.has(key)) {
      const old = imgCache.get(key);
      if (old.objectUrl && old.objectUrl !== objectUrl) {
        URL.revokeObjectURL(old.objectUrl);
      }
    }
    const img = new Image();
    const entry = { img, loaded: false, failed: false, objectUrl };
    imgCache.set(key, entry);
    return new Promise((resolve) => {
      img.onload = () => {
        entry.loaded = true;
        resolve(img);
      };
      img.onerror = () => {
        entry.failed = true;
        resolve(null);
      };
      img.src = objectUrl;
    });
  }

  async function ensureImageReady(key, src) {
    const entry = imgCache.get(key) || getCachedImage(src);
    if (!entry) return null;
    if (entry.loaded) return entry.img;
    if (entry.failed) return null;
    return await new Promise((resolve) => {
      const onLoad = () => { cleanup(); resolve(entry.img); };
      const onErr = () => { cleanup(); resolve(null); };
      const cleanup = () => {
        entry.img.removeEventListener("load", onLoad);
        entry.img.removeEventListener("error", onErr);
      };
      entry.img.addEventListener("load", onLoad);
      entry.img.addEventListener("error", onErr);
    });
  }

  function drawCover(ctx, img, w, h) {
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  function getLayerBounds(layer, w, h) {
    const baseSize = layer.kind === "character"
      ? Math.min(w * 0.56, h * 0.44)
      : Math.min(w * 0.30, h * 0.24);
    const s = Number(layer.scale) || 1;
    const bw = baseSize * (layer.kind === "character" ? 0.78 : 1.0) * s;
    const bh = baseSize * s;
    const cx = (Number(layer.x) ?? 0.5) * w;
    const cy = (Number(layer.y) ?? 0.62) * h;
    return { cx, cy, bw, bh, halfW: bw / 2, halfH: bh / 2 };
  }

  function getCameraTransform(camera, progress, time, w, h) {
    const p = Math.max(0, Math.min(1, progress));
    const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    let scale = 1.0;
    let tx = 0;
    let ty = 0;

    switch (camera) {
      case "zoomIn":
        scale = 1 + ease * 0.16;
        break;
      case "zoomOut":
        scale = 1.16 - ease * 0.16;
        break;
      case "panLeft":
        scale = 1.14;
        tx = (0.5 - ease) * w * 0.1;
        break;
      case "panRight":
        scale = 1.14;
        tx = (ease - 0.5) * w * 0.1;
        break;
      case "dramaticPush":
        scale = 1 + p * p * 0.26;
        ty = -p * p * h * 0.03;
        break;
      case "shake":
        scale = 1.08;
        tx = Math.sin(time * 27) * 5;
        ty = Math.cos(time * 31) * 4;
        break;
      default:
        break;
    }

    return { scale, tx, ty };
  }

  function getMotionOffsets(motion, localTime, duration, w) {
    let dx = 0;
    let dy = 0;
    let rot = 0;
    let alpha = 1;
    const p = Math.max(0, Math.min(1, localTime / Math.max(0.5, duration)));

    switch (motion) {
      case "bob":
        dy = Math.sin(localTime * 3.8) * 6;
        break;
      case "walkAcross":
        dx = (p - 0.5) * w * 0.36;
        dy = Math.abs(Math.sin(localTime * 7)) * -5;
        break;
      case "sway":
        rot = Math.sin(localTime * 2.2) * 0.06;
        break;
      case "shake":
        dx = Math.sin(localTime * 34) * 3.5;
        dy = Math.cos(localTime * 29) * 2.5;
        break;
      case "fadeIn":
        alpha = Math.min(1, localTime / 0.8);
        break;
      case "slideInLeft": {
        const s = Math.min(1, localTime / 0.9);
        const e = 1 - Math.pow(1 - s, 3);
        dx = -(1 - e) * w * 0.38;
        break;
      }
      case "slideInRight": {
        const s = Math.min(1, localTime / 0.9);
        const e = 1 - Math.pow(1 - s, 3);
        dx = (1 - e) * w * 0.38;
        break;
      }
      default:
        break;
    }

    return { dx, dy, rot, alpha };
  }

  function drawAtmosphere(ctx, effect, mood, w, h, time) {
    // Mood tint
    const moodColors = {
      nightBlue: "rgba(18, 36, 68, 0.32)",
      crimson: "rgba(130, 18, 24, 0.36)",
      warmLamp: "rgba(165, 108, 34, 0.22)",
      storm: "rgba(22, 34, 42, 0.38)",
      sepia: "rgba(110, 78, 40, 0.34)"
    };
    if (moodColors[mood]) {
      ctx.fillStyle = moodColors[mood];
      ctx.fillRect(0, 0, w, h);
    }

    // Effects
    if (effect === "fog") {
      const shift = Math.sin(time * 0.6) * w * 0.08;
      const g = ctx.createLinearGradient(0, h * 0.45, 0, h);
      g.addColorStop(0, "rgba(210, 222, 236, 0)");
      g.addColorStop(1, "rgba(210, 222, 236, 0.30)");
      ctx.fillStyle = g;
      ctx.fillRect(shift - w * 0.1, h * 0.45, w * 1.2, h * 0.55);
    } else if (effect === "rain") {
      ctx.save();
      ctx.strokeStyle = "rgba(205, 226, 250, 0.38)";
      ctx.lineWidth = Math.max(1.2, w / 640);
      const count = 95;
      for (let i = 0; i < count; i++) {
        const seed = i * 97.3;
        const rx = ((seed * 13 - time * 140) % (w + 120) + (w + 120)) % (w + 120) - 60;
        const ry = ((seed * 29 + time * 680) % (h + 80)) - 40;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 10, ry + 26);
        ctx.stroke();
      }
      ctx.restore();
    } else if (effect === "dust") {
      ctx.fillStyle = "rgba(255, 238, 195, 0.42)";
      for (let i = 0; i < 28; i++) {
        const mx = ((i * 113 + Math.sin(time * 0.8 + i) * 35) % w + w) % w;
        const my = ((i * 71 - time * 14) % h + h) % h;
        const r = 1.5 + (i % 3);
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (effect === "flicker") {
      const f = Math.sin(time * 24) * Math.cos(time * 13);
      if (f > 0.62) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
        ctx.fillRect(0, 0, w, h);
      }
    } else if (effect === "lightning") {
      const pulse = (time * 0.7) % 3.2;
      if (pulse > 2.95 || (pulse > 2.72 && pulse < 2.79)) {
        ctx.fillStyle = "rgba(230, 240, 255, 0.52)";
        ctx.fillRect(0, 0, w, h);
      }
    }

    // Subtle cinema vignette
    const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.68);
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(0, 0, 0, 0.58)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = String(text || "").split(/\s+/);
    const lines = [];
    let current = "";
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines.slice(0, 3);
  }

  function drawCaption(ctx, caption, w, h) {
    const text = (caption || "").trim();
    if (!text) return;

    const fontSize = Math.max(15, Math.round(Math.min(w, h) * 0.044));
    ctx.save();
    ctx.font = `600 ${fontSize}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const lines = wrapLines(ctx, text, w * 0.86);
    const lineH = fontSize * 1.32;
    const boxH = lines.length * lineH + fontSize * 0.7;
    const boxY = h - boxH - h * 0.045;

    ctx.fillStyle = "rgba(8, 10, 14, 0.66)";
    const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width), 120);
    const boxW = Math.min(w * 0.92, maxLineW + fontSize * 1.6);
    ctx.beginPath();
    ctx.roundRect((w - boxW) / 2, boxY, boxW, boxH, 10);
    ctx.fill();

    ctx.fillStyle = "#f4f1ea";
    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = 4;
    lines.forEach((line, i) => {
      ctx.fillText(line, w / 2, boxY + fontSize * 0.35 + lineH * (i + 0.5));
    });
    ctx.restore();
  }

  function renderSceneFrame(ctx, w, h, scene, context) {
    const time = context.time || 0;
    const duration = Math.max(1, Number(scene.duration) || 4);
    const progress = context.progress != null ? context.progress : (time % duration) / duration;
    const characters = context.characters || [];
    const backgrounds = context.backgrounds || [];
    const customProps = context.customProps || [];
    const selectedLayerId = context.selectedLayerId || null;
    const animateMotion = context.animateMotion !== false;

    ctx.save();
    ctx.fillStyle = "#090a0d";
    ctx.fillRect(0, 0, w, h);

    // Camera transform
    const cam = getCameraTransform(animateMotion ? scene.camera : "static", progress, time, w, h);
    ctx.save();
    ctx.translate(w / 2 + cam.tx, h / 2 + cam.ty);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-w / 2, -h / 2);

    // Background (no forced default horror preset fallback)
    const bgDef = scene.backgroundId && scene.backgroundId !== "solid"
      ? backgrounds.find((b) => b.id === scene.backgroundId)
      : null;
    if (bgDef && bgDef.src) {
      const entry = imgCache.get(bgDef.id) || getCachedImage(bgDef.src);
      if (entry && entry.loaded) {
        drawCover(ctx, entry.img, w, h);
      } else {
        ctx.fillStyle = scene.bgColor || "#141824";
        ctx.fillRect(0, 0, w, h);
      }
    } else {
      const baseHex = scene.bgColor || "#141824";
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, baseHex);
      grad.addColorStop(1, "#090b10");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Sorted layers
    const layers = [...(scene.layers || [])].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    for (const layer of layers) {
      const bounds = getLayerBounds(layer, w, h);
      const motion = animateMotion ? getMotionOffsets(layer.motion, time, duration, w) : { dx: 0, dy: 0, rot: 0, alpha: 1 };
      const isSelected = selectedLayerId && layer.id === selectedLayerId;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, (layer.opacity ?? 1) * motion.alpha));
      ctx.translate(bounds.cx + motion.dx, bounds.cy + motion.dy);
      ctx.rotate(((Number(layer.rotation) || 0) * Math.PI) / 180 + motion.rot);
      ctx.scale(layer.flipX ? -1 : 1, 1);

      if (layer.kind === "character") {
        const ch = characters.find((c) => c.id === layer.refId);
        if (ch) {
          if (ch.kind === "image" && ch.mediaId) {
            const entry = imgCache.get(ch.mediaId);
            if (entry && entry.loaded) {
              const iw = entry.img.naturalWidth || 1;
              const ih = entry.img.naturalHeight || 1;
              const fit = Math.min((bounds.bw * 1.35) / iw, bounds.bh / ih);
              const dw = iw * fit;
              const dh = ih * fit;
              ctx.drawImage(entry.img, -dw / 2, -dh / 2, dw, dh);
            }
          } else if (ch.dna && global.CartoonAssets) {
            const rigScale = bounds.bh / 260;
            ctx.scale(rigScale, rigScale);
            global.CartoonAssets.drawCartoonCharacter(ctx, ch.dna, {
              expression: layer.expression || "neutral",
              pose: layer.pose || "idle",
              time: animateMotion ? time : 0
            });
          }
        }
      } else if (layer.kind === "prop") {
        const custom = customProps.find((p) => p.id === layer.refId);
        if (custom && custom.mediaId) {
          const entry = imgCache.get(custom.mediaId);
          if (entry && entry.loaded) {
            const iw = entry.img.naturalWidth || 1;
            const ih = entry.img.naturalHeight || 1;
            const fit = Math.min(bounds.bw / iw, bounds.bh / ih) * 1.15;
            ctx.drawImage(entry.img, -(iw * fit) / 2, -(ih * fit) / 2, iw * fit, ih * fit);
          }
        } else if (global.CartoonAssets) {
          const pScale = bounds.bh / 145;
          ctx.scale(pScale, pScale);
          global.CartoonAssets.drawCartoonProp(ctx, layer.refId, animateMotion ? time : 0);
        }
      }

      ctx.restore();

      // Editor selection frame + resize handle
      if (isSelected) {
        ctx.save();
        ctx.translate(bounds.cx + motion.dx, bounds.cy + motion.dy);
        ctx.strokeStyle = "#f0656a";
        ctx.lineWidth = Math.max(2, w / 420);
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(-bounds.halfW, -bounds.halfH, bounds.bw, bounds.bh);
        ctx.setLineDash([]);
        // Bottom-right resize knob
        const kr = Math.max(8, Math.min(14, w / 68));
        ctx.fillStyle = "#b8292f";
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bounds.halfW, bounds.halfH, kr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore(); // camera transform

    // Atmospheric overlays
    drawAtmosphere(ctx, scene.effect || "none", scene.mood || "neutral", w, h, time);

    // Subtitle caption
    drawCaption(ctx, scene.caption, w, h);

    // Optional transition dip-to-black / fade-in overlay
    if (context.transitionAlpha > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(1, context.transitionAlpha)})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  global.StudioRenderer = {
    getCachedImage,
    registerImageBlobUrl,
    ensureImageReady,
    getLayerBounds,
    renderSceneFrame
  };
})(window);
