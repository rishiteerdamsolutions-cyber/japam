// The sound of the place, made on the spot and tied to the picture: a bird calls only while it is on the screen, each kind with its own voice,
// house sparrows chirp all along the road wherever some are near, a waterfall grows louder as one comes closer and fades over two levels, and the bells ring when somebody rings them. No background music, no wind or hum, no footsteps.
// The one piece of music is the person's own file for Salokyam (`salokyamMusic`); without it Salokyam has no music.
// Nothing plays unless the page allows it (`sound`), and nothing before the first touch, as every phone demands.
import { SALOKYAM } from '../destinations.js';
const rnd = (a, b) => a + Math.random() * (b - a);
/** The temple bells are real ones, recordings given by the owner of the project, in assets/audio: single strokes, cut free of the street noise around them. The first is a deep bell, the others are two strokes on one brighter bell. */
export const BELLS = ['temple-bell-1.m4a', 'temple-bell-2.m4a', 'temple-bell-3.m4a'], bellUrls = () => BELLS.map((n) => new URL('../../assets/audio/' + n, import.meta.url).href);
/** Loudness of the overtones of a voice, from pure as a whistle to rough as a trumpet. */
const TONE = { whistle: [1, 0.06, 0.02], coo: [1, 0.22, 0.08, 0.03], horn: [0.5, 1, 0.85, 0.7, 0.5, 0.32, 0.2, 0.12, 0.07], mew: [0.6, 1, 0.7, 0.55, 0.45, 0.3, 0.2, 0.14, 0.1, 0.06], croak: [0.7, 0.9, 1, 0.9, 0.8, 0.7, 0.55, 0.45, 0.35, 0.25, 0.18, 0.12] };
/** Birds: `every` seconds between two calls of one kind, `loud`, and the call: phrases of [start, tone, breath, [[time, pitch, loudness], ...], trill (Hz), depth]. */
const V = {
  peacock: { every: [7, 15], loud: 1, call: (k) => { const n = 2 + (Math.random() < 0.5), a = []; for (let i = 0; i < n; i++) a.push([i * 1.35, 'mew', 0.06, [[0, 470 * k, 0], [0.05, 540 * k, 0.5], [0.2, 610 * k, 0.55], [0.3, 830 * k, 0.95], [0.52, 905 * k, 1], [0.78, 800 * k, 0.75], [0.98, 520 * k, 0]]]); return a; } }, // may-AWE, may-AWE
  parrot: { every: [4, 9], loud: 0.5, call: (k) => Array.from({ length: 2 + Math.floor(rnd(0, 3)) }, (_, i) => [i * rnd(0.27, 0.34), 'mew', 0.12, [[0, 1500 * k, 0], [0.025, 1950 * k, 1], [0.1, 1820 * k, 0.8], [0.19, 1350 * k, 0]]]) }, // kee-ak, kee-ak
  swan: { every: [8, 16], loud: 0.6, call: (k) => [[0, 'horn', 0.04, [[0, 340 * k, 0], [0.05, 372 * k, 0.8], [0.22, 368 * k, 0.6], [0.3, 350 * k, 0]]], [0.42, 'horn', 0.04, [[0, 395 * k, 0], [0.05, 430 * k, 1], [0.26, 424 * k, 0.7], [0.36, 400 * k, 0]]]] },
  goose: { every: [6, 12], loud: 0.6, call: (k) => [0, 0.34, 0.8].map((t, i) => [t, 'horn', 0.12, [[0, 420 * k, 0], [0.03, 560 * k, 1], [0.12, 520 * k, 0.8], [0.2, 400 * k, 0]]]) },
  monal: { every: [6, 13], loud: 0.55, call: (k) => [0, 0.95, 1.9].map((t) => [t, 'whistle', 0.05, [[0, 1250 * k, 0], [0.1, 1400 * k, 0.6], [0.38, 2100 * k, 1], [0.55, 2350 * k, 0.8], [0.66, 2150 * k, 0]]]) }, // the rising whistle of the mountains
  snowcock: { every: [8, 15], loud: 0.5, call: (k) => [[0, 'whistle', 0.05, [[0, 900 * k, 0], [0.12, 960 * k, 0.7], [0.6, 1040 * k, 0.8], [0.7, 1020 * k, 0]]], [0.78, 'whistle', 0.05, [[0, 1150 * k, 0], [0.1, 1260 * k, 0.9], [0.5, 1500 * k, 1], [0.62, 1480 * k, 0]]], [1.46, 'whistle', 0.05, [[0, 1650 * k, 0], [0.12, 1850 * k, 1], [0.8, 2050 * k, 0.8], [1, 1900 * k, 0]]]] },
  kingfisher: { every: [6, 13], loud: 0.4, call: (k) => Array.from({ length: 11 }, (_, i) => [i * 0.125, 'whistle', 0.1, [[0, (3100 - i * 70) * k, 0], [0.03, (3350 - i * 80) * k, 1 - i * 0.05], [0.1, (2500 - i * 60) * k, 0]]]) }, // a laugh that runs downhill
  eagle: { every: [9, 17], loud: 0.5, call: (k) => [[0, 'whistle', 0.05, [[0, 1900 * k, 0], [0.08, 2500 * k, 1], [0.5, 2350 * k, 0.8], [0.7, 2100 * k, 0]]], [0.85, 'whistle', 0.05, [[0, 2100 * k, 0], [0.06, 2650 * k, 0.9], [0.22, 2400 * k, 0]]], [1.15, 'whistle', 0.05, [[0, 2100 * k, 0], [0.06, 2600 * k, 0.8], [0.22, 2350 * k, 0]]]] },
  kite: { every: [9, 17], loud: 0.5, call: (k) => [[0, 'mew', 0.08, [[0, 1150 * k, 0], [0.12, 1420 * k, 0.8], [0.4, 1380 * k, 1], [1.3, 1020 * k, 0.6], [1.6, 940 * k, 0]], 9, 35]] }, // the long wavering cry of the brahminy kite, Garuda's bird
  owl: { every: [6, 13], loud: 0.75, call: (k) => [[0, 'coo', 0.05, [[0, 330 * k, 0], [0.08, 372 * k, 0.9], [0.32, 355 * k, 0]]], [0.62, 'coo', 0.05, [[0, 330 * k, 0], [0.07, 366 * k, 0.6], [0.2, 355 * k, 0]]], [0.95, 'coo', 0.05, [[0, 340 * k, 0], [0.12, 380 * k, 1], [0.6, 352 * k, 0.6], [0.85, 330 * k, 0]]]] },
  sparrow: { every: [0.7, 3.2], loud: 0.6, call: (k) => { const n = 1 + Math.floor(rnd(1, 5)), a = []; let t = 0; for (let i = 0; i < n; i++) { const q = k * rnd(0.94, 1.07), two = Math.random() < 0.35; a.push([t, 'whistle', 0.12, two ? [[0, 3300 * q, 0], [0.012, 4300 * q, 1], [0.04, 3500 * q, 0.7], [0.062, 4500 * q, 0.95], [0.105, 3100 * q, 0]] : [[0, 3000 * q, 0], [0.018, 4700 * q, 0.9], [0.05, 4000 * q, 1], [0.095, 2900 * q, 0]], 60, 190]); t += rnd(0.17, 0.4); } return a; } }, // chirrup, cheep, cheep
  pigeon: { every: [4, 9], loud: 0.6, call: (k) => [0, 1.15].flatMap((t) => [[t, 'coo', 0.08, [[0, 270 * k, 0], [0.1, 320 * k, 0.7], [0.4, 300 * k, 0.6], [0.48, 280 * k, 0]], 24, 14], [t + 0.52, 'coo', 0.08, [[0, 290 * k, 0], [0.1, 370 * k, 1], [0.32, 300 * k, 0]]]]) },
  sarus: { every: [9, 17], loud: 0.75, call: (k) => [0, 0.62, 1.24].flatMap((t) => [[t, 'horn', 0.05, [[0, 480 * k, 0], [0.05, 640 * k, 1], [0.38, 615 * k, 0.85], [0.5, 520 * k, 0]], 26, 14], [t + 0.3, 'horn', 0.05, [[0, 760 * k, 0], [0.03, 860 * k, 0.6], [0.18, 800 * k, 0]]]]) }, // he trumpets long, she answers short
  seagull: { every: [5, 11], loud: 0.5, call: (k) => [0, 0.5, 0.92, 1.3].map((t, i) => [t, 'mew', 0.07, [[0, 850 * k, 0], [0.06, 1220 * k, 1 - i * 0.12], [0.24, 1050 * k, 0.8], [0.38, 760 * k, 0]]]) },
  egret: { every: [10, 19], loud: 0.4, call: (k) => [0, 0.55].map((t) => [t, 'croak', 0.25, [[0, 170 * k, 0], [0.04, 215 * k, 1], [0.24, 190 * k, 0.8], [0.34, 160 * k, 0]], 38, 22]) },
  hornbill: { every: [8, 15], loud: 0.7, call: (k) => Array.from({ length: 5 }, (_, i) => [i * 0.52, 'croak', 0.1, [[0, 260 * k, 0], [0.04, 350 * k, 0.7 + i * 0.07], [0.16, 330 * k, 0.9], [0.27, 250 * k, 0]]]) },
};
V.sparrowhen = V.sparrow; V.garuda = V.kite; V.hamsa = V.swan;

