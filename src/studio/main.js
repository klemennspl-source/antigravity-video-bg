(function () {
  if (globalThis.__AGY_STUDIO_V6__) return;
  globalThis.__AGY_STUDIO_V6__ = true;

  const g = globalThis;
  const h = g.location?.hostname;
  const okHost =
    !g.location ||
    (/^https?:$/.test(g.location.protocol ?? "") && (h === "127.0.0.1" || h === "localhost"));
  if (!okHost || (g.top && g.self && g.top !== g.self)) {
    return;
  }

  const STUDIO = g.__AGY_STUDIO_NS__;
  if (!STUDIO) return;

  let state = { ...STUDIO.DEFAULT_CONFIG, customPresets: {}, customFolders: [], favorites: [] };
  let mediaList = [];
  let snippets = [];
  let notesContent = "";
  let panelOpen = false;
  let activeTab = "media";
  let manualPaused = false;
  let isWindowActive = true;
  let glowTimer = null;
  let rotateTimer = null;
  let glowTick = 0;
  let mouse = { x: -9999, y: -9999, active: false };

  const isImageFile = (p) => /\.(gif|png|jpe?g|webp)$/i.test(p || "");
  const isMediaFile = (p) => /\.(mp4|webm|mov|m4v|gif|png|jpe?g|webp)$/i.test(p || "");
  const shouldRun = () => !state.autoPause || isWindowActive;

  const showToast = (msg, iconName = "check") => {
    const doc = g.document;
    const wrap = doc?.getElementById("agy-toast-wrap");
    if (!wrap) return;
    const toast = doc.createElement("div");
    toast.className = "agy-toast";
    toast.innerHTML = STUDIO.icon(iconName, 14) + "<span>" + String(msg) + "</span>";
    wrap.appendChild(toast);
    g.setTimeout(() => toast.remove(), 2600);
  };

  const productivity = STUDIO.createProductivity(
    g,
    () => state,
    (partial) => saveConfig(partial),
    showToast
  );

  const fxEngine = STUDIO.createFxEngine(
    g,
    () => state,
    shouldRun,
    () => mouse,
    (fps) => {
      const badge = g.document?.getElementById("agy-fps-badge");
      if (badge && state.showFps) {
        badge.style.display = "inline-block";
        badge.textContent = fps + " FPS";
      }
    }
  );

  const applyVisuals = () => {
    const doc = g.document;
    if (!doc) return;

    const isImg = isImageFile(state.activeVideo);
    const video = doc.getElementById("agy-bg-video");
    const img = doc.getElementById("agy-bg-image");

    const filterStr =
      "blur(" + (state.blur || 0) + "px) " +
      "brightness(" + (state.brightness ?? 1) + ") " +
      "contrast(" + (state.contrast ?? 1) + ") " +
      "saturate(" + (state.saturate ?? 1) + ") " +
      "grayscale(" + (state.grayscale || 0) + "%) " +
      "sepia(" + (state.sepia || 0) + "%) " +
      "hue-rotate(" + (state.hueRotate || 0) + "deg)";

    const z = Number(state.zoom || 100) / 100;
    const sx = state.flipX ? -z : z;
    const sy = state.flipY ? -z : z;
    const rot = Number(state.rotate || 0);
    const transformStr = "scale(" + sx.toFixed(2) + ", " + sy.toFixed(2) + ") rotate(" + rot + "deg)";
    const fit = state.objectFit || "cover";
    const pos = (state.posX ?? 50) + "% " + (state.posY ?? 50) + "%";

    if (video) {
      const showVid = state.enabled && !isImg;
      video.style.display = showVid ? "block" : "none";
      video.style.opacity = String(state.opacity ?? 0.24);
      video.style.mixBlendMode = state.blendMode || "screen";
      video.style.objectFit = fit;
      video.style.objectPosition = pos;
      video.style.filter = filterStr;
      video.style.transform = transformStr;
      video.playbackRate = Number(state.speed || 1);
      const vol = Math.max(0, Math.min(1, Number(state.volume ?? 0)));
      video.volume = vol;
      video.muted = vol <= 0;
      if (showVid && !manualPaused && shouldRun()) {
        video.play?.().catch(() => {});
      } else {
        video.pause?.();
      }
    }

    if (img) {
      const showImg = state.enabled && isImg;
      img.style.display = showImg ? "block" : "none";
      img.style.opacity = String(state.opacity ?? 0.24);
      img.style.mixBlendMode = state.blendMode || "screen";
      img.style.objectFit = fit;
      img.style.objectPosition = pos;
      img.style.filter = filterStr;
      img.style.transform = transformStr;
    }

    const canvas = doc.getElementById("agy-fx-canvas");
    if (canvas) {
      const fxActive = state.fxEnabled && state.effect && state.effect !== "none";
      canvas.style.display = fxActive ? "block" : "none";
      canvas.style.opacity = String(state.effectOpacity ?? 0.75);
    }

    const overlay = doc.getElementById("agy-bg-overlay");
    if (overlay) {
      const vig = Number(state.vignette || 0);
      const tintOp = Number(state.tintOpacity || 0);
      const tintHex = state.tintColor || "#000000";
      const r = parseInt(tintHex.slice(1, 3), 16) || 0;
      const gr = parseInt(tintHex.slice(3, 5), 16) || 0;
      const b = parseInt(tintHex.slice(5, 7), 16) || 0;
      overlay.style.backgroundColor = tintOp > 0 ? "rgba(" + r + "," + gr + "," + b + "," + tintOp + ")" : "transparent";
      overlay.style.backgroundImage = state.crtScanlines
        ? "repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0px, rgba(0,0,0,0.18) 1px, transparent 1px, transparent 3px)"
        : "none";
      const glow = Number(state.borderGlow || 0);
      const acc = state.accentColor || "#60a5fa";
      const shadows = [];
      if (vig > 0) shadows.push("inset 0 0 " + Math.round(vig * 3) + "px rgba(0,0,0," + Math.min(0.9, vig / 100) + ")");
      if (glow > 0 && state.glowMode === "static") shadows.push("inset 0 0 " + glow * 2 + "px " + acc + "66");
      overlay.style.boxShadow = shadows.join(", ");
    }

    let themeStyle = doc.getElementById("agy-theme-override");
    if (!themeStyle) {
      themeStyle = doc.createElement("style");
      themeStyle.id = "agy-theme-override";
      (doc.head || doc.documentElement).appendChild(themeStyle);
    }

    const excl = ":not(#agy-bg-panel):not(#agy-bg-panel *):not(#agy-media-modal):not(#agy-media-modal *):not(#agy-dock):not(#agy-dock *)";
    const fontRule =
      state.fontFamily && state.fontFamily !== "default"
        ? "*" + excl + " { font-family: " + state.fontFamily + " !important; }"
        : "";
    const scaleRule =
      state.fontScale && Number(state.fontScale) !== 100
        ? "html { font-size: " + state.fontScale + "% !important; }"
        : "";
    const spacingRule =
      state.letterSpacing && Number(state.letterSpacing) !== 0
        ? "body *" + excl + " { letter-spacing: " + state.letterSpacing + "px !important; }"
        : "";
    const headingRule = state.headingColor
      ? "h1" + excl + ", h2" + excl + ", h3" + excl + ", h4" + excl + ", h5" + excl + ", h6" + excl + " { color: " + state.headingColor + " !important; }"
      : "";
    const bodyRule = state.bodyTextColor
      ? "p" + excl + ", span" + excl + ", li" + excl + ", td" + excl + ", label" + excl + " { color: " + state.bodyTextColor + " !important; }"
      : "";
    const sidebarRule = state.sidebarTextColor
      ? "aside *" + excl + ", nav *" + excl + ", [class*='sidebar'] *" + excl + " { color: " + state.sidebarTextColor + " !important; }"
      : "";
    const codeRule = state.codeTextColor
      ? "code" + excl + ", pre" + excl + ", code *" + excl + ", pre *" + excl + " { color: " + state.codeTextColor + " !important; }"
      : "";
    const linkRule = state.linkColor
      ? "a" + excl + ", a *" + excl + " { color: " + state.linkColor + " !important; }"
      : "";
    const accentRule = state.accentColor ? ":root { --agy-accent: " + state.accentColor + "; }" : "";

    themeStyle.textContent = [
      accentRule, fontRule, scaleRule, spacingRule,
      headingRule, bodyRule, sidebarRule, codeRule, linkRule,
      state.customCss || "",
    ].join("\n");

    const dock = doc.getElementById("agy-dock");
    const fab = doc.getElementById("agy-bg-fab");
    if (dock) dock.style.display = state.hideFab ? "none" : "flex";
    if (fab && state.accentColor) {
      fab.style.borderColor = state.accentColor + "99";
      fab.style.boxShadow = "0 4px 16px " + state.accentColor + "44";
    }

    const needsGlowLoop = (state.glowMode === "rainbow" || state.glowMode === "breathing") && Number(state.borderGlow || 0) > 0;
    if (needsGlowLoop && !glowTimer) {
      glowTimer = g.setInterval(() => {
        if (!shouldRun()) return;
        glowTick = (glowTick + 4) % 360;
        const ov = g.document?.getElementById("agy-bg-overlay");
        const fb = g.document?.getElementById("agy-bg-fab");
        const glow = Number(state.borderGlow || 0);
        if (!ov || glow <= 0) return;
        const vig = Number(state.vignette || 0);
        const sh = [];
        if (vig > 0) sh.push("inset 0 0 " + Math.round(vig * 3) + "px rgba(0,0,0," + Math.min(0.9, vig / 100) + ")");
        if (state.glowMode === "rainbow") {
          const col = "hsl(" + glowTick + ", 85%, 62%)";
          sh.push("inset 0 0 " + glow * 2 + "px " + col);
          if (fb) fb.style.borderColor = col;
        } else {
          const pulse = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin((glowTick * Math.PI) / 180));
          const alphaHex = Math.round(pulse * 200).toString(16).padStart(2, "0");
          sh.push("inset 0 0 " + Math.round(glow * 2 * pulse + 4) + "px " + (state.accentColor || "#60a5fa") + alphaHex);
        }
        ov.style.boxShadow = sh.join(", ");
      }, 55);
    } else if (!needsGlowLoop && glowTimer) {
      g.clearInterval(glowTimer);
      glowTimer = null;
    }

    productivity.apply();
  };

  const setMediaSource = (filePath) => {
    const doc = g.document;
    if (!doc) return;
    const src = "agy-bg://video/stream" + (filePath ? "?file=" + encodeURIComponent(filePath) + "&t=" + Date.now() : "?t=" + Date.now());
    const video = doc.getElementById("agy-bg-video");
    const img = doc.getElementById("agy-bg-image");
    if (isImageFile(filePath)) {
      if (video) video.pause?.();
      if (img) img.src = src;
    } else if (video) {
      video.src = src;
      video.load?.();
    }
    applyVisuals();
  };

  const setupAutoRotate = () => {
    if (rotateTimer) {
      g.clearInterval(rotateTimer);
      rotateTimer = null;
    }
    const mins = Number(state.autoRotateMin || 0);
    if (mins > 0) {
      rotateTimer = g.setInterval(() => {
        if (mediaList.length > 1) stepMedia(1);
      }, mins * 60 * 1000);
    }
  };

  const stepMedia = (dir) => {
    if (mediaList.length === 0) return;
    let nextIdx = 0;
    if (state.shuffle && mediaList.length > 1) {
      const curIdx = mediaList.findIndex((m) => m.path === state.activeVideo);
      do {
        nextIdx = Math.floor(Math.random() * mediaList.length);
      } while (nextIdx === curIdx);
    } else {
      const curIdx = mediaList.findIndex((m) => m.path === state.activeVideo);
      nextIdx = curIdx === -1 ? 0 : (curIdx + dir + mediaList.length) % mediaList.length;
    }
    const nextPath = mediaList[nextIdx].path;
    manualPaused = false;
    saveConfig({ activeVideo: nextPath, enabled: true });
    setMediaSource(nextPath);
    ui.render();
  };

  const saveConfig = async (partial) => {
    const prevFx = state.effect;
    const prevFxEn = state.fxEnabled;
    const prevRot = state.autoRotateMin;
    state = { ...state, ...partial };
    applyVisuals();
    if (state.autoRotateMin !== prevRot) setupAutoRotate();
    if (state.fxEnabled && state.effect !== "none") {
      if (!prevFxEn || prevFx === "none" || partial.effectDensity || partial.effectSize) {
        fxEngine.reinit();
      }
      fxEngine.start();
    }
    try {
      await fetch("agy-bg://api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state),
      });
    } catch {}
  };

  const saveSnippets = async (nextList) => {
    snippets = nextList;
    try {
      await fetch("agy-bg://api/snippets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ snippets: nextList }),
      });
    } catch {}
  };

  const saveNotes = async (content) => {
    notesContent = content;
    try {
      await fetch("agy-bg://api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
    } catch {}
  };

  const refreshData = async () => {
    try {
      const [listRes, snipRes, notesRes] = await Promise.all([
        fetch("agy-bg://api/list"),
        fetch("agy-bg://api/snippets"),
        fetch("agy-bg://api/notes"),
      ]);
      if (listRes.ok) {
        const data = await listRes.json();
        mediaList = Array.isArray(data.videos) ? data.videos : [];
        if (data.config) {
          const prevFile = state.activeVideo;
          state = {
            ...state,
            ...data.config,
            customPresets: data.config.customPresets || {},
            customFolders: data.config.customFolders || [],
            favorites: data.config.favorites || [],
          };
          if (state.activeVideo !== prevFile) setMediaSource(state.activeVideo);
        }
      }
      if (snipRes.ok) {
        const sData = await snipRes.json();
        if (Array.isArray(sData.snippets)) snippets = sData.snippets;
      }
      if (notesRes.ok) {
        const nData = await notesRes.json();
        if (typeof nData.content === "string") notesContent = nData.content;
      }
      applyVisuals();
      setupAutoRotate();
      if (state.fxEnabled && state.effect && state.effect !== "none") fxEngine.start();
      ui.render();
    } catch {}
  };

  const ui = STUDIO.createUI({
    g,
    getState: () => state,
    getMediaList: () => mediaList,
    getSnippets: () => snippets,
    getNotes: () => notesContent,
    saveConfig,
    saveSnippets,
    saveNotes,
    refreshData,
    setMediaSource,
    stepMedia,
    toggleManualPause: () => {
      manualPaused = !manualPaused;
      applyVisuals();
      return manualPaused;
    },
    applyVisuals,
    showToast,
    productivity,
    isPanelOpen: () => panelOpen,
    setPanelOpen: (v) => { panelOpen = v; },
    getActiveTab: () => activeTab,
    setActiveTab: (t) => { activeTab = t; },
    setMouse: (x, y, active) => { mouse = { x, y, active }; },
  });

  // Keyboard shortcuts (Ctrl+Shift on Windows/Linux, Cmd+Shift on macOS)
  g.addEventListener?.("keydown", (e) => {
    if (!(e.ctrlKey || e.metaKey) || !e.shiftKey) return;
    const k = e.key?.toLowerCase();
    if (k === "b") {
      e.preventDefault();
      panelOpen = !panelOpen;
      if (panelOpen) refreshData();
      ui.render();
    } else if (k === "v") {
      e.preventDefault();
      saveConfig({ enabled: !state.enabled });
      ui.render();
      showToast(state.enabled ? "Media enabled" : "Media hidden", "film");
    } else if (k === "e") {
      e.preventDefault();
      saveConfig({ fxEnabled: !state.fxEnabled });
      ui.render();
      showToast(state.fxEnabled ? "Effects enabled" : "Effects paused", "snowflake");
    } else if (k === "x") {
      e.preventDefault();
      saveConfig({ privacyBlur: !state.privacyBlur });
      ui.render();
      showToast(state.privacyBlur ? "Privacy Blur enabled" : "Privacy Blur disabled", "eyeOff");
    } else if (k === "z") {
      e.preventDefault();
      saveConfig({ zenMode: !state.zenMode });
      ui.render();
      showToast(state.zenMode ? "Zen Mode enabled" : "Zen Mode disabled", "maximize");
    } else if (k === "p") {
      e.preventDefault();
      panelOpen = true;
      activeTab = "tools";
      refreshData();
      ui.render();
    }
  });

  // Drag & Drop media file onto Studio panel or Media Library
  g.addEventListener?.("dragover", (e) => {
    if (e.target?.closest?.("#agy-bg-panel") || e.target?.closest?.("#agy-media-modal")) {
      e.preventDefault();
    }
  });
  g.addEventListener?.("drop", (e) => {
    if (!e.target?.closest?.("#agy-bg-panel") && !e.target?.closest?.("#agy-media-modal")) return;
    const file = e.dataTransfer?.files?.[0];
    if (file && file.path && isMediaFile(file.path)) {
      e.preventDefault();
      manualPaused = false;
      saveConfig({ activeVideo: file.path, enabled: true });
      setMediaSource(file.path);
      refreshData();
      showToast("Loaded dropped media: " + file.name, "upload");
    }
  });

  // Auto-Pause when hidden or unfocused
  const updateActiveState = () => {
    isWindowActive = !g.document?.hidden && (typeof g.document?.hasFocus !== "function" || g.document.hasFocus());
    applyVisuals();
    if (shouldRun() && state.fxEnabled && state.effect && state.effect !== "none") {
      fxEngine.start();
    }
  };
  g.document?.addEventListener?.("visibilitychange", updateActiveState);
  g.addEventListener?.("blur", () => {
    isWindowActive = false;
    applyVisuals();
  });
  g.addEventListener?.("focus", () => {
    isWindowActive = true;
    applyVisuals();
    if (state.fxEnabled && state.effect && state.effect !== "none") {
      fxEngine.start();
    }
  });

  const boot = () => {
    ui.ensureUI();
    refreshData();
  };
  if (g.document?.readyState === "loading") {
    g.document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
  g.addEventListener?.("load", boot);
})();
