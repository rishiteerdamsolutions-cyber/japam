// The pilgrimage: 100 kshetras, 10 shrines each, one endless path. Camera rests behind the current level
// and walks forward when `currentLevelIndex` grows.
import * as THREE from '../../runtime/kit/three.js';
import { Batch, bbox, cyl, cone, ball, torus, lathe, petal } from '../../runtime/kit/batch.js';
import * as T from '../../runtime/kit/temple.js';
import { canvasTex } from '../../runtime/kit/materials.js';
import { createDarshan } from '../../runtime/kit/murti.js';
import { Crowd } from '../../runtime/kit/people.js';
import { createMenagerie } from '../../runtime/kit/menagerie.js';
import { buildEpisode, pathX, pathY, STEP, GATE } from '../../runtime/kit/biomes.js';
import { PALETTES } from '../../runtime/kit/atmosphere.js';
import { EPISODES, DEITIES } from '../../runtime/data.js';
import { createHorizon } from '../../runtime/kit/horizon.js';
import { createDrift } from '../../runtime/kit/drift.js';
import { petalColours } from '../../runtime/kit/flora.js';
import { BOARD } from '../../runtime/kit/sacred.js';
import { crest, drawOm, nameplate } from '../../runtime/kit/om.js';
import { levelState } from '../../runtime/Japam3D.js';

const { C } = T, AHEAD = 11, BEHIND = 2, SLOTS = AHEAD + BEHIND + 1, BACK = 10.5;
const KIND = ['lamp', 'stone', 'shrine', 'lamp', 'torana', 'stone', 'shrine', 'lamp', 'stone', 'shrine'];

function markerParts(kind) {
  const b = new Batch(); let top = 1.5, flame = [[0, 1.5, 0]];
  T.plinth(b, 1.05, 1.05, 2, 0.16, '#cdbba6');
  if (kind === 'lamp') { b.add(lathe([[0.36, 0], [0.4, 0.08], [0.2, 0.2], [0.15, 0.34], [0.22, 0.44], [0.13, 0.55], [0.12, 0.9], [0.2, 0.98], [0.12, 1.05]], 12), 'stone', '#dcc9b0', { y: 0.32 }); b.add(lathe([[0.05, 0], [0.42, 0.14], [0.46, 0.24], [0.38, 0.2], [0, 0.16]], 14), 'gold', C.gold, { y: 1.34 }); for (let i = 0; i < 8; i++) b.add(petal(0.34, 0.4, 0.3), 'gold', C.brass, { y: 1.3, ry: i * 0.785, rx: -0.2, s: 0.75 }); top = 1.95; flame = [[0, 1.52, 0]]; }
  if (kind === 'stone') { b.add(bbox(0.86, 1.25, 0.3, 0.07), 'stone', '#d8c4aa', { y: 0.32 }); b.add(new THREE.CylinderGeometry(0.43, 0.43, 0.3, 18, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).rotateY(0), 'stone', '#d8c4aa', { y: 1.56, ao: 0 }); crest(b, 0, 1.42, 0.19, 0.3); b.add(bbox(1.0, 0.14, 0.44, 0.04), 'stone', '#e6d6be', { y: 0.32 }); for (const e of [-1, 1]) b.add(bbox(0.07, 0.86, 0.05, 0.02), 'gold', C.gold, { x: e * 0.36, y: 0.5, z: 0.15 }); T.kalasam(b, 0, 1.96, 0, 0.26); T.diya(b, 0, 0.32, 0.46, 0.9); top = 2.5; flame = [[0, 0.42, 0.48]]; }
  if (kind === 'shrine') { for (const x of [-1, 1]) for (const z of [-1, 1]) T.pillar(b, x * 0.4, z * 0.34, 1.15, { y: 0.32, r: 0.065, color: '#dcc9b0', capital: false }); b.add(bbox(0.76, 1.1, 0.08, 0.02), 'stone', '#b89a80', { y: 0.32, z: -0.36 }); crest(b, 0, 1.08, -0.27, 0.24); b.add(bbox(1.25, 0.14, 1.1, 0.04), 'stone', '#e6d6be', { y: 1.47 }); let y = 1.6; for (let i = 0; i < 3; i++) { const k = 0.98 - i * 0.26; b.add(bbox(k, 0.22, k * 0.88, 0.04), 'stone', i % 2 ? '#e6d6be' : '#cfa98a', { y }); y += 0.24; } b.add(ball(0.24, 10, 7), 'stone', '#e6d6be', { y: y + 0.08, sy: 0.8 }); T.kalasam(b, 0, y + 0.22, 0, 0.27); T.diya(b, 0, 0.34, 0.12, 1.1); top = 2.95; flame = [[0, 0.46, 0.12]]; }
  if (kind === 'torana') { b.groups = {}; for (const s of [-1, 1]) T.pillar(b, s * 0.62, 0, 2.2, { r: 0.1, color: '#dcc9b0' }); b.add(bbox(1.8, 0.16, 0.36, 0.04), 'stone', '#e6d6be', { y: 2.2 }); b.add(bbox(0.62, 0.1, 0.3, 0.03), 'stone', '#e6d6be', { y: 2.36 }); crest(b, 0, 2.84, 0.04, 0.38); T.kalasam(b, 0, 3.24, 0, 0.24); for (const e of [-1, 1]) T.kalasam(b, e * 0.66, 2.36, 0, 0.26); T.bell(b, 0, 2.2, 0, 0.75); T.plinth(b, 0.7, 0.7, 1, 0.3, '#cdbba6'); T.diya(b, 0, 0.3, 0.1, 1); top = 3.7; flame = [[0, 0.42, 0.1]]; }
  return { b, top, flame };
}

