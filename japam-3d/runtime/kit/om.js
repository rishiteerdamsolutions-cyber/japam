// The Om, the round crest that carries it, and the lettered boards of the levels world.
// The outline follows the Om of the Shobhika typeface (SIL Open Font License), so every curve swells and tapers as written by hand.
import * as THREE from './three.js';
import { bbox, cyl, torus, ball } from './batch.js';
import { canvasTex } from './materials.js';

const PI = Math.PI, GOLD = '#ffc94f', BRASS = '#d99a34', MAROON = '#5e1220';
// x, y pairs, 1.95 wide and 1.86 high around the centre: bindu, crescent, body, and the opening inside the body
const SOLID = [
  [.062,.924,.235,.751,.07,.587,-.103,.756],
  [-.247,.677,-.187,.6,-.117,.544,-.032,.503,.07,.481,.141,.486,.183,.501,.224,.524,.286,.576,.353,.671,.503,.537,.495,.503,.473,.462,.436,.418,.394,.383,.339,.352,.273,.327,.214,.314,.15,.307,.079,.311,.016,.326,-.076,.365,-.163,.421,-.261,.51,-.312,.571,-.313,.581],
  [-.073,-.454,-.056,-.541,-.055,-.619,-.064,-.684,-.083,-.745,-.117,-.807,-.15,-.845,-.209,-.887,-.269,-.911,-.327,-.923,-.394,-.926,-.468,-.915,-.545,-.891,-.613,-.858,-.692,-.805,-.758,-.749,-.818,-.684,-.905,-.564,-.97,-.435,-.859,-.349,-.834,-.424,-.809,-.476,-.753,-.556,-.712,-.595,-.656,-.635,-.604,-.661,-.542,-.68,-.481,-.688,-.425,-.685,-.373,-.672,-.329,-.651,-.291,-.619,-.265,-.584,-.245,-.536,-.236,-.481,-.238,-.426,-.249,-.358,-.269,-.31,-.295,-.277,-.42,-.297,-.596,-.302,-.717,-.093,-.576,-.091,-.488,-.083,-.408,-.066,-.353,-.043,-.308,-.009,-.28,.04,-.274,.088,-.281,.123,-.293,.146,-.323,.178,-.362,.2,-.416,.212,-.465,.212,-.525,.203,-.578,.186,-.628,.159,-.679,.121,-.88,.318,-.837,.347,-.773,.376,-.701,.398,-.637,.409,-.564,.412,-.493,.403,-.427,.384,-.354,.351,-.293,.312,-.242,.271,-.186,.209,-.145,.147,-.118,.086,-.101,.003,-.105,-.076,-.122,-.136,-.151,-.185,-.203,-.238,-.152,-.305,-.095,-.33,-.022,-.349,.016,-.353,.074,-.35,.111,-.335,.142,-.308,.183,-.243,.268,-.04,.325,.074,.393,.169,.449,.214,.499,.236,.541,.245,.622,.249,.67,.242,.722,.226,.757,.208,.797,.18,.835,.142,.867,.1,.898,.044,.94,-.077,.966,-.231,.972,-.395,.96,-.533,.928,-.655,.882,-.742,.854,-.774,.819,-.801,.758,-.829,.689,-.841,.627,-.837,.565,-.82,.48,-.77,.406,-.7,.347,-.611,.301,-.495,.271,-.53,.238,-.551,.2,-.563,.147,-.566,.088,-.555,.038,-.533,-.015,-.5],
];
const HOLE = [.572,.002,.541,-.038,.505,-.104,.379,-.39,.395,-.438,.419,-.485,.457,-.533,.493,-.565,.544,-.596,.581,-.609,.621,-.615,.665,-.612,.705,-.599,.743,-.573,.77,-.54,.799,-.481,.816,-.418,.828,-.331,.831,-.208,.826,-.166,.813,-.113,.791,-.064,.761,-.022,.726,.008,.683,.028,.63,.033,.599,.023];

const trace = (P, g, s) => { for (let i = 0; i < P.length; i += 2) g[i ? 'lineTo' : 'moveTo'](P[i] * s, P[i + 1] * s); g.closePath(); };
/** Fill the Om on a 2D canvas, centred at 0, 0; `s` is half its height in pixels. */
export function drawOm(g, s) { g.save(); g.scale(1, -1); g.beginPath(); for (const P of SOLID) trace(P, g, s); trace(HOLE, g, s); g.fill('evenodd'); g.restore(); }

