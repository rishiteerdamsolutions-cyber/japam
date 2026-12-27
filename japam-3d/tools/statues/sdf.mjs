// Sculpting tools: signed distance shapes that melt into each other, a mesher that turns them into clean triangles,
// strips that are laid on a surface like sandal paste, and a small file writer. Used only by bake.mjs.
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]), norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smin = (a, b, k) => { if (k <= 0) return a < b ? a : b; const h = Math.max(k - Math.abs(a - b), 0) / k; return (a < b ? a : b) - h * h * h * k / 6; };
export const smax = (a, b, k) => -smin(-a, -b, k);

/* ---- shapes: each is a function (x, y, z) => distance, with .c and .r (a bounding ball) */
const tag = (f, c, r) => { f.c = c; f.r = r; return f; };
/** Rotation matrix rows from Euler angles in degrees, applied x, then y, then z. */
export function rot(rx = 0, ry = 0, rz = 0) {
  const d = Math.PI / 180, [a, b, c] = [rx * d, ry * d, rz * d], ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  return [[cb * cc, sa * sb * cc - ca * sc, ca * sb * cc + sa * sc], [cb * sc, sa * sb * sc + ca * cc, ca * sb * sc - sa * cc], [-sb, sa * cb, ca * cb]];
}
export const apply = (R, p) => [V.dot(R[0], p), V.dot(R[1], p), V.dot(R[2], p)];
export const ball = (c, r) => tag((x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r, c, r);
export function ell(c, r, e) {
  const R = e ? rot(...e) : null, [rx, ry, rz] = r, m = Math.min(rx, ry, rz);
  return tag((x, y, z) => {
    x -= c[0]; y -= c[1]; z -= c[2];
    if (R) { const a = R[0][0] * x + R[1][0] * y + R[2][0] * z, b = R[0][1] * x + R[1][1] * y + R[2][1] * z, d = R[0][2] * x + R[1][2] * y + R[2][2] * z; x = a; y = b; z = d; }
    const k0 = Math.hypot(x / rx, y / ry, z / rz); if (k0 < 1e-6) return -m;
    return (k0 * (k0 - 1)) / Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  }, c, Math.max(rx, ry, rz));
}
/** Tapered limb from a to b. `flat` squashes it along one axis. */
export function limb(a, b, r1, r2 = r1) {
  const d = V.sub(b, a), L2 = V.dot(d, d) || 1e-9, c = V.mix(a, b, 0.5), [ax, ay, az] = a, [dx, dy, dz] = d;
  return tag((x, y, z) => { x -= ax; y -= ay; z -= az; let t = (x * dx + y * dy + z * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(x - dx * t, y - dy * t, z - dz * t) - (r1 + (r2 - r1) * t); }, c, V.len(d) / 2 + Math.max(r1, r2));
}
export function box(c, h, r = 0.05, e) {
  const R = e ? (Array.isArray(e[0]) ? e : rot(...e)) : null;
  return tag((x, y, z) => {
    x -= c[0]; y -= c[1]; z -= c[2];
    if (R) { const a = R[0][0] * x + R[1][0] * y + R[2][0] * z, b = R[0][1] * x + R[1][1] * y + R[2][1] * z, d = R[0][2] * x + R[1][2] * y + R[2][2] * z; x = a; y = b; z = d; }
    const qx = Math.abs(x) - h[0] + r, qy = Math.abs(y) - h[1] + r, qz = Math.abs(z) - h[2] + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
  }, c, Math.hypot(...h));
}
export function ring(c, R0, r, e, sq = [1, 1]) {
  const R = rot(...(e || [0, 0, 0]));
  return tag((x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; const a = (R[0][0] * x + R[1][0] * y + R[2][0] * z) / sq[0], b = (R[0][1] * x + R[1][1] * y + R[2][1] * z) / sq[1], d = R[0][2] * x + R[1][2] * y + R[2][2] * z; return Math.hypot((Math.hypot(a, b) - R0) * Math.min(...sq), d) - r; }, c, R0 * Math.max(...sq) + r);
}
/** Smooth curve through points as a chain of limbs. */
export function curve(pts, n = 8) {
  const out = [], P = (i) => pts[clamp(i, 0, pts.length - 1)], w = pts[0].length;
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) {
    const t = k / n, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), q = [];
    for (let j = 0; j < w; j++) q.push(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)); out.push(q);
  }
  out.push([...pts[pts.length - 1]]); return out;
}
/** Melt shapes together. Items: shape, or [shape, k] with its own softness, or { cut: shape, k } to carve. Far shapes are skipped. */
export function melt(items, k = 0.15) {
  const L = items.flat(0).map((it) => (typeof it === 'function' ? { f: it, k } : Array.isArray(it) ? { f: it[0], k: it[1] } : { f: it.cut, k: it.k ?? k, cut: true }));
  let c = [0, 0, 0], n = 0; for (const it of L) if (!it.cut && it.f.c) { c = V.add(c, it.f.c); n++; } c = V.mul(c, 1 / (n || 1));
  let r = 0; for (const it of L) if (!it.cut) r = Math.max(r, V.len(V.sub(it.f.c, c)) + it.f.r);
  return tag((x, y, z) => {
    const far = Math.hypot(x - c[0], y - c[1], z - c[2]) - r; if (far > 1.2) return far;
    let d = 1e9;
    for (const it of L) {
      const f = it.f, b = Math.hypot(x - f.c[0], y - f.c[1], z - f.c[2]) - f.r;
      if (it.cut) { if (b < it.k + 0.05) d = smax(d, -f(x, y, z), it.k); } else if (b < d + it.k) d = smin(d, f(x, y, z), it.k);
    }
    return d;
  }, c, r);
}
/** Cheap smooth noise, about -1 to 1. */
export const wob = (x, y, z) => (Math.sin(x * 1.7 + y * 0.6 + 1.3) + Math.sin(y * 1.9 - z * 0.8 + 0.4) + Math.sin(z * 1.6 + x * 0.9 + 2.2)) / 3;
/** Cloth fold profile: round crests, tight valleys. 0 to 1. */
export const fold = (p) => { const s = Math.abs(Math.sin(p)); return Math.sqrt(s * s + 0.02) - 0.14; };

