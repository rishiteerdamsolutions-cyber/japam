// Finely turned stone, brass, cloth and a real mirror floor for the acharya lobbies.
import * as THREE from '../../runtime/kit/three.js';
import { canvasTex } from '../../runtime/kit/materials.js';
import { bbox, lathe, ball, torus, cyl, rng } from '../../runtime/kit/batch.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export { v3 };

/** Pale marble with soft veins, tiling. Multiplies the vertex colour. */
function marbleTex(seed = 3) {
  return canvasTex(512, 512, (g, W) => {
    g.fillStyle = '#f1efec'; g.fillRect(0, 0, W, W); const r = rng(seed);
    const wrap = (fn) => { for (const x of [-W, 0, W]) for (const y of [-W, 0, W]) { g.save(); g.translate(x, y); fn(); g.restore(); } };
    for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * W, R = 40 + r() * 90, a = 0.03 + r() * 0.05, d = r() < 0.5; wrap(() => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, d ? `rgba(120,108,100,${a})` : `rgba(255,255,255,${a * 3})`); q.addColorStop(1, 'rgba(200,195,190,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }); }
    for (let i = 0; i < 9; i++) { const pts = []; let x = r() * W, y = r() * W, a = 0.6 + r() * 0.5; for (let k = 0; k < 40; k++) { pts.push([x, y]); a += (r() - 0.5) * 0.5; x += Math.cos(a) * 12; y += Math.sin(a) * 12; } const w = 0.5 + r() * 1.6, o = 0.1 + r() * 0.16; wrap(() => { g.beginPath(); pts.forEach(([p, q], k) => (k ? g.lineTo(p, q) : g.moveTo(p, q))); g.strokeStyle = `rgba(112,98,92,${o})`; g.lineWidth = w; g.stroke(); g.strokeStyle = `rgba(140,128,120,${o * 0.3})`; g.lineWidth = w * 5; g.stroke(); }); }
  }, { repeat: true, srgb: false });
}
/** Polished materials for halls. Freed with the world, since they hang on its meshes. */
export function hallMaterials(ctx) {
  const map = marbleTex(), hi = ctx.q.metal, mk = (std, phong) => ctx.sq(hi ? new THREE.MeshStandardMaterial({ vertexColors: true, envMap: ctx.env, ...std }) : new THREE.MeshPhongMaterial({ vertexColors: true, map: std.map || null, side: std.side ?? THREE.FrontSide, ...phong }));
  return { ...ctx.mats, marble: mk({ map, roughness: 0.42, envMapIntensity: 0.35 }, { shininess: 30, specular: 0x222222 }), brass: mk({ metalness: 0.95, roughness: 0.27, envMapIntensity: 1.4, side: THREE.DoubleSide }, { shininess: 70, specular: 0x9a7030 }), velvet: mk({ roughness: 0.85, envMapIntensity: 0.18, side: THREE.DoubleSide }, { shininess: 6, specular: 0x140808 }), petal: mk({ roughness: 0.5, envMapIntensity: 0.4, side: THREE.DoubleSide }, { shininess: 30, specular: 0x2a2222 }), wood: mk({ roughness: 0.48, envMapIntensity: 0.4 }, { shininess: 26, specular: 0x241a14 }) };
}

/** Turned temple column: square foot, vase, fluted shaft, ring, bell, bracket. Height h, radius r. */
export function column(b, x, z, h, r, color, { y = 0, mat = 'marble', gold = '#e0a040', seg = 24, flutes = 12 } = {}) {
  b.at(x, y, z, () => {
    b.add(bbox(r * 3.1, r * 0.7, r * 3.1, 0.08), mat, color); b.add(bbox(r * 2.7, r * 0.45, r * 2.7, 0.06), mat, color, { y: r * 0.7 });
    const L = (p, m = mat, c = color, s = seg) => b.add(lathe(p, s), m, c, { y: 0, ao: 0.12 }), k = r * 1.15;
    L([[r * 1.35, k], [r * 1.42, k + r * 0.12], [r * 1.35, k + r * 0.24], [r * 1.1, k + r * 0.34], [r * 1.04, k + r * 0.5], [r * 1.28, k + r * 0.85], [r * 1.36, k + r * 1.2], [r * 1.22, k + r * 1.6], [r * 0.98, k + r * 1.85], [r * 0.94, k + r * 2]]);
    const y0 = k + r * 2, y1 = h - r * 3.1, g = fluted(r * 0.94, r * 0.8, y1 - y0, flutes); b.add(g, mat, color, { y: y0, ao: 0.1 });
    for (const [t, w] of [[0, 1.02], [0.5, 0.96], [1, 0.9]]) b.add(torus(1, 0.1, 6, seg), 'brass', gold, { y: y0 + (y1 - y0) * t, rx: Math.PI / 2, sx: r * w, sy: r * w, sz: r * 1.1 });
    L([[r * 0.8, y1], [r * 0.95, y1 + r * 0.2], [r * 1.35, y1 + r * 0.62], [r * 1.42, y1 + r * 0.82], [r * 1.1, y1 + r * 1.08], [r * 0.9, y1 + r * 1.2], [r * 1.2, y1 + r * 1.42], [r * 1.55, y1 + r * 1.7], [r * 1.58, y1 + r * 1.84]]);
    b.add(bbox(r * 3.3, r * 0.4, r * 3.3, 0.06), mat, color, { y: y1 + r * 1.84 }); b.add(bbox(r * 5, r * 0.42, r * 1.9, 0.08), mat, color, { y: y1 + r * 2.24 }); b.add(bbox(r * 6.2, r * 0.44, r * 1.9, 0.08), mat, color, { y: y1 + r * 2.66 });
  });
}
const flu = new Map();
function fluted(r0, r1, h, n) {
  const key = [r0, r1, h, n].join(); if (flu.has(key)) return flu.get(key); const seg = n * 4, g = new THREE.CylinderGeometry(1, 1, h, seg, 4, true).translate(0, h / 2, 0), P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), t = P.getY(i) / h, c = Math.cos(a * n), r = (r0 + (r1 - r0) * t) * (1 + 0.035 * c), s = 0.42 * Math.sin(a * n); P.setX(i, Math.cos(a) * r); P.setZ(i, Math.sin(a) * r); const nx = Math.cos(a) - Math.sin(a) * s, nz = Math.sin(a) + Math.cos(a) * s, l = Math.hypot(nx, nz); N.setXYZ(i, nx / l, 0, nz / l); }
  flu.set(key, g); return g;
}

