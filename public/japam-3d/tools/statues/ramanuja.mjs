// Ramanujacharya: palms joined, saffron dhoti, triple staff with its white cloth, tulasi beads, the namam on twelve places, golden vessel.
import { Statue, V, ell, limb, box, melt, lerp } from './sdf.mjs';
import * as B from './body.mjs'; import * as D from './dress.mjs';

export default function ramanuja() {
  const S = new Statue(), SK = [0.64, 0.335, 0.185], SAF = [0.86, 0.2, 0.018], SAF2 = [0.8, 0.13, 0.015];
  const hf = B.head({ cheek: 1.2, jaw: 1.08, face: 1.05, nose: 0.92, lobe: 1.5, neck: 1.02, smile: 1.15 }), H = B.place(hf, [0, 7.72, 0.12]);
  const aR = [[-2.05, 5.3, -0.1], [-2.72, 2.98, 0.55], [-0.42, 3.32, 1.95]], aL = aR.map(([x, y, z]) => [-x, y, z]);
  const pray = B.hand({ fingers: [{ c: [2, 3, 2], s: 1.5 }, { c: [1, 2, 2], s: 0 }, { c: [1, 2, 2], s: -0.5 }, { c: [2, 3, 3], s: -2 }], thumb: [[0.22, 0.22, 0.02], [0.36, 0.52, 0.05], [0.4, 0.78, 0.06], [0.37, 1.0, 0.07]] });
  const hR = B.place(pray, [-0.17, 3.52, 2.0], B.frame([0.03, 1, 0.14], [1, 0, 0], 1), 1.1), hL = B.place(pray, [0.17, 3.52, 2.0], B.frame([-0.03, 1, 0.14], [-1, 0, 0], -1), 1.1); hR.f = hL.f = pray;
  const T = B.torso({ belly: 1.05 }), armR = B.arm(...aR, { m: 1.02 }), armL = B.arm(...aL, { m: 1.02 });
  const skin = melt([[T, 0], [armR, 0.45], [armL, 0.45], [H, 0.25], [hR, 0.12], [hL, 0.02]], 0.3), chest = melt([[T, 0], [H, 0.25]], 0.25);
  B.flesh(S, skin, SK, [-3.5, 1.4, -1.6], [3.5, 6.7, 2.9], [['head', [0, 7.85, 0.1], [1.12, 1.3, 1.35], 0.032, 12500], ['hands', [0, 4.5, 2.2], [0.85, 1.2, 0.95], 0.034, 7500]]);
  B.paintFace(S, H, { iris: [0.075, 0.03, 0.016], smile: 1.15 }); D.nails(S, skin, hR, [0, 1, 2, 3], () => [-1, 0, 0.1]); D.nails(S, skin, hL, [0, 1, 2, 3], () => [1, 0, 0.1]);

  // the namam: forehead, chest, belly, arms
  const ray = [0, 0, -1]; D.namam(S, H, (x, y) => H.to([x, y + 0.27, 2]), ray, 0.56, 0.15);
  D.namam(S, T, (x, y) => [x, y + 2.6, 2.6], ray, 0.6, 0.17); for (const s of [-1, 1]) D.namam(S, T, (x, y) => [s * 1.02 + x, y + 4.42, 2.6], ray, 0.62, 0.17);
  D.namam(S, chest, (x, y) => [x, y + 6.02, 2.6], ray, 0.4, 0.12);
  for (const [s, a] of [[-1, aR], [1, aL]]) { const ax = V.norm(V.sub(a[0], a[1])), out = V.norm([s * 0.35, 0, 1]), sd = V.norm(V.cross(ax, out)); D.namam(S, skin, (x, y) => V.add(V.add(V.mix(a[1], a[0], 0.42), V.mul(ax, y)), V.add(V.mul(sd, x), V.mul(out, 1.4))), V.mul(out, -1), 0.62, 0.17); }

  D.dhoti(S, SAF, { shinL: [-2.5, 0.5, 2.15], shinR: [2.1, 0.72, 2.55], amp: 1.1, tris: 12000 }); D.sash(S, SAF2, { tail: 0 });
  D.pleats(S, [[0.0, 1.92, 1.72, 0.32], [0.0, 1.9, 2.45, 0.55], [0.0, 1.45, 3.2, 0.78], [0.0, 0.72, 3.5, 0.95], [0.0, 0.3, 3.66, 1.05], [0.0, 0.2, 4.05, 1.1]], { n: 9, cloth: SAF2, amp: 0.1, hem: 0.8 });
  // tulasi and lotus-seed beads
  D.mala(S, chest, [[-0.72, 6.3, -0.5], [-0.8, 6.15, 0], [-0.72, 5.6, 1.2], [-0.42, 5.15, 1.5], [0, 5.0, 1.6], [0.42, 5.15, 1.5], [0.72, 5.6, 1.2], [0.8, 6.15, 0], [0.72, 6.3, -0.5]], { r: 0.085, color: [0.3, 0.13, 0.05], big: 1.5 });
  D.mala(S, chest, [[-0.9, 6.22, -0.5], [-0.98, 6.05, 0], [-0.95, 5.3, 1.2], [-0.72, 4.2, 1.5], [0, 3.35, 1.6], [0.72, 4.2, 1.5], [0.95, 5.3, 1.2], [0.98, 6.05, 0], [0.9, 6.22, -0.5]], { r: 0.095, color: (i) => (i % 9 === 4 ? [0.8, 0.45, 0.1] : [0.17, 0.065, 0.03]), big: 1.4 });

  // tridanda: three rods bound as one, with a white cloth
  const s0 = [-1.95, 0, 3.45], s1 = [-3.5, 9.5, 0.75], sd = V.norm(V.sub(s1, s0)), sx = V.norm(V.cross(sd, [0, 0, 1])), sy = V.cross(sd, sx); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, o = V.add(V.mul(sx, Math.cos(a) * 0.075), V.mul(sy, Math.sin(a) * 0.075)); D.rod(S, V.add(s0, o), V.add(s1, o), 0.062, [0.42, 0.21, 0.07], 7); }
  for (const t of [0.06, 0.3, 0.55, 0.8, 0.9]) { const c = V.mix(s0, s1, t); S.tube('cloth', [-0.09, -0.05, 0, 0.05, 0.09].map((q) => [...V.add(c, V.mul(sd, q)), 0.165 - Math.abs(q) * 0.35]), 0.16, [0.8, 0.12, 0.02], 12); }
  const top = V.mix(s0, s1, 0.965); S.lathe('gold', V.mix(s0, s1, 0.995), [[0.16, -0.1], [0.19, 0], [0.12, 0.1], [0.17, 0.2], [0.1, 0.32], [0, 0.42]], D.GOLD, 14);
  const flag = (u, v) => { const q = Math.pow(u, 0.9), h = lerp(1.15, 0.78, q); return [top[0] - 0.1 - 1.5 * q, top[1] - 0.05 - v * h - 0.42 * q * q + 0.05 * Math.sin(u * 8), top[2] + 0.16 * Math.sin(u * 8.5 + v * 1.6) * q + v * 0.1]; };
  S.sheet('flag', 'cloth', flag, 26, 10, [0.93, 0.92, 0.9], { toward: [0, 0, 1] }); for (const [a, b] of [[0.0, 0.05], [0.95, 1]]) S.sheet('flagHem', 'gold', (u, v) => V.add(flag(u, v), [0, 0, 0.012]), 26, 1, D.GOLD, { vs: [a, b], us: Array.from({ length: 27 }, (_, i) => i / 26), toward: [0, 0, 1] });

  // golden vessel with lotus petals
  const vc = [3.3, 0, 3.4]; S.lathe('gold', vc, [[0, 0], [0.8, 0], [0.84, 0.07], [0.8, 0.14], [0.6, 0.22], [0.42, 0.36], [0.36, 0.5], [0.42, 0.6], [0.72, 0.72], [0.9, 0.95], [0.94, 1.15], [0.86, 1.36], [0.6, 1.52], [0.46, 1.62], [0.5, 1.72], [0.66, 1.8], [0.68, 1.86], [0.56, 1.88], [0.4, 1.98], [0.2, 2.16], [0.1, 2.24], [0.15, 2.34], [0.1, 2.46], [0, 2.6]], D.GOLD, 32);
  // ribbed bowl and lotus foot
  const rib = (prof, n, k, sharp) => { const f = D.knots(prof.map(([r, y]) => [y, r])), y0 = prof[0][1], y1 = prof[prof.length - 1][1]; S.sheet('rib', 'gold', (u, v) => { const y = lerp(y0, y1, v), a = -u * 2 * Math.PI, r = f(y) + k * Math.sin(Math.PI * v) * Math.pow(Math.abs(Math.sin(a * n / 2)), sharp); return V.add(vc, [Math.cos(a) * r, y, Math.sin(a) * r]); }, n * 6, 12, D.GOLD, { closed: true }); };
  rib([[0.48, 0.6], [0.78, 0.74], [0.93, 0.95], [0.95, 1.1]], 16, 0.075, 0.6); rib([[0.8, 0.13], [0.68, 0.24], [0.5, 0.4], [0.4, 0.5]], 16, 0.07, 0.6);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 2 * Math.PI; S.bead('gold', V.add(vc, [Math.cos(a) * 0.93, 1.22, Math.sin(a) * 0.93]), 0.05, D.GOLD, { seg: 6, rows: 4 }); }
  return S.occlude();
}