export function grad(f, x, y, z, e = 0.004) { return V.norm([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]); }

/* ---- mesher: naive surface nets on a sparse grid, then every vertex is pushed exactly onto the surface */
export function mesh(f, lo, hi, h, { lip = 1.35 } = {}) {
  const N = [0, 1, 2].map((i) => Math.max(2, Math.ceil((hi[i] - lo[i]) / h) + 1)), [nx, ny, nz] = N, B = 8, val = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => i + nx * (j + ny * k);
  const R = (B * h * Math.sqrt(3)) / 2 * lip + h;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = f(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h);
    if (Math.abs(c) > R) { for (let c3 = k; c3 < Math.min(nz, k + B); c3++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) val[id(a, b, c3)] = c; continue; }
    for (let c3 = k; c3 < Math.min(nz, k + B); c3++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) val[id(a, b, c3)] = f(lo[0] + a * h, lo[1] + b * h, lo[2] + c3 * h);
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { v[q] = val[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue; let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    vid[id(i, j, k)] = pos.length / 3; let p = [lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h];
    for (let s = 0; s < 3; s++) { const d = f(...p); if (Math.abs(d) < 1e-4) break; const g = grad(f, ...p); p = V.sub(p, V.mul(g, clamp(d, -h * 0.5, h * 0.5) * 0.9)); }
    pos.push(...p);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = val[id(i, j, k)] < 0;
    if (s !== val[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], !s);
    if (s !== val[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], !s);
    if (s !== val[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], !s);
  }
  return { pos, idx };
}

/** Drop crumbs: loose pieces with under 2% of the triangles. */
function whole({ pos, idx }) {
  const p = Int32Array.from({ length: pos.length / 3 }, (_, i) => i), root = (i) => { while (p[i] !== i) { p[i] = p[p[i]]; i = p[i]; } return i; }; for (let i = 0; i < idx.length; i += 3) { const a = root(idx[i]); p[root(idx[i + 1])] = a; p[root(idx[i + 2])] = a; }
  const n = new Map(); for (let i = 0; i < idx.length; i += 3) { const r = root(idx[i]); n.set(r, (n.get(r) || 0) + 1); } const min = idx.length / 150, out = []; for (let i = 0; i < idx.length; i += 3) if (n.get(root(idx[i])) >= min) out.push(idx[i], idx[i + 1], idx[i + 2]); return { pos, idx: out };
}
/** Quadric edge-collapse: fewer triangles where the surface is flat. `max` is the largest allowed error. */
export function decimate({ pos, idx }, target, max = 1e9, f = null) {
  const n = pos.length / 3, P = Float64Array.from(pos), Q = new Float64Array(n * 10), T = Int32Array.from(idx), nt = T.length / 3, alive = new Uint8Array(nt).fill(1), vt = Array.from({ length: n }, () => []), ver = new Int32Array(n), dead = new Uint8Array(n);
  const addQ = (i, a, b, c, d, w) => { const o = i * 10; Q[o] += w * a * a; Q[o + 1] += w * a * b; Q[o + 2] += w * a * c; Q[o + 3] += w * a * d; Q[o + 4] += w * b * b; Q[o + 5] += w * b * c; Q[o + 6] += w * b * d; Q[o + 7] += w * c * c; Q[o + 8] += w * c * d; Q[o + 9] += w * d * d; };
  const g = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], ek = (a, b) => (a < b ? a * n + b : b * n + a), edges = new Map();
  for (let t = 0; t < nt; t++) {
    const [a, b, c] = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], pa = g(a), nn = V.cross(V.sub(g(b), pa), V.sub(g(c), pa)), l = V.len(nn); vt[a].push(t); vt[b].push(t); vt[c].push(t);
    if (l > 1e-14) { const u = V.mul(nn, 1 / l), d = -V.dot(u, pa); for (const v of [a, b, c]) addQ(v, ...u, d, l); }
    for (const [x, y] of [[a, b], [b, c], [c, a]]) { const k = ek(x, y), e = edges.get(k); e ? e.n++ : edges.set(k, { a: x, b: y, n: 1, t }); }
  }
  for (const e of edges.values()) if (e.n === 1) { const pa = g(e.a), ed = V.sub(g(e.b), pa), t = e.t * 3, nn = V.cross(V.sub(g(T[t + 1]), g(T[t])), V.sub(g(T[t + 2]), g(T[t]))), u = V.norm(V.cross(ed, nn)), d = -V.dot(u, pa), w = V.dot(ed, ed) * 200; addQ(e.a, ...u, d, w); addQ(e.b, ...u, d, w); }
  const err = (q, x, y, z) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  const heap = [], up = (i) => { const e = heap[i]; while (i) { const p = (i - 1) >> 1; if (heap[p].c <= e.c) break; heap[i] = heap[p]; i = p; } heap[i] = e; };
  const pop = () => { const r = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].c < heap[c].c) c++; if (heap[c].c >= e.c) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return r; };
  const push = (a, b) => {
    const q = new Float64Array(10); for (let i = 0; i < 10; i++) q[i] = Q[a * 10 + i] + Q[b * 10 + i];
    const [A, B, C, , D, E, , F] = q, det = A * (D * F - E * E) - B * (B * F - E * C) + C * (B * E - D * C), pa = g(a), pb = g(b); let best = null, bc = 1e30; const cand = [pa, pb, V.mix(pa, pb, 0.5)];
    if (Math.abs(det) > 1e-12) { const r = [-q[3], -q[6], -q[8]], x = (r[0] * (D * F - E * E) - B * (r[1] * F - E * r[2]) + C * (r[1] * E - D * r[2])) / det, y = (A * (r[1] * F - E * r[2]) - r[0] * (B * F - E * C) + C * (B * r[2] - r[1] * C)) / det, z = (A * (D * r[2] - r[1] * E) - B * (B * r[2] - r[1] * C) + r[0] * (B * E - D * C)) / det, m = V.mix(pa, pb, 0.5); if (V.len(V.sub([x, y, z], m)) < V.len(V.sub(pa, pb))) cand.push([x, y, z]); }
    for (const p of cand) { const c = err(q, ...p); if (c < bc) { bc = c; best = p; } }
    const L = V.sub(pa, pb); heap.push({ a, b, p: best, c: Math.max(0, bc) + V.dot(L, L) * 1e-7, va: ver[a], vb: ver[b] }); up(heap.length - 1);
  };
  for (const e of edges.values()) push(e.a, e.b); let live = nt; edges.clear();
  while (live > target && heap.length) {
    const e = pop(); if (e.c > max) break; const { a, b } = e; if (dead[a] || dead[b] || ver[a] !== e.va || ver[b] !== e.vb) continue;
    const around = (v) => { const s = new Set(); for (const t of vt[v]) if (alive[t]) for (let i = 0; i < 3; i++) if (T[t * 3 + i] !== v) s.add(T[t * 3 + i]); return s; }, na = around(a), nb = around(b); let common = 0; for (const x of na) if (nb.has(x)) common++; if (common > 2) continue;
    let bad = false; for (const v of [a, b]) for (const t of vt[v]) { if (!alive[t]) continue; const tr = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; if (tr.includes(a) && tr.includes(b)) continue; const o = tr.map(g), w = tr.map((x, i) => (x === v ? e.p : o[i])), n0 = V.cross(V.sub(o[1], o[0]), V.sub(o[2], o[0])), n1 = V.cross(V.sub(w[1], w[0]), V.sub(w[2], w[0])); if (V.dot(n0, n1) < 0.35 * V.len(n0) * V.len(n1)) { bad = true; break; } } if (bad) continue;
    P.set(e.p, a * 3); for (let i = 0; i < 10; i++) Q[a * 10 + i] += Q[b * 10 + i]; dead[b] = 1; ver[a]++;
    for (const t of vt[b]) { if (!alive[t]) continue; const o = t * 3, has = T[o] === a || T[o + 1] === a || T[o + 2] === a; if (has) { alive[t] = 0; live--; } else { for (let i = 0; i < 3; i++) if (T[o + i] === b) T[o + i] = a; vt[a].push(t); } }
    vt[a] = vt[a].filter((t) => alive[t]); vt[b] = []; for (const x of around(a)) push(a, x);
  }
  const map = new Int32Array(n).fill(-1), op = [], oi = [];
  for (let t = 0; t < nt; t++) if (alive[t]) for (let i = 0; i < 3; i++) { const v = T[t * 3 + i]; if (map[v] < 0) { map[v] = op.length / 3; let p = g(v); if (f) for (let s = 0; s < 2; s++) { const d = f(...p); if (Math.abs(d) < 0.05) p = V.sub(p, V.mul(grad(f, ...p), d)); } op.push(...p); } oi.push(map[v]); }
  return { pos: op, idx: oi };
}

