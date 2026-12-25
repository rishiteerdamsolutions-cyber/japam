// Match-3 backdrop: the current kshetra, dimmed, with a calm dark middle for the board. Never interactive.
import * as THREE from '../../runtime/kit/three.js';
import { buildEpisode, pathX, pathY } from '../../runtime/kit/biomes.js';
import { PALETTES } from '../../runtime/kit/atmosphere.js';
import { shade } from '../../runtime/kit/places.js';
import { EPISODES, DEITIES } from '../../runtime/data.js';

export default async function create(ctx) {
  const { scene, opts } = ctx; let ch = null, key = '', z = 0;
  const veil = shade(ctx, 'radial-gradient(120% 62% at 50% 56%, rgba(22,8,14,.58) 0%, rgba(22,8,14,.5) 45%, rgba(22,8,14,.2) 80%, rgba(22,8,14,.04) 100%), linear-gradient(#16080e59, #16080e00 22%, #16080e00 74%, #16080e80)');
  function build() {
    const id = Math.max(1, Math.min(100, opts.episodeId || 1)), dm = opts.mode && opts.mode !== 'general' ? opts.mode : null, k = id + (dm || ''); if (k === key) return; key = k; ch?.dispose();
    const ep = EPISODES[id - 1]; ch = buildEpisode(ctx, ep, { tint: dm && DEITIES[dm]?.color }); scene.add(ch.group);
    // evening version of each light so tiles and amber UI stay readable
    ctx.atmo.dim = 0.85; ctx.atmo.set(PALETTES[{ morning: 'gold', noon: 'gold', forest: 'forest', snow: 'indigo' }[ep.light] || ep.light]); z = -(id - 1) * 130 - 84; ctx.refreshShadows();
  }
  build(); const look = new THREE.Vector3();
  return {
    interactive: false,
    update(dt, t) {
      const m = ctx.motion, cz = z + Math.sin(t * 0.05) * 5 * m, lz = cz - 24; ctx.camera.position.set(pathX(cz) + Math.sin(t * 0.071) * 0.7 * m, pathY(cz) + 3.7, cz); look.set(pathX(lz) + Math.sin(t * 0.09) * 0.5 * m, pathY(lz) + 3.2, lz); ctx.camera.lookAt(look); ctx.fov(0); if (ctx.atmo.follow(look)) ctx.refreshShadows();
    },
    setProgress: build, dispose() { ch?.dispose(); veil.dispose(); },
  };
}
