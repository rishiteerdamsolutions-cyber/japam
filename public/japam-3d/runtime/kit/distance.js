// The country beyond the scenery of the levels world: groves, villages, temple towers and pavilions, 34 to 95 m from the road.
// Each destination photographs its own trees and buildings once, and the photographs then stand in the land, turned to the traveller. One draw call.
import * as THREE from './three.js';
import { Batch, rng } from './batch.js';
import * as T from './temple.js';
import * as N from './nature.js';
import * as F from './flora.js';
import { chhatri, hut, cella } from './sacred.js';
import { crag } from './form.js';
import { pathX } from './path.js';

const COLS = 4, ROWS = 2, CELL = 16; // eight pictures, each 16 m wide and high
/** What stands far off in each landscape: how many things, the share of trees, of villages, of temples, of rocks. */
const MIX = { kshetra: [70, 0.72, 0.16, 0.08, 0.04], vana: [92, 0.96, 0.01, 0.02, 0.01], dravida: [74, 0.7, 0.12, 0.18, 0], nagara: [74, 0.6, 0.28, 0.12, 0], himalaya: [64, 0.9, 0.04, 0.02, 0.04], alpine: [84, 0.92, 0.05, 0.02, 0.01], plateau: [26, 0.3, 0.05, 0.1, 0.55], ghat: [66, 0.62, 0.18, 0.2, 0], yamuna: [80, 0.84, 0.1, 0.06, 0], sangam: [50, 0.76, 0.12, 0.12, 0], samudra: [22, 0.9, 0.05, 0.05, 0], maru: [48, 0.5, 0.26, 0.18, 0.06], kamala: [70, 0.88, 0.05, 0.07, 0], gokul: [80, 0.76, 0.19, 0.05, 0], giri: [70, 0.7, 0.08, 0.08, 0.14], seshadri: [84, 0.88, 0.03, 0.07, 0.02], kerala: [88, 0.92, 0.06, 0.02, 0], shakti: [44, 0.62, 0.08, 0.16, 0.14], kaliforest: [86, 0.96, 0.01, 0.03, 0] };

const VERT = 'attribute vec4 color; varying vec3 vC,vN; varying vec2 vU; void main(){ vC=color.rgb*color.rgb; vN=normal; vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const FRAG = 'uniform sampler2D map; uniform float leaf; varying vec3 vC,vN; varying vec2 vU; void main(){ vec3 c=vC; if(leaf>.5){ vec4 t=texture2D(map,vU); if(t.a<.42) discard; c*=t.rgb; } vec3 n=normalize(vN); if(leaf<.5&&!gl_FrontFacing) n=-n; float k=.62+.3*n.y+.34*max(0.,dot(n,normalize(vec3(-.5,.5,.7)))); gl_FragColor=vec4(sqrt(c*k),1.); }';

