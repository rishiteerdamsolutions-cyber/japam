// Brings the animals and birds to life: they walk, graze, look round, swim, strut, take off, land and soar.
// One draw call per kind. The joints are turned on the GPU (see `rig`), the behaviour is decided here.
import * as THREE from './three.js';
import { creature, ANIMALS, BIRDS } from './creatures.js';
import { canvasTex } from './materials.js';
import { Space } from './space.js';

const PI = Math.PI, TAU = PI * 2, V = THREE.Vector3, clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp;
const turn = (a, b, k) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return a + clamp(d, -k, k); };
const off = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; }; // signed
const gap = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return Math.abs(d); };

// act: stride phase, stride size, neck pitch, neck yaw | mood: seed, head pitch, fan or wing lift, unused | pose: body tilt, hip height, 0, spine curve | gait: sideways bend of the body, lift with each step
const DUTY = 0.64; // share of a step that a foot spends on the ground
const RIG = `
attribute vec4 rigA; attribute vec4 rigB; attribute vec4 rigC; attribute vec4 act; attribute vec4 mood; attribute vec4 pose; attribute vec4 gait; uniform float uTime;
vec2 rt(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(v.x*c - v.y*s, v.x*s + v.y*c); }
void rig(inout vec3 p, inout vec3 n){
  int k = int(rigA.x + .5); float sd = mood.x, sx = p.x < 0. ? -1. : 1.;
  if (k == 1) {
    // on the ground a foot goes back exactly as fast as the body goes forward; then it is picked up and swung ahead
    float cy = fract((act.x + rigB.z) / 6.283185), st = cy / DUTY, sw = clamp((cy - DUTY) / (1. - DUTY), 0., 1.), f = cy < DUTY ? 1. - 2.*st : -cos(3.14159*sw), lift = sin(3.14159*pow(sw, .8));
    float bend = act.y * 2. * rigB.w * lift * smoothstep(rigB.x + .05*rigA.z, rigB.x - .05*rigA.z, p.y), k1 = smoothstep(rigA.z, rigA.z*.72, p.y);
    p.yz = rt(p.yz - rigB.xy, bend) + rigB.xy; n.yz = rt(n.yz, bend);
    float a = -atan(tan(act.y) * f), reach = mix(1., 1./cos(a), k1*(1. - lift)); a *= k1; vec2 h = vec2(rigA.z*.92, rigA.w); p.yz = rt(p.yz - h, a)*vec2(reach, reach) + h; n.yz = rt(n.yz, a);
  } else if (k == 3) {
    float w = rigA.y, a = (sin(uTime*1.7 + sd)*.32 + sin(uTime*4.1 + sd*2.)*.12*smoothstep(.2, .9, sin(uTime*.37 + sd))) * w, b = sin(uTime*1.1 + sd*1.7)*.07*w; vec2 o = rigA.zw;
    p.xz = rt(vec2(p.x, p.z - o.y), a) + vec2(0., o.y); n.xz = rt(n.xz, a); p.yz = rt(p.yz - o, b) + o;
  } else if (k == 4) {
    float f = act.y * sin(act.x) + mood.z, g = act.y * .75 * sin(act.x - .95) + mood.z*.3, X = abs(p.x); vec2 q = vec2(X, p.y);
    float o = smoothstep(rigB.x - .06, rigB.x + .06, X); vec2 e = vec2(rigB.x, rigA.w); q = mix(q, rt(q - e, g) + e, o); vec2 m = vec2(abs(n.x) * sign(n.x*sx), n.y); m = rt(m, g*o);
    float i = smoothstep(0., rigA.z, X); vec2 r0 = vec2(rigA.z, rigA.w); q = mix(q, rt(q - r0, f) + r0, i); m = rt(m, f*i); p.xy = vec2(q.x*sx, q.y); n.xy = vec2(m.x*sx, m.y); p.z -= abs(act.y) * .06 * cos(act.x) * i * X;
  } else if (k == 5) {
    float w = rigA.y, a = (sin(uTime*.8 + sd)*.34 - .06) * w*w + mood.y*w, b = sin(uTime*.57 + sd*2.)*.36 * w*w; vec2 o = rigA.zw; p.yz = rt(p.yz - o, a) + o; n.yz = rt(n.yz, a); p.xy = rt(vec2(p.x, p.y - o.x), b) + vec2(0., o.x);
  } else if (k == 6) {
    float X = max(0., abs(p.x) - rigA.z), f = rigA.y > 1.2 ? sin(uTime*1.5 + sd)*.42 : sin(uTime*13. + sx)*.35*smoothstep(.93, 1., sin(uTime*.9 + sd*1.3 + sx)); p.z += X*f; p.x -= sx*X*f*f*.3; n.xz = rt(n.xz, f*sx*.8);
  } else if (k == 7) {
    float o = mood.w, a = rigB.x, r = rigB.y, s = smoothstep(0., 1., o), A = a + sin(uTime*34. + a*9.)*.012*s; vec3 c = normalize(vec3(sin(a)*.1, -.17 - rigB.w*.01, -1.)), d = normalize(vec3(sin(A), cos(A) + .06, -.3)), dir = normalize(mix(c, d, s) + vec3(0., .55, 0.)*s*(1. - s));
    float dome = (.05 + .075*smoothstep(0., .7, r) - .011*rigB.w) * (1. - s); vec3 across = normalize(mix(vec3(cos(a), -sin(a)*.8, 0.), vec3(cos(A), -sin(A), 0.), s));
    p = vec3(0., rigA.z, rigA.w) + dir*r + across*rigB.z + vec3(sin(a)*1.25, cos(a)*.75 - .35, 0.)*dome; p.z += .012*rigB.w*s; p.y = max(p.y, .02 + .012*cos(a) + .003*rigB.w);
    n = normalize(mix(vec3(sin(a)*.8, 1., .1), vec3(-.25*sin(a), .35, .9), s));
  } else if (k == 8) {
    float a = -.42*smoothstep(-.2, .5, sin(uTime*1.3 + sd))*(.8 + .2*sin(uTime*9.)); p.yz = rt(p.yz - rigA.zw, a) + rigA.zw; n.yz = rt(n.yz, a);
  } else if (k == 9) {
    float X = max(0., abs(p.x) - .28), ph = act.x + rigB.z; p.z -= X * .9 * act.y * sin(ph) * 2.; p.y += X * .5 * act.y * max(0., cos(ph)) * 2.;
  } else if (k == 10) {
    float z = p.z, t = min(0., z + .1); p.y -= pose.w*z*z*.5; n.z += pose.w*z*n.y; p.y += sin(uTime*7. + sd)*.12*t*t;
  }
  if (rigC.x > 0.) {
    if (rigC.w > 0.) { float w = rigC.w; p.yz = rt(p.yz - rigB.xy, mood.y*w) + rigB.xy; n.yz = rt(n.yz, mood.y*w); vec2 q = rt(vec2(p.x, p.z - rigB.y), act.w*.55*w); p.x = q.x; p.z = q.y + rigB.y; n.xz = rt(n.xz, act.w*.55*w); }
    float w = rigC.x, a = act.z*w, b = act.w*.6*w; vec2 q = rt(vec2(p.x, p.z - rigC.z), b); p.x = q.x; p.z = q.y + rigC.z; n.xz = rt(n.xz, b); p.yz = rt(p.yz - rigC.yz, a) + rigC.yz; n.yz = rt(n.yz, a); p.y -= pose.z*w;
  }
  if (k != 1) p.y += gait.y * (1. - cos(2.*act.x)) * .5;
  if (gait.x != 0.) { float q = gait.x * p.z; p.x += q*p.z*.5; p.z -= sin(q)*p.x; n.xz = vec2(n.x*cos(q) + n.z*sin(q), n.z*cos(q) - n.x*sin(q)); } // the spine follows the curve that is walked
  if (k != 1 && pose.x != 0.) { vec2 h = vec2(pose.y, 0.); p.yz = rt(p.yz - h, pose.x) + h; n.yz = rt(n.yz, pose.x); }
}`;

