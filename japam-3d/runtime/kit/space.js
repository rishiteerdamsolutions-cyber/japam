// What is solid in the levels world, so that birds fly round temples, arches and trees and animals walk round walls and trunks.
// Each destination gives its finished shapes once; they are kept as columns one metre wide.
import { pathX } from './path.js';
const HALF = 56, LEN = 137, W = HALF * 2, NONE = -999;
export class Space {
  constructor() { this.lands = new Map(); }
  /** groups: the parts of a Batch before it is built, with z counted from z0. H(x, z): height of the ground. */
  add(id, groups, z0, H) {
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
    for (let j = 0; j < LEN; j++) for (let k = 0; k < W; k++) { let m = NONE; for (let q = Math.max(0, j - 1); q <= Math.min(LEN - 1, j + 1); q++) for (let e = Math.max(0, k - 1); e <= Math.min(W - 1, k + 1); e++) { const v = raw[q * W + e]; if (v > m) m = v; } top[j * W + k] = m; } // a wing's breadth of room on every side
    this.lands.set(id, { x0, z1: z0 + 9, raw, top, wall });
  }
  remove(id) { this.lands.delete(id); }
  read(name, x, z, none) { let m = none; for (const l of this.lands.values()) { const k = Math.floor(x - l.x0), j = Math.floor(l.z1 - z); if (k >= 0 && k < W && j >= 0 && j < LEN) { const v = l[name][j * W + k]; if (v > m) m = v; } } return m; }
  /** Highest solid thing within a wing's breadth of x, z. */
  top(x, z) { return this.read('top', x, z, NONE); }
  /** Highest solid thing exactly there. */
  raw(x, z) { return this.read('raw', x, z, NONE); }
  /** Something stands here that an animal cannot walk through. */
  wall(x, z) { return this.read('wall', x, z, 0) > 0; }
}
