// The human figure, seated. Units are decimetres: seat at y = 0, crown of the head near y = 8.9, facing +z.
// The figure's own right side is at -x (left in the picture).
import { V, ball, ell, limb, box, ring, melt, rot, apply, smooth, lerp, clamp, curve, grad, hit } from './sdf.mjs';

/** Put a shape somewhere else, turned by R and scaled by s. */
export function place(f, pos, R = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], s = 1) {
  const g = (x, y, z) => { x = (x - pos[0]) / s; y = (y - pos[1]) / s; z = (z - pos[2]) / s; return f(R[0][0] * x + R[1][0] * y + R[2][0] * z, R[0][1] * x + R[1][1] * y + R[2][1] * z, R[0][2] * x + R[1][2] * y + R[2][2] * z) * s; };
  g.c = V.add(pos, V.mul(apply(R, f.c), s)); g.r = f.r * s; g.to = (p) => V.add(pos, V.mul(apply(R, p), s)); g.dir = (d) => apply(R, d); g.s = s; return g;
}
const both = (fn) => [fn(-1), fn(1)];

export const EYE = { x: 0.325, y: 0.0, z: 0.575, r: 0.215 };
/** Upper and lower lid lines, t from the inner corner (0) to the outer (1). Local head coordinates, right eye mirrored by s. */
export const lidUp = (t, s, o = {}) => [s * lerp(0.135, 0.545, t), EYE.y - 0.012 + 0.026 * t + (o.open ?? 0.084) * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.8)];
export const lidLow = (t, s, o = {}) => [s * lerp(0.135, 0.545, t), EYE.y - 0.012 + 0.026 * t - (o.low ?? 0.056) * Math.pow(Math.sin(Math.PI * Math.pow(t, 1.1)), 0.9)];

/** Head in its own coordinates: chin -1.15, eyes 0, crown 1.17. `o` shapes the person. */
export function head(o = {}) {
  const { jaw = 1, cheek = 1, chin = 1, nose = 1, lobe = 1, brow = 1, face = 1, neck = 1, smile = 1 } = o, E = EYE;
  // a lid is a slightly larger ball around the eye with an almond opening
  const inEye = (x, y) => { const s = x < 0 ? -1 : 1, t = (s * x - 0.135) / 0.41; if (t <= 0 || t >= 1) return -Math.min(0.2, Math.max(-t, t - 1) * 0.41 + 0.0); const u = lidUp(t, s, o)[1], l = lidLow(t, s, o)[1]; return Math.min(u - y, y - l); };
  const lids = both((s) => { const c = [s * E.x, E.y, E.z], f = (x, y, z) => { const d = Math.hypot(x - c[0], y - c[1], z - c[2]) - E.r - (y > c[1] - 0.03 ? 0.03 : 0.03 - 0.014 * smooth(0.03, 0.1, c[1] - y)), a = inEye(x, y); return z > c[2] ? Math.max(d, a) : d; }; f.c = c; f.r = E.r + 0.03; return [f, 0.07]; });
  const base = melt([
    ell([0, 0.27, -0.1], [0.8, 0.9, 0.97]), [ell([0, -0.2, 0.1], [0.68 * face, 0.9, 0.74]), 0.25], [ell([0, -0.62, 0.2], [0.52 * jaw, 0.47, 0.56]), 0.3],
    [ell([0, -0.97, 0.52], [0.2 * chin, 0.17, 0.17]), 0.28], ...both((s) => [ell([s * 0.4, -0.33, 0.46], [0.24 * cheek, 0.24 * cheek, 0.25]), 0.28]),
    ...both((s) => [limb([s * 0.1, 0.2, 0.8], [s * 0.5, 0.23, 0.58], 0.075 * brow, 0.06 * brow), 0.2]),
    ...both((s) => ({ cut: ell([s * 0.33, 0.0, 0.93], [0.25, 0.135, 0.17]), k: 0.16 })),
    ...lids,
    [limb([0, 0.18, 0.775], [0, -0.27, 0.975], 0.062, 0.08), 0.18], [ell([0, -0.325, 0.98], [0.104 * nose, 0.096, 0.105]), 0.1], ...both((s) => [ell([s * 0.1 * nose, -0.36, 0.885], [0.066, 0.068, 0.11], [0, s * 18, 0]), 0.13]), ...both((s) => [limb([s * 0.045, -0.1, 0.855], [s * 0.078, -0.3, 0.855], 0.036, 0.05), 0.2]), [limb([0, -0.36, 0.965], [0, -0.44, 0.86], 0.045, 0.045), 0.07],
    ...both((s) => ({ cut: ell([s * 0.062 * nose, -0.44, 0.94], [0.03, 0.026, 0.05]), k: 0.035 })),
    [ell([0, -0.66, 0.6], [0.34, 0.27, 0.27]), 0.2], { cut: limb([0, -0.5, 0.93], [0, -0.555, 0.92], 0.014, 0.02), k: 0.07 },
    // lips: a cupid's bow over a fuller lower lip
    ...both((s) => [limb([s * 0.04, -0.618, 0.868], [s * 0.228, -0.65 + 0.036 * smile, 0.752], 0.05, 0.022), 0.06]), [limb([-0.07, -0.722, 0.845], [0.07, -0.722, 0.845], 0.06, 0.06), 0.06], ...both((s) => [limb([s * 0.07, -0.72, 0.845], [s * 0.21, -0.675 + 0.03 * smile, 0.75], 0.055, 0.02), 0.06]),
    { cut: (() => { const L = [-1, -0.6, -0.25, 0, 0.25, 0.6, 1].map((q) => [q * 0.262, -0.664 + 0.05 * smile * q * q + 0.006 * Math.cos(q * 9), 0.93 - 0.17 * q * q]); return melt(L.slice(1).map((p, i) => [limb(L[i], p, 0.006, 0.006), 0.004]), 0.004); })(), k: 0.03 },
     { cut: limb([-0.1, -0.845, 0.86], [0.1, -0.845, 0.88], 0.03, 0.03), k: 0.14 },
    // neck
    [limb([0, -0.5, -0.2], [0, -1.7, -0.3], 0.47 * neck, 0.55 * neck), 0.18],
  ], 0.12);
  const ears = both((s) => { const c = [s * 0.785, -0.05, -0.12], e = [0, s * 16, s * -7]; return melt([
    ell(c, [0.06, 0.25, 0.155], e), [ring([c[0] + s * 0.035, c[1] + 0.05, c[2]], 0.15, 0.03, [0, 90 + s * 16, 0], [0.95, 1.35]), 0.05], [limb([s * 0.79, -0.2, -0.05], [s * 0.775, -0.36 - 0.05 * lobe, -0.03], 0.06, 0.062), 0.1],
    { cut: ell([s * 0.875, -0.03, -0.05], [0.05, 0.12, 0.07], e), k: 0.05 }, [ell([s * 0.8, -0.09, 0.03], [0.04, 0.055, 0.03]), 0.03]], 0.05); });
  return melt([base, ...ears.map((e) => [e, 0.13])], 0.05);
}

