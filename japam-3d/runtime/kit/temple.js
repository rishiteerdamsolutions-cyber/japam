// Modular temple architecture: pillars, gopurams, shikharas, mandapas, toranas, lamps.
import * as THREE from './three.js';
import { bbox, lathe, cyl, cone, ball, torus, plane, disc, petal, rng } from './batch.js';

export const C = {
  stone: '#b89a7c', stoneD: '#8a6f5a', granite: '#8d8288', sand: '#d8ac72', red: '#a5532f', maroon: '#6d1a22', cream: '#f0dfbd', lime: '#efe6d2',
  gold: '#f2bd4b', brass: '#c98f35', saffron: '#f07a1a', marigold: '#ff9d1c', yellow: '#ffc93a', green: '#2f7a3c', leaf: '#4f8f3a', wood: '#6e4326', woodD: '#472a1a', white: '#f7efe0', pink: '#e8558a', blue: '#2a6aa8', teal: '#1f8a86',
};
const memo = {}; const L = (k, pts, seg = 12) => memo[k + seg] || (memo[k + seg] = lathe(pts, seg));

export function kalasam(b, x, y, z, s = 1) {
  if (s < 0.36 || b.coarse) return b.add(L('kalt', [[0.34, 0], [0.18, 0.18], [0.44, 0.5], [0.14, 0.84], [0.22, 0.94], [0.12, 1.14], [0, 1.72]], 6), 'gold', C.gold, { x, y, z, s, ao: 0.15 }); // small or far away
  b.add(L(s < 0.55 ? 'kals' : 'kal', [[0, 0], [0.34, 0], [0.36, 0.08], [0.16, 0.16], [0.2, 0.24], [0.42, 0.42], [0.44, 0.58], [0.2, 0.76], [0.13, 0.84], [0.26, 0.92], [0.12, 1.0], [0.1, 1.12], [0.15, 1.22], [0.05, 1.42], [0, 1.72]], s < 0.55 ? 6 : 9), 'gold', C.gold, { x, y, z, s, ao: 0.15 });
}

export function pillar(b, x, z, h = 3, o = {}) {
  const { y = 0, r = 0.24, color = C.stone, mat = 'stone', capital = true, seg = 8, band = C.gold } = o;
  b.at(x, y, z, 0, 1, () => {
    b.add(bbox(r * 3, h * 0.09, r * 3, 0.04), mat, color);
    if (b.coarse) b.add(L(`q${r}${h}`, [[r * 1.3, 0], [r * 0.98, h * 0.07], [r * 1.18, h * 0.34], [r * 0.88, h * 0.4], [r * 0.84, h * 0.66], [r * 1.2, h * 0.75], [r * 0.9, h * 0.79]], 6), mat, color, { y: h * 0.09 }); // far away
    else b.add(L(`p${r}${h}`, [[r * 1.25, 0], [r * 1.3, h * 0.03], [r, h * 0.06], [r * 0.95, h * 0.3], [r * 1.18, h * 0.32], [r * 1.18, h * 0.36], [r * 0.9, h * 0.38], [r * 0.86, h * 0.62], [r * 1.15, h * 0.645], [r * 0.8, h * 0.69], [r * 1.25, h * 0.75], [r * 0.9, h * 0.79]], seg), mat, color, { y: h * 0.09 });
    if (band) b.add(torus(r * 1.13, r * 0.13, b.coarse ? 3 : 5, b.coarse ? 7 : seg + 4), 'gold', band, { y: h * 0.43, rx: Math.PI / 2 });
    b.add(bbox(r * 2.2, h * 0.24, r * 2.2, 0.03), mat, color, { y: h * 0.86, sy: 0.35 });
    if (capital) { b.add(bbox(r * 4.4, h * 0.05, r * 2, 0.03), mat, color, { y: h * 0.945 }); b.add(bbox(r * 2, h * 0.05, r * 4.4, 0.03), mat, color, { y: h * 0.945 }); }
  });
}

/** Stepped plinth. Returns top height. */
export function plinth(b, w, d, n = 3, h = 0.22, color = C.stoneD, mat = 'stone') {
  for (let i = 0; i < n; i++) b.add(bbox(w + (n - 1 - i) * 0.7, h, d + (n - 1 - i) * 0.7, 0.05), mat, color, { y: i * h });
  return n * h;
}