export default async function create(ctx) {
  const { scene, opts, q } = ctx, V = new THREE.Vector3();
  let mode = opts.mode, view = clampIdx(opts.currentLevelIndex), goal = view, cur = view, vel = 0, yaw = 0, held = false, zoom = 1, walking = false;
  function clampIdx(i) { return Math.max(0, Math.min(maxIdx(), i || 0)); }
  function maxIdx() { return Math.min(999, opts.revealedMaxIndex ?? 999); }
  const tint = () => (mode !== 'general' && DEITIES[mode] ? DEITIES[mode].color : null);

  /* ---- shrines: two draw calls per kind, moved along the path as a window */
  const kinds = {}, m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), group = new THREE.Group(); scene.add(group);
  for (const k of ['lamp', 'stone', 'shrine', 'torana']) {
    const { b, top, flame } = markerParts(k), src = b.build(ctx.mats), ims = [];
    for (const ms of src.children) { const im = new THREE.InstancedMesh(ms.geometry, ms.material, SLOTS); im.count = 0; im.frustumCulled = false; im.castShadow = im.receiveShadow = !!q.shadow; im.setColorAt(0, col.set(1, 1, 1)); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(im); ims.push(im); }
    kinds[k] = { ims, top, flame };
  }
  // padlock-lotus for Pro levels
  const pb = new Batch(); pb.add(bbox(0.52, 0.42, 0.2, 0.06), 'gold', C.gold); pb.add(torus(0.17, 0.05, 6, 14, Math.PI), 'gold', C.brass, { y: 0.42 }); pb.add(cyl(0.05, 0.05, 0.24, 8), 'plain', '#3a1410', { y: 0.2, rx: Math.PI / 2, z: 0 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) pb.add(petal(0.34, 0.5, 0.2), 'gold', C.brass, { x: s * 0.2, y: 0.04, rz: -s * (0.7 + i * 0.4), rx: -Math.PI / 2, order: 'ZYX' });
  const proSrc = pb.build(ctx.mats).children, proIms = proSrc.map((ms) => { const im = new THREE.InstancedMesh(ms.geometry, ms.material, SLOTS); im.count = 0; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(im); return im; });
  // glowing rangoli under the current level, and a soft pillar of light
  const rangoli = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, (g, W) => T.drawRangoli(g, W, 1)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 9, 20, 1, true).translate(0, 4.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: ctx.uniforms.uTime, c: { value: new THREE.Color('#ffc45e') } }, vertexShader: 'varying vec2 u; varying float f; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); f=abs(normalize(normalMatrix*normal).z); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 u; varying float f; uniform float t; uniform vec3 c; void main(){ float a=pow(1.-u.y,1.6)*f*f*(.17+.03*sin(t*2.)+.05*sin(u.x*40.+t)); gl_FragColor=vec4(c*a,1.); }' }));
  const glow = new THREE.PointLight('#ffa648', 9, 12, 1.6); scene.add(rangoli, beam, glow);

  const at = (i) => { const z = -i * STEP, s = i % 2 ? 1 : -1, big = i % 10 === 9; return { x: pathX(z) + s * (big ? 2.15 : 1.75), y: pathY(z) + 0.02, z, ry: -s * 0.28 }; };
  let slots = [], lampIds = [], winFrom = -1;
  function layoutMarkers(force) {
    const from = Math.max(0, Math.floor(view) - BEHIND); if (!force && from === winFrom) return; winFrom = from;
    ctx.lamps.remove(lampIds); lampIds = []; slots = []; for (const k of Object.values(kinds)) k.ims.forEach((im) => (im.count = 0)); proIms.forEach((im) => (im.count = 0));
    const seen = new Set();
    for (let i = from; i < from + SLOTS && i <= maxIdx(); i++) {
      const p = at(i), st = levelState(i, opts), kn = KIND[i % 10], k = kinds[kn], sc = i % 10 === 9 ? 1.25 : 1.05, lit = st === 'completed' || st === 'current';
      m4.compose(V.set(p.x, p.y, p.z), qt.setFromAxisAngle(up, p.ry), new THREE.Vector3(sc, sc, sc));
      const tone = lit ? (st === 'current' ? 1 : 0.97) : st === 'pro' || st === 'pro-gate' ? 0.86 : 0.78;
      k.ims.forEach((im) => { im.setMatrixAt(im.count, m4); im.setColorAt(im.count, col.setRGB(tone, tone * (lit ? 0.98 : 1), tone * (lit ? 0.94 : 1.04))); im.count++; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; });
      if (lit) for (const f of k.flame) { const w = V.set(...f).applyMatrix4(m4); lampIds.push(...ctx.lamps.diya({ x: w.x, y: w.y - 0.05, z: w.z }, st === 'current' ? 1.8 : 1.35)); if (st === 'current') lampIds.push(ctx.lamps.add({ x: p.x, y: p.y + 1.3, z: p.z }, { size: 7, color: 0xffa03a, gain: 0.3 })); }
      const top = new THREE.Vector3(p.x, p.y + k.top * sc + (st.startsWith('pro') ? 0.95 : 0.12), p.z);
      if (st.startsWith('pro')) { m4.compose(V.set(p.x, p.y + k.top * sc + 0.1, p.z), qt, new THREE.Vector3(1, 1, 1)); proIms.forEach((im) => { im.setMatrixAt(im.count++, m4); im.instanceMatrix.needsUpdate = true; }); }
      slots.push({ i, st, p, pos: new THREE.Vector3(p.x, p.y + 1.2 * sc, p.z), top });
      if (ctx.labels) { const id = 'lv' + i; seen.add(id); const t = opts.text || {}; const lines = st === 'current' ? [[String(i + 1), 'n'], [t.start || 'Start', 's']] : st.startsWith('pro') ? [['🔒 ' + (i + 1), 'n'], [t.pro || 'Pro', 's']] : st === 'completed' ? [[String(i + 1), 'n'], [opts.stars?.[i] ? '★'.repeat(opts.stars[i]) : '✓', 's']] : [[String(i + 1), 'n']]; ctx.labels.set(id, top, lines, 'lv ' + (st === 'pro-gate' ? 'pro' : st), { scale: 15, max: st === 'current' ? 68 : 44, min: 3 }); }
    }
    if (ctx.labels) for (const id of [...ctx.labels.items.keys()]) if (id.startsWith('lv') && !seen.has(id)) ctx.labels.remove(id);
    const c = at(clampIdx(opts.currentLevelIndex)), cs = levelState(clampIdx(opts.currentLevelIndex), opts), on = cs === 'current';
    rangoli.position.set(c.x, c.y + 0.08, c.z); beam.position.set(c.x, c.y, c.z); beam.visible = on; glow.position.set(c.x - Math.sign(c.x - pathX(c.z)) * 0.8, c.y + 2.4, c.z + 1.6); rangoli.visible = true;
    ctx.refreshShadows();
  }

  /* ---- what surrounds the path: skyline and drifting petals */
  const horizon = createHorizon(ctx), drift = createDrift(ctx, q.name === 'low' ? 36 : 80); scene.add(horizon.mesh, drift.mesh); drift.mesh.visible = !!ctx.motion;
  const wind = (ep) => drift.look(['himalaya', 'plateau'].includes(ep.biome) ? { colors: ['#ffffff', '#e4f0fa'], size: 0.045, fall: 0.6 } : ['shakti', 'kaliforest'].includes(ep.biome) ? { colors: ['#ff8a2a', '#ffc04a'], size: 0.035, fall: -0.45, glow: 1 } : { colors: petalColours(ep.flower), size: 0.075, fall: 0.35 });
  /** Golden Om on a dark ground, for a presiding deity whose picture Japam does not have. */
  let omTex = null; const emblem = () => omTex || (omTex = canvasTex(512, 512, (g, W) => {
    const bg = g.createRadialGradient(W / 2, W / 2, 20, W / 2, W / 2, W * 0.62); bg.addColorStop(0, '#b8321e'); bg.addColorStop(0.55, '#6d1420'); bg.addColorStop(1, '#2c0812'); g.fillStyle = bg; g.fillRect(0, 0, W, W); g.translate(W / 2, W * 0.53);
    for (let i = 0; i < 24; i++) { g.save(); g.rotate((i / 24) * Math.PI * 2); g.beginPath(); g.moveTo(0, -W * 0.27); g.quadraticCurveTo(W * 0.035, -W * 0.32, 0, -W * 0.37); g.quadraticCurveTo(-W * 0.035, -W * 0.32, 0, -W * 0.27); g.fillStyle = i % 2 ? '#ffd873' : '#f08a2a'; g.fill(); g.restore(); }
    const gd = g.createLinearGradient(0, -W * 0.18, 0, W * 0.18); gd.addColorStop(0, '#fff0b8'); gd.addColorStop(0.45, '#f7c24a'); gd.addColorStop(1, '#d98a24');
    g.fillStyle = '#2c0610'; g.translate(0, W * 0.008); drawOm(g, W * 0.185); g.translate(0, -W * 0.008); g.fillStyle = gd; drawOm(g, W * 0.185);
  }));

  /* ---- episodes streamed around the camera */
  const chunks = new Map(), life = createMenagerie(ctx); scene.add(life.group); let pending = 0;
  async function setDarshan(ch) {
    const id = tint() ? mode : ch.ep.art, d = createDarshan(ctx, 2.0); d.position.copy(ch.slot.p); d.rotation.y = ch.slot.ry; ch.group.add(d); ch.deity = id;
    const t = id ? await ctx.deityTex(id) : emblem(); if (t && chunks.get(ch.ep.id) === ch) d.userData.setTexture(t);
  }
  /** The name of the next destination on the board of the gate. */
  const nextName = (id) => opts.episodeName?.(id + 1) || EPISODES[id].name, nextWord = () => opts.text?.next || 'Next kshetra';
  function letter(ch) {
    const id = ch.ep.id; if (!ch.sign || id >= 100) return; const m = nameplate(...BOARD, nextWord(), nextName(id), q.name === 'low' ? 512 : 1024); m.position.copy(ch.sign.p); m.rotation.y = ch.sign.ry; ch.group.add(m);
    const old = ch.dispose; ch.dispose = () => { m.userData.dispose(); old(); };
  }
  function stream(sync) {
    const e = Math.floor(clampIdx(Math.round(view)) / 10) + 1, frac = view - (e - 1) * 10, want = [e]; if (frac > 1.2 && e < 100 && e * 10 <= maxIdx()) want.push(e + 1); if (frac < 2.2 && e > 1) want.push(e - 1);
    for (const [id, ch] of chunks) if (!want.includes(id) && Math.abs(id - e) > (want.length > 1 ? 0 : 1)) { ch.dispose(); chunks.delete(id); }
    for (const id of want) if (!chunks.has(id)) { if (!sync && pending > 0) return; const go = () => { pending = 0; if (dead || chunks.has(id)) return; const ch = buildEpisode(ctx, EPISODES[id - 1], { tint: tint(), life }); chunks.set(id, ch); scene.add(ch.group); setDarshan(ch); letter(ch); ctx.refreshShadows(); }; if (sync) go(); else { pending = 1; (window.requestIdleCallback || setTimeout)(go, { timeout: 120 }); return; } }
    if (ctx.labels) { ctx.labels.clear('ep'); for (const ch of chunks.values()) ctx.labels.set('epd' + ch.ep.id, ch.slot.top, [[tint() ? DEITIES[mode].name : ch.ep.deity, '']], 'who', { scale: 17, max: 42, min: 6 }); for (const id of chunks.keys()) if (id < 100 && id * 10 <= maxIdx()) { const z = -((id - 1) * 130) - GATE; ctx.labels.set('ep' + id, chunks.get(id).sign ? chunks.get(id).sign.p.clone().setY(chunks.get(id).sign.p.y - 0.75) : new THREE.Vector3(pathX(z), pathY(z) + 5.1, z), [[nextWord(), 'k'], [nextName(id), '']], 'ep', { max: 78, min: 30, scale: 30 }); } }
  }
  /* ---- a few fellow pilgrims walking the kerb */
  // Everyone keeps walking along the road at their own pace, whether seen or not, so scrolling away and back meets the same people again.
  // Those who fall out of the stretch around the traveller join it again at the far end, behind the camera or in the haze.
  const crowd = new Crowd(ctx, { man: 2, woman: 2, lady: 2, gent: 1, boy: 1, girl: 1 }), folk = [], TRAIL = 2.5, SPAN = AHEAD + TRAIL; let road = 0; scene.add(crowd.group);
  [['woman', '#c2185b', '#1f8a5b'], ['man', '#e98a1f', '#b3202c'], ['girl', '#d8452a', '#e8b93a'], ['lady', '#e0872a', '#8c2f5a'], ['gent', '#2a7a8c'], ['woman', '#1f8a5b', '#c21858'], ['boy', '#e8a92a', '#d8452a'], ['man', '#7a2fa0', '#e8b93a'], ['lady', '#2a62b8', '#e0872a']].slice(0, q.name === 'low' ? 5 : 9).forEach(([k, a, b], i) => { const side = i % 3 === 2 ? 1 : -1, v = 0.052 + ((i * 7) % 5) * 0.006; folk.push({ p: crowd.add(k, { mode: 'walk', a, b }), at: i * (SPAN / (q.name === 'low' ? 5 : 9)) + (i % 3) * 0.23, lane: side * (0.6 + ((i * 5) % 4) * 0.05), x: side * 0.62, dx: 0, v: v * -side, go: 1, want: 1, turn: 0, next: 9 + ((i * 11) % 17), seed: i }); });
  function pilgrims(dt) {
    road += dt; const far = maxIdx(), from = view - TRAIL;
    for (const f of folk) { // now and then someone stops, turns to look at the land or to fold their hands, and walks on
      if (road > f.next) { f.want = f.want ? 0 : 1; const n = f.count = (f.count || 0) + 1, k = Math.abs(Math.sin(n * 12.9 + f.seed * 78.2) * 437.5) % 1; f.next = road + (f.want ? 14 + k * 26 : 4 + k * 4); f.pray = !f.want && k > 0.45; f.side = f.want ? 0 : (f.lane > 0 ? 1 : -1) * (0.7 + k * 0.6); }
      f.go = THREE.MathUtils.damp(f.go, f.want, 2.4, dt); if (f.go < 0.004) f.go = 0; f.at += f.v * f.go * dt; f.w = (((f.at - from) % SPAN) + SPAN) % SPAN;
    }
    for (const f of folk) {
      let lane = f.lane; for (const g of folk) if (g !== f) { const d = (g.w - f.w) * STEP * Math.sign(f.v); if (Math.sign(g.v) === Math.sign(f.v) && Math.abs(d) < 3.2 && Math.abs(g.lane - f.lane) < 0.5) { const apart = Math.abs(g.x) - Math.abs(f.x), quick = Math.abs(apart) > 0.22 ? apart > 0 : Math.abs(f.v * f.want) > Math.abs(g.v * g.want) || (f.v * f.want === g.v * g.want && f.seed > g.seed); lane = Math.sign(f.lane) * (quick ? 0.25 : 0.94); } } // step aside to pass, never through one another
      f.dx = THREE.MathUtils.damp(f.dx, THREE.MathUtils.clamp((lane - f.x) * 0.9, -0.32, 0.32) * f.go, 3, dt); f.x += f.dx * dt;
      const p = f.p, l = from + f.w, z = -l * STEP, fwd = Math.sign(f.v), sx = pathX(z - 0.5 * fwd) - pathX(z + 0.5 * fwd), run = Math.max(0.35, Math.abs(f.v) * STEP); // the way ahead, and a little sideways while passing
      f.turn = THREE.MathUtils.damp(f.turn, f.go < 0.25 && !f.want ? f.side * fwd * -1 : 0, 1.7, dt);
      f.s ??= p.s; p.s = f.s * Math.min(1, (SPAN - f.w) * 2.5); p.hidden = l < -0.6 || l > far + 0.6 || l < view - 1.1; p.x = pathX(z) + f.x; p.y = pathY(z) + 0.09; p.z = z; p.ry = Math.atan2(sx + f.dx / run, -fwd) + f.turn;
      const still = !f.go && Math.abs(f.turn - f.side * -fwd) < 0.05; f.hands = THREE.MathUtils.damp(f.hands || 0, still && f.pray && road < f.next - 0.9 ? 1 : 0, 4, dt); p.blend = f.hands; p.mode = f.hands > 0.01 ? 'namaste' : 'walk'; crowd.put(p);
    }
  }
  let dead = false, epNow = 0;
  function light(jump) { const e = Math.floor(clampIdx(Math.round(view)) / 10) + 1; if (e === epNow && !jump) return; const first = !epNow; epNow = e; const pal = PALETTES[EPISODES[e - 1].light]; if (first || jump) ctx.atmo.set(pal); else ctx.atmo.to(pal, ctx.motion ? 4 : 0.01); horizon.set(EPISODES[e - 1], first || jump || !ctx.motion ? 0 : 4); wind(EPISODES[e - 1]); ctx.emit('episode', { episodeId: e, name: EPISODES[e - 1].name, firstLevelIndex: (e - 1) * 10 }); }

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
    drift.follow(eye);
    if (ctx.atmo.follow(V.set(look.x, look.y, z - 5))) ctx.refreshShadows();
  }
  stream(true); light(true); layoutMarkers(true); placeCamera(0);
  if (opts.manual) stream(true);
  scene.traverse((o) => { if (o.isMesh && o.name === 'water') o.renderOrder = -1; });

  return {
    interactive: true,
    update(dt, t) {
      if (!held) {
        if (Math.abs(vel) > 0.02 && !walking) { goal = clampIdx(goal + vel * dt); vel *= Math.exp(-dt * 3.2); }
        const d = goal - view, sp = walking ? Math.min(1.5, Math.max(0.35, Math.abs(d) * 1.1)) : 99;
        if (!ctx.motion) view = goal; else if (Math.abs(d) < 0.002) { view = goal; if (walking) { walking = false; vel = 0; ctx.emit('arrived', { levelIndex: Math.round(goal) }); } } else view += walking ? Math.sign(d) * Math.min(Math.abs(d), sp * dt) : d * Math.min(1, dt * 9);
        if (walking) vel = Math.sign(d) * 0.1; yaw *= Math.exp(-dt * 1.4);
      } else view += (goal - view) * Math.min(1, dt * 14);
      stream(); light(); layoutMarkers(); pilgrims(ctx.motion ? dt : 0); horizon.update(dt); placeCamera(t); life.update(ctx.motion ? dt : 0, t, ctx.camera);
      glow.intensity = 9 + (ctx.motion ? Math.sin(t * 5.3) * 2 + Math.sin(t * 11.7) * 1.4 : 0); if (ctx.motion) rangoli.rotation.y = t * 0.08;
    },
    press(x, y, down) { held = down; if (down) { vel = 0; walking = false; } },
    drag(dx, dy) { const k = 6.5 / ctx.size.h; goal = Math.max(0, Math.min(maxIdx(), goal + dy * k)); vel = THREE.MathUtils.clamp(dy * k * 55, -9, 9); yaw = THREE.MathUtils.clamp(yaw - dx * 0.0022, -0.6, 0.6); },
    release() {}, wheel(d) { goal = clampIdx(goal + d * 0.004); }, pinch(k) { zoom = THREE.MathUtils.clamp(zoom / k, 0.75, 1.5); },
    hotspots: () => slots.map((s) => ({ id: `yatra.level.${s.i + 1}`, pos: s.pos, top: s.top, r: 1.25, slot: s, data: { levelIndex: s.i, state: s.st }, silent: true })),
    motionChanged() { drift.mesh.visible = !!ctx.motion; },
    tap({ slot: s }) { vel = 0; if (['current', 'completed', 'pro-gate'].includes(s.st)) { ctx.bursts.emit(s.pos, { count: ctx.motion ? 26 : 0, colors: [0xff9d1c, 0xffd75a, 0xff5f7e], up: 2.4, spread: 1.5, size: 0.16 }); ctx.emit('selectLevel', { levelIndex: s.i, mode, state: s.st, proGated: s.st === 'pro-gate' }); } else ctx.emit('lockedLevel', { levelIndex: s.i, mode, state: s.st }); },
    setProgress(p) {
      if (p.mode && p.mode !== mode) { mode = p.mode; for (const [id, ch] of chunks) { ch.dispose(); chunks.delete(id); } if (p.currentLevelIndex === undefined) { layoutMarkers(true); stream(true); } }
      const n = clampIdx(opts.currentLevelIndex);
      if (n !== cur || p.currentLevelIndex !== undefined) { const far = Math.abs(n - view) > 14; cur = n; goal = n; if (far || p.instant) { view = n; walking = false; light(true); } else walking = true; }
      stream(true); layoutMarkers(true); ctx.emit('progress', { currentLevelIndex: n, mode });
    },
    focus(name) { const m = /^yatra\.(level|episode)\.(\d+)$/.exec(name); if (!m) { if (name !== 'yatra.current') return false; goal = clampIdx(opts.currentLevelIndex); } else goal = clampIdx(m[1] === 'level' ? m[2] - 1 : (m[2] - 1) * 10); if (Math.abs(goal - view) > 14) { view = goal; light(true); stream(true); layoutMarkers(true); } else walking = true; return true; },
    anchorNames: () => ['yatra.current', ...slots.map((s) => `yatra.level.${s.i + 1}`)],
    anchorPos(n) { const i = n === 'yatra.current' ? clampIdx(opts.currentLevelIndex) : +(/^yatra\.level\.(\d+)$/.exec(n)?.[1] ?? 0) - 1; const s = slots.find((x) => x.i === i); return s ? s.top : null; },
    api: { get viewIndex() { return view; }, chunks },
    dispose() { dead = true; life.dispose(); horizon.dispose(); drift.dispose(); omTex?.dispose(); crowd.dispose(); for (const ch of chunks.values()) ch.dispose(); },
  };
}
