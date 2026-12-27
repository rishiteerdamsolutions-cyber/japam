// Smooth modelling for living things: skins pulled over a spine, feathers, ears and hair.
// Every vertex can also carry a "rig" (which joint it hangs from), so the GPU can walk, graze and fly it.
import * as THREE from './three.js';

const V = THREE.Vector3, C0 = new THREE.Color(), C1 = new THREE.Color();
export const TAU = Math.PI * 2, PI = Math.PI;
const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** Colours are strings; 'A', 'B' and 'S' are cloth and skin tints that each instance fills in. */
/** K is hair and F the skin of a face; people.js colours those itself. */
const TINT = { A: 1, B: 2, S: 3, K: 4, F: 5 };

export class Form {
  /** `detail` scales how finely round things are cut. */
  constructor(detail = 1) { this.detail = detail; this.pos = []; this.nor = []; this.col = []; this.tint = []; this.a = []; this.b = []; this.c = []; this.idx = []; this.hair = []; this.fur = 0; this.rig = null; this.m = null; }
  get n() { return this.pos.length / 3; }
  /** Run `fn` for the left and right side. */
  both(fn) { for (const s of [1, -1]) fn(s); return this; }
  /** Place everything `fn` adds: { x, y, z, rx, ry, rz, s, sx, sy, sz }. */
  place(o, fn) { const old = this.m, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), k = o.s ?? 1; this.m = new THREE.Matrix4().compose(new V(o.x || 0, o.y || 0, o.z || 0), q, new V(k * (o.sx ?? 1), k * (o.sy ?? 1), k * (o.sz ?? 1))); if (old) this.m.premultiply(old); fn(this); this.m = old; return this; }
  /** Add raw triangles. `cols` one colour per vertex or a single colour. */
  mesh(P, idx, cols, o = {}) {
    const base = this.n, N = P.map(() => new V()), e1 = new V(), e2 = new V(); if (this.m) P = P.map((p) => p.clone().applyMatrix4(this.m)); const flip = this.m && this.m.determinant() < 0;
    for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]]; e1.subVectors(P[b], P[a]); e2.subVectors(P[c], P[a]); e1.cross(e2); if (flip) e1.negate(); N[a].add(e1); N[b].add(e1); N[c].add(e1); if (flip) this.idx.push(base + a, base + c, base + b); else this.idx.push(base + a, base + b, base + c); }
    if (o.weld) for (const [i, j] of o.weld) { N[i].add(N[j]); N[j].copy(N[i]); }
    const rig = o.rig ?? this.rig, fur = o.bare ? 0 : o.fur ?? this.fur;
    P.forEach((p, i) => { this.hair.push(fur);
      N[i].normalize(); this.pos.push(p.x, p.y, p.z); this.nor.push(N[i].x, N[i].y, N[i].z);
      let k = Array.isArray(cols) ? cols[i] : cols, lum = 1; if (Array.isArray(k)) [k, lum] = k; const t = typeof k === 'string' ? TINT[k] || 0 : 0; C0.set(t ? '#fff' : k); this.col.push(C0.r * lum, C0.g * lum, C0.b * lum); this.tint.push(t);
      const r = (typeof rig === 'function' ? rig(p, i) : rig) || {}, A = r.a || [0, 0, 0, 0], B = r.b || [0, 0, 0, 0], C = r.c || [0, 0, 0, 0]; this.a.push(...A); this.b.push(...B); this.c.push(...C);
    });
    return this;
  }
  /**
   * Skin over a spine. st: [[x, y, z, rx, ry, colour?], ...]; rx is the half width, ry the half height of each section.
   * paint(t, angle, point, normalised height) may return a colour; radial(angle, t) shapes the section; arc [a0, a1] leaves it open.
   */
  loft(st, o = {}) {
    const { sub = 2, up = [0, 1, 0], color = '#fff', paint, radial, arc, angles } = o, seg = angles ? angles.length : Math.max(5, Math.round((o.seg || 10) * this.detail)), open = !!arc, m = st.length, R = [], hint = new V(...up);
    const step = Math.max(1, Math.round(sub * Math.min(1, this.detail * 1.2))), at = (i, k) => st[Math.max(0, Math.min(m - 1, i))][k];
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < step + (i === m - 2 ? 1 : 0); j++) { const t = j / step, v = [0, 1, 2, 3, 4].map((k) => cat(at(i - 1, k), at(i, k), at(i + 1, k), at(i + 2, k), t)); v[3] = Math.max(0.0005, v[3]); v[4] = Math.max(0.0005, v[4]); const ca = st[i][5] || color, cb = st[Math.min(m - 1, i + 1)][5] || color; R.push({ v, col: ca === cb || TINT[ca] || TINT[cb] ? (t < 0.5 ? ca : cb) : '#' + C0.set(ca).lerp(C1.set(cb), t).getHexString(), t: (i + t) / (m - 1) }); }
    const P = [], cols = [], idx = [], T = new V(), X = new V(), Y = new V(), w = open ? seg + 1 : seg;
    R.forEach((r, j) => {
      const p = R[Math.max(0, j - 1)].v, q = R[Math.min(R.length - 1, j + 1)].v; T.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(); X.crossVectors(hint, T).normalize(); Y.crossVectors(T, X);
      for (let i = 0; i < w; i++) { const a = angles ? angles[i] : open ? arc[0] + ((arc[1] - arc[0]) * i) / seg : (i / seg) * TAU, k = radial ? radial(a, r.t) : 1, c = Math.cos(a) * r.v[3] * k, s = Math.sin(a) * r.v[4] * k, pt = new V(r.v[0] + X.x * c + Y.x * s, r.v[1] + X.y * c + Y.y * s, r.v[2] + X.z * c + Y.z * s); P.push(pt); cols.push(paint?.(r.t, a, pt, Math.sin(a)) || r.col); }
    });
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < (open ? seg : w); i++) { const a = j * w + i, b = j * w + ((i + 1) % w); idx.push(a, b, a + w, b, b + w, a + w); }
    if (!open && o.cap !== false) for (const e of [0, R.length - 1]) { const c = P.length, r = R[e].v; P.push(new V(r[0], r[1], r[2])); cols.push(cols[e * w]); for (let i = 0; i < w; i++) { const a = e * w + i, b = e * w + ((i + 1) % w); e ? idx.push(a, b, c) : idx.push(b, a, c); } }
    const rig = o.rig ?? this.rig, tOf = (i) => (i < R.length * w ? R[(i / w) | 0].t : i === R.length * w ? 0 : 1);
    return this.mesh(P, idx, cols, { bare: o.bare, rig: typeof rig === 'function' ? (p, i) => rig(p, tOf(i)) : rig });
  }
  /** Ellipsoid. */
  egg(x, y, z, sx, sy, sz, color, o = {}) {
    const w = Math.max(5, Math.round((o.w || 8) * this.detail)), h = Math.max(3, Math.round((o.h || 5) * this.detail)), P = [], idx = [], cols = [], e = new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ');
    for (let j = 0; j <= h; j++) for (let i = 0; i < w; i++) { const f = (j / h) * PI, a = (i / w) * TAU, p = new V(Math.sin(f) * Math.cos(a), Math.cos(f), Math.sin(f) * Math.sin(a)); cols.push(o.paint?.(p) || color); P.push(new V(p.x * sx, p.y * sy, p.z * sz).applyEuler(e).add(new V(x, y, z))); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * w + i, b = j * w + ((i + 1) % w); idx.push(a, b, a + w, b, b + w, a + w); }
    return this.mesh(P, idx, cols, { bare: !o.fur, ...o });
  }
  /** Cloth: a grid of points [row][column], turned so that it faces away from `from`. paint(t, u) gives the colour. */
  sheet(rows, paint, o = {}) {
    const m = rows[0].length, P = rows.flat(), idx = [], cols = [], c = o.from || new V(0, 0, 0), a = new V(), b = new V(); let sum = 0;
    rows.forEach((row, j) => row.forEach((_, i) => { cols.push(paint(j / (rows.length - 1), (i / (m - 1)) * 2 - 1)); if (i < m - 1 && j < rows.length - 1) { const k = j * m + i; idx.push(k, k + m, k + 1, k + 1, k + m, k + m + 1); a.subVectors(P[k + m], P[k]).cross(b.subVectors(P[k + 1], P[k])); sum += a.x * (P[k].x - c.x) + a.z * (P[k].z - c.z); } }));
    if (sum < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    const w = P.length / rows.length, rig = o.rig ?? this.rig; return this.mesh(P, idx, cols, { rig: typeof rig === 'function' ? (p, i) => rig(p, ((i / w) | 0) / (rows.length - 1)) : rig });
  }
  /** Leaf, ear or feather: grows from the origin along +z, faces +y. shape(t) is the half width. */
  blade(o) {
    const { l = 1, w = 0.3, cup = 0, curl = 0, rows = 4, cols = 2, shape = (t) => Math.sin(PI * Math.pow(t, 0.8)) + 0.12 * (1 - t), color = '#fff', tip = color, paint } = o, P = [], idx = [], C = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const t = j / rows, u = (i / cols) * 2 - 1, hw = (w / 2) * shape(t); P.push(new V(u * hw, cup * hw * u * u + curl * l * t * t, l * t)); C.push(paint?.(t, u) || (color === tip ? color : '#' + C0.set(color).lerp(C1.set(tip), t).getHexString())); if (i < cols && j < rows) { const k = j * (cols + 1) + i; idx.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2); } }
    return this.place(o, () => this.mesh(P, idx, C, o));
  }
  /** Finished geometry. `fur` puts the length of the coat in the fourth part of the colour (there is no room for one more attribute). `rig` keeps the joint attributes, `tint` the cloth codes. */
  build({ rig = true, tint = false, shade = 0.3, fur = false } = {}) {
    const g = new THREE.BufferGeometry(), at = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    let hi = 0; for (let i = 1; i < this.pos.length; i += 3) hi = Math.max(hi, this.pos[i]);
    // a little darker towards the ground and underneath, as if lit by the sky
    for (let i = 0; i < this.n; i++) { const k = 1 - shade * Math.max(0, -this.nor[i * 3 + 1]) - shade * 0.5 * Math.pow(1 - Math.min(1, Math.max(0, this.pos[i * 3 + 1] / (hi || 1))), 2); for (let j = 0; j < 3; j++) this.col[i * 3 + j] *= k; }
    at('position', this.pos, 3); at('normal', this.nor, 3); if (fur) at('color', this.hair.flatMap((h, i) => [this.col[i * 3], this.col[i * 3 + 1], this.col[i * 3 + 2], h]), 4); else at('color', this.col, 3); if (tint) at('aTint', this.tint, 1); if (rig) { at('rigA', this.a, 4); at('rigB', this.b, 4); at('rigC', this.c, 4); }
    g.setIndex(this.idx); return g;
  }
}