/** March from `o` along `d` until the surface is met. */
export function hit(f, o, d, max = 6) { let t = 0; for (let i = 0; i < 160; i++) { const p = V.add(o, V.mul(d, t)), s = f(...p); if (s < 0.0008) return p; t += Math.max(0.0015, s * 0.7); if (t > max) return null; } return null; }

/* ---- a statue is a set of vertex lists, one per material */
export class Statue {
  /** `detail` below 1 gives the lighter copy for phones. */
  constructor(detail = Statue.detail || 1) { this.detail = detail; this.g = {}; this.solids = []; this.tris = {}; }
  group(m) { return (this.g[m] ||= { pos: [], nor: [], col: [], ao: [], idx: [] }); }
  /** Sculpted part. color: [r,g,b] in 0..1 or (p, n) => rgb. */
  solid(name, mat, f, lo, hi, h, color, { tris = 1e9, err = 1e9, shade = f } = {}) {
    const raw = whole(mesh(f, lo, hi, h)), m = decimate(raw, tris * this.detail, err, f); this.tris[name] = [raw.idx.length / 3, m.idx.length / 3];
    const nor = []; for (let i = 0; i < m.pos.length; i += 3) nor.push(...grad(shade, m.pos[i], m.pos[i + 1], m.pos[i + 2], h * 0.35)); this.push(mat, m.pos, nor, m.idx, color); this.solids.push(f); return this;
  }
  /** For a copy that is only seen from afar: points closer than `cell` that face the same way become one. */
  thin(cell) {
    for (const [mat, g] of Object.entries(this.g)) {
      if (mat === 'eye' || mat === 'paint') continue; // a face keeps its look
      const at = new Map(), to = [], n = g.pos.length / 3, sum = []; for (let i = 0; i < n; i++) { const j = i * 3, k = [0, 1, 2].map((e) => Math.floor(g.pos[j + e] / cell)).join() + [0, 1, 2].map((e) => (g.nor[j + e] > 0.5 ? 1 : g.nor[j + e] < -0.5 ? 2 : 0)).join(''); let m = at.get(k); if (m === undefined) { at.set(k, (m = sum.length)); sum.push(new Array(11).fill(0)); } const s = sum[m]; for (let e = 0; e < 3; e++) { s[e] += g.pos[j + e]; s[3 + e] += g.nor[j + e]; s[6 + e] += g.col[j + e]; } s[9] += g.ao[i]; s[10]++; to.push(m); }
      const idx = [], had = new Set(); for (let i = 0; i < g.idx.length; i += 3) { const [a, b, c] = [to[g.idx[i]], to[g.idx[i + 1]], to[g.idx[i + 2]]]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (had.has(k)) continue; had.add(k); idx.push(a, b, c); }
      g.idx = idx; g.pos = []; g.nor = []; g.col = []; g.ao = []; for (const s of sum) { const l = Math.hypot(s[3], s[4], s[5]) || 1; for (let e = 0; e < 3; e++) { g.pos.push(s[e] / s[10]); g.nor.push(s[3 + e] / l); g.col.push(s[6 + e] / s[10]); } g.ao.push(s[9] / s[10]); }
    }
    return this;
  }
  push(mat, pos, nor, idx, color, ao = 1) { const g = this.group(mat), base = g.pos.length / 3; for (const v of pos) g.pos.push(v); for (const v of nor) g.nor.push(v); for (const i of idx) g.idx.push(base + i); for (let i = 0; i < pos.length; i += 3) { g.col.push(...(typeof color === 'function' ? color([pos[i], pos[i + 1], pos[i + 2]], [nor[i], nor[i + 1], nor[i + 2]], i / 3) : color)); g.ao.push(ao); } }
  /** Grid surface S(u, v) => point. Smooth normals. */
  sheet(name, mat, S, nu, nv, color, { us, vs, flip = false, closed = false, toward } = {}) {
    if (toward) { const e = 0.01, d = V.cross(V.sub(S(0.5 + e, 0.5), S(0.5, 0.5)), V.sub(S(0.5, 0.5 + e), S(0.5, 0.5))); flip = V.dot(d, toward) < 0; }
    const U = us || Array.from({ length: nu + 1 }, (_, i) => i / nu), W = vs || Array.from({ length: nv + 1 }, (_, i) => i / nv), pos = [], nor = [], idx = [], e = 1e-3, w = U.length, uv = [];
    for (const v of W) for (const u of U) { const p = S(u, v), a = V.sub(S(closed ? u + e : Math.min(1, u + e), v), S(closed ? u - e : Math.max(0, u - e), v)), b = V.sub(S(u, Math.min(1, v + e)), S(u, Math.max(0, v - e))); pos.push(...p); uv.push([u, v]); nor.push(...V.mul(V.norm(V.cross(a, b)), flip ? -1 : 1)); }
    for (let j = 0; j < W.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
    this.push(mat, pos, nor, idx, typeof color === 'function' ? (p, n, i) => color(uv[i][0], uv[i][1], p) : color); this.tris[name] = [idx.length / 3]; return this;
  }
  /**
   * Paste or paint laid on a surface. A(t), B(t) give the two edges as [origin, direction] rays that are marched onto `f`.
   * The middle stands `lift` proud and the rim sinks in, so there is a soft edge and no gap.
   */
  paint(name, mat, f, A, B, n, m, color, { lift = 0.012, rim = 0.004, cap = true, open = '' } = {}) {
    if (this.detail < 1) { n = Math.max(6, Math.round(n * 0.7)); m = Math.min(m, 3); lift += mat === 'eye' ? 0 : 0.006; }
    const pos = [], nor = [], idx = []; let ok = true;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const t = i / n, s = j / m, a = A(t), b = B(t), o = V.mix(a[0], b[0], s), d = V.norm(V.mix(a[1], b[1], s)), p = hit(f, o, d); if (!p) { ok = false; pos.push(...V.add(o, V.mul(d, 1))); nor.push(0, 0, 1); continue; }
      const nn = grad(f, ...p, 0.01), edge = Math.min(1, Math.min(open === 'A' ? 1 : s, open === 'B' ? 1 : 1 - s) * m), endc = cap ? Math.min(1, Math.min(t, 1 - t) * n) : 1, e = Math.min(edge, endc); pos.push(...V.add(p, V.mul(nn, e ? lift : -rim))); nor.push(...nn);
    }
    if (!ok) console.warn('  paint missed the surface:', name);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + 1, c = a + m + 1, d = c + 1, P = (k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]], N = V.add(V.cross(V.sub(P(b), P(a)), V.sub(P(c), P(a))), V.cross(V.sub(P(d), P(b)), V.sub(P(c), P(b)))), k = V.dot(N, [nor[a * 3], nor[a * 3 + 1], nor[a * 3 + 2]]) > 0; k ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); }
    this.push(mat, pos, nor, idx, color); return this;
  }
  /** Ball or bead with few triangles. */
  bead(mat, c, r, color, { seg = 7, rows = 5, sc = [1, 1, 1] } = {}) { if (this.detail < 1) { seg = Math.max(5, seg - 1); rows = Math.max(4, rows - 1); } if (this.detail < 0.42 && r < 0.13) { seg = 5; rows = 3; } const pos = [], nor = [], idx = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) { const a = (j / rows) * Math.PI, b = (i / seg) * 2 * Math.PI, n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; pos.push(c[0] + n[0] * r * sc[0], c[1] + n[1] * r * sc[1], c[2] + n[2] * r * sc[2]); nor.push(...V.norm([n[0] / sc[0], n[1] / sc[1], n[2] / sc[2]])); } for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + 1, c2 = a + seg + 1, d = c2 + 1; if (j) idx.push(a, b, c2); if (j < rows - 1) idx.push(b, d, c2); } this.push(mat, pos, nor, idx, color); return this; }
  /** Round tube along a list of points [x, y, z, r?]. */
  tube(mat, pts, r, color, seg = 8) {
    const pos = [], nor = [], idx = []; let up = null;
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = V.norm(V.sub(b, a)); up ||= Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; const x = V.norm(V.cross(up, t)), y = V.cross(t, x), R = p[3] ?? r; up = y; for (let k = 0; k <= seg; k++) { const q = (k / seg) * 2 * Math.PI, n = V.add(V.mul(x, Math.cos(q)), V.mul(y, Math.sin(q))); pos.push(...V.add(p, V.mul(n, R))); nor.push(...n); } });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    this.push(mat, pos, nor, idx, color); return this;
  }
  /** Turned metal or wood: profile [[radius, height], ...] around a vertical axis at c. */
  lathe(mat, c, prof, color, seg = 28, tilt) {
    const pos = [], nor = [], idx = [], R = tilt ? rot(...tilt) : null, n = prof.length;
    prof.forEach(([r, y], j) => { const a = prof[Math.max(0, j - 1)], b = prof[Math.min(n - 1, j + 1)], nr = b[1] - a[1], ny = -(b[0] - a[0]); for (let i = 0; i <= seg; i++) { const q = (i / seg) * 2 * Math.PI, p = [Math.cos(q) * r, y, Math.sin(q) * r], m = V.norm([Math.cos(q) * nr, ny, Math.sin(q) * nr]); pos.push(...V.add(c, R ? apply(R, p) : p)); nor.push(...(R ? apply(R, m) : m)); } });
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + 1, c2 = a + seg + 1, d = c2 + 1; idx.push(a, c2, b, b, c2, d); }
    this.push(mat, pos, nor, idx, color); return this;
  }
  /** Soft contact shading from the sculpture itself. */
  occlude(extra = []) {
    const S = [...this.solids, ...extra], all = (x, y, z) => { let d = 1e9; for (const f of S) { if (f.c && Math.hypot(x - f.c[0], y - f.c[1], z - f.c[2]) - f.r > d) continue; const v = f(x, y, z); if (v < d) d = v; } return d; };
    for (const g of Object.values(this.g)) for (let i = 0; i < g.ao.length; i++) {
      const p = [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]], n = [g.nor[i * 3], g.nor[i * 3 + 1], g.nor[i * 3 + 2]]; let o = 0, w = 0;
      for (const [s, k] of [[0.06, 1], [0.14, 0.9], [0.3, 0.8], [0.6, 0.55], [1.1, 0.35]]) { const d = all(p[0] + n[0] * s, p[1] + n[1] * s, p[2] + n[2] * s); o += k * clamp((s - d) / s, 0, 1); w += k; } g.ao[i] *= 1 - 0.8 * Math.pow(o / w, 0.9);
    }
    return this;
  }
  /**
   * File: "JST1", uint32 header length, JSON header, then per group positions (uint16 x3), normals (int8 x3), colours (uint8 x3, square root), indices.
   * Vertex order follows first use and indices are stored as steps, which compresses well.
   */
  write() {
    const groups = [], chunks = []; let off = 0; const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (b.length % 4)) % 4, at = off; chunks.push(b, Buffer.alloc(pad)); off += b.length + pad; return at; };
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const g of Object.values(this.g)) for (let i = 0; i < g.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], g.pos[i]); hi[i % 3] = Math.max(hi[i % 3], g.pos[i]); }
    for (const [mat, g] of Object.entries(this.g)) {
      const n = g.pos.length / 3, map = new Int32Array(n).fill(-1), order = []; const idx = g.idx.map((i) => { if (map[i] < 0) { map[i] = order.length; order.push(i); } return map[i]; });
      const c = order.length, P = [new Uint16Array(c), new Uint16Array(c), new Uint16Array(c)], N = [new Int8Array(c), new Int8Array(c), new Int8Array(c)], C = [new Uint8Array(c), new Uint8Array(c), new Uint8Array(c)], I = new Uint32Array(idx.length); let last = [0, 0, 0], top = 0;
      order.forEach((o, i) => { for (let k = 0; k < 3; k++) { const q = Math.round(((g.pos[o * 3 + k] - lo[k]) / (hi[k] - lo[k])) * 65535); P[k][i] = (q - last[k]) & 65535; last[k] = q; N[k][i] = Math.round(clamp(g.nor[o * 3 + k], -1, 1) * 127); C[k][i] = Math.round(Math.sqrt(clamp(g.col[o * 3 + k] * g.ao[o])) * 255); } });
      idx.forEach((v, i) => { I[i] = top - v; if (v === top) top++; }); // steps back from the newest vertex: small numbers
      const wide = I.some((v) => v > 65535), II = wide ? I : Uint16Array.from(I); groups.push({ mat, verts: c, count: idx.length, wide, pos: put(Uint16Array.from([...P[0], ...P[1], ...P[2]])), nor: put(Int8Array.from([...N[0], ...N[1], ...N[2]])), col: put(Uint8Array.from([...C[0], ...C[1], ...C[2]])), idx: put(II) });
    }
    let head = Buffer.from(JSON.stringify({ lo, hi, groups })); head = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, 32)]); const h = Buffer.alloc(8); h.write('JST1', 0, 'latin1'); h.writeUInt32LE(head.length, 4); return Buffer.concat([h, head, ...chunks]);
  }
}
