// Devotees. One draw call per body type; walking, dancing and namaste are animated on the GPU.
import * as THREE from './three.js';
import { Form } from './form.js';
import { canvasTex } from './materials.js';
import { leg, dip, strideAt } from './gait.js';

const SKIN = ['#b07850', '#c68d62', '#d9a67a', '#96613f'];
const GOLD = '#e0aa3e', HAIR = '#1d1310';
export const MODE = { idle: 0, walk: 1, dance: 2, namaste: 3, carry: 4, seated: 5 };

/* ------------------------------------------------ bodies
 * Modelled as smooth skins (see form.js), 1.7 m tall, facing +z, their left at +x.
 * rig a: [joint, weight, side]: 1 arm, 2 leg, 3 skirt, 4 loose end of cloth, 5 head. */
const SH = 1.3, EL = 1.045, HIP = 0.88, KN = 0.47, V = THREE.Vector3, sm = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
const at = (tab, y) => { let i = 0; while (i < tab.length - 2 && y > tab[i + 1][0]) i++; const a = tab[i], b = tab[i + 1], k = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return a.map((v, n) => lerp(v, b[n], k)); };
// half width, half depth and forward shift of the trunk at each height
const LADY = [[0.84, 0.162, 0.122, 0], [0.92, 0.158, 0.118, 0], [1.03, 0.112, 0.086, 0.004], [1.1, 0.118, 0.094, 0.01], [1.2, 0.138, 0.118, 0.018], [1.28, 0.148, 0.096, 0.004], [1.34, 0.118, 0.066, -0.004], [1.375, 0.055, 0.052, -0.004]];
const GENT = [[0.84, 0.15, 0.115, 0], [0.92, 0.15, 0.114, 0], [1.03, 0.142, 0.106, 0.002], [1.1, 0.15, 0.108, 0.004], [1.2, 0.168, 0.114, 0.004], [1.28, 0.176, 0.098, 0], [1.34, 0.132, 0.068, -0.004], [1.375, 0.062, 0.056, -0.004]];
const UP = [0, 0, 1], limbRig = (k, side, w = 1) => ({ a: [k, w, side, 0] });

