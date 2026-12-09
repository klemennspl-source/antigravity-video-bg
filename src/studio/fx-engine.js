(function () {
  const STUDIO = (globalThis.__AGY_STUDIO_NS__ = globalThis.__AGY_STUDIO_NS__ || {});

  STUDIO.createFxEngine = function (g, getState, shouldRun, getMouse, onFps) {
    let rafId = null;
    let lastFrameTime = 0;
    let fpsFrames = 0;
    let fpsLastTick = 0;
    let gridOffset = 0;
    let particles = [];
    let matrixDrops = [];

    const initParticles = (w, h) => {
      const state = getState();
      const count = Math.max(10, Number(state.effectDensity || 75));
      const confettiPalette = ["#f43f5e", "#38bdf8", "#facc15", "#4ade80", "#c084fc", "#fb923c"];
      particles = [];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: (Math.random() * 2.5 + 1.1) * Number(state.effectSize || 1),
          vx: (Math.random() - 0.5) * 0.9,
          vy: Math.random() * 1.4 + 0.5,
          alpha: Math.random() * 0.7 + 0.3,
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          c: confettiPalette[i % confettiPalette.length],
        });
      }
      const cols = Math.max(10, Math.floor(w / (14 * Number(state.effectSize || 1))));
      matrixDrops = Array.from({ length: cols }, () => Math.random() * -50);
    };

    const stop = () => {
      if (rafId !== null) {
        g.cancelAnimationFrame?.(rafId);
        rafId = null;
      }
      if (typeof onFps === "function") onFps(0);
    };

    const reinit = () => {
      const canvas = g.document?.getElementById("agy-fx-canvas");
      if (canvas) {
        initParticles(canvas.width || g.innerWidth, canvas.height || g.innerHeight);
      }
    };

    const start = () => {
      if (rafId !== null) return;
      const canvas = g.document?.getElementById("agy-fx-canvas");
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      lastFrameTime = 0;
      fpsFrames = 0;
      fpsLastTick = g.performance?.now?.() || Date.now();

      const resize = () => {
        if (canvas.width !== g.innerWidth || canvas.height !== g.innerHeight) {
          canvas.width = g.innerWidth;
          canvas.height = g.innerHeight;
          initParticles(canvas.width, canvas.height);
        }
      };

      const tick = (now) => {
        if (!shouldRun()) {
          stop();
          return;
        }
        const state = getState();
        const fx = state.fxEnabled ? state.effect || "none" : "none";
        if (fx === "none") {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          stop();
          return;
        }

        const fpsCap = Number(state.fpsLimit || 60);
        const minInterval = fpsCap <= 30 ? 32 : 0;
        if (minInterval > 0 && lastFrameTime && now - lastFrameTime < minInterval) {
          rafId = g.requestAnimationFrame(tick);
          return;
        }
        lastFrameTime = now;

        fpsFrames++;
        if (now - fpsLastTick >= 1000) {
          if (typeof onFps === "function") onFps(fpsFrames);
          fpsFrames = 0;
          fpsLastTick = now;
        }

        resize();
        const w = canvas.width;
        const h = canvas.height;
        const spd = Number(state.effectSpeed || 1);
        const sz = Number(state.effectSize || 1);
        const col = state.effectColor || "#ffffff";
        const mouse = getMouse();

        if (fx === "matrix") {
          ctx.globalCompositeOperation = "destination-out";
          ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
          ctx.fillRect(0, 0, w, h);
          ctx.globalCompositeOperation = "source-over";
          ctx.fillStyle = col;
          const fontSize = Math.max(10, Math.round(14 * sz));
          ctx.font = fontSize + "px monospace";
          const chars = "01ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
          if (matrixDrops.length === 0) initParticles(w, h);
          for (let i = 0; i < matrixDrops.length; i++) {
            const text = chars[Math.floor(Math.random() * chars.length)];
            ctx.fillText(text, i * fontSize, matrixDrops[i] * fontSize);
            if (matrixDrops[i] * fontSize > h && Math.random() > 0.975) matrixDrops[i] = 0;
            matrixDrops[i] += 0.65 * spd;
          }
        } else if (fx === "neon-grid") {
          ctx.clearRect(0, 0, w, h);
          const horizon = h * 0.52;
          ctx.strokeStyle = col;
          ctx.lineWidth = Math.max(1, sz);
          ctx.globalAlpha = 0.35;
          const lines = 14;
          for (let i = -lines; i <= lines; i++) {
            ctx.beginPath();
            ctx.moveTo(w / 2 + i * 28, horizon);
            ctx.lineTo(w / 2 + i * 240, h);
            ctx.stroke();
          }
          gridOffset = (gridOffset + 0.015 * spd) % 1;
          for (let j = 0; j < 12; j++) {
            const t = (j + gridOffset) / 12;
            const y = horizon + Math.pow(t, 2.2) * (h - horizon);
            ctx.globalAlpha = 0.15 + 0.45 * t;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        } else {
          ctx.clearRect(0, 0, w, h);
          if (particles.length !== Number(state.effectDensity || 75)) {
            initParticles(w, h);
          }
          const reactMode = state.mouseReact || "off";
          for (let idx = 0; idx < particles.length; idx++) {
            const p = particles[idx];
            p.phase += 0.03 * spd;

            if (reactMode !== "off" && mouse.active) {
              const dx = p.x - mouse.x;
              const dy = p.y - mouse.y;
              const dist = Math.hypot(dx, dy);
              if (dist > 1 && dist < 140) {
                const force = ((140 - dist) / 140) * 2.4 * (reactMode === "repel" ? 1 : -1);
                p.x += (dx / dist) * force;
                p.y += (dy / dist) * force;
              }
            }

            if (fx === "snow") {
              p.y += p.vy * spd;
              p.x += (Math.sin(p.phase) * 0.6 + p.vx) * spd;
              if (p.y > h) { p.y = -5; p.x = Math.random() * w; }
              if (p.x > w) p.x = 0; if (p.x < 0) p.x = w;
              ctx.globalAlpha = p.alpha;
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
              ctx.fill();
            } else if (fx === "rain") {
              p.y += (p.vy * 8 + 4) * spd;
              p.x += 1.5 * spd;
              if (p.y > h) { p.y = -20; p.x = Math.random() * w; }
              ctx.globalAlpha = p.alpha * 0.65;
              ctx.strokeStyle = col;
              ctx.lineWidth = Math.max(1, sz);
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p.x + 3, p.y + 16 * sz);
              ctx.stroke();
            } else if (fx === "fireflies") {
              p.x += Math.cos(p.phase) * 0.8 * spd;
              p.y += Math.sin(p.phase * 0.7) * 0.8 * spd;
              if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
              if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
              const pulse = 0.4 + 0.6 * Math.abs(Math.sin(p.phase));
              ctx.globalAlpha = p.alpha * pulse;
              ctx.fillStyle = col;
              ctx.shadowBlur = 12 * sz;
              ctx.shadowColor = col;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.r * 1.4, 0, Math.PI * 2);
              ctx.fill();
              ctx.shadowBlur = 0;
            } else if (fx === "stars") {
              const twinkle = 0.2 + 0.8 * Math.abs(Math.sin(p.phase));
              ctx.globalAlpha = p.alpha * twinkle;
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.r * 0.85, 0, Math.PI * 2);
              ctx.fill();
            } else if (fx === "sakura") {
              p.y += p.vy * 0.9 * spd;
              p.x += (Math.sin(p.phase) * 1.1 + 0.5) * spd;
              p.rot += 0.03 * spd;
              if (p.y > h) { p.y = -10; p.x = Math.random() * w; }
              if (p.x > w) p.x = 0;
              ctx.save();
              ctx.translate(p.x, p.y);
              ctx.rotate(p.rot);
              ctx.globalAlpha = p.alpha * 0.85;
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.ellipse(0, 0, p.r * 1.8, p.r * 0.9, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            } else if (fx === "embers") {
              p.y -= (p.vy * 1.1 + 0.4) * spd;
              p.x += Math.sin(p.phase * 1.5) * 0.7 * spd;
              if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
              ctx.globalAlpha = p.alpha;
              ctx.fillStyle = col;
              ctx.shadowBlur = 10 * sz;
              ctx.shadowColor = col;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.r * 0.9, 0, Math.PI * 2);
              ctx.fill();
              ctx.shadowBlur = 0;
            } else if (fx === "bubbles") {
              p.y -= p.vy * 0.8 * spd;
              p.x += Math.sin(p.phase) * 0.5 * spd;
              if (p.y < -20) { p.y = h + 20; p.x = Math.random() * w; }
              ctx.globalAlpha = p.alpha * 0.55;
              ctx.strokeStyle = col;
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2);
              ctx.stroke();
            } else if (fx === "confetti") {
              p.y += (p.vy * 1.3 + 0.6) * spd;
              p.x += Math.sin(p.phase) * 1.0 * spd;
              p.rot += 0.06 * spd;
              if (p.y > h) { p.y = -10; p.x = Math.random() * w; }
              ctx.save();
              ctx.translate(p.x, p.y);
              ctx.rotate(p.rot);
              ctx.globalAlpha = 0.85;
              ctx.fillStyle = p.c;
              ctx.fillRect(-p.r * 1.3, -p.r * 0.7, p.r * 2.6, p.r * 1.4);
              ctx.restore();
            } else if (fx === "constellation") {
              p.x += p.vx * spd;
              p.y += (p.vy - 1.0) * 0.6 * spd;
              if (p.x < 0 || p.x > w) p.vx *= -1;
              if (p.y < 0 || p.y > h) p.vy = 2.0 - p.vy;
              ctx.globalAlpha = p.alpha;
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.r * 0.9, 0, Math.PI * 2);
              ctx.fill();
              for (let j = idx + 1; j < particles.length; j++) {
                const p2 = particles[j];
                const d = Math.hypot(p.x - p2.x, p.y - p2.y);
                if (d < 115) {
                  ctx.globalAlpha = (1 - d / 115) * 0.4;
                  ctx.strokeStyle = col;
                  ctx.lineWidth = 0.8;
                  ctx.beginPath();
                  ctx.moveTo(p.x, p.y);
                  ctx.lineTo(p2.x, p2.y);
                  ctx.stroke();
                }
              }
            }
          }
          ctx.globalAlpha = 1;
        }
        rafId = g.requestAnimationFrame(tick);
      };
      rafId = g.requestAnimationFrame(tick);
    };

    return { start, stop, reinit };
  };
})();