/** Paint a face on statue `S`: eyes, lash lines, brows, lips. `H` is the placed head. */
export function paintFace(S, H, o = {}) {
  const { iris = [0.09, 0.035, 0.018], browC = [0.03, 0.018, 0.014], lip = [0.42, 0.075, 0.065], browW = 1, gaze = [0, -0.004] } = o, E = EYE, fwd = H.dir([0, 0, -1]), at = (x, y) => [H.to([x, y, 1.6]), fwd];
  for (const s of [-1, 1]) {
    const c = H.to([s * E.x, E.y, E.z]), R = E.r * H.s, eye = ball(c, R);
    S.solid('eye', 'eye', eye, V.sub(c, [R * 1.2, R * 0.9, -R * 0.1]), V.add(c, [R * 1.2, R * 0.9, R * 1.2]), 0.035, [0.86, 0.83, 0.77], { tris: 260 }); S.solids.pop();
    const g = [s * (E.x + 0.012) + gaze[0], E.y + 0.018 + gaze[1]], disc = (name, r, col, lift, dx = 0, dy = 0) => S.paint(name, 'eye', eye, (t) => at(g[0] + dx, g[1] + dy), (t) => at(g[0] + dx + Math.cos(t * 6.2832) * r, g[1] + dy + Math.sin(t * 6.2832) * r), 22, 2, col, { lift, rim: -lift + 0.0015, cap: false, open: 'A' });
    disc('iris', 0.092, [0.02, 0.01, 0.008], 0.004); disc('iris', 0.08, iris, 0.0065); disc('pupil', 0.04, [0.004, 0.003, 0.003], 0.009); disc('glint', 0.017, [1, 1, 1], 0.0115, -0.03, 0.034);
    // kajal along the lids, longer at the outer corner
    S.paint('lash', 'paint', H, (t) => at(...lidUp(t, s, o).map((v, i) => v + (i ? 0.034 * Math.sin(Math.PI * Math.min(1, t * 0.72 + 0.12)) : s * 0.045 * smooth(0.8, 1, t)))), (t) => at(...lidUp(t, s, o).map((v, i) => v + (i ? 0.004 : s * 0.045 * smooth(0.8, 1, t)))), 22, 3, browC, { lift: 0.007, rim: 0.004 });
    S.paint('lash2', 'paint', H, (t) => at(...lidLow(t, s, o).map((v, i) => v - (i ? 0.004 : 0))), (t) => at(...lidLow(t, s, o).map((v, i) => v - (i ? 0.017 : 0))), 18, 2, [0.09, 0.045, 0.035], { lift: 0.004, rim: 0.003 });
    const br = (t) => [s * lerp(0.115, 0.6, t), 0.25 + 0.078 * Math.sin(Math.PI * Math.pow(t, 0.9) * 0.82) - 0.045 * t * t], w = (t) => 0.034 * browW * Math.pow(Math.sin(Math.PI * clamp(t * 0.93 + 0.07)), 0.55) * (1 - 0.45 * t);
    S.paint('brow', 'paint', H, (t) => at(br(t)[0], br(t)[1] + w(t)), (t) => at(br(t)[0], br(t)[1] - w(t)), 24, 4, browC, { lift: 0.009, rim: 0.005 });
  }
  const mouth = (q) => -0.664 + 0.05 * (o.smile ?? 1) * q * q + 0.006 * Math.cos(q * 9), X = (t) => (t * 2 - 1);
  S.paint('seam', 'paint', H, (t) => at(X(t) * 0.262, mouth(X(t)) + 0.0065 + 0.002), (t) => at(X(t) * 0.262, mouth(X(t)) - 0.0065 - 0.006 * X(t) ** 4), 34, 2, V.mul(lip, 0.3), { lift: 0.0065, rim: 0.002 });
  S.paint('lipU', 'paint', H, (t) => { const q = X(t); return at(q * 0.252, mouth(q) + 0.002 + 0.058 * Math.pow(1 - q * q, 0.8) - 0.014 * Math.exp(-q * q * 60)); }, (t) => at(X(t) * 0.252, mouth(X(t)) - 0.012), 34, 6, lip, { lift: 0.0035, rim: 0.002, open: 'B' });
  S.paint('lipL', 'paint', H, (t) => at(X(t) * 0.236, mouth(X(t)) + 0.008), (t) => { const q = X(t); return at(q * 0.236, mouth(q) - 0.002 - 0.098 * Math.pow(1 - q * q, 0.62)); }, 34, 7, V.mul(lip, 1.1), { lift: 0.0035, rim: 0.002, open: 'A' });
}

