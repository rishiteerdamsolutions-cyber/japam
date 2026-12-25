// The landscapes of the levels world. A destination = landscape kit + light + skyline + its own row in destinations.js.
// Ten levels walk 130 m through it, and each stretch shows something new (see SLOTS).
import * as THREE from './three.js';
import { Batch, setIn, bbox, cyl, cone, ball, torus, petal, rock, lathe, lump, rng, disc } from './batch.js';
import * as T from './temple.js';
import * as N from './nature.js';
import * as F from './flora.js';
import { createMenagerie, ANIMALS, BIRDS } from './menagerie.js';
import { STYLES, PLACES, LANDMARKS, gateway, chhatri, hut, pool, ratha, wheel } from './sacred.js';
import { createWater } from './atmosphere.js';
import { crag } from './form.js';
import { DESTINATIONS } from '../destinations.js';
import { pathX, pathY } from './path.js';

export { ratha, wheel };
const { C } = T;
export const STEP = 13, EP_LEN = 130, GATE = 121;
export { pathX, pathY };
const smooth = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;
const noise = (x, z) => Math.sin(x * 0.13 + z * 0.07) * 0.5 + Math.sin(x * 0.31 - z * 0.23 + 1.7) * 0.3 + Math.sin(x * 0.07 + z * 0.19 + 4) * 0.4;

/**
 * What a pilgrim meets, as [z inside the destination, distance from the path]. Levels stand every 13 m:
 * 1 arrival grove and birds, 2 and 3 two places, 4 animals, 5 darshan, 6 the landmark, 7 and 8 two more places, 9 grove, 10 the gate.
 */
export const SLOTS = { place: [[-22, -1], [-34, 1], [-81, 1], [-95.5, -1]], animals: [[-41, -1], [-95, 1]], birds: [[-13, 1], [-53, -1]], trees: [[-8, -1, 8.4], [-52, -1, 9.6], [-68, 1, 9.4], [-109, -1, 8.8], [-112, 1, 9.4]], landmark: [-68, -1, 13], beds: [-4, -12, -26, -38, -46, -60, -72, -87, -101] };

// d: distance from the path, w: same but signed, negative towards the water in one-sided kits
const roll = (amp, from = 5, to = 40) => (d, x, z) => smooth(d, from, to) * amp * (0.6 + 0.6 * noise(x * 0.8, z * 0.8)) + 0.12 * noise(x * 3, z * 3) * smooth(d, 2.6, 6);
const bank = (rise, from, to, depth, land = roll(rise)) => (d, x, z, w) => (w < 0 ? -smooth(d, from + noise(x, z) * 1.2, to) * depth + 0.08 * noise(x * 3, z * 3) : land(d, x, z));

/** A tree of the destination: its own kind most of the time, otherwise a companion of the landscape. */
function wood(b, kit, x, y, z, r, s, far = b.lite) { const kind = r() < (far ? 0.4 : 0.6) || !kit.trees ? b.ep.tree : r.pick(kit.trees); if (kind === 'bamboo' && far) s *= 0.7; F.tree(b, x, y, z, r, { kind, s: s * (kind === 'areca' || kind === 'sal' || kind === 'teak' ? 0.82 : 1), far, snow: kit.snow && (kind === 'deodar' || kind === 'pine' || kind === 'juniper') }); }
const palm = (b, x, y, z, r, s) => F.tree(b, x, y, z, r, { kind: 'coconut', s });
/** A few broken stones, bedded in the ground. */
const stones = (b, x, y, z, r, s, color, n = 3) => { for (let i = 0; i < n; i++) { const k = i ? 0.45 + r() * 0.5 : 1; b.add(crag(1 + ((r() * 7) | 0), b.lite ? 1 : s > 1 ? 3 : 2), 'plain', new THREE.Color(color).multiplyScalar(0.86 + r() * 0.24), { x: x + (i ? (r() - 0.5) * s * 2.1 : 0), y: y + 0.12 * s * k, z: z + (i ? (r() - 0.5) * s * 2.1 : 0), ry: r() * 6, rx: (r() - 0.5) * 0.3, sx: s * k * (0.75 + r() * 0.35), sy: s * k * (0.5 + r() * 0.35), sz: s * k * (0.75 + r() * 0.35), ao: 0.4 }); } };
const grass = (b, x, y, z, r, col, n = 9, h = 0.5) => { for (let i = 0; i < Math.ceil(n * 0.45); i++) F.tuft(b, x + (r() - 0.5) * 1.8, y, z + (r() - 0.5) * 1.8, r, r.pick(col), h * (0.75 + r() * 0.6), h * (1.3 + r() * 0.7)); };
const face = (s) => (s > 0 ? -1.2 : 1.2);
const hill = (b, x, y, z, w, h, r, o) => N.mountain(b, x, y, z, w, h, r, o);
const domeHill = (b, x, y, z, w, h, r, col) => b.add(crag(1 + ((r() * 7) | 0), 4), 'plain', col, { x, y, z, sx: w * 1.12, sy: h * 1.15, sz: w * (0.9 + r() * 0.3), ry: r() * 6, ao: 0.35 });