/** Garland that sags between two points: marigolds with mango leaves. */
export function garland(b, a, c, sag = 0.5, o = {}) {
  const { n = Math.max(6, Math.round(a.distanceTo(c) * 3.2)), s = 0.11, colors = ['#f07a0c', '#f7ad10'], leaves = true } = o;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = a.x + (c.x - a.x) * t, z = a.z + (c.z - a.z) * t, y = a.y + (c.y - a.y) * t - sag * 4 * t * (1 - t);
    b.add(ball(1, 6, 4), 'flower', colors[i % colors.length], { x, y, z, s, sy: 0.85, ao: 0.4 });
    if (leaves && i % 2 === 0) b.add(petal(0.5, 1, 0.1), 'leaf', C.leaf, { x, y: y - s * 0.4, z, rx: Math.PI / 2, s: s * 2.4 });
  }
}

/** Curled makara-style arch between two pillars. */
export function torana(b, w, h, o = {}) {
  const { color = C.stone, d = 0.4, gold = true, mat = 'stone', arch = true } = o;
  for (const s of [-1, 1]) pillar(b, s * w / 2, 0, h, { r: 0.2 * (d / 0.4), color, mat });
  b.add(bbox(w + 1.1, 0.28, d * 1.5, 0.06), mat, color, { y: h });
  b.add(bbox(w + 0.6, 0.16, d * 1.2, 0.04), mat, color, { y: h + 0.28 });
  if (arch) {
    b.add(torus(w * 0.3, 0.14, 6, 18, Math.PI), gold ? 'gold' : mat, gold ? C.brass : color, { y: h + 0.42 });
    b.add(torus(w * 0.21, 0.08, 5, 16, Math.PI), 'gold', C.gold, { y: h + 0.42 });
    for (let i = 0; i < 7; i++) { const a = (Math.PI * (i + 0.5)) / 7; b.add(cone(0.1, 0.34, 5), 'gold', C.gold, { x: Math.cos(a) * w * 0.33, y: h + 0.42 + Math.sin(a) * w * 0.33, rz: a - Math.PI / 2 }); }
    kalasam(b, 0, h + 0.45 + w * 0.3, 0, 0.42);
    for (const s of [-1, 1]) kalasam(b, s * w * 0.47, h + 0.44, 0, 0.34);
  }
  const yy = h - 0.02;
  for (let k = 0; k < 3; k++) garland(b, b0(-w / 2 + (w / 3) * k, yy, d * 0.8), b0(-w / 2 + (w / 3) * (k + 1), yy, d * 0.8), 0.28);
}
const b0 = (x, y, z) => new THREE.Vector3(x, y, z);

