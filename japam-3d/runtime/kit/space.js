// What is solid in the levels world, so that birds fly round temples, arches and trees and animals walk round walls and trunks.
// Each destination gives its finished shapes once; they are kept as columns one metre wide.
import { pathX } from './path.js';
// For everything that walks there is a finer map along the path: how far away, in metres, the nearest solid thing is.
const CELL = 0.25, SPAN = 18, FW = (SPAN * 2) / CELL, FL = 137 / CELL;
const HALF = 56, LEN = 137, W = HALF * 2, NONE = -999;
export class Space {
  constructor() { this.lands = new Map(); }
  /** groups: the parts of a Batch before it is built, with z counted from z0. H(x, z): height of the ground. soft: stretches of the foliage that belong to the pastures. grass: the pastures themselves, { x, z, r }. folk: people who stay where they are, { x, y, z, r }. */
  add(id, groups, z0, H, soft, grass = [], folk = []) {
    const cx = Math.round(pathX(z0 - 62)), raw = new Float32Array(W * LEN).fill(NONE), top = new Float32Array(W * LEN).fill(NONE), wall = new Uint8Array(W * LEN), floor = new Float32Array(W * LEN).fill(NONE), x0 = cx - HALF;
    for (const key in groups) {
      if (key === 'ground') continue; const { pos: P, idx: I } = groups[key];
      for (let i = 0; i < I.length; i += 3) {
        const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ya = P[a + 1], yb = P[b + 1], yc = P[c + 1], hi = ya > yb ? (ya > yc ? ya : yc) : yb > yc ? yb : yc, lo = ya < yb ? (ya < yc ? ya : yc) : yb < yc ? yb : yc;
        const xa = P[a], xb = P[b], xc = P[c], za = P[a + 2], zb = P[b + 2], zc = P[c + 2];
        const i0 = Math.max(0, Math.floor(Math.min(xa, xb, xc) - x0)), i1 = Math.min(W - 1, Math.floor(Math.max(xa, xb, xc) - x0)), j0 = Math.max(0, Math.floor(9 - Math.max(za, zb, zc))), j1 = Math.min(LEN - 1, Math.floor(9 - Math.min(za, zb, zc)));
        for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) {
          const n = j * W + k; if (hi > raw[n]) raw[n] = hi;
          if (!wall[n]) { let g = floor[n]; if (g === NONE) g = floor[n] = H(x0 + k + 0.5, z0 + 8.5 - j); if (hi > g + 0.5 && lo < g + 1.5) wall[n] = 1; }
        }
      }
    }
    for (const p of folk) { const k = Math.floor(p.x - x0), j = Math.floor(z0 + 9 - p.z); if (k >= 0 && k < W && j >= 0 && j < LEN) raw[j * W + k] = Math.max(raw[j * W + k], p.y + 1.8); }
    for (let j = 0; j < LEN; j++) for (let k = 0; k < W; k++) { let m = NONE; for (let q = Math.max(0, j - 1); q <= Math.min(LEN - 1, j + 1); q++) for (let e = Math.max(0, k - 1); e <= Math.min(W - 1, k + 1); e++) { const v = raw[q * W + e]; if (v > m) m = v; } top[j * W + k] = m; } // a wing's breadth of room on every side
    this.lands.set(id, { grass, x0, z1: z0 + 9, raw, top, wall, room: this.rooms(groups, z0, H, soft || [], folk) });
  }
  /** Marks every cell that something solid touches between a hand above the ground and the height of a back, then measures the distance to it from everywhere. */
  rooms(groups, z0, H, soft, folk) {
    const D = new Float32Array(FW * FL).fill(99), floor = new Float32Array(FW * FL).fill(NONE), zTop = 9, cx = new Float32Array(FL); for (let j = 0; j < FL; j++) cx[j] = pathX(z0 + zTop - (j + 0.5) * CELL) - SPAN;
    const ground = (n, x, z) => (floor[n] === NONE ? (floor[n] = H(x, z)) : floor[n]), h = CELL / 2;
    for (const key in groups) {
      if (key === 'ground' || key === 'land' || key === 'glow') continue; const { pos: P, idx: I } = groups[key], skip = key === 'foliage' ? soft : []; let s = 0;
      for (let i = 0; i < I.length; i += 3) {
        while (s < skip.length && i >= skip[s][1]) s++; if (s < skip.length && i >= skip[s][0]) { i = skip[s][1] - 3; continue; }
        const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, X = [P[a], P[b], P[c]], Z = [P[a + 2], P[b + 2], P[c + 2]], hi = Math.max(P[a + 1], P[b + 1], P[c + 1]), lo = Math.min(P[a + 1], P[b + 1], P[c + 1]), za = Math.min(...Z), zb = Math.max(...Z), xa = Math.min(...X), xb = Math.max(...X);
        const j0 = Math.max(0, Math.floor((zTop - zb) / CELL)), j1 = Math.min(FL - 1, Math.floor((zTop - za) / CELL));
        for (let j = j0; j <= j1; j++) { const k0 = Math.max(0, Math.floor((xa - cx[j]) / CELL)), k1 = Math.min(FW - 1, Math.floor((xb - cx[j]) / CELL)), z = zTop - (j + 0.5) * CELL;
          for (let k = k0; k <= k1; k++) { const n = j * FW + k; if (!D[n]) continue; const x = cx[j] + (k + 0.5) * CELL, g = ground(n, x, z0 + z); if (hi < g + 0.13 || lo > g + 1.5) continue;
            let out = false; for (let e = 0; e < 3 && !out; e++) { const f = (e + 1) % 3, nx = Z[f] - Z[e], nz = X[e] - X[f], rad = h * (Math.abs(nx) + Math.abs(nz)), p = nx * (X[0] - x) + nz * (Z[0] - z), q = nx * (X[1] - x) + nz * (Z[1] - z), w = nx * (X[2] - x) + nz * (Z[2] - z); if (Math.min(p, q, w) > rad || Math.max(p, q, w) < -rad) out = true; } if (!out) D[n] = 0; } }
      }
    }
    for (const p of folk) for (let j = 0; j < FL; j++) { const z = z0 + zTop - (j + 0.5) * CELL; if (Math.abs(z - p.z) < p.r) for (let k = 0; k < FW; k++) if (Math.hypot(cx[j] + (k + 0.5) * CELL - p.x, z - p.z) < p.r) D[j * FW + k] = 0; }
    const S = CELL, G = CELL * Math.SQRT2, near = (n, m, d) => { const v = D[m] + d; if (v < D[n]) D[n] = v; };
    for (let j = 0; j < FL; j++) for (let k = 0; k < FW; k++) { const n = j * FW + k; if (k) near(n, n - 1, S); if (j) { near(n, n - FW, S); if (k) near(n, n - FW - 1, G); if (k < FW - 1) near(n, n - FW + 1, G); } }
    for (let j = FL - 1; j >= 0; j--) for (let k = FW - 1; k >= 0; k--) { const n = j * FW + k; if (k < FW - 1) near(n, n + 1, S); if (j < FL - 1) { near(n, n + FW, S); if (k) near(n, n + FW - 1, G); if (k < FW - 1) near(n, n + FW + 1, G); } }
    return D;
  }
  /** Free space around x, z in metres, 0 inside something solid. */
  room(x, z) { let m = 99, seen = false; const k = Math.floor((x - pathX(z) + SPAN) / CELL); if (k < 0 || k >= FW) return 0; for (const l of this.lands.values()) { const j = Math.floor((l.z1 - z) / CELL); if (j >= 0 && j < FL) { seen = true; const v = l.room[j * FW + k]; if (v < m) m = v; } } return seen ? m : 0; }
  /** How deep a disc of size r at x, z would stand in a pasture. Animals graze from the edge, they do not walk through. */
  inGrass(x, z, r) { let p = 0; for (const l of this.lands.values()) if (z < l.z1 && z > l.z1 - LEN) for (const g of l.grass) { const d = g.r + r, ex = g.x - x, ez = g.z - z, s = ex * ex + ez * ez; if (s < d * d) p = Math.max(p, d - Math.sqrt(s)); } return p; }
  remove(id) { this.lands.delete(id); }
  read(name, x, z, none) { let m = none; for (const l of this.lands.values()) { const k = Math.floor(x - l.x0), j = Math.floor(l.z1 - z); if (k >= 0 && k < W && j >= 0 && j < LEN) { const v = l[name][j * W + k]; if (v > m) m = v; } } return m; }
  /** Highest solid thing within a wing's breadth of x, z. */
  top(x, z) { return this.read('top', x, z, NONE); }
  /** Highest solid thing exactly there. */
  raw(x, z) { return this.read('raw', x, z, NONE); }
  /** Something stands here that an animal cannot walk through. */
  wall(x, z) { return this.read('wall', x, z, 0) > 0; }
}
