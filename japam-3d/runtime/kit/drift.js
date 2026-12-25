// Petals, snow or embers drifting on the wind around the pilgrim. One draw call, moved entirely on the GPU.
import * as THREE from './three.js';

export function createDrift(ctx, n = 70) {
  const g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(n * 4); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n * 4; i++) seed[i] = r();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0, -1, 0, 0.5, 0, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
  const U = { uTime: ctx.uniforms.uTime, at: { value: new THREE.Vector3() }, a: { value: new THREE.Color('#ffd3e2') }, b: { value: new THREE.Color('#f7a8c4') }, size: { value: 0.07 }, fall: { value: 0.35 }, glow: { value: 0 }, sunC: ctx.atmo.u.sunC, mid: ctx.atmo.u.mid };
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: false, uniforms: U,
    vertexShader: `attribute vec4 seed; uniform float uTime,size,fall; uniform vec3 at; varying float k; varying float f; varying vec2 q;
      void main(){ vec3 B=vec3(18.,9.,26.); vec3 p=seed.xyz*B; p.y-=uTime*fall*(.7+.6*seed.w); p.x+=uTime*.45+sin(uTime*.7+seed.w*40.)*.6; p.z+=uTime*.12;
        vec3 c=vec3(at.x,at.y+3.,at.z-13.); p=mod(p-c,B)-B*.5; vec3 e=abs(p)/(B*.5); f=(1.-smoothstep(.75,1.,max(e.x,max(e.y,e.z)))); p+=c; float d=distance(p,cameraPosition); f*=smoothstep(1.6,3.,d);
        float a=uTime*(1.+seed.w*2.)+seed.x*20.; vec3 v=vec3(position.x*cos(a),position.y*.8,position.x*sin(a)); float b=a*.7; v.yz=mat2(cos(b),-sin(b),sin(b),cos(b))*v.yz; k=seed.w; q=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(p+v*size*(.7+.7*seed.y),1.); }`,
    fragmentShader: `varying float k; varying float f; varying vec2 q; uniform vec3 a,b,sunC,mid; uniform float glow; void main(){ if(f<.02) discard; vec3 c=mix(a,b,step(.5,k)); c*=mix(sunC*.6+mid*.55,vec3(1.8),glow); gl_FragColor=vec4(c,f*.92);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.name = 'drift';
  return { mesh, follow: (v) => U.at.value.copy(v), look({ colors, size, fall, glow = 0 }) { U.a.value.set(colors[0]); U.b.value.set(colors[1]); U.size.value = size; U.fall.value = fall; U.glow.value = glow; }, dispose() { g.dispose(); m.dispose(); } };
}
