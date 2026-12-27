// The five offerings of Pushpa Aradhana, modelled petal by petal: tulasi, bilva, hibiscus and the two lotuses.
// Everything uses the one `flower` material, so each kind is a single draw call however many are lying on the plate.
import * as THREE from './three.js';
import { ball, cyl } from './batch.js';

const cache = new Map(), A = new THREE.Color(), B = new THREE.Color();
const mix = (a, b, t) => A.set(a).lerp(B.set(b), Math.max(0, Math.min(1, t)));
/** Half width along the length, 0 at the stalk and 0 at the tip. */
const SHAPE = {
  lotus: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.8),
  leaf: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.9),
  round: (t) => (t < 0.62 ? 0.16 + 0.84 * Math.sin((t / 0.62) * Math.PI * 0.5) : Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.62) / 0.38, 2.6)))),
};
/**
 * One petal or leaf along +z with a rounded surface and colours painted into it.
 * cup folds the sides up, curl lifts the tip (negative lets it droop), wave ruffles the rim, teeth notches it.
 */
export function blade(o) {
  const { shape = 'leaf', w = 0.4, l = 1, cup = 0.3, curl = 0.2, wave = 0, teeth = 0, base = '#fff', tip = '#fff', rib = null, cols = 6, rows = 7, phase = 0 } = o;
  const key = JSON.stringify(o); if (cache.has(key)) return cache.get(key);
  const pos = [], col = [], idx = [], f = SHAPE[shape];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const t = j / rows, u = across(i, cols, rib), edge = Math.abs(u), hw = (w / 2) * f(t) * (1 - (teeth && j % 2 ? teeth * edge : 0));
    pos.push(u * hw, l * curl * t * t + cup * hw * u * u + wave * w * Math.sin(t * 9 + u * 3.4 + phase) * edge * t, l * t);
    const c = mix(base, tip, t * (0.85 + 0.15 * edge)); if (rib && i === cols / 2 && j < rows) c.lerp(B.set(rib), 0.7 * (1 - t * 0.5));
    const shade = 0.86 + 0.14 * edge; col.push(c.r * shade, c.g * shade, c.b * shade);
    if (i < cols && j < rows) { const k = j * (cols + 1) + i; idx.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  cache.set(key, g); return g;
}
/** With a midrib, the two middle columns close up around it so it reads as a thin vein. */
function across(i, cols, rib) { const u = (i / cols) * 2 - 1, step = 2 / cols; return rib && Math.abs(Math.abs(u) - step) < 1e-6 && cols > 2 ? Math.sign(u) * 0.09 : u; }
const TAU = Math.PI * 2, F = 'flower', put = (b, o, at) => b.add(blade(o), F, '#fff', { ao: 0, ...at });
const dot = (b, r, c, at) => b.add(ball(r, 4, 3), F, c, { ao: 0.15, ...at });

function lotus(b, c) {
  // Outer petals lie open, inner ones stand up around the seed head.
  for (const [n, l, w, up, off, p] of [[5, 0.52, 0.24, 0.1, 0.3, c.sepal], [9, 0.6, 0.31, 0.3, 0, c.outer], [8, 0.55, 0.3, 0.72, 0.4, c.mid], [6, 0.44, 0.26, 1.08, 0.1, c.inner]])
    for (let i = 0; i < n; i++) put(b, { shape: 'lotus', w, l, cup: 0.75, curl: 0.24, base: p[0], tip: p[1], rib: p[2], cols: 4, rows: 5 }, { ry: (i / n) * TAU + off, rx: -up, y: 0.03 });
  b.add(cyl(0.085, 0.05, 0.12, 9), F, '#d9c23a', { y: 0.06 }); for (let i = 0; i < 6; i++) dot(b, 0.014, '#7c8a2a', { x: Math.cos((i / 6) * TAU) * 0.05, y: 0.185, z: Math.sin((i / 6) * TAU) * 0.05 });
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; b.add(cyl(0.006, 0.006, 0.17, 3), F, '#ffd75a', { x: Math.cos(a) * 0.08, y: 0.05, z: Math.sin(a) * 0.08, ry: Math.PI / 2 - a, rx: 0.45, ao: 0 }); }
}
function hibiscus(b) {
  for (let i = 0; i < 5; i++) put(b, { shape: 'round', w: 0.52, l: 0.56, cup: 0.12, curl: -0.12, wave: 0.075, base: '#5e0414', tip: '#f0263a', rib: '#a00a20', rows: 8, phase: i * 1.7 }, { ry: (i / 5) * TAU, rx: -0.5, rz: 0.16, y: 0.03 });
  for (let i = 0; i < 5; i++) put(b, { w: 0.13, l: 0.24, cup: 0.4, base: '#4f8a3a', tip: '#79b04e', cols: 2, rows: 4 }, { ry: ((i + 0.5) / 5) * TAU, rx: -0.12 });
  // The long pollen column is what makes a hibiscus a hibiscus.
  const lean = 0.3, on = (h) => ({ y: 0.05 + Math.cos(lean) * h, z: Math.sin(lean) * h }); b.add(cyl(0.012, 0.024, 0.56, 6), F, '#ff5a5e', { y: 0.05, rx: lean, ao: 0 });
  for (let i = 0; i < 18; i++) { const p = on(0.27 + i * 0.013), a = i * 2.4; dot(b, 0.017, i % 3 ? '#ffd23c' : '#ffb01e', { x: Math.cos(a) * 0.045, y: p.y, z: p.z + Math.sin(a) * 0.045 }); }
  for (let i = 0; i < 5; i++) { const p = on(0.6), a = (i / 5) * TAU; dot(b, 0.02, '#c8102a', { x: Math.cos(a) * 0.04, y: p.y, z: p.z + Math.sin(a) * 0.04 }); }
}
function bilva(b) {
  // Three leaflets on one stalk: the middle one stands clear on its own longer stem.
  const leaf = { w: 0.36, l: 0.52, cup: 0.35, curl: -0.1, base: '#2c6e2c', tip: '#58a644', rib: '#c4dd8c', wave: 0.02 }, y = 0.05;
  b.add(cyl(0.011, 0.015, 0.4, 5), F, '#86a04a', { y, z: -0.34, rx: Math.PI / 2, ao: 0 });
  put(b, { ...leaf, w: 0.4, l: 0.6 }, { y, z: 0.05, rx: -0.08 }); for (const s of [-1, 1]) put(b, { ...leaf, phase: s }, { y, z: -0.1, ry: s * 1.12, rx: -0.14, rz: s * -0.1 });
}
function tulasi(b) {
  // A sprig: pairs of toothed leaves, each pair turned from the last, ending in the purple flower spike.
  const stem = '#7a5a5c', y = 0.06; b.add(cyl(0.01, 0.018, 0.86, 5), F, stem, { y, z: -0.46, rx: Math.PI / 2, ao: 0 });
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const size = [1, 0.95, 0.78, 0.55][k], flat = k % 2 === 0; put(b, { w: 0.23, l: 0.36, cup: 0.3, curl: -0.14, teeth: 0.13, base: '#2f7a34', tip: k > 1 ? '#8cc65a' : '#5fae48', rib: '#b9dc86', cols: 4, rows: 10 }, { y, z: -0.36 + k * 0.2, ry: s * (flat ? 1.15 : 0.62), rx: flat ? -0.12 : -0.62, s: size }); }
  for (const [x, z, n, r] of [[0, 0.3, 8, 0], [-0.03, 0.24, 5, -0.5], [0.03, 0.24, 5, 0.5]]) for (let i = 0; i < n; i++) { const d = i * 0.042, w = 0.026 * (1 - i / (n * 1.6)); for (const s of [-1, 1]) dot(b, 0.024, i % 2 ? '#8e5aa6' : '#b58ac6', { x: x + Math.sin(r) * d + s * w, y: y + 0.02, z: z + Math.cos(r) * d, s: 1 - i / (n * 1.7) }); }
}
const PINK = { sepal: ['#9cbf6a', '#d977a0', '#7fa658'], outer: ['#ffd9e2', '#e23a80', '#f291b6'], mid: ['#ffe2e6', '#ec5a96', '#f7a3c3'], inner: ['#fff3e4', '#f384b0', '#fbbcd2'] };
const WHITE = { sepal: ['#a9c67a', '#e6eecb', '#8fb066'], outer: ['#f3f1c8', '#fffdf8', '#e9ead2'], mid: ['#f8f2c4', '#fffefa', '#f0eed6'], inner: ['#fbeeb0', '#fffdf2', '#f6efcc'] };

