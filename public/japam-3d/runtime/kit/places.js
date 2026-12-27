// Pieces shared by the courtyard, mandap and shrine scenes.
import * as THREE from './three.js';
import { Batch, bbox, cyl, ball, cone, torus, lathe, plane } from './batch.js';
import * as T from './temple.js';
import { OFFERINGS } from './offerings.js';
const { C } = T, v3 = (x, y, z) => new THREE.Vector3(x, y, z);

/** Paved floor with soft tonal variation. */
export function floor(b, w, d, color = '#c9a884', o = {}) {
  const g = new THREE.PlaneGeometry(w, d, 24, 24).rotateX(-Math.PI / 2), P = g.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), n = Math.sin(x * 0.7 + z * 0.4) * 0.05 + Math.sin(x * 0.23 - z * 0.31) * 0.06; c.setScalar(0.94 + n); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); b.add(g, o.mat || 'stone', color, { x: o.x || 0, y: o.y || 0, z: o.z || 0, ao: 0 });
}
/** Swagged cloth between two points. */
export function drape(b, a, c, drop, color, o = {}) {
  const n = 10, p = [], id = [], sag = o.sag ?? 0.35; for (let i = 0; i <= n; i++) { const t = i / n, s = 4 * t * (1 - t), fold = Math.sin(t * Math.PI * 6) * 0.07; const x = a.x + (c.x - a.x) * t, z = a.z + (c.z - a.z) * t + fold, y = a.y + (c.y - a.y) * t; p.push(x, y - s * sag * 0.25, z, x, y - drop * (0.55 + s * 0.45) - s * sag, z + fold * 0.6); if (i < n) { const k = i * 2; id.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); b.add(g, 'cloth', color, { ao: 0.25 });
}
/** Hanging curtain gathered to one side. */
export function curtain(b, x, y, z, w, h, color, side = 1) {
  const n = 12, m = 6, p = [], id = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = i / n, q = j / m, pinch = 1 - 0.62 * Math.exp(-Math.pow((q - 0.62) * 4, 2)); p.push(x + side * (w * 0.5 - t * w * pinch), y - q * h, z + Math.sin(t * 22) * 0.09 * (0.5 + q)); if (i < n && j < m) { const k = j * (n + 1) + i; id.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); b.add(g, 'cloth', color, { ao: 0.2 }); b.add(torus(w * 0.17, 0.05, 5, 12), 'gold', C.gold, { x: x + side * w * 0.33, y: y - h * 0.62, z, rx: Math.PI / 2 });
}
/** String of festival bulbs. */
export function bulbs(ctx, a, c, sag = 0.8, colors = [0xffb347, 0xffe08a], o = {}) {
  const n = o.n || Math.round(a.distanceTo(c) * 1.7); const ids = []; for (let i = 0; i <= n; i++) { const t = i / n; ids.push(ctx.lamps.add({ x: a.x + (c.x - a.x) * t, y: a.y + (c.y - a.y) * t - sag * 4 * t * (1 - t), z: a.z + (c.z - a.z) * t }, { size: o.size || 0.42, color: colors[i % colors.length], kind: 'bulb', gain: o.gain || 0.9 })); } return ids;
}
/** Seat, halo arch and backing for a murti or darshan panel. Returns seat height. */
export function altar(b, w, h, o = {}) {
  const y = T.peetham(b, w, { color: o.color || C.maroon, petal: o.petal }); T.prabhavali(b, w * 1.12, h + y + 0.12, -0.12);
  if (o.back !== false) b.add(bbox(w * 1.02, h * 0.98 + y, 0.08, 0.02), 'plain', o.backColor || '#5a1620', { z: -0.3 });
  return y;
}
/** Light all points as diyas. */
export const light = (ctx, pts, s = 1) => pts.forEach((g) => ctx.lamps.cluster([].concat(g), s, 5));
export { v3, Batch };

/** Falling flowers: real little meshes that land and rest in a heap. */
export class Flowers {
  constructor(ctx, { max = 36 } = {}) {
    this.ctx = ctx; this.kinds = {}; this.live = []; this.group = new THREE.Group(); this.max = max; this.k = 0;
    for (const [n, o] of Object.entries(OFFERINGS)) { const b = new Batch(); o.make(b); const k = this.kinds[n] = b.build(ctx.mats).children.map((m) => { const im = new THREE.InstancedMesh(m.geometry, m.material, max); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; if (o.tinted) for (let i = 0; i < max; i++) im.setColorAt(i, _c.set('#fff')); this.group.add(im); return im; }); k.next = 0; k.is = o; }
  }
  drop(kind, from, to, { size = 0.5, landed, tint } = {}) {
    const k = this.kinds[kind] || this.kinds['lotus-pink'], i = k.next; k.next = (i + 1) % this.max; const r = Math.random, o = k.is;
    if (o.petal) for (let n = 0; n < 2; n++) this.drop('petal', from, to, { size: size * 1.1, tint: o.petal });
    // Vertex colours are squared in the shader, so the tint goes in as a square root.
    if (tint) k.forEach((im) => { _c.set(tint); im.setColorAt(i, _c.setRGB(Math.sqrt(_c.r), Math.sqrt(_c.g), Math.sqrt(_c.b))); im.instanceColor.needsUpdate = true; });
    this.live = this.live.filter((f) => !(f.k === k && f.i === i)); k.forEach((im) => (im.count = Math.max(im.count, i + 1)));
    this.live.push({ k, i, t: -r() * 0.35, d: 1.4 + r() * 0.6 + o.flutter * 0.22, fl: o.flutter, p0: v3(from.x + (r() - 0.5) * 0.7, from.y, from.z), p1: v3(to.x + (r() - 0.5) * (to.w || 1.6), to.y + r() * 0.1 + o.lift * size, to.z + (r() - 0.5) * (to.d || 0.6)), sp: (r() - 0.5) * 6, ry: r() * 6, tx: o.lean + (r() - 0.5) * 0.5, s: size * (0.8 + r() * 0.35), landed });
  }
  update(dt) {
    const m = _m, q = _q;
    for (const f of this.live) { if (f.done) continue; f.t += this.ctx.motion ? dt : 9; const k = Math.max(0, Math.min(1, f.t / f.d)), y = f.p0.y + (f.p1.y - f.p0.y) * k * k * (0.55 + 0.45 * k); const sw = Math.sin(k * 7 + f.ry) * 0.18 * f.fl * (1 - k); m.compose(_p.set(f.p0.x + (f.p1.x - f.p0.x) * k + sw, y, f.p0.z + (f.p1.z - f.p0.z) * k), q.setFromEuler(_e.set(f.tx + (1 - k) * f.sp, f.ry + (1 - k) * f.sp, (1 - k) * f.sp * 0.4)), _s.setScalar(k <= 0 && f.t < 0 ? 0.0001 : f.s)); f.k.forEach((im) => { im.setMatrixAt(f.i, m); im.instanceMatrix.needsUpdate = true; }); if (k >= 1) { f.done = true; f.landed?.(f.p1); } }
  }
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

/** Rig-based scene boilerplate: anchors, hotspots, drag. */
export function placeScene(ctx, rig, spots, extra = {}) {
  return {
    interactive: true, ...extra,
    drag: (dx, dy) => rig.drag(dx, dy),
    hotspots: () => Object.entries(spots).map(([id, s]) => ({ id, pos: s.pos, r: s.r || 1.6, data: s.data })),
    focus: (n, sec) => rig.go(n, sec),
    anchorNames: () => [...new Set([...Object.keys(rig.anchors), ...Object.keys(spots)])],
    anchorPos: (n) => spots[n]?.pos || (rig.anchors[n] ? v3(...rig.anchors[n].look) : null),
  };
}
/** Dark, readable middle for screens that carry a board or list. */
export function shade(ctx, css) { const d = document.createElement('div'); d.className = 'j3d-shade'; d.style.cssText = `position:absolute;inset:0;pointer-events:none;z-index:1;background:${css}`; ctx.renderer.domElement.after(d); return { el: d, dispose: () => d.remove() }; }