function trunk(S, B, y0, y1, color, grow = 1, o = {}) { const n = o.n || 7; S.loft(Array.from({ length: n }, (_, i) => { const y = lerp(y0, y1, i / (n - 1)), [, x, z, f] = at(B, y); return [0, y, f, x * grow, z * grow]; }), { seg: 16, sub: 1, up: UP, color, cap: false, ...o }); }
function head(S, o) {
  const k = o.big || 1, y = 1.365 + 0.175 * k, z = 0.012, old = S.rig, fem = o.fem, fine = S.detail > 0.7; S.rig = { a: [5, 1, 0, 0] };
  S.loft([[0, 1.33, -0.004, 0.052, 0.05], [0, 1.4, 0, 0.043, 0.045], [0, y - 0.09 * k, 0.004, 0.046, 0.05]], { seg: 10, sub: 1, up: UP, color: 'S', cap: false });
  S.loft([[0, y - 0.134 * k, z + 0.034, 0.022, 0.02], [0, y - 0.118 * k, z + 0.026, 0.05, 0.05], [0, y - 0.07 * k, z + 0.01, 0.079, 0.088], [0, y - 0.005, z, 0.094, 0.104], [0, y + 0.055 * k, z - 0.004, 0.097, 0.107], [0, y + 0.105 * k, z - 0.012, 0.076, 0.084], [0, y + 0.135 * k, z - 0.016, 0.03, 0.034]].map(([a, b, c, d, e]) => [a, b, c, d * k, e * k]), { seg: 14, sub: 2, up: UP, color: 'S' });
  const X = (v) => v * k, Yy = (v) => y + v * k, Z = (v) => z + v * k;
  S.both((s) => {
    S.egg(X(s * 0.037), Yy(-0.004), Z(0.093), 0.0185 * k, 0.0115 * k, 0.012 * k, '#fbf6ee', { w: 8, h: 5 }); S.egg(X(s * 0.036), Yy(-0.004), Z(0.1015), 0.0095 * k, 0.0108 * k, 0.007 * k, '#1a0e09', { w: 7, h: 4 });
    S.egg(X(s * 0.038), Yy(0.0075), Z(0.0965), 0.0205 * k, 0.0035 * k, 0.011 * k, '#1c100b', { w: 7, h: 3, rz: s * 0.05 }); if (fine || k > 1) S.egg(X(s * 0.039), Yy(0.029), Z(0.0965), 0.023 * k, (fem ? 0.003 : 0.0048) * k, 0.008 * k, HAIR, { w: 7, h: 3, rz: -s * 0.02 });
    S.egg(X(s * 0.096), Yy(-0.012), Z(-0.004), 0.011 * k, 0.026 * k, 0.017 * k, 'S', { w: 7, h: 5 }); if (fem) { S.egg(X(s * 0.1), Yy(-0.045), Z(0), 0.0105 * k, 0.0105 * k, 0.0105 * k, GOLD, { w: 6, h: 4 }); if (fine) S.loft([[X(s * 0.1), Yy(-0.052), Z(0), 0.006, 0.006], [X(s * 0.1), Yy(-0.072), Z(0), 0.013, 0.013]], { seg: 7, sub: 1, up: UP, color: GOLD }); }
  });
  S.loft([[0, Yy(0.012), Z(0.1), 0.008 * k, 0.006 * k], [0, Yy(-0.022), Z(0.109), 0.0125 * k, 0.012 * k], [0, Yy(-0.038), Z(0.104), 0.013 * k, 0.009 * k]], { seg: 7, sub: 1, up: UP, color: 'S' });
  S.both((s) => S.egg(X(s * 0.0105), Yy(-0.0625), Z(0.092), 0.0155 * k, 0.0052 * k, 0.012 * k, fem ? '#b23a44' : '#9a5546', { w: 8, h: 4, rz: s * 0.24 }));
  if (fem) S.egg(0, Yy(0.03), Z(0.1035), 0.0085 * k, 0.0085 * k, 0.005 * k, '#c8102e', { w: 7, h: 4 }); else S.egg(0, Yy(0.042), Z(0.1), 0.006 * k, 0.02 * k, 0.006 * k, '#e8402a', { w: 6, h: 4 });
  if (o.moustache) S.both((s) => S.egg(X(s * 0.017), Yy(-0.05), Z(0.1), 0.021 * k, 0.0058 * k, 0.008 * k, HAIR, { w: 7, h: 4, rz: -s * 0.25 }));
  // hair: a cap that ends in a real hairline on the forehead
  const hair = o.hair || HAIR, line = fem ? 0.07 : 0.066;
  if (!o.noHair) S.loft([[-0.1, 0.055, 0.045, -0.03], [-0.075, 0.084, 0.078, -0.022], [-0.03, 0.1, 0.103, -0.012], [0.02, 0.106, 0.113, -0.008], [0.065, 0.107, 0.116, -0.008], [0.1, 0.092, 0.1, -0.013], [0.13, 0.062, 0.068, -0.016], [0.15, 0.012, 0.014, -0.018]].map(([a, b, c, d]) => [0, Yy(a), Z(d), b * k, c * k]), { seg: 18, sub: 1, up: UP, radial: (a, t) => { const q = -0.1 + t * 0.25, f = Math.sin(a), hl = f > 0.05 ? line * sm(f, 0.0, 0.62) - (1 - f) * 0.03 : -0.2; return q < hl - 0.005 ? 0.86 : 1; }, paint: (t, a) => (fem && Math.abs(Math.cos(a)) < 0.1 && Math.sin(a) > 0 && t > 0.7 ? '#a01c22' : null), color: hair });
  o.more?.(X, Yy, Z, k); S.rig = old;
}
/** Arm with sleeve, elbow, hand. */
function arms(S, B, o) {
  const x0 = (B === LADY ? 0.152 : 0.172), fine = S.detail > 0.7; S.both((s) => {
    const r = limbRig(1, s), X = (v) => s * (x0 + v), f = o.fem ? 0.88 : 1;
    S.loft([...(o.sleeve < EL ? [] : [[X(0.018), SH - 0.07, 0, 0.044 * f, 0.046 * f], [X(0.032), EL + 0.06, 0, 0.038 * f, 0.04 * f], [X(0.036), EL, 0, 0.036 * f, 0.037 * f]]), [X(0.038), EL - 0.07, 0.004, 0.035 * f, 0.036 * f], [X(0.036), 0.86, 0.01, 0.026 * f, 0.025 * f], [X(0.035), 0.825, 0.012, 0.022 * f, 0.02 * f]], { seg: 9, sub: 1, up: UP, color: 'S', rig: r });
    const end = o.sleeve; if (end) { const g = o.fem ? 1.12 : 1.22, st = [[X(-0.04), SH + 0.046, 0, 0.008, 0.014], [X(-0.03), SH + 0.04, 0, 0.03, 0.036], [X(-0.016), SH + 0.02, 0, 0.046, 0.053], [X(-0.002), SH - 0.012, 0, 0.053, 0.059], [X(0.02), SH - 0.08, 0, 0.05 * f * g * 0.96, 0.052 * f * g]]; if (end < EL) st.push([X(0.034), EL + 0.03, 0, 0.044 * g, 0.045 * g], [X(0.038), EL - 0.08, 0, 0.041 * g, 0.042 * g]); st.push([X(end < EL ? 0.036 : 0.028), end, 0.004, (end < EL ? 0.036 : 0.042 * f) * g, (end < EL ? 0.036 : 0.044 * f) * g]); S.loft(st, { seg: 9, sub: 1, up: UP, cap: false, color: o.sleeveC, rig: r }); const e = st[st.length - 1]; S.loft([[e[0], end + 0.014, e[2], e[3] * 1.05, e[4] * 1.05], [e[0], end - 0.004, e[2], e[3] * 1.05, e[4] * 1.05]], { seg: 9, sub: 1, up: UP, cap: false, color: GOLD, rig: r }); }
    if (o.fem) for (const [y, c] of fine ? [[0.9, GOLD], [0.885, '#c8202e'], [0.87, GOLD], [0.855, '#1f8a5b']] : [[0.88, GOLD]]) S.loft([[X(0.036), y + 0.007, 0.009, 0.0285, 0.0285], [X(0.036), y - 0.007, 0.009, 0.0285, 0.0285]], { seg: 9, sub: 1, up: UP, cap: false, color: c, rig: r });
    // hand: palm, fingers held together, thumb
    S.loft([[X(0.035), 0.832, 0.012, 0.018, 0.02], [X(0.034), 0.8, 0.014, 0.014, 0.032], [X(0.033), 0.765, 0.017, 0.012, 0.033], [X(0.03), 0.72, 0.022, 0.009, 0.027], [X(0.027), 0.69, 0.026, 0.004, 0.012]], { seg: 8, sub: 1, up: UP, color: 'S', rig: r }); if (fine) S.loft([[X(0.03), 0.805, 0.034, 0.009, 0.01], [X(0.022), 0.77, 0.056, 0.0085, 0.009], [X(0.018), 0.745, 0.06, 0.003, 0.004]], { seg: 6, sub: 1, up: UP, color: 'S', rig: r });
  });
}
function feet(S, w, sandal, x = 0.07) { S.both((s) => { const r = limbRig(2, s, w); S.loft([[s * x, 0.16, -0.012, 0.034, 0.036], [s * x, 0.075, -0.01, 0.03, 0.034]], { seg: 8, sub: 1, up: UP, color: 'S', cap: false, rig: r }); S.loft([[s * x, 0.045, -0.055, 0.02, 0.018], [s * x, 0.05, -0.03, 0.034, 0.034], [s * x, 0.045, 0.03, 0.036, 0.032], [s * x, 0.032, 0.09, 0.041, 0.018], [s * x, 0.026, 0.135, 0.028, 0.01]], { seg: 9, sub: 1, color: 'S', rig: r }); S.loft([[s * x, 0.01, -0.07, 0.024, 0.009], [s * x, 0.01, -0.03, 0.038, 0.011], [s * x, 0.01, 0.08, 0.046, 0.011], [s * x, 0.01, 0.145, 0.03, 0.009]], { seg: 8, sub: 1, color: sandal, rig: r }); }); }
/** Cloth wrapped round the hips to the ankles. folds(angle, t) shapes it, t = 0 at the hem. */
function wrap(S, rows, folds, paint, w) {
  const fine = S.detail > 0.7, A = []; for (let i = 0; i < (fine ? 24 : 12); i++) A.push(Math.PI / 2 + (i / (fine ? 24 : 12) - 0.5) * 1.5); const n = fine ? 14 : 9; for (let i = 0; i < n; i++) A.push(Math.PI / 2 + 0.75 + (i / n) * (Math.PI * 2 - 1.5));
  S.loft(rows, { angles: A, sub: 1, up: UP, cap: false, radial: folds, paint, rig: (p) => ({ a: [3, w * sm(HIP - p.y, 0.02, 0.8), 0, 0] }) });
}
/** Keeps cloth lying on the body instead of cutting through it. */
const hug = (B, p, gap) => { if (p.y > 1.375 || p.y < 0.84) return p; const [, x, z, f] = at(B, p.y), q = Math.hypot(p.x / (x + gap), (p.z - f) / (z + gap)); if (q < 1) { p.x /= q || 1; p.z = f + (p.z - f) / (q || 1); } return p; };
/** Length of cloth along a line of [x, y, z, width vector], gathered into pleats across its width. */
function drape(S, B, line, o) {
  const fine = S.detail > 0.7, n = fine ? 26 : 13, m = fine ? 10 : 5, C = new THREE.CatmullRomCurve3(line.map((l) => new V(...l.slice(0, 3)))), W = new THREE.CatmullRomCurve3(line.map((l) => new V(...l.slice(3, 6)))), rows = [];
  for (let j = 0; j <= n; j++) { const t = j / n, c = C.getPoint(t), w = W.getPoint(t), T = C.getTangent(t), N = new V().crossVectors(T, w).normalize(); rows.push(Array.from({ length: m + 1 }, (_, i) => { const u = (i / m) * 2 - 1, g = (o.gap || 0.012) + (o.fold || 0.008) * (0.5 + 0.5 * Math.cos(u * Math.PI * 2.5)); const p = c.clone().addScaledVector(w, u); hug(B, p, g); if (p.y >= 1.36) p.y += g * 0.5; else if (p.y < 0.84) p.addScaledVector(N, (N.z * p.z > 0 ? 1 : -1) * g); return p; })); }
  S.sheet(rows, (t, u) => o.paint(t, u), { from: new V(0, 0, 0), rig: o.rig });
}
const pleat = (tint, u, k = 0.2) => [tint, 1 - k * (0.5 - 0.5 * Math.cos(u * Math.PI * 2.5))];