/** South Indian gateway tower. `open` leaves a walk-through at the base. */
export function gopuram(b, o = {}) {
  const { w = 7, d = 4.2, base = 4, tiers = 5, tierH = 1.45, open = true, body = C.sand, trim = C.cream, accents = [C.maroon, C.teal, C.saffron], gate = 2.6, detail = 1, lamps } = o;
  const gH = base * 0.8;
  if (open) {
    const sw = (w - gate) / 2;
    for (const s of [-1, 1]) {
      b.add(bbox(sw, base, d, 0.1), 'stone', C.stoneD, { x: s * (gate / 2 + sw / 2) });
      for (const f of [-1, 1]) for (let i = 0; i < 2; i++) b.add(bbox(0.24, base * 0.86, 0.16, 0.04), 'stone', C.stone, { x: s * (gate / 2 + 0.25 + i * (sw - 0.5)), y: base * 0.07, z: f * (d / 2 + 0.05) });
      for (const f of [-1, 1]) { b.add(bbox(sw * 0.42, base * 0.5, 0.12, 0.05), 'stone', C.maroon, { x: s * (gate / 2 + sw / 2), y: base * 0.2, z: f * (d / 2 + 0.03) }); b.add(cone(sw * 0.3, 0.5, 4), 'stone', C.stone, { x: s * (gate / 2 + sw / 2), y: base * 0.7, z: f * (d / 2 + 0.02), sz: 0.3, ry: Math.PI / 4 }); }
    }
    b.add(bbox(gate + 0.4, base - gH, d, 0.06), 'stone', C.stoneD, { y: gH });
  } else b.add(bbox(w, base, d, 0.1), 'stone', C.stoneD);
  b.add(bbox(w + 0.7, 0.3, d + 0.7, 0.08), 'stone', trim, { y: base });
  b.add(bbox(w + 0.3, 0.2, d + 0.3, 0.06), 'gold', C.brass, { y: base + 0.3 });
  let y = base + 0.5;
  for (let i = 0; i < tiers; i++) {
    const k = 1 - (i / tiers) * 0.52, tw = w * k, td = d * k, th = tierH * (1 - i * 0.05);
    b.add(bbox(tw * 0.9, th, td * 0.86, 0.06), 'stone', body, { y });
    const n = Math.max(3, Math.round((7 - i * 0.7) * detail)), acc = accents[i % accents.length];
    for (const f of [-1, 1]) for (let j = 0; j < n; j++) {
      const x = ((j + 0.5) / n - 0.5) * tw * 0.96, mid = n % 2 && j === (n - 1) / 2, ww = (tw / n) * (mid ? 0.8 : 0.62), hh = th * (mid ? 0.82 : 0.62);
      b.add(bbox(ww, hh, 0.24, 0.03), 'plain', mid ? acc : trim, { x, y: y + 0.04, z: f * td * 0.44 });
      b.add(bbox(ww * 0.55, hh * 0.68, 0.1, 0.02), 'plain', mid ? C.gold : acc, { x, y: y + 0.06, z: f * (td * 0.44 + 0.12) });
      b.add(ball(1, 7, 4), 'plain', j % 2 ? body : trim, { x, y: y + hh + 0.03, z: f * td * 0.45, sx: ww * 0.55, sy: th * 0.2, sz: 0.2 });
    }
    for (const s of [-1, 1]) for (let j = 0; j < 2; j++) b.add(bbox(0.2, th * 0.7, td * 0.26, 0.03), 'plain', j ? trim : acc, { x: s * tw * 0.455, y: y + 0.04, z: (j - 0.5) * td * 0.45 });
    b.add(bbox(tw * 0.99, 0.17, td * 0.99, 0.05), 'stone', trim, { y: y + th });
    y += th + 0.17;
    if (lamps) for (const s of [-1, 1]) lamps.push(b.point(s * tw * 0.46, y + 0.05, td * 0.46));
  }
  // barrel roof with a row of kalasams
  const rw = w * 0.5, rr = d * 0.3;
  b.add(new THREE.CylinderGeometry(rr, rr, rw, 14, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), 'stone', body, { y: y + 0.05 });
  b.add(bbox(rw * 1.05, 0.22, rr * 2.1, 0.06), 'stone', trim, { y: y - 0.05 });
  for (const s of [-1, 1]) { b.add(torus(rr * 0.98, 0.12, 5, 14, Math.PI), 'gold', C.brass, { x: s * rw * 0.51, y: y + 0.08, ry: Math.PI / 2 }); }
  const nk = o.kalashas || Math.max(3, Math.round(w / 1.6)) | 1;
  for (let i = 0; i < nk; i++) kalasam(b, ((i + 0.5) / nk - 0.5) * rw * 0.96, y + rr + 0.02, 0, 0.5 + w * 0.02);
  return y + rr;
}

