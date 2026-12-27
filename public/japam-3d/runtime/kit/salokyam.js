// Salokyam, the place behind the last gate, and the end of the story: pilgrims climb into the Divya Vimana that two great white
// swans carry, others already leave in vimanas of their own, it rises after them, and APAVARGA appears in the sky. Whoever plays only watches.
// Everything of the ending is worked out in the frame of the vimana: +z is the way it will fly, the road comes from -z, 0 is the level of the road.
import * as THREE from './three.js';
import { Batch, lathe, cyl, disc, ball, torus, lump, rng, setIn } from './batch.js';
import { Form } from './form.js';
import * as T from './temple.js';
import * as F from './flora.js';
import { Crowd } from './people.js';
import { createWater, PALETTES } from './atmosphere.js';
import { createClouds } from './clouds.js';
import { createApavarga } from './apavarga.js';
import { puff, island } from './biomes.js';
import { pathX, pathY } from './path.js';
import { SALOKYAM } from '../destinations.js';

const { C } = T, PI = Math.PI, TAU = PI * 2, V = THREE.Vector3, S = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const Z0 = -13000, SHORE = -13027, LAKE = 8.2, IN = 9.2; // where the land begins, where road and shore meet, the lake, from the shore to its middle
const WATER = -0.3, DECK = 0.42, HA = 1.52, HB = 2.5, RAMP = [-5.1, -2.42]; // the vimana: height of its floor, half width, half length; the ramp that leads up to it
const YAW = Math.atan2(pathX(SHORE - 1) - pathX(SHORE + 1), -2), SN = Math.sin(YAW), CS = Math.cos(YAW), PX = pathX(SHORE) + SN * IN, PZ = SHORE + CS * IN, PY = pathY(SHORE) + 0.075;
/** From the frame of the vimana into the world. */
const world = (x, y, z, out) => out.set(PX + CS * x + SN * z, PY + y, PZ - SN * x + CS * z);
/** The camera of the levels path stands here when the view has come to rest in Salokyam: a place on the road, counted in levels. */
export const REST = 1001.7;

/** Outline of the hull: a rounded rectangle, `d` metres inside its widest line. */
const edge = (a, d) => { const c = Math.cos(a), s = Math.sin(a), e = 2 / 3.4; return [Math.sign(c) * Math.pow(Math.abs(c), e) * (HA - d), Math.sign(s) * Math.pow(Math.abs(s), e) * (HB - d)]; };
/** Skin over such outlines. rows: [[how far inside, height, colour], ...] from below to above. */
function shell(rows, seg, wave) {
  const f = new Form(), P = [], I = [], col = []; rows.forEach(([d, y, c], j) => { for (let i = 0; i < seg; i++) { const a = (i / seg) * TAU, [x, z] = edge(a, d); P.push(new V(x, y + (wave ? wave(a, j) : 0), z)); col.push(c); if (j) { const k = (i + 1) % seg, p = (j - 1) * seg, q = j * seg; I.push(p + i, q + i, p + k, p + k, q + i, q + k); } } });
  f.mesh(P, I, col); return f.build({ rig: false, shade: 0.12 });
}
/** One petal of the great lotus: broad, hollow, with a fine keel and a blushing tip. */
const petalOf = (w, l, curl, c, tip, fine = 1) => { const f = new Form(); f.blade({ w, l, curl, cup: 0.5, rows: Math.round(8 * fine), cols: Math.round(6 * fine), color: c, tip, shape: (t) => Math.pow(Math.sin(PI * Math.pow(Math.min(1, t * 0.94 + 0.06), 0.72)), 0.75) }); return f.build({ rig: false, shade: 0.05 }); };