/** A saree as it is worn: pleats tucked in at the front, the length drawn round the hips, across the breast and over the left shoulder, its end hanging down the back. */
function saree(S, o = {}) {
  const B = LADY, folds = (a, t) => { const d = a - Math.PI / 2, f = Math.exp(-Math.pow(d / 0.42, 4)), low = 1 - t; return 1 + f * (0.018 + 0.1 * low) * Math.cos(d * 19) + f * 0.05 + (1 - f) * 0.022 * low * Math.sin(a * 7 + 1); };
  wrap(S, [[0, 0.03, 0.0, 0.19, 0.172], [0, 0.075, 0, 0.187, 0.169], [0, 0.082, 0, 0.187, 0.169], [0, 0.125, 0, 0.184, 0.166], [0, 0.133, 0, 0.183, 0.165], [0, 0.139, 0, 0.183, 0.165], [0, 0.3, 0, 0.174, 0.154], [0, 0.5, 0, 0.17, 0.144], [0, 0.7, 0, 0.176, 0.14], [0, 0.85, 0, 0.172, 0.132], [0, 0.93, 0, 0.16, 0.122], [0, 1.0, 0.002, 0.126, 0.098], [0, 1.018, 0.003, 0.118, 0.09]], folds, (t, a, p) => { const d = a - Math.PI / 2, f = Math.exp(-Math.pow(d / 0.42, 4)), k = 1 - f * 0.26 * (0.5 - 0.5 * Math.cos(d * 19)); return p.y < 0.079 ? GOLD : p.y < 0.128 ? ['B', k] : p.y < 0.134 ? GOLD : ['A', k]; }, 0.62);
  feet(S, 0.62, '#6a3a24', 0.062);
  trunk(S, B, 1.0, 1.1, 'S', 1, { n: 3 }); trunk(S, B, 1.095, 1.335, 'B', 1.05, { n: 8 }); trunk(S, B, 1.09, 1.104, GOLD, 1.075, { n: 2 }); trunk(S, B, 1.33, 1.375, 'S', 1.0, { n: 3 });
  const end = { a: [4, 1, 0, 0] };
  const back = o.veil ? [] : [[0.12, 1.385, -0.03, 0.058, 0, 0.012], [0.118, 1.31, -0.105, 0.07, 0, 0], [0.108, 1.12, -0.14, 0.078, 0, 0.004], [0.1, 0.9, -0.17, 0.084, 0, 0.006], [0.094, 0.68, -0.185, 0.088, 0, 0.008], [0.09, 0.45, -0.19, 0.09, 0, 0.008]];
  drape(S, B, [[-0.17, 0.93, -0.03, 0, 0.075, 0], [-0.13, 0.965, 0.09, 0.0, 0.082, 0], [-0.05, 1.035, 0.13, -0.035, 0.085, 0], [0.03, 1.15, 0.14, -0.062, 0.062, 0], [0.09, 1.27, 0.11, -0.062, 0.03, 0.01], [0.118, 1.365, 0.045, -0.056, 0.008, 0.02], ...back, ...(o.veil ? [[0.12, 1.385, -0.02, 0.055, 0, 0.012], [0.115, 1.34, -0.08, 0.06, 0, 0]] : [])], { gap: 0.013, fold: 0.012, rig: (p, t) => (p.z < -0.05 && p.y < 1.25 && t > 0.5 ? { a: [4, sm(1.25 - p.y, 0, 0.8), 0, 0] } : null), paint: (t, u) => (Math.abs(u) > 0.86 ? GOLD : !o.veil && t > 0.965 ? GOLD : !o.veil && t > 0.87 && S.detail > 0.7 ? pleat('B', u) : pleat('A', u, 0.24)) }); void end;
  trunk(S, B, 1.004, 1.026, GOLD, 1.1, { n: 2 }); // waist chain
  arms(S, B, { fem: true, sleeve: 1.12, sleeveC: 'B' });
  S.loft([[0, 1.352, 0.004, 0.071, 0.064], [0, 1.34, 0.006, 0.079, 0.071]], { seg: 14, sub: 1, up: UP, cap: false, color: GOLD }); S.egg(0, 1.318, 0.082, 0.014, 0.017, 0.007, GOLD, { w: 7, h: 4 });
  head(S, { fem: true, hair: o.hair, more: (X, Y, Z) => {
    if (o.veil) { // the end of the saree drawn over the head and falling behind the shoulders
      const rows = [], n = S.detail > 0.7 ? 16 : 9, m = S.detail > 0.7 ? 18 : 10; for (let j = 0; j <= n; j++) { const t = j / n; rows.push(Array.from({ length: m + 1 }, (_, i) => { const u = (i / m) * 2 - 1, a = u * 1.95, fold = 1 + 0.03 * Math.sin(u * 13) * sm(t, 0.35, 1); if (t < 0.4) { const q = t / 0.4, y = Y(0.165) - 0.0 + (Y(-0.06) - Y(0.165)) * Math.pow(q, 1.9), r = 0.02 + 0.108 * Math.sqrt(Math.min(1, q * 1.5)); return new V(Math.sin(a) * r * 1.02, y + (Math.abs(u) > 0.7 ? 0.0 : 0), Z(-0.012) - Math.cos(a) * r * 1.1); } const q = (t - 0.4) / 0.6, y = Y(-0.06) - q * 0.66, r = lerp(0.128, 0.2, sm(q, 0, 0.3)) * lerp(1, 0.92, sm(q, 0.4, 1)) * fold, A = a * lerp(1, 0.72, q); return new V(Math.sin(A) * r * 0.98, y, -0.004 - Math.cos(A) * r * 0.78); })); }
      S.sheet(rows, (t, u) => (Math.abs(u) > 0.93 || t > 0.97 ? GOLD : ['A', 1 - 0.14 * (0.5 + 0.5 * Math.sin(u * 13))]), { from: new V(0, 0, 0), rig: (p, t) => ({ a: t < 0.42 ? [5, 1, 0, 0] : [4, sm(t, 0.45, 1) * 0.8, 0, 0] }) });
    } else { S.egg(0, Y(-0.012), Z(-0.128), 0.056, 0.053, 0.044, o.hair || HAIR, { w: 10, h: 7 }); const n = S.detail > 0.7 ? 13 : 7; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; S.egg(Math.cos(a) * 0.056, Y(-0.012) + Math.sin(a) * 0.054, Z(-0.112), 0.0165, 0.0165, 0.0165, i % 5 === 0 ? '#ff9a2e' : '#fffaf0', { w: 6, h: 4 }); } } } });
}
/** Dhoti: each leg wrapped, pleats between them. */
function dhoti(S, color = '#f6eeda') { S.both((s) => { S.loft([[s * 0.082, 0.1, 0.0, 0.05, 0.052], [s * 0.084, 0.126, 0, 0.054, 0.058], [s * 0.084, 0.132, 0, 0.0545, 0.0585], [s * 0.086, 0.28, -0.004, 0.066, 0.07], [s * 0.084, KN, 0.004, 0.075, 0.082], [s * 0.078, 0.66, 0.002, 0.088, 0.1], [s * 0.066, 0.82, 0, 0.092, 0.108], [s * 0.05, 0.9, 0, 0.09, 0.1]], { seg: 14, sub: 2, up: UP, cap: false, radial: (a, t) => 1 + 0.045 * (1 - t * 0.6) * Math.sin(a * 6 + t * 2), paint: (t, a, p) => (p.y < 0.128 ? GOLD : [color, 1 - 0.13 * (0.5 - 0.5 * Math.sin(a * 6 + t * 2))]), rig: limbRig(2, s) }); }); S.sheet(Array.from({ length: 9 }, (_, j) => Array.from({ length: 6 }, (_, i) => { const u = (i / 5) * 2 - 1, t = j / 8, w = 0.02 + t * 0.052; return new V(u * w, 0.86 - t * 0.66, 0.112 - t * 0.02 + 0.012 * Math.cos(u * 8)); })), (t, u) => (t > 0.95 ? GOLD : [color, 0.86 + 0.14 * Math.cos(u * 8)]), { rig: (p) => ({ a: [3, 0.5 * sm(HIP - p.y, 0, 0.8), 0, 0] }) }); feet(S, 1, '#5a3420', 0.082); }
function kurta(S, hem, o = {}) {
  const B = GENT, st = []; for (const y of [hem, hem + 0.02, hem + 0.026, 0.66, 0.76, 0.86, 0.95, 1.04, 1.12, 1.2, 1.28, 1.335, 1.365]) if (y <= hem + 0.026 ? st.length < 3 && y >= hem : y > hem + 0.05) { const [, x, z, f] = at(B, Math.max(0.86, y)), g = 1.1 + 0.22 * sm(0.95 - y, 0, 0.45); st.push([0, y, f, x * g, z * g]); }
  S.loft(st, { seg: 20, sub: 1, up: UP, cap: false, radial: (a, t) => 1 + 0.022 * (1 - t) * Math.sin(a * 8), paint: (t, a, p) => (p.y < hem + 0.022 ? GOLD : ['A', 1 - 0.1 * (1 - t) * (0.5 - 0.5 * Math.sin(a * 8))]), rig: (p) => ({ a: [3, sm(HIP - p.y, -0.02, 0.1), 0, 1] }) }); S.loft([[0, 1.355, -0.002, 0.066, 0.06], [0, 1.392, -0.002, 0.054, 0.053]], { seg: 12, sub: 1, up: UP, cap: false, color: o.collar || GOLD }); for (let i = 0; i < 4; i++) { const [, , z, f] = at(B, 1.31 - i * 0.075); S.egg(0, 1.31 - i * 0.075, f + z * 1.1 + 0.002, 0.009, 0.009, 0.005, GOLD, { w: 6, h: 4 }); }
  arms(S, B, { sleeve: 0.86, sleeveC: 'A' });
}
/** Folded shoulder cloth, front and back. */
const stole = (S, tint = 'B', low = 0.72) => drape(S, GENT, [[0.1, low, 0.15, 0.045, 0, 0.004], [0.1, 0.9, 0.15, 0.045, 0, 0.004], [0.108, 1.1, 0.135, 0.046, 0, 0.006], [0.114, 1.28, 0.11, 0.046, 0, 0.008], [0.118, 1.375, 0.03, 0.046, 0, 0], [0.118, 1.36, -0.06, 0.046, 0, 0], [0.112, 1.2, -0.13, 0.046, 0, -0.004], [0.106, 1.0, -0.145, 0.046, 0, -0.004], [0.1, low + 0.08, -0.15, 0.046, 0, -0.004]], { gap: 0.03, fold: 0.007, rig: (p) => (p.y < 1.0 ? { a: [4, sm(1.0 - p.y, 0, 0.5) * 0.5, 0, 0] } : null), paint: (t, u) => (t < 0.03 || t > 0.97 || Math.abs(u) > 0.84 ? GOLD : pleat(tint, u)) });
function turban(S, X, Y, Z, tint = 'B') { for (let i = 0; i < 4; i++) { const n = 18, st = []; for (let j = 0; j <= n; j++) { const a = (j / n) * Math.PI * 2, tilt = Math.sin(a * (i % 2 ? 1 : 2) + i) * 0.012 + Math.sin(a) * (i % 2 ? 0.014 : 0.02); st.push([Math.cos(a) * (0.099 - i * 0.011), Y(0.072 + i * 0.026) + tilt, Z(-0.01) + Math.sin(a) * (0.108 - i * 0.012), 0.024, 0.021]); } S.loft(st, { seg: 7, sub: 1, paint: (t, a) => [tint, 1 - 0.2 * (0.5 - 0.5 * Math.sin(a * 2 + t * 40))] }); } S.egg(0, Y(0.15), Z(-0.012), 0.07, 0.034, 0.074, tint, { w: 10, h: 5 }); S.egg(0, Y(0.105), Z(0.118), 0.013, 0.02, 0.008, GOLD, { w: 7, h: 4 }); }