const spires = {};
/** The curved tower of a northern temple, 1 wide and 1 high: five offsets on each side, rounded courses, straight at first and leaning in near the top. */
function spireGeo(n, bend, top) {
  const key = `${n},${bend},${top}`; if (spires[key]) return spires[key];
  const half = [[-0.5, -0.4], [-0.31, -0.4], [-0.31, -0.455], [-0.16, -0.455], [-0.16, -0.51], [0.16, -0.51], [0.16, -0.455], [0.31, -0.455], [0.31, -0.4]].map(([x, z]) => [x > -0.45 ? x : -0.4, z]), plan = [];
  for (let s = 0; s < 4; s++) { const c = [1, 0, -1, 0][s], e = [0, 1, 0, -1][s]; for (const [x, z] of half) plan.push([x * c - z * e, x * e + z * c, Math.abs(x) <= 0.16 ? 1.1 : Math.abs(x) <= 0.31 ? 0.98 : 1.04]); }
  const P = [], N = [], C = [], at = (t) => 1 - 0.1 * t - (0.9 - top) * Math.pow(t, bend), rings = []; for (let i = 0; i < n; i++) rings.push([i / n, at(i / n) * 0.945, 0.74], [(i + 0.3) / n, at((i + 0.3) / n), 1.06]); rings.push([1, at(1) * 0.945, 0.8]);
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < plan.length; i++) {
    const a = plan[i], b = plan[(i + 1) % plan.length], [y0, k0, l0] = rings[j], [y1, k1, l1] = rings[j + 1], q = [[a[0] * k0, y0, a[1] * k0], [b[0] * k0, y0, b[1] * k0], [b[0] * k1, y1, b[1] * k1], [a[0] * k1, y1, a[1] * k1]];
    const ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez), ny = (k0 - k1) * 0.5 / (y1 - y0) * 0.35, m = Math.hypot(1, ny), g = (a[2] + b[2]) / 2;
    for (const u of [0, 2, 1, 0, 3, 2]) { P.push(...q[u]); N.push(ez / l / m, ny / m, -ex / l / m); const h = (u < 2 ? l0 : l1) * g; C.push(h, h, h); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return (spires[key] = geo);
}
const melon = () => spires.melon || (spires.melon = (() => { const g = new THREE.SphereGeometry(1, 28, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.07 * Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 14); p.setXYZ(i, p.getX(i) * k, p.getY(i) * 0.3, p.getZ(i) * k); } g.computeVertexNormals(); return g; })());
/** Tower with its neck, ribbed stone and kalasha. Returns the height of the ribbed stone's top. o: y, mat, trim, bend, top, courses, kalasha. */
export function spire(b, w, h, color, o = {}) {
  const { x = 0, y = 0, z = 0, mat = 'stone', trim = color, bend = 2.3, top = 0.42, courses = 11, kal = w * 0.17 } = o, r = w * top * 0.66, yy = y + h;
  b.add(spireGeo(b.coarse ? 5 : courses, bend, top), mat, color, { x, y, z, sx: w, sy: h, sz: w, ao: 0.18 });
  b.add(cyl(0.7, 0.74, 1, 10), mat, trim, { x, y: yy - 0.02, z, sx: r, sy: w * 0.07, sz: r }); b.add(melon(), mat, trim, { x, y: yy + w * 0.07 + r * 0.26, z, s: r });
  if (kal) kalasam(b, x, yy + w * 0.07 + r * 0.5, z, kal);
  return yy + w * 0.07 + r * 0.56;
}

/** North Indian curved spire. */
export function shikhara(b, o = {}) {
  const { w = 4, h = 8, body = C.red, trim = C.cream, base = 2.6, door = true } = o;
  plinth(b, w + 1.2, w + 1.2, 2, 0.25, C.stoneD);
  b.at(0, 0.5, 0, 0, 1, () => {
    b.add(bbox(w, base, w, 0.08), 'stone', body);
    for (const a of [0, 1, 2, 3]) b.at(0, 0, 0, (a * Math.PI) / 2, 1, () => {
      for (const s of [-1, 0, 1]) b.add(bbox(w * 0.2, base * 0.94, 0.2, 0.04), 'stone', s ? body : trim, { x: s * w * 0.36, z: w / 2 + 0.02 });
      if (door && a === 0) { b.add(bbox(w * 0.34, base * 0.74, 0.3, 0.03), 'plain', '#2a1210', { z: w / 2 + 0.06 }); b.add(torus(w * 0.18, 0.09, 5, 12, Math.PI), 'gold', C.gold, { y: base * 0.74, z: w / 2 + 0.2 }); }
    });
    b.add(bbox(w + 0.5, 0.25, w + 0.5, 0.06), 'stone', trim, { y: base });
    spire(b, w * 1.1, h, body, { y: base + 0.25, trim, kal: w * 0.2 });
  });
  return h + base;
}