/** Cupped lotus petal, base at the origin, tip up and outward (+z). */
export const petalGeo = (() => { const m = new Map(); return (w, h, out = 0.35, cup = 0.3, nu = 8, nv = 9) => { const k = [w, h, out, cup, nu, nv].join(); if (m.has(k)) return m.get(k); const p = [], id = [], c = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = j / nv, u = (i / nu) * 2 - 1, ww = w * 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * v)), 0.62) * (1 - 0.1 * v), tip = v * v; p.push(u * ww, h * (v - 0.12 * tip * v) - 0.03 * h * u * u * v, h * out * (Math.sin(v * 2.2) * 0.75 + tip * 0.35) - cup * w * 0.5 * u * u * (1 - 0.35 * v)); const s = 0.72 + 0.28 * v, rib = 1 - 0.1 * Math.pow(Math.abs(Math.cos(u * 9)), 8); c.push(s * rib, s * rib, s * rib); if (i < nu && j < nv) { const a = j * (nu + 1) + i; id.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); m.set(k, g); return g; }; })();

/** Ring of petals on an oval. */
export function petalRing(b, { n, rx, rz, y, w, h, out, cup = 0.3, tilt = 0, color, mat = 'petal', phase = 0, z = 0, down = false }) {
  // equal steps along the oval, so petals never bunch at the ends
  const S = 720, L = [0]; for (let i = 1; i <= S; i++) { const a = ((i - 1) / S) * 6.28319, c = (i / S) * 6.28319; L.push(L[i - 1] + Math.hypot(rx * (Math.cos(c) - Math.cos(a)), rz * (Math.sin(c) - Math.sin(a)))); }
  for (let k = 0, i = 0; k < n; k++) { const s = (((k + phase) / n) % 1) * L[S]; i = 0; while (i < S && L[i] < s) i++; const a = (i / S) * 6.28319, nx = Math.cos(a) / rx, nz = Math.sin(a) / rz, ry = Math.atan2(nx, nz); b.add(petalGeo(w, h, out, cup), mat, Array.isArray(color) ? color[k % color.length] : color, { x: Math.cos(a) * rx, y, z: z + Math.sin(a) * rz, ry, rx: tilt + (down ? Math.PI * 0.0 : 0), sy: down ? -1 : 1, ao: 0.1 }); }
}
/** Oval moulded platform from a [outset, height] profile. */
export function ovalBase(b, rx, rz, prof, color, mat = 'marble', o = {}) {
  const seg = 72, p = [], id = [], n = prof.length; prof.forEach(([d, y]) => { for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; p.push(Math.cos(a) * (rx + d), y, Math.sin(a) * (rz + d)); } }); for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i; id.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); const h = g.toNonIndexed(); h.computeVertexNormals(); smoothAcross(h); b.add(h, mat, color, { ao: 0.2, ...o });
}
/** Smooth around the oval, crisp between mouldings. */
export function smoothAcross(g) { const P = g.attributes.position, N = g.attributes.normal, m = new Map(), key = (i, t) => `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)},${Math.round(N.getY(t) * 6)}`; for (let i = 0; i < P.count; i++) { const k = key(i, i), v = m.get(k) || [0, 0, 0]; v[0] += N.getX(i); v[1] += N.getY(i); v[2] += N.getZ(i); m.set(k, v); } const out = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const v = m.get(key(i, i)), l = Math.hypot(...v) || 1; out.set([v[0] / l, v[1] / l, v[2] / l], i * 3); } N.array.set(out); }

