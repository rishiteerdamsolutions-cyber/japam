// The 24 signature trees and 14 signature flowers of the levels world.
// Each kind is modelled once in three variations, kept, and then stamped with its own turn and size.
import * as THREE from './three.js';
import { Batch, bbox, cyl, cone, ball, ico, petal, lathe, lump, rng } from './batch.js';
import * as T from './temple.js';
import * as N from './nature.js';
import { crag } from './form.js';

const TAU = Math.PI * 2, PI = Math.PI, cache = new Map(), c = new THREE.Color();
/** Model something once. `fn` draws into a batch at the origin. */
export function baked(key, fn) { if (!cache.has(key)) { const b = new Batch({ leaf: 'foliage', plain: 'foliage' }); fn(b); cache.set(key, b.bake()); } return cache.get(key); }
const shade = (col, k, r, spread = 0.05) => '#' + c.set(col).offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * spread).multiplyScalar(k).getHexString();
/** Cells of the leaf texture. */
const SPRIG = { broad: 0, small: 1, long: 2, needle: 3, grass: 4, frond: 5, fern: 6 };
const uvOf = (cell) => { const e = 0.004; return [(cell % 4) / 4 + e, 1 - ((cell >> 2) + 1) / 2 + e * 2, 0.25 - e * 2, 0.5 - e * 4]; };
const cards = new Map(), W3 = THREE.Vector3;
/** One leafy mass: a dark heart, and sprigs of real leaves all around it whose light follows the round of the crown. */
function leafBall(cell, v, n) {
  const key = `${cell}/${v}/${n}`; if (cards.has(key)) return cards.get(key); const r = rng(v * 71 + cell * 13 + n), P = [], N = [], U = [], C = [], I = [], [u0, v0, uw, vh] = uvOf(cell), up = new W3(0, 1, 0), X = new W3(), Y = new W3(), o = new W3(), t = new W3();
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 1.72, a = i * 2.39996 + r() * 0.5, q = Math.sqrt(Math.max(0, 1 - y * y)); o.set(Math.cos(a) * q, y, Math.sin(a) * q); t.copy(o).add(new W3(r() - 0.5, r() - 0.35, r() - 0.5).multiplyScalar(1.35)).normalize(); X.crossVectors(Math.abs(t.y) > 0.92 ? new W3(1, 0, 0) : up, t).normalize(); Y.crossVectors(t, X);
    const roll = cell === SPRIG.long ? (r() - 0.5) * 0.7 : r() * TAU, cr = Math.cos(roll), sr = Math.sin(roll), h = (n > 10 ? 0.56 : 0.8) * (0.85 + r() * 0.35), d = 0.76 + r() * 0.16, k0 = 0.78 + r() * 0.3, b = P.length / 3, fl = r() < 0.5 ? 1 : 0;
    for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const ex = (e * cr - f * sr) * h, ey = (e * sr + f * cr) * h, px = o.x * d + X.x * ex + Y.x * ey, py = o.y * d + X.y * ex + Y.y * ey, pz = o.z * d + X.z * ex + Y.z * ey, l = Math.hypot(px, py, pz) || 1; P.push(px, py, pz); N.push(px / l, py / l * 0.9 + 0.25, pz / l); U.push(u0 + ((fl ? -e : e) * 0.5 + 0.5) * uw, v0 + (f * 0.5 + 0.5) * vh); const k = k0 * (0.66 + 0.42 * THREE.MathUtils.smoothstep(py, -0.9, 0.9)) * (0.82 + 0.18 * Math.min(1, l)); C.push(k, k, k * 0.97); } I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); for (const [m, d, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(m, new THREE.Float32BufferAttribute(d, k)); g.setIndex(I); cards.set(key, g); return g;
}
const blob = (b, r, col, x, y, z, sx, sy = sx * 0.8, k = 1, cell = SPRIG.broad, n = 20) => { const c1 = shade(col, k * (1.0 + r() * 0.3), r), sz = sx * (0.9 + r() * 0.2), ry = r() * 6; b.add(ball(1, 8, 6), 'foliage', c.set(c1).multiplyScalar(0.5).getStyle(), { x, y, z, sx: sx * 0.8, sy: sy * 0.78, sz: sz * 0.8, ry, ao: 0.3 }); b.add(leafBall(cell, (r() * 4) | 0, n), 'foliage', c1, { x, y, z, sx: sx * 1.02, sy: sy * 1.02, sz: sz * 1.02, ry, uv: 'keep', ao: 0 }); };
/** Upright sprig on crossed planes: grass, fern. The light comes from above, so it never flickers from side to side. */
function sheaf(cell, planes, lean) { const key = `s${cell}/${planes}/${lean}`; if (cards.has(key)) return cards.get(key); const P = [], N = [], U = [], C = [], I = [], [u0, v0, uw, vh] = uvOf(cell); for (let i = 0; i < planes; i++) { const a = (i / planes) * PI + 0.3 * i, x = Math.cos(a), z = Math.sin(a), b = P.length / 3; for (const [e, f] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(x * e * 0.5 - z * f * lean * (i % 2 ? 1 : -1), f, z * e * 0.5 + x * f * lean * (i % 2 ? 1 : -1)); N.push(x * e * 0.25, 1, z * e * 0.25); U.push(u0 + (e * 0.5 + 0.5) * uw, v0 + f * vh); const k = f ? 1.05 : 0.6; C.push(k, k, k); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); } const g = new THREE.BufferGeometry(); for (const [m, d, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(m, new THREE.Float32BufferAttribute(d, k)); g.setIndex(I); cards.set(key, g); return g; }
/** A loose handful of leaves. */
export const sprig = (b, x, y, z, s, r, color) => blob(b, r, color, x, y, z, s, s * 0.8, 1, SPRIG.broad, 8);
/** Tuft of grass (or fern) with fine blades. It is solid for everything that walks. */
export function tuft(b, x, y, z, r, color, h = 0.5, w = h * 1.5, fern = false) { b.add(sheaf(fern ? SPRIG.fern : SPRIG.grass, 3, 0.18), 'foliage', color, { x, y: y - 0.03, z, ry: r() * 6, sx: w, sz: w, sy: h, uv: 'keep', ao: 0 }); }
/** A round patch of fresh low grass for animals to graze at. They stand round it with only the head above it, so it is kept apart from the solid things: see `Space.grass`. */
export function pasture(b, x, y, z, r, color, R = 0.5, H = () => y) { const key = b.alias?.foliage || 'foliage', from = b.groups[key]?.idx.length || 0, c = new THREE.Color(); for (let i = 0; i < 11; i++) { const a = i * 2.4, d = R * 0.74 * Math.sqrt(i / 10), h = (0.25 + r() * 0.1) * (1.15 - 0.35 * (d / R)), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; tuft(b, px, H(px, pz), pz, r, c.set(color).multiplyScalar(0.9 + r() * 0.25), h, 0.3 + r() * 0.1); } (b.soft ||= []).push([from, b.groups[key].idx.length]); }
/** Drooping feathered leaf of a palm, along +z. */
let frondG; export function frond() { if (frondG) return frondG; const p = [], u = [], id = [], n = 5, [u0, v0, uw, vh] = uvOf(SPRIG.frond); for (let i = 0; i <= n; i++) { const t = i / n, y = 0.36 * t - 1.02 * t * t, w = 0.3; for (const e of [-1, 0, 1]) { p.push(e * w, y - Math.abs(e) * 0.1 * (0.4 + t), t * (1 - 0.12 * t)); u.push(u0 + (e * 0.5 + 0.5) * uw, v0 + t * vh); } if (i < n) for (const k of [i * 3, i * 3 + 1]) id.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); } frondG = new THREE.BufferGeometry(); frondG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); frondG.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); frondG.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: p.length / 3 }, (_, i) => [((i % 3) - 1) * 0.35, 0.9, 0.3]).flat(), 3)); frondG.setIndex(id); return frondG; }
const limb = (b, bark, x0, y0, z0, x1, y1, z1, r0, r1 = r0 * 0.6) => { const d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), l = d.length(); b.add(cyl(1, 1.5, 1, 6), 'plain', bark, { x: x0, y: y0, z: z0, sx: r1, sy: l, sz: r1, rx: Math.atan2(Math.hypot(d.x, d.z), d.y), ry: Math.atan2(d.x, d.z), ao: 0.25 }); void r0; };