/** The Divya Vimana: a golden boat in a lotus, open to the way it came, under a white and golden roof. */
function vimana(b, low) {
  const G = C.gold, B = C.brass, W = '#fff6e8', R = '#b8283c', seg = low ? 36 : 64, keep = { uv: 'keep', ao: 0 };
  b.add(shell([[1.1, -0.62, G], [0.75, -0.55, G], [0.36, -0.36, G], [0.14, -0.12, G], [0.06, 0.06, G]], seg), 'gold', '#fff', { ao: 0 });
  b.add(shell([[0.06, 0.06, R], [0.05, 0.2, R]], seg), 'plain', '#fff', { ao: 0 });
  b.add(shell([[0.05, 0.2, G], [-0.02, 0.24, G], [-0.03, 0.3, G], [0.02, 0.34, G], [0.03, 0.38, G], [-0.01, 0.41, G], [0.02, DECK + 0.012, G], [0.12, DECK + 0.012, G], [0.13, DECK, G]], seg), 'gold', '#fff', { ao: 0 });
  { const f = new Form(), P = [new V(0, DECK, 0)], I = []; for (let i = 0; i < seg; i++) { const [x, z] = edge((i / seg) * TAU, 0.12); P.push(new V(x, DECK, z)); I.push(0, 1 + ((i + 1) % seg), 1 + i); } f.mesh(P, I, '#fff'); b.add(f.build({ rig: false, shade: 0 }), 'stone', '#fbeedd', { ao: 0 }); }
  for (let i = 0; i < 22; i++) { const [x, z] = edge((i / 22) * TAU, 0.052); b.add(ball(0.035, 8, 6), 'gold', G, { x, y: 0.13, z, ao: 0 }); }
  // two rows of petals hold the hull, white and rose, each one leaning on the next
  const p1 = petalOf(0.62, 0.72, 0.34, '#fff4f2', '#f29ab8', low ? 0.6 : 1), p2 = petalOf(0.6, 0.56, 0.3, '#fffaf4', '#f7b9cc', low ? 0.6 : 1), n1 = 22;
  for (let k = 0; k < 2; k++) for (let i = 0; i < n1; i++) { const a = ((i + k * 0.5) / n1) * TAU, [x, z] = edge(a, k ? 0.16 : 0.34), [x1, z1] = edge(a + 0.02, 0.2), [x0, z0] = edge(a - 0.02, 0.2), nx = z1 - z0, nz = -(x1 - x0); b.add(k ? p2 : p1, 'flower', '#fff', { x, y: k ? -0.1 : -0.36, z, ry: Math.atan2(nx, nz), rx: k ? -0.62 : -0.32, ...keep }); }
  // the rail: slender balusters under a round bar, left open at the back where one steps in
  const gap = (x, z) => z < -HB + 0.55 && Math.abs(x) < 0.82, bar = []; for (let i = 0; i <= 120; i++) { const a = -PI / 2 + (i / 120) * TAU, [x, z] = edge(a, 0.1); if (!gap(x, z)) bar.push([x, z]); }
  { const f = new Form(low ? 0.7 : 1), pts = bar.filter((_, i) => i % 3 === 0 || i === bar.length - 1); f.loft(pts.map(([x, z]) => [x, DECK + 0.4, z, 0.032, 0.026]), { seg: 8, sub: 1, color: G }); b.add(f.build({ rig: false, shade: 0 }), 'gold', '#fff', { ao: 0 }); }
  const post = lathe([[0.035, 0], [0.035, 0.03], [0.016, 0.06], [0.03, 0.16], [0.034, 0.21], [0.014, 0.29], [0.014, 0.34], [0.03, 0.38]], low ? 6 : 9); let last = null;
  bar.forEach(([x, z], i) => { if (last && Math.hypot(x - last[0], z - last[1]) < 0.235 && i < bar.length - 1) return; last = [x, z]; b.add(post, 'gold', B, { x, y: DECK, z, ao: 0.1 }); });
  for (const q of [bar[0], bar[bar.length - 1]]) { b.add(cyl(0.05, 0.06, 0.52, 10), 'gold', G, { x: q[0], y: DECK, z: q[1] }); T.lotus(b, q[0], DECK + 0.52, q[1], 0.26, '#fff0f2'); }
  // seats: a small lotus for each, and a larger one in front
  for (const [x, z, , big] of SEATS) { const s = big ? 1.22 : 1; b.add(lathe([[0, 0], [0.4, 0], [0.43, 0.02], [0.4, 0.05], [0, 0.055]], 22), 'cloth', big ? '#c8283c' : '#d8742e', { x, y: DECK, z, sx: s, sz: s, ao: 0 }); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; b.add(petalOf(0.2, 0.17, 0.25, '#fff4f0', '#f4a8c0', 0.5), 'flower', '#fff', { x: x + Math.sin(a) * 0.38 * s, y: DECK + 0.012, z: z + Math.cos(a) * 0.38 * s, ry: a, rx: -0.28, s, ...keep }); } }
  // four columns and the roof
  const top = DECK + 2.12; for (const x of [-1, 1]) for (const z of [-1.72, 1.86]) { b.add(lathe([[0.1, 0], [0.1, 0.05], [0.06, 0.1], [0.085, 0.2], [0.045, 0.3], [0.036, 0.6], [0.05, 0.68], [0.036, 0.76], [0.034, 1.7], [0.055, 1.76], [0.04, 1.84], [0.085, 1.98], [0.12, 2.06], [0.12, 2.12]], low ? 8 : 14), 'gold', G, { x: x * 1.24, y: DECK, z, ao: 0.1 }); }
  b.add(shell([[0.34, top + 0.02, R], [0.02, top, R]], seg), 'plain', '#fff', { ao: 0 }); { const f = new Form(), P = [new V(0, top + 0.03, 0)], I = []; for (let i = 0; i < seg; i++) { const [x, z] = edge((i / seg) * TAU, 0.02); P.push(new V(x, top, z)); I.push(0, 1 + i, 1 + ((i + 1) % seg)); } f.mesh(P, I, '#fff'); b.add(f.build({ rig: false, shade: 0 }), 'plain', '#d8566a', { ao: 0 }); }
  const lift = (a, j) => 0.085 * Math.pow(Math.abs(Math.sin(a * 2)), 6) * (j < 4 ? 1 : 0.4); // corners that curl up a little
  b.add(shell([[0.02, top, G], [-0.1, top + 0.02, G], [-0.12, top + 0.08, G], [-0.04, top + 0.12, G]], seg, lift), 'gold', '#fff', { ao: 0 });
  b.add(shell([[-0.04, top + 0.12, W], [0.14, top + 0.24, W], [0.4, top + 0.36, W], [0.62, top + 0.56, W], [0.7, top + 0.68, W]], seg, lift), 'plain', '#fff', { ao: 0 });
  b.add(shell([[0.7, top + 0.68, G], [0.62, top + 0.7, G], [0.62, top + 0.76, G], [0.74, top + 0.8, G]], seg), 'gold', '#fff', { ao: 0 });
  // the dome: sixteen white ribs with golden lines between them
  const prof = [[0.8, 0], [0.96, 0.12], [1.0, 0.28], [0.9, 0.5], [0.66, 0.72], [0.4, 0.88], [0.22, 1.0], [0.16, 1.1]], rib = low ? 32 : 80; { const f = new Form(), P = [], I = [], col = []; prof.forEach(([r, y], j) => { for (let i = 0; i < rib; i++) { const a = (i / rib) * TAU, k = 0.9 + 0.1 * Math.abs(Math.sin(a * 8)); P.push(new V(Math.cos(a) * r * k * 0.74, top + 0.78 + y, Math.sin(a) * r * k * 1.3)); col.push(Math.abs(Math.sin(a * 8)) < 0.22 ? '#e2a83a' : W); if (j) { const n = (i + 1) % rib, p = (j - 1) * rib, q = j * rib; I.push(p + i, q + i, p + n, p + n, q + i, q + n); } } }); f.mesh(P, I, col); b.add(f.build({ rig: false, shade: 0.1 }), 'plain', '#fff', { ao: 0 }); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; b.add(petalOf(0.3, 0.34, 0.3, '#fff2ee', '#f4a0b8', 0.6), 'flower', '#fff', { x: Math.cos(a) * 0.5, y: top + 0.8, z: Math.sin(a) * 0.92, ry: PI / 2 - a, rx: -0.75, ...keep }); }
  T.kalasam(b, 0, top + 1.84, 0, 0.4); for (const x of [-1, 1]) for (const z of [-1, 1]) T.kalasam(b, x * 0.98, top + 0.3, z * 1.86, 0.2);
  // strings of pearls between the columns, and small bells
  const pearl = ball(0.026, low ? 5 : 7, low ? 4 : 5), string = (x0, z0, x1, z1, n, sag) => { for (let i = 0; i <= n; i++) { const t = i / n; b.add(pearl, 'plain', i % 4 === 2 ? '#e8b53a' : '#fffaf2', { x: lerp(x0, x1, t), y: top - 0.03 - sag * Math.pow(Math.abs(Math.sin(t * PI * 3)), 0.8), z: lerp(z0, z1, t), ao: 0 }); } };
  for (const x of [-1, 1]) string(x * 1.36, -1.7, x * 1.36, 1.84, low ? 30 : 60, 0.16); for (const z of [-2.2, 2.2]) string(-0.98, z, 0.98, z, low ? 16 : 34, 0.14);
  for (const x of [-1, 1]) for (const z of [-0.55, 0.65]) T.bell(b, x * 1.3, top - 0.05, z, 0.2);
  // golden arms that rest on the backs of the swans
  for (const e of [-1, 1]) for (const z of [-0.35, 0.85]) b.add(cyl(0.05, 0.05, 0.5, 8), 'gold', G, { x: e * 1.36, y: 0.12, z, rz: -e * PI / 2, ao: 0 });
}
const SEATS = [[-0.93, 0.72, 0], [0.93, 0.72, 0], [-0.93, -0.3, 0], [0.93, -0.3, 0], [-0.93, -1.32, 0], [0.93, -1.32, 0], [0, 1.5, 0, 1]];
/** Where the two great swans rest beside it. */
const SWANS = [[2.52, -0.5, 0.3, 'vahanaA'], [-2.52, -0.5, 0.3, 'vahanaB']], GREAT = 3.55;

