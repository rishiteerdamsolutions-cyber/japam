// Sky dome, fog and lights that all share one palette, and can blend between palettes.
import * as THREE from './three.js';

// top, mid, low = sky colours; fog; sun colour/intensity/direction; hemi sky/ground/intensity; stars, clouds, near/far
const P = (o) => ({ stars: 0, clouds: 0.5, near: 30, far: 165, lamp: 1, sunDir: [-0.5, 0.55, 0.3], discDir: [-0.1, 0.2, -0.97], sunI: 2.2, hemiI: 1.4, exposure: 1, disc: 1, ...o });
export const PALETTES = {
  morning: P({ top: '#5fa3cf', mid: '#ffd9a0', low: '#ffc27a', fog: '#f3cd9f', sun: '#ffdca0', sunI: 2.6, sunDir: [-0.7, 0.55, 0.3], discDir: [-0.2, 0.2, -0.96], hemiS: '#cfe2f2', hemiG: '#b08050', hemiI: 1.7, lamp: 0.55 }),
  noon: P({ top: '#3d8fd0', mid: '#a9dcf0', low: '#e6f1e4', fog: '#cfe6e2', sun: '#fff0cc', sunI: 2.9, sunDir: [0.4, 0.85, 0.3], discDir: [0.3, 0.6, -0.8], hemiS: '#d6ecff', hemiG: '#9a8a5a', hemiI: 1.8, lamp: 0.35 }),
  gold: P({ top: '#4d5fa0', mid: '#f49a55', low: '#ffc766', fog: '#dd9a72', sun: '#ffb45e', sunI: 2.9, sunDir: [0.78, 0.42, 0.25], discDir: [0.14, 0.13, -0.98], hemiS: '#e8b6a4', hemiG: '#7a4a3a', hemiI: 1.45, lamp: 0.8 }),
  dusk: P({ top: '#1f2458', mid: '#8a4570', low: '#f08a4a', fog: '#7d4258', sun: '#ff9a5a', sunI: 1.7, sunDir: [-0.7, 0.42, 0.3], discDir: [-0.12, 0.08, -0.99], hemiS: '#8a78b8', hemiG: '#5a2f38', hemiI: 1.5, stars: 0.45, lamp: 1.1 }),
  night: P({ top: '#070a22', mid: '#1b1c4c', low: '#58305a', fog: '#271f45', sun: '#9ab0ff', sunI: 1.0, sunDir: [0.6, 0.65, 0.35], discDir: [0.17, 0.42, -0.9], hemiS: '#5b62b0', hemiG: '#4a2636', hemiI: 1.35, stars: 1, lamp: 1.35, disc: 0.75 }),
  shrine: P({ top: '#0c0508', mid: '#1d0b0c', low: '#35160e', fog: '#1a0a0a', sun: '#ffbe78', sunI: 0.8, sunDir: [0.3, 0.8, 0.6], discDir: [0, 1, 0], hemiS: '#a06a48', hemiG: '#3a1a14', hemiI: 0.85, clouds: 0, lamp: 1.25, near: 12, far: 46, disc: 0 }),
  forest: P({ top: '#3f7f86', mid: '#c3d98a', low: '#f7dc8c', fog: '#a3bd7e', sun: '#ffe9a0', sunI: 2.6, sunDir: [0.65, 0.7, 0.15], discDir: [0.2, 0.34, -0.92], hemiS: '#cfe8c0', hemiG: '#4e5a30', hemiI: 1.45, lamp: 0.6, far: 120 }),
  snow: P({ top: '#3f78bd', mid: '#bcd9ee', low: '#ffe0c4', fog: '#c9dbe8', sun: '#ffe2b8', sunI: 2.8, sunDir: [-0.75, 0.5, 0.3], discDir: [-0.18, 0.26, -0.95], hemiS: '#dcebff', hemiG: '#8c98ac', hemiI: 1.6, lamp: 0.6, far: 175 }),
  deva: P({ top: '#2a2a7a', mid: '#c07ab8', low: '#ffd7a0', fog: '#d49ab0', sun: '#ffe0b0', sunI: 2.3, sunDir: [0.6, 0.6, 0.35], discDir: [0.08, 0.2, -0.97], hemiS: '#e0c8ff', hemiG: '#b07a80', hemiI: 1.7, stars: 0.7, clouds: 0.9, lamp: 1 }),
  shakti: P({ top: '#1a0616', mid: '#6d1226', low: '#f0582a', fog: '#5d1a24', sun: '#ff8a4a', sunI: 2.0, sunDir: [0.65, 0.45, 0.3], discDir: [0.1, 0.12, -0.98], hemiS: '#b05a68', hemiG: '#5a1c1c', hemiI: 1.4, stars: 0.4, lamp: 1.3 }),
  indigo: P({ top: '#060a26', mid: '#143a66', low: '#3f86a0', fog: '#153352', sun: '#a8d0ff', sunI: 1.3, sunDir: [-0.6, 0.62, 0.35], discDir: [-0.16, 0.44, -0.88], hemiS: '#5f8ec8', hemiG: '#23304e', hemiI: 1.45, stars: 1, lamp: 1.3, disc: 0.8 }),
};
const COLS = ['top', 'mid', 'low', 'fog', 'sun', 'hemiS', 'hemiG'], NUMS = ['stars', 'clouds', 'near', 'far', 'lamp', 'sunI', 'hemiI', 'disc'];