// h trunk height, r trunk radius, w crown radius, n leafy masses, m size of a mass, flat = height/width of a mass, y crown centre
const BROAD = {
  round: { h: 1.9, r: 0.17, w: 0.8, n: 4, m: 1.0, flat: 0.8, y: 2.6, leaf: '#4d8a3a' },
  banyan: { h: 2.2, r: 0.48, w: 2.0, n: 7, m: 1.35, flat: 0.72, y: 3.3, leaf: '#4a7f36', bark: '#75593d', roots: 9, branch: 6 },
  peepal: { h: 2.4, r: 0.3, w: 1.15, n: 6, m: 1.05, flat: 0.95, y: 3.5, leaf: '#6fa03c', bark: '#8c7a62', branch: 4, tip: '#b4c85a' },
  sal: { h: 3.4, r: 0.17, w: 0.55, n: 5, m: 0.85, flat: 1.15, y: 3.9, tall: 1.6, leaf: '#5b8f36', bark: '#5d4a3a' },
  kalpavriksha: { h: 2.4, r: 0.32, w: 1.5, n: 7, m: 1.05, flat: 0.8, y: 3.4, leaf: '#8fcf8a', bark: '#d9a648', branch: 6, tip: '#ffe9a0', fruit: ['kalpa', 14] },
  mango: { sprig: 2, h: 1.7, r: 0.28, w: 1.25, n: 6, m: 1.2, flat: 0.88, y: 2.7, leaf: '#33702f', bark: '#5a4632', branch: 3, fruit: ['mango', 13] },
  rudraksha: { sprig: 2, h: 2.9, r: 0.24, w: 0.95, n: 6, m: 0.95, flat: 0.62, y: 3.4, tall: 1.4, leaf: '#3f7d48', bark: '#7a6552', branch: 3, fruit: ['rudraksha', 14] },
  ashoka: { sprig: 2, h: 1.8, r: 0.2, w: 0.85, n: 5, m: 1.0, flat: 1.0, y: 2.7, tall: 0.7, leaf: '#2f6e34', bark: '#5b4636', fruit: ['#f2672a', 20, 1] },
  kadamba: { h: 2.6, r: 0.22, w: 1.05, n: 6, m: 1.0, flat: 0.78, y: 3.4, leaf: '#4f9440', bark: '#7d6a52', branch: 3, fruit: ['kadamba', 18] },
  neem: { sprig: 1, h: 2.0, r: 0.25, w: 1.25, n: 8, m: 0.85, flat: 0.75, y: 3.1, leaf: '#74a644', bark: '#5e4b3a', branch: 5 },
  teak: { h: 3.6, r: 0.16, w: 0.75, n: 5, m: 0.95, flat: 0.72, y: 4.2, tall: 0.8, leaf: '#739a4a', bark: '#a08a6c', tip: '#e9e0b8' },
  tillai: { h: 1.0, r: 0.14, w: 1.0, n: 6, m: 0.85, flat: 0.85, y: 1.8, leaf: '#3c7a3e', bark: '#6d5a48', stems: 4, stilts: 8 },
  tamala: { sprig: 2, h: 1.8, r: 0.22, w: 0.9, n: 6, m: 1.05, flat: 0.95, y: 2.7, tall: 0.6, leaf: '#235046', bark: '#2f2a2c', branch: 3 },
  khejri: { sprig: 1, h: 1.6, r: 0.17, w: 1.3, n: 6, m: 0.72, flat: 0.5, y: 2.5, leaf: '#8a9a56', bark: '#6f6152', branch: 6 },
  redsanders: { sprig: 1, h: 3.0, r: 0.19, w: 0.8, n: 6, m: 0.8, flat: 0.75, y: 3.6, leaf: '#6f9a3a', bark: '#8a2f22', branch: 4, fruit: ['pod', 12] },
  bilva: { h: 2.0, r: 0.18, w: 0.85, n: 6, m: 0.8, flat: 0.9, y: 3.0, tall: 0.5, leaf: '#5f9c4a', bark: '#8a7a64', branch: 3, fruit: ['bilva', 10] },
  amla: { sprig: 1, h: 1.9, r: 0.16, w: 1.0, n: 8, m: 0.66, flat: 0.62, y: 2.8, leaf: '#86b256', bark: '#8f7d68', branch: 5, fruit: ['amla', 16] },
  birch: { sprig: 1, h: 3.0, r: 0.12, w: 0.7, n: 5, m: 0.75, flat: 1.0, y: 3.3, tall: 1.2, leaf: '#9db254', bark: '#ece6da', bands: '#4a403a', branch: 3 },
  bhojpatra: { sprig: 1, h: 2.0, r: 0.12, w: 0.95, n: 6, m: 0.68, flat: 0.85, y: 2.7, leaf: '#a8a84e', bark: '#e6d3bd', bands: '#8a5a42', stems: 3, branch: 3 },
};
const TIERS = {
  pine: { trunk: 1.4, n: 5, w: 1.2, step: 0.82, tall: 1.25, leaf: '#3f6a55', bark: '#6b4a30' },
  deodar: { trunk: 1.0, n: 7, w: 1.6, step: 0.72, tall: 0.72, leaf: '#41705e', bark: '#5c4636' },
  juniper: { trunk: 0.2, n: 5, w: 0.95, step: 0.42, tall: 0.95, leaf: '#5f7d62', bark: '#6b5642' },
};