/** Eight small pictures for a destination, in one texture. */
function photograph(ctx, ep, trees, S) {
  const r = rng(ep.id * 23 + 9), size = ctx.q.name === 'low' ? 128 : 256, rt = new THREE.WebGLRenderTarget(size * COLS, size * ROWS, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-CELL / 2, CELL / 2, CELL, 0, 0.1, 80), mats = {}, snow = ep.biome === 'himalaya';
  for (const k of ['foliage', 'other']) mats[k] = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { map: { value: ctx.mats.foliage.map }, leaf: { value: k === 'foliage' ? 1 : 0 } } });
  const all = new Proxy({}, { get: (_, k) => (k === 'foliage' ? mats.foliage : mats.other) }), kind = (i) => trees[i % trees.length];
  const tree = (b, x, z, s, i) => F.tree(b, x, -0.1, z, r, { kind: kind(i), s, rise: 1, far: true, snow: snow && ['deodar', 'pine', 'juniper'].includes(kind(i)) }), tall = (i) => (['sal', 'teak', 'coconut', 'areca', 'deodar', 'pine', 'bamboo', 'redsanders'].includes(kind(i)) ? 1.35 : 1.75);
  const temple = (b, z = 0) => (S.gate === 'gopuram' || S.gate === 'thoranam' ? T.gopuram(b, { w: 7.4, d: 4, base: 3.2, tiers: 6, detail: 0.6, open: false, body: S.wall }) : S.gate === 'chhatri' ? chhatri(b, 0, 0, z, 2.4, S) : S.gate === 'spire' || S.gate === 'odisha' ? T.shikhara(b, { w: 4.6, h: 9.4, body: S.wall, trim: S.roof }) : cella(b, S, 2));
  const draw = [
    (b) => tree(b, 0, 0, tall(0) * 1.15, 0),
    (b) => { tree(b, -3.4, 0, tall(1), 1); tree(b, 3.2, -1, tall(0) * 0.86, 0); F.bush(b, 0.4, 0, 1.4, r, '#5f8f3c'); },
    (b) => { for (let i = 0; i < 6; i++) tree(b, -6 + i * 2.4 + (r() - 0.5), (i % 2) * -2, tall(i) * (0.62 + r() * 0.3), i); for (let i = 0; i < 5; i++) F.bush(b, -6 + i * 3, 0, 1.5, r, '#4f7f36'); },
    (b) => { tree(b, -1.8, 0, tall(2) * 0.95, 2); tree(b, 3.8, -1, tall(1) * 0.7, 1); for (let i = 0; i < 3; i++) F.bush(b, -5.5 + i * 4.6, 0, 1, r, '#5a8a3a'); },
    (b) => { if (['raj', 'braj', 'north', 'tamil', 'granite'].includes(ep.style)) for (const [x, z, w, f] of [[-4.6, 0, 4.6, 1], [0.6, -1.4, 4.8, 2], [5.4, 0.4, 3.8, 1]]) b.at(x, 0, z, (r() - 0.5) * 0.4, 1, () => N.house(b, w, 3.6, f, r, { wall: r.pick(['#e6c79c', '#dcae78', S.wall, '#f0dcc0']), trim: S.roof })); else for (const [x, z, s] of [[-5, 0, 1.05], [-0.6, -2, 1.2], [4.6, 0, 1.1]]) hut(b, x, 0, z, (r() - 0.5) * 0.9, s, r.pick(['#e2b88a', '#d9a878', '#ecd0a4']), r.pick(['#b98a48', '#a87c40'])); tree(b, 2.6, -4, tall(0) * 0.8, 0); tree(b, -7, -4, tall(1) * 0.66, 1); },
    (b) => { temple(b); F.bush(b, -5.4, 0, 1.5, r, '#5a8a3a'); F.bush(b, 5.6, 0, 1.5, r, '#5a8a3a'); tree(b, 6, -4, tall(0) * 0.52, 0); },
    (b) => { b.at(-1.6, 0, -1, 0, 0.62, () => temple(b)); hut(b, 4.2, 0, 0, -0.3, 0.95, '#ecd0a4', '#a87c40'); tree(b, -6, -3, tall(1) * 0.72, 1); T.dhwaja(b, 1.7, 0, 1, 6, '#e8761e'); },
    (b) => { const c = S.stone; for (let i = 0; i < 5; i++) b.add(crag(1 + i, 3), 'plain', new THREE.Color(ep.rock || c).multiplyScalar(0.8 + r() * 0.3), { x: -4.4 + i * 2.2, y: 0.1, z: (i % 2) * -1.4, sx: 1.7 + r(), sy: 1.2 + r() * 2, sz: 1.6, ry: r() * 6, ao: 0.4 }); F.bush(b, -6, 0, 1, r, '#6f8f4a'); },
  ];
  const { renderer } = ctx, was = renderer.getRenderTarget(), clear = renderer.getClearColor(new THREE.Color()).clone(), a = renderer.getClearAlpha(), shadows = renderer.shadowMap.needsUpdate, auto = renderer.autoClear; renderer.shadowMap.needsUpdate = false; renderer.autoClear = false;
  rt.scissorTest = false; renderer.setRenderTarget(rt); renderer.setClearColor(new THREE.Color(0.32, 0.4, 0.22), 0); renderer.clear(); cam.position.set(0, 3.2, 40); cam.lookAt(0, 0, 0); cam.top = CELL - 0.4; cam.bottom = -0.4; cam.updateProjectionMatrix();
  draw.forEach((fn, i) => { const b = new Batch({ leaf: 'foliage' }); Object.assign(b, { coarse: false, lite: true, mid: true, ep, S, lampAt() {} }); fn(b); const g = b.build(all, { shadow: false }); scene.add(g); rt.viewport.set((i % COLS) * size, ((i / COLS) | 0) * size, size, size); rt.scissor.copy(rt.viewport); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(scene, cam); scene.remove(g); g.traverse((o) => o.geometry?.dispose()); });
  renderer.setRenderTarget(was); renderer.setClearColor(clear, a); renderer.autoClear = auto; renderer.shadowMap.needsUpdate = shadows; for (const m of Object.values(mats)) m.dispose(); return rt;
}

