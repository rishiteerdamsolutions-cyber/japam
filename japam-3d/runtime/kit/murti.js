// Murtis are always the app's own artwork, shown whole, upright and framed. Never redrawn.
import * as THREE from './three.js';

/**
 * A free-standing cut-out murti with a thin gilded edge. Origin at the base, `h` metres tall.
 * Every layer shows one side only: a layer turned to face backwards must never be seen from the front, because its
 * outline is the mirror image of the murti and would stand out around it like a second idol.
 */
export function createMurti(ctx, h = 2) {
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(h, h).translate(0, h / 2, 0);
  const N = ctx.q.name === 'low' ? 3 : 6, D = 0.022 * h;
  const mk = (color) => new THREE.MeshBasicMaterial({ color, alphaTest: 0.45, side: THREE.FrontSide, transparent: false, visible: false });
  const back = mk('#8a5a1c'), front = mk('#ffffff');
  // The edge is plain gilt. It borrows only the outline of the picture, never the picture itself.
  back.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n diffuseColor.a *= texture2D( map, vMapUv ).a;\n#endif'); };
  back.customProgramCacheKey = () => 'murti-edge';
  const inst = new THREE.InstancedMesh(geo, back, N * 2), m = new THREE.Matrix4();
  for (let i = 0; i < N; i++) { inst.setMatrixAt(i, m.makeTranslation(0, 0, -D * (i + 1) / N)); inst.setMatrixAt(N + i, m.makeRotationY(Math.PI).setPosition(0, 0, -D * (i + 0.15) / N)); }
  const face = new THREE.Mesh(geo, front), rear = new THREE.Mesh(geo, front); rear.rotation.y = Math.PI; rear.position.z = -D * 1.15;
  g.add(inst, face, rear);
  g.userData.setTexture = (t) => { for (const k of [front, back]) { k.map = t; k.visible = !!t; k.needsUpdate = true; } };
  g.userData.setLight = (v) => { front.color.setScalar(v); back.color.set('#8a5a1c').multiplyScalar(v); };
  g.userData.setFade = (o) => { for (const k of [front, back]) { k.transparent = o < 1; k.opacity = o; k.alphaTest = 0.45 * o; k.needsUpdate = true; } g.visible = o > 0.01; };
  g.userData.height = h;
  g.name = 'murti';
  return g;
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
