// Yagna shala shared by Marathons and Maha Yagnas. The event list sits in front, so the middle stays quiet.
import * as THREE from '../../runtime/kit/three.js';
import * as T from '../../runtime/kit/temple.js';
import * as N from '../../runtime/kit/nature.js';
import { Batch, bbox, cyl, ball, lathe } from '../../runtime/kit/batch.js';
import { floor, light, placeScene, bulbs, shade, v3 } from '../../runtime/kit/places.js';
import { Crowd, handsOf } from '../../runtime/kit/people.js';
import { createFire } from '../../runtime/kit/fire.js';
import { canvasTex } from '../../runtime/kit/materials.js';
import { createManners } from '../../runtime/kit/gather.js';
import { createDistance } from '../../runtime/kit/distance.js';
import { STYLES } from '../../runtime/kit/sacred.js';
import { Rig } from '../../runtime/rig.js';
const { C } = T;

export default async function create(ctx) {
  const { scene, opts, q } = ctx, b = new Batch(), r = N.rng(9), F = [], yagna = opts.variant !== 'marathon';
  ctx.atmo.set(opts.time || 'dusk'); floor(b, 44, 50, '#c49a74', { z: -6 }); floor(b, 240, 200, '#6d5040', { y: -0.12, z: -60, mat: 'ground' });
  // main kunda: three brick courses round a real pit, with the wood laid crosswise in it
  const PIT = 0.86; for (let k = 0; k < 3; k++) { const o = [1.95, 1.52, 1.2][k], w = o - PIT, m = (o + PIT) / 2, c = ['#8f3a24', '#e8d2ae', '#a8442a'][k]; for (const e of [-1, 1]) { b.add(bbox(o * 2, 0.17, w, 0.03), 'stone', c, { y: k * 0.17, z: e * m }); b.add(bbox(w, 0.17, PIT * 2, 0.03), 'stone', c, { x: e * m, y: k * 0.17 }); } }
  b.add(bbox(PIT * 2, 0.08, PIT * 2, 0.01), 'plain', '#1c0c0a', { y: 0.02 }); for (let i = 0; i < 40; i++) { const a = i * 2.4, d = 0.72 * Math.sqrt(i / 40); b.add(ball(0.09, 5, 4), i % 3 ? 'plain' : 'glow', i % 3 ? ['#2a1510', '#4a2018'][i % 2] : ['#ff5a1a', '#ff8a2a'][i % 2], { x: Math.cos(a) * d, y: 0.1, z: Math.sin(a) * d, sy: 0.6, ao: 0 }); }
  for (let k = 0; k < 4; k++) for (let i = 0; i < 3; i++) { const o = (i - 1) * (0.42 - k * 0.05), l = 1.36 - k * 0.12, t = (r() - 0.5) * 0.12; b.add(cyl(0.062, 0.074, l, 8), 'plain', ['#5b3820', '#4a2c1a', '#6a4226'][(i + k) % 3], k % 2 ? { x: o, y: 0.2 + k * 0.125, z: -l / 2, rx: Math.PI / 2, ry: t } : { x: l / 2, y: 0.2 + k * 0.125, z: o, rz: Math.PI / 2, ry: t }); }
  T.garland(b, v3(-1.2, 0.5, 1.22), v3(0, 0.5, 1.22), 0.16, { s: 0.07 }); T.garland(b, v3(0, 0.5, 1.22), v3(1.2, 0.5, 1.22), 0.16, { s: 0.07 });
  // those who pour sit on low wooden seats on three sides; the fourth stays open. Between them, at the corners, stand the brass pots of ghee
  const SEAT = 2.72, OFF = 0.5, SEATS = [[-SEAT, -OFF, 1, 1, 0], [-OFF, -SEAT, 0, -1, 0.5], [SEAT, -OFF, -1, -1, 0.25], [OFF, -SEAT, 0, 1, 0.75], [-SEAT, OFF, 1, -1, 0.4], [SEAT, OFF, -1, 1, 0.9]], POT = 2.18;
  for (const [x, z, sx] of SEATS) { b.add(bbox(sx ? 0.9 : 0.84, 0.17, sx ? 0.84 : 0.9, 0.03), 'plain', C.wood, { x: x * 1.02, z: z * (sx ? 1 : 1.02) }); b.add(bbox(sx ? 0.8 : 0.74, 0.04, sx ? 0.74 : 0.8, 0.02), 'cloth', '#c8322a', { x: x * 1.02, y: 0.17, z: z * (sx ? 1 : 1.02), ao: 0 }); }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.add(cyl(0.2, 0.24, 0.16, 12), 'plain', C.maroon, { x: x * POT, z: z * POT }); b.add(lathe([[0, 0], [0.12, 0.01], [0.22, 0.12], [0.21, 0.24], [0.15, 0.3], [0.19, 0.35], [0.165, 0.35], [0.13, 0.29], [0, 0.285]], 16), 'gold', C.brass, { x: x * POT, y: 0.16, z: z * POT }); b.add(cyl(0.135, 0.135, 0.012, 14), 'plain', '#f2c14a', { x: x * POT, y: 0.445, z: z * POT, ao: 0 }); }
  // shala: eight pillars and a tiered open roof
  for (const x of [-1, 1]) for (const z of [-1, -0.33, 0.33, 1]) T.pillar(b, x * 5, z * 5.4, 5, { r: 0.24, color: '#d8ad84' });
  for (const s of [-1, 1]) { b.add(bbox(0.6, 0.36, 12, 0.05), 'stone', '#e0bd96', { x: s * 5, y: 5 }); b.add(bbox(11, 0.36, 0.6, 0.05), 'stone', '#e0bd96', { y: 5, z: s * 5.4 }); }
  for (let i = 0; i < 3; i++) { const k = 1 - i * 0.3; b.add(new THREE.CylinderGeometry(0.7 * k, 1 * k, 1.1, 4, 1, true).rotateY(Math.PI / 4), 'cloth', i % 2 ? '#e8b070' : '#a83a2a', { y: 6.0 + i * 1.05, sx: 8.8, sz: 9.2, ao: 0.2 }); } T.kalasam(b, 0, 8.5, 0, 1.15);
  for (let i = 0; i < 5; i++) T.garland(b, v3(-5 + i * 2, 4.95, 5.7), v3(-3 + i * 2, 4.95, 5.7), 0.5, { s: 0.13 });
  // kalashas with coconut and mango leaves
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.95, z = -4.35; b.add(ball(0.26, 10, 7), 'gold', C.gold, { x, y: 0.62, z }); b.add(cyl(0.13, 0.17, 0.2, 9), 'gold', C.brass, { x, y: 0.8, z }); for (let k = 0; k < 5; k++) b.add(T.petal(0.3, 0.6, 0.2), 'leaf', C.leaf, { x, y: 0.98, z, ry: k * 1.257, rx: -0.75, s: 0.42 }); b.add(ball(0.13, 7, 5), 'plain', '#8a5a2a', { x, y: 1.12, z }); } b.add(bbox(9, 0.4, 1, 0.05), 'plain', C.maroon, { z: -4.35 });
  for (const s of [-1, 1]) { b.at(s * 6.6, 0, 5, () => F.push(T.deepastambha(b, 4.6))); N.banana(b, s * 7.4, 0, 1.6, r, 1.7); T.dhwaja(b, s * 8.4, 0, -2, 7, s > 0 ? C.saffron : C.maroon); b.at(s * 13, 0, -15, s * -0.4, 1, () => T.mandapa(b, { w: 8, d: 5, h: 3.4, nx: 4 })); for (let i = 0; i < 4; i++) N.palm(b, s * (16 + r() * 5), 0, 4 - i * 9, r, 2); }
  b.at(0, 0, -26, () => T.gopuram(b, { w: 12, d: 6.4, base: 5, tiers: 7, lamps: (F.t = []) })); for (let i = 0; i < 6; i++) N.mountain(b, (i - 2.5) * 30, -4, -92, 26, 16 + r() * 10, r, { base: '#5f4468', snow: 2 });
  if (!yagna) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) T.dhwaja(b, s * 3.2, 0, 14 - i * 2.4, 3.4, i % 2 ? C.saffron : C.yellow);
  scene.add(b.build(ctx.mats)); light(ctx, F.filter(Boolean)); F.t.forEach((p) => ctx.lamps.add(p, { size: 0.7, color: 0xffb347, kind: 'bulb' })); for (const s of [-1, 1]) bulbs(ctx, v3(s * 8.4, 6.2, -2), v3(0, 9, -1), 0.8);
  const fire = createFire(ctx, { w: 1.9, h: 2.5 }); fire.group.position.set(0, 0.34, 0); scene.add(fire.group); const glow = ctx.lamps.add(v3(0, 1.3, 0), { size: 7, color: 0xff8a30, gain: 0.42 }), bed = ctx.lamps.add(v3(0, 0.6, 0), { size: 3, color: 0xff6a20, gain: 0.5 });
  const pl = new THREE.PointLight('#ff9a4a', 85, 20, 1.5); pl.position.set(0, 2.8, 0); scene.add(pl);
  const rg = new THREE.Mesh(new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, (g, W) => T.drawRangoli(g, W, 1)), transparent: true, depthWrite: false })); rg.position.set(0, 0.03, 8.6); scene.add(rg);
  // the country around: groves, villages and temple towers under the hills
  const spots = [], rs = N.rng(31); for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 1.5 - Math.PI * 0.25, d = 34 + (i % 4) * 11 + rs() * 8, x = Math.cos(a) * d, z = -Math.sin(a) * d - 6; if (Math.abs(x) > 21) spots.push([x, -0.05, z]); }
  ctx.extendMats(); const land = createDistance(ctx, { id: 103, biome: 'dravida', style: 'tamil', tree: 'mango' }, { spots, S: STYLES.tamil, kit: { trees: ['coconut', 'neem'] } }); scene.add(land.mesh);
  const crowd = new Crowd(ctx, { man: 14, woman: 12 }), manners = createManners(); scene.add(crowd.group);
  for (let i = 0; i < Math.round(14 * q.crowd); i++) { const s = i % 2 ? 1 : -1, z = -5.2 + (i >> 1) * 1.45; const p = crowd.add(i % 3 ? 'woman' : 'man', { x: s * (6.3 + (i >> 1) % 2 * 0.75), z, ry: Math.atan2(-s * 6.6, -z), mode: 'namaste' }); manners.add(p, i % 4 === 1 ? [['offer', 7], ['namaste', 9 + i], ['idle', 3]] : [['namaste', 11 + i], ['idle', 4]]); }
  /* ghee for the fire: each fills the long wooden spoon at the pot, swings it over the pit, tips it, and comes back */
  const LONG = 1.52, sb = new Batch(); sb.add(cyl(0.019, 0.024, LONG + 0.2, 8), 'plain', '#8a5228', { z: -0.3, rx: Math.PI / 2 }); sb.add(lathe([[0, -0.05], [0.05, -0.045], [0.088, -0.012], [0.098, 0.022], [0.084, 0.022], [0.05, -0.016], [0, -0.024]], 16), 'plain', '#9a5f30', { z: LONG, sz: 1.35 }); sb.add(cyl(0.017, 0.03, 0.12, 7), 'plain', '#9a5f30', { y: 0.004, z: LONG + 0.1, rx: Math.PI / 2 }); for (const z of [LONG - 0.18, 0.35]) sb.add(cyl(0.028, 0.028, 0.03, 8), 'gold', C.brass, { z, rx: Math.PI / 2 }); sb.add(ball(0.034, 8, 6), 'plain', '#8a5228', { z: -0.32 });
  const spoons = sb.build(ctx.mats).children.map((m) => { const im = new THREE.InstancedMesh(m.geometry, m.material, SEATS.length); im.frustumCulled = false; im.castShadow = !!q.shadow; scene.add(im); return im; });
  const gheeMat = new THREE.MeshBasicMaterial({ color: '#ffc64a', transparent: true, opacity: 0.92 }), stream = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.011, 0.019, 1, 6).translate(0, -0.5, 0), gheeMat, SEATS.length), pool = new THREE.InstancedMesh(new THREE.CircleGeometry(0.078, 14).rotateX(-Math.PI / 2), gheeMat, SEATS.length); for (const m of [stream, pool]) { m.frustumCulled = false; scene.add(m); }
  const FACE = 0.52, pourers = SEATS.map(([x, z, sx, turn, off], i) => { const inward = sx ? sx * Math.PI / 2 : 0; return { p: crowd.add('man', { x, y: 0.2, z, s: 1, ry: inward + turn * FACE, mode: 'pour', a: i % 2 ? '#f4ead2' : '#fbf6e8', b: i % 2 ? C.saffron : '#d8452a' }), turn, off, aim: v3(x * 0.1, 0.8, z * 0.1), pot: v3(Math.sign(x) * POT, 0.45, Math.sign(z) * POT) }; });
  const hand = v3(0, 0, 0), m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), e3 = new THREE.Euler(0, 0, 0, 'YXZ'), at = v3(0, 0, 0), one = v3(1, 1, 1), tip = v3(0, 0, 0), key = (u, list) => { let k = 0; while (k < list.length - 2 && u > list[k + 1][0]) k++; const [a, p0] = list[k], [c, p1] = list[k + 1], w = THREE.MathUtils.smoothstep(u, a, c); return p0 + (p1 - p0) * w; }, near = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function pour(t) {
    pourers.forEach((o, i) => {
      const u = (((t / 10.5 + o.off) % 1) + 1) % 1, p = o.p, over = key(u, [[0, 0], [0.18, 0], [0.42, 1], [0.76, 1], [0.97, 0], [1, 0]]), roll = key(u, [[0, 0], [0.5, 0], [0.62, 1.5], [0.7, 1.75], [0.77, 0], [1, 0]]), high = key(u, [[0, 0.43], [0.06, 0.43], [0.17, 0.86], [0.4, 0.98], [0.5, 0.98], [0.64, 0.92], [0.78, 1.0], [0.9, 0.86], [1, 0.43]]);
      const to = near(Math.atan2(o.aim.x - p.x, o.aim.z - p.z) - p.ry), from = near(Math.atan2(o.pot.x - p.x, o.pot.z - p.z) - p.ry); p.twist = from + (to - from) * over; p.lean = 0.05 + 0.27 * over; p.reach = over; crowd.put(p); handsOf(p, hand);
      const len = LONG * p.s, pitch = -Math.asin(THREE.MathUtils.clamp((high - hand.y) / len, -0.9, 0.9)), yaw = p.ry + p.twist; qt.setFromEuler(e3.set(pitch, yaw, roll * o.turn)); m4.compose(hand, qt, one); for (const m of spoons) m.setMatrixAt(i, m4);
      const flow = u > 0.55 && u < 0.745 ? THREE.MathUtils.smoothstep(u, 0.55, 0.6) * (1 - THREE.MathUtils.smoothstep(u, 0.7, 0.745)) : 0, full = u < 0.05 ? 0 : 1 - THREE.MathUtils.smoothstep(u, 0.55, 0.73), c = Math.cos(pitch) * len; tip.set(hand.x + Math.sin(yaw) * c, high, hand.z + Math.cos(yaw) * c); o.tip = tip.clone();
      const side = roll * 0.055 * o.turn; m4.compose(at.set(tip.x - Math.cos(yaw) * side, high - 0.01, tip.z + Math.sin(yaw) * side), qt.identity(), one); m4.scale(at.set(flow, Math.max(0.001, high - 0.5), flow)); stream.setMatrixAt(i, m4); qt.setFromEuler(e3.set(pitch, yaw, roll * o.turn)); m4.compose(tip, qt, at.setScalar(u > 0.05 && u < 0.6 ? full : 0.0001)); pool.setMatrixAt(i, m4);
      if (flow > 0.5) { fire.feed(0.75); if (ctx.motion && Math.random() < 0.12) ctx.bursts.emit(v3(tip.x * 0.8, 0.9, tip.z * 0.8), { count: 1, up: 2.4, spread: 0.4, grav: -0.5, drag: 0.6, life: 1.7, kind: 1, size: 0.07, colors: [0xffd27a, 0xff8a2a] }); }
    }); for (const m of [...spoons, stream, pool]) m.instanceMatrix.needsUpdate = true;
  }
  pour(6.2);
  const veil = shade(ctx, 'radial-gradient(95% 60% at 50% 62%, rgba(24,9,14,.55), rgba(24,9,14,.4) 55%, rgba(24,9,14,0) 100%)');
  const rig = new Rig(ctx, { 'yagna.home': { pos: [0, 3.9, 14.6], look: [0, 2.9, 0] }, 'yagna.kunda': { pos: [2.2, 3.4, 8.6], look: [0, 1.7, 0] }, 'yagna.marathons': { pos: [-6, 4, 13], look: [4, 3.2, -6] } }, opts.anchor || 'yagna.home'); let e = 0;
  return placeScene(ctx, rig, { 'yagna.kunda': { pos: v3(0, 1.6, 0) } }, {
    interactive: false, update(dt, t) {
      rig.update(dt, t); manners.update(crowd, ctx.motion ? dt : 0, t); if (ctx.motion) { pour(t); e += dt; if (e > 0.16) { e = 0; ctx.bursts.emit(v3((Math.random() - 0.5) * 0.6, 1.1, (Math.random() - 0.5) * 0.6), { count: 1, up: 2.6, spread: 0.45, grav: -0.5, drag: 0.6, life: 2.2, kind: 1, size: 0.055, colors: [0xffb04a, 0xff7a2a] }); } }
      fire.update(dt); const k = 1 + fire.heat * 0.3, f = (Math.sin(t * 9) * 0.05 + Math.sin(t * 15.3) * 0.04 + Math.sin(t * 4.1) * 0.04) * ctx.motion; pl.intensity = 78 * (k + f); ctx.lamps.set(glow, { gain: 0.42 * (k + f) }); ctx.lamps.set(bed, { gain: 0.5 * (k - f) });
    },
    api: { /** Not needed any more: the people at the fire pour ghee by themselves. Kept so that an older page that still calls it does not fail. */ ahuti() {} }, pourers,
    dispose() { land.dispose(); crowd.dispose(); veil.dispose(); fire.dispose(); gheeMat.dispose(); for (const m of [...spoons, stream, pool]) { m.geometry.dispose(); m.dispose(); } },
  });
}
