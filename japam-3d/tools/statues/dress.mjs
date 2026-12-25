// Clothes, beads and marks shared by the three figures.
import { V, limb, ell, box, melt, smin, smax, fold, wob, clamp, lerp, smooth, grad, hit, curve } from './sdf.mjs';

/** Cloth around a limb: folds run along it and wander a little. n = folds around, amp = depth. */
export function sleeve(a, b, r1, r2, { n = 9, amp = 0.07, twist = 2.2, phase = 0, calm = 0.25 } = {}) {
  const d = V.sub(b, a), L = V.len(d), w = V.mul(d, 1 / L), u = V.norm(V.cross(w, Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = V.cross(w, u), g = limb(a, b, r1, r2);
  const f = (x, y, z) => { const D = g(x, y, z); if (D > 0.6) return D - amp * 0.5; const p = [x - a[0], y - a[1], z - a[2]], t = clamp(V.dot(p, w) / L), th = Math.atan2(V.dot(p, v), V.dot(p, u)), k = amp * (calm + (1 - calm) * Math.sin(Math.PI * clamp(t * 0.9 + 0.1))); return (D - k * fold(th * n * 0.5 + t * twist + phase + 0.7 * wob(x * 0.9, y * 0.9, z * 0.9))) * 0.8; };
  f.c = g.c; f.r = g.r + amp; return f;
}
/** Piecewise-smooth curve through [y, value] knots. */
export const knots = (K) => (y) => { if (y <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (y <= K[i][0]) { const [a, A] = K[i - 1], [b, B] = K[i], t = (y - a) / (b - a), m = (j) => (j <= 0 || j >= K.length - 1 ? (K[clamp(j + 1, 0, K.length - 1)][1] - K[clamp(j - 1, 0, K.length - 1)][1]) / (K[clamp(j + 1, 0, K.length - 1)][0] - K[clamp(j - 1, 0, K.length - 1)][0]) : (K[j + 1][1] - K[j - 1][1]) / (K[j + 1][0] - K[j - 1][0])), h = b - a, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * A + (t3 - 2 * t2 + t) * h * m(i - 1) + (-2 * t3 + 3 * t2) * B + (t3 - t2) * h * m(i); } return K[K.length - 1][1]; };

export const GOLD = [0.86, 0.5, 0.13], GOLD2 = [0.6, 0.31, 0.07];
/** Brocade: how a band looks at distance d from the hem (0 = hem), with q running along it. Returns null outside the band. */
export function brocade(d, q, W, cloth) {
  if (d > W) return null; const e = d / W; if (e < 0.12 || (e > 0.82 && e < 0.94)) return GOLD; if (e >= 0.94) return GOLD2; if (e < 0.18 || e > 0.76) return V.mul(cloth, 0.55); return GOLD2;
}
/**
 * Pleated cloth that falls over `path` (list of [x, y, z, half width]) with a woven gold end. `out` is the side that faces the viewer.
 */
export function pleats(S, path, { n = 7, amp = 0.11, cloth, hem = 0.62, sway = 0.12, nu = 0, seed = 0, side = true } = {}) {
  const C = curve(path, 14), len = [0]; for (let i = 1; i < C.length; i++) len.push(len[i - 1] + V.len(V.sub(C[i], C[i - 1]))); const L = len[len.length - 1];
  const at = (v) => { const s = clamp(v) * L; let i = 1; while (i < len.length - 1 && len[i] < s) i++; const t = (s - len[i - 1]) / (len[i] - len[i - 1] || 1); return C[i - 1].map((q, k) => lerp(q, C[i][k], t)); };
  const surf = (lift) => (u, v) => { const p = at(v), a = at(v - 0.01), b = at(v + 0.01), T = V.norm(V.sub(b, a)), X = [1, 0, 0], N = V.norm(V.cross(X, T)).map((q) => -q), q = u * 2 - 1, open = smooth(0, 0.5, v), ph = u * n * Math.PI + seed + 0.35 * Math.sin(v * 4 + u * 5), h = amp * (0.35 + 0.65 * open) * (Math.sin(ph) + 0.28 * Math.sin(ph * 2 + 0.8)) - 0.1 * q * q * open, x = q * p[3] + sway * Math.sin(v * 3 + u * 9) * open * 0.3 + Math.cos(ph) * p[3] / n * 0.42; return [p[0] + x + N[0] * (h + lift), p[1] + N[1] * (h + lift), p[2] + N[2] * (h + lift)]; };
  const W = hem / L, vs = []; for (let i = 0; i <= 26; i++) vs.push((1 - W) * (i / 26)); const band = [0, 0.06, 0.06, 0.18, 0.18, 0.24, 0.24, 0.5, 0.76, 0.76, 0.82, 0.82, 0.88, 0.88, 1]; for (const b of band) vs.push(1 - W + W * b); const hues = [1, 1, 0, 0, 1, 1, 2, 2, 2, 1, 1, 0, 0, 1, 1];
  const NU = nu || n * 9, us = Array.from({ length: NU + 1 }, (_, i) => i / NU);
  const plain = vs.slice(0, 27), trim = vs.slice(26); S.sheet('pleats', 'cloth', surf(0), 0, 0, cloth, { us, vs: plain, toward: [0, 0.4, 1] });
  // the woven end: gold thread bands with the cloth showing between
  for (let k = 0; k < trim.length - 1; k++) { if (trim[k + 1] - trim[k] < 1e-6) continue; const h = hues[k], gold = h !== 0; S.sheet('hem' + k, gold ? 'gold' : 'cloth', surf(gold ? 0.006 : 0), 0, 0, h === 1 ? GOLD : h === 2 ? GOLD2 : V.mul(cloth, 0.7), { us, vs: [trim[k], trim[k + 1]], toward: [0, 0.4, 1] }); }
  // little buta motifs on the wide band
  for (let i = 0; i < n; i++) { let u = 0, best = -9; const v = 1 - W + W * 0.5; for (let k = 0; k <= 24; k++) { const q = (i + 0.12 + 0.76 * k / 24) / n, z = surf(0)(q, v)[2] + 0.12 * (q * 2 - 1) ** 2; if (z > best) { best = z; u = q; } } const p = surf(0.03)(u, v); S.bead('gold', p, 0.075, GOLD, { seg: 7, rows: 5, sc: [0.75, 1.5, 0.5] }); }
  return surf;
}
/** String of beads that lies on `f`. pts: guide points in front of the body, dir: which way to press them on. */
export function mala(S, f, pts, { r = 0.085, color, gap = 2.02, dir = [0, 0, -1], mat = 'stone', cord = [0.1, 0.03, 0.02], big = 0, tassel, press = true, closed = false } = {}) {
  let C = curve(pts, 24).map((p) => { if (!press) return p; const d = p[1] > 5.9 ? V.norm([-p[0] * 0.5, -0.5, -1]) : dir, h = hit(f, V.sub(p, V.mul(d, 2)), d, 8); return h ? V.add(h, V.mul(grad(f, ...h, 0.03), r * 0.8)) : p; });
  for (let k = 0; k < 6; k++) C = C.map((p, i) => (i && i < C.length - 1 ? V.mix(p, V.mix(C[i - 1], C[i + 1], 0.5), 0.5) : p)); C = C.map((p) => { const d = f(...p); return d < r * 0.75 ? V.add(p, V.mul(grad(f, ...p, 0.03), r * 0.75 - d)) : p; });
  const out = []; let last = C[0]; out.push(last); for (let i = 1; i < C.length; i++) { let d = V.len(V.sub(C[i], last)); while (d >= r * gap) { last = V.add(last, V.mul(V.sub(C[i], last), (r * gap) / d)); out.push(last); d = V.len(V.sub(C[i], last)); } }
  S.tube(mat, C.filter((_, i) => i % 3 === 0), r * 0.25, cord, 4); out.forEach((p, i) => S.bead(mat, p, r * (big && i === Math.floor(out.length / 2) ? big : 1), typeof color === 'function' ? color(i) : V.mul(color, 0.8 + 0.4 * Math.abs(Math.sin(i * 7.3))), { seg: 7, rows: 5 })); return out;
}
/** Straight stripes of ash or sandal on skin. Centre c, half length L along `along`, stripes stacked along `across`; `ray` presses them on. */
export function stripes(S, f, c, L, across, along, ray, { n = 3, gap = 0.17, w = 0.055, color = [0.93, 0.91, 0.86], bend = 0, lift = 0.015 } = {}) {
  for (let i = 0; i < n; i++) { const o = V.add(c, V.mul(across, (n - 1) / 2 * gap - i * gap)), P = (t, e) => { const q = t * 2 - 1, taper = Math.pow(1 - Math.pow(Math.abs(q), 6), 0.5) * (0.9 + 0.1 * Math.sin(t * 9 + i * 2)), p = V.add(V.add(o, V.mul(along, q * L * (1 - 0.05 * i))), V.mul(across, e * w * Math.max(0.12, taper) - bend * q * q)); return [V.sub(p, V.mul(ray, 1.5)), ray]; }; S.paint('stripe', 'paint', f, (t) => P(t, 1), (t) => P(t, -1), 20, 4, color, { lift, rim: -0.004 }); }
}
/** Three stripes wrapped around a limb from a to b, at fraction t. `front` is the side that shows; `span` in degrees. */
export function bands(S, f, a, b, t, R, front, { n = 3, gap = 0.17, w = 0.055, span = 130, color = [0.93, 0.91, 0.86] } = {}) {
  const ax = V.norm(V.sub(b, a)), c0 = V.mix(a, b, t), F = V.norm(V.sub(front, V.mul(ax, V.dot(front, ax)))), G = V.cross(ax, F);
  for (let i = 0; i < n; i++) { const c = V.add(c0, V.mul(ax, (i - (n - 1) / 2) * gap)), P = (q, e) => { const th = (q - 0.5) * span * Math.PI / 180, d = V.add(V.mul(F, Math.cos(th)), V.mul(G, Math.sin(th))), k = Math.pow(1 - Math.pow(Math.abs(q * 2 - 1), 6), 0.5); return [V.add(V.add(c, V.mul(d, R + 0.8)), V.mul(ax, e * w * Math.max(0.12, k))), V.mul(d, -1)]; }; S.paint('band', 'paint', f, (q) => P(q, 1), (q) => P(q, -1), 18, 4, color, { lift: 0.015, rim: -0.004 }); }
}
/** Any flat mark given by its left and right outline in local (x, y), pressed on along `ray`. */
export function mark(S, f, to, ray, left, right, color, { n = 24, m = 4, lift = 0.014, rim = -0.005, mat = 'paint' } = {}) { S.paint('mark', mat, f, (t) => [V.sub(to(...left(t)), V.mul(ray, 1.2)), ray], (t) => [V.sub(to(...right(t)), V.mul(ray, 1.2)), ray], n, m, color, { lift, rim }); }
/** Finger and toe nails. */
export function nails(S, skin, H, list, back, color = [0.8, 0.5, 0.4]) { for (const i of list) { const [a, b] = H.f.nail(i), A = H.to(a), Bp = H.to(b), d = V.norm(V.sub(Bp, A)), n = back(i), sd = V.norm(V.cross(d, n)), c = V.add(Bp, V.mul(d, -0.015)); S.paint('nail', 'paint', skin, (t) => { const q = t * 2 - 1, k = Math.sqrt(Math.max(0.05, 1 - q * q * q * q)); return [V.add(V.add(c, V.mul(d, q * 0.075)), V.add(V.mul(sd, 0.052 * k), V.mul(n, 0.4))), V.mul(n, -1)]; }, (t) => { const q = t * 2 - 1, k = Math.sqrt(Math.max(0.05, 1 - q * q * q * q)); return [V.add(V.add(c, V.mul(d, q * 0.075)), V.add(V.mul(sd, -0.052 * k), V.mul(n, 0.4))), V.mul(n, -1)]; }, 6, 4, color, { lift: 0.005, rim: 0.004 }); } }

/** Seated legs under a dhoti. `feet`: how far each shin reaches before the foot shows. */
export function dhoti(S, color, { shinL = [-1.55, 0.42, 2.45], shinR = [1.45, 0.98, 2.5], tris = 10500, amp = 1, waist = 0.35 } = {}) {
  const kR = [-3.72, 0.82, 1.55], kL = [3.72, 0.82, 1.55];
  const f = melt([[ell([0, 0.75, -0.2], [2.1, 1.05, 1.35]), 0], [sleeve([-1.0, 1.0, 0.1], kR, 1.02, 0.78, { n: 15, amp: 0.12 * amp, twist: 3 }), 0.4], [sleeve([1.0, 1.0, 0.1], kL, 1.02, 0.78, { n: 15, amp: 0.12 * amp, twist: -3, phase: 1 }), 0.4],
    [sleeve(kL, shinL, 0.72, 0.5, { n: 12, amp: 0.11 * amp, twist: 4 }), 0.25], [sleeve(kR, shinR, 0.74, 0.5, { n: 12, amp: 0.12 * amp, twist: -4, phase: 2 }), 0.22], [ell([0, 1.7, 0.1], [1.52, 0.42, 1.12]), waist], { cut: box([0, -1.0, 0], [6, 1.0, 6], 0.02), k: 0.08 }], 0.3);
  S.solid('dhoti', 'cloth', f, [-4.8, -0.1, -1.7], [4.8, 2.4, 3.6], 0.06, color, { tris }); return f;
}
/** Cloth wound around the waist. */
export function sash(S, color, { tris = 4500, tail = null } = {}) {
  const g = melt([[limb([-1.35, 2.08, 0.35], [1.35, 2.08, 0.35], 0.42, 0.42), 0], [limb([-1.5, 1.95, 0.2], [0.1, 1.76, 1.12], 0.36, 0.42), 0.35], [limb([0.1, 1.76, 1.12], [1.5, 1.95, 0.2], 0.42, 0.36), 0.35], ...(tail === null ? [] : [[limb([tail * 0.6, 1.62, 1.25], [tail, 1.62, 2.25], 0.36, 0.3), 0.3]])], 0.3), f = (x, y, z) => { const d = g(x, y, z); return d > 0.4 ? d : (d - 0.07 * fold(y * 10 + x * 1.2 + 1.1 * wob(x, y, z))) * 0.75; }; f.c = g.c; f.r = g.r + 0.1;
  S.solid('sash', 'cloth', f, [-2.1, 1.0, -0.6], [2.1, 2.75, 2.8], 0.05, color, { tris }); return f;
}
/** Bamboo or wooden rod with knots. */
export const rod = (S, a, b, r = 0.075, color = [0.36, 0.17, 0.055], knots = 8, mat = 'stone') => S.tube(mat, [0, ...Array.from({ length: knots }, (_, i) => [-0.006, -0.003, 0, 0.003, 0.006].map((q) => (i + 0.7) / (knots + 0.6) + q)).flat(), 1].map((t, i) => [...V.mix(a, b, t), i % 5 === 3 && i < knots * 5 ? r * 1.27 : r]), r, color, 8);
/** A brush stroke pressed on skin: centre line P(t) in local (x, y), half width w(t). */
export function stroke(S, f, to, ray, P, w, color, o = {}) { const N = (t) => { const a = P(Math.max(0, t - 0.01)), b = P(Math.min(1, t + 0.01)), d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1; return [-d[1] / l, d[0] / l]; }; mark(S, f, to, ray, (t) => { const p = P(t), n = N(t), k = w(t); return [p[0] + n[0] * k, p[1] + n[1] * k]; }, (t) => { const p = P(t), n = N(t), k = w(t); return [p[0] - n[0] * k, p[1] - n[1] * k]; }, color, { m: 3, ...o }); }
/** Srivaishnava mark: white feet of Narayana with the red line of Sri between them. h tall, w half width. */
export function namam(S, f, to, ray, h, w, k = 1, white = [0.95, 0.93, 0.88], red = [0.6, 0.02, 0.015]) {
  const U = [[-w * 1.12, h], [-w * 1.02, h * 0.5], [-w * 0.8, h * 0.14], [-w * 0.3, 0], [0, -h * 0.05], [w * 0.3, 0], [w * 0.8, h * 0.14], [w * 1.02, h * 0.5], [w * 1.12, h]], C = curve(U, 6), P = (t) => { const q = clamp(t) * (C.length - 1), i = Math.min(C.length - 2, Math.floor(q)); return [lerp(C[i][0], C[i + 1][0], q - i), lerp(C[i][1], C[i + 1][1], q - i)]; };
  stroke(S, f, to, ray, P, (t) => k * w * (0.24 + 0.06 * Math.sin(Math.PI * t)), white, { n: 44, lift: 0.012 }); stroke(S, f, to, ray, (t) => [0, h * (0.14 + 0.86 * t)], (t) => k * w * (0.1 + 0.08 * t), red, { n: 14, lift: 0.014 });
}
