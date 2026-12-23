/* Horror Animation Studio v2 — 2D Indian Cartoon Scene-Building Controller */
(function () {
  "use strict";

  const STORAGE_KEY = "horror_animation_studio_state_v2";
  const LEGACY_KEY = "horror_animation_studio_state_v1";

  const CA = window.CartoonAssets;
  const R = window.StudioRenderer;
  const MS = window.StudioMediaStore;
  const AS = window.StudioAudioStore;
  const EX = window.StudioExporter;

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatBytes(bytes) {
    if (!bytes || isNaN(bytes)) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function createDefaultState() {
    const projectId = uid("proj");
    return {
      version: 2,
      activeTab: "editor",
      activeProjectId: projectId,
      activeSceneIndex: 0,
      selectedLayerId: null,
      migratedTo916v1: true,
      bgFilter: "All",
      propFilter: "All",
      customBackgrounds: [], // { id, name, category: 'Custom', mediaId }
      customProps: [],       // { id, name, category, mediaId }
      characters: JSON.parse(JSON.stringify(CA.DEFAULT_CHARACTERS)),
      projects: [
        {
          id: projectId,
          title: "Haveli Ka Darwaza",
          genre: "Indian Cartoon Horror",
          aspect: "9:16",
          notes: "Late night in the village, the old haveli door opens by itself.",
          updatedAt: Date.now(),
          audio: null,
          scenes: [
            {
              id: uid("scn"),
              title: "Village Lane at Night",
              duration: 5,
              backgroundId: "ind_village",
              camera: "zoomIn",
              mood: "nightBlue",
              effect: "fog",
              transition: "fade",
              caption: "Dadi told Raju never to look toward the old haveli after 11 PM.",
              layers: [
                {
                  id: uid("lyr"),
                  kind: "character",
                  refId: "char_dadi",
                  x: 0.34,
                  y: 0.67,
                  scale: 0.96,
                  rotation: 0,
                  flipX: false,
                  zIndex: 1,
                  opacity: 1,
                  expression: "worried",
                  pose: "idle",
                  motion: "bob"
                },
                {
                  id: uid("lyr"),
                  kind: "character",
                  refId: "char_raju",
                  x: 0.54,
                  y: 0.72,
                  scale: 0.76,
                  rotation: 0,
                  flipX: false,
                  zIndex: 2,
                  opacity: 1,
                  expression: "suspicious",
                  pose: "pointing",
                  motion: "bob"
                },
                {
                  id: uid("lyr"),
                  kind: "prop",
                  refId: "prop_lantern",
                  x: 0.22,
                  y: 0.76,
                  scale: 0.62,
                  rotation: 0,
                  flipX: false,
                  zIndex: 3,
                  opacity: 1,
                  motion: "sway"
                }
              ]
            },
            {
              id: uid("scn"),
              title: "Strange Sound in Kitchen",
              duration: 5,
              backgroundId: "ind_kitchen",
              camera: "panRight",
              mood: "warmLamp",
              effect: "flicker",
              transition: "dip",
              caption: "Ananya heard the steel thali rattle when nobody was in the kitchen.",
              layers: [
                {
                  id: uid("lyr"),
                  kind: "prop",
                  refId: "prop_table",
                  x: 0.68,
                  y: 0.78,
                  scale: 1.15,
                  rotation: 0,
                  flipX: false,
                  zIndex: 1,
                  opacity: 1,
                  motion: "none"
                },
                {
                  id: uid("lyr"),
                  kind: "prop",
                  refId: "prop_chai",
                  x: 0.63,
                  y: 0.67,
                  scale: 0.48,
                  rotation: 0,
                  flipX: false,
                  zIndex: 2,
                  opacity: 1,
                  motion: "bob"
                },
                {
                  id: uid("lyr"),
                  kind: "prop",
                  refId: "prop_samosa",
                  x: 0.75,
                  y: 0.69,
                  scale: 0.56,
                  rotation: 0,
                  flipX: false,
                  zIndex: 2,
                  opacity: 1,
                  motion: "none"
                },
                {
                  id: uid("lyr"),
                  kind: "character",
                  refId: "char_ananya",
                  x: 0.36,
                  y: 0.68,
                  scale: 1.0,
                  rotation: 0,
                  flipX: false,
                  zIndex: 3,
                  opacity: 1,
                  expression: "scared",
                  pose: "scared",
                  motion: "shake"
                }
              ]
            },
            {
              id: uid("scn"),
              title: "The Ajar Haveli Door",
              duration: 5,
              backgroundId: "ind_haveli",
              camera: "dramaticPush",
              mood: "crimson",
              effect: "lightning",
              transition: "fade",
              caption: "Through the cracked doorway, someone smiled in the darkness.",
              layers: [
                {
                  id: uid("lyr"),
                  kind: "prop",
                  refId: "prop_door_ajar",
                  x: 0.52,
                  y: 0.55,
                  scale: 1.15,
                  rotation: 0,
                  flipX: false,
                  zIndex: 1,
                  opacity: 1,
                  motion: "none"
                },
                {
                  id: uid("lyr"),
                  kind: "character",
                  refId: "char_shadow_elder",
                  x: 0.56,
                  y: 0.58,
                  scale: 0.85,
                  rotation: 0,
                  flipX: false,
                  zIndex: 2,
                  opacity: 0.92,
                  expression: "shocked",
                  pose: "idle",
                  motion: "fadeIn"
                },
                {
                  id: uid("lyr"),
                  kind: "character",
                  refId: "char_aarav",
                  x: 0.28,
                  y: 0.69,
                  scale: 1.05,
                  rotation: 0,
                  flipX: false,
                  zIndex: 3,
                  opacity: 1,
                  expression: "shocked",
                  pose: "pointing",
                  motion: "slideInLeft"
                }
              ]
            }
          ]
        }
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.projects) && parsed.projects.length > 0) {
          parsed.customBackgrounds = parsed.customBackgrounds || [];
          parsed.customProps = parsed.customProps || [];
          parsed.characters = Array.isArray(parsed.characters) && parsed.characters.length
            ? parsed.characters
            : JSON.parse(JSON.stringify(CA.DEFAULT_CHARACTERS));
          if (!parsed.projects.some((p) => p.id === parsed.activeProjectId)) {
            parsed.activeProjectId = parsed.projects[0].id;
          }
          if (!parsed.migratedTo916v1) {
            const active = parsed.projects.find((p) => p.id === parsed.activeProjectId) || parsed.projects[0];
            if (active) active.aspect = "9:16";
            parsed.migratedTo916v1 = true;
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
            } catch (_e) {
              // Keep in memory if quota full
            }
          }
          return parsed;
        }
      }
      // Migrate legacy v1 state seamlessly if present
      const oldRaw = localStorage.getItem(LEGACY_KEY);
      if (oldRaw) {
        const old = JSON.parse(oldRaw);
        const fresh = createDefaultState();
        if (old && Array.isArray(old.projects) && old.projects.length) {
          const migrated = old.projects.map((p) => ({
            ...p,
            scenes: (p.scenes || []).map((s) => ({
              id: s.id || uid("scn"),
              title: s.title || "Scene",
              duration: Number(s.duration) || 4,
              backgroundId: s.backdropId || s.backgroundId || "ind_village",
              camera: s.camera || "zoomIn",
              mood: s.mood === "cold" ? "nightBlue" : s.mood || "neutral",
              effect: s.effect || "fog",
              transition: s.transition || "fade",
              caption: s.caption || "",
              layers: Array.isArray(s.layers) ? s.layers : []
            }))
          }));
          fresh.projects = [...migrated, ...fresh.projects];
        }
        return fresh;
      }
    } catch (_err) {
      // Fallback to default
    }
    return createDefaultState();
  }

  let state = loadState();
  let currentAudioObjectUrl = null;
  let stagePlaying = false;
  let stageRaf = null;
  let stageStartTime = 0;
  let previewPlaying = false;
  let previewRaf = null;
  let previewStart = 0;
  let previewPausedAt = 0;
  let dragState = null;
  let statusTimeout = null;
  let exportVideoUrl = null;

  // Map for custom uploaded/generated image blob URLs so thumbnails render cleanly
  const customUrlMap = new Map();

  const els = {
    activeProjectLabel: document.getElementById("active-project-label"),
    statusBanner: document.getElementById("status-banner"),
    btnHeaderNewProject: document.getElementById("btn-header-new-project"),
    navTabs: Array.from(document.querySelectorAll(".nav-tab")),
    bottomNavBtns: Array.from(document.querySelectorAll(".bottom-nav-btn")),
    panels: {
      projects: document.getElementById("panel-projects"),
      audio: document.getElementById("panel-audio"),
      editor: document.getElementById("panel-editor"),
      library: document.getElementById("panel-library"),
      storyboard: document.getElementById("panel-storyboard"),
      ai: document.getElementById("panel-ai")
    },

    // Projects
    statProjects: document.getElementById("stat-projects"),
    statScenes: document.getElementById("stat-scenes"),
    statCharacters: document.getElementById("stat-characters"),
    statRuntime: document.getElementById("stat-runtime"),
    createProjectForm: document.getElementById("create-project-form"),
    projectTitleInput: document.getElementById("project-title-input"),
    projectGenreInput: document.getElementById("project-genre-input"),
    projectAspectInput: document.getElementById("project-aspect-input"),
    projectNotesInput: document.getElementById("project-notes-input"),
    projectsCountLabel: document.getElementById("projects-count-label"),
    projectsList: document.getElementById("projects-list"),

    // Audio
    audioModeFile: document.getElementById("audio-mode-file"),
    audioModeUrl: document.getElementById("audio-mode-url"),
    audioFilePane: document.getElementById("audio-file-pane"),
    audioUrlPane: document.getElementById("audio-url-pane"),
    audioDropzone: document.getElementById("audio-dropzone"),
    audioFileInput: document.getElementById("audio-file-input"),
    btnGenerateDemoAudio: document.getElementById("btn-generate-demo-audio"),
    audioUrlForm: document.getElementById("audio-url-form"),
    audioUrlInput: document.getElementById("audio-url-input"),
    audioFeedback: document.getElementById("audio-feedback"),
    btnRemoveAudio: document.getElementById("btn-remove-audio"),
    audioEmptyState: document.getElementById("audio-empty-state"),
    audioProjectName: document.getElementById("audio-project-name"),
    audioPlayerArea: document.getElementById("audio-player-area"),
    audioTrackTitle: document.getElementById("audio-track-title"),
    audioTrackDetails: document.getElementById("audio-track-details"),
    audioSourceBadge: document.getElementById("audio-source-badge"),
    audioWaveform: document.getElementById("audio-waveform"),
    audioElement: document.getElementById("studio-audio-element"),
    audioVolumeRange: document.getElementById("audio-volume-range"),
    audioVolumeLabel: document.getElementById("audio-volume-label"),
    audioLoopToggle: document.getElementById("audio-loop-toggle"),

    // Studio Editor
    btnAddScene: document.getElementById("btn-add-scene"),
    editorSceneStrip: document.getElementById("editor-scene-strip"),
    editorStageBox: document.getElementById("editor-stage-box"),
    editorCanvas: document.getElementById("editor-canvas"),
    btnStagePlay: document.getElementById("btn-stage-play"),
    btnPrevScene: document.getElementById("btn-prev-scene"),
    btnNextScene: document.getElementById("btn-next-scene"),
    btnDuplicateScene: document.getElementById("btn-duplicate-scene"),
    btnDeleteScene: document.getElementById("btn-delete-scene"),

    // Layer Inspector
    layerInspector: document.getElementById("layer-inspector"),
    stageEmptyHint: document.getElementById("stage-empty-hint"),
    inspectorName: document.getElementById("inspector-name"),
    btnLayerBack: document.getElementById("btn-layer-back"),
    btnLayerFront: document.getElementById("btn-layer-front"),
    btnLayerFlip: document.getElementById("btn-layer-flip"),
    btnLayerDup: document.getElementById("btn-layer-dup"),
    btnLayerRemove: document.getElementById("btn-layer-remove"),
    inpLayerScale: document.getElementById("inp-layer-scale"),
    lblLayerScale: document.getElementById("lbl-layer-scale"),
    inpLayerRot: document.getElementById("inp-layer-rot"),
    lblLayerRot: document.getElementById("lbl-layer-rot"),
    inpLayerOpacity: document.getElementById("inp-layer-opacity"),
    lblLayerOpacity: document.getElementById("lbl-layer-opacity"),
    inpLayerMotion: document.getElementById("inp-layer-motion"),
    inspectorCharControls: document.getElementById("inspector-char-controls"),
    expressionChips: document.getElementById("expression-chips"),
    poseChips: document.getElementById("pose-chips"),

    // Studio Dock
    dockTabs: Array.from(document.querySelectorAll(".dock-tab")),
    dockPanes: {
      bg: document.getElementById("dock-bg"),
      chars: document.getElementById("dock-chars"),
      props: document.getElementById("dock-props"),
      scene: document.getElementById("dock-scene"),
      layers: document.getElementById("dock-layers")
    },
    bgFilterChips: document.getElementById("bg-filter-chips"),
    editorBgPicker: document.getElementById("editor-bg-picker"),
    quickBgUpload: document.getElementById("quick-bg-upload"),
    btnSceneBgUploadLabel: document.getElementById("btn-scene-bg-upload-label"),
    sceneBgColorInput: document.getElementById("scene-bg-color-input"),
    btnClearSceneBg: document.getElementById("btn-clear-scene-bg"),
    btnToggleAspect: document.getElementById("btn-toggle-aspect"),
    btnOpenBgGen: document.getElementById("btn-open-bg-gen"),
    editorCharTray: document.getElementById("editor-char-tray"),
    btnGotoCharLib: document.getElementById("btn-goto-char-lib"),
    propFilterChips: document.getElementById("prop-filter-chips"),
    editorPropTray: document.getElementById("editor-prop-tray"),
    btnGotoPropLib: document.getElementById("btn-goto-prop-lib"),
    sceneTitleInput: document.getElementById("scene-title-input"),
    sceneDurationInput: document.getElementById("scene-duration-input"),
    sceneCameraSelect: document.getElementById("scene-camera-select"),
    sceneMoodSelect: document.getElementById("scene-mood-select"),
    sceneEffectSelect: document.getElementById("scene-effect-select"),
    sceneTransitionSelect: document.getElementById("scene-transition-select"),
    sceneCaptionInput: document.getElementById("scene-caption-input"),
    layersList: document.getElementById("layers-list"),

    // Library
    libTabs: Array.from(document.querySelectorAll("[data-lib]")),
    libPanes: {
      chars: document.getElementById("lib-pane-chars"),
      props: document.getElementById("lib-pane-props"),
      bgs: document.getElementById("lib-pane-bgs")
    },
    builderCharPreview: document.getElementById("builder-char-preview"),
    createCharacterForm: document.getElementById("create-character-form"),
    charNameInput: document.getElementById("char-name-input"),
    charRoleInput: document.getElementById("char-role-input"),
    charOutfitInput: document.getElementById("char-outfit-input"),
    charSkinInput: document.getElementById("char-skin-input"),
    charPrimaryInput: document.getElementById("char-primary-input"),
    charSecondaryInput: document.getElementById("char-secondary-input"),
    charGlassesInput: document.getElementById("char-glasses-input"),
    charBindiInput: document.getElementById("char-bindi-input"),
    charMustacheInput: document.getElementById("char-mustache-input"),
    charNotesInput: document.getElementById("char-notes-input"),
    btnDownloadCharPng: document.getElementById("btn-download-char-png"),
    uploadCharForm: document.getElementById("upload-char-form"),
    uploadCharName: document.getElementById("upload-char-name"),
    uploadCharCutout: document.getElementById("upload-char-cutout"),
    uploadCharFile: document.getElementById("upload-char-file"),
    charactersCountLabel: document.getElementById("characters-count-label"),
    charactersGrid: document.getElementById("characters-grid"),
    uploadPropName: document.getElementById("upload-prop-name"),
    uploadPropCat: document.getElementById("upload-prop-cat"),
    uploadPropCutout: document.getElementById("upload-prop-cutout"),
    uploadPropFile: document.getElementById("upload-prop-file"),
    propsCountLabel: document.getElementById("props-count-label"),
    libraryPropsGrid: document.getElementById("library-props-grid"),
    genBgForm: document.getElementById("gen-bg-form"),
    genBgName: document.getElementById("gen-bg-name"),
    genBgType: document.getElementById("gen-bg-type"),
    genBgTime: document.getElementById("gen-bg-time"),
    genBgWeather: document.getElementById("gen-bg-weather"),
    uploadBgName: document.getElementById("upload-bg-name"),
    uploadBgFile: document.getElementById("upload-bg-file"),
    bgsCountLabel: document.getElementById("bgs-count-label"),
    libraryBgsGrid: document.getElementById("library-bgs-grid"),

    // Storyboard & Export
    btnPlayStoryboard: document.getElementById("btn-play-storyboard"),
    btnExportVideo: document.getElementById("btn-export-video"),
    sbSummaryProject: document.getElementById("sb-summary-project"),
    sbSummaryScenes: document.getElementById("sb-summary-scenes"),
    sbSummaryDuration: document.getElementById("sb-summary-duration"),
    sbSummaryAudio: document.getElementById("sb-summary-audio"),
    storyboardGrid: document.getElementById("storyboard-grid"),

    // Preview Modal
    previewModal: document.getElementById("preview-modal"),
    btnClosePreview: document.getElementById("btn-close-preview"),
    previewStageBox: document.getElementById("preview-stage-box"),
    previewCanvas: document.getElementById("preview-canvas"),
    previewProgressFill: document.getElementById("preview-progress-fill"),
    previewTimeLabel: document.getElementById("preview-time-label"),
    previewAudioStatus: document.getElementById("preview-audio-status"),
    btnRestartPreview: document.getElementById("btn-restart-preview"),
    btnTogglePreviewPlay: document.getElementById("btn-toggle-preview-play"),

    // Export Modal
    exportModal: document.getElementById("export-modal"),
    btnCloseExport: document.getElementById("btn-close-export"),
    exportProgressArea: document.getElementById("export-progress-area"),
    exportStatusText: document.getElementById("export-status-text"),
    exportProgressFill: document.getElementById("export-progress-fill"),
    btnCancelExport: document.getElementById("btn-cancel-export"),
    exportDoneArea: document.getElementById("export-done-area"),
    exportResultVideo: document.getElementById("export-result-video"),
    exportResultMeta: document.getElementById("export-result-meta"),
    btnDownloadVideo: document.getElementById("btn-download-video"),
    exportErrorArea: document.getElementById("export-error-area"),

    // Quick Cast Upload & Naming Modal
    quickCharUpload: document.getElementById("quick-char-upload"),
    charUploadModal: document.getElementById("char-upload-modal"),
    btnCancelCharUpload: document.getElementById("btn-cancel-char-upload"),
    modalCharUploadPreview: document.getElementById("modal-char-upload-preview"),
    modalCharUploadForm: document.getElementById("modal-char-upload-form"),
    modalCharUploadName: document.getElementById("modal-char-upload-name"),
    modalCharUploadCutout: document.getElementById("modal-char-upload-cutout"),
    btnModalSaveAddChar: document.getElementById("btn-modal-save-add-char"),

    // AI Audio-to-Animation Studio
    aiStatusBadge: document.getElementById("ai-status-badge"),
    aiBackendForm: document.getElementById("ai-backend-form"),
    aiBackendUrlInput: document.getElementById("ai-backend-url-input"),
    btnAiDisconnect: document.getElementById("btn-ai-disconnect"),
    aiConnectionMsg: document.getElementById("ai-connection-msg"),
    aiAudioStatus: document.getElementById("ai-audio-status"),
    btnAiGotoAudio: document.getElementById("btn-ai-goto-audio"),
    aiOptGenBgs: document.getElementById("ai-opt-gen-bgs"),
    aiOptGenChars: document.getElementById("ai-opt-gen-chars"),
    btnAiGenerate: document.getElementById("btn-ai-generate"),
    aiRunStatus: document.getElementById("ai-run-status"),
    aiChecklist: document.getElementById("ai-pipeline-checklist"),
    aiTranscriptWrap: document.getElementById("ai-transcript-wrap"),
    aiTranscriptList: document.getElementById("ai-transcript-list"),

    // Audio Tab Automatic AI Video (1080x1920 MP4)
    avBackendBadge: document.getElementById("av-backend-badge"),
    avBackendMsg: document.getElementById("av-backend-msg"),
    avOptMusic: document.getElementById("av-opt-music"),
    avOptSubs: document.getElementById("av-opt-subs"),
    btnGenerateAiVideo: document.getElementById("btn-generate-ai-video"),
    btnCancelAiVideo: document.getElementById("btn-cancel-ai-video"),
    avProgressWrap: document.getElementById("av-progress-wrap"),
    avProgressMessage: document.getElementById("av-progress-message"),
    avProgressMeta: document.getElementById("av-progress-meta"),
    avProgressFill: document.getElementById("av-progress-fill"),
    avStagesList: document.getElementById("av-stages-list"),
    avErrorBox: document.getElementById("av-error-box"),
    avResultWrap: document.getElementById("av-result-wrap"),
    avResultTitle: document.getElementById("av-result-title"),
    avResultVideo: document.getElementById("av-result-video"),
    avResultMeta: document.getElementById("av-result-meta"),
    avStorageNote: document.getElementById("av-storage-note"),
    btnDownloadAiMp4: document.getElementById("btn-download-ai-mp4"),
    avStorySummary: document.getElementById("av-story-summary"),
    avStorySummaryTitle: document.getElementById("av-story-summary-title"),
    avStorySummaryBody: document.getElementById("av-story-summary-body")
  };

  let pendingCharUpload = null; // { file, previewUrl }
  let aiHealth = {
    checking: true,
    connected: false,
    aiConfigured: false,
    ffmpegAvailable: false,
    ffprobeAvailable: false,
    devanagariFontAvailable: false,
    url: "",
    capabilities: {}
  };
  let videoJobPollTimer = null;
  let activeVideoJobId = null;
  let activeVideoJobData = null;
  let videoJobBusy = false;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      showBanner("Storage limit reached — latest changes kept in memory.", "error");
    }
  }

  function showBanner(message, type = "") {
    els.statusBanner.textContent = message;
    els.statusBanner.className = "status-banner" + (type ? ` is-${type}` : "");
    els.statusBanner.hidden = false;
    clearTimeout(statusTimeout);
    statusTimeout = setTimeout(() => {
      els.statusBanner.hidden = true;
    }, 3400);
  }

  function getActiveProject() {
    return state.projects.find((p) => p.id === state.activeProjectId) || state.projects[0];
  }

  function getActiveScene() {
    const proj = getActiveProject();
    if (!proj.scenes.length) {
      proj.scenes.push(makeBlankScene(1));
    }
    if (state.activeSceneIndex < 0 || state.activeSceneIndex >= proj.scenes.length) {
      state.activeSceneIndex = 0;
    }
    return proj.scenes[state.activeSceneIndex];
  }

  function getAllBackgrounds() {
    const custom = (state.customBackgrounds || []).map((bg) => ({
      ...bg,
      src: customUrlMap.get(bg.mediaId) || bg.src || ""
    }));
    return [...custom, ...CA.BUILTIN_BACKGROUNDS];
  }

  function getAllProps() {
    const custom = (state.customProps || []).map((pr) => ({
      ...pr,
      isCustom: true,
      src: customUrlMap.get(pr.mediaId) || ""
    }));
    return [...custom, ...CA.BUILTIN_PROPS];
  }

  function getCharacterThumb(ch) {
    if (ch.kind === "image" && ch.mediaId) {
      return customUrlMap.get(ch.mediaId) || "";
    }
    return CA.renderCharacterToDataUrl(ch.dna || CA.DEFAULT_CHARACTERS[0].dna, { expression: "neutral", pose: "idle" });
  }

  function getPropThumb(pr) {
    if (pr.isCustom && pr.mediaId) {
      return customUrlMap.get(pr.mediaId) || "";
    }
    return CA.renderPropToDataUrl(pr.id);
  }

  function getSelectedLayer() {
    const scene = getActiveScene();
    return (scene.layers || []).find((l) => l.id === state.selectedLayerId) || null;
  }

  function totalRuntime(project) {
    return (project.scenes || []).reduce((sum, s) => sum + Math.max(1, Number(s.duration) || 4), 0);
  }

  function makeBlankScene(num) {
    return {
      id: uid("scn"),
      title: `Scene ${num}`,
      duration: 4,
      backgroundId: "solid",
      bgColor: "#141824",
      camera: "zoomIn",
      mood: "neutral",
      effect: "none",
      transition: "fade",
      caption: "",
      layers: []
    };
  }

  function getLayerDisplayName(layer) {
    if (layer.kind === "character") {
      const ch = state.characters.find((c) => c.id === layer.refId);
      return ch ? ch.name : "Character";
    }
    const pr = getAllProps().find((p) => p.id === layer.refId);
    return pr ? pr.name : "Prop";
  }

  function getCanvasSizeForAspect(aspect) {
    return aspect === "9:16" ? { w: 540, h: 960 } : { w: 960, h: 540 };
  }

  function getRenderContext(selectedLayerId = null) {
    return {
      characters: state.characters,
      backgrounds: getAllBackgrounds(),
      customProps: state.customProps,
      selectedLayerId
    };
  }

  function isImageFile(file) {
    if (!file) return false;
    if ((file.type || "").startsWith("image/")) return true;
    return /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name || "");
  }

  /* Hydrate all custom IndexedDB images into cached ObjectURLs */
  async function hydrateCustomMedia() {
    const items = [
      ...state.customBackgrounds.map((b) => ({ id: b.mediaId })),
      ...state.customProps.map((p) => ({ id: p.mediaId })),
      ...state.characters.filter((c) => c.kind === "image" && c.mediaId).map((c) => ({ id: c.mediaId }))
    ];
    for (const item of items) {
      if (!item.id || customUrlMap.has(item.id)) continue;
      try {
        const rec = await MS.loadImage(item.id);
        if (rec && rec.blob) {
          const url = URL.createObjectURL(rec.blob);
          customUrlMap.set(item.id, url);
          await R.registerImageBlobUrl(item.id, url);
        }
      } catch (_err) {
        // Ignore missing entries
      }
    }
    renderAll();
    renderEditorCanvas(0);
  }

  /* ---------- NAVIGATION ---------- */
  function switchTab(tabName) {
    if (!els.panels[tabName]) return;
    stopStagePlay();
    state.activeTab = tabName;
    saveState();

    Object.entries(els.panels).forEach(([k, el]) => el.classList.toggle("is-active", k === tabName));
    els.navTabs.forEach((b) => b.classList.toggle("is-active", b.dataset.tab === tabName));
    els.bottomNavBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.tab === tabName));

    if (tabName === "editor") {
      renderEditor();
    } else if (tabName === "library") {
      renderLibrary();
    } else if (tabName === "storyboard") {
      renderStoryboard();
    } else if (tabName === "audio") {
      hydrateActiveAudio();
      renderAutoVideoCard();
    } else if (tabName === "projects") {
      renderProjects();
    } else if (tabName === "ai") {
      renderAiStudio();
    }
  }

  function switchDock(dockName) {
    els.dockTabs.forEach((t) => t.classList.toggle("is-active", t.dataset.dock === dockName));
    Object.entries(els.dockPanes).forEach(([k, pane]) => {
      pane.hidden = k !== dockName;
    });
  }

  function switchLibrarySubtab(sub) {
    els.libTabs.forEach((b) => b.classList.toggle("is-active", b.dataset.lib === sub));
    Object.entries(els.libPanes).forEach(([k, pane]) => {
      pane.hidden = k !== sub;
    });
    renderLibrary();
  }

  /* ---------- PROJECTS ---------- */
  function renderProjects() {
    const proj = getActiveProject();
    els.activeProjectLabel.textContent = `${proj.title} • ${proj.aspect}`;
    els.statProjects.textContent = String(state.projects.length);
    els.statScenes.textContent = String(proj.scenes.length);
    els.statCharacters.textContent = String(state.characters.length);
    els.statRuntime.textContent = `${totalRuntime(proj)}s`;
    els.projectsCountLabel.textContent = `${state.projects.length} ${state.projects.length === 1 ? "project" : "projects"}`;

    els.projectsList.innerHTML = state.projects
      .map((p) => {
        const active = p.id === state.activeProjectId;
        return `
        <article class="project-item ${active ? "is-selected" : ""}">
          <div class="project-item-top">
            <div>
              <h4 class="project-item-title">${escapeHtml(p.title)}</h4>
              ${p.notes ? `<p class="project-item-notes">${escapeHtml(p.notes)}</p>` : ""}
            </div>
            <span class="badge ${active ? "badge-accent" : ""}">${active ? "Active" : escapeHtml(p.aspect)}</span>
          </div>
          <div class="project-item-meta">
            <span>${escapeHtml(p.genre || "Cartoon")}</span>
            <span>${escapeHtml(p.aspect)}</span>
            <span>${p.scenes.length} scene${p.scenes.length === 1 ? "" : "s"}</span>
            <span>${totalRuntime(p)}s</span>
            <span>${p.audio ? "Audio: Ready" : "No audio"}</span>
          </div>
          <div class="project-item-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-action="open-project" data-id="${p.id}">Open Studio</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="audio-project" data-id="${p.id}">Audio</button>
            ${state.projects.length > 1
              ? `<button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete-project" data-id="${p.id}">Delete</button>`
              : ""}
          </div>
        </article>`;
      })
      .join("");
  }

  /* ---------- CANVAS EDITOR ---------- */
  function renderEditorCanvas(time = 0) {
    const proj = getActiveProject();
    const scene = getActiveScene();
    const { w, h } = getCanvasSizeForAspect(proj.aspect);
    if (els.editorCanvas.width !== w || els.editorCanvas.height !== h) {
      els.editorCanvas.width = w;
      els.editorCanvas.height = h;
    }
    els.editorStageBox.dataset.aspect = proj.aspect;

    const ctx = els.editorCanvas.getContext("2d");
    R.renderSceneFrame(ctx, w, h, scene, {
      ...getRenderContext(stagePlaying ? null : state.selectedLayerId),
      time,
      animateMotion: stagePlaying
    });

    // Re-draw once background finishes loading if first paint
    const bg = getAllBackgrounds().find((b) => b.id === scene.backgroundId);
    if (bg && bg.src && !stagePlaying) {
      R.ensureImageReady(bg.id, bg.src).then(() => {
        if (!stagePlaying && state.activeTab === "editor") {
          R.renderSceneFrame(ctx, w, h, scene, {
            ...getRenderContext(state.selectedLayerId),
            time: 0,
            animateMotion: false
          });
        }
      });
    }
  }

  function startStagePlay() {
    stagePlaying = true;
    els.btnStagePlay.textContent = "Pause";
    stageStartTime = performance.now();
    const scene = getActiveScene();
    const dur = Math.max(1, Number(scene.duration) || 4);

    function loop() {
      if (!stagePlaying) return;
      const elapsed = ((performance.now() - stageStartTime) / 1000) % dur;
      renderEditorCanvas(elapsed);
      stageRaf = requestAnimationFrame(loop);
    }
    stageRaf = requestAnimationFrame(loop);
  }

  function stopStagePlay() {
    stagePlaying = false;
    els.btnStagePlay.textContent = "Play Scene";
    if (stageRaf) {
      cancelAnimationFrame(stageRaf);
      stageRaf = null;
    }
    if (state.activeTab === "editor") {
      renderEditorCanvas(0);
    }
  }

  function renderLayerInspector() {
    const layer = getSelectedLayer();
    if (!layer) {
      els.layerInspector.hidden = true;
      els.stageEmptyHint.hidden = false;
      return;
    }
    els.layerInspector.hidden = false;
    els.stageEmptyHint.hidden = true;

    const scene = getActiveScene();
    const sorted = [...(scene.layers || [])].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    const zPos = sorted.findIndex((l) => l.id === layer.id);
    els.inspectorName.textContent = `${getLayerDisplayName(layer)} (Layer ${zPos + 1}/${sorted.length})`;
    els.btnLayerBack.disabled = zPos <= 0;
    els.btnLayerFront.disabled = zPos < 0 || zPos >= sorted.length - 1;
    els.inpLayerScale.value = String(layer.scale ?? 1);
    els.lblLayerScale.textContent = `${Math.round((layer.scale ?? 1) * 100)}%`;
    els.inpLayerRot.value = String(layer.rotation ?? 0);
    els.lblLayerRot.textContent = `${layer.rotation ?? 0}°`;
    els.inpLayerOpacity.value = String(layer.opacity ?? 1);
    els.lblLayerOpacity.textContent = `${Math.round((layer.opacity ?? 1) * 100)}%`;
    els.inpLayerMotion.value = layer.motion || "none";

    const isChar = layer.kind === "character";
    const chDef = isChar ? state.characters.find((c) => c.id === layer.refId) : null;
    els.inspectorCharControls.hidden = !(isChar && chDef && chDef.kind !== "image");

    if (!els.inspectorCharControls.hidden) {
      els.expressionChips.innerHTML = CA.EXPRESSIONS.map(
        (ex) => `<button type="button" class="chip ${layer.expression === ex.id ? "is-active" : ""}" data-expr="${ex.id}">${ex.label}</button>`
      ).join("");
      els.poseChips.innerHTML = CA.POSES.map(
        (po) => `<button type="button" class="chip ${layer.pose === po.id ? "is-active" : ""}" data-pose="${po.id}">${po.label}</button>`
      ).join("");
    }
  }

  function renderLayersList() {
    const scene = getActiveScene();
    const sorted = [...(scene.layers || [])].sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0));
    if (!sorted.length) {
      els.layersList.innerHTML = `<p class="hint-text">No characters or props on this scene yet. Open Cast or Props to add items.</p>`;
      return;
    }
    els.layersList.innerHTML = sorted
      .map(
        (l) => `
        <div class="layer-row ${l.id === state.selectedLayerId ? "is-selected" : ""}" data-select-layer="${l.id}">
          <div class="layer-row-info">
            <strong>${escapeHtml(getLayerDisplayName(l))}</strong>
            <span>${l.kind === "character" ? `Character • ${l.expression || "neutral"} • ${l.pose || "idle"}` : "Prop"} • Layer ${l.zIndex || 1}</span>
          </div>
          <div class="header-btn-group">
            <button type="button" class="btn btn-danger-ghost btn-xs" data-del-layer="${l.id}">✕</button>
          </div>
        </div>`
      )
      .join("");
  }

  function renderEditorDock() {
    const scene = getActiveScene();

    // Per-scene background upload label & solid color sync
    if (els.btnSceneBgUploadLabel) {
      els.btnSceneBgUploadLabel.textContent = `Upload Background for Scene ${state.activeSceneIndex + 1}`;
    }
    if (els.sceneBgColorInput) {
      els.sceneBgColorInput.value = scene.bgColor || "#141824";
    }

    // Background filters & picker (Custom first, no forced default horror preset)
    const bgCats = ["Custom", "All", "Indian Cartoon", "Classic Horror"];
    els.bgFilterChips.innerHTML = bgCats
      .map((c) => `<button type="button" class="chip ${state.bgFilter === c ? "is-active" : ""}" data-bg-filter="${c}">${c}</button>`)
      .join("");
    const bgs = getAllBackgrounds().filter((b) => state.bgFilter === "All" || b.category === state.bgFilter);
    els.editorBgPicker.innerHTML = bgs.length
      ? bgs
          .map(
            (b) => `
          <button type="button" class="backdrop-option ${b.id === scene.backgroundId ? "is-selected" : ""}" data-pick-bg="${b.id}">
            <img src="${b.src}" alt="${escapeHtml(b.name)}" />
            <span>${escapeHtml(b.name)}</span>
          </button>`
          )
          .join("")
      : `<p class="hint-text">No custom backgrounds yet. Tap "Upload Background for Scene ${state.activeSceneIndex + 1}" above or choose another filter.</p>`;

    // Characters tray
    els.editorCharTray.innerHTML = state.characters
      .map(
        (c) => `
        <button type="button" class="asset-mini-card" data-add-char="${c.id}">
          <div class="asset-mini-thumb"><img src="${getCharacterThumb(c)}" alt="${escapeHtml(c.name)}" /></div>
          <span class="asset-mini-name">${escapeHtml(c.name)}</span>
        </button>`
      )
      .join("");

    // Props filters & tray
    els.propFilterChips.innerHTML = CA.PROP_CATEGORIES.map(
      (cat) => `<button type="button" class="chip ${state.propFilter === cat ? "is-active" : ""}" data-prop-filter="${cat}">${cat}</button>`
    ).join("");
    const props = getAllProps().filter((p) => state.propFilter === "All" || p.category === state.propFilter);
    els.editorPropTray.innerHTML = props.length
      ? props
          .map(
            (p) => `
          <button type="button" class="asset-mini-card" data-add-prop="${p.id}">
            <div class="asset-mini-thumb"><img src="${getPropThumb(p)}" alt="${escapeHtml(p.name)}" /></div>
            <span class="asset-mini-name">${escapeHtml(p.name)}</span>
          </button>`
          )
          .join("")
      : `<p class="hint-text">No props here yet. Upload a PNG prop from the Library.</p>`;

    // Scene settings inputs
    els.sceneTitleInput.value = scene.title || "";
    els.sceneDurationInput.value = String(Number(scene.duration) || 4);
    els.sceneCameraSelect.value = scene.camera || "static";
    els.sceneMoodSelect.value = scene.mood || "neutral";
    els.sceneEffectSelect.value = scene.effect || "none";
    els.sceneTransitionSelect.value = scene.transition || "fade";
    els.sceneCaptionInput.value = scene.caption || "";

    renderLayersList();
  }

  function renderEditor() {
    const proj = getActiveProject();
    if (els.btnToggleAspect) {
      els.btnToggleAspect.textContent = proj.aspect === "9:16" ? "9:16 Portrait" : "16:9 Wide";
    }
    els.activeProjectLabel.textContent = `${proj.title} • ${proj.aspect}`;
    els.editorSceneStrip.innerHTML = proj.scenes
      .map(
        (s, idx) => `
        <button type="button" class="scene-pill ${idx === state.activeSceneIndex ? "is-active" : ""}" data-scene-idx="${idx}">
          <span class="scene-pill-num">SCENE ${idx + 1} • ${Number(s.duration) || 4}s</span>
          <span class="scene-pill-title">${escapeHtml(s.title || `Scene ${idx + 1}`)}</span>
        </button>`
      )
      .join("");

    els.btnPrevScene.disabled = state.activeSceneIndex === 0;
    els.btnNextScene.disabled = state.activeSceneIndex >= proj.scenes.length - 1;
    els.btnDeleteScene.disabled = proj.scenes.length <= 1;

    renderLayerInspector();
    renderEditorDock();
    renderEditorCanvas(0);
  }

  function addLayerToActiveScene(kind, refId) {
    const scene = getActiveScene();
    scene.layers = scene.layers || [];
    const maxZ = scene.layers.reduce((m, l) => Math.max(m, l.zIndex || 0), 0);
    const layer = {
      id: uid("lyr"),
      kind,
      refId,
      x: 0.42 + (scene.layers.length % 4) * 0.06,
      y: kind === "character" ? 0.68 : 0.6,
      scale: kind === "character" ? 0.95 : 0.72,
      rotation: 0,
      flipX: false,
      zIndex: maxZ + 1,
      opacity: 1,
      expression: "neutral",
      pose: "idle",
      motion: kind === "character" ? "bob" : "none"
    };
    scene.layers.push(layer);
    state.selectedLayerId = layer.id;
    saveState();
    renderLayerInspector();
    renderLayersList();
    renderEditorCanvas(0);
    showBanner(`Added "${getLayerDisplayName(layer)}" — drag on canvas to position.`, "success");
  }

  function shiftLayerZ(layer, delta) {
    const scene = getActiveScene();
    const sorted = [...scene.layers].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    const idx = sorted.findIndex((l) => l.id === layer.id);
    if (idx < 0) return;
    const target = idx + delta;
    if (target < 0 || target >= sorted.length) return;
    const tmp = sorted[target];
    sorted[target] = sorted[idx];
    sorted[idx] = tmp;
    sorted.forEach((l, i) => { l.zIndex = i + 1; });
    saveState();
    renderLayerInspector();
    renderLayersList();
    renderEditorCanvas(0);
  }

  /* ---------- POINTER DRAG & RESIZE ON CANVAS ---------- */
  function canvasPointFromEvent(e) {
    const rect = els.editorCanvas.getBoundingClientRect();
    const scaleX = els.editorCanvas.width / Math.max(1, rect.width);
    const scaleY = els.editorCanvas.height / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }

  function bindCanvasDrag() {
    els.editorCanvas.addEventListener("pointerdown", (e) => {
      if (stagePlaying) stopStagePlay();
      const pt = canvasPointFromEvent(e);
      const scene = getActiveScene();
      const rect = els.editorCanvas.getBoundingClientRect();
      const w = els.editorCanvas.width;
      const h = els.editorCanvas.height;
      const scaleToCanvas = w / Math.max(1, rect.width);
      const resizeHitRadius = Math.max(30, 26 * scaleToCanvas);

      // Check resize knob on currently selected layer first
      const sel = getSelectedLayer();
      if (sel) {
        const b = R.getLayerBounds(sel, w, h);
        const kx = b.cx + b.halfW;
        const ky = b.cy + b.halfH;
        const dist = Math.hypot(pt.x - kx, pt.y - ky);
        if (dist <= resizeHitRadius) {
          try { els.editorCanvas.setPointerCapture(e.pointerId); } catch (_err) {}
          dragState = {
            mode: "resize",
            layer: sel,
            startDist: Math.max(20, Math.hypot(pt.x - b.cx, pt.y - b.cy)),
            startScale: sel.scale || 1
          };
          return;
        }
      }

      // Hit-test layers top-to-bottom
      const topDown = [...(scene.layers || [])].sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0));
      let hit = null;
      for (const layer of topDown) {
        const b = R.getLayerBounds(layer, w, h);
        if (
          pt.x >= b.cx - b.halfW - 10 &&
          pt.x <= b.cx + b.halfW + 10 &&
          pt.y >= b.cy - b.halfH - 10 &&
          pt.y <= b.cy + b.halfH + 10
        ) {
          hit = layer;
          break;
        }
      }

      if (hit) {
        state.selectedLayerId = hit.id;
        try { els.editorCanvas.setPointerCapture(e.pointerId); } catch (_err) {}
        dragState = {
          mode: "move",
          layer: hit,
          offsetX: pt.x - (hit.x ?? 0.5) * w,
          offsetY: pt.y - (hit.y ?? 0.6) * h
        };
      } else {
        state.selectedLayerId = null;
        dragState = null;
      }

      renderLayerInspector();
      renderLayersList();
      renderEditorCanvas(0);
    });

    els.editorCanvas.addEventListener("pointermove", (e) => {
      if (!dragState) return;
      const pt = canvasPointFromEvent(e);
      const w = els.editorCanvas.width;
      const h = els.editorCanvas.height;

      if (dragState.mode === "move") {
        dragState.layer.x = Math.max(0.05, Math.min(0.95, (pt.x - dragState.offsetX) / w));
        dragState.layer.y = Math.max(0.08, Math.min(0.95, (pt.y - dragState.offsetY) / h));
      } else if (dragState.mode === "resize") {
        const b = R.getLayerBounds(dragState.layer, w, h);
        const curDist = Math.max(15, Math.hypot(pt.x - b.cx, pt.y - b.cy));
        const nextScale = dragState.startScale * (curDist / dragState.startDist);
        dragState.layer.scale = Math.max(0.25, Math.min(2.6, Number(nextScale.toFixed(2))));
        els.inpLayerScale.value = String(dragState.layer.scale);
        els.lblLayerScale.textContent = `${Math.round(dragState.layer.scale * 100)}%`;
      }
      renderEditorCanvas(0);
    });

    const endDrag = () => {
      if (!dragState) return;
      dragState = null;
      saveState();
      renderLayersList();
    };
    els.editorCanvas.addEventListener("pointerup", endDrag);
    els.editorCanvas.addEventListener("pointercancel", endDrag);
  }

  /* ---------- LIBRARY ---------- */
  function readBuilderDna() {
    const outfit = els.charOutfitInput.value;
    return {
      skin: els.charSkinInput.value,
      skinShadow: "#8d5836",
      hair: "#1a1514",
      outfit,
      primary: els.charPrimaryInput.value,
      secondary: els.charSecondaryInput.value,
      bottom: "#2a3242",
      glasses: els.charGlassesInput.checked,
      bindi: els.charBindiInput.checked,
      mustache: els.charMustacheInput.checked,
      hood: outfit === "hooded"
    };
  }

  function updateBuilderPreview() {
    els.builderCharPreview.src = CA.renderCharacterToDataUrl(readBuilderDna(), { expression: "neutral", pose: "idle" });
  }

  function renderLibrary() {
    updateBuilderPreview();

    // Characters
    els.charactersCountLabel.textContent = `${state.characters.length} characters`;
    els.charactersGrid.innerHTML = state.characters
      .map(
        (c) => `
        <article class="char-card">
          <div class="char-avatar"><img src="${getCharacterThumb(c)}" alt="${escapeHtml(c.name)}" /></div>
          <div class="char-body">
            <div class="char-head">
              <strong>${escapeHtml(c.name)}</strong>
              <span class="badge">${escapeHtml(c.kind === "image" ? "PNG" : c.role)}</span>
            </div>
            <p class="char-notes">${escapeHtml(c.notes || "Reusable character")}</p>
            <div class="char-actions">
              <button type="button" class="btn btn-secondary btn-xs" data-lib-cast="${c.id}">Add to Scene</button>
              ${c.kind !== "image"
                ? `<button type="button" class="btn btn-ghost btn-xs" data-lib-dl="${c.id}">PNG</button>`
                : ""}
              ${!c.builtIn
                ? `<button type="button" class="btn btn-danger-ghost btn-xs" data-lib-del-char="${c.id}">Delete</button>`
                : ""}
            </div>
          </div>
        </article>`
      )
      .join("");

    // Props
    const props = getAllProps();
    els.propsCountLabel.textContent = `${props.length} props`;
    els.libraryPropsGrid.innerHTML = props
      .map(
        (p) => `
        <button type="button" class="asset-mini-card" data-lib-add-prop="${p.id}">
          <div class="asset-mini-thumb"><img src="${getPropThumb(p)}" alt="${escapeHtml(p.name)}" /></div>
          <span class="asset-mini-name">${escapeHtml(p.name)}</span>
          <span class="meta-text" style="font-size:0.68rem;">${escapeHtml(p.category)}</span>
        </button>`
      )
      .join("");

    // Backgrounds
    const bgs = getAllBackgrounds();
    els.bgsCountLabel.textContent = `${bgs.length} backgrounds`;
    els.libraryBgsGrid.innerHTML = bgs
      .map(
        (b) => `
        <button type="button" class="backdrop-option" data-lib-use-bg="${b.id}">
          <img src="${b.src}" alt="${escapeHtml(b.name)}" />
          <span>${escapeHtml(b.name)} (${escapeHtml(b.category)})</span>
        </button>`
      )
      .join("");
  }

  async function handleUploadBackground(file, customName) {
    if (!file) return;
    if (!isImageFile(file)) {
      showBanner("Please select an image file (JPG, PNG, or WebP).", "error");
      return;
    }
    const mediaId = uid("bg");
    const name = (customName || file.name.replace(/\.[^.]+$/, "")).slice(0, 48);
    try {
      await MS.saveImage(mediaId, file, { name, kind: "background", mimeType: file.type || "image/png" });
      const url = URL.createObjectURL(file);
      customUrlMap.set(mediaId, url);
      await R.registerImageBlobUrl(mediaId, url);

      state.customBackgrounds.unshift({ id: mediaId, name, category: "Custom", mediaId });
      getActiveScene().backgroundId = mediaId;
      state.bgFilter = "Custom";
      saveState();
      renderEditor();
      renderLibrary();
      showBanner(`Uploaded & applied background "${name}".`, "success");
    } catch (err) {
      showBanner(`Background upload failed: ${err.message || err}`, "error");
    }
  }

  function closeCharUploadModal() {
    if (pendingCharUpload && pendingCharUpload.previewUrl) {
      URL.revokeObjectURL(pendingCharUpload.previewUrl);
    }
    pendingCharUpload = null;
    els.modalCharUploadPreview.removeAttribute("src");
    els.modalCharUploadName.value = "";
    els.modalCharUploadCutout.checked = false;
    els.charUploadModal.hidden = true;
  }

  function openCharUploadModal(file, defaultCutout = false) {
    if (!file) return;
    if (!isImageFile(file)) {
      showBanner("Please select a PNG, WebP, or image file.", "error");
      return;
    }
    closeCharUploadModal();
    const previewUrl = URL.createObjectURL(file);
    pendingCharUpload = { file, previewUrl };
    els.modalCharUploadPreview.src = previewUrl;
    const guessedName = (file.name || "Character").replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 48);
    els.modalCharUploadName.value = guessedName || "Custom Character";
    els.modalCharUploadCutout.checked = Boolean(defaultCutout);
    els.charUploadModal.hidden = false;
    setTimeout(() => {
      els.modalCharUploadName.focus();
      els.modalCharUploadName.select();
    }, 50);
  }

  async function handleUploadCharacterPng(file, customName, autoCutout, addToScene = false) {
    if (!file) return null;
    if (!isImageFile(file)) {
      showBanner("Please choose a PNG, WebP, or image file.", "error");
      return null;
    }
    try {
      let blob = file;
      if (autoCutout) {
        showBanner("Removing solid background color...", "");
        blob = await MS.removeSolidBackgroundToPng(file);
      }
      const mediaId = uid("cimg");
      const name = (customName || file.name.replace(/\.[^.]+$/, "")).slice(0, 48);
      await MS.saveImage(mediaId, blob, { name, kind: "character", mimeType: blob.type || "image/png" });
      const url = URL.createObjectURL(blob);
      customUrlMap.set(mediaId, url);
      await R.registerImageBlobUrl(mediaId, url);

      const charObj = {
        id: uid("char"),
        name,
        role: "Custom PNG",
        kind: "image",
        mediaId,
        notes: autoCutout ? "Uploaded with auto-transparent background." : "Uploaded transparent PNG character.",
        builtIn: false
      };
      state.characters.unshift(charObj);
      saveState();
      renderLibrary();
      renderEditorDock();
      renderProjects();

      if (addToScene) {
        addLayerToActiveScene("character", charObj.id);
        switchTab("editor");
        showBanner(`Saved "${name}" to Cast & added to scene!`, "success");
      } else {
        showBanner(`Added PNG character "${name}" to your reusable Cast library.`, "success");
      }
      return charObj;
    } catch (err) {
      showBanner(`Character upload failed: ${err.message || err}`, "error");
      return null;
    }
  }

  async function handleUploadProp(file, customName, category, autoCutout) {
    if (!file) return;
    if (!isImageFile(file)) {
      showBanner("Please choose a PNG, WebP, or image file for the prop.", "error");
      return;
    }
    try {
      let blob = file;
      if (autoCutout) {
        blob = await MS.removeSolidBackgroundToPng(file);
      }
      const mediaId = uid("pimg");
      const name = (customName || file.name.replace(/\.[^.]+$/, "")).slice(0, 48);
      await MS.saveImage(mediaId, blob, { name, kind: "prop", mimeType: blob.type || "image/png" });
      const url = URL.createObjectURL(blob);
      customUrlMap.set(mediaId, url);
      await R.registerImageBlobUrl(mediaId, url);

      state.customProps.unshift({ id: mediaId, name, category: category || "Custom", mediaId });
      state.propFilter = category || "Custom";
      saveState();
      renderLibrary();
      renderEditorDock();
      showBanner(`Uploaded prop "${name}" to ${category}.`, "success");
    } catch (err) {
      showBanner(`Prop upload failed: ${err.message || err}`, "error");
    }
  }

  /* ---------- AUDIO (PRESERVED) ---------- */
  function setAudioMode(mode) {
    const isFile = mode === "file";
    els.audioModeFile.classList.toggle("is-active", isFile);
    els.audioModeUrl.classList.toggle("is-active", !isFile);
    els.audioFilePane.hidden = !isFile;
    els.audioUrlPane.hidden = isFile;
    setAudioFeedback("");
  }

  function setAudioFeedback(msg, type = "") {
    if (!msg) {
      els.audioFeedback.hidden = true;
      return;
    }
    els.audioFeedback.textContent = msg;
    els.audioFeedback.className = "feedback-msg" + (type ? ` is-${type}` : "");
    els.audioFeedback.hidden = false;
  }

  function displayAudioTrack(blobOrNull, meta, buf) {
    if (currentAudioObjectUrl) {
      URL.revokeObjectURL(currentAudioObjectUrl);
      currentAudioObjectUrl = null;
    }
    if (!meta) {
      els.audioEmptyState.hidden = false;
      els.audioPlayerArea.hidden = true;
      els.btnRemoveAudio.hidden = true;
      els.audioElement.removeAttribute("src");
      els.audioElement.load();
      renderAutoVideoCard();
      return;
    }
    els.audioEmptyState.hidden = true;
    els.audioPlayerArea.hidden = false;
    els.btnRemoveAudio.hidden = false;
    els.audioTrackTitle.textContent = meta.name || meta.url || "Audio Track";
    els.audioSourceBadge.textContent = meta.source === "url" ? "URL" : "FILE";
    const info = [];
    if (meta.source === "file" && meta.size) info.push(formatBytes(meta.size));
    if (meta.mimeType) info.push(meta.mimeType);
    if (meta.duration > 0) info.push(`${meta.duration.toFixed(1)}s`);
    els.audioTrackDetails.textContent = info.join(" • ") || "Ready";

    let src = "";
    if (blobOrNull) {
      currentAudioObjectUrl = URL.createObjectURL(blobOrNull);
      src = currentAudioObjectUrl;
    } else if (meta.url) {
      src = meta.url;
    }
    els.audioElement.volume = Number(els.audioVolumeRange.value);
    els.audioElement.loop = els.audioLoopToggle.checked;
    els.audioElement.src = src;
    els.audioElement.load();

    if (buf) AS.drawWaveformFromArrayBuffer(els.audioWaveform, buf);
    else AS.drawFallbackWaveform(els.audioWaveform, meta.source === "url" ? "Audio URL loaded" : "Saved audio ready");
    renderAutoVideoCard();
  }

  async function hydrateActiveAudio() {
    const proj = getActiveProject();
    els.audioProjectName.textContent = proj.title;
    if (!proj.audio) {
      displayAudioTrack(null, null);
      return;
    }
    if (proj.audio.source === "url") {
      els.audioUrlInput.value = proj.audio.url || "";
      displayAudioTrack(null, proj.audio, null);
      return;
    }
    try {
      const rec = await AS.loadBlob(proj.id);
      if (rec && rec.blob) {
        const buf = await rec.blob.arrayBuffer();
        displayAudioTrack(rec.blob, proj.audio, buf);
      } else {
        displayAudioTrack(null, null);
      }
    } catch (_err) {
      displayAudioTrack(null, null);
    }
  }

  async function processLocalAudioFile(file) {
    if (!file) return;
    setAudioFeedback("");
    const lower = (file.name || "").toLowerCase();
    const ok = lower.endsWith(".mp3") || lower.endsWith(".wav") || (file.type || "").startsWith("audio/");
    if (!ok) {
      setAudioFeedback(`Unsupported file "${file.name}". Select an MP3 (.mp3) or WAV (.wav) file.`, "error");
      return;
    }
    const proj = getActiveProject();
    try {
      const buf = await file.arrayBuffer();
      const mimeType = file.type || (lower.endsWith(".wav") ? "audio/wav" : "audio/mpeg");
      const blob = new Blob([buf], { type: mimeType });
      await AS.saveBlob(proj.id, blob, file.name, mimeType);
      proj.audio = { source: "file", name: file.name, url: "", mimeType, size: file.size, duration: 0 };
      saveState();
      displayAudioTrack(blob, proj.audio, buf);
      renderProjects();
      renderStoryboard();
      renderAutoVideoCard();
      setAudioFeedback(`Loaded "${file.name}" (${formatBytes(file.size)}) and saved locally.`, "success");
    } catch (err) {
      setAudioFeedback(`Could not load audio: ${err.message || err}`, "error");
    }
  }

  /* ---------- STORYBOARD, PREVIEW & VIDEO EXPORT ---------- */
  function renderStoryboard() {
    const proj = getActiveProject();
    const total = totalRuntime(proj);
    els.sbSummaryProject.textContent = `Project: ${proj.title}`;
    els.sbSummaryScenes.textContent = `${proj.scenes.length} scene${proj.scenes.length === 1 ? "" : "s"}`;
    els.sbSummaryDuration.textContent = `${total}s total`;
    els.sbSummaryAudio.textContent = proj.audio ? `Audio: ${proj.audio.name}` : "No audio attached";

    const sbW = proj.aspect === "9:16" ? 270 : 480;
    const sbH = proj.aspect === "9:16" ? 480 : 270;

    els.storyboardGrid.innerHTML = proj.scenes
      .map(
        (s, idx) => `
        <article class="sb-card" data-sb-edit="${idx}">
          <div class="sb-thumb" data-aspect="${proj.aspect}">
            <canvas width="${sbW}" height="${sbH}" data-sb-canvas="${idx}"></canvas>
            <span class="sb-thumb-num">SCENE ${idx + 1}</span>
            <span class="sb-thumb-dur">${Number(s.duration) || 4}s</span>
          </div>
          <div class="sb-body">
            <h4 class="sb-title">${escapeHtml(s.title || `Scene ${idx + 1}`)}</h4>
            <p class="sb-caption">${s.caption ? escapeHtml(s.caption) : "No caption"}</p>
            <div class="sb-tags">
              <span class="badge">${escapeHtml(s.camera || "static")}</span>
              <span class="badge">${escapeHtml(s.effect || "none")}</span>
              <span class="badge badge-accent">${(s.layers || []).length} layer${(s.layers || []).length === 1 ? "" : "s"}</span>
            </div>
          </div>
        </article>`
      )
      .join("");

    // Render live miniature frames
    proj.scenes.forEach((s, idx) => {
      const c = els.storyboardGrid.querySelector(`canvas[data-sb-canvas="${idx}"]`);
      if (!c) return;
      const ctx = c.getContext("2d");
      R.renderSceneFrame(ctx, sbW, sbH, s, { ...getRenderContext(null), time: 0, animateMotion: false });
      const bg = s.backgroundId && s.backgroundId !== "solid"
        ? getAllBackgrounds().find((b) => b.id === s.backgroundId)
        : null;
      if (bg && bg.src) {
        R.ensureImageReady(bg.id, bg.src).then(() => {
          R.renderSceneFrame(ctx, sbW, sbH, s, { ...getRenderContext(null), time: 0, animateMotion: false });
        });
      }
    });
  }

  function startPreviewModal() {
    const proj = getActiveProject();
    const { w, h } = getCanvasSizeForAspect(proj.aspect);
    els.previewCanvas.width = w;
    els.previewCanvas.height = h;
    els.previewStageBox.dataset.aspect = proj.aspect;
    els.previewModal.hidden = false;

    previewPausedAt = 0;
    if (els.audioElement.src) {
      els.audioElement.currentTime = 0;
    }
    resumePreview();
  }

  function resumePreview() {
    const proj = getActiveProject();
    const total = Math.max(1, totalRuntime(proj));
    previewPlaying = true;
    els.btnTogglePreviewPlay.textContent = "Pause";
    previewStart = performance.now() - previewPausedAt * 1000;

    if (proj.audio && els.audioElement.src) {
      els.audioElement.loop = els.audioLoopToggle.checked;
      els.audioElement.play().catch(() => {});
      els.previewAudioStatus.textContent = `Audio: ${proj.audio.name}`;
    } else {
      els.previewAudioStatus.textContent = "Audio: None";
    }

    const ctx = els.previewCanvas.getContext("2d");
    const w = els.previewCanvas.width;
    const h = els.previewCanvas.height;

    function tick() {
      if (!previewPlaying) return;
      const elapsed = (performance.now() - previewStart) / 1000;
      if (elapsed >= total) {
        previewPausedAt = total;
        pausePreview();
        els.previewProgressFill.style.width = "100%";
        els.previewTimeLabel.textContent = `${total.toFixed(1)}s / ${total.toFixed(1)}s`;
        return;
      }

      let cursor = 0;
      let idx = 0;
      let localTime = 0;
      for (let i = 0; i < proj.scenes.length; i++) {
        const d = Math.max(1, Number(proj.scenes[i].duration) || 4);
        if (elapsed < cursor + d || i === proj.scenes.length - 1) {
          idx = i;
          localTime = elapsed - cursor;
          break;
        }
        cursor += d;
      }

      const scene = proj.scenes[idx];
      const dur = Math.max(1, Number(scene.duration) || 4);
      let transitionAlpha = 0;
      if (scene.transition === "fade" || scene.transition === "dip") {
        const edge = 0.35;
        if (localTime < edge) transitionAlpha = 1 - localTime / edge;
        else if (localTime > dur - edge) transitionAlpha = (localTime - (dur - edge)) / edge;
      }

      R.renderSceneFrame(ctx, w, h, scene, {
        ...getRenderContext(null),
        time: localTime,
        progress: localTime / dur,
        transitionAlpha,
        animateMotion: true
      });
      els.previewProgressFill.style.width = `${(elapsed / total) * 100}%`;
      els.previewTimeLabel.textContent = `${elapsed.toFixed(1)}s / ${total.toFixed(1)}s`;
      previewRaf = requestAnimationFrame(tick);
    }
    previewRaf = requestAnimationFrame(tick);
  }

  function pausePreview() {
    if (previewPlaying) {
      previewPausedAt = Math.max(0, (performance.now() - previewStart) / 1000);
    }
    previewPlaying = false;
    els.btnTogglePreviewPlay.textContent = "Play";
    if (previewRaf) {
      cancelAnimationFrame(previewRaf);
      previewRaf = null;
    }
    els.audioElement.pause();
  }

  async function runVideoExport() {
    const proj = getActiveProject();
    els.exportModal.hidden = false;
    els.exportProgressArea.hidden = false;
    els.exportDoneArea.hidden = true;
    els.exportErrorArea.hidden = true;
    els.exportProgressFill.style.width = "0%";
    els.exportStatusText.textContent = "Preparing scenes and audio...";

    try {
      const result = await EX.exportProjectVideo(
        proj,
        {
          ...getRenderContext(null),
          audioSrc: proj.audio && els.audioElement.src ? els.audioElement.src : null,
          audioLoop: els.audioLoopToggle.checked,
          audioVolume: Number(els.audioVolumeRange.value)
        },
        (p) => {
          els.exportProgressFill.style.width = `${p.percent}%`;
          els.exportStatusText.textContent = `Rendering Scene ${p.sceneIndex + 1}/${p.sceneCount} • ${p.percent}%`;
        }
      );

      if (exportVideoUrl) URL.revokeObjectURL(exportVideoUrl);
      exportVideoUrl = URL.createObjectURL(result.blob);
      els.exportResultVideo.src = exportVideoUrl;
      els.btnDownloadVideo.href = exportVideoUrl;
      els.btnDownloadVideo.download = result.filename;
      els.exportResultMeta.textContent = `${result.filename} • ${formatBytes(result.blob.size)} • ${result.hasAudio ? "Audio included" : "Video only"}`;
      els.exportProgressArea.hidden = true;
      els.exportDoneArea.hidden = false;
    } catch (err) {
      els.exportProgressArea.hidden = true;
      els.exportErrorArea.textContent = err.message || String(err);
      els.exportErrorArea.hidden = false;
    }
  }

  function renderAll() {
    renderProjects();
    renderEditor();
    renderLibrary();
    renderStoryboard();
  }

  /* ---------- EVENTS ---------- */
  function bindEvents() {
    els.navTabs.forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
    els.bottomNavBtns.forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
    els.dockTabs.forEach((b) => b.addEventListener("click", () => switchDock(b.dataset.dock)));
    els.libTabs.forEach((b) => b.addEventListener("click", () => switchLibrarySubtab(b.dataset.lib)));

    els.btnHeaderNewProject.addEventListener("click", () => {
      switchTab("projects");
      els.projectTitleInput.focus();
    });

    // Projects
    els.createProjectForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const title = els.projectTitleInput.value.trim();
      if (!title) return;
      const np = {
        id: uid("proj"),
        title,
        genre: els.projectGenreInput.value,
        aspect: els.projectAspectInput.value,
        notes: els.projectNotesInput.value.trim(),
        updatedAt: Date.now(),
        audio: null,
        scenes: [
          {
            id: uid("scn"),
            title: "Opening Shot",
            duration: 5,
            backgroundId: "solid",
            bgColor: "#141824",
            camera: "zoomIn",
            mood: "neutral",
            effect: "none",
            transition: "fade",
            caption: "",
            layers: []
          }
        ]
      };
      state.projects.unshift(np);
      state.activeProjectId = np.id;
      state.activeSceneIndex = 0;
      state.selectedLayerId = null;
      saveState();
      els.createProjectForm.reset();
      renderAll();
      hydrateActiveAudio();
      switchTab("editor");
      showBanner(`Created project "${np.title}".`, "success");
    });

    els.projectsList.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const { action, id } = btn.dataset;
      if (action === "open-project" || action === "audio-project") {
        state.activeProjectId = id;
        state.activeSceneIndex = 0;
        state.selectedLayerId = null;
        saveState();
        renderAll();
        hydrateActiveAudio();
        switchTab(action === "audio-project" ? "audio" : "editor");
      } else if (action === "delete-project" && state.projects.length > 1) {
        state.projects = state.projects.filter((p) => p.id !== id);
        if (state.activeProjectId === id) {
          state.activeProjectId = state.projects[0].id;
          state.activeSceneIndex = 0;
        }
        AS.deleteBlob(id).catch(() => {});
        saveState();
        renderAll();
        hydrateActiveAudio();
        showBanner("Project deleted.", "success");
      }
    });

    // Audio
    els.audioModeFile.addEventListener("click", () => setAudioMode("file"));
    els.audioModeUrl.addEventListener("click", () => setAudioMode("url"));
    els.audioFileInput.addEventListener("change", (e) => processLocalAudioFile(e.target.files[0]));
    els.audioDropzone.addEventListener("dragover", (e) => { e.preventDefault(); els.audioDropzone.classList.add("is-dragover"); });
    els.audioDropzone.addEventListener("dragleave", () => els.audioDropzone.classList.remove("is-dragover"));
    els.audioDropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      els.audioDropzone.classList.remove("is-dragover");
      if (e.dataTransfer.files[0]) processLocalAudioFile(e.dataTransfer.files[0]);
    });
    els.btnGenerateDemoAudio.addEventListener("click", async () => {
      const blob = AS.generateHorrorDroneWav(3.5);
      await processLocalAudioFile(new File([blob], "horror_drone_demo.wav", { type: "audio/wav" }));
    });
    els.audioUrlForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const raw = els.audioUrlInput.value.trim();
      if (!raw) { setAudioFeedback("Please paste a direct MP3 or WAV URL.", "error"); return; }
      let u;
      try { u = new URL(raw); } catch (_err) { setAudioFeedback("Invalid URL format. Include https:// or http://.", "error"); return; }
      if (!["http:", "https:"].includes(u.protocol)) { setAudioFeedback("Only http:// and https:// URLs are supported.", "error"); return; }
      const proj = getActiveProject();
      AS.deleteBlob(proj.id).catch(() => {});
      proj.audio = { source: "url", name: decodeURIComponent(u.pathname.split("/").pop() || u.hostname), url: u.href, mimeType: "audio/mpeg", size: 0, duration: 0 };
      saveState();
      displayAudioTrack(null, proj.audio, null);
      renderProjects();
      renderStoryboard();
      setAudioFeedback("Audio URL attached. Press play to verify stream playback.", "success");
    });
    els.btnRemoveAudio.addEventListener("click", async () => {
      const proj = getActiveProject();
      await AS.deleteBlob(proj.id).catch(() => {});
      proj.audio = null;
      saveState();
      els.audioFileInput.value = "";
      els.audioUrlInput.value = "";
      displayAudioTrack(null, null);
      renderProjects();
      renderStoryboard();
      setAudioFeedback("Audio removed.", "success");
    });
    els.audioVolumeRange.addEventListener("input", () => {
      els.audioElement.volume = Number(els.audioVolumeRange.value);
      els.audioVolumeLabel.textContent = `${Math.round(Number(els.audioVolumeRange.value) * 100)}%`;
    });
    els.audioLoopToggle.addEventListener("change", () => { els.audioElement.loop = els.audioLoopToggle.checked; });
    els.audioElement.addEventListener("loadedmetadata", () => {
      const proj = getActiveProject();
      if (proj.audio && isFinite(els.audioElement.duration)) {
        proj.audio.duration = els.audioElement.duration;
        saveState();
      }
    });

    // Scene Editor controls
    els.btnStagePlay.addEventListener("click", () => (stagePlaying ? stopStagePlay() : startStagePlay()));
    els.editorSceneStrip.addEventListener("click", (e) => {
      const pill = e.target.closest("button[data-scene-idx]");
      if (!pill) return;
      stopStagePlay();
      state.activeSceneIndex = Number(pill.dataset.sceneIdx);
      state.selectedLayerId = null;
      saveState();
      renderEditor();
    });
    els.btnAddScene.addEventListener("click", () => {
      const proj = getActiveProject();
      proj.scenes.push(makeBlankScene(proj.scenes.length + 1));
      state.activeSceneIndex = proj.scenes.length - 1;
      state.selectedLayerId = null;
      saveState();
      renderAll();
      showBanner("Added new scene.", "success");
    });
    els.btnPrevScene.addEventListener("click", () => {
      if (state.activeSceneIndex > 0) { state.activeSceneIndex--; state.selectedLayerId = null; saveState(); renderEditor(); }
    });
    els.btnNextScene.addEventListener("click", () => {
      const proj = getActiveProject();
      if (state.activeSceneIndex < proj.scenes.length - 1) { state.activeSceneIndex++; state.selectedLayerId = null; saveState(); renderEditor(); }
    });
    els.btnDuplicateScene.addEventListener("click", () => {
      const proj = getActiveProject();
      const copy = JSON.parse(JSON.stringify(getActiveScene()));
      copy.id = uid("scn");
      copy.title = `${copy.title} (Copy)`;
      copy.layers.forEach((l) => { l.id = uid("lyr"); });
      proj.scenes.splice(state.activeSceneIndex + 1, 0, copy);
      state.activeSceneIndex++;
      saveState();
      renderAll();
      showBanner("Scene duplicated.", "success");
    });
    els.btnDeleteScene.addEventListener("click", () => {
      const proj = getActiveProject();
      if (proj.scenes.length <= 1) return;
      proj.scenes.splice(state.activeSceneIndex, 1);
      state.activeSceneIndex = Math.max(0, state.activeSceneIndex - 1);
      state.selectedLayerId = null;
      saveState();
      renderAll();
      showBanner("Scene deleted.", "success");
    });

    // Layer Inspector controls
    els.btnLayerBack.addEventListener("click", () => { const l = getSelectedLayer(); if (l) shiftLayerZ(l, -1); });
    els.btnLayerFront.addEventListener("click", () => { const l = getSelectedLayer(); if (l) shiftLayerZ(l, 1); });
    els.btnLayerFlip.addEventListener("click", () => {
      const l = getSelectedLayer();
      if (!l) return;
      l.flipX = !l.flipX;
      saveState();
      renderEditorCanvas(0);
    });
    els.btnLayerDup.addEventListener("click", () => {
      const l = getSelectedLayer();
      if (!l) return;
      const scene = getActiveScene();
      const copy = { ...l, id: uid("lyr"), x: Math.min(0.92, l.x + 0.08), zIndex: (l.zIndex || 1) + 1 };
      scene.layers.push(copy);
      state.selectedLayerId = copy.id;
      saveState();
      renderLayerInspector();
      renderLayersList();
      renderEditorCanvas(0);
    });
    els.btnLayerRemove.addEventListener("click", () => {
      const l = getSelectedLayer();
      if (!l) return;
      const scene = getActiveScene();
      scene.layers = scene.layers.filter((x) => x.id !== l.id);
      state.selectedLayerId = null;
      saveState();
      renderLayerInspector();
      renderLayersList();
      renderEditorCanvas(0);
    });
    els.inpLayerScale.addEventListener("input", () => {
      const l = getSelectedLayer(); if (!l) return;
      l.scale = Number(els.inpLayerScale.value);
      els.lblLayerScale.textContent = `${Math.round(l.scale * 100)}%`;
      renderEditorCanvas(0);
    });
    els.inpLayerScale.addEventListener("change", saveState);
    els.inpLayerRot.addEventListener("input", () => {
      const l = getSelectedLayer(); if (!l) return;
      l.rotation = Number(els.inpLayerRot.value);
      els.lblLayerRot.textContent = `${l.rotation}°`;
      renderEditorCanvas(0);
    });
    els.inpLayerRot.addEventListener("change", saveState);
    els.inpLayerOpacity.addEventListener("input", () => {
      const l = getSelectedLayer(); if (!l) return;
      l.opacity = Number(els.inpLayerOpacity.value);
      els.lblLayerOpacity.textContent = `${Math.round(l.opacity * 100)}%`;
      renderEditorCanvas(0);
    });
    els.inpLayerOpacity.addEventListener("change", saveState);
    els.inpLayerMotion.addEventListener("change", () => {
      const l = getSelectedLayer(); if (!l) return;
      l.motion = els.inpLayerMotion.value;
      saveState();
      renderLayersList();
    });
    els.expressionChips.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-expr]");
      const l = getSelectedLayer();
      if (!btn || !l) return;
      l.expression = btn.dataset.expr;
      saveState();
      renderLayerInspector();
      renderLayersList();
      renderEditorCanvas(0);
    });
    els.poseChips.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pose]");
      const l = getSelectedLayer();
      if (!btn || !l) return;
      l.pose = btn.dataset.pose;
      saveState();
      renderLayerInspector();
      renderLayersList();
      renderEditorCanvas(0);
    });

    // Studio Dock actions
    els.bgFilterChips.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-bg-filter]");
      if (!btn) return;
      state.bgFilter = btn.dataset.bgFilter;
      renderEditorDock();
    });
    els.editorBgPicker.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pick-bg]");
      if (!btn) return;
      getActiveScene().backgroundId = btn.dataset.pickBg;
      saveState();
      renderEditorDock();
      renderEditorCanvas(0);
    });
    els.quickBgUpload.addEventListener("change", (e) => {
      if (e.target.files[0]) handleUploadBackground(e.target.files[0], "");
      e.target.value = "";
    });
    els.btnToggleAspect.addEventListener("click", () => {
      const proj = getActiveProject();
      proj.aspect = proj.aspect === "9:16" ? "16:9" : "9:16";
      saveState();
      renderAll();
      showBanner(`Switched "${proj.title}" to ${proj.aspect === "9:16" ? "9:16 Portrait (Shorts/Reels)" : "16:9 Landscape"}.`, "success");
    });
    els.sceneBgColorInput.addEventListener("input", () => {
      const sc = getActiveScene();
      sc.bgColor = els.sceneBgColorInput.value;
      if (sc.backgroundId !== "solid") sc.backgroundId = "solid";
      saveState();
      renderEditorCanvas(0);
    });
    els.btnClearSceneBg.addEventListener("click", () => {
      const sc = getActiveScene();
      sc.backgroundId = "solid";
      sc.bgColor = els.sceneBgColorInput.value || "#141824";
      saveState();
      renderEditorDock();
      renderEditorCanvas(0);
      showBanner(`Scene ${state.activeSceneIndex + 1} switched to solid color background.`, "success");
    });
    els.btnOpenBgGen.addEventListener("click", () => { switchTab("library"); switchLibrarySubtab("bgs"); });
    els.quickCharUpload.addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) openCharUploadModal(f, false);
      e.target.value = "";
    });
    els.btnCancelCharUpload.addEventListener("click", closeCharUploadModal);
    els.charUploadModal.addEventListener("click", (e) => {
      if (e.target === els.charUploadModal) closeCharUploadModal();
    });
    els.modalCharUploadForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!pendingCharUpload) return;
      const name = els.modalCharUploadName.value.trim();
      if (!name) { els.modalCharUploadName.focus(); return; }
      const { file } = pendingCharUpload;
      const cutout = els.modalCharUploadCutout.checked;
      closeCharUploadModal();
      await handleUploadCharacterPng(file, name, cutout, false);
    });
    els.btnModalSaveAddChar.addEventListener("click", async () => {
      if (!pendingCharUpload) return;
      const name = els.modalCharUploadName.value.trim();
      if (!name) { els.modalCharUploadName.focus(); return; }
      const { file } = pendingCharUpload;
      const cutout = els.modalCharUploadCutout.checked;
      closeCharUploadModal();
      await handleUploadCharacterPng(file, name, cutout, true);
    });
    els.editorCharTray.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-add-char]");
      if (btn) addLayerToActiveScene("character", btn.dataset.addChar);
    });
    els.btnGotoCharLib.addEventListener("click", () => { switchTab("library"); switchLibrarySubtab("chars"); });
    els.propFilterChips.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-prop-filter]");
      if (!btn) return;
      state.propFilter = btn.dataset.propFilter;
      renderEditorDock();
    });
    els.editorPropTray.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-add-prop]");
      if (btn) addLayerToActiveScene("prop", btn.dataset.addProp);
    });
    els.btnGotoPropLib.addEventListener("click", () => { switchTab("library"); switchLibrarySubtab("props"); });

    // Scene Settings
    const syncSceneSetting = (key, val) => {
      getActiveScene()[key] = val;
      saveState();
      renderEditorCanvas(0);
      els.statRuntime.textContent = `${totalRuntime(getActiveProject())}s`;
    };
    els.sceneTitleInput.addEventListener("input", () => {
      syncSceneSetting("title", els.sceneTitleInput.value);
      const pill = els.editorSceneStrip.querySelector(`[data-scene-idx="${state.activeSceneIndex}"] .scene-pill-title`);
      if (pill) pill.textContent = els.sceneTitleInput.value || `Scene ${state.activeSceneIndex + 1}`;
    });
    els.sceneDurationInput.addEventListener("input", () => {
      syncSceneSetting("duration", Math.max(1, Math.min(60, Number(els.sceneDurationInput.value) || 4)));
    });
    els.sceneCameraSelect.addEventListener("change", () => syncSceneSetting("camera", els.sceneCameraSelect.value));
    els.sceneMoodSelect.addEventListener("change", () => syncSceneSetting("mood", els.sceneMoodSelect.value));
    els.sceneEffectSelect.addEventListener("change", () => syncSceneSetting("effect", els.sceneEffectSelect.value));
    els.sceneTransitionSelect.addEventListener("change", () => syncSceneSetting("transition", els.sceneTransitionSelect.value));
    els.sceneCaptionInput.addEventListener("input", () => syncSceneSetting("caption", els.sceneCaptionInput.value));

    els.layersList.addEventListener("click", (e) => {
      const del = e.target.closest("[data-del-layer]");
      if (del) {
        const scene = getActiveScene();
        scene.layers = scene.layers.filter((x) => x.id !== del.dataset.delLayer);
        if (state.selectedLayerId === del.dataset.delLayer) state.selectedLayerId = null;
        saveState();
        renderLayerInspector();
        renderLayersList();
        renderEditorCanvas(0);
        return;
      }
      const row = e.target.closest("[data-select-layer]");
      if (row) {
        state.selectedLayerId = row.dataset.selectLayer;
        renderLayerInspector();
        renderLayersList();
        renderEditorCanvas(0);
      }
    });

    // Library Character Builder
    [
      els.charOutfitInput, els.charSkinInput, els.charPrimaryInput,
      els.charSecondaryInput, els.charGlassesInput, els.charBindiInput, els.charMustacheInput
    ].forEach((el) => el.addEventListener("input", updateBuilderPreview));

    els.btnDownloadCharPng.addEventListener("click", async () => {
      const blob = await CA.renderCharacterToPngBlob(readBuilderDna(), { expression: "neutral", pose: "idle" });
      const name = (els.charNameInput.value.trim() || "indian-cartoon-character").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      MS.downloadBlob(blob, `${name}.png`);
      showBanner("Downloaded transparent character PNG.", "success");
    });

    els.createCharacterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = els.charNameInput.value.trim();
      if (!name) return;
      state.characters.unshift({
        id: uid("char"),
        name,
        role: els.charRoleInput.value,
        kind: "rig",
        notes: els.charNotesInput.value.trim(),
        builtIn: false,
        dna: readBuilderDna()
      });
      saveState();
      els.charNameInput.value = "";
      els.charNotesInput.value = "";
      renderLibrary();
      renderEditorDock();
      renderProjects();
      showBanner(`Saved consistent character "${name}".`, "success");
    });

    els.uploadCharFile.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      const typedName = els.uploadCharName.value.trim();
      const cutout = els.uploadCharCutout.checked;
      e.target.value = "";
      if (!file) return;
      if (!typedName) {
        openCharUploadModal(file, cutout);
      } else {
        handleUploadCharacterPng(file, typedName, cutout, false);
        els.uploadCharName.value = "";
      }
    });

    els.charactersGrid.addEventListener("click", async (e) => {
      const cast = e.target.closest("[data-lib-cast]");
      if (cast) {
        addLayerToActiveScene("character", cast.dataset.libCast);
        switchTab("editor");
        return;
      }
      const dl = e.target.closest("[data-lib-dl]");
      if (dl) {
        const ch = state.characters.find((c) => c.id === dl.dataset.libDl);
        if (ch && ch.dna) {
          const blob = await CA.renderCharacterToPngBlob(ch.dna);
          MS.downloadBlob(blob, `${ch.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`);
        }
        return;
      }
      const del = e.target.closest("[data-lib-del-char]");
      if (del) {
        const id = del.dataset.libDelChar;
        state.characters = state.characters.filter((c) => c.id !== id);
        state.projects.forEach((p) => p.scenes.forEach((s) => { s.layers = (s.layers || []).filter((l) => !(l.kind === "character" && l.refId === id)); }));
        saveState();
        renderAll();
        showBanner("Character removed from library.", "success");
      }
    });

    // Library Props & Backgrounds
    els.uploadPropFile.addEventListener("change", (e) => {
      handleUploadProp(e.target.files[0], els.uploadPropName.value.trim(), els.uploadPropCat.value, els.uploadPropCutout.checked);
      e.target.value = "";
      els.uploadPropName.value = "";
    });
    els.libraryPropsGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-lib-add-prop]");
      if (!btn) return;
      addLayerToActiveScene("prop", btn.dataset.libAddProp);
      switchTab("editor");
    });

    els.genBgForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const type = els.genBgType.value;
      const tod = els.genBgTime.value;
      const weather = els.genBgWeather.value;
      const name = (els.genBgName.value.trim() || `${type} (${tod})`).slice(0, 48);
      try {
        const blob = await CA.generateCartoonBackgroundBlob({ type, timeOfDay: tod, weather });
        const mediaId = uid("bg");
        await MS.saveImage(mediaId, blob, { name, kind: "background", mimeType: "image/png" });
        const url = URL.createObjectURL(blob);
        customUrlMap.set(mediaId, url);
        await R.registerImageBlobUrl(mediaId, url);
        state.customBackgrounds.unshift({ id: mediaId, name, category: "Custom", mediaId });
        getActiveScene().backgroundId = mediaId;
        state.bgFilter = "Custom";
        saveState();
        els.genBgName.value = "";
        renderLibrary();
        renderEditorDock();
        renderEditorCanvas(0);
        showBanner(`Generated & saved "${name}"!`, "success");
      } catch (err) {
        showBanner(`Background generator error: ${err.message || err}`, "error");
      }
    });

    els.uploadBgFile.addEventListener("change", (e) => {
      handleUploadBackground(e.target.files[0], els.uploadBgName.value.trim());
      e.target.value = "";
      els.uploadBgName.value = "";
    });

    els.libraryBgsGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-lib-use-bg]");
      if (!btn) return;
      getActiveScene().backgroundId = btn.dataset.libUseBg;
      saveState();
      switchTab("editor");
      showBanner("Applied background to active scene.", "success");
    });

    // Storyboard, Preview & Export
    els.storyboardGrid.addEventListener("click", (e) => {
      const card = e.target.closest("[data-sb-edit]");
      if (!card) return;
      state.activeSceneIndex = Number(card.dataset.sbEdit);
      state.selectedLayerId = null;
      saveState();
      switchTab("editor");
    });
    els.btnPlayStoryboard.addEventListener("click", startPreviewModal);
    els.btnClosePreview.addEventListener("click", () => { pausePreview(); els.previewModal.hidden = true; });
    els.btnRestartPreview.addEventListener("click", () => {
      previewPausedAt = 0;
      if (els.audioElement.src) els.audioElement.currentTime = 0;
      resumePreview();
    });
    els.btnTogglePreviewPlay.addEventListener("click", () => (previewPlaying ? pausePreview() : resumePreview()));
    els.btnExportVideo.addEventListener("click", runVideoExport);
    els.btnCancelExport.addEventListener("click", () => EX.cancelExport());
    els.btnCloseExport.addEventListener("click", () => { EX.cancelExport(); els.exportModal.hidden = true; });

    // AI Audio-to-Animation Studio (real backend only — no fake generation)
    els.aiBackendUrlInput.value = window.StudioAIPipeline ? window.StudioAIPipeline.getBackendUrl() : "";
    els.aiBackendForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      await checkAiBackendConnection(els.aiBackendUrlInput.value.trim());
    });
    els.btnAiDisconnect.addEventListener("click", async () => {
      if (!window.StudioAIPipeline) return;
      const def = window.StudioAIPipeline.resetBackendUrl();
      els.aiBackendUrlInput.value = def;
      await checkAiBackendConnection(def);
    });
    els.btnAiGotoAudio.addEventListener("click", () => switchTab("audio"));
    els.btnAiGenerate.addEventListener("click", runRealAiPipeline);

    if (els.btnGenerateAiVideo) {
      els.btnGenerateAiVideo.addEventListener("click", startAutoVideoJob);
    }
    if (els.btnCancelAiVideo) {
      els.btnCancelAiVideo.addEventListener("click", cancelAutoVideoJob);
    }
  }

  function setFeedbackEl(el, message, type = "") {
    if (!el) return;
    if (!message) { el.hidden = true; el.textContent = ""; return; }
    el.textContent = message;
    el.className = "feedback-msg" + (type ? ` is-${type}` : "");
    el.hidden = false;
  }

  function stopVideoJobPolling() {
    if (videoJobPollTimer) {
      clearTimeout(videoJobPollTimer);
      videoJobPollTimer = null;
    }
  }

  function renderAutoVideoCard() {
    if (!els.btnGenerateAiVideo || !els.avBackendBadge) return;
    const proj = getActiveProject();
    const hasLocalAudio = Boolean(proj && proj.audio && proj.audio.source === "file");
    const videoReady = Boolean(
      aiHealth.connected &&
      aiHealth.aiConfigured &&
      aiHealth.ffmpegAvailable &&
      aiHealth.ffprobeAvailable
    );

    if (aiHealth.checking) {
      els.avBackendBadge.textContent = "Checking...";
      els.avBackendBadge.className = "badge";
      els.avBackendMsg.textContent = "Checking Render backend health & FFmpeg MP4 readiness...";
    } else if (!aiHealth.connected) {
      els.avBackendBadge.textContent = "Offline";
      els.avBackendBadge.className = "badge badge-accent";
      els.avBackendMsg.textContent = "Could not reach Render backend. Open AI Studio tab to retry connection.";
    } else if (!aiHealth.aiConfigured) {
      els.avBackendBadge.textContent = "Missing Key";
      els.avBackendBadge.className = "badge badge-warning";
      els.avBackendMsg.textContent = "Backend connected, but GEMINI_API_KEY is missing in Render env vars.";
    } else if (!aiHealth.ffmpegAvailable || !aiHealth.ffprobeAvailable) {
      els.avBackendBadge.textContent = "Needs Redeploy";
      els.avBackendBadge.className = "badge badge-warning";
      els.avBackendMsg.textContent =
        "Gemini is connected, but FFmpeg is not installed on the live Render container yet. Redeploy Render with the updated backend/Dockerfile to enable 1080×1920 MP4 rendering.";
    } else {
      els.avBackendBadge.textContent = "MP4 Ready";
      els.avBackendBadge.className = "badge badge-success";
      const subNote = aiHealth.devanagariFontAvailable ? "Devanagari captions ready" : "Captions skipped";
      const artNote = aiHealth.rsvgAvailable
        ? "Free 2D Indian Cartoon Engine ready (auto-fallback, zero billing)"
        : `Image model: ${aiHealth.imageModel}`;
      els.avBackendMsg.textContent =
        `Connected (${aiHealth.textModel} + FFmpeg) • ${artNote} • ${subNote} • max ${aiHealth.maxUploadMb || 50} MB.`;
    }

    const canStart = Boolean(videoReady && hasLocalAudio && !videoJobBusy);
    els.btnGenerateAiVideo.disabled = !canStart;
    if (videoJobBusy) {
      els.btnGenerateAiVideo.textContent = "GENERATING VIDEO...";
    } else if (!hasLocalAudio) {
      els.btnGenerateAiVideo.textContent = "UPLOAD MP3 / WAV TO GENERATE AI VIDEO";
    } else if (!videoReady && aiHealth.connected && aiHealth.aiConfigured && !aiHealth.ffmpegAvailable) {
      els.btnGenerateAiVideo.textContent = "GENERATE AI VIDEO (REDEPLOY BACKEND FOR FFMPEG)";
    } else if (!aiHealth.connected) {
      els.btnGenerateAiVideo.textContent = "GENERATE AI VIDEO (BACKEND OFFLINE)";
    } else {
      els.btnGenerateAiVideo.textContent = "GENERATE AI VIDEO";
    }
    if (els.btnCancelAiVideo) {
      els.btnCancelAiVideo.hidden = !videoJobBusy;
    }
  }

  function renderAutoVideoJobState(job) {
    if (!job || !els.avProgressWrap) return;
    activeVideoJobData = job;
    els.avProgressWrap.hidden = false;
    const pct = Math.max(0, Math.min(100, Number(job.progress) || 0));
    els.avProgressFill.style.width = `${pct}%`;
    els.avProgressMessage.textContent = job.message || "Working...";
    els.avProgressMeta.textContent = `${pct}% • ${Number(job.elapsedSec) || 0}s`;

    const stages = job.stages || {};
    const statusLabels = {
      pending: "Pending",
      running: "Running",
      done: "Done",
      failed: "Failed"
    };
    els.avStagesList.querySelectorAll("[data-av-stage]").forEach((li) => {
      const key = li.dataset.avStage;
      const st = stages[key] || { status: "pending", detail: "Waiting" };
      li.classList.remove("is-running", "is-done", "is-failed");
      if (st.status === "running") li.classList.add("is-running");
      else if (st.status === "done") li.classList.add("is-done");
      else if (st.status === "failed") li.classList.add("is-failed");
      const detailEl = li.querySelector(".av-stage-info span");
      const stateEl = li.querySelector(".av-stage-state");
      if (detailEl && st.detail) detailEl.textContent = st.detail;
      if (stateEl) stateEl.textContent = statusLabels[st.status] || st.status;
    });

    if (job.status === "failed" || job.status === "cancelled") {
      const stageLabel = (job.failedStage && stages[job.failedStage] && stages[job.failedStage].label) || job.failedStage || "pipeline";
      setFeedbackEl(
        els.avErrorBox,
        job.status === "cancelled"
          ? "Video generation job was cancelled."
          : `Failed during ${stageLabel}: ${job.error || "Unknown error."}`,
        "error"
      );
      els.avResultWrap.hidden = true;
    } else if (job.status === "completed" && job.output) {
      setFeedbackEl(els.avErrorBox, "", "");
      const AP = window.StudioAIPipeline;
      const previewUrl = AP.getVideoUrl(aiHealth.url || AP.getBackendUrl(), job.jobId, false);
      const downloadUrl = AP.getVideoUrl(aiHealth.url || AP.getBackendUrl(), job.jobId, true);
      els.avResultWrap.hidden = false;
      els.avResultTitle.textContent = job.title ? `${job.title} — 9:16 MP4` : "Generated 9:16 MP4 Video";
      if (els.avResultVideo.getAttribute("src") !== previewUrl) {
        els.avResultVideo.src = previewUrl;
        els.avResultVideo.load();
      }
      els.btnDownloadAiMp4.href = downloadUrl;
      els.btnDownloadAiMp4.setAttribute("download", job.output.filename || "hindi-horror-story-9x16.mp4");

      const sizeMb = (Number(job.output.sizeBytes) / (1024 * 1024)).toFixed(2);
      const dur = Number(job.output.durationSec || 0).toFixed(1);
      const audDur = Number(job.output.audioDurationSec || job.audioDurationSec || 0).toFixed(1);
      const pills = [
        `${job.output.width}×${job.output.height}`,
        `${dur}s (audio ${audDur}s)`,
        `${sizeMb} MB`,
        job.output.visualEngine === "local_cartoon" ? "Free 2D Cartoon Engine" : "Gemini Image AI",
        `${job.output.videoCodec || "h264"} / ${job.output.audioCodec || "aac"}`,
        job.output.musicIncluded ? "With soft BG music" : "Original audio only"
      ];
      els.avResultMeta.innerHTML = pills.map((p) => `<span class="badge">${escapeHtml(p)}</span>`).join("");

      if (job.story && Array.isArray(job.story.scenes) && job.story.scenes.length) {
        els.avStorySummary.hidden = false;
        els.avStorySummaryTitle.textContent = `View Hindi Transcript & ${job.story.scenes.length} Scenes`;
        const charText = (job.characters || []).map((c) => c.name).filter(Boolean).join(", ");
        const headerHtml = charText ? `<div class="layer-row"><div class="layer-row-info"><strong>Consistent Cast</strong><span>${escapeHtml(charText)}</span></div></div>` : "";
        const sceneHtml = job.story.scenes
          .map(
            (s) =>
              `<div class="layer-row"><div class="layer-row-info"><strong>Scene ${s.index + 1}: ${escapeHtml(s.title)} (${Number(s.startSec).toFixed(1)}s–${Number(s.endSec).toFixed(1)}s)</strong><span>${escapeHtml(s.caption || s.backgroundPrompt || "")}</span></div></div>`
          )
          .join("");
        els.avStorySummaryBody.innerHTML = headerHtml + sceneHtml;
      } else {
        els.avStorySummary.hidden = true;
      }
    } else {
      setFeedbackEl(els.avErrorBox, "", "");
      els.avResultWrap.hidden = true;
    }
  }

  async function pollAutoVideoJob(jobId, missCount = 0) {
    stopVideoJobPolling();
    if (!jobId || !window.StudioAIPipeline) return;
    const AP = window.StudioAIPipeline;
    const baseUrl = aiHealth.url || AP.getBackendUrl();
    try {
      const job = await AP.getVideoJob(baseUrl, jobId);
      activeVideoJobId = jobId;
      renderAutoVideoJobState(job);
      if (job.status === "queued" || job.status === "running") {
        videoJobBusy = true;
        renderAutoVideoCard();
        videoJobPollTimer = setTimeout(() => pollAutoVideoJob(jobId, 0), 2500);
      } else {
        videoJobBusy = false;
        renderAutoVideoCard();
      }
    } catch (err) {
      if (err && err.httpStatus === 404) {
        videoJobBusy = false;
        activeVideoJobId = null;
        const proj = getActiveProject();
        if (proj && proj.lastVideoJobId === jobId) {
          proj.lastVideoJobId = null;
          saveState();
        }
        renderAutoVideoCard();
        return;
      }
      if (missCount < 6) {
        videoJobPollTimer = setTimeout(() => pollAutoVideoJob(jobId, missCount + 1), 3500);
      } else {
        videoJobBusy = false;
        setFeedbackEl(els.avErrorBox, `Lost connection while checking job progress: ${err.message || err}`, "error");
        renderAutoVideoCard();
      }
    }
  }

  async function startAutoVideoJob() {
    if (!window.StudioAIPipeline) return;
    const proj = getActiveProject();
    const AP = window.StudioAIPipeline;
    const baseUrl = aiHealth.url || AP.getBackendUrl();
    setFeedbackEl(els.avErrorBox, "", "");

    const audioRec = await AS.loadBlob(proj.id).catch(() => null);
    if (!audioRec || !audioRec.blob) {
      setFeedbackEl(els.avErrorBox, "Upload a Hindi MP3 or WAV audio file above first.", "error");
      return;
    }

    stopVideoJobPolling();
    videoJobBusy = true;
    els.avResultWrap.hidden = true;
    els.avProgressWrap.hidden = false;
    els.avProgressFill.style.width = "2%";
    els.avProgressMessage.textContent = "Uploading audio to Render backend...";
    els.avProgressMeta.textContent = "Starting...";
    renderAutoVideoCard();

    try {
      const job = await AP.startVideoJob(baseUrl, audioRec.blob, audioRec.fileName || (proj.audio && proj.audio.name) || "story.mp3", {
        title: proj.title || "",
        includeMusic: els.avOptMusic ? els.avOptMusic.checked : true,
        burnSubtitles: els.avOptSubs ? els.avOptSubs.checked : true
      });
      activeVideoJobId = job.jobId;
      proj.lastVideoJobId = job.jobId;
      saveState();
      renderAutoVideoJobState(job);
      pollAutoVideoJob(job.jobId, 0);
    } catch (err) {
      videoJobBusy = false;
      setFeedbackEl(els.avErrorBox, `Could not start video generation: ${err.message || err}`, "error");
      renderAutoVideoCard();
    }
  }

  async function cancelAutoVideoJob() {
    if (!activeVideoJobId || !window.StudioAIPipeline) return;
    const AP = window.StudioAIPipeline;
    const baseUrl = aiHealth.url || AP.getBackendUrl();
    try {
      await AP.cancelVideoJob(baseUrl, activeVideoJobId);
      setFeedbackEl(els.avErrorBox, "Cancellation requested — stopping after current step.", "");
    } catch (err) {
      setFeedbackEl(els.avErrorBox, `Cancel failed: ${err.message || err}`, "error");
    }
  }

  function renderAiStudio() {
    if (!els.aiStatusBadge) return;
    const proj = getActiveProject();
    const hasLocalAudio = Boolean(proj && proj.audio && proj.audio.source === "file");

    if (aiHealth.connected && aiHealth.aiConfigured) {
      els.aiStatusBadge.textContent = "Backend Connected";
      els.aiStatusBadge.className = "badge badge-success";
    } else if (aiHealth.connected && !aiHealth.aiConfigured) {
      els.aiStatusBadge.textContent = "Server Missing API Key";
      els.aiStatusBadge.className = "badge";
    } else {
      els.aiStatusBadge.textContent = "Backend Not Connected";
      els.aiStatusBadge.className = "badge";
    }

    if (hasLocalAudio) {
      els.aiAudioStatus.textContent = `Loaded Hindi/story audio: ${proj.audio.name} (${formatBytes(proj.audio.size)})`;
    } else if (proj && proj.audio && proj.audio.source === "url") {
      els.aiAudioStatus.textContent = `URL audio loaded (${proj.audio.name}). Upload an MP3/WAV file from phone storage for AI transcription.`;
    } else {
      els.aiAudioStatus.textContent = "No MP3/WAV file loaded yet. Upload your Hindi story audio in the Audio tab first.";
    }

    els.aiChecklist.querySelectorAll("[data-ai-cap]").forEach((li) => {
      const cap = li.dataset.aiCap;
      const ready = Boolean(aiHealth.connected && aiHealth.aiConfigured && aiHealth.capabilities[cap]);
      li.classList.toggle("is-ready", ready);
      li.classList.toggle("is-pending", !ready);
    });

    const canRun = Boolean(aiHealth.connected && aiHealth.aiConfigured && hasLocalAudio);
    els.btnAiGenerate.disabled = !canRun;
    if (!aiHealth.connected || !aiHealth.aiConfigured) {
      els.btnAiGenerate.textContent = "Generate Story (Connect Backend First)";
    } else if (!hasLocalAudio) {
      els.btnAiGenerate.textContent = "Upload MP3 / WAV Audio First to Generate";
    } else {
      els.btnAiGenerate.textContent = "Generate 9:16 Animated Story from Audio";
    }
  }

  async function checkAiBackendConnection(rawUrl) {
    if (!window.StudioAIPipeline) return;
    aiHealth.checking = true;
    renderAutoVideoCard();
    setFeedbackEl(els.aiConnectionMsg, "Checking /api/health... (Render Free may take up to ~60s to wake up.)", "");
    try {
      const info = await window.StudioAIPipeline.checkHealth(rawUrl);
      window.StudioAIPipeline.setBackendUrl(info.url);
      aiHealth = { checking: false, connected: true, ...info };
      if (info.aiConfigured) {
        const caps = Object.entries(info.capabilities || {}).filter(([, v]) => v).map(([k]) => k).join(", ");
        const ffNote = info.ffmpegAvailable ? "FFmpeg MP4 rendering enabled." : "FFmpeg NOT yet deployed on Render — push backend update to enable MP4 export.";
        setFeedbackEl(
          els.aiConnectionMsg,
          `Connected to ${info.url}. AI ready (${info.textModel}, ${info.imageModel})${caps ? ` — enabled: ${caps}.` : "."} ${ffNote}`,
          info.ffmpegAvailable ? "success" : ""
        );
      } else {
        setFeedbackEl(els.aiConnectionMsg, "Backend reachable, but GEMINI_API_KEY is not configured in Render environment variables yet.", "error");
      }
      // Resume tracking last video job for this project if still present on server
      const proj = getActiveProject();
      if (proj && proj.lastVideoJobId && !videoJobBusy && !activeVideoJobData) {
        pollAutoVideoJob(proj.lastVideoJobId, 0);
      }
    } catch (err) {
      aiHealth = {
        checking: false,
        connected: false,
        aiConfigured: false,
        ffmpegAvailable: false,
        ffprobeAvailable: false,
        devanagariFontAvailable: false,
        url: "",
        capabilities: {}
      };
      setFeedbackEl(els.aiConnectionMsg, `Connection failed: ${err.message || err}`, "error");
    }
    renderAiStudio();
    renderAutoVideoCard();
  }

  async function runRealAiPipeline() {
    if (!window.StudioAIPipeline || !aiHealth.connected || !aiHealth.aiConfigured) {
      setFeedbackEl(els.aiRunStatus, "Connect a configured AI backend first.", "error");
      return;
    }
    const proj = getActiveProject();
    const audioRec = await AS.loadBlob(proj.id).catch(() => null);
    if (!audioRec || !audioRec.blob) {
      setFeedbackEl(els.aiRunStatus, "Upload an MP3 or WAV audio file in the Audio tab first.", "error");
      return;
    }

    const AP = window.StudioAIPipeline;
    els.btnAiGenerate.disabled = true;
    try {
      setFeedbackEl(els.aiRunStatus, "Step 1/3: Transcribing Hindi audio & detecting speakers/scenes...", "");
      const story = await AP.analyzeAudio(aiHealth.url, audioRec.blob, audioRec.fileName || "story.mp3", proj.title);

      // Show transcript
      if (Array.isArray(story.transcript) && story.transcript.length) {
        els.aiTranscriptWrap.hidden = false;
        els.aiTranscriptList.innerHTML = story.transcript
          .map((t) => `<div class="layer-row"><div class="layer-row-info"><strong>${escapeHtml(t.speaker || "Narrator")} (${Number(t.startSec || 0).toFixed(1)}s–${Number(t.endSec || 0).toFixed(1)}s)</strong><span>${escapeHtml(t.text || "")}</span></div></div>`)
          .join("");
      }

      // Match or generate reusable consistent characters (preserves existing uploaded Cast like "बहू")
      const charMap = new Map();
      const wantChars = els.aiOptGenChars.checked;
      for (const ch of (story.characters || [])) {
        const existing = AP.matchExistingCharacter(state.characters, ch.name);
        if (existing) {
          charMap.set(ch.name, existing.id);
          continue;
        }
        if (wantChars && ch.visualPrompt) {
          setFeedbackEl(els.aiRunStatus, `Step 2/3: Creating character "${ch.name}"...`, "");
          const rawBlob = await AP.generateCharacter(aiHealth.url, ch.name, ch.visualPrompt);
          const cutout = await MS.removeSolidBackgroundToPng(rawBlob).catch(() => rawBlob);
          const mediaId = uid("cimg");
          await MS.saveImage(mediaId, cutout, { name: ch.name, kind: "character", mimeType: "image/png" });
          const url = URL.createObjectURL(cutout);
          customUrlMap.set(mediaId, url);
          await R.registerImageBlobUrl(mediaId, url);
          const charObj = { id: uid("char"), name: ch.name, role: ch.role || "AI Cast", kind: "image", mediaId, notes: ch.visualPrompt.slice(0, 120), builtIn: false };
          state.characters.unshift(charObj);
          charMap.set(ch.name, charObj.id);
        } else {
          const charObj = {
            id: uid("char"),
            name: ch.name,
            role: ch.role || "Story",
            kind: "rig",
            builtIn: false,
            notes: ch.visualPrompt || "Generated from story analysis",
            dna: {
              skin: ch.skin || "#c98b5b",
              skinShadow: "#8d5836",
              hair: "#1a1514",
              outfit: ["kurti", "kurta", "saree", "boy", "hooded"].includes(ch.outfit) ? ch.outfit : "kurti",
              primary: ch.primary || "#2a6f6b",
              secondary: ch.secondary || "#d9a23b",
              bottom: "#2a3242",
              glasses: Boolean(ch.glasses),
              bindi: Boolean(ch.bindi),
              mustache: Boolean(ch.mustache),
              hood: ch.outfit === "hooded"
            }
          };
          state.characters.unshift(charObj);
          charMap.set(ch.name, charObj.id);
        }
      }

      // Generate 9:16 2D Indian cartoon backgrounds & assemble scenes
      const wantBgs = els.aiOptGenBgs.checked;
      const newScenes = [];
      const rawScenes = Array.isArray(story.scenes) ? story.scenes : [];
      for (let i = 0; i < rawScenes.length; i++) {
        const s = rawScenes[i];
        let backgroundId = "solid";
        if (wantBgs && s.backgroundPrompt) {
          setFeedbackEl(els.aiRunStatus, `Step 3/3: Generating 9:16 background ${i + 1}/${rawScenes.length}...`, "");
          const bgBlob = await AP.generateBackground(aiHealth.url, s.backgroundPrompt, "9:16");
          const mediaId = uid("bg");
          await MS.saveImage(mediaId, bgBlob, { name: s.title || `AI Scene ${i + 1}`, kind: "background", mimeType: bgBlob.type || "image/png" });
          const url = URL.createObjectURL(bgBlob);
          customUrlMap.set(mediaId, url);
          await R.registerImageBlobUrl(mediaId, url);
          state.customBackgrounds.unshift({ id: mediaId, name: s.title || `AI Scene ${i + 1}`, category: "Custom", mediaId });
          backgroundId = mediaId;
        }

        const layers = [];
        let z = 1;
        (s.props || []).forEach((pid, pIdx) => {
          layers.push({ id: uid("lyr"), kind: "prop", refId: pid, x: 0.25 + (pIdx % 3) * 0.24, y: 0.72, scale: 0.65, rotation: 0, flipX: false, zIndex: z++, opacity: 1, motion: "none" });
        });
        (s.characters || []).forEach((c) => {
          const refId = charMap.get(c.name) || (AP.matchExistingCharacter(state.characters, c.name) || {}).id;
          if (!refId) return;
          layers.push({
            id: uid("lyr"),
            kind: "character",
            refId,
            x: typeof c.x === "number" ? c.x : 0.5,
            y: typeof c.y === "number" ? c.y : 0.66,
            scale: typeof c.scale === "number" ? c.scale : 0.95,
            rotation: 0,
            flipX: false,
            zIndex: z++,
            opacity: 1,
            expression: c.expression || "neutral",
            pose: c.pose || "idle",
            motion: c.motion || "bob"
          });
        });

        newScenes.push({
          id: uid("scn"),
          title: s.title || `Scene ${i + 1}`,
          duration: Math.max(2, Number(s.duration) || ((Number(s.endSec) || 5) - (Number(s.startSec) || 0)) || 5),
          backgroundId,
          bgColor: "#141824",
          camera: s.camera || "zoomIn",
          mood: s.mood || "neutral",
          effect: s.effect || "fog",
          transition: s.transition || "fade",
          caption: s.caption || "",
          layers
        });
      }

      if (!newScenes.length) {
        throw new Error("AI backend returned no scenes from the audio.");
      }

      proj.aspect = "9:16";
      proj.scenes = newScenes;
      state.activeSceneIndex = 0;
      state.selectedLayerId = null;
      saveState();
      renderAll();
      setFeedbackEl(els.aiRunStatus, `Created ${newScenes.length} synchronized 9:16 scenes! Open Storyboard & Export to preview or download video.`, "success");
      switchTab("storyboard");
    } catch (err) {
      setFeedbackEl(els.aiRunStatus, `AI generation failed: ${err.message || err}`, "error");
    } finally {
      renderAiStudio();
    }
  }

  function init() {
    renderAll();
    bindEvents();
    bindCanvasDrag();
    switchTab(state.activeTab || "editor");
    hydrateActiveAudio();
    hydrateCustomMedia();
    renderAiStudio();
    renderAutoVideoCard();
    if (window.StudioAIPipeline && window.StudioAIPipeline.getBackendUrl()) {
      checkAiBackendConnection(window.StudioAIPipeline.getBackendUrl());
    }
  }

  init();
})();
