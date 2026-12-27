// Soft clouds one can fly between: painted once, drawn as one call, lit by the sky of the moment.
import * as THREE from './three.js';
import { canvasTex } from './materials.js';
import { rng } from './batch.js';

/** Browsers draw soft gradients with a fine raster, which shows as a weave when many lie on each other: average it away. */
function smooth(g, W) {
  const im = g.getImageData(0, 0, W, W), n = W * W, a = new Float32Array(n * 2), b = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2 + 1] = im.data[i * 4 + 3]; a[i * 2] = im.data[i * 4] * a[i * 2 + 1]; }
  const pass = (from, to, dx, dy, w) => { for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { let l = 0, k = 0; for (let i = 0; i < w; i++) { const o = i - (w >> 1), j = (Math.min(W - 1, Math.max(0, y + o * dy)) * W + Math.min(W - 1, Math.max(0, x + o * dx))) * 2; l += from[j]; k += from[j + 1]; } const j = (y * W + x) * 2; to[j] = l / w; to[j + 1] = k / w; } };
  const w = W > 300 ? 8 : 4; pass(a, b, 1, 0, w); pass(b, a, 0, 1, w); for (let i = 0; i < n; i++) { const k = a[i * 2 + 1], v = k > 0.01 ? a[i * 2] / k : 200; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = k; } g.putImageData(im, 0, 0);
}
/** Four clouds in one picture. Red: how much light falls on each part, alpha: how thick it is. */
const paint = (size) => canvasTex(size, size, (g, W) => {
  const q = W / 2, r = rng(41); g.clearRect(0, 0, W, W);
  for (let c = 0; c < 4; c++) {
    g.save(); g.beginPath(); g.rect((c % 2) * q, (c >> 1) * q, q, q); g.clip(); g.translate((c % 2) * q, (c >> 1) * q); g.scale(q / 256, q / 256);
    const heads = Array.from({ length: 5 + c }, (_, i) => { const t = (i + 0.5) / (5 + c); return [44 + t * 168 + (r() - 0.5) * 16, 150 - Math.sin(t * Math.PI) * (52 + r() * 26), 24 + Math.sin(t * Math.PI) * 24 + r() * 10]; });
    const puff = (x, y, R, v, a) => { const d = g.createRadialGradient(x, y, 0, x, y, R); d.addColorStop(0, `rgba(${v},${v},${v},${a})`); d.addColorStop(0.55, `rgba(${v},${v},${v},${a * 0.6})`); d.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = d; g.fillRect(x - R, y - R, R * 2, R * 2); };
    for (let i = 0; i < 70; i++) { const t = r(), x = 34 + t * 188, e = Math.sin(t * Math.PI); puff(x, 168 - r() * 26 * e, 16 + 22 * e * r(), 120 + r() * 40, 0.3); } // the shaded base
    for (let i = 0; i < 230; i++) { const [hx, hy, hr] = heads[(r() * heads.length) | 0], a = r() * 6.283, d = Math.sqrt(r()) * hr, x = hx + Math.cos(a) * d, y = hy + Math.sin(a) * d * 0.82, up = (hy - y) / hr; puff(x, y, 9 + r() * 15, Math.min(255, 188 + up * 62 + r() * 16) | 0, 0.2 + 0.16 * r()); }
    g.restore();
  }
  smooth(g, W);
}, { srgb: false });

/** `list`: [x, y, z, size, thickness 0 to 1] in world space. */
export function createClouds(ctx, list) {
  const n = list.length, map = paint(ctx.q.name === 'low' ? 256 : 512), geo = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 0.9), r = rng(17); geo.setIndex(base.index); geo.setAttribute('position', base.attributes.position); geo.setAttribute('uv', base.attributes.uv);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), look = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('at', at); geo.setAttribute('look', look); geo.instanceCount = n;
  const all = list.map(([x, y, z, s, a]) => ({ x, y, z, s, a, c: (r() * 4) | 0, flip: r() < 0.5 ? 1 : -1, v: 0.12 + r() * 0.25, d: 0 })), A = ctx.atmo;
  const u = { map: { value: map }, uTime: ctx.uniforms.uTime, mid: A.u.mid, low: A.u.low, top: A.u.top, sunC: A.u.sunC, fogC: { value: A.fog.color }, dim: A.u.dim, far: { value: 160 } };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'attribute vec4 at; attribute vec2 look; varying vec2 v, w; varying float a, dd; void main(){ float c=floor(look.x), f=look.y>0.?1.:-1.; vec2 q=vec2(f>0.?uv.x:1.-uv.x, .05+uv.y*.9); w=uv; v=(q+vec2(mod(c,2.),1.-floor(c/2.)))*.5; vec4 m=modelViewMatrix*vec4(at.xyz,1.); dd=length(m.xyz); a=abs(look.y)*smoothstep(at.w*.22,at.w*.75,dd); m.xy+=position.xy*at.w; gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec2 v, w; varying float a, dd; uniform sampler2D map; uniform vec3 mid,low,top,sunC,fogC; uniform float dim,far;
      void main(){ vec4 t=texture2D(map,v); vec2 m=min(w,1.-w); float al=smoothstep(.06,.62,t.a)*a*smoothstep(0.,.13,m.x)*smoothstep(0.,.13,m.y); if(al<.004) discard; float l=smoothstep(.55,.97,t.r); vec3 shade=mix(mix(mid,top,.4),fogC,.25)*.66, lit=mix(mix(low,sunC,.55),vec3(1.),.25)*.95; vec3 c=mix(shade,lit,l*(.45+.55*smoothstep(.12,.62,w.y))); c=mix(c,fogC,smoothstep(far*.35,far*1.1,dd)*.6);
        gl_FragColor=vec4(c*dim,al*(1.-smoothstep(far*1.05,far*1.45,dd)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.name = 'clouds'; let wait = 0;
  return { mesh, update(dt, t, eye) {
    if ((wait -= dt) > 0 && dt) return; wait = 0.12; u.far.value = ctx.atmo.fog.far;
    for (const c of all) c.d = (c.x - eye.x) ** 2 + (c.y - eye.y) ** 2 + (c.z - eye.z) ** 2; all.sort((p, q) => q.d - p.d); // far ones first
    all.forEach((c, i) => { at.setXYZW(i, c.x + Math.sin(t * 0.02 * c.v * 8 + c.z) * c.s * 0.12, c.y + Math.sin(t * 0.13 + c.x) * 0.15, c.z, c.s); look.setXY(i, c.c + 0.01, c.a * c.flip); }); at.needsUpdate = look.needsUpdate = true;
  }, dispose() { mesh.removeFromParent(); geo.dispose(); base.dispose(); mat.dispose(); map.dispose(); } };
}
