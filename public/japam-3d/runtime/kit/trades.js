// People at their work and worship along the road: the priest with the aarti lamp and the abhishekam, prasadam put into open hands, those who bathe in the river,
// the garland seller, the potter, the woman who draws a rangoli, the boatman. Every hand goes to the thing it holds (hands.js), so nothing floats beside a hand.
// Each destination says who is there (see buildEpisode, `works`); the same few people play them wherever the traveller is.
import * as THREE from './three.js';
import { Batch, cyl, ball, bbox, lathe, petal, torus } from './batch.js';
import * as T from './temple.js';
import * as N from './nature.js';
import { reach, handAt, easy } from './hands.js';
import { pathX } from './path.js';

const { C } = T, TAU = Math.PI * 2, S = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bump = (x, a, b, c, d) => S(x, a, b) * (1 - S(x, c, d));
const CAST = [['gent', 'priest', '#f4e4bc', '#e8862a'], ['man', 'potter', '#c9b48e', '#a8492a'], ['woman', 'garland', '#1f8a5b', '#e8a03a'], ['woman', 'rangoli', '#c2284a', '#f0b23a'], ['gent', 'give', '#f6ead0', '#d8582a'], ['woman', 'take', '#7a2f8a', '#e0a030'], ['gent', 'bathe', '#f0e6d0', '#e0762a', 0], ['lady', 'bathe', '#d86a2a', '#f0c24a', 1], ['man', 'bathe', '#f4ead6', '#c8322a', 2], ['woman', 'bathe', '#c2284a', '#f0b23a', 3], ['gent', 'abhishek', '#f8ecd0', '#e8862a'], ['man', 'boat', '#e8dcc0', '#b8382a']];
const LOW = new Set(['priest', 'potter', 'garland', 'rangoli', 'abhishek', 'bathe']), SPARE = (q, n) => q === 'low' && n > 1; // what the simplest phones show
export const TRADE_SIZE = (q) => { const o = {}; for (const [k, a, , , n] of CAST) if (q !== 'low' || (LOW.has(a) && !SPARE(q, n))) o[k] = (o[k] || 0) + 1; return o; };
export const TURN = 27, WHEEL = { z: 0.6, y: 0.2 };

