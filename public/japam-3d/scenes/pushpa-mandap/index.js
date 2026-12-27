// Pushpa Aradhana: murti in the centre, clear space left, right and below for Japam's own icons.
import * as THREE from '../../runtime/kit/three.js';
import * as T from '../../runtime/kit/temple.js';
import * as N from '../../runtime/kit/nature.js';
import { Batch, bbox, cyl } from '../../runtime/kit/batch.js';
import { floor, altar, light, curtain, drape, Flowers, v3 } from '../../runtime/kit/places.js';
import { garland, banana, seatPetal } from '../../runtime/kit/offerings.js';
import { createDarshan } from '../../runtime/kit/murti.js';
import { canvasTex } from '../../runtime/kit/materials.js';
import { DEITIES } from '../../runtime/data.js';
const { C } = T;

export default async function create(ctx) {
  const { scene, opts } = ctx, b = new Batch(), F = [], r = N.rng(5);
  ctx.atmo.dim = 0.86; ctx.atmo.set('dusk');
  floor(b, 26, 26, '#a87a5c', { z: -2 }); floor(b, 200, 160, '#5a4a3a', { y: -0.2, z: -60, mat: 'ground' });
  T.plinth(b, 9.4, 6.4, 1, 0.3, '#8a5a48'); b.at(0, 0.3, 0, () => T.plinth(b, 6.4, 4.4, 2, 0.26, '#b5846a'));
  for (const s of [-1, 1]) for (const z of [2.4, -2.4]) { T.pillar(b, s * 3.5, z, 5.6, { y: 0.3, r: 0.25, color: '#d0a27c' }); for (let i = 0; i < 7; i++) garland(b, v3(s * 3.5 - 0.32, 1.4 + i * 0.6, z + 0.32), v3(s * 3.5 + 0.32, 1.7 + i * 0.6, z + 0.32), 0.05, { s: 0.09, leaves: false, n: 4 }); }
  b.add(bbox(9, 0.45, 6.8, 0.06), 'stone', '#d0a27c', { y: 5.9 }); b.add(bbox(9.6, 0.2, 7.4, 0.05), 'gold', C.brass, { y: 6.35 }); b.at(0, 6.5, -0.4, () => T.gopuram(b, { w: 7, d: 4.6, base: 0.5, tiers: 3, open: false }));
  for (let i = 0; i < 4; i++) { const x = (k) => -3.4 + k * 1.7; garland(b, v3(x(i), 5.85, 2.9), v3(x(i + 1), 5.85, 2.9), 0.55, { s: 0.13 }); drape(b, v3(x(i), 5.9, 2.6), v3(x(i + 1), 5.9, 2.6), 0.6, i % 2 ? C.saffron : C.maroon); }
  b.add(bbox(6.6, 5.4, 0.16, 0.03), 'plain', '#4a1420', { y: 0.5, z: -2.5 }); for (const s of [-1, 1]) curtain(b, s * 2.5, 5.8, -2.1, 2, 5, '#a8202e', s);
  const y0 = 0.82; b.at(0, y0, -0.9, () => altar(b, 2.7, 3.2, { petal: seatPetal() })); for (const s of [-1, 1]) { F.push(T.samai(b, s * 2.15, y0, 0.25, 1.15)); F.push([T.hangLamp(b, s * 1.9, 5.9, 1.4, 1.5, 1.1)]); banana(b, s * 5.3, 0, 1.6, r, 1.6); }
  // offering plate where flowers come to rest
  b.add(cyl(1.35, 1.1, 0.12, 24), 'gold', C.gold, { y: y0, z: 0.75, sz: 0.55, ao: 0.1 }); for (let i = 0; i < 9; i++) F.push([T.diya(b, (i - 4) * 0.62, 0.3, 3.0, 0.9)]);
  for (let i = 0; i < 6; i++) N.tree(b, (i - 2.5) * 9, -0.2, -20 - (i % 2) * 6, r, { s: 3, leaf: '#4a6a3c' });
  scene.add(b.build(ctx.mats)); light(ctx, F); ctx.lamps.add({ x: 0, y: 3.4, z: -1.2 }, { size: 8, color: 0xffb25a, gain: 0.45 });
  const pl = new THREE.PointLight('#ffb870', 42, 14, 1.6); pl.position.set(0, 4.2, 2.6); scene.add(pl);
  const rg = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, (g, W) => T.drawRangoli(g, W, 2)), transparent: true, depthWrite: false })); rg.position.set(0, 0.03, 5.6); scene.add(rg);
  const art = createDarshan(ctx, 2.45); art.position.set(0, y0 + 0.78, -1.05); scene.add(art); const setArt = async () => { const t = await ctx.deityTex(DEITIES[opts.deityId] ? opts.deityId : 'ganesh'); t && art.userData.setTexture(t); }; await setArt();
  const fl = new Flowers(ctx, { max: { low: 12, medium: 20 }[ctx.q.name] || 30 }); scene.add(fl.group); const look = new THREE.Vector3(); let yaw = 0, glow = 0; ctx.atmo.follow(v3(0, 0, -1));
  const alias = { lotus: 'lotus-pink', 'white-flower': 'lotus-white' };
  return {
    interactive: true,
    update(dt, t) { const m = ctx.motion, w = ctx.camera.aspect > 1; yaw *= Math.exp(-dt * 0.8); const a = yaw + Math.sin(t * 0.11) * 0.05 * m, d = w ? 9.4 : 11.4; ctx.camera.position.set(Math.sin(a) * d, 3.5, Math.cos(a) * d - 1); look.set(0, w ? 2.7 : 1.75, -1); ctx.camera.lookAt(look); ctx.fov(w ? 44 : 50); fl.update(dt); glow *= Math.exp(-dt * 1.8); pl.intensity = 42 + Math.sin(t * 4.7) * 2.5 * m + glow * 45; },
    drag(dx) { yaw = Math.max(-0.4, Math.min(0.4, yaw - dx * 0.002)); },
    hotspots: () => [{ id: 'pushpa.murti', pos: v3(0, 2.9, -1), r: 1.5 }], anchorNames: () => ['pushpa.murti', 'pushpa.plate'], anchorPos: (n) => (n === 'pushpa.plate' ? v3(0, y0 + 0.2, 0.75) : v3(0, 2.9, -1)),
    setProgress(p) { if (p.deityId) setArt(); },
    api: {
      /** kind: tulasi | bilva | lotus-pink | hibiscus | lotus-white */
      offer(kind = 'lotus-pink', count = 5) { const k = alias[kind] || kind; for (let i = 0; i < Math.min(12, count); i++) fl.drop(k, v3((Math.random() - 0.5) * 1.6, 5.6, 0.5), { x: 0, y: y0 + 0.16, z: 0.75, w: 2.0, d: 0.7 }, { size: 0.55, landed: i ? null : () => { glow = 1; ctx.emit('offered', { kind: k }); } }); },
    },
  };
}
