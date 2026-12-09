(function () {
  const STUDIO = (globalThis.__AGY_STUDIO_NS__ = globalThis.__AGY_STUDIO_NS__ || {});

  STUDIO.createUI = function (ctx) {
    const {
      g,
      getState,
      getMediaList,
      getSnippets,
      getNotes,
      saveConfig,
      saveSnippets,
      saveNotes,
      refreshData,
      setMediaSource,
      stepMedia,
      toggleManualPause,
      applyVisuals,
      showToast,
      productivity,
      isPanelOpen,
      setPanelOpen,
      getActiveTab,
      setActiveTab,
    } = ctx;

    let libraryOpen = false;
    let libraryFilter = "all"; // 'all', 'video', 'image', 'favorites'
    let mediaSearch = "";
    let snippetSearch = "";
    let notesSaveTimer = null;
    const modKey = /Mac/i.test(g.navigator?.platform || g.navigator?.userAgent || "") ? "Cmd" : "Ctrl";

    const makeSectionColorRow = (label, inputId, key) =>
      '<div class="agy-bg-row">' +
      '<span style="min-width:86px;">' +
      label +
      "</span>" +
      '<div class="agy-swatches" data-target="' +
      inputId +
      '" data-key="' +
      key +
      '"></div>' +
      '<div style="display:flex;gap:4px;align-items:center;">' +
      '<input id="' +
      inputId +
      '" type="color" class="agy-color-inp" />' +
      '<button data-clr="' +
      key +
      '" class="agy-pill-btn agy-clr-rst" title="Reset">' +
      STUDIO.icon("rotateCcw", 11) +
      "</button></div></div>";

    const escHtml = (s) =>
      String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const renderMediaListInto = (container, isModal) => {
      const doc = g.document;
      if (!doc || !container) return;
      const state = getState();
      const favSet = new Set((state.favorites || []).map((f) => String(f).toLowerCase()));
      const q = mediaSearch.trim().toLowerCase();

      const items = getMediaList().filter((m) => {
        if (q && !m.name.toLowerCase().includes(q) && !m.dir.toLowerCase().includes(q)) return false;
        if (isModal) {
          if (libraryFilter === "video" && m.kind !== "video") return false;
          if (libraryFilter === "image" && m.kind !== "image") return false;
          if (libraryFilter === "favorites" && !favSet.has(m.path.toLowerCase())) return false;
        }
        return true;
      });

      container.innerHTML = "";
      if (items.length === 0) {
        const empty = doc.createElement("div");
        empty.className = "agy-bg-empty";
        empty.textContent = "No matching media files. Click Browse or + Add Folder.";
        container.appendChild(empty);
        return;
      }

      for (const m of items) {
        const isFav = favSet.has(m.path.toLowerCase());
        const isActive = state.activeVideo === m.path;

        if (isModal) {
          const card = doc.createElement("div");
          card.className = "agy-lib-card" + (isActive ? " active" : "");
          card.title = m.path;

          const thumbWrap = doc.createElement("div");
          thumbWrap.className = "agy-lib-thumb";
          const url = "agy-bg://video/thumb?file=" + encodeURIComponent(m.path);
          if (m.kind === "image") {
            const im = doc.createElement("img");
            im.src = url;
            im.loading = "lazy";
            thumbWrap.appendChild(im);
          } else {
            const vid = doc.createElement("video");
            vid.src = url;
            vid.muted = true;
            vid.preload = "metadata";
            vid.onmouseenter = () => vid.play?.().catch(() => {});
            vid.onmouseleave = () => vid.pause?.();
            thumbWrap.appendChild(vid);
          }

          const favBtn = doc.createElement("button");
          favBtn.className = "agy-lib-fav" + (isFav ? " on" : "");
          favBtn.innerHTML = STUDIO.icon(isFav ? "starFilled" : "star", 13);
          favBtn.title = "Toggle Favorite";
          favBtn.onclick = (e) => {
            e.stopPropagation();
            const curFavs = state.favorites || [];
            const nextFavs = isFav
              ? curFavs.filter((f) => f.toLowerCase() !== m.path.toLowerCase())
              : [...curFavs, m.path];
            saveConfig({ favorites: nextFavs });
            render();
          };
          thumbWrap.appendChild(favBtn);

          const meta = doc.createElement("div");
          meta.className = "agy-lib-meta";
          meta.innerHTML =
            '<span class="agy-lib-kind">' +
            STUDIO.icon(m.kind === "image" ? "image" : "film", 12) +
            '</span><span class="agy-lib-name">' +
            escHtml(m.name) +
            "</span>";

          card.appendChild(thumbWrap);
          card.appendChild(meta);
          card.onclick = () => {
            saveConfig({ activeVideo: m.path, enabled: true });
            setMediaSource(m.path);
            render();
          };
          container.appendChild(card);
        } else {
          const row = doc.createElement("div");
          row.className = "agy-media-row" + (isActive ? " active" : "");

          const btn = doc.createElement("button");
          btn.className = "agy-bg-item";
          btn.title = m.path;
          btn.innerHTML =
            '<span class="agy-inline-ic">' +
            STUDIO.icon(m.kind === "image" ? "image" : "film", 12) +
            "</span><span>" +
            escHtml(m.name) +
            "</span>";
          btn.onclick = () => {
            saveConfig({ activeVideo: m.path, enabled: true });
            setMediaSource(m.path);
            render();
          };

          const favBtn = doc.createElement("button");
          favBtn.className = "agy-pill-btn" + (isFav ? " active-star" : "");
          favBtn.innerHTML = STUDIO.icon(isFav ? "starFilled" : "star", 11);
          favBtn.title = "Favorite";
          favBtn.onclick = (e) => {
            e.stopPropagation();
            const curFavs = state.favorites || [];
            const nextFavs = isFav
              ? curFavs.filter((f) => f.toLowerCase() !== m.path.toLowerCase())
              : [...curFavs, m.path];
            saveConfig({ favorites: nextFavs });
            render();
          };

          row.appendChild(btn);
          row.appendChild(favBtn);
          container.appendChild(row);
        }
      }
    };

    const renderSnippets = () => {
      const doc = g.document;
      const list = doc?.getElementById("agy-snippets-list");
      if (!list) return;
      const q = snippetSearch.trim().toLowerCase();
      const items = getSnippets().filter(
        (s) => !q || s.title.toLowerCase().includes(q) || s.text.toLowerCase().includes(q)
      );
      list.innerHTML = "";
      if (items.length === 0) {
        const empty = doc.createElement("div");
        empty.className = "agy-bg-empty";
        empty.textContent = "No snippets matching filter.";
        list.appendChild(empty);
        return;
      }
      for (const s of items) {
        const row = doc.createElement("div");
        row.className = "agy-bg-row";

        const btn = doc.createElement("button");
        btn.className = "agy-bg-btn agy-snippet-btn";
        btn.style.flex = "1";
        btn.style.textAlign = "left";
        btn.title = s.text;
        btn.innerHTML =
          '<span class="agy-inline-ic">' +
          STUDIO.icon("messageSquare", 12) +
          "</span><span>" +
          escHtml(s.title) +
          "</span>";
        btn.onclick = () => productivity.insertSnippet(s.text);

        const del = doc.createElement("button");
        del.className = "agy-pill-btn";
        del.title = "Delete snippet";
        del.innerHTML = STUDIO.icon("trash", 11);
        del.onclick = () => {
          const next = getSnippets().filter((x) => x.id !== s.id);
          saveSnippets(next);
          renderSnippets();
        };

        row.appendChild(btn);
        row.appendChild(del);
        list.appendChild(row);
      }
    };

    const renderLibraryModal = () => {
      const doc = g.document;
      const modal = doc?.getElementById("agy-media-modal");
      if (!modal) return;
      modal.style.display = libraryOpen ? "flex" : "none";
      if (!libraryOpen) return;

      for (const f of ["all", "video", "image", "favorites"]) {
        const b = doc.getElementById("agy-lib-filter-" + f);
        if (b) b.classList.toggle("active", libraryFilter === f);
      }

      const foldersWrap = doc.getElementById("agy-lib-folders");
      if (foldersWrap) {
        foldersWrap.innerHTML = "";
        for (const folder of getState().customFolders || []) {
          const chip = doc.createElement("span");
          chip.className = "agy-folder-chip";
          chip.innerHTML =
            STUDIO.icon("folder", 11) +
            '<span title="' +
            escHtml(folder) +
            '">' +
            escHtml(folder.split(/[\\/]/).pop() || folder) +
            "</span>";
          const rm = doc.createElement("button");
          rm.className = "agy-chip-x";
          rm.innerHTML = STUDIO.icon("x", 10);
          rm.onclick = () => {
            const next = (getState().customFolders || []).filter((x) => x !== folder);
            saveConfig({ customFolders: next });
            refreshData();
          };
          chip.appendChild(rm);
          foldersWrap.appendChild(chip);
        }
      }

      renderMediaListInto(doc.getElementById("agy-lib-grid"), true);
    };

    const render = () => {
      const doc = g.document;
      const state = getState();

      // Quick bar visibility & active states
      const qBar = doc?.getElementById("agy-quick-bar");
      if (qBar) {
        qBar.style.display = state.showQuickBar && !state.hideFab ? "flex" : "none";
        doc.getElementById("agy-qb-blur")?.classList.toggle("active", Boolean(state.privacyBlur));
        doc.getElementById("agy-qb-zen")?.classList.toggle("active", Boolean(state.zenMode));
        doc.getElementById("agy-qb-media")?.classList.toggle("active", Boolean(state.enabled));
      }

      renderLibraryModal();

      const panel = doc?.getElementById("agy-bg-panel");
      if (!panel) return;
      panel.style.display = isPanelOpen() ? "flex" : "none";

      if (isPanelOpen() && state.panelPos && Number.isFinite(state.panelPos.left) && Number.isFinite(state.panelPos.top)) {
        panel.style.right = "auto";
        panel.style.bottom = "auto";
        panel.style.left = Math.max(8, Math.min(g.innerWidth - 410, state.panelPos.left)) + "px";
        panel.style.top = Math.max(8, Math.min(g.innerHeight - 120, state.panelPos.top)) + "px";
      }
      if (!isPanelOpen()) return;

      const curTab = getActiveTab();
      for (const t of ["media", "effects", "theme", "presets", "tools"]) {
        doc.getElementById("agy-tab-" + t)?.classList.toggle("active", curTab === t);
        const body = doc.getElementById("agy-body-" + t);
        if (body) body.style.display = curTab === t ? "flex" : "none";
      }

      renderMediaListInto(doc.getElementById("agy-bg-video-list"), false);
      renderSnippets();

      // Custom presets
      const customList = doc.getElementById("agy-custom-presets");
      if (customList) {
        customList.innerHTML = "";
        const entries = Object.entries(state.customPresets || {});
        if (entries.length === 0) {
          const empty = doc.createElement("div");
          empty.className = "agy-bg-empty";
          empty.textContent = "No custom presets saved yet.";
          customList.appendChild(empty);
        } else {
          for (const [name, pCfg] of entries) {
            const row = doc.createElement("div");
            row.className = "agy-bg-row";
            const applyBtn = doc.createElement("button");
            applyBtn.className = "agy-bg-btn";
            applyBtn.style.flex = "1";
            applyBtn.style.textAlign = "left";
            applyBtn.innerHTML = '<span class="agy-inline-ic">' + STUDIO.icon("starFilled", 12) + "</span><span>" + escHtml(name) + "</span>";
            applyBtn.onclick = () => {
              saveConfig(pCfg);
              render();
              showToast("Applied preset: " + name, "check");
            };
            const delBtn = doc.createElement("button");
            delBtn.className = "agy-pill-btn";
            delBtn.innerHTML = STUDIO.icon("trash", 11);
            delBtn.onclick = () => {
              const nextPresets = { ...(state.customPresets || {}) };
              delete nextPresets[name];
              saveConfig({ customPresets: nextPresets });
              render();
            };
            row.appendChild(applyBtn);
            row.appendChild(delBtn);
            customList.appendChild(row);
          }
        }
      }

      const setVal = (id, val) => { const el = doc.getElementById(id); if (el) el.value = String(val); };
      const setTxt = (id, txt) => { const el = doc.getElementById(id); if (el) el.textContent = txt; };
      const setChk = (id, chk) => { const el = doc.getElementById(id); if (el) el.checked = Boolean(chk); };

      // Media
      setChk("agy-bg-enabled", state.enabled);
      setVal("agy-bg-volume", state.volume ?? 0);
      setTxt("agy-bg-volume-val", Math.round((state.volume ?? 0) * 100) + "%");
      setChk("agy-bg-shuffle", state.shuffle);
      setVal("agy-bg-rotate", state.autoRotateMin ?? 0);
      setVal("agy-bg-fit", state.objectFit || "cover");
      setVal("agy-bg-posx", state.posX ?? 50);
      setTxt("agy-bg-posx-val", (state.posX ?? 50) + "%");
      setVal("agy-bg-posy", state.posY ?? 50);
      setTxt("agy-bg-posy-val", (state.posY ?? 50) + "%");
      setVal("agy-bg-zoom", state.zoom ?? 100);
      setTxt("agy-bg-zoom-val", (state.zoom ?? 100) + "%");
      setVal("agy-bg-rot", state.rotate ?? 0);
      setChk("agy-bg-flipx", state.flipX);
      setChk("agy-bg-flipy", state.flipY);

      setVal("agy-bg-blend", state.blendMode || "screen");
      setVal("agy-bg-opacity", state.opacity ?? 0.24);
      setTxt("agy-bg-opacity-val", Math.round((state.opacity ?? 0.24) * 100) + "%");
      setVal("agy-bg-brightness", state.brightness ?? 1.0);
      setTxt("agy-bg-brightness-val", Number(state.brightness ?? 1).toFixed(2));
      setVal("agy-bg-contrast", state.contrast ?? 1.0);
      setTxt("agy-bg-contrast-val", Number(state.contrast ?? 1).toFixed(2));
      setVal("agy-bg-blur", state.blur ?? 0);
      setTxt("agy-bg-blur-val", (state.blur ?? 0) + "px");
      setVal("agy-bg-saturate", state.saturate ?? 1.0);
      setTxt("agy-bg-saturate-val", Number(state.saturate ?? 1).toFixed(2));
      setVal("agy-bg-gray", state.grayscale ?? 0);
      setTxt("agy-bg-gray-val", (state.grayscale ?? 0) + "%");
      setVal("agy-bg-sepia", state.sepia ?? 0);
      setTxt("agy-bg-sepia-val", (state.sepia ?? 0) + "%");
      setVal("agy-bg-hue", state.hueRotate ?? 0);
      setTxt("agy-bg-hue-val", (state.hueRotate ?? 0) + " deg");
      setVal("agy-bg-speed", state.speed ?? 1.0);
      setTxt("agy-bg-speed-val", Number(state.speed ?? 1).toFixed(2) + "x");

      // Effects
      setChk("agy-fx-enabled", state.fxEnabled);
      setVal("agy-fx-type", state.effect || "none");
      setVal("agy-fx-react", state.mouseReact || "off");
      setVal("agy-fx-fps", state.fpsLimit ?? 60);
      setChk("agy-fx-showfps", state.showFps);
      setVal("agy-fx-opacity", state.effectOpacity ?? 0.75);
      setTxt("agy-fx-opacity-val", Math.round((state.effectOpacity ?? 0.75) * 100) + "%");
      setVal("agy-fx-density", state.effectDensity ?? 75);
      setTxt("agy-fx-density-val", String(state.effectDensity ?? 75));
      setVal("agy-fx-speed", state.effectSpeed ?? 1.0);
      setTxt("agy-fx-speed-val", Number(state.effectSpeed ?? 1).toFixed(2) + "x");
      setVal("agy-fx-size", state.effectSize ?? 1.0);
      setTxt("agy-fx-size-val", Number(state.effectSize ?? 1).toFixed(2) + "x");
      setVal("agy-fx-color", state.effectColor || "#ffffff");
      setVal("agy-fx-vignette", state.vignette ?? 0);
      setTxt("agy-fx-vignette-val", (state.vignette ?? 0) + "%");
      setVal("agy-fx-tint-color", state.tintColor || "#000000");
      setVal("agy-fx-tint-op", state.tintOpacity ?? 0);
      setTxt("agy-fx-tint-op-val", Math.round((state.tintOpacity ?? 0) * 100) + "%");
      setChk("agy-fx-crt", state.crtScanlines);

      // Theme
      setVal("agy-th-font", state.fontFamily || "default");
      setVal("agy-th-scale", state.fontScale ?? 100);
      setTxt("agy-th-scale-val", (state.fontScale ?? 100) + "%");
      setVal("agy-th-spacing", state.letterSpacing ?? 0);
      setTxt("agy-th-spacing-val", Number(state.letterSpacing ?? 0).toFixed(1) + "px");
      setVal("agy-th-accent", state.accentColor || "#60a5fa");
      setVal("agy-th-glow-mode", state.glowMode || "static");
      setVal("agy-th-glow", state.borderGlow ?? 0);
      setTxt("agy-th-glow-val", (state.borderGlow ?? 0) + "px");
      setVal("agy-th-c-heading", state.headingColor || "#ffffff");
      setVal("agy-th-c-body", state.bodyTextColor || "#e5e7eb");
      setVal("agy-th-c-sidebar", state.sidebarTextColor || "#d1d5db");
      setVal("agy-th-c-code", state.codeTextColor || "#93c5fd");
      setVal("agy-th-c-link", state.linkColor || "#60a5fa");
      setVal("agy-th-css", state.customCss || "");
      setChk("agy-ux-hidefab", state.hideFab);
      setChk("agy-ux-quickbar", state.showQuickBar);
      setChk("agy-ux-autopause", state.autoPause);

      // Tools
      setChk("agy-qol-blur", state.privacyBlur);
      setChk("agy-qol-zen", state.zenMode);
      setChk("agy-qol-collapse", state.codeCollapse);
      setChk("agy-qol-wrap", state.codeWordWrap);
      setChk("agy-qol-scroll", state.smartScroll);
      setChk("agy-qol-clock", state.showClockWidget);
      setChk("agy-qol-chime", state.completionChime);
      const notesBox = doc.getElementById("agy-notes-box");
      if (notesBox && doc.activeElement !== notesBox) {
        notesBox.value = getNotes();
      }
    };

    const ensureUI = () => {
      const doc = g.document;
      if (!doc || !doc.body) return;

      if (!doc.getElementById("agy-bg-style")) {
        const style = doc.createElement("style");
        style.id = "agy-bg-style";
        style.textContent = [
          "#agy-bg-video, #agy-bg-image, #agy-fx-canvas, #agy-bg-overlay { position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; }",
          "#agy-bg-video, #agy-bg-image { z-index: 2147483638; transition: opacity 0.2s ease, filter 0.2s ease, transform 0.2s ease; }",
          "#agy-fx-canvas { z-index: 2147483639; }",
          "#agy-bg-overlay { z-index: 2147483640; transition: background-color 0.2s ease, box-shadow 0.2s ease; }",
          "#agy-dock { position: fixed; bottom: 14px; right: 14px; z-index: 2147483647; display: flex; align-items: center; gap: 6px; }",
          "#agy-quick-bar { display: flex; align-items: center; gap: 4px; padding: 4px 6px; border-radius: 999px; background: rgba(16,18,26,0.82); border: 1px solid rgba(255,255,255,0.12); backdrop-filter: blur(12px); }",
          ".agy-qb-btn { width: 26px; height: 26px; border-radius: 50%; border: 1px solid transparent; background: transparent; color: #cbd5e1; cursor: pointer; display: flex; align-items: center; justify-content: center; }",
          ".agy-qb-btn:hover { background: rgba(255,255,255,0.1); color: #fff; }",
          ".agy-qb-btn.active { background: rgba(96,165,250,0.22); border-color: #60a5fa; color: #fff; }",
          "#agy-bg-fab { padding: 7px 13px; border-radius: 999px; border: 1px solid rgba(96,165,250,0.45); background: rgba(16,18,26,0.88); color: #f3f4f6; font-family: system-ui, -apple-system, sans-serif; font-size: 12px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px; backdrop-filter: blur(12px); opacity: 0.86; transition: opacity 0.15s ease, transform 0.15s ease; }",
          "#agy-bg-fab:hover { opacity: 1; transform: translateY(-1px); }",
          "#agy-scroll-wrap { position: fixed; bottom: 56px; right: 14px; z-index: 2147483645; display: flex; flex-direction: column; gap: 4px; }",
          ".agy-mini-btn { width: 28px; height: 28px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.14); background: rgba(16,18,26,0.75); color: #cbd5e1; cursor: pointer; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(8px); opacity: 0.65; }",
          ".agy-mini-btn:hover { opacity: 1; border-color: #60a5fa; color: #fff; }",
          "#agy-clock-widget { position: fixed; top: 12px; right: 16px; z-index: 2147483645; display: none; align-items: center; gap: 8px; padding: 5px 10px; border-radius: 999px; background: rgba(16,18,26,0.82); border: 1px solid rgba(255,255,255,0.14); color: #e5e7eb; font-family: Consolas, monospace; font-size: 11px; backdrop-filter: blur(12px); }",
          "#agy-toast-wrap { position: fixed; bottom: 58px; left: 16px; z-index: 2147483647; display: flex; flex-direction: column; gap: 6px; pointer-events: none; }",
          ".agy-toast { display: flex; align-items: center; gap: 7px; padding: 7px 12px; border-radius: 9px; background: rgba(16,18,26,0.92); border: 1px solid rgba(96,165,250,0.4); color: #f3f4f6; font-family: system-ui, sans-serif; font-size: 12px; box-shadow: 0 8px 24px rgba(0,0,0,0.45); }",
          "#agy-bg-panel { position: fixed; bottom: 56px; right: 14px; width: 400px; max-height: 82vh; z-index: 2147483647; display: none; flex-direction: column; border-radius: 16px; background: rgba(14,16,22,0.95); border: 1px solid rgba(255,255,255,0.14); box-shadow: 0 20px 50px rgba(0,0,0,0.75); backdrop-filter: blur(22px); color: #f3f4f6; font-family: system-ui, -apple-system, sans-serif; font-size: 12px; overflow: hidden; }",
          ".agy-drag-bar { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: rgba(255,255,255,0.04); border-bottom: 1px solid rgba(255,255,255,0.08); cursor: grab; user-select: none; }",
          ".agy-drag-bar:active { cursor: grabbing; }",
          ".agy-scroll { padding: 12px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }",
          ".agy-card { display: flex; flex-direction: column; gap: 8px; padding: 10px; border-radius: 10px; background: rgba(255,255,255,0.035); border: 1px solid rgba(255,255,255,0.07); }",
          ".agy-card-title { font-weight: 700; font-size: 11px; text-transform: uppercase; letter-spacing: 0.6px; color: #9ca3af; display: flex; align-items: center; gap: 6px; }",
          ".agy-tabs { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; padding: 8px 12px 0 12px; }",
          ".agy-tab { display: flex; align-items: center; justify-content: center; gap: 4px; padding: 6px 4px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.08); background: rgba(255,255,255,0.03); color: #9ca3af; cursor: pointer; font-size: 11px; font-weight: 600; }",
          ".agy-tab.active { background: rgba(96,165,250,0.22); border-color: #60a5fa; color: #fff; }",
          ".agy-body { display: flex; flex-direction: column; gap: 10px; }",
          ".agy-bg-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }",
          ".agy-bg-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }",
          ".agy-pills-wrap { display: flex; flex-wrap: wrap; gap: 5px; }",
          ".agy-bg-btn, .agy-pill-btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; padding: 5px 9px; border-radius: 7px; border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.07); color: #f3f4f6; cursor: pointer; font-size: 11px; }",
          ".agy-pill-btn { padding: 3px 7px; border-radius: 6px; }",
          ".agy-pill-btn.active, .agy-pill-btn.active-star { border-color: #60a5fa; color: #60a5fa; }",
          ".agy-bg-btn:hover, .agy-pill-btn:hover { background: rgba(255,255,255,0.15); }",
          ".agy-preset-btn { display: flex; align-items: center; gap: 7px; padding: 7px 9px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.12); background: rgba(255,255,255,0.05); color: #f3f4f6; cursor: pointer; font-size: 11px; text-align: left; }",
          ".agy-preset-btn:hover { background: rgba(255,255,255,0.12); border-color: rgba(255,255,255,0.25); }",
          ".agy-dots { display: inline-flex; align-items: center; }",
          ".agy-dot { width: 10px; height: 10px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.35); }",
          ".agy-dot + .agy-dot { margin-left: -4px; }",
          "#agy-bg-video-list, #agy-custom-presets, #agy-snippets-list { display: flex; flex-direction: column; gap: 4px; max-height: 210px; overflow-y: auto; }",
          ".agy-media-row { display: flex; align-items: center; gap: 4px; }",
          ".agy-bg-item { flex: 1; display: flex; align-items: center; gap: 6px; text-align: left; padding: 5px 8px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.08); background: rgba(255,255,255,0.04); color: #d1d5db; cursor: pointer; font-size: 11px; overflow: hidden; }",
          ".agy-bg-item span:last-child { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }",
          ".agy-media-row.active .agy-bg-item { border-color: #60a5fa; background: rgba(96,165,250,0.22); color: #fff; }",
          ".agy-inline-ic { display: inline-flex; align-items: center; flex-shrink: 0; }",
          ".agy-bg-slider { width: 100%; accent-color: #60a5fa; cursor: pointer; }",
          ".agy-bg-select, .agy-inp, .agy-textarea { background: #1a1e29; color: #f3f4f6; border: 1px solid rgba(255,255,255,0.16); border-radius: 6px; padding: 5px 7px; font-size: 11px; }",
          ".agy-textarea { width: 100%; min-height: 68px; font-family: Consolas, monospace; resize: vertical; box-sizing: border-box; }",
          ".agy-swatches { display: flex; gap: 4px; align-items: center; }",
          ".agy-swatch { width: 14px; height: 14px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.35); cursor: pointer; padding: 0; }",
          ".agy-color-inp { width: 26px; height: 22px; padding: 0; border: none; background: transparent; cursor: pointer; }",
          ".agy-bg-empty { color: #9ca3af; font-size: 11px; padding: 4px 0; }",
          ".agy-fps-pill { font-family: Consolas, monospace; font-size: 11px; padding: 2px 7px; border-radius: 6px; background: rgba(255,255,255,0.08); }",
          "#agy-media-modal { position: fixed; inset: 0; z-index: 2147483647; display: none; align-items: center; justify-content: center; background: rgba(0,0,0,0.62); backdrop-filter: blur(8px); }",
          ".agy-lib-box { width: min(780px, 92vw); height: min(580px, 86vh); display: flex; flex-direction: column; border-radius: 16px; background: rgba(14,16,22,0.97); border: 1px solid rgba(255,255,255,0.16); box-shadow: 0 24px 64px rgba(0,0,0,0.85); color: #f3f4f6; font-family: system-ui, sans-serif; font-size: 12px; overflow: hidden; }",
          ".agy-lib-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid rgba(255,255,255,0.08); }",
          ".agy-lib-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 16px; border-bottom: 1px solid rgba(255,255,255,0.06); }",
          "#agy-lib-folders { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 16px 8px 16px; }",
          ".agy-folder-chip { display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px; border-radius: 999px; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12); font-size: 11px; }",
          ".agy-chip-x { background: none; border: none; color: #9ca3af; cursor: pointer; display: inline-flex; padding: 0; }",
          "#agy-lib-grid { flex: 1; overflow-y: auto; padding: 14px 16px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; align-content: start; }",
          ".agy-lib-card { display: flex; flex-direction: column; border-radius: 10px; overflow: hidden; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.04); cursor: pointer; transition: border-color 0.15s ease, transform 0.12s ease; }",
          ".agy-lib-card:hover { border-color: rgba(255,255,255,0.28); transform: translateY(-1px); }",
          ".agy-lib-card.active { border-color: #60a5fa; box-shadow: 0 0 0 1px #60a5fa; }",
          ".agy-lib-thumb { position: relative; height: 112px; background: #0a0c10; overflow: hidden; }",
          ".agy-lib-thumb img, .agy-lib-thumb video { width: 100%; height: 100%; object-fit: cover; display: block; }",
          ".agy-lib-fav { position: absolute; top: 6px; right: 6px; width: 24px; height: 24px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.2); background: rgba(14,16,22,0.75); color: #cbd5e1; cursor: pointer; display: flex; align-items: center; justify-content: center; }",
          ".agy-lib-fav.on { color: #facc15; border-color: #facc15; }",
          ".agy-lib-meta { display: flex; align-items: center; gap: 6px; padding: 7px 9px; }",
          ".agy-lib-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 11px; }",
        ].join("\n");
        (doc.head || doc.documentElement).appendChild(style);
      }

      if (!doc.getElementById("agy-bg-video")) {
        const video = doc.createElement("video");
        video.id = "agy-bg-video";
        video.src = "agy-bg://video/stream";
        video.autoplay = true;
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        doc.body.appendChild(video);
      }

      if (!doc.getElementById("agy-bg-image")) {
        const img = doc.createElement("img");
        img.id = "agy-bg-image";
        img.style.display = "none";
        doc.body.appendChild(img);
      }

      if (!doc.getElementById("agy-fx-canvas")) {
        const canvas = doc.createElement("canvas");
        canvas.id = "agy-fx-canvas";
        doc.body.appendChild(canvas);
      }

      if (!doc.getElementById("agy-bg-overlay")) {
        const ov = doc.createElement("div");
        ov.id = "agy-bg-overlay";
        doc.body.appendChild(ov);
      }

      if (!doc.getElementById("agy-toast-wrap")) {
        const tw = doc.createElement("div");
        tw.id = "agy-toast-wrap";
        doc.body.appendChild(tw);
      }

      if (!doc.getElementById("agy-dock")) {
        const dock = doc.createElement("div");
        dock.id = "agy-dock";
        dock.innerHTML =
          '<div id="agy-quick-bar">' +
          '<button id="agy-qb-blur" class="agy-qb-btn" title="Privacy Blur (' + modKey + '+Shift+X)">' + STUDIO.icon("eyeOff", 13) + "</button>" +
          '<button id="agy-qb-zen" class="agy-qb-btn" title="Zen Mode (' + modKey + '+Shift+Z)">' + STUDIO.icon("maximize", 13) + "</button>" +
          '<button id="agy-qb-lib" class="agy-qb-btn" title="Open Media Library">' + STUDIO.icon("grid", 13) + "</button>" +
          '<button id="agy-qb-media" class="agy-qb-btn" title="Toggle Media (' + modKey + '+Shift+V)">' + STUDIO.icon("film", 13) + "</button>" +
          "</div>" +
          '<button id="agy-bg-fab" title="Antigravity Studio (' + modKey + '+Shift+B)">' +
          STUDIO.icon("sparkles", 14) +
          "<span>Studio</span></button>";
        doc.body.appendChild(dock);

        doc.getElementById("agy-bg-fab").onclick = () => {
          setPanelOpen(!isPanelOpen());
          if (isPanelOpen()) refreshData();
          render();
        };
        doc.getElementById("agy-qb-blur").onclick = () => {
          saveConfig({ privacyBlur: !getState().privacyBlur });
          render();
          showToast(getState().privacyBlur ? "Privacy Blur enabled" : "Privacy Blur disabled", "eyeOff");
        };
        doc.getElementById("agy-qb-zen").onclick = () => {
          saveConfig({ zenMode: !getState().zenMode });
          render();
          showToast(getState().zenMode ? "Zen Mode enabled" : "Zen Mode disabled", "maximize");
        };
        doc.getElementById("agy-qb-lib").onclick = () => {
          libraryOpen = true;
          refreshData();
          renderLibraryModal();
        };
        doc.getElementById("agy-qb-media").onclick = () => {
          saveConfig({ enabled: !getState().enabled });
          render();
        };
      }

      if (!doc.getElementById("agy-media-modal")) {
        const modal = doc.createElement("div");
        modal.id = "agy-media-modal";
        modal.innerHTML =
          '<div class="agy-lib-box">' +
          '<div class="agy-lib-head">' +
          '<span style="font-weight:700;font-size:14px;display:flex;align-items:center;gap:8px;">' + STUDIO.icon("grid", 16) + " Media Library</span>" +
          '<div style="display:flex;gap:6px;">' +
          '<button id="agy-lib-add-folder" class="agy-bg-btn">' + STUDIO.icon("folderPlus", 13) + " Add Folder</button>" +
          '<button id="agy-lib-browse" class="agy-bg-btn">' + STUDIO.icon("upload", 13) + " Browse File</button>" +
          '<button id="agy-lib-close" class="agy-pill-btn">' + STUDIO.icon("x", 14) + "</button>" +
          "</div></div>" +
          '<div class="agy-lib-bar">' +
          '<input id="agy-lib-search" class="agy-inp" style="flex:1;min-width:160px;" placeholder="Search media by filename..." />' +
          '<button id="agy-lib-filter-all" class="agy-pill-btn">All</button>' +
          '<button id="agy-lib-filter-video" class="agy-pill-btn">' + STUDIO.icon("film", 11) + " Videos</button>" +
          '<button id="agy-lib-filter-image" class="agy-pill-btn">' + STUDIO.icon("image", 11) + " Images</button>" +
          '<button id="agy-lib-filter-favorites" class="agy-pill-btn">' + STUDIO.icon("starFilled", 11) + " Favorites</button>" +
          "</div>" +
          '<div id="agy-lib-folders"></div>' +
          '<div id="agy-lib-grid"></div>' +
          "</div>";
        doc.body.appendChild(modal);

        modal.onclick = (e) => {
          if (e.target === modal) {
            libraryOpen = false;
            renderLibraryModal();
          }
        };
        doc.getElementById("agy-lib-close").onclick = () => {
          libraryOpen = false;
          renderLibraryModal();
        };
        doc.getElementById("agy-lib-search").oninput = (e) => {
          mediaSearch = e.target.value || "";
          const s2 = doc.getElementById("agy-media-search");
          if (s2) s2.value = mediaSearch;
          renderMediaListInto(doc.getElementById("agy-lib-grid"), true);
        };
        for (const f of ["all", "video", "image", "favorites"]) {
          doc.getElementById("agy-lib-filter-" + f).onclick = () => {
            libraryFilter = f;
            renderLibraryModal();
          };
        }
        doc.getElementById("agy-lib-browse").onclick = () => doc.getElementById("agy-bg-pick")?.click();
        doc.getElementById("agy-lib-add-folder").onclick = async () => {
          try {
            const res = await fetch("agy-bg://api/pick-folder");
            const data = await res.json();
            if (data.ok) {
              await refreshData();
              showToast("Added folder to Media Library", "folderPlus");
            }
          } catch {}
        };
      }

      if (!doc.getElementById("agy-bg-panel")) {
        const panel = doc.createElement("div");
        panel.id = "agy-bg-panel";
        panel.innerHTML =
          '<div class="agy-drag-bar" id="agy-drag-handle">' +
          '<span style="font-weight:700;font-size:13px;display:flex;align-items:center;gap:6px;">' +
          STUDIO.icon("sparkles", 15) +
          '<span>Antigravity Studio</span><span style="opacity:0.5;font-weight:500;">v6</span></span>' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
          '<span id="agy-fps-badge" class="agy-fps-pill" style="display:none;">-- FPS</span>' +
          '<span style="font-size:10px;opacity:0.55;">' + modKey + '+Shift+B</span>' +
          '<button id="agy-close-btn" class="agy-pill-btn">' + STUDIO.icon("x", 13) + "</button>" +
          "</div></div>" +
          '<div class="agy-tabs">' +
          '<button id="agy-tab-media" class="agy-tab active">' + STUDIO.icon("film", 12) + " Media</button>" +
          '<button id="agy-tab-effects" class="agy-tab">' + STUDIO.icon("snowflake", 12) + " Effects</button>" +
          '<button id="agy-tab-theme" class="agy-tab">' + STUDIO.icon("palette", 12) + " Theme</button>" +
          '<button id="agy-tab-presets" class="agy-tab">' + STUDIO.icon("zap", 12) + " Presets</button>" +
          '<button id="agy-tab-tools" class="agy-tab">' + STUDIO.icon("wrench", 12) + " Tools</button>" +
          "</div>" +
          '<div class="agy-scroll">' +
          // TAB 1: MEDIA
          '<div id="agy-body-media" class="agy-body">' +
          '<div class="agy-card">' +
          '<div class="agy-bg-row"><span class="agy-card-title">' + STUDIO.icon("film", 12) + ' Media Library & Playlist</span>' +
          '<label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input id="agy-bg-enabled" type="checkbox" /> Media ON</label></div>' +
          '<div class="agy-bg-row">' +
          '<button id="agy-open-lib" class="agy-bg-btn" style="flex:1;">' + STUDIO.icon("grid", 12) + " Library</button>" +
          '<button id="agy-bg-pick" class="agy-bg-btn">' + STUDIO.icon("upload", 12) + " Browse</button>" +
          '<button id="agy-bg-add-folder" class="agy-bg-btn">' + STUDIO.icon("folderPlus", 12) + " Folder</button>" +
          '<button id="agy-bg-refresh" class="agy-pill-btn" title="Refresh">' + STUDIO.icon("refresh", 12) + "</button>" +
          "</div>" +
          '<input id="agy-media-search" class="agy-inp" placeholder="Filter videos & images..." />' +
          '<div id="agy-bg-video-list"></div>' +
          '<div class="agy-bg-row">' +
          '<div style="display:flex;gap:4px;">' +
          '<button id="agy-pl-prev" class="agy-pill-btn" title="Previous">' + STUDIO.icon("skipBack", 12) + "</button>" +
          '<button id="agy-pl-toggle" class="agy-pill-btn" title="Play/Pause">' + STUDIO.icon("play", 12) + "</button>" +
          '<button id="agy-pl-next" class="agy-pill-btn" title="Next">' + STUDIO.icon("skipForward", 12) + "</button>" +
          "</div>" +
          '<label style="display:flex;align-items:center;gap:4px;cursor:pointer;font-size:11px;"><input id="agy-bg-shuffle" type="checkbox" /> ' + STUDIO.icon("shuffle", 11) + " Shuffle</label>" +
          '<select id="agy-bg-rotate" class="agy-bg-select"><option value="0">Rotate: Off</option><option value="1">1 min</option><option value="5">5 min</option><option value="15">15 min</option><option value="30">30 min</option></select>' +
          "</div>" +
          '<div><div class="agy-bg-row"><span class="agy-inline-ic">' + STUDIO.icon("volume", 12) + ' Volume</span><span id="agy-bg-volume-val">0%</span></div><input id="agy-bg-volume" class="agy-bg-slider" type="range" min="0" max="1" step="0.05" /></div>' +
          "</div>" +
          // Framing & Crop
          '<div class="agy-card">' +
          '<span class="agy-card-title">' + STUDIO.icon("crop", 12) + " Framing & Crop</span>" +
          '<div id="agy-framing-presets" class="agy-pills-wrap"></div>' +
          '<div class="agy-bg-row"><span>Object Fit</span><select id="agy-bg-fit" class="agy-bg-select"><option value="cover">Cover (Fill)</option><option value="contain">Contain (Full)</option><option value="fill">Stretch</option></select></div>' +
          '<div><div class="agy-bg-row"><span>Position X</span><span id="agy-bg-posx-val">50%</span></div><input id="agy-bg-posx" class="agy-bg-slider" type="range" min="0" max="100" step="1" /></div>' +
          '<div><div class="agy-bg-row"><span>Position Y</span><span id="agy-bg-posy-val">50%</span></div><input id="agy-bg-posy" class="agy-bg-slider" type="range" min="0" max="100" step="1" /></div>' +
          '<div><div class="agy-bg-row"><span>Zoom</span><span id="agy-bg-zoom-val">100%</span></div><input id="agy-bg-zoom" class="agy-bg-slider" type="range" min="100" max="200" step="2" /></div>' +
          '<div class="agy-bg-row">' +
          '<span>Rotate</span><select id="agy-bg-rot" class="agy-bg-select"><option value="0">0 deg</option><option value="90">90 deg</option><option value="180">180 deg</option><option value="270">270 deg</option></select>' +
          '<label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input id="agy-bg-flipx" type="checkbox" /> Flip X</label>' +
          '<label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input id="agy-bg-flipy" type="checkbox" /> Flip Y</label>' +
          "</div></div>" +
          // Video Look Presets
          '<div class="agy-card">' +
          '<span class="agy-card-title">' + STUDIO.icon("sliders", 12) + " Video Look Presets</span>" +
          '<div id="agy-video-looks" class="agy-pills-wrap"></div>' +
          "</div>" +
          // Filters
          '<div class="agy-card">' +
          '<span class="agy-card-title">' + STUDIO.icon("sliders", 12) + " Visual Filters</span>" +
          '<div><div class="agy-bg-row"><span>Opacity</span><span id="agy-bg-opacity-val">24%</span></div><input id="agy-bg-opacity" class="agy-bg-slider" type="range" min="0.05" max="0.85" step="0.01" /></div>' +
          '<div><div class="agy-bg-row"><span>Brightness</span><span id="agy-bg-brightness-val">1.00</span></div><input id="agy-bg-brightness" class="agy-bg-slider" type="range" min="0.3" max="1.5" step="0.05" /></div>' +
          '<div><div class="agy-bg-row"><span>Contrast</span><span id="agy-bg-contrast-val">1.00</span></div><input id="agy-bg-contrast" class="agy-bg-slider" type="range" min="0.5" max="1.8" step="0.05" /></div>' +
          '<div><div class="agy-bg-row"><span>Blur</span><span id="agy-bg-blur-val">0px</span></div><input id="agy-bg-blur" class="agy-bg-slider" type="range" min="0" max="20" step="1" /></div>' +
          '<div><div class="agy-bg-row"><span>Saturation</span><span id="agy-bg-saturate-val">1.00</span></div><input id="agy-bg-saturate" class="agy-bg-slider" type="range" min="0" max="2.0" step="0.05" /></div>' +
          '<div><div class="agy-bg-row"><span>Grayscale</span><span id="agy-bg-gray-val">0%</span></div><input id="agy-bg-gray" class="agy-bg-slider" type="range" min="0" max="100" step="5" /></div>' +
          '<div><div class="agy-bg-row"><span>Sepia</span><span id="agy-bg-sepia-val">0%</span></div><input id="agy-bg-sepia" class="agy-bg-slider" type="range" min="0" max="100" step="5" /></div>' +
          '<div><div class="agy-bg-row"><span>Hue Rotate</span><span id="agy-bg-hue-val">0 deg</span></div><input id="agy-bg-hue" class="agy-bg-slider" type="range" min="0" max="360" step="5" /></div>' +
          '<div><div class="agy-bg-row"><span>Playback Speed</span><span id="agy-bg-speed-val">1.00x</span></div><input id="agy-bg-speed" class="agy-bg-slider" type="range" min="0.25" max="2.0" step="0.05" /></div>' +
          '<div class="agy-bg-row"><span>Blend Mode</span><select id="agy-bg-blend" class="agy-bg-select"><option value="screen">screen</option><option value="lighten">lighten</option><option value="normal">normal</option><option value="overlay">overlay</option><option value="soft-light">soft-light</option></select></div>' +
          "</div></div>" +
          // TAB 2: EFFECTS
          '<div id="agy-body-effects" class="agy-body" style="display:none;">' +
          '<div class="agy-card">' +
          '<div class="agy-bg-row"><span class="agy-card-title">' + STUDIO.icon("snowflake", 12) + ' Canvas Particles</span>' +
          '<label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input id="agy-fx-enabled" type="checkbox" /> FX ON</label></div>' +
          '<div class="agy-bg-row"><span>Effect</span><select id="agy-fx-type" class="agy-bg-select">' +
          '<option value="none">None</option><option value="snow">Snow</option><option value="rain">Rain</option>' +
          '<option value="matrix">Matrix Rain</option><option value="sakura">Sakura Petals</option><option value="embers">Inferno Embers</option>' +
          '<option value="fireflies">Fireflies</option><option value="bubbles">Bubbles</option><option value="stars">Stars</option>' +
          '<option value="constellation">Constellation</option><option value="neon-grid">Neon Grid</option><option value="confetti">Confetti</option>' +
          "</select></div>" +
          '<div class="agy-bg-row"><span>Mouse React</span><select id="agy-fx-react" class="agy-bg-select"><option value="off">Off</option><option value="repel">Repel (Push)</option><option value="attract">Attract (Pull)</option></select></div>' +
          '<div class="agy-bg-row"><span>FPS Cap</span><div style="display:flex;gap:8px;align-items:center;"><label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input id="agy-fx-showfps" type="checkbox" /> Show FPS</label><select id="agy-fx-fps" class="agy-bg-select"><option value="60">60 FPS</option><option value="30">30 FPS</option></select></div></div>' +
          '<div><div class="agy-bg-row"><span>Opacity</span><span id="agy-fx-opacity-val">75%</span></div><input id="agy-fx-opacity" class="agy-bg-slider" type="range" min="0.1" max="1.0" step="0.05" /></div>' +
          '<div><div class="agy-bg-row"><span>Density</span><span id="agy-fx-density-val">75</span></div><input id="agy-fx-density" class="agy-bg-slider" type="range" min="15" max="200" step="5" /></div>' +
          '<div><div class="agy-bg-row"><span>Speed</span><span id="agy-fx-speed-val">1.00x</span></div><input id="agy-fx-speed" class="agy-bg-slider" type="range" min="0.3" max="3.0" step="0.1" /></div>' +
          '<div><div class="agy-bg-row"><span>Size</span><span id="agy-fx-size-val">1.00x</span></div><input id="agy-fx-size" class="agy-bg-slider" type="range" min="0.5" max="2.5" step="0.1" /></div>' +
          '<div class="agy-bg-row"><span>Particle Color</span><input id="agy-fx-color" type="color" class="agy-color-inp" value="#ffffff" /></div>' +
          "</div>" +
          '<div class="agy-card">' +
          '<span class="agy-card-title">' + STUDIO.icon("monitor", 12) + " Screen Overlays</span>" +
          '<div><div class="agy-bg-row"><span>Vignette</span><span id="agy-fx-vignette-val">0%</span></div><input id="agy-fx-vignette" class="agy-bg-slider" type="range" min="0" max="80" step="5" /></div>' +
          '<div class="agy-bg-row"><span>Screen Tint Color</span><input id="agy-fx-tint-color" type="color" class="agy-color-inp" value="#000000" /></div>' +
          '<div><div class="agy-bg-row"><span>Tint Opacity</span><span id="agy-fx-tint-op-val">0%</span></div><input id="agy-fx-tint-op" class="agy-bg-slider" type="range" min="0" max="0.45" step="0.02" /></div>' +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input id="agy-fx-crt" type="checkbox" /> CRT Scanlines</label>' +
          "</div></div>" +
          // TAB 3: THEME
          '<div id="agy-body-theme" class="agy-body" style="display:none;">' +
          '<div class="agy-card">' +
          '<span class="agy-card-title">' + STUDIO.icon("palette", 12) + " Typography & Window Glow</span>" +
          '<div class="agy-bg-row"><span>Font Family</span><select id="agy-th-font" class="agy-bg-select"><option value="default">Default</option><option value="\'JetBrains Mono\', Consolas, monospace">JetBrains Mono</option><option value="\'Cascadia Code\', Consolas, monospace">Cascadia Code</option><option value="Consolas, monospace">Consolas</option><option value="\'Segoe UI\', sans-serif">Segoe UI</option><option value="Inter, sans-serif">Inter</option><option value="Georgia, serif">Georgia Serif</option></select></div>' +
          '<div><div class="agy-bg-row"><span>Font Size Scale</span><span id="agy-th-scale-val">100%</span></div><input id="agy-th-scale" class="agy-bg-slider" type="range" min="85" max="125" step="5" /></div>' +
          '<div><div class="agy-bg-row"><span>Letter Spacing</span><span id="agy-th-spacing-val">0.0px</span></div><input id="agy-th-spacing" class="agy-bg-slider" type="range" min="-0.5" max="2.0" step="0.1" /></div>' +
          '<div class="agy-bg-row"><span>Accent Color</span><input id="agy-th-accent" type="color" class="agy-color-inp" value="#60a5fa" /></div>' +
          '<div class="agy-bg-row"><span>Glow Mode</span><select id="agy-th-glow-mode" class="agy-bg-select"><option value="static">Static</option><option value="breathing">Breathing</option><option value="rainbow">RGB Rainbow</option></select></div>' +
          '<div><div class="agy-bg-row"><span>Border Glow</span><span id="agy-th-glow-val">0px</span></div><input id="agy-th-glow" class="agy-bg-slider" type="range" min="0" max="20" step="2" /></div>' +
          "</div>" +
          '<div class="agy-card">' +
          '<span class="agy-card-title">' + STUDIO.icon("palette", 12) + " Section Text Colors</span>" +
          makeSectionColorRow("Headings", "agy-th-c-heading", "headingColor") +
          makeSectionColorRow("Body / Chat", "agy-th-c-body", "bodyTextColor") +
          makeSectionColorRow("Sidebar / Nav", "agy-th-c-sidebar", "sidebarTextColor") +
          makeSectionColorRow("Code Blocks", "agy-th-c-code", "codeTextColor") +
          makeSectionColorRow("Links", "agy-th-c-link", "linkColor") +
          '<button id="agy-th-reset" class="agy-bg-btn">' + STUDIO.icon("rotateCcw", 12) + " Reset Theme & Colors</button>" +
          "</div>" +
          '<div class="agy-card">' +
          '<span class="agy-card-title">' + STUDIO.icon("code", 12) + " Custom CSS & Studio Options</span>" +
          '<textarea id="agy-th-css" class="agy-textarea" placeholder="/* Optional custom CSS rules */"></textarea>' +
          '<button id="agy-th-css-apply" class="agy-bg-btn">' + STUDIO.icon("check", 12) + " Apply Custom CSS</button>" +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input id="agy-ux-hidefab" type="checkbox" /> Hide Studio Dock (open with ' + modKey + '+Shift+B)</label>' +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input id="agy-ux-quickbar" type="checkbox" /> Show Quick Action Bar</label>' +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input id="agy-ux-autopause" type="checkbox" /> Auto-Pause when unfocused</label>' +
          "</div></div>" +
          // TAB 4: PRESETS
          '<div id="agy-body-presets" class="agy-body" style="display:none;">' +
          '<div class="agy-card"><span class="agy-card-title">' + STUDIO.icon("zap", 12) + ' Built-in Presets (12)</span><div class="agy-bg-grid" id="agy-bg-presets"></div></div>' +
          '<div class="agy-card"><span class="agy-card-title">' + STUDIO.icon("starFilled", 12) + " My Custom Presets</span>" +
          '<div class="agy-bg-row"><input id="agy-preset-name" class="agy-inp" style="flex:1;" placeholder="Preset name..." /><button id="agy-preset-save" class="agy-bg-btn">' + STUDIO.icon("plus", 12) + " Save</button></div>" +
          '<div id="agy-custom-presets"></div></div>' +
          '<div class="agy-card"><span class="agy-card-title">' + STUDIO.icon("copy", 12) + " Export / Import JSON</span>" +
          '<div class="agy-bg-row"><button id="agy-json-copy" class="agy-bg-btn" style="flex:1;">' + STUDIO.icon("copy", 12) + ' Copy JSON</button><button id="agy-json-apply" class="agy-bg-btn" style="flex:1;">' + STUDIO.icon("check", 12) + ' Import & Apply</button></div>' +
          '<textarea id="agy-json-box" class="agy-textarea" placeholder="Paste Studio config JSON here..."></textarea></div>' +
          '<button id="agy-reset-all" class="agy-bg-btn">' + STUDIO.icon("rotateCcw", 12) + " Reset All Studio Settings</button>" +
          "</div>" +
          // TAB 5: TOOLS (QoL)
          '<div id="agy-body-tools" class="agy-body" style="display:none;">' +
          '<div class="agy-card">' +
          '<span class="agy-card-title">' + STUDIO.icon("messageSquare", 12) + " Prompt Snippets (" + modKey + "+Shift+P)</span>" +
          '<input id="agy-snippet-search" class="agy-inp" placeholder="Search snippets..." />' +
          '<div id="agy-snippets-list"></div>' +
          '<input id="agy-snip-title" class="agy-inp" placeholder="New snippet title..." />' +
          '<textarea id="agy-snip-text" class="agy-textarea" placeholder="Snippet prompt text..."></textarea>' +
          '<button id="agy-snip-add" class="agy-bg-btn">' + STUDIO.icon("plus", 12) + " Add Snippet</button>" +
          "</div>" +
          '<div class="agy-card">' +
          '<span class="agy-card-title">' + STUDIO.icon("fileText", 12) + " Scratchpad Notes (Auto-Saved)</span>" +
          '<textarea id="agy-notes-box" class="agy-textarea" style="min-height:95px;" placeholder="Quick notes saved to ~/.antigravity-studio/notes.md"></textarea>' +
          "</div>" +
          '<div class="agy-card">' +
          '<span class="agy-card-title">' + STUDIO.icon("wrench", 12) + " Productivity & Chat Enhancements</span>" +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input id="agy-qol-blur" type="checkbox" /> Privacy / Stream Blur (' + modKey + '+Shift+X)</label>' +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input id="agy-qol-zen" type="checkbox" /> Zen / Focus Mode (' + modKey + '+Shift+Z)</label>' +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input id="agy-qol-collapse" type="checkbox" /> Collapse Long Code Blocks</label>' +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input id="agy-qol-wrap" type="checkbox" /> Force Code Word Wrap</label>' +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input id="agy-qol-scroll" type="checkbox" /> Smart Scroll Top/Bottom Buttons</label>' +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input id="agy-qol-clock" type="checkbox" /> Clock & Pomodoro Widget</label>' +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input id="agy-qol-chime" type="checkbox" /> Completion Chime Sound</label>' +
          '<button id="agy-export-chat" class="agy-bg-btn">' + STUDIO.icon("download", 12) + " Export Conversation to Markdown</button>" +
          "</div></div>" +
          "</div>";

        doc.body.appendChild(panel);

        // Draggable header
        const dragBar = doc.getElementById("agy-drag-handle");
        let dragging = false;
        let dragOffX = 0;
        let dragOffY = 0;
        dragBar.addEventListener("pointerdown", (e) => {
          if (e.target?.closest?.("#agy-close-btn")) return;
          dragging = true;
          const rect = panel.getBoundingClientRect();
          dragOffX = e.clientX - rect.left;
          dragOffY = e.clientY - rect.top;
          panel.style.right = "auto";
          panel.style.bottom = "auto";
          panel.style.left = rect.left + "px";
          panel.style.top = rect.top + "px";
        });
        g.addEventListener(
          "pointermove",
          (e) => {
            if (dragging) {
              const left = Math.max(8, Math.min(g.innerWidth - 410, e.clientX - dragOffX));
              const top = Math.max(8, Math.min(g.innerHeight - 100, e.clientY - dragOffY));
              panel.style.left = left + "px";
              panel.style.top = top + "px";
            } else {
              ctx.setMouse(e.clientX, e.clientY, true);
            }
          },
          { passive: true }
        );
        g.addEventListener("pointerup", () => {
          if (dragging) {
            dragging = false;
            const rect = panel.getBoundingClientRect();
            saveConfig({ panelPos: { left: Math.round(rect.left), top: Math.round(rect.top) } });
          }
        });

        doc.getElementById("agy-close-btn").onclick = () => {
          setPanelOpen(false);
          render();
        };
        for (const t of ["media", "effects", "theme", "presets", "tools"]) {
          doc.getElementById("agy-tab-" + t).onclick = () => {
            setActiveTab(t);
            render();
          };
        }

        // Framing Presets
        const fpWrap = doc.getElementById("agy-framing-presets");
        for (const [name, fCfg] of Object.entries(STUDIO.FRAMING_PRESETS)) {
          const b = doc.createElement("button");
          b.className = "agy-pill-btn";
          b.textContent = name;
          b.onclick = () => {
            saveConfig(fCfg);
            render();
          };
          fpWrap.appendChild(b);
        }

        // Video Look Presets
        const vlWrap = doc.getElementById("agy-video-looks");
        for (const [name, lCfg] of Object.entries(STUDIO.VIDEO_LOOKS)) {
          const b = doc.createElement("button");
          b.className = "agy-pill-btn";
          b.textContent = name;
          b.onclick = () => {
            saveConfig(lCfg);
            render();
            showToast("Video look: " + name, "sliders");
          };
          vlWrap.appendChild(b);
        }

        // Color Swatches
        for (const wrap of doc.querySelectorAll(".agy-swatches")) {
          const inpId = wrap.getAttribute("data-target");
          const key = wrap.getAttribute("data-key");
          for (const sw of STUDIO.SWATCHES) {
            const dot = doc.createElement("button");
            dot.className = "agy-swatch";
            dot.style.backgroundColor = sw;
            dot.title = sw;
            dot.onclick = () => {
              const inp = doc.getElementById(inpId);
              if (inp) inp.value = sw;
              saveConfig({ [key]: sw });
            };
            wrap.appendChild(dot);
          }
        }

        // Built-in Full Presets
        const presetsEl = doc.getElementById("agy-bg-presets");
        for (const [name, pObj] of Object.entries(STUDIO.FULL_PRESETS)) {
          const b = doc.createElement("button");
          b.className = "agy-preset-btn";
          b.innerHTML =
            '<span class="agy-dots"><span class="agy-dot" style="background:' +
            pObj.dots[0] +
            '"></span><span class="agy-dot" style="background:' +
            pObj.dots[1] +
            '"></span></span><span>' +
            escHtml(name) +
            "</span>";
          b.onclick = () => {
            saveConfig(pObj.cfg);
            render();
            showToast("Applied preset: " + name, "zap");
          };
          presetsEl.appendChild(b);
        }

        // Media bindings
        doc.getElementById("agy-open-lib").onclick = () => {
          libraryOpen = true;
          refreshData();
          renderLibraryModal();
        };
        doc.getElementById("agy-media-search").oninput = (e) => {
          mediaSearch = e.target.value || "";
          const s2 = doc.getElementById("agy-lib-search");
          if (s2) s2.value = mediaSearch;
          renderMediaListInto(doc.getElementById("agy-bg-video-list"), false);
        };
        doc.getElementById("agy-bg-enabled").onchange = (e) => saveConfig({ enabled: e.target.checked });
        doc.getElementById("agy-bg-shuffle").onchange = (e) => saveConfig({ shuffle: e.target.checked });
        doc.getElementById("agy-bg-rotate").onchange = (e) => saveConfig({ autoRotateMin: Number(e.target.value) });
        doc.getElementById("agy-bg-fit").onchange = (e) => saveConfig({ objectFit: e.target.value });
        doc.getElementById("agy-bg-rot").onchange = (e) => saveConfig({ rotate: Number(e.target.value) });
        doc.getElementById("agy-bg-flipx").onchange = (e) => saveConfig({ flipX: e.target.checked });
        doc.getElementById("agy-bg-flipy").onchange = (e) => saveConfig({ flipY: e.target.checked });
        doc.getElementById("agy-bg-blend").onchange = (e) => saveConfig({ blendMode: e.target.value });
        doc.getElementById("agy-bg-refresh").onclick = () => refreshData();
        doc.getElementById("agy-pl-prev").onclick = () => stepMedia(-1);
        doc.getElementById("agy-pl-next").onclick = () => stepMedia(1);
        doc.getElementById("agy-pl-toggle").onclick = () => {
          const paused = toggleManualPause();
          doc.getElementById("agy-pl-toggle").innerHTML = STUDIO.icon(paused ? "play" : "pause", 12);
        };
        doc.getElementById("agy-bg-add-folder").onclick = () => doc.getElementById("agy-lib-add-folder")?.click();
        doc.getElementById("agy-bg-pick").onclick = async () => {
          try {
            const res = await fetch("agy-bg://api/pick");
            const data = await res.json();
            if (data.ok && data.path) {
              setMediaSource(data.path);
              await refreshData();
              showToast("Loaded: " + data.name, "film");
            }
          } catch {}
        };

        // Effects bindings
        doc.getElementById("agy-fx-enabled").onchange = (e) => saveConfig({ fxEnabled: e.target.checked });
        doc.getElementById("agy-fx-type").onchange = (e) => saveConfig({ effect: e.target.value, fxEnabled: e.target.value !== "none" });
        doc.getElementById("agy-fx-react").onchange = (e) => saveConfig({ mouseReact: e.target.value });
        doc.getElementById("agy-fx-fps").onchange = (e) => saveConfig({ fpsLimit: Number(e.target.value) });
        doc.getElementById("agy-fx-showfps").onchange = (e) => {
          saveConfig({ showFps: e.target.checked });
          const badge = doc.getElementById("agy-fps-badge");
          if (badge) badge.style.display = e.target.checked ? "inline-block" : "none";
        };
        doc.getElementById("agy-fx-crt").onchange = (e) => saveConfig({ crtScanlines: e.target.checked });
        doc.getElementById("agy-fx-color").oninput = (e) => { getState().effectColor = e.target.value; };
        doc.getElementById("agy-fx-color").onchange = (e) => saveConfig({ effectColor: e.target.value });
        doc.getElementById("agy-fx-tint-color").oninput = (e) => { getState().tintColor = e.target.value; applyVisuals(); };
        doc.getElementById("agy-fx-tint-color").onchange = (e) => saveConfig({ tintColor: e.target.value });

        // Theme bindings
        doc.getElementById("agy-th-font").onchange = (e) => saveConfig({ fontFamily: e.target.value });
        doc.getElementById("agy-th-glow-mode").onchange = (e) => saveConfig({ glowMode: e.target.value });
        doc.getElementById("agy-th-accent").oninput = (e) => { getState().accentColor = e.target.value; applyVisuals(); };
        doc.getElementById("agy-th-accent").onchange = (e) => saveConfig({ accentColor: e.target.value });
        doc.getElementById("agy-th-css-apply").onclick = () => {
          saveConfig({ customCss: doc.getElementById("agy-th-css")?.value || "" });
          showToast("Applied custom CSS", "check");
        };
        doc.getElementById("agy-ux-hidefab").onchange = (e) => { saveConfig({ hideFab: e.target.checked }); render(); };
        doc.getElementById("agy-ux-quickbar").onchange = (e) => { saveConfig({ showQuickBar: e.target.checked }); render(); };
        doc.getElementById("agy-ux-autopause").onchange = (e) => saveConfig({ autoPause: e.target.checked });

        const bindColor = (id, key) => {
          const el = doc.getElementById(id);
          el.oninput = (e) => { getState()[key] = e.target.value; applyVisuals(); };
          el.onchange = (e) => saveConfig({ [key]: e.target.value });
        };
        bindColor("agy-th-c-heading", "headingColor");
        bindColor("agy-th-c-body", "bodyTextColor");
        bindColor("agy-th-c-sidebar", "sidebarTextColor");
        bindColor("agy-th-c-code", "codeTextColor");
        bindColor("agy-th-c-link", "linkColor");

        for (const btn of doc.querySelectorAll(".agy-clr-rst")) {
          btn.onclick = () => {
            const key = btn.getAttribute("data-clr");
            if (key) {
              saveConfig({ [key]: "" });
              render();
            }
          };
        }

        doc.getElementById("agy-th-reset").onclick = () => {
          saveConfig({
            fontFamily: "default", fontScale: 100, letterSpacing: 0, accentColor: "#60a5fa",
            borderGlow: 0, glowMode: "static", customCss: "",
            headingColor: "", bodyTextColor: "", sidebarTextColor: "", codeTextColor: "", linkColor: "",
          });
          render();
          showToast("Theme reset to defaults", "rotateCcw");
        };

        // Presets bindings
        doc.getElementById("agy-preset-save").onclick = () => {
          const inp = doc.getElementById("agy-preset-name");
          const name = (inp?.value || "").trim();
          if (!name) return;
          const snap = { ...getState() };
          delete snap.customPresets;
          delete snap.panelPos;
          const nextPresets = { ...(getState().customPresets || {}), [name]: snap };
          if (inp) inp.value = "";
          saveConfig({ customPresets: nextPresets });
          render();
          showToast("Saved custom preset: " + name, "starFilled");
        };
        doc.getElementById("agy-json-copy").onclick = () => {
          const box = doc.getElementById("agy-json-box");
          const str = JSON.stringify(getState(), null, 2);
          if (box) box.value = str;
          g.navigator?.clipboard?.writeText?.(str).catch(() => {});
          showToast("Copied config JSON", "copy");
        };
        doc.getElementById("agy-json-apply").onclick = () => {
          const box = doc.getElementById("agy-json-box");
          try {
            const parsed = JSON.parse(box?.value || "{}");
            if (parsed && typeof parsed === "object") {
              saveConfig(parsed);
              if (parsed.activeVideo) setMediaSource(parsed.activeVideo);
              render();
              showToast("Imported JSON config", "check");
            }
          } catch {}
        };
        doc.getElementById("agy-reset-all").onclick = () => {
          const cur = getState();
          saveConfig({ ...STUDIO.DEFAULT_CONFIG, activeVideo: cur.activeVideo, customPresets: cur.customPresets, customFolders: cur.customFolders, favorites: cur.favorites, panelPos: cur.panelPos });
          render();
          showToast("All Studio settings reset", "rotateCcw");
        };

        // Tools bindings
        doc.getElementById("agy-snippet-search").oninput = (e) => {
          snippetSearch = e.target.value || "";
          renderSnippets();
        };
        doc.getElementById("agy-snip-add").onclick = () => {
          const tInp = doc.getElementById("agy-snip-title");
          const bInp = doc.getElementById("agy-snip-text");
          const title = (tInp?.value || "").trim();
          const text = (bInp?.value || "").trim();
          if (!title || !text) return;
          const next = [...getSnippets(), { id: "snip-" + Date.now(), title, text }];
          saveSnippets(next);
          if (tInp) tInp.value = "";
          if (bInp) bInp.value = "";
          renderSnippets();
          showToast("Added snippet: " + title, "plus");
        };
        doc.getElementById("agy-notes-box").oninput = (e) => {
          const val = e.target.value || "";
          if (notesSaveTimer) g.clearTimeout(notesSaveTimer);
          notesSaveTimer = g.setTimeout(() => saveNotes(val), 700);
        };
        doc.getElementById("agy-qol-blur").onchange = (e) => { saveConfig({ privacyBlur: e.target.checked }); render(); };
        doc.getElementById("agy-qol-zen").onchange = (e) => { saveConfig({ zenMode: e.target.checked }); render(); };
        doc.getElementById("agy-qol-collapse").onchange = (e) => saveConfig({ codeCollapse: e.target.checked });
        doc.getElementById("agy-qol-wrap").onchange = (e) => saveConfig({ codeWordWrap: e.target.checked });
        doc.getElementById("agy-qol-scroll").onchange = (e) => saveConfig({ smartScroll: e.target.checked });
        doc.getElementById("agy-qol-clock").onchange = (e) => saveConfig({ showClockWidget: e.target.checked });
        doc.getElementById("agy-qol-chime").onchange = (e) => saveConfig({ completionChime: e.target.checked });
        doc.getElementById("agy-export-chat").onclick = () => productivity.exportChatMarkdown();

        // Sliders
        const bindSlider = (id, key, valId, fmt) => {
          const el = doc.getElementById(id);
          el.oninput = (e) => {
            const v = Number(e.target.value);
            getState()[key] = v;
            const out = doc.getElementById(valId);
            if (out) out.textContent = fmt(v);
            applyVisuals();
          };
          el.onchange = (e) => saveConfig({ [key]: Number(e.target.value) });
        };
        bindSlider("agy-bg-volume", "volume", "agy-bg-volume-val", (v) => Math.round(v * 100) + "%");
        bindSlider("agy-bg-posx", "posX", "agy-bg-posx-val", (v) => v + "%");
        bindSlider("agy-bg-posy", "posY", "agy-bg-posy-val", (v) => v + "%");
        bindSlider("agy-bg-zoom", "zoom", "agy-bg-zoom-val", (v) => v + "%");
        bindSlider("agy-bg-opacity", "opacity", "agy-bg-opacity-val", (v) => Math.round(v * 100) + "%");
        bindSlider("agy-bg-brightness", "brightness", "agy-bg-brightness-val", (v) => v.toFixed(2));
        bindSlider("agy-bg-contrast", "contrast", "agy-bg-contrast-val", (v) => v.toFixed(2));
        bindSlider("agy-bg-blur", "blur", "agy-bg-blur-val", (v) => v + "px");
        bindSlider("agy-bg-saturate", "saturate", "agy-bg-saturate-val", (v) => v.toFixed(2));
        bindSlider("agy-bg-gray", "grayscale", "agy-bg-gray-val", (v) => v + "%");
        bindSlider("agy-bg-sepia", "sepia", "agy-bg-sepia-val", (v) => v + "%");
        bindSlider("agy-bg-hue", "hueRotate", "agy-bg-hue-val", (v) => v + " deg");
        bindSlider("agy-bg-speed", "speed", "agy-bg-speed-val", (v) => v.toFixed(2) + "x");

        bindSlider("agy-fx-opacity", "effectOpacity", "agy-fx-opacity-val", (v) => Math.round(v * 100) + "%");
        bindSlider("agy-fx-density", "effectDensity", "agy-fx-density-val", (v) => String(v));
        bindSlider("agy-fx-speed", "effectSpeed", "agy-fx-speed-val", (v) => v.toFixed(2) + "x");
        bindSlider("agy-fx-size", "effectSize", "agy-fx-size-val", (v) => v.toFixed(2) + "x");
        bindSlider("agy-fx-vignette", "vignette", "agy-fx-vignette-val", (v) => v + "%");
        bindSlider("agy-fx-tint-op", "tintOpacity", "agy-fx-tint-op-val", (v) => Math.round(v * 100) + "%");

        bindSlider("agy-th-scale", "fontScale", "agy-th-scale-val", (v) => v + "%");
        bindSlider("agy-th-spacing", "letterSpacing", "agy-th-spacing-val", (v) => v.toFixed(1) + "px");
        bindSlider("agy-th-glow", "borderGlow", "agy-th-glow-val", (v) => v + "px");
      }

      applyVisuals();
    };

    return { ensureUI, render };
  };
})();
