// Geometry batching: hundreds of small parts become one mesh per material.
// Every part gets vertex colour, a cheap baked "ambient occlusion" gradient and box-projected UVs,
// so one tiny tiling detail texture works on everything.
import * as THREE from './three.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _n = new THREE.Vector3();
const _nm = new THREE.Matrix3(), _c = new THREE.Color(), _full = new THREE.Matrix4();

/** Middle of the solid cell of the leaf texture (see foliageDetail in materials.js). */
const SOLID = [0.875, 0.25];

export class Batch {
  /** `alias` sends one material key to another, for example { leaf: 'foliage' }. */
  constructor(alias = null) { this.groups = {}; this.stack = [new THREE.Matrix4()]; this.tint = null; this.alias = alias; }
  get top() { return this.stack[this.stack.length - 1]; }

  /** Run `fn` with everything it adds placed under this transform. */
  at(x, y, z, ry, scale, fn) {
    if (typeof ry === 'function') { fn = ry; ry = 0; scale = 1; }
    if (typeof scale === 'function') { fn = scale; scale = 1; }
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry || 0, 0)), _s.setScalar(scale));
    this.stack.push(new THREE.Matrix4().multiplyMatrices(this.top, _m));
    fn(this);
    this.stack.pop();
    return this;
  }

  /** World position of a local point under the current transform. */
  point(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.top); }

  /**
   * o.uv: 'box' (default) projects the detail texture; 'keep' uses the geometry's own uv; [u, v] gives every vertex one value.
   * On `foliage`, anything that is not marked `crown` gets the solid cell of the leaf texture, so only tree crowns are leafy.
   */
  add(geo, mat, color, o = {}) {
    mat = this.alias?.[mat] || mat;
    if (this.coarse && geo.userData.size) geo = plainBox(...geo.userData.size); // far away: no bevels
    const flat = Array.isArray(o.uv) ? o.uv : mat === 'foliage' && !o.crown && o.uv !== 'keep' ? SOLID : null, own = o.uv === 'keep' ? geo.attributes.uv : null, ph = o.phase || 0;
    const g = this.groups[mat] || (this.groups[mat] = { pos: [], nor: [], uv: [], col: [], idx: [], n: 0 });
    _m.compose(
      _p.set(o.x || 0, o.y || 0, o.z || 0),
      _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'YXZ')),
      _s.set((o.sx ?? 1) * (o.s ?? 1), (o.sy ?? 1) * (o.s ?? 1), (o.sz ?? 1) * (o.s ?? 1)),
    );
    _full.multiplyMatrices(this.top, _m);
    _nm.getNormalMatrix(_full);
    const P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color;
    const base = g.n, ao = o.ao ?? 0.32;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const y0 = geo.boundingBox.min.y, yh = Math.max(1e-4, geo.boundingBox.max.y - y0);
    _c.set(color);
    if (this.tint) _c.multiply(this.tint);
    const { r, g: gg, b } = _c;
    for (let i = 0; i < P.count; i++) {
      const ly = (P.getY(i) - y0) / yh;
      _v.fromBufferAttribute(P, i).applyMatrix4(_full);
      _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize();
      g.pos.push(_v.x, _v.y, _v.z);
      g.nor.push(_n.x, _n.y, _n.z);
      const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
      if (flat) g.uv.push(flat[0], flat[1]);
      else if (own) g.uv.push(own.getX(i), own.getY(i) + ph);
      else if (ay >= ax && ay >= az) g.uv.push(_v.x * 0.25, _v.z * 0.25);
      else if (ax >= az) g.uv.push(_v.z * 0.25, _v.y * 0.25);
      else g.uv.push(_v.x * 0.25, _v.y * 0.25);
      let k = 1 - ao * (1 - ly) * (1 - ly);
      if (_n.y < -0.5) k *= 0.62;
      if (C) g.col.push(r * k * C.getX(i), gg * k * C.getY(i), b * k * C.getZ(i));
      else g.col.push(r * k, gg * k, b * k);
    }
    if (geo.index) { const I = geo.index; for (let i = 0; i < I.count; i++) g.idx.push(base + I.getX(i)); }
    else for (let i = 0; i < P.count; i++) g.idx.push(base + i);
    g.n += P.count;
    return this;
  }

  /** Everything added so far as one reusable geometry with its colours inside. Add it back with { uv: 'keep', ao: 0 }. */
  bake() {
    const pos = [], nor = [], uv = [], col = [], idx = [];
    for (const g of Object.values(this.groups)) { const base = pos.length / 3; for (const [to, from] of [[pos, g.pos], [nor, g.nor], [uv, g.uv], [col, g.col]]) for (const v of from) to.push(v); for (const i of g.idx) idx.push(base + i); }
    this.groups = {}; const geo = new THREE.BufferGeometry();
    for (const [n, a, k] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    geo.setIndex(idx); return geo;
  }

  /** Build meshes. `mats` maps material key -> THREE.Material. */
  build(mats, { shadow = true, slices = 1, whole = [] } = {}) {
    const group = new THREE.Group();
    for (const key of Object.keys(this.groups)) {
      const g = this.groups[key];
      if (!g.n) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
      const nor = new Int8Array(g.n * 4), col = new Uint8Array(g.n * 4);
      for (let i = 0; i < g.n; i++) for (let j = 0; j < 3; j++) {
        nor[i * 4 + j] = Math.round(g.nor[i * 3 + j] * 127);
        col[i * 4 + j] = Math.min(255, Math.round(Math.sqrt(Math.max(0, g.col[i * 3 + j])) * 255));
      }
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
      geo.setIndex(g.n > 65535 ? new THREE.Uint32BufferAttribute(g.idx, 1) : new THREE.Uint16BufferAttribute(g.idx, 1));
      geo.computeBoundingSphere();
      for (const part of slices > 1 && !whole.includes(key) ? sliceByZ(geo, slices) : [geo]) {
        const mesh = new THREE.Mesh(part, mats[key] || mats.stone), lit = key !== 'glow';
        mesh.name = 'batch:' + key;
        mesh.castShadow = shadow && lit && key !== 'ground' && key !== 'land';
        mesh.receiveShadow = shadow && lit;
        group.add(mesh);
      }
    }
    this.groups = {};
    return group;
  }
}

