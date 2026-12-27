// Murtis of Sri Ganesha: a sculpted one, and the app's own pictures shown whole and upright.
import * as THREE from './three.js';
import { loadStatue } from './statue.js';

/** Colours of the 31 pictures that Japam offers: skin, silk, shawl. The sculpted murti wears those of the chosen one. */
const DRESS = ('f3b98a c2185b 1f8a3a,cc6a35 a8306a 2f8a78,cf6a34 2c8078 b8862a,f3dcb4 0fa090 5146a8,e8763a c81f4a 5a3a9a,eeb09c b8262e 7a4a6a,e0915a c0341f d8a02a,f4bd98 e87a80 d89a2a,f4ece0 7a1c1a 7a1c1a,86acd0 41658e b89a5a,'
  + 'f0b482 f0dfc0 b8482a,f0c4bc 6f66a8 d8b05a,ee9a62 e8a024 c8261f,efeae4 e4ded4 b8b0a4,f2e8da c8685a 9aa886,f6d0a4 e0a020 b8206a,f8dfe0 eeb0b8 b81f2a,f0c4b8 7470b0 e6d8b8,f8e4e0 e8a41e f0b8c4,f6dcd8 ecb01e e88aa0,'
  + 'f0906a 7a2f8a d83a6a,b4dcc8 e08a5a c8a04a,f6c890 eb9a1c b81a5a,eebcb8 c02a86 d89ab8,f6c8a0 c84a78 3a9a7a,efb078 dc5450 c88a2a,f0a088 e89a30 1f8a80,d8c4f0 f0a890 7a6ad0,3f9ab0 9a4a24 1f6a4a,f0a098 e8932a d0307a,f2a48e e8962a 8a2f7a').split(',').map((r) => r.split(' ').map((c) => '#' + c));
/** Sculpted murti, `h` metres tall from the base of its lotus to the top of its halo. `userData.dress(n)`: colours of picture n. */
export async function createGanesh(ctx, h = 5) {
  const lite = ctx.q.name !== 'high', g = await loadStatue(ctx, ctx.opts.statueUrl?.('ganesh', lite) || `assets/models/statue-ganesh${lite ? '-lite' : ''}.bin`), box = new THREE.Box3().setFromObject(g), k = h / (box.max.y - box.min.y), out = new THREE.Group();
  g.scale.setScalar(k); g.position.y = -box.min.y * k; out.add(g); out.name = 'murti'; out.userData.dress = (n) => { const [hide, silk, shawl] = DRESS[Math.max(1, Math.min(31, n | 0 || 4)) - 1]; g.userData.dress({ hide: new THREE.Color(hide).multiplyScalar(0.56), silk, shawl }); }; out.userData.dress(4); return out;
}

/** How far each spot of a picture lies from its outline, as a rounded height from 0 to 1 on an (n+1)x(n+1) grid. Null when the picture may not be read. */
function relief(img, n) {
  try {
    const W = n * 2 + 1, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, W); const px = g.getImageData(0, 0, W, W).data, d = new Float32Array(W * W);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) d[y * W + x] = px[(y * W + x) * 4 + 3] > 120 && x && y && x < W - 1 && y < W - 1 ? 1e3 : 0;
    const R = Math.SQRT2; for (let y = 1; y < W; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x; d[k] = Math.min(d[k], d[k - 1] + 1, d[k - W] + 1, d[k - W - 1] + R, d[k - W + 1] + R); }
    for (let y = W - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const k = y * W + x; d[k] = Math.min(d[k], d[k + 1] + 1, d[k + W] + 1, d[k + W + 1] + R, d[k + W - 1] + R); }
    const full = W * 0.2; let h = d.map((v) => { const t = Math.min(1, v / full); return Math.sqrt(1 - (1 - t) * (1 - t)); });
    for (let p = 0; p < 4; p++) { const o = h.slice(); for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x; if (d[k]) h[k] = (o[k] * 2 + o[k - 1] + o[k + 1] + o[k - W] + o[k + W]) / 6; } }
    return Float32Array.from({ length: (n + 1) * (n + 1) }, (_, k) => h[((k / (n + 1)) | 0) * 2 * W + (k % (n + 1)) * 2]);
  } catch { return null; }
}
/**
 * A murti made from one of the pictures: the whole figure swells out of its outline like a moulded clay idol, front and back, with a gilded seam.
 * Origin at the base, `h` metres tall. Every layer shows one side only, so the mirrored back can never stand out behind the front like a second idol.
 */
