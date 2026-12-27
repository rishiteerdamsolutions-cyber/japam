// Umbrellas for people on the road in the rain. The hand that holds one is found with the same bones as in people.js, so the handle is always inside the closed hand.
// Two who walk together share one. No drop falls through: weather.js is told where every open umbrella is.
import * as THREE from './three.js';
import { palm } from './hands.js';

/** Shoulder, elbow, forearm inward, away from the body, of the arm that holds an umbrella. The shader of people.js uses the same numbers. */
export const HOLD = [-0.3, -1.6, 0.03, 0.12];
export const COVERS = 14;
const CLOTHS = ['#1d1c22', '#26304f', '#1f1e24', '#5b1a2c', '#23222a', '#1f4a3c', '#2a2a30', '#7a2a1c'], PANELS = 8, TAU = Math.PI * 2, sm = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bow = THREE.MathUtils.smoothstep;

/** Eight panels between eight ribs, the hem drawn in between them, one metre from the middle to the tip of a rib; the top is at y = 0. */
function canopy(fine) {
  const U = fine ? 5 : 3, R = fine ? 6 : 4, P = [], C = [], I = [], drop = (r) => -0.32 * Math.pow(r, 1.9), n = PANELS * U;
  for (let j = 0; j <= R; j++) for (let i = 0; i <= n; i++) { const v = (i % U) / U, s = Math.sin(Math.PI * v), r = (j / R) * (1 - 0.085 * s), a = (i / n) * TAU; P.push(Math.cos(a) * r, drop(j / R) + 0.035 * s * (j / R) * (j / R) - 0.012 * s * (j / R), Math.sin(a) * r); const k = v === 0 ? 0.72 : j === R ? 0.8 : 1; C.push(k, k, k); }
  for (let j = 0; j < R; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Thin rods between points, all in one geometry. rods: [[from, to, radius, colour], ...] */
function rods(list, seg = 5) {
  const P = [], N = [], C = [], I = [], d = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), c = new THREE.Color();
  for (const [a, b, r, col, r2 = r] of list) { const n0 = P.length / 3; d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); u.set(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(); w.crossVectors(d, u); c.set(col); for (let i = 0; i <= seg; i++) for (const [q, e] of [[a, r], [b, r2]]) { const t = (i / seg) * TAU, x = u.x * Math.cos(t) + w.x * Math.sin(t), y = u.y * Math.cos(t) + w.y * Math.sin(t), z = u.z * Math.cos(t) + w.z * Math.sin(t); P.push(q[0] + x * e, q[1] + y * e, q[2] + z * e); N.push(x, y, z); C.push(c.r, c.g, c.b); } for (let i = 0; i < seg; i++) { const k = n0 + i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}

export function createUmbrellas(ctx, max = COVERS) {
  const fine = ctx.q.name !== 'low', group = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); group.name = 'umbrellas';
  const steel = '#b9bcc2', wood = '#6b3f22', ribs = []; for (let i = 0; i < PANELS; i++) { const a = (i / PANELS) * TAU, at = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r], f = (r) => -0.32 * Math.pow(r, 1.9) - 0.012; for (let k = 0; k < 3; k++) ribs.push([at(k / 3 + 0.01, f(k / 3)), at((k + 1) / 3, f((k + 1) / 3)), 0.005, steel]); ribs.push([at(0.02, -0.42), at(0.5, f(0.5)), 0.0045, steel]); }
  // the stick is one unit long from the hand to the top; the crook of the handle hangs below the hand
  const stick = rods([[[0, 0, 0], [0, 1, 0], 0.0085, steel]], 7), hook = []; { const Y = -0.09, r = 0.04; hook.push([[0, 0.07, 0], [0, Y, 0], 0.0135, wood]); for (let k = 0; k < 6; k++) { const p = (q) => { const a = (q / 6) * Math.PI * 1.08; return [0, Y - Math.sin(a) * r, r - Math.cos(a) * r]; }; hook.push([p(k), p(k + 1), 0.0135, wood]); } hook.push([[0, 0, 0], [0, 0, 0], 0.0135, wood]); }
  const tip = rods([[[0, -0.03, 0], [0, 0.075, 0], 0.011, steel, 0.004]], 6);
  const make = (g, name) => { const m = new THREE.InstancedMesh(g, mat, max); m.count = 0; m.frustumCulled = false; m.name = 'umbrella:' + name; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(m); return m; };
  const cloth = make(canopy(fine), 'cloth'), frame = fine ? make(rods(ribs, 3), 'ribs') : null, rod = make(stick, 'stick'), grip = make(rods(hook, 7), 'handle'), top = make(tip, 'tip'), all = [cloth, frame, rod, grip, top].filter(Boolean); cloth.setColorAt(0, new THREE.Color('#fff'));
  const H = [0, 0, 0], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color(), cover = Array.from({ length: COVERS }, () => new THREE.Vector4(0, -99, 0, 0)); let n = 0;
  /** The inside of the hand of somebody in mode walk or lead who holds an umbrella: what `pose` in people.js does with it, step by step. */
  function hand(p, sd, out) {
    palm(sd, HOLD, {}, H); let [x, y, z] = H; const A = p.im.geometry.attributes, W = Math.min(1, (A.iFoot.getW(p.i) % 1) * 1.002), own = A.iAnim.getY(p.i) * TAU, drop = A.iFoot.getZ(p.i), c0 = Math.cos(own);
    const tw = W * c0 * THREE.MathUtils.lerp(0.09 * bow(y, 0.55, 0.9), -0.1, bow(y, 0.92, 1.28)) * (1 - bow(y, 1.36, 1.42)); let c = Math.cos(tw), s = Math.sin(tw), t = x * c - z * s; z = x * s + z * c; x = t;
    x += W * 0.02 * Math.cos(own - 1.95) * bow(y, 0.05, 0.88); const le = 0.035 * W * bow(y, 0.85, 1); c = Math.cos(le); s = Math.sin(le); t = (y - 0.9) * c - z * s; z = (y - 0.9) * s + z * c; y = t + 0.9 - drop; if (p.mode === 'walk') y += (p.slope || 0) * z * 0.138;
    if (p.s >= 0.8) y += 0.09 * Math.max(0, Math.min(y, 1.6 + (y - 1.6) * 0.4) - 0.88); const k = p.s * p.girth, C = Math.cos(p.ry), S = Math.sin(p.ry); return out.set(p.x + (x * C + z * S) * k, p.y + y * p.s, p.z + (-x * S + z * C) * k);
  }
  return {
    group, cover, hand,
    begin() { n = 0; for (const c of cover) c.set(0, -99, 0, 0); },
    /** p holds an umbrella in the hand sd (1 left, -1 right). open: 0 shut to 1 open. mate: who shares it, { x, z, s: how tall, share: how far towards them the middle is }. r: half its width. look: which cloth. */
    hold(p, sd, open, { mate = null, r = 0.58, look = 0 } = {}) {
      if (n >= max || p.hidden || !p.im || open <= 0.001 || (p.x - ctx.camera.position.x) ** 2 + (p.z - ctx.camera.position.z) ** 2 > 3700) return; hand(p, sd, a); const C = Math.cos(p.ry), S = Math.sin(p.ry), size = p.s, grown = sm(open, 0, 0.35), wide = 0.09 + 0.91 * sm(open, 0.3, 1);
      // the middle of the cloth is over the head of the one who carries it, or between the two
      let tx = p.x + (sd * 0.1 * C + 0.1 * S) * size, tz = p.z + (-sd * 0.1 * S + 0.1 * C) * size; if (mate) { tx = p.x + (mate.x - p.x) * mate.share + 0.06 * S; tz = p.z + (mate.z - p.z) * mate.share + 0.06 * C; } const high = p.y + 2.14 * Math.max(size, mate?.s || 0) - a.y; d.set(tx - a.x, 0, tz - a.z); const far = d.length(), most = 0.36 * high; if (far > most) d.multiplyScalar(most / far); d.y = high; const L = d.length() * (0.35 + 0.65 * grown); d.normalize();
      q.setFromUnitVectors(up, d); q.multiply(turn.setFromAxisAngle(up, p.ry + look)); b.copy(a).addScaledVector(d, L); const R = r * wide;
      m4.compose(a, q, s3.set(1, L, 1)); rod.setMatrixAt(n, m4); m4.compose(a, q, s3.set(1, 1, 1)); grip.setMatrixAt(n, m4); m4.compose(b, q, s3); top.setMatrixAt(n, m4); m4.compose(b, q, s3.set(R, r * (1 + 0.7 * (1 - wide)), R)); cloth.setMatrixAt(n, m4); frame?.setMatrixAt(n, m4); cloth.setColorAt(n, col.set(CLOTHS[look % CLOTHS.length])); if (n < COVERS) cover[n].set(b.x, b.y - 0.1, b.z, R * 0.97); n++;
    },
    end() { for (const m of all) { m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true; } if (n) cloth.instanceColor.needsUpdate = true; },
    dispose() { for (const m of all) { m.geometry.dispose(); m.dispose(); } mat.dispose(); group.removeFromParent(); },
  };
}
