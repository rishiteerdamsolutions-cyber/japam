// The pilgrimage: 100 kshetras, 10 shrines each, one endless path. Camera rests behind the current level
// and walks forward when `currentLevelIndex` grows.
import * as THREE from '../../runtime/kit/three.js';
import { Batch, bbox, ball, lathe, cyl, torus, petal } from '../../runtime/kit/batch.js';
import * as T from '../../runtime/kit/temple.js';
import { canvasTex } from '../../runtime/kit/materials.js';
import { createDarshan } from '../../runtime/kit/murti.js';
import { DEVAS, createDeva } from '../../runtime/kit/devas.js';
import { ACT, Crowd } from '../../runtime/kit/people.js';
import { createGatherings, CAST_SIZE, SETS } from '../../runtime/kit/gather.js';
import { createTrades, TRADE_SIZE } from '../../runtime/kit/trades.js';
import { createWeather, weatherOf } from '../../runtime/kit/weather.js';
import { createSound } from '../../runtime/kit/sound.js';
import { createMenagerie } from '../../runtime/kit/menagerie.js';
import { createLight } from '../../runtime/kit/light.js';
import { buildEpisode, KITS, pathX, pathY, STEP, GATE } from '../../runtime/kit/biomes.js';
import { PALETTES } from '../../runtime/kit/atmosphere.js';
import { EPISODES, DEITIES } from '../../runtime/data.js';
import { SALOKYAM } from '../../runtime/destinations.js';
import { buildSalokyam, REST } from '../../runtime/kit/salokyam.js';
import { createHorizon } from '../../runtime/kit/horizon.js';
import { createFireflies } from '../../runtime/kit/fireflies.js';
import { createWalkers } from '../../runtime/kit/walkers.js';
import { createUmbrellas } from '../../runtime/kit/umbrella.js';
import { BOARD, DEITY_BOARD } from '../../runtime/kit/sacred.js';
import { crest, drawOm, nameplate } from '../../runtime/kit/om.js';
import { levelState } from '../../runtime/Japam3D.js';

const { C } = T, AHEAD = 11, BEHIND = 2, SLOTS = AHEAD + BEHIND + 1, BACK = 10.5;
/** Where a stand is set: between the paving's edge and the way people walk, clear of the border stones. The tenth of a destination is a little larger. */
const SIDE = 1.55, SIZE = 1, SIZE10 = 1.12;

const ROD = [0, 1.36, -0.1]; // where the two bells of a stand hang and swing
/** The one stand of every level: a carved Om stele on two steps, with its lamp in front. `lock` is where the padlock of a Pro level hangs. */
function standParts() {
  const b = new Batch(), S1 = '#d8c4aa', S2 = '#e8d9c2', S3 = '#cbb79f', W = 0.62, H = 1.02, F = 0.34;
  b.add(bbox(1.04, 0.17, 0.96, 0.04), 'stone', S3); b.add(bbox(0.86, 0.17, 0.74, 0.04), 'stone', S1, { y: 0.17 });
  b.add(bbox(W + 0.16, 0.12, 0.42, 0.03), 'stone', S2, { y: F, z: -0.1 });
  b.add(bbox(W, H, 0.24, 0.05), 'stone', S1, { y: F + 0.1, z: -0.1 });
  const y0 = F + 0.1 + H, z = -0.1; // the arched head, with a stone rim and a golden line that follow it down both sides
  b.add(new THREE.CylinderGeometry(W / 2, W / 2, 0.24, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), 'stone', S1, { y: y0, z, ao: 0 });
  b.add(torus(W / 2 + 0.015, 0.045, 6, 20, Math.PI), 'stone', S2, { y: y0, z: z + 0.05, ao: 0 }); b.add(torus(W / 2 - 0.05, 0.013, 5, 20, Math.PI), 'gold', C.gold, { y: y0, z: z + 0.125, ao: 0 });
  for (const e of [-1, 1]) { b.add(cyl(0.045, 0.05, H, 8), 'stone', S2, { x: e * (W / 2 + 0.015), y: F + 0.1, z: z + 0.05 }); b.add(bbox(0.024, H, 0.014, 0.005), 'gold', C.gold, { x: e * (W / 2 - 0.05), y: F + 0.1, z: z + 0.12 }); b.add(torus(0.05, 0.016, 5, 10), 'gold', C.gold, { x: e * (W / 2 + 0.015), y: y0 - 0.03, z: z + 0.05, rx: Math.PI / 2 }); }
  crest(b, 0, y0 - 0.02, z + 0.12, 0.2);
  for (let i = -2; i < 3; i++) b.add(petal(0.17, 0.2, 0.2), 'gold', C.brass, { x: i * 0.055, y: F + 0.2, z: z + 0.125, rz: -i * 0.42, rx: -Math.PI / 2, order: 'ZYX', ao: 0 }); // a lotus in low relief at the foot
  T.kalasam(b, 0, y0 + W / 2 + 0.02, z, 0.25); T.diya(b, 0, F, 0.24, 0.8);
  // small clay lamps on the lower step, lit when the level is finished, and a brass rod through the shoulders for the bells
  const small = []; for (const [x, dz] of [[-0.4, 0.425], [-0.2, 0.43], [0, 0.43], [0.2, 0.43], [0.4, 0.425], [-0.475, 0.2], [0.475, 0.2], [-0.475, -0.05], [0.475, -0.05]]) { b.add(lathe([[0, 0], [0.026, 0], [0.05, 0.026], [0.056, 0.038], [0.046, 0.033], [0, 0.02]], 9), 'plain', '#b4552c', { x, y: 0.17, z: dz }); small.push([x, 0.195, dz]); }
  b.add(cyl(0.014, 0.014, 1.0, 6), 'gold', C.brass, { x: 0.5, y: ROD[1], z: ROD[2], rz: Math.PI / 2 }); for (const e of [-1, 1]) b.add(ball(0.026, 8, 6), 'gold', C.gold, { x: e * 0.5, y: ROD[1], z: ROD[2] });
  return { b, top: 2.32, small, flame: [0, F + 0.09, 0.26], lock: [0, F + 0.33, z + 0.17] };
}