/** Turn the melted skin into meshes: fine for face and hands, calmer for the body, joined without a visible seam. `parts`: [name, centre, half size, step, triangles]. */
export function flesh(S, skin, color, lo, hi, parts, { h = 0.075, tris = 7000 } = {}) {
  const cuts = parts.map((p) => box(p[1], p[2], 0.01)), body = (x, y, z) => { const d = skin(x, y, z); if (d > 0.4) return d; let c = 9; for (const f of cuts) c = Math.min(c, f(x, y, z)); return Math.max(d + 0.03 * smooth(0, 0.15, -c), -c - 0.16); };
  S.solid('body', 'skin', body, lo, hi, h, color, { tris, shade: skin }); S.solids.pop();
  for (const [n, c, s, step, t] of parts) { S.solid(n, 'skin', skin, V.sub(c, s), V.add(c, s), step, color, { tris: t }); S.solids.pop(); } S.solids.push(skin);
}
/** Bare torso with soft, dignified forms. */
export function torso(o = {}) {
  const { w = 1, belly = 1, chest = 1 } = o;
  return melt([
    ell([0, 4.45, -0.05], [1.62 * w, 1.55, 1.0 * chest]), [ell([0, 2.65, 0.05], [1.32 * w * belly, 1.5, 0.95 * belly]), 0.7], [ell([0, 1.0, -0.15], [1.65 * w, 1.05, 1.15]), 0.7],
    ...both((s) => [limb([s * 0.35, 6.25, -0.32], [s * 1.75 * w, 5.45, -0.18], 0.36, 0.42), 0.5]), ...both((s) => [ell([s * 0.74 * w, 4.72, 0.66 * chest], [0.82, 0.6, 0.36], [0, s * 14, s * -8]), 0.35]),
    [limb([-1.45 * w, 5.62, 0.1], [1.45 * w, 5.62, 0.1], 0.26, 0.26), 0.4], { cut: limb([0, 5.3, 1.15], [0, 3.2, 1.2], 0.05, 0.04), k: 0.35 }, { cut: ball([0, 2.35, 1.03 * belly], 0.075), k: 0.14 },
  ], 0.4);
}
/** Arm from shoulder to wrist. */
export function arm(S, E, W, o = {}) {
  const { m = 1 } = o, u = V.sub(E, S), f = V.sub(W, E);
  return melt([ell(V.add(S, [0, -0.08, 0]), [0.6 * m, 0.66 * m, 0.6 * m]), [limb(V.add(S, V.mul(u, 0.1)), V.add(S, V.mul(u, 0.95)), 0.52 * m, 0.4 * m), 0.35], [ball(E, 0.4 * m), 0.25], [limb(V.add(E, V.mul(f, 0.08)), V.add(E, V.mul(f, 0.5)), 0.43 * m, 0.38 * m), 0.3], [limb(V.add(E, V.mul(f, 0.4)), W, 0.38 * m, 0.265 * m), 0.3]], 0.3);
}

