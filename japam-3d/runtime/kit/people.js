// Devotees. One draw call per body type; walking, dancing and namaste are animated on the GPU.
import { HOLD } from './umbrella.js';
import * as THREE from './three.js';
import { Form } from './form.js';
import { canvasTex } from './materials.js';
import { leg, dip, strideAt } from './gait.js';
import { relight, lightKey } from './light.js';

const SKIN = ['#b27a52', '#c48b61', '#d3a077', '#96623f', '#a56c46'];
const GOLD = '#e0aa3e', HAIR = '#1d1310';
/** haul: walks with both hands on a bar in front. bear: walks with the arms down, holding a bar at the side. joy: walks with raised arms. drum: walks and beats the drum. pour: seated, both hands on a long spoon.
 * talk: stands and speaks with the hands. bell: one hand up at a bell rope. offer: both open hands held out with flowers. lead: walks with one hand in somebody else's (blend: 1 the left hand, -1 the right one).
 * work, craft: stands or sits and has something in the hands. p.hl and p.hr are the angles of the left and the right arm (see hands.js), p.fist = [left, right] closes the hands, p.lean bends the trunk forward. */
export const MODE = { idle: 0, walk: 1, dance: 2, namaste: 3, carry: 4, seated: 5, haul: 6, bear: 7, joy: 8, drum: 9, pour: 10, talk: 11, bell: 12, offer: 13, lead: 14, settle: 15, work: 16, craft: 17 };
/** What somebody does with head and hands besides walking or standing, p.mind = { yaw, pitch, act, on }: where the head is turned, and act, done by the left hand if on > 0, by the right one if on < 0.
 * talk: speaks, one hand explains. behind: both hands folded behind the back. point: shows something to the side of yaw. drape: puts the end of the saree or the shawl right. brow: wipes the forehead. stick: leans on a stick (gent only). */
export const ACT = { none: 0, talk: 1, behind: 2, point: 3, drape: 4, brow: 5, stick: 6, umbrella: 7 }; // an old man with a stick lifts an umbrella with the other hand: 7.6 (still down) to 8.5 (up)
const steps = (m) => m === 1 || (m > 5 && m < 10) || m === 14;

/* ------------------------------------------------ bodies
 * Modelled as smooth skins (see form.js), 1.7 m tall, facing +z, their left at +x.
 * rig a: [joint, weight, side]: 1 arm, 2 leg, 3 skirt, 4 loose end of cloth, 5 head. */
const SH = 1.3, EL = 1.045, HIP = 0.88, KN = 0.47, V = THREE.Vector3, sm = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
const at = (tab, y) => { let i = 0; while (i < tab.length - 2 && y > tab[i + 1][0]) i++; const a = tab[i], b = tab[i + 1], k = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return a.map((v, n) => lerp(v, b[n], k)); };
// half width, half depth and forward shift of the trunk at each height
const LADY = [[0.84, 0.166, 0.128, -0.006], [0.92, 0.158, 0.122, -0.006], [0.98, 0.134, 0.1, -0.001], [1.03, 0.116, 0.087, 0.003], [1.1, 0.12, 0.09, 0.007], [1.17, 0.13, 0.106, 0.013], [1.22, 0.136, 0.108, 0.013], [1.28, 0.143, 0.09, 0.002], [1.325, 0.138, 0.07, -0.006], [1.355, 0.1, 0.057, -0.008], [1.385, 0.052, 0.05, -0.006]];
const GENT = [[0.84, 0.15, 0.116, -0.004], [0.92, 0.148, 0.113, -0.002], [1.0, 0.138, 0.107, 0.006], [1.06, 0.139, 0.106, 0.006], [1.14, 0.151, 0.112, 0.006], [1.2, 0.162, 0.115, 0.004], [1.26, 0.168, 0.107, -0.002], [1.31, 0.162, 0.085, -0.008], [1.345, 0.122, 0.066, -0.01], [1.385, 0.058, 0.054, -0.007]];
/** The two sides of the chest, and the hollow of the back between the shoulder blades. */
const bust = (k) => (a, t) => { const f = Math.sin(a), y = 1.095 + t * 0.24; return 1 + k * Math.exp(-(((y - 1.195) / 0.042) ** 2)) * Math.max(0, f) * (Math.exp(-(((Math.abs(Math.cos(a)) - 0.5) / 0.27) ** 2)) - 0.35) - (f < 0 ? 0.05 * Math.exp(-((Math.cos(a) / 0.22) ** 2)) : 0); };
const UP = [0, 0, 1], limbRig = (k, side, w = 1) => ({ a: [k, w, side, 0] });

function trunk(S, B, y0, y1, color, grow = 1, o = {}) { const n = o.n || 7; S.loft(Array.from({ length: n }, (_, i) => { const y = lerp(y0, y1, i / (n - 1)), [, x, z, f] = at(B, y); return [0, y, f, x * grow, z * grow]; }), { seg: 16, sub: 1, up: UP, color, cap: false, ...o }); }
/* The head. One skin from the chin to the crown, with sockets, nose, lips and cheeks modelled in; eyes, brows, lips and beard are painted by the shader at any size (see FACE below), so a face stays a face from close by and from afar.
 * Measures are those of a grown head, eyes at y = 0. */