/** Stone broken along flat planes, not a blob. `fine` 2 for rocks beside the path, 1 for small or distant ones. */
const rocks = new Map();
export function crag(seed = 1, fine = 2) {
  const key = seed + '/' + fine; if (rocks.has(key)) return rocks.get(key);
  let s = (seed * 7919 + 17) >>> 0; const r = () => ((s = (s * 48271) % 2147483647) / 2147483647); r(); r();
  const cuts = Array.from({ length: 13 }, () => { const n = new V(r() * 2 - 1, r() * 1.7 - 0.7, r() * 2 - 1).normalize(); return { n, d: 0.58 + r() * 0.3 }; }), src = new THREE.IcosahedronGeometry(1, fine).attributes.position, pos = [], col = [], nor = [], v = [new V(), new V(), new V()], n = new V(), m = new V(), wob = (p) => Math.sin(p.x * 7.1 + seed) * Math.sin(p.y * 8.3 + seed * 2) * Math.sin(p.z * 6.7 + seed * 3);
  const shape = (p) => { for (const c of cuts) { const over = p.dot(c.n) - c.d; if (over > 0) p.addScaledVector(c.n, -over * 0.94); } return p.multiplyScalar(1 + wob(p) * 0.05); };
  for (let i = 0; i < src.count; i += 3) {
    v.forEach((p, k) => shape(p.fromBufferAttribute(src, i + k))); n.crossVectors(m.subVectors(v[1], v[0]), v[2].clone().sub(v[0])).normalize();
    for (const p of v) { const near = cuts.reduce((b, c) => { const e = Math.abs(p.dot(c.n) - c.d); return e < b.e ? { e, c } : b; }, { e: 9, c: null }), flat = near.c && n.dot(near.c.n) > 0.9 ? near.c.n : n; nor.push(flat.x, flat.y, flat.z); pos.push(p.x, p.y, p.z); const k = 0.8 + 0.3 * Math.max(0, n.y) + 0.12 * wob(p.clone().multiplyScalar(2.3)) - 0.12 * Math.max(0, -p.y) + (Math.sin(p.y * 17 + p.x * 3 + seed) > 0.72 ? -0.09 : 0); col.push(k, k * 0.99, k * 0.97); }
  }
  const g = new THREE.BufferGeometry(); for (const [a, d] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(a, new THREE.Float32BufferAttribute(d, 3)); rocks.set(key, g); return g;
}