/* ------------------------------------------------ the way up */
/** Middle of the road, measured in metres before the shore. */
const ROAD = (() => { const a = [[SHORE, 0]]; let z = SHORE, l = 0; while (l < 40) { const n = z + 0.25; l += Math.hypot(0.25, pathX(n) - pathX(z)); z = n; a.push([z, l]); } return a; })();
const height = (z) => DECK * S(z, RAMP[0] + 0.08, RAMP[1] - 0.02) * 1; // the ramp, with soft ends
const W0 = new V();
/** A point of the way, s metres from the shore (before it: negative) for someone who keeps `lane` metres to the side and goes to `seat`. */
function way(s, lane, seat, o) {
  if (s < 0) {
    const l = -s, k = Math.min(ROAD.length - 2, (l / 0.25) | 0); let i = k; while (i > 0 && ROAD[i][1] > l) i--; const [za, la] = ROAD[i], [zb, lb] = ROAD[i + 1], z = lerp(za, zb, clamp((l - la) / (lb - la), 0, 1)), dx = pathX(z - 0.5) - pathX(z + 0.5), q = Math.hypot(dx, 1), side = lane * S(l, 0.4, 4.5), x = pathX(z) + side / q, wz = z + (side * dx) / q;
    const ex = x - PX, ez = wz - PZ; o.x = CS * ex - SN * ez; o.z = SN * ex + CS * ez; o.y = pathY(z) + 0.075 - PY + 0.012; return o;
  }
  const z = s - IN, from = seat[1] - 1.05; o.z = z; o.x = seat[0] * S(z, from, seat[1]); o.y = height(z) + 0.012 + 0.05 * S(z, seat[1] - 0.62, seat[1] - 0.36); return o;
}
const A0 = {}, A1 = {};
/** Metres covered after t seconds on a way of length L: sets off gently, walks at v, and slows down before the end. */
function walked(t, L, v) { const up = 1.1, dn = 1.5, T1 = L / v - (up + dn) / 2 + up; if (t <= 0) return 0; if (t < up) return (v * t * t) / (2 * up); if (t < T1) return v * (t - up / 2); const q = Math.min(1, (t - T1) / dn), d0 = v * (T1 - up / 2); return Math.min(L, d0 + v * dn * (q - (q * q) / 2)); }
const lasts = (L, v) => L / v - 1.3 + 1.1 + 1.5;

/* ------------------------------------------------ the flight */
const DT = 0.05, END = 32; const PATH = (() => { const a = []; let y = 0, d = 0; for (let t = 0; t <= END + DT; t += DT) { a.push([y, d]); const stop = 1 - S(t, 16, END - 1); y += (0.42 * S(t, 0, 2.2) + 1.12 * S(t, 5, 12)) * stop * DT; d += 3.5 * S(t, 3.6, 12) * stop * DT; } return a; })();
const flown = (t, o) => { const k = clamp(t, 0, END) / DT, i = Math.min(PATH.length - 2, k | 0), f = k - i; o.y = lerp(PATH[i][0], PATH[i + 1][0], f); o.d = lerp(PATH[i][1], PATH[i + 1][1], f); o.vy = (PATH[i + 1][0] - PATH[i][0]) / DT; o.v = (PATH[i + 1][1] - PATH[i][1]) / DT; return o; };
/** The camera stays in Salokyam: it goes half round the lake while the vimana rises, then stands on the road and looks after it. [seconds, angle from the bow in degrees, distance from the middle of the lake, height, how far the look turns to the word]. */
const ROUND = [[-6, -176, 12.4, 3.5, 0], [-3, -128, 11.6, 3.0, 0], [0, -52, 11, 2.5, 0], [3.5, -32, 11.4, 2.2, 0], [7, -58, 12.4, 2.4, 0], [11, -112, 13.6, 3.2, 0.1], [14.5, -156, 13, 2.8, 0.55], [17, -175, 14.2, 2.2, 0.9], [20, -179.5, 17.2, 1.7, 1], [40, -180, 17.6, 1.7, 1]];
const shotAt = (t, k) => { const R = ROUND; if (t <= R[0][0]) return R[0][k]; const n = R.length - 1; if (t >= R[n][0]) return R[n][k]; let i = 0; while (R[i + 1][0] < t) i++; const m = (j) => { if (j <= 0 || j >= n) return 0; const a = (R[j][k] - R[j - 1][k]) / (R[j][0] - R[j - 1][0]), b = (R[j + 1][k] - R[j][k]) / (R[j + 1][0] - R[j][0]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); }, h = R[i + 1][0] - R[i][0], f = (t - R[i][0]) / h, f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * R[i][k] + (f3 - 2 * f2 + f) * h * m(i) + (3 * f2 - 2 * f3) * R[i + 1][k] + (f3 - f2) * h * m(i + 1); };

/** Where the other vimanas are on their way when one arrives, and where they fly beside the great one at the end. */
const MATE_AT = [0.3, 0.62, 0.02], MATE_SLOT = [[-13.5, 2.5, 9], [14.5, 4.5, 15], [1, 9, 34]];
const PILGRIMS = [['woman', '#c2185b', '#1f8a5b'], ['man', '#e98a1f', '#b3202c'], ['lady', '#e0872a', '#8c2f5a'], ['gent', '#2a7a8c'], ['woman', '#2a62b8', '#e8b93a'], ['girl', '#d8452a', '#e8b93a']];
const WALK = 1.02, BIRTH = 8, FROM = -9.8; // the camera comes to a place FROM metres before the shore and follows the people from second BIRTH on