/** The roof over a shrine, as it is built in each part of the land. y: where it stands. */
function crownOf(b, kind, w, d, y, { color = C.stone, roof = C.cream, trim = C.maroon }) {
  const m = Math.min(w, d), four = (k, h, at, col, top, mat = 'stone') => b.add(new THREE.CylinderGeometry(top, 1, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0), mat, col, { y: at, sx: w * k * 0.7071, sy: h, sz: d * k * 0.7071, ao: 0.25 }), box = (k, h, at, col, mat = 'stone') => b.add(bbox(w * k, h, d * k, 0.04), mat, col, { y: at });
  if (kind === 'spire') { box(0.74, 0.3, y, color); spire(b, m * 0.7, m * 1.0, color, { y: y + 0.3, trim: roof, kal: m * 0.15 }); for (const e of [-1, 1]) spire(b, m * 0.27, m * 0.4, color, { x: e * w * 0.39, y: y, z: d * 0.39, trim: roof, kal: 0, courses: 6 }); } // curved tower of the north
  else if (kind === 'kerala') { box(0.72, 0.5, y - 0.1, C.wood, 'plain'); for (const s of [-1, 0, 1]) b.add(bbox(0.1, 0.42, d * 0.74, 0.02), 'plain', C.woodD, { x: s * w * 0.26, y: y - 0.06 }); four(1.02, 1.25, y + 0.38, roof, 0.07); box(1.0, 0.07, y + 0.36, C.woodD, 'plain'); kalasam(b, 0, y + 1.6, 0, 0.5); } // broad tiled roof on a wooden frame
  else if (kind === 'himal') { box(0.66, 0.66, y - 0.1, C.wood, 'plain'); for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) b.add(bbox(0.08, 0.6, 0.08, 0.01), 'plain', trim, { x: i * w * 0.15, y: y - 0.06, z: s * d * 0.335 }); four(1.16, 0.7, y + 0.54, roof, 0.34); box(0.36, 0.34, y + 1.2, C.wood, 'plain'); four(0.72, 0.8, y + 1.5, roof, 0.05); kalasam(b, 0, y + 2.26, 0, 0.46); } // two sloping slate roofs on carved wood
  else if (kind === 'dome') { box(0.78, 0.22, y, color); b.add(L('lobe', [[0.86, 0], [1.02, 0.2], [1.06, 0.5], [0.92, 0.86], [0.6, 1.16], [0.24, 1.34], [0, 1.42]], 24), 'stone', roof, { y: y + 0.24, s: m * 0.27 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.add(petal(0.34, 0.3, 0.1), 'stone', trim, { x: Math.cos(a) * m * 0.29, y: y + 0.22, z: Math.sin(a) * m * 0.29, ry: -a + Math.PI / 2 }); } kalasam(b, 0, y + 0.24 + m * 0.375, 0, 0.5); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * w * 0.42, z = sz * d * 0.42; for (const ex of [-1, 1]) for (const ez of [-1, 1]) b.add(cyl(0.03, 0.035, 0.36, 5), 'stone', color, { x: x + ex * 0.15, y: y - 0.04, z: z + ez * 0.15 }); b.add(bbox(0.5, 0.05, 0.5, 0.01), 'stone', trim, { x, y: y + 0.32, z }); b.add(L('lobe', [[0.86, 0], [1.02, 0.2], [1.06, 0.5], [0.92, 0.86], [0.6, 1.16], [0.24, 1.34], [0, 1.42]], 24), 'stone', roof, { x, y: y + 0.37, z, s: 0.2 }); } } // domes and small kiosks
  else if (kind === 'pidha') { let at = y; for (let i = 0; i < 6; i++) { const k = 0.92 - i * 0.12; box(k, 0.14, at, i % 2 ? roof : color); box(k + 0.05, 0.05, at + 0.14, roof); at += 0.22; } b.add(cyl(m * 0.1, m * 0.12, 0.16, 12), 'stone', color, { y: at }); b.add(melon(), 'stone', roof, { y: at + 0.24, s: m * 0.17 }); kalasam(b, 0, at + 0.32, 0, 0.42); } // stepped slabs of the east
  else if (kind === 'chala') { const n = 7, slope = (k, h, at) => { for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, f = (t) => 1 - 0.94 * Math.pow(t, 1.9); b.add(new THREE.CylinderGeometry(f(v) / f(u), 1, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0), 'stone', roof, { y: at + h * u, sx: w * k * f(u) * 0.7071, sy: h / n, sz: d * k * f(u) * 0.7071, ao: 0.1 }); } }; box(0.84, 0.16, y, trim); slope(1.0, 0.95, y + 0.14); box(0.34, 0.4, y + 0.9, color); box(0.4, 0.07, y + 1.28, trim); slope(0.5, 0.62, y + 1.34); kalasam(b, 0, y + 1.92, 0, 0.42); } // the curved roofs of the goddess temples
  else { four(1.12, 1.5, y - 0.2, roof, 0.05, 'plain'); for (let i = 1; i < 5; i++) { const k = 1.14 * (1 - i * 0.19); box(k * 0.99, 0.045, y - 0.2 + i * 0.285, C.wood, 'plain'); } kalasam(b, 0, y + 1.26, 0, 0.44); } // thatch
}
const CROWN = { vedic: 'thatch', north: 'spire', basalt: 'spire', himal: 'himal', kerala: 'kerala', braj: 'dome', raj: 'dome', odisha: 'pidha', shakta: 'chala' };
/** Which roof belongs to a style; the others carry the stepped tower of the south. */
export const crownFor = (style) => CROWN[style] || '';

