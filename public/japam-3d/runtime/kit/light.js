// Light that belongs to the place: sunlight thrown back by the ground, lamps that warm the faces and walls near them, and smooth things that show the sky.
// Every lit surface of the levels world takes the same few lines of shader. There is no extra drawing and no extra picture to load.
import * as THREE from './three.js';

const LAMPS = { high: 5, medium: 4, low: 2 }, FAR = 30, REACH = 5.2;

/** Turns it on for a world. Call before anything is drawn; afterwards every material that goes through `relight` takes part. */
export function createLight(ctx, { except } = {}) { // except(): a place that has a real light of its own
  const n = LAMPS[ctx.q.name] || 3, u = { uLampV: { value: Array.from({ length: n }, () => new THREE.Vector4()) }, uLampC: { value: Array.from({ length: n }, () => new THREE.Vector3()) }, uBounce: { value: new THREE.Color() }, uSkyLo: { value: new THREE.Color() }, uSkyHi: { value: new THREE.Color() }, uSunV: { value: new THREE.Vector3() }, uSunL: { value: new THREE.Color() }, uWet: { value: 0 }, uGust: ctx.uniforms.uTime, uShade: { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, 0, 1, 0)) }, uFine: ctx.uniforms.uFine };
  ctx.uniforms.rich = { u, n }; const L = Array.from({ length: n }, () => ({ i: -1, p: new THREE.Vector3(), w: 0, on: false })), v = new THREE.Vector3(), eye = new THREE.Vector3(), ahead = new THREE.Vector3(), used = []; let next = 0;
  /** The lamps that matter most from here. A lamp fades in and out, so nothing jumps when the choice changes. */
  function choose() {
    const { info, pos, n: count } = ctx.lamps, best = []; ctx.camera.getWorldPosition(eye); ctx.camera.getWorldDirection(ahead);
    for (let i = 0; i < count; i++) { if (info[i * 4 + 1] !== 0 || !(info[i * 4 + 3] > 0.3) || info[i * 4] < 1) continue; v.fromArray(pos, i * 3).sub(eye); const d = v.length(); if (d > FAR || v.dot(ahead) < -2) continue; best.push([(Math.min(3, info[i * 4]) * info[i * 4 + 3]) / (3 + d) * (L.some((l) => l.on && l.i === i) ? 1.25 : 1), i]); }
    best.sort((a, b) => b[0] - a[0]); used.length = 0; const own = except?.();
    for (const [, i] of best) { if (used.length >= n) break; v.fromArray(pos, i * 3); if (own && v.distanceTo(own) < 2.4 || used.some((j) => Math.hypot(pos[j * 3] - v.x, pos[j * 3 + 1] - v.y, pos[j * 3 + 2] - v.z) < 1.6)) continue; used.push(i); }
    for (const l of L) l.on = used.includes(l.i);
    for (const i of used) { if (L.some((l) => l.i === i)) continue; const l = L.find((q) => !q.on && q.w < 0.02); if (l) { l.i = i; l.on = true; } }
  }
  const before = ctx.scene.onBeforeRender; ctx.scene.onBeforeRender = (r, s, cam) => { L.forEach((l, k) => { v.copy(l.p).applyMatrix4(cam.matrixWorldInverse); u.uLampV.value[k].set(v.x, v.y, v.z, l.w); }); u.uSunV.value.copy(ctx.atmo.cur.sunDir).transformDirection(cam.matrixWorldInverse); };
  return {
    update(dt, t) {
      if (t >= next || t < next - 1) { next = t + 0.25; choose(); } const gain = ctx.lamps.mat.uniforms.uGain.value, { info, pos, col } = ctx.lamps, c = ctx.atmo.cur, k = dt > 0 ? 1 - Math.exp(-4 * dt) : 1;
      L.forEach((l, j) => { let want = 0; if (l.i >= 0) { l.p.fromArray(pos, l.i * 3); if (l.on) want = Math.min(3, info[l.i * 4]) * info[l.i * 4 + 3] * gain * gain * 0.62 * (0.94 + 0.06 * Math.sin(t * 7 + l.i)); u.uLampC.value[j].fromArray(col, l.i * 3); } l.w += (want - l.w) * k; });
      // a sunny ground throws its own colour upwards; under the moon there is little to throw
      u.uBounce.value.copy(c.sun).multiply(c.hemiG).multiplyScalar(c.sunI * (0.25 + 0.75 * Math.max(0, c.sunDir.y)) * 0.62); u.uSkyLo.value.copy(c.low).lerp(c.fog, 0.4); u.uSkyHi.value.copy(c.mid).lerp(c.top, 0.45); u.uSunL.value.copy(c.sun).multiplyScalar(c.sunI * 0.3);
    },
    dispose() { ctx.scene.onBeforeRender = before; },
  };
}