// [length of stalk, how many on it, radius, height of one / radius, colour above, colour below, colour towards the sun, spread]
const FRUIT = {
  mango: [0.24, 2, 0.062, 1.32, '#7fa53a', '#e8b02e', '#e0662a', 0.075], kalpa: [0.16, 1, 0.075, 1.35, '#ffe9a0', '#f2b632', '#fff2c0', 0], rudraksha: [0.12, 3, 0.042, 1, '#3f62c8', '#2b459c', '#6d8ae8', 0.06],
  kadamba: [0.1, 1, 0.07, 1, '#f6a62a', '#ef8f1c', '#ffd978', 0], pod: [0.1, 2, 0.052, 1.15, '#c9b04a', '#a8842e', '#e6d070', 0.055], bilva: [0.07, 1, 0.082, 1.05, '#a9bb58', '#c2c862', '#dcd888', 0], amla: [0.05, 5, 0.03, 0.95, '#c4d874', '#b2ca60', '#e2ec9c', 0.055], areca: [0.12, 11, 0.036, 1.3, '#f29a34', '#e07a1e', '#ffc060', 0.11],
};
const hung = new Map();
/** Fruit on its stalk, hanging from the origin. The second texture coordinate tells the wind how far below the twig each point is. */
function fruit(kind, v) {
  const key = kind + v; if (hung.has(key)) return hung.get(key); const [len, n, rad, tall, up, low, sun, wide] = FRUIT[kind], r = rng(v * 13 + n * 7 + 1), P = [], N = [], U = [], C = [], I = [], A = new THREE.Color(up), B = new THREE.Color(low), D = new THREE.Color(sun), cc = new THREE.Color();
  const put = (x, y, z, nx, ny, nz, col) => { P.push(x, y, z); N.push(nx, ny, nz); U.push(0.9, 0.05 + Math.min(0.4, Math.max(0, -y))); C.push(col.r, col.g, col.b); }, stem = new THREE.Color('#6f7a3a');
  const stalk = (x0, y0, z0, x1, y1, z1, w) => { const o = P.length / 3; for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const a = i * 2.094; put((j ? x1 : x0) + Math.cos(a) * w, j ? y1 : y0, (j ? z1 : z0) + Math.sin(a) * w, Math.cos(a), 0.2, Math.sin(a), stem); } for (let i = 0; i < 3; i++) { const q = (i + 1) % 3; I.push(o + i, o + q, o + 3 + i, o + q, o + 3 + q, o + 3 + i); } };
  stalk(0, 0.05, 0, 0, -len, 0, 0.007);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + v, q = n > 1 ? wide * (0.75 + r() * 0.4) : 0, drop = n > 3 ? (i / n) * len * 1.4 - len * 0.5 : r() * 0.05, s = rad * (0.88 + r() * 0.24), cx = Math.cos(a) * q, cz = Math.sin(a) * q, y0 = -len - 0.015 - drop, cy = y0 - s * tall, o = P.length / 3, W = n > 3 ? 5 : 7, H = n > 3 ? 3 : 4; if (n > 1) stalk(0, -len + (n > 3 ? Math.max(0, len * 0.5 - drop) : 0.02), 0, cx, y0, cz, 0.005);
    for (let j = 0; j <= H; j++) { const t = (j / H) * PI, sy = Math.cos(t), sr = Math.sin(t); for (let k = 0; k <= W; k++) { const b = (k / W) * TAU, nx = Math.cos(b) * sr, nz = Math.sin(b) * sr, belly = kind === 'mango' || kind === 'kalpa' ? 1 - 0.16 * sy : 1, flat = kind === 'pod' ? 0.3 : 1; cc.copy(A).lerp(B, j / H).lerp(D, 0.55 * Math.max(0, nx) * sr).multiplyScalar(0.72 + 0.32 * (sy * 0.5 + 0.5)); if (kind === 'kadamba') cc.multiplyScalar(k % 2 === j % 2 ? 1.1 : 0.86); put(cx + nx * s * belly, cy + sy * s * tall, cz + nz * s * belly * flat, nx, sy, nz, cc); if (j < H && k < W) { const m = o + j * (W + 1) + k; if (j) I.push(m, m + 1, m + W + 1); if (j < H - 1) I.push(m + 1, m + W + 2, m + W + 1); } } }
  }
  const g = new THREE.BufferGeometry(); for (const [m, d, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(m, new THREE.Float32BufferAttribute(d, k)); g.setIndex(I); hung.set(key, g); return g;
}
/** A small head of blossom. */
function spray() { const key = 'spray'; if (hung.has(key)) return hung.get(key); const b = new Batch({ plain: 'foliage' }), r = rng(5); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.085 * Math.sqrt(i / 9), k = 0.8 + r() * 0.35; b.add(ball(1, 4, 3), 'plain', c.setRGB(k, k, k), { x: Math.cos(a) * q, y: 0.05 - q * 0.6, z: Math.sin(a) * q, s: 0.034 + r() * 0.012, ao: 0.2 }); } const g = b.bake(); hung.set(key, g); return g; }