export function createMurti(ctx, h = 2) {
  const g = new THREE.Group(), n = ctx.q.name === 'low' ? 28 : 48, D = 0.13 * h, edge = 0.012 * h, geo = new THREE.PlaneGeometry(h, h, n, n).translate(0, h / 2, 0), P = geo.attributes.position, sh = new THREE.Float32BufferAttribute(new Float32Array(P.count).fill(1), 1); geo.setAttribute('aShade', sh);
  const mk = (color) => new THREE.MeshBasicMaterial({ color, alphaTest: 0.45, side: THREE.FrontSide, transparent: false, visible: false }), back = mk('#8a5a1c'), front = mk('#ffffff');
  // The seam is plain gilt. It borrows only the outline of the picture, never the picture itself.
  back.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n diffuseColor.a *= texture2D( map, vMapUv ).a;\n#endif'); }; back.customProgramCacheKey = () => 'murti-edge';
  // the pictures already have their own light; the rounded form only adds a soft shade towards its sides
  front.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aShade; varying float vShade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvShade = aShade;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShade;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vShade;'); }; front.customProgramCacheKey = () => 'murti-relief';
  const flat = new THREE.PlaneGeometry(h, h).translate(0, h / 2, 0), inst = new THREE.InstancedMesh(flat, back, 6), m = new THREE.Matrix4(); for (let i = 0; i < 3; i++) { inst.setMatrixAt(i, m.makeTranslation(0, 0, -edge * (i + 0.5) / 3)); inst.setMatrixAt(3 + i, m.makeRotationY(Math.PI).setPosition(0, 0, -edge * (i + 0.5) / 3)); }
  const face = new THREE.Mesh(geo, front), rear = new THREE.Mesh(geo, front); rear.rotation.y = Math.PI; rear.position.z = -edge; g.add(inst, face, rear);
  const swell = (t) => { const H = t.image && relief(t.image, n); for (let i = 0; i < P.count; i++) P.setZ(i, H ? H[i] * D : 0); P.needsUpdate = true; geo.computeVertexNormals(); const N = geo.attributes.normal; for (let i = 0; i < P.count; i++) { const q = N.getX(i) * -0.3 + N.getY(i) * 0.45 + N.getZ(i) * 0.84; sh.setX(i, H ? 0.62 + 0.46 * Math.max(0, q) : 1); } sh.needsUpdate = true; geo.computeBoundingSphere(); };
  g.userData.setTexture = (t) => { if (t) swell(t); for (const k of [front, back]) { k.map = t; k.visible = !!t; k.needsUpdate = true; } };
  g.userData.setLight = (v) => { front.color.setScalar(v); back.color.set('#8a5a1c').multiplyScalar(v); };
  g.userData.setFade = (o) => { for (const k of [front, back]) { k.transparent = o < 1; k.opacity = o; k.alphaTest = 0.45 * o; k.needsUpdate = true; } g.visible = o > 0.01; };
  g.userData.height = h; g.name = 'murti'; return g;
}

/** Arched darshan panel for the square deity artwork used across Japam. */
export function createDarshan(ctx, w = 2, { fade = 0.05 } = {}) {
  const h = w * 1.28, s = new THREE.Shape(), r = w / 2, y0 = h - r;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, y0); s.absarc(0, y0, r, 0, Math.PI, false); s.lineTo(-r, 0);
  const geo = new THREE.ShapeGeometry(s, 20), P = geo.attributes.position, U = geo.attributes.uv;
  const crop = w / h;
  for (let i = 0; i < P.count; i++) U.setXY(i, 0.5 + (P.getX(i) / w) * crop, P.getY(i) / h);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, visible: false });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'darshan';
  mesh.userData.setTexture = (t) => { mat.map = t; mat.visible = !!t; mat.needsUpdate = true; };
  mesh.userData.setLight = (v) => mat.color.setScalar(v);
  mesh.userData.size = [w, h];
  return mesh;
}
