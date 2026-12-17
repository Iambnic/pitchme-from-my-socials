/*
 * scene.js: illustrated, living backgrounds for Pitch Site sections and games. Plain browser JS, no dependencies.
 * Copy into a site as js/scene.js. Works alone or with play.js (draw a scene inside a game's draw()).
 *
 * The point is a world, not a backdrop: layered skies, ridges, skylines, trees and water that move a little
 * all the time (weather, twinkle, drift) and can change with scroll (day to dusk to night).
 * Every helper takes the person's own palette. Nothing here has a look of its own until you give it colours.
 *
 *   const s = Scene.create(document.querySelector("#snow canvas"), {
 *     width: 480, height: 270,     // logical size; the canvas covers its box like background-size: cover
 *     pixel: true,                 // true = pixel art: drawn at exactly width x height, scaled up crisply
 *                                  // (smaller width = chunkier pixels; 320-480 wide reads well). false = smooth
 *     seed: 42,
 *     draw(s, ctx, t, p) { ... },  // t = seconds; p = scroll progress of the canvas through the viewport (0..1)
 *   });
 *
 * Static layers (mountains, skylines) are slow to draw; build them once with s.bake(fn) and blit them each
 * frame. Everything pauses while off-screen.
 */
(function () {
  "use strict";
  const reduced = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  // ---- colour --------------------------------------------------------------------------------------------
  function hex(c) {
    c = c.replace("#", "");
    if (c.length === 3) c = c.split("").map((x) => x + x).join("");
    const n = parseInt(c, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const toHex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
  /** Blend two colours: mix("#ff0000", "#0000ff", 0.5) */
  function mix(a, b, t) {
    const x = hex(a), y = hex(b);
    return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
  }
  /** Lighten (+) or darken (-) by amount 0..1. */
  const shade = (c, amt) => (amt >= 0 ? mix(c, "#ffffff", amt) : mix(c, "#000000", -amt));
  const rgba = (c, a) => { const x = hex(c); return `rgba(${x[0]},${x[1]},${x[2]},${a})`; };
  /**
   * Blend whole palettes along a timeline: palettes = [{at:0, sky:"#..", ...}, {at:.5, ...}, {at:1, ...}].
   * Returns one palette for position p (e.g. scroll progress or time of day).
   */
  function blend(palettes, p) {
    const list = palettes.slice().sort((a, b) => a.at - b.at);
    if (p <= list[0].at) return list[0];
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1], b = list[i];
      if (p <= b.at) {
        const t = (p - a.at) / (b.at - a.at || 1), out = { at: p };
        for (const k in a) if (k !== "at") out[k] = typeof a[k] === "string" && a[k][0] === "#" && b[k] ? mix(a[k], b[k], t) : a[k];
        return out;
      }
    }
    return list[list.length - 1];
  }

  function rng(seed) {
    let s = (seed >>> 0) || 0x9e3779b9;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- the scene object ----------------------------------------------------------------------------------
  function create(canvas, o) {
    const ctx = canvas.getContext("2d");
    const W = o.width || 480, H = o.height || 270, px = o.pixel || 0;
    const s = { canvas, ctx, width: W, height: H, pixel: px, reduced, rand: rng(o.seed || 1), t: 0, progress: 0, data: {} };
    let visible = true, raf = 0, last = 0, ox = 0, oy = 0, k = 1;

    // Cover the element's box. Pixel art is drawn at exactly W x H (one logical unit = one pixel, so no seams)
    // and CSS scales it up with object-fit: cover; smooth scenes draw at device resolution.
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    if (px) { canvas.style.imageRendering = "pixelated"; canvas.style.objectFit = "cover"; }
    function fit() {
      const r = canvas.getBoundingClientRect();
      const cw = r.width || W, ch = r.height || H;
      if (px) {
        canvas.width = W; canvas.height = H; k = 1; ox = oy = 0;
        const sc = Math.max(cw / W, ch / H), vw = cw / sc, vh = ch / sc;
        s.view = { x: (W - vw) / 2, y: (H - vh) / 2, w: vw, h: vh };
      } else {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.round(cw * dpr));
        canvas.height = Math.max(1, Math.round(ch * dpr));
        k = Math.max(canvas.width / W, canvas.height / H);
        ox = (canvas.width - W * k) / 2;
        oy = (canvas.height - H * k) / 2;
        s.view = { x: -ox / k, y: -oy / k, w: canvas.width / k, h: canvas.height / k };
      }
      ctx.imageSmoothingEnabled = !px;
      if (o.resize) o.resize(s); // s.view = the visible logical rect: keep key art inside it on phones
    }
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas);
    else addEventListener("resize", fit);

    /** Draw something once into an offscreen layer at logical size; returns a canvas to blit with ctx.drawImage. */
    s.bake = function (fn, w, h) {
      const c = document.createElement("canvas");
      c.width = w || W; c.height = h || H;
      const g = c.getContext("2d");
      g.imageSmoothingEnabled = !px;
      fn(g, c.width, c.height);
      return c;
    };

    function progress() {
      const r = canvas.getBoundingClientRect();
      const vh = innerHeight || 1;
      return Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
    }

    function frame(now) {
      raf = 0;
      if (!visible || document.hidden) { last = 0; return; }
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      if (!reduced) s.t += dt;
      s.dt = dt;
      s.progress = progress();
      ctx.setTransform(k, 0, 0, k, ox, oy);
      o.draw(s, ctx, s.t, s.progress);
      if (!reduced || o.alwaysAnimate) raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };
    if (window.IntersectionObserver) new IntersectionObserver((e) => { visible = e[0].isIntersecting; kick(); }, { rootMargin: "100px" }).observe(canvas);
    document.addEventListener("visibilitychange", () => { last = 0; kick(); });
    addEventListener("scroll", () => { if (reduced) kick(); }, { passive: true }); // reduced motion: redraw on scroll only
    s.redraw = kick;
    if (o.init) o.init(s);
    kick();
    return s;
  }

  // ---- painters (all take a context and draw in logical units) --------------------------------------------
  /** Vertical sky gradient. stops = ["#top", "#mid", "#horizon"]. With bands > 0 it steps like pixel art. */
  function sky(g, w, h, stops, bands) {
    if (stops.length === 1) stops = [stops[0], stops[0]];
    if (bands) {
      for (let i = 0; i < bands; i++) {
        const t = i / (bands - 1);
        const seg = t * (stops.length - 1), j = Math.min(stops.length - 2, Math.floor(seg));
        g.fillStyle = mix(stops[j], stops[j + 1], seg - j);
        g.fillRect(0, Math.floor((i * h) / bands), w, Math.ceil(h / bands) + 1);
      }
      return;
    }
    const grd = g.createLinearGradient(0, 0, 0, h);
    stops.forEach((c, i) => grd.addColorStop(i / (stops.length - 1), c));
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  }

  /** Sun or moon with a soft glow. phase (moon only): 0 = full, 0.5 = half, 0.8 = crescent. */
  function orb(g, x, y, r, color, o) {
    o = o || {};
    const glow = o.glow != null ? o.glow : 2.6;
    const grd = g.createRadialGradient(x, y, r * 0.6, x, y, r * glow);
    grd.addColorStop(0, rgba(color, o.glowAlpha != null ? o.glowAlpha : 0.45));
    grd.addColorStop(1, rgba(color, 0));
    g.fillStyle = grd;
    g.fillRect(x - r * glow, y - r * glow, r * glow * 2, r * glow * 2);
    g.fillStyle = color;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    if (o.phase) {
      g.save();
      g.globalCompositeOperation = "destination-out";
      g.beginPath(); g.arc(x + r * (1.4 - o.phase), y - r * 0.15, r * 0.95, 0, Math.PI * 2); g.fill();
      g.restore();
    }
  }

  /**
   * A ridge line (mountains, hills, dunes, waves of roofs). Returns the height map so you can place things on it.
   * ridge(g, rand, { w, base: 200, amp: 60, rough: 0.55, step: 2, color, peaks: 3, snow: "#fff", snowLine: 0.35, light: "#..." })
   */
  function ridge(g, rand, o) {
    const w = o.w || 480, step = o.step || 1, n = Math.ceil(w / step) + 1;
    let ys = new Array(n).fill(0);
    // a few big peaks + midpoint-ish noise
    const peaks = o.peaks || 3;
    const centers = Array.from({ length: peaks }, () => ({ x: rand() * w, h: 0.5 + rand() * 0.5, s: 0.12 + rand() * 0.2 }));
    for (let i = 0; i < n; i++) {
      const x = i * step;
      let v = 0;
      for (const c of centers) v = Math.max(v, c.h * Math.max(0, 1 - Math.abs(x - c.x) / (w * c.s * (o.sharp ? 1 : 1.6))));
      ys[i] = v;
    }
    let amp = 1, rough = o.rough != null ? o.rough : 0.5;
    for (let oct = 0; oct < 5; oct++) {
      const period = Math.max(2, Math.floor(n / (4 << oct)));
      let a = rand() - 0.5, b = rand() - 0.5;
      for (let i = 0; i < n; i++) {
        if (i % period === 0) { a = b; b = rand() - 0.5; }
        const t = (i % period) / period;
        ys[i] += (a + (b - a) * (t * t * (3 - 2 * t))) * amp * 0.35;
      }
      amp *= rough;
    }
    const base = o.base != null ? o.base : 200, A = o.amp != null ? o.amp : 60, bottom = o.bottom || 400;
    const pts = ys.map((v) => base - Math.max(0, v) * A);
    g.fillStyle = o.color || "#334";
    g.beginPath();
    g.moveTo(0, bottom);
    for (let i = 0; i < n; i++) {
      const x = i * step, y = step > 1 ? Math.round(pts[i] / step) * step : pts[i];
      if (step > 1 && i > 0) g.lineTo(x, Math.round(pts[i - 1] / step) * step);
      g.lineTo(x, y);
    }
    g.lineTo(w, bottom);
    g.closePath();
    g.fill();
    if (o.light) { // sunlit left faces
      g.fillStyle = o.light;
      for (let i = 1; i < n; i++) if (pts[i] > pts[i - 1] + 0.3) g.fillRect(i * step - step, pts[i - 1], step, (pts[i] - pts[i - 1]) * 2 + 4);
    }
    if (o.snow) {
      const top = Math.min(...pts), line = top + (base - top) * (o.snowLine != null ? o.snowLine : 0.3);
      g.fillStyle = o.snow;
      // a smooth, wavy snow line (not per-column noise, which reads as stripes)
      const ph = rand() * 10, q = (v) => (step > 1 ? Math.round(v / step) * step : v);
      for (let i = 0; i < n; i++) {
        const wave = Math.sin(i * 0.18 + ph) * 0.5 + Math.sin(i * 0.05 + ph * 2) * 0.5;
        const edge = line + wave * (base - top) * 0.08;
        if (pts[i] < edge) g.fillRect(i * step, q(pts[i]), step, Math.max(step, q(edge - pts[i])));
      }
    }
    return { at: (x) => pts[Math.max(0, Math.min(n - 1, Math.round(x / step)))], points: pts };
  }

  /** City skyline with lit windows. skyline(g, rand, { w, base, minH, maxH, color, window: "#ffd27a", lit: 0.35, step: 2 }) */
  function skyline(g, rand, o) {
    const w = o.w || 480, base = o.base || 240, step = o.step || 1, lit = o.lit != null ? o.lit : 0.35;
    let x = -rand() * 10;
    const out = [];
    while (x < w) {
      const bw = Math.round((10 + rand() * 26) / step) * step;
      const bh = Math.round(((o.minH || 30) + rand() * ((o.maxH || 110) - (o.minH || 30))) / step) * step;
      g.fillStyle = o.color || "#1b1838";
      g.fillRect(x, base - bh, bw, bh + 200);
      if (rand() < 0.25) g.fillRect(x + bw / 2 - step, base - bh - 6 * step, step * 2, 6 * step); // antenna
      if (o.window) for (let wy = base - bh + 4 * step; wy < base - 4; wy += 5 * step)
        for (let wx = x + 3 * step; wx < x + bw - 3 * step; wx += 4 * step) if (rand() < lit) {
          g.fillStyle = rand() < 0.15 ? shade(o.window, 0.35) : o.window;
          g.fillRect(wx, wy, step * 2, step * 2);
        }
      out.push({ x, w: bw, h: bh });
      x += bw + Math.round((rand() * 4) / step) * step;
    }
    return out;
  }

  /** Trees along a ridge or line. kind: "pine" | "round" | "palm". trees(g, rand, { kind, xs, at: (x)=>y, size, color, light, snow }) */
  function trees(g, rand, o) {
    const size = o.size || 18, kind = o.kind || "pine";
    for (const x0 of o.xs) {
      const s = size * (0.7 + rand() * 0.5), x = Math.round(x0), y = Math.round(o.at ? o.at(x0) : o.y || 200);
      if (kind === "pine") {
        g.fillStyle = o.trunk || shade(o.color || "#1f4d3a", -0.35);
        g.fillRect(x - s * 0.06, y - s * 0.2, s * 0.12, s * 0.25);
        for (let i = 0; i < 4; i++) {
          const tw = s * (0.55 - i * 0.11), ty = y - s * 0.2 - i * s * 0.22;
          g.fillStyle = o.color || "#1f4d3a";
          g.beginPath(); g.moveTo(x - tw, ty); g.lineTo(x, ty - s * 0.38); g.lineTo(x + tw, ty); g.closePath(); g.fill();
          if (o.light) { g.fillStyle = o.light; g.beginPath(); g.moveTo(x - tw, ty); g.lineTo(x, ty - s * 0.38); g.lineTo(x - tw * 0.3, ty); g.closePath(); g.fill(); }
          if (o.snow) { g.fillStyle = o.snow; g.fillRect(x - tw * 0.8, ty - s * 0.06, tw * 1.6, s * 0.06); }
        }
      } else if (kind === "palm") {
        g.strokeStyle = o.trunk || "#6b4a2b"; g.lineWidth = Math.max(1, s * 0.08);
        const lean = (rand() - 0.5) * s * 0.6, top = { x: x + lean, y: y - s * 1.3 };
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.2, y - s * 0.7, top.x, top.y); g.stroke();
        // drooping, tapered fronds (feathered with leaflets) fanning out from the crown
        g.fillStyle = o.color || "#2f6b3a";
        const fronds = [-2.9, -2.35, -1.85, -1.3, -0.8, -0.25, 0.2];
        for (const a0 of fronds) {
          const len = s * (0.55 + rand() * 0.2), droop = s * 0.35;
          const ex = top.x + Math.cos(a0) * len, ey = top.y + Math.sin(a0) * len * 0.45 + droop;
          const mx = top.x + Math.cos(a0) * len * 0.5, my = top.y + Math.sin(a0) * len * 0.5 - s * 0.08;
          g.beginPath(); g.moveTo(top.x, top.y - s * 0.03);
          g.quadraticCurveTo(mx, my - s * 0.07, ex, ey);
          g.quadraticCurveTo(mx, my + s * 0.05, top.x, top.y + s * 0.04);
          g.fill();
          for (let k = 1; k < 7; k++) { // leaflets hanging off the frond
            const t = k / 7, lx = (1 - t) * (1 - t) * top.x + 2 * (1 - t) * t * mx + t * t * ex, ly = (1 - t) * (1 - t) * top.y + 2 * (1 - t) * t * my + t * t * ey;
            g.fillRect(lx - 0.5, ly, Math.max(1, s * 0.02), s * (0.1 - t * 0.06));
          }
        }
        g.beginPath(); g.arc(top.x, top.y + s * 0.03, s * 0.05, 0, Math.PI * 2); g.fill();
      } else {
        g.fillStyle = o.trunk || "#5a3b24"; g.fillRect(x - s * 0.05, y - s * 0.45, s * 0.1, s * 0.45);
        g.fillStyle = o.color || "#3f7d4e"; g.beginPath(); g.arc(x, y - s * 0.6, s * 0.32, 0, Math.PI * 2); g.fill();
        if (o.light) { g.fillStyle = o.light; g.beginPath(); g.arc(x - s * 0.1, y - s * 0.68, s * 0.16, 0, Math.PI * 2); g.fill(); }
      }
    }
  }

  /** A soft cloud bank. cloud(g, x, y, scale, color, shadow, step) */
  function cloud(g, x, y, sc, color, shadowColor, step) {
    const blobs = [[0, 0, 14], [14, -6, 12], [28, 0, 13], [9, 5, 11], [22, 6, 10]];
    const disc = (cx, cy, r) => {
      if (!step) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); return; }
      // crisp pixel disc: horizontal runs snapped to the pixel grid
      for (let dy = -r; dy <= r; dy += step) {
        const half = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)) / step) * step;
        g.fillRect(Math.round((cx - half) / step) * step, Math.round((cy + dy) / step) * step, half * 2, step);
      }
    };
    if (shadowColor) { g.fillStyle = shadowColor; for (const [bx, by, r] of blobs) disc(x + bx * sc, y + by * sc + 3 * sc, r * sc); }
    g.fillStyle = color;
    for (const [bx, by, r] of blobs) disc(x + bx * sc, y + by * sc, r * sc);
  }

  /** Sea with horizon shimmer and a sun/moon reflection column. water(g, t, { w, y, h, color, light, reflectX }) */
  function water(g, t, o) {
    const w = o.w || 480, y0 = o.y || 180, h = o.h || 100;
    const grd = g.createLinearGradient(0, y0, 0, y0 + h);
    grd.addColorStop(0, o.light ? mix(o.color, o.light, 0.35) : o.color);
    grd.addColorStop(1, shade(o.color, -0.35));
    g.fillStyle = grd; g.fillRect(0, y0, w, h);
    g.fillStyle = rgba(o.light || "#ffffff", 0.5);
    for (let i = 0; i < 26; i++) {
      const yy = y0 + 3 + ((i * 37) % h) * (0.4 + (i % 5) / 8), len = 6 + ((i * 13) % 18);
      const xx = ((i * 97 + t * (8 + (i % 4) * 4)) % (w + 40)) - 20;
      g.fillRect(Math.round(xx), Math.round(yy), len, 1);
    }
    if (o.reflectX != null) for (let r = 0; r < 14; r++) {
      const yy = y0 + 2 + r * (h / 18), wob = Math.sin(t * 2 + r) * 3, half = (14 - r) * 0.9 + 3;
      g.fillStyle = rgba(o.light || "#fff", 0.55 - r * 0.03);
      g.fillRect(Math.round(o.reflectX - half + wob), Math.round(yy), Math.round(half * 2), 2);
    }
  }

  // ---- ambient motion -------------------------------------------------------------------------------------
  /**
   * Weather and ambient particles that wrap around the scene.
   * const snow = Scene.particles("snow", { count: 120, w, h, color: "#fff" }); then snow.draw(ctx, t, dt) each frame.
   * kinds: snow, rain, petals, stars (twinkle, no movement), fireflies, bubbles, dust, confetti, embers
   */
  function particles(kind, o) {
    o = o || {};
    const w = o.w || 480, h = o.h || 270, r = rng(o.seed || 7), count = reduced ? Math.min(o.count || 80, 30) : o.count || 80;
    const colors = o.colors || [o.color || "#ffffff"];
    const list = Array.from({ length: count }, () => ({
      x: r() * w, y: r() * h, z: 0.4 + r() * 0.8, p: r() * Math.PI * 2, c: colors[Math.floor(r() * colors.length)],
    }));
    const wind = o.wind || 0;
    return {
      list,
      draw(g, t, dt) {
        dt = reduced ? 0 : dt || 0;
        for (const q of list) {
          switch (kind) {
            case "snow": q.y += (10 + 16 * q.z) * dt; q.x += (Math.sin(t + q.p) * 6 + wind) * dt; break;
            case "rain": q.y += 220 * q.z * dt; q.x += (wind - 30) * dt; break;
            case "petals": case "confetti": q.y += (14 + 10 * q.z) * dt; q.x += (Math.sin(t * 1.3 + q.p) * 18 + wind) * dt; break;
            case "bubbles": case "embers": q.y -= (10 + 14 * q.z) * dt; q.x += Math.sin(t * 2 + q.p) * 8 * dt; break;
            case "fireflies": case "dust": q.x += Math.sin(t * 0.7 + q.p) * 6 * dt; q.y += Math.cos(t * 0.5 + q.p * 2) * 4 * dt; break;
          }
          if (q.y > h + 4) q.y = -4; if (q.y < -4) q.y = h + 4;
          if (q.x > w + 4) q.x = -4; if (q.x < -4) q.x = w + 4;
          const size = (o.size || 1.5) * q.z;
          if (kind === "stars") {
            const a = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + q.z) + q.p));
            g.globalAlpha = a; g.fillStyle = q.c; g.fillRect(Math.round(q.x), Math.round(q.y), size > 1.6 ? 2 : 1, size > 1.6 ? 2 : 1);
            if (q.z > 1.12) { g.globalAlpha = a * 0.5; g.fillRect(Math.round(q.x) - 1, Math.round(q.y), 4, 1); g.fillRect(Math.round(q.x), Math.round(q.y) - 1, 1, 4); }
          } else if (kind === "rain") {
            g.globalAlpha = 0.5 * q.z; g.strokeStyle = q.c; g.lineWidth = 1;
            g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - 2, q.y + 7 * q.z); g.stroke();
          } else if (kind === "fireflies" || kind === "embers") {
            const a = 0.3 + 0.7 * Math.abs(Math.sin(t * 2 + q.p));
            g.globalAlpha = a * 0.35; g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, size * 3, 0, 7); g.fill();
            g.globalAlpha = a; g.fillRect(q.x - size / 2, q.y - size / 2, size, size);
          } else if (kind === "petals" || kind === "confetti") {
            g.globalAlpha = 0.9; g.fillStyle = q.c;
            g.save(); g.translate(q.x, q.y); g.rotate(t * 2 + q.p); g.fillRect(-size * 1.5, -size, size * 3, size * 2); g.restore();
          } else {
            g.globalAlpha = kind === "dust" ? 0.4 : 0.85; g.fillStyle = q.c;
            g.fillRect(Math.round(q.x), Math.round(q.y), Math.max(1, Math.round(size)), Math.max(1, Math.round(size)));
          }
        }
        g.globalAlpha = 1;
      },
    };
  }

  /** Scroll progress (0..1) of any element through the viewport; handy for DOM parallax and reveals. */
  function scrollProgress(el) {
    const r = el.getBoundingClientRect(), vh = innerHeight || 1;
    return Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
  }

  window.Scene = Object.freeze({ create, rng, mix, shade, rgba, blend, sky, orb, ridge, skyline, trees, cloud, water, particles, scrollProgress, reduced });
})();
