// The skyline of each destination: three ridges far beyond the scenery, one draw call, blended when the destination changes.
import * as THREE from './three.js';
import { rng } from './batch.js';

const N = 260, ROWS = 4, LAYERS = 3, PI = Math.PI, clamp = THREE.MathUtils.clamp;
// Columns crowd together in front of the pilgrim (angle 0 is straight ahead) where the outline is really seen.
const ANG = Array.from({ length: N + 1 }, (_, i) => { const t = (i / N) * 2 - 1; return Math.sign(t) * Math.pow(Math.abs(t), 1.5) * PI; });

const tri = (x) => { const f = x - Math.floor(x); return 1 - Math.abs(f * 2 - 1); };
/** Sharp mountain outline, 0 to 1. */
const crag = (a, f, s) => (tri(a * f + s) * 0.55 + tri(a * f * 2.3 + s * 1.7) * 0.27 + tri(a * f * 5.1 + s * 2.9) * 0.12 + tri(a * f * 11.3 + s) * 0.06);
/** Soft hills, 0 to 1. */
const soft = (a, f, s) => 0.5 + 0.28 * Math.sin(a * f * 3 + s) + 0.16 * Math.sin(a * f * 7.3 + s * 2.1) + 0.06 * Math.sin(a * f * 17 + s * 3.3);
/** Tree tops. */
const canopy = (a, s) => 0.5 * Math.abs(Math.sin(a * 58 + s)) + 0.35 * Math.abs(Math.sin(a * 131 + s * 2)) + 0.15 * Math.abs(Math.sin(a * 23 + s));
const dome = (a, c, w, h) => { const x = (a - c) / w; return x * x < 1 ? Math.pow(1 - x * x, 0.55) * h : 0; };
/** Broad worn hill with a rounded top. */
const ridge = (a, c, w, h) => { const x = Math.abs(a - c) / w; return x > 1 ? 0 : h * (1 - Math.pow(x, 1.55)); };
/** Temple spire seen from far away. */
const spire = (a, c, w, h) => { const x = Math.abs(a - c) / w; return x > 1 ? 0 : x > 0.5 ? h * 0.3 : h * (0.3 + 0.7 * Math.pow(1 - x / 0.5, 0.65)); };
const spires = (r, n, h) => { const L = Array.from({ length: n }, (_, i) => [(i + 0.2 + r() * 0.6) / n * 1.7 - 0.85, 0.012 + r() * 0.012, h * (0.55 + r() * 0.6)]); return (a) => L.reduce((m, [c, w, k]) => Math.max(m, spire(a, c, w, k)), 0); };

