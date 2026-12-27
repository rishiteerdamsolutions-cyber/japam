// How a person walks. Each planted foot stays where it is while the body passes over it; hip, knee and ankle are solved from that.
// Lengths are for the 1.7 m bodies of people.js. All angles in radians.
const HIP = 0.88, KNEE = 0.47, ANKLE = 0.07, L1 = HIP - KNEE, L2 = KNEE - ANKLE, DUTY = 0.62, TAU = Math.PI * 2;
const sm = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const BALL = 0.09, HEEL = -0.055; // where the foot rolls, ahead of and behind the ankle
const pitchAt = (u) => (u < 0.1 ? 0.3 * (1 - sm(u, 0, 0.1)) : u < 0.36 ? 0 : u < DUTY ? -0.78 * Math.pow((u - 0.36) / (DUTY - 0.36), 1.7) : u < 0.84 ? -0.78 * (1 - sm(u, DUTY, 0.84)) : 0.3 * sm(u, 0.84, 0.98)); // toes up is positive
/** Ankle for a foot on the ground, u = 0 at heel strike: [ahead of the hip, height]. */
function planted(u, S, k, out) {
  const x = 0.262 * S - S * u, p = pitchAt(u) * k, piv = p > 0 ? HEEL : BALL, c = Math.cos(p), s = Math.sin(p);
  // the ankle turns round the heel or the ball of the foot
  out[0] = x + piv - piv * c - ANKLE * s; out[1] = -piv * s + ANKLE * c; out[2] = p; return out;
}
const a = [0, 0, 0], b = [0, 0, 0];
/** Drop of the hips below standing height at cycle position u of the left foot: the longer the step, the lower and the more they move. */
export const dip = (u, k, S = 1) => { const m = Math.min(0.5, Math.max(0, S - 1)); return k * (0.018 + 0.09 * m + (0.015 + 0.026 * m) * Math.cos(2 * TAU * (u - 0.055))); };
/** Write hip, knee and ankle turns of one leg at cycle position u (0..1). S = length of two steps, k = 0 standing .. 1 walking. */
export function leg(u, S, k, drop, out, i) {
  let x, y, p;
  if (u < DUTY) { planted(u, S, k, a); [x, y, p] = a; } else {
    const t = (u - DUTY) / (1 - DUTY), h = 1 - DUTY; planted(DUTY, S, k, a); planted(0, S, k, b); const m = -S * h, t2 = t * t, t3 = t2 * t; // leaves and meets the ground at the speed of the ground
    x = (2 * t3 - 3 * t2 + 1) * a[0] + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * b[0] + (t3 - t2) * m;
    y = a[1] + (b[1] - a[1]) * sm(t, 0, 0.9) + k * 0.055 * Math.sin(Math.PI * Math.pow(t, 0.8)); p = pitchAt(u) * k;
  }
  const down = HIP - drop - y; let d = Math.hypot(x, down); const max = (L1 + L2) * 0.9985; if (d > max) d = max;
  const cb = Math.min(1, Math.max(-1, (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2))), B = Math.acos(cb), th = Math.atan2(x, down) + Math.atan2(L2 * Math.sin(B), L1 + L2 * cb);
  out[i] = -th; out[i + 1] = B; return th - B - p;
}
/** Length of two steps at a walking speed, both for a body of 1.7 m; a smaller body takes the same step in proportion to its own legs.
 * Fitted to measured people: 1.17 m at 1.09 m/s (adults of the Yishun study), 1.38 at 1.33 (aged 22 to 30) and, scaled up from children of 5 and 6 years, 1.47 at 1.65. */
export const strideAt = (v, k = 1) => Math.min(1.5, 1.2 * Math.pow(Math.max(0.05, v) / 1.1, 0.55)) * k;