const SKULL = [[-0.128, 0.018, 0.016, 0.05], [-0.12, 0.036, 0.034, 0.041], [-0.108, 0.05, 0.052, 0.029], [-0.094, 0.06, 0.066, 0.019], [-0.075, 0.069, 0.078, 0.011], [-0.05, 0.075, 0.087, 0.005], [-0.02, 0.0785, 0.094, 0.001], [0.01, 0.08, 0.0985, -0.002], [0.04, 0.0815, 0.1005, -0.006], [0.07, 0.079, 0.097, -0.01], [0.098, 0.067, 0.082, -0.014], [0.115, 0.052, 0.064, -0.016], [0.128, 0.032, 0.04, -0.017], [0.135, 0.004, 0.005, -0.017]];
const g2 = (x, s) => Math.exp(-(x * x) / (s * s));
/** Point of the bare head at height y and angle a (PI/2 is the front). */
function skin(y, a, out, fem, child) {
  let [, rx, rz, zc] = at(SKULL, y); const c = Math.cos(a), f = Math.sin(a); if (!fem && !child) rx *= 1 + 0.05 * sm(-y, 0.02, 0.07); if (child) { rx *= 1 + 0.06 * sm(-y, 0.0, 0.04) * sm(y, -0.128, -0.09); if (y > 0.03) rz *= 1.02; } else if (fem) rx *= 1 - 0.07 * sm(-y, 0.045, 0.1) + 0.018 * g2(y + 0.03, 0.03); // a softer chin and fuller cheeks
  let x = c * rx, z = zc + f * rz; if (f > 0) { z -= 0.006 * g2(c - 0, 0.5) * (y > -0.09 ? 1 : 0); const X = Math.abs(x), n = child ? 0.56 : fem ? 0.76 : 1;
    if (f > 0.25) z += n * (0.0235 * g2(x, 0.0075 + 0.004 * sm(-y, 0.01, 0.04)) * sm(-y, -0.016, 0.034) * (1 - sm(-y, 0.0385, 0.0475)) + 0.0085 * g2(X - 0.0115, 0.0058) * g2(y + 0.0395, 0.0068)) // bridge, tip and wings of the nose
      - 0.0095 * g2(X - 0.032, 0.0165) * g2(y - 0.001, 0.0125) + 0.0042 * g2(X - 0.032, 0.0115) * g2(y + 0.001, 0.0075) // sockets and the balls of the eyes in them
      + (fem || child ? 0.002 : 0.0042) * g2(X - 0.027, 0.018) * g2(y - 0.024, 0.008) + (child ? 0.0115 : fem ? 0.0068 : 0.0045) * g2(X - 0.041, 0.018) * g2(y + 0.031, 0.018)
      + 0.0072 * g2(x, 0.0165) * g2(y + 0.0605, 0.0052) + 0.0078 * g2(x, 0.0148) * g2(y + 0.0725, 0.0056) - 0.0032 * g2(x, 0.018) * g2(y + 0.0662, 0.0022) - 0.004 * g2(x, 0.022) * g2(y + 0.0855, 0.006) + 0.0066 * g2(x, 0.0165) * g2(y + 0.106, 0.012); }
  return out.set(x, y, z);
}
const FINE_Y = [-0.128, -0.12, -0.11, -0.1, -0.091, -0.0845, -0.078, -0.0725, -0.0675, -0.063, -0.058, -0.053, -0.0475, -0.043, -0.038, -0.031, -0.022, -0.013, -0.005, 0.003, 0.011, 0.019, 0.028, 0.04, 0.058, 0.082, 0.11, 0.135], ROUGH_Y = [-0.128, -0.118, -0.102, -0.086, -0.073, -0.062, -0.05, -0.0425, -0.034, -0.018, 0, 0.013, 0.028, 0.055, 0.09, 0.135];
const FINE_C = [0, 0.07, 0.145, 0.22, 0.3, 0.38, 0.46, 0.55, 0.66, 0.79, 0.93], ROUGH_C = [0, 0.13, 0.3, 0.46, 0.68, 0.93];
function head(S, o) {
  const k = o.big || 0.9, y0 = 1.365 + 0.175 * k, z0 = 0.012, old = S.rig, fem = !!o.fem, fine = S.detail > 0.7, child = k > 1, X = (v) => v * k, Yy = (v) => y0 + v * k, Z = (v) => z0 + v * k, q = new V(); S.rig = { a: [5, 1, 0, 0] };
  S.face = { k, y: y0, z: z0, kind: fem ? (child ? 3 : 1) : child ? 2 : 0, hair: o.hair || HAIR };
  S.loft([[0, 1.325, -0.01, 0.062, 0.056], [0, 1.352, -0.008, 0.05, 0.048], [0, 1.39, -0.002, 0.043, 0.044], [0, Yy(-0.085), 0.0, 0.043 + 0.004 * k, 0.05]].map((r) => [r[0], r[1], r[2], r[3] * (fem || child ? 0.92 : 1.08), r[4] * (fem || child ? 0.92 : 1.06)]), { seg: 12, sub: 1, up: UP, color: 'S', cap: false });
  const Y = fine ? FINE_Y : ROUGH_Y, cs = fine ? FINE_C : ROUGH_C, A = []; for (let i = cs.length - 1; i > 0; i--) A.push(Math.acos(cs[i])); A.push(Math.PI / 2); for (let i = 1; i < cs.length; i++) A.push(Math.PI - Math.acos(cs[i])); const nb = fine ? 7 : 5; for (let i = 1; i <= nb; i++) A.push(Math.PI + (i - 0.5) * (Math.PI / nb));
  const P = [], I = [], w = A.length; for (const y of Y) for (const a of A) { skin(y, a, q, fem, child); P.push(new V(X(q.x), Yy(q.y), Z(q.z))); } for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < w; i++) { const a = j * w + i, b = j * w + ((i + 1) % w); I.push(a, a + w, b, b, a + w, b + w); } S.mesh(P, I, 'F');
  S.both((s) => { // ears, with a rim round a hollow
    S.loft([[X(s * 0.078), Yy(-0.036), Z(-0.002), 0.004 * k, 0.006 * k], [X(s * 0.083), Yy(-0.026), Z(-0.006), 0.006 * k, 0.0105 * k], [X(s * 0.087), Yy(-0.006), Z(-0.01), 0.0065 * k, 0.0155 * k], [X(s * 0.09), Yy(0.012), Z(-0.013), 0.0065 * k, 0.017 * k], [X(s * 0.088), Yy(0.024), Z(-0.013), 0.004 * k, 0.01 * k]], { seg: 9, sub: fine ? 2 : 1, up: UP, paint: (t, a) => ['S', Math.cos(a) * s > 0.55 ? 0.72 : 1] });
    if (fem) { S.egg(X(s * 0.0855), Yy(-0.038), Z(0.001), 0.0068 * k, 0.0068 * k, 0.0068 * k, GOLD, { w: 7, h: 4 }); if (fine) S.loft([[X(s * 0.086), Yy(-0.045), Z(0), 0.003, 0.003], [X(s * 0.086), Yy(-0.054), Z(0), 0.008, 0.008], [X(s * 0.086), Yy(-0.066), Z(0), 0.0115, 0.0115], [X(s * 0.086), Yy(-0.068), Z(0), 0.004, 0.004]], { seg: 8, sub: 1, up: UP, color: GOLD }); }
  });
  if (fem && fine) S.egg(X(0.0165), Yy(-0.0385), Z(child ? 0.1015 : 0.1055), 0.0021, 0.0021, 0.0021, '#ffe9b0', { w: 5, h: 3 });
  if (o.moustache) S.both((s) => S.loft([[X(s * 0.001), Yy(-0.0535), Z(0.0992), 0.0022 * k, 0.0035 * k], [X(s * 0.012), Yy(-0.0548), Z(0.0986), 0.003 * k, 0.0042 * k], [X(s * 0.023), Yy(-0.0595), Z(0.0935), 0.0024 * k, 0.0034 * k], [X(s * 0.03), Yy(-0.0645), Z(0.086), 0.0008 * k, 0.0012 * k]], { seg: 6, sub: 1, color: 'K' }));
  if (!o.noHair) { // hair grows from a line round the face: over the brow, down the temples, behind the ear and across the neck; it is combed back or short
    const line = (a) => { const f = Math.sin(a), c = Math.abs(Math.cos(a)); if (f > 0) { const m = sm(c, 0.0, 0.62), t = sm(c, 0.62, 0.93); return lerp(lerp(fem ? 0.084 : 0.079, fem ? 0.066 : 0.072, m), fem ? 0.012 : -0.004, t) + (fem ? -0.004 * g2(c, 0.1) : 0); } return lerp(fem ? 0.012 : -0.004, -0.095, sm(-f, 0.02, 0.5)); };
    const n = fine ? 30 : 18, m = fine ? 9 : 6, H = [], J = [], C = []; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, t = j / m, L = line(a), y = L + ((o.capped ? 0.055 : 0.1338) - L) * Math.sin(t * Math.PI / 2); skin(y, a, q, fem, child); const up = sm(t, 0, 0.35), th = (fem ? 0.0085 : 0.0075) * up + 0.0016 * (1 - up) + (Math.sin(a) < 0 ? 0.006 * up * sm(-Math.sin(a), 0, 0.6) : 0) + 0.0012 * up * (1 - t) * Math.sin(a * 9 + t * 7), part = fem ? g2(q.x, 0.007) * sm(q.z, 0.0, 0.05) : 0; q.x *= 1 + th / 0.08; q.z += (q.z + 0.008) * th / 0.098; q.y += th * t * (1 - part * 0.8) * 0.9; if (j === m && !o.capped) { q.x = 0; q.z = -0.017; } H.push(new V(X(q.x), Yy(q.y), Z(q.z))); C.push(part > 0.6 && fine ? '#a01c22' : ['K', 0.72 + 0.28 * up]); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); J.push(a, a + n, b, b, a + n, b + n); } S.mesh(H, J, C);
  }
  o.more?.(X, Yy, Z, k); S.rig = old;
}
/** A long plait down the back, or a bun with a string of jasmine; which of the two depends on the person (iAnim.w). */
function tresses(S, X, Y, Z, k) {
  const fine = S.detail > 0.7, old = S.rig; S.rig = { a: [5, 1, 0, 1] };
  S.egg(0, Y(-0.012), Z(-0.122), 0.047 * k, 0.05 * k, 0.036 * k, 'K', { w: 12, h: 8 }); S.loft([[0, Y(-0.012), Z(-0.095), 0.03 * k, 0.03 * k], [0, Y(-0.012), Z(-0.118), 0.034 * k, 0.034 * k]], { seg: 10, sub: 1, color: 'K', cap: false });
  const n = fine ? 16 : 8; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; S.egg(Math.cos(a) * 0.049 * k, Y(-0.012) + Math.sin(a) * 0.052 * k, Z(-0.108), 0.012 * k, 0.012 * k, 0.012 * k, i % 5 === 0 ? '#ff9a2e' : '#fffaf0', { w: 6, h: 4 }); }
  const top = 1.42, rig = (p) => ({ a: p.y > top ? [5, 1, 0, 2] : [4, 0.55 * sm(top - p.y, 0, 0.7), 0, 2] }); S.rig = rig;
  const st = [[0, Y(0.0), Z(-0.1), 0.03 * k, 0.022 * k], [0, Y(-0.045), Z(-0.108), 0.027 * k, 0.024 * k], [0, Y(-0.09), Z(-0.112), 0.023, 0.02], [0.0, 1.33, -0.118, 0.021, 0.018], [-0.006, 1.2, -0.146, 0.02, 0.017], [-0.012, 1.08, -0.148, 0.018, 0.016], [-0.014, 0.96, -0.156, 0.016, 0.014], [-0.012, 0.85, -0.172, 0.011, 0.01], [-0.012, 0.82, -0.174, 0.006, 0.006]];
  S.loft(st, { seg: fine ? 9 : 6, sub: fine ? 6 : 3, up: UP, radial: (a, t) => 1 + 0.2 * sm(t, 0.12, 0.25) * Math.sin(t * 74 + (Math.cos(a) > 0 ? 0 : Math.PI)), paint: (t, a) => ['K', 0.7 + 0.45 * Math.pow(Math.abs(Math.sin(t * 37 + (Math.cos(a) > 0 ? 0 : 1.57))), 0.7)] });
  for (let i = 0; i < (fine ? 12 : 6); i++) { const a = -0.25 + (i / (fine ? 11 : 5)) * (Math.PI + 0.5); S.egg(Math.cos(a) * 0.05 * k, Y(-0.02) - Math.sin(a) * 0.055 * k + 0.02, Z(-0.108) - Math.sin(a) * 0.012, 0.012 * k, 0.012 * k, 0.012 * k, i % 4 === 2 ? '#ff9a2e' : '#fffaf0', { w: 6, h: 4 }); }
  S.loft([[-0.012, 0.835, -0.174, 0.013, 0.012], [-0.012, 0.79, -0.178, 0.016, 0.015], [-0.012, 0.74, -0.182, 0.009, 0.009]], { seg: 7, sub: 1, up: UP, color: '#c2183a' }); S.rig = old;
}
/** Arm with sleeve, elbow, hand. */
function arms(S, B, o) {
  const x0 = B === LADY ? 0.15 : 0.166, fine = S.detail > 0.7; S.both((s) => {
    const r = { a: [1, 1, s, x0 - 0.15] }, X = (v) => s * (x0 + v), f = o.fem ? 0.84 : 1.02;
    S.loft([...(o.sleeve < EL ? [] : [[X(0.022), SH - 0.12, 0.002, 0.038 * f, 0.041 * f], [X(0.034), EL + 0.045, 0, 0.034 * f, 0.036 * f], [X(0.037), EL, -0.002, 0.034 * f, 0.036 * f], [X(0.038), EL - 0.05, 0.003, 0.035 * f, 0.037 * f]]), [X(0.038), 0.93, 0.007, 0.03 * f, 0.032 * f], [X(0.037), 0.865, 0.01, 0.023 * f, 0.024 * f], [X(0.037), 0.83, 0.012, 0.0185 * f, 0.022 * f]], { seg: 10, sub: 1, up: UP, color: 'S', rig: r });
    const end = o.sleeve; if (end) { const g = o.skin ? 0.97 : o.fem ? 1.12 : 1.16, st = [[X(-0.052), SH + 0.042, -0.008, 0.005, 0.016], [X(-0.038), SH + 0.03, -0.008, 0.017, 0.041], [X(-0.018), SH + 0.008, -0.006, 0.03 * f, 0.054 * f], [X(0.0), SH - 0.018, -0.004, 0.0445 * f * g * 0.95, 0.053 * f], [X(0.014), SH - 0.075, 0, 0.044 * f * g, 0.048 * f * g]]; if (end < EL) st.push([X(0.026), SH - 0.15, 0.002, 0.041 * g, 0.044 * g], [X(0.036), EL + 0.01, 0, 0.039 * g, 0.041 * g], [X(0.038), EL - 0.08, 0.004, 0.038 * g, 0.04 * g]); st.push([X(end < EL ? 0.037 : 0.025), end, 0.004, (end < EL ? 0.03 : 0.041 * f) * g, (end < EL ? 0.031 : 0.044 * f) * g]); S.loft(st, { seg: 12, sub: 1, up: UP, cap: false, color: o.sleeveC, rig: r, radial: (a, t) => 1 + 0.02 * Math.sin(a * 3 + t * 21) }); const e = st[st.length - 1]; if (!o.skin) S.loft([[e[0], end + 0.012, e[2], e[3] * 1.05, e[4] * 1.05], [e[0], end - 0.003, e[2], e[3] * 1.04, e[4] * 1.04]], { seg: 12, sub: 1, up: UP, cap: false, color: GOLD, rig: r }); }
    if (o.fem) for (const [y, c] of fine ? [[0.888, GOLD], [0.876, '#c8202e'], [0.864, GOLD], [0.852, '#1f8a5b']] : [[0.868, GOLD]]) S.loft([[X(0.037), y + 0.005, 0.01, 0.0235, 0.0245], [X(0.037), y - 0.005, 0.01, 0.0235, 0.0245]], { seg: 10, sub: 1, up: UP, cap: false, color: c, rig: r });
    // hand: wrist, palm, four fingers side by side, thumb. The palm looks inwards
    const h = o.fem ? 0.93 : 1.04, x = 0.037, Yh = (v) => 0.83 - v * h; S.loft([[X(x), Yh(-0.006), 0.012, 0.0165 * h, 0.02 * h], [X(x), Yh(0.018), 0.013, 0.0145 * h, 0.027 * h], [X(x - 0.001), Yh(0.045), 0.015, 0.0125 * h, 0.035 * h], [X(x - 0.002), Yh(0.072), 0.017, 0.0115 * h, 0.036 * h], [X(x - 0.003), Yh(fine ? 0.09 : 0.12), 0.018, 0.009 * h, 0.032 * h], ...(fine ? [] : [[X(x - 0.008), Yh(0.155), 0.021, 0.004, 0.014]])], { seg: 9, sub: 1, up: UP, color: 'S', rig: r });
    if (fine) for (let i = 0; i < 4; i++) { const z = 0.018 + (1.5 - i) * 0.0168 * h, L = [0.066, 0.076, 0.07, 0.054][i] * h; S.loft([[X(x - 0.003), Yh(0.08), z, 0.0085 * h, 0.0088 * h], [X(x - 0.005), Yh(0.084) - L * 0.45, z + 0.001, 0.0078 * h, 0.0082 * h], [X(x - 0.009), Yh(0.084) - L * 0.88, z + 0.0015, 0.0066 * h, 0.007 * h], [X(x - 0.011), Yh(0.084) - L, z + 0.0015, 0.0025, 0.003]], { seg: 7, sub: 1, up: UP, color: 'S', rig: r }); }
    S.loft([[X(x - 0.004), Yh(0.02), 0.03, 0.011 * h, 0.012 * h], [X(x - 0.012), Yh(0.05), 0.05, 0.0098 * h, 0.0105 * h], [X(x - 0.014), Yh(0.078), 0.056, 0.0078 * h, 0.0085 * h], [X(x - 0.014), Yh(0.094), 0.056, 0.003, 0.0035]], { seg: 7, sub: 1, up: UP, color: 'S', rig: r });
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

/** Cloth drawn over the head and falling behind the shoulders. */
function veil(S, X, Y, Z, tint = 'A') {
  const rows = [], n = S.detail > 0.7 ? 16 : 9, m = S.detail > 0.7 ? 18 : 10; for (let j = 0; j <= n; j++) { const t = j / n; rows.push(Array.from({ length: m + 1 }, (_, i) => { const u = (i / m) * 2 - 1, a = u * 1.95, fold = 1 + 0.03 * Math.sin(u * 13) * sm(t, 0.35, 1); if (t < 0.4) { const q = t / 0.4, y = Y(0.165) - 0.0 + (Y(-0.06) - Y(0.165)) * Math.pow(q, 1.9), r = (0.001 + 0.111 * Math.sqrt(Math.min(1, q * 1.5))) * (1 + 0.03 * Math.sin(u * 9) * q); return new V(Math.sin(a) * r * 1.02, y + (Math.abs(u) > 0.7 ? 0.0 : 0), Z(-0.012) - Math.cos(a) * r * 1.1); } const q = (t - 0.4) / 0.6, y = Y(-0.06) - q * 0.66, r = lerp(0.112, 0.195, sm(q, 0.05, 0.36)) * lerp(1, 0.92, sm(q, 0.4, 1)) * fold, A = a * lerp(1, 0.72, q); return new V(Math.sin(A) * r * 0.98, y, -0.004 - Math.cos(A) * r * 0.78); })); }
  S.sheet(rows, (t, u) => (Math.abs(u) > 0.93 || t > 0.97 ? GOLD : [tint, 1 - 0.14 * (0.5 + 0.5 * Math.sin(u * 13))]), { from: new V(0, 0, 0), rig: (p, t) => ({ a: t < 0.42 ? [5, 1, 0, 0] : [4, sm(t, 0.45, 1) * 0.8, 0, 0] }) });
}

/** A saree as it is worn: pleats tucked in at the front, the length drawn round the hips, across the breast and over the left shoulder, its end hanging down the back. */
function saree(S, o = {}) {
  const B = LADY, folds = (a, t) => { const d = a - Math.PI / 2, f = Math.exp(-Math.pow(d / 0.42, 4)), low = 1 - t; return 1 + f * (0.018 + 0.1 * low) * Math.cos(d * 19) + f * 0.05 + (1 - f) * 0.022 * low * Math.sin(a * 7 + 1); };
  wrap(S, [[0, 0.03, 0.0, 0.182, 0.17], [0, 0.075, 0, 0.176, 0.164], [0, 0.082, 0, 0.175, 0.163], [0, 0.125, 0, 0.17, 0.157], [0, 0.133, 0, 0.169, 0.156], [0, 0.139, 0, 0.169, 0.156], [0, 0.3, 0, 0.156, 0.14], [0, 0.48, 0, 0.157, 0.134], [0, 0.65, -0.003, 0.172, 0.139], [0, 0.78, -0.009, 0.18, 0.143], [0, 0.86, -0.011, 0.178, 0.14], [0, 0.93, -0.008, 0.163, 0.124], [0, 1.0, 0.0, 0.127, 0.099], [0, 1.018, 0.002, 0.121, 0.092]], folds, (t, a, p) => { const d = a - Math.PI / 2, f = Math.exp(-Math.pow(d / 0.42, 4)), k = 1 - f * 0.26 * (0.5 - 0.5 * Math.cos(d * 19)); return p.y < 0.079 ? GOLD : p.y < 0.128 ? ['B', k] : p.y < 0.134 ? GOLD : ['A', k]; }, 0.62);
  feet(S, 0.62, '#6a3a24', 0.062);
  trunk(S, B, 1.0, 1.1, 'S', 1, { n: 3 }); trunk(S, B, 1.095, 1.34, 'B', 1.05, { n: 10, seg: 20, radial: bust(0.16) }); trunk(S, B, 1.09, 1.104, GOLD, 1.075, { n: 2 }); trunk(S, B, 1.325, 1.385, 'S', 1.0, { n: 4 });
  const end = { a: [4, 1, 0, 0] };
  const back = o.veil ? [] : [[0.112, 1.372, -0.02, -0.052, 0.022, 0], [0.11, 1.3, -0.1, -0.064, 0.012, 0], [0.102, 1.12, -0.138, -0.074, 0, -0.004], [0.096, 0.9, -0.17, -0.08, 0, -0.006], [0.092, 0.68, -0.185, -0.085, 0, -0.008], [0.09, 0.45, -0.19, -0.088, 0, -0.008]];
  drape(S, B, [[-0.17, 0.93, -0.03, 0, 0.075, 0], [-0.13, 0.965, 0.09, 0.0, 0.082, 0], [-0.05, 1.035, 0.13, -0.035, 0.085, 0], [0.03, 1.15, 0.14, -0.062, 0.062, 0], [0.09, 1.27, 0.11, -0.062, 0.03, 0.01], [0.112, 1.355, 0.045, -0.05, 0.022, 0.014], ...back, ...(o.veil ? [[0.112, 1.372, -0.02, -0.05, 0.02, 0], [0.11, 1.335, -0.08, -0.055, 0.012, 0]] : [])], { gap: 0.013, fold: 0.012, rig: (p, t) => (p.z < -0.05 && p.y < 1.25 && t > 0.5 ? { a: [4, sm(1.25 - p.y, 0, 0.8), 0, 0] } : null), paint: (t, u) => (Math.abs(u) > 0.86 ? GOLD : !o.veil && t > 0.965 ? GOLD : !o.veil && t > 0.87 && S.detail > 0.7 ? pleat('B', u) : pleat('A', u, 0.24)) }); void end;
  trunk(S, B, 1.004, 1.026, GOLD, 1.1, { n: 2 }); // waist chain
  arms(S, B, { fem: true, sleeve: 1.12, sleeveC: 'B' });
  S.loft([[0, 1.352, 0.004, 0.071, 0.064], [0, 1.34, 0.006, 0.079, 0.071]], { seg: 14, sub: 1, up: UP, cap: false, color: GOLD }); S.egg(0, 1.318, 0.082, 0.014, 0.017, 0.007, GOLD, { w: 7, h: 4 });
  head(S, { fem: true, hair: o.hair, more: (X, Y, Z, k) => {
    if (o.veil) veil(S, X, Y, Z);
    else tresses(S, X, Y, Z, k); } });
}
/** Dhoti: each leg wrapped, pleats between them. */
function dhoti(S, color = '#f6eeda') { S.both((s) => { S.loft([[s * 0.082, 0.1, 0.0, 0.05, 0.052], [s * 0.084, 0.126, 0, 0.054, 0.058], [s * 0.084, 0.132, 0, 0.0545, 0.0585], [s * 0.086, 0.28, -0.004, 0.066, 0.07], [s * 0.084, KN, 0.004, 0.075, 0.082], [s * 0.076, 0.62, 0.002, 0.081, 0.09], [s * 0.062, 0.76, 0, 0.076, 0.094], [s * 0.05, 0.9, 0, 0.074, 0.09]], { seg: 14, sub: 2, up: UP, cap: false, radial: (a, t) => 1 + 0.045 * (1 - t * 0.6) * Math.sin(a * 6 + t * 2), paint: (t, a, p) => (p.y < 0.128 ? GOLD : [color, 1 - 0.13 * (0.5 - 0.5 * Math.sin(a * 6 + t * 2))]), rig: limbRig(2, s) }); }); S.sheet(Array.from({ length: 9 }, (_, j) => Array.from({ length: 6 }, (_, i) => { const u = (i / 5) * 2 - 1, t = j / 8, w = 0.02 + t * 0.052; return new V(u * w, 0.86 - t * 0.66, 0.112 - t * 0.02 + 0.012 * Math.cos(u * 8)); })), (t, u) => (t > 0.95 ? GOLD : [color, 0.86 + 0.14 * Math.cos(u * 8)]), { rig: (p) => ({ a: [3, 0.5 * sm(HIP - p.y, 0, 0.8), 0, 0] }) }); feet(S, 1, '#5a3420', 0.082); }
function kurta(S, hem, o = {}) {
  const B = GENT, st = []; for (const y of [hem, hem + 0.02, hem + 0.026, 0.66, 0.76, 0.86, 0.95, 1.04, 1.12, 1.18, 1.24, 1.29, 1.325, 1.352, 1.378]) if (y <= hem + 0.026 ? st.length < 3 && y >= hem : y > hem + 0.05) { const [, x, z, f] = at(B, Math.max(0.86, y)), g = 1.09 + 0.2 * sm(0.95 - y, 0, 0.45); st.push([0, y, f, x * g, z * g]); }
  S.loft(st, { seg: 20, sub: 1, up: UP, cap: false, radial: (a, t) => 1 + 0.022 * (1 - t) * Math.sin(a * 8), paint: (t, a, p) => (p.y < hem + 0.022 ? GOLD : ['A', 1 - 0.1 * (1 - t) * (0.5 - 0.5 * Math.sin(a * 8))]), rig: (p) => ({ a: [3, sm(HIP - p.y, -0.02, 0.1), 0, 1] }) }); S.loft([[0, 1.362, -0.006, 0.068, 0.062], [0, 1.4, -0.003, 0.051, 0.051]], { seg: 12, sub: 1, up: UP, cap: false, color: o.collar || GOLD }); for (let i = 0; i < 4; i++) { const [, , z, f] = at(B, 1.31 - i * 0.075); S.egg(0, 1.31 - i * 0.075, f + z * 1.09 + 0.001, 0.0062, 0.0062, 0.004, GOLD, { w: 6, h: 4 }); }
  arms(S, B, { sleeve: 0.86, sleeveC: 'A' });
}
/** Folded shoulder cloth, front and back. */
const stole = (S, tint = 'B', low = 0.72) => drape(S, GENT, [[0.1, low, 0.15, 0.045, 0, 0.004], [0.1, 0.9, 0.15, 0.045, 0, 0.004], [0.108, 1.1, 0.135, 0.046, 0, 0.006], [0.114, 1.28, 0.11, 0.046, 0, 0.008], [0.118, 1.375, 0.03, 0.046, 0, 0], [0.118, 1.36, -0.06, 0.046, 0, 0], [0.112, 1.2, -0.13, 0.046, 0, -0.004], [0.106, 1.0, -0.145, 0.046, 0, -0.004], [0.1, low + 0.08, -0.15, 0.046, 0, -0.004]], { gap: 0.03, fold: 0.007, rig: (p) => (p.y < 1.0 ? { a: [4, sm(1.0 - p.y, 0, 0.5) * 0.5, 0, 0] } : null), paint: (t, u) => (t < 0.03 || t > 0.97 || Math.abs(u) > 0.84 ? GOLD : pleat(tint, u)) });
function turban(S, X, Y, Z, k, tint = 'B') { for (let i = 0; i < 5; i++) { const n = S.detail > 0.7 ? 20 : 12, st = []; for (let j = 0; j <= n; j++) { const a = (j / n) * Math.PI * 2, tilt = Math.sin(a) * (i % 2 ? 0.012 : 0.019) + Math.sin(a * 2 + i * 1.3) * 0.004; st.push([X(Math.cos(a) * (0.088 - i * 0.0095)), Y(0.062 + i * 0.0205 + tilt), Z(-0.008 + Math.sin(a) * (0.104 - i * 0.0115)), 0.0205 * k, 0.017 * k]); } S.loft(st, { seg: 8, sub: 1, paint: (t, a) => [tint, 1 - 0.24 * (0.5 - 0.5 * Math.sin(a * 3 + t * 34 + i))], radial: (a, t) => 1 + 0.05 * Math.sin(a * 3 + t * 34 + i) }); } S.egg(0, Y(0.074), Z(-0.008), 0.0905 * k, 0.07 * k, 0.108 * k, tint, { w: 14, h: 7 }); S.egg(0, Y(0.142), Z(-0.012), 0.056 * k, 0.026 * k, 0.062 * k, tint, { w: 12, h: 5 }); }

const MODEL = {
  woman: (S) => saree(S),
  lady: (S) => saree(S, { veil: true, hair: '#4a4240' }),
  man: (S) => { dhoti(S); kurta(S, 0.56); stole(S); head(S, { moustache: true, capped: true, more: (X, Y, Z, k) => turban(S, X, Y, Z, k) }); },
  /** Bare-headed, in a long white mundu with a gold border. */
  gent: (S) => { wrap(S, [[0, 0.06, 0, 0.172, 0.158], [0, 0.1, 0, 0.17, 0.156], [0, 0.108, 0, 0.17, 0.156], [0, 0.3, 0, 0.162, 0.146], [0, 0.55, 0, 0.158, 0.136], [0, 0.78, 0, 0.146, 0.114], [0, 0.88, 0, 0.13, 0.1]], (a, t) => { const d = a - 1.9; return 1 + 0.07 * (1 - t) * Math.exp(-d * d * 9) + 0.02 * (1 - t) * Math.sin(a * 6); }, (t, a, p) => (p.y < 0.104 || Math.abs(a - 1.98) < 0.05 ? GOLD : ['#fbf6e8', 1 - 0.1 * (0.5 - 0.5 * Math.sin(a * 6))]), 0.62); feet(S, 0.62, '#5a3420', 0.07); kurta(S, 0.76); stole(S, '#fbf6e8', 0.86); head(S, { moustache: true }); S.loft([[0, 0, 0, 0.011, 0.011], [0, 0.03, 0, 0.0125, 0.0125], [0, 0.97, 0, 0.014, 0.014], [0, 1.0, 0, 0.021, 0.021], [0, 1.035, 0, 0.019, 0.019], [0, 1.045, 0, 0.008, 0.008]], { seg: 7, sub: 1, up: UP, color: '#6a4022', rig: { a: [6, 1, 0, 0] } }); },
  boy: (S) => { dhoti(S); kurta(S, 0.6); head(S, { big: 1.13 }); },
  girl: (S) => {
    wrap(S, [[0, 0.08, 0, 0.27, 0.25], [0, 0.12, 0, 0.266, 0.246], [0, 0.128, 0, 0.265, 0.245], [0, 0.17, 0, 0.258, 0.238], [0, 0.178, 0, 0.257, 0.237], [0, 0.184, 0, 0.256, 0.236], [0, 0.4, 0, 0.225, 0.2], [0, 0.65, 0, 0.19, 0.158], [0, 0.88, 0, 0.158, 0.12], [0, 1.02, 0.003, 0.12, 0.092]], (a, t) => 1 + 0.045 * (1 - t) * Math.cos(a * 14), (t, a, p) => { const k = 1 - 0.18 * (0.5 - 0.5 * Math.cos(a * 14)); return p.y < 0.124 || (p.y > 0.17 && p.y < 0.18) ? GOLD : p.y < 0.17 ? ['B', k] : ['A', k]; }, 0.55); feet(S, 0.6, '#8a3a4a', 0.062);
    trunk(S, LADY, 1.0, 1.34, 'B', 1.05, { n: 10 }); trunk(S, LADY, 1.325, 1.385, 'S', 1, { n: 4 }); trunk(S, LADY, 1.0, 1.024, GOLD, 1.12, { n: 2 }); arms(S, LADY, { fem: true, sleeve: 1.14, sleeveC: 'B' });
    drape(S, LADY, [[-0.13, 0.95, 0.09, 0.0, 0.045, 0], [-0.04, 1.05, 0.125, -0.03, 0.04, 0], [0.05, 1.2, 0.135, -0.04, 0.03, 0], [0.105, 1.358, 0.04, -0.036, 0.014, 0.008], [0.105, 1.365, -0.02, -0.038, 0.014, 0], [0.105, 1.3, -0.1, -0.042, 0.006, 0], [0.102, 1.1, -0.14, -0.048, 0, 0], [0.1, 0.8, -0.18, -0.055, 0, 0]], { gap: 0.012, fold: 0.008, rig: (p, t) => (t > 0.6 ? { a: [4, sm(1.2 - p.y, 0, 0.5) * 0.7, 0, 0] } : null), paint: (t, u) => (Math.abs(u) > 0.84 || t > 0.95 ? GOLD : pleat('#ffd9a0', u)) });
    head(S, { fem: true, big: 1.12, more: (X, Y, Z) => S.both((s) => { S.loft([[X(s * 0.07), Y(-0.03), Z(-0.06), 0.022, 0.022], [X(s * 0.09), Y(-0.07), Z(-0.05), 0.023, 0.023], [X(s * 0.092), Y(-0.13), Z(-0.025), 0.021, 0.021], [X(s * 0.088), Y(-0.2), Z(0.0), 0.017, 0.017], [X(s * 0.088), Y(-0.25), Z(0.01), 0.005, 0.005]], { seg: 8, sub: 3, up: UP, radial: (a, t) => 1 + 0.16 * Math.sin(t * 34), paint: (t) => ['K', 0.8 + 0.3 * Math.sin(t * 34)] }); for (const [dy, c] of [[-0.05, '#ff5f8a'], [-0.205, '#ff5f8a']]) S.egg(X(s * 0.09), Y(dy), Z(dy < -0.1 ? 0.0 : -0.052), 0.027, 0.015, 0.027, c, { w: 8, h: 4 }); }) });
  },
  drummer: (S) => { MODEL.man(S); S.place({ y: 0.9, z: 0.3, rz: Math.PI / 2 }, () => { S.loft([[0, -0.28, 0, 0.118, 0.118], [0, -0.14, 0, 0.165, 0.165], [0, 0, 0, 0.178, 0.178], [0, 0.14, 0, 0.165, 0.165], [0, 0.28, 0, 0.118, 0.118]], { seg: 16, sub: 2, up: UP, cap: false, color: '#a3341f' }); for (const [e, q] of [[-0.2, 0.15], [-0.04, 0.18], [0.04, 0.18], [0.2, 0.15]]) S.loft([[0, e - 0.009, 0, q, q], [0, e + 0.009, 0, q, q]], { seg: 16, sub: 1, up: UP, cap: false, color: GOLD }); for (const e of [-1, 1]) { S.loft([[0, e * 0.282 - 0.01, 0, 0.128, 0.128], [0, e * 0.282 + 0.01, 0, 0.128, 0.128]], { seg: 16, sub: 1, up: UP, color: '#5a2c1a' }); S.egg(0, e * 0.292, 0, 0.115, 0.006, 0.115, '#f6e8c8', { w: 14, h: 3 }); S.egg(0, e * 0.297, 0, 0.045, 0.005, 0.045, '#2a1a16', { w: 10, h: 3 }); } }); drape(S, GENT, [[-0.16, 0.96, 0.2, 0.0, 0.03, 0], [-0.05, 1.14, 0.15, -0.022, 0.022, 0], [0.09, 1.34, 0.08, -0.026, 0.012, 0], [0.12, 1.385, -0.02, 0.028, 0, 0], [0.04, 1.2, -0.15, 0.022, 0.018, 0], [-0.06, 0.97, -0.15, 0.02, 0.02, 0]], { gap: 0.045, fold: 0.002, paint: (t, u) => (Math.abs(u) > 0.7 ? GOLD : '#d8432a') }); },
};
/* ---- what people wear in other parts of the land: the same bodies in other clothes. Only a region that is in sight costs a drawing (see Crowd.dress) */
const cane = (S) => S.loft([[0, 0, 0, 0.011, 0.011], [0, 0.03, 0, 0.0125, 0.0125], [0, 0.97, 0, 0.014, 0.014], [0, 1.0, 0, 0.021, 0.021], [0, 1.035, 0, 0.019, 0.019], [0, 1.045, 0, 0.008, 0.008]], { seg: 7, sub: 1, up: UP, color: '#6a4022', rig: { a: [6, 1, 0, 0] } });
/** Veshti or mundu: a white length round the hips to the ankles, its edge down the front. */
const veshti = (S) => { wrap(S, [[0, 0.06, 0, 0.172, 0.158], [0, 0.1, 0, 0.17, 0.156], [0, 0.108, 0, 0.17, 0.156], [0, 0.3, 0, 0.162, 0.146], [0, 0.55, 0, 0.158, 0.136], [0, 0.78, 0, 0.158, 0.124], [0, 0.88, 0, 0.158, 0.124], [0, 0.965, 0, 0.152, 0.118]], (a, t) => { const d = a - 1.9; return 1 + 0.07 * (1 - t) * Math.exp(-d * d * 9) + 0.02 * (1 - t) * Math.sin(a * 6); }, (t, a, p) => (p.y < 0.104 || Math.abs(a - 1.98) < 0.05 ? 'B' : ['#fbf6e8', 1 - 0.1 * (0.5 - 0.5 * Math.sin(a * 6))]), 0.62); feet(S, 0.62, '#5a3420', 0.07); };
/** Bare chest with a folded cloth over the shoulder, as men go to the temples of the south. */
const bare = (S) => { trunk(S, GENT, 0.93, 1.39, 'S', 1, { n: 14, seg: 20 }); arms(S, GENT, { sleeve: 1.12, sleeveC: 'S', skin: true }); drape(S, GENT, [[0.1, 0.8, 0.15, 0.045, 0, 0.004], [0.1, 0.9, 0.15, 0.045, 0, 0.004], [0.108, 1.1, 0.135, 0.046, 0, 0.006], [0.114, 1.28, 0.11, 0.046, 0, 0.008], [0.118, 1.375, 0.03, 0.046, 0, 0], [0.118, 1.36, -0.06, 0.046, 0, 0], [0.112, 1.2, -0.13, 0.046, 0, -0.004], [0.106, 1.0, -0.145, 0.046, 0, -0.004], [0.1, 0.86, -0.15, 0.046, 0, -0.004]], { gap: 0.014, fold: 0.007, rig: (p) => (p.y < 1.0 ? { a: [4, sm(1.0 - p.y, 0, 0.5) * 0.5, 0, 0] } : null), paint: (t, u) => (t < 0.04 || t > 0.96 || Math.abs(u) > 0.8 ? 'B' : pleat('#fbf6e8', u)) }); };
/** The great turban of the desert, its end hanging down the back. */
const safa = (S, X, Y, Z, k) => { turban(S, (x) => X(x * 1.13), (y) => Y(0.05 + (y - 0.05) * 1.16), (z) => Z(z * 1.12), k * 1.16); const old = S.rig; S.rig = (p) => ({ a: p.y > 1.42 ? [5, 1, 0, 0] : [4, 0.7 * sm(1.42 - p.y, 0, 0.5), 0, 0] }); S.loft([[0.02, Y(0.09), Z(-0.112), 0.02, 0.012], [0.022, Y(0.02), Z(-0.128), 0.03, 0.009], [0.022, Y(-0.08), Z(-0.125), 0.036, 0.008], [0.022, 1.3, -0.15, 0.042, 0.008], [0.022, 1.12, -0.172, 0.048, 0.008], [0.022, 0.98, -0.175, 0.052, 0.007]], { seg: 10, sub: 3, up: UP, paint: (t, a) => (t > 0.96 ? GOLD : ['B', 0.84 + 0.16 * Math.cos(a * 3)]) }); S.rig = old; };
/** Round woollen cap with a bright band, flat on top. */
const woolCap = (S, X, Y, Z, k) => { const ring = (y, r, q = r) => [0, Y(y), Z(-0.008), 0.087 * k * r, 0.106 * k * q]; S.loft([ring(0.05, 1), ring(0.054, 1.05), ring(0.1, 1.06), ring(0.104, 1.02), ring(0.14, 1.0), ring(0.152, 0.94), ring(0.156, 0.5), ring(0.157, 0.05)], { seg: 20, sub: 1, up: UP, paint: (t, a, p) => (p.y < Y(0.102) ? (p.z > Z(-0.03) ? ['B', 1] : '#b9ae9c') : '#d9cfbd') }); };
/** The folded white cap of the west. */
const topi = (S, X, Y, Z, k) => S.loft([[0, Y(0.058), Z(-0.008), 0.085 * k, 0.106 * k], [0, Y(0.064), Z(-0.008), 0.089 * k, 0.11 * k], [0, Y(0.1), Z(-0.008), 0.08 * k, 0.109 * k], [0, Y(0.14), Z(-0.008), 0.05 * k, 0.103 * k], [0, Y(0.16), Z(-0.008), 0.016 * k, 0.096 * k], [0, Y(0.163), Z(-0.008), 0.004 * k, 0.09 * k]], { seg: 20, sub: 1, up: UP, paint: (t, a) => ['#fbf8f0', 1 - 0.1 * (0.5 - 0.5 * Math.cos(t * 9))] });
const trousers = (S, color) => { S.both((s) => S.loft([[s * 0.078, 0.075, 0, 0.042, 0.046], [s * 0.08, 0.1, 0, 0.046, 0.05], [s * 0.082, 0.28, -0.004, 0.056, 0.062], [s * 0.084, KN, 0.004, 0.066, 0.072], [s * 0.076, 0.62, 0.002, 0.076, 0.084], [s * 0.062, 0.78, 0, 0.076, 0.094], [s * 0.05, 0.9, 0, 0.074, 0.09]], { seg: 12, sub: 2, up: UP, cap: false, color, rig: limbRig(2, s) })); feet(S, 1, '#4a3020', 0.08); };
const woollen = (S) => { trousers(S, '#cfc4b0'); kurta(S, 0.5, { collar: 'B' }); trunk(S, GENT, 0.93, 1.0, '#e6dcc6', 1.17, { n: 3 }); stole(S, 'B', 0.62); };
/** Wide pleated skirt, short blouse and a veil, as women wear them in the desert. */
const ghagra = (S, hair) => { wrap(S, [[0, 0.05, 0, 0.29, 0.268], [0, 0.09, 0, 0.286, 0.264], [0, 0.098, 0, 0.285, 0.263], [0, 0.17, 0, 0.275, 0.253], [0, 0.178, 0, 0.274, 0.252], [0, 0.186, 0, 0.273, 0.251], [0, 0.4, 0, 0.24, 0.215], [0, 0.65, 0, 0.202, 0.168], [0, 0.88, 0, 0.17, 0.13], [0, 1.0, 0.003, 0.128, 0.098]], (a, t) => 1 + 0.05 * (1 - t) * Math.cos(a * 15), (t, a, p) => { const k = 1 - 0.2 * (0.5 - 0.5 * Math.cos(a * 15)); return p.y < 0.094 || (p.y > 0.174 && p.y < 0.182) ? GOLD : p.y < 0.174 ? ['A', k] : ['B', k]; }, 0.55); feet(S, 0.6, '#8a3a2a', 0.062); trunk(S, LADY, 0.99, 1.1, 'S', 1, { n: 3 }); trunk(S, LADY, 1.07, 1.34, 'A', 1.05, { n: 10, seg: 20, radial: bust(0.16) }); trunk(S, LADY, 1.325, 1.385, 'S', 1, { n: 4 }); trunk(S, LADY, 0.995, 1.02, GOLD, 1.12, { n: 2 }); arms(S, LADY, { fem: true, sleeve: 1.08, sleeveC: 'A' });
  drape(S, LADY, [[-0.13, 0.95, 0.09, 0.0, 0.06, 0], [-0.04, 1.05, 0.125, -0.035, 0.055, 0], [0.05, 1.2, 0.135, -0.05, 0.04, 0], [0.108, 1.355, 0.045, -0.05, 0.022, 0.014], [0.112, 1.372, -0.02, -0.05, 0.02, 0], [0.11, 1.335, -0.08, -0.055, 0.012, 0]], { gap: 0.013, fold: 0.01, paint: (t, u) => (Math.abs(u) > 0.86 ? GOLD : pleat('A', u)) }); head(S, { fem: true, hair, more: (X, Y, Z) => veil(S, X, Y, Z) }); };
/** Long woollen dress with a belt, a shawl pinned over the shoulder and a scarf on the hair, for the high mountains. */
const pattu = (S, hair) => { wrap(S, [[0, 0.06, 0, 0.186, 0.174], [0, 0.1, 0, 0.183, 0.171], [0, 0.108, 0, 0.182, 0.17], [0, 0.16, 0, 0.179, 0.167], [0, 0.168, 0, 0.178, 0.166], [0, 0.4, 0, 0.17, 0.152], [0, 0.65, 0, 0.176, 0.144], [0, 0.86, -0.008, 0.18, 0.142], [0, 1.0, 0, 0.136, 0.106]], (a, t) => 1 + 0.03 * (1 - t) * Math.cos(a * 9), (t, a, p) => (p.y < 0.164 && p.y > 0.104 ? 'B' : ['A', 1 - 0.14 * (0.5 - 0.5 * Math.cos(a * 9))]), 0.6); feet(S, 0.6, '#5a3a24', 0.062); trunk(S, LADY, 0.98, 1.36, 'A', 1.08, { n: 12, seg: 20, radial: bust(0.12) }); trunk(S, LADY, 1.345, 1.385, 'S', 1, { n: 3 }); trunk(S, LADY, 0.985, 1.045, '#e6dcc6', 1.16, { n: 3 }); arms(S, LADY, { fem: true, sleeve: 0.9, sleeveC: 'A' });
  drape(S, LADY, [[-0.17, 0.93, -0.03, 0, 0.075, 0], [-0.13, 0.965, 0.09, 0.0, 0.082, 0], [-0.05, 1.035, 0.13, -0.035, 0.085, 0], [0.03, 1.15, 0.14, -0.062, 0.062, 0], [0.09, 1.27, 0.11, -0.062, 0.03, 0.01], [0.112, 1.355, 0.045, -0.05, 0.022, 0.014], [0.112, 1.372, -0.02, -0.052, 0.022, 0], [0.11, 1.3, -0.1, -0.064, 0.012, 0], [0.102, 1.12, -0.138, -0.074, 0, -0.004], [0.096, 0.9, -0.17, -0.08, 0, -0.006]], { gap: 0.02, fold: 0.012, rig: (p, t) => (p.z < -0.05 && p.y < 1.25 && t > 0.5 ? { a: [4, sm(1.25 - p.y, 0, 0.8), 0, 0] } : null), paint: (t, u) => (t > 0.95 || Math.abs(u) > 0.88 ? '#e6dcc6' : pleat('B', u, 0.24)) });
  head(S, { fem: true, hair, capped: true, more: (X, Y, Z, k) => { tresses(S, X, Y, Z, k); S.loft([[0, Y(0.046), Z(-0.02), 0.09 * k, 0.1 * k], [0, Y(0.056), Z(-0.02), 0.094 * k, 0.106 * k], [0, Y(0.1), Z(-0.02), 0.083 * k, 0.1 * k], [0, Y(0.135), Z(-0.024), 0.05 * k, 0.064 * k], [0, Y(0.148), Z(-0.026), 0.004, 0.005]], { seg: 18, sub: 2, up: UP, paint: (t, a, p) => (p.y < Y(0.058) ? GOLD : ['B', 1 - 0.12 * (0.5 - 0.5 * Math.cos(a * 11))]) }); } }); };
Object.assign(MODEL, {
  'man/south': (S) => { veshti(S); bare(S); head(S, { moustache: true }); }, 'gent/south': (S) => { veshti(S); bare(S); head(S, { moustache: true }); cane(S); }, 'lady/south': (S) => saree(S, { hair: '#4a4240' }),
  'man/raj': (S) => { dhoti(S); kurta(S, 0.5); trunk(S, GENT, 0.94, 1.0, 'B', 1.17, { n: 3 }); head(S, { moustache: true, capped: true, more: (X, Y, Z, k) => safa(S, X, Y, Z, k) }); }, 'gent/raj': (S) => { dhoti(S); kurta(S, 0.5); trunk(S, GENT, 0.94, 1.0, 'B', 1.17, { n: 3 }); head(S, { moustache: true, capped: true, more: (X, Y, Z, k) => safa(S, X, Y, Z, k) }); cane(S); }, 'woman/raj': (S) => ghagra(S), 'lady/raj': (S) => ghagra(S, '#4a4240'),
  'man/himal': (S) => { woollen(S); head(S, { moustache: true, capped: true, more: (X, Y, Z, k) => woolCap(S, X, Y, Z, k) }); }, 'gent/himal': (S) => { woollen(S); head(S, { moustache: true, capped: true, more: (X, Y, Z, k) => woolCap(S, X, Y, Z, k) }); cane(S); }, 'woman/himal': (S) => pattu(S), 'lady/himal': (S) => pattu(S, '#4a4240'),
  'man/west': (S) => { dhoti(S); kurta(S, 0.6); stole(S); head(S, { moustache: true, capped: true, more: (X, Y, Z, k) => topi(S, X, Y, Z, k) }); }, 'man/east': (S) => { dhoti(S); kurta(S, 0.6); stole(S); head(S, { moustache: true }); },
});
const HOT = ['#c2185b', '#d8452a', '#e98a1f', '#7a2fa0', '#1f8a5b', '#2a62b8', '#b3202c', '#15808a'];
/** How each style of building is peopled: wear, a set of clothes above; ma, mb the colours of the men's shirt and of their turban or shawl; fa, fb those of saree and border. */
const DRESS = {
  tamil: { wear: 'south', ma: ['#f6eeda'], mb: ['#b3202c', '#1f7a4a', '#e0aa3e', '#7a2f5a'], fa: ['#8c1d4a', '#b3202c', '#1f6a4a', '#5a2a80', '#c8641e', '#1c5a7a'], fb: ['#e0aa3e', '#1f7a4a', '#c2185b', '#e8a03a'] }, // silk with a border in a strong second colour
  kerala: { wear: 'south', ma: ['#fbf6e8'], mb: ['#d8a83a'], fa: ['#fbf3dd', '#f8eed2'], fb: ['#d8a83a', '#1f7a4a', '#b3202c', '#d8a83a'] }, // cream cotton with gold
  raj: { wear: 'raj', ma: ['#fbf4e4', '#f4e4c4', '#f6e8d8'], mb: ['#d8262e', '#f08a1a', '#e83a7a', '#f2c02e', '#c2185b'], fa: ['#d8262e', '#f08a1a', '#e83a7a', '#f2b02e', '#1f9a6a'], fb: ['#1c5a8a', '#b3202c', '#1f7a4a', '#7a2fa0'] },
  himal: { wear: 'himal', ma: ['#7a6a5a', '#8a7a66', '#5a5048', '#94826a'], mb: ['#1f7a4a', '#b3202c', '#8a2a4a', '#c8781e'], fa: ['#7a2430', '#4a3a34', '#2a4a5a', '#5a2a4a', '#6a4a2e'], fb: ['#c8322a', '#d8782a', '#1f8a6a', '#c23a6a'] },
  shakta: { wear: 'east', ma: ['#fbf6ea', '#f6ecd6', '#e8c890'], mb: ['#c8202e', '#e0aa3e', '#c8202e'], fa: ['#fbf4e6', '#fbf4e6', '#c8202e', '#f6e2b4'], fb: ['#c8202e', '#c8202e', '#f2d27a', '#b3202c'] }, // white with a red border
  basalt: { wear: 'west', ma: ['#fbf8f0', '#f2ead8'], mb: ['#e8862a', '#d8452a', '#b3202c'], fa: ['#1f7a4a', '#7a2fa0', '#b3202c', '#1c5a7a', '#c8641e'], fb: ['#e8b93a', '#d8452a', '#c2185b'] },
  braj: { ma: ['#f2c02e', '#f6ead0', '#f0a83a', '#fbf4e4'], mb: ['#e83a7a', '#d8452a', '#e8862a', '#1f8a8a'], fa: ['#f2b02e', '#e83a7a', '#1f9a8a', '#d8452a', '#3a7ac8'], fb: ['#d8452a', '#7a2fa0', '#c2185b', '#1f7a4a'] },
  vedic: { ma: ['#f6ead0', '#f0c878', '#fbf4e4', '#e8a04a'], mb: ['#e8762a', '#c8501e', '#e8a03a'], fa: ['#e8862a', '#c8501e', '#d8a83a', '#a83a2a', '#6a7a3a'], fb: ['#b3202c', '#f2d27a', '#7a3a1e'] },
  deva: { ma: ['#fbf4e4', '#f6dca0', '#f2c8b8'], mb: ['#e0aa3e', '#e88a9a', '#8ab0e0'], fa: ['#f2c8b8', '#f6dca0', '#c8b0e8', '#a8d8d0', '#f0a0a8'], fb: ['#e0aa3e', '#c2487a', '#e8b93a'] },
};
DRESS.odisha = DRESS.shakta;
// Arms of somebody who holds a long spoon with both hands: drawn back, and reaching out. [shoulder, elbow, forearm inward, away from the body]
const ARM = [[-0.72, -1.2, 0.62, -0.02], [-1.72, -0.2, 0.24, -0.2]], POUR = ARM.map((q) => q.map((v) => v.toFixed(3)).join(','));
/** Where both hands meet for somebody in mode 'pour', in the world. Same turns as in the shader. */
export function handsOf(p, out) {
  const q = ARM[0].map((v, i) => v + (ARM[1][i] - v) * (p.reach || 0)), t = (y, z, a) => [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
  let x = 0.012, y = -0.28, z = 0.017; [x, y] = t(x, y, -q[2]); x += 0.19; [y, z] = t(y, z, q[1]); y += EL; [x, y] = t(x - 0.155, y - SH, q[3]); x += 0.155; [y, z] = t(y, z, q[0]); y += SH; [y, z] = t(y - 0.9, z, p.lean || 0); y += 0.9 - 0.72;
  const a = p.ry + (p.twist || 0); out.set(p.x + Math.sin(a) * z * p.s, p.y + y * p.s, p.z + Math.cos(a) * z * p.s); out.half = x * p.s; return out;
}
const made = new Map();
function body(kind, detail) {
  const key = kind + detail; if (!made.has(key)) { const S = new Form(detail); MODEL[kind](S); const g = S.build({ rig: true, tint: true, shade: 0.3 }), G = new THREE.BufferGeometry(); G.setAttribute('position', g.attributes.position); G.setAttribute('normal', g.attributes.normal); const c = g.attributes.color, P = g.attributes.position, T = g.attributes.aTint, F = S.face, hc = new THREE.Color(F.hair); for (let i = 0; i < T.count; i++) if (T.getX(i) === 5) { T.setX(i, 5 + F.kind); c.setXYZ(i, P.getX(i) / F.k, (P.getY(i) - F.y) / F.k, (P.getZ(i) - F.z) / F.k); } else if (T.getX(i) === 4) c.setXYZ(i, c.getX(i) * hc.r, c.getY(i) * hc.g, c.getZ(i) * hc.b); // a face carries its own coordinates instead of a colour
    G.setAttribute('aBase', c); G.setAttribute('aTint', g.attributes.aTint); G.setAttribute('aLimb', g.attributes.rigA); G.setIndex(g.index); made.set(key, G); }
  const src = made.get(key), g = new THREE.BufferGeometry(); for (const n in src.attributes) g.setAttribute(n, src.attributes[n]); g.setIndex(src.index); return g;
}

const CLOTH = ['#d8452a', '#e98a1f', '#c21858', '#1f8a5b', '#2a62b8', '#7a2fa0', '#e8b93a', '#b3202c', '#15808a'];
/* What the eye sees of skin, hair and cloth. Drawn from the resting shape, so it stays on the body whatever the body does.
 * Kinds: 1 and 2 cloth, 3 skin, 4 hair, 5 to 8 the face of a man, a woman, a boy, a girl. On a face vRest runs in measures of a grown head, eyes at y = 0. */
const LOOKS = `varying vec3 vCl; varying vec3 vRest; varying float vKd; varying float vSty; varying float vSay; varying vec2 vGaze; uniform float uTime, uFine;
float hs(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ns(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z); }
float bl(float d, float w){ return 1.-smoothstep(-w,w,d); } // 1 inside, 0 outside, soft over w
vec3 face(vec3 skin, float kind, inout vec3 sheen){
  vec3 q=vRest; float X=abs(q.x), sx=q.x<0.?-1.:1., w=max(length(vec2(fwidth(q.x),fwidth(q.y)))*.6,.00025), fem=float(kind>.5&&kind<1.5||kind>2.5), child=float(kind>1.5), hh=fract(vSty*5.7), age=smoothstep(.86,1.,fract(vSty*3.7))*(1.-child); vec3 c=skin;
  // a smile comes and goes: often in children, often in talk. It draws the corners of the mouth out and up, lifts the cheeks and narrows the eyes
  float mood=sin(uTime*.19+vSty*31.)+.6*sin(uTime*.083+vSty*57.), smile=smoothstep(.1,.95,mood+.45*child+.55*min(1.,abs(vSay)))*(.75+.25*child); smile=max(smile,.26); float puff=exp(-pow((X-.041)/.013,2.)-pow((q.y+.024-.004*smile)/.011,2.));
  float front=smoothstep(.02,.05,q.z); sheen=vec3(.04,0.,.5); if(front<=0.) return c;
  // warmth of the cheeks, nose and lips, shade under the brow, the nose and the lower lip
  c=mix(c,c*vec3(1.1,.84,.8),.55*exp(-pow((X-.043)/.017,2.)-pow((q.y+.028)/.015,2.))+.35*exp(-X*X/1.4e-4-pow((q.y+.037)/.008,2.)));
  c*=1.-.24*exp(-pow((X-.03)/.017,2.)-pow((q.y-.009)/.0062,2.))-.22*exp(-pow(X/.014,2.)-pow((q.y+.0505)/.0032,2.))-.2*exp(-pow(X/.016,2.)-pow((q.y+.0835)/.0042,2.))-.12*exp(-pow((X-.028)/.011,2.)-pow((q.y+.0135)/.0035,2.));
  c*=1.+.16*smile*puff; c=mix(c,c*vec3(1.08,.86,.82),smile*puff*.5); c*=1.-.26*smile*(1.-.6*child)*bl(abs(X-.0265-(-q.y-.05)*.5)-.0004,w+.0011)*smoothstep(-.034,-.046,q.y)*smoothstep(-.071,-.06,q.y); // cheeks, and the fold beside the mouth
  if(fem<.5&&child<.5) c*=1.-.17*smoothstep(-.045,-.062,q.y)*smoothstep(.066,.05,abs(X-.012))*(.75+.5*hh); // the shadow of a beard
  if(age>0.){ // the lines of an old face: over the brow, at the corners of the eyes, beside the mouth
    float l1=bl(abs(abs(q.y-.052+.004*sin(X*60.))-.007)-.0002,w+.0006)*smoothstep(.045,.02,X), l2=bl(abs(q.y-.001-(X-.05)*.35)-.0002,w+.0005)*smoothstep(.049,.053,X)*smoothstep(.066,.058,X)+bl(abs(q.y+.004+(X-.05)*.3)-.0002,w+.0005)*smoothstep(.049,.053,X)*smoothstep(.064,.057,X), l3=bl(abs(X-.017-(-q.y-.04)*.45)-.0004,w+.0009)*smoothstep(-.036,-.044,q.y)*smoothstep(-.076,-.064,q.y); c*=1.-age*min(.5,.26*l1+.3*l2+.4*l3+.22*bl(abs(q.y+.0155-(X-.03)*(X-.03)*9.)-.0004,w+.0008)*smoothstep(.019,.012,abs(X-.031))); }
  // lips
  float u=q.x/(.0222+.0042*smile), au=abs(u), mid=-.0664+(.0015+.0054*smile)*u*u, top=mid+(1.-au*au)*(.0066+.001*child*0.+.0008*fem+.0012*(1.-exp(-u*u*30.))-.0008)*(1.-.12*fem*0.), low=mid-(1.-pow(au,2.4))*(.0088+.0018*fem);
  float say=abs(vSay)*max(0.,.35+.65*sin(uTime*11.+sin(uTime*3.7)*3.))*(1.-au*au)*.0042; float lip=bl(max(q.y-top,low-q.y),w+.0006)*step(au,1.); vec3 rose=mix(c*vec3(.94,.6,.56),vec3(.58,.13,.13),fem*(1.-child)*.55); c=mix(c,rose*(q.y>mid?.86:1.08),lip*.82);
  c*=1.-(.62+.25*step(.0008,say))*bl(abs(q.y-mid+say*.6)-.0006-say,w+.0005)*smoothstep(1.12,.9,au); c*=1.-.3*smile*bl(length(vec2(X-.0255-.0025*smile,q.y+.0615-.0035*smile))-.0014,w+.0012);
  c*=1.-.6*bl(length(vec2((X-.0062)/1.35,q.y+.0462))-.0018,w+.0008); // nostrils
  // eyes: the white, a brown iris with its rim, pupil and light, lashes, lid
  vec2 e=vec2(X-.0315,q.y+.0008); e.y-=(e.x)*.1; float eu=e.x/(.0156+.002*child+.0009*fem), beat=uTime*.31+vSty*23., nth=floor(beat), rest=(beat-nth)/.31, when=.3+2.3*hs(vec3(nth,vSty*9.,1.)), wink=smoothstep(0.,.07,rest-when)*smoothstep(.24,.1,rest-when); if(hs(vec3(nth,vSty*9.,2.))>.75) wink=max(wink,smoothstep(0.,.07,rest-when-.3)*smoothstep(.24,.1,rest-when-.3)); // eyes close for a quarter of a second, every few seconds, sometimes twice
  float up=(1.-eu*eu)*(.0076+.0018*child+.0008*fem)*(1.-wink*.97)*(1.-.14*smile)*(1.-.35*clamp(vGaze.y*2.,0.,1.)), dn=-(1.-eu*eu)*(.0052-.0016*smile); float open=max(e.y-up,dn-e.y), eye=bl(open,w)*step(abs(eu),1.);
  vec2 look; { float b=uTime*.72+vSty*61., n0=floor(b), j=smoothstep(0.,.045,fract(b)); vec2 A=vec2(hs(vec3(n0,vSty,3.)),hs(vec3(n0,vSty,4.)))-.5, B=vec2(hs(vec3(n0+1.,vSty,3.)),hs(vec3(n0+1.,vSty,4.)))-.5; look=mix(A,B,j)*vec2(.0062,.0024); look.x*=.35+.65*step(.45,hs(vec3(n0,vSty,5.))); look+=vec2(clamp(vGaze.x,-.7,.7)*.0055,-clamp(vGaze.y,-.4,.4)*.005); } // the eyes jump from point to point and rest there; they go ahead to where the head turns
  vec2 ir=vec2(q.x-sx*.0315,q.y-.0006)-look; float r=length(ir); vec3 ball=mix(vec3(.74,.69,.64),vec3(.5,.35,.3),smoothstep(.55,1.05,abs(eu)))*(.62+.38*smoothstep(up,up-.0045,e.y));
  ball=mix(ball,mix(vec3(.085,.035,.014),vec3(.2,.09,.035),smoothstep(.0028,.0045,r)),bl(r-.0068-.0006*child,w)); ball=mix(ball,vec3(.012,.007,.005),bl(r-.0031,w)); ball*=1.-.5*bl(abs(r-.0067-.0006*child)-.0004,w+.0003); ball=mix(ball,vec3(1.),bl(length(ir-vec2(-.0018,.0022))-.0011,min(w,.0009))*smoothstep(.0016,.0006,w));
  c=mix(c,ball,eye); float lash=bl(abs(e.y-up)-(.0009+.0008*fem*(1.-child)+.0005*smoothstep(0.,1.,eu)),w)*smoothstep(1.16,.98,abs(eu)), lw=bl(abs(e.y-dn)-(.00035+.0005*fem),w)*smoothstep(1.1,.9,abs(eu)); c=mix(c,vec3(.022,.013,.01),max(lash*.95,lw*(.4+.4*fem)));
  c*=1.-.3*bl(abs(e.y-up-.0042)-.0004,w+.0006)*smoothstep(1.,.75,abs(eu)); // fold of the lid
  // brows
  float bu=(X-.0125)/.036, by=.0205+.0022*max(0.,abs(vSay)*sin(uTime*.9+vSty*12.)*.9)+.0052*sin(clamp(bu,0.,1.)*2.3)-.0055*bu*bu+.001*hh, bt=mix(.0033,.0021,fem)*(1.-.62*smoothstep(.35,1.,bu))*(.75+.25*smoothstep(0.,.12,bu)); float brow=bl(abs(q.y-by)-bt,w+.0009)*smoothstep(-.03,.05,bu)*smoothstep(1.04,.93,bu); c=mix(c,mix(vec3(.03,.018,.013),vec3(.42,.4,.38),age*.75),brow*(.86-.2*child)*(.8+.2*ns(vec3(q.x*900.,q.y*260.,1.))));
  { // the hairline is soft: short hairs grow out of the skin before the hair begins
    float ca=X/.08/length(vec2(X/.08,(q.z+.004)/.098)), L=mix(mix(mix(.079,.084,fem),mix(.072,.066,fem),smoothstep(0.,.62,ca)),mix(-.004,.012,fem),smoothstep(.62,.93,ca)), st=ns(vec3(q.x*420.,q.y*60.,q.z*420.)); float ha=smoothstep(L-.013,L+.003,q.y+(st-.5)*.012*smoothstep(.003,.001,w)); c=mix(c,mix(vec3(.013,.008,.006),vec3(.42,.4,.38),age*.75),ha*.88); }
  // the mark on the brow: a bindi, or sandal paste with a red line
  if(fem>.5) c=mix(c,vec3(.6,.015,.03),bl(length(vec2(q.x,q.y-.029))-.0044*(1.-.3*child),w)); else { float s1=bl(abs(q.x)-.0062,w)*bl(abs(q.y-.043)-.0145,w), s2=bl(abs(q.x)-.0021,w)*bl(abs(q.y-.043)-.0135,w); if(hh<.4){ s1=bl(abs(abs(q.y-.04)-.0035)-.0012,w)*bl(X-.028,w); s2=bl(length(vec2(q.x,q.y-.0285))-.0035,w); } c=mix(mix(c,vec3(.82,.66,.42),s1*.8),vec3(.68,.05,.03),s2); }
  sheen=vec3(.04+.04*lip-.03*eye,0.,.5*(1.-eye)); return mix(skin,c,front);
}
vec3 looks(out vec3 sheen){
  sheen=vec3(0.); vec3 c=vCl; float k=vKd;
  if(k>4.5) return face(c,floor(k-4.5),sheen);
  if(k>3.5){ if(k<4.05){ float wide=fwidth(vRest.x)+fwidth(vRest.z), a=atan(vRest.z,vRest.x), st=ns(vec3(a*34.,vRest.y*7.,2.))*.6+ns(vec3(a*90.,vRest.y*16.,5.))*.4; c*=mix(1.,.55+.9*st,smoothstep(.02,.004,wide)); sheen=vec3(0.,.55+.5*st,0.); } return c; }
  if(k>2.95){ sheen=vec3(.045,0.,.5); return c*(.94+.12*ns(vRest*38.)); }
  if(uFine>.5&&((k>.95&&k<1.05)||(k>1.95&&k<2.05))&&vSty<1.){ // little golden flowers woven into a saree
    float a=atan(vRest.x,vRest.z); float m=k<1.5?(vRest.y>1.02?22.:17.):24.; vec2 g=vec2(a*(k<1.5?(vRest.y>1.02?16.:18.):18.)/6.2832,vRest.y*m); g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g)-.5; float d=length(f), an=atan(f.y,f.x), fw=fwidth(g.y)+.01; if(vRest.y>1.02&&abs(vRest.x)>.147) return c; c=mix(c,mix(c*1.25,vec3(.8,.5,.13),.75),.8*bl(abs(d*(1.+.13*cos(an*8.))-.1)-.045,fw)*smoothstep(.3,.12,fw)); }
  return c;
}
/** Creases of cloth: long ones that fall with the skirt, short ones at the waist, the elbows and under the arms. */
void folds(inout vec3 n, vec3 eyeAt){
  if(uFine<.5||vKd>2.05||vKd<.95) return; float wide=length(fwidth(vRest)), seen=smoothstep(.03,.008,wide); if(seen<=0.) return; vec3 q=vRest; float hi=smoothstep(.78,1.02,q.y);
  float h=mix(ns(vec3(q.x*21.,q.y*2.6,q.z*21.)),ns(q*vec3(17.,15.,17.)+vec3(0.,abs(q.x)*16.,0.))*.7,hi)*.0065+ns(q*vec3(46.,18.,46.))*.002;
  vec3 dx=dFdx(-eyeAt), dy=dFdy(-eyeAt), r1=cross(dy,n), r2=cross(n,dx); float det=dot(dx,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*seen; n=normalize(abs(det)*n-g);
}
`;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

const TAU = Math.PI * 2, SKIRT = { woman: 0.97, lady: 0.96, gent: 0.98, girl: 0.98 }; // women step as far as men for their height; a wrapped cloth takes only a little of it
const FEM = new Set(['woman', 'lady', 'girl']);
export class Crowd {
  /** counts: { man: 10, woman: 10, boy: 2, girl: 2, drummer: 3 } */
  constructor(ctx, counts, o = {}) {
    this.group = new THREE.Group(); this.time = ctx.uniforms.uTime; this.kinds = {}; this.list = []; const total = Object.values(counts).reduce((a, b) => a + b, 0), detail = o.detail ?? (ctx.q.name === 'low' ? 0.5 : total > 30 ? 0.55 : ctx.q.name === 'high' ? 1 : 0.71); this.detail = detail;
    const mat = (this.mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
    mat.onBeforeCompile = (s) => {
      s.uniforms.uTime = ctx.uniforms.uTime;
      s.vertexShader = `uniform float uTime; attribute vec3 aBase; attribute float aTint; attribute vec4 aLimb; attribute vec3 iCol; vec3 iA, iB, iS; vec3 dye(float f){ vec3 c=vec3(floor(f/65536.),mod(floor(f/256.),256.),mod(f,256.))/255.; return c*c; } attribute vec4 iAnim; varying vec3 vRest; varying float vKd; varying float vSty; attribute vec4 iLeg; attribute vec4 iFoot; attribute vec4 iAct; varying vec3 vCl; varying float vSay; varying vec2 vGaze;
        vec2 rt(vec2 v, float a){ float c=cos(a),s=sin(a); return vec2(v.x*c-v.y*s, v.x*s+v.y*c); }
        float legz(vec2 q, float l){ return l<.41 ? tan(-q.x)*l : tan(-q.x)*.41 + tan(clamp(-q.x-q.y,-1.2,1.2))*(l-.41); }
        // Wind over the land: the same gusts that move the trees and the flags. Direction in the person's own axes, strength 0 to 1.
        vec3 windHere(){ vec3 o=(modelMatrix*instanceMatrix[3]).xyz; float g=.5+.5*sin(uTime*.6-o.x*.11-o.z*.07)*sin(uTime*.23+o.z*.05); vec2 X=normalize(instanceMatrix[0].xz), Z=normalize(instanceMatrix[2].xz), w=vec2(.96,.28); return vec3(dot(w,X),dot(w,Z),.18+.82*g*g); }
        // The lap of somebody who sits with crossed legs: how high thighs and shins stand above the ground at a place (x, z). Cloth lies on it.
        float limb(vec2 p, vec2 a, vec2 b, float ya, float yb, float ra, float rb){ vec2 d=b-a; float t=clamp(dot(p-a,d)/dot(d,d),0.,1.), r=mix(ra,rb,t), q=length(p-a-d*t), y=mix(ya,yb,t); return q<r*.97?y+sqrt(r*r-q*q):(y+.24*r)*(1.-smoothstep(r*.97,r+.085,q)); }
        float over(float a, float b){ float h=max(.05-abs(a-b),0.)/.05; return max(a,b)+h*h*.0125; }
        float lap(vec2 p){ return over(over(limb(p,vec2(.06,-.02),vec2(.30,.338),.13,.1,.105,.092),limb(p,vec2(-.06,-.02),vec2(-.39,.255),.13,.1,.105,.092)),over(limb(p,vec2(.30,.338),vec2(-.23,.385),.1,.062,.092,.082),limb(p,vec2(-.39,.255),vec2(.14,.25),.1,.062,.092,.08))); }
        vec3 lapn(vec2 p){ float e=.012, h=lap(p); return normalize(vec3(h-lap(p+vec2(e,0.)),e,h-lap(p+vec2(0.,e)))); }
        // iLeg: hip and knee, left then right. iFoot: ankles, drop of the hips, how much of a walk (pour: turn and lean of the trunk). m: see MODE
        void pose(inout vec3 p, inout vec3 n){
          float md=iAnim.x, busy=step(15.5,md), m=md>16.5?5.:md>15.5?4.:md, own=iAnim.y*6.2832, sd=aLimb.z, sx=p.x<0.?-1.:1., k=aLimb.x, walk=float((m>.5&&m<1.5)||(m>5.5&&m<9.5)||(m>13.5&&m<14.5)), dance=float(m>1.5&&m<2.5), ph=(walk>.5||m<.5?0.:uTime*8.)+own, sit=float((m>4.5&&m<5.5)||(m>9.5&&m<10.5)||m>14.5), sk=m>14.5?min(1.,iAnim.z):sit, down=m>14.5?(1.-(cos(1.42*sk)+cos(1.03*sk))*.5)/.6675:sit, y0=p.y, breath=sin(uTime*1.6+own*(1.-walk)), elder=step(19.5,iAct.z), ks=length(instanceMatrix[1].xyz), act=iAct.z-20.*elder, on=smoothstep(0.,1.,abs(iAct.w)), W=walk*min(1.,fract(iFoot.w)*1.002), swing=floor(iFoot.w)/64.; vec2 mine=sd>0.?iLeg.xy:iLeg.zw, other=sd>0.?iLeg.zw:iLeg.xy;
          if(k>3.5&&aLimb.w>.5&&(aLimb.w<1.5)!=(fract(iAnim.w)<.5)){ p=vec3(0.,1.45,-.02); return; } // bun or plait
          float cane=0., broad=aLimb.w; vec3 caneFoot=vec3(0.), canePart=vec3(0.), n0=n;
          if(k>5.5&&k<6.5){ // the stick of an old man: its foot stands on the ground while the other leg does. Its head is the inside of his closed hand: from here on this point is moved as a part of the arm, so the hand can never lose it
            if(act<5.5||(act>6.5&&act<7.5)){ p=vec3(0.,1.1,0.); return; } float f=legz(iLeg.xy,.81)*W, u=fract(iAnim.y); caneFoot=vec3(-.26,(u>.62?.07*sin(3.1416*(u-.62)/.38)*W:0.)+.006,.2+f); canePart=p; cane=1.; k=1.; sd=-1.; sx=-1.; mine=iLeg.zw; other=iLeg.xy; broad=.016; p=vec3(-.176,.752,.024); y0=p.y; }
          if(k>4.5&&ks<.8&&ks>.4){ vec3 nk=vec3(0.,1.36,0.); p=nk+(p-nk)*(1.+(.78-ks)*.7); } // the smaller the child, the larger the head
          else if(k>4.5&&ks>=.8){ vec3 nk=vec3(0.,1.37,0.); p=nk+(p-nk)*.93; } // a grown head is an eighth and a little of the height
          if(k>4.5) p.x*=.96+.08*fract(iAnim.w*7.3);
          if(k>.5&&k<1.5){
            vec4 q=vec4(-.04+.02*breath,-.28,.16,.05); vec2 wr=vec2(0.); float ease=1., fist=0., aim=0., t1=fract(iAnim.w*3.31), t2=fract(iAnim.w*5.17); // ease: how loosely the hand hangs, fist: how firmly it holds, aim: one finger points // shoulder, elbow, forearm inward, away from the body; wrist sideways and forward
            if(walk>.5){ // an arm is a double pendulum: the shoulder leads, the forearm follows a moment later, the hand last of all. It is furthest forward just after the heel of the other foot has touched the ground
                float sway=1.+.13*sin(uTime*.53+iS.x*50.+sd)+.07*sin(uTime*.31+iS.y*70.), big=swing*(.82+.36*t1)*(sd>0.?1.+.12*t2:1.-.24*t2)*sway, at=own+(sd>0.?3.1416:0.)-.22, f0=cos(at), f1=cos(at-.55), f2=cos(at-1.05), g=-big*(f0+.07*cos(2.*at+.6)); // the left arm swings a little more than the right one, as measured
                q=mix(q,vec4(g*(g<0.?.86:1.06)+.05,-(.2+.16*t2)-big*(.42+.5*f1),.08+.13*big*(1.+f1),.055+.03*t1),W); wr=vec2(.05*big*f2,(.07-.3*big*f2)*W);
              if(m>13.5){ if(sd*iAnim.z>0.){ wr=vec2(0.); fist=.7*W; } if(sd*iAnim.z>0.) q=mix(q,abs(iAnim.z)<.75?vec4(-.25+.05*g,-.4,-.02,.15):vec4(-.15-5.*(.72-ks)+.03*g,-1.5,-.1,.1),W); }
              else if(m>7.5&&m<8.5){ wr=vec2(0.); ease=.5; } else if(m>5.5){ wr=vec2(0.); fist=1.; } if(m>8.5&&m<9.5){ float hit=pow(.5+.5*sin(uTime*11.+sd*1.57+aLimb.w),2.); q=vec4(-.1,-1.,-.18,.4+.09*hit*iAnim.z); }
              else if(m>7.5&&m<8.5) q=vec4(-2.35+.22*sin(uTime*4.+iS.x*40.+sd*.8),-.5-.2*sin(uTime*2.+iS.y*30.),-.12,.22);
              else if(m>6.5&&m<7.5) q=vec4(0.,-.1,0.,.02);
              else if(m>5.5&&m<6.5) q=vec4(-.42,-1.12,.1,0.); }
            else if(m<.5){ float c=smoothstep(.1,.45,sin(uTime*(.09+.05*iS.x)+own*5.)); q=mix(q,vec4(-.2+.02*breath,-.74-.09*sd,.62,.02),c); q.x+=(1.-c)*.03*sin(uTime*.5+own*4.+sd); ease=1.-.25*c; } // who stands and waits lets the arms hang, or lays one hand in the other
            else if(dance>.5) q=vec4(-2.35+.3*sin(ph+sd*.8),-.55-.25*sin(ph*.5),-.12,.24+.1*sin(ph*.5));
            else if(m>2.5&&m<3.5){ q=mix(q,vec4(-.265,-1.821,.954,.025),iAnim.z); wr=vec2(.59,-.8)*iAnim.z; ease=1.-iAnim.z; } // the palms meet flat before the heart, fingers up
            else if(m>10.5&&m<11.5){ float g=sin(uTime*(1.1+.5*iS.x)+own+sd*1.3), h=smoothstep(-.1,.7,sin(uTime*.7+own*2.+sd*.8))*iAnim.z; q=mix(q,vec4(-.3-.12*g,-1.25-.25*g,-.1+.25*g,.1),h); wr=vec2(0.,(.3+.4*sin(uTime*2.3+own))*h); ease=1.-.45*h; }
            else if(m>11.5&&m<12.5){ if(sd<0.) { float g=sin(uTime*6.)*.09; q=mix(q,vec4(-1.708+g,-1.281+g*.8,.428,.287),iAnim.z); wr=vec2(.335,-.33)*iAnim.z; ease=1.-iAnim.z; fist=.8*iAnim.z; } else { q=mix(q,vec4(-.265,-1.7,.7,.02),iAnim.z*.9); wr=vec2(.35,-.6)*iAnim.z; ease=1.-iAnim.z; } }
            else if(m>12.5&&m<13.5){ q=mix(q,vec4(-.505,-1.084,.458,-.118),iAnim.z); wr=vec2(.445,.037)*iAnim.z; ease=1.-iAnim.z; }
            else if(m>3.5&&m<4.5){ q=vec4(-.42,-1.12,.42,0.); ease=.4; }
            else if(m>9.5&&m<10.5) q=mix(vec4(${POUR[0]}),vec4(${POUR[1]}),iAnim.z), fist=1., ease=0.;
            else if(m>14.5){ float h=clamp(iAnim.z-1.,0.,1.), g=sin(3.1416*sk); q=mix(mix(q,vec4(-.165,-.975,.02,.28),sk)+vec4(-.35,-.25,0.,.12)*g,vec4(-.265,-1.821,.954,.025),h); wr=vec2(.59,-.8)*h; ease=1.-h; } // sits down, then folds the hands
            else if(sit>.5){ q=vec4(-.165,-.975,.02,.28); if(iAnim.z>1.){ float g=sin(uTime*(1.1+.5*iS.x)+own+sd*1.3), h=smoothstep(-.1,.7,sin(uTime*.8+own*2.+sd*1.2))*(iAnim.z-1.); q=mix(q,vec4(-.55-.12*g,-1.3-.2*g,-.05+.22*g,.1),h); wr=vec2(0.,.3*h); } } // blend above 1: speaks
            if(busy>.5){ q=sd>0.?iLeg:iFoot; wr=vec2(0.); fist=mod(floor(iAnim.z/(sd>0.?1.:2.)),2.)*.85; ease=.55; }
            if(on>.001&&act>.5){ float s1=uTime*(1.7+iS.x)+iS.y*40., mineHand=float(sd*iAct.w>0.); // what the hands do on the way, see ACT
              if(act<1.5){ if(mineHand>.5){ // who explains moves the hand in strokes: quickly to a place, a short rest there, on to the next
                float b=uTime*(1.05+.4*iS.x)+iS.y*40., n0=floor(b), e1=smoothstep(0.,.5,fract(b)), e2=smoothstep(.12,.7,fract(b)); vec4 A=fract(sin(vec4(1.,2.3,3.7,5.1)*n0*12.9+iS.x*9.)*437.5), B=fract(sin(vec4(1.,2.3,3.7,5.1)*(n0+1.)*12.9+iS.x*9.)*437.5), C=mix(A,B,e1); float d=mix(A.w,B.w,e2);
                q=mix(q,vec4(-.12-.3*C.x,-1.05-.55*C.y,-.12+.42*C.z,.07+.08*C.x),on); wr=mix(wr,vec2(0.,.02+.45*d),on); ease=mix(ease,.35+.5*d,on); } }
              else if(act<2.5){ q=mix(q,vec4(.44,-.12+.02*breath,1.12,.05),on); wr*=1.-on; fist=.6*on; }
              else if(act<3.5){ if(mineHand>.5){ q=mix(q,vec4(-1.36,-.14,-.02,min(1.1,abs(iAct.x)*.95)),on); wr*=1.-on; aim=on; } }
              else if(act<4.5){ if(mineHand>.5){ q=mix(q,vec4(-.62-.05*sin(uTime*3.),-2.02,.72,.1),on); wr*=1.-on; } }
              else if(act<5.5){ if(mineHand>.5){ q=mix(q,vec4(-1.22,-2.14,.3+.1*sin(uTime*4.),.3),on); wr*=1.-on; } }
              else if(act>6.5&&act<7.5){ if(mineHand>.5){ q=mix(q,vec4(${HOLD.join()}),on); wr*=1.-on; fist=mix(fist,1.,on); } }
              else if(sd<0.){ float f=legz(iLeg.xy,.81)*W, st=.17; float dz=.72*f-.025; vec2 T=vec2(sqrt(.84-dz*dz)-${SH.toFixed(3)},.225+f*.28); T=rt(T,-st*.6); float D=min(.5,length(T)), a1=.255, a2=.27, el=3.1416-acos(clamp((a1*a1+a2*a2-D*D)/(2.*a1*a2),-1.,1.)), ba=atan(T.y,-T.x), up1=acos(clamp((a1*a1+D*D-a2*a2)/(2.*a1*D),-1.,1.)); q=vec4(-(ba-up1),-el,.02,.03); wr=vec2(0.,.5); fist=1.15; }
              else if(act>7.5){ float lift=smoothstep(7.6,8.45,act); q=mix(q,vec4(${HOLD.join()}),lift); wr*=1.-lift; fist=lift; } }
            vec2 e=vec2(${(0.19).toFixed(3)}*sd,${EL.toFixed(3)}); float w=smoothstep(e.y+.045,e.y-.045,p.y), wh=smoothstep(.85,.812,p.y); p.x-=sd*broad*smoothstep(1.25,.85,p.y); // broad shoulders and narrow ones reach the same places
            if(cane<.5){ // fingers: a hand at rest is half open, the little finger more bent than the first; the palm looks a little backwards
              float row=clamp((p.z+.007)/.05,0.,1.), bendy=mix(ease*(.62-.26*row+.1*t2),1.25,fist); bendy=mix(bendy,row>.84?.04:1.35,aim); float c1=sd*bendy*.75*smoothstep(.768,.742,p.y), c2=sd*bendy*1.05*smoothstep(.73,.704,p.y); vec2 c=vec2(.18*sd,.712);
              p.xy=rt(p.xy-c,-c2)+c; n.xy=rt(n.xy,-c2); c=vec2(.184*sd,.755); p.xy=rt(p.xy-c,-c1)+c; n.xy=rt(n.xy,-c1);
              float t=sd*.5*ease*(1.-fist)*(1.-aim)*smoothstep(1.,.83,p.y); c=vec2(.187*sd,.01); p.xz=rt(p.xz-c,t)+c; n.xz=rt(n.xz,t); }
            if(wr.x!=0.||wr.y!=0.){ vec2 c=vec2(.187*sd,.83); p.xy=rt(p.xy-c,wr.x*sd*wh)+c; n.xy=rt(n.xy,wr.x*sd*wh); c=vec2(.83,.012); p.yz=rt(p.yz-c,wr.y*wh)+c; n.yz=rt(n.yz,wr.y*wh); }
            p.xy=rt(p.xy-e,-q.z*sd*w)+e; n.xy=rt(n.xy,-q.z*sd*w); p.yz=rt(vec2(p.y-e.y,p.z),q.y*w)+vec2(e.y,0.); n.yz=rt(n.yz,q.y*w);
            float v=smoothstep(${(SH + 0.03).toFixed(3)},${(SH - 0.05).toFixed(3)},p.y+step(.5,w)*2.*0.); v=max(v,w); vec2 h=vec2(.155*sd,${SH.toFixed(3)});
            p.xy=rt(p.xy-h,q.w*sd*v)+h; n.xy=rt(n.xy,q.w*sd*v); p.yz=rt(vec2(p.y-h.y,p.z),q.x*v)+vec2(h.y,0.); n.yz=rt(n.yz,q.x*v);
          } else if(k>1.5&&k<2.5){
            float a=0.,b=0.,o=0.; if(walk>.5){ a=mine.x; b=mine.y; float f=sd>0.?iFoot.x:iFoot.y, w=smoothstep(.115,.065,p.y); vec2 e=vec2(.07,-.01); p.yz=rt(p.yz-e,f*w)+e; n.yz=rt(n.yz,f*w); } else if(dance>.5){ float l=max(0.,sin(ph*.5+sd*1.57)); a=-.6*l*aLimb.y; b=1.*l*aLimb.y; } else if(sit>.5){ // crossed legs: the thighs open to the sides, each shin lies on the ground before the body with its foot below the other knee
                a=-1.42*sk; float open=smoothstep(.4,1.,sk), ro=1.27*open; b=mix(2.45*sk,sd>0.?2.05:2.45,open); o=(sd>0.?.6:.9)*open; float f=1.15*open, w=smoothstep(.115,.065,p.y); vec2 e=vec2(.07,-.01); p.yz=rt(p.yz-e,f*w)+e; n.yz=rt(n.yz,f*w);
                float w1=smoothstep(.52,.42,p.y); p.yz=rt(vec2(p.y-.47,p.z),b*w1)+vec2(.47,0.); n.yz=rt(n.yz,b*w1); b=0.; float t=-sd*ro*smoothstep(.8,.5,y0); vec2 c=vec2(.075*sd,0.); p.xz=rt(p.xz-c,t)+c; n.xz=rt(n.xz,t); }
            float w=smoothstep(${(KN + 0.05).toFixed(3)},${(KN - 0.05).toFixed(3)},p.y), v=smoothstep(${(HIP + 0.03).toFixed(3)},${(HIP - 0.1).toFixed(3)},sit>.5?y0:p.y); p.yz=rt(vec2(p.y-${KN.toFixed(3)},p.z),b*w)+vec2(${KN.toFixed(3)},0.); n.yz=rt(n.yz,b*w); p.yz=rt(vec2(p.y-${HIP.toFixed(3)},p.z),a*v)+vec2(${HIP.toFixed(3)},0.); n.yz=rt(n.yz,a*v);
            if(o>0.){ vec2 h=vec2(.07*sd,0.); p.xz=rt(p.xz-h,-o*sd*v)+h; n.xz=rt(n.xz,-o*sd*v); }
          } else if(k>2.5&&k<3.5){
            float l=max(0.,${HIP.toFixed(3)}-p.y), s=clamp(p.x*13.,-1.,1.); if(walk>.5){ float zl=legz(iLeg.xy,l), zr=legz(iLeg.zw,l), side=mix(zr,zl,s*.5+.5), f=clamp(p.z*9.,-1.,1.), ends=f>0.?max(zl,zr):min(zl,zr); p.z+=mix(side,ends,(.72-.32*aLimb.w)*abs(f))*min(1.,aLimb.y*1.5)*.92+aLimb.w*sign(p.z)*.03*smoothstep(0.,.1,l)*W; p.x*=1.-.06*l*W; if(f<0.){ vec2 bk=clamp(vec2(iLeg.x+iLeg.y,iLeg.z+iLeg.w),0.,1.15), by=smoothstep(-.75,.35,vec2(s,-s)), out2=(.062*(1./cos(bk)-1.)+.066*bk)*by; p.z-=max(out2.x,out2.y)*smoothstep(0.,.55,-f)*smoothstep(.36,.6,l)*(1.-aLimb.w)*W; } } else if(dance>.5){ p.x+=sin(ph*.5)*.1*l; p.z+=cos(ph*.5)*.07*l*s*(1.-aLimb.w); if(p.z>0.) p.z+=aLimb.w*max(0.,sin(ph*.5+s*1.57))*(l*.85+.05*smoothstep(0.,.08,l)); } else p.x+=.008*breath*l;
            { vec3 wi=windHere(); float hem=l*l*(1.-sit)*aLimb.y*(1.-.6*aLimb.w), an=atan(p.x,p.z), lee=.5+.5*dot(normalize(p.xz+1e-4),wi.xy); // the wind presses the cloth to the legs on one side and lifts it off them on the other, small waves run down to the hem
              p.xz+=wi.xy*wi.z*hem*(.02+.12*lee)+normalize(p.xz+1e-4)*hem*wi.z*lee*(.03*sin(uTime*5.2-l*11.+an*3.)+.018*sin(uTime*8.1-l*17.-an*5.)); }
            if(sit>.5&&y0<.95){ // the cloth lies over the lap and ends on the ground around it
              float shirt=step(.5,aLimb.w), r0=length(p.xz), an=atan(p.x,p.z), t=(.95-y0)/.88, c=cos(an), si=abs(sin(an)), R=mix(.25,.5,smoothstep(-.7,.5,c))+.1*exp(-pow((an*sign(an)-.95)/.42,2.)); R*=1.+.018*sin(an*17.)+.012*sin(an*7.+own);
              float q=shirt>.5?min(R+.03,r0+(.95-y0)*.72):mix(r0,R,min(1.,t*1.02)); vec2 g=vec2(sin(an),cos(an))*q; float on1=smoothstep(.0,.13,.95-y0), y=mix(p.y-.72,lap(g)+.014+.05*shirt,on1); vec3 to=vec3(g.x,.72+max(y,.012),g.y); p=mix(p,to,down); n=normalize(mix(n,lapn(g),down*smoothstep(.05,.2,.95-y0)*.9)); }
          } else if(k>3.5&&k<4.5){
            float w=aLimb.y; float o2=own*(1.-walk); p.z-=w*(.03+W*.05)*(1.+sin(uTime*2.3+o2+p.y*5.)); p.x+=w*.025*sin(uTime*1.7+o2+p.y*4.)+w*W*.03*sin(own-1.2); { vec3 wi=windHere(); float back=p.z<0.?-1.:1., push=wi.y*back>0.?wi.y:wi.y*.12, run=uTime*4.6-(1.4-p.y)*7.+o2, loose=w*w*wi.z*(aLimb.w>.5?.45:1.); p.x+=loose*(wi.x*.13+.035*sin(run+p.x*9.)); p.z+=loose*(push*.2+back*.022*(1.+sin(run))); p.y+=loose*.03*abs(wi.y); n.z+=loose*.8*cos(run); n=normalize(n); } // loose ends and plaits stream with the wind
            if(sit>.5){ float e=max(0.,.72+lap(p.xz)+.034-p.y); vec2 g=p.xz+vec2(0.,sign(p.z)*(p.z>0.?e*.8:min(e,.05+.1*e))); p=mix(p,vec3(g.x,max(p.y,.72+lap(g)+.034),g.y),down*step(.0001,e)); }
          } else if(k>4.5){ float o2=own*(1.-walk)+aBase.x*0.+iS.x*40.*walk, gz=uTime*.23+o2, y=(.2*(smoothstep(-.25,.25,sin(gz))-.5)+.2*(smoothstep(-.12,.12,sin(gz*1.73+2.))-.5)+.03*sin(uTime*.9+o2))*(1.-W*.5)*(1.-min(1.,abs(iAct.x)*3.))-iAct.x*.76, t=(m>2.5&&m<3.5?.2*iAnim.z:m>10.5&&m<11.5?.05*sin(uTime*1.9+own):m>11.5&&m<12.5?-.16*iAnim.z:m>12.5&&m<13.5?.14*iAnim.z:m>14.5?.2*clamp(iAnim.z-1.,0.,1.)+.12*sin(3.1416*sk):.03*breath+dance*.1*sin(ph*.5)+W*(.05+.018*cos(2.*own-.6)))+iAct.y-.13*elder; p.yz=rt(vec2(p.y-1.38,p.z),t)+vec2(1.38,0.); n.yz=rt(n.yz,t); p.xz=rt(p.xz,y); n.xz=rt(n.xz,y); }
          if(k<.5||(k>2.5&&k<3.5)){ float r=smoothstep(1.02,1.2,y0)*smoothstep(1.34,1.24,y0)*smoothstep(-.02,.07,p.z), b=.5+.5*sin(uTime*(1.45+.3*iS.x)+iAnim.w*40.); p.z+=.0075*r*b; p.y+=.003*r*b; } // the chest rises and sinks
          if(walk>.5){ // weight goes over the standing foot, hips and shoulders turn against each other, the head stays level
            float up=smoothstep(.05,.88,p.y), c=cos(own), tw=W*c*mix(.09*smoothstep(.55,.9,p.y),-.1,smoothstep(.92,1.28,p.y))*(1.-smoothstep(1.36,1.42,p.y)); if(k<1.5||k>2.5){ p.xz=rt(p.xz,tw); n.xz=rt(n.xz,tw); }
            p.x+=W*.02*cos(own-1.95)*up; float a=.035*W; p.yz=rt(vec2(p.y-.9,p.z),a*smoothstep(.85,1.,p.y))+vec2(.9,0.); p.y-=iFoot.z; if(m>.5&&m<1.5) p.y+=iAnim.z*p.z*smoothstep(.95,.1,y0); } // on a slope each sole finds its own height
          if(m<.5||(m>2.5&&m<3.5)||(m>10.5&&m<11.5)){ // nobody stands like a post: the weight rests on one leg, then on the other; hips and shoulders lean against each other, the soles stay where they are
            float g=smoothstep(-.35,.35,sin(uTime*(.21+.1*iS.x)+own*3.))*2.-1., quiet=m>2.5&&m<3.5?1.-.6*iAnim.z:1., up=smoothstep(.06,.86,y0), hi=smoothstep(.95,1.32,y0); p.x+=quiet*(g*(.034*up-.022*hi)+.004*sin(uTime*.8+own)*up); p.y+=quiet*g*(p.x*.05*smoothstep(.7,.95,y0)*(1.-smoothstep(.98,1.15,y0))-p.x*.045*hi*(1.-smoothstep(1.36,1.42,y0))); p.z+=.006*sin(uTime*.6+own*2.)*up; }
          { float a=-iAct.x*.24*smoothstep(.95,1.28,y0); if(k<1.5||k>2.5){ p.xz=rt(p.xz,a); n.xz=rt(n.xz,a); } a=.17*elder*smoothstep(.86,1.18,y0)*(1.-sit); p.yz=rt(vec2(p.y-.95,p.z),a)+vec2(.95,0.); n.yz=rt(n.yz,a); } // the shoulders go with the head a little; old people stoop
          if(dance>.5){ p.y+=abs(sin(ph))*.09; p.x+=sin(ph*.5)*.05*p.y; }
          if(m>9.5&&m<10.5){ float w=k>.5&&k<1.5?1.:(k>1.5&&k<2.5?0.:smoothstep(.86,1.14,y0)); p.yz=rt(vec2(p.y-.9,p.z),iFoot.y*w)+vec2(.9,0.); n.yz=rt(n.yz,iFoot.y*w); p.xz=rt(p.xz,-iFoot.x*w); n.xz=rt(n.xz,-iFoot.x*w); }
          if(busy>.5){ float w=k>.5&&k<1.5?1.:(k>1.5&&k<2.5?0.:smoothstep(.86,1.14,y0)); p.yz=rt(vec2(p.y-.9,p.z),fract(iAnim.z)*w)+vec2(.9,0.); n.yz=rt(n.yz,fract(iAnim.z)*w); }
          if(m>14.5){ float w=(k<1.5||k>2.5)?smoothstep(.8,1.05,y0):0.; float a=.42*sin(3.1416*sk); p.yz=rt(vec2(p.y-.86,p.z),a*w)+vec2(.86,0.); n.yz=rt(n.yz,a*w); } // leans forward on the way down
          if(ks>=.8) p.y+=.09*max(0.,(k>4.5?1.38:min(p.y,1.6+(p.y-1.6)*.4))-.88); // the shoulders of a grown person are at four fifths of the height
          if(sit>.5) p.y-=.72*down;
          if(cane>.5){ p=mix(caneFoot,p,canePart.y/.955)+vec3(canePart.x,0.,canePart.z); n=n0; }
        }
        ` + s.vertexShader
        .replace('#include <beginnormal_vertex>', 'iA=dye(iCol.x); iB=dye(iCol.y); iS=dye(iCol.z); vec3 objectNormal=normal, posed=position; pose(posed,objectNormal);')
        .replace('#include <begin_vertex>', 'vec3 transformed=posed; vRest=aTint>4.5?aBase:position; vKd=aTint; vSty=iAnim.w; vSay=iAct.w*step(.5,iAct.z)*step(iAct.z-20.*step(19.5,iAct.z),1.5); vGaze=vec2(iAct.x,iAct.y+(iAnim.x>2.5&&iAnim.x<3.5?.2*iAnim.z:0.)); vCl=aTint>4.5?iS:aTint>3.5?mix(aBase,vec3(.42,.4,.38),smoothstep(.86,1.,fract(iAnim.w*3.7))*.75):aBase*(aTint<.5?vec3(1.):aTint<1.5?iA:aTint<2.5?iB:iS);');
      s.uniforms.uFine = ctx.uniforms.uFine || { value: 1 }; s.fragmentShader = LOOKS + s.fragmentShader.replace('#include <color_fragment>', 'vec3 sheen = vec3(0.); vec3 body = looks(sheen); diffuseColor.rgb *= body;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n folds(normal, vViewPosition);').replace('#include <opaque_fragment>', `outgoingLight = mix(outgoingLight, diffuseColor.rgb * (ambientLightColor + vec3(.25)), .22);
#if NUM_DIR_LIGHTS > 0
 if (sheen.x + sheen.y > 0.) { vec3 L = directionalLights[0].direction, E = normalize(vViewPosition), Hv = normalize(L + E); float nl = dot(normal, L); if (sheen.y > 0.) { vec3 T = normalize((viewMatrix*vec4(0., 1., 0., 0.)).xyz); float th = dot(T, Hv); outgoingLight += directionalLights[0].color * vec3(.13, .1, .075) * sheen.y * pow(max(0., 1. - th*th), 26.) * max(0., nl + .15); } else { outgoingLight += directionalLights[0].color * sheen.x * pow(max(0., dot(normal, Hv)), 20.) * max(0., nl); outgoingLight += diffuseColor.rgb * vec3(.55, .16, .07) * sheen.z * smoothstep(-.35, .1, nl) * smoothstep(.5, .1, nl); } }
#endif
#include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => 'jp-people' + lightKey(ctx.uniforms);
    { const cloth = mat.onBeforeCompile; mat.onBeforeCompile = (s) => { cloth(s); relight(ctx.uniforms, s, '(vKd<2.05&&vKd>.9?(vSty<1.?.62:.3):vKd<.5?.12:vKd>2.95&&vKd<3.5?.1:vKd>3.5&&vKd<4.05?.16:.07)'); }; } // silk shows the sky at its folds, cotton less
    // soft contact shadows under everybody, one draw call
    this.soft = canvasTex(64, 64, (g, W) => { const r = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, W, W); });
    this.shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.soft, color: '#120a08', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), Math.max(1, total)); this.shade.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.shade.frustumCulled = false; this.shade.count = 0; this.shade.name = 'crowd:shade'; this.group.add(this.shade);
    for (const [k, n] of Object.entries(counts)) {
      if (!n) continue;
      this.mesh(k, n);
    }
  }
  add(kind, o = {}) {
    const im = this.kinds[kind]; if (!im || im.people.length >= im.instanceMatrix.count) return { x: 0, y: 0, z: 0, ...o, kind, im: null }; // full: an invisible stand-in, so callers never need to check
    const i = im.count++, last = im.people.length, r = Math.abs(Math.sin((this.list.length + 1) * 91.7) * 4375.85) % 1;
    const p = { im, i, x: 0, y: 0, z: 0, ry: 0, s: (kind === 'boy' || kind === 'girl' ? 0.72 : 1) * (0.94 + r * 0.12) * (kind === 'woman' ? 0.93 : kind === 'lady' ? 0.91 : 1), mode: 'idle', phase: r, kind, look: (FEM.has(kind) ? 0 : 1) + (kind === 'boy' || kind === 'girl' ? 0.1 + 0.12 * r : ((r * 7.31) % 1) * 0.999), girth: 0.94 + ((r * 3.77) % 1) * 0.14, ...o };
    im.people.push(p); if (i !== last) { im.count--; p.i = last; }
    this.color(p, o.a ?? CLOTH[(r * 97 | 0) % CLOTH.length], o.b ?? CLOTH[(r * 57 | 0) % CLOTH.length], o.skin ?? SKIN[(r * 31 | 0) % SKIN.length]);
    p.n = this.shade.count++; this.list.push(p); this.put(p); return p;
  }
  mesh(k, n) {
    const geo = body(k, this.detail), im = new THREE.InstancedMesh(geo, this.mat, n);
    geo.setAttribute('iCol', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); // three colours, each packed into one number
    geo.setAttribute('iAnim', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); for (const a of ['iLeg', 'iFoot', 'iAct']) geo.setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage));
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.people = []; im.castShadow = false; im.name = 'crowd:' + k;
    this.kinds[k] = im; this.group.add(im); return im;
  }
  /** Dress somebody as people do where temples are built in this style. n picks among the colours. Everybody who wears the same is one drawing, made when the first of them appears. */
  dress(p, style, n = 0) {
    if (!p.im) return; const D = DRESS[style], key = D?.wear && MODEL[p.kind + '/' + D.wear] ? p.kind + '/' + D.wear : p.kind, fem = FEM.has(p.kind), pick = (l) => l[n % l.length];
    if (p.wears !== key && (p.wears || p.kind) !== key) {
      const A = p.im, B = this.kinds[key] || this.mesh(key, A.instanceMatrix.count); if (p.i < A.count) this.swap(A, p.i, --A.count); this.swap(A, p.i, A.people.length - 1); A.people.pop();
      const all = B.count === B.people.length; p.i = B.people.length; p.im = B; B.people.push(p); if (all) B.count++; const g = B.geometry.attributes; g.iAnim.setXYZW(p.i, -1, 0, 0, p.look); for (const a of ['iLeg', 'iFoot', 'iAct']) g[a].setXYZW(p.i, 0, 0, 0, 0); g.iAnim.needsUpdate = true; p.gx = undefined;
    }
    p.wears = key; if (D) this.color(p, pick(fem ? D.fa : D.ma), (fem ? D.fb : D.mb)[(n * 3 + (n >> 2)) % (fem ? D.fb : D.mb).length], p.skin); else this.color(p, CLOTH[n % CLOTH.length], CLOTH[(n * 4 + 3) % CLOTH.length], p.skin);
  }
  color(p, a, b, s) {
    if (s !== undefined) p.skin = s;
    if (!p.im) return;
    const g = p.im.geometry.attributes;
    const by = (v) => Math.round(Math.sqrt(v) * 255); [a, b, s].forEach((v, j) => { if (v === undefined) return; _c.set(v); g.iCol.array[p.i * 3 + j] = by(_c.r) * 65536 + by(_c.g) * 256 + by(_c.b); g.iCol.needsUpdate = true; });
  }
  put(p) {
    if (!p.im) return;
    _m.compose(_p.set(p.x, p.y, p.z), _q.setFromAxisAngle(_up, p.ry), _s.set(p.s * p.girth, p.s, p.s * p.girth).multiplyScalar(p.hidden ? 0.0001 : 1));
    p.im.setMatrixAt(p.i, _m); p.im.instanceMatrix.needsUpdate = true;
    _s.setScalar(p.hidden ? 0.0001 : p.s * (p.mode === 'seated' || p.mode === 'settle' || p.mode === 'pour' || p.mode === 'craft' ? 1.25 : 0.8)); _m.compose(_p.set(p.x, p.y + 0.015, p.z), _q, _s); this.shade.setMatrixAt(p.n, _m); this.shade.instanceMatrix.needsUpdate = true;
    const a = p.im.geometry.attributes.iAnim, md = MODE[p.mode] ?? 0; let ph = p.phase, mix = p.blend ?? 1;
    if (steps(md)) { this.walk(p); ph = p.u; mix = md === 1 ? p.slope || 0 : md === 14 ? p.blend ?? 1 : p.quiet ? 0 : 1; } else p.gx = undefined;
    if (md > 15 && p.hl) { const A = p.im.geometry.attributes, j = p.i * 4; for (let n = 0; n < 4; n++) { A.iLeg.array[j + n] = p.hl[n]; A.iFoot.array[j + n] = p.hr[n]; } A.iLeg.needsUpdate = A.iFoot.needsUpdate = true; mix = Math.min(0.95, p.lean || 0) + (p.fist?.[0] ? 1 : 0) + (p.fist?.[1] ? 2 : 0); }
    if (md === 10) { mix = p.reach || 0; const F = p.im.geometry.attributes.iFoot; F.setXYZW(p.i, p.twist || 0, p.lean || 0, 0, 0); F.needsUpdate = true; }
    if (a.getX(p.i) !== md || a.getY(p.i) !== Math.fround(ph) || a.getZ(p.i) !== Math.fround(mix)) { a.setXYZW(p.i, md, ph, mix, p.look); a.needsUpdate = true; }
    if (p.mind) { const e = p.mind, A = p.im.geometry.attributes.iAct; A.setXYZW(p.i, e.yaw, e.pitch, e.act + (p.elder ? 20 : 0), e.on); A.needsUpdate = true; }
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
    const S = p.vel > 0.02 ? p.stride * Math.min(1, p.vel / 0.12) : 0, L = p.im.geometry.attributes.iLeg, F = p.im.geometry.attributes.iFoot, drop = dip(p.u, p.k, S), i = p.i * 4, f0 = leg(p.u, S, p.k, drop, L.array, i), f1 = leg((p.u + 0.5) % 1, S, p.k, drop, L.array, i + 2);
    // how far the arms swing: more with speed, less in old age, a little more in children
    const far = Math.min(0.62, 0.36 * Math.pow(Math.max(0.05, p.vel) / 1.1, 0.8) * (p.elder ? 0.6 : p.s < 0.8 ? 1.2 : 1)); F.setXYZW(p.i, f0, f1, drop, Math.min(0.998, p.k * 0.998) + Math.floor(far * 64)); L.needsUpdate = F.needsUpdate = true;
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
    for (const a of [im.instanceMatrix, ...['iCol', 'iAnim', 'iLeg', 'iFoot', 'iAct'].map((n) => im.geometry.attributes[n])]) { const n = a.itemSize, d = a.array; for (let k = 0; k < n; k++) { const t = d[i * n + k]; d[i * n + k] = d[j * n + k]; d[j * n + k] = t; } a.needsUpdate = true; }
  }
  dispose() { this.shade.geometry.dispose(); this.shade.material.dispose(); this.shade.dispose(); this.soft.dispose(); Object.values(this.kinds).forEach((m) => { m.geometry.dispose(); m.dispose(); }); this.mat.dispose(); }
}
