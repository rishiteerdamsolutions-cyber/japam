// Sky dome, fog and lights that all share one palette, and can blend between palettes.
import * as THREE from './three.js';

// top, mid, low = sky colours; fog; sun colour/intensity/direction; hemi sky/ground/intensity; stars, clouds, near/far
const P = (o) => ({ stars: 0, clouds: 0.5, near: 30, far: 165, lamp: 1, sunDir: [-0.5, 0.55, 0.3], discDir: [-0.1, 0.2, -0.97], sunI: 2.2, hemiI: 1.4, exposure: 1, disc: 1, ...o });
export const PALETTES = {
  morning: P({ top: '#4a90cc', mid: '#f4d3b4', low: '#ffb868', fog: '#f0c49a', sun: '#ffd08a', sunI: 3.0, sunDir: [-0.7, 0.55, 0.3], discDir: [-0.2, 0.2, -0.96], hemiS: '#c2dcf4', hemiG: '#b08050', hemiI: 1.45, lamp: 0.55, clouds: .62 }),
  rain: P({ top: '#5f7884', mid: '#a9b9b6', low: '#d2d6c6', fog: '#a7b8b0', sun: '#f4ead2', sunI: 1.5, sunDir: [-0.5, 0.75, 0.3], discDir: [-0.2, 0.3, -0.93], hemiS: '#cfdcdc', hemiG: '#7f8a62', hemiI: 1.9, lamp: 0.85, clouds: 1, disc: 0.15, near: 22, far: 130 }),
  noon: P({ top: '#2478c8', mid: '#86c8ee', low: '#dcefe8', fog: '#cfe6e2', sun: '#fff0cc', sunI: 3.2, sunDir: [0.4, 0.85, 0.3], discDir: [0.3, 0.6, -0.8], hemiS: '#d6ecff', hemiG: '#9a8a5a', hemiI: 1.55, lamp: 0.35, clouds: .7 }),
  gold: P({ top: '#3d5aa6', mid: '#f28a4c', low: '#ffbe52', fog: '#d98e62', sun: '#ffa648', sunI: 3.3, sunDir: [0.78, 0.42, 0.25], discDir: [0.14, 0.13, -0.98], hemiS: '#d8b0c0', hemiG: '#7a4a3a', hemiI: 1.25, lamp: 0.8, clouds: .7 }),
  dusk: P({ top: '#1a2360', mid: '#9a4478', low: '#ff8440', fog: '#7c4260', sun: '#ff8a48', sunI: 2.0, sunDir: [-0.7, 0.42, 0.3], discDir: [-0.12, 0.08, -0.99], hemiS: '#8a78b8', hemiG: '#5a2f38', hemiI: 1.5, stars: 0.45, lamp: 1.1, clouds: .72 }),
  night: P({ top: '#050a28', mid: '#18205a', low: '#4a3468', fog: '#271f45', sun: '#9ab0ff', sunI: 1.0, sunDir: [0.6, 0.65, 0.35], discDir: [0.17, 0.42, -0.9], hemiS: '#5b62b0', hemiG: '#4a2636', hemiI: 1.35, stars: 1, lamp: 1.35, disc: 0.75, clouds: .45 }),
  shrine: P({ top: '#0c0508', mid: '#1d0b0c', low: '#35160e', fog: '#1a0a0a', sun: '#ffbe78', sunI: 0.8, sunDir: [0.3, 0.8, 0.6], discDir: [0, 1, 0], hemiS: '#a06a48', hemiG: '#3a1a14', hemiI: 0.85, clouds: 0, lamp: 1.25, near: 12, far: 46, disc: 0 }),
  forest: P({ top: '#2f7f9a', mid: '#cfe4c8', low: '#ffdf96', fog: '#a3bd7e', sun: '#ffe9a0', sunI: 2.9, sunDir: [0.65, 0.7, 0.15], discDir: [0.2, 0.34, -0.92], hemiS: '#cfe8c0', hemiG: '#4e5a30', hemiI: 1.25, lamp: 0.6, far: 120, clouds: .6 }),
  snow: P({ top: '#2a6cc0', mid: '#a8d0f0', low: '#ffdcb8', fog: '#c9dbe8', sun: '#ffe2b8', sunI: 3.0, sunDir: [-0.75, 0.5, 0.3], discDir: [-0.18, 0.26, -0.95], hemiS: '#dcebff', hemiG: '#8c98ac', hemiI: 1.4, lamp: 0.6, far: 175, clouds: .65 }),
  deva: P({ top: '#2a2a7a', mid: '#c07ab8', low: '#ffd7a0', fog: '#d49ab0', sun: '#ffe0b0', sunI: 2.3, sunDir: [0.6, 0.6, 0.35], discDir: [0.08, 0.2, -0.97], hemiS: '#e0c8ff', hemiG: '#b07a80', hemiI: 1.7, stars: 0.7, clouds: .85, lamp: 1 }),
  shakti: P({ top: '#1a0616', mid: '#6d1226', low: '#f0582a', fog: '#5d1a24', sun: '#ff8a4a', sunI: 2.0, sunDir: [0.65, 0.45, 0.3], discDir: [0.1, 0.12, -0.98], hemiS: '#b05a68', hemiG: '#5a1c1c', hemiI: 1.4, stars: 0.4, lamp: 1.3, clouds: .75 }),
  indigo: P({ top: '#060a26', mid: '#143a66', low: '#3f86a0', fog: '#153352', sun: '#a8d0ff', sunI: 1.3, sunDir: [-0.6, 0.62, 0.35], discDir: [-0.16, 0.44, -0.88], hemiS: '#5f8ec8', hemiG: '#23304e', hemiI: 1.45, stars: 1, lamp: 1.3, disc: 0.8, clouds: .5 }),
  // the end of the road, and the sky into which the Divya Vimana rises
  salokyam: P({ top: '#1d5cb0', mid: '#7db4e2', low: '#ffd6a2', fog: '#d9c4d0', sun: '#ffe9c0', sunI: 2.1, sunDir: [-0.72, 0.6, -0.12], discDir: [0.12, 0.2, -0.97], hemiS: '#cfdcff', hemiG: '#a07c80', hemiI: 1.05, lamp: 0.42, clouds: .45 }),
  apavarga: P({ top: '#143a86', mid: '#5a8cc8', low: '#ffd9b0', fog: '#ddc6cc', sun: '#ffe6b0', sunI: 3.0, sunDir: [-0.4, 0.55, 0.7], discDir: [0, 0.1, -1], hemiS: '#dce6ff', hemiG: '#d8a888', hemiI: 1.6, stars: 0.25, lamp: 0.6, clouds: .07, far: 190 }),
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
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: U, defines: { OCT: q.name === 'low' ? 3 : 5 },
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*50.,1.); gl_Position=p; }',
      fragmentShader: `varying vec3 d; uniform vec3 top,mid,low,fogC,sunC,sunD; uniform float stars,clouds,uTime,disc,dim;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float fbm(vec2 p){ float a=0.,k=.5; for(int i=0;i<OCT;i++){ a+=k*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; k*=.5; } return a/(1.-k*2.); }
        // billowing cloud: how thick it is at q
        float puff(vec2 q){ float w=fbm(q*.55+9.); return fbm(q+vec2(w,-w)*1.1); }
        void main(){ vec3 v=normalize(d); float y=v.y,moon=smoothstep(-.02,.12,sunC.b-sunC.r);
          vec3 c=mix(low,mid,smoothstep(.0,.15,y)); c=mix(c,top,smoothstep(.06,.4,y));
          // light scattered around the sun: a wide warm bloom, longer along the horizon, a bright halo, faint shafts, and the disc itself, too bright to look at
          float s=max(0.,dot(v,sunD)),day=1.-moon,lowSun=1.-smoothstep(.05,.5,sunD.y); vec3 warm=mix(sunC,vec3(1.,.42,.16),.45*lowSun*day);
          vec3 fl=normalize(vec3(v.x,v.y*2.1+(1.-2.1)*sunD.y,v.z)); float broad=pow(max(0.,dot(fl,sunD)),7.);
          c=mix(c,c*.72+warm*.62,broad*(.4-.2*moon)*disc); float ang=acos(min(1.,s)); c+=(warm*exp(-ang*9.)*.42+mix(warm,sunC,.6)*exp(-ang*26.)*1.15+vec3(1.,.93,.78)*exp(-ang*70.)*2.6*day)*mix(1.,.4,moon)*disc;
          if(disc>.01&&ang<.7&&y>-.05){ vec3 ex=normalize(cross(vec3(0.,1.,0.),sunD)),ey=cross(sunD,ex); float a=atan(dot(v,ey),dot(v,ex)); float r=n(vec2(a*5.+3.,uTime*.03))*.6+n(vec2(a*13.,uTime*.05+4.))*.4; c+=warm*pow(r,3.)*exp(-ang*6.)*.3*day*disc; }
          vec3 orb=vec3(0.); float in1=mix(smoothstep(.034,.019,ang),smoothstep(.0345,.0325,ang),step(.5,moon))*disc; if(moon>.5){ vec3 ex=normalize(cross(vec3(0.,1.,0.),sunD)); vec2 q=vec2(dot(v,ex),v.y-sunD.y)/.034; float sea=smoothstep(.42,.72,fbm(q*1.5+5.)); orb=vec3(1.,.97,.9)*(1.12-.34*sea)*(1.-.25*dot(q,q)); } else orb=mix(vec3(1.,.9,.66),sunC,.35)*4.5;
          c=mix(c,orb,in1);
          if(clouds>.01&&y>.015){ vec2 dir=normalize(sunD.xz-v.xz+1e-4); float up=smoothstep(.015,.14,y);
            vec2 hi=v.xz/(y+.16); float cir=fbm(vec2(dot(hi,vec2(.8,.6))*.9,dot(hi,vec2(-.6,.8))*3.4)+uTime*.003); cir=smoothstep(.5,.86,cir)*up*clouds; c=mix(c,mix(mid,sunC,.5)*1.12+warm*pow(s,6.)*.3*day,cir*.42);
            vec2 q=v.xz/(y+.3)*1.75+vec2(uTime*.008,0.); float f=puff(q),a=smoothstep(.5,.68,f)*up; if(a>.01){ float g=puff(q+dir*.16); float lit=clamp(.55+(f-g)*4.2,0.,1.),thick=smoothstep(.55,.85,f);
              vec3 shade=mix(mix(mid,top,.45),fogC,.35)*mix(.92,1.25,moon),sunny=mix(mix(low,sunC,.6),vec3(1.),.22*day)*mix(1.12,.62,moon); vec3 cl=mix(shade,sunny,lit*(1.-.45*thick)+.12); cl+=warm*pow(s,14.)*(1.-thick)*.85*disc*(1.-.5*moon); // the rim of a cloud before the sun shines
              c=mix(c,cl,a*clamp(clouds*1.25,0.,.94)*(1.-in1*.5)); } }
          if(stars>.01 && y>.05){ vec2 q=vec2(atan(v.x,v.z)*38.,asin(y)*44.); vec2 i=floor(q); float r=h(i); vec2 o=fract(q)-.5-(vec2(h(i+3.),h(i+7.))-.5)*.6;
            float band=pow(fbm(vec2(v.x*2.+v.y*2.4,v.z*2.-v.y)*1.6+2.),2.)*smoothstep(.55,.0,abs(v.x*.75+v.y*.62-.42)); c+=vec3(.42,.46,.72)*band*.22*stars*smoothstep(.12,.5,y); // the river of stars
            c+=mix(vec3(1.,.9,.76),vec3(.8,.9,1.),h(i+11.))*step(.9,r)*smoothstep(.05+.09*h(i+5.),.0,length(o))*stars*smoothstep(.05,.4,y)*(.7+.5*sin(uTime*2.+r*90.)); }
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
        #ifdef SHORE
        { float far=ns(vec2(atan(R.x,R.z)*9.,1.))*.09+ns(vec2(atan(R.x,R.z)*31.,4.))*.035; s=mix(s,mix(fogC,deep,.45)*.8,.62*smoothstep(far+.05,far-.02,R.y)); } // the trees of the far bank stand on their heads in the water
        #endif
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
