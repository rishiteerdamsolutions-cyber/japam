// Every flame, halo, string light and star-glint in a scene is one draw call.
import * as THREE from './three.js';

const VERT = `
attribute vec3 aCol; attribute vec4 aInfo; // size, kind(0 halo,1 flame,2 bulb), seed, gain
uniform float uTime, uScale, uFogNear, uFogFar, uMax; varying vec3 vCol; varying float vKind; varying float vA; varying float vSeed;
void main(){
  vec4 mv = modelViewMatrix * vec4(position,1.0);
  float fl = .86 + .14*sin(uTime*(7.+aInfo.z*5.)+aInfo.z*40.)*sin(uTime*3.1+aInfo.z*17.);
  vKind = aInfo.y; vCol = aCol; vSeed = aInfo.z;
  float d = -mv.z;
  vA = aInfo.w * fl * (1.0 - smoothstep(uFogNear, uFogFar, d)*.92) * smoothstep(.35,1.6,d);
  gl_Position = projectionMatrix * mv;
  if (aInfo.y < .5) { vec4 q = projectionMatrix * vec4(mv.xy, min(-.4, mv.z + min(1.4, aInfo.x*.5)), 1.); gl_Position.z = q.z / q.w * gl_Position.w; } // a glow is a ball of light, the ground must not cut it off
  gl_PointSize = min(uMax, aInfo.x * uScale / max(.1,d));
}`;
const FRAG = `
uniform float uTime, uGain; varying vec3 vCol; varying float vKind; varying float vA; varying float vSeed;
void main(){
  vec2 p = gl_PointCoord*2.-1.; p.y = -p.y; vec3 c; float a;
  if (vKind < .5) { float r = length(p); a = pow(max(0.,1.-r),2.4)*.55; c = vCol; }
  else if (vKind < 1.5) {
    p.x += sin(uTime*6.+vSeed*30.+p.y*3.)*.10*(p.y+1.);
    float y = p.y*.5+.5; float w = .52*sqrt(max(0.,y))*(1.-y)*2.0;
    float body = smoothstep(w, w*.25, abs(p.x)) * step(.02,y) * smoothstep(1.,.82,y);
    float core = smoothstep(w*.55, 0., abs(p.x)) * smoothstep(.62,.12,y);
    c = mix(vCol, vec3(1.,.95,.72), core); a = body;
  } else { float r = length(p); a = smoothstep(.42,.2,r) + pow(max(0.,1.-r),3.)*.5; c = mix(vCol, vec3(1.), smoothstep(.4,.05,r)*.7); }
  gl_FragColor = vec4(c*a*vA*uGain, 1.);
  #include <colorspace_fragment>
}`;

export class Lamps {
  constructor(max = 900) {
    this.max = max; this.n = 0; this.free = [];
    const g = (this.geo = new THREE.BufferGeometry());
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.info = new Float32Array(max * 4);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('aInfo', new THREE.BufferAttribute(this.info, 4));
    g.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uScale: { value: 800 }, uGain: { value: 1 }, uFogNear: { value: 40 }, uFogFar: { value: 160 }, uMax: { value: 420 } },
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false; this.points.renderOrder = 20;
  }
  /** kind: 'halo' | 'flame' | 'bulb'. Returns a handle for set/remove. */
  add(p, { size = 1, color = 0xffa040, kind = 'halo', gain = 1 } = {}) {
    const i = this.free.length ? this.free.pop() : this.n < this.max ? this.n++ : -1;
    if (i < 0) return -1;
    const c = _c.set(color), s = Math.abs(Math.sin(i * 12.9898 + p.x * 3.1) * 43758.5453) % 1;
    this.pos.set([p.x, p.y, p.z], i * 3); this.col.set([c.r, c.g, c.b], i * 3);
    this.info.set([size, kind === 'flame' ? 1 : kind === 'bulb' ? 2 : 0, s, gain], i * 4);
    this.dirty = true;
    return i;
  }
  /** Flame with a soft halo around it. */
  diya(p, s = 1, color = 0xff9a3c) {
    return [
      this.add({ x: p.x, y: p.y + 0.16 * s, z: p.z }, { size: 0.36 * s, color: 0xffa63a, kind: 'flame', gain: 1.5 }),
      this.add({ x: p.x, y: p.y + 0.16 * s, z: p.z }, { size: 2.1 * s, color, kind: 'halo', gain: 0.75 }),
    ];
  }
  /** Many flames close together share a few halos, so they glow instead of burning out. */
  cluster(pts, s = 1, every = 4) {
    const ids = []; pts.forEach((p, k) => { ids.push(this.add({ x: p.x, y: p.y + 0.16 * s, z: p.z }, { size: 0.36 * s, color: 0xffa63a, kind: 'flame', gain: 1.5 })); if (k % every === 0) ids.push(this.add({ x: p.x, y: p.y + 0.16 * s, z: p.z }, { size: 2.3 * s, color: 0xff9a3c, gain: 0.7 })); }); return ids;
  }
  set(i, { x, y, z, gain, size } = {}) {
    if (i < 0) return;
    if (x !== undefined) this.pos.set([x, y, z], i * 3);
    if (gain !== undefined) this.info[i * 4 + 3] = gain;
    if (size !== undefined) this.info[i * 4] = size;
    this.dirty = true;
  }
  remove(list) {
    for (const i of [].concat(list)) if (i >= 0) { this.info[i * 4 + 3] = 0; this.info[i * 4] = 0; this.free.push(i); }
    this.dirty = true;
  }
  update(t, camera, height) {
    const u = this.mat.uniforms;
    u.uTime.value = t; u.uScale.value = (height * 0.5) * camera.projectionMatrix.elements[5];
    u.uMax.value = height * 0.55;
    if (this.dirty) { for (const k of ['position', 'aCol', 'aInfo']) this.geo.attributes[k].needsUpdate = true; this.geo.setDrawRange(0, this.n); this.dirty = false; }
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}
const _c = new THREE.Color();