export function buildSalokyam(ctx, life) {
  ctx.extendMats?.(); const { q, atmo, lamps, bursts } = ctx, low = q.name === 'low', r = rng(1008), group = new THREE.Group(), lampIds = [], mats = ctx.mats; group.name = 'salokyam';
  const near = new Batch({ leaf: 'foliage' }), b = new Batch({ leaf: 'foliage' }), ship = new Batch({ leaf: 'foliage' }); Object.assign(near, { ep: SALOKYAM, coarse: low }); b.coarse = low;

  /* ---- the road from the gate, on a bank of cloud */
  const W = '#eedcc2', lz = (z) => z - Z0;
  for (let i = 0, z = -12995.2; z > SHORE + 1.2; i++, z -= 1.3) { const x = pathX(z), ry = Math.atan2(pathX(z - 1) - pathX(z + 1), -2) + PI, tone = new THREE.Color(W); near.at(x, pathY(z), lz(z), ry, () => { for (let k = -1; k < 2; k++) near.add(setIn(1.34, 0.12, 1.24, 0.035, true), 'stone', tone.clone().multiplyScalar(0.9 + r() * 0.12), { x: k * 1.38, y: -0.045, ao: 0 }); if (i % 2 === 0) for (const s of [-1, 1]) { near.add(setIn(0.3, 0.3, 2.3, 0.05), 'stone', '#efdcc0', { x: s * 2.28, y: -0.06, ao: 0.3 }); near.add(ball(0.08, 8, 6), 'gold', C.gold, { x: s * 2.28, y: 0.27, ao: 0 }); } }); }
  { const f = new Form(), P = [], I = [], col = [], cols = [-9, -6.6, -5, -3.9, -2.4, 0, 2.4, 3.9, 5, 6.6, 9], n = 22, ca = new THREE.Color('#fbe6e2'), cb = new THREE.Color('#e6cfe0'); for (let j = 0; j <= n; j++) { const z = -12993.5 - (j / n) * 34; cols.forEach((d, i) => { const a = Math.abs(d), h = a <= 4 ? -0.04 : -0.04 - S(a, 3.9, 9.5) * 5.5 + Math.sin(z * 0.9 + d) * 0.25; P.push(new V(pathX(z) + d, pathY(z) + h, lz(z))); col.push('#' + ca.clone().lerp(cb, S(a, 3, 9) * 0.8 + 0.1 * Math.sin(z * 1.7 + d * 2)).getHexString()); if (j && i < cols.length - 1) { const w = cols.length, p = (j - 1) * w + i, o = j * w + i; I.push(p, p + 1, o, p + 1, o + 1, o); } }); } f.mesh(P, I, col); near.add(f.build({ rig: false, shade: 0 }), 'ground', '#fff', { ao: 0 }); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const z = -12997 - i * 3.3, x = pathX(z) + s * (4.9 + r() * 0.7); puff(near, x + s * 1.2, pathY(z) - 1.05, lz(z), r, 1.25); if (i % 3 === 1) { near.at(pathX(z) + s * 3.35, pathY(z) - 0.06, lz(z), 0, () => T.pillar(near, 0, 0, 2.5, { color: '#fff2dc', r: 0.17, mat: 'plain' })); lampIds.push(...lamps.diya({ x: pathX(z) + s * 3.35, y: pathY(z) + 2.66, z }, 1.25)); } else if (i % 3 === 0) F.flowers(near, 'lotus', pathX(z) + s * 3.5, pathY(z) - 0.05, lz(z), r, 0.95); }
  for (const [z, s, d] of [[-13003, -1, 7.4], [-13009.5, 1, 7.6], [-13018, -1, 9.4]]) { const x = pathX(z) + s * d, y = pathY(z); near.add(lump(2, 0.2), 'plain', '#ffe8ea', { x, y: y - 1.35, z: lz(z), sx: 3, sy: 1.25, sz: 2.8, ao: 0.3 }); F.tree(near, x, y - 0.25, lz(z), r, { kind: 'kalpavriksha', s: 1.5, far: low }); }
  for (const [x, y, z, s] of [[-36, 3, 22, 3.4], [37, 8, 36, 3], [-62, 5, 34, 3.8], [46, -2, 4, 2.8], [-50, 9, -14, 3.2]]) { world(x, y, z, W0); island(near, W0.x, W0.y, lz(W0.z), r, s); }

  /* ---- the lake: a great lotus of marble that holds water */
  const local = new THREE.Group(); local.position.set(PX, PY, PZ); local.rotation.y = YAW; const rimSeg = low ? 40 : 72;
  b.add(lathe([[LAKE - 0.1, -1.3], [LAKE - 0.1, -0.08], [LAKE, -0.01], [LAKE + 0.95, 0], [LAKE + 1.02, -0.06], [LAKE + 1.0, -0.4], [LAKE + 0.4, -1.6]].reverse(), rimSeg), 'stone', W, { ao: 0.1 }); b.add(torus(LAKE + 0.46, 0.035, 6, rimSeg), 'gold', C.gold, { y: 0.0, rx: PI / 2, ao: 0 });
  b.add(disc(LAKE + 0.2, 40), 'plain', '#2f7f92', { y: -1.25, ao: 0 });
  const big = petalOf(4.3, 4.4, 0.24, '#fff4f1', '#f3a7bf', low ? 0.7 : 1.4), big2 = petalOf(4.1, 5.6, 0.1, '#fdeef0', '#e88fae', low ? 0.7 : 1.4);
  for (let i = 0; i < 14; i++) for (const k of [0, 1]) { const a = ((i + 0.5 + k * 0.5) / 14) * TAU, da = Math.abs(Math.atan2(Math.sin(a - PI), Math.cos(a - PI))); if (da < 0.34) continue; b.add(k ? big2 : big, 'flower', '#fff', { x: Math.sin(a) * (LAKE + 0.5), y: k ? -0.75 : -0.42, z: Math.cos(a) * (LAKE + 0.5), ry: a, rx: k ? 0.02 : -0.2, uv: 'keep', ao: 0 }); }
  // the bridge over the water and the ramp at its end
  { const hw = 1.32, f = new Form(), P = [], I = [], row = [-IN - 0.2, -8, -6.5, RAMP[0], -4.7, -4.3, -3.9, -3.5, -3.1, -2.8, RAMP[1]]; row.forEach((z, j) => { const y = height(z); for (const x of [-hw, hw]) P.push(new V(x, y, z)); for (const x of [-hw, hw]) P.push(new V(x, y, z), new V(x, -1.2, z)); if (j) { const p = (j - 1) * 6, o = j * 6; I.push(p, o, p + 1, p + 1, o, o + 1, p + 2, p + 3, o + 2, o + 2, p + 3, o + 3, p + 4, o + 4, p + 5, o + 4, o + 5, p + 5); } }); const e = (row.length - 1) * 6; I.push(e + 2, e + 3, e + 4, e + 4, e + 3, e + 5); f.mesh(P, I, '#fff'); b.add(f.build({ rig: false, shade: 0 }), 'stone', '#eedcc4', { ao: 0 });
    const line = new Form(); for (const x of [-hw, hw]) line.loft(row.map((z) => [x, height(z) + 0.02, z, 0.045, 0.045]), { seg: 6, sub: 1, color: C.gold }); b.add(line.build({ rig: false, shade: 0 }), 'gold', '#fff', { ao: 0 });
    for (let i = 0; i < 9; i++) { const z = lerp(RAMP[0] + 0.15, RAMP[1] - 0.15, i / 8); b.add(cyl(0.012, 0.012, hw * 2 - 0.1, 5), 'gold', C.brass, { x: hw - 0.05, y: height(z) + 0.004, z, rz: PI / 2, ao: 0 }); }
    for (const e2 of [-1, 1]) for (const z of [-8.1, -5.4]) { b.add(lathe([[0.2, 0], [0.2, 0.08], [0.11, 0.16], [0.1, 0.5], [0.17, 0.6], [0.21, 0.68], [0.05, 0.7]], 12), 'stone', W, { x: e2 * (hw + 0.24), y: -0.02, z }); b.add(cyl(0.17, 0.12, 1.2, 10), 'stone', W, { x: e2 * (hw + 0.24), y: -1.2, z }); world(e2 * (hw + 0.24), 0.66, z, W0); T.diya(b, e2 * (hw + 0.24), 0.68, z, 0.85); lampIds.push(...lamps.diya({ x: W0.x, y: W0.y + 0.06, z: W0.z }, 0.95)); } }
  for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * TAU; if (Math.abs(Math.atan2(Math.sin(a - PI), Math.cos(a - PI))) < 0.3) continue; const x = Math.sin(a) * (LAKE + 0.46), z = Math.cos(a) * (LAKE + 0.46); T.diya(b, x, 0.01, z, 0.95); world(x, 0.05, z, W0); lampIds.push(...lamps.diya(W0, 0.9)); }
  for (let i = 0, n = 0; n < (low ? 12 : 22) && i < 200; i++) { const a = r() * TAU, d = 4.2 + r() * 3.5, x = Math.sin(a) * d, z = Math.cos(a) * d; if ((z < 0 && Math.abs(x) < 2.1) || (Math.abs(x) < 4 && Math.abs(z) < 4.4) || pads.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.95)) continue; pads.push([x, z]); n++; b.add(disc(0.42 + r() * 0.16, 16), 'plain', ['#5f9f58', '#4f8f52', '#7ab05e'][n % 3], { x, y: WATER + 0.015, z, ao: 0 }); if (n % 5 < 3) T.lotus(b, x + 0.1, WATER + 0.05, z, 0.62 + r() * 0.3, ['#f58ab4', '#fff2f5', '#f7b8d0'][n % 3]); } pads.length = 0;
  { const g = new THREE.BufferGeometry(), pos = [], aux = [], idx = [], R = [0, 2, 4, 6, 7.3, LAKE], n = 48; for (const d of R) for (let i = 0; i < n; i++) { const a = (i / n) * TAU; pos.push(Math.sin(a) * d, 0, Math.cos(a) * d); aux.push(clamp((LAKE - d) / 1.8, 0, 1), 0); } for (let j = 1; j < R.length; j++) for (let i = 0; i < n; i++) { const p = (j - 1) * n, o = j * n, k = (i + 1) % n; idx.push(p + i, o + i, p + k, p + k, o + i, o + k); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(aux, 2)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); group.userData.water = createWater(ctx, 1, 1, { geometry: g, color: '#2a7f98', color2: '#58b0b8' }); }
  const water = group.userData.water; water.position.y = WATER; water.renderOrder = -1; local.add(water);

  const land = near.build(mats, { slices: low ? 1 : 2 }); land.position.z = Z0; const lake = b.build(mats); local.add(lake); group.add(land, local);

  /* ---- the vimana and everything that flies with it */
  const craft = new THREE.Group(); craft.position.copy(local.position); craft.rotation.set(0, YAW, 0, 'YXZ'); vimana(ship, low); const hull = ship.build(mats, { shadow: !!q.shadow }); craft.add(hull); group.add(craft);
  const kinds = {}, cast = PILGRIMS.slice(0, low ? 4 : 6); for (const k of ['gent', ...cast.map((c) => c[0])]) kinds[k] = (kinds[k] || 0) + 1;
  const crowd = new Crowd(ctx, kinds, { detail: { high: 1, medium: 0.8, low: 0.55 }[q.name] }); craft.add(crowd.group);
  /* An elder goes first and sits in front. The others stand on the road in pairs and talk until it is time. */
  const crew = cast.map(([k, a, c], i) => { const s0 = -3.6 - (i >> 1) * 2.9, e = i % 2 ? 1 : -1, seat = SEATS[i]; return { p: crowd.add(k, { a, b: c }), seat, lane: e * (k === 'girl' ? 0.4 : 0.44), e, s0, t0: 3.4 + (i >> 1) * 0.55 + (i % 2) * 1.75, v: WALK, i }; });
  crew.unshift({ p: crowd.add('gent', { a: '#8a3a1c' }), seat: SEATS[6], lane: 0, e: 0, s0: -1.7, t0: 1.6, v: WALK * 0.94, i: 6 });
  const lead = { s0: FROM, t0: BIRTH, L: IN + 1.5 - FROM, v: WALK * 1.1 }; // how the camera walks after them
  for (const c of crew) { c.L = IN + c.seat[1] - c.s0; c.sit = c.t0 + lasts(c.L, c.v); }
  const seated = Math.max(...crew.map((c) => c.sit)), LIFT = seated + 4.5; // everybody sits and folds the hands, then it rises

  function person(c, t) {
    const p = c.p, d = walked(t - c.t0, c.L, c.v), s = c.s0 + d; way(s, c.lane, c.seat, A0); p.x = A0.x; p.y = A0.y; p.z = A0.z;
    way(s - 0.06, c.lane, c.seat, A0); way(Math.min(IN + c.seat[1], s + 0.06), c.lane, c.seat, A1); const run = Math.hypot(A1.x - A0.x, A1.z - A0.z), ahead = run > 1e-4 ? Math.atan2(A1.x - A0.x, A1.z - A0.z) : 0;
    way(s - 0.14, c.lane, c.seat, A0); way(Math.min(IN + c.seat[1], s + 0.14), c.lane, c.seat, A1); const len = Math.hypot(A1.x - A0.x, A1.z - A0.z); p.slope = len > 0.05 ? clamp((A1.y - A0.y) / len, -0.3, 0.3) : 0;
    const talk = !c.e ? 0 : 1 - S(t, c.t0 - 1.5, c.t0 - 0.7), turn = !c.e ? 0 : 1 - S(t, c.t0 - 0.75, c.t0 + 0.75); p.ry = (s > IN + c.seat[1] - 0.05 ? 0 : ahead) - turn * c.e * (PI / 2 - 0.12);
    const sit = t - c.sit;
    if (sit > 0) { p.mode = 'settle'; p.blend = S(sit, 0, 2.1) + S(sit, 2.6, 4.0); }
    else if (talk > 0.01) { p.mode = 'talk'; p.blend = talk * (Math.floor(clock / 4.7 + (c.i >> 1) * 0.4) % 2 === c.i % 2 ? 1 : 0.12); c.g = THREE.MathUtils.damp(c.g ?? p.blend, p.blend, 3, step); p.blend = c.g; }
    else p.mode = 'walk';
    crowd.put(p);
  }

  /* ---- the great swans, drawn with the other creatures; the flock circles above and then leads the way */
  const wing = { phase: 0, amp: 0, open: 0.4 }, Q0 = new THREE.Quaternion(), P0 = new V(), P1 = new V(), P2 = new V();
  const great = { step() {}, draw() { craft.updateMatrixWorld(); craft.getWorldQuaternion(Q0); SWANS.forEach(([x, y, z, key], i) => { P0.set(x, y, z).applyMatrix4(craft.matrixWorld); const e = i ? -1 : 1, n = clock; life.show(key, { x: P0.x, y: P0.y, z: P0.z, q: Q0, s: GREAT, far: 400, phase: wing.phase, amp: wing.amp, open: wing.open + (1 - wing.amp * 2) * 0.03 * Math.sin(n * 0.9 + i), neck: 0.05 * Math.sin(n * 0.5 + i * 2), head: 0.05 * Math.sin(n * 0.43 + i), yaw: e * (0.12 + 0.2 * Math.sin(n * 0.31 + i)) * (1 - wing.amp * 1.4), seed: i * 3 }); }); } };
  /* ---- other vimanas: again and again one comes up beyond the lake and carries its people away */
  const mates = MATE_AT.slice(0, low ? 1 : 3).map((a, i) => { const g = new THREE.Group(); g.rotation.order = 'YXZ'; hull.traverse((o) => { if (!o.isMesh) return; const m = new THREE.Mesh(o.geometry, o.material); m.castShadow = m.receiveShadow = false; m.name = 'vimana'; m.position.copy(o.position); m.customDepthMaterial = undefined; g.add(m); }); group.add(g); return { g, a, i, join: 0, hold: false, wing: i * 2.1, side: [-1, 1, 1][i], out: [17, 21, 40][i], q: new THREE.Quaternion() }; });
  const mk = ['woman', 'man', 'lady', 'gent'], riders = new Crowd(ctx, Object.fromEntries(mk.map((k) => [k, mates.length])), { detail: { high: 0.6, medium: 0.5, low: 0.4 }[q.name] }); group.add(riders.group); riders.shade.visible = false;
  for (const m of mates) m.people = mk.map((k, j) => ({ p: riders.add(k, { a: ['#c2185b', '#fff4e0', '#2a7a8c', '#e98a1f', '#7a2fa0', '#1f8a5b'][(m.i * 2 + j) % 6], b: ['#e8b93a', '#b3202c'][(m.i + j) % 2] }), seat: [SEATS[6], SEATS[1], SEATS[0], SEATS[3]][j] }));
  /** The way of such a vimana, a from 0 to 1: out of the cloud beyond the lake, up, and away into the light. */
  const soar = (m, a, out) => world(m.side * (m.out + 10 * a * a), -15 + 13 * S(a, 0, 0.3) + 52 * Math.pow(a, 1.5), 34 + m.i * 5 + 125 * Math.pow(a, 1.35), out), M4 = new THREE.Matrix4();
  function company(dt) {
    for (const m of mates) {
      if (!m.hold) { m.a += dt / 34; if (m.a >= 1) { m.a = 0; m.hold = T0 > -40 && T0 < 90; } } if (m.hold || m.join) m.join = state === 'sky' ? 1 : S(T0, 5 + m.i * 1.5, 17 + m.i * 1.5);
      soar(m, m.a, P0); soar(m, Math.min(1, m.a + 0.01), P1); let pitch = -Math.atan2(P1.y - P0.y, Math.hypot(P1.x - P0.x, P1.z - P0.z)) * 0.3; const seen = m.hold || m.join || S(m.a, 0.97, 1) < 1;
      if (m.join) { P1.set(...MATE_SLOT[m.i]).applyMatrix4(craft.matrixWorld); P1.y -= 30 * (1 - m.join); P0.copy(P1); pitch = -0.1 * (1 - S(T0, 20, END)); }
      m.g.visible = seen && !(m.hold && !m.join); m.g.position.copy(P0); m.g.position.y += 0.2 * Math.sin(clock * 0.7 + m.i * 2); m.g.rotation.set(pitch, YAW, 0.02 * Math.sin(clock * 0.5 + m.i)); m.g.updateMatrixWorld(); m.g.getWorldQuaternion(m.q); m.wing += dt * TAU * (0.43 + m.i * 0.03);
      for (const { p, seat } of m.people) { P1.set(seat[0], DECK + 0.05, seat[1]).applyMatrix4(m.g.matrixWorld); p.x = P1.x; p.y = P1.y; p.z = P1.z; p.ry = YAW; p.mode = 'settle'; p.blend = 2; p.hidden = !m.g.visible; riders.put(p); }
    }
  }
  const escort = { step() {}, draw() { for (const m of mates) if (m.g.visible) SWANS.forEach(([x, y, z, key], i) => { P0.set(x, y, z).applyMatrix4(m.g.matrixWorld); life.show(key, { x: P0.x, y: P0.y, z: P0.z, q: m.q, s: GREAT, far: 400, phase: m.wing, amp: 0.46, open: 0.2, neck: 0.04 * Math.sin(clock * 0.5 + i + m.i), head: 0, yaw: 0, seed: i * 3 + m.i }); }); } };
  const flock = Array.from({ length: low ? 5 : 9 }, (_, i) => { const k = Math.ceil(i / 2), e = i % 2 ? 1 : -1; return { slot: [e * k * 2.05, 4.6 + k * 0.22, 13.2 - k * 1.75], a: -i * 0.23, p: new V(), v: new V(), hd: 0, lean: 0, wing: i * 0.9, amp: 0.4, seed: i * 2.7, o: { far: 400, s: 1.25 } }; }); let set = false;
  const rest = (f, a, out) => { const R = 17 + 2 * Math.sin(a * 2 + f.seed * 0.1); return world(Math.sin(a) * R, 8.4 + f.slot[1] + Math.sin(a * 1.5 + f.seed) * 0.8, Math.cos(a) * R * 1.1 + 4, out); };
  const birds = { step(dt) {
    const join = S(T0, 1.5, 11); for (const f of flock) {
      f.a += dt * 0.3; rest(f, f.a, P0); rest(f, f.a + 0.02, P1); P2.subVectors(P1, P0).multiplyScalar(15); // its place in the ring, and how fast that place moves
      if (join > 0) { P1.set(...f.slot).applyMatrix4(craft.matrixWorld); P0.lerp(P1, join); P1.set(SN * fly.v, fly.vy, CS * fly.v); P2.lerp(P1, join); }
      if (!set) { f.p.copy(P0); f.v.copy(P2); } P1.subVectors(P0, f.p).multiplyScalar(1.5); const m = P1.length(); if (m > 7) P1.multiplyScalar(7 / m); P1.add(P2).sub(f.v); const acc = 1 - Math.exp(-2.2 * dt); f.v.addScaledVector(P1, acc); f.p.addScaledVector(f.v, dt);
      const sp = Math.hypot(f.v.x, f.v.z), want = sp > 0.8 ? Math.atan2(f.v.x, f.v.z) : lerp(f.hd, f.hd, 0); let e = (want - f.hd) % TAU; if (e > PI) e -= TAU; if (e < -PI) e += TAU; if (!set) { f.hd = want; e = 0; } const w = clamp(e * 2.4, -1.3, 1.3); f.hd += w * dt; f.lean = THREE.MathUtils.damp(f.lean, clamp(w * 0.75, -0.7, 0.7), 4, dt); f.wing += dt * TAU * (1.02 + 0.1 * Math.sin(f.seed)); f.amp = THREE.MathUtils.damp(f.amp, 0.42 + clamp(f.v.y * 0.08, 0, 0.18), 3, dt);
    } if (dt) set = true;
  }, draw() { if (!set) this.step(0); for (const f of flock) { const o = f.o; o.x = f.p.x; o.y = f.p.y - Math.cos(f.wing) * f.amp * 0.08; o.z = f.p.z; o.ry = f.hd; o.roll = -f.lean; o.pitch = -Math.atan2(f.v.y, Math.max(3, Math.hypot(f.v.x, f.v.z))) * 0.7; o.phase = f.wing; o.amp = f.amp; o.open = 0.08; o.seed = f.seed; life.show('swan/fly', o); } } };
  const swim = (x, z) => { const ex = x - PX, ez = z - PZ, lx = CS * ex - SN * ez, lz2 = SN * ex + CS * ez; return Math.hypot(lx, lz2) < LAKE - 1 && !(Math.abs(lx) < 7.6 && lz2 > -2.4 && lz2 < 2.4) && !(Math.abs(lx) < 5 && lz2 < 4.6); };
  const handles = [life.add([great]), life.add([escort]), life.add([birds]), life.add((low ? [0] : [0, 1, 2]).map((i) => { world([-1.7, 0.4, 2.3][i], WATER, [6.1, 6.4, 5.7][i], W0); return life.bird({ kind: 'swan', home: 'water', H: () => W0.y, x: W0.x, y: PY + WATER, z: W0.z, ry: i * 2, s: 1.1, area: { x: PX + SN * 6, z: PZ + CS * 6, rx: 2.4, rz: 0.9 }, ok: swim }, r); }))];

  /* ---- clouds: a sea of them below, some on the way up */
  const list = [], put = (x, y, z, s, a) => { world(x, y, z, W0); if (W0.z > SHORE - 4 && W0.z - s * 0.7 < Z0 + 60 && Math.abs(W0.x - pathX(W0.z)) < 8 + s * 0.62) return; if (W0.z > Z0 + 20) return; list.push([W0.x, W0.y, W0.z, s, a]); }, nC = { low: 46, medium: 96, high: 150 }[q.name];
  for (let i = 0; i < nC; i++) { const t = i / nC, k = i % 5; if (k < 3) { const a = r() * TAU, d = 17 + Math.pow(r(), 0.8) * 120; put(Math.sin(a) * d, -7 - r() * 4 - d * 0.03, Math.cos(a) * d + 30, 16 + d * 0.2 + r() * 10, 0.9); } else { const y = 6 + r() * 52, e = r() < 0.5 ? -1 : 1, x = e * (17 + r() * 46), z = y * 2.6 - 10 + (r() - 0.5) * 60, s = 13 + r() * 18, a = 0.55 + 0.3 * r(), far = Math.max(1, z + 17); if (!(z > 12 && y + s * 0.4 > far * 0.1 && Math.abs(x) - s * 0.5 < far * 0.62)) put(x, y, z, s, a); } /* nothing may stand before the word */ }
  for (let i = 0, n = low ? 16 : 34; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * 230 + (r() - 0.5) * 8; put(x, -4 + r() * 6 + Math.abs(x) * 0.05, 88 + r() * 44, 30 + r() * 22, 0.85); } // a bank of cloud along the horizon, under the word
  for (let i = 0; i < (low ? 8 : 18); i++) { const e = i % 2 ? 1 : -1, d = 19 + (i >> 1) * (low ? 20 : 9); list.push([pathX(-13004) + e * d, pathY(-13004) - 2.5 + r() * 2, -13003 - r() * 5, 17 + d * 0.12, 0.95]); } // where the land of the last destination ends
  const clouds = createClouds(ctx, list); group.add(clouds.mesh);
  const word = createApavarga(ctx); group.add(word.group); const wordAt = new V();
  const halo = [[-1.24, 2.4, -1.72], [1.24, 2.4, -1.72], [-1.24, 2.4, 1.86], [1.24, 2.4, 1.86], [0, 4.9, 0]].map(([x, y, z], i) => ({ x, y, z, id: lamps.add({ x: 0, y: -999, z: 0 }, { size: i === 4 ? 6.5 : 0.95, color: i === 4 ? 0xffd890 : 0xffc870, kind: i === 4 ? 'halo' : 'bulb', gain: i === 4 ? 0.16 : 0.8 }) })); lampIds.push(...halo.map((h) => h.id));

  /* ---- the ending itself */
  let clock = 0, step = 0, state = 'rest', t = 0, T0 = -99, calm = false, said = 0, ask = 0, fade = null, spent = 0; const fly = flown(0, {}), eye0 = new V(), look0 = new V(), eye = new V(), look = new V(), e1 = new V(), l1 = new V(), e2 = new V(), l2 = new V(), stop = new V();
  const portrait = () => ctx.camera.aspect < 1;
  function placeWord() { const p = portrait(), far = 118, up = p ? 31 : 26, fov = (p ? 60 : 46) * (PI / 180), hV = 2 * far * Math.tan(fov / 2), wV = hV * ctx.camera.aspect, size = Math.min((wV * 0.84) / word.width, hV * 0.15); cameraAt(END, stop, l2); wordAt.set(stop.x + SN * far * Math.cos(up * PI / 180), stop.y + far * Math.sin(up * PI / 180), stop.z + CS * far * Math.cos(up * PI / 180)); word.group.position.copy(wordAt); word.group.scale.setScalar(size); word.group.lookAt(stop); }
  /** Where the camera is, T seconds after the vimana has left the water. */
  function cameraAt(T, e, l) {
    const f = flown(T, {}), p = portrait(), a = shotAt(T, 1) * (PI / 180), d = shotAt(T, 2) * (p ? 1.16 : 0.94), h = shotAt(T, 3), w = shotAt(T, 4); world(Math.sin(a) * d, DECK + h, Math.cos(a) * d, e);
    world(0, DECK + f.y + (p ? 1.35 : 1.25), f.d, l); if (w > 0) { const el = (p ? 17 : 15) * (PI / 180), q2 = l.distanceTo(e); l1.set(e.x + SN * q2 * Math.cos(el), e.y + q2 * Math.sin(el), e.z + CS * q2 * Math.cos(el)); l.lerp(l1, w * w * (3 - 2 * w)); }
  }
  /** After the people on the road, and then at the shore. */
  function follow(tt, e, l) { const s = lead.s0 + walked(tt - lead.t0, lead.L, lead.v), at = (v, o) => { way(v, 0, SEATS[6], A0); return world(A0.x, A0.y, A0.z, o); }, k = -4.6 + 1.2 * S(s, -2, 9); const back = s - 7.4, held = back < k - 1 ? back : k - Math.exp(-(back - (k - 1))); at(held, e); e.y += 2.75 + 0.7 * S(s, -4, 4); world(lerp(0.9, 1.5, S(s, -6, 4)), 0, 0, W0); e.x += CS * 0.9; e.z -= SN * 0.9; at(Math.min(s + 5, IN), l); world(0, 1.25, 0, W0); l.lerp(W0, S(s, -8, 3) * 0.85 + 0.1); l.y += 0.7 * (1 - S(s, -8, 3)); }
  function pose() {
    if (state === 'sky') T0 = Math.max(T0, END); flown(T0, fly); const up = S(T0, 0.4, 5) * (1 - S(T0, 22, END)), bob = T0 > 0 ? S(T0, 1, 7) : 0;
    craft.position.set(PX + SN * fly.d, PY + fly.y + bob * 0.16 * Math.sin(clock * 0.8), PZ + CS * fly.d); craft.rotation.x = -0.085 * up + bob * 0.012 * Math.sin(clock * 0.63 + 1); craft.rotation.z = bob * 0.02 * Math.sin(clock * 0.47); craft.updateMatrixWorld();
  }
  function wings(dt) {
    const go = S(T0, -2.2, 0.3); wing.open = lerp(lerp(0.4, 0.62, go), 0.2, S(T0, 2.5, 7)); wing.amp = lerp(0.4, 0.5, S(T0, 2.5, 7)) * go * (1 - 0.3 * S(T0, 14, 24)); const hz = lerp(0.62, 0.42, S(T0, 6, 16)); if (go > 0) wing.phase += dt * TAU * hz; else wing.phase = 0;
  }
  const PETALS = [0xffd75a, 0xfff0d0, 0xff9fb8, 0xffc04a];
  function show(name) { if (!spent || said < name) { said = name; ctx.emit('ending', { levelIndex: 999, phase: ['start', 'aboard', 'rising', 'apavarga'][name - 1] }); } }
  const api = {
    /** 'rest' until it is asked for, then 'play', then 'sky' when the word stands there. */
    get state() { return state; }, get on() { return state !== 'rest'; }, get time() { return t; }, LIFT, FULL: LIFT + END, craft, crew, crowd, word,
    /** Where a touch finds it. */
    spot: world(0, 1.5, 0, new V()), top: world(0, 5.6, 0, new V()),
    start() { if (state !== 'rest') return; state = 'play'; t = 0; T0 = -LIFT; said = 0; ask = 0; spent = 0; calm = !ctx.motion; eye0.copy(ctx.camera.position); ctx.camera.getWorldDirection(look0).multiplyScalar(14).add(eye0); placeWord(); show(1); if (calm) this.finish(); },
    /** Straight to the last picture. */
    finish() { t = LIFT + END; state = 'sky'; T0 = END; for (const c of crew) person(c, t); pose(); set = false; for (const f of flock) { f.p.set(...f.slot).applyMatrix4(craft.matrixWorld); f.v.set(0, 0, 0); f.hd = YAW; f.lean = 0; } set = true; word.k = 1; sky(0); show(4); for (const m of mates) { m.a = 0; m.join = 1; } ctx.refreshShadows(); },
    /** Back to the lake: the vimana waits again. */
    reset() { state = 'rest'; t = 0; T0 = -99; word.k = 0; fly.y = fly.d = fly.v = fly.vy = 0; set = false; wing.open = 0.4; wing.amp = wing.phase = 0; for (const c of crew) { c.p.gx = undefined; c.g = undefined; person(c, 0); } mates.forEach((m, i) => { m.a = MATE_AT[i]; m.join = 0; m.hold = false; }); pose(); water.material.uniforms.drop.value.w = 0; ctx.refreshShadows(); },
    /** A touch while it plays asks first, a second one goes to the end. At the end a touch leads back. Answers what should be written, if anything. */
    touch() { if (fade) return; if (state === 'play') { if (ask > 0) { ask = 0; dip(() => api.finish()); } else ask = 4; } else if (state === 'sky' && t > LIFT + END + 1.2) dip(() => { api.reset(); ctx.emit('ending', { levelIndex: 999, phase: 'closed' }); api.closed?.(); }); },
    get asking() { return ask > 0; },
    resize() { if (state !== 'rest') placeWord(); },
    update(dt, now) {
      step = dt; clock = now; if (state !== 'rest') t += dt; T0 = state === 'rest' ? -99 : state === 'sky' ? Math.max(END, t - LIFT) : t - LIFT; if (ask > 0) ask -= dt; if (state === 'play' && t >= LIFT + END) state = 'sky';
      if (fade) { fade.t += ctx.motion ? dt : 1; const k = fade.t / 0.45; if (k >= 1 && !fade.done) { fade.done = true; fade.fn(); } ctx.renderer.toneMappingExposure = 1.12 * (k < 1 ? 1 - k : Math.min(1, k - 1)); if (k >= 2) { ctx.renderer.toneMappingExposure = 1.12; fade = null; } }
      pose(); wings(dt); company(dt); if (T0 < 6) for (const c of crew) person(c, t);
      for (const h of halo) { P0.set(h.x, h.y, h.z).applyMatrix4(craft.matrixWorld); lamps.set(h.id, P0); }
      if (state === 'play') {
        if (T0 > -2 && T0 < 26 && dt && (spent += dt) > 0.12) { spent = 0.0001; P0.set((r() - 0.5) * 6, -0.2, -1.5 - r() * 2).applyMatrix4(craft.matrixWorld); bursts.emit(P0, { count: low ? 1 : 2, up: 0.1, spread: 0.7, grav: 0.35, drag: 0.8, life: 4.5, area: 1.2, areaY: 0.2, size: 0.13, colors: PETALS }); }
        if (said < 2 && t > seated) show(2); if (said < 3 && T0 > 0) { show(3); sky(15); } const k = S(T0, 21.5, 28.5); if (k !== word.k) word.k = k; if (said < 4 && T0 > 22) show(4);
        const w = water.material.uniforms.drop.value; if (T0 > 0 && T0 < 8) w.set(PX, PZ, 1.5 + T0 * 1.7, 1.2 * S(T0, 0, 0.7) * (1 - S(T0, 3, 8))); else w.w = 0; if (q.shadow && T0 > 0 && T0 < 9) ctx.refreshShadows();
      }
      clouds.update(dt, now, ctx.camera.position);
    },
    /** Puts the camera in place while the ending runs. The first part walks on from wherever the view stood. */
    shot() {
      const T1 = t - LIFT;
      if (T1 >= -1) cameraAt(T1, eye, look);
      else {
        follow(t, e1, l1); const zA = eye0.z, zB = ZEND, k = travel(t, zA - zB), z = zA + (zB - zA) * k; e2.set(pathX(z) + (eye0.x - pathX(zA)) * (1 - S(k, 0, 0.35)), 0, z); e2.y = pathY(z) + lerp(eye0.y - pathY(zA), 3.3, S(-z, 12993, 13004)); if (zA < -12996) e2.y = lerp(eye0.y, pathY(z) + 3.3, k);
        world(0, 1.4, 0, l2); const j = S(t, 0, 4); l2.lerp(P0.set(pathX(z - 14), pathY(z - 14) + 1.3, z - 14), 1 - S(k, 0.3, 1)); l2.lerpVectors(look0, l2, j); const m = S(t, BIRTH + 0.5, BIRTH + 6); eye.lerpVectors(e2, e1, m); look.lerpVectors(l2, l1, m);
        if (T1 > -6.5) { cameraAt(T1, e2, l2); const n = S(T1, -6.5, -1); eye.lerp(e2, n); look.lerp(l2, n); }
      }
      ctx.camera.position.copy(eye); ctx.camera.lookAt(look); return eye;
    },
    look,
    dispose() { ctx.renderer.toneMappingExposure = 1.12; },
  };
  const ZEND = SHORE + 17.4, travel = (tt, d) => { const n = clamp(d / 3.3, 2.5, 9.6), u = clamp(tt / n, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };
  function dip(fn) { fade = { t: 0, fn }; }
  /** The sky turns to the light of the last picture. The sun stands low behind the vimana, under the word. */
  function sky(sec) { const p = { ...PALETTES.apavarga, discDir: [SN, 0.055, CS], sunDir: [SN * 0.35 + CS * 0.62, 0.6, CS * 0.35 - SN * 0.62] }; sec ? atmo.to(p, sec) : atmo.set(p); }
  for (const c of crew) person(c, 0); pose(); company(0);
  return { ep: SALOKYAM, group, meets: [], holy: [], sign: null, cover: null, slot: null, ending: api, H: () => PY, update() {}, dispose() {
    api.dispose(); lamps.remove(lampIds); handles.forEach((h) => life.remove(h)); crowd.dispose(); clouds.dispose(); word.dispose(); riders.dispose(); water.material.dispose(); group.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); group.removeFromParent(); } };
}
const pads = [];