/** `spots`: [x, y, z, picture] of a scene that knows its own places; otherwise they are scattered along both sides of the road. */
export function createDistance(ctx, ep, { z0 = 0, length = 1, H, kit = {}, S, spots }) {
  const mix = MIX[ep.biome]; if (!mix) return null; const r = rng(ep.id * 41 + 3), own = [ep.tree, ...(kit.trees || [ep.tree])], rt = photograph(ctx, { ...ep, rock: kit.rock }, own, S), n = Math.round(mix[0] * (ctx.q.name === 'low' ? 0.62 : 1)), list = [], wy = kit.water?.y;
  for (const [x, y, z, cell] of spots || []) list.push([x, y - 0.1, z - z0, CELL * (0.95 + r() * 0.35), cell ?? r.pick([0, 1, 2, 2, 3, 4, 4, 4]), r() < 0.5 && cell !== 5 ? -1 : 1, 0.86 + r() * 0.24]);
  if (!spots) for (let i = 0; i < n * 2; i++) {
    const s = i % 2 ? 1 : -1, lz = 4 - ((i >> 1) + r()) * (length / n), z = z0 + lz, d = 35 + Math.pow(r(), 0.8) * 58, x = pathX(z) + s * d; let y = H(x, z), k = r(), cell; const wet = wy !== undefined && y < wy + 0.15;
    if (wet) { if (d < 62 || ep.biome === 'samudra') continue; y = wy - 0.1; } // the far bank of a river is one line of trees and villages
    if (k < mix[1]) cell = r.pick([0, 1, 2, 2, 3]); else if ((k -= mix[1]) < mix[2]) cell = 4; else if ((k -= mix[2]) < mix[3]) cell = r() < 0.55 ? 5 : 6; else cell = 7; if (wet && cell === 7) cell = 2;
    const w = CELL * (cell < 4 ? 0.95 + r() * 0.5 : cell === 5 ? 1.1 + r() * 0.5 : 1 + r() * 0.2); list.push([x, y - 0.12 * w / CELL, lz, w, cell, r() < 0.5 && cell < 5 ? -1 : 1, 0.86 + r() * 0.24]);
  }
  if (ep.id === 100) for (let i = list.length; i--;) if (list[i][2] < 24 - length) list.splice(i, 1); // from the vimana one sees these from behind, where they would stand in the hills
  const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0); geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.8, 0.6, 0, 0.8, 0.6, 0, 0.8, 0.6, 0, 0.8, 0.6], 3));
  const cells = new Float32Array(list.length * 2), im = new THREE.InstancedMesh(geo, null, list.length), m4 = new THREE.Matrix4(), c = new THREE.Color();
  im.material = new THREE.MeshLambertMaterial({ map: rt.texture, alphaTest: 0.45, side: THREE.DoubleSide });
  im.material.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute vec2 cell;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = (vec2(cell.y < 0. ? 1. - uv.x : uv.x, uv.y)*.985 + .0075 + vec2(mod(cell.x, 4.), floor(cell.x/4.))) * vec2(.25, .5);').replace('#include <begin_vertex>', `vec3 at = (modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; vec2 to = normalize(cameraPosition.xz - at.xz); vec3 transformed = vec3(position.x*to.y, position.y, -position.x*to.x);`);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 shot = texture2D(map, vMapUv); diffuseColor.rgb *= shot.rgb*shot.rgb; diffuseColor.a *= shot.a;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb*(ambientLightColor + vec3(.3)), .3);\n#include <opaque_fragment>');
  };
  list.forEach((o, i) => { im.setMatrixAt(i, m4.makeScale(o[3], o[3], o[3]).setPosition(o[0], o[1], o[2])); im.setColorAt(i, c.setScalar(o[6])); cells[i * 2] = o[4]; cells[i * 2 + 1] = o[5]; });
  geo.setAttribute('cell', new THREE.InstancedBufferAttribute(cells, 2)); im.computeBoundingSphere(); im.name = 'distance'; im.position.z = z0;
  return { mesh: im, dispose() { geo.dispose(); im.material.dispose(); im.dispose(); rt.dispose(); im.removeFromParent(); } };
}