export default async function create(ctx) {
  const { scene, opts, q } = ctx, V = new THREE.Vector3();
  let mode = opts.mode, view = clampIdx(opts.currentLevelIndex), goal = view, cur = view, vel = 0, yaw = 0, held = false, zoom = 1, walking = false, pace = 0, again = false;
  function clampIdx(i) { return Math.max(0, Math.min(maxIdx(), i || 0)); }
  function maxIdx() { return Math.min(999, opts.revealedMaxIndex ?? 999); }
  /** Level 1,000 is finished: the road is open as far as Salokyam. */
  const all = () => maxIdx() === 999 && (opts.completed.has(999) || (opts.currentLevelIndex || 0) > 999);
  const reach = () => (all() ? REST : maxIdx()), ending = () => chunks.get(101)?.ending, playing = () => !!ending()?.on; let ended = false, soon = false, left = 0; // left: where the camera of the path stood when the ending began
 
  const stateOf = (i) => (i === 999 && all() && !(opts.lockedFromIndex <= 999) ? 'completed' : levelState(i, opts));
  const bound = (v) => Math.max(0, Math.min(reach(), v));
  const tint = () => (mode !== 'general' && DEITIES[mode] ? DEITIES[mode].color : null);

  /* ---- the stands: one design, one draw call for each of its materials, moved along the path as a window */
  const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), group = new THREE.Group(); scene.add(group);
  const copies = (b, tone) => b.build(ctx.mats).children.map((ms) => { const im = new THREE.InstancedMesh(ms.geometry, ms.material, SLOTS); im.count = 0; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (tone) { im.castShadow = im.receiveShadow = !!q.shadow; im.setColorAt(0, col.set(1, 1, 1)); } group.add(im); return im; });
  const stand = standParts(), stands = copies(stand.b, true);
  // the padlock of a Pro level hangs on the face of its stand; it is the only lock shown
  const pb = new Batch(); pb.add(bbox(0.3, 0.25, 0.1, 0.03), 'gold', C.gold, { y: -0.14 }); pb.add(torus(0.095, 0.028, 7, 16, Math.PI), 'gold', C.brass, { y: 0.11, ao: 0 }); pb.add(cyl(0.032, 0.032, 0.02, 10), 'plain', '#3a1410', { y: 0.0, z: 0.045, rx: Math.PI / 2, ao: 0 }); pb.add(bbox(0.022, 0.08, 0.02, 0.005), 'plain', '#3a1410', { y: -0.08, z: 0.05, ao: 0 });
  const locks = copies(pb, false);
  const bb = new Batch(); for (const e of [-1, 1]) T.bell(bb, e * 0.45, 0, 0, 0.34); const bells = copies(bb, false), mSwing = new THREE.Matrix4(), ringing = { i: -1, a: 0 };
  /** Both bells of one stand hang from its rod and swing on it. */
  function hang(k, m, a) { mSwing.makeRotationX(a).setPosition(...ROD).premultiply(m); for (const im of bells) { im.setMatrixAt(k, mSwing); im.instanceMatrix.needsUpdate = true; } }
  // glowing rangoli at the current level, and a soft pillar of light. It is half a circle: its straight side runs along the stand, all of it lies on the paving and nothing on the grass; the pattern turns inside it
  const rangoli = new THREE.Mesh(new THREE.CircleGeometry(1.62, 40, 0, Math.PI).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, (g, W) => T.drawRangoli(g, W, 1)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); rangoli.material.map.center.set(0.5, 0.5);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 9, 20, 1, true).translate(0, 4.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: ctx.uniforms.uTime, c: { value: new THREE.Color('#ffc45e') } }, vertexShader: 'varying vec2 u; varying float f; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); f=abs(normalize(normalMatrix*normal).z); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 u; varying float f; uniform float t; uniform vec3 c; void main(){ float a=smoothstep(.0,.16,u.y)*pow(1.-u.y,1.5)*f*f*(.055+.008*sin(t*1.6)+.016*sin(u.x*40.+t)); gl_FragColor=vec4(c*a,1.); }' }));
  const glow = new THREE.PointLight('#ffa648', 2.6, 11, 1.4); scene.add(rangoli, beam, glow);

  const at = (i) => { const z = -i * STEP, s = i % 2 ? 1 : -1; return { x: pathX(z) + s * SIDE, y: pathY(z) + 0.05, z, ry: -s * 0.28 }; };
  ended = all(); let slots = [], lampIds = [], winFrom = -1;
  function layoutMarkers(force) {
    const from = Math.max(0, Math.floor(view) - BEHIND); if (!force && from === winFrom) return; winFrom = from;
    ctx.lamps.remove(lampIds); lampIds = []; slots = []; for (const im of [...stands, ...locks, ...bells]) im.count = 0;
    const seen = new Set();
    for (let i = from; i < from + SLOTS && i <= maxIdx(); i++) {
      const p = at(i), st = stateOf(i), sc = i % 10 === 9 ? SIZE10 : SIZE, pro = st.startsWith('pro'), lit = st === 'completed' || st === 'current';
      m4.compose(V.set(p.x, p.y, p.z), qt.setFromAxisAngle(up, p.ry), new THREE.Vector3(sc, sc, sc));
      const tone = lit ? (st === 'current' ? 1 : 0.97) : st === 'pro' || st === 'pro-gate' ? 0.86 : 0.78;
      stands.forEach((im) => { im.setMatrixAt(im.count, m4); im.setColorAt(im.count, col.setRGB(tone, tone * (lit ? 0.98 : 1), tone * (lit ? 0.94 : 1.04))); im.count++; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; });
      const k = stands[0].count - 1; hang(k, m4, i === ringing.i ? ringing.a : 0); for (const im of bells) im.count = k + 1; const own = m4.clone();
      if (lit) { const w = V.set(...stand.flame).applyMatrix4(m4); lampIds.push(...ctx.lamps.diya({ x: w.x, y: w.y - 0.05, z: w.z }, st === 'current' ? 1.15 : 1.05)); if (st === 'current') lampIds.push(ctx.lamps.add({ x: p.x, y: p.y + 1.3, z: p.z }, { size: 5, color: 0xffa03a, gain: 0.085 })); }
      const top = new THREE.Vector3(p.x, p.y + stand.top * sc + 0.1, p.z);
      if (pro) { V.set(...stand.lock).applyMatrix4(m4); m4.compose(V, qt, new THREE.Vector3(sc, sc, sc)); locks.forEach((im) => { im.setMatrixAt(im.count++, m4); im.instanceMatrix.needsUpdate = true; }); }
      slots.push({ i, st, p, k, m: own, pos: new THREE.Vector3(p.x, p.y + 1.2 * sc, p.z), top });
      if (ctx.labels && !playing()) { const id = 'lv' + i; seen.add(id); const t = opts.text || {}; const lines = st === 'current' ? [[String(i + 1), 'n'], [t.start || 'Start', 's']] : pro ? [[String(i + 1), 'n'], [t.pro || 'Pro', 's']] : st === 'completed' ? [[String(i + 1), 'n'], [opts.stars?.[i] ? '★'.repeat(opts.stars[i]) : '✓', 's']] : [[String(i + 1), 'n']]; ctx.labels.set(id, top, lines, 'lv ' + (st === 'pro-gate' ? 'pro' : st), { scale: 15, max: st === 'current' ? 68 : 44, min: 3 }); }
    }
    if (ctx.labels) for (const id of [...ctx.labels.items.keys()]) if (id.startsWith('lv') && !seen.has(id)) ctx.labels.remove(id);
    const c = at(clampIdx(opts.currentLevelIndex)), cs = stateOf(clampIdx(opts.currentLevelIndex)), on = cs === 'current'; if (feast && !feast.gone) return finishLayout();
    { const s = Math.sign(c.x - pathX(c.z)); rangoli.position.set(c.x, c.y + 0.08, c.z); rangoli.rotation.y = Math.atan2(pathX(c.z - 1) - pathX(c.z + 1), -2) + (s > 0 ? 0 : Math.PI); } beam.position.set(c.x, c.y, c.z); beam.visible = on; glow.position.set(c.x - Math.sign(c.x - pathX(c.z)) * 0.8, c.y + 2.4, c.z + 1.6); rangoli.visible = on || !all(); finishLayout();
  }
  function finishLayout() {
    life.props = slots.map((s) => ({ x: s.p.x, z: s.p.z, r: 0.62 }));
    ctx.refreshShadows();
  }

  /* ---- a level is finished: the lamp flares up, small lamps catch one after another, the bells swing, petals fall, and the walk goes on to the next stand */
  const FLAMES = [0xff9d1c, 0xffd75a, 0xff5f7e, 0xfff0d8, 0xff8fb0], RINGS = [0.95, 1.65, 2.35, 3.05], WALK_ON = 3.7; let feast = null; const sound = createSound(ctx), RIM = {}; ctx.bellRung = (x, z) => sound.far(x, z);
  function celebrate(i, next, last = false) { putOut(); feast = { i, next, last, t: 0, ids: [], big: null, rung: 0, shower: 0, gone: false, free: false }; vel = 0; walking = false; goal = i; }
  /** The end of the story: see runtime/kit/salokyam.js. */
  function depart() {
    if (!chunks.has(101)) { view = goal = reach(); stream(true); } const e = ending(); if (!e || e.on) return; walking = held = false; vel = yaw = 0; ctx.labels?.clear('lv'); ctx.labels?.clear('ep'); ctx.labels?.clear('sal'); e.closed = arriveAtLake; e.start(); left = view; view = goal = REST; ctx.wake?.();
  }
  function arriveAtLake() { putOut(); ctx.labels?.remove('skip'); view = goal = REST; vel = 0; walking = false; epNow = 0; stream(true); light(true); layoutMarkers(true); }
  /** Out of the ending without a word, because the person or Japam goes somewhere else. */
  function leave() { const e = ending(); if (e?.on) { e.reset(); ctx.labels?.remove('skip'); epNow = 0; } }
  function putOut() { soon = false; if (feast) { ctx.lamps.remove([...feast.ids, ...(feast.big || [])]); if (ringing.i === feast.i) { ringing.a = 0; ringing.i = -1; } feast = null; rangoli.material.opacity = 1; } }
  function festivity(dt) {
    const f = feast; if (!f) return; const s = slots.find((o) => o.i === f.i), t = (f.t += dt); if (!s) { if (t > WALK_ON) putOut(); return; }
    if (!f.big && t > 0.25) { V.set(...stand.flame).applyMatrix4(s.m); f.big = [ctx.lamps.add({ x: V.x, y: V.y + 0.1, z: V.z }, { size: 0.01, color: 0xffb04a, kind: 'flame', gain: 0 }), ctx.lamps.add({ x: V.x, y: V.y + 0.35, z: V.z }, { size: 3.4, color: 0xff9a3c, gain: 0 })]; }
    if (f.big && t < 6) { const k = THREE.MathUtils.smoothstep(t, 0.25, 0.75) * (1 - THREE.MathUtils.smoothstep(t, 2.2, 4.4)); ctx.lamps.set(f.big[0], { size: 0.05 + 0.85 * k, gain: 1.5 * k }); ctx.lamps.set(f.big[1], { gain: 0.34 * k }); }
    while (f.ids.length < stand.small.length && t > 0.7 + f.ids.length * 0.17) { const n = f.ids.length, o = [2, 1, 3, 0, 4, 5, 6, 7, 8][n]; V.set(...stand.small[o]).applyMatrix4(s.m); f.ids.push(ctx.lamps.add({ x: V.x, y: V.y + 0.05, z: V.z }, { size: 0.17, color: 0xffa63a, kind: 'flame', gain: 1.5 })); }
    if (f.rung < RINGS.length && t > RINGS[f.rung]) { if (!f.rung) ctx.emit('bell', { levelIndex: f.i }); sound.ring(0.3 - f.rung * 0.045); f.rung++; }
    if (t < 8) { const env = THREE.MathUtils.smoothstep(t, 0.7, 1.2) * Math.exp(-Math.max(0, t - 3.1) * 0.9); ringing.i = f.i; ringing.a = t > 7.6 ? 0 : Math.sin((t - 0.7) * 8.97) * 0.62 * env; hang(s.k, s.m, ringing.a); }
    if (t > 0.9 && t < 3.6) for (f.shower += dt; f.shower > 0.05; f.shower -= 0.05) ctx.bursts.emit(V.set(s.p.x * 0.7 + pathX(s.p.z) * 0.3, s.p.y + 4.4, s.p.z + 0.5), { count: q.name === 'low' ? 2 : 4, up: -0.5, spread: 0.45, grav: 0.55, drag: 0.55, life: 4.6, area: 1.25, areaY: 0.5, size: 0.15, colors: FLAMES });
    if (t > 3.2 && !f.gone) { const k = THREE.MathUtils.smoothstep(t, 3.2, 4.1); rangoli.material.opacity = 1 - k; if (k >= 1) { f.gone = true; layoutMarkers(true); } } else if (f.gone) rangoli.material.opacity = Math.min(1, (t - 4.1) / 0.9);
    if (!f.walked && t > WALK_ON) { f.walked = true; if (f.last) { if (!f.free) soon = true; } else if (!f.free) { goal = f.next; walking = true; pace = 0; } }
    if (f.walked && Math.abs(view - f.i) > 1.6 && t > 8) putOut();
  }

  /* ---- what surrounds the path: the skyline, and fireflies where it is night */
  const horizon = createHorizon(ctx), flies = createFireflies(ctx, { high: 84, medium: 64, low: 36 }[q.name]); scene.add(horizon.mesh, flies.mesh); const swarm = () => (playing() || view > 1000.2 ? (flies.mesh.visible = false) : flies.update(ctx.camera.position.z, (z) => chunks.get(Math.floor(Math.max(0, -z + 6) / 130) + 1), ctx.trim > 1 ? 0.5 : 1));
  /** Golden Om on a dark ground, for a presiding deity whose picture Japam does not have. */
  let omTex = null; const emblem = () => omTex || (omTex = canvasTex(512, 512, (g, W) => {
    const bg = g.createRadialGradient(W / 2, W / 2, 20, W / 2, W / 2, W * 0.62); bg.addColorStop(0, '#b8321e'); bg.addColorStop(0.55, '#6d1420'); bg.addColorStop(1, '#2c0812'); g.fillStyle = bg; g.fillRect(0, 0, W, W); g.translate(W / 2, W * 0.53);
    for (let i = 0; i < 24; i++) { g.save(); g.rotate((i / 24) * Math.PI * 2); g.beginPath(); g.moveTo(0, -W * 0.27); g.quadraticCurveTo(W * 0.035, -W * 0.32, 0, -W * 0.37); g.quadraticCurveTo(-W * 0.035, -W * 0.32, 0, -W * 0.27); g.fillStyle = i % 2 ? '#ffd873' : '#f08a2a'; g.fill(); g.restore(); }
    const gd = g.createLinearGradient(0, -W * 0.18, 0, W * 0.18); gd.addColorStop(0, '#fff0b8'); gd.addColorStop(0.45, '#f7c24a'); gd.addColorStop(1, '#d98a24');
    g.fillStyle = '#2c0610'; g.translate(0, W * 0.008); drawOm(g, W * 0.185); g.translate(0, -W * 0.008); g.fillStyle = gd; drawOm(g, W * 0.185);
  }));

  /* ---- episodes streamed around the camera */
  const rays = createLight(ctx, { except: () => glow.position }), chunks = new Map(), life = createMenagerie(ctx); scene.add(life.group); let pending = 0;
  async function setDarshan(ch) {
    const id = tint() ? mode : ch.ep.art; ch.deity = id;
    if (!id && DEVAS[ch.ep.id]) { // a sculpted murti; if its file cannot be read, the golden Om stands in
      try { const g = await createDeva(ctx, ch.ep.id); if (chunks.get(ch.ep.id) !== ch) return g.userData.dispose(); g.position.copy(ch.slot.p); g.rotation.y = ch.slot.ry; ch.group.add(g); const old = ch.dispose; ch.dispose = () => { g.removeFromParent(); g.userData.dispose(); old(); }; ctx.refreshShadows(); ctx.wake?.(); return; } catch (e) { console.warn('Japam3D: the murti did not load', e); }
    }
    const d = createDarshan(ctx, 2.0); d.position.copy(ch.slot.p); d.rotation.y = ch.slot.ry; ch.group.add(d);
    const t = id ? await ctx.deityTex(id) : emblem(); if (t && chunks.get(ch.ep.id) === ch) d.userData.setTexture(t);
  }
  /** The name of the next destination on the board of the gate. */
  const nextName = (id) => (id >= 100 ? opts.text?.salokyam || SALOKYAM.name : opts.episodeName?.(id + 1) || EPISODES[id].name), nextWord = () => opts.text?.next || 'Next kshetra';
  function letter(ch) {
    const id = ch.ep.id; if (!ch.sign) return; const m = nameplate(...BOARD, id < 100 ? nextWord() : '', nextName(id), q.name === 'low' ? 512 : 1024); m.position.copy(ch.sign.p); m.rotation.y = ch.sign.ry; ch.group.add(m);
    const old = ch.dispose; ch.dispose = () => { m.userData.dispose(); old(); };
  }
  /** The name of the deity on the board of the shrine: part of the building, so it never floats or slides. */
  function title(ch) { const m = nameplate(...DEITY_BOARD, '', tint() ? DEITIES[mode].name : ch.ep.deity, q.name === 'low' ? 512 : 1024); m.position.copy(ch.slot.sign); m.rotation.y = ch.slot.ry; ch.group.add(m); const old = ch.dispose; ch.dispose = () => { m.userData.dispose(); old(); }; }
  function stream(sync) {
    const e = Math.floor(clampIdx(Math.round(view)) / 10) + 1, frac = view - (e - 1) * 10, want = [e]; if (frac > 1.2 && e < 100 && e * 10 <= maxIdx()) want.push(e + 1); if (frac < 2.2 && e > 1) want.push(e - 1); if (e === 100 && maxIdx() === 999 && frac > 5) { want.push(101); }
    for (const [id, ch] of chunks) if (!(id === 101 && ch.ending.on) && !want.includes(id) && Math.abs(id - e) > (want.length > 1 ? 0 : 1)) { ch.dispose(); chunks.delete(id); }
    for (const id of want) if (!chunks.has(id)) { if (!sync && pending > 0) return; const go = () => { pending = 0; if (dead || chunks.has(id)) return; if (id === 101) { const ch = buildSalokyam(ctx, life); chunks.set(id, ch); scene.add(ch.group); ctx.refreshShadows(); return; } const ch = buildEpisode(ctx, EPISODES[id - 1], { tint: tint(), life }); chunks.set(id, ch); flies.again(); scene.add(ch.group); setDarshan(ch); letter(ch); title(ch); ctx.refreshShadows(); }; if (sync) go(); else { pending = 1; (window.requestIdleCallback || setTimeout)(go, { timeout: 120 }); return; } }
    if (ctx.labels && !playing()) { ctx.labels.clear('ep'); if (chunks.has(101) && all()) ctx.labels.set('sal', ending().top, [[opts.text?.salokyam || SALOKYAM.name, '']], 'ep', { max: 44, min: 8, scale: 16, edge: 'hide' }); else ctx.labels.remove('sal'); for (const id of chunks.keys()) if (id < 101 && id * 10 - 1 <= maxIdx()) { const z = -((id - 1) * 130) - GATE; ctx.labels.set('ep' + id, chunks.get(id).sign ? chunks.get(id).sign.p.clone().setY(chunks.get(id).sign.p.y - 0.75) : new THREE.Vector3(pathX(z), pathY(z) + 5.1, z), [...(id < 100 ? [[nextWord(), 'k']] : []), [nextName(id), '']], 'ep', { max: 78, min: 30, scale: 20, edge: 'hide' }); } }
  }
  /* ---- a few fellow pilgrims walking the kerb */
  // Everyone keeps walking along the road at their own pace, whether seen or not, so scrolling away and back meets the same people again.
  // Those who fall out of the stretch around the traveller join it again at the far end, behind the camera or in the haze.
  const troupe = createWalkers(ctx, q.name), extra = TRADE_SIZE(q.name), many = (n, k) => n + ((CAST_SIZE[k] || 0) + (extra[k] || 0)) * SETS, crowd = new Crowd(ctx, Object.fromEntries(['man', 'woman', 'lady', 'gent', 'boy', 'girl'].map((k) => [k, many(troupe.count(k), k)])), { detail: { high: 1, medium: 0.71, low: 0.5 }[q.name] }), TRAIL = 2.5, SPAN = AHEAD + TRAIL, folk = troupe.gather(crowd, SPAN); let road = 0; scene.add(crowd.group);
  const gather = createGatherings(ctx, crowd), trades = createTrades(ctx, crowd);
  const brolly = createUmbrellas(ctx); ctx.covers = brolly.cover; scene.add(brolly.group);
  const skies = createWeather(ctx, () => life.space); scene.add(skies.group); let seen = '';
  /** Rain, snow or mist of the region, and the specks of sun under the nearest trees. */
  function weather(dt, still) {
    const at = (z) => chunks.get(Math.floor(Math.max(0, -z + 6) / 130) + 1), here = playing() || view > 1000.2 ? null : EPISODES[Math.floor(clampIdx(Math.round(view)) / 10)], ch = here && chunks.get(here.id), key = [...chunks.keys()].join(); if (key !== seen) { seen = key; skies.again(); }
    skies.update(dt, here, ch?.kit, at, still); const u = ctx.uniforms.rich.u.uShade.value, near = [...chunks.values()].flatMap((c) => c.shades || []).map((s) => [Math.hypot(s.x - ctx.camera.position.x, s.z - ctx.camera.position.z + 6), s]).sort((a, b) => a[0] - b[0]); u.forEach((v, i) => { const n = near[i]; if (n && n[0] < 34) v.set(n[1].x, n[1].z, n[1].r, THREE.MathUtils.smoothstep(34 - n[0], 0, 8)); else v.w = 0; });
  }
  /** What is heard from here. */
  function listen(dt) {
    RIM.salokyam = playing() || view > 1000.2; RIM.near = view > 985; RIM.birds = life.birds; RIM.falls = [...chunks.values()].flatMap((c) => c.falls || []); sound.update(dt, RIM);
  }
  /** A child walks beside f and holds their hand, or a friend walks beside f; before a deity they let go and fold their hands together. */
  function family(f, dt) {
    const p = f.p, k = f.kid, s = Math.sign(f.lane), side = -s * (f.child ? 0.45 * f.p.s - (0.72 - (k.s0 ?? k.s)) * 0.3 : 0.56), cx = pathX(p.z) + f.x + side, want = f.pray && !f.want ? 0 : 1, l = Math.sign(Math.cos(p.ry) * (cx - p.x)) || 1;
    f.hold = THREE.MathUtils.damp(f.hold, want, 4, dt); if (f.child && f.hold > 0.04 && !(f.hands > 0.01)) { p.mode = 'lead'; p.blend = 0.7 * l; }
    k.s0 ??= k.s; k.s = k.s0 * Math.min(1, (SPAN - f.w) * 2.5); k.hidden = p.hidden; k.x = cx; k.y = p.y; const h = f.hands * Math.min(1, Math.max(0, (road - f.next + 4.4) * 1.5));
    if (f.child) { k.z = p.z + 0.03; k.ry = p.ry; k.mode = h > 0.01 ? 'namaste' : f.hold > 0.04 && !(f.hands > 0.01) ? 'lead' : 'walk'; k.blend = h > 0.01 ? h : -l; }
    else { k.z = p.z + 0.13 * Math.sin(road * 0.23 + f.seed * 2.1) * f.go + (f.dz = THREE.MathUtils.damp(f.dz || 0, 0, 1, dt)); f.turn2 = THREE.MathUtils.damp(f.turn2 || 0, f.go < 0.25 && !f.want ? f.side2 * -Math.sign(f.v) : 0, 1.6, dt); k.ry = f.way + f.turn2; k.mode = h > 0.01 ? 'namaste' : 'walk'; k.blend = h; }
  }
  /** Who comes into sight is dressed as people are there; nobody changes clothes on the road. */
  let stood = null;
  const wear = (f, z) => { const e = clampIdx(Math.round(-z / STEP)) / 10 | 0, n = (f.outfit = (f.outfit ?? f.seed * 5) + 7); crowd.dress(f.p, EPISODES[e].style, n); if (f.kid) crowd.dress(f.kid, EPISODES[e].style, n + 3); };
  function pilgrims(dt) {
    const jump = stood === null || Math.abs(view - stood) > 4; stood = view; for (const f of folk) { const w = (((f.at - view + TRAIL) % SPAN) + SPAN) % SPAN; if (jump || Math.abs(w - (f.seenAt ?? w)) > SPAN / 2) wear(f, -(view - TRAIL + w) * STEP); f.seenAt = w; }
    road += dt; life.people.length = 0; const far = maxIdx(), from = view - TRAIL;
    for (const f of folk) { // now and then someone stops, turns to look at the land, and walks on. Hands are folded only before a temple or a deity, turned towards it
      if (road > f.next) { f.want = f.want ? 0 : 1; const n = f.count = (f.count || 0) + 1, k = Math.abs(Math.sin(n * 12.9 + f.seed * 78.2) * 437.5) % 1; f.next = road + (f.want ? 14 + k * 26 : 4 + k * 4); f.pray = null; f.side = f.side2 = f.want ? 0 : (f.lane > 0 ? 1 : -1) * (0.7 + k * 0.6); if (!f.want && f.kid && !f.child && n % 4 > 1) { const o = Math.sign(f.lane) * 0.95; f.side = -o; f.side2 = o; f.face = true; } else f.face = false; }
      f.go = THREE.MathUtils.damp(f.go, f.want, 2.4, dt); if (f.go < 0.004) f.go = 0; f.at += f.v * f.go * (f.slow ?? 1) * dt; f.w = (((f.at - from) % SPAN) + SPAN) % SPAN;
      if (f.want) { const z = -(from + f.w) * STEP; for (const ch of chunks.values()) for (const h of ch.holy) if (Math.abs(h.z - z) < 0.5 && f.met !== h) { f.met = h; const n = (f.shrines = (f.shrines || 0) + 1), k = Math.abs(Math.sin(n * 7.7 + f.seed * 31.3) * 437.5) % 1; if (k < 0.7) { f.want = 0; f.face = false; f.pray = h; f.next = road + 5 + k * 4; } } }
    }
    for (const f of folk) {
      let lane = f.lane, slow = 1; for (const g of folk) if (g !== f && (f.kid || g.kid || skies.now.rain > 0.02)) { const d = (g.w - f.w) * STEP * Math.sign(f.v); if (Math.sign(g.v) === Math.sign(f.v) && d > 0 && d < 2.6) slow = Math.min(slow, d < 1.3 ? 0 : (Math.abs(g.v) * g.go) / Math.abs(f.v) * (d - 1.3) / 1.3 + 0.02); } f.slow = THREE.MathUtils.damp(f.slow ?? 1, slow, 3, dt); // nobody pushes past a family
      for (const g of folk) if (g !== f && !f.kid && !g.kid && skies.now.rain <= 0.02) { const d = (g.w - f.w) * STEP * Math.sign(f.v); if (Math.sign(g.v) === Math.sign(f.v) && Math.abs(d) < 3.2 && Math.abs(g.lane - f.lane) < 0.5) { const apart = Math.abs(g.x) - Math.abs(f.x), quick = Math.abs(apart) > 0.22 ? apart > 0 : Math.abs(f.v * f.want) > Math.abs(g.v * g.want) || (f.v * f.want === g.v * g.want && f.seed > g.seed); lane = Math.sign(f.lane) * (quick ? 0.16 : 0.68); } } // step aside to pass, never through one another
      if (skies.now.rain > 0.02) { // umbrellas need room: outward on the open road, inward where a stand is on their side
        const sg = Math.sign(f.lane), at = from + f.w + f.v * 1.2, odd = sg > 0 ? 1 : 0, near = Math.abs(at - (2 * Math.round((at - odd) / 2) + odd)) * STEP, free = THREE.MathUtils.smoothstep(near, 2.6, 5), slim = f.child ? 0.5 : f.kid ? 0.76 : 0.6;
        lane += sg * skies.now.rain * THREE.MathUtils.lerp(slim - Math.abs(f.lane), 0.26, free);
      }
      f.dx = THREE.MathUtils.damp(f.dx, THREE.MathUtils.clamp((lane - f.x) * 0.9, -0.32, 0.32) * f.go, 3, dt); f.x += f.dx * dt;
      const p = f.p, l = from + f.w, z = -l * STEP, fwd = Math.sign(f.v), sx = pathX(z - 0.5 * fwd) - pathX(z + 0.5 * fwd), run = Math.max(0.35, Math.abs(f.v) * STEP), way = Math.atan2(sx + f.dx / run, -fwd); if (f.pray && Math.abs(f.pray.z - z) > 2) { f.pray = null; f.hands = 0; } if (f.pray && !f.want) { const a = Math.atan2(f.pray.x - pathX(z) - f.x, f.pray.z - z) - way; f.side = f.side2 = -fwd * Math.atan2(Math.sin(a), Math.cos(a)); } // the way ahead, and a little sideways while passing
      f.turn = THREE.MathUtils.damp(f.turn, f.go < 0.25 && !f.want ? f.side * fwd * -1 : 0, 1.7, dt);
      f.s ??= p.s; p.s = f.s * Math.min(1, (SPAN - f.w) * 2.5); p.hidden = l < -0.6 || l > far + (playing() ? 1.4 : 0.6) || l < view - 1.1; p.x = pathX(z) + f.x; p.y = pathY(z) + 0.09; p.z = z; f.way = way; p.ry = way + f.turn;
      const still = !f.go && Math.abs(f.turn - f.side * -fwd) < 0.05; f.hands = THREE.MathUtils.damp(f.hands || 0, still && f.pray && road < f.next - 0.9 ? 1 : 0, 4, dt); p.blend = f.hands; p.mode = f.hands > 0.01 ? 'namaste' : 'walk'; if (f.kid) family(f, dt); if (!p.hidden) { const w = f.body ||= {}; w.vx = dt ? (p.x - (w.x ?? p.x)) / dt : 0; w.vz = dt ? (p.z - (w.z ?? p.z)) / dt : 0; if (Math.hypot(w.vx, w.vz) > 3) w.vx = w.vz = 0; w.x = p.x; w.y = p.y; w.z = p.z; life.people.push(w); if (f.kid) { const u = f.body2 ||= {}; u.x = f.kid.x; u.y = p.y; u.z = f.kid.z; u.vx = w.vx; u.vz = w.vz; life.people.push(u); } } else f.body = null;
    }
    for (const f of folk) if (f.p.mind.lift > 0.01 && f.p.mode === 'namaste') f.p.mode = 'walk'; troupe.mind(folk, dt, road, { chunks, birds: life, wet: skies.now.rain }); for (const f of folk) { crowd.put(f.p); if (f.kid) crowd.put(f.kid); }
    brolly.begin(); for (const f of folk) { const m = f.p.mind, up = f.p.elder ? THREE.MathUtils.smoothstep(m.lift || 0, 0.8, 0.99) : m.act === ACT.umbrella ? THREE.MathUtils.smoothstep(Math.abs(m.on), 0.55, 0.99) : 0; if (up) brolly.hold(f.p, f.grip, up, { r: f.child ? 0.72 : f.kid ? 0.68 : 0.58, look: f.seed, mate: f.kid ? { x: f.kid.x, z: f.kid.z, s: f.kid.s, share: f.child ? 0.14 : 0.5 } : null }); }
  }
  let dead = false, epNow = 0;
  function light(jump) {
    if (view > 1000.2 && chunks.has(101)) { if (epNow === 101 && !jump) return; const first = !epNow; if (epNow !== 101) ctx.emit('salokyam', { name: SALOKYAM.name }); epNow = 101; if (first || jump || !ctx.motion) ctx.atmo.set(PALETTES.salokyam); else ctx.atmo.to(PALETTES.salokyam, 4); horizon.set(SALOKYAM, first || jump || !ctx.motion ? 0 : 4); return; }
    const e = Math.floor(clampIdx(Math.round(view)) / 10) + 1; if (e === epNow && !jump) return; const first = !epNow; epNow = e; const pal = weatherOf(EPISODES[e - 1], KITS[EPISODES[e - 1].biome]) === 'rain' ? PALETTES.rain : PALETTES[EPISODES[e - 1].light]; if (first || jump) ctx.atmo.set(pal); else ctx.atmo.to(pal, ctx.motion ? 4 : 0.01); horizon.set(EPISODES[e - 1], first || jump || !ctx.motion ? 0 : 4); ctx.emit('episode', { episodeId: e, name: EPISODES[e - 1].name, firstLevelIndex: (e - 1) * 10 }); }

  /* ---- a closer look at something beside the road (focus('yatra.sight.<name>')): the camera goes to it, stays a while and comes back. A touch brings it back at once. */
  let gaze = null, gazeDt = 0; const gE = new THREE.Vector3(), gL = new THREE.Vector3(), sights = () => [...chunks.values()].flatMap((c) => c.sights || []);
  const away = () => { if (gaze) gaze.left = 0; };
  function lookCloser() {
    const g = gaze, s = g.s; if (!g.at) g.at = new THREE.Vector3(s.x, s.y, s.z); if (s.who) { const L = s.who(); if (L.length) { gL.set(0, 0, 0); for (const o of L) gL.add(V.set(o.x, o.y || 0, o.z)); gL.multiplyScalar(1 / L.length); gL.y += s.up; if (!g.k) g.at.copy(gL); else g.at.lerp(gL, Math.min(1, gazeDt * 0.8)); } }
    g.left -= gazeDt; g.k = Math.max(0, Math.min(1, g.k + (g.left > 0 ? gazeDt : -gazeDt) / (ctx.motion ? 1.6 : 0.01))); if (g.left <= 0 && !g.k) { gaze = null; return; }
    const e = g.k * g.k * (3 - 2 * g.k), d = s.dist * (ctx.camera.aspect > 1 ? 0.85 : 1); gE.set(g.at.x - s.side * 0.42 * d, g.at.y + s.rise * d, g.at.z + 0.86 * d); eye.lerp(gE, e); look.lerp(g.at, e); ctx.camera.position.copy(eye); ctx.camera.lookAt(look);
  }

  /* ---- camera walks the path */
  const eye = new THREE.Vector3(), look = new THREE.Vector3();
  function placeCamera(t) {
    // At the first level of a destination the camera comes to rest just inside its gate, never under it.
    const z = -view * STEP, wide = ctx.camera.aspect > 1, through = view > 5 ? THREE.MathUtils.smoothstep(0.7 - Math.abs(view - Math.round(view / 10) * 10), 0, 0.7) : 0, back = BACK * zoom * (wide ? 0.92 : 1) * (1 - through) + 7.6 * through, cz = z + back, bob = ctx.motion && Math.abs(vel) > 0.02 ? Math.sin(t * 7) * 0.05 : 0;
    eye.set(pathX(cz) * 0.8 + pathX(z) * 0.2, pathY(cz) + 4.9 * (0.6 + 0.4 * zoom) * (1 - 0.12 * through) + bob, cz);
    const lz = z - 11; look.set(pathX(lz), pathY(lz) + (wide ? 1.5 : 1.15), lz);
    if (through && !wide) { eye.x -= 0.6 * through; look.x -= 0.6 * through; }
    const dx = look.x - eye.x, dz = look.z - eye.z, c = Math.cos(yaw), s = Math.sin(yaw); look.x = eye.x + dx * c - dz * s; look.z = eye.z + dx * s + dz * c;
    ctx.camera.position.copy(eye); ctx.camera.lookAt(look); ctx.fov(wide ? 46 : 60); ctx.camera.far = ctx.atmo.cur.far * 1.25; ctx.camera.updateProjectionMatrix();
    if (gaze) lookCloser();
    if (ctx.atmo.follow(V.set(look.x, look.y, z - 5))) ctx.refreshShadows();
  }
  if (opts.ending === true && all()) view = goal = REST;
  stream(true); light(true); layoutMarkers(true); placeCamera(0); if (opts.ending === true && all()) depart();
  if (opts.manual) stream(true);
  scene.traverse((o) => { if (o.isMesh && o.name === 'water') o.renderOrder = -1; });

  return {
    interactive: true,
    /** On the way somewhere, or celebrating: keep the full frame rate. */
    busy: () => playing() || walking || !!gaze || held || Math.abs(vel) > 0.02 || !!(feast && feast.t < 5),
    trim(n) { flies.again(); for (const ch of chunks.values()) ch.cover?.view(ctx.camera.position.z, n); },
    update(dt, t) {
      gazeDt = dt; rays.update(dt, t); listen(dt);
      if (soon) { soon = false; depart(); } // at the start of a picture, so that the flight begins exactly where the camera stands
      if (playing()) {
        const e = ending(); festivity(ctx.motion ? dt : 9); stream(); if (e.time > 3) light(); e.update(ctx.motion ? dt : 0, t); if (!e.on) return void this.update(0, t); e.shot(); horizon.update(dt); ctx.fov(ctx.camera.aspect > 1 ? 46 : 60); ctx.camera.far = 330; ctx.camera.updateProjectionMatrix();
        if (ctx.atmo.follow(V.copy(e.look))) ctx.refreshShadows(); weather(dt); { const v = view; if (e.time < 9) view = left; for (const f of folk) if (e.time < 9) { if (f.want) { f.want = 0; f.pray = null; f.side = f.lane > 0 ? 1 : -1; } f.next = road + 3; } pilgrims(ctx.motion ? dt : 0); view = v; } crowd.cull(ctx.camera.position, 40); life.update(ctx.motion ? dt : 0, t, ctx.camera);
        if (ctx.labels) { if (e.asking) { ctx.camera.updateMatrixWorld(); ctx.labels.set('skip', V.set(0, -0.62 * Math.tan((ctx.camera.fov * Math.PI) / 360) * 9, -9).applyMatrix4(ctx.camera.matrixWorld).clone(), [[opts.text?.skip || 'Touch again to skip', 's']], 'sign', { min: 0 }); } else ctx.labels.remove('skip'); }
        return;
      }
      if (!held) {
        festivity(ctx.motion ? dt : 9); if (Math.abs(vel) > 0.02 && !walking) { goal = bound(goal + vel * dt); vel *= Math.exp(-dt * 3.2); }
        const d = goal - view, far = Math.abs(d) > 1.6; if (walking) pace = THREE.MathUtils.damp(pace, Math.min(far ? 1.5 : Math.max(0.42, pace), Math.max(0.05, Math.abs(d) * 1.5)), pace > Math.abs(d) * 1.5 ? 12 : 1.9, dt); else pace = 0; const sp = Math.max(0.03, pace); // sets off gently, slows down before the stand
        if (!ctx.motion) view = goal; else if (Math.abs(d) < 0.002) { view = goal; if (walking) { walking = false; vel = 0; ctx.emit('arrived', { levelIndex: Math.round(goal) }); } } else view += walking ? Math.sign(d) * Math.min(Math.abs(d), sp * dt) : d * Math.min(1, dt * 9);
        if (walking) vel = Math.sign(d) * 0.1; yaw *= Math.exp(-dt * 1.4);
      } else { festivity(ctx.motion ? dt : 9); view += (goal - view) * Math.min(1, dt * 14); }
      for (const ch of chunks.values()) ch.cover?.view(ctx.camera.position.z, ctx.trim);
      stream(); light(); layoutMarkers(); ending()?.update(ctx.motion ? dt : 0, t); pilgrims(ctx.motion ? dt : 0); gather.update(chunks, view, ctx.motion ? dt : 0, t); gather.shield(brolly); brolly.end(); trades.update(chunks, view, ctx.motion ? dt : 0, t); horizon.update(dt); placeCamera(t); weather(ctx.motion ? dt : 0, !ctx.motion || !seen); swarm(); crowd.cull(ctx.camera.position, [58, 46, 32][ctx.trim]); life.update(ctx.motion ? dt : 0, t, ctx.camera);
      glow.intensity = (2 + 1.2 * ctx.lamps.mat.uniforms.uGain.value) * (1 + (ctx.motion ? Math.sin(t * 5.3) * 0.1 + Math.sin(t * 11.7) * 0.06 : 0)); if (ctx.motion) rangoli.material.map.rotation = t * 0.08;
    },
    press(x, y, down) { if (playing()) return; if (down) away(); held = down; if (down) { vel = 0; again = walking; walking = false; } else if (again) { again = false; walking = true; } }, // a mere touch does not end a walk, pulling the road does
    drag(dx, dy) { if (playing()) return; again = false; if (feast) feast.free = true; const k = 6.5 / ctx.size.h; goal = bound(goal + dy * k); vel = THREE.MathUtils.clamp(dy * k * 55, -9, 9); yaw = THREE.MathUtils.clamp(yaw - dx * 0.0022, -0.6, 0.6); },
    release() {}, wheel(d) { away(); if (!playing()) goal = bound(goal + d * 0.004); }, pinch(k) { if (playing()) return; zoom = THREE.MathUtils.clamp(zoom / k, 0.75, 1.5); },
    tapEmpty() { if (playing()) ending().touch(); }, resize() { ending()?.resize(); },
    hotspots: () => playing() ? [] : [...(all() && chunks.has(101) && view > 999.4 ? [{ id: 'yatra.vimana', pos: ending().spot, top: ending().top, r: 3.2, vimana: true, silent: true, data: {} }] : []), ...slots.map((s) => ({ id: `yatra.level.${s.i + 1}`, pos: s.pos, top: s.top, r: 1.25, slot: s, data: { levelIndex: s.i, state: s.st }, silent: true }))],
    still(on) { sound.pause(on); },
    tap({ slot: s, vimana }) { vel = 0; if (vimana) return void depart(); if (['current', 'completed', 'pro-gate'].includes(s.st)) { ctx.bursts.emit(s.pos, { count: ctx.motion ? 26 : 0, colors: [0xff9d1c, 0xffd75a, 0xff5f7e], up: 2.4, spread: 1.5, size: 0.16 }); ctx.emit('selectLevel', { levelIndex: s.i, mode, state: s.st, proGated: s.st === 'pro-gate' }); } else ctx.emit('lockedLevel', { levelIndex: s.i, mode, state: s.st }); },
    setProgress(p) {
      away(); if (p.instant) gaze = null;
      if (p.mode && p.mode !== mode) { mode = p.mode; for (const [id, ch] of chunks) { ch.dispose(); chunks.delete(id); } if (p.currentLevelIndex === undefined) { layoutMarkers(true); stream(true); } }
      const n = clampIdx(opts.currentLevelIndex), last = all() && !ended; ended = all();
      if (last && !p.instant && ctx.motion && cur === 999 && Math.abs(view - 999) < 2.5) { leave(); celebrate(999, 999, true); stream(true); layoutMarkers(true); ctx.emit('progress', { currentLevelIndex: n, mode }); return; }
      if (last && !p.instant && cur === 999) { putOut(); view = goal = REST; stream(true); light(true); layoutMarkers(true); ctx.emit('progress', { currentLevelIndex: n, mode }); return void depart(); }
      if (feast?.last && n === 999 && !p.instant || playing() && n === 999 && !p.instant) return void ctx.emit('progress', { currentLevelIndex: n, mode }); // told twice
      leave();
      if (feast && n === feast.next && !p.instant && !feast.walked) return void (layoutMarkers(true), ctx.emit('progress', { currentLevelIndex: n, mode })); // told twice
      if (n === cur + 1 && ctx.motion && !p.instant && Math.abs(view - cur) < 2.5 && levelState(cur, opts) === 'completed') { celebrate(cur, n); cur = n; stream(true); layoutMarkers(true); ctx.emit('progress', { currentLevelIndex: n, mode }); return; }
      putOut();
      if (n !== cur || p.currentLevelIndex !== undefined) { const far = Math.abs(n - view) > 14; cur = n; goal = n; if (far || p.instant) { view = n; walking = false; light(true); } else walking = true; }
      stream(true); layoutMarkers(true); ctx.emit('progress', { currentLevelIndex: n, mode });
    },
    focus(name, seconds = 14) {
      if (name.startsWith('yatra.sight.')) { if (playing()) return false; const n = name.slice(12), s = sights().filter((o) => o.name === n).sort((a, b) => Math.abs(a.level - view) - Math.abs(b.level - view))[0]; if (!s) return false; goal = bound(s.level); vel = yaw = 0; if (Math.abs(goal - view) > 14) { view = goal; light(true); stream(true); layoutMarkers(true); } else walking = Math.abs(goal - view) > 0.01; for (const o of s.who?.() || []) if (!o.job) o.next2 = 0; gaze = { s, k: gaze?.k || 0, left: seconds, at: null }; return true; }
      away();
      if (name === 'yatra.salokyam' || name === 'yatra.ending') { if (!all()) return false; if (playing()) return true; if (Math.abs(view - REST) > 6 || name === 'yatra.ending') { view = goal = REST; stream(true); light(true); layoutMarkers(true); } else { goal = REST; walking = true; } if (name === 'yatra.ending') depart(); return true; }
      leave(); const m = /^yatra\.(level|episode)\.(\d+)$/.exec(name); if (!m) { if (name !== 'yatra.current') return false; goal = clampIdx(opts.currentLevelIndex); } else goal = clampIdx(m[1] === 'level' ? m[2] - 1 : (m[2] - 1) * 10); if (Math.abs(goal - view) > 14) { view = goal; light(true); stream(true); layoutMarkers(true); } else walking = true; return true; },
    anchorNames: () => ['yatra.current', ...(all() ? ['yatra.salokyam', 'yatra.ending'] : []), ...slots.map((s) => `yatra.level.${s.i + 1}`), ...new Set(sights().map((s) => 'yatra.sight.' + s.name))],
    anchorPos(n) { if (n === 'yatra.salokyam' || n === 'yatra.ending') return ending()?.top || null; const i = n === 'yatra.current' ? clampIdx(opts.currentLevelIndex) : +(/^yatra\.level\.(\d+)$/.exec(n)?.[1] ?? 0) - 1; const s = slots.find((x) => x.i === i); return s ? s.top : null; },
    api: { get viewIndex() { return view; }, get ending() { return ending(); }, chunks },
    dispose() { dead = true; sound.dispose(); rays.dispose(); life.dispose(); horizon.dispose(); flies.dispose(); omTex?.dispose(); gather.dispose(); trades.dispose(); skies.dispose(); brolly.dispose(); crowd.dispose(); for (const ch of chunks.values()) ch.dispose(); },
  };
}
