(function () {
  const STUDIO = (globalThis.__AGY_STUDIO_NS__ = globalThis.__AGY_STUDIO_NS__ || {});

  STUDIO.createProductivity = function (g, getState, saveConfig, showToast) {
    let clockTimer = null;
    let pomoSeconds = 25 * 60;
    let pomoRunning = false;
    let codeObserver = null;
    let codeScanTimer = null;
    let activityTimer = null;
    let activityStartedAt = 0;
    let lastMutationTime = 0;
    let activityObserver = null;

    const playChime = () => {
      try {
        const AudioCtx = g.AudioContext || g.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        const notes = [523.25, 659.25];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now + idx * 0.14);
          gain.gain.setValueAtTime(0.001, now + idx * 0.14);
          gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.14 + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.14);
          osc.stop(now + idx * 0.14 + 0.38);
        });
        g.setTimeout(() => ctx.close?.().catch(() => {}), 1000);
      } catch {}
    };

    const applyModesCss = () => {
      const doc = g.document;
      if (!doc) return;
      const state = getState();
      let st = doc.getElementById("agy-qol-style");
      if (!st) {
        st = doc.createElement("style");
        st.id = "agy-qol-style";
        (doc.head || doc.documentElement).appendChild(st);
      }

      const blurCss = state.privacyBlur
        ? [
            "main p:not(#agy-bg-panel *):not(#agy-media-modal *),",
            "main li:not(#agy-bg-panel *):not(#agy-media-modal *),",
            "main pre:not(#agy-bg-panel *):not(#agy-media-modal *),",
            "aside a, aside button, aside span, nav a, nav span {",
            "  filter: blur(7px) !important;",
            "  transition: filter 0.15s ease;",
            "}",
            "main p:hover, main li:hover, main pre:hover, aside a:hover, aside button:hover, nav a:hover {",
            "  filter: blur(0px) !important;",
            "}",
          ].join("\n")
        : "";

      const zenCss = state.zenMode
        ? [
            "aside, nav, [class*='sidebar']:not(#agy-bg-panel):not(#agy-media-modal) {",
            "  display: none !important;",
            "}",
          ].join("\n")
        : "";

      const wrapCss = state.codeWordWrap
        ? [
            "pre:not(#agy-bg-panel *), pre code:not(#agy-bg-panel *) {",
            "  white-space: pre-wrap !important;",
            "  word-break: break-word !important;",
            "}",
          ].join("\n")
        : "";

      const collapseCss = [
        ".agy-pre-collapsed { max-height: 150px !important; overflow: hidden !important; position: relative; }",
        ".agy-pre-toggle {",
        "  position: sticky; top: 6px; float: right; z-index: 5;",
        "  padding: 2px 8px; border-radius: 6px; font-size: 11px; font-family: system-ui, sans-serif;",
        "  border: 1px solid rgba(255,255,255,0.2); background: rgba(16,18,24,0.88); color: #e5e7eb;",
        "  cursor: pointer; margin: 4px;",
        "}",
        ".agy-pre-toggle:hover { background: rgba(96,165,250,0.28); border-color: #60a5fa; }",
      ].join("\n");

      st.textContent = [blurCss, zenCss, wrapCss, collapseCss].join("\n");
    };

    const scanCodeBlocks = () => {
      const doc = g.document;
      if (!doc) return;
      const enabled = Boolean(getState().codeCollapse);
      const pres = doc.querySelectorAll("pre");
      for (const pre of pres) {
        if (pre.closest("#agy-bg-panel") || pre.closest("#agy-media-modal")) continue;
        const existingBtn = pre.querySelector(":scope > .agy-pre-toggle");
        if (!enabled) {
          pre.classList.remove("agy-pre-collapsed");
          if (existingBtn) existingBtn.remove();
          continue;
        }
        const height = pre.scrollHeight || 0;
        if (height > 340 && !existingBtn) {
          const btn = doc.createElement("button");
          btn.className = "agy-pre-toggle";
          btn.type = "button";
          btn.textContent = "Expand";
          pre.classList.add("agy-pre-collapsed");
          btn.onclick = (e) => {
            e.stopPropagation();
            const collapsed = pre.classList.toggle("agy-pre-collapsed");
            btn.textContent = collapsed ? "Expand" : "Collapse";
          };
          pre.insertBefore(btn, pre.firstChild);
        }
      }
    };

    const ensureCodeObserver = () => {
      const doc = g.document;
      if (!doc || !doc.body) return;
      if (!codeObserver && typeof g.MutationObserver === "function") {
        codeObserver = new g.MutationObserver(() => {
          if (codeScanTimer) g.clearTimeout(codeScanTimer);
          codeScanTimer = g.setTimeout(scanCodeBlocks, 350);
        });
        codeObserver.observe(doc.body, { childList: true, subtree: true });
      }
      scanCodeBlocks();
    };

    const findBestScrollContainer = () => {
      const doc = g.document;
      if (!doc) return g;
      let best = null;
      let bestOverflow = 0;
      const candidates = doc.querySelectorAll("main, [role='main'], div, section");
      for (const el of candidates) {
        if (el.closest("#agy-bg-panel") || el.closest("#agy-media-modal")) continue;
        const overflow = el.scrollHeight - el.clientHeight;
        if (overflow > bestOverflow && el.clientHeight > 200) {
          const cs = g.getComputedStyle(el);
          if (cs.overflowY === "auto" || cs.overflowY === "scroll") {
            bestOverflow = overflow;
            best = el;
          }
        }
      }
      return best || doc.scrollingElement || doc.documentElement;
    };

    const scrollChat = (toBottom) => {
      const target = findBestScrollContainer();
      if (!target) return;
      const top = toBottom ? target.scrollHeight : 0;
      if (typeof target.scrollTo === "function") {
        target.scrollTo({ top, behavior: "smooth" });
      } else {
        target.scrollTop = top;
      }
    };

    const insertSnippet = (text) => {
      const doc = g.document;
      if (!doc || !text) return;
      const active = doc.activeElement;
      const isStudioEl = (el) => el && (el.closest("#agy-bg-panel") || el.closest("#agy-media-modal"));
      let target = null;
      if (active && !isStudioEl(active) && (active.tagName === "TEXTAREA" || active.isContentEditable)) {
        target = active;
      } else {
        const textareas = Array.from(doc.querySelectorAll("textarea"));
        target = textareas.find((el) => !isStudioEl(el) && el.offsetParent !== null) || null;
        if (!target) {
          const editables = Array.from(doc.querySelectorAll('[contenteditable="true"]'));
          target = editables.find((el) => !isStudioEl(el) && el.offsetParent !== null) || null;
        }
      }

      if (target && target.tagName === "TEXTAREA") {
        target.focus();
        const start = target.selectionStart ?? target.value.length;
        const end = target.selectionEnd ?? target.value.length;
        const nextVal = target.value.slice(0, start) + text + target.value.slice(end);
        const proto = g.HTMLTextAreaElement?.prototype;
        const setter = proto && Object.getOwnPropertyDescriptor(proto, "value")?.set;
        if (setter) setter.call(target, nextVal);
        else target.value = nextVal;
        target.dispatchEvent(new Event("input", { bubbles: true }));
        showToast("Inserted snippet into chat", "check");
        return;
      }

      if (target && target.isContentEditable) {
        target.focus();
        try {
          doc.execCommand("insertText", false, text);
          showToast("Inserted snippet into chat", "check");
          return;
        } catch {}
      }

      g.navigator?.clipboard?.writeText?.(text).catch(() => {});
      showToast("Copied snippet to clipboard", "copy");
    };

    const exportChatMarkdown = async () => {
      const doc = g.document;
      if (!doc) return;
      const root = doc.querySelector("main") || doc.body;
      const clone = root.cloneNode(true);
      for (const sel of ["#agy-bg-panel", "#agy-media-modal", "#agy-bg-fab", "#agy-quick-bar", "#agy-clock-widget", "#agy-toast-wrap", ".agy-pre-toggle"]) {
        clone.querySelectorAll(sel).forEach((el) => el.remove());
      }
      const blocks = [];
      clone.querySelectorAll("h1,h2,h3,p,pre,li").forEach((el) => {
        const txt = (el.innerText || el.textContent || "").trim();
        if (!txt) return;
        if (el.tagName === "PRE") {
          blocks.push("```\n" + txt + "\n```");
        } else if (/^H[1-3]$/.test(el.tagName)) {
          blocks.push("## " + txt);
        } else {
          blocks.push(txt);
        }
      });
      const md = "# Antigravity Conversation Export\n\n" + (blocks.length ? blocks.join("\n\n") : (clone.innerText || "").trim());
      try {
        const res = await fetch("agy-bg://api/export-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ markdown: md }),
        });
        const data = await res.json();
        if (data.ok) {
          showToast("Exported chat to Markdown", "download");
          return;
        }
        if (data.canceled) return;
      } catch {}
      g.navigator?.clipboard?.writeText?.(md).catch(() => {});
      showToast("Copied conversation Markdown", "copy");
    };

    const formatClock = () => {
      const d = new Date();
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");
      const pm = String(Math.floor(pomoSeconds / 60)).padStart(2, "0");
      const ps = String(pomoSeconds % 60).padStart(2, "0");
      return hh + ":" + mm + "  |  " + pm + ":" + ps;
    };

    const ensureWidgets = () => {
      const doc = g.document;
      if (!doc || !doc.body) return;
      const state = getState();

      // Smart scroll floating pills
      let scrollWrap = doc.getElementById("agy-scroll-wrap");
      if (!scrollWrap) {
        scrollWrap = doc.createElement("div");
        scrollWrap.id = "agy-scroll-wrap";
        scrollWrap.innerHTML =
          '<button id="agy-scroll-top" class="agy-mini-btn" title="Scroll to top">' +
          STUDIO.icon("arrowUp", 13) +
          "</button>" +
          '<button id="agy-scroll-bot" class="agy-mini-btn" title="Scroll to bottom">' +
          STUDIO.icon("arrowDown", 13) +
          "</button>";
        doc.body.appendChild(scrollWrap);
        doc.getElementById("agy-scroll-top").onclick = () => scrollChat(false);
        doc.getElementById("agy-scroll-bot").onclick = () => scrollChat(true);
      }
      scrollWrap.style.display = state.smartScroll ? "flex" : "none";

      // Clock & Pomodoro widget
      let clockEl = doc.getElementById("agy-clock-widget");
      if (!clockEl) {
        clockEl = doc.createElement("div");
        clockEl.id = "agy-clock-widget";
        clockEl.innerHTML =
          '<span id="agy-clock-icon">' +
          STUDIO.icon("clock", 13) +
          '</span><span id="agy-clock-text"></span>' +
          '<button id="agy-pomo-toggle" class="agy-pill-btn" title="Start/Pause Pomodoro">' +
          STUDIO.icon("play", 11) +
          "</button>" +
          '<button id="agy-pomo-reset" class="agy-pill-btn" title="Reset Pomodoro">' +
          STUDIO.icon("rotateCcw", 11) +
          "</button>";
        doc.body.appendChild(clockEl);
        doc.getElementById("agy-pomo-toggle").onclick = () => {
          pomoRunning = !pomoRunning;
          doc.getElementById("agy-pomo-toggle").innerHTML = STUDIO.icon(pomoRunning ? "pause" : "play", 11);
        };
        doc.getElementById("agy-pomo-reset").onclick = () => {
          pomoRunning = false;
          pomoSeconds = 25 * 60;
          doc.getElementById("agy-pomo-toggle").innerHTML = STUDIO.icon("play", 11);
          doc.getElementById("agy-clock-text").textContent = formatClock();
        };
      }
      clockEl.style.display = state.showClockWidget ? "flex" : "none";

      if (state.showClockWidget && !clockTimer) {
        const txt = doc.getElementById("agy-clock-text");
        if (txt) txt.textContent = formatClock();
        clockTimer = g.setInterval(() => {
          if (pomoRunning) {
            if (pomoSeconds > 0) {
              pomoSeconds--;
            } else {
              pomoRunning = false;
              pomoSeconds = 25 * 60;
              const tBtn = g.document?.getElementById("agy-pomo-toggle");
              if (tBtn) tBtn.innerHTML = STUDIO.icon("play", 11);
              playChime();
              showToast("Pomodoro session complete", "bell");
            }
          }
          const tEl = g.document?.getElementById("agy-clock-text");
          if (tEl) tEl.textContent = formatClock();
        }, 1000);
      } else if (!state.showClockWidget && clockTimer) {
        g.clearInterval(clockTimer);
        clockTimer = null;
      }
    };

    const ensureCompletionObserver = () => {
      const doc = g.document;
      if (!doc || !doc.body || activityObserver || typeof g.MutationObserver !== "function") return;
      activityObserver = new g.MutationObserver((mutations) => {
        if (!getState().completionChime) return;
        const relevant = mutations.some((m) => {
          const t = m.target;
          return t && t.nodeType === 1 && !t.closest?.("#agy-bg-panel") && !t.closest?.("#agy-clock-widget") && !t.closest?.("#agy-toast-wrap");
        });
        if (!relevant) return;
        const now = Date.now();
        if (!activityStartedAt) activityStartedAt = now;
        lastMutationTime = now;
        if (activityTimer) g.clearTimeout(activityTimer);
        activityTimer = g.setTimeout(() => {
          const duration = lastMutationTime - activityStartedAt;
          activityStartedAt = 0;
          if (duration >= 2500 && getState().completionChime) {
            playChime();
          }
        }, 2200);
      });
      const mainTarget = doc.querySelector("main") || doc.body;
      activityObserver.observe(mainTarget, { childList: true, subtree: true, characterData: true });
    };

    const apply = () => {
      applyModesCss();
      ensureCodeObserver();
      ensureWidgets();
      ensureCompletionObserver();
    };

    return {
      apply,
      insertSnippet,
      exportChatMarkdown,
      playChime,
    };
  };
})();
