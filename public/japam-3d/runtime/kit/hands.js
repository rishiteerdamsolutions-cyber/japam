// Hands that really reach what they hold. A person in mode `work` (standing) or `craft` (sitting) gets a place for each hand;
// shoulder, elbow and forearm are solved from it, with the same bones and turns as the shader of people.js.
const SHX = 0.155, SHY = 1.3, ELX = 0.19, ELY = 1.045, PALM = [0.16, 0.752, 0.024]; // the inside of the closed hand, on a body of 1.7 m
const LOW = [-3, -2.45, -0.35, -0.12], HIGH = [0.7, -0.02, 1.25, 1.2], EASY = { work: [-0.45, -1.1, 0.25, 0.12], craft: [-0.35, -1.0, 0.3, 0.22] }, STIFF = [1, 1, 1.3, 1.6];

/** Where the inside of a hand is, in the axes of the body. sd: 1 the left hand, -1 the right one. o: { sit, lean, yaw, grown }. */
export function palm(sd, q, o, out) {
  let x = PALM[0] * sd - ELX * sd, y = PALM[1] - ELY, z = PALM[2], c, s, t;
  const a = -q[2] * sd; c = Math.cos(a); s = Math.sin(a); t = x * c - y * s; y = x * s + y * c; x = t + ELX * sd;
  c = Math.cos(q[1]); s = Math.sin(q[1]); t = y * c - z * s; z = y * s + z * c; y = t + ELY;
  const w = q[3] * sd; x -= SHX * sd; y -= SHY; c = Math.cos(w); s = Math.sin(w); t = x * c - y * s; y = x * s + y * c; x = t + SHX * sd;
  c = Math.cos(q[0]); s = Math.sin(q[0]); t = y * c - z * s; z = y * s + z * c; y = t + SHY;
  if (o.yaw) { const b = -o.yaw * 0.24; c = Math.cos(b); s = Math.sin(b); t = x * c - z * s; z = x * s + z * c; x = t; }
  if (o.lean) { c = Math.cos(o.lean); s = Math.sin(o.lean); t = (y - 0.9) * c - z * s; z = (y - 0.9) * s + z * c; y = t + 0.9; }
  if (o.grown) y += 0.09 * Math.max(0, Math.min(y, 1.6 + (y - 1.6) * 0.4) - 0.88);
  if (o.sit) y -= 0.72;
  out[0] = x; out[1] = y; out[2] = z; return out;
}
const A = [0, 0, 0], B = [0, 0, 0], T = [0, 0, 0], O = {};
/** Moves the hand of p towards a point of the world. q keeps the four angles from picture to picture, so the arm never jumps. Returns how far off the hand still is, in metres. */
export function reach(p, sd, q, wx, wy, wz, n = 5) {
  const c = Math.cos(p.ry), s = Math.sin(p.ry), k = p.s * p.girth, dx = wx - p.x, dz = wz - p.z, easy = EASY[p.mode] || EASY.work;
  T[0] = (dx * c - dz * s) / k; T[1] = (wy - p.y) / p.s; T[2] = (dx * s + dz * c) / k;
  O.sit = p.mode === 'craft'; O.lean = p.lean || 0; O.yaw = p.mind?.yaw || 0; O.grown = p.s >= 0.8; let err = 0;
  for (let it = 0; it < n; it++) {
    palm(sd, q, O, A); const e0 = T[0] - A[0], e1 = T[1] - A[1], e2 = T[2] - A[2]; err = Math.hypot(e0, e1, e2);
    // transpose of the Jacobian with damping, solved for the three errors: J Jt + d
    const J = [[], [], []], h = 1e-3; for (let i = 0; i < 4; i++) { const v = q[i]; q[i] = v + h; palm(sd, q, O, B); q[i] = v; for (let r = 0; r < 3; r++) J[r][i] = (B[r] - A[r]) / h / STIFF[i]; }
    const M = (r, t) => J[r][0] * J[t][0] + J[r][1] * J[t][1] + J[r][2] * J[t][2] + J[r][3] * J[t][3], d = 0.0025, a = M(0, 0) + d, b = M(0, 1), g = M(0, 2), f = M(1, 1) + d, m = M(1, 2), u = M(2, 2) + d;
    const det = a * (f * u - m * m) - b * (b * u - m * g) + g * (b * m - f * g), y0 = (e0 * (f * u - m * m) - b * (e1 * u - m * e2) + g * (e1 * m - f * e2)) / det, y1 = (a * (e1 * u - m * e2) - e0 * (b * u - m * g) + g * (b * e2 - e1 * g)) / det, y2 = (a * (f * e2 - e1 * m) - b * (b * e2 - e1 * g) + e0 * (b * m - f * g)) / det;
    for (let i = 0; i < 4; i++) { const step = (J[0][i] * y0 + J[1][i] * y1 + J[2][i] * y2) / STIFF[i]; q[i] = Math.min(HIGH[i], Math.max(LOW[i], q[i] + Math.max(-0.5, Math.min(0.5, step)) + (easy[i] - q[i]) * 0.012)); }
  }
  return err;
}
/** The place of a hand in the world, for something it carries. */
export function handAt(p, sd, q, out) {
  O.sit = p.mode === 'craft'; O.lean = p.lean || 0; O.yaw = p.mind?.yaw || 0; O.grown = p.s >= 0.8; palm(sd, q, O, A); const c = Math.cos(p.ry), s = Math.sin(p.ry), k = p.s * p.girth;
  return out.set(p.x + (A[0] * c + A[2] * s) * k, p.y + A[1] * p.s, p.z + (-A[0] * s + A[2] * c) * k);
}
export const easy = (mode) => [...EASY[mode]];