/** Trunk that widens into its roots, with furrows in the bark. */
function trunk(b, r, bark, h, w, lean, far) {
  const seg = far ? 6 : 11, rows = far ? 3 : 6, P = [], C = [], I = [], sd = r() * 9; for (let j = 0; j <= rows; j++) { const t = j / rows, flare = 1 + 0.95 * Math.pow(1 - t, 5), k = w * (1.42 - 0.5 * t) * flare; for (let i = 0; i < seg; i++) { const a = (i / seg) * TAU, rib = 1 + (0.1 + 0.26 * Math.pow(1 - t, 4)) * Math.sin(a * 4 + sd) + 0.05 * Math.sin(a * 9 + t * 7), bend = Math.sin(t * 3 + sd) * w * 0.32 * t; P.push(Math.cos(a) * k * rib + lean * t + bend, h * t - (t ? 0 : 0.12), Math.sin(a) * k * rib + bend * 0.6); const c0 = (0.78 + 0.26 * rib - 0.1 + 0.12 * Math.sin(a * 13 + t * 3)) * (0.7 + 0.35 * t); C.push(c0, c0, c0); if (j < rows) { const q = j * seg + i, e = j * seg + ((i + 1) % seg); I.push(q, q + seg, e, e, q + seg, e + seg); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); b.add(g, 'plain', bark, { ao: 0 });
}
function broad(b, r, p, leaf, bloom, far) {
  const bark = p.bark || '#6b4a30', n = far ? Math.max(3, Math.ceil(p.n * 0.55)) : p.n, stems = p.stems || 1, grow = far ? 1.22 : 1;
  for (let i = 0; i < stems; i++) { const a = (i / stems) * TAU + r(), o = stems > 1 ? 0.16 : 0, e = stems > 1 ? 0.36 : 0.12 * (r() - 0.5); if (stems === 1) trunk(b, r, bark, p.h + 0.25, p.r, e, far); else limb(b, bark, Math.cos(a) * o, 0, Math.sin(a) * o, Math.cos(a) * (o + e), p.h, Math.sin(a) * (o + e), 0, p.r); if (p.bands && !far) for (let k = 1; k < 5; k++) b.add(cyl(p.r * 1.13, p.r * 1.16, 0.05, 6), 'plain', p.bands, { x: Math.cos(a) * (o + (e * k) / 5.4), y: (p.h * k) / 5.4, z: Math.sin(a) * (o + (e * k) / 5.4) }); }
  if (!far) {
    for (let i = 0; i < (p.branch || 0); i++) { const a = (i / p.branch) * TAU + r() * 0.5, q = p.w * 0.9; limb(b, bark, 0, p.h * 0.78, 0, Math.cos(a) * q, p.y - 0.1, Math.sin(a) * q, 0, p.r * 0.34); }
    for (let i = 0; i < (p.roots || 0); i++) { const a = (i / p.roots) * TAU + r() * 0.5, q = 0.9 + r() * 1.3; limb(b, bark, Math.cos(a) * q, 0, Math.sin(a) * q, Math.cos(a) * q * 0.94, p.y - 0.2, Math.sin(a) * q * 0.94, 0, 0.045 + r() * 0.05); }
    for (let i = 0; i < (p.stilts || 0); i++) { const a = (i / p.stilts) * TAU; limb(b, bark, Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75, Math.cos(a) * 0.12, 0.7, Math.sin(a) * 0.12, 0, 0.035); }
  }
  const crown = []; for (let i = 0; i < n; i++) { const core = i === n - 1, a = (i / (n - 1)) * TAU + r() * 0.5, q = core ? 0 : p.w * (0.8 + r() * 0.35), up = core ? p.m * 0.5 + (p.tall || 0) * 0.5 : ((i % 3) / 2 - 0.5) * (p.tall || 0.5) + (r() - 0.5) * 0.3; const bx = Math.cos(a) * q, bz = Math.sin(a) * q; if (!core) crown.push([bx, p.y + up, bz, p.m * grow, a]); blob(b, r, p.tip && i % 3 === 0 ? c.set(leaf).lerp(new THREE.Color(p.tip), 0.35).getStyle() : leaf, Math.cos(a) * q, p.y + up, Math.sin(a) * q, p.m * grow * (0.85 + r() * 0.3), p.m * grow * p.flat, 1, p.sprig || 0, far ? 9 : 20); }
  // fruit grows on the outer twigs, below the leaves, and hangs from its stalk; blossom sits on the crown among the leaves
  if (!far && bloom) for (let i = 0; i < 16; i++) { const [x, y, z, m, a] = crown[i % crown.length], d = a + (r() - 0.5) * 2.2, e = r() * 1.3 - 0.2; b.add(spray(), 'foliage', bloom, { x: x + Math.cos(d) * Math.cos(e) * m * 0.94, y: y + Math.sin(e) * m * p.flat * 0.94, z: z + Math.sin(d) * Math.cos(e) * m * 0.94, ry: r() * 6, rx: r() - 0.5, s: 0.85 + r() * 0.4, uv: 'keep', ao: 0 }); }
  else if (!far && p.fruit) for (let i = 0; i < p.fruit[1]; i++) { const [x, y, z, m, a] = crown[i % crown.length], d = a + (r() - 0.5) * 1.7, e = -0.75 + r() * 0.6, q = m * 0.93, v = (r() * 3) | 0; if (p.fruit[2]) { const u = r() * 1.2 - 0.3; b.add(spray(), 'foliage', p.fruit[0], { x: x + Math.cos(d) * Math.cos(u) * q, y: y + Math.sin(u) * q * p.flat, z: z + Math.sin(d) * Math.cos(u) * q, ry: r() * 6, s: 0.9 + r() * 0.4, uv: 'keep', ao: 0 }); } else b.add(fruit(p.fruit[0], v), 'foliage', '#ffffff', { x: x + Math.cos(d) * Math.cos(e) * q, y: y + Math.sin(e) * q * p.flat, z: z + Math.sin(d) * Math.cos(e) * q, ry: r() * 6, uv: 'keep', ao: 0 }); }
}
function conifer(b, r, p, leaf, snow, far) {
  b.add(cyl(0.09, 0.2, p.trunk + 0.9, 6), 'plain', p.bark); const n = far ? Math.ceil(p.n * 0.7) : p.n, step = (p.step * p.n) / n;
  for (let i = 0; i < n; i++) {
    const k = 1 - i / (n + 0.35), w = p.w * (0.22 + 0.78 * k) * (0.92 + r() * 0.16), y = p.trunk + i * step, m = far ? 6 : 9, col = shade(leaf, 0.92 + (0.35 * i) / n, r); b.add(skirt(), 'foliage', c.set(col).multiplyScalar(0.42).getStyle(), { y, ry: r() * 6, sx: w * 0.62, sz: w * 0.62, sy: p.tall * (0.7 + 0.45 * k) * 0.95, ao: 0.3 });
    for (let j = 0; j < m; j++) { const a = (j / m) * TAU + i * 0.5 + r() * 0.2, l = w * (1.02 + r() * 0.2); b.add(bough(), 'foliage', col, { y: y + p.tall * 0.42 * (0.7 + 0.3 * k), ry: a, sx: l * 0.95, sy: l * 0.9, sz: l, uv: 'keep', ao: 0 }); if (snow && (j + i) % 2 === 0) b.add(bough(), 'foliage', '#f4f8fc', { y: y + p.tall * 0.42 * (0.7 + 0.3 * k) + 0.07, ry: a + 0.05, sx: l * 0.8, sy: l * 0.88, sz: l * 0.9, uv: 'keep', ao: 0 }); }
  }
  b.add(sheaf(SPRIG.needle, 2, 0), 'foliage', leaf, { y: p.trunk + (n - 1) * step + 0.1, sx: p.w * 0.5, sz: p.w * 0.5, sy: p.tall * 1.15, uv: 'keep', ao: 0 });
}
let boughG; // one drooping branch of a conifer, growing along +z
function bough() { if (boughG) return boughG; const p = [], u = [], nn = [], cc = [], id = [], n = 3, [u0, v0, uw, vh] = uvOf(SPRIG.needle); for (let i = 0; i <= n; i++) { const t = i / n, y = -0.12 * t - 0.42 * t * t; for (const e of [-1, 0, 1]) { p.push(e * 0.42, y - Math.abs(e) * 0.1, t); u.push(u0 + (e * 0.5 + 0.5) * uw, v0 + t * vh); nn.push(e * 0.3, 0.8, 0.5); const k = 0.6 + 0.5 * t; cc.push(k, k, k); } if (i < n) for (const k of [i * 3, i * 3 + 1]) id.push(k, k + 3, k + 1, k + 1, k + 3, k + 4); } boughG = new THREE.BufferGeometry(); for (const [m, d, k] of [['position', p, 3], ['normal', nn, 3], ['uv', u, 2], ['color', cc, 3]]) boughG.setAttribute(m, new THREE.Float32BufferAttribute(d, k)); boughG.setIndex(id); return boughG; }
let skirtG; // ragged, drooping cone: one storey of a conifer
function skirt() { if (skirtG) return skirtG; const n = 14, p = [0, 1, 0], id = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = i % 2 ? 0.74 : 1; p.push(Math.cos(a) * q, i % 2 ? 0.1 : -0.12, Math.sin(a) * q); id.push(0, 1 + ((i + 1) % n), 1 + i); } skirtG = new THREE.BufferGeometry(); skirtG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); skirtG.setIndex(id); skirtG.computeVertexNormals(); return skirtG; }