// Each vista: colour of the far, middle and near ridge, snow line (as a height, 9 = none), and the outline of each ridge.
const V = {
  plains: (r) => { const t = spires(r, 5, 0.06), s = r() * 9; return { c: ['#8fa0a0', '#7f955f', '#6f8a4a'], h: [(a) => 0.022 + 0.018 * soft(a, 1, s), (a) => 0.016 + 0.012 * canopy(a, s) + t(a), (a) => 0.006 + 0.014 * canopy(a, s + 2)] }; },
  forest: (r) => { const s = r() * 9; return { c: ['#7fa08a', '#5f8f58', '#4a7a40'], h: [(a) => 0.07 + 0.08 * soft(a, 1.1, s), (a) => 0.045 + 0.035 * soft(a, 1.8, s + 1) + 0.012 * canopy(a, s), (a) => 0.03 + 0.03 * canopy(a, s + 3)] }; },
  hills: (r) => { const s = r() * 9; return { c: ['#8a9ab0', '#7f9478', '#6f8a52'], h: [(a) => 0.07 + 0.1 * soft(a, 1.2, s), (a) => 0.04 + 0.07 * soft(a, 1.7, s + 2), (a) => 0.012 + 0.03 * soft(a, 2.3, s + 4) + 0.006 * canopy(a, s)] }; },
  green: (r) => { const s = r() * 9; return { c: ['#7fa8a0', '#4f9060', '#3f7f40'], h: [(a) => 0.1 + 0.12 * soft(a, 1.4, s) + 0.02 * crag(a, 2, s), (a) => 0.06 + 0.08 * soft(a, 2, s + 2) + 0.006 * canopy(a, s), (a) => 0.02 + 0.035 * soft(a, 2.6, s + 4) + 0.012 * canopy(a, s)] }; },
  lowhills: (r) => { const s = r() * 9; return { c: ['#a0a898', '#8f9a68', '#7f9450'], h: [(a) => 0.03 + 0.03 * soft(a, 1, s), (a) => 0.018 + 0.05 * Math.max(dome(a, 0.16, 0.5, 0.8), dome(a, -0.5, 0.35, 0.6)) * (0.85 + 0.3 * soft(a, 6, s)), (a) => 0.006 + 0.012 * canopy(a, s)] }; },
  river: (r) => { const t = spires(r, 7, 0.07), s = r() * 9; return { c: ['#93a4b0', '#8f8f78', '#7a8a5a'], h: [(a) => 0.02 + 0.026 * soft(a, 1.1, s), (a) => 0.014 + 0.008 * canopy(a, s) + t(a), (a) => 0.004 + 0.01 * canopy(a, s + 4)] }; },
  sea: (r) => { const s = r(); return { c: ['#8fb0b8', '#7a9aa0', '#7a9aa0'], h: [(a) => dome(a, 0.32 + s * 0.2, 0.16, 0.026) + dome(a, -0.45 - s * 0.2, 0.22, 0.02), (a) => dome(a, 0.62, 0.1, 0.014), () => -0.02] }; },
  granite: (r) => { const s = r() * 9, L = Array.from({ length: 13 }, (_, i) => [(i / 12) * 2.4 - 1.2 + (r() - 0.5) * 0.12, 0.05 + r() * 0.08, 0.035 + r() * 0.06]), M = Array.from({ length: 26 }, () => [(r() - 0.5) * 2.4, 0.02 + r() * 0.035, 0.02 + r() * 0.035]); const m = (A, a) => A.reduce((q, [c, w, h]) => Math.max(q, dome(a, c, w, h)), 0); return { c: ['#a09a98', '#a08c78', '#7f8a50'], h: [(a) => 0.03 + 0.05 * soft(a, 1.3, s), (a) => 0.02 + m(L, a) * (0.93 + 0.1 * soft(a, 8, s)), (a) => 0.012 + m(M, a) * 0.8 + 0.006 * canopy(a, s)] }; },
  seven: (r) => { const s = r() * 9, H = [0.105, 0.14, 0.12, 0.165, 0.13, 0.15, 0.11]; return { c: ['#8fa6a8', '#5f8f58', '#6f8f48'], h: [(a) => 0.05 + 0.04 * soft(a, 1.2, s), (a) => Math.max(0.045 + 0.02 * soft(a, 2, s), ...H.map((h, i) => ridge(a, (i - 3) * 0.135, 0.13, h) * (0.94 + 0.1 * crag(a, 7, i)))), (a) => 0.012 + 0.018 * soft(a, 2.4, s + 3) + 0.008 * canopy(a, s)], band: '#a85a3a' }; },
  snow: (r) => { const s = r() * 9; return { c: ['#8a9cb8', '#7288a4', '#5f7c74'], snow: [0.085, 0.12, 9], h: [(a) => 0.11 + 0.2 * crag(a, 1.9, s), (a) => 0.06 + 0.14 * crag(a, 2.7, s + 0.4), (a) => 0.02 + 0.045 * soft(a, 2.2, s) + 0.012 * tri(a * 60)] }; },
  kailash: (r) => { const s = r() * 9; return { c: ['#76808f', '#8f8894', '#a0907c'], snow: [0.1, 0.13, 9], h: [(a) => Math.max(0.07 + 0.05 * crag(a, 2, s), 0.34 * Math.pow(Math.max(0, 1 - Math.abs(a - 0.05) / 0.27), 0.82) * (1 + 0.03 * tri(a * 40))), (a) => 0.03 + 0.09 * crag(a, 2.4, s + 0.3) * (0.45 + 0.55 * clamp(Math.abs(a - 0.05) * 3.2, 0, 1)), (a) => 0.01 + 0.022 * soft(a, 1.8, s)], strata: 1 }; },
  red: (r) => { const s = r() * 9; return { c: ['#8a4a58', '#7a3038', '#5a2228'], h: [(a) => 0.08 + 0.16 * crag(a, 2.2, s), (a) => 0.045 + 0.12 * crag(a, 3.3, s + 0.6), (a) => 0.015 + 0.05 * crag(a, 4.4, s + 0.2)] }; },
  aravalli: (r) => { const s = r() * 9; return { c: ['#b89a88', '#b0845a', '#c09a62'], h: [(a) => 0.04 + 0.055 * soft(a, 0.9, s) + 0.008 * crag(a, 7, s), (a) => 0.024 + 0.05 * soft(a, 1.3, s + 2) + 0.006 * crag(a, 9, s) + spire(a, 0.12 + 0.3 * Math.sin(s), 0.03, 0.03), (a) => 0.006 + 0.012 * soft(a, 2, s)] }; },
  sky: (r) => { const s = r() * 9, puff = (a, f, q) => Math.max(...[0, 1, 2].map((i) => Math.abs(Math.sin(a * f * (1 + i * 0.63) + q + i)) * (1 - i * 0.22))); return { c: ['#f6d8e2', '#ffe8dc', '#fff6ee'], cloud: 1, h: [(a) => 0.05 + 0.1 * puff(a, 5, s) * soft(a, 1.2, s), (a) => 0.02 + 0.07 * puff(a, 8, s + 2) * soft(a, 1.7, s + 1), (a) => 0.045 * puff(a, 11, s + 4) * soft(a, 2, s)] }; },
};
export const VISTAS = Object.keys(V);