/** Open pillared hall. */
export function mandapa(b, o = {}) {
  const { w = 6, d = 5, h = 3.2, nx = 3, nz = 2, color = C.stone, roof = C.cream, plin = 2, vimana = true, swag = true, trim = C.maroon, steps = true, crown = '' } = o;
  const y0 = plinth(b, w + 1, d + 1, plin, 0.25, C.stoneD);
  if (steps) for (let i = 0; i < plin; i++) b.add(bbox(w * 0.4, 0.25 * (plin - i), 0.4, 0.04), 'stone', C.stone, { z: d / 2 + 0.7 + (i + 0.3) * 0.38 });
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    if (i > 0 && i < nx - 1 && j > 0 && j < nz - 1) continue;
    pillar(b, (i / (nx - 1) - 0.5) * w, (j / (nz - 1) - 0.5) * d, h, { y: y0, color, r: 0.2 });
  }
  const y = y0 + h;
  b.add(bbox(w + 1, 0.3, d + 1, 0.06), 'stone', color, { y });
  b.add(new THREE.CylinderGeometry(0.8, 1, 0.45, 4, 1).rotateY(Math.PI / 4).scale((w + 2) * 0.7071, 1, (d + 2) * 0.7071).translate(0, 0.2, 0), 'stone', roof, { y: y + 0.3 });
  b.add(bbox(w * 0.96, 0.2, d * 0.96, 0.05), 'stone', trim, { y: y + 0.72 });
  if (vimana && crown) crownOf(b, crown, w, d, y + 0.92, o);
  else if (vimana) {
    let yy = y + 0.92;
    for (let i = 0; i < 3; i++) { const k = 0.62 - i * 0.16; b.add(bbox(w * k, 0.6, d * k, 0.06), 'stone', i % 2 ? roof : color, { y: yy }); b.add(bbox(w * k + 0.3, 0.14, d * k + 0.3, 0.04), 'stone', roof, { y: yy + 0.6 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(ball(1, 7, 5), 'plain', trim, { x: sx * w * k * 0.46, y: yy + 0.8, z: sz * d * k * 0.46, s: 0.22 }); yy += 0.74; }
    b.add(L('dome', [[0.9, 0], [1.08, 0.24], [1.0, 0.56], [0.7, 0.86], [0.3, 1.02], [0, 1.06]], 14), 'stone', roof, { y: yy, s: Math.min(w, d) * 0.15 });
    kalasam(b, 0, yy + Math.min(w, d) * 0.15, 0, 0.55);
  }
  if (swag) for (let i = 0; i < nx - 1; i++) { const x = (k) => (k / (nx - 1) - 0.5) * w; garland(b, b0(x(i), y - 0.05, d / 2 + 0.3), b0(x(i + 1), y - 0.05, d / 2 + 0.3), 0.45); }
  return { floor: y0, top: y };
}

/** Tall lamp pillar. Returns flame points. */
export function deepastambha(b, h = 5, o = {}) {
  const { color = C.granite, rings = 5 } = o, pts = [];
  plinth(b, 1.4, 1.4, 3, 0.2, C.stoneD);
  b.add(cyl(0.16, 0.36, h, 8), 'stone', color, { y: 0.6 });
  for (let i = 0; i < rings; i++) {
    const y = 0.6 + h * (0.22 + (0.7 * i) / rings), r = 0.78 - i * 0.09;
    b.add(L('dr', [[0.2, -0.16], [0.9, -0.02], [1, 0.05], [0.9, 0.08], [0.2, 0.05]], 12), 'gold', C.brass, { y, s: r });
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + i * 0.4; pts.push(b.point(Math.cos(a) * r * 0.86, y + 0.07, Math.sin(a) * r * 0.86)); }
  }
  kalasam(b, 0, 0.6 + h, 0, 0.4);
  return pts;
}