let round = null, plain = null;
function omGeo(coarse) {
  if (coarse ? plain : round) return coarse ? plain : round;
  const shapes = SOLID.map((P) => { const s = new THREE.Shape(); trace(P, s, 1); return s; }), h = new THREE.Path(); trace(HOLE, h, 1); shapes[shapes.length - 1].holes.push(h);
  const geo = new THREE.ExtrudeGeometry(shapes, coarse ? { depth: 0.12, bevelEnabled: false } : { depth: 0.07, bevelThickness: 0.05, bevelSize: 0.022, bevelOffset: -0.022, bevelSegments: 1 });
  { // the back is never seen: drop every triangle that faces away
    const P = geo.attributes.position, N = geo.attributes.normal, p = [], n = []; for (let i = 0; i < P.count; i += 3) if (N.getZ(i) > -0.1) for (let k = i; k < i + 3; k++) { p.push(P.getX(k), P.getY(k), P.getZ(k)); n.push(N.getX(k), N.getY(k), N.getZ(k)); }
    for (const k of Object.keys(geo.attributes)) geo.deleteAttribute(k); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.clearGroups();
  }
  geo.translate(0, 0, -0.03); return coarse ? (plain = geo) : (round = geo);
}
/** A raised golden Om facing +z, `s` half its height. */
export function om(b, x, y, z, s = 1, mat = 'gold', color = GOLD) { b.add(omGeo(b.coarse), mat, color, { x, y, z, s, ao: 0 }); }

/** Round crest facing +z: a beaded golden rim and the Om on a dark ground. `r` is the rim's radius. */
export function crest(b, x, y, z, r = 0.6, ground = MAROON) {
  b.at(x, y, z, 0, r, () => {
    b.add(cyl(1, 1, 0.14, b.coarse ? 20 : 36), 'plain', ground, { y: 0, z: -0.09, rx: PI / 2, ao: 0 });
    b.add(torus(0.98, 0.075, b.coarse ? 4 : 6, b.coarse ? 24 : 32), 'gold', GOLD, { z: 0.05, ao: 0 });
    if (!b.coarse) { const n = 24; for (let i = 0; i < n; i++) b.add(ball(0.032, 5, 3), 'gold', '#ffe08a', { x: Math.cos((i / n) * PI * 2) * 0.85, y: Math.sin((i / n) * PI * 2) * 0.85, z: 0.06, ao: 0 }); }
    om(b, 0, -0.01, 0.09, 0.62);
  });
}

/** The carved frame a name is set in, facing +z, centred at x, y. The lettering itself is a `nameplate`. */
export function board(b, x, y, z, w, h) {
  b.at(x, y, z, 0, 1, () => {
    b.add(bbox(w + 0.24, h + 0.24, 0.14, 0.03), 'plain', '#4a2414', { y: -(h + 0.24) / 2, z: -0.08, ao: 0.15 });
    for (const e of [-1, 1]) {
      b.add(bbox(w + 0.2, 0.09, 0.12, 0.03), 'gold', GOLD, { y: e * (h / 2 + 0.045) - 0.045, z: 0.02, ao: 0 });
      b.add(bbox(0.09, h + 0.02, 0.12, 0.03), 'gold', GOLD, { x: e * (w / 2 + 0.045), y: -h / 2, z: 0.02, ao: 0 });
      for (const f of [-1, 1]) { b.add(ball(0.1, 10, 7), 'gold', GOLD, { x: e * (w / 2 + 0.05), y: f * (h / 2 + 0.05), z: 0.05, ao: 0 }); }
    }
  });
}