/** Every sound as a node graph on any audio context, so that it can also be rendered and measured without loudspeakers. */
export function createInstruments(ac, dest, urls = bellUrls()) {
  const master = ac.createGain(), limit = ac.createDynamicsCompressor(), sr = ac.sampleRate; limit.threshold.value = -10; limit.ratio.value = 5; limit.attack.value = 0.002; master.connect(limit).connect(dest);
  const buffer = (sec, ch, fill) => { const b = ac.createBuffer(ch, Math.floor(sec * sr), sr); for (let c = 0; c < ch; c++) fill(b.getChannelData(c)); return b; }, filter = (type, f, q = 0.7) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const hiss = buffer(2, 1, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  // open air between stone walls and trees: a soft echo that loses its high notes first
  const room = ac.createConvolver(); room.buffer = buffer(2.4, 2, (d) => { let y = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, k = 0.75 * Math.exp(-t * 1.1) + 0.05; y += k * (Math.random() * 2 - 1 - y); d[i] = t < 0.012 ? 0 : y * Math.exp(-t * 2.9); } }); const wet = ac.createGain(); wet.gain.value = 0.55; room.connect(wet).connect(master);
  const out = (gain, pan = 0, echo = 0.2, far = 0) => { const g = ac.createGain(), a = filter('lowpass', 15000 - 11500 * far, 0.3); g.gain.value = gain; g.connect(a); let end = a; if (ac.createStereoPanner) { end = ac.createStereoPanner(); end.pan.value = Math.max(-0.85, Math.min(0.85, pan)); a.connect(end); } end.connect(master); const e = ac.createGain(); e.gain.value = echo * (1 + far); end.connect(e).connect(room); return g; }; // the further away, the duller and the more echo
  const waves = {}, wave = (n) => (waves[n] ||= ac.createPeriodicWave(new Float32Array(TONE[n].length + 1), new Float32Array([0, ...TONE[n]]), { disableNormalization: false }));
  const curve = (param, t, pts, i, floor) => { param.setValueAtTime(Math.max(floor, pts[0][i]), t + pts[0][0]); for (let n = 1; n < pts.length; n++) param.linearRampToValueAtTime(Math.max(floor, pts[n][i]), t + pts[n][0]); };
  /** One syllable from the throat of a bird: a voice that glides, a little breath at the same pitch, and a tremble that no two calls share. */
  function sing(to, t0, [at, tone, breath, pts, trill = 0, depth = 0]) {
    const t = t0 + at, end = pts[pts.length - 1][0], o = ac.createOscillator(), g = ac.createGain(); o.setPeriodicWave(wave(tone)); curve(o.frequency, t, pts, 1, 20); curve(g.gain, t, pts, 2, 0); o.connect(g).connect(to); o.start(t); o.stop(t + end + 0.03);
    const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = trill || rnd(17, 27); lg.gain.value = depth || pts[1][1] * 0.006; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + end + 0.03);
    if (breath) { const s = ac.createBufferSource(), f = filter('bandpass', pts[1][1] * 2, 2.2), b = ac.createGain(); s.buffer = hiss; curve(f.frequency, t, pts.map((p) => [p[0], p[1] * 2]), 1, 40); curve(b.gain, t, pts.map((p) => [p[0], 0, p[2] * breath * 3]), 2, 0); s.connect(f).connect(b).connect(to); s.start(t, rnd(0, 0.8)); s.stop(t + end + 0.03); }
  }
  const now = () => ac.currentTime + 0.03; let fall = null, stroke = 0; const casts = [];
  /** A recording, ready to play, and the moment at which its stroke begins: some decoders put a little silence before it. */
  const load = (i) => (casts[i] ||= fetch(urls[i]).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((a) => new Promise((ok, no) => { ac.decodeAudioData(a, ok, no)?.catch?.(no); })).then((buf) => { const d = buf.getChannelData(0); let k = 0; while (k < d.length && Math.abs(d[k]) < 0.03) k++; return { buf, from: Math.max(0, k / buf.sampleRate - 0.003) }; }).catch(() => { setTimeout(() => { casts[i] = null; }, 15000); return null; })); // without the file there is no bell; it is tried again later
  return {
    master, voices: V,
    /** One stroke on a recorded temple bell. `which`: 0 the deep bell, 1 the bright one, whose two strokes take turns. If its file is still on the way, the stroke is heard as soon as it is there, unless that is too late. */
    bell(gain = 0.2, which = 0, pan = 0, far = 0) {
      const asked = ac.currentTime, n = which ? 1 + (stroke++ % (urls.length > 2 ? urls.length - 1 : 1)) : 0;
      return load(Math.min(n, urls.length - 1)).then((c) => { if (!c || ac.currentTime - asked > 0.5) return false; const s = ac.createBufferSource(); s.buffer = c.buf; s.connect(out(gain * 2.4, pan, 0.3, far)); s.start(now(), c.from); return true; });
    },
    /** Fetches the bells before they are needed. */
    ready: () => Promise.all(urls.map((_, i) => load(i))),
    /** One call. Returns how long it lasts, in seconds. */
    bird(kind, gain = 0.1, pan = 0, far = 0) { const v = V[kind]; if (!v) return 0; const o = out(gain * v.loud, pan, 0.22, far), k = rnd(0.95, 1.05), t = now(); let end = 0; for (const s of v.call(k)) { sing(o, t, s); end = Math.max(end, s[0] + s[3][s[3].length - 1][0]); } return end; },
    /** Falling water: loud 0 to 1, near 0 to 1 (close by one also hears the splashes). `slow`: seconds in which it changes. Built only when a fall is near for the first time. */
    water(loud, pan, near, slow = 1.1) {
      if (!fall) { if (loud < 0.001) return; const g = ac.createGain(), p = ac.createStereoPanner?.(), parts = [];
        // soft noise whose loudness never stands still, its end flowing into its beginning
        const flow = (sec, colour, swell) => buffer(sec, 2, (d) => { const n = d.length, m = Math.floor(sr * 0.8), x = new Float32Array(n + m); let a = 0, b = 0, w = 1, wt = 1; for (let i = 0; i < n + m; i++) { const r = Math.random() * 2 - 1; a += colour * (r - a); b += 0.004 * (a - b); if (i % 700 === 0) wt = 1 - swell * Math.random(); w += 0.0009 * (wt - w); x[i] = (a - b) * w; } for (let i = 0; i < n; i++) { const k = i < m ? i / m : 1; d[i] = i < m ? x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k) : x[i]; } });
        for (const [sec, colour, swell, type, f, q, v] of [[7.3, 0.09, 0.35, 'lowpass', 900, 0.5, 2.1], [5.9, 0.35, 0.6, 'bandpass', 1500, 0.45, 0.55], [4.7, 0.6, 0.9, 'bandpass', 3400, 0.6, 0.2]]) { const s = ac.createBufferSource(), b = filter(type, f, q), e = ac.createGain(); s.buffer = flow(sec, colour, swell); s.loop = true; e.gain.value = v; s.connect(b).connect(e).connect(g); s.start(); parts.push([s, e, v]); }
        g.gain.value = 0; if (p) g.connect(p).connect(master); else g.connect(master); fall = { g, p, parts }; }
      const t = ac.currentTime; fall.g.gain.setTargetAtTime(loud, t, slow); if (fall.p) fall.p.pan.setTargetAtTime(Math.max(-0.7, Math.min(0.7, pan)), t, 0.3); fall.parts[2][1].gain.setTargetAtTime(fall.parts[2][2] * near, t, 0.6); fall.parts[1][1].gain.setTargetAtTime(fall.parts[1][2] * (0.4 + 0.6 * near), t, 0.6);
    },
    dispose() { if (fall) for (const [s] of fall.parts) try { s.stop(); } catch { /* already still */ } master.disconnect(); limit.disconnect(); },
  };
}