function areca(b, r) { const h = 6; b.add(cyl(0.07, 0.1, h, 6), 'plain', '#a9a08a'); for (let i = 1; i < 9; i++) b.add(cyl(0.095, 0.095, 0.05, 6), 'plain', '#6f6a58', { y: i * 0.62 }); b.add(cyl(0.08, 0.1, 0.8, 6), 'plain', '#7fa84a', { y: h }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, up = i % 2 ? -0.5 : -0.95; b.add(frond(), 'foliage', i % 2 ? '#5fa04a' : '#4c8f42', { y: h + 0.75, ry: a, rx: up * 0.55, s: 1.9, uv: 'keep', ao: 0 }); } for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; b.add(fruit('areca', i % 3), 'foliage', '#ffffff', { x: Math.cos(a) * 0.15, y: h + 0.02, z: Math.sin(a) * 0.15, ry: a, uv: 'keep', ao: 0 }); } void r; }
function bamboo(b, r, far) { for (let i = 0; i < (far ? 7 : 13); i++) { const a = r() * TAU, q = r() * 0.6, h = 3.6 + r() * 2, lean = 0.05 + r() * 0.16, lx = Math.cos(a) * lean * h, lz = Math.sin(a) * lean * h; limb(b, r.pick ? r.pick(['#8fae4a', '#a8b558', '#7a9c40']) : '#8fae4a', Math.cos(a) * q, 0, Math.sin(a) * q, Math.cos(a) * q + lx, h, Math.sin(a) * q + lz, 0, 0.045); for (let k = 0; k < (far ? 3 : 6); k++) { const t = 0.5 + k * 0.09; b.add(petal(0.26, 1, 0.1), 'leaf', k % 2 ? '#86b24a' : '#6a9a3c', { x: Math.cos(a) * q + lx * t, y: h * t, z: Math.sin(a) * q + lz * t, ry: r() * 6, rx: -0.2 + r() * 0.7, ao: 0 }); } } }