/** Brass standing lamp (samai / kuthuvilakku). Returns flame point. */
export function samai(b, x, y, z, s = 1) {
  b.add(L('sam', [[0.42, 0], [0.44, 0.06], [0.2, 0.14], [0.08, 0.22], [0.12, 0.34], [0.06, 0.42], [0.06, 0.8], [0.13, 0.9], [0.06, 1.0], [0.06, 1.24], [0.34, 1.34], [0.36, 1.4], [0.1, 1.38], [0.06, 1.5], [0.1, 1.6], [0.02, 1.78], [0, 1.84]], 12), 'gold', C.gold, { x, y, z, s, ao: 0.2 });
  return [0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2 + Math.PI / 2; return b.point(x + Math.cos(a) * 0.3 * s, y + 1.38 * s, z + Math.sin(a) * 0.3 * s); });
}
export function diya(b, x, y, z, s = 1, color = '#b4552c') { b.add(L('diya', [[0, 0], [0.12, 0], [0.24, 0.1], [0.27, 0.15], [0.22, 0.13], [0, 0.08]], 10), 'plain', color, { x, y, z, s }); return b.point(x, y + 0.08 * s, z); }
/** Brass bell on a chain hanging from y. */
export function bell(b, x, y, z, s = 1) { b.add(cyl(0.015, 0.015, 0.6, 4), 'gold', C.brass, { x, y: y - 0.6 * s, z, s }); b.add(L('bell', [[0, 0.42], [0.08, 0.4], [0.14, 0.32], [0.17, 0.12], [0.24, 0.02], [0.25, 0], [0.18, 0.02], [0, 0.1]], 10), 'gold', C.gold, { x, y: y - 1.0 * s, z, s }); }
/** Hanging brass lamp; returns flame point. */
export function hangLamp(b, x, y, z, len = 1.2, s = 1) { b.add(cyl(0.012, 0.012, 1, 4), 'gold', C.brass, { x, y: y - len, z, sy: len }); b.add(L('hl', [[0, -0.12], [0.08, -0.08], [0.28, 0.02], [0.3, 0.07], [0.05, 0.05], [0.03, 0.3], [0, 0.32]], 10), 'gold', C.gold, { x, y: y - len, z, s }); return b.point(x, y - len + 0.1, z); }

/** Lotus made of real petals. */
export function lotus(b, x, y, z, s = 1, color = '#f58ab4', mat = 'flower') {
  for (const [n, l, tilt, k] of [[8, 1, 0.25, 0.8], [8, 0.85, 0.75, 1], [5, 0.6, 1.15, 1.15]]) for (let i = 0; i < n; i++) b.add(petal(0.5, 1, 0.3), mat, new THREE.Color(color).multiplyScalar(k), { x, y, z, ry: (i / n) * Math.PI * 2 + l, rx: -tilt, s: s * l * 0.5, ao: 0.1 });
  b.add(ball(0.12, 7, 5), 'plain', C.yellow, { x, y: y + 0.1 * s, z, s });
}

/** Lotus pedestal for murtis; returns top height. */
export function peetham(b, w = 2, o = {}) {
  const { color = C.maroon, d = w * 0.62 } = o;
  b.add(bbox(w * 1.25, 0.22, d * 1.25, 0.05), 'stone', C.stoneD); b.add(bbox(w * 1.12, 0.3, d * 1.12, 0.05), 'plain', color, { y: 0.22 });
  b.add(bbox(w * 1.2, 0.08, d * 1.2, 0.03), 'gold', C.gold, { y: 0.5 });
  const n = 20; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; b.add(o.petal || petal(0.34, 0.5, 0.3), o.petal ? 'flower' : 'leaf', o.petal ? '#fff' : i % 2 ? C.pink : '#f2a0b8', { x: Math.cos(a) * w * 0.47, y: 0.6, z: Math.sin(a) * d * 0.47, ry: Math.PI / 2 - a, rx: -0.5, s: 0.7, ao: 0.1 }); }
  b.add(L('pt', [[0, 0], [0.5, 0], [0.52, 0.1], [0.46, 0.18], [0, 0.18]], 20), 'gold', C.brass, { y: 0.58, sx: w, sz: d, sy: 1 });
  return 0.76;
}

