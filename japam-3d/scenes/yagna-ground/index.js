// Yagna shala shared by Marathons and Maha Yagnas. The event list sits in front, so the middle stays quiet.
import * as THREE from '../../runtime/kit/three.js';
import * as T from '../../runtime/kit/temple.js';
import * as N from '../../runtime/kit/nature.js';
import { Batch, bbox, cyl, ball } from '../../runtime/kit/batch.js';
import { floor, light, placeScene, bulbs, shade, v3 } from '../../runtime/kit/places.js';
import { Crowd } from '../../runtime/kit/people.js';
import { canvasTex } from '../../runtime/kit/materials.js';
import { Rig } from '../../runtime/rig.js';
const { C } = T;

export default async function create(ctx) {
  const { scene, opts, q } = ctx, b = new Batch(), r = N.rng(9), F = [], yagna = opts.variant !== 'marathon';
  ctx.atmo.set(opts.time || 'dusk'); floor(b, 44, 50, '#c49a74', { z: -6 }); floor(b, 240, 200, '#6d5040', { y: -0.12, z: -60, mat: 'ground' });
  // main kunda, three stepped brick courses
  for (let i = 0; i < 3; i++) b.add(bbox(4.2 - i * 0.62, 0.32, 4.2 - i * 0.62, 0.05), 'stone', ['#8f3a24', '#e8d2ae', '#a8442a'][i], { y: i * 0.32 }); b.add(bbox(2.1, 0.06, 2.1, 0.01), 'plain', '#1c0c0a', { y: 0.95 });
  for (let i = 0; i < 6; i++) b.add(cyl(0.1, 0.1, 1.7, 7), 'plain', '#5b3820', { x: (i % 2 ? 0 : 0.5) - 0.25, y: 1.02 + (i >> 1) * 0.18, z: (i % 2 ? 0.5 : 0) - 0.25, rx: i % 2 ? 0 : Math.PI / 2, rz: i % 2 ? Math.PI / 2 : 0 });
  // shala: eight pillars and a tiered open roof
  for (const x of [-1, 1]) for (const z of [-1, -0.33, 0.33, 1]) T.pillar(b, x * 5, z * 5.4, 5, { r: 0.24, color: '#d8ad84' });
  for (const s of [-1, 1]) { b.add(bbox(0.6, 0.36, 12, 0.05), 'stone', '#e0bd96', { x: s * 5, y: 5 }); b.add(bbox(11, 0.36, 0.6, 0.05), 'stone', '#e0bd96', { y: 5, z: s * 5.4 }); }
  for (let i = 0; i < 3; i++) { const k = 1 - i * 0.3; b.add(new THREE.CylinderGeometry(0.7 * k, 1 * k, 1.1, 4, 1, true).rotateY(Math.PI / 4), 'cloth', i % 2 ? '#e8b070' : '#a83a2a', { y: 6.0 + i * 1.05, sx: 8.8, sz: 9.2, ao: 0.2 }); } T.kalasam(b, 0, 8.5, 0, 1.15);
  for (let i = 0; i < 5; i++) T.garland(b, v3(-5 + i * 2, 4.95, 5.7), v3(-3 + i * 2, 4.95, 5.7), 0.5, { s: 0.13 });
  // kalashas with coconut and mango leaves
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.95, z = -3.6; b.add(ball(0.26, 10, 7), 'gold', C.gold, { x, y: 0.62, z }); b.add(cyl(0.13, 0.17, 0.2, 9), 'gold', C.brass, { x, y: 0.8, z }); for (let k = 0; k < 5; k++) b.add(T.petal(0.3, 0.6, 0.2), 'leaf', C.leaf, { x, y: 0.98, z, ry: k * 1.257, rx: -0.75, s: 0.42 }); b.add(ball(0.13, 7, 5), 'plain', '#8a5a2a', { x, y: 1.12, z }); } b.add(bbox(9, 0.4, 1, 0.05), 'plain', C.maroon, { z: -3.6 });
  for (const s of [-1, 1]) { b.at(s * 6.6, 0, 5, () => F.push(T.deepastambha(b, 4.6))); N.banana(b, s * 4.4, 0, 6, r, 1.8); T.dhwaja(b, s * 8.4, 0, -2, 7, s > 0 ? C.saffron : C.maroon); b.at(s * 13, 0, -15, s * -0.4, 1, () => T.mandapa(b, { w: 8, d: 5, h: 3.4, nx: 4 })); for (let i = 0; i < 4; i++) N.palm(b, s * (16 + r() * 5), 0, 4 - i * 9, r, 2); }
  b.at(0, 0, -26, () => T.gopuram(b, { w: 12, d: 6.4, base: 5, tiers: 7, lamps: (F.t = []) })); for (let i = 0; i < 6; i++) N.mountain(b, (i - 2.5) * 30, -4, -92, 26, 16 + r() * 10, r, { base: '#5f4468', snow: 2 });
  if (!yagna) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) T.dhwaja(b, s * 3.2, 0, 14 - i * 2.4, 3.4, i % 2 ? C.saffron : C.yellow);
  scene.add(b.build(ctx.mats)); light(ctx, F.filter(Boolean)); F.t.forEach((p) => ctx.lamps.add(p, { size: 0.7, color: 0xffb347, kind: 'bulb' })); for (const s of [-1, 1]) bulbs(ctx, v3(s * 8.4, 6.2, -2), v3(0, 9, -1), 0.8);
  const fl = []; for (let i = 0; i < 14; i++) { const a = r() * 6.3, d = r() * 0.75; fl.push({ i: ctx.lamps.add(v3(Math.cos(a) * d, 1.35 + r() * 0.5, Math.sin(a) * d), { size: 2.0, kind: 'flame', color: i % 3 ? 0xff7a1c : 0xffa030, gain: 1.35 }), x: Math.cos(a) * d, z: Math.sin(a) * d, o: r() * 6 }); } ctx.lamps.add(v3(0, 1.9, 0), { size: 9, color: 0xff8a30, gain: 0.7 });
  const pl = new THREE.PointLight('#ff9a4a', 85, 20, 1.5); pl.position.set(0, 2.8, 0); scene.add(pl);
  const rg = new THREE.Mesh(new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, (g, W) => T.drawRangoli(g, W, 1)), transparent: true, depthWrite: false })); rg.position.set(0, 0.03, 8.6); scene.add(rg);
  const crowd = new Crowd(ctx, { man: 10, woman: 12 }); scene.add(crowd.group); for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, z = -1.5 + (i >> 1) * 1.5; crowd.add('man', { x: s * 2.9, z, ry: -s * Math.PI / 2, mode: 'seated', a: '#f4ead2', b: C.saffron }); } for (let i = 0; i < Math.round(14 * q.crowd); i++) { const s = i % 2 ? 1 : -1; crowd.add(i % 3 ? 'woman' : 'man', { x: s * (6.2 + r() * 1.6), z: -5 + (i >> 1) * 1.4, ry: -s * 1.4, mode: 'namaste' }); }
  const veil = shade(ctx, 'radial-gradient(95% 60% at 50% 62%, rgba(24,9,14,.55), rgba(24,9,14,.4) 55%, rgba(24,9,14,0) 100%)');
  const rig = new Rig(ctx, { 'yagna.home': { pos: [0, 4.4, 17.5], look: [0, 3.5, 0] }, 'yagna.kunda': { pos: [2.2, 3.4, 8.6], look: [0, 1.7, 0] }, 'yagna.marathons': { pos: [-6, 4, 13], look: [4, 3.2, -6] } }, opts.anchor || 'yagna.home'); let e = 0;
  return placeScene(ctx, rig, { 'yagna.kunda': { pos: v3(0, 1.6, 0) } }, {
    interactive: false, update(dt, t) { rig.update(dt, t); if (ctx.motion) { for (const f of fl) ctx.lamps.set(f.i, { x: f.x, y: 1.35 + ((t * 0.9 + f.o) % 1.1) * 0.7, z: f.z, size: 2.3 - ((t * 0.9 + f.o) % 1.1) * 1.1 }); e += dt; if (e > 0.12) { e = 0; ctx.bursts.emit(v3(0, 2, 0), { count: 1, up: 2.6, spread: 0.5, grav: -0.5, drag: 0.6, life: 2.2, kind: 1, size: 0.09, colors: [0xffb04a, 0xff7a2a] }); } } pl.intensity = 85 + (Math.sin(t * 9) * 6 + Math.sin(t * 15.3) * 5) * ctx.motion; },
    api: { /** Offer an ahuti: the flames rise. */ ahuti() { ctx.bursts.emit(v3(0, 1.8, 0), { count: 40, up: 4, spread: 1, grav: -0.4, drag: 0.9, life: 1.8, kind: 1, size: 0.16, colors: [0xffc04a, 0xff7a2a] }); } }, dispose() { crowd.dispose(); veil.dispose(); },
  });
}
