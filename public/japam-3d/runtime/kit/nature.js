// Trees, rocks, mountains, boats, cows, houses.
import * as THREE from './three.js';
import { plane, bbox, lathe, cyl, cone, ball, torus, petal, rock, ico, rng } from './batch.js';
import { C } from './temple.js';

let crownG;
const crown = () => crownG || (crownG = [1, 2, 3].map((s) => { const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), h = Math.abs(Math.sin(x * 9.1 * s + y * 47.3 + z * 23.9) * 437.5) % 1, k = 0.82 + h * 0.34; P.setXYZ(i, x * k, y * k * 0.82, z * k); } g.computeVertexNormals(); return g; }));

export function tree(b, x, y, z, r, o = {}) {
  if (b.grove) return b.grove(b, x, y, z, r, o); // trees with real leaves, where the scene has the leaf texture
  const { s = 1, leaf = '#4d8a3a', trunk = '#6b4a30', kind = 'round' } = o, g = crown(), c = new THREE.Color();
  b.at(x, y, z, r() * 6, s, () => {
    const vary = (k) => c.set(leaf).offsetHSL((r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.08).multiplyScalar(k).clone();
    if (kind === 'pine') {
      b.add(cyl(0.1, 0.2, 1.4, 6), 'plain', trunk);
      for (let i = 0; i < 4; i++) b.add(cone(1.25 - i * 0.26, 1.5, 7), 'leaf', vary(0.85 + i * 0.07), { y: 0.9 + i * 0.85, ry: i, ao: 0.55 });
      if (o.snow) for (let i = 0; i < 4; i++) b.add(cone(0.78 - i * 0.16, 0.7, 7), 'leaf', '#eef4fa', { y: 1.74 + i * 0.85, ry: i, ao: 0.1 });
    } else if (kind === 'banyan') {
      b.add(cyl(0.34, 0.62, 2.2, 8), 'plain', trunk);
      for (let i = 0; i < 6; i++) { const a = i * 1.05; b.add(cyl(0.05, 0.08, 2.4, 5), 'plain', trunk, { x: Math.cos(a) * (1 + r() * 0.9), z: Math.sin(a) * (1 + r() * 0.9) }); b.add(cyl(0.08, 0.2, 1.7, 5), 'plain', trunk, { y: 1.7, rz: Math.cos(a) * -0.95, rx: Math.sin(a) * 0.95 }); }
      for (let i = 0; i < 9; i++) { const a = i * 0.75, q = i < 7 ? 1.75 : 0.5; b.add(g[i % 3], 'leaf', vary(0.8 + r() * 0.35), { x: Math.cos(a) * q, y: 3.1 + r() * 0.9, z: Math.sin(a) * q, s: 1.1 + r() * 0.45, ao: 0.6 }); }
    } else {
      b.add(cyl(0.11, 0.2, 1.8, 6), 'plain', trunk, { rz: (r() - 0.5) * 0.15 });
      for (let i = 0; i < 4; i++) b.add(g[i % 3], 'leaf', vary(0.85 + r() * 0.3), { x: (r() - 0.5) * 1.3, y: 2.1 + i * 0.34, z: (r() - 0.5) * 1.3, s: 1.0 - i * 0.12, ao: 0.6 });
      if (o.bloom) for (let i = 0; i < 14; i++) { const a = r() * 6.3, e = r() * 1.6 - 0.2; b.add(ball(0.11, 5, 4), 'plain', o.bloom, { x: Math.cos(a) * Math.cos(e) * 1.25, y: 2.6 + Math.sin(e) * 1.1, z: Math.sin(a) * Math.cos(e) * 1.25 }); }
    }
  });
}
/** `leaf`: feathered leaf for batches that have the leaf texture (see flora.js). */
export function palm(b, x, y, z, r, s = 1, leaf = b.frond, up = 1) {
  b.at(x, y, z, r() * 6, s, () => {
    const lean = 0.05 + r() * 0.12; let px = 0, py = 0;
    for (let i = 0; i < 5; i++) { b.add(cyl(0.13 - i * 0.012, 0.16 - i * 0.012, 1.1 * up + 0.05, 6), 'plain', i % 2 ? '#8a6a48' : '#7c5d3f', { x: px, y: py, rz: -lean * i }); px += Math.sin(lean * i) * 1.1 * up; py += Math.cos(lean * i) * 1.1 * up; }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, l = 1.9 + r() * 0.5; if (leaf) for (const up of b.coarse || i % 2 ? [0] : [0, 0.55]) b.add(leaf, 'foliage', i % 2 ? '#74ac4c' : '#5c9640', { x: px, y: py + up * 0.12, z: 0, ry: a + up * 0.6, rx: -up, s: l * (up ? 0.86 : 1.06), uv: 'keep', ao: 0 }); else b.add(frond(), 'leaf', i % 2 ? '#5c9440' : '#467d36', { x: px, y: py, z: 0, ry: a, s: l, ao: 0 }); }
    // coconuts in bunches under the crown, resting against the trunk; the young ones are green
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, k = 0.11 + (i % 3) * 0.018; b.add(ball(1, 7, 5), leaf ? 'foliage' : 'plain', ['#8f9a3c', '#a8923a', '#7f8f3a', '#8a5f30'][i % 4], { x: px + Math.cos(a) * (0.2 + (i % 2) * 0.06), y: py - 0.3 - (i % 3) * 0.15, z: Math.sin(a) * (0.17 + (i % 2) * 0.05), sx: k, sy: k * 1.28, sz: k, rx: Math.sin(a) * 0.35, rz: -Math.cos(a) * 0.35, ao: 0.35 }); }
  });
}
let frondG;
function frond() {
  if (frondG) return frondG;
  const p = [], id = [], n = 6;
  for (let i = 0; i <= n; i++) { const t = i / n, w = 0.2 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12)), y = 0.32 * t - 0.95 * t * t; p.push(-w, y - w * 0.55, t, 0, y, t, w, y - w * 0.55, t); if (i < n) { const k = i * 3; id.push(k, k + 1, k + 3, k + 1, k + 4, k + 3, k + 1, k + 2, k + 4, k + 2, k + 5, k + 4); } }
  frondG = new THREE.BufferGeometry(); frondG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); frondG.setIndex(id); frondG.computeVertexNormals(); return frondG;
}
/** Broad banana leaf along +z: rises, arches over and droops, with a pale rib and soft ribs across. */
let bananaG; function bananaLeaf() { if (bananaG) return bananaG; const P = [], N = [], C = [], I = [], n = 9; for (let j = 0; j <= n; j++) { const t = j / n, bl = Math.max(0, (t - 0.14) / 0.86), w = t < 0.14 ? 0.03 : 0.03 + 0.27 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(bl, 0.72) * 0.97 + 0.03)), 0.7), y = 0.95 * t - 1.05 * t * t, z = t * (1 - 0.18 * t); for (let i = 0; i <= 4; i++) { const u = i / 2 - 1, k = i === 2 ? 1.45 : 0.86 + 0.2 * (j % 2) + 0.1 * t; P.push(u * w, y - Math.abs(u) * w * 0.32 + (i === 2 ? -0.012 : 0) + (j % 2 ? 0.012 : 0) * Math.abs(u), z); N.push(u * 0.45, 0.85, 0.25); C.push(k * (i === 2 ? 1.1 : 1), k, k * (i === 2 ? 0.8 : 1)); if (i < 4 && j < n) { const a = j * 5 + i; I.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); } } } bananaG = new THREE.BufferGeometry(); for (const [m, d] of [['position', P], ['normal', N], ['color', C]]) bananaG.setAttribute(m, new THREE.Float32BufferAttribute(d, 3)); bananaG.setIndex(I); return bananaG; }
export function banana(b, x, y, z, r, s = 1) { b.at(x, y, z, r() * 6, s, () => { b.add(cyl(0.085, 0.15, 1.5, 9), 'plain', '#93a65a'); for (let i = 0; i < 4; i++) b.add(cyl(0.03, 0.05, 0.5, 5), 'leaf', '#86a84c', { x: Math.cos(i * 1.6) * 0.05, y: 1.35, z: Math.sin(i * 1.6) * 0.05, rz: -Math.cos(i * 1.6) * 0.2, rx: Math.sin(i * 1.6) * 0.2 }); for (let i = 0; i < 8; i++) b.add(bananaLeaf(), 'leaf', i % 2 ? '#7cb246' : '#62a03c', { y: 1.42 + (i % 3) * 0.08, ry: i * 0.82 + r() * 0.2, rx: 0.1 - (i % 3) * 0.32, s: 1.75 + (i % 2) * 0.25, ao: 0 }); }); }
export function bush(b, x, y, z, r, color = '#5a8f3c', bloom) { const g = crown(); for (let i = 0; i < 3; i++) b.add(g[i], 'leaf', new THREE.Color(color).multiplyScalar(0.8 + r() * 0.4), { x: x + (r() - 0.5) * 0.9, y: y + 0.28, z: z + (r() - 0.5) * 0.9, s: 0.4 + r() * 0.3, ao: 0.6 }); if (bloom) for (let i = 0; i < 6; i++) b.add(ball(0.07, 5, 4), 'plain', bloom, { x: x + (r() - 0.5) * 1.3, y: y + 0.5 + r() * 0.3, z: z + (r() - 0.5) * 1.3 }); }
export function rocks(b, x, y, z, r, s = 1, color = '#8a7f78', n = 3) { for (let i = 0; i < n; i++) b.add(rock(1 + ((r() * 5) | 0)), 'stone', new THREE.Color(color).multiplyScalar(0.8 + r() * 0.35), { x: x + (r() - 0.5) * s * 1.8, y: y + 0.1 * s, z: z + (r() - 0.5) * s * 1.8, ry: r() * 6, sx: s * (0.5 + r() * 0.6), sy: s * (0.4 + r() * 0.7), sz: s * (0.5 + r() * 0.6), ao: 0.5 }); }

