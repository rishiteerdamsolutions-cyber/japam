// Loads a sculpted statue (made by tools/statues/bake.mjs) and gives it polished marble, cloth and gold.
import * as THREE from './three.js';

async function bytes(url) {
  if (typeof DecompressionStream !== 'undefined') try { const r = await fetch(url + '.gz'); if (r.ok) { const b = await r.arrayBuffer(); if (new Uint8Array(b, 0, 2)[0] !== 0x1f) return b; /* the server already unpacked it */ return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); } } catch { /* use the plain file */ }
  const r = await fetch(url); if (!r.ok) throw new Error('Statue file missing: ' + url); return r.arrayBuffer();
}
export function parseStatue(buf) {
  const dv = new DataView(buf); if (dv.getUint32(0) !== 0x4a535431) throw new Error('Not a statue file');
  const hl = dv.getUint32(4, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), at = 8 + hl;
  return h.groups.map((g) => {
    const n = g.verts, P = new Uint16Array(buf, at + g.pos, n * 3), N = new Int8Array(buf, at + g.nor, n * 3), C = new Uint8Array(buf, at + g.col, n * 3), I = new (g.wide ? Uint32Array : Uint16Array)(buf, at + g.idx, g.count);
    const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), idx = new (n > 65535 ? Uint32Array : Uint16Array)(g.count);
    for (let k = 0; k < 3; k++) { let q = 0; const s = (h.hi[k] - h.lo[k]) / 65535; for (let i = 0; i < n; i++) { q = (q + P[k * n + i]) & 65535; pos[i * 3 + k] = h.lo[k] + q * s; nor[i * 4 + k] = N[k * n + i]; col[i * 4 + k] = C[k * n + i]; } }
    let top = 0; for (let i = 0; i < g.count; i++) { const v = top - I[i]; idx[i] = v; if (v === top) top++; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere(); return { mat: g.mat, geo };
  });
}
/** Look of each material. Colours are in the vertices. */
export function statueMaterials(ctx) {
  const hi = ctx.q.metal, std = (o) => ctx.sq(new THREE.MeshStandardMaterial({ vertexColors: true, envMap: ctx.env, ...o }));
  return hi ? {
    skin: std({ roughness: 0.46, metalness: 0, envMapIntensity: 0.42 }), paint: std({ roughness: 0.6, metalness: 0, envMapIntensity: 0.25, side: THREE.DoubleSide }), cloth: std({ roughness: 0.72, metalness: 0, envMapIntensity: 0.3, side: THREE.DoubleSide }),
    gold: std({ roughness: 0.3, metalness: 0.95, envMapIntensity: 1.35, side: THREE.DoubleSide }), eye: std({ roughness: 0.12, metalness: 0, envMapIntensity: 0.55 }), stone: std({ roughness: 0.55, metalness: 0, envMapIntensity: 0.35 }),
  } : new Proxy({}, { get(t, k) { if (typeof k !== 'string') return undefined; return (t[k] ||= ctx.sq(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: k === 'gold' ? 60 : 24, specular: k === 'gold' ? 0x9a7030 : k === 'cloth' ? 0x111111 : 0x2a2420, side: THREE.DoubleSide }))); } });
}
/** `src` is a path in this folder, or a full address or data URL of an unpacked file. */
export async function loadStatue(ctx, src) {
  /* 'hide', 'silk' and 'shawl' are baked nearly white: the scene gives them their colour with `dress` */
  const url = /^(https?:|blob:|data:|\/)/.test(src) ? src : ctx.base + src, buf = /^data:|^blob:/.test(url) ? await (await fetch(url)).arrayBuffer() : await bytes(url), mats = statueMaterials(ctx), own = {}, LIKE = { hide: 'skin', silk: 'cloth', shawl: 'cloth' }, g = new THREE.Group();
  for (const p of parseStatue(buf)) { const m = new THREE.Mesh(p.geo, LIKE[p.mat] ? (own[p.mat] = p.mat === 'hide' ? statueMaterials(ctx).skin : statueMaterials(ctx).cloth) : mats[p.mat] || mats.stone); m.name = 'statue:' + p.mat; m.castShadow = m.receiveShadow = p.mat !== 'eye' && p.mat !== 'paint'; g.add(m); }
  g.userData.dress = (c) => { for (const k in own) if (c[k]) own[k].color.set(c[k]); };
  return g;
}