/** How much further a full-grown tree of a kind goes up than it goes out: the same crown on a taller trunk. */
const RISE = { banyan: 1.25, peepal: 1.25, sal: 1.25, teak: 1.25, kalpavriksha: 1.25, mango: 1.2, rudraksha: 1.2, kadamba: 1.25, neem: 1.25, birch: 1.2, deodar: 1.25, pine: 1.25, areca: 1.2, bamboo: 1.2, coconut: 1.7, tamala: 1.1, redsanders: 1.1, bilva: 1.1 };
/** Same call as nature.js tree(): `kind` may be any signature tree, or round, pine, banyan. `rise`: 1 leaves the height as modelled. */
export function tree(b, x, y, z, r, o = {}) {
  const kind = o.kind || 'round', s = o.s ?? 1, rise = o.rise ?? RISE[kind] ?? 1; if (kind === 'coconut') return N.palm(b, x, y, z, r, s * 0.95, frond(), rise);
  const p = BROAD[kind] || TIERS[kind], leaf = o.leaf || p?.leaf || '#fff', v = (r() * 3) | 0, far = o.far ? 1 : 0;
  const g = baked(`t${kind}${leaf}${o.bloom || ''}${o.snow ? 's' : ''}${far}${v}`, (q) => { const rr = rng(v * 31 + kind.length * 7 + 3); if (BROAD[kind]) broad(q, rr, p, leaf, o.bloom, far); else if (TIERS[kind]) conifer(q, rr, p, leaf, o.snow, far); else if (kind === 'areca') areca(q, rr); else if (kind === 'bamboo') bamboo(q, rr, far); else throw new Error('Unknown tree ' + kind); });
  const t = 0.9 + r() * 0.18; b.add(g, 'foliage', c.setRGB(t, t * (0.97 + r() * 0.06), t * 0.98), { x, y, z, ry: r() * 6, s, sy: (0.94 + r() * 0.14) * rise, uv: 'keep', ao: 0 });
}
/** Trees with one trunk that can be climbed. */
export const climbable = (kind) => !!BROAD[kind] && !BROAD[kind].stems;
/** A tree with one strong low branch, reaching out towards `az`. Returns the trunk as rings { x, y, z, r } and the branch, in the space of the batch, for those who climb. */
export function climber(b, x, y, z, r, { kind, s, az }) {
  const from = b.groups.foliage?.pos.length || 0; tree(b, x, y, z, r, { kind, s }); const P = b.groups.foliage.pos, rings = [];
  for (let j = 0; j < 7; j++) { let cx = 0, cy = 0, cz = 0, q = 0; for (let i = 0; i < 11; i++) { const k = from + (j * 11 + i) * 3; cx += P[k] / 11; cy += P[k + 1] / 11; cz += P[k + 2] / 11; } for (let i = 0; i < 11; i++) { const k = from + (j * 11 + i) * 3; q += Math.hypot(P[k] - cx, P[k + 2] - cz) / 11; } rings.push({ x: cx, y: cy, z: cz, r: q }); }
  const h = rings[6].y - rings[0].y, at = (f) => { const u = f * 6, i = Math.min(5, u | 0), t = u - i, A = rings[i], B = rings[i + 1]; return new THREE.Vector3(A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t, A.z + (B.z - A.z) * t); }, a = at(Math.min(0.72, 2.1 / h)), len = 1.75, w = Math.min(0.085, BROAD[kind].r * s * 0.4), e = new THREE.Vector3(a.x + Math.sin(az) * len, a.y + 0.34, a.z + Math.cos(az) * len);
  b.stack.push(new THREE.Matrix4()); limb(b, BROAD[kind].bark || '#6b4a30', a.x, a.y, a.z, e.x, e.y, e.z, 0, w); limb(b, BROAD[kind].bark || '#6b4a30', a.x + (e.x - a.x) * 0.7, a.y + 0.23, a.z + (e.z - a.z) * 0.7, a.x + (e.x - a.x) * 0.95 + Math.cos(az) * 0.4, a.y + 0.75, a.z + (e.z - a.z) * 0.95 - Math.sin(az) * 0.4, 0, w * 0.45); sprig(b, e.x, e.y + 0.08, e.z, 0.3, r, BROAD[kind].leaf); b.stack.pop();
  return { rings, a, e, w: w * 1.25, az };
}
/** Gives a scene's batch the trees of the levels world: N.tree and N.palm then draw them. Call ctx.extendMats() before building. */
export function leafy(b) { b.alias = { ...b.alias, leaf: 'foliage' }; b.frond = frond(); b.grove = (q, x, y, z, r, o) => tree(q, x, y, z, r, { kind: o.kind === 'banyan' ? 'banyan' : o.kind === 'pine' ? 'deodar' : ['mango', 'peepal', 'neem'][(r() * 3) | 0], s: (o.s ?? 1) * (o.kind === 'banyan' ? 0.95 : 0.85) }); return b; }
export function bush(b, x, y, z, r, color = '#5a8f3c', bloom) {
  const v = (r() * 3) | 0, g = baked(`b${color}${bloom || ''}${v}`, (q) => { const rr = rng(v * 13 + 5); for (let i = 0; i < 3; i++) blob(q, rr, color, (rr() - 0.5) * 0.9, 0.3, (rr() - 0.5) * 0.9, 0.42 + rr() * 0.24, 0.36 + rr() * 0.16, 1, (v + color.length) % 2 ? SPRIG.small : SPRIG.broad, 13); if (bloom) for (let i = 0; i < 8; i++) q.add(ball(0.07, 5, 4), 'plain', bloom, { x: (rr() - 0.5) * 1.3, y: 0.5 + rr() * 0.3, z: (rr() - 0.5) * 1.3 }); });
  b.add(g, 'foliage', '#ffffff', { x, y, z, ry: r() * 6, s: 0.9 + r() * 0.35, uv: 'keep', ao: 0 });
}

