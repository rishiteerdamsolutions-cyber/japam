// What grows and lies on the ground of the levels world: low grass and weeds as instances, fallen leaves, petals and small stones as part of the scenery.
// All of it is soft: nobody has to walk round it, and where animals live the grass is kept as short as a lawn.
import * as THREE from './three.js';
import { canvasTex } from './materials.js';
import { rng } from './batch.js';
import { crag } from './form.js';
import { pathX } from './path.js';

/** How much grows in each landscape, how much of it is dry, how tall it is, and how many stones lie about. */
const LUSH = { kshetra: [1, 0.35, 1, 0.8], vana: [1, 0.08, 1.15, 0.5], dravida: [0.7, 0.45, 0.85, 0.9], nagara: [0.55, 0.45, 0.8, 1], himalaya: [0.12, 0.7, 0.8, 1.6], alpine: [1, 0.12, 0.95, 1], plateau: [0.24, 0.85, 0.7, 2], ghat: [0.35, 0.4, 0.8, 0.8], yamuna: [1, 0.08, 1.1, 0.5], sangam: [0.2, 0.7, 0.8, 1], samudra: [0.18, 0.5, 0.9, 0.9], maru: [0.16, 0.95, 0.9, 1.4], kamala: [0.8, 0.1, 0.9, 0.5], gokul: [1, 0.06, 1, 0.5], giri: [0.75, 0.5, 0.95, 1.8], seshadri: [0.8, 0.3, 1, 1.4], kerala: [1, 0.03, 1.15, 0.5], shakti: [0.22, 0.9, 0.9, 1.8], kaliforest: [0.85, 0.3, 1.05, 0.9] };
const N_GRASS = { high: 13000, medium: 8000, low: 2600 }, REACH = { high: 50, medium: 42, low: 30 }, SLICE = 26;

/* Four sprites side by side: thick turf, grass in seed, clover and weeds, small wild flowers in grass. Nearly white, the colour comes with each tuft. */
function sprites(size) {
  return canvasTex(size * 4, size, (g, W, H) => {
    const k = H / 256; let s = 31; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = 'rgba(150,160,120,.01)'; g.fillRect(0, 0, W, H);
    const cell = (i, fn) => { g.save(); g.beginPath(); g.rect(i * H + 1, 0, H - 2, H); g.clip(); g.translate(i * H, 0); g.scale(k, k); fn(); g.restore(); };
    const blade = (x, h, lean, w, v) => { const d = g.createLinearGradient(0, 256, 0, 256 - h); d.addColorStop(0, `rgb(${v * 0.5 | 0},${v * 0.5 | 0},${v * 0.46 | 0})`); d.addColorStop(0.55, `rgb(${v * 0.9 | 0},${v * 0.9 | 0},${v * 0.86 | 0})`); d.addColorStop(1, `rgb(${v},${v},${v * 0.86 | 0})`); g.fillStyle = d; g.beginPath(); g.moveTo(x - w, 257); g.quadraticCurveTo(x - w + lean * 0.15, 256 - h * 0.62, x + lean, 256 - h); g.quadraticCurveTo(x + w + lean * 0.25, 256 - h * 0.55, x + w, 257); g.fill(); };
    const turf = (n, lo, hi, w) => { for (let i = 0; i < n; i++) { const t = r() - 0.5, x = 128 + t * 196, h = (lo + r() * (hi - lo)) * (1 - Math.abs(t) * 0.7); blade(x, h, t * 46 + (r() - 0.5) * 56, w * (0.7 + r() * 0.6), 140 + r() * 115 | 0); } };
    cell(0, () => turf(120, 90, 236, 3.4));
    cell(1, () => { turf(70, 60, 190, 2.9); for (let i = 0; i < 13; i++) { const x = 60 + r() * 136, h = 190 + r() * 56, l = (r() - 0.5) * 50; blade(x, h, l, 1.8, 225); for (let j = 0; j < 9; j++) { g.fillStyle = `rgb(${215 + r() * 40 | 0},${200 + r() * 40 | 0},${150 + r() * 40 | 0})`; g.beginPath(); g.ellipse(x + l * (0.9 - j * 0.02) + (j % 2 ? 4 : -4), 258 - h + j * 6, 2.6, 5.4, (j % 2 ? 0.5 : -0.5), 0, 7); g.fill(); } } });
    cell(2, () => { turf(34, 50, 120, 3); for (let i = 0; i < 26; i++) { const t = r() - 0.5, x = 128 + t * 120, y = 236 - r() * 140 * (1 - Math.abs(t)), v = 150 + r() * 100; g.strokeStyle = '#7d7f70'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(128 + t * 70, 256); g.lineTo(x, y); g.stroke(); for (let j = 0; j < 3; j++) { const a = -1.57 + (j - 1) * 1.7 + (r() - 0.5) * 0.4; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${v | 0},${v | 0},${v * 0.92 | 0})`; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(8, -15, 24, -14, 27, 0); g.bezierCurveTo(24, 14, 8, 15, 0, 0); g.fill(); g.strokeStyle = `rgba(90,95,80,.55)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(2, 0); g.lineTo(24, 0); g.stroke(); g.restore(); } } });
    cell(3, () => { turf(84, 60, 170, 3); for (let i = 0; i < 11; i++) { const x = 44 + r() * 168, y = 60 + r() * 110; g.strokeStyle = '#8c9078'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(128 + (x - 128) * 0.7, 256); g.lineTo(x, y); g.stroke(); for (let j = 0; j < 6; j++) { const a = j * 1.047; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x + Math.cos(a) * 6.4, y + Math.sin(a) * 6.4, 6.4, 4, a, 0, 7); g.fill(); } g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(x, y, 3.8, 0, 7); g.fill(); } });
  });
}

