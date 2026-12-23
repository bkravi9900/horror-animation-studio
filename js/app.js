/* Horror Animation Studio - Mobile-Responsive Dashboard Controller */
(function () {
  "use strict";

  const STORAGE_KEY = "horror_animation_studio_state_v1";

  const BACKDROPS = [
    { id: "asylum", name: "Asylum Corridor", src: "assets/asylum_corridor.jpg" },
    { id: "forest", name: "Moonlit Forest", src: "assets/moonlit_forest.jpg" },
    { id: "parlor", name: "Derelict Parlor", src: "assets/derelict_parlor.jpg" },
    { id: "cemetery", name: "Foggy Cemetery", src: "assets/foggy_cemetery.jpg" }
  ];

  const SILHOUETTES = {
    watcher: `
      <svg viewBox="0 0 80 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M40 12c-8 0-13 6-13 15 0 6 3 11 6 13-11 6-17 20-18 40l-4 32h58l-4-32c-1-20-7-34-18-40 3-2 6-7 6-13 0-9-5-15-13-15z" fill="#171921" stroke="#4a4e5c" stroke-width="1.5"/>
        <circle cx="35" cy="26" r="2.2" fill="#f2d6d6"/>
        <circle cx="45" cy="26" r="2.2" fill="#f2d6d6"/>
      </svg>`,
    cloaked: `
      <svg viewBox="0 0 80 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M40 10L18 44l-8 68h60l-8-68L40 10z" fill="#16181f" stroke="#535766" stroke-width="1.5"/>
        <ellipse cx="40" cy="34" rx="9" ry="11" fill="#08090c"/>
        <circle cx="37" cy="33" r="1.5" fill="#e86f73"/>
        <circle cx="43" cy="33" r="1.5" fill="#e86f73"/>
      </svg>`,
    hollow: `
      <svg viewBox="0 0 80 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M22 112c1-28 5-50 18-54 13 4 17 26 18 54H22z" fill="#1b1c22" stroke="#4c4f5c" stroke-width="1.5"/>
        <ellipse cx="40" cy="32" rx="14" ry="18" fill="#d8d4cc" stroke="#444852" stroke-width="1.5"/>
        <ellipse cx="34" cy="30" rx="3.2" ry="4.6" fill="#0a0b0e"/>
        <ellipse cx="46" cy="30" rx="3.2" ry="4.6" fill="#0a0b0e"/>
        <ellipse cx="40" cy="41" rx="2.6" ry="3.8" fill="#0a0b0e"/>
      </svg>`,
    lantern: `
      <svg viewBox="0 0 80 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M36 16c-7 0-11 5-11 12 0 5 2 9 5 11-10 6-14 20-16 41l-2 32h48l-3-32c-2-18-5-31-11-38l8-4v18" fill="#171920" stroke="#4d5260" stroke-width="1.5" stroke-linejoin="round"/>
        <rect x="54" y="54" width="14" height="20" rx="3" fill="#2a2219" stroke="#d99d4a" stroke-width="1.5"/>
        <circle cx="61" cy="64" r="4.5" fill="#f3c16c"/>
      </svg>`
  };

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function createDefaultState() {
    const projectId = uid("proj");
    const charWatcher = "char_watcher";
    const charSister = "char_sister";
    const charGrave = "char_grave";
    const charHollow = "char_hollow";

    return {
      activeTab: "projects",
      activeProjectId: projectId,
      activeSceneIndex: 0,
      characters: [
        {
          id: charWatcher,
          name: "The Pale Watcher",
          role: "Entity",
          silhouette: "watcher",
          notes: "Stands at the far end of dark hallways whenever the lights buzz.",
          builtIn: true
        },
        {
          id: charSister,
          name: "Sister Holloway",
          role: "Apparition",
          silhouette: "cloaked",
          notes: "Appears in hooded silhouette just beyond the window mist.",
          builtIn: true
        },
        {
          id: charGrave,
          name: "The Gravedigger",
          role: "Witness",
          silhouette: "lantern",
          notes: "Carries a dying brass lantern through overgrown cemetery gates.",
          builtIn: true
        },
        {
          id: charHollow,
          name: "Hollow Child",
          role: "Entity",
          silhouette: "hollow",
          notes: "Porcelain stillness; never blinks when the camera shakes.",
          builtIn: true
        }
      ],
      projects: [
        {
          id: projectId,
          title: "Ward 4 Midnight",
          genre: "Supernatural",
          aspect: "16:9",
          notes: "An empty wing wakes up when the last corridor sconce starts flickering.",
          updatedAt: Date.now(),
          audio: null, // { source: 'file'|'url', name, url, mimeType, size, duration }
          scenes: [
            {
              id: uid("scn"),
              title: "Flickering Corridor",
              duration: 4,
              backdropId: "asylum",
              characterId: charWatcher,
              mood: "cold",
              effect: "flicker",
              transition: "fade",
              caption: "The hallway light never went out until someone stood beneath it."
            },
            {
              id: uid("scn"),
              title: "The Parlor Candle",
              duration: 5,
              backdropId: "parlor",
              characterId: charHollow,
              mood: "sepia",
              effect: "fog",
              transition: "dip",
              caption: "Dust hung motionless around the clock struck thirteen."
            },
            {
              id: uid("scn"),
              title: "Gate of Whispering Fog",
              duration: 4,
              backdropId: "cemetery",
              characterId: charGrave,
              mood: "sickly",
              effect: "zoom",
              transition: "fade",
              caption: "No footsteps crossed the wet stone—only the lantern moved closer."
            }
          ]
        }
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.projects) || parsed.projects.length === 0) {
        return createDefaultState();
      }
      if (!Array.isArray(parsed.characters)) {
        parsed.characters = createDefaultState().characters;
      }
      if (!parsed.projects.some((p) => p.id === parsed.activeProjectId)) {
        parsed.activeProjectId = parsed.projects[0].id;
      }
      return parsed;
    } catch (_err) {
      return createDefaultState();
    }
  }

  let state = loadState();
  let currentObjectUrl = null;
  let previewTimer = null;
  let previewElapsed = 0;
  let previewPlaying = false;
  let previewCurrentSceneIdx = -1;
  let statusTimeout = null;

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
      characters: document.getElementById("panel-characters"),
      storyboard: document.getElementById("panel-storyboard")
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

    // Scene Editor
    btnAddScene: document.getElementById("btn-add-scene"),
    editorSceneStrip: document.getElementById("editor-scene-strip"),
    sceneStage: document.getElementById("scene-stage"),
    stageBackdrop: document.getElementById("stage-backdrop"),
    stageMoodLayer: document.getElementById("stage-mood-layer"),
    stageCharacterSlot: document.getElementById("stage-character-slot"),
    stageCaption: document.getElementById("stage-caption"),
    stageSceneTag: document.getElementById("stage-scene-tag"),
    stageDurationTag: document.getElementById("stage-duration-tag"),
    btnPrevScene: document.getElementById("btn-prev-scene"),
    btnNextScene: document.getElementById("btn-next-scene"),
    btnDuplicateScene: document.getElementById("btn-duplicate-scene"),
    btnDeleteScene: document.getElementById("btn-delete-scene"),
    sceneTitleInput: document.getElementById("scene-title-input"),
    sceneDurationInput: document.getElementById("scene-duration-input"),
    backdropPicker: document.getElementById("backdrop-picker"),
    sceneCharacterSelect: document.getElementById("scene-character-select"),
    sceneMoodSelect: document.getElementById("scene-mood-select"),
    sceneEffectSelect: document.getElementById("scene-effect-select"),
    sceneTransitionSelect: document.getElementById("scene-transition-select"),
    sceneCaptionInput: document.getElementById("scene-caption-input"),

    // Characters
    createCharacterForm: document.getElementById("create-character-form"),
    charNameInput: document.getElementById("char-name-input"),
    charRoleInput: document.getElementById("char-role-input"),
    charSilhouetteInput: document.getElementById("char-silhouette-input"),
    charNotesInput: document.getElementById("char-notes-input"),
    charactersCountLabel: document.getElementById("characters-count-label"),
    charactersGrid: document.getElementById("characters-grid"),

    // Storyboard
    btnPlayStoryboard: document.getElementById("btn-play-storyboard"),
    sbSummaryProject: document.getElementById("sb-summary-project"),
    sbSummaryScenes: document.getElementById("sb-summary-scenes"),
    sbSummaryDuration: document.getElementById("sb-summary-duration"),
    sbSummaryAudio: document.getElementById("sb-summary-audio"),
    storyboardGrid: document.getElementById("storyboard-grid"),

    // Preview modal
    previewModal: document.getElementById("preview-modal"),
    btnClosePreview: document.getElementById("btn-close-preview"),
    previewStage: document.getElementById("preview-stage"),
    previewBackdrop: document.getElementById("preview-backdrop"),
    previewMoodLayer: document.getElementById("preview-mood-layer"),
    previewCharacterSlot: document.getElementById("preview-character-slot"),
    previewCaption: document.getElementById("preview-caption"),
    previewSceneLabel: document.getElementById("preview-scene-label"),
    previewTimeLabel: document.getElementById("preview-time-label"),
    previewProgressFill: document.getElementById("preview-progress-fill"),
    previewAudioStatus: document.getElementById("preview-audio-status"),
    btnRestartPreview: document.getElementById("btn-restart-preview"),
    btnTogglePreviewPlay: document.getElementById("btn-toggle-preview-play")
  };

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      showBanner("Storage limit reached — latest changes kept in memory for this session.", "error");
    }
  }

  function getActiveProject() {
    return state.projects.find((p) => p.id === state.activeProjectId) || state.projects[0];
  }

  function getActiveScene() {
    const proj = getActiveProject();
    if (!proj.scenes.length) {
      proj.scenes.push(makeDefaultScene(proj.scenes.length + 1));
    }
    if (state.activeSceneIndex < 0 || state.activeSceneIndex >= proj.scenes.length) {
      state.activeSceneIndex = 0;
    }
    return proj.scenes[state.activeSceneIndex];
  }

  function getBackdropById(id) {
    return BACKDROPS.find((b) => b.id === id) || BACKDROPS[0];
  }

  function getCharacterById(id) {
    return state.characters.find((c) => c.id === id) || null;
  }

  function makeDefaultScene(index) {
    const bd = BACKDROPS[(index - 1) % BACKDROPS.length];
    return {
      id: uid("scn"),
      title: `Scene ${index}`,
      duration: 4,
      backdropId: bd.id,
      characterId: "",
      mood: "cold",
      effect: "fog",
      transition: "fade",
      caption: ""
    };
  }

  function totalRuntime(project) {
    return project.scenes.reduce((sum, s) => sum + (Number(s.duration) || 0), 0);
  }

  function formatBytes(bytes) {
    if (!bytes || isNaN(bytes)) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showBanner(message, type = "") {
    if (!els.statusBanner) return;
    els.statusBanner.textContent = message;
    els.statusBanner.className = "status-banner" + (type ? ` is-${type}` : "");
    els.statusBanner.hidden = false;
    clearTimeout(statusTimeout);
    statusTimeout = setTimeout(() => {
      els.statusBanner.hidden = true;
    }, 3600);
  }

  function setAudioFeedback(message, type = "") {
    if (!message) {
      els.audioFeedback.hidden = true;
      els.audioFeedback.textContent = "";
      return;
    }
    els.audioFeedback.textContent = message;
    els.audioFeedback.className = "feedback-msg" + (type ? ` is-${type}` : "");
    els.audioFeedback.hidden = false;
  }

  function switchTab(tabName) {
    if (!els.panels[tabName]) return;
    state.activeTab = tabName;
    saveState();

    Object.entries(els.panels).forEach(([key, panel]) => {
      panel.classList.toggle("is-active", key === tabName);
    });
    els.navTabs.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === tabName);
    });
    els.bottomNavBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === tabName);
    });

    if (tabName === "storyboard") {
      renderStoryboard();
    } else if (tabName === "editor") {
      renderEditor();
    } else if (tabName === "characters") {
      renderCharacters();
    } else if (tabName === "audio") {
      hydrateActiveAudio();
    }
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
        const isSelected = p.id === state.activeProjectId;
        const audioTag = p.audio
          ? `Audio: ${escapeHtml(p.audio.source === "url" ? "URL" : "File")}`
          : "No audio";
        return `
          <article class="project-item ${isSelected ? "is-selected" : ""}">
            <div class="project-item-top">
              <div>
                <h4 class="project-item-title">${escapeHtml(p.title)}</h4>
                ${p.notes ? `<p class="project-item-notes">${escapeHtml(p.notes)}</p>` : ""}
              </div>
              <span class="badge ${isSelected ? "badge-accent" : ""}">${isSelected ? "Active" : escapeHtml(p.genre)}</span>
            </div>
            <div class="project-item-meta">
              <span>${escapeHtml(p.genre)}</span>
              <span>${escapeHtml(p.aspect)}</span>
              <span>${p.scenes.length} scene${p.scenes.length === 1 ? "" : "s"}</span>
              <span>${totalRuntime(p)}s</span>
              <span>${audioTag}</span>
            </div>
            <div class="project-item-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-action="open-project" data-id="${p.id}">
                Open Editor
              </button>
              <button type="button" class="btn btn-ghost btn-sm" data-action="audio-project" data-id="${p.id}">
                Audio
              </button>
              ${state.projects.length > 1
                ? `<button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete-project" data-id="${p.id}">Delete</button>`
                : ""}
            </div>
          </article>`;
      })
      .join("");
  }

  function handleCreateProject(e) {
    e.preventDefault();
    const title = els.projectTitleInput.value.trim();
    if (!title) {
      showBanner("Please enter a project title.", "error");
      return;
    }

    const newProj = {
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
          duration: 4,
          backdropId: "forest",
          characterId: state.characters[0] ? state.characters[0].id : "",
          mood: "cold",
          effect: "fog",
          transition: "fade",
          caption: "Every silence in these woods has ears."
        }
      ]
    };

    state.projects.unshift(newProj);
    state.activeProjectId = newProj.id;
    state.activeSceneIndex = 0;
    saveState();

    els.createProjectForm.reset();
    renderAll();
    hydrateActiveAudio();
    showBanner(`Created project "${newProj.title}".`, "success");
    switchTab("editor");
  }

  /* ---------- AUDIO UPLOAD & URL ---------- */
  function setAudioMode(mode) {
    const isFile = mode === "file";
    els.audioModeFile.classList.toggle("is-active", isFile);
    els.audioModeFile.setAttribute("aria-selected", String(isFile));
    els.audioModeUrl.classList.toggle("is-active", !isFile);
    els.audioModeUrl.setAttribute("aria-selected", String(!isFile));
    els.audioFilePane.hidden = !isFile;
    els.audioUrlPane.hidden = isFile;
    setAudioFeedback("");
  }

  function revokeCurrentObjectUrl() {
    if (currentObjectUrl) {
      URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = null;
    }
  }

  function isAcceptedAudioFile(file) {
    const lower = (file.name || "").toLowerCase();
    const extOk = lower.endsWith(".mp3") || lower.endsWith(".wav");
    const mime = (file.type || "").toLowerCase();
    const mimeOk =
      mime === "audio/mpeg" ||
      mime === "audio/mp3" ||
      mime === "audio/wav" ||
      mime === "audio/x-wav" ||
      mime === "audio/wave";
    return extOk || mimeOk;
  }

  async function processLocalAudioFile(file) {
    if (!file) return;
    setAudioFeedback("");

    if (!isAcceptedAudioFile(file)) {
      setAudioFeedback(
        `Unsupported file "${file.name}". Please select an MP3 (.mp3) or WAV (.wav) audio file.`,
        "error"
      );
      return;
    }

    const proj = getActiveProject();
    try {
      const arrayBuffer = await file.arrayBuffer();
      const mimeType = file.type || (file.name.toLowerCase().endsWith(".wav") ? "audio/wav" : "audio/mpeg");
      const blob = new Blob([arrayBuffer], { type: mimeType });

      await window.StudioAudioStore.saveBlob(proj.id, blob, file.name, mimeType);

      proj.audio = {
        source: "file",
        name: file.name,
        url: "",
        mimeType,
        size: file.size,
        duration: 0
      };
      proj.updatedAt = Date.now();
      saveState();

      displayAudioTrack(blob, proj.audio, arrayBuffer);
      renderProjects();
      renderStoryboard();
      setAudioFeedback(`Loaded "${file.name}" (${formatBytes(file.size)}) and saved locally.`, "success");
    } catch (err) {
      setAudioFeedback(`Could not load audio file: ${err.message || err}`, "error");
    }
  }

  function displayAudioTrack(blobOrNull, meta, optionalArrayBuffer) {
    revokeCurrentObjectUrl();

    if (!meta) {
      els.audioEmptyState.hidden = false;
      els.audioPlayerArea.hidden = true;
      els.btnRemoveAudio.hidden = true;
      els.audioElement.removeAttribute("src");
      els.audioElement.load();
      return;
    }

    els.audioEmptyState.hidden = true;
    els.audioPlayerArea.hidden = false;
    els.btnRemoveAudio.hidden = false;
    els.audioTrackTitle.textContent = meta.name || meta.url || "Audio Track";
    els.audioSourceBadge.textContent = meta.source === "url" ? "URL" : "FILE";

    const details = [];
    if (meta.source === "file" && meta.size) details.push(formatBytes(meta.size));
    if (meta.mimeType) details.push(meta.mimeType);
    if (meta.duration > 0) details.push(`${meta.duration.toFixed(1)}s`);
    if (meta.source === "url") details.push(meta.url);
    els.audioTrackDetails.textContent = details.join(" • ") || "Ready";

    let src = "";
    if (blobOrNull) {
      currentObjectUrl = URL.createObjectURL(blobOrNull);
      src = currentObjectUrl;
    } else if (meta.url) {
      src = meta.url;
    }

    els.audioElement.volume = Number(els.audioVolumeRange.value);
    els.audioElement.loop = els.audioLoopToggle.checked;
    els.audioElement.src = src;
    els.audioElement.load();

    if (optionalArrayBuffer) {
      window.StudioAudioStore.drawWaveformFromArrayBuffer(els.audioWaveform, optionalArrayBuffer);
    } else {
      window.StudioAudioStore.drawFallbackWaveform(
        els.audioWaveform,
        meta.source === "url" ? "External audio URL loaded" : "Saved local audio ready"
      );
    }
  }

  async function hydrateActiveAudio() {
    const proj = getActiveProject();
    els.audioProjectName.textContent = proj.title;

    if (!proj.audio) {
      displayAudioTrack(null, null);
      return;
    }

    if (proj.audio.source === "url" && proj.audio.url) {
      els.audioUrlInput.value = proj.audio.url;
      displayAudioTrack(null, proj.audio, null);
      return;
    }

    try {
      const record = await window.StudioAudioStore.loadBlob(proj.id);
      if (record && record.blob) {
        const buffer = await record.blob.arrayBuffer();
        displayAudioTrack(record.blob, proj.audio, buffer);
      } else {
        displayAudioTrack(null, null);
      }
    } catch (_err) {
      displayAudioTrack(null, null);
    }
  }

  function handleAudioUrlSubmit(e) {
    e.preventDefault();
    setAudioFeedback("");
    const rawUrl = els.audioUrlInput.value.trim();

    if (!rawUrl) {
      setAudioFeedback("Please paste a direct MP3 or WAV audio URL.", "error");
      return;
    }

    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch (_err) {
      setAudioFeedback("Invalid URL format. Include https:// or http://.", "error");
      return;
    }

    if (!["http:", "https:"].includes(parsed.protocol)) {
      setAudioFeedback("Only http:// and https:// audio URLs are supported.", "error");
      return;
    }

    const proj = getActiveProject();
    const pathParts = parsed.pathname.split("/");
    const fallbackName = pathParts[pathParts.length - 1] || parsed.hostname;
    const ext = fallbackName.toLowerCase().endsWith(".wav") ? "audio/wav" : "audio/mpeg";

    window.StudioAudioStore.deleteBlob(proj.id).catch(() => {});

    proj.audio = {
      source: "url",
      name: decodeURIComponent(fallbackName),
      url: parsed.href,
      mimeType: ext,
      size: 0,
      duration: 0
    };
    proj.updatedAt = Date.now();
    saveState();

    displayAudioTrack(null, proj.audio, null);
    renderProjects();
    renderStoryboard();
    setAudioFeedback("Audio URL attached. Press play to verify stream playback.", "success");
  }

  async function handleGenerateDemoAudio() {
    setAudioFeedback("");
    try {
      const blob = window.StudioAudioStore.generateHorrorDroneWav(3.5);
      const file = new File([blob], "horror_drone_demo.wav", { type: "audio/wav" });
      await processLocalAudioFile(file);
    } catch (err) {
      setAudioFeedback(`Could not generate demo WAV: ${err.message || err}`, "error");
    }
  }

  async function handleRemoveAudio() {
    const proj = getActiveProject();
    try {
      await window.StudioAudioStore.deleteBlob(proj.id);
    } catch (_err) {
      // Ignore cleanup errors
    }
    proj.audio = null;
    saveState();
    els.audioFileInput.value = "";
    els.audioUrlInput.value = "";
    displayAudioTrack(null, null);
    renderProjects();
    renderStoryboard();
    setAudioFeedback("Audio removed from this project.", "success");
  }

  /* ---------- SCENE EDITOR ---------- */
  function renderBackdropPicker(selectedId) {
    els.backdropPicker.innerHTML = BACKDROPS.map(
      (bd) => `
        <button type="button" class="backdrop-option ${bd.id === selectedId ? "is-selected" : ""}" data-backdrop="${bd.id}">
          <img src="${bd.src}" alt="${escapeHtml(bd.name)}" />
          <span>${escapeHtml(bd.name)}</span>
        </button>`
    ).join("");
  }

  function renderCharacterSelect(selectedId) {
    const options = [`<option value="">None (Empty Scene)</option>`];
    state.characters.forEach((c) => {
      options.push(`<option value="${c.id}" ${c.id === selectedId ? "selected" : ""}>${escapeHtml(c.name)} (${escapeHtml(c.role)})</option>`);
    });
    els.sceneCharacterSelect.innerHTML = options.join("");
  }

  function applyStageVisuals(stageEl, backdropEl, moodEl, charSlotEl, captionEl, scene, aspect) {
    const bd = getBackdropById(scene.backdropId);
    stageEl.dataset.aspect = aspect;
    stageEl.classList.remove("effect-fog", "effect-flicker", "effect-zoom", "effect-shake");
    if (scene.effect && scene.effect !== "none") {
      stageEl.classList.add(`effect-${scene.effect}`);
    }

    backdropEl.src = bd.src;
    backdropEl.alt = bd.name;

    moodEl.className = "stage-mood-layer";
    if (scene.mood && scene.mood !== "neutral") {
      moodEl.classList.add(`mood-${scene.mood}`);
    }

    const character = getCharacterById(scene.characterId);
    if (character && SILHOUETTES[character.silhouette]) {
      charSlotEl.innerHTML = SILHOUETTES[character.silhouette];
      charSlotEl.hidden = false;
    } else {
      charSlotEl.innerHTML = "";
      charSlotEl.hidden = true;
    }

    captionEl.textContent = scene.caption || "";
  }

  function renderEditor() {
    const proj = getActiveProject();
    const scene = getActiveScene();

    els.editorSceneStrip.innerHTML = proj.scenes
      .map(
        (s, idx) => `
        <button type="button" class="scene-pill ${idx === state.activeSceneIndex ? "is-active" : ""}" data-scene-idx="${idx}">
          <span class="scene-pill-num">SCENE ${idx + 1} • ${Number(s.duration) || 4}s</span>
          <span class="scene-pill-title">${escapeHtml(s.title || `Scene ${idx + 1}`)}</span>
        </button>`
      )
      .join("");

    applyStageVisuals(
      els.sceneStage,
      els.stageBackdrop,
      els.stageMoodLayer,
      els.stageCharacterSlot,
      els.stageCaption,
      scene,
      proj.aspect
    );

    els.stageSceneTag.textContent = `Scene ${state.activeSceneIndex + 1} / ${proj.scenes.length}`;
    els.stageDurationTag.textContent = `${Number(scene.duration) || 4}s`;

    els.sceneTitleInput.value = scene.title || "";
    els.sceneDurationInput.value = String(Number(scene.duration) || 4);
    renderBackdropPicker(scene.backdropId);
    renderCharacterSelect(scene.characterId || "");
    els.sceneMoodSelect.value = scene.mood || "neutral";
    els.sceneEffectSelect.value = scene.effect || "none";
    els.sceneTransitionSelect.value = scene.transition || "fade";
    els.sceneCaptionInput.value = scene.caption || "";

    els.btnPrevScene.disabled = state.activeSceneIndex === 0;
    els.btnNextScene.disabled = state.activeSceneIndex >= proj.scenes.length - 1;
    els.btnDeleteScene.disabled = proj.scenes.length <= 1;
  }

  function updateActiveSceneField(patch) {
    const proj = getActiveProject();
    const scene = getActiveScene();
    Object.assign(scene, patch);
    proj.updatedAt = Date.now();
    saveState();

    // Fast DOM sync without rebuilding focus inputs
    applyStageVisuals(
      els.sceneStage,
      els.stageBackdrop,
      els.stageMoodLayer,
      els.stageCharacterSlot,
      els.stageCaption,
      scene,
      proj.aspect
    );
    els.stageDurationTag.textContent = `${Number(scene.duration) || 4}s`;
    els.statRuntime.textContent = `${totalRuntime(proj)}s`;

    const activePill = els.editorSceneStrip.querySelector(`.scene-pill[data-scene-idx="${state.activeSceneIndex}"]`);
    if (activePill) {
      activePill.querySelector(".scene-pill-num").textContent = `SCENE ${state.activeSceneIndex + 1} • ${Number(scene.duration) || 4}s`;
      activePill.querySelector(".scene-pill-title").textContent = scene.title || `Scene ${state.activeSceneIndex + 1}`;
    }
  }

  /* ---------- CHARACTERS ---------- */
  function renderCharacters() {
    els.charactersCountLabel.textContent = `${state.characters.length} character${state.characters.length === 1 ? "" : "s"}`;
    els.charactersGrid.innerHTML = state.characters
      .map(
        (c) => `
        <article class="char-card">
          <div class="char-avatar">${SILHOUETTES[c.silhouette] || SILHOUETTES.watcher}</div>
          <div class="char-body">
            <div class="char-head">
              <strong>${escapeHtml(c.name)}</strong>
              <span class="badge">${escapeHtml(c.role)}</span>
            </div>
            <p class="char-notes">${escapeHtml(c.notes || "No notes yet.")}</p>
            <div class="char-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-action="cast-char" data-id="${c.id}">
                Cast in Scene
              </button>
              ${!c.builtIn
                ? `<button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete-char" data-id="${c.id}">Remove</button>`
                : ""}
            </div>
          </div>
        </article>`
      )
      .join("");
  }

  function handleCreateCharacter(e) {
    e.preventDefault();
    const name = els.charNameInput.value.trim();
    if (!name) return;

    state.characters.push({
      id: uid("char"),
      name,
      role: els.charRoleInput.value,
      silhouette: els.charSilhouetteInput.value,
      notes: els.charNotesInput.value.trim(),
      builtIn: false
    });
    saveState();
    els.createCharacterForm.reset();
    renderCharacters();
    renderProjects();
    renderCharacterSelect(getActiveScene().characterId || "");
    showBanner(`Added "${name}" to the character library.`, "success");
  }

  /* ---------- STORYBOARD ---------- */
  function renderStoryboard() {
    const proj = getActiveProject();
    const total = totalRuntime(proj);

    els.sbSummaryProject.textContent = `Project: ${proj.title}`;
    els.sbSummaryScenes.textContent = `${proj.scenes.length} scene${proj.scenes.length === 1 ? "" : "s"}`;
    els.sbSummaryDuration.textContent = `${total}s total`;
    els.sbSummaryAudio.textContent = proj.audio ? `Audio: ${proj.audio.name}` : "No audio attached";

    els.storyboardGrid.innerHTML = proj.scenes
      .map((s, idx) => {
        const bd = getBackdropById(s.backdropId);
        const char = getCharacterById(s.characterId);
        return `
          <article class="sb-card" data-edit-scene="${idx}">
            <div class="sb-thumb">
              <img src="${bd.src}" alt="${escapeHtml(bd.name)}" />
              <span class="sb-thumb-num">SCENE ${idx + 1}</span>
              <span class="sb-thumb-dur">${Number(s.duration) || 4}s</span>
            </div>
            <div class="sb-body">
              <h4 class="sb-title">${escapeHtml(s.title || `Scene ${idx + 1}`)}</h4>
              <p class="sb-caption">${s.caption ? escapeHtml(s.caption) : "No caption set"}</p>
              <div class="sb-tags">
                <span class="badge">${escapeHtml(s.mood || "neutral")}</span>
                <span class="badge">${escapeHtml(s.effect || "none")}</span>
                ${char ? `<span class="badge badge-accent">${escapeHtml(char.name)}</span>` : ""}
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  /* ---------- STORYBOARD PLAYBACK PREVIEW ---------- */
  function getSceneAtTime(scenes, elapsed) {
    let cursor = 0;
    for (let i = 0; i < scenes.length; i++) {
      const dur = Math.max(1, Number(scenes[i].duration) || 4);
      if (elapsed < cursor + dur || i === scenes.length - 1) {
        return { index: i, scene: scenes[i] };
      }
      cursor += dur;
    }
    return { index: 0, scene: scenes[0] };
  }

  function updatePreviewFrame() {
    const proj = getActiveProject();
    const total = Math.max(1, totalRuntime(proj));
    const { index, scene } = getSceneAtTime(proj.scenes, previewElapsed);

    if (index !== previewCurrentSceneIdx) {
      previewCurrentSceneIdx = index;
      applyStageVisuals(
        els.previewStage,
        els.previewBackdrop,
        els.previewMoodLayer,
        els.previewCharacterSlot,
        els.previewCaption,
        scene,
        proj.aspect
      );
      els.previewSceneLabel.textContent = `Scene ${index + 1} / ${proj.scenes.length} — ${scene.title}`;
    }

    els.previewTimeLabel.textContent = `${Math.min(previewElapsed, total).toFixed(1)}s / ${total.toFixed(1)}s`;
    els.previewProgressFill.style.width = `${Math.min(100, (previewElapsed / total) * 100)}%`;
  }

  function startPreviewPlayback() {
    const proj = getActiveProject();
    previewPlaying = true;
    els.btnTogglePreviewPlay.textContent = "Pause";

    if (proj.audio && els.audioElement.src) {
      els.audioElement.loop = els.audioLoopToggle.checked;
      els.audioElement.play().catch(() => {});
      els.previewAudioStatus.textContent = `Audio: ${proj.audio.name}`;
    } else {
      els.previewAudioStatus.textContent = "Audio: None";
    }

    clearInterval(previewTimer);
    previewTimer = setInterval(() => {
      if (!previewPlaying) return;
      const total = Math.max(1, totalRuntime(getActiveProject()));
      previewElapsed += 0.1;
      if (previewElapsed >= total) {
        previewElapsed = total;
        updatePreviewFrame();
        pausePreviewPlayback();
        return;
      }
      updatePreviewFrame();
    }, 100);
  }

  function pausePreviewPlayback() {
    previewPlaying = false;
    els.btnTogglePreviewPlay.textContent = "Play";
    clearInterval(previewTimer);
    els.audioElement.pause();
  }

  function openPreviewModal() {
    previewElapsed = 0;
    previewCurrentSceneIdx = -1;
    els.previewModal.hidden = false;
    if (els.audioElement.src) {
      els.audioElement.currentTime = 0;
    }
    updatePreviewFrame();
    startPreviewPlayback();
  }

  function closePreviewModal() {
    pausePreviewPlayback();
    els.previewModal.hidden = true;
  }

  function renderAll() {
    renderProjects();
    renderEditor();
    renderCharacters();
    renderStoryboard();
  }

  /* ---------- EVENT LISTENERS ---------- */
  function bindEvents() {
    els.navTabs.forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));
    els.bottomNavBtns.forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));

    els.btnHeaderNewProject.addEventListener("click", () => {
      switchTab("projects");
      els.projectTitleInput.focus();
    });

    els.createProjectForm.addEventListener("submit", handleCreateProject);

    els.projectsList.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;

      if (action === "open-project" || action === "audio-project") {
        state.activeProjectId = id;
        state.activeSceneIndex = 0;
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
        window.StudioAudioStore.deleteBlob(id).catch(() => {});
        saveState();
        renderAll();
        hydrateActiveAudio();
        showBanner("Project deleted.", "success");
      }
    });

    // Audio
    els.audioModeFile.addEventListener("click", () => setAudioMode("file"));
    els.audioModeUrl.addEventListener("click", () => setAudioMode("url"));
    els.audioFileInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) processLocalAudioFile(file);
    });
    els.audioDropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      els.audioDropzone.classList.add("is-dragover");
    });
    els.audioDropzone.addEventListener("dragleave", () => {
      els.audioDropzone.classList.remove("is-dragover");
    });
    els.audioDropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      els.audioDropzone.classList.remove("is-dragover");
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) processLocalAudioFile(file);
    });
    els.btnGenerateDemoAudio.addEventListener("click", handleGenerateDemoAudio);
    els.audioUrlForm.addEventListener("submit", handleAudioUrlSubmit);
    els.btnRemoveAudio.addEventListener("click", handleRemoveAudio);

    els.audioVolumeRange.addEventListener("input", () => {
      const val = Number(els.audioVolumeRange.value);
      els.audioElement.volume = val;
      els.audioVolumeLabel.textContent = `${Math.round(val * 100)}%`;
    });

    els.audioLoopToggle.addEventListener("change", () => {
      els.audioElement.loop = els.audioLoopToggle.checked;
    });

    els.audioElement.addEventListener("loadedmetadata", () => {
      const proj = getActiveProject();
      if (proj.audio && isFinite(els.audioElement.duration)) {
        proj.audio.duration = els.audioElement.duration;
        saveState();
        const details = [];
        if (proj.audio.source === "file" && proj.audio.size) details.push(formatBytes(proj.audio.size));
        if (proj.audio.mimeType) details.push(proj.audio.mimeType);
        details.push(`${proj.audio.duration.toFixed(1)}s`);
        if (proj.audio.source === "url") details.push(proj.audio.url);
        els.audioTrackDetails.textContent = details.join(" • ");
      }
    });

    els.audioElement.addEventListener("error", () => {
      const proj = getActiveProject();
      if (!proj.audio || !els.audioElement.src) return;
      if (proj.audio.source === "url") {
        setAudioFeedback(
          "Could not play this audio URL. Check that the link is a direct MP3/WAV file and allows browser playback (CORS/HTTPS).",
          "error"
        );
      } else {
        setAudioFeedback("Browser could not decode this audio file. Try a standard MP3 or PCM WAV file.", "error");
      }
    });

    // Editor
    els.editorSceneStrip.addEventListener("click", (e) => {
      const pill = e.target.closest("button[data-scene-idx]");
      if (!pill) return;
      state.activeSceneIndex = Number(pill.dataset.sceneIdx);
      saveState();
      renderEditor();
    });

    els.btnAddScene.addEventListener("click", () => {
      const proj = getActiveProject();
      proj.scenes.push(makeDefaultScene(proj.scenes.length + 1));
      state.activeSceneIndex = proj.scenes.length - 1;
      saveState();
      renderAll();
      showBanner("Added a new scene.", "success");
    });

    els.btnPrevScene.addEventListener("click", () => {
      if (state.activeSceneIndex > 0) {
        state.activeSceneIndex -= 1;
        saveState();
        renderEditor();
      }
    });

    els.btnNextScene.addEventListener("click", () => {
      const proj = getActiveProject();
      if (state.activeSceneIndex < proj.scenes.length - 1) {
        state.activeSceneIndex += 1;
        saveState();
        renderEditor();
      }
    });

    els.btnDuplicateScene.addEventListener("click", () => {
      const proj = getActiveProject();
      const copy = { ...getActiveScene(), id: uid("scn"), title: `${getActiveScene().title} (Copy)` };
      proj.scenes.splice(state.activeSceneIndex + 1, 0, copy);
      state.activeSceneIndex += 1;
      saveState();
      renderAll();
      showBanner("Scene duplicated.", "success");
    });

    els.btnDeleteScene.addEventListener("click", () => {
      const proj = getActiveProject();
      if (proj.scenes.length <= 1) return;
      proj.scenes.splice(state.activeSceneIndex, 1);
      state.activeSceneIndex = Math.max(0, state.activeSceneIndex - 1);
      saveState();
      renderAll();
      showBanner("Scene deleted.", "success");
    });

    els.backdropPicker.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-backdrop]");
      if (!btn) return;
      const backdropId = btn.dataset.backdrop;
      updateActiveSceneField({ backdropId });
      renderBackdropPicker(backdropId);
    });

    els.sceneTitleInput.addEventListener("input", () => updateActiveSceneField({ title: els.sceneTitleInput.value }));
    els.sceneDurationInput.addEventListener("input", () => {
      const d = Math.max(1, Math.min(60, Number(els.sceneDurationInput.value) || 4));
      updateActiveSceneField({ duration: d });
    });
    els.sceneCharacterSelect.addEventListener("change", () =>
      updateActiveSceneField({ characterId: els.sceneCharacterSelect.value })
    );
    els.sceneMoodSelect.addEventListener("change", () =>
      updateActiveSceneField({ mood: els.sceneMoodSelect.value })
    );
    els.sceneEffectSelect.addEventListener("change", () =>
      updateActiveSceneField({ effect: els.sceneEffectSelect.value })
    );
    els.sceneTransitionSelect.addEventListener("change", () =>
      updateActiveSceneField({ transition: els.sceneTransitionSelect.value })
    );
    els.sceneCaptionInput.addEventListener("input", () =>
      updateActiveSceneField({ caption: els.sceneCaptionInput.value })
    );

    // Characters
    els.createCharacterForm.addEventListener("submit", handleCreateCharacter);
    els.charactersGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;

      if (action === "cast-char") {
        const char = getCharacterById(id);
        updateActiveSceneField({ characterId: id });
        switchTab("editor");
        showBanner(`Cast "${char ? char.name : "character"}" in Scene ${state.activeSceneIndex + 1}.`, "success");
      } else if (action === "delete-char") {
        state.characters = state.characters.filter((c) => c.id !== id);
        state.projects.forEach((p) =>
          p.scenes.forEach((s) => {
            if (s.characterId === id) s.characterId = "";
          })
        );
        saveState();
        renderAll();
        showBanner("Character removed.", "success");
      }
    });

    // Storyboard
    els.storyboardGrid.addEventListener("click", (e) => {
      const card = e.target.closest(".sb-card[data-edit-scene]");
      if (!card) return;
      state.activeSceneIndex = Number(card.dataset.editScene);
      saveState();
      switchTab("editor");
    });

    els.btnPlayStoryboard.addEventListener("click", openPreviewModal);
    els.btnClosePreview.addEventListener("click", closePreviewModal);
    els.previewModal.addEventListener("click", (e) => {
      if (e.target === els.previewModal) closePreviewModal();
    });
    els.btnRestartPreview.addEventListener("click", () => {
      previewElapsed = 0;
      previewCurrentSceneIdx = -1;
      if (els.audioElement.src) els.audioElement.currentTime = 0;
      updatePreviewFrame();
      startPreviewPlayback();
    });
    els.btnTogglePreviewPlay.addEventListener("click", () => {
      if (previewPlaying) {
        pausePreviewPlayback();
      } else {
        const total = Math.max(1, totalRuntime(getActiveProject()));
        if (previewElapsed >= total) {
          previewElapsed = 0;
          previewCurrentSceneIdx = -1;
          if (els.audioElement.src) els.audioElement.currentTime = 0;
        }
        startPreviewPlayback();
      }
    });
  }

  function init() {
    renderAll();
    bindEvents();
    switchTab(state.activeTab || "projects");
    hydrateActiveAudio();
  }

  init();
})();