export function createHorizon(ctx) {
  const cols = N + 1, n = cols * ROWS * LAYERS, pos = new Float32Array(n * 3), top = new Float32Array(n), idx = [];
  for (let l = 0; l < LAYERS; l++) for (let j = 0; j < ROWS; j++) for (let i = 0; i < cols; i++) { const k = (l * ROWS + j) * cols + i; pos[k * 3] = ANG[i]; pos[k * 3 + 1] = j / (ROWS - 1); pos[k * 3 + 2] = l; if (j < ROWS - 1 && i < N) idx.push(k, k + 1, k + cols, k + 1, k + cols + 1, k + cols); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('top', new THREE.BufferAttribute(top, 1).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(idx);
  const u = ctx.atmo.u, tint = [0, 1, 2].map(() => new THREE.Color()), band = new THREE.Color(), U = { tint: { value: tint }, snow: { value: new THREE.Vector3(9, 9, 9) }, kind: { value: new THREE.Vector2() }, band: { value: band }, fogC: u.fogC, sunC: u.sunC, sunD: u.sunD, mid: u.mid, low: u.low, dim: u.dim };
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: U,
    vertexShader: 'attribute float top; varying vec4 v; varying float t; void main(){ float y=mix(-.14,top,position.y); v=vec4(position.x,y,position.z,position.y); t=top; gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(sin(position.x)*50.,y*50.,-cos(position.x)*50.,1.); }',
    fragmentShader: `varying vec4 v; varying float t; uniform vec3 tint[3],snow,fogC,sunC,sunD,mid,low,band; uniform vec2 kind; uniform float dim;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float relief(vec2 p){ return n(p*vec2(1.,.8))*.6+n(p*vec2(2.3,1.9)+7.)*.28+n(p*5.1)*.12; }
      void main(){ int l=int(v.z+.5); vec3 c=l==0?tint[0]:l==1?tint[1]:tint[2]; float line=l==0?snow.x:l==1?snow.y:snow.z; float y=v.y,below=t-y;
        vec2 p=vec2(v.x*34.+v.z*11.,(y*34.)-abs(v.x)*2.); float e=.35; float dx=relief(p+vec2(e,0.))-relief(p-vec2(e,0.)); float side=sunD.x>0.?-1.:1.;
        float lit=clamp(.62+dx*side*1.5+.25*(1.-smoothstep(0.,.05,below)),.25,1.25);
        vec3 light=mid*.55+low*.3+sunC*.42*lit;
        if(kind.x>.5) light=mid*.4+low*.35+sunC*(.3+.35*smoothstep(.06,.0,below));
        c*=.82+.36*relief(p*1.7); c=mix(c,band,step(.001,band.r)*(l==1?1.:0.)*smoothstep(.52,.6,relief(vec2(p.x*.5,y*150.)))*.3*smoothstep(.03,.07,y));
        float s=smoothstep(line-.012,line+.02,y+(relief(p*1.4)-.5)*.09+(kind.y>.5?.03*sin(y*210.+dx*6.):0.)); c=mix(c,vec3(.95,.97,1.),s);
        c*=light; float haze=(l==0?.52:l==1?.36:.24); c=mix(c,fogC,haze); c=mix(fogC,c,smoothstep(-.012,l==0?.075:l==1?.05:.03,y));
        gl_FragColor=vec4(c*mix(1.,dim,.0),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = -99; mesh.name = 'horizon';
  let from = null, goal = null, k = 1, sec = 1;
  const write = (S) => { for (let l = 0; l < LAYERS; l++) for (let i = 0; i < cols; i++) for (let j = 0; j < ROWS; j++) top[(l * ROWS + j) * cols + i] = S.top[l * cols + i]; geo.attributes.top.needsUpdate = true; tint.forEach((c, i) => c.copy(S.tint[i])); U.snow.value.copy(S.snow); U.kind.value.copy(S.kind); band.copy(S.band); };
  const shape = (ep) => { const d = V[ep.vista](rng(ep.id * 13 + 5)), S = { top: new Float32Array(cols * LAYERS), tint: d.c.map((c) => new THREE.Color(c)), snow: new THREE.Vector3(...(d.snow || [9, 9, 9])), kind: new THREE.Vector2(d.cloud || 0, d.strata || 0), band: new THREE.Color(d.band || 0) }; for (let l = 0; l < LAYERS; l++) for (let i = 0; i < cols; i++) S.top[l * cols + i] = d.h[l](ANG[i]); return S; };
  let cur = null;
  return {
    mesh,
    set(ep, seconds = 0) { const S = shape(ep); if (!cur || seconds <= 0.02) { cur = S; goal = null; write(S); return; } from = cur; goal = S; k = 0; sec = seconds; },
    update(dt) { if (!goal) return; k = Math.min(1, k + dt / sec); const e = k * k * (3 - 2 * k), S = { top: from.top.map((v, i) => v + (goal.top[i] - v) * e), tint: from.tint.map((c, i) => c.clone().lerp(goal.tint[i], e)), snow: from.snow.clone().lerp(goal.snow, e), kind: e < 0.5 ? from.kind : goal.kind, band: from.band.clone().lerp(goal.band, e) }; cur = S; write(S); if (k >= 1) { cur = goal; goal = null; } },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}