/** Heavy curtain with deep folds between two x positions; tied = swept aside by a gold cord. */
export function drapery(b, x0, x1, y0, y1, z, color, { folds = 9, deep = 0.28, tied = 0, mat = 'velvet' } = {}) {
  const nu = folds * 10, nv = 18, p = [], id = [], c = [], w = x1 - x0; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, y = y1 + (y0 - y1) * v, pin = tied ? 0.66 * Math.exp(-Math.pow((v - 0.64) * 3.6, 2)) + 0.25 * v * v * 0 : 0, uu = tied > 0 ? 1 - (1 - u) * (1 - pin) : tied < 0 ? u * (1 - pin) : u, a = u * folds * Math.PI * 2, d = deep * (0.55 + 0.45 * v) * (Math.sin(a) + 0.25 * Math.sin(a * 2 + 1)); p.push(x0 + w * uu + Math.cos(a) * 0.06, y, z + d); const s = 0.62 + 0.38 * (Math.sin(a) * 0.5 + 0.5); c.push(s, s, s); if (i < nu && j < nv) { const q = j * (nu + 1) + i; id.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); b.add(g, mat, color, { ao: 0.12 });
}
/** Swag of cloth with nested folds hanging between two points. */
export function swag(b, a, c, drop, color, { mat = 'velvet', gold = '#e0a040' } = {}) {
  const nu = 30, nv = 14, f = (k) => { const p = [], id = [], col = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, s = 4 * u * (1 - u), r = Math.sin(v * Math.PI * 7); p.push(a.x + (c.x - a.x) * u, a.y + (c.y - a.y) * u - s * drop * (0.12 + 0.88 * v) - v * 0.25 * (1 - s), a.z + (c.z - a.z) * u + 0.28 * s * Math.sin(v * 3) + 0.07 * r * (0.3 + s)); const q = 0.68 + 0.32 * (r * 0.5 + 0.5); col.push(q, q, q); if (i < nu && j < nv) { const e = j * (nu + 1) + i; id.push(e, e + nu + 1, e + 1, e + 1, e + nu + 1, e + nu + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(id); g.computeVertexNormals(); return g; }; b.add(f(), mat, color, { ao: 0 });
  const pts = Array.from({ length: 31 }, (_, i) => { const u = i / 30, s = 4 * u * (1 - u); return v3(a.x + (c.x - a.x) * u, a.y + (c.y - a.y) * u - s * drop - 0.25 * (1 - s), a.z + (c.z - a.z) * u + 0.28 * s * Math.sin(3) + 0.03); }); b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.07, 6), 'brass', gold, { ao: 0 });
}
/** Standing brass lamp, finely turned, with five wicks. Returns flame points. */
export function lamp(b, x, y, z, s = 1, gold = '#e2a23c', wicks = 5) {
  b.add(lathe([[0, 0], [0.5, 0], [0.52, 0.04], [0.5, 0.08], [0.34, 0.13], [0.2, 0.22], [0.12, 0.34], [0.09, 0.42], [0.15, 0.5], [0.17, 0.56], [0.13, 0.62], [0.07, 0.68], [0.06, 1.0], [0.1, 1.06], [0.13, 1.12], [0.1, 1.18], [0.06, 1.24], [0.055, 1.56], [0.11, 1.62], [0.13, 1.68], [0.08, 1.74], [0.1, 1.8], [0.3, 1.87], [0.42, 1.95], [0.44, 2.0], [0.4, 1.99], [0.12, 1.93], [0.07, 1.98], [0.06, 2.1], [0.12, 2.18], [0.14, 2.26], [0.07, 2.36], [0.04, 2.44], [0.06, 2.5], [0.02, 2.62], [0, 2.66]], 26), 'brass', gold, { x, y, z, s, ao: 0.1 });
  return Array.from({ length: wicks }, (_, i) => { const a = (i / wicks) * Math.PI * 2 + Math.PI / 2; return b.point(x + Math.cos(a) * 0.38 * s, y + 1.98 * s, z + Math.sin(a) * 0.38 * s); });
}
/** Lamp on a chain of beads. */
export function hanging(b, x, top, z, len, s = 1, gold = '#e2a23c') {
  b.add(cyl(0.02, 0.02, 1, 6), 'brass', gold, { x, y: top - len, z, sy: len }); for (let i = 1; i < len / 0.55; i++) b.add(ball(0.065, 8, 6), 'brass', gold, { x, y: top - i * 0.55, z });
  b.add(lathe([[0, -0.3], [0.04, -0.27], [0.07, -0.2], [0.05, -0.14], [0.2, -0.06], [0.42, 0.06], [0.48, 0.14], [0.46, 0.15], [0.3, 0.07], [0.06, 0.05], [0.05, 0.4], [0.1, 0.46], [0.08, 0.54], [0.03, 0.6], [0, 0.62]], 24), 'brass', gold, { x, y: top - len, z, s, ao: 0.1 }); return [0, 1, 2, 3].map((i) => { const a = i * 1.5708 + 0.78; return v3(x + Math.cos(a) * 0.4 * s, top - len + 0.1 * s, z + Math.sin(a) * 0.4 * s); });
}
/** Raised letters are drawn, not modelled: gold on stone, as a texture with its own shading. */
export function slab(w, h, draw, { px = 1024, base = '#3a1512', rough = 0.5, ctx, alpha = false } = {}) {
  const H = Math.round((px * h) / w), map = canvasTex(px, H, (g, W) => { if (!alpha) { g.fillStyle = base; g.fillRect(0, 0, W, H); } draw(g, W, H); }); map.anisotropy = 8;
  const m = ctx.q.metal ? new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0, envMap: ctx.env, envMapIntensity: 0.25, transparent: alpha }) : new THREE.MeshLambertMaterial({ map, transparent: alpha }); const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.receiveShadow = !alpha; return q;
}
export const SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,"Noto Serif",Georgia,serif';
/** Gold-leaf text with a dark cut edge. */
export function gilt(g, text, x, y, size, { weight = 600, align = 'center', color = ['#fff0b8', '#e9b04a', '#b87420'], track = 0, max } = {}) {
  g.textAlign = align; g.textBaseline = 'alphabetic'; try { g.letterSpacing = track + 'px'; } catch { /* older browsers: normal spacing */ } g.font = `${weight} ${size}px ${SERIF}`; while (max && g.measureText(text).width > max && size > 10) { size *= 0.96; g.font = `${weight} ${size}px ${SERIF}`; }
  const f = g.createLinearGradient(0, y - size * 0.8, 0, y + size * 0.15); color.forEach((c, i) => f.addColorStop(i / (color.length - 1), c)); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(text, x + size * 0.025, y + size * 0.04); g.fillStyle = f; g.fillText(text, x, y); try { g.letterSpacing = '0px'; } catch { /* as above */ } return size;
}
export function lines(g, text, max) { const out = []; let l = ''; for (const w of text.split(/\s+/)) { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > max && l) { out.push(l); l = w; } else l = t; } if (l) out.push(l); return out; }

