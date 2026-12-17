/*
 * play.js: a small engine for Pitch Site mini-games. Plain browser JS, no dependencies, no network.
 * Copy into a site as js/play.js and load it with <script src="js/play.js"></script>.
 *
 * It does the plumbing every game needs and leaves the game itself to you:
 *   - fixed-step loop that pauses when the game is off-screen or the tab is hidden
 *   - canvas sized to its container, crisp on retina, drawn in your own logical units
 *   - pointer (tap, hold, drag, swipe) and keyboard input in logical coordinates
 *   - page scroll stays free until the game is playing (touch-action switches)
 *   - prefers-reduced-motion flag, screen shake, particles, tweens, seeded random, collisions
 *   - pixel sprites from text rows, quiet WebAudio tones, safe storage, aria-live announcements
 *   - PitchMe.track on start and end, so the owner's stats see the game
 *
 * Usage:
 *   const g = Play.game({
 *     canvas: document.querySelector("#run canvas"),
 *     width: 360, height: 560,        // logical size; you draw in these units
 *     pixel: false,                   // true = nearest-neighbour scaling for pixel art
 *     name: "downhill",               // analytics name (matches data-pm-interactive)
 *     reset(g) { ... },               // set up state for a new run
 *     update(g, dt) { ... },          // dt is in seconds (fixed 1/60)
 *     draw(g, ctx) { ... },           // every frame, in every state
 *     onEnd(g, result) { ... },       // show your end screen (DOM is best: real buttons, readable text)
 *   });
 *   startButton.onclick = () => g.start();
 *   // in update(): if (crashed) g.end({ score });
 */