const KITS = {
  kshetra: {
    a: '#a98a3c', b: '#7d8a3a', path: '#d9b988', height: roll(2.4), trees: ['neem', 'mango', 'peepal'],
    near(b, r, s, x, z, y) { const k = r(); if (k < 0.35) F.bush(b, x + s * 0.4, y(x), z, r, r.pick(['#6f9440', '#5f8a3c'])); else grass(b, x + s * 0.4, y(x), z, r, ['#a4a84a', '#8f9f42', '#b6b45a'], 12, 0.6); if (r() < 0.3) stones(b, x, y(x), z, r, 0.35, '#b09a80', 2); },
    mid(b, r, s, x, z, y) { const k = r(); if (k < 0.62) wood(b, this, x, y(x), z, r, 1.2 + r() * 0.6); else if (k < 0.78) hut(b, x, y(x), z, face(s)); else { for (let i = 0; i < 3; i++) F.bush(b, x + i * 0.9 * s, y(x), z + (i % 2) * 1.1, r, '#6f9440'); stones(b, x - s * 0.8, y(x), z - 1, r, 0.6, '#b09a80', 2); } },
    far(b, r, s, x, z, y) { if (r() < 0.75) wood(b, this, x, y(x) - 0.3, z, r, 1.9 + r() * 0.8, true); else hill(b, x + s * 34, -3, z, 26, 9, r, { base: '#a08a5a', snow: 2 }); },
  },
  vana: {
    a: '#5e7a34', b: '#40602e', path: '#c7ad84', height: roll(3), dense: 1.35, trees: ['sal', 'mango', 'teak', 'round'],
    near(b, r, s, x, z, y) { if (r() < 0.55) F.bush(b, x + s * r(), y(x), z, r, r.pick(['#5a9a3e', '#478a3a'])); else grass(b, x, y(x), z, r, ['#5f9a3c', '#77ac48', '#4a8434'], 11, 0.65); if (r() < 0.3) stones(b, x + s, y(x), z + 2, r, 0.5, '#7f8a70', 2); if (r() < 0.16) N.banana(b, x + s * 1.8, y(x), z - 2, r, 1.1); },
    mid(b, r, s, x, z, y) { if (r() < 0.9) wood(b, this, x, y(x) - 0.1, z, r, 1.5 + r() * 0.9); else stones(b, x + s, y(x), z, r, 1.7, '#7a8468', 3); },
    far(b, r, s, x, z, y) { wood(b, this, x, y(x) - 0.4, z, r, 2.3 + r() * 1.1, true); },
  },
  dravida: {
    a: '#b98f5c', b: '#8f8a4a', path: '#e0c39a', height: roll(0.7, 14, 46), trees: ['coconut', 'coconut', 'neem', 'mango'],
    near(b, r, s, x, z, y) { const k = r(); if (k < 0.4) wall(b, x + s * 1.2, y(x), z, 4.6); else if (k < 0.62) { T.pillar(b, x + s * 0.4, z, 2.2, { y: y(x), r: 0.2, capital: false }); b.lampAt?.(x + s * 0.4, y(x) + 2.3, z); } else if (k < 0.8) F.bush(b, x + s * 0.3, y(x), z, r, '#5a8f3c'); else grass(b, x, y(x), z, r, ['#8f9a4a', '#a8a856']); },
    mid(b, r, s, x, z, y) { const k = r(); if (k < 0.56) wood(b, this, x, y(x), z, r, 1.2 + r() * 0.4); else if (k < 0.7) b.at(x + s * 2, y(x), z, face(s), () => T.mandapa(b, { w: 5, d: 4, h: 2.8, swag: false, color: C.stone, vimana: false })); else if (k < 0.86) b.at(x + s * 3, y(x), z, s > 0 ? -1.57 : 1.57, () => vimana(b, r)); else N.banana(b, x, y(x), z, r, 1.6); },
    far(b, r, s, x, z, y) { if (r() < 0.26) b.at(x + s * 6, y(x) - 0.4, z, 0, () => T.gopuram(b, { w: 9, d: 5, base: 4, tiers: 6, detail: 0.5, open: false, body: r.pick([C.sand, '#d99a5a', '#e6c088']), accents: r.pick([[C.maroon, C.teal, C.saffron], ['#2a6aa8', '#c0392b', '#e8a12a']]) })); else palm(b, x, y(x), z, r, 1.9 + r() * 0.8); },
  },
  nagara: {
    a: '#a98a68', b: '#8d7f56', path: '#d9c0a0', height: roll(1.2, 16, 50), trees: ['neem', 'peepal', 'banyan'],
    near(b, r, s, x, z, y) { const k = r(); if (k < 0.35) { T.pillar(b, x, z, 1.6, { y: y(x), r: 0.17, capital: false }); b.lampAt?.(x, y(x) + 1.7, z); } else if (k < 0.65) F.bush(b, x, y(x), z, r, '#6a8f40'); else F.flowers(b, 'tulasi', x, y(x), z, r, 0.9); },
    mid(b, r, s, x, z, y) { const k = r(), S = b.S; if (k < 0.46) b.at(x + s * 2.4, y(x), z, s > 0 ? -1.35 : 1.35, () => N.house(b, 5 + r() * 2, 4.4, 1 + ((r() * 2.6) | 0), r, { wall: r.pick(['#dcae78', '#c98a5c', '#e6c79c', '#b8704c', S.wall]), shop: r() < 0.3 })); else if (k < 0.6) b.at(x + s * 2, y(x), z, face(s), () => T.shikhara(b, { w: 3.2, h: 5.4, body: S.wall, trim: S.roof })); else wood(b, this, x, y(x), z, r, 1.4 + r() * 0.3); },
    far(b, r, s, x, z, y) { if (r() < 0.4) b.at(x, y(x) - 0.4, z, 0, () => T.shikhara(b, { w: 5.5, h: 11 + r() * 5, body: r.pick([b.S.wall, C.sand, '#c98a5c']), trim: b.S.roof })); else wood(b, this, x, y(x), z, r, 2.1, true); },
  },
  himalaya: {
    a: '#e4ecf4', b: '#a9b3b8', rock: '#7d8794', path: '#c5c3c6', height: roll(9, 6, 42), snow: true, trees: ['pine', 'deodar'],
    near(b, r, s, x, z, y) { const k = r(); if (k < 0.6) stones(b, x + s * 0.7, y(x), z, r, 0.72, r.pick(['#8d98a6', '#a4adb8']), 3); else if (k < 0.8) b.add(lump(3, 0.3), 'plain', '#f6fafd', { x: x + s * 0.6, y: y(x) - 0.05, z, sx: 1.1, sy: 0.32, sz: 0.9, ry: r() * 6, ao: 0.2 }); else grass(b, x, y(x), z, r, ['#8a9a72', '#a8ae84'], 8, 0.4); },
    mid(b, r, s, x, z, y) { if (r() < 0.78) wood(b, this, x, y(x) - 0.3, z, r, 1.3 + r() * 0.8); else { stones(b, x, y(x), z, r, 2, '#8d98a6', 3); b.add(lump(2, 0.3), 'plain', '#f4f8fc', { x, y: y(x) + 0.9, z, sx: 1.5, sy: 0.4, sz: 1.3, ao: 0.1 }); } },
    far(b, r, s, x, z, y) { if (r() < 0.5) domeHill(b, x + s * 32, -7, z, 24 + r() * 10, 17 + r() * 6, r, '#b9c6d6'); else wood(b, this, x, y(x) - 0.4, z, r, 2.2 + r() * 0.7, true); },
  },
  alpine: {
    a: '#86a058', b: '#5f8048', rock: '#8a8a84', path: '#cbbfa8', height: roll(8, 6, 40), trees: ['deodar', 'pine'],
    near(b, r, s, x, z, y) { const k = r(); if (k < 0.5) grass(b, x + s * 0.4, y(x), z, r, ['#8fb058', '#7a9c48', '#a8c070'], 12, 0.5); else if (k < 0.78) stones(b, x + s * 0.6, y(x), z, r, 0.6, '#98989a', 3); else for (let i = 0; i < 9; i++) b.add(ball(0.07, 5, 3), 'flower', r.pick(['#f2d04a', '#e87aa8', '#ffffff', '#9a8ae0']), { x: x + (r() - 0.5) * 2, y: y(x) + 0.16, z: z + (r() - 0.5) * 2, ao: 0 }); },
    mid(b, r, s, x, z, y) { if (r() < 0.84) wood(b, this, x, y(x) - 0.2, z, r, 1.3 + r() * 0.8); else stones(b, x + s, y(x), z, r, 1.8, '#8f9094', 3); },
    far(b, r, s, x, z, y) { if (r() < 0.42) domeHill(b, x + s * 32, -6, z, 24 + r() * 8, 15 + r() * 5, r, '#7f9a6c'); else wood(b, this, x, y(x) - 0.4, z, r, 2.2 + r() * 0.8, true); },
  },
  plateau: {
    a: '#c2b08e', b: '#a39a86', rock: '#8f8478', path: '#d3c7b2', bank: true, water: { y: -1.5, color: '#0f4f86', color2: '#1a6a9a' }, height: bank(3.5, 6.5, 15, 3.4, roll(5, 7, 40)), trees: ['juniper'],
    near(b, r, s, x, z, y) { const k = r(); if (k < 0.55) stones(b, x + s * 0.5, y(x), z, r, 0.5, r.pick(['#a89c8a', '#8f8a84', '#b8a48c']), 4); else if (k < 0.8) grass(b, x, y(x), z, r, ['#b8a868', '#a09a5c'], 8, 0.36); else stack(b, x + s * 0.3, y(x), z, r, 5); },
    mid(b, r, s, x, z, y) { if (s * b.m < 0) { if (r() < 0.4) stones(b, x + s * 2, this.water.y - 0.1, z, r, 0.9, '#8f8a84', 3); } else if (r() < 0.5) wood(b, this, x, y(x) - 0.1, z, r, 1.2 + r() * 0.5); else stones(b, x, y(x), z, r, 1.6, '#a08f7c', 3); },
    far(b, r, s, x, z, y) { if (s * b.m > 0 || r() < 0.25) domeHill(b, x + s * (s * b.m > 0 ? 30 : 62), -5, z, 23 + r() * 8, 12 + r() * 5, r, '#a8967e'); },
  },
  ghat: {
    a: '#b99a72', b: '#94845a', path: '#e2c69c', bank: true, water: { y: -1.9, color: '#1c4a52', color2: '#2f6a68' }, trees: ['peepal', 'neem', 'banyan'],
    height: (d, x, z, w) => (w < 0 ? -smooth(d, 3.6, 9) * 4 : smooth(d, 5, 24) * 4.2),
    near(b, r, s, x, z, y) { const S = b.S; if (s * b.m < 0) { for (let i = 0; i < 5; i++) b.add(bbox(1.05, 0.34, 6.6, 0.05), 'stone', i % 2 ? S.stone : S.roof, { x: x + s * (0.2 + i), y: pathY(z) - 0.5 - i * 0.42, z }); if (r() < 0.45) umbrella(b, x + s * 0.8, pathY(z) - 0.2, z + r() * 2, r); } else if (r() < 0.4) { const g = Math.min(y(x + s * 0.4), y(x + s * 1.4)); for (let i = 0; i < 2; i++) b.add(bbox(0.8, 0.9 + i * 0.3, 3.4, 0.05), 'stone', i ? S.roof : S.stone, { x: x + s * (0.5 + i * 0.78), y: g - 0.6, z }); T.kalasam(b, x + s * 1.28, g + 0.6, z - 1.3, 0.34); T.kalasam(b, x + s * 1.28, g + 0.6, z + 1.3, 0.34); } else if (r() < 0.6) F.bush(b, x + s * 0.4, y(x + s * 0.4), z, r, '#6f8f44'); else stones(b, x + s * 0.4, y(x + s * 0.4), z, r, 0.4, '#a8927a', 3); },
    mid(b, r, s, x, z, y) { if (s * b.m < 0) { if (r() < 0.5) N.boat(b, x + s * (2 + r() * 8), this.water.y - 0.05, z, r() - 0.5, 1.4, r.pick(['#8a4a26', '#2a6a78', '#a3341f'])); return; } const k = r(), X = x + s * 3, S = b.S; if (k < 0.34) b.at(X, y(x + s * 2), z, face(s) * 1.16, () => T.shikhara(b, { w: 3.4, h: 6 + r() * 2.5, body: r.pick([S.wall, C.sand, C.cream]), trim: S.roof })); else if (k < 0.68) b.at(X + s * 0.5, y(x + s * 2), z, s > 0 ? -1.45 : 1.45, () => N.house(b, 6, 5, 2 + ((r() * 2) | 0), r, { wall: r.pick(['#dcae78', '#c98a5c', '#e8c07a', S.wall]) })); else wood(b, this, x + s, y(x + s), z, r, 1.5); },
    far(b, r, s, x, z, y) { if (s * b.m < 0) { if (r() < 0.6) { const X = x + s * 40; b.add(lump(3, 0.2), 'plain', '#7f9468', { x: X, y: -3, z, sx: 16, sy: 4, sz: 11, ao: 0.3 }); for (let i = 0; i < 3; i++) wood(b, this, X - s * 7 + r() * 5, -0.6, z + (i - 1) * 6, r, 2.2, true); } } else if (r() < 0.5) b.at(x + s * 4, y(x), z, face(s) * 1.16, () => T.shikhara(b, { w: 5, h: 12 + r() * 4, body: r.pick([b.S.wall, C.sand]), trim: b.S.roof })); else wood(b, this, x, y(x), z, r, 2.2, true); },
    extra(ctx, b, r, z0, lamps) { const n = Math.round(26 * ctx.q.density); for (let i = 0; i < n; i++) { const z = -r() * EP_LEN, x = pathX(z + z0) - b.m * (9.5 + r() * 24); b.add(petal(0.5, 0.6, 0.2), 'leaf', C.green, { x, y: -1.82, z, rx: -0.2, s: 0.5 }); lamps.push(...ctx.lamps.diya({ x, y: -1.76, z: z + z0 }, 1.1)); } },
  },
  yamuna: {
    a: '#90ae50', b: '#6a9440', path: '#dcc090', bank: true, water: { y: -1.55, color: '#1d4f63', color2: '#2f7480' }, height: bank(3, 5.5, 12, 3.6, roll(3)), trees: ['kadamba', 'mango', 'tamala'],
    near(b, r, s, x, z, y) { const k = r(); if (s * b.m < 0 && k < 0.45) reeds(b, x + s * 3, y(x + s * 3), z, r); else if (k < 0.7) grass(b, x, y(x), z, r, ['#8cba4c', '#74a63e', '#a8cc60'], 11, 0.6); else if (k < 0.86) F.bush(b, x + s * 0.3, y(x), z, r, '#69a23f'); else fence(b, x + s * 0.3, y(x), z); },
    mid(b, r, s, x, z, y) { if (s * b.m < 0) { const k = r(); if (k < 0.45) for (let i = 0; i < 4; i++) pad(b, x + s * (3 + r() * 5), this.water.y + 0.04, z + (r() - 0.5) * 7, r, 1.2); else if (k < 0.65) N.boat(b, x + s * (5 + r() * 6), this.water.y - 0.05, z, r() - 0.5, 1.3); return; } if (r() < 0.8) wood(b, this, x, y(x) - 0.1, z, r, 1.45 + r() * 0.7); else hut(b, x, y(x), z, face(s)); },
    far(b, r, s, x, z, y) { if (s * b.m < 0) { const X = x + s * 26; b.add(lump(2, 0.2), 'plain', '#7f9f50', { x: X, y: -2.6, z, sx: 15, sy: 3.4, sz: 11, ao: 0.3 }); for (let i = 0; i < 2; i++) wood(b, this, X - s * 7 + r() * 4, -0.4, z + (i - 0.5) * 8, r, 2.3, true); } else wood(b, this, x, y(x) - 0.3, z, r, 2.3 + r() * 0.8, true); },
  },
  sangam: {
    a: '#dcc596', b: '#c4ab78', path: '#e6d2a8', water: { y: -1.6, color: '#244f5c', color2: '#8a7f5c' }, height: (d, x, z) => -smooth(d, 9 + noise(x, z) * 1.4, 17) * 3.4 + 0.1 * noise(x * 3, z * 3), trees: ['neem', 'peepal'],
    near(b, r, s, x, z, y) { const k = r(); if (k < 0.3) umbrella(b, x + s * 0.8, y(x), z, r); else if (k < 0.55) T.dhwaja(b, x + s * 0.4, y(x), z, 3.4 + r(), r.pick([C.saffron, '#d8322a', '#f2c02e'])); else grass(b, x, y(x), z, r, ['#b8a868', '#a0a058'], 7, 0.5); },
    mid(b, r, s, x, z, y) { const k = r(); if (k < 0.34) tent(b, x, y(x), z, r); else if (k < 0.6) N.boat(b, x + s * (6 + r() * 7), this.water.y - 0.05, z, r() * 6, 1.45, r.pick(['#8a4a26', '#2a6a78', '#a3341f', '#d08a2a'])); else if (k < 0.8) wood(b, this, x, y(x), z, r, 1.3); },
    far(b, r, s, x, z) { if (r() < 0.5) N.boat(b, x, this.water.y - 0.05, z, r() * 6, 1.7); else { const X = x + s * 34; b.add(lump(2, 0.2), 'plain', '#a8a468', { x: X, y: -2.8, z, sx: 15, sy: 3.2, sz: 11, ao: 0.3 }); wood(b, this, X - s * 7, -0.4, z, r, 2.4, true); } },
  },
  samudra: {
    a: '#ecd3a0', b: '#dcb87c', path: '#e6d3b4', water: { y: -1.6, color: '#0d5a72', color2: '#137a8c' }, wetAt: 16, height: (d, x, z) => -smooth(d, 7.5 + noise(x, z) * 1.6, 24) * 3.6 + 0.1 * noise(x * 3, z * 3), trees: ['coconut'],
    near(b, r, s, x, z, y) { const k = r(); if (k < 0.35) stones(b, x + s * 0.4, y(x), z, r, 0.45, '#b9a184', 3); else if (k < 0.7) grass(b, x, y(x), z, r, ['#a8b058', '#8fa04c'], 9, 0.55); else for (let i = 0; i < 5; i++) b.add(lathe([[0, 0], [0.1, 0.03], [0.12, 0.08], [0, 0.12]], 7), 'plain', r.pick(['#fff4e4', '#f2c8b4', '#e8b890']), { x: x + (r() - 0.5) * 2, y: y(x), z: z + (r() - 0.5) * 2, rz: r() * 0.6 }); },
    mid(b, r, s, x, z, y) { const k = r(); if (k < 0.6) palm(b, x + s * 0.6, y(x + s * 0.6) - 0.1, z, r, 1.0 + r() * 0.4); else if (k < 0.8) N.boat(b, x + s * 9, this.water.y - 0.05, z, r() * 6, 1.6, r.pick(['#2a6a9a', '#a3341f', '#d08a2a'])); else stones(b, x + s * 6, this.water.y - 0.1, z, r, 1.5, '#94836e', 4); },
    far(b, r, s, x, z) { if (r() < 0.4) { const X = x + s * 12; b.add(crag(4, 4), 'plain', '#a08f78', { x: X, y: -1.9, z, sx: 6, sy: 2.4, sz: 5, ao: 0.4 }); for (let i = 0; i < 3; i++) palm(b, X + (r() - 0.5) * 5, 0.1, z + (r() - 0.5) * 4, r, 1.3); } else N.boat(b, x + s * 16, this.water.y - 0.05, z, r() * 6, 2.2); },
  },
  maru: {
    a: '#e2b06a', b: '#cf9450', rock: '#b87f4c', path: '#efd3a4', height: roll(5, 6, 40), trees: ['khejri', 'neem', 'khejri'],
    near(b, r, s, x, z, y) { const k = r(); if (k < 0.28) { T.pillar(b, x, z, 1.9, { y: y(x), color: '#d79a5c', r: 0.2, capital: false }); b.lampAt?.(x, y(x) + 2, z); } else if (k < 0.62) stones(b, x, y(x), z, r, 0.5, '#d09a62', 3); else grass(b, x, y(x), z, r, ['#b8a04a', '#98903e'], 8, 0.55); },
    mid(b, r, s, x, z, y) { const k = r(); if (k < 0.26) chhatri(b, x, y(x) - 0.1, z, 1.3 + r() * 0.4, b.S); else if (k < 0.44) b.at(x + s * 2, y(x), z, s > 0 ? -1.3 : 1.3, () => N.house(b, 6, 5, 2, r, { wall: b.S.wall, trim: b.S.roof })); else wood(b, this, x, y(x), z, r, 1.4 + r() * 0.4); },
    far(b, r, s, x, z, y) { if (r() < 0.55) hill(b, x + s * 26, -4, z, 30, 9 + r() * 6, r, { base: '#d9a05a', snow: 2 }); else wood(b, this, x, y(x) - 0.3, z, r, 2.1, true); },
  },
  kamala: {
    a: '#7f9a52', b: '#6a8a48', path: '#e2cfae', water: { y: -1.5, color: '#17505a', color2: '#1f6a62' }, height: (d) => -smooth(d, 4.7, 6.8) * 2.6, trees: ['mango', 'peepal', 'kadamba'],
    near(b, r, s, x, z) { b.add(bbox(0.36, 0.4, 6.4, 0.05), 'stone', C.cream, { x: x + s * 0.7, y: pathY(z) - 0.2, z }); if (r() < 0.5) { T.pillar(b, x + s * 0.7, z, 1.35, { y: pathY(z), r: 0.14, capital: false, color: C.cream }); b.lampAt?.(x + s * 0.7, pathY(z) + 1.5, z); } for (let i = 0; i < 4; i++) pad(b, x + s * (2.4 + r() * 3.4), this.water.y + 0.04, z + (r() - 0.5) * 6, r); if (r() < 0.4) reeds(b, x + s * 2.6, this.water.y - 0.1, z + 2, r); },
    mid(b, r, s, x, z) { for (let i = 0; i < 6; i++) pad(b, x + (r() - 0.5) * 8, this.water.y + 0.04, z + (r() - 0.5) * 9, r, 1.3); if (r() < 0.42) { const X = x + s * 4; b.add(lump(2, 0.2), 'plain', '#7f9f50', { x: X, y: -1.2, z, sx: 3.6, sy: 1.0, sz: 3.4, ao: 0.3 }); wood(b, this, X, -0.35, z, r, 1.5); } },
    far(b, r, s, x, z) { if (r() < 0.6) { b.add(lump(3, 0.2), 'plain', '#78924c', { x: x + s * 6, y: -2.2, z, sx: 8, sy: 2.8, sz: 7, ao: 0.3 }); for (let i = 0; i < 2; i++) wood(b, this, x + s * (3 + i * 5), 0.1, z + i * 4, r, 2.3, true); } else for (let i = 0; i < 5; i++) pad(b, x + (r() - 0.5) * 12, this.water.y + 0.04, z + (r() - 0.5) * 12, r, 2); },
  },
  gokul: {
    a: '#86ad48', b: '#5f8f3c', path: '#dcc090', height: roll(4.5), trees: ['kadamba', 'mango', 'neem'],
    near(b, r, s, x, z, y) { const k = r(); if (k < 0.3) fence(b, x + s * 0.3, y(x), z); else if (k < 0.55) F.bush(b, x, y(x), z, r, '#69a23f'); else if (k < 0.85) grass(b, x, y(x), z, r, ['#8cba4c', '#74a63e', '#a8cc60'], 11, 0.55); else { b.add(lathe([[0, 0], [0.22, 0.02], [0.3, 0.2], [0.24, 0.38], [0.14, 0.44], [0.19, 0.5]], 10), 'plain', '#a8562e', { x, y: y(x), z }); b.add(ball(0.14, 7, 5), 'plain', '#fff6e0', { x, y: y(x) + 0.5, z }); } },
    mid(b, r, s, x, z, y) { const k = r(); if (k < 0.72) wood(b, this, x, y(x) - 0.1, z, r, 1.45 + r() * 0.7); else if (k < 0.9) hut(b, x, y(x), z, face(s)); else for (let i = 0; i < 3; i++) F.bush(b, x + i * 0.9 * s, y(x), z + (i % 2) * 1.1, r, '#69a23f'); },
    far(b, r, s, x, z, y) { if (r() < 0.7) wood(b, this, x, y(x) - 0.3, z, r, 2.2 + r() * 0.7, true); else hill(b, x + s * 28, -4, z, 24, 11, r, { base: '#7da05a', snow: 2 }); },
  },
  giri: {
    a: '#a8965a', b: '#7f8e48', rock: '#9c8878', path: '#dcc3a0', height: roll(6, 6, 40), trees: ['neem', 'banyan', 'tamala'],
    near(b, r, s, x, z, y) { const k = r(); if (k < 0.45) stones(b, x + s * 0.5, y(x), z, r, 0.62, r.pick(['#a8968a', '#94867c', '#b09c88']), 3); else if (k < 0.72) grass(b, x, y(x), z, r, ['#a8a452', '#8f9a48', '#c4b460'], 9, 0.55); else F.bush(b, x + s * 0.3, y(x), z, r, '#6f8f3c'); },
    mid(b, r, s, x, z, y) { if (r() < 0.6) wood(b, this, x, y(x) - 0.1, z, r, 1.35 + r() * 0.6); else { const c = r.pick(['#a8948a', '#97887e', '#b39c86']); stones(b, x + s, y(x) + 0.3, z, r, 1.9, c, 3); domeHill(b, x + s * 1.2, y(x) + 1.9, z, 1.3, 1.1, r, c); } },
    far(b, r, s, x, z, y) { if (r() < 0.5) { const c = r.pick(['#a08c7c', '#ab9684', '#938478']); domeHill(b, x + s * 14, y(x) - 2, z, 12 + r() * 6, 9 + r() * 8, r, c); domeHill(b, x + s * 5, y(x) - 1, z + 5, 5, 4 + r() * 2, r, c); } else wood(b, this, x, y(x) - 0.3, z, r, 2.1 + r() * 0.6, true); },
  },
  seshadri: {
    a: '#b0714a', b: '#6f8f3e', rock: '#b0603c', path: '#e0c09a', height: roll(8, 6, 38), trees: ['redsanders', 'mango', 'tamala', 'neem'],
    near(b, r, s, x, z, y) { const k = r(); if (k < 0.36) stones(b, x + s * 0.5, y(x), z, r, 0.6, r.pick(['#b8684a', '#a85a3c', '#c47c58']), 3); else if (k < 0.7) F.bush(b, x + s * 0.3, y(x), z, r, r.pick(['#5a9440', '#6fa048'])); else grass(b, x, y(x), z, r, ['#8fae48', '#a8b858'], 10, 0.6); },
    mid(b, r, s, x, z, y) { if (r() < 0.75) wood(b, this, x, y(x) - 0.1, z, r, 1.4 + r() * 0.6); else cliff(b, x + s * 2.5, y(x) - 0.5, z, r, s, 1); },
    far(b, r, s, x, z, y) { if (r() < 0.45) cliff(b, x + s * 12, y(x) - 1, z, r, s, 3.4); else wood(b, this, x, y(x) - 0.3, z, r, 2.2 + r() * 0.7, true); },
  },
  kerala: {
    a: '#6f9f3e', b: '#4c8434', path: '#d3b48c', bank: true, water: { y: -1.55, color: '#1f5048', color2: '#3a7058' }, height: bank(4, 7, 13, 3.6, roll(4)), trees: ['coconut', 'areca', 'coconut', 'mango'], dense: 1.15,
    near(b, r, s, x, z, y) { const k = r(); if (k < 0.3) N.banana(b, x + s * 1.2, y(x), z, r, 0.95); else if (k < 0.62) F.bush(b, x + s * 0.2, y(x), z, r, '#4a9040'); else grass(b, x, y(x), z, r, ['#7fbf48', '#5fa03c', '#98cc58'], 12, 0.6); },
    mid(b, r, s, x, z, y) { if (s * b.m < 0) { const k = r(); if (k < 0.4) palm(b, x - s * 1.4, y(x - s * 1.4) - 0.1, z, r, 1.1 + r() * 0.3); else if (k < 0.62) houseboat(b, x + s * (6 + r() * 5), this.water.y, z, r() * 0.8 - 0.4); else for (let i = 0; i < 4; i++) pad(b, x + s * (3 + r() * 5), this.water.y + 0.04, z + (r() - 0.5) * 7, r, 1.2); } else wood(b, this, x, y(x) - 0.1, z, r, 1.2 + r() * 0.5); },
    far(b, r, s, x, z, y) { const wet = s * b.m < 0, X = wet ? x + s * 22 : x; if (wet) b.add(lump(3, 0.2), 'plain', '#5f8f40', { x: X + s * 5, y: -2.4, z, sx: 14, sy: 3.2, sz: 11, ao: 0.3 }); for (let i = 0; i < 2; i++) palm(b, X + r() * 4, wet ? -0.2 : y(X) - 0.2, z + (i - 0.5) * 6, r, 1.7 + r() * 0.6); },
  },
  deva: {
    a: '#f0d8dc', b: '#d0b4d4', path: '#f6e6c4', cloud: true, height: (d, x, z) => -smooth(d, 4.6, 8) * 5 + noise(x, z) * 0.6 * smooth(d, 6, 9), trees: ['kalpavriksha'],
    near(b, r, s, x, z, y) { puff(b, x + s * 2, pathY(z) - 1.0, z, r, 1.2); if (r() < 0.26) { T.pillar(b, x + s * 0.3, z, 3, { y: pathY(z) - 0.1, color: '#f4e2c4', r: 0.2, mat: 'plain' }); b.lampAt?.(x + s * 0.3, pathY(z) + 3.2, z); } },
    mid(b, r, s, x, z) { puff(b, x + s * 2, pathY(z) - 2.4 + r() * 1.2, z, r, 2.6); if (r() < 0.3) island(b, x + s * 6, 1 + r() * 4, z, r, 1.2 + r()); },
    far(b, r, s, x, z) { puff(b, x + s * 6, -3 + r() * 6, z, r, 6); if (r() < 0.6) island(b, x + s * 10, 4 + r() * 12, z, r, 2.6 + r() * 1.6); },
  },
  shakti: {
    a: '#7a3a30', b: '#54282a', rock: '#4f2830', path: '#b98a74', height: roll(7, 6, 34), trees: ['neem', 'bilva'],
    near(b, r, s, x, z, y) { const k = r(); if (k < 0.36) { b.add(lathe([[0.2, 0], [0.24, 0.05], [0.12, 0.2], [0.12, 0.7], [0.5, 0.95], [0.56, 1.08], [0.44, 1.02], [0, 0.95]], 10), 'gold', C.brass, { x, y: y(x), z }); b.lampAt?.(x, y(x) + 1.0, z, 1.35); } else if (k < 0.6) T.dhwaja(b, x + s * 0.4, y(x), z, 3.6, r.pick(['#d3202c', C.saffron])); else stones(b, x + s * 0.6, y(x), z, r, 0.7, '#7a4038', 3); },
    mid(b, r, s, x, z, y) { const k = r(); if (k < 0.45) for (let i = 0; i < 3; i++) b.add(crag(1 + i, 3), 'plain', r.pick(['#7a3a34', '#5c2a30', '#8a4a3a']), { x: x + i * 1.4 * s, y: y(x), z: z + (r() - 0.5) * 4, sx: 0.9 + r() * 0.8, sy: 2.4 + r() * 3.2, sz: 0.9 + r() * 0.8, rz: (r() - 0.5) * 0.3, ao: 0.6 }); else if (k < 0.85) wood(b, this, x, y(x), z, r, 1.4 + r() * 0.4); else b.at(x + s * 2, y(x), z, face(s), () => T.mandapa(b, { w: 4.4, d: 4, h: 2.8, color: '#9a5a48', roof: '#b8442e', trim: C.gold })); },
    far(b, r, s, x, z) { hill(b, x + s * 24, -5, z, 22 + r() * 10, 18 + r() * 14, r, { base: '#5a2630', cap: '#e8743a', snow: 0.93 }); },
  },
  kaliforest: {
    a: '#4a5638', b: '#33402e', rock: '#4a4248', path: '#a08874', height: roll(4, 5, 36), dense: 1.25, trees: ['tamala', 'banyan', 'neem'],
    near(b, r, s, x, z, y) { const k = r(); if (k < 0.3) { T.dhwaja(b, x + s * 0.4, y(x), z, 3.2, '#c01826'); } else if (k < 0.55) { T.diya(b, x, y(x) + 0.02, z, 1.4); b.lampAt?.(x, y(x) + 0.14, z, 1.1); } else if (k < 0.8) F.bush(b, x + s * 0.3, y(x), z, r, '#3f6a38'); else stones(b, x + s * 0.5, y(x), z, r, 0.6, '#5a5054', 3); },
    mid(b, r, s, x, z, y) { if (r() < 0.72) wood(b, this, x, y(x) - 0.1, z, r, 1.6 + r() * 0.7); else for (let i = 0; i < 3; i++) F.bush(b, x + i * 0.9 * s, y(x), z + (i % 2), r, '#3f6a38'); },
    far(b, r, s, x, z, y) { wood(b, this, x, y(x) - 0.4, z, r, 2.4 + r(), true); },
  },
};

