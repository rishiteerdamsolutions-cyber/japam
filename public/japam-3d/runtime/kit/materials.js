import * as THREE from './three.js';
import { relight, lightKey } from './light.js';

/** Draw on a canvas, get a texture. */
export function canvasTex(w, h, draw, { repeat = false, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// Tiling, nearly white: multiplies vertex colours with chiselled courses, chips and grain.
function stoneDetail() {
  return canvasTex(256, 256, (g, W) => {
    g.fillStyle = '#ececec'; g.fillRect(0, 0, W, W);
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let row = 0; row < 8; row++) {
      const n = row % 2 ? 4 : 3, off = row % 2 ? 0 : 32;
      for (let i = 0; i < n; i++) {
        const v = 224 + r() * 31; g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(((i * W) / n + off) % W + 1, row * 32 + 1, W / n - 2, 30);
      }
    }
    for (let i = 0; i < 2600; i++) { const v = r() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${0.03 + r() * 0.05})`; const z = 1 + r() * 3; g.fillRect(r() * W, r() * W, z, z); }
    g.strokeStyle = 'rgba(70,50,40,.22)'; g.lineWidth = 1.4;
    for (let row = 0; row <= 8; row++) { g.beginPath(); g.moveTo(0, row * 32); g.lineTo(W, row * 32); g.stroke(); }
  }, { repeat: true, srgb: false });
}

// Loose soil / grass / sand grain for terrain.
function groundDetail() {
  return canvasTex(256, 256, (g, W) => {
    g.fillStyle = '#e2e2e2'; g.fillRect(0, 0, W, W);
    let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const dab = (x, y, R, c) => { for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { if (x + ox < -R || x + ox > W + R || y + oy < -R || y + oy > W + R) continue; const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R); q.addColorStop(0, c); q.addColorStop(1, 'rgba(128,128,128,0)'); g.fillStyle = q; g.fillRect(x + ox - R, y + oy - R, R * 2, R * 2); } };
    for (let i = 0; i < 70; i++) dab(r() * W, r() * W, 14 + r() * 34, r() < 0.5 ? 'rgba(70,60,50,.16)' : 'rgba(255,255,255,.24)');
    for (let i = 0; i < 1500; i++) { const x = r() * W, y = r() * W, l = 2 + r() * 7, a = r() * 6.3; g.strokeStyle = r() < 0.5 ? 'rgba(60,45,30,.2)' : 'rgba(255,255,255,.3)'; g.lineWidth = 0.7 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  }, { repeat: true, srgb: false });
}

// Sprigs of leaves, four across and two down (see SPRIG in flora.js). Nearly white, so the vertex colour decides the green. The last cell is solid.
function foliageDetail(size) {
  return canvasTex(size * 2, size, (g, W, H) => {
    const q = W / 4, k = q / 256; let s = 23; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = 'rgba(150,150,150,.02)'; g.fillRect(0, 0, W, H);
    const cell = (i, fn) => { g.save(); g.beginPath(); g.rect((i % 4) * q, (i >> 2) * q, q, q); g.clip(); g.translate((i % 4) * q, (i >> 2) * q); g.scale(k, k); fn(); g.restore(); };
    const leaf = (x, y, l, w, a, v) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.25, -w, l * 0.7, -w * 0.8, l, 0); g.bezierCurveTo(l * 0.7, w * 0.8, l * 0.25, w, 0, 0); const d = g.createLinearGradient(0, -w, 0, w); d.addColorStop(0, `rgb(${v},${v},${v})`); d.addColorStop(0.5, `rgb(${v * 0.93 | 0},${v * 0.93 | 0},${v * 0.93 | 0})`); d.addColorStop(0.52, `rgb(${v * 0.8 | 0},${v * 0.8 | 0},${v * 0.8 | 0})`); d.addColorStop(1, `rgb(${v * 0.88 | 0},${v * 0.88 | 0},${v * 0.88 | 0})`); g.fillStyle = d; g.fill(); g.restore(); };
    const twig = (x0, y0, x1, y1, w = 3) => { g.strokeStyle = '#6a6460'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    // crowns: leaves radiate from the middle and lie over one another, darker inside
    const burst = (n, l, w, R) => { for (let i = 0; i < n; i++) { const t = i / n, d = (1 - t) * R * (0.75 + r() * 0.3), a = r() * 6.283, v = 135 + (1 - t) * 60 + r() * 60; leaf(128 + Math.cos(a) * d * 0.72, 128 + Math.sin(a) * d * 0.72, l * (0.8 + r() * 0.4), w * (0.85 + r() * 0.3), a + (r() - 0.5) * 1.5, Math.min(255, v) | 0); } };
    cell(0, () => burst(95, 44, 15, 100)); // broad leaves
    cell(1, () => { for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = 14 + r() * 42, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, b = a + (r() - 0.5) * 0.9, L = 56 + r() * 16, v = 165 + r() * 90 | 0; for (let j = 0; j < 8; j++) for (const e of [-1, 1]) leaf(x + Math.cos(b) * L * (j / 8), y + Math.sin(b) * L * (j / 8), 17, 5.5, b + e * 0.95, v); leaf(x + Math.cos(b) * L, y + Math.sin(b) * L, 16, 5, b, v); } }); // small leaflets in rows
    cell(2, () => { for (let k2 = 0; k2 < 15; k2++) { const x = 48 + r() * 160, y = 34 + r() * 142; for (let i = 0; i < 11; i++) leaf(x, y, 46 + r() * 20, 7.5 + r() * 2, 1.57 + (i / 12 - 0.5) * 3.5 + (r() - 0.5) * 0.2, 150 + r() * 105 | 0); } }); // long leaves that hang in whorls
    cell(3, () => { twig(128, 252, 128, 14, 5); for (let i = 0; i < 17; i++) { const y = 236 - i * 13, L = 104 * Math.pow(1 - i / 18.5, 0.75); for (const e of [-1, 1]) { const a = -1.57 + e * (1.12 - i * 0.016), ex = 128 + Math.cos(a) * L, ey = y + Math.sin(a) * L + L * 0.16; twig(128, y, ex, ey, 2.4); for (let j = 1; j < 15; j++) { const t = j / 14, x = 128 + (ex - 128) * t, yy = y + (ey - y) * t, v = 150 + r() * 100 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 2.6; for (const o of [-1, 1]) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + Math.cos(a + o * 0.85) * 13, yy + Math.sin(a + o * 0.85) * 13 + 2); g.stroke(); } } } } }); // conifer bough, stalk at the bottom
    cell(4, () => { for (let i = 0; i < 74; i++) { const x = 128 + (r() - 0.5) * 130, h = 120 + r() * 122, dx = (x - 128) * 0.62 + (r() - 0.5) * 74, w = 3 + r() * 2.6, v = 150 + r() * 105 | 0; const d = g.createLinearGradient(0, 254, 0, 254 - h); d.addColorStop(0, `rgb(${v * 0.62 | 0},${v * 0.62 | 0},${v * 0.62 | 0})`); d.addColorStop(0.6, `rgb(${v},${v},${v})`); g.fillStyle = d; g.beginPath(); g.moveTo(x - w, 256); g.quadraticCurveTo(x - w + dx * 0.2, 256 - h * 0.6, x + dx, 256 - h); g.quadraticCurveTo(x + w + dx * 0.2, 256 - h * 0.6, x + w, 256); g.fill(); } }); // grass
    cell(5, () => { twig(128, 254, 128, 6, 6); for (let i = 0; i < 40; i++) { const t = i / 40, y = 246 - t * 236, L = 118 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.8)) + 8; for (const e of [-1, 1]) leaf(128, y, L, 5.4, -1.57 + e * (1.2 - t * 0.75) + (r() - 0.5) * 0.06, 168 + r() * 86 | 0); } }); // palm frond, stalk at the bottom
    cell(6, () => { for (let i = 0; i < 15; i++) { const x = 128 + (r() - 0.5) * 34, a = -1.57 + (i / 14 - 0.5) * 2.5, L = 170 + r() * 56 - Math.abs(i / 14 - 0.5) * 70; for (let j = 2; j < 17; j++) { const t = j / 17, px = x + Math.cos(a) * L * t, py = 252 + Math.sin(a) * L * t + t * t * 34 * Math.abs(Math.cos(a)) * 1.4, v = 150 + r() * 100 | 0; for (const e of [-1, 1]) leaf(px, py, 24 * (1 - t * 0.6), 5, a + e * 1.0 + 0.1, v); } } }); // fern
    g.fillStyle = '#fff'; g.fillRect(3 * q, q, q, q);
  }, { srgb: false });
}

// Three pictures in one tiling texture: blades of grass from above, soil with grit and pebbles, and soft patches that decide where each of them shows.
function landDetail(size) {
  const ch = (draw) => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(size / 512, size / 512); draw(g); return g.getImageData(0, 0, size, size).data; };
  let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, W = 512, wrap = (x, y, R, fn) => { for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) if (x + ox > -R && x + ox < W + R && y + oy > -R && y + oy < W + R) fn(x + ox, y + oy); };
  const grass = ch((g) => { g.fillStyle = '#5c5c5c'; g.fillRect(0, 0, W, W); for (let i = 0; i < 9000; i++) { const x = r() * W, y = r() * W, l = 9 + r() * 17, a = -1.57 + (r() - 0.5) * 2.6, v = 60 + (i / 9000) * 95 + r() * 90 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1.2 + r() * 1.3; wrap(x, y, l, (px, py) => { g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a) * l * 0.6, py + Math.sin(a) * l * 0.6 - 2, px + Math.cos(a) * l, py + Math.sin(a) * l + 2); g.stroke(); }); } });
  const soil = ch((g) => { g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, W, W); for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * W, R = 12 + r() * 46, d = r() < 0.5; wrap(x, y, R, (px, py) => { const q = g.createRadialGradient(px, py, 0, px, py, R); q.addColorStop(0, d ? 'rgba(70,70,70,.3)' : 'rgba(205,205,205,.26)'); q.addColorStop(1, 'rgba(140,140,140,0)'); g.fillStyle = q; g.fillRect(px - R, py - R, R * 2, R * 2); }); } for (let i = 0; i < 9000; i++) { const v = r() < 0.55 ? 50 : 235; g.fillStyle = `rgba(${v},${v},${v},${0.12 + r() * 0.3})`; const z = 0.8 + r() * 2.4; g.fillRect(r() * W, r() * W, z, z); } for (let i = 0; i < 230; i++) { const x = r() * W, y = r() * W, R = 2.5 + r() * r() * 9, a = r() * 3, v = 130 + r() * 100 | 0; wrap(x, y, R + 4, (px, py) => { g.fillStyle = 'rgba(30,30,30,.5)'; g.beginPath(); g.ellipse(px + 1.6, py + 2.2, R, R * 0.74, a, 0, 7); g.fill(); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(px, py, R, R * 0.74, a, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(px - R * 0.25, py - R * 0.25, R * 0.5, R * 0.32, a, 0, 7); g.fill(); }); } });
  const N = 64, lat = Array.from({ length: N * N }, r), at = (x, y, p) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, h = y - j, u = f * f * (3 - 2 * f), w = h * h * (3 - 2 * h), L = (a, b) => lat[(((b % p) + p) % p) * N + (((a % p) + p) % p)]; return (L(i, j) * (1 - u) + L(i + 1, j) * u) * (1 - w) + (L(i, j + 1) * (1 - u) + L(i + 1, j + 1) * u) * w; };
  const out = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const k = (y * size + x) * 4, u = x / size, v = y / size, n = at(u * 6, v * 6, 6) * 0.48 + at(u * 13 + 0.5, v * 13, 13) * 0.27 + at(u * 29, v * 29, 29) * 0.15 + at(u * 61, v * 61, 61) * 0.1; out[k] = grass[k]; out[k + 1] = soil[k]; out[k + 2] = Math.max(0, Math.min(255, (n - 0.2) * 425)); out[k + 3] = 255; }
  const t = new THREE.DataTexture(out, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

function envMap(renderer) {
  // A tiny painted "temple at dusk" surrounding that gives brass and gold something to reflect.
  const s = new THREE.Scene();
  const mk = (c, x, y, z, w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  s.background = new THREE.Color(0.22, 0.12, 0.09);
  mk([5, 3.6, 2.0], 0, 7, 2, 7, 4); mk([3.4, 1.7, 0.7], -8, 1.5, 3, 5, 7); mk([0.7, 0.8, 1.3], 8, 3, -4, 6, 8);
  mk([2.6, 1.5, 0.8], 3, 0.5, 9, 7, 3); mk([0.09, 0.04, 0.03], 0, -6, 0, 26, 26);
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.03);
  s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  pm.dispose();
  return rt;
}

export function createMaterials(renderer, q) {
  const uniforms = { uTime: { value: 0 }, uFine: { value: 1 } }; // uFine: 0 when the phone needs simpler surfaces, see Governor
  const detail = stoneDetail(), soil = groundDetail(), rt = envMap(renderer);
  // Vertex colours are stored as sqrt() to keep dark tones smooth in 8 bits; square them back here.
  const sq = (m, extra, gloss, metal) => {
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR_ALPHA\n vColor.rgb *= vColor.rgb; vColor.a = 1.0;\n#endif');
      extra?.(s); if (m.isMeshLambertMaterial || m.isMeshPhongMaterial) relight(uniforms, s, gloss, metal); // only in a world that asked for it
    };
    m.customProgramCacheKey = () => 'jp' + (extra ? extra.name : '') + lightKey(uniforms) + (gloss || '');
    return m;
  };
  function sway(s) {
    s.uniforms.uTime = uniforms.uTime;
    s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       vec4 wp0 = modelMatrix * vec4(position,1.0);
       float sw = clamp(position.y * .12, 0., 1.), gust = .5 + .5 * sin(uTime*.6 - wp0.x*.11 - wp0.z*.07) * sin(uTime*.23 + wp0.z*.05); // gusts travel over the land
       transformed.x += (sin(uTime*1.3 + wp0.x*.35 + wp0.z*.27) * .07 + .05) * sw * (.45 + gust);
       transformed.y += sin(uTime*1.9 + wp0.x*.9) * .03 * sw;
       #ifdef FLIES
         if (uv.x > 999.) { float f = uv.x - 1000., run = uTime*6.5 - uv.y*7.5 + wp0.y*2.; transformed = position; float a = f*f*(.05 + .30*gust); transformed += normal*(a*sin(run)*1.1 + f*.12*gust); transformed.y += a*.35*sin(run*.8 + 1.) - f*(.28 - .30*gust); } // a flag droops in still air, and waves that run to its tip in a gust
       #endif
       #if defined(USE_MAP) && defined(USE_ALPHATEST)
         if (uv.x > .895 && uv.x < .905) { float hang = (uv.y - .05) * (.10 + .16*gust), t = uTime*2.7 + wp0.x*1.3 + wp0.z*1.7; transformed.x += hang * sin(t); transformed.z += hang * .7 * sin(t*.83 + 1.); } // fruit swings from its stalk
         else if (uv.x < .25 && uv.y < .5) { float tip = uv.y * 2.; tip *= tip; transformed.x += tip * (.05 + .11*gust + .04*sin(uTime*2.4 + wp0.x*1.1 + wp0.z*.8)) * (.4 + gust); } // grass bends at the tips
         else if (uv.x < .745 || uv.y > .5) { transformed += normal * sin(uTime*5.3 + wp0.x*3.1 + wp0.y*4.3 + wp0.z*2.7) * .014 * (.3 + gust) * sw; } // leaves flutter
       #endif`);
  }
  function flutter(s) { sway(s); s.vertexShader = '#define FLIES\n' + s.vertexShader; }
  // Sun shines through leaves, so a crown is never black on its shaded side.
  // Both sides of a leaf take the light of the crown they belong to.
  function leafy(s) { sway(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb * (ambientLightColor + vec3(.35)), .34);\n#include <opaque_fragment>'); }
  function bright(s) { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb, .5);\n#include <opaque_fragment>'); }
  const mats = {
    stone: sq(new THREE.MeshLambertMaterial({ vertexColors: true, map: detail }), undefined, '.34*smoothstep(.5, .95, abs(dot(normal, (viewMatrix*vec4(0., 1., 0., 0.)).xyz)))*(.45 + .55*smoothstep(.2, .7, diffuseColor.g)) + .1 + .42*uWet*smoothstep(.6, .95, abs(dot(normal, (viewMatrix*vec4(0., 1., 0., 0.)).xyz)))'), // worn smooth by many feet, most on the flat
    ground: sq(new THREE.MeshLambertMaterial({ vertexColors: true, map: soil })),
    plain: sq(new THREE.MeshLambertMaterial({ vertexColors: true }), undefined, '.12'),
    leaf: sq(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), sway),
    flower: sq(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), bright),
    cloth: sq(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), flutter, '.3'),
    glow: sq(new THREE.MeshBasicMaterial({ vertexColors: true })),
    gold: q.metal
      ? sq(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.92, roughness: 0.34, envMap: rt.texture, envMapIntensity: 1.25 }))
      : sq(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x9a7030 }), undefined, '.55', '1.'),
  };
  /** Materials only the levels world needs, made when it asks. */
  function extend() {
    if (mats.foliage) return mats;
    const turf = landDetail(q.name === 'low' ? 256 : 512); extra.push(turf);
    // The land along the pilgrim road: grass and bare soil in natural patches, and a ragged, dusty border where the road begins.
    mats.land = sq(new THREE.MeshLambertMaterial({ vertexColors: true }), function land(s) {
      s.uniforms.turf = { value: turf }; s.vertexShader = 'varying vec3 vLand;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLand = (modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = 'varying vec3 vLand; uniform sampler2D turf;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 w = vLand.xz; vec3 base = diffuseColor.rgb; float road = abs(w.x - 6.5*sin(w.y*.0207) - 3.2*sin(w.y*.0461 + 1.3)); // the same bends as pathX
          float n1 = texture2D(turf, w*.017).b, n2 = texture2D(turf, w*.071 + .37).b, n3 = texture2D(turf, vec2(w.y,-w.x)*.31).b;
          vec2 a = texture2D(turf, w*.42).rg, b = texture2D(turf, mat2(.8,.6,-.6,.8)*w*.19 + .21).rg; float blades = mix(a.r, b.r, .4), grit = mix(a.g, b.g, .45);
          float white = smoothstep(-.02, .1, base.b - base.r*.94), bare = 1. - smoothstep(.0, .75, road - 2.35 - (n2*1.3 + n3*.7 - .75)*1.25); // white: snow and cloud
          bare = max(bare, smoothstep(.56, .74, n1*.55 + n2*.35 + n3*.1)*.8); bare = smoothstep(.3, .72, bare + (.5 - blades)*.55);
          float l = dot(base, vec3(.3,.6,.1)); vec3 earth = mix(base, vec3(1.32,.98,.66)*l, .62)*mix(.52, 1.5, grit), green = base*mix(vec3(.9,1.03,.78), vec3(1.1,1.0,.84), n2)*mix(.42, 1.62, blades);
          vec3 snowy = base*mix(vec3(.8,.87,.98), vec3(1.05,1.04,1.02), smoothstep(.2, .8, n2*.6 + n3*.4))*mix(.94, 1.05, a.g); snowy = mix(snowy, vec3(.92,.88,.84)*l*mix(.45, 1.15, grit), bare*smoothstep(.5, .9, n3*.6 + n2*.5)*.75);
          diffuseColor.rgb = mix(mix(green, earth, bare), snowy, white)*mix(.66, 1., smoothstep(2.35, 2.95, road)); }`);
    });
    const leaves = foliageDetail(q.name === 'low' ? 256 : 512); extra.push(leaves);
    mats.foliage = sq(new THREE.MeshLambertMaterial({ vertexColors: true, map: leaves, alphaTest: 0.42, side: THREE.DoubleSide }), leafy);
    return mats;
  }
  const extra = [];
  return {
    mats, uniforms, detail, env: rt.texture, sq, extend,
    dispose() { extra.forEach((t) => t.dispose()); Object.values(mats).forEach((m) => m.dispose()); detail.dispose(); soil.dispose(); rt.dispose(); },
  };
}
