// Quiet garbhagriha for every mala screen. The existing 2D mala stays in front.
import * as THREE from '../../runtime/kit/three.js';
import * as T from '../../runtime/kit/temple.js';
import { Batch, bbox, cyl, torus, petal } from '../../runtime/kit/batch.js';
import { floor, altar, light, shade, v3 } from '../../runtime/kit/places.js';
import { createDarshan, createMurti } from '../../runtime/kit/murti.js';
import { DEITIES } from '../../runtime/data.js';
const { C } = T;

export default async function create(ctx) {
  const { scene, opts } = ctx, b = new Batch(), F = [], utsav = opts.variant === 'utsav';
  ctx.atmo.set('shrine'); scene.background = new THREE.Color('#120707'); ctx.atmo.dome.visible = false;
  floor(b, 12, 22, '#7d5a48', { z: -2 });
  for (const s of [-1, 1]) {
    b.add(bbox(0.5, 8, 20, 0.04), 'stone', '#7a5242', { x: s * 4.9, z: -2 });
    for (let i = 0; i < 4; i++) { T.pillar(b, s * 3.5, 4 - i * 3.3, 6.2, { r: 0.34, color: '#a67c62' }); if (i < 3) F.push([T.hangLamp(b, s * 2.55, 6.7, 2.4 - i * 3.3, 2.4, 1.15)]); }
    for (let i = 0; i < 3; i++) { b.add(bbox(0.2, 2.6, 1.7, 0.03), 'plain', '#4a1a1c', { x: s * 4.62, y: 1.5, z: 2.4 - i * 3.3 }); b.add(torus(0.85, 0.09, 5, 16, Math.PI), 'gold', C.brass, { x: s * 4.55, y: 4.1, z: 2.4 - i * 3.3, ry: Math.PI / 2 }); F.push([T.diya(b, s * 4.4, 1.55, 2.4 - i * 3.3, 1.3)]); }
    b.add(bbox(0.7, 0.4, 14, 0.05), 'stone', '#b08a6a', { x: s * 3.5, y: 6.2, z: -1 });
  }
  b.add(bbox(10, 8.4, 0.5, 0.04), 'stone', '#6d4438', { z: -9.4 }); b.add(bbox(10.4, 0.4, 20, 0.04), 'stone', '#5c3a32', { y: 7.6, z: -2 });
  for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) b.add(petal(0.5, 1.1, 0.12), 'plain', k ? '#c98a5a' : '#a8553c', { y: 7.55 - k * 0.05, z: -4, ry: (i / 12) * 6.283 + k * 0.26, rx: 0.12, s: 1.5 - k * 0.55 });
  // sanctum steps, doorway arch and altar
  for (let i = 0; i < 4; i++) b.add(bbox(6 - i * 0.7, 0.26, 3.4 - i * 0.5, 0.05), 'stone', '#a67c62', { y: i * 0.26, z: -7.4 - i * 0.1 });
  for (const s of [-1, 1]) T.pillar(b, s * 2.35, -6.9, 4.9, { r: 0.26, color: '#c89a72', y: 0.9 }); b.add(bbox(6, 0.5, 0.8, 0.06), 'stone', '#c89a72', { y: 5.7, z: -6.9 }); for (let i = 0; i < 9; i++) T.kalasam(b, (i - 4) * 0.62, 6.2, -6.9, 0.36);
  T.garland(b, v3(-2.3, 5.6, -6.5), v3(0, 5.6, -6.5), 0.55, { s: 0.13 }); T.garland(b, v3(0, 5.6, -6.5), v3(2.3, 5.6, -6.5), 0.55, { s: 0.13 });
  b.at(0, 1.04, -7.9, () => altar(b, 2.85, 3.3, { backColor: '#3a0f16' })); for (const s of [-1, 1]) { F.push(T.samai(b, s * 1.95, 0.78, -6.1, 1.3)); T.bell(b, s * 0.8, 5.6, -6.3, 0.8); }
  for (let i = 0; i < 7; i++) F.push([T.diya(b, (i - 3) * 0.52, 0.52, -5.62, 0.9)]);
  scene.add(b.build(ctx.mats)); light(ctx, F);
  const halo = ctx.lamps.add({ x: 0, y: 3.7, z: -8 }, { size: 9, color: 0xffa24a, gain: 0.5 });
  const pl = new THREE.PointLight('#ffb066', 55, 16, 1.6); pl.position.set(0, 4.1, -5); const p2 = new THREE.PointLight('#ff8a3c', 18, 12, 1.7); p2.position.set(0, 5, 2.5); scene.add(pl, p2);
  const veil = shade(ctx, 'linear-gradient(rgba(18,7,7,.12), rgba(18,7,7,0) 24%, rgba(18,7,7,.34) 52%, rgba(18,7,7,.62) 100%)');
  let art; async function setArt() { const old = art; if (utsav) { art = createMurti(ctx, 3.1); art.position.set(0, 1.8, -7.8); art.userData.setTexture(await ctx.murtiTex(opts.murti || 5)); } else { art = createDarshan(ctx, 2.6); art.position.set(0, 1.82, -8.06); const id = DEITIES[opts.deityId] ? opts.deityId : 'ganesh'; art.userData.setTexture(await ctx.deityTex(id)); pl.color.set('#ffb066').lerp(new THREE.Color(DEITIES[id].color), 0.12); } old?.removeFromParent(); scene.add(art); }
  await setArt(); const look = new THREE.Vector3(); let pulse = 0;
  return {
    interactive: false,
    update(dt, t) { const m = ctx.motion, w = ctx.camera.aspect > 1; ctx.camera.position.set(Math.sin(t * 0.09) * 0.32 * m, 2.7 + Math.sin(t * 0.13) * 0.1 * m, w ? 3.2 : 4.4); look.set(0, w ? 2.7 : 2.15, -8); ctx.camera.lookAt(look); ctx.fov(w ? 48 : 56); pulse *= Math.exp(-dt * 2.6); ctx.lamps.set(halo, { gain: 0.5 + pulse * 0.6 }); pl.intensity = 55 + Math.sin(t * 5.1) * 3 * m + pulse * 40; },
    setProgress(p) { if (p.deityId || p.mode) { if (p.mode && DEITIES[p.mode]) opts.deityId = p.mode; setArt(); } },
    focus() { return false; },
    /** Optional: call on each bead for a soft breath of light. */
    api: { bead() { if (ctx.motion) pulse = 1; } }, dispose() { veil.dispose(); },
  };
}
