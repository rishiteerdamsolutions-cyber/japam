// Life on the water: small fish that turn below the surface and now and then leap, rings that run out from them and from those who bathe,
// and leaf cups with a flame that float down the river at the holy places. All of it moves in the shader; three draw calls, nothing to load.
import * as THREE from './three.js';

const quad = (g) => { g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); return g; };
const HOP = 'float hop(vec4 s,float t){ float T=9.+14.*s.x, c=t/T+s.y*7.; float f=fract(c)*T-2.; return f; }'; // seconds since the last leap began

/** spots: { fish: [[x, z, seed]], cups: [[x, z, dz, seed]], baths: [[x, z]] }, y: height of the water. */
export function createShore(ctx, { y, fish, cups, baths }) {
  const group = new THREE.Group(), fogC = { value: ctx.atmo.fog.color }, fr = { value: new THREE.Vector2(26, 150) }, base = { uTime: ctx.uniforms.uTime, fogC, fr, dim: ctx.atmo.u.dim, sunC: ctx.atmo.u.sunC, sky: ctx.atmo.u.mid }, seed = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
  const put = (g, m, name, order) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.name = name; o.renderOrder = order; o.onBeforeRender = () => fr.value.set(ctx.atmo.fog.near, ctx.atmo.fog.far); group.add(o); return o; };
  const inst = (g, name, list, n) => g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(list.flat()), n));
  if (fish.length) { // a body of eleven points, bent by its own swimming
    const g = new THREE.InstancedBufferGeometry(), P = [], I = [], prof = [[0.5, 0], [0.42, 0.055], [0.25, 0.095], [0.02, 0.1], [-0.2, 0.062], [-0.34, 0.022], [-0.5, 0.1]];
    for (const [z, w] of prof) P.push(-w, 0, z, 0, w * 0.75, z, w, 0, z); for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); inst(g, 'home', fish.map(([x, z, s]) => [x, y, z, s]), 4); inst(g, 'seed', fish.map((f, i) => [seed(i + f[2] * 9), seed(i * 3.1 + 1), seed(i * 7.7 + 2), seed(i * 5.3 + 4)]), 4);
    put(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: base, vertexShader: `attribute vec4 home, seed; uniform float uTime; varying float air, back, d; varying vec3 tone; ${HOP}
      vec2 way(float t){ float a=t*(.34+.22*seed.z)*(seed.w<.5?1.:-1.)+seed.x*6.28; return vec2(sin(a)*(.75+.5*seed.y)+.22*sin(a*2.3), cos(a)*(.6+.5*seed.z)); }
      void main(){ float t=uTime, f=hop(seed,t), k=clamp(f/.72,0.,1.), out1=step(.7,seed.w)*step(0.,f)*step(f,.72); float t0=t-f*out1; vec2 o=way(t0), v=normalize(way(t0+.05)-o); o+=v*.62*k*out1; float hi=out1*(4.*k*(1.-k))*.34, tilt=out1*(1.-2.*k)*1.0;
        float S=.17+.13*seed.y; vec3 p=position; p.x+=.09*sin(t*9.+seed.x*20.-p.z*6.)*(.5-p.z)*(1.-.4*out1); p.yz=vec2(p.y*cos(tilt)+p.z*sin(tilt), p.z*cos(tilt)-p.y*sin(tilt)); p*=S; back=position.y*8.; air=out1;
        vec3 w=vec3(home.x+o.x+v.y*p.x+v.x*p.z, home.y+.012+hi+p.y*mix(.12,1.,out1), home.z+o.y-v.x*p.x+v.y*p.z); d=distance(w,cameraPosition); tone=seed.x<.4?vec3(.9,.42,.12):seed.x<.7?vec3(.34,.36,.3):vec3(.72,.66,.52); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: 'uniform vec3 fogC,sunC,sky; uniform vec2 fr; uniform float dim; varying float air,back,d; varying vec3 tone; void main(){ vec3 c=tone*(sky*.45+sunC*.35)*(.55+.6*back); c=mix(c*.75,c*1.5,air)*dim; c=mix(c,fogC,smoothstep(fr.x*1.3,fr.y,d)); gl_FragColor=vec4(c,mix(.5,1.,air)*(1.-smoothstep(26.,38.,d)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), 'fish', 1);
  }
  const rings = [...fish.map(([x, z, s], i) => [x, z, 1, i]), ...baths.flatMap(([x, z], i) => [[x, z, 0, i * 0.37], [x, z, 0, i * 0.37 + 0.5]])];
  if (rings.length) {
    const g = quad(new THREE.InstancedBufferGeometry()); inst(g, 'home', rings.map(([x, z, k, s]) => [x, z, k, s]), 4); inst(g, 'seed', rings.map(([, , k, i]) => (k ? [seed(i + fish[i][2] * 9), seed(i * 3.1 + 1), seed(i * 7.7 + 2), seed(i * 5.3 + 4)] : [0, 0, 0, 0])), 4);
    put(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: base, vertexShader: `attribute vec4 home, seed; uniform float uTime; varying vec2 q; varying float r, a, d; ${HOP}
      vec2 way(float t){ float a=t*(.34+.22*seed.z)*(seed.w<.5?1.:-1.)+seed.x*6.28; return vec2(sin(a)*(.75+.5*seed.y)+.22*sin(a*2.3), cos(a)*(.6+.5*seed.z)); }
      void main(){ vec2 c=home.xy; if(home.z>.5){ float f=hop(seed,uTime), g=f-.72; vec2 o=way(uTime-f), v=normalize(way(uTime-f+.05)-o); c+=o+v*.62*step(0.,g); f=g>0.?g:f; r=.05+.5*f; a=step(.7,seed.w)*step(0.,f)*exp(-f*1.5)*.7; } else { float f=fract(uTime/3.4+home.w); r=.24+1.05*f; a=(1.-f)*smoothstep(0.,.12,f)*.4; }
        q=position.xz*(r+.12); vec3 w=vec3(c.x+q.x,${(y + 0.016).toFixed(3)},c.y+q.y); d=distance(w,cameraPosition); if(a<.01) w=vec3(0.,-999.,0.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: 'uniform vec3 sunC,sky; uniform float dim; varying vec2 q; varying float r,a,d; void main(){ float l=length(q)-r, k=exp(-l*l*900.)+.55*exp(-(l+.09)*(l+.09)*900.); gl_FragColor=vec4((sky*.7+sunC*.5)*dim,k*a*(1.-smoothstep(24.,36.,d)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), 'ripples', 1);
  }
  if (cups.length) { // part 0 the leaf cup, 1 the flame, 2 its glow, 3 its light on the water, drawn towards the eye
    const g = new THREE.InstancedBufferGeometry(), P = [], K = [], I = [], q4 = (k) => { const a = P.length / 3; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, 0, z); K.push(k); } I.push(a, a + 2, a + 1, a, a + 3, a + 2); };
    q4(3); { const a = P.length / 3, n = 10; P.push(0, 0.012, 0); K.push(0); for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; P.push(Math.cos(t) * 0.13, 0.05 + 0.03 * Math.cos(t * 2), Math.sin(t) * 0.1); K.push(0); I.push(a, a + 1 + ((i + 1) % n), a + 1 + i); } } q4(2); q4(1);
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); inst(g, 'home', cups, 4);
    put(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...base, gain: ctx.lamps.mat.uniforms.uGain }, vertexShader: `attribute vec4 home; attribute float part; uniform float uTime; varying float k, a, s; varying vec2 q;
      void main(){ float T=70.+30.*home.w, u=fract(uTime/T+home.w*7.); s=home.w; a=smoothstep(0.,.05,u)*smoothstep(1.,.95,u); vec3 c=vec3(home.x+.25*sin(uTime*.13+s*40.),${(y + 0.02).toFixed(3)}+.012*sin(uTime*1.1+s*30.),home.y+home.z*u); k=part; q=position.xz; vec3 E=cameraPosition-c; float d=length(E); a*=1.-smoothstep(45.,70.,d); vec3 w=c;
        if(part<.5){ float t=uTime*.2+s*9., C=cos(t), S=sin(t); w+=a*vec3(position.x*C-position.z*S,position.y,position.x*S+position.z*C); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }
        else if(part>2.5){ vec2 e=normalize(E.xz); w.xz+=vec2(e.y,-e.x)*q.x*.16+e*(q.y*.5+.5)*min(3.2,d*.16); w.y-=.012; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }
        else { w.y+=.12; vec4 v=viewMatrix*vec4(w,1.); if(part>1.5) v.xyz*=1.-min(.12,.7/d); v.xy+=q*(part>1.5?.5:.085)*vec2(part>1.5?1.:.55,1.)+vec2(0.,part>1.5?0.:.02); gl_Position=projectionMatrix*v; } }`,
      fragmentShader: `uniform float uTime, gain; varying float k, a, s; varying vec2 q; void main(){ vec3 c; float al=0.; if(k<.5){ c=vec3(.13,.2,.06); al=1.; if(a<.3) discard; c+=vec3(.5,.24,.05)*.5; } else if(k<1.5){ vec2 p=q; p.x+=.12*sin(uTime*7.+s*50.)*(p.y+1.); float w=.62*sqrt(max(0.,1.-p.y*p.y))*(1.-.55*(p.y*.5+.5)); float f=smoothstep(w,w*.35,abs(p.x)); c=mix(vec3(1.5,.55,.1),vec3(1.7,1.35,.7),f)*f*a; al=f*a; } else if(k<2.5){ float l=max(0.,1.-length(q)); c=vec3(1.,.5,.14)*l*l*.5*a*gain; } else { float t=q.y*.5+.5, l=max(0.,1.-abs(q.x+.35*sin(t*26.-uTime*3.+s*20.)*t)); c=vec3(1.,.55,.18)*l*l*(1.-t)*(1.-t)*.42*a*gain*(.75+.25*sin(t*40.-uTime*4.)); } gl_FragColor=vec4(c,al);\n#include <colorspace_fragment>\n}` }), 'cups', 2);
  }
  group.traverse((o) => { if (o.material) o.userData.own = true; });
  return { group, dispose() { group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); group.removeFromParent(); } };
}
