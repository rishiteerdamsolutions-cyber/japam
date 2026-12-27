// Adi Shankaracharya: red veil with a gold border, yellow dhoti, rudraksha, ash marks, teaching gesture, palm-leaf book, staff.
import { Statue, V, ball, ell, limb, box, melt, smin, smax, fold, wob, clamp, lerp, smooth, curve, grad, hit } from './sdf.mjs';
import * as B from './body.mjs'; import * as D from './dress.mjs';

export default function shankara() {
  const S = new Statue(), SK = [0.62, 0.315, 0.175], RED = [0.52, 0.028, 0.03], YEL = [0.88, 0.47, 0.035], ASH = [0.93, 0.91, 0.86], RUD = [0.085, 0.032, 0.022];
  const hf = B.head({ cheek: 1.08, jaw: 1.0, nose: 0.9 }), H = B.place(hf, [0, 7.72, 0.12], undefined, 1);
  const aR = [[-2.02, 5.32, -0.1], [-2.72, 2.95, 0.35], [-1.12, 3.3, 1.95]], aL = [[2.02, 5.32, -0.1], [2.78, 2.95, 0.2], [2.72, 2.02, 2.15]];
  const chin = B.hand({ fingers: [{ c: [50, 58, 26], s: 3 }, { c: [10, 12, 8], s: 3 }, { c: [5, 8, 6], s: -3 }, { c: [2, 8, 6], s: -10 }], thumb: [[0.22, 0.22, 0.06], [0.43, 0.5, 0.24], [0.42, 0.76, 0.43], [0.33, 0.97, 0.56]] });
  const cup = B.hand({ fingers: [{ c: [26, 40, 28], s: 5 }, { c: [30, 40, 28], s: 1 }, { c: [32, 42, 28], s: -2 }, { c: [36, 44, 28], s: -7 }], thumb: [[0.22, 0.22, 0.04], [0.46, 0.48, 0.18], [0.54, 0.74, 0.34], [0.5, 0.94, 0.5]] });
  const hR = B.place(chin, [-1.0, 3.42, 2.05], B.frame([0.12, 1, 0.02], [0.1, 0, 1], 1), 1.08), hL = B.place(cup, [2.72, 1.98, 2.25], B.frame([-0.12, 0.05, 1], [0, 1, -0.05], -1), 1.08); hR.f = chin; hL.f = cup;
  const armR = B.arm(...aR), armL = B.arm(...aL), T = B.torso();
  const skin = melt([[T, 0], [armR, 0.45], [armL, 0.45], [H, 0.25], [hR, 0.12], [hL, 0.12]], 0.3);
  const chest = melt([[T, 0], [H, 0.25]], 0.25);
  B.flesh(S, skin, SK, [-3.4, 1.4, -1.6], [3.4, 6.7, 2.7], [['head', [0, 7.8, 0.5], [1.12, 1.26, 0.98], 0.03, 11000], ['handR', [-0.86, 4.35, 2.2], [0.95, 1.15, 0.95], 0.036, 4600], ['handL', [2.62, 2.3, 3.2], [1.0, 1.1, 1.15], 0.036, 4200]]);
  B.paintFace(S, H, {}); const toH = (x, y) => H.to([x, y, 0]), fr = [0, 0, -1];
  // ash on forehead, chest, belly and arms; kumkum between the brows
  D.stripes(S, H, H.to([0, 0.6, 2]), 0.43, [0, 1, 0], [1, 0, 0], fr, { gap: 0.125, w: 0.04, bend: 0.045, color: ASH });
  const dot = (y, r, col, lift) => D.mark(S, H, (x, yy) => H.to([x, yy, 2]), fr, (t) => [-r * Math.sin(Math.PI * t), y + r * Math.cos(Math.PI * t)], (t) => [r * Math.sin(Math.PI * t), y + r * Math.cos(Math.PI * t)], col, { n: 14, lift }); dot(0.31, 0.062, [0.55, 0.012, 0.012], 0.016);
  D.stripes(S, T, [1.02, 4.72, 2.5], 0.52, [0.1, 1, 0], [1, -0.1, 0], fr, { gap: 0.19, w: 0.062, color: ASH }); D.stripes(S, T, [0.05, 2.75, 2.5], 0.72, [0, 1, 0], [1, 0, 0], fr, { gap: 0.2, w: 0.064, color: ASH, bend: 0.02 });
  D.bands(S, skin, aR[0], aR[1], 0.42, 0.5, [-0.5, 0, 1], { color: ASH }); D.bands(S, skin, aL[0], aL[1], 0.42, 0.5, [0.5, 0, 1], { color: ASH }); D.bands(S, skin, aL[1], aL[2], 0.45, 0.4, [0.3, 1, 0.5], { color: ASH }); D.bands(S, skin, aR[1], aR[2], 0.62, 0.35, [-0.6, 0.6, 1], { color: ASH, gap: 0.15, w: 0.048 });
  D.nails(S, skin, hL, [0, 1, 2, 3], () => V.norm([-0.1, -0.35, 1]));

  D.dhoti(S, YEL);
  const ftA = B.place(B.foot(), [-1.55, 0.42, 2.62], B.frame([-1, -0.02, 0.22], [0.05, -0.75, 0.5], -1), 1.02), ftB = B.place(B.foot(), [1.5, 1.05, 2.62], B.frame([1, 0.12, 0.12], [-0.1, 0.75, 0.62], 1), 1.0);
  S.solid('footA', 'skin', ftA, [-3.7, -0.1, 1.7], [-1.4, 1.2, 3.6], 0.045, SK, { tris: 2200 }); S.solid('footB', 'skin', ftB, [1.2, 0.4, 1.8], [3.5, 2.0, 3.6], 0.045, SK, { tris: 2200 });

  // veil: a loose shell over head, shoulders and back, open in front
  const hull = melt([[ell([0, 7.92, -0.08], [1.03, 1.16, 1.2]), 0], [limb([0, 7.3, -0.3], [0, 5.9, -0.5], 1.02, 1.15), 0.4], [limb([-1.95, 5.35, -0.42], [1.95, 5.35, -0.42], 0.66, 0.66), 0.9], [limb([-2.3, 5.1, -0.55], [-3.35, 0.4, -0.55], 0.62, 1.15), 0.8], [limb([2.3, 5.1, -0.55], [3.35, 0.4, -0.55], 0.62, 1.15), 0.8], [limb([0, 5, -0.8], [0, 0.4, -0.9], 1.3, 1.7), 0.9]], 0.5);
  const veil = (x, y, z) => { const d = hull(x, y, z); if (d > 0.6) return d; const th = Math.atan2(x, -(z - 0.6)), low = smooth(8.3, 4.2, y); return (d - 0.03 - (0.02 + 0.13 * low) * fold(th * 7 + 0.5 * wob(x * 0.7, y * 0.5, z) + y * 0.12)) * 0.86; }; veil.c = hull.c; veil.r = hull.r + 0.2;
  const ze = D.knots([[-0.5, 0.35], [0.5, 0.3], [2, -0.12], [3.5, -0.32], [5, -0.28], [5.8, -0.02], [6.5, 0.2], [7.2, 0.36], [7.8, 0.46], [8.3, 0.62], [8.7, 0.84], [9.2, 1.3]]);
  const shell = (x, y, z) => { const d = veil(x, y, z); if (d > 0.5) return d; return smax(smax(d, -(d + 0.17), 0.05), (z - ze(y)) * 0.8, 0.07); }; shell.c = veil.c; shell.r = veil.r;
  const shellCut = (x, y, z) => smax(shell(x, y, z), -y, 0.02);
  S.solid('veil', 'cloth', shellCut, [-5.0, -0.1, -2.9], [5.0, 9.4, 1.4], 0.07, RED, { tris: 10000 }); S.solids.push(shell);
  // turned-back border: seen from the front, gold with small motifs
  const edge = (t) => { const a = lerp(-1, 1, t), s = a < 0 ? -1 : 1, q = Math.abs(a); let o, d; if (q > 0.2) { const y = lerp(7.75, 0.0, (q - 0.2) / 0.8); o = [s * 7, y, 0]; d = [-s, 0, 0]; } else { const ph = (q / 0.2) * Math.PI / 2; o = [s * Math.sin(ph) * 5, 7.75 + Math.cos(ph) * 5, 0]; d = [-s * Math.sin(ph), -Math.cos(ph), 0]; } let y = q > 0.2 ? o[1] : 8.6, h = null; for (let k = 0; k < 6; k++) { h = hit(veil, [o[0], o[1], ze(y) - 0.03], d, 12); if (!h) break; y = h[1]; } return h || [0, 8.8, 0.8]; };
  const NE = 150, EP = Array.from({ length: NE + 1 }, (_, i) => edge(i / NE)); for (let k = 0; k < 4; k++) for (let i = 1; i < NE; i++) EP[i] = V.mix(EP[i], V.mix(EP[i - 1], EP[i + 1], 0.5), 0.5);
  const eAt = (t) => { const f = clamp(t) * NE, i = Math.min(NE - 1, Math.floor(f)); return V.mix(EP[i], EP[i + 1], f - i); }, cuff = (lift) => (u, v) => { const p = eAt(u), T2 = V.norm(V.sub(eAt(u + 0.01), eAt(u - 0.01))), out = V.norm(V.cross(T2, [0, 0, 1])).map((q) => -q), c = [0, 5.5, 0], o2 = V.dot(out, V.sub(p, c)) < 0 ? V.mul(out, -1) : out, W = 0.31; return V.add(p, V.add(V.mul(o2, v * W - 0.03), [0, 0, 0.05 + 0.055 * Math.sin(Math.PI * v) - 0.13 * v * v + lift])); };
  const us = Array.from({ length: 121 }, (_, i) => i / 120); for (const [a, b, m, c, l] of [[0, 0.14, 'gold', D.GOLD, 0.012], [0.14, 0.24, 'cloth', V.mul(RED, 0.8), 0], [0.24, 0.76, 'gold', D.GOLD2, 0.004], [0.76, 0.86, 'cloth', V.mul(RED, 0.8), 0], [0.86, 1, 'gold', D.GOLD, 0.012]]) S.sheet('cuff', m, cuff(l), 0, 0, c, { us, vs: [a, (a + b) / 2, b], toward: [0, 0, 1] });
  for (let i = 1; i < 88; i++) { const p = cuff(0.02)(i / 88, 0.5); S.bead('gold', p, i % 2 ? 0.05 : 0.032, i % 2 ? D.GOLD : [0.75, 0.4, 0.1], { seg: 6, rows: 4, sc: [1, 1, 0.55] }); }

  // red wrap across the lap and the pleated fall in front
  D.sash(S, RED, { tail: 0.45 });
  D.pleats(S, [[0.35, 1.9, 1.7, 0.3], [0.45, 1.98, 2.5, 0.48], [0.5, 1.62, 3.3, 0.64], [0.52, 0.8, 3.62, 0.78], [0.55, 0.3, 3.74, 0.88], [0.55, 0.2, 4.05, 0.93]], { n: 7, cloth: RED, amp: 0.1, hem: 0.85 });

  // rudraksha: a short string and a long one
  D.mala(S, chest, [[-0.72, 6.3, -0.5], [-0.8, 6.15, 0.0], [-0.74, 5.55, 1.2], [-0.42, 5.0, 1.5], [0, 4.82, 1.6], [0.42, 5.0, 1.5], [0.74, 5.55, 1.2], [0.8, 6.15, 0.0], [0.72, 6.3, -0.5]], { r: 0.09, color: RUD, big: 1.6 });
  D.mala(S, chest, [[-0.98, 6.2, -0.5], [-1.05, 6.02, 0.0], [-1.02, 5.3, 1.2], [-0.78, 4.35, 1.5], [0, 3.62, 1.6], [0.78, 4.35, 1.5], [1.02, 5.3, 1.2], [1.05, 6.02, 0.0], [0.98, 6.2, -0.5]], { r: 0.1, color: RUD, big: 1.5 });

  // palm-leaf book: a stack of leaves between two boards, tied with red cord
  const bk = [2.62, 2.44, 3.0], bR = [4, -10, 2]; const plank = (y, h, w, d, col, mat = 'stone') => { const f = box(V.add(bk, [0, y, 0]), [w, h, d], 0.035, bR); S.solid('book', mat, f, V.sub(bk, [1.5, 0.6, 1]), V.add(bk, [1.5, 0.7, 1]), 0.06, col, { tris: 220 }); };
  plank(-0.2, 0.05, 1.08, 0.36, [0.16, 0.05, 0.025]); plank(0.0, 0.16, 1.02, 0.32, [0.62, 0.43, 0.2]); plank(0.2, 0.05, 1.08, 0.36, [0.2, 0.06, 0.03]);
  const R = B.frame([0, 1, 0], [0, 0, 1], 1); for (const x of [-0.55, 0.55]) { const bf = box(bk, [1.09, 0.255, 0.37], 0.05, bR), ringPts = Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * 2 * Math.PI, d = [0, Math.sin(a), Math.cos(a)], q = Math.PI / 180 * -10, o = [bk[0] + x * Math.cos(q), bk[1], bk[2] - x * Math.sin(q)]; return V.add(hit(bf, V.add(o, V.mul(d, 2)), V.mul(d, -1)) || o, V.mul(d, 0.012)); }); S.tube('cloth', ringPts, 0.032, [0.6, 0.03, 0.03], 6); }

  // staff with its cloth
  const s0 = [-1.75, 0.0, 3.35], s1 = [-3.25, 9.35, 0.95], sd = V.sub(s1, s0); D.rod(S, s0, s1);
  const kc = V.add(s0, V.mul(sd, 0.86)), flag = melt([[ell(kc, [0.2, 0.2, 0.2]), 0], [ell(V.add(kc, [-0.52, 0.06, 0.04]), [0.52, 0.36, 0.27], [0, 0, 8]), 0.2], [ell(V.add(kc, [0.36, -0.02, 0.02]), [0.3, 0.25, 0.2], [0, 0, 8]), 0.15]], 0.15), flagF = (x, y, z) => { const d = flag(x, y, z); return d > 0.3 ? d : (d - 0.06 * fold(Math.atan2(z - kc[2], y - kc[1]) * 5 + (x - kc[0]) * 1.5 + 0.4 * wob(x * 2, y * 2, z * 2)) * smooth(0.02, 0.3, Math.abs(x - kc[0]))) * 0.75; }; flagF.c = flag.c; flagF.r = flag.r + 0.1;
  S.solid('flag', 'cloth', flagF, V.sub(kc, [1.3, 0.6, 0.5]), V.add(kc, [0.8, 0.6, 0.5]), 0.035, RED, { tris: 2200 }); S.tube('gold', Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 2 * Math.PI; return V.add(kc, [Math.cos(a) * 0.23, 0.02, Math.sin(a) * 0.23]); }), 0.03, D.GOLD, 6);
  return S.occlude();
}