const CODE = (n) => `uniform vec4 uLampV[${n}]; uniform vec3 uLampC[${n}]; uniform vec3 uBounce, uSkyLo, uSkyHi, uSunV, uSunL; uniform float uWet, uGust; uniform vec4 uShade[3];
void relight(inout vec3 lit, vec3 own, vec3 n, vec3 eye, float gloss, float metal){
  vec3 up = (viewMatrix*vec4(0., 1., 0., 0.)).xyz; float ny = dot(n, up); lit += own*uBounce*(.5 - .5*ny); lit *= 1. - .34*uWet*smoothstep(.05, .3, gloss)*(1. - metal);
  if (uFine > .5 && ny > .1) { vec3 w = cameraPosition - (vec4(eye, 0.)*viewMatrix).xyz; for (int i = 0; i < 3; i++) if (uShade[i].w > .01) { float m = 1. - smoothstep(.45, 1., length(w.xz - uShade[i].xy)/uShade[i].z); if (m > 0.) { // specks of sun between the leaves, which move as the crown moves
      float g = .5 + .5*sin(uGust*.6 - w.x*.11 - w.z*.07)*sin(uGust*.23 + w.z*.05); vec2 p = w.xz + vec2(w.y*.6, w.y*.3) + (.05 + .13*g)*vec2(sin(uGust*1.3 + w.z*.7), sin(uGust*1.05 + w.x*.6)); float f = sin(p.x*4.1 + 1.7*sin(p.y*2.3))*sin(p.y*3.7 + 1.9*sin(p.x*1.9 + 1.)) + .45*sin(p.x*8.3 + p.y*3.1)*sin(p.y*7.1 - p.x*2.7); lit += own*uSunL*2.1*smoothstep(.42, .8, f)*m*uShade[i].w*ny; } } }
  if (uFine > .5) { vec3 l = vec3(0.); for (int i = 0; i < ${n}; i++) { vec3 d = uLampV[i].xyz + eye; float q = dot(d, d), w = 1. - q*${(1 / (REACH * REACH)).toFixed(4)}; if (w > 0.) l += uLampC[i]*(uLampV[i].w*w*w*max(0., dot(n, d)*inversesqrt(q + .01)*.75 + .25)/(.5 + q)); } lit += own*l; }
  if (gloss > .001) { vec3 V = normalize(eye), R = reflect(-V, n); float ry = dot(R, up), f = pow(1. - clamp(dot(n, V), 0., 1.), 4.); vec3 sky = mix(uSkyLo, uSkyHi, smoothstep(0., .55, ry))*smoothstep(-.25, .12, ry) + uBounce*.6*smoothstep(.1, -.4, ry);
    float s = max(0., dot(R, uSunV)); lit = mix(lit, sky*mix(vec3(1.), own*1.6, metal), gloss*mix(.05 + .95*f, 1., metal)); lit += uSunL*mix(vec3(1.), own, metal)*gloss*(pow(s, 40.)*1.5 + pow(s, 7.)*.12); }
}
`;
/** Adds the light to a shader. gloss: GLSL for how smooth the surface is, 0 to 1; metal: 1 for metal. */
export function relight(uniforms, s, gloss = '0.', metal = '0.') {
  const r = uniforms.rich; if (!r) return; for (const k in r.u) if (k !== 'uFine' || !s.uniforms.uFine) s.uniforms[k] = r.u[k];
  s.fragmentShader = (/uniform float[^;]*\buFine\b/.test(s.fragmentShader) ? '' : 'uniform float uFine;\n') + s.fragmentShader.replace('void main() {', CODE(r.n) + 'void main() {').replace('#include <opaque_fragment>', `relight(outgoingLight, diffuseColor.rgb, normal, vViewPosition, ${gloss}, ${metal});\n#include <opaque_fragment>`);
}
export const lightKey = (uniforms) => (uniforms.rich ? '-lit' + uniforms.rich.n : '');