const TAU12 = Math.PI / 6, HATY = 0.775;
/** The things that move: each is one drawing for all who use it. */
function things() {
  const make = (fn) => { const b = new Batch(); fn(b); return b; }, brass = C.brass, L = lathe;
  return {
    plate: make((b) => { b.add(L([[0, 0], [0.1, 0.004], [0.125, 0.022], [0.118, 0.022], [0, 0.012]], 16), 'gold', brass, { ao: 0 }); b.add(L([[0, 0], [0.03, 0], [0.018, 0.03], [0.042, 0.055], [0.036, 0.055], [0, 0.04]], 10), 'gold', C.gold, { y: 0.01, ao: 0 }); b.add(cyl(0.011, 0.011, 0.12, 6), 'gold', brass, { z: -0.115, y: 0.012, rx: -Math.PI / 2, ao: 0 }); for (let i = 0; i < 5; i++) b.add(ball(0.016, 6, 4), 'flower', i % 2 ? '#ff9d1c' : '#e8433a', { x: Math.cos(i * 1.25) * 0.085, y: 0.022, z: Math.sin(i * 1.25) * 0.085, ao: 0 }); }),
    handbell: make((b) => { b.add(cyl(0.011, 0.011, 0.13, 6), 'gold', brass, { y: -0.04, ao: 0 }); b.add(ball(0.018, 7, 5), 'gold', C.gold, { y: 0.095, ao: 0 }); b.add(L([[0.05, -0.12], [0.046, -0.105], [0.034, -0.08], [0.028, -0.055], [0, -0.04]], 12), 'gold', C.gold, { ao: 0 }); b.add(ball(0.011, 6, 4), 'gold', brass, { y: -0.118, ao: 0 }); }),
    kalash: make((b) => { b.add(L([[0, 0], [0.05, 0], [0.085, 0.045], [0.09, 0.08], [0.045, 0.125], [0.042, 0.14], [0.06, 0.155], [0.052, 0.155], [0, 0.12]], 14), 'gold', brass, { y: -0.09, ao: 0 }); }),
    stream: make((b) => { b.add(new THREE.CylinderGeometry(0.011, 0.007, 1, 6, 1, true).translate(0, -0.5, 0), 'glow', '#d9d4c8', { ao: 0 }); }),
    clay: make((b) => { b.add(L([[0, 0], [0.085, 0], [0.12, 0.05], [0.135, 0.11], [0.12, 0.17], [0.08, 0.205], [0.075, 0.225], [0.095, 0.245], [0.083, 0.245], [0.062, 0.215], [0.1, 0.16], [0, 0.03]], 16), 'plain', '#a55a34', { ao: 0 }); }),
    wheel: make((b) => { b.add(cyl(0.3, 0.32, 0.075, 20), 'stone', '#8d8078', { ao: 0 }); b.add(cyl(0.12, 0.13, 0.02, 14), 'plain', '#a55a34', { y: 0.074, ao: 0 }); for (let i = 0; i < 3; i++) b.add(ball(0.018, 6, 4), 'plain', '#4a3d38', { x: Math.cos(i * 2.1) * 0.25, y: 0.078, z: Math.sin(i * 2.1) * 0.25, sy: 0.3, ao: 0 }); }),
    string: make((b) => { for (let i = 0; i < 15; i++) b.add(ball(0.027, 7, 5), 'flower', i % 5 === 4 ? '#fff6e4' : i % 5 === 2 ? '#e8433a' : '#ff9d1c', { x: Math.sin(i * 1.9) * 0.006, y: -i * 0.034, z: 0.0, ao: 0 }); }),
    bloom: make((b) => { b.add(ball(0.03, 7, 5), 'flower', '#ff9d1c', { ao: 0 }); }),
    prasad: make((b) => { b.add(ball(0.034, 8, 6), 'plain', '#e2a13c', { ao: 0 }); }),
    boat: make((b) => { N.boat(b, 0, 0, 0, 0, 1.45, '#8a4a26'); b.add(bbox(0.72, 0.07, 0.9, 0.02), 'plain', C.wood, { y: 0.42, z: -1.95 }); T.garland(b, new THREE.Vector3(-0.62, 0.72, 2.1), new THREE.Vector3(0.62, 0.72, 2.1), 0.16, { s: 0.05 }); }),
    /** The wide hat of palm leaf that boatmen of Kerala wear in the rain: twelve ribs, a small point, a band that sits on the head. */
    hat: make((b) => { b.add(L([[0, 0.17], [0.03, 0.15], [0.1, 0.115], [0.22, 0.055], [0.36, -0.015], [0.37, -0.028], [0.35, -0.024], [0.21, 0.04], [0.095, 0.098], [0, 0.13]], 24), 'plain', '#c9a463', { ao: 0 }); for (let i = 0; i < 12; i++) b.add(cyl(0.003, 0.004, 0.375, 5), 'plain', '#7d5a2e', { x: Math.cos(i * TAU12) * 0.362, z: Math.sin(i * TAU12) * 0.362, y: -0.013, ry: -i * TAU12, rz: Math.PI / 2 - 0.455, order: 'YXZ', ao: 0 }); b.add(L([[0.1, 0.0], [0.108, 0.0], [0.108, 0.075], [0.1, 0.075]], 18), 'plain', '#8a6433', { ao: 0 }); }),
    pole: make((b) => { b.add(cyl(0.022, 0.026, 1, 7), 'plain', '#a9824e', { ao: 0 }); }),
  };
}