/* --------------------------------- small props */
function wall(b, x, y, z, len) { const n = 6; for (let i = 0; i < n; i++) b.add(bbox(0.42, 1.7, len / n, 0.02), 'plain', i % 2 ? '#a8362a' : '#f3e6cd', { x, y: y - 0.1, z: z + ((i + 0.5) / n - 0.5) * len }); b.add(bbox(0.62, 0.18, len, 0.04), 'stone', C.cream, { x, y: y + 1.6, z }); for (let i = 0; i < 3; i++) b.add(cone(0.18, 0.36, 5), 'stone', C.cream, { x, y: y + 1.76, z: z + (i - 1) * len * 0.33 }); }
function vimana(b, r) { b.add(bbox(3.6, 2.6, 3.4, 0.06), 'stone', C.stone); b.add(bbox(1.1, 1.8, 0.2, 0.03), 'plain', '#2a1210', { z: 1.7 }); let y = 2.6; for (let i = 0; i < 3; i++) { const k = 3.8 - i * 0.9; b.add(bbox(k, 0.7, k, 0.05), 'stone', r.pick([C.sand, C.cream, '#d99a5a']), { y }); b.add(bbox(k + 0.3, 0.14, k + 0.3, 0.04), 'plain', C.maroon, { y: y + 0.7 }); y += 0.84; } b.add(ball(0.9, 12, 8), 'stone', C.cream, { y: y + 0.4, sy: 0.8 }); T.kalasam(b, 0, y + 1.0, 0, 0.6); }
function umbrella(b, x, y, z, r) { b.add(cyl(0.04, 0.05, 2.3, 5), 'plain', C.wood, { x, y, z, rz: 0.1 }); b.add(cone(1.35, 0.5, 9), 'cloth', r.pick(['#e8a83a', '#d8763a', '#f0e0c0', '#c8452e']), { x: x - 0.23, y: y + 2.1, z, rz: 0.1, ao: 0.1 }); b.add(bbox(1.5, 0.12, 1.2, 0.03), 'plain', C.wood, { x, y: y + 0.05, z }); }
function fence(b, x, y, z) { for (let i = 0; i < 4; i++) b.add(cyl(0.06, 0.07, 1, 5), 'plain', '#9a7248', { x, y, z: z + (i - 1.5) * 1.5 }); for (const h of [0.4, 0.8]) b.add(bbox(0.06, 0.08, 6, 0.02), 'plain', '#b58a58', { x, y: y + h, z }); }
function pad(b, x, y, z, r, s = 1) { b.add(disc(0.5, 9), 'plain', r.pick(['#4f8f4a', '#3f7d46', '#6aa04e']), { x, y, z, s: s * (0.7 + r() * 0.6), ao: 0 }); if (r() < 0.3) T.lotus(b, x + 0.3 * s, y + 0.06, z, s * (0.6 + r() * 0.35), b.ep.flower === 'whitelotus' ? '#fffaf6' : r.pick([C.pink, '#f7b8d0', '#fff2f5'])); }
function puff(b, x, y, z, r, s) { for (let i = 0; i < 3; i++) b.add(lump(1 + i, 0.16), 'plain', r.pick(['#fff4ea', '#ffe4e6', '#f3dcf2']), { x: x + (i - 1) * s * 0.85, y: y + r() * s * 0.35, z: z + (r() - 0.5) * s, sx: s * (0.7 + r() * 0.4), sy: s * 0.48, sz: s * 0.65, ao: 0.28 }); }
function island(b, x, y, z, r, s) { const was = b.coarse; b.coarse = true; b.at(x, y, z, r() * 6, s, () => { b.add(crag(3, 3), 'plain', '#c4a4b8', { y: -1.0, sx: 2.1, sy: 1.5, sz: 2.1, ao: 0.3 }); b.add(crag(5, 3), 'plain', '#b490a8', { y: -2.1, sx: 1.2, sy: 1.6, sz: 1.2, ao: 0 }); b.add(cyl(2.05, 1.95, 0.25, 12), 'plain', '#a8c86a'); if (r() < 0.55) b.at(0, 0.2, 0, 0, 0.62, () => T.mandapa(b, { w: 3.4, d: 3.4, h: 2.4, nx: 2, plin: 1, steps: false, color: '#f6e4c0', roof: '#f0c060', swag: false })); else F.tree(b, 0, 0.2, 0, r, { kind: b.ep.tree, s: 0.72, far: true }); }); b.coarse = was; }
function reeds(b, x, y, z, r) { for (let i = 0; i < 11; i++) { const px = x + (r() - 0.5) * 1.3, pz = z + (r() - 0.5) * 1.8, h = 0.9 + r() * 0.7; b.add(petal(0.09, 1, 0.12), 'leaf', r.pick(['#8aa24c', '#a0b45c', '#6f9040']), { x: px, y, z: pz, ry: r() * 6, rx: -1.35, s: h, ao: 0.4 }); if (i % 3 === 0) b.add(cyl(0.045, 0.045, 0.24, 5), 'plain', '#7a4a26', { x: px, y: y + h * 0.9, z: pz }); } }
function stack(b, x, y, z, r, n) { for (let i = 0; i < n; i++) { const k = 0.36 * (1 - (i / n) * 0.7); b.add(crag(1 + (i % 7), 2), 'plain', r.pick(['#a4a8ae', '#8f949c', '#b8b2a8']), { x, y: y + 0.08 + i * 0.17, z, sx: k, sy: 0.12, sz: k * 0.9, ry: r() * 6, ao: 0.3 }); } }
function tent(b, x, y, z, r) { const c = r.pick([C.saffron, '#c8322a', '#f0b93a']); b.at(x, y, z, r() * 6, () => { b.add(cyl(1.4, 1.45, 1.4, 8), 'cloth', '#f6e8cc'); b.add(cone(1.9, 1.6, 8), 'cloth', c, { y: 1.35, ao: 0.2 }); T.dhwaja(b, 0, 2.8, 0, 1.5, c); b.add(bbox(0.7, 1.1, 0.1, 0.01), 'plain', '#4a2418', { z: 1.38 }); }); }
/** Layered red sandstone of the Seshachalam hills. */
function cliff(b, x, y, z, r, s, k) { for (let i = 0; i < 4; i++) for (const e of i < 3 ? [-1, 1] : [0]) b.add(crag(1 + ((r() * 7) | 0), b.lite ? 2 : 3), 'plain', ['#a85a3c', '#c4764e', '#9c4f36', '#7a8f48'][i], { x: x + s * i * 0.5 * k, y: y + i * 1.25 * k, z: z + e * 1.3 * k * (1 - i * 0.2) + (r() - 0.5) * k * 0.6, sx: (2.7 - i * 0.42) * k, sy: (i === 3 ? 0.55 : 1.05) * k, sz: (2.3 - i * 0.3) * k, ry: r() * 6, ao: 0.4 }); if (k < 2) for (let i = 0; i < 3; i++) F.bush(b, x + s * 1.4 * k, y + 3.9 * k, z + (i - 1) * 1.1 * k, r, '#6f8f3e'); }
function houseboat(b, x, y, z, ry) { b.at(x, y, z, ry, 1.35, () => { b.add(new THREE.CylinderGeometry(1, 0.6, 0.55, 12, 1, true).scale(0.75, 1, 2.9), 'cloth', '#5a3a24', { y: 0.2, ao: 0.4 }); b.add(bbox(1.2, 0.08, 4, 0.02), 'plain', C.wood, { y: 0.3 }); b.add(new THREE.CylinderGeometry(0.78, 0.78, 3, 10, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), 'cloth', '#c09a5c', { y: 0.75, ao: 0 }); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) b.add(bbox(0.05, 0.4, 0.5, 0.01), 'glow', '#ffb95e', { x: e * 0.77, y: 0.45, z: (i - 1) * 0.9 }); }); }
/** Branch for birds that perch: returns the height of the seat. */
function perch(b, r) { const w = '#7a5f45', arm = (x0, y0, x1, y1, z1, a, e) => { const d = new THREE.Vector3(x1 - x0, y1 - y0, z1), l = d.length(); b.add(cyl(e, a, 1, 7), 'plain', w, { x: x0, y: y0, sy: l, rx: Math.atan2(Math.hypot(d.x, d.z), d.y), ry: Math.atan2(d.x, d.z), ao: 0.2 }); }; arm(0, -0.1, -0.08, 0.75, 0.03, 0.16, 0.115); arm(-0.08, 0.72, -0.02, 1.45, 0, 0.115, 0.085); arm(-0.02, 1.42, 0.45, 1.66, 0, 0.08, 0.055); arm(0.44, 1.655, 1.0, 1.7, 0.04, 0.055, 0.03); arm(-0.02, 1.42, -0.32, 2.0, 0.1, 0.06, 0.035); arm(-0.06, 1.1, -0.42, 1.38, -0.2, 0.05, 0.025); for (const [x, y, z, s] of [[-0.36, 2.06, 0.1, 0.34], [-0.5, 1.42, -0.24, 0.24], [1.06, 1.76, 0.04, 0.2]]) F.sprig(b, x, y, z, s, r, '#6f9a3e'); stones(b, 0.1, 0, 0.1, r, 0.26, '#a09484', 3); return 1.74; }

