// Temple courtyard behind the landing page and main menu.
import * as THREE from '../../runtime/kit/three.js';
import * as T from '../../runtime/kit/temple.js';
import * as N from '../../runtime/kit/nature.js';
import { leafy } from '../../runtime/kit/flora.js';
import { Batch, bbox, cyl, ball, torus, disc } from '../../runtime/kit/batch.js';
import { floor, altar, light, placeScene, bulbs, v3 } from '../../runtime/kit/places.js';
import { createDarshan } from '../../runtime/kit/murti.js';
import { createWater } from '../../runtime/kit/atmosphere.js';
import { canvasTex } from '../../runtime/kit/materials.js';
import { Crowd } from '../../runtime/kit/people.js';
import { createManners, mat, onMat } from '../../runtime/kit/gather.js';
import { createDistance } from '../../runtime/kit/distance.js';
import { STYLES } from '../../runtime/kit/sacred.js';
import { Rig } from '../../runtime/rig.js';
const { C } = T;

export default async function create(ctx) {
  const { scene, opts, q } = ctx, b = leafy(new Batch()), r = N.rng(21), F = [];
  ctx.atmo.set(opts.time || 'dusk');
  floor(b, 46, 62, '#cfae8a', { z: -8 }); floor(b, 260, 200, '#7a5a44', { y: -0.12, z: -60, mat: 'ground' });
  // central aisle
  for (let i = 0; i < 17; i++) for (const s of [-1, 0, 1]) b.add(bbox(1.25, 0.08, 1.75, 0.03), 'stone', s ? '#d8bd98' : '#e8d2ae', { x: s * 1.3, z: 16 - i * 1.85, ao: 0 });
  // sanctum at the end of the aisle: main darshan
  b.at(0, 0, -21, () => {
    const m = T.mandapa(b, { w: 8.4, d: 6, h: 4.6, nx: 4, plin: 4, color: '#c8a684', roof: C.cream, vimana: false });
    b.at(0, m.floor, -0.4, () => altar(b, 3, 3.5)); b.add(bbox(8, 4.6, 0.3, 0.04), 'stone', '#6d3a30', { y: m.floor, z: -2.6 });
    for (const s of [-1, 1]) { F.push(T.samai(b, s * 2.5, m.floor, 1.4, 1.35)); F.push([T.hangLamp(b, s * 1.35, m.top, 2.6, 1.0, 1.2)]); T.bell(b, s * 0.45, m.top, 3.1, 0.9); }
    b.at(0, m.top + 0.9, -0.6, () => T.gopuram(b, { w: 7.4, d: 4.6, base: 0.7, tiers: 5, tierH: 1.35, open: false, body: C.sand, lamps: (F.t = []) }));
  });
  // prakaram walls and twin gopurams
  for (const s of [-1, 1]) {
    for (let i = 0; i < 16; i++) b.add(bbox(0.8, 2.5, 1.55, 0.04), 'plain', i % 2 ? '#a8362a' : '#f3e6cd', { x: s * 15, z: 12 - i * 2.6 }), b.add(bbox(0.8, 2.5, 1.05, 0.04), 'plain', '#f3e6cd', { x: s * 15, z: 13.3 - i * 2.6 });
    b.add(bbox(1.1, 0.25, 42, 0.05), 'stone', C.cream, { x: s * 15, y: 2.5, z: -7 }); b.at(s * 12.5, 0, -27, () => T.gopuram(b, { w: 8, d: 5, base: 4.2, tiers: 6, detail: 0.75, open: false }));
    for (let i = 0; i < 4; i++) N.palm(b, s * (17.5 + r() * 3), 0, 6 - i * 10, r, 1.7 + r() * 0.5);
  }
  for (let i = 0; i < 7; i++) N.mountain(b, (i - 3) * 26, -4, -95 - (i % 2) * 14, 24, 17 + r() * 13, r, { base: '#6a4a70', snow: 2 });
  // Levels yatra gate with a path climbing into the hills
  b.at(-7, 0, -13, 0.35, 1, () => { T.torana(b, 3.4, 3.7, { d: 0.45 }); for (let i = 0; i < 9; i++) b.add(bbox(2.6, 0.22, 0.95, 0.05), 'stone', '#dcc4a0', { y: i * 0.16, z: -1 - i * 0.95 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) F.push([T.diya(b, s * 1.45, 0.2 + i * 0.5, -1.4 - i * 2.8, 1)]); });
  N.tree(b, -11, 0, -18, r, { s: 2.2, leaf: '#4f7a3c' }); N.tree(b, -12, 0, -9, r, { s: 1.8, leaf: '#5a8a40', bloom: '#ffb52e' }); N.tree(b, 12, 0, -9, r, { s: 1.9, leaf: '#4f7a3c' });
  // Maha Yagna kunda under a small shala
  const fire = v3(7, 1.15, -13);
  b.at(7, 0, -13, -0.3, 1, () => { T.plinth(b, 3.6, 3.6, 2, 0.24, '#b8653a'); b.add(bbox(1.9, 0.5, 1.9, 0.05), 'plain', '#a8442a', { y: 0.48 }); b.add(bbox(1.3, 0.1, 1.3, 0.02), 'plain', '#241210', { y: 0.95 }); for (const x of [-1, 1]) for (const z of [-1, 1]) T.pillar(b, x * 1.9, z * 1.9, 3.1, { r: 0.13, color: '#e8c49a' }); b.add(new THREE.ConeGeometry(3.5, 1.5, 4).rotateY(Math.PI / 4).translate(0, 0.75, 0), 'plain', C.maroon, { y: 3.1 }); T.kalasam(b, 0, 4.5, 0, 0.6); });
  // Ista devata shrine
  b.at(-5.2, 0, -4.4, 0.5, 1, () => { const m = T.mandapa(b, { w: 2.7, d: 2.4, h: 2.5, nx: 2, plin: 2, color: '#d2b492', roof: '#e8b070' }); b.at(0, m.floor, -0.2, () => altar(b, 1.35, 1.65)); F.push(T.samai(b, -0.95, m.floor, 0.95, 0.6), T.samai(b, 0.95, m.floor, 0.95, 0.6)); });
  // Specials: lotus pushkarini with a golden lotus
  b.at(5.4, 0, -4.4, () => { b.add(cyl(2.35, 2.5, 0.42, 20), 'stone', '#caa680', { ao: 0.2 }); b.add(torus(2.2, 0.16, 6, 26), 'stone', C.cream, { y: 0.44, rx: Math.PI / 2 }); b.add(cyl(0.18, 0.5, 0.75, 10), 'gold', C.brass, { y: 0.4 }); T.lotus(b, 0, 1.12, 0, 1.55, C.gold, 'gold'); for (let i = 0; i < 6; i++) T.lotus(b, Math.cos(i * 1.05) * 1.55, 0.5, Math.sin(i * 1.05) * 1.55, 0.55, i % 2 ? C.pink : '#fff2f5'); });
  // Japa count: rudraksha tree on a round seat
  N.tree(b, -4.9, 0.45, 4.6, r, { kind: 'banyan', s: 0.95, leaf: '#4c8a3e' }); b.add(cyl(1.55, 1.7, 0.5, 14), 'stone', '#d2b492', { x: -4.9, z: 4.6 }); for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; b.add(ball(0.075, 6, 5), 'plain', i ? '#7a3a1c' : C.gold, { x: -4.9 + Math.cos(a) * 1.35, y: 0.57, z: 4.6 + Math.sin(a) * 1.35 }); }
  // Marathons: deepastambha and flags
  b.at(4.8, 0, 4.4, () => F.push(T.deepastambha(b, 4.4, { rings: 5 }))); T.dhwaja(b, 6.4, 0, 3.4, 5.4, C.saffron); T.dhwaja(b, 3.6, 0, 2.6, 4.6, C.maroon);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) F.push([T.diya(b, s * 2.25, 0.02, 11 - i * 6, 1.3)]);
  mat(b, 4.7, 0.03, 10, 0.3);
  ctx.extendMats(); scene.add(b.build(ctx.mats)); light(ctx, F.filter(Boolean)); F.t.forEach((p) => ctx.lamps.add(p, { size: 0.6, color: 0xffb347, kind: 'bulb' }));
  for (let i = 0; i < 6; i++) ctx.lamps.add({ x: fire.x + (r() - 0.5) * 0.7, y: fire.y + r() * 0.35, z: fire.z + (r() - 0.5) * 0.7 }, { size: 1.5, kind: 'flame', color: 0xff7a1c, gain: 1.4 }); ctx.lamps.add(fire, { size: 6, color: 0xff8a30, gain: 0.8 });
  for (const s of [-1, 1]) bulbs(ctx, v3(s * 14.6, 4.6, 2), v3(s * 3.8, 7.2, -18), 1.6); ctx.lamps.add({ x: 5.4, y: 1.6, z: -4.4 }, { size: 5, color: 0xffcf6a, gain: 0.6 });
  const water = createWater(ctx, 4.4, 4.4, { x: 5.4, y: 0.4, z: -4.4 }); water.geometry.dispose(); water.geometry = disc(2.2, 28).clone(); scene.add(water);
  const pl = new THREE.PointLight('#ffb060', 60, 20, 1.6); pl.position.set(0, 4.4, -15.6); scene.add(pl);
  const rg = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, (g, W) => T.drawRangoli(g, W, 0)), transparent: true, depthWrite: false, opacity: 0.92 })); rg.position.set(0, 0.11, 2.6); scene.add(rg);
  const main = createDarshan(ctx, 2.75); main.position.set(0, 1.78, -21.3); scene.add(main); const ista = createDarshan(ctx, 1.22); ista.position.set(-5.24, 1.28, -4.48); ista.rotation.y = 0.5; scene.add(ista);
  const setArt = async () => { const [a, c] = await Promise.all([ctx.deityTex(opts.mainDeityId || 'narayana'), ctx.deityTex(opts.deityId || 'ganesh')]); a && main.userData.setTexture(a); c && ista.userData.setTexture(c); };
  await setArt();
  // the country around: groves, villages and temple towers under the hills
  const spots = [], rs = N.rng(31); for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 1.5 - Math.PI * 0.25, d = 34 + (i % 4) * 11 + rs() * 8, x = Math.cos(a) * d, z = -Math.sin(a) * d - 6; if (Math.abs(x) > 19) spots.push([x, -0.05, z]); }
  ctx.extendMats(); const land = createDistance(ctx, { id: 102, biome: 'dravida', style: 'tamil', tree: 'mango' }, { spots, S: STYLES.tamil, kit: { trees: ['coconut', 'neem'] } }); scene.add(land.mesh);
  const crowd = new Crowd(ctx, { man: 9, woman: 9, lady: 1, gent: 1, girl: 2, boy: 2 }), manners = createManners(); scene.add(crowd.group);
  [['woman', -1.5, -10.5, Math.PI], ['man', -0.6, -11, Math.PI], ['man', 1.4, -10.6, Math.PI], ['woman', 0.7, -11.8, Math.PI], ['man', -5.7, -0.9, Math.PI + 0.35], ['woman', -4.5, -1.2, Math.PI + 0.4], ['girl', 3.4, -1.6, 2.6], ['woman', 4.2, -1.1, 2.6], ['man', 6, -9.6, Math.PI], ['woman', 7.6, -9.6, Math.PI]].slice(0, Math.ceil(10 * q.crowd)).map(([k, x, z, ry]) => crowd.add(k, { x, z, ry, mode: 'namaste' })).forEach((p, i) => manners.add(p, i % 3 === 0 ? [['offer', 6], ['namaste', 9], ['idle', 3]] : [['namaste', 10 + i], ['idle', 3.5]]));
  if (q.crowd > 0.5) { manners.talk([crowd.add('woman', { x: -3.3, z: -7.9, ry: Math.PI / 2 }), crowd.add('man', { x: -2.4, z: -7.8, ry: -Math.PI / 2 })]); manners.talk(['lady', 'man', 'woman', 'gent'].map((k, n) => crowd.add(k, { ...onMat(n, 4.7, 0.03, 10, 0.3), mode: 'seated' })), 6.3); }
  const walkers = [['man', 0], ['woman', 7], ['gent', 13], ['woman', 20]].map(([k, o]) => [crowd.add(k, { mode: 'walk' }), o]), child = crowd.add('boy', { mode: 'lead', blend: 1, s: 0.68 });
  const A = {
    'hub.home': { pos: [0, 6.4, 23.5], look: [0, 3.5, -8] }, 'hub.start': { pos: [0, 3.6, -8.5], look: [0, 3.9, -21] }, 'hub.ista': { pos: [-1.6, 2.6, 2.6], look: [-5.2, 1.9, -4.4] }, 'hub.specials': { pos: [2, 3.2, 2.6], look: [5.4, 0.9, -4.4] },
    'hub.levels': { pos: [-3, 2.6, -3.5], look: [-7.2, 2.4, -13.5] }, 'hub.japaCount': { pos: [-1.6, 3.2, 12.4], look: [-4.9, 1.8, 4.6] }, 'hub.marathons': { pos: [1.4, 3.2, 13], look: [4.8, 2.7, 4.4] }, 'hub.mahaYagnas': { pos: [3.4, 3, -4], look: [7, 1.9, -13] },
  };
  const S = { 'hub.start': { pos: v3(0, 3.6, -20), r: 2.6 }, 'hub.ista': { pos: v3(-5.2, 2, -4.2) }, 'hub.specials': { pos: v3(5.4, 1.4, -4.4) }, 'hub.levels': { pos: v3(-7, 2.4, -13) }, 'hub.japaCount': { pos: v3(-4.9, 2, 4.6) }, 'hub.marathons': { pos: v3(4.8, 2.6, 4.4) }, 'hub.mahaYagnas': { pos: v3(7, 2, -13) } };
  const rig = new Rig(ctx, A, opts.anchor || 'hub.home', { yaw: 0.3 }); ctx.atmo.follow(v3(0, 0, -5)); if (q.shadow) { const c = ctx.atmo.sun.shadow.camera; c.left = -20; c.right = 20; c.updateProjectionMatrix(); }
  let pt = 0;
  return placeScene(ctx, rig, S, {
    update(dt, t) {
      rig.update(dt, t); for (const [p, o] of walkers) { const s = ((t * 0.75 * ctx.motion + o * 1.3) % 34) / 34; p.x = (o % 2 ? 1 : -1) * 0.8; p.z = 17 - s * 27; p.y = 0.08; p.ry = Math.PI; p.mode = ctx.motion ? 'walk' : 'idle'; if (o === 7) { const on = ctx.motion ? 'lead' : 'idle'; p.mode = on; p.blend = 0.7; Object.assign(child, { x: p.x - 0.47 * p.s, y: p.y, z: p.z - 0.03, ry: p.ry, mode: on, blend: -1 }); crowd.put(child); } crowd.put(p); } manners.update(crowd, ctx.motion ? dt : 0, t);
      pl.intensity = 60 + Math.sin(t * 6) * 4 * ctx.motion; pt += dt; if (ctx.motion && pt > 0.5) { pt = 0; ctx.bursts.emit(v3((Math.random() - 0.5) * 16, 9, -8 + Math.random() * 14), { count: 2, up: 0, spread: 0.6, grav: 0.35, drag: 0.5, life: 7, colors: [0xff9d1c, 0xffd75a, 0xff8fb0], size: 0.2 }); }
    },
    setProgress(p) { if (p.deityId || p.mainDeityId) setArt(); }, dispose() { land.dispose(); crowd.dispose(); },
  });
}
