// Ganesh Utsav mandap for adults: arrive, join, sit for 108, collect the PDF, share. Kids door and exit are 3D hotspots.
import * as THREE from '../../runtime/kit/three.js';
import * as T from '../../runtime/kit/temple.js';
import * as N from '../../runtime/kit/nature.js';
import { Batch, bbox, cyl, ball, cone, torus } from '../../runtime/kit/batch.js';
import { floor, altar, light, placeScene, bulbs, curtain, drape, shade, v3 } from '../../runtime/kit/places.js';
import { createGanesh, createMurti } from '../../runtime/kit/murti.js';
import { Crowd } from '../../runtime/kit/people.js';
import { canvasTex } from '../../runtime/kit/materials.js';
import { createManners } from '../../runtime/kit/gather.js';
import { signboard } from '../../runtime/kit/om.js';
import { Rig } from '../../runtime/rig.js';
const { C } = T;
const STEPS = { boot: 'utsav.arrive', video: 'utsav.arrive', gate: 'utsav.gate', mala: 'utsav.mala', pdf: 'utsav.pdf', share: 'utsav.share' };

export default async function create(ctx) {
  const { scene, opts, q } = ctx, b = new Batch(), r = N.rng(31), F = [];
  ctx.atmo.set('night'); floor(b, 60, 74, '#9c7460', { z: -2 }); floor(b, 260, 220, '#4a3a40', { y: -0.12, z: -40, mat: 'ground' });
  // red carpet
  b.add(bbox(3, 0.05, 25, 0.01), 'plain', '#a3202c', { z: 6, ao: 0 }); for (const s of [-1, 1]) b.add(bbox(0.14, 0.06, 25, 0.01), 'gold', C.gold, { x: s * 1.45, z: 6 });
  // stage
  for (let i = 0; i < 3; i++) b.add(bbox(13 - i * 0.8, 0.36, 7.4 - i * 0.8, 0.06), 'plain', i % 2 ? C.gold : C.maroon, { y: i * 0.36, z: -10 }); for (let i = 0; i < 3; i++) b.add(bbox(4, 0.36 * (3 - i) - 0.06, 0.55, 0.04), 'stone', '#e8d2ae', { z: -6.1 + i * 0.5 });
  const sy = 1.08;
  for (const s of [-1, 1]) for (const z of [-7.3, -12.8]) { T.pillar(b, s * 5.3, z, 7, { y: sy, r: 0.32, color: C.maroon, mat: 'plain' }); for (let i = 0; i < 8; i++) T.garland(b, v3(s * 5.3 - 0.42, sy + 1.2 + i * 0.66, z + 0.4), v3(s * 5.3 + 0.42, sy + 1.55 + i * 0.66, z + 0.4), 0.06, { s: 0.12, leaves: false, n: 5 }); }
  b.add(bbox(12.4, 0.6, 7, 0.08), 'plain', C.maroon, { y: sy + 7, z: -10 }); b.add(bbox(13, 0.24, 7.6, 0.05), 'gold', C.gold, { y: sy + 7.6, z: -10 }); b.at(0, sy + 7.8, -10, () => T.gopuram(b, { w: 10.5, d: 5.6, base: 0.7, tiers: 4, tierH: 1.3, open: false, body: '#e8b060', accents: [C.maroon, C.saffron, '#1f8a86'], lamps: (F.t = []) }));
  b.add(bbox(10.4, 6.9, 0.2, 0.03), 'plain', '#5a1030', { y: sy, z: -13 }); for (let i = 0; i < 6; i++) b.add(bbox(0.5, 6.7, 0.08, 0.02), 'plain', i % 2 ? '#8a1c3c' : '#c8732a', { x: (i - 2.5) * 1.7, y: sy, z: -12.86 }); for (const s of [-1, 1]) curtain(b, s * 4, sy + 6.9, -8.2, 2.6, 6.6, s > 0 ? '#d8452a' : '#e98a1f', s);
  for (let i = 0; i < 5; i++) { const x = (k) => -5.2 + k * 2.08; drape(b, v3(x(i), sy + 7.1, -6.6), v3(x(i + 1), sy + 7.1, -6.6), 0.9, i % 2 ? '#f2b83a' : '#c8202e'); T.garland(b, v3(x(i), sy + 6.95, -6.4), v3(x(i + 1), sy + 6.95, -6.4), 0.8, { s: 0.15 }); }
  b.at(0, sy, -10.6, () => altar(b, 4.3, 4.5, { back: false, color: '#8a1c2c' })); for (const s of [-1, 1]) { F.push(T.samai(b, s * 3.1, sy, -8.3, 1.8)); T.bell(b, s * 1.2, sy + 7, -7, 1.3); N.banana(b, s * 8.3, 0, -6.6, r, 2.2); b.at(s * 1.9, sy, -7.6, () => { b.add(cyl(0.5, 0.4, 0.1, 14), 'gold', C.gold); for (let i = 0; i < 7; i++) b.add(cone(0.13, 0.26, 7), 'plain', '#fff0d2', { x: i ? Math.cos(i * 1.05) * 0.27 : 0, y: i ? 0.1 : 0.26, z: i ? Math.sin(i * 1.05) * 0.27 : 0 }); }); }
  for (let i = 0; i < 11; i++) F.push([T.diya(b, (i - 5) * 0.78, 0.0, -5.2, 1.1)]);
  // entrance torana
  b.at(0, 0, 13, () => { T.torana(b, 6.4, 5, { d: 0.6, color: '#e8b060' }); });
  // canopy poles + bulbs
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = 11 - i * 5.6; b.add(cyl(0.1, 0.13, 8, 8), 'plain', i % 2 ? C.saffron : C.maroon, { x: s * 7.2, z }); T.kalasam(b, s * 7.2, 8, z, 0.3); if (i < 3) bulbs(ctx, v3(s * 7.2, 7.9, z), v3(-s * 7.2, 7.9, z - 5.6), 1.1, [0xffb347, 0xffe08a, 0xff7a5a], { size: 0.34, gain: 0.75 }); if (i < 3) T.garland(b, v3(s * 7.2, 5.6, z), v3(s * 7.2, 5.6, z - 5.6), 0.7, { s: 0.13, n: 16 }); }
  const named = opts.labels !== false && opts.doorLabels !== false, plates = [];
  // kids door (right): bright little gate with a rangoli mat and pinwheels
  const kd = v3(5.6, 0, 1.6); b.at(kd.x, 0, kd.z, -0.62, 1, () => { for (const s of [-1, 1]) { b.add(cyl(0.2, 0.24, 2.7, 10), 'plain', s > 0 ? '#2a9a8a' : '#e8558a', { x: s * 1.15 }); for (let i = 0; i < 4; i++) b.add(torus(0.23, 0.05, 5, 12), 'plain', ['#ffd23f', '#ffffff'][i % 2], { x: s * 1.15, y: 0.5 + i * 0.6, rx: Math.PI / 2 }); b.add(ball(0.3, 10, 8), 'gold', C.gold, { x: s * 1.15, y: 2.9 }); } for (let i = 0; i < 3; i++) b.add(torus(1.15 - i * 0.17, 0.09, 6, 20, Math.PI), 'plain', ['#ff7a1a', '#ffd23f', '#2a9a8a'][i], { y: 2.7 }); for (let i = 0; i < 8; i++) b.add(T.petal(0.5, 0.6, 0.35), 'cloth', ['#ff5f8a', '#ffd23f', '#3fb0e0', '#6cc04a'][i % 4], { y: 3.25, z: 0.12, rz: i * 0.785, rx: -Math.PI / 2, order: 'ZYX', s: 0.7 }); b.add(bbox(2.1, 0.06, 2.4, 0.01), 'plain', '#f6c64a', { z: 0.9 }); if (named) plates.push(signboard(b, scene, 0, 2.62, 0.3, -0.62, 1.9, 0.42, opts.text?.kids || 'For kids')); });
  ctx.lamps.add(v3(kd.x, 1.9, kd.z), { size: 6, color: 0xffc25a, gain: 0.7 }); F.push([T.diya(b, kd.x - 1.7, 0, kd.z + 0.5, 1.2)]);
  // way into main Japam (left): stone gate with a lamp-lit path
  const mj = v3(-5.9, 0, 1.2); b.at(mj.x, 0, mj.z, 0.62, 1, () => { T.torana(b, 2.4, 2.9, { d: 0.36 }); if (named) plates.push(signboard(b, scene, 0, 3.14, 0.38, 0.62, 2.3, 0.46, opts.text?.main || 'Enter Japam')); for (let i = 0; i < 4; i++) b.add(bbox(1.9, 0.08, 0.8, 0.03), 'stone', '#dcc4a0', { z: 0.9 - i * 1 }); for (const s of [-1, 1]) F.push([T.diya(b, s * 0.85, 0.08, 1.3, 1.2)]); });
  // street around
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.at(s * (13.5 + r() * 1.5), 0, 14 - i * 7.6, -s * Math.PI / 2, 1, () => N.house(b, 6.6, 5, 2 + ((r() * 2) | 0), r, { shop: i < 3 })); b.at(0, 0, -30, () => T.gopuram(b, { w: 13, d: 6, base: 5, tiers: 7, detail: 0.7, open: false }));
  scene.add(b.build(ctx.mats)); light(ctx, F.filter(Boolean)); F.t.forEach((p) => ctx.lamps.add(p, { size: 0.8, color: 0xffb347, kind: 'bulb' })); ctx.lamps.add(v3(0, sy + 3.2, -11), { size: 12, color: 0xffa24a, gain: 0.35 });
  const pl = new THREE.PointLight('#ffb466', 150, 26, 1.5); pl.position.set(0, 6, -4.6); const p2 = new THREE.PointLight('#ffa050', 60, 22, 1.6); p2.position.set(0, 5.4, 7); scene.add(pl, p2);
  const rg = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, (g, W) => T.drawRangoli(g, W, 0)), transparent: true, depthWrite: false })); rg.position.set(0, 0.09, -2.4); scene.add(rg);
  // the murti is sculpted; the picture stands in only when its file cannot be read
  const murti = await createGanesh(ctx, 5.2).catch((e) => { console.warn('Japam3D: the sculpted murti did not load', e); return createMurti(ctx, 4.5); }); murti.position.set(0, sy + 0.78, -10.4); scene.add(murti);
  const setArt = async () => { const u = murti.userData; if (u.dress) return u.dress(opts.murti || 4); const t = await ctx.murtiTex(opts.murti || 4); t && u.setTexture(t); }; await setArt();
  const n = Math.round(24 * q.crowd), crowd = new Crowd(ctx, { man: n, woman: n, girl: 5, boy: 5, drummer: 4 }), folk = [], manners = createManners(); scene.add(crowd.group);
  for (let i = 0; i < n * 2 - 2; i++) { const s = i % 2 ? 1 : -1, row = i >> 3; folk.push(crowd.add(i % 3 ? 'woman' : 'man', { x: s * (2.15 + ((i >> 1) % 4) * 0.95 + r() * 0.25), z: -3.1 + row * 1.45 + r() * 0.35 + (row > 1 ? 6.2 : 0), ry: Math.PI + s * 0.12, mode: r() < 0.75 ? 'namaste' : 'idle' })); }
  // most worship, some offer flowers, and at the back neighbours turn to each other and talk
  for (let i = 0; i < folk.length; i++) { const p = folk[i], back = i >> 3 > 1, mate = folk[i + 2]; if (p.met) continue; if (back && (i >> 1) % 4 === 1 && mate) { const d = Math.atan2(mate.x - p.x, mate.z - p.z); p.ry = d; mate.ry = d + Math.PI; p.mode = mate.mode = 'idle'; p.met = mate.met = true; crowd.put(p); crowd.put(mate); manners.talk([p, mate]); } else { p.mode = 'namaste'; crowd.put(p); manners.add(p, i % 4 === 1 ? [['offer', 6 + r() * 3], ['namaste', 8 + r() * 6], ['idle', 3]] : [['namaste', 9 + r() * 9], ['idle', 3 + r() * 4]]); } }
  const drum = [0, 1, 2, 3].map((i) => crowd.add('drummer', { x: (i < 2 ? -1 : 1) * (4.75 + (i % 2) * 1.05), z: -4.75 + (i % 2) * 0.35, ry: (i < 2 ? 1 : -1) * 0.5, mode: 'drum', a: C.saffron, b: C.maroon })); crowd.add('girl', { x: kd.x - 1.9, z: kd.z + 1.6, ry: 0.5, mode: 'dance' }); crowd.add('boy', { x: kd.x - 0.2, z: kd.z + 2.2, ry: -0.4, mode: 'dance' });
  const veil = shade(ctx, 'none'); const A = { 'utsav.arrive': { pos: [0, 3.4, 24], look: [0, 4.6, -6] }, 'utsav.gate': { pos: [0, 3.9, 11.6], look: [0, 4.4, -8] }, 'utsav.mala': { pos: [0, 3.5, 1.4], look: [0, 3.0, -10.4] }, 'utsav.pdf': { pos: [-3.4, 4.6, 5], look: [0.4, 3.6, -10] }, 'utsav.share': { pos: [3.6, 4.4, 6.5], look: [-0.3, 3.7, -10] }, 'utsav.kidsDoor': { pos: [2.6, 2.4, 7.2], look: [kd.x, 1.9, kd.z] }, 'utsav.main': { pos: [-2.8, 2.4, 7], look: [mj.x, 2, mj.z] } };
  const rig = new Rig(ctx, A, STEPS[opts.step] || opts.anchor || 'utsav.gate', { yaw: 0.35 }); ctx.atmo.follow(v3(0, 0, -4)); let step = opts.step || 'gate', beat = 0;
  const applyStep = () => { veil.el.style.transition = 'background .8s,opacity .8s'; veil.el.style.background = step === 'mala' ? 'linear-gradient(transparent 26%, rgba(16,6,20,.5) 58%, rgba(16,6,20,.68))' : step === 'gate' || step === 'boot' || step === 'video' ? 'linear-gradient(transparent 55%, rgba(16,6,20,.45))' : 'rgba(16,6,20,.42)'; for (const d of drum) { d.quiet = step === 'mala' || !ctx.motion; crowd.put(d); } }; applyStep();
  return placeScene(ctx, rig, { 'utsav.kidsDoor': { pos: v3(kd.x, 1.7, kd.z), r: 1.7 }, 'utsav.main': { pos: v3(mj.x, 1.8, mj.z), r: 1.6 }, 'utsav.murti': { pos: v3(0, 4, -10), r: 2.4 } }, {
    update(dt, t) { rig.update(dt, t); const m = ctx.motion; manners.update(crowd, m ? dt : 0, t); pl.intensity = 150 + Math.sin(t * 5.2) * 7 * m; beat += dt; if (m && step !== 'mala' && beat > 0.45) { beat = 0; ctx.bursts.emit(v3((Math.random() - 0.5) * 9, 8, -6 + Math.random() * 8), { count: 3, up: 0, spread: 0.7, grav: 0.5, drag: 0.6, life: 6, colors: [0xff9d1c, 0xffd75a, 0xff5f7e], size: 0.2 }); } },
    setProgress(p) { if (p.murti) setArt(); },
    api: { /** boot | video | gate | mala | pdf | share */ setStep(s, sec = 2) { if (!STEPS[s]) return false; step = s; applyStep(); return rig.go(STEPS[s], sec); }, celebrate() { if (ctx.motion) for (let i = 0; i < 4; i++) ctx.bursts.emit(v3((i - 1.5) * 2.4, 5, -5), { count: 40, up: 4, spread: 3, grav: 2.2, life: 4, colors: [0xff9d1c, 0xffd75a, 0xff5f7e, 0xffffff], size: 0.24 }); } },
    dispose() { plates.forEach((m) => m.userData.dispose()); crowd.dispose(); veil.dispose(); },
  });
}