/** Petals, sparks, splashes, smoke: a pooled particle burst system, one draw call. */
export class Bursts {
  constructor(max = 500) {
    this.max = max; this.i = 0; this.live = 0;
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.c = new Float32Array(max * 3);
    this.life = new Float32Array(max); this.s = new Float32Array(max * 3); this.grav = new Float32Array(max); this.drag = new Float32Array(max); this.dur = new Float32Array(max);
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(this.c, 3));
    g.setAttribute('aS', new THREE.BufferAttribute(this.s, 3));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uScale: { value: 800 } },
      vertexShader: `attribute vec3 aCol; attribute vec3 aS; uniform float uScale,uTime; varying vec3 vC; varying vec2 vK; varying float vR;
        void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vC=aCol; vK=aS.yz; vR=uTime*2.5+position.x*3.+position.y*2.; gl_Position=projectionMatrix*mv; gl_PointSize=aS.x*uScale/max(.3,-mv.z); }`,
      fragmentShader: `varying vec3 vC; varying vec2 vK; varying float vR;
        void main(){ vec2 p=gl_PointCoord*2.-1.; float a;
          if(vK.y<.5){ float c=cos(vR),s=sin(vR); p=mat2(c,-s,s,c)*p; p.x*=1.7+.8*sin(vR*1.3); a=smoothstep(1.,.75,length(p)); }
          else a=pow(max(0.,1.-length(p)),1.5);
          a*=min(1.,vK.x); if(a<.02) discard; gl_FragColor=vec4(vC*(vK.y<.5?(.75+.25*p.y):1.),a);
          #include <colorspace_fragment>
        }`,
    });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 21;
  }
  /** kind 0 = tumbling petal, 1 = soft spark/mist */
  emit(o, { count = 20, spread = 1, up = 2, colors = [0xff7a2a], size = 0.14, grav = 3, drag = 1.2, life = 2.5, kind = 0, area = 0.2, areaY, dir } = {}) {
    for (let k = 0; k < count; k++) {
      const i = this.i; this.i = (i + 1) % this.max; this.live = Math.max(this.live, i + 1);
      const r = Math.random;
      this.p.set([o.x + (r() - 0.5) * 2 * area, o.y + (r() - 0.5) * 2 * (areaY ?? area), o.z + (r() - 0.5) * 2 * area], i * 3);
      this.v.set([(r() - 0.5) * 2 * spread, up * (0.5 + r() * 0.7), (r() - 0.5) * 2 * spread], i * 3); if (dir) for (let n = 0; n < 3; n++) this.v[i * 3 + n] += dir[n] * (0.7 + r() * 0.5);
      _c.set(colors[(r() * colors.length) | 0]); this.c.set([_c.r, _c.g, _c.b], i * 3);
      this.dur[i] = this.life[i] = life * (0.6 + r() * 0.6); this.grav[i] = grav; this.drag[i] = drag;
      this.s.set([size * (0.7 + r() * 0.7), 1, kind], i * 3);
    }
  }
  update(dt, t, camera, height) {
    this.mat.uniforms.uTime.value = t; this.mat.uniforms.uScale.value = height * 0.5 * camera.projectionMatrix.elements[5];
    let any = false;
    for (let i = 0; i < this.live; i++) {
      if (this.life[i] <= 0) { this.s[i * 3] = 0; continue; }
      any = true; this.life[i] -= dt;
      const d = Math.exp(-this.drag[i] * dt), j = i * 3;
      this.v[j] *= d; this.v[j + 2] *= d; this.v[j + 1] = this.v[j + 1] * d - this.grav[i] * dt;
      for (let k = 0; k < 3; k++) this.p[j + k] += this.v[j + k] * dt;
      this.s[j + 1] = Math.max(0, Math.min(1, this.life[i] * 2.2)) ;
    }
    this.points.visible = any;
    if (any) for (const k of ['position', 'aCol', 'aS']) this.geo.attributes[k].needsUpdate = true;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}
