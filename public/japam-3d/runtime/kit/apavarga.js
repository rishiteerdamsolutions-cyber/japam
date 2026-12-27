// The last word of the pilgrimage, written in the sky: golden letters with real depth, cut like old inscriptions.
// Only the five letters it needs are drawn (A, G, P, R, V), so no font has to be loaded and every phone shows the same shapes.
import * as THREE from './three.js';

const PI = Math.PI, rad = PI / 180;
const poly = (...p) => { const s = new THREE.Shape(); p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
/** The foot (d = 1) or head (d = -1) of a stroke: a thin slab that runs into the stroke in a curve. */
const serif = (x, y, w, st, d = 1) => { const s = new THREE.Shape(), h = 0.026 * d, k = 0.12 * d; s.moveTo(x - w / 2, y); s.lineTo(x + w / 2, y); s.lineTo(x + w / 2, y + h); s.quadraticCurveTo(x + st / 2 + 0.012, y + h * 1.2, x + st / 2, y + k); s.lineTo(x - st / 2, y + k); s.quadraticCurveTo(x - st / 2 - 0.012, y + h * 1.2, x - w / 2, y + h); s.closePath(); return s; };
const bowl = (cy, ry) => { const s = new THREE.Shape(), t = 0.045; s.moveTo(0.18, cy + ry); s.lineTo(0.36, cy + ry); s.absellipse(0.36, cy, 0.3, ry, PI / 2, -PI / 2, true); s.lineTo(0.18, cy - ry); s.lineTo(0.18, cy - ry + t); s.lineTo(0.345, cy - ry + t); s.absellipse(0.345, cy, 0.16, ry - t, -PI / 2, PI / 2, false); s.lineTo(0.18, cy + ry - t); s.closePath(); return s; };
const stem = () => [poly([0.12, 0.02], [0.275, 0.02], [0.275, 0.98], [0.12, 0.98]), serif(0.1975, 0, 0.4, 0.155), serif(0.17, 1, 0.34, 0.1, -1)];
const half = (s) => s.map((p) => { const q = new THREE.Shape(p.getPoints(14).map((v) => new THREE.Vector2(0.92 - v.x, 1 - v.y))); return q; });
const slant = () => [poly([0.385, 1.0], [0.5, 1.03], [0.885, 0.02], [0.715, 0.02]), poly([0.415, 0.99], [0.48, 0.99], [0.152, 0.02], [0.088, 0.02]), serif(0.12, 0, 0.27, 0.075), serif(0.8, 0, 0.36, 0.18)];
const ring = () => { const s = new THREE.Shape(), a = 44 * rad, b = 316 * rad; s.moveTo(0.5 + 0.48 * Math.cos(a), 0.5 + 0.52 * Math.sin(a)); s.absellipse(0.5, 0.5, 0.48, 0.52, a, b, false); s.lineTo(0.53 + 0.335 * Math.cos(b), 0.5 + 0.468 * Math.sin(b)); s.absellipse(0.53, 0.5, 0.335, 0.468, b, a, true); s.closePath(); return s; };
const GLYPH = {
  A: [0.92, () => [...slant(), poly([0.23, 0.335], [0.72, 0.335], [0.7, 0.39], [0.25, 0.39])]],
  V: [0.92, () => half(slant())],
  P: [0.68, () => [...stem(), bowl(0.72, 0.28)]],
  R: [0.93, () => [...stem(), bowl(0.745, 0.255), poly([0.3, 0.5], [0.48, 0.52], [0.79, 0.075], [0.94, 0.024], [0.94, 0], [0.7, 0])]],
  G: [0.94, () => [ring(), poly([0.78, 0.875], [0.862, 0.985], [0.884, 0.985], [0.884, 0.69], [0.862, 0.69], [0.83, 0.79]), poly([0.735, 0.4], [0.885, 0.4], [0.885, 0.13], [0.735, 0.06]), serif(0.81, 0.45, 0.36, 0.15, -1)]],
};
const KERN = { PA: -0.17, AV: -0.22, VA: -0.22, AR: -0.02, RG: -0.07, GA: -0.03 }, WORD = 'APAVARGA';

/** The word as one mesh. Cap height 1, centred. `k` 0 to 1 lets it come out of the light, letter after letter. */
export function createApavarga(ctx) {
  const pos = [], nor = [], li = []; let x = 0;
  [...WORD].forEach((c, i) => {
    const [w, draw] = GLYPH[c]; x += i ? 0.1 + (KERN[WORD[i - 1] + c] || 0) : 0;
    for (const s of draw()) { const g = new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.022, bevelSegments: 2, curveSegments: ctx.q.name === 'low' ? 10 : 20 }), P = g.attributes.position, N = g.attributes.normal; for (let j = 0; j < P.count; j++) { pos.push(P.getX(j) + x, P.getY(j), P.getZ(j)); nor.push(N.getX(j), N.getY(j), N.getZ(j)); li.push(i / WORD.length); } g.dispose(); }
    x += w;
  });
  const W = x, geo = new THREE.BufferGeometry(); for (let i = 0; i < pos.length; i += 3) { pos[i] -= W / 2; pos[i + 1] -= 0.5; pos[i + 2] -= 0.065; }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('li', new THREE.Float32BufferAttribute(li, 1));
  const u = { k: { value: 0 }, uTime: ctx.uniforms.uTime, W: { value: W } };
  const mat = new THREE.ShaderMaterial({ fog: false, uniforms: u,
    vertexShader: 'attribute float li; varying vec3 p, n, e; varying float l; void main(){ p=position; n=normal; l=li; vec4 m=modelViewMatrix*vec4(position,1.); e=normalize((inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-position); gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec3 p, n, e; varying float l; uniform float k, uTime, W;
      float h(vec2 v){ return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453); } float ns(vec2 v){ vec2 i=floor(v),f=fract(v); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float a=clamp(k*1.75-l*.75,0.,1.), d=ns(p.xy*7.)*.55+ns(p.xy*19.)*.25+(.5-p.y)*.2, edge=a*1.12-d; if(edge<0.) discard;
        vec3 N=normalize(n), E=normalize(e), R=reflect(-E,N); float y=p.y+.5, front=smoothstep(.4,.95,N.z);
        // polished gold: a bright sky above, a warm dark line at the horizon, light from below
        float s=R.y+.35*(y-.5); vec3 gold=mix(vec3(.42,.15,.02),vec3(.95,.52,.10),smoothstep(-.7,.05,s)); gold=mix(gold,vec3(1.,.86,.48),smoothstep(.0,.62,s)); vec3 face=mix(vec3(.93,.42,.05),vec3(1.,.70,.20),smoothstep(.05,.95,y)); vec3 c=mix(gold*mix(.62,1.,smoothstep(-.6,.7,N.y)),face,front*.8);
        float run=mod(uTime*.62,W*1.9)-W*.65, sweep=exp(-pow((p.x+p.y*.35-run)*2.6,2.)); c+=vec3(1.,.95,.8)*sweep*(.18+.5*(1.-front)); c+=vec3(1.,.85,.5)*smoothstep(.16,0.,edge)*(1.-step(1.,a))*1.6;
        gl_FragColor=vec4(c*1.12,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(geo, mat), glow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.7, 5.2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'varying vec2 u2; void main(){ u2=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u2; uniform float k,uTime; void main(){ float r=length(vec2(u2.x*.92,u2.y)); float a=pow(max(0.,1.-r),2.2)*(.30+.03*sin(uTime*.9))*k; gl_FragColor=vec4(vec3(1.,.72,.34)*a,1.); }' }));
  glow.position.z = -0.6; glow.renderOrder = 4; mesh.renderOrder = 5; const group = new THREE.Group(); group.add(glow, mesh); group.name = 'apavarga'; group.visible = false;
  return { group, width: W, set k(v) { u.k.value = v; group.visible = v > 0; }, get k() { return u.k.value; }, dispose() { group.removeFromParent(); geo.dispose(); mat.dispose(); glow.geometry.dispose(); glow.material.dispose(); } };
}
