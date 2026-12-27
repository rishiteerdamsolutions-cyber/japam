// Madhvacharya: two raised fingers for Dvaita, red robe over the left shoulder, gopichandana marks, long tulasi beads, manuscript.
import { Statue, V, ell, limb, box, melt, smax, fold, wob, clamp, lerp, smooth, hit, grad } from './sdf.mjs';
import * as B from './body.mjs'; import * as D from './dress.mjs';

export default function madhva() {
  const S = new Statue(), SK = [0.66, 0.36, 0.215], RED = [0.56, 0.05, 0.045], RED2 = [0.46, 0.03, 0.032], CLAY = [0.78, 0.38, 0.05], INK = [0.05, 0.018, 0.012];
  const hf = B.head({ cheek: 0.94, jaw: 1.12, face: 0.98, brow: 1.15, nose: 0.96, lobe: 1.25, neck: 1.06, chin: 1.1, smile: 0.9 }), H = B.place(hf, [0, 7.74, 0.1]);
  const aR = [[-2.12, 5.35, -0.1], [-3.05, 3.12, 0.35], [-3.42, 5.15, 1.25]], aL = [[2.12, 5.35, -0.1], [2.95, 2.98, 0.2], [2.95, 2.0, 2.2]];
  const two = B.hand({ fingers: [{ c: [2, 3, 2], s: 9 }, { c: [2, 3, 2], s: -5 }, { c: [78, 88, 48], s: -2 }, { c: [80, 86, 48], s: -5 }], thumb: [[0.22, 0.22, 0.06], [0.36, 0.5, 0.26], [0.22, 0.68, 0.42], [-0.02, 0.78, 0.46]] });
  const cup = B.hand({ fingers: [{ c: [26, 40, 28], s: 5 }, { c: [30, 40, 28], s: 1 }, { c: [32, 42, 28], s: -2 }, { c: [36, 44, 28], s: -7 }], thumb: [[0.22, 0.22, 0.04], [0.46, 0.48, 0.18], [0.54, 0.74, 0.34], [0.5, 0.94, 0.5]] });
  const hR = B.place(two, [-3.44, 5.28, 1.3], B.frame([0.02, 1, 0.12], [0.12, 0, 1], 1), 1.1), hL = B.place(cup, [2.97, 1.96, 2.3], B.frame([0.12, 0.05, 1], [0, 1, -0.05], -1), 1.1); hR.f = two; hL.f = cup;
  const T = B.torso({ w: 1.03, chest: 1.05, belly: 0.98 }), armR = B.arm(...aR, { m: 1.06 }), armL = B.arm(...aL, { m: 1.06 }), chest = melt([[T, 0], [H, 0.25]], 0.25), skin = melt([[T, 0], [armR, 0.45], [armL, 0.45], [H, 0.25], [hR, 0.12], [hL, 0.12]], 0.3);
  B.flesh(S, skin, SK, [-4.1, 1.4, -1.6], [3.7, 6.7, 2.7], [['head', [0, 7.87, 0.08], [1.12, 1.3, 1.35], 0.032, 12500], ['handR', [-3.4, 6.35, 1.6], [0.8, 1.1, 0.85], 0.034, 4800], ['handL', [3.05, 2.3, 3.25], [1.0, 1.1, 1.15], 0.036, 4200]]);
  B.paintFace(S, H, { iris: [0.07, 0.028, 0.015], browW: 1.25, smile: 0.9 }); D.nails(S, skin, hL, [0, 1, 2, 3], () => V.norm([0.1, -0.35, 1]));

  // marks: a dark line and red dot on the brow, clay flames on the body
  const ray = [0, 0, -1], toH = (x, y) => H.to([x, y, 2]); D.stroke(S, H, toH, ray, (t) => [0, lerp(0.36, 0.92, t)], (t) => 0.055 * Math.pow(Math.sin(Math.PI * clamp(t * 0.8 + 0.12)), 0.6), CLAY, { n: 16 }); D.stroke(S, H, toH, ray, (t) => [0, lerp(0.38, 0.88, t)], (t) => 0.02 * (1 - 0.4 * t), [0.3, 0.012, 0.01], { n: 14, lift: 0.018 });
  D.mark(S, H, toH, ray, (t) => [-0.068 * Math.sin(Math.PI * t), 0.3 + 0.068 * Math.cos(Math.PI * t)], (t) => [0.068 * Math.sin(Math.PI * t), 0.3 + 0.068 * Math.cos(Math.PI * t)], [0.5, 0.012, 0.01], { n: 14, lift: 0.02 });
  const flame = (f, to, ry, h, w, ink = 0.5) => { const W = (t) => w * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.85) * (1 - 0.35 * t) * 1.15; D.stroke(S, f, to, ry, (t) => [0, h * t], W, CLAY, { n: 26, m: 6, lift: 0.014 }); D.stroke(S, f, to, ry, (t) => [0, h * (0.12 + ink * t)], (t) => W(t) * 0.3, INK, { n: 16, lift: 0.022 }); };
  flame(T, (x, y) => [x, y + 4.0, 2.6], ray, 1.15, 0.42); for (const s of [-1, 0, 1]) flame(T, (x, y) => [x + s * 0.42, y + 2.45, 2.6], ray, s ? 0.62 : 0.78, 0.13); flame(chest, (x, y) => [x, y + 6.12, 2.6], ray, 0.4, 0.11);
  { const a = aR, ax = V.norm(V.sub(a[0], a[1])), out = V.norm([-0.35, 0, 1]), sd = V.norm(V.cross(ax, out)); flame(skin, (x, y) => V.add(V.add(V.mix(a[1], a[0], 0.66), V.mul(ax, y)), V.add(V.mul(sd, x), V.mul(out, 1.4))), V.mul(out, -1), 0.62, 0.13); }

  D.dhoti(S, RED); D.sash(S, RED2, { tail: -0.35 });
  const ftA = B.place(B.foot(), [-1.55, 0.42, 2.62], B.frame([-1, -0.02, 0.22], [0.05, -0.75, 0.5], -1), 1.02), ftB = B.place(B.foot(), [1.5, 1.05, 2.62], B.frame([1, 0.12, 0.12], [-0.1, 0.75, 0.62], 1), 1.0);
  S.solid('footA', 'skin', ftA, [-3.7, -0.1, 1.7], [-1.4, 1.2, 3.6], 0.045, SK, { tris: 2200 }); S.solid('footB', 'skin', ftB, [1.2, 0.4, 1.8], [3.5, 2.0, 3.6], 0.045, SK, { tris: 2200 });
  D.pleats(S, [[-0.35, 1.9, 1.7, 0.32], [-0.35, 1.96, 2.5, 0.52], [-0.35, 1.6, 3.28, 0.72], [-0.35, 0.78, 3.6, 0.86], [-0.35, 0.3, 3.72, 0.97], [-0.35, 0.2, 4.05, 1.02]], { n: 8, cloth: RED, amp: 0.1, hem: 0.85 });

  // robe over the left shoulder and arm, open along a gold border
  const under = melt([[T, 0], [armL, 0.6], [limb([0.6, 6.0, -0.35], [2.2, 5.45, -0.2], 0.45, 0.6), 0.5], [limb([2.3, 5.2, -0.4], [2.7, 0.7, -0.6], 0.75, 1.05), 0.7], [limb([1.2, 5, -0.5], [1.4, 0.6, -0.6], 1.0, 1.2), 0.8]], 0.4), xe = D.knots([[1.4, 0.35], [2.2, 0.62], [3.2, 0.92], [4.4, 1.0], [5.4, 0.92], [6.1, 0.72], [6.6, 0.6]]);
  const robe = (x, y, z) => { const d = under(x, y, z); if (d > 0.7) return d; return (d - 0.11 - 0.105 * smooth(-0.1, 0.35, x - xe(y)) * fold(x * 5.2 + y * 1.5 + z * 1.6 + 0.6 * wob(x, y, z))) * 0.72; }; robe.c = under.c; robe.r = under.r + 0.3;
  const eF = aL[1], wF = aL[2], fd = V.norm(V.sub(wF, eF)), cloak = (x, y, z) => { const d = robe(x, y, z); if (d > 0.5) return d; const back = z < -0.3 ? smooth(-0.3, -0.9, z) * 1.6 : 0; let c = (xe(y) - back - x) * 0.9; const q = (x - eF[0]) * fd[0] + (y - eF[1]) * fd[1] + (z - eF[2]) * fd[2]; c = Math.max(c, x > 1.7 && y < 3.6 ? q - 1.05 : -9, 0.05 - y); return smax(smax(d, -(d + 0.16), 0.04), c, 0.05); }; cloak.c = robe.c; cloak.r = robe.r;
  S.solid('robe', 'cloth', cloak, [-1.4, -0.05, -2.2], [4.6, 7.0, 2.2], 0.062, RED, { tris: 12000 }); S.solids.push(cloak);
  const E = (off) => (t) => { const y = lerp(1.75, 5.98, t); return [[xe(y) + off, y, 3.2], [0, -0.0, -1]]; }; for (const [a, b, m, c, l] of [[0.0, 0.05, 'gold', D.GOLD, 0.045], [0.05, 0.27, 'gold', D.GOLD2, 0.034], [0.27, 0.32, 'gold', D.GOLD, 0.045]]) S.paint('border', m, robe, E(a), E(b), 60, 4, c, { lift: l, rim: 0.004 });
  for (let i = 0; i < 24; i++) { const [o, d] = E(0.16)((i + 0.5) / 24), p = hit(robe, o, d); if (p) S.bead('gold', V.add(p, V.mul(grad(robe, ...p), 0.025)), i % 2 ? 0.055 : 0.034, D.GOLD, { seg: 6, rows: 4, sc: [0.8, 1.3, 0.7] }); }

  D.mala(S, chest, [[-0.9, 6.25, -0.5], [-1.0, 6.05, 0], [-1.1, 5.2, 1.3], [-1.02, 3.9, 1.5], [-0.72, 2.75, 1.5], [0, 2.3, 1.7], [0.6, 2.75, 1.6], [0.86, 3.9, 1.5], [0.92, 5.2, 1.3], [0.98, 6.05, 0], [0.9, 6.25, -0.5]], { r: 0.1, color: [0.15, 0.05, 0.026], big: 1.3 });
  D.mala(S, chest, [[-0.74, 6.32, -0.5], [-0.82, 6.15, 0], [-0.9, 5.3, 1.3], [-0.8, 4.0, 1.5], [-0.5, 3.1, 1.5], [0, 2.78, 1.7], [0.46, 3.1, 1.6], [0.68, 4.0, 1.5], [0.76, 5.3, 1.3], [0.82, 6.15, 0], [0.74, 6.32, -0.5]], { r: 0.09, color: [0.2, 0.075, 0.035], big: 1.3 });

  // manuscript
  const bk = [3.05, 2.42, 3.05], bR = [6, 12, -4], plank = (y, h, w, d, col) => { const f = box(V.add(bk, [0, y, 0]), [w, h, d], 0.035, bR); S.solid('book', 'stone', f, V.sub(bk, [1.6, 0.7, 1.1]), V.add(bk, [1.6, 0.8, 1.1]), 0.06, col, { tris: 220 }); }; plank(-0.17, 0.045, 1.2, 0.4, [0.15, 0.05, 0.025]); plank(0, 0.13, 1.14, 0.36, [0.6, 0.41, 0.19]); plank(0.17, 0.045, 1.2, 0.4, [0.19, 0.065, 0.03]);
  for (const x of [-0.7, 0.7]) { const bf = box(bk, [1.21, 0.22, 0.41], 0.05, bR), q = 12 * Math.PI / 180; S.tube('gold', Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * 2 * Math.PI, d = [0, Math.sin(a), Math.cos(a)], o = [bk[0] + x * Math.cos(q), bk[1] - x * 0.07, bk[2] - x * Math.sin(q)]; return V.add(hit(bf, V.add(o, V.mul(d, 2)), V.mul(d, -1)) || o, V.mul(d, 0.012)); }), 0.03, D.GOLD, 6); }
  return S.occlude();
}
