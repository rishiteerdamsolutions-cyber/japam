// Fireflies over the grass on both sides of the path, in the lands where it is night. Each one wanders over a small place of its own
// and lights the end of its body for a moment, then goes dark. From close by one sees the insect, from afar only its light. One draw call.
import * as THREE from './three.js';
import { pathX, pathY } from './path.js';

/** How many are out under each light of the sky: all of them at night, a few when the evening begins. */
const OUT = { night: 1, indigo: 1, dusk: 0.35, shakti: 0.3 }, DEEP = 30;

export function createFireflies(ctx, n = 40) {
  const g = new THREE.InstancedBufferGeometry(), home = new Float32Array(n * 4), seed = new Float32Array(n * 4); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n * 4; i++) seed[i] = r();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const H = new THREE.InstancedBufferAttribute(home, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('home', H); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: ctx.uniforms.uTime },
    vertexShader: `attribute vec4 home, seed; uniform float uTime; varying vec2 q; varying float lit, far, wing;
      vec3 way(float t){ return vec3(sin(t*.31+seed.x*40.)*.9+sin(t*.83+seed.y*30.)*.28, sin(t*.43+seed.z*50.)*.24+sin(t*1.3+seed.x*20.)*.06, sin(t*.27+seed.y*60.)*.8+sin(t*.71+seed.z*20.)*.3); }
      void main(){ float t=uTime*(.8+.5*seed.w); vec3 p=home.xyz+way(t), v=(viewMatrix*vec4(way(t+.08)-way(t),0.)).xyz;
        // the light: quick to come, slower to go, then a pause that is never twice the same
        float T=2.2+1.7*seed.x, c=uTime/T+seed.z*9., f=fract(c)*T, late=fract(sin(floor(c)*12.9+seed.y*78.)*437.)*(T-1.9); f-=late; lit=smoothstep(0.,.18,f)*(1.-smoothstep(.55,1.6,f))*home.w;
        float d=distance(p,cameraPosition); far=home.w*smoothstep(${DEEP.toFixed(1)},${(DEEP - 8).toFixed(1)},d)*smoothstep(1.2,2.2,d); lit*=smoothstep(${DEEP.toFixed(1)},${(DEEP - 8).toFixed(1)},d)*smoothstep(1.2,2.2,d); wing=sin(uTime*55.+seed.w*30.);
        vec2 h=length(v.xy)>1e-4?normalize(v.xy):vec2(1.,0.); h=normalize(vec2(h.x,h.y*.5+.18)); if(h.x*v.x<0.) h.x=-h.x; vec2 o=vec2(-h.y,h.x)*sign(h.x+1e-5); float K=clamp(d*.27,1.,3.2), R=.17*K; q=position.xy*R; vec4 e=viewMatrix*vec4(p,1.); e.xy+=h*q.x+o*q.y; if(far<.01) e.xyz=vec3(0.,0.,9.); gl_Position=projectionMatrix*e; q=position.xy*.17; }`,
    fragmentShader: `varying vec2 q; varying float lit, far, wing;
      float el(vec2 p, vec2 c, vec2 r, float w){ return 1.-smoothstep(-w,w,length((p-c)/r)*min(r.x,r.y)-min(r.x,r.y)); }
      void main(){ float w=fwidth(q.y)*.8+1e-5, a=0.; vec3 c=vec3(0.);
        // body: head, breast shield, wing cases, the lantern at the rear; two wings beating above
        float up=.55+.35*wing; vec2 k=q-vec2(-.002,.004); k=vec2(k.x*.6+k.y*.8,-k.x*.8+k.y*.6); float wg=el(k,vec2(.012,.006),vec2(.021,.0062*up+.002),w)*.4;
        c=mix(c,vec3(.42,.4,.34),wg); a=max(a,wg);
        float bd=el(q,vec2(-.002,0.),vec2(.018,.0058),w), th=el(q,vec2(.0155,.0006),vec2(.0062,.0052),w), hd=el(q,vec2(.0222,-.0004),vec2(.0036,.0034),w), tl=el(q,vec2(-.0165,-.0012),vec2(.0085,.0052),w);
        c=mix(c,vec3(.035,.022,.015),bd); c=mix(c,vec3(.42,.13,.04),th); c=mix(c,vec3(.03,.02,.02),hd); vec3 lamp=mix(vec3(.38,.36,.16),vec3(1.5,1.7,.5),lit); c=mix(c,lamp,tl); a=max(a,max(max(bd,th),max(hd,tl)));
        float l=length(q-vec2(-.0165,-.0012)), edge=1.-smoothstep(.6,1.,length(q)/.17/1.02); 
        vec3 glow=vec3(.72,1.,.2)*(.7*exp(-l*l/.0016)+.3*exp(-l/.05))*lit*max(edge,0.);
        glow+=vec3(1.,1.,.55)*exp(-l*l/max(1.6e-4,w*w*5.))*lit; a*=far; gl_FragColor=vec4(c*a+glow,a); if(gl_FragColor.a+lit<.01) discard;
        gl_FragColor.rgb=pow(gl_FragColor.rgb,vec3(.8)); }` });
  const mesh = new THREE.Mesh(g, m), slot = new Int32Array(n).fill(1e9); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = 'fireflies'; mesh.visible = false;
  return {
    mesh,
    /** Those left behind the camera find a new place in front. chunkAt(z): the destination there. */
    update(z, chunkAt, share = 1) {
      let any = false, moved = false; for (let i = 0; i < n; i++) {
        const own = (i / n) * DEEP, k = Math.floor((z - own) / DEEP); if (slot[i] !== k) {
          slot[i] = k; moved = true; const at = k * DEEP + own, e = Math.abs(Math.sin(k * 12.9 + i * 78.2) * 4375.5) % 1, u = (e * 17) % 1, side = i % 2 ? 1 : -1, x = pathX(at) + side * (i % 5 ? 2.5 + 4.6 * e * e : 0.8 + 1.4 * e), ch = chunkAt(at), out = ch?.floor && !ch.kit.cloud && !ch.kit.snow ? OUT[ch.ep.light] || 0 : 0;
          const gy = out ? Math.max(ch.floor(x, at), ch.kit.water ? ch.kit.water.y : -99) : pathY(at); home[i * 4] = x; home[i * 4 + 1] = gy + (i % 5 ? 0.55 + 1.5 * u * u : 1.9 + 0.9 * u); home[i * 4 + 2] = at; home[i * 4 + 3] = (i * 0.618) % 1 < out * share ? 1 : 0; if (out && !ch) slot[i] = 1e9;
        }
        if (home[i * 4 + 3]) any = true;
      }
      if (moved) H.needsUpdate = true; mesh.visible = any;
    },
    /** Look for new places, after the land around has changed. */
    again() { slot.fill(1e9); },
    dispose() { g.dispose(); m.dispose(); },
  };
}
