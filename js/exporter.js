/* Local Browser Video Exporter using Canvas captureStream + MediaRecorder + Web Audio */
(function (global) {
  "use strict";

  let activeCancel = false;

  function pickSupportedMimeType() {
    if (typeof MediaRecorder === "undefined") return "";
    const candidates = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
      "video/mp4"
    ];
    for (const mime of candidates) {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    }
    return "";
  }

  function cancelExport() {
    activeCancel = true;
  }

  async function exportProjectVideo(project, context, onProgress) {
    if (typeof MediaRecorder === "undefined") {
      throw new Error("Video export is not supported in this browser. Try Chrome on Android or desktop.");
    }
    const mimeType = pickSupportedMimeType();
    if (!mimeType) {
      throw new Error("No supported video recording codec found on this device.");
    }

    activeCancel = false;
    const isVertical = project.aspect === "9:16";
    const width = isVertical ? 720 : 1280;
    const height = isVertical ? 1280 : 720;
    const fps = 30;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");

    // Preload all scene backgrounds and custom uploaded PNG characters/props
    for (const scene of project.scenes) {
      const bg = (context.backgrounds || []).find((b) => b.id === scene.backgroundId);
      if (bg && bg.src) {
        await global.StudioRenderer.ensureImageReady(bg.id, bg.src);
      }
      for (const layer of (scene.layers || [])) {
        if (layer.kind === "character") {
          const ch = (context.characters || []).find((c) => c.id === layer.refId);
          if (ch && ch.kind === "image" && ch.mediaId) {
            await global.StudioRenderer.ensureImageReady(ch.mediaId, "");
          }
        } else if (layer.kind === "prop") {
          const pr = (context.customProps || []).find((p) => p.id === layer.refId);
          if (pr && pr.mediaId) {
            await global.StudioRenderer.ensureImageReady(pr.mediaId, "");
          }
        }
      }
    }

    const canvasStream = canvas.captureStream(fps);
    const tracks = [...canvasStream.getVideoTracks()];

    // Optional audio mixing via Web Audio API
    let audioCtx = null;
    let audioSource = null;
    let audioEl = null;

    if (context.audioSrc) {
      try {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          audioCtx = new AudioCtx();
          if (audioCtx.state === "suspended") {
            await audioCtx.resume().catch(() => {});
          }
          const dest = audioCtx.createMediaStreamDestination();
          audioEl = new Audio();
          audioEl.crossOrigin = "anonymous";
          audioEl.src = context.audioSrc;
          audioEl.loop = Boolean(context.audioLoop);
          audioEl.volume = context.audioVolume ?? 0.8;
          audioSource = audioCtx.createMediaElementSource(audioEl);
          audioSource.connect(dest);
          const audioTrack = dest.stream.getAudioTracks()[0];
          if (audioTrack) tracks.push(audioTrack);
        }
      } catch (_err) {
        // Proceed with video-only export if audio source blocks CORS mixing
        audioEl = null;
      }
    }

    const combinedStream = new MediaStream(tracks);
    const chunks = [];
    const recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: 2_600_000
    });

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const stopPromise = new Promise((resolve, reject) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      recorder.onerror = (ev) => reject(ev.error || new Error("Video recorder encountered an error."));
    });

    const scenes = project.scenes || [];
    const totalDuration = Math.max(1, scenes.reduce((sum, s) => sum + Math.max(1, Number(s.duration) || 4), 0));

    recorder.start(200);
    if (audioEl) {
      audioEl.play().catch(() => {});
    }

    const startWall = performance.now();

    await new Promise((resolve) => {
      function tick() {
        if (activeCancel) {
          resolve();
          return;
        }
        const elapsed = (performance.now() - startWall) / 1000;
        if (elapsed >= totalDuration) {
          // Draw final frame
          const last = scenes[scenes.length - 1];
          global.StudioRenderer.renderSceneFrame(ctx, width, height, last, {
            time: Number(last.duration) || 4,
            progress: 1,
            characters: context.characters,
            backgrounds: context.backgrounds,
            customProps: context.customProps,
            animateMotion: true
          });
          resolve();
          return;
        }

        // Locate current scene
        let cursor = 0;
        let sceneIdx = 0;
        let localTime = 0;
        for (let i = 0; i < scenes.length; i++) {
          const d = Math.max(1, Number(scenes[i].duration) || 4);
          if (elapsed < cursor + d || i === scenes.length - 1) {
            sceneIdx = i;
            localTime = elapsed - cursor;
            break;
          }
          cursor += d;
        }

        const scene = scenes[sceneIdx];
        const dur = Math.max(1, Number(scene.duration) || 4);
        let transitionAlpha = 0;
        if (scene.transition === "fade" || scene.transition === "dip") {
          const edge = 0.35;
          if (localTime < edge) transitionAlpha = 1 - localTime / edge;
          else if (localTime > dur - edge) transitionAlpha = (localTime - (dur - edge)) / edge;
        }

        global.StudioRenderer.renderSceneFrame(ctx, width, height, scene, {
          time: localTime,
          progress: localTime / dur,
          transitionAlpha,
          characters: context.characters,
          backgrounds: context.backgrounds,
          customProps: context.customProps,
          animateMotion: true
        });

        if (onProgress) {
          onProgress({
            percent: Math.min(99, Math.round((elapsed / totalDuration) * 100)),
            sceneIndex: sceneIdx,
            sceneCount: scenes.length,
            elapsed,
            totalDuration
          });
        }

        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });

    if (audioEl) {
      audioEl.pause();
      audioEl.src = "";
    }
    recorder.stop();
    if (audioCtx) {
      audioCtx.close().catch(() => {});
    }
    canvasStream.getTracks().forEach((t) => t.stop());

    if (activeCancel) {
      throw new Error("Export cancelled.");
    }

    const blob = await stopPromise;
    const ext = mimeType.includes("mp4") ? "mp4" : "webm";
    const safeName = (project.title || "horror-animation").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return {
      blob,
      mimeType,
      filename: `${safeName || "horror-animation"}.${ext}`,
      hasAudio: Boolean(audioEl)
    };
  }

  global.StudioExporter = {
    exportProjectVideo,
    cancelExport,
    pickSupportedMimeType
  };
})(window);