let shared = null; // geometry and material of one world, given back with its last destination
function kit(ctx) {
  if (shared?.ctx === ctx) { shared.users++; return shared; }
  const low = ctx.q.name === 'low', tex = sprites(low ? 128 : 256), P = [], U = [], I = [], n = low ? 2 : 3;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI + 0.35, x = Math.cos(a) * 0.5, z = Math.sin(a) * 0.5, b = P.length / 3, l = i % 2 ? 0.16 : -0.16; P.push(-x, 0, -z, x, 0, z, x - z * l * 2, 1, z + x * l * 2, -x - z * l * 2, 1, -z + x * l * 2); U.push(0.008, 0.01, 0.242, 0.01, 0.242, 0.985, 0.008, 0.985); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I);
  const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.36, side: THREE.DoubleSide }), reach = { value: REACH[ctx.q.name] || 42 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = ctx.uniforms.uTime; s.uniforms.uReach = reach;
    s.vertexShader = 'uniform float uTime,uReach; attribute float cell; varying float vUp;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv.x += cell * .25; vUp = position.y;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 at = (modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.)).xyz; float gust = .5 + .5*sin(uTime*.6 - at.x*.11 - at.z*.07)*sin(uTime*.23 + at.z*.05), tip = position.y*position.y;
      transformed.xz += tip * vec2(.10 + .20*gust + .07*sin(uTime*2.4 + at.x*1.3 + at.z*.9), .06*sin(uTime*1.9 + at.x*.8)) * (.35 + gust);
      transformed *= 1. - smoothstep(uReach*.66, uReach, distance(at.xz, cameraPosition.xz));`);
    s.fragmentShader = 'varying float vUp;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb*(ambientLightColor + vec3(.3)), .22) * mix(.85, 1.15, smoothstep(0., .7, vUp));\n#include <opaque_fragment>');
  };
  return (shared = { ctx, geo, mat, tex, users: 1, far: reach.value });
}

/**
 * Grass of one destination. H(x, z): the ground as drawn. free(x, z, lz, side): may something grow here. short(x, z): where animals and birds live, 1 = as short as a lawn.
 * tone(x, z, out): colour of the ground there, so that a tuft grows out of it without a border.
 */
export function createCover(ctx, ep, { z0, length, H, free, short, tone }) {
  const L = LUSH[ep.biome]; if (!L) return null; const K = kit(ctx), r = rng(ep.id * 31 + 7), total = Math.round((N_GRASS[ctx.q.name] || 5200) * L[0]), n = Math.ceil(length / SLICE), rows = Array.from({ length: n }, () => []), group = new THREE.Group(), col = new THREE.Color(), dry = new THREE.Color('#c9ae62'), fresh = new THREE.Color(ep.biome === 'kaliforest' ? '#5f8a3a' : '#86b53e'); group.name = 'cover';
  const clump = (x, z) => Math.sin(x * 0.9 + z * 0.37) * Math.sin(z * 0.71 - x * 0.43 + 1.3) + 0.5 * Math.sin(x * 2.3 + z * 1.9);
  for (let i = 0; i < total; i++) {
    const s = r() < 0.5 ? -1 : 1, lz = 6 - r() * length, z = z0 + lz, u = r(), d = 2.62 + (u < 0.24 ? u * 2.6 : Math.pow((u - 0.24) / 0.76, 1.55) * 11.5 + 0.3), x = pathX(z) + s * d;
    if (clump(x, z) < -0.55 + r() * 0.75 && d > 3) { if (r() < 0.75) continue; } if (!free(x, z, lz, s)) continue; const y = H(x, z); if (y === null) continue;
    const lawn = short(x, z), rim = d < 3.1 ? 0.72 : 1, h = lawn ? 0.06 + r() * 0.045 : (0.17 + r() * r() * 0.32) * L[2] * rim, w = lawn ? 0.16 + r() * 0.1 : 0.2 + h * 0.75 + r() * 0.12, isDry = r() < L[1], cell = lawn ? 0 : isDry ? (r() < 0.6 ? 1 : 0) : r() < 0.66 ? 0 : r() < 0.6 ? 2 : r() < 0.55 ? 3 : 1;
    tone(x, z, col); const l = col.r * 0.3 + col.g * 0.6 + col.b * 0.1; if (ep.biome !== 'himalaya') col.lerp(isDry ? dry : fresh, isDry ? 0.42 : 0.5); else col.lerp(dry, 0.75); col.multiplyScalar((1.25 + r() * 0.6) * Math.min(1.5, 0.8 + l)); if (cell === 3) col.lerp(new THREE.Color('#d8dcb8'), 0.3);
    rows[Math.min(n - 1, Math.floor((6 - lz) / SLICE))].push([x, y - 0.015, lz, w, h, r() * 6.283, cell, col.r, col.g, col.b]);
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), sc = new THREE.Vector3(), slices = [];
  rows.forEach((L2, k) => {
    if (!L2.length) return; const im = new THREE.InstancedMesh(K.geo.clone(), K.mat, L2.length), cells = new Float32Array(L2.length); im.receiveShadow = !!ctx.q.shadow; im.name = 'grass';
    L2.forEach((o, i) => { im.setMatrixAt(i, m.compose(p.set(o[0], o[1], o[2]), q.setFromAxisAngle(up, o[5]), sc.set(o[3], o[4], o[3]))); im.setColorAt(i, col.setRGB(o[7], o[8], o[9])); cells[i] = o[6]; });
    im.geometry.setAttribute('cell', new THREE.InstancedBufferAttribute(cells, 1)); im.computeBoundingSphere(); group.add(im); slices.push({ im, n: L2.length, z: z0 + 6 - (k + 0.5) * SLICE });
  });
  return { group, view(z, trim = 0) { for (const s of slices) { s.im.visible = Math.abs(s.z - z) < K.far + SLICE / 2 && s.z < z + SLICE; s.im.count = Math.ceil(s.n * (trim > 1 ? 0.35 : trim ? 0.6 : 1)); } }, dispose() { slices.forEach((s) => { s.im.geometry.dispose(); s.im.dispose(); }); group.removeFromParent(); if (--K.users < 1) { K.geo.dispose(); K.mat.dispose(); K.tex.dispose(); if (shared === K) shared = null; } } };
}

let leafG = null; const fallen = () => { if (leafG) return leafG; leafG = new THREE.BufferGeometry(); leafG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.02, -0.5, 0.24, 0.12, -0.08, 0, 0.03, 0.08, -0.24, 0.12, -0.08, 0, 0.1, 0.52], 3)); leafG.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0.3, 1, 0, 0, 1, 0, -0.3, 1, 0, 0, 1, 0.2], 3)); leafG.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]); return leafG; };
/** Fallen leaves under the trees, and small stones. Nothing lies on the paving. They go into the batch, marked as soft. */
export function litter(b, ctx, ep, { z0, length, floor, free, trees, petals, leaf, stone }) {
  const L = LUSH[ep.biome]; if (!L) return; const r = rng(ep.id * 17 + 5), k = { high: 1, medium: 0.6, low: 0.25 }[ctx.q.name] ?? 0.6, c = new THREE.Color(), was = b.coarse, from = b.groups.foliage?.idx.length || 0, snow = ep.biome === 'himalaya', bare = ['samudra', 'maru', 'plateau', 'sangam'].includes(ep.biome); b.coarse = false;
  const autumn = ['#c8862e', '#a8622a', '#d8a83c', '#8f5a30', leaf, '#b8923c'], drop = (x, z, col, s) => { const y = floor(x, z); if (y !== null) b.add(fallen(), 'foliage', col, { x, y: y + 0.012, z: z - z0, ry: r() * 6.3, rx: (r() - 0.5) * 0.3, rz: (r() - 0.5) * 0.3, s, ao: 0 }); };
  if (!snow) for (let i = 0, n = Math.round(620 * k * (bare ? 0.25 : 1)); i < n; i++) { const under = trees.length && r() < 0.4; if (!under) continue; let x, z; if (under) { const t = r.pick(trees), a = r() * 6.3, d = Math.sqrt(r()) * 3.4; x = t[0] + Math.cos(a) * d; z = t[1] + Math.sin(a) * d; } else { z = z0 + 5 - r() * (length - 3); const e = r(); x = pathX(z) + (r() < 0.5 ? -1 : 1) * (e < 0.6 ? 2.5 + r() * 1.3 : e < 0.78 ? 1.3 + r() * 0.75 : 3.5 + r() * 5); } if (Math.abs(x - pathX(z)) < 2.7 || !free(x, z, z - z0, Math.sign(x - pathX(z)))) continue; if (z > z0 + 6 || z < z0 - length + 8) continue; const petal = false; drop(x, z, c.set(petal ? r.pick(petals) : r.pick(autumn)).multiplyScalar(0.8 + r() * 0.35).getStyle(), petal ? 0.075 + r() * 0.03 : 0.15 + r() * 0.1); }
  for (let i = 0, n = Math.round(210 * k * L[3]); i < n; i++) { const z = z0 + 5 - r() * (length - 3), e = r(), s = r() < 0.5 ? -1 : 1, d = e < 0.5 ? 2.58 + r() * 0.5 : 3 + Math.pow(r(), 1.5) * 9, x = pathX(z) + s * d; if (!free(x, z, z - z0, s)) continue; const y = floor(x, z); if (y === null) continue; const w = 0.035 + r() * r() * 0.12; b.add(crag(1 + ((r() * 7) | 0), 1), 'foliage', c.set(stone).multiplyScalar(0.75 + r() * 0.45).getStyle(), { x, y: y + w * 0.18, z: z - z0, ry: r() * 6, sx: w * (0.9 + r() * 0.5), sy: w * (0.5 + r() * 0.3), sz: w, ao: 0.35 }); }
  b.coarse = was; const to = b.groups.foliage?.idx.length || 0; if (to > from) (b.soft ||= []).push([from, to]);
}