export function createTrades(ctx, crowd) {
  const SETS = 2, low = ctx.q.name === 'low', cast = CAST.filter(([, a, , , n]) => !low || (LOW.has(a) && !SPARE('low', n))), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), w = new THREE.Vector3(), h1 = new THREE.Vector3(), h2 = new THREE.Vector3(), h3 = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), damp = THREE.MathUtils.damp;
  const sets = Array.from({ length: SETS }, (_, k) => ({ k, ch: null, lamps: [], folk: cast.map(([kind, act, a, b, n = 0]) => ({ act, n, p: crowd.add(kind, { hidden: true, mode: 'work', a, b, hl: easy('work'), hr: easy('work'), fist: [1, 1], lean: 0, mind: { yaw: 0, pitch: 0, act: 0, on: 0 } }) })) }));
  const kit = {}; for (const [k, b] of Object.entries(things())) { if (low && ['boat', 'pole', 'prasad', 'hat'].includes(k)) continue; kit[k] = b.build(ctx.mats, { shadow: false }).children.map((m) => { const im = new THREE.InstancedMesh(m.geometry, m.material, SETS); im.frustumCulled = false; im.count = 0; im.visible = false; im.name = 'trade:' + k; ctx.scene.add(im); return im; }); }
  const show = (k, x, y, z, rx = 0, ry = 0, rz = 0, s = 1, sy = s) => { if (!kit[k]) return; m4.compose(v.set(x, y, z), q4.setFromEuler(e3.set(rx, ry, rz)), sc.set(s, sy, s)); for (const im of kit[k]) im.setMatrixAt(im.count++, m4); };
  /** A point given in the axes of a person: x to their left, z ahead, y above their feet. */
  const at = (p, x, y, z, out) => { const c = Math.cos(p.ry), s = Math.sin(p.ry); return out.set(p.x + x * c + z * s, p.y + y, p.z - x * s + z * c); };
  const left = (p, x, y, z) => { at(p, x, y, z, w); reach(p, 1, p.hl, w.x, w.y, w.z); }, right = (p, x, y, z) => { at(p, x, y, z, w); reach(p, -1, p.hr, w.x, w.y, w.z); };
  const puff = (x, y, z, o) => ctx.bursts.emit(v.set(x, y, z), o);
  const every = (f, dt, gap) => { f.gap = (f.gap || 0) + dt; if (dt && f.gap > gap) { f.gap = 0; return true; } return false; };

  function place(s, ch) {
    ctx.lamps.remove(s.lamps); s.lamps = []; s.ch = ch; const W = ch?.works || [];
    for (const [i, f] of s.folk.entries()) {
      const o = W.find((d) => d.act === f.act && (d.n || 0) === f.n), p = f.p; f.on = o || null; p.hidden = !o; f.gap = 0; f.off = ((ch?.ep.id || 0) * 5.3 + i * 4.1) % 23;
      if (o) { Object.assign(p, { x: o.x, y: o.y, z: o.z, ry: o.ry, mode: ['potter', 'garland', 'rangoli'].includes(f.act) ? 'craft' : 'work', lean: 0 }); f.y = o.y; f.ry = o.ry; p.hl = easy(p.mode); p.hr = easy(p.mode); f.warm = true; if (['potter', 'garland', 'rangoli', 'take', 'boat'].includes(f.act)) crowd.dress(p, ch.ep.style, ch.ep.id * 5 + i * 3); }
      if (o && f.act === 'priest') s.lamps = [ctx.lamps.add(o, { size: 0.24, color: 0xffa63a, kind: 'flame', gain: 0 }), ctx.lamps.add(o, { size: 1.5, color: 0xff9a3c, gain: 0 })];
      crowd.put(p);
    }
  }
  const ACTS = {
    /** Turns the lamp in slow circles before the deity and rings the hand bell; smoke rises from the camphor. Then he bathes the linga, or gives flowers. */
    priest(f, p, o, s, t, dt) {
      const c = (t + f.off) % TURN, lamp = bump(c, 0.4, 1.8, 13, 14.2), pour = bump(c, 15.2, 16.6, 24.2, 25.6), a = -c * 2.1, R = 0.13 * lamp; p.fist = [1, 1]; p.mind.pitch = 0.1 + 0.2 * pour; p.lean = 0.05 + 0.13 * pour;
      const turn = o.linga ? pour : 0; p.ry = f.ry + (o.linga ? Math.atan2(Math.sin(o.lry - f.ry), Math.cos(o.lry - f.ry)) * turn : 0);
      const rest = 1 - Math.max(lamp, pour); right(p, -0.17 * rest - (0.03 + Math.cos(a) * R) * (1 - pour) * (1 - rest) - 0.07 * pour, 0.98 + 0.27 * lamp + Math.sin(a) * R + 0.1 * pour, 0.34 + 0.1 * (1 - rest)); left(p, 0.2 - 0.13 * pour, 1.0 + 0.13 * lamp + 0.08 * pour, 0.33 + 0.09 * pour);
      handAt(p, -1, p.hr, h1); handAt(p, 1, p.hl, h2);
      if (c < 14.8) {
        const rock = Math.sin(t * 13) * 0.4 * bump(c, 1.2, 2.2, 12.6, 13.4), F = p.ry; show('plate', h1.x + Math.sin(F) * 0.17, h1.y + 0.0, h1.z + Math.cos(F) * 0.17, 0, F); show('handbell', h2.x, h2.y, h2.z, rock, F, 0.15 + rock * 0.4);
        const x = h1.x + Math.sin(F) * 0.17, z = h1.z + Math.cos(F) * 0.17, k = S(c, 0.2, 1) * (1 - S(c, 13.9, 14.7)); ctx.lamps.set(s.lamps[0], { x, y: h1.y + 0.16, z, gain: 1.5 * k }); ctx.lamps.set(s.lamps[1], { x, y: h1.y + 0.18, z, gain: 0.55 * k });
        if (k > 0.5 && every(f, dt, low ? 0.34 : 0.17)) puff(x, h1.y + 0.27, z, { count: 1, up: 0.42, spread: 0.05, size: 0.15, life: 2.6, grav: -0.05, drag: 0.35, kind: 1, area: 0.012, colors: [0x8f8880, 0x9c958c, 0x857e78] });
      } else {
        ctx.lamps.set(s.lamps[0], { gain: 0 }); ctx.lamps.set(s.lamps[1], { gain: 0 });
        if (o.linga) { const tip = 1.25 * bump(c, 17, 18.2, 23, 24), F = p.ry, x = (h1.x + h2.x) / 2, y = (h1.y + h2.y) / 2, z = (h1.z + h2.z) / 2; show('kalash', x, y, z, tip, F); const lx = x + Math.sin(F) * 0.115, ly = y + 0.01, lz = z + Math.cos(F) * 0.115, len = ly - o.linga.y; if (tip > 1.05 && len > 0.05) { show('stream', lx, ly, lz, 0, 0, 0, 1 + 0.12 * Math.sin(t * 31), len); if (every(f, dt, 0.12)) puff(lx, o.linga.y, lz, { count: 2, up: 0.35, spread: 0.18, size: 0.035, life: 0.5, grav: 3, area: 0.02, colors: [0xffffff, 0xf4efe2] }); } }
        else if (pour > 0.5) { p.fist = [0, 0]; if (every(f, dt, 0.55)) puff((h1.x + h2.x) / 2, h1.y + 0.03, (h1.z + h2.z) / 2, { count: 2, up: 0.45, spread: 0.3, size: 0.07, life: 1.3, area: 0.04, colors: [0xff9d1c, 0xff5f7e, 0xfff0d0] }); }
      }
    },
    /** Bathes the linga under the open sky: lifts the vessel, lets the milk run over the stone for a long while, sets it down and lifts it again. */
    abhishek(f, p, o, s, t, dt) {
      const c = (t + f.off) % 15, up = bump(c, 0.2, 1.8, 12.6, 14.2), tip = 1.25 * bump(c, 1.8, 2.8, 11.8, 12.6), F = p.ry; p.fist = [1, 1]; p.lean = 0.04 + 0.1 * up; p.mind.pitch = 0.12 + 0.14 * up; right(p, -0.09, 0.95 + 0.33 * up, 0.3 + 0.17 * up); left(p, 0.09, 0.95 + 0.33 * up, 0.3 + 0.17 * up); handAt(p, -1, p.hr, h1); handAt(p, 1, p.hl, h2);
      const x = (h1.x + h2.x) / 2, y = (h1.y + h2.y) / 2, z = (h1.z + h2.z) / 2; show('kalash', x, y, z, tip, F, 0, 1.25); const lx = o.linga.x, lz = o.linga.z, sx = x + Math.sin(F) * 0.14, sz = z + Math.cos(F) * 0.14, len = y - o.linga.y;
      if (tip > 1.05 && len > 0.05) { const go = Math.hypot(lx - sx, lz - sz); show('stream', sx, y, sz, 0, F, 0, 2.1 + 0.25 * Math.sin(t * 31), len + 0.02); void go; if (every(f, dt, 0.06)) puff(sx, o.linga.y, sz, { count: 3, up: 0.5, spread: 0.3, size: 0.05, life: 0.6, grav: 3.4, area: 0.05, colors: [0xffffff, 0xf4efe2] }); }
    },
    /** The wheel turns, the clay rises between the hands into a pot, is pressed down and begun again. */
    potter(f, p, o, s, t) {
      const c = ((t + f.off) % 34) / 34, k = S(c, 0.06, 0.72) * (1 - S(c, 0.93, 1)), high = 0.35 + 0.8 * k, wide = 1.12 - 0.3 * Math.sin(k * Math.PI) + 0.05 * k, y = WHEEL.y + 0.075; p.lean = 0.3 + 0.015 * Math.sin(t * 0.9); p.mind.pitch = 0.32; p.fist = [0, 0];
      at(p, 0, y, WHEEL.z, w); show('wheel', w.x, w.y - 0.075, w.z, 0, t * 7.5); show('clay', w.x, w.y + 0.018, w.z, 0, t * 7.5, 0, wide, high);
      const hy = y + 0.05 + 0.2 * high * (0.55 + 0.45 * Math.sin(t * 0.8)), r = 0.15 * wide + 0.02; left(p, r, hy, WHEEL.z - 0.05); right(p, -r, hy, WHEEL.z - 0.05);
    },
    /** Takes a flower from the basket, ties it to the string, and takes the next. */
    garland(f, p, o, s, t) {
      const c = ((t + f.off) % 3.6) / 3.6, go = S(c, 0.02, 0.26), back = S(c, 0.4, 0.68), d = go - back, tie = bump(c, 0.7, 0.76, 0.92, 1); p.lean = 0.14 + 0.1 * d; p.mind.pitch = 0.3; p.mind.yaw = -0.18 * d; p.fist = [1, 1];
      left(p, 0.09, 0.47 + 0.012 * Math.sin(t * 1.3), 0.36); right(p, 0.0 - 0.32 * d + 0.012 * Math.sin(t * 9) * tie, 0.47 - 0.17 * d + 0.1 * Math.sin(Math.PI * d) + 0.01 * Math.cos(t * 9) * tie, 0.37 + 0.13 * d);
      handAt(p, 1, p.hl, h2); show('string', h2.x, h2.y - 0.02, h2.z, 0.0, p.ry, 0, 1, 0.62); if (c > 0.27 && c < 0.95) { handAt(p, -1, p.hr, h1); show('bloom', h1.x, h1.y - 0.035, h1.z); }
    },
    /** Lets coloured powder run from her fingers along the near edge of the pattern. */
    rangoli(f, p, o, s, t, dt) {
      const c = (t + f.off) % 12, fetch = bump(c, 9.2, 10.2, 10.9, 11.9), a = Math.sin((c / 9.2) * TAU * 1.5) * (1 - fetch); p.lean = 0.42 - 0.14 * fetch; p.mind.pitch = 0.34; p.mind.yaw = -0.5 * (1 - fetch); p.fist = [0, 1];
      left(p, 0.24, 0.3, 0.3); right(p, -0.47 + 0.1 * fetch, 0.13 + 0.06 * fetch, 0.2 + 0.13 * a + 0.24 * fetch); handAt(p, -1, p.hr, h1);
      if (fetch < 0.05 && every(f, dt, 0.07)) puff(h1.x, h1.y - 0.05, h1.z, { count: 1, up: -0.1, spread: 0.02, size: 0.022, life: 0.24, grav: 2.4, drag: 0.4, area: 0.006, colors: [[0xffffff, 0xf7b32a, 0xe0356a][Math.floor((t + f.off) / 12) % 3]] });
    },
    /** Prasadam goes from the pot into two open hands; whoever takes it bows the head and eats. */
    give(f, p, o, s, t) { const c = (t + s.k * 5) % 15, dip = bump(c, 0.5, 1.6, 2.2, 3.2), hand = bump(c, 3, 4.4, 5.4, 6.8); p.fist = [0, 1]; p.lean = 0.04 + 0.08 * dip + 0.06 * hand; p.mind.yaw = -0.55 * dip; p.mind.pitch = 0.14 + 0.12 * dip; left(p, 0.17, 0.92, 0.24); right(p, -0.16 - 0.2 * dip + 0.13 * hand, 0.98 - 0.03 * dip + 0.18 * hand, 0.3 + 0.07 * dip + 0.16 * hand); s.gift ||= new THREE.Vector3(); if (c > 1.9 && c < 5) { handAt(p, -1, p.hr, h1); show('prasad', h1.x, h1.y - 0.035, h1.z); } },
    take(f, p, o, s, t) { const c = (t + s.k * 5) % 15, out = bump(c, 2.4, 3.8, 5.6, 6.8), eat = bump(c, 7.2, 8.3, 9.6, 10.8); p.fist = [0, 0]; p.lean = 0.03 + 0.06 * out; p.mind.pitch = 0.12 + 0.18 * out + 0.12 * eat; left(p, 0.055 + 0.08 * (1 - out) * (1 - eat), 0.98 + 0.05 * out + 0.36 * eat, 0.27 + 0.12 * out - 0.05 * eat); right(p, -0.055 - 0.08 * (1 - out) * (1 - eat), 0.98 + 0.05 * out + 0.38 * eat, 0.27 + 0.12 * out - 0.05 * eat); if (c > 5 && c < 8.5) { handAt(p, -1, p.hr, h1); handAt(p, 1, p.hl, h2); show('prasad', (h1.x + h2.x) / 2, (h1.y + h2.y) / 2 + 0.035, (h1.z + h2.z) / 2); } },
    /** Lifts water in both hands and lets it run back towards the sun, then goes under to the shoulders. */
    bathe(f, p, o, s, t, dt) {
      const c = (t + f.off) % 21, lift = bump(c, 1.6, 3.4, 7.6, 8.8), scoop = bump(c, 0.4, 1.2, 1.6, 2.6), dip = bump(c, 11.2, 12.4, 13, 14.3), wipe = bump(c, 14.6, 15.6, 17.4, 18.6); p.y = f.y - 0.5 * dip; p.fist = [0, 0]; p.lean = 0.04 + 0.12 * scoop; p.mind.pitch = -0.14 * lift + 0.16 * scoop;
      const y = 1.0 - 0.14 * scoop + 0.48 * lift + 0.5 * wipe, z = 0.34 + 0.08 * lift - 0.13 * wipe, x = 0.15 - 0.1 * Math.max(lift, scoop, wipe * 0.9); left(p, x, y, z); right(p, -x, y, z); handAt(p, -1, p.hr, h1); handAt(p, 1, p.hl, h2);
      if (c > 3.4 && c < 6.6 && every(f, dt, 0.05)) puff((h1.x + h2.x) / 2 + Math.sin(p.ry) * 0.05, h1.y - 0.04, (h1.z + h2.z) / 2 + Math.cos(p.ry) * 0.05, { count: 2, up: 0.05, spread: 0.06, size: 0.035, life: 0.6, grav: 5, area: 0.03, colors: [0xffffff, 0xdff0f6, 0xffe9c0] });
      if (c > 12.3 && c < 14 && every(f, dt, 0.09)) puff(p.x, o.water + 0.04, p.z, { count: 3, up: 0.9, spread: 0.7, size: 0.05, life: 0.55, grav: 5, area: 0.26, areaY: 0.01, colors: [0xffffff, 0xd8ecf4] });
    },
    /** Stands at the stern and pushes the boat along with a long pole; the boat follows a wide loop on open water. */
    boat(f, p, o, s, t, dt) {
      const L = o.a * 4 + Math.PI * 2 * o.b, dist = (t * 0.62 + f.off * 3) % L, way = (d, out) => { d = ((d % L) + L) % L; const st = o.a * 2, arc = Math.PI * o.b; let x, z; if (d < st) { x = o.b; z = o.a - d; } else if (d < st + arc) { const a = (d - st) / o.b; x = Math.cos(a) * o.b; z = -o.a - Math.sin(a) * o.b; } else if (d < st * 2 + arc) { x = -o.b; z = -o.a + (d - st - arc); } else { const a = (d - st * 2 - arc) / o.b; x = -Math.cos(a) * o.b; z = o.a + Math.sin(a) * o.b; } return out.set(o.cx + x + pathX(o.cz + z) - pathX(o.cz), 0, o.cz + z); };
      way(dist + 1.6, h1); way(dist - 1.6, h2); const ry = Math.atan2(h1.x - h2.x, h1.z - h2.z), bx = (h1.x + h2.x) / 2, bz = (h1.z + h2.z) / 2, roll = 0.02 * Math.sin(t * 0.9), by = o.water - 0.1 + 0.015 * Math.sin(t * 1.2); show('boat', bx, by, bz, 0, ry, roll);
      const deck = -1.95, sx = Math.sin(ry), sz = Math.cos(ry); p.x = bx + sx * deck; p.z = bz + sz * deck; p.y = by + 0.495; p.ry = ry; p.fist = [1, 1];
      // the pole stands on the river bed while the boat goes on; then it is lifted and set down ahead
      const c = ((t + f.off) % 5) / 5, push = c < 0.7 ? c / 0.7 : 1 - S(c, 0.7, 1), foot = 0.75 - 1.9 * push, lift = c > 0.7 ? Math.sin(((c - 0.7) / 0.3) * Math.PI) * 0.7 : 0; p.lean = 0.05 + 0.16 * push; p.mind.pitch = 0.06; p.mind.yaw = -0.15;
      at(p, -0.62, -1.7 + lift, foot, h1); at(p, -0.33 + 0.02 * push, 1.35 + lift * 0.35, 0.36 - 0.1 * push, h2); w.copy(h2).sub(h1).normalize(); const ax = w.x, ay = w.y, az = w.z, hx = h2.x, hy = h2.y, hz = h2.z; reach(p, -1, p.hr, hx, hy, hz); reach(p, 1, p.hl, hx - ax * 0.42, hy - ay * 0.42, hz - az * 0.42);
      if (s.ch.wet) { const l = p.lean + 0.5 * p.mind.pitch, k = p.s; at(p, 0, (0.9 + HATY * Math.cos(l)) * k, (HATY * Math.sin(l) - 0.06) * k, h3); show('hat', h3.x, h3.y, h3.z, l, p.ry, 0, 0.74 * k, k); }
      if (kit.pole) { m4.compose(h1, q4.setFromUnitVectors(up, w.set(ax, ay, az)), sc.set(1, 4, 1)); for (const im of kit.pole) im.setMatrixAt(im.count++, m4); }
    },
  };
  return {
    update(chunks, view, dt, t) {
      const near = [...chunks.values()].filter((c) => c.works?.length).sort((a, b) => Math.abs((a.ep.id - 0.5) * 10 - view) - Math.abs((b.ep.id - 0.5) * 10 - view)).slice(0, SETS);
      for (const s of sets) if (s.ch && !near.includes(s.ch)) place(s, null); for (const c of near) if (!sets.some((s) => s.ch === c)) place(sets.find((s) => !s.ch), c);
      for (const l of Object.values(kit)) for (const im of l) im.count = 0;
      const eye = ctx.camera.position; for (const s of sets) if (s.ch) for (const f of s.folk) if (f.on) {
        const p = f.p; if (!f.warm && (p.z - eye.z > 6 || eye.z - p.z > 62)) continue; ACTS[f.act](f, p, f.on, s, t, dt); if (f.warm) { f.warm = false; for (let i = 0; i < 4; i++) ACTS[f.act](f, p, f.on, s, t, 0); for (const l of Object.values(kit)) for (const im of l) if (im.count > SETS) im.count = SETS; } crowd.put(p);
      }
      for (const l of Object.values(kit)) for (const im of l) { im.visible = im.count > 0; if (im.count) im.instanceMatrix.needsUpdate = true; }
    },
    sets, dispose() { for (const s of sets) ctx.lamps.remove(s.lamps); for (const l of Object.values(kit)) for (const im of l) { im.geometry.dispose(); im.dispose(); im.removeFromParent(); } },
  };
}