const MODEL = {
  woman: (S) => saree(S),
  lady: (S) => saree(S, { veil: true, hair: '#4a4240' }),
  man: (S) => { dhoti(S); kurta(S, 0.56); stole(S); head(S, { moustache: true, more: (X, Y, Z) => turban(S, X, Y, Z) }); },
  /** Bare-headed, in a long white mundu with a gold border. */
  gent: (S) => { wrap(S, [[0, 0.06, 0, 0.172, 0.158], [0, 0.1, 0, 0.17, 0.156], [0, 0.108, 0, 0.17, 0.156], [0, 0.3, 0, 0.162, 0.146], [0, 0.55, 0, 0.158, 0.136], [0, 0.78, 0, 0.146, 0.114], [0, 0.88, 0, 0.13, 0.1]], (a, t) => { const d = a - 1.9; return 1 + 0.07 * (1 - t) * Math.exp(-d * d * 9) + 0.02 * (1 - t) * Math.sin(a * 6); }, (t, a, p) => (p.y < 0.104 || Math.abs(a - 1.98) < 0.05 ? GOLD : ['#fbf6e8', 1 - 0.1 * (0.5 - 0.5 * Math.sin(a * 6))]), 0.62); feet(S, 0.62, '#5a3420', 0.07); kurta(S, 0.76); stole(S, '#fbf6e8', 0.86); head(S, { moustache: true }); },
  boy: (S) => { dhoti(S); kurta(S, 0.6); head(S, { big: 1.24 }); },
  girl: (S) => {
    wrap(S, [[0, 0.08, 0, 0.27, 0.25], [0, 0.12, 0, 0.266, 0.246], [0, 0.128, 0, 0.265, 0.245], [0, 0.17, 0, 0.258, 0.238], [0, 0.178, 0, 0.257, 0.237], [0, 0.184, 0, 0.256, 0.236], [0, 0.4, 0, 0.225, 0.2], [0, 0.65, 0, 0.19, 0.158], [0, 0.88, 0, 0.158, 0.12], [0, 1.02, 0.003, 0.12, 0.092]], (a, t) => 1 + 0.045 * (1 - t) * Math.cos(a * 14), (t, a, p) => { const k = 1 - 0.18 * (0.5 - 0.5 * Math.cos(a * 14)); return p.y < 0.124 || (p.y > 0.17 && p.y < 0.18) ? GOLD : p.y < 0.17 ? ['B', k] : ['A', k]; }, 0.55); feet(S, 0.6, '#8a3a4a', 0.062);
    trunk(S, LADY, 1.0, 1.335, 'B', 1.05, { n: 8 }); trunk(S, LADY, 1.33, 1.375, 'S', 1, { n: 3 }); trunk(S, LADY, 1.0, 1.024, GOLD, 1.12, { n: 2 }); arms(S, LADY, { fem: true, sleeve: 1.14, sleeveC: 'B' });
    drape(S, LADY, [[-0.13, 0.95, 0.09, 0.0, 0.045, 0], [-0.04, 1.05, 0.125, -0.03, 0.04, 0], [0.05, 1.2, 0.135, -0.04, 0.03, 0], [0.11, 1.35, 0.05, -0.04, 0.006, 0.01], [0.112, 1.33, -0.08, 0.046, 0, 0], [0.105, 1.1, -0.14, 0.05, 0, 0], [0.1, 0.8, -0.18, 0.055, 0, 0]], { gap: 0.012, fold: 0.008, rig: (p, t) => (t > 0.6 ? { a: [4, sm(1.2 - p.y, 0, 0.5) * 0.7, 0, 0] } : null), paint: (t, u) => (Math.abs(u) > 0.84 || t > 0.95 ? GOLD : pleat('#ffd9a0', u)) });
    head(S, { fem: true, big: 1.22, more: (X, Y, Z) => S.both((s) => { S.loft([[X(s * 0.085), Y(-0.02), Z(-0.06), 0.026, 0.026], [X(s * 0.118), Y(-0.06), Z(-0.05), 0.03, 0.03], [X(s * 0.12), Y(-0.13), Z(-0.03), 0.026, 0.026], [X(s * 0.112), Y(-0.2), Z(-0.015), 0.02, 0.02], [X(s * 0.11), Y(-0.25), Z(-0.01), 0.006, 0.006]], { seg: 8, sub: 3, up: UP, radial: (a, t) => 1 + 0.16 * Math.sin(t * 34), color: HAIR }); for (const [dy, c] of [[-0.05, '#ff5f8a'], [-0.205, '#ff5f8a']]) S.egg(X(s * 0.117), Y(dy), Z(-0.04), 0.036, 0.018, 0.036, c, { w: 8, h: 4 }); }) });
  },
  drummer: (S) => { MODEL.man(S); S.place({ y: 0.9, z: 0.3, rz: Math.PI / 2 }, () => { S.loft([[0, -0.28, 0, 0.118, 0.118], [0, -0.14, 0, 0.165, 0.165], [0, 0, 0, 0.178, 0.178], [0, 0.14, 0, 0.165, 0.165], [0, 0.28, 0, 0.118, 0.118]], { seg: 16, sub: 2, up: UP, cap: false, color: '#a3341f' }); for (const [e, q] of [[-0.2, 0.15], [-0.04, 0.18], [0.04, 0.18], [0.2, 0.15]]) S.loft([[0, e - 0.009, 0, q, q], [0, e + 0.009, 0, q, q]], { seg: 16, sub: 1, up: UP, cap: false, color: GOLD }); for (const e of [-1, 1]) { S.loft([[0, e * 0.282 - 0.01, 0, 0.128, 0.128], [0, e * 0.282 + 0.01, 0, 0.128, 0.128]], { seg: 16, sub: 1, up: UP, color: '#5a2c1a' }); S.egg(0, e * 0.292, 0, 0.115, 0.006, 0.115, '#f6e8c8', { w: 14, h: 3 }); S.egg(0, e * 0.297, 0, 0.045, 0.005, 0.045, '#2a1a16', { w: 10, h: 3 }); } }); drape(S, GENT, [[-0.16, 0.96, 0.2, 0.0, 0.03, 0], [-0.05, 1.14, 0.15, -0.022, 0.022, 0], [0.09, 1.34, 0.08, -0.026, 0.012, 0], [0.12, 1.385, -0.02, 0.028, 0, 0], [0.04, 1.2, -0.15, 0.022, 0.018, 0], [-0.06, 0.97, -0.15, 0.02, 0.02, 0]], { gap: 0.045, fold: 0.002, paint: (t, u) => (Math.abs(u) > 0.7 ? GOLD : '#d8432a') }); },
};
const made = new Map();
function body(kind, detail) {
  const key = kind + detail; if (!made.has(key)) { const S = new Form(detail); MODEL[kind](S); const g = S.build({ rig: true, tint: true, shade: 0.3 }), G = new THREE.BufferGeometry(); G.setAttribute('position', g.attributes.position); G.setAttribute('normal', g.attributes.normal); G.setAttribute('aBase', g.attributes.color); G.setAttribute('aTint', g.attributes.aTint); G.setAttribute('aLimb', g.attributes.rigA); G.setIndex(g.index); made.set(key, G); }
  const src = made.get(key), g = new THREE.BufferGeometry(); for (const n in src.attributes) g.setAttribute(n, src.attributes[n]); g.setIndex(src.index); return g;
}

