/*
 * music.js: an original soundtrack and sound effects, generated in the browser with WebAudio. No files, no
 * network, no licensing problems. Copy into a site as js/music.js.
 *
 * Write the music the place on screen would actually play (references/craft.md §6): soft bossa or jazz piano for a
 * candlelit restaurant, warm surf guitar for a beach bar, chiptune for an arcade. A song per scene mood, switched on
 * scroll. Keep it gentle: it plays under the page. Don't default to a drum-machine beat.
 *
 *   const music = Music.create();
 *   music.song({
 *     bpm: 88, swing: 0.12,                 // swing pushes off-beat 8ths late (0..0.3)
 *     reverb: 0.3, delay: 0.15,             // sends, 0..1
 *     parts: [
 *       { inst: "pad",   vol: 0.10, chords: true, notes: "Fmaj7:4 Em7:4 Dm7:4 G7:4" }, // chords: root + quality
 *       { inst: "bass",  vol: 0.22, notes: "F2:1.5 F2:.5 -:1 C3:1 | E2:1.5 E2:.5 -:2 | D2:2 A2:2 | C2:4" },
 *       { inst: "pluck", vol: 0.12, notes: "A4:.5 C5:.5 E5:1 -:.5 D5:.5 C5:1 ..." },  // notes need an octave
 *       { inst: "drums", vol: 0.5, steps: "k-h-s-hkk-h-s-h-", step: 0.25 },          // k s h o c, - rest
 *     ],
 *   });
 *   Music.button(document.querySelector("#music"), music);   // a real <button>; it starts the music on press
 *   music.sfx("coin");                                       // jump coin hit whoosh win lose pop click
 *   music.duck(true);                                        // drop the music under a game, duck(false) after
 *
 * Instruments: lead, chip, pluck, keys, bell, pad, bass, sub. Each part loops on its own length, so a 4-bar
 * chord loop can sit under a 16-bar melody. "|" in a part is ignored (write bar lines for readability).
 * Give every chord part `chords: true`. Without it, "G7", "C6" or "D9" read as one note in octave 7, 6 or 9.
 * Browsers only allow sound after a tap or key press: the music starts from the button, never by itself.
 */