/** Mountain with vertex-coloured snow line. */
export function mountain(b, x, y, z, w, h, r, o = {}) {
  const { base = '#6f7f94', cap = '#f6f8fc', snow = 0.5 } = o, seg = 44, rings = 16, pos = [], col = [], idx = [], A = new THREE.Color(base), B = new THREE.Color(cap), c = new THREE.Color(), sd = r() * 9, tri = (v) => 1 - Math.abs((v - Math.floor(v)) * 2 - 1);
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const t = j / rings, a = (i / seg) * Math.PI * 2, u = a / (Math.PI * 2), warp = 0.35 * Math.sin(t * 5 + sd), spur = tri(u * 5 + sd + warp * 0.3) * 0.55 + tri(u * 11 + sd * 2 + t * 1.6) * 0.28 + tri(u * 23 + sd * 3 - t * 2.2) * 0.17; // spurs and gullies that wander as they fall
    const out = Math.pow(1 - t, 0.82), k = out * (0.74 + spur * 0.5) + (t > 0.98 ? 0 : 0.012), yy = t * t * 0.25 + t * 0.75 + (t < 0.97 ? (spur - 0.5) * 0.2 * out * (0.4 + t) : 0); pos.push(Math.cos(a) * k + 0.1 * Math.sin(t * 4 + sd) * out, yy, Math.sin(a) * k);
    if (snow > 1) c.copy(A).multiplyScalar(0.72 + spur * 0.5); else c.lerpColors(A, B, THREE.MathUtils.smoothstep(t + (spur - 0.5) * 0.4, snow, snow + 0.14)); col.push(c.r, c.g, c.b); if (i < seg && j < rings) { const p = j * (seg + 1) + i, q = p + seg + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const N1 = g.attributes.normal; for (let j = 0; j <= rings; j++) { const p = j * (seg + 1), q = p + seg; const v = new THREE.Vector3(N1.getX(p) + N1.getX(q), N1.getY(p) + N1.getY(q), N1.getZ(p) + N1.getZ(q)).normalize(); N1.setXYZ(p, v.x, v.y, v.z); N1.setXYZ(q, v.x, v.y, v.z); }
  b.add(g, 'plain', '#ffffff', { x, y, z, sx: w, sy: h, sz: w, ao: 0.1, ry: r() * 6 });
}

export function boat(b, x, y, z, ry, s = 1, color = '#8a4a26') {
  b.at(x, y, z, ry, s, () => {
    const g = new THREE.CylinderGeometry(1, 0.55, 0.5, 12, 1, true).scale(0.62, 1, 2.1); b.add(g, 'cloth', color, { y: 0.15, ao: 0.4 });
    b.add(bbox(0.66, 0.06, 2.0, 0.02), 'plain', C.wood, { y: 0.1 }); b.add(torus(1, 0.05, 4, 16), 'plain', C.saffron, { y: 0.4, rx: Math.PI / 2, sx: 0.62, sy: 2.1 });
    for (const q of [-0.7, 0.7]) for (const e of [-1, 1]) b.add(cyl(0.03, 0.03, 1, 4), 'plain', C.wood, { x: e * 0.4, y: 0.3, z: q });
    b.add(new THREE.CylinderGeometry(0.62, 0.62, 1.7, 10, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), 'cloth', C.saffron, { y: 0.95, ao: 0, sy: 0.55 });
  });
}

export function cow(b, x, y, z, ry, s = 1, color = '#f1e6d4') {
  b.at(x, y, z, ry, s, () => {
    b.add(ball(1, 12, 8), 'plain', color, { y: 0.95, sx: 0.36, sy: 0.38, sz: 0.74, ao: 0.35 }); b.add(ball(1, 8, 6), 'plain', color, { y: 1.3, z: 0.3, sx: 0.16, sy: 0.18, sz: 0.22 });
    b.add(cyl(0.13, 0.2, 0.5, 8), 'plain', color, { y: 1.05, z: 0.55, rx: 0.75 }); b.add(ball(1, 9, 7), 'plain', color, { y: 1.42, z: 0.98, sx: 0.15, sy: 0.16, sz: 0.25, rx: 0.3 }); b.add(ball(0.1, 7, 5), 'plain', '#d8a08a', { y: 1.35, z: 1.19 });
    for (const e of [-1, 1]) { b.add(cone(0.04, 0.3, 6), 'gold', C.gold, { x: e * 0.1, y: 1.55, z: 0.9, rz: -e * 0.45 }); b.add(petal(0.4, 1, 0), 'cloth', color, { x: e * 0.12, y: 1.47, z: 0.88, ry: e * 1.4, s: 0.26 }); b.add(ball(0.022, 5, 4), 'plain', '#160c08', { x: e * 0.13, y: 1.46, z: 1.05 }); for (const q of [-0.5, 0.5]) b.add(cyl(0.07, 0.055, 0.72, 6), 'plain', color, { x: e * 0.2, z: q, ao: 0.2 }); }
    b.add(torus(0.21, 0.05, 5, 12), 'plain', C.marigold, { y: 1.2, z: 0.66, rx: 0.7 }); b.add(cyl(0.02, 0.03, 0.7, 4), 'plain', color, { y: 0.5, z: -0.74 });
  });
}

const WALLS = ['#f2c14e', '#e9724c', '#5ab1a8', '#e8a0a8', '#7fa7d6', '#f0dfbd', '#c98bc0', '#9bc26a', '#efb27a'];
/** Painted town house. Front faces +z. Returns points for string lights. */
export function house(b, w, d, floors, r, o = {}) {
  const wall = o.wall || r.pick(WALLS), trim = o.trim || r.pick([C.white, C.cream, '#fbe6b0']), door = r.pick(['#1f6f78', '#7a2a1c', '#3a5a9a', '#5b3a1e']), H = 2.7;
  for (let f = 0; f < floors; f++) {
    const y = f * H, ww = w - f * 0.25, dd = d - (f ? 0.6 : 0);
    b.add(bbox(ww, H, dd, 0.05), 'plain', wall, { y, z: f ? -0.3 : 0, ao: f ? 0.15 : 0.35 });
    b.add(bbox(ww + 0.3, 0.18, dd + 0.35, 0.05), 'plain', trim, { y: y + H - 0.1, z: f ? -0.3 : 0 });
    const n = Math.max(2, Math.round(w / 1.9)), zf = d / 2 - (f ? 0.6 : 0);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * (ww - 0.4), isDoor = f === 0 && i === (n >> 1), lit = r() < 0.72;
      if (o.plain) { if (!lit) continue; b.add(plane(0.9, 1.2), 'glow', '#ffb95e', { x, y: y + 1.5, z: zf + 0.04, ao: 0 }); continue; }
      const wh = isDoor ? 1.95 : 1.15, yy = y + (isDoor ? 0.06 : 0.82), wd = isDoor ? 0.95 : 0.82;
      b.add(bbox(wd + 0.24, wh + 0.16, 0.12, 0.03), 'plain', trim, { x, y: yy - 0.06, z: zf });
      b.add(bbox(wd, wh, 0.1, 0.01), isDoor || !lit ? 'plain' : 'glow', isDoor ? door : lit ? r.pick(['#ffb95e', '#ffcf82', '#ff9d4a']) : '#33262c', { x, y: yy, z: zf + 0.05, ao: isDoor ? 0.2 : 0.35 });
      if (!isDoor) { b.add(bbox(0.05, wh, 0.05, 0.01), 'plain', door, { x, y: yy, z: zf + 0.11 }); b.add(bbox(wd + 0.4, 0.1, 0.42, 0.03), 'plain', trim, { x, y: yy + wh + 0.08, z: zf + 0.16 }); }
      else { b.add(cone(0.34, 0.3, 4), 'gold', C.brass, { x, y: yy + wh + 0.05, z: zf + 0.04, sz: 0.2, ry: 0 }); b.add(bbox(1.5, 0.16, 0.5, 0.04), 'stone', C.stone, { x, y: y, z: zf + 0.28 }); }
    }
    if (f && !o.plain && r() < 0.8) { b.add(bbox(ww * 0.86, 0.12, 0.85, 0.03), 'plain', trim, { y: y - 0.02, z: d / 2 - 0.25 }); b.add(bbox(ww * 0.86, 0.08, 0.07, 0.02), 'plain', door, { y: y + 0.82, z: d / 2 + 0.12 }); const k = Math.round(w * 1.2); for (let i = 0; i <= k; i++) b.add(bbox(0.05, 0.74, 0.05, 0.01), 'plain', door, { x: (i / k - 0.5) * ww * 0.84, y: y + 0.1, z: d / 2 + 0.12 }); }
  }
  const y = floors * H; b.add(bbox(w - floors * 0.25 + 0.2, 0.55, 0.14, 0.03), 'plain', trim, { y, z: d / 2 - (floors > 1 ? 0.62 : 0) });
  if (r() < 0.6) { b.add(bbox(1.5, 1.4, 1.4, 0.05), 'plain', wall, { x: w * 0.2, y, z: -d * 0.15 }); b.add(cyl(0.45, 0.45, 0.8, 9), 'plain', '#2f3338', { x: -w * 0.25, y, z: -d * 0.1 }); }
  if (r() < 0.5) { b.add(cyl(0.03, 0.03, 2, 4), 'plain', C.wood, { x: -w * 0.35, y, z: d * 0.2 }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0.7, 0, 1.1, 0.35, 0.1], 3)); g.setIndex([0, 1, 2]); g.computeVertexNormals(); b.add(g, 'cloth', C.saffron, { x: -w * 0.35, y: y + 1.3, z: d * 0.2, ao: 0 }); }
  if (o.shop) { const aw = r.pick([C.saffron, C.maroon, C.teal, C.blue]); const zz = d / 2; for (let i = 0; i < 6; i++) b.add(bbox(w * 0.155, 0.05, 1.3, 0.01), 'cloth', i % 2 ? C.white : aw, { x: ((i + 0.5) / 6 - 0.5) * w * 0.95, y: 2.35, z: zz + 0.62, rx: 0.32, ao: 0 }); b.add(bbox(w * 0.8, 0.75, 0.55, 0.05), 'plain', C.wood, { z: zz + 0.55 }); for (let i = 0; i < 9; i++) b.add(ball(0.13, 6, 4), 'plain', r.pick([C.marigold, C.yellow, '#d8452a', '#8cc04a', C.pink]), { x: ((i + 0.5) / 9 - 0.5) * w * 0.72, y: 0.84, z: zz + 0.55 }); }
  return y;
}
export { rng, ico, rock };