/**
 * Hand. Own axes: +y to the fingertips, +x to the thumb, +z out of the palm. `fingers`: index, middle, ring, little as
 * { c: [bend at knuckle, middle, tip] in degrees, s: sideways degrees }. `thumb`: four points.
 */
export function hand({ fingers, thumb, size = 1, soft = 1 }) {
  const base = [[0.295, 0.92, 0.02], [0.1, 0.98, 0.0], [-0.1, 0.94, 0.0], [-0.285, 0.84, 0.02]], len = [[0.4, 0.26, 0.2], [0.44, 0.3, 0.21], [0.41, 0.28, 0.2], [0.32, 0.2, 0.17]], rad = [0.121, 0.125, 0.119, 0.103], D = Math.PI / 180, parts = [];
  const joints = fingers.map((f, i) => { let p = base[i], a = 0; const pts = [p]; for (let j = 0; j < 3; j++) { a += f.c[j]; const s = (f.s || 0) * D, d = [Math.sin(s) * Math.cos(a * D), Math.cos(s) * Math.cos(a * D), Math.sin(a * D)]; p = V.add(p, V.mul(d, len[i][j])); pts.push(p); } return pts; });
  joints.forEach((p, i) => { const r = rad[i]; parts.push([melt([limb(V.mix(p[0], [p[0][0] * 0.8, 0.45, -0.02], 0.6), p[0], r * 1.05, r * 1.06), [limb(p[0], p[1], r * 1.05, r * 0.96), 0.07], [limb(p[1], p[2], r * 0.96, r * 0.88), 0.06], [limb(p[2], p[3], r * 0.88, r * 0.68), 0.06]], 0.06), 0.03]); });
  const palm = melt([box([0, 0.55, -0.02], [0.4, 0.42, 0.13], 0.13), [ell([0.24, 0.35, 0.09], [0.2, 0.32, 0.14], [0, 0, -14]), 0.14], [ell([-0.26, 0.4, 0.07], [0.15, 0.34, 0.12]), 0.12], [limb([0, 0.18, -0.02], [0, -0.12, 0], 0.27, 0.26), 0.22], [limb([-0.27, 0.83, 0.02], [0.28, 0.88, 0.02], 0.12, 0.12), 0.18], { cut: ell([0, 0.55, 0.23], [0.15, 0.24, 0.1]), k: 0.14 }], 0.16);
  const T = thumb, th = melt([limb(T[0], T[1], 0.17, 0.135), [limb(T[1], T[2], 0.128, 0.115), 0.05], [limb(T[2], T[3], 0.118, 0.085), 0.04]], 0.05);
  const f = melt([palm, ...parts, [th, 0.09]], 0.05); f.joints = joints; f.thumb = T; f.nail = (i) => { const p = i < 0 ? T : joints[i]; return [p[p.length - 2], p[p.length - 1]]; }; return f;
}
/** Axes from the direction of the fingers and the way the palm faces. side = 1: thumb on the +x side when the palm faces us. */
export function frame(fingers, palm, side = 1) { const y = V.norm(fingers), z = V.norm(V.sub(palm, V.mul(y, V.dot(palm, y)))), x = V.mul(V.cross(y, z), side); return [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]]; }

/** Bare foot. +y toes, +z sole outward, +x big-toe side. */
export function foot() {
  const toes = [[0.3, 1.62, 0.155, 0.34], [0.1, 1.68, 0.1, 0.27], [-0.07, 1.6, 0.092, 0.24], [-0.22, 1.48, 0.085, 0.21], [-0.36, 1.34, 0.085, 0.18]];
  return melt([ell([0, -0.02, -0.12], [0.33, 0.4, 0.34]), [limb([0.02, 0.1, -0.08], [0.08, 1.2, -0.02], 0.3, 0.27), 0.3], [ell([0.0, 1.15, 0.02], [0.44, 0.34, 0.2]), 0.3], [limb([-0.2, 0.3, 0.02], [-0.3, 1.05, 0.03], 0.19, 0.17), 0.25], { cut: ell([0.32, 0.6, 0.24], [0.2, 0.4, 0.17]), k: 0.25 },
    ...toes.map(([x, y, r, l]) => [melt([limb([x * 0.95, y - l, 0.02], [x, y - r, 0.02], r * 0.86, r * 0.9), [ell([x, y - r * 0.95, 0.03], [r * 0.95, r * 1.25, r * 0.85]), 0.07]], 0.06), 0.06])], 0.12);
}

