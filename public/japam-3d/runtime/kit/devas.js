// Sculpted murtis for the presiding deities whose picture Japam does not have. They stand where the picture would.
import * as THREE from './three.js';
import { loadStatue } from './statue.js';

const group = (kind, rows, k, looks) => ({ kind, rows, k, looks: looks.split(',').map((r) => r.split(' ').map((c) => '#' + c)) });
const BRAHMA = { kind: 'brahma' }, GANGA = { kind: 'ganga' }, INDRA = { kind: 'indra' }, VAYU = { kind: 'vayu' }, GAYATRI = { kind: 'gayatri' };
const RISHIS = group('rishi', [2, 3, 2], 0.072, 'c98a58 e07a1e,b87448 f0a020,d69a68 c8501a,c98a58 f4e6c8,a86a40 e8861e,d69a68 d8681a,b87448 f0b040');
/** Number of the destination -> its murti. rows: from the back to the front. looks: skin and silk of each. */
export const DEVAS = {
  1: BRAHMA, 41: BRAHMA, 70: BRAHMA, 7: { kind: 'yama' }, 8: RISHIS, 61: RISHIS, 21: GANGA, 44: GANGA, 45: { kind: 'yamuna' }, 65: INDRA, 69: INDRA, 68: VAYU, 90: VAYU, 72: { kind: 'agni' }, 76: GAYATRI, 93: GAYATRI, 94: { kind: 'savitri' },
  // Shukra, Mangala, Rahu; Budha, Surya, Chandra; Guru, Shani, Ketu
  62: group('deva', [3, 3, 3], 0.07, 'f2ead8 f6f2e6,c8442a c81e1e,5a5a66 3a4a7a,5a9a58 2a8a3a,d8602a e8501a,f0ece4 e8e8f0,e0aa50 f0c01e,34405c 1c2450,8a7a70 7a5a4a'),
  63: group('deva', [3, 3, 2], 0.07, 'd8a070 e8a020,c8502a d8381a,4a6a66 b01c1c,5a4a5a 4a2a5a,5a8ab0 e8e8f0,8aa0b8 2a7a8a,e0b070 2a9a4a,e8e4dc c84a1e'),
  64: group('deva', [2, 2], 0.098, 'd8a070 e8a020,4a6a66 b01c1c,5a8ab0 2a6ab0,e0b070 2a9a4a'), 66: group('rishi', [1, 2], 0.098, 'c98a58 f4ecd8,b87448 f0e4c4,d69a68 f6f0e0'),
};
/** The lamps of the shrine light a murti from the front even at night, as they light the painted pictures. */
function lamplit(m) { const was = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float nz = clamp(dot(normal, normalize(vec3(-.25, .45, .85))), 0., 1.); vec3 f = diffuseColor.rgb * vec3(.62, .52, .42) * (.16 + .84 * nz * nz); outgoingLight = sqrt(outgoingLight * outgoingLight + f * f * .8); }\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => (key ? key.call(m) : '') + 'lamplit'; }
/** The murti of a destination, at most about 2 m wide, its base at the origin and facing +z. Null when the pictures of Japam already cover it. */
export async function createDeva(ctx, id) {
  const d = DEVAS[id]; if (!d) return null; const lite = ctx.q.name === 'low' || (d.rows && ctx.q.name !== 'high'), g = await loadStatue(ctx, ctx.opts.statueUrl?.(d.kind, lite) || `assets/models/statue-${d.kind}${lite ? '-lite' : ''}.bin`), out = new THREE.Group(), mats = new Set(); out.name = 'deva';
  if (!d.rows) { const box = new THREE.Box3().setFromObject(g), k = Math.min(1.72 / (box.max.x - box.min.x), 2.62 / (box.max.y - box.min.y)); g.scale.setScalar(k); g.position.set(0, -box.min.y * k, 0.42); out.add(g); g.traverse((o) => o.material && mats.add(o.material)); }
  else {
    const n = d.looks.length, box = new THREE.Box3().setFromObject(g), H = (box.max.y - box.min.y) * d.k, rise = H * 0.79, deep = d.k * 5.3, m4 = new THREE.Matrix4(), c = new THREE.Color(), at = []; d.rows.forEach((w, r) => { const up = (d.rows.length - 1 - r) * rise; for (let i = 0; i < w; i++) at.push([(i - (w - 1) / 2) * 10 * d.k, up, 0.05 + r * deep]); });
    for (const m of g.children) { const im = new THREE.InstancedMesh(m.geometry, m.material, n), dye = m.name === 'statue:hide' ? 0 : m.name === 'statue:silk' ? 1 : -1; mats.add(m.material); at.forEach(([x, y, z], i) => { im.setMatrixAt(i, m4.makeScale(d.k, d.k, d.k).setPosition(x, y - box.min.y * d.k, z)); if (dye >= 0) im.setColorAt(i, c.set(d.looks[i][dye])); }); im.computeBoundingSphere(); out.add(im); }
    const stone = new THREE.MeshLambertMaterial({ color: '#a88a6a' }); mats.add(stone); for (let r = 0; r < d.rows.length - 1; r++) { const h = (d.rows.length - 1 - r) * rise, w = Math.max(...d.rows) * 10 * d.k + 0.06; const s = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.37 + deep - d.k * 2.4), stone); s.position.set(0, h / 2, 0.05 + r * deep + (deep - d.k * 2.4 - 0.37) / 2); s.receiveShadow = true; out.add(s); } // the steps on which they sit
  }
  mats.forEach(lamplit);
  out.userData.dispose = () => { mats.forEach((m) => m.dispose()); out.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); }; return out;
}