export function createMenagerie(ctx) {
  const space = new Space(), low = ctx.q.name === 'low', detail = low ? 0.62 : 1, group = new THREE.Group(), kinds = new Map(), herds = new Set(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(0, 0, 0, 'YXZ'), p4 = new V(), s4 = new V(), col = new THREE.Color(); group.name = 'menagerie';
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => { s.uniforms.uTime = ctx.uniforms.uTime; s.vertexShader = RIG.replaceAll('DUTY', DUTY.toFixed(2)) + '\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 rigP = position, objectNormal = normal; rig(rigP, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = rigP;'); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb * (ambientLightColor + vec3(.25)), .2);\n#include <opaque_fragment>'); };
  mat.customProgramCacheKey = () => 'jp-menagerie';
  // soft contact shadow, one draw call for all
  const CAP = 96, blob = canvasTex(64, 64, (g, W) => { const r = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.62)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, W, W); });
  const shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: blob, color: '#120a08', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), CAP); shade.frustumCulled = false; shade.name = 'contact'; shade.count = 0; group.add(shade);

  function kindOf(key, need = 12) {
    let k = kinds.get(key); if (k && k.cap >= need) return k; const src = creature(key, detail), g = new THREE.BufferGeometry(); for (const n in src.attributes) g.setAttribute(n, src.attributes[n]); g.setIndex(src.index); g.userData = src.userData; g.boundingBox = src.boundingBox;
    if (k) { group.remove(k.mesh); k.mesh.dispose(); k.mesh.geometry.dispose(); } const cap = Math.max(need + 4, 12), a = {}; for (const n of ['act', 'mood', 'pose', 'gait']) { a[n] = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a[n]); }
    const mesh = new THREE.InstancedMesh(g, mat, cap); mesh.setColorAt(0, col.set('#fff')); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0; mesh.name = 'life:' + key; mesh.receiveShadow = !!ctx.q.shadow; group.add(mesh); k = { key, mesh, cap, a, meta: src.userData, n: 0 }; kinds.set(key, k); return k;
  }
  let eye = null, shadeN = 0; const fwd = new V();
  /** Put one creature on screen for this frame. */
  function show(key, o) {
    const dx = o.x - eye.x, dz = o.z - eye.z, d2 = dx * dx + dz * dz; if (d2 > (o.far || 82) ** 2 || dx * fwd.x + dz * fwd.z < -5) return; let k = kinds.get(key) || kindOf(key); if (k.n >= k.cap) { const n = k.n; const old = k; k = kindOf(key, k.cap * 2); k.n = n; for (const j of ['act', 'mood', 'pose', 'gait']) k.a[j].array.set(old.a[j].array); k.mesh.instanceMatrix.array.set(old.mesh.instanceMatrix.array); for (let i = 0; i < n; i++) { old.mesh.getColorAt(i, col); k.mesh.setColorAt(i, col); } }
    const i = k.n++, s = o.s || 1; m4.compose(p4.set(o.x, o.y, o.z), q4.setFromEuler(e4.set(o.pitch || 0, o.ry, o.roll || 0)), s4.set(s, s, s)); k.mesh.setMatrixAt(i, m4); k.mesh.setColorAt(i, o.tone || WHITE);
    k.a.act.setXYZW(i, o.phase || 0, o.amp || 0, o.neck || 0, o.yaw || 0); k.a.mood.setXYZW(i, o.seed || 0, o.head || 0, o.open || 0, o.fan || 0); k.a.pose.setXYZW(i, o.tilt || 0, k.meta.hip, (k.meta.reach || 0) * clamp((o.head || 0) / (k.meta.head || 9), 0, 1) * clamp((o.neck || 0) / (k.meta.neck || 9), 0, 1), o.curve || 0); k.a.gait.setXYZW(i, o.bend || 0, o.lift || 0, 0, 0);
    if (o.ground !== undefined && shadeN < CAP && d2 < 2600) { const h = Math.max(0, o.y - o.ground), f = 1 - h / 3.5; if (f > 0.1) { m4.compose(p4.set(o.x, o.ground + 0.045, o.z), q4.setFromEuler(e4.set(o.pitch || 0, o.ry, 0)), s4.set(k.meta.wid * s * 1.75 * f, 1, k.meta.len * s * 1.5 * f)); shade.setMatrixAt(shadeN++, m4); } }
  }
  const WHITE = new THREE.Color(1, 1, 1);

  /* ------------------------------------------------ on the ground */
  /** One creature that lives in an area. o: { key, x, z, s, ry, area {x, z, rx, rz}, H(x, z), ok(x, z), calm } */
  function beast(o, r) {
    const k = o.key.split('/')[0], sit = o.key.endsWith('/sit'), meta = kindOf(o.key).meta, [, speed] = ANIMALS[k], cat = k === 'lion' || k === 'tiger', heavy = k === 'elephant' || k === 'airavata', stay = o.calm || sit || k === 'serpent' || !speed, amp = heavy ? 0.24 : k === 'turtle' ? 0.5 : 0.36, long = meta.len * o.s, R = long * (k === 'squirrel' || k === 'turtle' ? 0.45 : heavy ? 0.62 : 0.8), hop = k === 'squirrel', t0 = 0.92 + r() * 0.12;
    Object.assign(o, { seed: r() * 40, phase: r() * TAU, amp: 0, neck: 0, head: 0, yaw: 0, y: o.H(o.x, o.z), ry: o.ry ?? r() * TAU, st: 'look', until: r() * 3, look: 0, v: 0, w: 0, bend: 0, fail: 0, tone: new THREE.Color(t0, t0 * (0.98 + r() * 0.03), t0 * (0.96 + r() * 0.04)) }); let py = o.y; o.ground = o.y;
    const settle = () => { const l = meta.len * o.s * 0.4, s = Math.sin(o.ry) * l, c = Math.cos(o.ry) * l; o.pitch = clamp(Math.atan2(o.H(o.x - s, o.z - c) - o.H(o.x + s, o.z + c), 2 * l), -0.3, 0.3); }; if (!stay) settle();
    const solid = (x, z) => space.wall(x, z) || Math.abs(o.H(x, z) - o.H(o.x, o.z)) > 1.1, free = (x, z) => o.ok(x, z) && !solid(x, z) && (o.mates || []).every((m) => m === o || Math.hypot((m.tx ?? m.x) - x, (m.tz ?? m.z) - z) > long * 1.05);
    /** Walk the curve in thought first: does it arrive, on open ground all the way? A four-legged animal cannot turn on the spot. */
    const reach = (tx, tz, rad) => { let x = o.x, z = o.z, h = o.ry, inWall = solid(x, z); const ds = long * 0.22; for (let i = 0; i < 60; i++) { const d = Math.hypot(tx - x, tz - z); if (d < ds * 1.4) return true; h = turn(h, Math.atan2(tx - x, tz - z), ds / rad); x += Math.sin(h) * ds; z += Math.cos(h) * ds; const f = long * 0.45, now = solid(x + Math.sin(h) * f, z + Math.cos(h) * f); if ((now && !inWall) || !o.ok(x, z)) return false; if (!now) inWall = false; } return false; };
    // the herd is placed before the land is finished: whoever stands in a trunk or wall begins on the nearest open ground
    const settleIn = () => { o.placed = true; if (stay || !space.wall(o.x, o.z)) return; for (let q = 1; q < 40; q++) { const a = q * 2.4, d = 0.45 * Math.sqrt(q) + 0.5, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d; if (o.ok(x, z) && !space.wall(x, z) && !(o.mates || []).some((m) => m !== o && Math.hypot(m.x - x, m.z - z) < long * 0.8)) { o.x = x; o.z = z; py = o.H(x, z); o.y = o.ground = py; return; } } };
    o.step = (dt, t) => {
      if (!o.placed) settleIn();
      if (t > o.until) {
        const d = r(); if (o.st === 'walk') { o.st = 'look'; o.tx = undefined; }
        else if (!stay && d < (cat ? 0.8 : hop ? 0.85 : 0.62)) {
          const tight = o.fail > 2 ? 0.45 : 1; let ok = false; for (let i = 0; i < 9 && !ok; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 1.45, x = o.area.x + Math.cos(a) * q * o.area.rx, z = o.area.z + Math.sin(a) * q * o.area.rz; if (Math.hypot(x - o.x, z - o.z) < long * 0.9 || !free(x, z) || !reach(x, z, R * tight)) continue; o.tx = x; o.tz = z; o.R = R * tight; o.st = 'walk'; o.until = t + 26; ok = true; } o.fail = ok ? 0 : o.fail + 1;
        }
        if (o.st !== 'walk') { o.st = !cat && !heavy && !o.calm && k !== 'monkey' && k !== 'serpent' && r() < 0.68 ? 'graze' : 'look'; o.until = t + (hop ? 1 + r() * 2 : o.st === 'graze' ? 5 + r() * 6 : 2 + r() * 3.5); }
        o.look = (r() * 2 - 1) * (o.calm ? 0.35 : 0.75);
      }
      let go = 0, want = 0, lead = 0;
      if (o.st === 'walk') {
        const dx = o.tx - o.x, dz = o.tz - o.z, d = Math.hypot(dx, dz), e = off(o.ry, Math.atan2(dx, dz)); lead = clamp(e, -0.8, 0.8);
        const near = (o.mates || []).some((m) => { if (m === o) return false; const ex = m.x - o.x, ez = m.z - o.z, q = Math.hypot(ex, ez); return q < long * 1.35 && (ex * Math.sin(o.ry) + ez * Math.cos(o.ry)) / q > 0.4; });
        if (near || d < 0.12 + 0.2 * long || (d < o.R * 1.2 && Math.abs(e) > 1.25)) { o.st = 'look'; o.until = t + 1 + r() * 2.5; o.tx = undefined; }
        else { go = speed * (1 - 0.4 * Math.min(1, Math.abs(e) / 1.4)) * Math.min(1, d * 1.1 / long + 0.25); want = clamp(e * 2.4, -1, 1); }
      }
      // the turn comes from walking along a curve, begins and ends gently, and the spine bends with it
      o.v = damp(o.v, go, heavy ? 1.6 : 2.6, dt); o.w = damp(o.w, want / (o.R || R), 2.2, dt); const w = Math.min(1, o.v / speed || 0);
      if (o.v > 0.004) { o.ry += o.w * o.v * dt; o.x += Math.sin(o.ry) * o.v * dt; o.z += Math.cos(o.ry) * o.v * dt; py = o.H(o.x, o.z); settle(); }
      o.bend = damp(o.bend, clamp(o.w * o.s * Math.min(1, w * 2), -0.75 / meta.len, 0.75 / meta.len) + (o.st === 'look' ? o.look * 0.16 / meta.len : 0), 2.6, dt); if (k === 'turtle') o.bend = 0; o.roll = -o.w * o.v * o.v * 0.12;
      o.amp = amp * Math.min(1, w * 2.2) * Math.max(0.6, w); if (o.v > 0.004) o.phase += (TAU * o.v * dt * DUTY) / (2 * meta.hip * 0.92 * o.s * Math.tan(Math.max(0.05, o.amp)) * (k === 'turtle' ? 3 : 1)); o.lift = hop ? 0 : o.amp * meta.hip * 0.05;
      o.ground = damp(o.ground, py, 10, dt); o.y = o.ground + (hop ? Math.abs(Math.sin(o.phase * 0.5)) * o.amp * meta.hip * o.s * 0.7 : 0);
      const gz = o.st === 'graze' ? 1 : 0, chew = gz ? Math.sin(t * 2.3 + o.seed) * 0.05 : 0; o.neck = damp(o.neck, gz * (meta.neck || 0) + chew + (o.st === 'walk' ? Math.sin(o.phase * 2) * 0.03 + 0.06 : Math.sin(t * 0.9 + o.seed) * 0.025), 2.3, dt); o.head = damp(o.head, gz * (meta.head || 0), 2.3, dt); o.yaw = damp(o.yaw, o.st === 'look' ? o.look : o.st === 'graze' ? o.look * 0.3 : lead, o.st === 'walk' ? 2.6 : 1.7, dt); // the head turns first
      if (k === 'serpent') { o.yaw = Math.sin(t * 0.7 + o.seed) * 0.5; o.neck = Math.sin(t * 1.1) * 0.12; }
    };
    o.draw = () => show(o.key, o); return o;
  }

  /* ------------------------------------------------ birds that come and go */
  /** o: { kind, x, y, z, s, home 'ground' | 'water' | 'perch', area, H, ok, ry, first } */
  function bird(o, r) {
    const k = o.kind, B = BIRDS[k], meta = kindOf(k).meta, water = o.home === 'water', perch = o.home === 'perch', pea = k === 'peacock', beat = B[6], tiny = meta.hip < 0.12, sp = tiny ? 0.35 : 0.42, amp = 0.42, stride = (2 * Math.max(0.05, meta.hip) * 0.92 * o.s * Math.tan(amp)) / DUTY, t0 = 0.95 + r() * 0.1;
    Object.assign(o, { seed: r() * 40, phase: r() * TAU, amp: 0, neck: 0, head: 0, yaw: 0, open: 0, tilt: 0, st: 'look', until: r() * 2.5, next: (o.first ? 5 : 11) + r() * 12, v: 0, tone: new THREE.Color(t0, t0, t0), fan: 0 }); const F = { far: 90, s: o.s * 1, seed: o.seed, tone: o.tone }; if (!perch && !water) o.y = o.H(o.x, o.z); let base = o.y; if (pea && o.first) { o.st = 'fan'; o.until = 9; o.fan = 1; o.next = 26; }
    const perchAt = { x: o.x, y: o.y, z: o.z, ry: o.ry };
    /** A way up and round and down again that touches nothing. If there is none now, the bird stays and tries later. */
    function takeOff(t) { for (let i = 0; i < 14; i++) if (route(t, 1 + i * 0.09)) return; o.next = t + 5 + r() * 5; }
    function route(t, grow) {
      const a = o.ry + (r() - 0.5) * 0.8, R = pea ? 4.5 : 5 + r() * 4, sd = r() < 0.5 ? 1 : -1; let bx = perchAt.x, bz = perchAt.z, by = perchAt.y;
      if (!perch && !water) for (let i = 0; i < 10; i++) { const q = r() * TAU, u = Math.sqrt(r()), x = o.area.x + Math.cos(q) * u * o.area.rx, z = o.area.z + Math.sin(q) * u * o.area.rz; if (o.ok(x, z) && !space.wall(x, z)) { bx = x; bz = z; by = o.H(x, z); break; } } if (water) { bx = o.area.x; bz = o.area.z; }
      const f = [Math.sin(a), Math.cos(a)], n = [f[1] * sd, -f[0] * sd], h = (pea ? 2.3 : 3 + r() * 2.5) * grow, pt = (u, v, y) => new V(o.x + f[0] * u * R + n[0] * v * R, y, o.z + f[1] * u * R + n[1] * v * R);
      const path = new THREE.CatmullRomCurve3([new V(o.x, o.y, o.z), pt(0.55, 0.06, o.y + h * 0.5), pt(1.25, 0.6, o.y + h), pt(1.0, 1.5, o.y + h * 1.12), pt(0.05, 1.7, o.y + h), pt(-0.75, 1.0, Math.max(o.y, by) + h * 0.7), new V(bx + (pt(-0.75, 1, 0).x - bx) * 0.3, by + h * 0.24, bz + (pt(-0.75, 1, 0).z - bz) * 0.3), new V(bx, by, bz)], false, 'centripetal'); path.arcLengthDivisions = 60; for (let i = 1; i < 44; i++) { const p = path.getPoint(i / 44), top = space.raw(p.x, p.z), a0 = Math.hypot(p.x - o.x, p.z - o.z), a1 = Math.hypot(p.x - bx, p.z - bz); if (top > p.y - 0.35 && !(a0 < (perch ? 1.6 : 0.9) || a1 < (perch ? 1.6 : 0.9))) return false; if (p.y < o.H(p.x, p.z) + 0.3 && a0 > 1 && a1 > 1) return false; } o.path = path; o.len = o.path.getLength(); o.u = 0; o.st = 'fly'; o.fv = 1.2; o.flap = 0; F.ry = o.ry; F.roll = 0; return true;
    }
    o.step = (dt, t) => {
      if (o.st === 'fly') {
        o.fv = damp(o.fv, o.u > 0.86 ? 1.5 : pea ? 4.6 : 5.6, 2.2, dt); o.u = Math.min(1, o.u + (o.fv * dt) / o.len); const p = o.path.getPointAt(o.u, p4), T = o.path.getTangentAt(Math.min(0.999, o.u)); F.x = p.x; F.y = p.y + 0.12 * o.s; F.z = p.z; const a = Math.atan2(T.x, T.z), was = F.ry; F.ry = turn(F.ry, a, dt * 4.5); const rate = dt ? clamp(((F.ry - was) / dt) * 0.32, -0.55, 0.55) : 0; F.roll = damp(F.roll || 0, -rate, 5, dt); F.pitch = clamp(-T.y * 0.7, -0.5, 0.35) - (o.u > 0.88 ? (o.u - 0.88) * 5 : 0);
        o.flap += dt * TAU * beat * (o.u < 0.2 || o.u > 0.85 ? 1.15 : 0.85); const glide = o.u > 0.35 && o.u < 0.8 && Math.sin(o.u * 26) > 0.35; F.phase = o.flap; F.amp = damp(F.amp || 0.6, glide ? 0.06 : 0.72, 6, dt); F.open = 0.16; F.ground = o.H(F.x, F.z);
        if (o.u >= 1) { o.x = o.path.points[7].x; o.z = o.path.points[7].z; o.y = perch || water ? perchAt.y : o.H(o.x, o.z); base = o.y; o.ry = F.ry; o.st = 'look'; o.until = t + 1.5 + r() * 2; o.next = t + (pea ? 22 : perch ? 10 : 14) + r() * 16; o.land = 1; o.tx = undefined; } return;
      }
      o.land = damp(o.land || 0, 0, 5, dt);
      if (t > o.next && o.st !== 'fan' && !o.stay) return takeOff(t);
      if (t > o.until) { const d = r(); o.tx = undefined; if (perch) { o.st = d < 0.3 ? 'preen' : 'look'; o.until = t + 1 + r() * 2.5; o.look = (r() * 2 - 1) * 1.1; } else if (pea && d < 0.3 && o.first) { o.st = 'fan'; o.until = t + 8 + r() * 6; } else if (d < 0.55) { for (let i = 0; i < 6; i++) { const a = r() * TAU, q = Math.sqrt(r()), x = o.area.x + Math.cos(a) * q * o.area.rx, z = o.area.z + Math.sin(a) * q * o.area.rz; if (!o.ok(x, z) || space.wall(x, z) || space.wall((x + o.x) / 2, (z + o.z) / 2) || (o.mates || []).some((m) => m !== o && Math.hypot((m.tx ?? m.x) - x, (m.tz ?? m.z) - z) < meta.len * o.s * 1.1)) continue; o.tx = x; o.tz = z; o.st = 'walk'; o.until = t + 9; break; } } else { o.st = d < 0.85 ? 'peck' : 'look'; o.until = t + 1.5 + r() * 3; o.look = (r() * 2 - 1) * 0.9; } }
      let go = 0; if (o.st === 'walk' && o.tx !== undefined) { const dx = o.tx - o.x, dz = o.tz - o.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz); if (d < 0.12) { o.st = 'look'; o.until = t + 0.6 + r(); } else { o.spin = damp(o.spin || 0, clamp(off(o.ry, a) * 3, -1, 1) * (water ? 0.9 : tiny ? 3 : 1.7), 5, dt); go = (water ? 0.26 : sp) * (gap(o.ry, a) < 1 ? 1 : 0.45) * Math.min(1, d * 3 + 0.2); } } else o.spin = damp(o.spin || 0, 0, 6, dt); o.ry += o.spin * dt; if (!water && !perch) { o.phase += Math.abs(o.spin) * dt * 2.2; o.bend = damp(o.bend || 0, pea ? 0 : clamp(o.spin * 0.12 / meta.len, -0.4 / meta.len, 0.4 / meta.len), 4, dt); }
      if (perch) o.ry = turn(o.ry, perchAt.ry, dt * 1.6); if (o.st === 'fan') o.ry += Math.sin(t * 0.5 + o.seed) * dt * 0.28;
      o.v = damp(o.v, go, 4, dt); if (o.v > 0.004) { o.x += Math.sin(o.ry) * o.v * dt; o.z += Math.cos(o.ry) * o.v * dt; if (!water) { o.phase += (TAU * o.v * dt) / Math.max(0.05, stride); base = o.H(o.x, o.z); } } o.amp = water ? 0 : amp * Math.min(1, Math.max(o.v / sp, Math.abs(o.spin || 0) * 0.16)); o.y = water ? base + Math.sin(t * 1.1 + o.seed) * 0.012 : perch ? base : damp(o.y, base, 14, dt); if (!perch && !water) o.ground = o.y;
      const dip = o.st === 'peck' ? 0.5 + 0.5 * Math.sin(t * (tiny ? 5 : 3) + o.seed) : 0, dn = o.st === 'peck' ? (water ? 0.55 : 0.72 + 0.28 * dip) : 0, bob = o.st === 'walk' && !water ? Math.sin(o.phase * 2) * 0.13 : 0; o.neck = damp(o.neck, dn * (meta.neck || 0) + bob + (o.st === 'preen' ? 0.5 : 0), 7, dt); o.head = damp(o.head, dn * (meta.head || 0) - bob, 7, dt); o.yaw = damp(o.yaw, o.st === 'preen' ? 1.9 * Math.sign(o.look || 1) : o.st === 'look' ? o.look || 0 : 0, 6, dt); o.tilt = damp(o.tilt, o.st === 'peck' && !water && !pea ? 0.35 : 0, 5, dt) - 0; o.fan = damp(o.fan, o.st === 'fan' ? 1 : 0, 1.6, dt);
    };
    o.draw = () => { if (o.st === 'fly') show(k + '/fly', F); else show(k, o); }; F.x = o.x; F.y = o.y; F.z = o.z; F.ry = o.ry; return o;
  }

  /* ------------------------------------------------ in the sky
   * Every bird is steered: it wants to follow its round over the land (or its place in the flock), looks ahead, and goes round or over what stands in the way.
   * It turns by banking, as fast as its speed and lean allow, flaps harder to climb and glides when it sinks. */
  const STYLE = { soar: { n: 3, R: [11, 15], h: [8, 13], v: 5.2, flap: 0.12 }, vee: { n: 7, R: [15, 24], h: [9.5, 12], v: 7.5, flap: 1 }, flock: { n: 8, R: [9, 17], h: [6, 8.5], v: 7.5, flap: 0.8 }, glide: { n: 5, R: [10, 16], h: [5.5, 9.5], v: 6, flap: 0.35 }, pair: { n: 4, R: [10, 17], h: [7, 9.5], v: 6.5, flap: 0.7 }, dart: { n: 3, R: [7, 13], h: [3.4, 5.2], v: 7, flap: 0.9 } };
  const FAN = [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35, 1.9, -1.9, 2.6, -2.6], CLIMB = 0.34, G = 9.8, probe = { turn: 0, climb: 0 };
  const topAt = (x, z) => { let y = space.top(x, z); const dx = x - eye.x, dz = z - eye.z; if (dx * dx + dz * dz < 26) y = Math.max(y, eye.y + 2.2); return y; };
  /** Which way is open? Looks along thirteen headings and weighs the detour against the climb. */
  function look(p, want, reach, room) {
    let best = 1e9; for (const f of FAN) {
      const h = want + f, sx = Math.sin(h), cx = Math.cos(h); let climb = 0, hit = 0; for (let d = 1; d <= reach; d += 1.25) { const top = topAt(p.x + sx * d, p.z + cx * d) + room; if (top > p.y) { const need = (top - p.y) / Math.max(0.6, d - 0.6); if (need > climb) climb = need; if (need > CLIMB) { hit = 1 - d / (reach + 1); break; } } }
      const cost = Math.abs(f) + hit * 9 + (hit ? 2 : 0) + climb * 1.1 + Math.abs(off(p.hd, h)) * 0.25 + Math.abs(off(p.go || p.hd, h)) * 0.55; // keeps to the side it has chosen
      if (cost < best) { best = cost; probe.turn = h; probe.climb = hit ? CLIMB : climb; }
    } return probe;
  }
  function sky(kind, c, r) {
    const st = BIRDS[kind][4], S = STYLE[st]; if (!S) return null; kindOf(kind + '/fly'); const beat = BIRDS[kind][6], size = BIRDS[kind][5], lone = st === 'soar' || st === 'glide' || st === 'dart', n = low ? Math.ceil(S.n * 0.6) : S.n, all = [], dir0 = r() < 0.5 ? 1 : -1, P = new V();
    for (let i = 0; i < n; i++) { const rank = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, slot = lone || !i ? null : st === 'vee' ? [sd * rank * 1.55, rank * 0.05, -rank * 1.5] : st === 'pair' ? [i % 2 ? 1.7 : (r() - 0.5) * 0.6, i * 0.2, -i * 1.25] : [((i % 3) - 1) * 1.8 + r() * 0.7, (r() - 0.5) * 1.4, -Math.ceil(i / 3) * 1.8 - r() * 0.7]; all.push({ slot, a: lone ? (i / n) * TAU + r() : 0, Rx: S.R[0] * (lone ? 0.8 + r() * 0.5 : 1), Rz: S.R[1] * (lone ? 0.75 + r() * 0.4 : 1), h: S.h[0] + (lone ? r() * (S.h[1] - S.h[0]) : 0), dz: lone ? (i - (n - 1) / 2) * 7 : 0, dir: lone ? (i % 2 ? 1 : -1) : dir0, seed: r() * 40, beat: beat * (0.92 + r() * 0.16), x: 0, y: 0, z: 0, hd: 0, v: S.v, vy: 0, lean: 0, wing: 0, amp: 0.4, go: 0, up: 0, turn: i % 4, o: { far: 130, s: size * 1.25 * (0.94 + r() * 0.12), tone: new THREE.Color().setScalar(0.94 + r() * 0.1) } }); }
    const round = (b, a, out) => out.set(c.x + Math.cos(a) * b.Rx + Math.sin(a * 2 + b.seed) * b.Rx * 0.12, c.y + b.h + Math.sin(a * 3 + b.seed) * 0.9, c.z + b.dz + Math.sin(a) * b.Rz);
    const mid = c.z, ahead = st === 'dart' ? 20 : st === 'vee' ? 42 : 31; let set = false; // they keep to the part of their land that lies ahead of the traveller
    const place = () => { for (const b of all) { const lead = b.slot ? all[0] : b; if (!b.slot) { round(b, b.a, P); const x = P.x, z = P.z, y = P.y; round(b, b.a + 0.1 * b.dir, P); b.hd = Math.atan2(P.x - x, P.z - z); b.x = x; b.z = z; b.y = y; } else { const [sx, sy, sz] = b.slot, q = lead.hd; b.hd = q; b.x = lead.x + Math.cos(q) * sx + Math.sin(q) * sz; b.z = lead.z - Math.sin(q) * sx + Math.cos(q) * sz; b.y = lead.y + sy; } b.y = Math.max(b.y, space.top(b.x, b.z) + 1.2); b.vy = b.lean = 0; b.v = S.v; } };
    function fly(b, dt, t) {
      let tx, ty, tz, v = S.v; const L = all[0];
      if (!b.slot) { for (let i = 0; i < 6; i++) { round(b, b.a, P); if (Math.hypot(P.x - b.x, P.z - b.z) > 7) break; b.a += b.dir * 0.06; } tx = P.x; ty = P.y; tz = P.z; }
      else { const [sx, sy, sz] = b.slot, sn = Math.sin(L.hd), cs = Math.cos(L.hd), px = L.x + cs * sx + sn * sz, pz = L.z - sn * sx + cs * sz, along = (px - b.x) * sn + (pz - b.z) * cs; tx = px + sn * 7; tz = pz + cs * 7; ty = L.y + sy + Math.sin(t * 0.9 + b.seed) * 0.15; v = S.v * (1 + clamp(along * 0.13, -0.28, 0.4)); for (const m of all) if (m !== b) { const ex = b.x - m.x, ez = b.z - m.z, q = ex * ex + ez * ez, y = Math.abs(b.y - m.y); if (q < 1.7 && y < 0.8) { tx += ex * 3; tz += ez * 3; } } } // room for the wings of the next one
      if ((b.turn = (b.turn + 1) % 3) === 0 || !b.seen) { const q = look(b, Math.atan2(tx - b.x, tz - b.z), b.v * 2.4 + 3, 0.8); b.go = q.turn; b.up = q.climb; b.seen = 1; }
      const e = off(b.hd, b.go), lean = Math.atan((clamp(e * 1.9, -1.9, 1.9) * b.v) / G); b.lean = damp(b.lean, clamp(lean, -1.05, 1.05), 5, dt); b.hd += ((G * Math.tan(b.lean)) / b.v) * dt; b.v = damp(b.v, b.near ? S.v * 0.62 : v - b.vy * 0.25, b.near ? 3 : 1.5, dt); // lean, speed and turn belong together
      const sn0 = Math.sin(b.hd) * b.v, cs0 = Math.cos(b.hd) * b.v, here = Math.max(topAt(b.x, b.z), topAt(b.x + sn0 * 0.3, b.z + cs0 * 0.3), topAt(b.x + sn0 * 0.6, b.z + cs0 * 0.6)) + 0.5, tightTurn = here > b.y, rise = tightTurn ? 4.2 : Math.max(b.up * b.v * 1.15, clamp((ty - b.y) * 0.7, b.up > 0.02 ? 0 : -1.6, 2)); b.vy = damp(b.vy, rise, here > b.y ? 7 : 3.2, dt);
      const nx = b.x + Math.sin(b.hd) * b.v * dt, nz = b.z + Math.cos(b.hd) * b.v * dt, k = 0.5 / b.v / dt;
      if (space.raw(nx + (nx - b.x) * k, nz + (nz - b.z) * k) > b.y - 0.25 && space.raw(b.x, b.z) <= b.y) { b.v = damp(b.v, 1.4, 9, dt); b.hd += clamp(e, -1, 1) * 3 * dt; if (space.raw(nx, nz) <= b.y - 0.25) { b.x = nx; b.z = nz; } } else { b.x = nx; b.z = nz; } b.y += b.vy * dt; b.near = tightTurn; // brakes and climbs when something is close ahead
      const work = clamp(b.vy * 0.55 + Math.abs(b.lean) * 0.35, -1, 1), cyc = Math.sin(t * 0.55 + b.seed) + work * 1.3, flap = THREE.MathUtils.smoothstep(cyc, 1 - 2 * S.flap - 0.25, 1 - 2 * S.flap + 0.25); b.amp = damp(b.amp, 0.04 + flap * (0.5 + 0.22 * Math.max(0, work)), 5, dt); b.wing += dt * TAU * b.beat * (0.88 + 0.22 * Math.max(0, work));
    }
    return { all, step(dt) { if (!eye) return; const want = clamp(eye.z - ahead, mid - 56, mid + 56); if (!set || Math.abs(want - c.z) > 60) { c.z = want; set = true; place(); } else c.z += clamp(want - c.z, -7 * dt, 7 * dt); for (const b of all) fly(b, dt, clock); }, draw() { if (!set) return; for (const b of all) { const o = b.o; o.x = b.x; o.z = b.z; o.y = b.y - Math.cos(b.wing) * b.amp * 0.07 * o.s; o.ry = b.hd; o.roll = -b.lean; o.pitch = -Math.atan2(b.vy, b.v) * 0.85; o.phase = b.wing; o.amp = b.amp; o.open = b.amp < 0.3 ? 0.17 : 0.08; show(kind + '/fly', o); } } };
  }

  /** Dolphins: long smooth leaps, one after another. */
  function leaper(o, r) { kindOf(o.key); const T = 6.5 + r() * 2.5, p0 = r(), L = 5.5 + r() * 1.5, d = { s: o.s, seed: r() * 30, far: 80 }; let t = 0; return { step(dt) { t += dt; }, draw() { const c = Math.floor(t / T + p0), u = ((t / T + p0) % 1) / 0.3, side = c % 2 ? 1 : -1, a = o.ry + side * 0.12; if (u > 1) return; const k = u * 2 - 1, y = 1 - k * k; d.x = o.x + Math.sin(a) * k * L * 0.5 * side; d.z = o.z + Math.cos(a) * k * L * 0.5 * side; d.y = o.y - 0.75 + y * 2.0; d.ry = a + (side < 0 ? PI : 0); d.pitch = k * 0.95; d.curve = 0.28; if (Math.abs(Math.abs(k) - 0.72) < 0.05) o.splash?.(d); show(o.key, d); } }; }

  const api = {
    group, space, herds,
    /** A group of animals or birds. Returns a handle for `remove`. */
    add(list) { const h = { list }; for (const x of list) x.mates = list; herds.add(h); return h; },
    beast, bird, sky, leaper, show, remove(h) { herds.delete(h); },
    update(dt, t, camera) { eye = camera.position; camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); dt = Math.min(dt, 0.1); clock += dt; shadeN = 0; for (const k of kinds.values()) k.n = 0; for (const h of herds) for (const x of h.list) { if (dt && x.step) x.step(dt, clock); x.draw(); } for (const k of kinds.values()) { k.mesh.count = k.n; k.mesh.visible = k.n > 0; if (k.n) { for (const n in k.a) { k.a[n].needsUpdate = true; } k.mesh.instanceMatrix.needsUpdate = true; k.mesh.instanceColor.needsUpdate = true; } } shade.count = shadeN; shade.visible = shadeN > 0; shade.instanceMatrix.needsUpdate = true; },
    dispose() { for (const k of kinds.values()) { k.mesh.geometry.dispose(); k.mesh.dispose(); } kinds.clear(); herds.clear(); mat.dispose(); blob.dispose(); shade.geometry.dispose(); shade.material.dispose(); shade.dispose(); group.removeFromParent(); },
  };
  let clock = 0; group.userData.api = api; return api;
}
export { ANIMALS, BIRDS };