function unpack(p) {
  const o = {}; for (const k of COLS) o[k] = new THREE.Color(p[k]); for (const k of NUMS) o[k] = p[k];
  o.sunDir = new THREE.Vector3(...p.sunDir).normalize(); o.discDir = new THREE.Vector3(...p.discDir).normalize(); return o;
}

export class Atmosphere {
  constructor(scene, q, lamps) {
    this.q = q; this.lamps = lamps; this.cur = unpack(PALETTES.dusk); this.goal = null; this.dim = 1;
    this.fog = scene.fog = new THREE.Fog(0x000000, 20, 150);
    this.hemi = new THREE.HemisphereLight(); this.sun = new THREE.DirectionalLight();
    scene.add(this.hemi, this.sun, this.sun.target);
    if (q.shadow) {
      this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(q.shadow, q.shadow);
      Object.assign(s.camera, { left: -26, right: 26, top: 30, bottom: -18, near: 1, far: 120 }); s.bias = -0.0012; s.normalBias = 0.06;
    }
    const U = (this.u = { top: { value: this.cur.top }, mid: { value: this.cur.mid }, low: { value: this.cur.low }, fogC: { value: this.fog.color }, sunC: { value: this.cur.sun }, sunD: { value: this.cur.discDir }, stars: { value: 0 }, clouds: { value: 0 }, disc: { value: 1 }, uTime: { value: 0 }, dim: { value: 1 } });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: U,
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*50.,1.); gl_Position=p; }',
      fragmentShader: `varying vec3 d; uniform vec3 top,mid,low,fogC,sunC,sunD; uniform float stars,clouds,uTime,disc,dim;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec3 v=normalize(d); float y=v.y;
          vec3 c=mix(low,mid,smoothstep(.0,.15,y)); c=mix(c,top,smoothstep(.07,.46,y));
          float s=max(0.,dot(v,sunD)); c+=sunC*(pow(s,9.)*.2+pow(s,70.)*.35)*(.4+.6*disc);
          float dsc=smoothstep(.9986,.9991,s)*disc; c=mix(c,max(c*1.35,mix(sunC,vec3(1.,.97,.88),.35)*1.1),dsc);
          if(clouds>.01 && y>.02){ vec2 q=v.xz/(y+.22)*1.5+uTime*.006; float f=n(q*1.3)*.55+n(q*2.9)*.3+n(q*6.1)*.15;
            float a=smoothstep(.52,.8,f)*clouds*smoothstep(.02,.2,y); c=mix(c,mix(low,sunC,.45)*1.02,a*.6); }
          if(stars>.01 && y>.05){ vec2 q=vec2(atan(v.x,v.z)*38.,asin(y)*44.); vec2 i=floor(q); float r=h(i); vec2 o=fract(q)-.5-(vec2(h(i+3.),h(i+7.))-.5)*.6;
            c+=vec3(1.,.93,.82)*step(.93,r)*smoothstep(.13,.0,length(o))*stars*smoothstep(.05,.4,y)*(.6+.4*sin(uTime*2.+r*90.)); }
          c=mix(fogC,c,smoothstep(-.03,.16,y));
          gl_FragColor=vec4(c*dim,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.dome.frustumCulled = false; this.dome.renderOrder = -100; scene.add(this.dome);
    this.focus = new THREE.Vector3(); this.set('dusk');
  }
  set(p) { this.cur = unpack(typeof p === 'string' ? PALETTES[p] : p); this.goal = null; this.apply(); }
  /** Blend towards a palette over `sec` seconds. */
  to(p, sec = 3) { this.from = this.snapshot(); this.goal = unpack(typeof p === 'string' ? PALETTES[p] : p); this.k = 0; this.sec = sec; }
  snapshot() { const c = this.cur, o = {}; COLS.forEach((k) => (o[k] = c[k].clone())); NUMS.forEach((k) => (o[k] = c[k])); o.sunDir = c.sunDir.clone(); o.discDir = c.discDir.clone(); return o; }
  mix(a, b, k) { const c = this.cur; COLS.forEach((n) => c[n].lerpColors(a[n], b[n], k)); NUMS.forEach((n) => (c[n] = a[n] + (b[n] - a[n]) * k)); c.sunDir.lerpVectors(a.sunDir, b.sunDir, k).normalize(); c.discDir.lerpVectors(a.discDir, b.discDir, k).normalize(); this.apply(); }
  apply() {
    const c = this.cur, u = this.u, d = this.dim;
    this.fog.color.copy(c.fog); this.fog.near = c.near; this.fog.far = c.far;
    this.hemi.color.copy(c.hemiS); this.hemi.groundColor.copy(c.hemiG); this.hemi.intensity = c.hemiI * d;
    this.sun.color.copy(c.sun); this.sun.intensity = c.sunI * d;
    u.top.value = c.top; u.mid.value = c.mid; u.low.value = c.low; u.sunC.value = c.sun; u.sunD.value = c.discDir;
    u.stars.value = c.stars; u.clouds.value = c.clouds; u.disc.value = c.disc; u.dim.value = d;
    this.fogShade = d; this.fog.color.multiplyScalar(d);
    this.lamps.mat.uniforms.uGain.value = c.lamp; this.lamps.mat.uniforms.uFogNear.value = c.near; this.lamps.mat.uniforms.uFogFar.value = c.far * 1.15;
    this.placeSun();
  }
  placeSun() { this.sun.position.copy(this.focus).addScaledVector(this.cur.sunDir, 55); this.sun.target.position.copy(this.focus); this.sun.target.updateMatrixWorld(); }
  /** Centre shadows here. Returns true when the shadow map should refresh. */
  follow(v) { if (this.focus.distanceToSquared(v) < 36) return false; this.focus.copy(v); this.placeSun(); return true; }
  update(dt, t) { this.u.uTime.value = t; if (this.goal) { this.k = Math.min(1, this.k + dt / this.sec); const e = this.k * this.k * (3 - 2 * this.k); this.mix(this.from, this.goal, e); if (this.k >= 1) this.goal = null; } }
  dispose() { this.dome.geometry.dispose(); this.dome.material.dispose(); this.sun.shadow?.map?.dispose(); }
}

/**
 * Calm water with sky tint, sun glitter and soft ripples.
 * With `geometry` (attribute aux: depth 0 to 1, flow 0 or 1; uv: second colour on flat water, across and down on falls)
 * the same surface also gets pale shallows, foam along the shore and falling water.
 */
export function createWater(ctx, w, h, { color = '#12404e', color2 = color, y = 0, x = 0, z = 0, segs = 1, geometry } = {}) {
  const m = new THREE.ShaderMaterial({
    transparent: true, fog: false, defines: geometry ? { SHORE: 1 } : {}, side: geometry ? THREE.DoubleSide : THREE.FrontSide,
    uniforms: { deep2: { value: new THREE.Color(color2) }, uTime: ctx.uniforms.uTime, deep: { value: new THREE.Color(color) }, sky: ctx.atmo.u.mid, low: ctx.atmo.u.low, sunC: ctx.atmo.u.sunC, sunD: ctx.atmo.u.sunD, fogC: { value: ctx.atmo.fog.color }, fr: { value: new THREE.Vector2(26, 150) }, drop: { value: new THREE.Vector4(0, 0, 0, 0) }, dim: ctx.atmo.u.dim },
    vertexShader: 'varying vec3 wp;\n#ifdef SHORE\nattribute vec2 aux; varying vec4 sh;\n#endif\nvoid main(){\n#ifdef SHORE\nsh=vec4(aux,uv);\n#endif\n vec4 p=modelMatrix*vec4(position,1.); wp=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 wp; uniform float uTime,dim; uniform vec3 deep,sky,low,sunC,sunD,fogC; uniform vec2 fr; uniform vec4 drop;
      #ifdef SHORE
      varying vec4 sh; uniform vec3 deep2;
      float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
      #endif
      vec2 g(vec2 p,vec2 d,float f,float s){ return d*cos(dot(p,d)*f+uTime*s)*f; }
      void main(){ vec2 p=wp.xz; vec3 V=cameraPosition-wp; float dist=length(V); V/=dist; float al=.96;
        vec2 n=g(p,vec2(.8,.6),.9,1.1)*.03+g(p,vec2(-.5,.86),1.7,1.6)*.02+g(p,vec2(.2,-.98),3.7,2.3)*.012+g(p,vec2(-.95,.3),6.3,3.1)*.007; n/=1.+dist*.035;
        float r=length(p-drop.xy); if(drop.w>0.){ float a=exp(-abs(r-drop.z)*.5)*drop.w; n+=normalize(p-drop.xy+1e-3)*sin((r-drop.z)*3.)*.35*a; }
        vec3 N=normalize(vec3(-n.x,1.,-n.y)); float F=.06+.94*pow(1.-max(0.,dot(N,V)),4.);
        vec3 R=reflect(-V,N); vec3 s=mix(low,sky,smoothstep(0.,.45,R.y));
        vec3 c=mix(deep,s,clamp(F*.95,0.,1.));
        #ifdef SHORE
        vec3 day=mix(low,sky,.5)*.55+sunC*.35;
        if(sh.y>.5){ float a=ns(vec2(sh.z*9.,sh.w*1.1-uTime*1.7)),b=ns(vec2(sh.z*21.,sh.w*2.3-uTime*2.6)); float f=smoothstep(.25,.95,a*.65+b*.45+smoothstep(2.2,3.1,sh.w)*.3);
          c=mix(mix(deep,day,.45),day*1.35,f); float e=min(sh.z,1.-sh.z); al=smoothstep(0.,.14,e+.1*a-.03)*(.72+.28*f); N=vec3(0.,0.,1.); R=vec3(0.,-1.,0.); }
        else { float d=sh.x; vec3 body=mix(mix(deep,deep2,sh.z),day,.32*(1.-smoothstep(.0,.7,d))); c=mix(body,s,clamp(F*.95,0.,1.));
          float lap=.09+.05*sin(uTime*.9+ns(p*.35)*6.3)+.07*ns(p*1.7+uTime*.12); float foam=smoothstep(lap,lap-.07,d)+.45*smoothstep(.04,.0,abs(d-lap*2.1-.04))*ns(p*2.6);
          c=mix(c,day*1.25,clamp(foam,0.,1.)*.8); al=mix(.6,.96,smoothstep(0.,.5,d)); }
        #endif
        
        c+=sunC*(pow(max(0.,dot(R,sunD)),180.)*2.2+pow(max(0.,dot(R,sunD)),24.)*.22);
        c*=dim; c=mix(c,fogC,smoothstep(fr.x*1.3,fr.y,dist));
        gl_FragColor=vec4(c,al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geometry || new THREE.PlaneGeometry(w, h, segs, segs).rotateX(-Math.PI / 2), m);
  mesh.position.set(x, y, z); mesh.name = 'water';
  mesh.onBeforeRender = () => m.uniforms.fr.value.set(ctx.atmo.fog.near, ctx.atmo.fog.far);
  return mesh;
}