/* ---- what stays in its place around them, built into the land */
export function gardenOfPots(b) { // the potter's yard: finished pots in a row, a heap of clay, a bowl of water
  const pot = (x, z, s, c) => b.add(lathe([[0, 0], [0.085, 0], [0.135, 0.09], [0.12, 0.17], [0.08, 0.205], [0.075, 0.225], [0.095, 0.245], [0.083, 0.245], [0, 0.2]], 12), 'plain', c, { x, z, s }); for (let i = 0; i < 7; i++) pot(0.95 + (i % 2) * 0.3, -0.75 + i * 0.24, 0.95 + (i % 3) * 0.2, i % 3 ? '#b4623a' : '#9c4f2e');
  b.add(ball(0.2, 8, 6), 'plain', '#8a4a2e', { x: -0.85, y: 0.05, z: 0.35, sy: 0.7 }); b.add(lathe([[0, 0], [0.1, 0], [0.15, 0.09], [0.135, 0.09], [0, 0.04]], 12), 'plain', '#7a4228', { x: -0.62, z: 0.72 }); b.add(cyl(0.05, 0.07, WHEEL.y, 8), 'plain', C.wood, { z: WHEEL.z, ao: 0 });
}
export function flowerStall(b) { // basket before her, a rack with finished garlands behind
  b.add(bbox(1.7, 0.03, 1.5, 0.01), 'plain', '#b8863e', { z: 0.15, ao: 0 }); b.add(lathe([[0, 0], [0.17, 0], [0.24, 0.13], [0.22, 0.13], [0, 0.08]], 14), 'cloth', '#c0924e', { x: -0.33, z: 0.6, y: 0.03 }); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.05 * Math.sqrt(i); b.add(ball(0.036, 6, 4), 'flower', ['#ff9d1c', '#ffd75a', '#e8433a', '#fff6e4'][i % 4], { x: -0.33 + Math.cos(a) * r, y: 0.165 + 0.02 * (1 - i / 16), z: 0.6 + Math.sin(a) * r, ao: 0 }); }
  b.add(lathe([[0, 0], [0.16, 0], [0.22, 0.12], [0.2, 0.12], [0, 0.08]], 14), 'cloth', '#a87c40', { x: 0.62, z: 0.5, y: 0.03 }); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.05 * Math.sqrt(i); b.add(ball(0.036, 6, 4), 'flower', i % 3 ? '#fff4e6' : '#f7a8c4', { x: 0.62 + Math.cos(a) * r, y: 0.15, z: 0.5 + Math.sin(a) * r, ao: 0 }); }
  for (const e of [-1, 1]) b.add(cyl(0.028, 0.035, 1.75, 7), 'plain', C.wood, { x: e * 0.8, z: -0.78 }); b.add(cyl(0.022, 0.022, 1.6, 6), 'plain', C.wood, { x: 0.8, y: 1.66, z: -0.78, rz: Math.PI / 2, ao: 0 });
  for (let k = 0; k < 6; k++) { const x = -0.64 + k * 0.256, c = [['#ff9d1c', '#e8433a'], ['#fff6e4', '#5f9f3c'], ['#ffd75a', '#ff9d1c']][k % 3]; for (const e of [-1, 1]) for (let i = 0; i < 12; i++) { const u = i / 11; b.add(ball(0.03, 6, 4), 'flower', c[i % 4 === 3 ? 1 : 0], { x: x + e * 0.055 * Math.sin(Math.PI * Math.min(1, u * 1.08)), y: 1.66 - u * (0.8 + (k % 2) * 0.12), z: -0.78 + 0.03, ao: 0 }); } }
}
export function rangoliYard(b) { // a level slab with the pattern, its near edge beside her right hand, and bowls of colour
  const X = -1.12, Z = 0.2; b.add(bbox(1.75, 0.05, 1.75, 0.02), 'stone', '#8f6a50', { x: X, z: Z, y: -0.012 }); const ring = (n, r, len, wd, c, o = 0) => { for (let i = 0; i < n; i++) { const a = ((i + o) / n) * TAU; b.add(petal(wd, len, 0.02), 'flower', c, { x: X + Math.cos(a) * r, y: 0.046, z: Z + Math.sin(a) * r, ry: -a - Math.PI / 2, ao: 0 }); } };
  ring(16, 0.42, 0.24, 0.17, '#fff6ea'); ring(16, 0.4, 0.17, 0.12, '#e0356a', 0.5); ring(8, 0.17, 0.25, 0.2, '#f7a32a'); ring(8, 0.13, 0.17, 0.13, '#2f8f6a', 0.5); b.add(cyl(0.09, 0.09, 0.012, 16), 'flower', '#fff6ea', { x: X, z: Z, y: 0.045, ao: 0 }); for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU; b.add(cyl(0.02, 0.02, 0.008, 7), 'flower', i % 2 ? '#fff6ea' : '#f7a32a', { x: X + Math.cos(a) * 0.72, y: 0.042, z: Z + Math.sin(a) * 0.72, ao: 0 }); }
  for (const [i, c] of ['#fff6ea', '#f7a32a', '#e0356a', '#2f8f6a'].entries()) { b.add(lathe([[0, 0], [0.05, 0], [0.075, 0.045], [0.066, 0.045], [0, 0.03]], 10), 'gold', C.brass, { x: -0.02 + i * 0.17 - 0.3, z: 0.74, ao: 0 }); b.add(ball(0.058, 8, 5), 'plain', c, { x: -0.32 + i * 0.17, y: 0.034, z: 0.74, sy: 0.4, ao: 0 }); }
}
export function prasadTable(b) { b.add(bbox(0.62, 0.05, 0.42, 0.015), 'plain', C.wood, { y: 0.68 }); for (const e of [-1, 1]) for (const f of [-1, 1]) b.add(cyl(0.022, 0.026, 0.68, 6), 'plain', C.wood, { x: e * 0.26, z: f * 0.16 }); b.add(bbox(0.64, 0.012, 0.44, 0.005), 'cloth', '#c8322a', { y: 0.73, ao: 0 }); b.add(lathe([[0, 0], [0.11, 0], [0.16, 0.08], [0.14, 0.17], [0.155, 0.185], [0.14, 0.185], [0, 0.12]], 14), 'gold', C.brass, { x: -0.02, y: 0.742 }); for (let i = 0; i < 9; i++) b.add(ball(0.034, 7, 5), 'plain', '#e2a13c', { x: -0.02 + Math.cos(i * 2.4) * 0.03 * Math.sqrt(i), y: 0.9, z: Math.sin(i * 2.4) * 0.03 * Math.sqrt(i), ao: 0 }); for (let i = 0; i < 4; i++) b.add(lathe([[0, 0], [0.035, 0], [0.06, 0.03], [0.055, 0.03], [0, 0.01]], 8), 'plain', '#6a7f3a', { x: 0.21, y: 0.742 + i * 0.012, z: -0.05, ao: 0 }); }