const CLOTH = ['#d8452a', '#e98a1f', '#c21858', '#1f8a5b', '#2a62b8', '#7a2fa0', '#e8b93a', '#b3202c', '#15808a'];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

const TAU = Math.PI * 2, SKIRT = { woman: 0.84, lady: 0.8, gent: 0.86, girl: 0.86 }; // a wrapped cloth shortens the step
export class Crowd {
  /** counts: { man: 10, woman: 10, boy: 2, girl: 2, drummer: 3 } */
  constructor(ctx, counts, o = {}) {
    this.group = new THREE.Group(); this.time = ctx.uniforms.uTime; this.kinds = {}; this.list = []; const total = Object.values(counts).reduce((a, b) => a + b, 0), detail = o.detail ?? (ctx.q.name === 'low' ? 0.5 : total > 30 ? 0.55 : ctx.q.name === 'high' ? 1 : 0.71);
    const mat = (this.mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
    mat.onBeforeCompile = (s) => {
      s.uniforms.uTime = ctx.uniforms.uTime;
      s.vertexShader = `uniform float uTime; attribute vec3 aBase; attribute float aTint; attribute vec4 aLimb; attribute vec3 iA; attribute vec3 iB; attribute vec3 iS; attribute vec3 iAnim; attribute vec4 iLeg; attribute vec4 iFoot; varying vec3 vCl;
        vec2 rt(vec2 v, float a){ float c=cos(a),s=sin(a); return vec2(v.x*c-v.y*s, v.x*s+v.y*c); }
        float legz(vec2 q, float l){ return l<.41 ? tan(-q.x)*l : tan(-q.x)*.41 + tan(clamp(-q.x-q.y,-1.2,1.2))*(l-.41); }
        // iLeg: hip and knee, left then right. iFoot: ankles, drop of the hips, how much of a walk. m: 0 idle, 1 walk, 2 dance, 3 namaste, 4 carry, 5 seated
        void pose(inout vec3 p, inout vec3 n){
          float m=iAnim.x, own=iAnim.y*6.2832, ph=(m<1.5?0.:uTime*8.)+own, sd=aLimb.z, sx=p.x<0.?-1.:1., k=aLimb.x, walk=float(m>.5&&m<1.5), dance=float(m>1.5&&m<2.5), sit=float(m>4.5), breath=sin(uTime*1.6+own*(1.-walk)), W=walk*iFoot.w; vec2 mine=sd>0.?iLeg.xy:iLeg.zw, other=sd>0.?iLeg.zw:iLeg.xy;
          if(k>.5&&k<1.5){
            vec4 q=vec4(-.04+.02*breath,-.28,.16,.05); // shoulder, elbow, forearm inward, away from the body
            if(walk>.5){ float g=other.x+.1; q=mix(q,vec4(g*.82+.05,-.26-.55*max(0.,-g),.12,.05),W); }
            else if(dance>.5) q=vec4(-2.35+.3*sin(ph+sd*.8),-.55-.25*sin(ph*.5),-.12,.24+.1*sin(ph*.5));
            else if(m>2.5&&m<3.5) q=mix(q,vec4(-.42,-1.92,.535,-.02),iAnim.z);
            else if(m>3.5&&m<4.5) q=vec4(-.42,-1.12,.42,0.);
            else if(sit>.5) q=vec4(-.42,-.62,.22,.12);
            vec2 e=vec2(${(0.19).toFixed(3)}*sd,${EL.toFixed(3)}); float w=smoothstep(e.y+.045,e.y-.045,p.y);
            p.xy=rt(p.xy-e,-q.z*sd*w)+e; n.xy=rt(n.xy,-q.z*sd*w); p.yz=rt(vec2(p.y-e.y,p.z),q.y*w)+vec2(e.y,0.); n.yz=rt(n.yz,q.y*w);
            float v=smoothstep(${(SH + 0.03).toFixed(3)},${(SH - 0.05).toFixed(3)},p.y+step(.5,w)*2.*0.); v=max(v,w); vec2 h=vec2(.155*sd,${SH.toFixed(3)});
            p.xy=rt(p.xy-h,q.w*sd*v)+h; n.xy=rt(n.xy,q.w*sd*v); p.yz=rt(vec2(p.y-h.y,p.z),q.x*v)+vec2(h.y,0.); n.yz=rt(n.yz,q.x*v);
          } else if(k>1.5&&k<2.5){
            float a=0.,b=0.,o=0.; if(walk>.5){ a=mine.x; b=mine.y; float f=sd>0.?iFoot.x:iFoot.y, w=smoothstep(.115,.065,p.y); vec2 e=vec2(.07,-.01); p.yz=rt(p.yz-e,f*w)+e; n.yz=rt(n.yz,f*w); } else if(dance>.5){ float l=max(0.,sin(ph*.5+sd*1.57)); a=-.6*l*aLimb.y; b=1.*l*aLimb.y; } else if(sit>.5){ a=-1.42; b=2.45; o=.72; }
            float w=smoothstep(${(KN + 0.05).toFixed(3)},${(KN - 0.05).toFixed(3)},p.y), v=smoothstep(${(HIP + 0.03).toFixed(3)},${(HIP - 0.1).toFixed(3)},p.y); p.yz=rt(vec2(p.y-${KN.toFixed(3)},p.z),b*w)+vec2(${KN.toFixed(3)},0.); n.yz=rt(n.yz,b*w); p.yz=rt(vec2(p.y-${HIP.toFixed(3)},p.z),a*v)+vec2(${HIP.toFixed(3)},0.); n.yz=rt(n.yz,a*v);
            if(o>0.){ vec2 h=vec2(.07*sd,0.); p.xz=rt(p.xz-h,-o*sd*v)+h; n.xz=rt(n.xz,-o*sd*v); }
          } else if(k>2.5&&k<3.5){
            float l=max(0.,${HIP.toFixed(3)}-p.y), s=clamp(p.x*13.,-1.,1.); if(walk>.5){ float zl=legz(iLeg.xy,l), zr=legz(iLeg.zw,l), side=mix(zr,zl,s*.5+.5), f=clamp(p.z*9.,-1.,1.), ends=f>0.?max(zl,zr):min(zl,zr); p.z+=mix(side,ends,(.72-.32*aLimb.w)*abs(f))*min(1.,aLimb.y*1.5)*.92+aLimb.w*sign(p.z)*.03*smoothstep(0.,.1,l)*W; p.x*=1.-.06*l*W; } else if(dance>.5){ p.x+=sin(ph*.5)*.1*l; p.z+=cos(ph*.5)*.07*l*s*(1.-aLimb.w); if(p.z>0.) p.z+=aLimb.w*max(0.,sin(ph*.5+s*1.57))*(l*.85+.05*smoothstep(0.,.08,l)); } else p.x+=.008*breath*l;
            if(sit>.5){ float r=smoothstep(${HIP.toFixed(3)},.2,p.y); p.y=mix(p.y,.66+p.y*.12,smoothstep(.95,.8,p.y)); p.xz*=1.+r*.9; p.z+=.12*r; }
          } else if(k>3.5&&k<4.5){
            float w=aLimb.y; float o2=own*(1.-walk); p.z-=w*(.03+W*.05)*(1.+sin(uTime*2.3+o2+p.y*5.)); p.x+=w*.025*sin(uTime*1.7+o2+p.y*4.)+w*W*.03*sin(own-1.2); if(sit>.5) p.y=mix(p.y,max(p.y,.68),1.);
          } else if(k>4.5){ float o2=own*(1.-walk)+aBase.x*0.+iS.x*40.*walk, y=.16*sin(uTime*.5+o2)*(1.-W*.45), t=(m>2.5&&m<3.5?.2*iAnim.z:.03*breath+dance*.1*sin(ph*.5)); p.yz=rt(vec2(p.y-1.38,p.z),t)+vec2(1.38,0.); n.yz=rt(n.yz,t); p.xz=rt(p.xz,y); n.xz=rt(n.xz,y); }
          if(walk>.5){ // weight goes over the standing foot, hips and shoulders turn against each other, the head stays level
            float up=smoothstep(.05,.88,p.y), c=cos(own), tw=W*c*mix(.09*smoothstep(.55,.9,p.y),-.1,smoothstep(.92,1.28,p.y))*(1.-smoothstep(1.36,1.42,p.y)); if(k<1.5||k>2.5){ p.xz=rt(p.xz,tw); n.xz=rt(n.xz,tw); }
            p.x+=W*.02*cos(own-1.95)*up; float a=.035*W; p.yz=rt(vec2(p.y-.9,p.z),a*smoothstep(.85,1.,p.y))+vec2(.9,0.); p.y-=iFoot.z; }
          if(dance>.5){ p.y+=abs(sin(ph))*.09; p.x+=sin(ph*.5)*.05*p.y; }
          if(sit>.5) p.y-=.72;
        }
        ` + s.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal, posed=position; pose(posed,objectNormal);')
        .replace('#include <begin_vertex>', 'vec3 transformed=posed; vCl=aBase*(aTint<.5?vec3(1.):aTint<1.5?iA:aTint<2.5?iB:iS);');
      s.fragmentShader = 'varying vec3 vCl;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=vCl;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb * (ambientLightColor + vec3(.25)), .22);\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = () => 'jp-people';
    // soft contact shadows under everybody, one draw call
    this.soft = canvasTex(64, 64, (g, W) => { const r = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, W, W); });
    this.shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.soft, color: '#120a08', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), Math.max(1, total)); this.shade.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.shade.frustumCulled = false; this.shade.count = 0; this.shade.name = 'crowd:shade'; this.group.add(this.shade);
    for (const [k, n] of Object.entries(counts)) {
      if (!n) continue;
      const geo = body(k, detail), im = new THREE.InstancedMesh(geo, mat, n);
      for (const a of ['iA', 'iB', 'iS', 'iAnim']) geo.setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); for (const a of ['iLeg', 'iFoot']) geo.setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage));
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.people = []; im.castShadow = false; im.name = 'crowd:' + k;
      this.kinds[k] = im; this.group.add(im);
    }
  }
  add(kind, o = {}) {
    const im = this.kinds[kind]; if (!im || im.people.length >= im.instanceMatrix.count) return { x: 0, y: 0, z: 0, ...o, kind, im: null }; // full: an invisible stand-in, so callers never need to check
    const i = im.count++, last = im.people.length, r = Math.abs(Math.sin((this.list.length + 1) * 91.7) * 4375.85) % 1;
    const p = { im, i, x: 0, y: 0, z: 0, ry: 0, s: (kind === 'boy' || kind === 'girl' ? 0.72 : 1) * (0.94 + r * 0.12), mode: 'idle', phase: r, kind, ...o };
    im.people.push(p); if (i !== last) { im.count--; p.i = last; }
    this.color(p, o.a ?? CLOTH[(r * 97 | 0) % CLOTH.length], o.b ?? CLOTH[(r * 57 | 0) % CLOTH.length], o.skin ?? SKIN[(r * 31 | 0) % SKIN.length]);
    p.n = this.shade.count++; this.list.push(p); this.put(p); return p;
  }
  color(p, a, b, s) {
    if (!p.im) return;
    const g = p.im.geometry.attributes;
    for (const [n, v] of [['iA', a], ['iB', b], ['iS', s]]) if (v !== undefined) { _c.set(v); g[n].setXYZ(p.i, _c.r, _c.g, _c.b); g[n].needsUpdate = true; }
  }
  put(p) {
    if (!p.im) return;
    _m.compose(_p.set(p.x, p.y, p.z), _q.setFromAxisAngle(_up, p.ry), _s.setScalar(p.hidden ? 0.0001 : p.s));
    p.im.setMatrixAt(p.i, _m); p.im.instanceMatrix.needsUpdate = true;
    _s.setScalar(p.hidden ? 0.0001 : p.s * (p.mode === 'seated' ? 1.25 : 0.8)); _m.compose(_p.set(p.x, p.y + 0.015, p.z), _q, _s); this.shade.setMatrixAt(p.n, _m); this.shade.instanceMatrix.needsUpdate = true;
    const a = p.im.geometry.attributes.iAnim, md = MODE[p.mode] ?? 0; let ph = p.phase, mix = p.blend ?? 1;
    if (md === 1) { this.walk(p); ph = p.u; mix = 1; } else p.gx = undefined;
    if (a.getX(p.i) !== md || a.getY(p.i) !== Math.fround(ph) || a.getZ(p.i) !== Math.fround(mix)) { a.setXYZ(p.i, md, ph, mix); a.needsUpdate = true; }
  }
  /** The steps follow from the ground really covered, so a planted foot never slides, whoever moves the person and however fast. */
  walk(p) {
    const now = this.time.value, dt = Math.min(0.12, now - (p.gt ?? now)), long = SKIRT[p.kind] || 1; p.gt = now; if (p.u === undefined) { p.u = p.phase; p.k = 0; p.vel = 0; }
    if (dt > 0) {
      let d = p.gx === undefined ? 0 : ((p.x - p.gx) * Math.sin(p.ry) + (p.z - p.gz) * Math.cos(p.ry)) / p.s; if (Math.abs(d) > 0.6) d = p.vel * dt; // carried along by a jump of the view
      let w = p.gr === undefined ? 0 : (p.ry - p.gr) % TAU; if (w > Math.PI) w -= TAU; if (w < -Math.PI) w += TAU; const spin = Math.min(1.5, Math.abs(w / dt)), e = 1 - Math.exp(-7 * dt);
      p.vel += (Math.max(0, d / dt) - p.vel) * e; p.stride = strideAt(p.vel, long) ; p.k += (Math.max(sm(p.vel, 0.02, 0.42), sm(spin, 0.15, 0.8) * 0.55) - p.k) * e; p.u = (p.u + Math.max(0, d) / p.stride + (p.vel < 0.2 ? spin * dt * 0.42 : 0)) % 1;
      p.gx = p.x; p.gz = p.z; p.gr = p.ry;
    }
    const S = p.vel > 0.02 ? p.stride * Math.min(1, p.vel / 0.12) : 0, L = p.im.geometry.attributes.iLeg, F = p.im.geometry.attributes.iFoot, drop = dip(p.u, p.k), i = p.i * 4, f0 = leg(p.u, S, p.k, drop, L.array, i), f1 = leg((p.u + 0.5) % 1, S, p.k, drop, L.array, i + 2);
    F.setXYZW(p.i, f0, f1, drop, p.k); L.needsUpdate = F.needsUpdate = true;
  }
  /** Draw only the people near `eye`: the drawn ones are kept packed at the front of each instance buffer. */
  cull(eye, max) {
    for (const im of Object.values(this.kinds)) for (const p of [...im.people]) {
      const want = !p.hidden && (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2 < max * max, on = p.i < im.count;
      if (want && !on) this.swap(im, p.i, im.count++); else if (!want && on) this.swap(im, p.i, --im.count);
    }
  }
  swap(im, i, j) {
    if (i === j) return; const A = im.people[i], B = im.people[j]; im.people[i] = B; im.people[j] = A; A.i = j; B.i = i;
    for (const a of [im.instanceMatrix, ...['iA', 'iB', 'iS', 'iAnim', 'iLeg', 'iFoot'].map((n) => im.geometry.attributes[n])]) { const n = a.itemSize, d = a.array; for (let k = 0; k < n; k++) { const t = d[i * n + k]; d[i * n + k] = d[j * n + k]; d[j * n + k] = t; } a.needsUpdate = true; }
  }
  dispose() { this.shade.geometry.dispose(); this.shade.material.dispose(); this.shade.dispose(); this.soft.dispose(); Object.values(this.kinds).forEach((m) => { m.geometry.dispose(); m.dispose(); }); this.mat.dispose(); }
}