/** Split a long mesh into depth slices that share vertex buffers, so slices off screen are skipped. */
function sliceByZ(geo, n) {
  const bb = geo.boundingBox || (geo.computeBoundingBox(), geo.boundingBox), P = geo.attributes.position, I = geo.index, z0 = bb.min.z, dz = (bb.max.z - z0) / n || 1;
  const bins = Array.from({ length: n }, () => []);
  for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); bins[Math.min(n - 1, Math.floor(((P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3 - z0) / dz))].push(a, b, c); }
  const v = new THREE.Vector3();
  return bins.filter((x) => x.length).map((idx) => {
    const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(P.count > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    const box = new THREE.Box3(); for (const i of idx) box.expandByPoint(v.fromBufferAttribute(P, i)); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return g;
  });
}

/* ------------------------------------------------ primitive geometry (cached, shared) */
const cache = new Map();
const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

const plainBox = (w, h, d) => memo(`pb${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0));
/** Box with bevelled edges, base at y=0. 24 vertices, reads much softer than a raw cube. */
export function bbox(w, h, d, bev = 0.06) {
  // Small parts skip the bevel: 12 triangles instead of 44, and nobody can tell.
  if (bev <= 0.03 || Math.max(w, h, d) < 0.7) return new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
  bev = Math.min(bev, w * 0.3, h * 0.3, d * 0.3);
  const H = [w / 2, h / 2, d / 2], pos = [], nor = [], idx = [];
  const id = (sx, sy, sz, ax) => (((sx > 0) << 2) | ((sy > 0) << 1) | (sz > 0)) * 3 + ax;
  for (let c = 0; c < 8; c++) for (let ax = 0; ax < 3; ax++) {
    const s = [c & 4 ? 1 : -1, c & 2 ? 1 : -1, c & 1 ? 1 : -1];
    const p = s.map((v, i) => v * (i === ax ? H[i] : H[i] - bev));
    pos.push(p[0], p[1] + H[1], p[2]);
    nor.push(ax === 0 ? s[0] : 0, ax === 1 ? s[1] : 0, ax === 2 ? s[2] : 0);
  }
  const V = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1] - H[1], pos[i * 3 + 2]);
  const tri = (a, b, c) => {
    const A = V(a), n = V(b).sub(A).cross(V(c).sub(A));
    if (n.dot(A.add(V(b)).add(V(c))) < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  const quad = (a, b, c, e) => { tri(a, b, c); tri(a, c, e); };
  const S = [-1, 1];
  for (let ax = 0; ax < 3; ax++) for (const s of S) {
    const k = (u, v) => { const t = [0, 0, 0]; t[ax] = s; t[(ax + 1) % 3] = u; t[(ax + 2) % 3] = v; return id(...t, ax); };
    quad(k(-1, -1), k(1, -1), k(1, 1), k(-1, 1));
  }
  for (let ax = 0; ax < 3; ax++) { const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3;
    for (const s1 of S) for (const s2 of S) {
      const k = (e, f) => { const t = [0, 0, 0]; t[ax] = e; t[a1] = s1; t[a2] = s2; return id(...t, f); };
      quad(k(-1, a1), k(1, a1), k(1, a2), k(-1, a2));
    } }
  for (const x of S) for (const y of S) for (const z of S) tri(id(x, y, z, 0), id(x, y, z, 1), id(x, y, z, 2));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  g.userData.size = [w, h, d];
  return g;
}

/** The part of a bevelled block that shows when it is set in the ground: `top` keeps the upper face only, otherwise the hidden underside goes. */
export const setIn = (w, h, d, bev, top = false) => memo(`si${w},${h},${d},${bev},${top}`, () => {
  const g = bbox(w, h, d, bev).clone(), P = g.attributes.position, I = g.index.array, keep = [], hi = h - bev * 1.01;
  for (let i = 0; i < I.length; i += 3) { const n = [0, 1, 2].filter((k) => P.getY(I[i + k]) > hi).length; if (top ? n === 3 : n > 0) keep.push(I[i], I[i + 1], I[i + 2]); }
  g.setIndex(keep); return g;
});

/** Surface of revolution from [radius, height] pairs. */
export const lathe = (pts, seg = 12) => {
  if (pts[0][1] > pts[pts.length - 1][1]) pts = [...pts].reverse(); // bottom-up keeps faces outward
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  return g;
};
export const cyl = (r1, r2, h, seg = 10) => memo(`c${r1},${r2},${h},${seg}`, () => new THREE.CylinderGeometry(r1, r2, h, seg).translate(0, h / 2, 0));
export const cone = (r, h, seg = 10) => memo(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0));
export const ball = (r, w = 10, h = 7) => memo(`s${r},${w},${h}`, () => new THREE.SphereGeometry(r, w, h));
export const ico = (r, d = 0) => memo(`i${r},${d}`, () => new THREE.IcosahedronGeometry(r, d));
export const torus = (r, t, a = 6, b = 16, arc = Math.PI * 2) => memo(`t${r},${t},${a},${b},${arc}`, () => new THREE.TorusGeometry(r, t, a, b, arc));
export const plane = (w, h) => memo(`p${w},${h}`, () => new THREE.PlaneGeometry(w, h));
export const disc = (r, s = 24) => memo(`d${r},${s}`, () => new THREE.CircleGeometry(r, s).rotateX(-Math.PI / 2));

/** Rough rock: jittered icosphere with flat facets. */
export const rock = (seed = 1) => memo('r' + seed, () => {
  const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    const h = Math.sin(v.x * 12.9 + v.y * 78.2 + v.z * 37.7 + seed * 4.1) * 43758.5, f = h - Math.floor(h);
    v.multiplyScalar(0.78 + f * 0.36); P.setXYZ(i, v.x, v.y * 0.8, v.z);
  }
  g.computeVertexNormals();
  return g;
});

/** Leaf / petal blade: a curved diamond, double sided. */
export const petal = (w = 0.5, l = 1, curl = 0.35) => memo(`pt${w},${l},${curl}`, () => {
  const g = new THREE.BufferGeometry();
  const p = [0, 0, 0, -w / 2, curl * 0.35 * l, l * 0.45, w / 2, curl * 0.35 * l, l * 0.45, 0, curl * 0.12 * l, l * 0.5, 0, curl * l, l];
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex([0, 1, 3, 0, 3, 2, 1, 4, 3, 3, 4, 2]);
  g.computeVertexNormals();
  return g;
});

/** Rounded lump with soft normals: tree crowns, granite boulders, animal bodies. 80 triangles, 42 vertices. */
export const lump = (seed = 1, rough = 0.3) => memo(`l${seed},${rough}`, () => {
  const src = new THREE.IcosahedronGeometry(1, 1).attributes.position, ids = new Map(), pos = [], idx = [];
  for (let i = 0; i < src.count; i++) {
    const p = [src.getX(i), src.getY(i), src.getZ(i)], k = p.map((v) => v.toFixed(3)).join();
    if (!ids.has(k)) { ids.set(k, pos.length / 3); const h = Math.abs(Math.sin(p[0] * 9.1 * seed + p[1] * 47.3 + p[2] * 23.9) * 437.5) % 1, f = 1 - rough / 2 + h * rough; pos.push(p[0] * f, p[1] * f, p[2] * f); }
    idx.push(ids.get(k));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
});

/** Small deterministic random generator so each episode always looks the same. */
export function rng(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  const f = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.sign = () => (f() < 0.5 ? -1 : 1);
  return f;
}