/** The scene seen from below the floor, drawn into a small picture once per frame. Materials made with `polish` sample it. */
export class Mirror {
  constructor(ctx, { size = 640 } = {}) {
    this.ctx = ctx; this.on = !!ctx.q.metal; this.cam = new THREE.PerspectiveCamera(); this.m = new THREE.Matrix4(); this.hide = []; this.size = size;
    this.rt = this.on ? new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, samples: ctx.q.name === 'high' ? 4 : 0 }) : null; this.u = { tRef: { value: this.rt?.texture || null }, uRefM: { value: this.m } };
  }
  /** Give a lit material a mirror: `amount` straight down, more at a flat angle; `blur` in picture widths; `wave` for water. */
  polish(mat, { amount = 0.12, blur = 0.004, wave = 0, tint = '#ffffff', max = 0.8 } = {}) {
    if (!this.on) return mat; const u = { ...this.u, uMir: { value: new THREE.Vector4(amount, blur, wave, max) }, uTint: { value: new THREE.Color(tint) }, uTime: this.ctx.uniforms.uTime };
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = 'uniform mat4 uRefM; varying vec4 vRef; varying vec3 vWp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wq = modelMatrix * vec4(transformed,1.0); vWp = wq.xyz; vRef = uRefM * wq;');
      s.fragmentShader = 'uniform sampler2D tRef; uniform vec4 uMir; uniform vec3 uTint; uniform float uTime; varying vec4 vRef; varying vec3 vWp;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
        { vec2 q = vRef.xy / vRef.w; vec3 V2 = normalize(cameraPosition - vWp);
          if (uMir.z > 0.) { vec2 p = vWp.xz; float d = length(p - vec2(0.,8.)); q += uMir.z * vec2(sin(p.x*2.1+uTime*.8)+sin(p.y*3.3-uTime*1.1)*.6, sin(d*4.2-uTime*1.5)+cos(p.x*1.7+p.y*2.3+uTime*.7)*.7); }
          float B = uMir.y; vec3 rf = texture2D(tRef,q).rgb*.28; rf += (texture2D(tRef,q+vec2(B,0.)).rgb+texture2D(tRef,q-vec2(B,0.)).rgb+texture2D(tRef,q+vec2(0.,B*1.7)).rgb+texture2D(tRef,q-vec2(0.,B*1.7)).rgb)*.12; rf += (texture2D(tRef,q+vec2(B,B)*1.6).rgb+texture2D(tRef,q-vec2(B,B)*1.6).rgb+texture2D(tRef,q+vec2(-B,B)*1.6).rgb+texture2D(tRef,q+vec2(B,-B)*1.6).rgb)*.06;
          float fr = min(uMir.w, uMir.x + (1.-uMir.x)*pow(1.-clamp(V2.y,0.,1.),4.)); outgoingLight = mix(outgoingLight, min(rf, vec3(4.))*uTint, fr); }
        #include <opaque_fragment>`);
    }; mat.customProgramCacheKey = () => 'mirror'; return mat;
  }
  /** Call on one mesh that is always drawn when the floor is. */
  attach(mesh) {
    if (!this.on) return; let busy = false, n = 0, parts = null; const self = this, lite = this.ctx.q.name === 'medium'; // a phone redraws the reflection every other frame, without the small ornaments
    mesh.onBeforeRender = (renderer, scene, camera) => {
      if (busy || camera === self.cam) return; if (lite && n++ % 2) return; busy = true; if (lite && !parts) { parts = []; scene.traverse((o) => { if (/^batch:(petal|wood|flower|plain)/.test(o.material?.name || o.name)) parts.push(o); }); self.hide.push(...parts); } const c = self.cam, p = camera.position, d = camera.getWorldDirection(_d); c.position.set(p.x, -p.y, p.z); c.up.set(0, 1, 0); c.lookAt(_t.set(p.x + d.x, -(p.y + d.y), p.z + d.z)); c.projectionMatrix.copy(camera.projectionMatrix); c.projectionMatrixInverse.copy(camera.projectionMatrixInverse); c.updateMatrixWorld();
      self.m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
      const was = self.hide.map((o) => o.visible); self.hide.forEach((o) => (o.visible = false)); const rt = renderer.getRenderTarget(), info = renderer.info.autoReset; renderer.info.autoReset = false; renderer.setRenderTarget(self.rt); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(rt); renderer.info.autoReset = info; self.hide.forEach((o, i) => (o.visible = was[i])); busy = false;
    };
  }
  dispose() { this.rt?.dispose(); }
}
const _d = new THREE.Vector3(), _t = new THREE.Vector3();