/* --------------------------------- ground */
const XS = [0, 1.2, 2.3, 3.0, 3.8, 4.8, 6, 7.4, 9, 11, 13.5, 16.5, 20, 25, 31, 40, 52, 70, 98], COLS = [...XS.slice(1).reverse().map((v) => -v), ...XS];
const Z_HILL = 4;
/** One-sided landscapes have their water on the right in every third destination. */
const mirror = (id) => (id % 3 ? 1 : -1);
/** Terrain height: landscape, flattened where something has been built. */
function terrain(kit, m, zones, ep) {
  const own = (k, mm, dx, x, z) => k.height(Math.abs(dx), x, z, dx * mm);
  const near = [ep.id - 1, ep.id + 1].map((id) => DESTINATIONS[id - 1] && { kit: KITS[DESTINATIONS[id - 1].biome], m: mirror(id) }), z0 = -(ep.id - 1) * EP_LEN;
  return (x, z) => {
    const dx = x - pathX(z), lz = z - z0; let h = own(kit, m, dx, x, z);
    // landscapes melt into each other over the last few metres before the border
    const e = lz > 0 ? 0 : 1, w = near[e] ? (e ? smooth(-lz, EP_LEN - 24, EP_LEN - 6.5) : smooth(lz, -11, 6.5)) : 0;
    if (w > 0) { const o = near[e]; let t = (h + own(o.kit, o.m, dx, x, z)) / 2; const wet = kit.water && !o.kit.water ? kit.water.y : o.kit.water && !kit.water ? o.kit.water.y : null; if (wet !== null) t = Math.max(t, wet + 0.35 - pathY(z)); t = Math.min(t, 0.02 + smooth(Math.abs(dx), 2.6, 6) * 9); h += (t - h) * w; }
    const ax = Math.abs(dx); if (ax < 4 && h > 0) h *= smooth(ax, 2.7, 4); // never over the paving
    let y = pathY(z) + h - 0.03 * (1 - smooth(ax, 2.4, 3));
    for (const q of zones) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r + Z_HILL) y += (q.y - y) * (1 - smooth(d, q.r, q.r + Z_HILL)); }
    return y;
  };
}
/** Ground strip that follows the path, coloured per vertex: soil and grass in patches, dust by the path, bare rock on slopes, wet sand by water. */
const tones = (id) => { const kit = KITS[DESTINATIONS[id - 1].biome], r = rng(id * 5 + 3), shift = (hex) => new THREE.Color(hex).offsetHSL((r() - 0.5) * 0.035, (r() - 0.5) * 0.08, (r() - 0.5) * 0.05), A = shift(kit.a), B = shift(kit.b); return { A, B, R: new THREE.Color(kit.rock || kit.b).lerp(A, kit.rock ? 0 : 0.5), D: new THREE.Color(kit.path).lerp(A, 0.35) }; };
function ground(kit, z0, H, ep, tint) {
  const nz = 46, pos = [], nor = [], col = [], idx = [];
  const { A, B, R, D } = tones(ep.id), next = [ep.id - 1, ep.id + 1].map((id) => DESTINATIONS[id - 1] && tones(id)), A1 = new THREE.Color(), B1 = new THREE.Color(), c = new THREE.Color(), n = new THREE.Vector3(), wy = kit.water?.y;
  if (tint) { A.lerp(tint, 0.1); B.lerp(tint, 0.1); }
  for (let j = 0; j <= nz; j++) {
    const lz = 6.5 - (EP_LEN * j) / nz, z = z0 + lz, o = next[lz > -60 ? 0 : 1], bw = o ? 0.5 * (lz > -60 ? smooth(lz, -11, 6.5) : smooth(-lz, EP_LEN - 24, EP_LEN - 6.5)) : 0;
    A1.copy(A); B1.copy(B); if (bw) { A1.lerp(o.A, bw); B1.lerp(o.B, bw); }
    for (const dx of COLS) {
      const x = pathX(z) + dx, y = H(x, z), e = 0.5; pos.push(x, y, lz); n.set(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize(); nor.push(n.x, n.y, n.z);
      const patch = 0.5 + noise(x * 1.7, z * 1.7) * 0.5 + noise(x * 5 + 3, z * 4) * 0.22; c.lerpColors(A1, B1, clamp(patch, 0, 1)); c.lerp(R, smooth(1 - n.y, 0.06, 0.24) * (kit.rock ? 0.85 : 0.4)); c.lerp(D, (1 - smooth(Math.abs(dx), 2.3, 4.3)) * 0.6);
      if (wy !== undefined && !kit.cloud) { const w = smooth(y, wy + 0.75, wy - 0.05); c.multiplyScalar(1 - 0.32 * w); }
      const k = 0.93 + 0.09 * noise(x * 7, z * 5) - (Math.abs(dx) < 2.6 ? 0.1 : 0); col.push(c.r * k, c.g * k, c.b * k);
    }
  }
  const w = COLS.length; for (let j = 0; j < nz; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, d = a + w; idx.push(a, a + 1, d, a + 1, d + 1, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
/** River, lake or sea with its depth, joined with the ponds and waterfalls of the places, as one mesh. */
function waters(ctx, kit, z0, H, m, sheets) {
  const pos = [], aux = [], uv = [], idx = [];
  if (kit.water) { const nz = 58, xs = [...COLS.map((v) => v), -130, 130].sort((p, q) => p - q), w = xs.length; for (let j = 0; j <= nz; j++) { const lz = 6.6 - ((EP_LEN + 0.2) * j) / nz, z = z0 + lz; for (const dx of xs) { const x = pathX(z) + dx; pos.push(x, kit.water.y, lz); aux.push(clamp((kit.water.y - H(clamp(x, pathX(z) - 97, pathX(z) + 97), z)) / 1.5, 0, 1), 0); uv.push(dx * m > 0 ? 1 : 0, 0); } } for (let j = 0; j < nz; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, d = a + w; if (aux[a * 2] + aux[a * 2 + 2] + aux[d * 2] + aux[d * 2 + 2] > 0) idx.push(a, a + 1, d, a + 1, d + 1, d); } } // nothing where the land is higher
  for (const s of sheets) { const o = pos.length / 3; pos.push(...s.pos); aux.push(...s.aux); uv.push(...s.uv); for (const i of s.idx) idx.push(o + i); }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(aux, 2)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
  return createWater(ctx, 1, 1, { geometry: g, color: kit.water?.color || '#1f5a62', color2: kit.water?.color2, z: z0 });
}

const CHAKRA = ['#d8262e', '#f07a1a', '#ffd22e', '#3fae4e', '#3aa0e0', '#3f3fb8', '#9a4ad0'];

/** Build the scenery of one destination. */
export function buildEpisode(ctx, ep, { tint, gate = true, life } = {}) {
  ctx.extendMats?.();
  const kit = KITS[ep.biome], S = STYLES[ep.style], z0 = -(ep.id - 1) * EP_LEN, r = rng(ep.id * 7 + 11), b = new Batch({ leaf: 'foliage' }), q = ctx.q, lampIds = [], spots = [], group = new THREE.Group(), side = ep.id % 2 ? 1 : -1, m = mirror(ep.id);
  const tc = tint ? new THREE.Color(tint) : null, zones = [], out = { fire: [], diya: [], halo: [], steam: [], water: [] };
  Object.assign(b, { ep, S, m, lite: q.name !== 'high' || kit.cloud || (kit.dense || 1) > 1.2, lampAt: (x, y, z, s = 1) => spots.push([x, y, z, s]) });
  ep.side = side;
  const dry = (s) => (kit.bank ? m : s), wetSide = (s) => (kit.bank ? -m : s), base = terrain(kit, m, [], ep);
  /** Reserve level ground beside the path. `wet` things float instead. */
  const site = (lz, s, off, rad, wet) => {
    const z = z0 + lz, x = pathX(z) + s * off, py = pathY(z), y = wet ? kit.water.y : clamp(base(x, z), py - 0.12, py + 0.9), o = { x, z, lz, s, r: rad, y, wet };
    if (!wet) zones.push(o); (site.all ||= []).push(o); return o;
  };
  const WET = { boats: 1, rafts: 1 }, sites = SLOTS.place.map(([lz, e], i) => { const k = ep.places[i], wet = !!WET[k] && !!kit.water, s = wet ? wetSide(e * side) : dry(e * side); return { k, ...site(lz, s, wet ? kit.wetAt || 13.5 : 10.4, 4.9, wet), i }; });
  const herdK = ep.animal, sea = herdK === 'dolphin' || herdK === 'gangesdolphin', herds = SLOTS.animals.map(([lz, e], i) => { const wet = sea && !!kit.water, s = wet ? wetSide(e * side) : kit.bank && i ? dry(e * side) : e * side; if (i && !wet && sites[3].s === s) return null; const big = herdK === 'elephant' || herdK === 'airavata'; return site(lz, s, wet ? (kit.wetAt || 13) - 1 : big ? 7.4 : 6.2, wet ? 3 : big ? 3 : 2.8, wet); });
  const flocks = SLOTS.birds.map(([lz, e]) => { let s = e * side; const at = BIRDS[ep.bird][1]; if (kit.bank && at !== 'perch') s = dry(s); return at === 'perch' ? { lz, s, off: 3.7, at } : { ...site(lz, s, at === 'water' ? 6 : 5.3, at === 'water' ? 2.2 : 1.9), at }; });
  const LM = SLOTS.landmark, land = site(LM[0], kit.bank ? dry(LM[1] * side) : LM[1] * side, LM[2], 6.4), dars = { lz: -4.15 * STEP, s: side };
  const H = terrain(kit, m, zones, ep), tc3 = (l) => { const z = z0 + l; return [pathX(z), pathY(z), z]; };

  const low = q.name === 'low'; b.coarse = low; b.mid = q.name !== 'high'; // simplest phones: plain blocks, and one group of animals and birds instead of two
  b.add(ground(kit, z0, H, ep, tc), 'ground', '#ffffff', { ao: 0 });
  // paved path: slabs across, plus kerb stones
  const pc = new THREE.Color(kit.path), rows = 100;
  for (let i = 0; i < rows; i++) {
    const lz = 6 - (i * EP_LEN) / rows, z = z0 + lz, x = pathX(z), y = pathY(z), ry = Math.atan2(pathX(z - 1) - pathX(z + 1), -2) + Math.PI, off = (i % 2) * 0.35;
    b.at(x, y, lz, ry, () => { for (let k = 0; k < 3; k++) b.add(setIn(1.34, 0.12, 1.24, 0.035, true), 'stone', c0.copy(pc).multiplyScalar(0.86 + r() * 0.2), { x: (k - 1) * 1.38 + (k === 1 ? 0 : (off - 0.17) * 0.4), y: -0.045, ao: 0 }); if (i % 2 === 0) for (const s of [-1, 1]) b.add(setIn(0.34, 0.3, 2.3, 0.05), 'stone', c0.copy(pc).multiplyScalar(0.68), { x: s * 2.28, y: -0.06, ao: 0.4 }); });
  }

  // loose scenery in three lanes, kept clear of everything that was given a place
  const beds = SLOTS.beds.map((lz, i) => ({ lz, s: kit.bank && ep.biome === 'ghat' ? m : (i % 2 ? 1 : -1) * side })).filter((v) => !(v.s === dars.s && Math.abs(v.lz - dars.lz) < 5));
  const D = q.density * (kit.dense || 1), yAt = (z) => (x) => H(x, z);
  const taken = (x, z, s, lz, pad) => site.all.some((o) => o.s === s && Math.hypot(x - o.x, z - o.z) < o.r + pad) || (s === dars.s && Math.abs(lz - dars.lz) < 6.5 && Math.abs(x - pathX(z)) < 13);
  const lane = (fn, n, lo, hi, pad) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const lz = 3 - ((i + 0.2 + r() * 0.6) / n) * (EP_LEN - 8), z = z0 + lz, x = pathX(z) + s * r.range(lo, hi); if (lo < 19 && gate && lz < -113 && lz > -127) continue; if (taken(x, z, s, lz, pad)) continue; if (lo < 5 && ep.biome !== 'ghat' && beds.some((v) => v.s === s && Math.abs(v.lz - lz) < 2.2)) continue; if (lo < 5 && flocks.some((v) => v.at === 'perch' && v.s === s && Math.abs(v.lz - lz) < 2.4)) continue; if (lo > 5 && lo < 19 && SLOTS.trees.some(([tz, e]) => e * side === s && Math.abs(tz - lz) < 3.4)) continue; withZ(b, z0, () => fn.call(kit, b, r, s, x, z, yAt(z))); } };
  lane(kit.near, Math.round(24 * Math.min(1.2, D)), 3.5, 4.4, 0.4); b.coarse = b.lite; lane(kit.mid, Math.round(12 * D), 7.4, 11.5, 2.2); b.coarse = true; lane(kit.far, Math.round(8 * D), 20, 34, 5); b.coarse = low;

  if (!kit.cloud) { const A = new THREE.Color(kit.a), B = new THREE.Color(kit.b), G = new THREE.Color(kit.snow ? '#9aa888' : '#8fae52'), n = Math.round((low ? 60 : 190) * (kit.snow || ep.biome === 'samudra' || ep.biome === 'maru' ? 0.35 : ep.biome === 'ghat' ? 0.2 : 1) * Math.max(0.7, q.density)), cc = new THREE.Color(); for (let i = 0; i < n; i++) { const s = r() < 0.5 ? -1 : 1, lz = 4 - r() * (EP_LEN - 2), z = z0 + lz, d = 2.75 + Math.pow(r(), 1.7) * 13, x = pathX(z) + s * d; if ((d > 3.4 && taken(x, z, s, lz, 0.3)) || (ep.biome === 'ghat' && d < 9)) continue; const y = H(x, z); if (kit.water && y < kit.water.y + 0.25) continue; const h = (d < 3.4 ? 0.2 : 0.3) + r() * 0.32; withZ(b, z0, () => F.tuft(b, x, y, z, r, cc.copy(r() < 0.5 ? A : B).lerp(G, 0.4 + r() * 0.3).multiplyScalar(1.05 + r() * 0.3), h, h * (1.5 + r()), ep.biome === 'vana' && r() < 0.25)); } }

  // the destination's own tree in the best seats, and beds of its flower along the kerb
  for (const [lz, e, off] of SLOTS.trees) { const s = kit.bank ? dry(e * side) : e * side, z = z0 + lz, x = pathX(z) + s * off, big = ep.tree === 'banyan' || ep.tree === 'coconut'; if (taken(x, z, s, lz, 1.6)) continue; const isle = kit.cloud || (kit.water && base(x, z) < kit.water.y + 0.2); if (isle) b.add(lump(2, 0.2), 'plain', kit.cloud ? '#ffe8ea' : '#7f9f50', { x, y: pathY(z) - 1.35, z: lz, sx: 3, sy: 1.25, sz: 2.8, ao: 0.3 }); F.tree(b, x, isle ? pathY(z) - 0.25 : H(x, z) - 0.08, lz, r, { kind: ep.tree, s: (big ? 1.15 : 1.4) + r() * 0.2, snow: kit.snow && ep.tree === 'juniper', far: low }); }
  for (const [i, { lz, s }] of beds.entries()) { const z = z0 + lz, x = pathX(z) + s * 3.55; if (site.all.some((o) => o.s === s && Math.hypot(x - o.x, z - o.z) < o.r - 0.6)) continue; F.flowers(b, ep.flower, x, Math.max(H(x, z), pathY(z) - 0.3), lz, r, 0.92 + r() * 0.2); if (q.name === 'high' && i % 2 && !kit.cloud && !['lotus', 'whitelotus', 'tulasi'].includes(ep.flower)) F.flowers(b, ep.flower, x + s * 0.5, Math.max(H(x + s * 0.5, z - 1.4), pathY(z) - 0.4), lz - 1.45, r, 0.72); }

  // places, landmark, animals and birds
  for (const o of sites) { out.wy = o.wet ? 0.02 : undefined; b.at(o.x, o.y, o.lz, -o.s * 0.86, 1, () => PLACES[o.k](b, r, { S, ep, out, q: q.name })); }
  b.at(land.x, land.y, land.lz, land.s > 0 ? -0.75 : 0.75, 1, () => LANDMARKS[ep.landmark](b, r, { S, ep, out, q: q.name }));
  const small = { squirrel: 1.7, monkey: 1.35, turtle: 1.15, serpent: 1.2, elephant: 0.82, airavata: 0.95 };
  // living things: the menagerie moves and draws them, here they only get a home
  const own = life ? null : createMenagerie(ctx), zoo = life || own, folk = []; if (own) group.add(own.group);
  const H2 = (x, z) => H(x, z), clear = (pad) => (x, z) => Math.abs(x - pathX(z)) > 3.1 + pad && (!kit.water || base(x, z) > kit.water.y + 0.1 || zones.some((o) => Math.hypot(x - o.x, z - o.z) < o.r));
  for (const o of low ? herds.slice(0, 1) : herds) {
    if (o && herdK === 'swan') { const wy = o.y + 0.1; b.at(o.x, o.y, o.lz, 0, () => { pool(b, out, 0.1, 2.1, 1.8); for (let i = 0; i < 15; i++) b.add(crag(1 + (i % 5), 1), 'stone', kit.cloud ? '#f0dce4' : '#a89c8c', { x: Math.cos(i * 0.419) * 2.15, y: 0, z: Math.sin(i * 0.419) * 1.85, sx: 0.3 + (i % 3) * 0.05, sy: 0.2 + (i % 2) * 0.06, sz: 0.28, ry: i }); }); folk.push(zoo.add([0, 1].map((i) => zoo.bird({ kind: 'swan', home: 'water', H: H2, x: o.x + (i - 0.5) * 0.95, y: wy, z: o.z + i * 0.4, ry: i * 2, s: BIRDS.swan[5], area: { x: o.x, z: o.z, rx: 1.2, rz: 0.9 }, ok: (x, z) => Math.hypot((x - o.x) / 1.5, (z - o.z) / 1.2) < 1 }, r)))); continue; }
    if (!o) continue; const k = herdK, n = Math.max(1, ANIMALS[k][0] - (low ? 1 : 0)), big = k === 'elephant' || k === 'airavata', list = [];
    if (sea) { if (o.wet) for (let i = 0; i < 2; i++) list.push(zoo.leaper({ key: k, x: o.x + o.s * i * 2.2, y: kit.water.y, z: o.z - i * 3, ry: i * 0.4, s: 1.15 }, r)); folk.push(zoo.add(list)); continue; }
    for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), d = n > 1 ? o.r * 0.62 : 0, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, sit = k === 'monkey' && i % 2; list.push(zoo.beast({ key: sit ? 'monkey/sit' : k, x, z, ry: -o.s * (0.75 + r() * 0.9), s: (small[k] || 1) * (n > 2 && i === n - 1 && !sit ? 0.74 : 0.95 + r() * 0.1), area: { x: o.x, z: o.z, rx: o.r * (big ? 0.6 : 0.92), rz: o.r * (big ? 0.9 : 1.15) }, H: H2, ok: clear(big ? 1.6 : 0.8) }, r)); }
    folk.push(zoo.add(list));
  }
  if (herdK === 'turtle') b.add(disc(2.3, 20), 'plain', '#dcb87c', { x: herds[0].x, y: herds[0].y + 0.02, z: herds[0].lz, ao: 0 });
  flocks.forEach((o, k) => {
    if (low && k) return; const n = BIRDS[ep.bird][0], z = z0 + o.lz, size = BIRDS[ep.bird][5], list = [], base0 = { kind: ep.bird, home: o.at, H: H2 };
    if (o.at === 'perch') { const x = pathX(z) + o.s * o.off, ry = o.s > 0 ? Math.PI : 0; b.at(x, Math.max(H(x, z), pathY(z) - 0.3), o.lz, ry, () => { const y = perch(b, r); for (let i = 0; i < Math.min(2, n); i++) { const p = b.point(i ? 0.12 : 0.62, i ? y + 0.06 : y - 0.02, i ? 0.02 : 0); list.push(zoo.bird({ ...base0, x: p.x, y: p.y, z: p.z + z0, ry: ry + (i ? 0.3 : o.s > 0 ? -0.5 : 0.5), s: size, first: !i }, r)); } }); }
    else if (o.at === 'water') { const y = o.y + 0.1; b.at(o.x, o.y, o.lz, 0, () => { pool(b, out, 0.1, 2.1, 1.8); for (let i = 0; i < 15; i++) b.add(crag(1 + (i % 5), 1), 'stone', kit.cloud ? '#f0dce4' : '#a89c8c', { x: Math.cos(i * 0.419) * 2.15, y: 0, z: Math.sin(i * 0.419) * 1.85, sx: 0.3 + (i % 3) * 0.05, sy: 0.2 + (i % 2) * 0.06, sz: 0.28, ry: i }); if (k) T.lotus(b, -1.3, 0.16, 0.9, 0.6); }); for (let i = 0; i < n; i++) list.push(zoo.bird({ ...base0, x: o.x + (i - (n - 1) / 2) * 0.95, y: y + 0.01, z: o.z + (i % 2) * 0.7 - 0.3, ry: -o.s * (0.7 + i * 0.5), s: size * 0.86, first: !i, area: { x: o.x, z: o.z, rx: 1.25, rz: 0.95 }, ok: () => true }, r)); }
    else for (let i = 0; i < n; i++) { const a = i * 2.1 + r(), d = n > 1 ? 0.5 + 0.9 * Math.sqrt(i / n) : 0, x = o.x + Math.cos(a) * d; list.push(zoo.bird({ ...base0, x, z: o.z + Math.sin(a) * d, ry: -o.s * (0.3 + r() * 0.6), s: size * (0.96 + r() * 0.08), first: !i && !k, area: i ? { x: o.x, z: o.z, rx: 1.9, rz: 2.6 } : { x: pathX(z), z: o.z, rx: 7, rz: 5 }, ok: clear(0.35) }, r)); }
    folk.push(zoo.add(list));
  });
  const above = zoo.sky(ep.bird, { x: pathX(z0 - 62), y: pathY(z0 - 62), z: z0 - 62 }, r); if (above) folk.push(zoo.add([above]));
  if (out.live) folk.push(zoo.add(out.live.map((o) => (BIRDS[o.key] ? zoo.bird({ ...o, kind: o.key, home: 'ground', stay: true, z: o.z + z0, area: { x: o.x, z: o.z + z0, rx: 0, rz: 0 }, H: () => o.y, ok: () => true }, r) : zoo.beast({ ...o, z: o.z + z0, calm: true, area: { x: o.x, z: o.z + z0, rx: 0, rz: 0 }, H: () => o.y, ok: () => false }, r)))));
  if (ep.name === 'Chakra Kshetra') CHAKRA.forEach((c, i) => { const [x, y, z] = tc3(-1.5 - i * STEP); b.at(x, y - 0.05, z - z0, Math.atan2(pathX(z - 1) - pathX(z + 1), -2) + Math.PI, () => { b.add(torus(1, 0.024, 7, 30, Math.PI), 'glow', c, { sx: 3.9, sy: 6, sz: 4.4 }); for (let k = 0; k < 9; k++) { const a = ((k + 0.5) / 9) * Math.PI; b.add(petal(0.62, 0.8, 0.1), 'flower', c, { x: Math.cos(a) * 3.95, y: Math.sin(a) * 6.05, rz: a - Math.PI / 2, rx: -Math.PI / 2, order: 'ZYX' }); } for (const e of [-1, 1]) T.lotus(b, e * 3.9, 0.1, 0, 1.3, c); }); });

  // darshan shrine at the fifth level
  const sz = dars.lz, swz = z0 + sz, sx = pathX(swz) + side * 6.6, sy = pathY(swz);
  b.add(cyl(3.6, 3.9, 1.4, 12), 'stone', c0.set(S.stone).multiplyScalar(0.8), { x: sx, y: sy - 1.38, z: sz });
  let slot; b.at(sx, sy, sz, -side * 0.62, () => { const mm = T.mandapa(b, { w: 3.6, d: 3.2, h: 3.4, nx: 2, plin: 2, color: S.stone, trim: S.trim, roof: tc ? '#' + tc.clone().lerp(new THREE.Color(C.cream), 0.35).getHexString() : S.roof }); T.prabhavali(b, 2.35, 2.95, 0.42); b.add(bbox(2.9, 3.2, 0.16, 0.03), 'plain', '#4a1420', { y: 0.5, z: -0.2 }); slot = { p: b.point(0, mm.floor + 0.03, 0.36), ry: -side * 0.62, top: b.point(0, mm.top + 0.4, 1.6) }; for (const e of [-1, 1]) out.diya.push(...T.samai(b, e * 1.35, mm.floor, 1.2, 0.72)); });
  // gate at the tenth level
  const gz = -GATE, gwz = z0 + gz, ga = Math.atan2(pathX(gwz - 1) - pathX(gwz + 1), -2) + Math.PI, gl = [];
  let sign = null; if (gate) b.at(pathX(gwz), pathY(gwz) - 0.1, gz, ga, () => { if (kit.cloud || kit.water) for (const e of [-1, 1]) b.add(cyl(2.6, 3, 4, 12), 'stone', c0.set(S.stone).multiplyScalar(0.8), { x: e * 4.1, y: -3.95 }); const g = gateway(b, S, { q: q.name, body: ep.style === 'deva' ? '#f6dfb4' : ep.style === 'shakta' ? '#a84a34' : undefined, lamps: gl, cloth: tc }); sign = { p: b.point(0, g.y, g.z), ry: ga }; });

  // lamps
  lampIds.push(...ctx.lamps.cluster(out.diya.map((p) => ({ x: p.x, y: p.y, z: p.z + z0 })), 1, 5)); gl.forEach((p) => lampIds.push(ctx.lamps.add({ x: p.x, y: p.y, z: p.z + z0 }, { size: 0.7, color: 0xffb347, kind: 'bulb', gain: 0.9 })));
  spots.forEach(([x, y, z, s]) => lampIds.push(...ctx.lamps.diya({ x, y, z }, 1.2 * s)));
  out.halo.forEach((p) => lampIds.push(ctx.lamps.add({ x: p.x, y: p.y, z: p.z + z0 }, { size: 7, color: 0xffd98a, gain: 0.5 })));
  out.steam.forEach((p) => lampIds.push(ctx.lamps.add({ x: p.x, y: p.y, z: p.z + z0 }, { size: 2.6, color: 0xdfe8ee, gain: 0.16 })));
  out.fire.forEach((p) => { for (let i = 0; i < 5; i++) lampIds.push(ctx.lamps.add({ x: p.x + (r() - 0.5) * 0.7, y: p.y + 0.35 + r() * 0.3, z: p.z + z0 + (r() - 0.5) * 0.7 }, { size: 1.5, kind: 'flame', color: 0xff7a1c, gain: 1.4 })); lampIds.push(ctx.lamps.add({ x: p.x, y: p.y + 0.5, z: p.z + z0 }, { size: 7, color: 0xff8a30, gain: 0.8 })); });
  kit.extra?.(ctx, b, r, z0, lampIds);

  zoo.space.add(ep.id, b.groups, z0, H);
  const mesh = b.build(ctx.mats, { slices: low ? 3 : 4 }); mesh.position.z = z0; group.add(mesh);
  const sea1 = waters(ctx, kit, z0, H, m, out.water); if (sea1) group.add(sea1);
  let last = 0; const update = (t) => { if (own) { own.update(Math.min(0.1, Math.max(0, t - last)), t, ctx.camera); last = t; } }; update(0);
  if (sign) sign.p.z += z0;
  return { group, kit, ep, update, sign, slot: { p: slot.p.setZ(slot.p.z + z0), ry: slot.ry, top: slot.top.setZ(slot.top.z + z0) }, H, dispose() { ctx.lamps.remove(lampIds); folk.forEach((h) => zoo.remove(h)); zoo.space.remove(ep.id); own?.dispose(); group.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.name === 'water') o.material.dispose(); if (o.name === 'darshan') o.material.dispose(); }); group.removeFromParent(); } };
}
const c0 = new THREE.Color();
// Prop functions think in world z; shift the batch so their vertices land in chunk-local space.
function withZ(b, z0, fn) { b.stack.push(new THREE.Matrix4().makeTranslation(0, 0, -z0).premultiply(b.top)); fn(); b.stack.pop(); }
export { KITS };