/* ------------------------------------------------ flowers */
// petals: [count, width, length, tilt], colours: petal, second petal, heart
const BLOOM = {
  jasmine: { p: [5, 0.42, 0.5, 0.45], c: ['#fffdf4', '#f4f1e2', '#f5e6a0'], s: 0.2, n: 20, leaf: '#3f7a38' },
  ashoka: { ball: 5, c: ['#f2672a', '#ffa02e', '#d8431c'], s: 0.24, n: 12, leaf: '#2f6e34' },
  palash: { p: [4, 0.4, 0.8, 0.9], c: ['#ff5a1c', '#ff7c2a', '#8a2a14'], s: 0.31, n: 13, leaf: '#6d7a40', twig: true },
  marigold: { ball: 6, c: ['#ff9d1c', '#ffc02e', '#f07a0c'], s: 0.26, n: 14, leaf: '#4a8538' },
  datura: { trumpet: true, c: ['#fbf6ff', '#e4d8f2', '#c8b0dc'], s: 0.44, n: 8, leaf: '#4d7d45' },
  brahmakamal: { p: [8, 0.55, 0.95, 0.85], c: ['#fbf7dc', '#e9eebc', '#7a3f6a'], s: 0.46, n: 6, leaf: '#7f9a5c', rock: true },
  champa: { p: [5, 0.55, 0.8, 0.4], c: ['#fff9e4', '#ffe9a0', '#ffb52e'], s: 0.3, n: 13, leaf: '#4c8a3e', stem: true },
  kanakambaram: { p: [5, 0.55, 0.55, 0.3], c: ['#ff7a2a', '#ff9040', '#e85a1c'], s: 0.24, n: 15, leaf: '#3c7a3a' },
  parijata: { p: [6, 0.4, 0.6, 0.35], c: ['#fffaf2', '#ffffff', '#ff7a1c'], s: 0.26, n: 11, leaf: '#5a8f4a', fallen: true },
  hibiscus: { p: [5, 0.8, 0.85, 0.45], c: ['#e02434', '#f04452', '#ffd34a'], s: 0.36, n: 9, leaf: '#2f7038', style: true },
  redhibiscus: { p: [5, 0.85, 0.9, 0.45], c: ['#b30f22', '#cc1a2c', '#ffcf3a'], s: 0.4, n: 9, leaf: '#285f34', style: true },
};
function blossom(b, k, x, y, z, s, ry, tilt) {
  const f = BLOOM[k];
  b.at(x, y, z, ry, s, () => {
    if (f.trumpet) { b.add(lathe([[0.05, 0], [0.09, 0.4], [0.2, 0.75], [0.46, 1]], 7), 'plain', f.c[0], { rz: tilt + 0.5, ao: 0.25 }); return; }
    if (f.ball) { const n = f.ball === 6 ? 2 : 3; for (let i = 0; i < n; i++) b.add(ico(n === 2 ? (i ? 0.36 : 0.52) : 0.34), 'plain', f.c[i], { x: n === 2 ? 0 : Math.cos(i * 2.1) * 0.24, y: n === 2 ? i * 0.26 : (i % 2) * 0.14, z: n === 2 ? 0 : Math.sin(i * 2.1) * 0.24, ry: i, ao: 0.3 }); return; }
    const [n, w, l, up] = f.p; for (let i = 0; i < n; i++) b.add(petal(w, l, 0.25), 'leaf', f.c[i % 2], { ry: (i / n) * TAU, rx: -up, ao: 0.1 }); b.add(ball(0.14, 4, 2), 'plain', f.c[2], { y: 0.08 }); if (f.style) b.add(cyl(0.035, 0.045, 0.7, 4), 'plain', f.c[2], { rx: 0.3 });
  });
}
function clump(b, k, r) {
  const f = BLOOM[k];
  if (f.rock) for (let i = 0; i < 3; i++) b.add(crag(2 + i, 2), 'plain', shade('#8f97a0', 1, r), { x: (r() - 0.5) * 1.1, y: 0.05, z: (r() - 0.5) * 1.1, sx: 0.5, sy: 0.28, sz: 0.42, ao: 0.4 });
  if (f.twig || f.stem) for (let i = 0; i < 5; i++) { const a = i * 1.25; limb(b, '#6a5440', 0, 0, 0, Math.cos(a) * 0.6, 1.1 + r() * 0.4, Math.sin(a) * 0.6, 0, 0.035); }
  if (!f.rock) for (let i = 0; i < 4; i++) { const a = i * 1.6 + r(), up = f.stem || f.twig ? 0.95 : 0.3; blob(b, r, f.leaf, Math.cos(a) * 0.45, up, Math.sin(a) * 0.45, 0.42 + r() * 0.18, f.twig ? 0.24 : 0.36, 1, SPRIG.broad, 12); }
  else for (let i = 0; i < 12; i++) b.add(petal(0.22, 0.7, 0.3), 'leaf', shade(f.leaf, 1, r), { x: (r() - 0.5) * 1.2, y: 0.12, z: (r() - 0.5) * 1.2, ry: r() * 6, rx: -0.9, ao: 0 });
  for (let i = 0; i < f.n; i++) { const a = i * 2.4, q = 0.28 + 0.52 * Math.sqrt((i + 0.5) / f.n), top = f.stem || f.twig ? 1.35 : 0.68; blossom(b, k, Math.cos(a) * q, f.rock ? 0.28 : top - q * q * 0.42 + r() * 0.1, Math.sin(a) * q, f.s * (0.85 + r() * 0.35), r() * 6, (r() - 0.5) * 0.5); }
  if (f.fallen || k === 'palash') for (let i = 0; i < 7; i++) blossom(b, k, (r() - 0.5) * 2.6, 0.05, (r() - 0.5) * 2.6, f.s * 0.8, r() * 6, 0);
}
/** Brass urli of water with floating lotuses: how lotus is offered beside a path on dry land. */
function urli(b, white) { b.add(lathe([[0.3, 0], [0.34, 0.06], [0.24, 0.12], [0.6, 0.3], [0.78, 0.46], [0.82, 0.5], [0.72, 0.46], [0, 0.42]], 14), 'plain', '#c9953c', { ao: 0.35 }); b.add(cyl(0.7, 0.7, 0.02, 14), 'plain', '#2c6a72', { y: 0.44, ao: 0 }); for (let i = 0; i < 3; i++) T.lotus(b, Math.cos(i * 2.1) * 0.34, 0.48, Math.sin(i * 2.1) * 0.34, 0.62 - i * 0.05, white ? '#fffaf6' : i % 2 ? '#f7a8c4' : '#ee6f9e', 'leaf'); for (let i = 0; i < 3; i++) b.add(cyl(0.16, 0.16, 0.015, 7), 'plain', '#4f8f4a', { x: Math.cos(i * 2.1 + 1) * 0.46, y: 0.47, z: Math.sin(i * 2.1 + 1) * 0.46, ao: 0 }); }
function tulasi(b, r) { b.add(bbox(0.95, 0.18, 0.95, 0.04), 'plain', '#d9b48a'); b.add(bbox(0.66, 0.72, 0.66, 0.05), 'plain', '#c2532e', { y: 0.18 }); b.add(bbox(0.84, 0.12, 0.84, 0.04), 'plain', '#f3e4c4', { y: 0.9 }); for (const a of [0, 1, 2, 3]) b.at(0, 0.5, 0, (a * Math.PI) / 2, () => b.add(petal(0.3, 0.32, 0), 'leaf', '#f7e6b8', { z: 0.335, rx: -Math.PI / 2, ao: 0 })); for (let i = 0; i < 5; i++) blob(b, r, '#4f8a48', Math.cos(i * 1.3) * 0.17, 1.25 + (i % 3) * 0.16, Math.sin(i * 1.3) * 0.17, 0.27, 0.24, 1, SPRIG.small, 8); for (let i = 0; i < 9; i++) b.add(cone(0.035, 0.26, 4), 'plain', '#8a5a9c', { x: Math.cos(i * 0.7) * 0.24, y: 1.55 + (i % 3) * 0.1, z: Math.sin(i * 0.7) * 0.24 }); }
/** A clump of the destination's own flower. */
export function flowers(b, kind, x, y, z, r, s = 1) {
  const v = (r() * 3) | 0, g = baked(`f${kind}${v}`, (q) => { const rr = rng(v * 17 + kind.length); if (kind === 'lotus' || kind === 'whitelotus') urli(q, kind === 'whitelotus'); else if (kind === 'tulasi') tulasi(q, rr); else if (BLOOM[kind]) clump(q, kind, rr); else throw new Error('Unknown flower ' + kind); });
  b.add(g, 'foliage', '#ffffff', { x, y, z, ry: kind === 'tulasi' ? 0 : r() * 6, s, uv: 'keep', ao: 0 });
}
/** Colour for petals drifting on the wind. */
export const petalColours = (kind) => (BLOOM[kind] ? BLOOM[kind].c.slice(0, 2) : kind === 'whitelotus' ? ['#fffaf6', '#ffe8f0'] : kind === 'tulasi' ? ['#7fae5a', '#b48ac0'] : ['#f7a8c4', '#ffd3e2']);