/** Gilded prabhavali (halo arch) behind a murti, w wide. */
export function prabhavali(b, w, h, z = 0) {
  const r = w / 2, y0 = h - r;
  for (const s of [-1, 1]) { b.add(cyl(0.05, 0.07, 1, 8), 'gold', C.gold, { x: s * r, z, sy: y0, sx: w * 0.5, sz: w * 0.5 }); b.add(cyl(0.03, 0.03, 1, 6), 'gold', C.brass, { x: s * r * 0.86, z, sy: y0, sx: w * 0.5, sz: w * 0.5 }); }
  b.add(torus(1, 0.055, 6, 26, Math.PI), 'gold', C.gold, { y: y0, z, s: r }); b.add(torus(1, 0.03, 5, 26, Math.PI), 'gold', C.brass, { y: y0, z, s: r * 0.86 });
  const n = 17; for (let i = 0; i < n; i++) { const a = (Math.PI * i) / (n - 1); b.add(cone(0.055, 0.22, 5), 'gold', i % 2 ? C.brass : C.gold, { x: Math.cos(a) * r * 1.04, y: y0 + Math.sin(a) * r * 1.04, z, rz: a - Math.PI / 2, s: w * 0.5 }); }
  kalasam(b, 0, h + 0.1 * w, z, 0.11 * w);
}

/** Cloth that flies from a pole or hangs from a line. The texture coordinates carry how free each point is: x = 1000 + distance from where it is held (0 to 1), y = way down or along. See `flutter` in materials.js. */
export function flying(n, m, at, free) { const g = new THREE.BufferGeometry(), P = [], U = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m; P.push(...at(u, v)); U.push(1000 + free(u, v), u); if (i && j) { const a = (i - 1) * (m + 1) + j - 1, c = i * (m + 1) + j - 1; I.push(a, a + 1, c, c, a + 1, c + 1); } } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
const PENNANT = flying(9, 2, (u, v) => [u * 1.5, 0.45 + (0.5 - v) * -0.9 * (1 - u) , 0.1 * u], (u) => u);
/** A square of cloth held along its upper edge. */
export const HUNG = flying(2, 3, (u, v) => [(u - 0.5) * 0.42, (0.5 - v) * 0.42, 0], (u, v) => v * 0.45);
/** Dhwaja: temple flag pole with saffron pennant. */
export function dhwaja(b, x, y, z, h = 5, color = C.saffron) {
  b.add(cyl(0.05, 0.08, 1, 6), 'gold', C.brass, { x, y, z, sy: h });
  b.add(PENNANT, 'cloth', color, { x: x + 0.05, y: y + h - 1, z, s: h * 0.2, ao: 0, uv: 'keep' });
  b.add(ball(0.1, 6, 5), 'gold', C.gold, { x, y: y + h, z });
}

/** Painted rangoli as a texture. */
export function drawRangoli(g, W, seed = 1, pal) {
  const r = rng(seed + 3), cols = pal || [['#ff5f7e', '#ffd93c', '#ffffff', '#12b886'], ['#ff8a1c', '#fff3d0', '#e0218a', '#3fa7ff'], ['#ffd93c', '#ff4d2d', '#ffffff', '#8a4de8']][seed % 3];
  g.clearRect(0, 0, W, W); g.translate(W / 2, W / 2);
  const ring = (n, R, len, wid, col) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * Math.PI * 2); g.beginPath(); g.moveTo(0, -R); g.quadraticCurveTo(wid, -R - len * 0.55, 0, -R - len); g.quadraticCurveTo(-wid, -R - len * 0.55, 0, -R); g.fillStyle = col; g.fill(); g.lineWidth = W * 0.006; g.strokeStyle = 'rgba(255,255,255,.92)'; g.stroke(); g.restore(); } };
  const n = 8 + 4 * Math.floor(r() * 2);
  ring(n, W * 0.3, W * 0.17, W * 0.09, cols[0]); ring(n, W * 0.2, W * 0.17, W * 0.07, cols[1]); ring(8, W * 0.08, W * 0.15, W * 0.06, cols[3]); ring(8, 0, W * 0.11, W * 0.045, cols[0]);
  g.fillStyle = cols[2]; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * W * 0.455, Math.sin(a) * W * 0.455, W * 0.012, 0, 7); g.fill(); }
  g.beginPath(); g.arc(0, 0, W * 0.03, 0, 7); g.fillStyle = '#ffd93c'; g.fill(); g.setTransform(1, 0, 0, 1, 0, 0);
}
export { bbox, lathe, cyl, cone, ball, torus, plane, disc, petal };