/** How each kind is made and how it behaves: lean tips its face to the devotee, lift keeps it on the plate, flutter is for light things. */
export const OFFERINGS = {
  tulasi: { make: tulasi, lean: 0.75, lift: 0.3, flutter: 1.5 },
  bilva: { make: bilva, lean: 0.75, lift: 0.28, flutter: 1.9 },
  'lotus-pink': { make: (b) => lotus(b, PINK), lean: 0.4, lift: 0.1, flutter: 0.6, petal: '#f58fb6' },
  'lotus-white': { make: (b) => lotus(b, WHITE), lean: 0.4, lift: 0.1, flutter: 0.6, petal: '#fff6e6' },
  hibiscus: { make: hibiscus, lean: 0.6, lift: 0.18, flutter: 0.9, petal: '#e3263a' },
  /** Loose petals that come down with the flowers; coloured one by one. */
  petal: { make: (b) => put(b, { shape: 'lotus', w: 0.2, l: 0.3, cup: 0.8, curl: 0.3, base: '#fff', tip: '#fff', cols: 2, rows: 5 }, { z: -0.15 }), lean: 0.3, lift: 0.05, flutter: 2.4, tinted: true },
};

/** Marigold head: frilled layers, dark in the folds and bright at the rim. */
function marigold() {
  const key = 'marigold'; if (cache.has(key)) return cache.get(key);
  const pos = [], col = [], idx = [], n = 9;
  [[0.78, -0.5, -0.12], [1, -0.18, 0.1], [0.98, 0.14, 0.2], [0.76, 0.42, 0.24], [0.44, 0.64, 0.2]].forEach(([r, y, up], j) => {
    const base = pos.length / 3; pos.push(0, y - 0.2, 0); col.push(0.5, 0.36, 0.4);
    for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU + j * 0.55, out = i % 2 === 0, q = r * (out ? 1 : 0.8), c = out ? 1.12 : 0.74; pos.push(Math.cos(a) * q, y + up * (out ? 0.7 : 1.3), Math.sin(a) * q); col.push(c, c * 0.96, c); idx.push(base, base + 1 + ((i + 1) % (n * 2)), base + 1 + i); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); cache.set(key, g); return g;
}
/** Marigold string with mango leaves hanging from it, for places seen from close by. */
export function garland(b, a, c, sag = 0.5, { n = Math.max(6, Math.round(a.distanceTo(c) * 4.6)), s = 0.12, leaves = true } = {}) {
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = a.x + (c.x - a.x) * t, z = a.z + (c.z - a.z) * t, y = a.y + (c.y - a.y) * t - sag * 4 * t * (1 - t);
    b.add(marigold(), F, i % 2 ? '#f9b21c' : '#f2780e', { x, y, z, s: s * (0.94 + (i % 3) * 0.06), rx: 0.95 + (i % 3) * 0.2, ry: ((i % 5) - 2) * 0.22, ao: 0.2 });
    if (leaves && i % 2 === 0) b.add(MANGO(), F, '#fff', { x, y: y - s * 0.5, z: z + 0.02, rx: Math.PI / 2 - 0.12, rz: ((i % 3) - 1) * 0.16, s: s * 3.4, ao: 0 });
  }
}
const MANGO = () => blade({ w: 0.3, l: 1, cup: 0.35, curl: -0.08, base: '#2f6d2a', tip: '#6aa83e', rib: '#c9d98a', wave: 0.03 });
/** Banana plant with arching, ribbed leaves. */
export function banana(b, x, y, z, r, s = 1) {
  b.at(x, y, z, r() * 6, s, () => { b.add(cyl(0.1, 0.15, 1.5, 9), 'plain', '#8aa24e'); for (let i = 0; i < 8; i++) put(b, { w: 0.62, l: 1.6, cup: 0.35, curl: -0.42 - (i % 3) * 0.12, wave: 0.035, base: '#4c8a30', tip: i % 2 ? '#86bd48' : '#6cab3c', rib: '#d3e39a', rows: 10, phase: i % 4 }, { y: 1.42, ry: i * 0.84, rx: -1.02 + (i % 3) * 0.24 }); });
}
/** Lotus petal for the seat of the deity. */
export const seatPetal = () => blade({ shape: 'lotus', w: 0.4, l: 0.55, cup: 0.7, curl: 0.35, base: '#ffd9e2', tip: '#e23a80', rib: '#f291b6', cols: 4, rows: 6 });