(function () {
  "use strict";

  const reducedQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  function game(opts) {
    const canvas = opts.canvas;
    if (!canvas) throw new Error("Play.game: canvas is required");
    const ctx = canvas.getContext("2d");
    const W = opts.width || 360;
    const H = opts.height || 640;
    const STEP = 1 / 60;

    const keys = new Set();
    const g = {
      width: W, height: H, ctx, canvas,
      state: "ready",          // ready | playing | over
      time: 0,                 // seconds in the current run
      frame: 0,
      runs: 0,
      reduced: !!(reducedQuery && reducedQuery.matches),
      data: {},                // your game state lives here; reset() fills it
      input: { down: false, pressed: false, released: false, x: W / 2, y: H / 2, startX: 0, startY: 0, swipe: null, dx: 0 },
      key: (k) => keys.has(k),
      start, end, shakeBy,
    };

    let scale = 1, dpr = 1, visible = true, raf = 0, last = 0, acc = 0, shake = 0, shakeT = 0;

    // ---- sizing -------------------------------------------------------------
    canvas.style.width = "100%";
    canvas.style.height = "auto";
    canvas.style.aspectRatio = W + " / " + H;
    canvas.style.display = "block";
    canvas.style.touchAction = "pan-y";
    if (!canvas.hasAttribute("tabindex")) canvas.tabIndex = 0;
    function fit() {
      const cssW = canvas.getBoundingClientRect().width || W;
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      scale = cssW / W;
      canvas.width = Math.round(W * scale * dpr);
      canvas.height = Math.round(H * scale * dpr);
      ctx.imageSmoothingEnabled = !opts.pixel;
    }
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas);
    else window.addEventListener("resize", fit);

    // ---- input --------------------------------------------------------------
    const I = g.input;
    function toLogical(e) {
      const r = canvas.getBoundingClientRect();
      I.x = ((e.clientX - r.left) / r.width) * W;
      I.y = ((e.clientY - r.top) / r.height) * H;
    }
    canvas.addEventListener("pointerdown", (e) => {
      toLogical(e);
      I.down = true; I.pressed = true; I.startX = I.x; I.startY = I.y; I.swipe = null;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      unlockAudio();
      if (g.state === "playing") e.preventDefault();
    });
    canvas.addEventListener("pointermove", (e) => {
      const px = I.x;
      toLogical(e);
      if (I.down) I.dx += I.x - px;
    });
    const up = (e) => {
      if (!I.down) return;
      toLogical(e);
      I.down = false; I.released = true;
      const dx = I.x - I.startX, dy = I.y - I.startY;
      if (Math.hypot(dx, dy) > 24) I.swipe = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
    };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);

    const GAME_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " ", "Spacebar"];
    window.addEventListener("keydown", (e) => {
      if (g.state !== "playing" || !visible) return;
      keys.add(e.key);
      if (GAME_KEYS.includes(e.key)) e.preventDefault();
      if (e.key === " " && !e.repeat) { I.pressed = true; I.down = true; }
    });
    window.addEventListener("keyup", (e) => {
      keys.delete(e.key);
      if (e.key === " ") { I.down = false; I.released = true; }
    });

    // ---- lifecycle ----------------------------------------------------------
    function start() {
      g.state = "playing";
      g.time = 0; g.runs += 1; g.data = {};
      shake = 0; acc = 0;
      I.pressed = I.released = false; I.swipe = null; I.dx = 0;
      if (opts.reset) opts.reset(g);
      canvas.style.touchAction = "none";
      try { canvas.focus({ preventScroll: true }); } catch (_) {}
      track(opts.name, { action: "start", run: g.runs });
    }
    function end(result) {
      if (g.state !== "playing") return;
      g.state = "over";
      keys.clear();
      I.down = false;
      canvas.style.touchAction = "pan-y";
      const r = Object.assign({ time: Math.round(g.time) }, result || {});
      track(opts.name, Object.assign({ action: "end", run: g.runs }, r));
      if (opts.onEnd) opts.onEnd(g, r);
    }
    function shakeBy(px, seconds) {
      if (g.reduced) return;
      shake = px; shakeT = seconds || 0.25;
    }

    // ---- loop ---------------------------------------------------------------
    function frame(now) {
      raf = 0;
      if (!visible || document.hidden) { last = 0; return; }
      const dt = last ? Math.min((now - last) / 1000, 0.1) : STEP;
      last = now;
      if (g.state === "playing") {
        acc += dt;
        while (acc >= STEP) {
          g.time += STEP;
          opts.update && opts.update(g, STEP);
          I.pressed = false; I.released = false; I.swipe = null; I.dx = 0;
          if (shakeT > 0) { shakeT -= STEP; if (shakeT <= 0) shake = 0; }
          acc -= STEP;
          if (g.state !== "playing") break;
        }
      } else {
        I.pressed = false; I.released = false; I.swipe = null; I.dx = 0;
      }
      g.frame += 1;
      ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      opts.draw && opts.draw(g, ctx);
      kick();
    }
    function kick() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); }

    if (window.IntersectionObserver) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible) kick();
      }, { threshold: 0.05 }).observe(canvas);
    }
    document.addEventListener("visibilitychange", () => { last = 0; kick(); });
    kick();
    return g;
  }

  // ---- analytics ------------------------------------------------------------
  function track(name, data) {
    if (!name) return;
    try { window.PitchMe && window.PitchMe.track(name, data); } catch (_) {}
  }

  // ---- maths, random, collisions --------------------------------------------
  function rng(seed) {
    let s = (seed >>> 0) || 0x9e3779b9;
    return function () { // mulberry32
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = (min, max, r) => min + (r || Math.random)() * (max - min);
  const pick = (arr, r) => arr[Math.floor((r || Math.random)() * arr.length)];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  /** Axis-aligned boxes {x, y, w, h}; `pad` shrinks both for forgiving hits. */
  function hit(a, b, pad) {
    const p = pad || 0;
    return a.x + p < b.x + b.w - p && a.x + a.w - p > b.x + p && a.y + p < b.y + b.h - p && a.y + a.h - p > b.y + p;
  }
  /** Circles {x, y, r}. */
  const hitCircle = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r;

  const ease = {
    linear: (t) => t,
    outQuad: (t) => 1 - (1 - t) * (1 - t),
    inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    outBack: (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
    outElastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1),
  };

  // ---- sprites --------------------------------------------------------------
  /**
   * Pixel sprite from text rows. Each character is one pixel; "." or " " is transparent.
   *   Play.sprite(["..aa..", ".abba.", "aabbaa"], { a: "#2b1d3a", b: "#ffd166" }, 4)
   * Returns an offscreen canvas you draw with ctx.drawImage(sprite, x, y).
   */
  function sprite(rows, palette, px) {
    const s = px || 1;
    const c = document.createElement("canvas");
    c.width = rows[0].length * s;
    c.height = rows.length * s;
    const x = c.getContext("2d");
    rows.forEach((row, y) => {
      for (let i = 0; i < row.length; i++) {
        const col = palette[row[i]];
        if (!col) continue;
        x.fillStyle = col;
        x.fillRect(i * s, y * s, s, s);
      }
    });
    return c;
  }
  /** Mirror a sprite horizontally (for facing left). */
  function flip(src) {
    const c = document.createElement("canvas");
    c.width = src.width; c.height = src.height;
    const x = c.getContext("2d");
    x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0);
    return c;
  }
  /** Load one of the site's own images (relative path) for drawImage. Resolves even on error (to null). */
  function image(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  // ---- particles ------------------------------------------------------------
  function particles(max) {
    const list = [];
    const cap = max || 200;
    return {
      list,
      /** burst(x, y, { n, color | colors, speed, life, size, gravity, spread, angle }) */
      burst(x, y, o) {
        o = o || {};
        const n = o.n || 12;
        for (let i = 0; i < n && list.length < cap; i++) {
          const a = (o.angle != null ? o.angle : -Math.PI / 2) + (Math.random() - 0.5) * (o.spread != null ? o.spread : Math.PI * 2);
          const sp = (o.speed || 120) * (0.4 + Math.random() * 0.8);
          list.push({
            x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
            life: o.life || 0.7, age: 0, size: o.size || 3, g: o.gravity != null ? o.gravity : 300,
            color: o.colors ? pick(o.colors) : o.color || "#fff",
          });
        }
      },
      update(dt) {
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.age += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.age >= p.life) list.splice(i, 1);
        }
      },
      draw(ctx) {
        for (const p of list) {
          ctx.globalAlpha = 1 - p.age / p.life;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
        ctx.globalAlpha = 1;
      },
      clear() { list.length = 0; },
    };
  }

  // ---- sound ----------------------------------------------------------------
  // Quiet tones made in WebAudio: no files, no network. They only play after a user gesture.
  let ac = null;
  const sound = { muted: false };
  function unlockAudio() {
    if (ac || sound.muted) return;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { ac = null; }
  }
  /** tone(440, 0.08, { type: "square", vol: 0.05, slide: 660 }) */
  function tone(freq, seconds, o) {
    if (!ac || sound.muted) return;
    o = o || {};
    try {
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = o.type || "sine";
      osc.frequency.setValueAtTime(freq, t);
      if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + seconds);
      gain.gain.setValueAtTime(o.vol != null ? o.vol : 0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
      osc.connect(gain).connect(ac.destination);
      osc.start(t); osc.stop(t + seconds + 0.02);
    } catch (_) {}
  }

  // ---- storage and accessibility --------------------------------------------
  // Pitch Sites run in an opaque-origin sandbox where localStorage may throw. Never rely on it.
  const memory = {};
  const store = {
    get(key, fallback) {
      try { const v = window.localStorage.getItem("play:" + key); if (v != null) return JSON.parse(v); } catch (_) {}
      return key in memory ? memory[key] : fallback;
    },
    set(key, value) {
      memory[key] = value;
      try { window.localStorage.setItem("play:" + key, JSON.stringify(value)); } catch (_) {}
    },
  };

  let live = null;
  /** Read a short result out to screen readers (score, win, loss). */
  function announce(text) {
    if (!live) {
      live = document.createElement("div");
      live.setAttribute("aria-live", "polite");
      live.setAttribute("role", "status");
      live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap";
      document.body.appendChild(live);
    }
    live.textContent = "";
    setTimeout(() => { live.textContent = text; }, 30);
  }

  window.Play = Object.freeze({
    game, track,
    rng, rand, pick, clamp, lerp, hit, hitCircle, ease,
    sprite, flip, image, particles,
    tone, sound, store, announce,
  });
})();