const SERIF = '"Noto Serif","Iowan Old Style",Palatino,"Palatino Linotype","Times New Roman","Noto Serif Devanagari","Noto Serif Telugu",serif';
/** Lettering for a `board`: a small line over the name, in raised gold. Any script the device can write works. */
export function nameplate(w, h, small, name, res = 1024) {
  const map = canvasTex(res, Math.round((res * h) / w), (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#7c1c28'); bg.addColorStop(0.5, '#5e1220'); bg.addColorStop(1, '#430b18'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#e0a63e'; g.lineWidth = H * 0.012; const m = H * 0.075, q = H * 0.13; // inner line with scooped corners
    g.beginPath(); g.moveTo(m + q, m); g.lineTo(W - m - q, m); g.arc(W - m, m, q, PI, PI / 2, true); g.lineTo(W - m, H - m - q); g.arc(W - m, H - m, q, -PI / 2, PI, true); g.lineTo(m + q, H - m); g.arc(m, H - m, q, 0, -PI / 2, true); g.lineTo(m, m + q); g.arc(m, m, q, PI / 2, 0, true); g.closePath(); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const fit = (t, px, max, wt) => { g.font = `${wt} ${px}px ${SERIF}`; const k = Math.min(1, max / g.measureText(t).width); if (k < 1) g.font = `${wt} ${px * k}px ${SERIF}`; return g.measureText(t).width; };
    if (small) { const sw = fit(small, H * 0.2, W * 0.6, 600), sy = H * 0.28; g.fillStyle = '#ffd88a'; g.fillText(small, W / 2, sy);
    for (const e of [-1, 1]) { const x0 = W / 2 + e * (sw / 2 + H * 0.14), x1 = x0 + e * H * 0.7, lg = g.createLinearGradient(x0, 0, x1, 0); lg.addColorStop(0, '#f2bd4b'); lg.addColorStop(1, '#f2bd4b00'); g.fillStyle = lg; g.fillRect(Math.min(x0, x1), sy - H * 0.008, H * 0.7, H * 0.016); g.save(); g.translate(x0, sy); g.rotate(PI / 4); g.fillStyle = '#f2bd4b'; g.fillRect(-H * 0.022, -H * 0.022, H * 0.044, H * 0.044); g.restore(); } }
    fit(name, H * (small ? 0.44 : 0.56), W * (small ? 0.88 : 0.9), 700); const y = H * (small ? 0.63 : 0.52), gd = g.createLinearGradient(0, H * 0.42, 0, H * 0.84); gd.addColorStop(0, '#fff3c4'); gd.addColorStop(0.5, '#ffd263'); gd.addColorStop(1, '#e79f2c');
    g.fillStyle = '#26040c'; g.fillText(name, W / 2, y + H * 0.022); g.fillStyle = gd; g.fillText(name, W / 2, y);
  });
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: '#f2ece2' })); mesh.name = 'nameplate';
  mesh.userData.dispose = () => { map.dispose(); mesh.geometry.dispose(); mesh.material.dispose(); };
  return mesh;
}

/** A name on a carved board that is part of a building: the frame goes into batch `b`, the lettering into `scene`. x, y, z, ry in the space of the batch as it stands now. */
export function signboard(b, scene, x, y, z, ry, w, h, name) { board(b, x, y, z, w, h); const m = nameplate(w, h, '', name, 512), p = b.point(x, y, z + 0.015); m.position.set(p.x, p.y, p.z); m.rotation.y = ry; scene.add(m); return m; }

let flag = null, hem = null;
const pennant = (w, h) => { const p = [], u = [], id = [], n = 8; for (let j = 0; j <= n; j++) for (const e of [-1, 0, 1]) { const v = j / n; p.push(e * w / 2, -v * (h - (e ? w * 0.42 : 0)), 0); u.push(e / 2 + 0.5, 1 - v); } for (let j = 0; j < n; j++) for (let i = 0; i < 2; i++) { const a = j * 3 + i; id.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(id); g.computeVertexNormals(); return g; };
/** Temple banner with a golden hem and a pointed foot, hung from a brass rod whose centre is x, y, z. */
export function banner(b, x, y, z, color, h = 2.2) {
  flag ||= pennant(0.66, 0.92); hem ||= pennant(0.8, 1);
  b.add(cyl(0.035, 0.035, 1.04, 8), 'gold', BRASS, { x: x + 0.52, y, z, rz: PI / 2, ao: 0 }); for (const e of [-1, 1]) b.add(ball(0.065, 8, 6), 'gold', GOLD, { x: x + e * 0.54, y, z, ao: 0 });
  b.add(hem, 'cloth', '#f0b440', { x, y, z: z + 0.02, sy: h, ao: 0 }); b.add(flag, 'cloth', color, { x, y: y - h * 0.015, z: z + 0.045, sy: h, ao: 0 });
}