(function () {
  "use strict";
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const QUAL = {
    "": [0, 4, 7], m: [0, 3, 7], "7": [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], "6": [0, 4, 7, 9], m6: [0, 3, 7, 9],
    "9": [0, 4, 7, 10, 14], maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], add9: [0, 4, 7, 14], sus2: [0, 2, 7], sus4: [0, 5, 7],
    dim: [0, 3, 6], aug: [0, 4, 8],
  };
  const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /** "C#4" → midi; chord "F#m7" → [midi...] voiced around octave 3-4; "-" → null (rest). */
  function parse(token, chords) {
    if (token === "-" || token === "") return null;
    let m = chords ? null : token.match(/^([A-G])([#b]?)(-?\d)$/);
    if (m) {
      const midi = 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
      if (midi > 108) console.warn("music.js: " + token + " is a very high note; for a chord, give the part chords: true");
      return [midi];
    }
    m = token.match(/^([A-G])([#b]?)(maj9|maj7|m9|m7|m6|add9|sus2|sus4|dim|aug|m|9|7|6)?$/);
    if (!m) { console.warn("music.js: can't read", token); return null; }
    const root = 48 + NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
    const r = root > 54 ? root - 12 : root; // keep voicings in a warm range
    return QUAL[m[3] || ""].map((i) => r + i);
  }

  function events(part) {
    const out = [];
    let beat = 0;
    if (part.steps) {
      const step = part.step || 0.25;
      for (const ch of part.steps.replace(/[\s|]/g, "")) { if (ch !== "-" && ch !== ".") out.push({ beat, drum: ch, len: step }); beat += step; }
      return { list: out, length: beat };
    }
    for (const tok of part.notes.split(/\s+/)) {
      if (!tok || tok === "|") continue;
      const [name, len] = tok.split(":");
      const beats = Number(len || 1);
      const notes = parse(name, part.chords);
      if (notes) out.push({ beat, notes, len: beats });
      beat += beats;
    }
    return { list: out, length: beat };
  }

  function create(opts) {
    opts = opts || {};
    let ac = opts.context || null, master, music, sfxBus, reverbIn, delayIn, noise, timer = 0;
    let song = null, parts = [], startAt = 0, playing = false, ducked = false;
    let muted = opts.muted != null ? opts.muted : store.get("muted", true);
    const api = {};

    function build() {
      if (master) return true;
      try {
        if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) { return false; }
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 3;
      comp.connect(ac.destination);
      master = ac.createGain(); master.gain.value = muted ? 0 : opts.volume != null ? opts.volume : 0.6; master.connect(comp);
      music = ac.createGain(); music.gain.value = 1; music.connect(master);
      sfxBus = ac.createGain(); sfxBus.gain.value = 0.7; sfxBus.connect(master);
      // reverb: a generated impulse, no files
      const conv = ac.createConvolver(), len = Math.floor(ac.sampleRate * 2.2), ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      conv.buffer = ir;
      reverbIn = ac.createGain(); reverbIn.gain.value = 0; reverbIn.connect(conv); conv.connect(music);
      // tape-ish delay
      const dl = ac.createDelay(2), fb = ac.createGain(), lp = ac.createBiquadFilter();
      fb.gain.value = 0.32; lp.type = "lowpass"; lp.frequency.value = 2400;
      delayIn = ac.createGain(); delayIn.gain.value = 0;
      delayIn.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(music);
      api._delayNode = dl;
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      if (!opts.context) document.addEventListener("visibilitychange", () => {
        if (document.hidden) ac.suspend().catch(() => {}); else if (playing && !muted) ac.resume().catch(() => {});
      });
      return true;
    }

    // ---- instruments --------------------------------------------------------------------------------------
    function env(g, t, a, peak, d, s, end, r) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + a);
      g.gain.setTargetAtTime(peak * s, t + a, d / 3);
      g.gain.setValueAtTime(peak * s, Math.max(t + a, end));
      g.gain.setTargetAtTime(0.0001, Math.max(t + a, end), r / 3);
    }
    function osc(type, hz, t, stop, dest, detune) {
      const o = ac.createOscillator();
      o.type = type; o.frequency.setValueAtTime(hz, t); if (detune) o.detune.value = detune;
      o.connect(dest); o.start(t); o.stop(stop);
      return o;
    }
    function voice(inst, midi, t, dur, vol, out) {
      const hz = midiToHz(midi), end = t + dur, g = ac.createGain();
      g.connect(out);
      switch (inst) {
        case "pad": {
          const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1100; f.Q.value = 0.4; f.connect(g);
          osc("sawtooth", hz, t, end + 1.4, f, -8); osc("sawtooth", hz, t, end + 1.4, f, 8); osc("triangle", hz / 2, t, end + 1.4, f);
          env(g, t, Math.min(0.6, dur / 3), vol, 0.5, 0.8, end, 1.2); break;
        }
        case "bass": {
          const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 700; f.connect(g);
          osc("triangle", hz, t, end + 0.3, f); osc("square", hz / 2, t, end + 0.3, f);
          env(g, t, 0.01, vol, 0.25, 0.6, end - 0.02, 0.08); break;
        }
        case "sub": osc("sine", hz, t, end + 0.3, g); env(g, t, 0.01, vol, 0.3, 0.8, end - 0.02, 0.1); break;
        case "pluck": {
          const f = ac.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 2; f.connect(g);
          f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(600, t + 0.35);
          osc("triangle", hz, t, end + 0.6, f); osc("sawtooth", hz, t, end + 0.6, f, 5);
          env(g, t, 0.005, vol, 0.35, 0.0001, t + 0.05, 0.3); break;
        }
        case "keys": {
          osc("triangle", hz, t, end + 1, g); osc("sine", hz * 2, t, end + 1, g);
          env(g, t, 0.008, vol, 0.9, 0.25, end, 0.4); break;
        }
        case "bell": {
          osc("sine", hz, t, end + 2, g); const g2 = ac.createGain(); g2.gain.value = 0.35; g2.connect(g); osc("sine", hz * 2.76, t, end + 2, g2);
          env(g, t, 0.003, vol, 1.4, 0.0001, t + 0.02, 1.2); break;
        }
        case "chip": osc("square", hz, t, end + 0.1, g); env(g, t, 0.005, vol * 0.6, 0.1, 0.7, end - 0.02, 0.05); break;
        default: { // lead: soft square with vibrato
          const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 2800; f.connect(g);
          const o = osc("square", hz, t, end + 0.3, f), lfo = ac.createOscillator(), lg = ac.createGain();
          lfo.frequency.value = 5.5; lg.gain.value = hz * 0.006; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t + 0.15); lfo.stop(end + 0.3);
          env(g, t, 0.02, vol * 0.7, 0.2, 0.75, end - 0.02, 0.12);
        }
      }
      return g;
    }
    function drum(ch, t, vol, out) {
      const g = ac.createGain(); g.connect(out);
      const hit = (type, freq, q, dur, v) => {
        const s = ac.createBufferSource(); s.buffer = noise;
        const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7;
        const e = ac.createGain(); e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        s.connect(f); f.connect(e); e.connect(g); s.start(t); s.stop(t + dur + 0.02);
      };
      g.gain.value = vol;
      if (ch === "k") {
        const o = ac.createOscillator(), e = ac.createGain();
        o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        e.gain.setValueAtTime(1, t); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
        o.connect(e); e.connect(g); o.start(t); o.stop(t + 0.32);
      } else if (ch === "s") { hit("bandpass", 1800, 0.8, 0.16, 0.7); const o = osc("triangle", 190, t, t + 0.08, g); o.frequency.exponentialRampToValueAtTime(120, t + 0.08); }
      else if (ch === "h") hit("highpass", 7500, 0.7, 0.04, 0.35);
      else if (ch === "o") hit("highpass", 6000, 0.7, 0.22, 0.3);
      else if (ch === "c") { for (let i = 0; i < 3; i++) hit("bandpass", 1300, 1.2, 0.03 + i * 0.03, 0.5); }
    }

    // ---- sequencer ----------------------------------------------------------------------------------------
    function schedule() {
      if (!playing || !song) return;
      const spb = 60 / song.bpm, ahead = ac.currentTime + 0.18;
      for (const p of parts) {
        const loopLen = p.length * spb;
        if (!p.list.length || !loopLen) continue;
        while (true) {
          const ev = p.list[p.i];
          let t = startAt + p.loop * loopLen + ev.beat * spb;
          if (song.swing && Math.abs((ev.beat % 1) - 0.5) < 0.01) t += song.swing * spb * 0.5;
          if (t > ahead) break;
          if (t >= ac.currentTime - 0.02) {
            const vol = p.vol != null ? p.vol : 0.15;
            if (ev.drum) drum(ev.drum, t, vol, p.bus);
            else for (const n of ev.notes) voice(p.inst, n, t, ev.len * spb * (p.legato || 0.95), vol / Math.sqrt(ev.notes.length), p.bus);
          }
          p.i++;
          if (p.i >= p.list.length) { p.i = 0; p.loop++; }
        }
      }
    }

    api.song = function (s) {
      song = s;
      if (ac && master) setup();
      return api;
    };
    function setup() {
      for (const p of parts) try { p.bus.disconnect(); } catch (e) {}
      parts = (song.parts || []).map((p) => {
        const e = events(p), bus = ac.createGain();
        bus.connect(music);
        const rv = ac.createGain(); rv.gain.value = p.reverb != null ? p.reverb : song.reverb || 0; bus.connect(rv); rv.connect(reverbIn);
        const dv = ac.createGain(); dv.gain.value = p.delay != null ? p.delay : p.drums || p.steps ? 0 : song.delay || 0; bus.connect(dv); dv.connect(delayIn);
        return Object.assign({}, p, e, { bus, i: 0, loop: 0 });
      });
      reverbIn.gain.value = 1; delayIn.gain.value = 1;
      api._delayNode.delayTime.value = (60 / song.bpm) * 0.75;
      startAt = ac.currentTime + 0.08;
    }
    api.play = function () {
      if (!song || !build()) return api;
      if (ac.state === "suspended") ac.resume().catch(() => {});
      if (!playing) { setup(); playing = true; }
      if (!timer && !opts.context) timer = setInterval(schedule, 30);
      schedule();
      return api;
    };
    api.stop = function () {
      playing = false;
      clearInterval(timer); timer = 0;
      if (music) { music.gain.setTargetAtTime(0, ac.currentTime, 0.1); setTimeout(() => { if (!playing && music) music.gain.value = ducked ? 0.3 : 1; }, 600); }
      for (const p of parts) try { p.bus.disconnect(); } catch (e) {}
      parts = [];
      return api;
    };
    api.setMuted = function (m) {
      muted = m;
      store.set("muted", m);
      if (!m) { build(); api.play(); }
      if (master) master.gain.setTargetAtTime(m ? 0 : opts.volume != null ? opts.volume : 0.6, ac.currentTime, 0.05);
      return api;
    };
    api.isMuted = () => muted;
    api.isPlaying = () => playing && !muted;
    api.duck = function (on) { ducked = on; if (music) music.gain.setTargetAtTime(on ? 0.3 : 1, ac.currentTime, 0.2); return api; };
    /** One-shot effects. sfx("jump" | "coin" | "hit" | "whoosh" | "win" | "lose" | "pop" | "click", volume?) */
    api.sfx = function (name, v) {
      if (muted || !build()) return;
      if (ac.state === "suspended") ac.resume().catch(() => {});
      const t = ac.currentTime + 0.01, vol = v != null ? v : 0.25, g = ac.createGain();
      g.connect(sfxBus);
      const tone = (type, f0, f1, dur, at) => {
        const o = ac.createOscillator(), e = ac.createGain(), s = t + (at || 0);
        o.type = type; o.frequency.setValueAtTime(f0, s); if (f1) o.frequency.exponentialRampToValueAtTime(f1, s + dur);
        e.gain.setValueAtTime(vol, s); e.gain.exponentialRampToValueAtTime(0.0001, s + dur);
        o.connect(e); e.connect(g); o.start(s); o.stop(s + dur + 0.02);
      };
      switch (name) {
        case "jump": tone("square", 300, 720, 0.14); break;
        case "coin": tone("square", 988, 0, 0.07); tone("square", 1319, 0, 0.22, 0.07); break;
        case "hit": drum("s", t, vol * 2, g); tone("sawtooth", 160, 60, 0.2); break;
        case "whoosh": { const s = ac.createBufferSource(); s.buffer = noise; const f = ac.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.5; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3000, t + 0.3); const e = ac.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(vol, t + 0.12); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); s.connect(f); f.connect(e); e.connect(g); s.start(t); s.stop(t + 0.4); break; }
        case "win": [523, 659, 784, 1047].forEach((f, i) => tone("triangle", f, 0, 0.25, i * 0.09)); break;
        case "lose": [392, 330, 262].forEach((f, i) => tone("triangle", f, f * 0.97, 0.3, i * 0.14)); break;
        case "pop": tone("sine", 600, 1400, 0.06); break;
        default: tone("square", 1200, 0, 0.03);
      }
    };
    api.context = () => ac;
    api._schedule = schedule; // offline rendering
    return api;
  }

  // Safe storage: the Pitch Site sandbox may throw on localStorage.
  const mem = {};
  const store = {
    get(k, d) { try { const v = localStorage.getItem("music:" + k); if (v != null) return JSON.parse(v); } catch (e) {} return k in mem ? mem[k] : d; },
    set(k, v) { mem[k] = v; try { localStorage.setItem("music:" + k, JSON.stringify(v)); } catch (e) {} },
  };

  /**
   * Wire a real <button> as the music toggle. Its text comes from data-on / data-off (defaults "Music on" /
   * "Music off": the label says what pressing it does). Music is off until the visitor presses it.
   */
  function button(el, m) {
    const on = el.dataset.on || "Music on", off = el.dataset.off || "Music off";
    const label = el.querySelector("[data-label]") || el;
    const sync = () => { const playing = !m.isMuted(); el.setAttribute("aria-pressed", String(playing)); label.textContent = playing ? off : on; el.classList.toggle("is-playing", playing); };
    el.addEventListener("click", () => { m.setMuted(!m.isMuted()); sync(); });
    sync();
    return { sync };
  }

  /** Testing: render `seconds` of a song offline and return the AudioBuffer (works headless, no speakers). */
  async function render(songDef, seconds) {
    const off = new OfflineAudioContext(2, Math.ceil(44100 * seconds), 44100);
    const m = create({ context: off, muted: false });
    m.song(songDef).play();
    // schedule everything up front for the offline render
    const total = Math.ceil(seconds / 0.15);
    for (let i = 0; i < total; i++) { Object.defineProperty(off, "currentTime", { value: i * 0.15, configurable: true }); m._schedule(); }
    delete off.currentTime;
    return off.startRendering();
  }

  window.Music = Object.freeze({ create, button, render, parse });
})();