/**
 * The listener. `opts.sound`: true or a function = everything, 'bell' = only the bell of a finished level, nothing = silence.
 * update() is told what stands around; what is on the screen is found here. The audio is made at the first touch and sleeps while the world is paused.
 */
export function createSound(ctx) {
  let ac = null, I = null, level = 0, rest = 1.5, idle = 0, held = false, gone = false, fallT = 0, chirp = 2, soon = false, song = null, songAt = 0; const next = new Map(), seen = new Map(), known = new Map();
  const want = () => { let s = ctx.opts.sound; if (typeof s === 'function') try { s = s(); } catch { s = false; } return s === 'bell' ? 1 : s ? 2 : 0; };
  const wake = () => { if (gone || held || !want() || navigator.userActivation && !navigator.userActivation.hasBeenActive) return false; try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); I = createInstruments(ac, ac.destination, ctx.opts.bellSounds?.length ? ctx.opts.bellSounds : undefined); I.ready(); } if (ac.state !== 'running') ac.resume().catch(() => {}); return true; } catch { gone = true; return false; } }; // a phone that refuses sound still gets the picture
  /** iPhone lets later sounds play only after a finger has started audio once, in that same touch. */
  const unlock = () => { if (!wake() || !ac) return; try { const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); } catch { /* the picture still stands */ } };
  const songName = () => ctx.opts.salokyamMusic ?? (SALOKYAM.music ? new URL('../../assets/audio/' + SALOKYAM.music, import.meta.url).href : ''), makeSong = () => { song = new Audio(); song.loop = true; song.preload = 'auto'; song.src = songName(); song.volume = 0; };
  const touch = () => { unlock(); if (soon && !song && want() > 1 && songName()) { makeSong(); song.muted = true; const s = song; s.play().then(() => { s.pause(); s.currentTime = 0; s.muted = false; }).catch(() => { s.muted = false; }); } }; for (const n of ['pointerdown', 'touchstart', 'pointerup', 'touchend', 'keydown']) window.addEventListener(n, touch, { passive: true });
  const side = (x, z) => { const e = ctx.camera.matrixWorld.elements, dx = x - e[12], dz = z - e[14], d = Math.hypot(dx, dz) || 1; return [d, (dx * e[0] + dz * e[2]) / d * 0.8]; };
  /** Is this place in the picture? Returns the distance, or 0 if not. `r`: its size in metres: a part of it is enough. */
  const inView = (x, y, z, r = 0) => { const m = ctx.camera.matrixWorldInverse.elements, p = ctx.camera.projectionMatrix.elements, X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = -(m[2] * x + m[6] * y + m[10] * z + m[14]); return Z > 0.2 && Math.abs(X) - r < Z / p[0] && Math.abs(Y) - r < Z / p[5] ? Math.hypot(X, Y, Z) : 0; };
  /** The person's own music, in Salokyam and nowhere else. */
  function music(on, dt) {
    if (!song) { if (!on || !songName()) return false; makeSong(); } // a touch near the end has already woken it: an iPhone lets music start only after a finger has started it once
    songAt = Math.max(0, Math.min(1, songAt + (on ? dt / 2.5 : -dt / 1.5))); try { song.volume = songAt * songAt * 0.75; } catch { /* iPhone keeps its own volume */ }
    if (on && song.paused && !song.error) song.play().catch(() => {}); else if (!on && !songAt && !song.paused) { song.pause(); song.currentTime = 0; } return on && !song.error;
  }
  return {
    ring(gain) { if (want() && wake()) I.bell(gain, 1); },
    /** The bell of a shrine, rung by somebody standing there. Each shrine keeps its own bell, the deep one or the bright one. */
    far(x, z) { if (want() < 2 || !ac || ac.state !== 'running' || held) return; const [d, p] = side(x, z); if (d < 34) I.bell(0.34 / (1 + d * 0.13), Math.abs(Math.sin(x * 3.7 + z * 1.3)) * 10 % 2 < 1 ? 0 : 1, p, Math.min(1, d / 34)); ctx.bellHeard = (ctx.bellHeard || 0) + 1; },
    /** birds: { kind, x, y, z } of all that are drawn; falls: { x, y, z } of the waterfalls; salokyam: is this the world after level 1000? */
    update(dt, { birds = [], falls = [], salokyam = false, near = false }) {
      soon = near || salokyam;
      const w = want(); if (!w) { if (song && !song.paused) { song.pause(); songAt = 0; } if (ac && ac.state === 'running') { level = Math.max(0, level - dt * 2); I.master.gain.value = level; if (!level) ac.suspend().catch(() => {}); } return; }
      if (!ac || ac.state !== 'running') { if ((idle -= dt) <= 0) { idle = 1; wake(); } return; }
      if (dt <= 0) return; level = Math.min(1, level + dt * 0.7); I.master.gain.value = level; if (w < 2) return; const own = music(salokyam, dt);
      if ((fallT -= dt) <= 0) { fallT = 0.2; let best = 0, at = null; const e = ctx.camera.matrixWorld.elements, ez = e[14] - 8; for (const f of falls) known.set(Math.round(f.x) + ',' + Math.round(f.z), f); // a fall that has been passed is still heard, also after its land has been put away
        for (const [n, f] of known) { const along = Math.abs(f.z - ez), d = Math.hypot(f.x - e[12], f.z - ez); if (along > 60) { known.delete(n); continue; } const u = Math.max(0, Math.min(1, (along - 12) / 24)), k = (1 - u * u * (3 - 2 * u)) / (1 + Math.pow(d / 24, 1.5)); if (k > best) { best = k; at = f; } } // full for a level on both sides, then it dies away until almost three levels off
        I.water(ctx.fallHeard = own ? 0 : best * 0.75, at ? side(at.x, at.z)[1] : 0, Math.min(1, best * 1.3), own ? 0.35 : 1.1); }
      if (!own && (chirp -= dt) <= 0) { chirp = 0.4; let d0 = 24, who = null, more = null; for (const b of birds) if (b.kind.startsWith('sparrow')) { const [d] = side(b.x, b.z), q = d * (0.6 + 0.8 * Math.random()); if (q < d0) { more = who; d0 = q; who = b; } } // not always the nearest; now and then another one answers
        if (who) { const say = (b) => { const [d, p] = side(b.x, b.z); return I.bird('sparrow', 0.2 / (1 + d * 0.07), p, Math.min(1, d / 42)); }; chirp = say(who) + rnd(...I.voices.sparrow.every); if (more && Math.random() < 0.35) say(more); ctx.chirps = (ctx.chirps || 0) + 1; } }
      if (own || (rest -= dt) > 0) return; rest = 0.25; const t = ac.currentTime; seen.clear();
      for (const b of birds) { if (b.kind.startsWith('sparrow')) continue; const d = inView(b.x, b.y + 0.2, b.z); if (d && d < 42 && I.voices[b.kind]) { const o = seen.get(b.kind); if (!o || d < o.d) seen.set(b.kind, { d, b }); } }
      for (const [kind, { d, b }] of seen) { const v = I.voices[kind]; if (!next.has(kind) || next.get(kind) < t - 12) next.set(kind, t + rnd(0.6, 2.2)); if (t < next.get(kind)) continue; const len = I.bird(kind, 0.2 / (1 + d * 0.075), side(b.x, b.z)[1], Math.min(1, d / 42)); next.set(kind, t + len + rnd(...v.every)); rest = len + 0.5; ctx.birdHeard = kind; break; } // one speaks at a time
    },
    /** The world stands still or is out of sight. */
    pause(on) { held = on; if (on) song?.pause(); if (!ac) return; if (on) ac.suspend().catch(() => {}); else if (want()) ac.resume().catch(() => {}); },
    get state() { return ac ? ac.state : 'none'; },
    dispose() { gone = true; for (const n of ['pointerdown', 'touchstart', 'pointerup', 'touchend', 'keydown']) window.removeEventListener(n, touch); if (song) { song.pause(); song.removeAttribute('src'); song = null; } I?.dispose(); ac?.close?.().catch(() => {}); ac = null; },
  };
}
