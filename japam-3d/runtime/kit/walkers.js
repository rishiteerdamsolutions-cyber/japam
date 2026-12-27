// The people who walk the path, and what they do on the way. Nobody marches: friends talk in turn and look at each other, a mother bends her head to her child,
// people look round at animals, birds and temples and show them to one another, nod to those who come the other way, put a shawl right, glance down at the paving, stop and talk.
import * as THREE from './three.js';
import { ACT } from './people.js';

const { damp, clamp } = THREE.MathUtils, FEM = new Set(['woman', 'lady', 'girl']);
/** who walks with whom. way: which direction. v: metres a second. old: stoops, white hair, a stick. child: size of the child's body (0.76 is eight or nine years old, 0.62 about five). */
const GROUPS = [
  { a: ['woman', '#c2185b', '#1f8a5b'], b: ['woman', '#1f8a5b', '#c21858'], way: -1, v: 1.04 }, // two friends
  { a: ['gent', '#2a7a8c'], way: 1, v: 0.74, old: 1 }, // an old man with his stick
  { a: ['lady', '#e0872a', '#8c2f5a'], b: ['girl', '#d8286a', '#e8b93a'], way: -1, v: 0.82, child: 0.62 }, // a grandmother and a small girl, hand in hand
  { a: ['man', '#e98a1f', '#b3202c'], way: 1, v: 1.24 },
  { a: ['man', '#7a2fa0', '#e8b93a'], b: ['gent', '#d8862a'], way: -1, v: 1.1 }, // two men in talk
  { a: ['woman', '#7a2fa0', '#e8a92a'], b: ['boy', '#2a8a6a', '#d8452a'], way: -1, v: 0.92, child: 0.76 }, // a mother and her son
  { a: ['lady', '#2a62b8', '#e0872a'], way: 1, v: 0.94 },
  { a: ['man', '#1f8a5b', '#e98a1f'], b: ['woman', '#d8452a', '#2a62b8'], way: -1, v: 1.02 }, // husband and wife
];
const TAKE = { low: [0, 1, 2, 3], medium: [0, 1, 2, 3, 4, 6], high: [0, 1, 2, 3, 4, 5, 6, 7] };
/** A look (see iAnim.w in people.js) with hair all white. */
const white = (base) => { for (let i = 0; i < 999; i++) { const f = i / 1000; if (((base + f) * 3.7) % 1 > 0.985) return base + f; } return base; };

export function createWalkers(ctx, quality) {
  const set = TAKE[quality].map((i) => GROUPS[i]), one = (o) => (o.look = { yaw: 0, pitch: 0, act: 0, on: 0, side: 1, want: 0, wantOn: 0, eye: null, till: 0, nod: 9, seen: null });
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, targets = [];
  /** Turn the head of p to a point, as far as a neck goes. */
  function face(p, m, x, y, z) {
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); let a = Math.atan2(dx, dz) - p.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > 1.45) return false;
    m.toYaw = clamp(a, -1.12, 1.12); m.toPitch = clamp(-Math.atan2(y - (p.y + 1.52 * p.s), d), -0.42, 0.38); return true;
  }
  const eyes = (p) => p.y + 1.5 * p.s;
  /** Something worth a look near p: an animal, a bird, a temple. */
  function sight(p, chunks) {
    let best = null, top = 0; for (const ch of chunks.values()) { if (ch.slot && Math.abs(ch.slot.p.z - p.z) < 16) targets.push([ch.slot.p.x, ch.slot.p.y + 1.6, ch.slot.p.z, null]); for (const o of ch.beings || []) if (Math.abs(o.z - p.z) < 11) targets.push([o.x, o.y + 0.5 * o.s, o.z, o]); }
    for (const t of targets) { const dx = t[0] - p.x, dz = t[2] - p.z, d = Math.hypot(dx, dz); let a = Math.atan2(dx, dz) - p.ry; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (a > 1.1 || d < 1.5 || d > 15) continue; const w = (1.6 - a) * (t[3] ? 1.2 : 1) * (0.4 + r()) / (4 + d); if (w > top) { top = w; best = t; } } targets.length = 0; return best;
  }
  return {
    count: (k) => set.reduce((n, g) => n + (g.a[0] === k) + (g.b?.[0] === k), 0),
    gather(crowd, span) {
      return set.map((g, i) => {
        const side = g.way > 0 ? 1 : -1, p = crowd.add(g.a[0], { mode: 'walk', a: g.a[1], b: g.a[2] }), f = { p, at: i * (span / set.length) + (i % 3) * 0.23, lane: side * (g.b ? (g.child ? 0.8 : 0.86) : 0.6 + ((i * 5) % 4) * 0.03), dx: 0, v: (g.v / 13) * -side, go: 1, want: 1, turn: 0, next: 9 + ((i * 11) % 17), seed: i, child: !!g.child, hold: g.child ? 1 : 0, side2: 0 };
        f.x = f.lane; if (g.old) { p.elder = true; p.look = white(1); p.s *= 0.95; p.girth *= 0.95; } if (g.a[0] === 'lady') { p.look = white(0); } p.mind = one({});
        if (g.b) { f.kid = crowd.add(g.b[0], { mode: g.child ? 'lead' : 'walk', a: g.b[1], b: g.b[2] }); if (g.child) { f.kid.s = g.child; f.kid.girth = 1.02; } f.kid.mind = one({}); } return f;
      });
    },
    /** Decides for everybody where to look and what to do with the hands. Called after they have been moved, before they are drawn. */
    mind(folk, dt, now, { chunks, wet = 0 }) {
      for (const f of folk) {
        const p = f.p, m = p.mind, k = f.kid, n = k?.mind, still = f.go < 0.2 && !f.want; if (p.hidden) continue;
        // those who come the other way are greeted with a look and a nod
        for (const g of folk) if (g !== f && g.v * f.v < 0 && !g.p.hidden) { const d = (g.p.z - p.z) * -Math.sign(f.v); if (d > 0.7 && d < 3.6 && m.met !== g) { m.met = g; if (r() < 0.75 && !f.pray) { m.plan = 'greet'; m.who = g.p; m.till = now + 1.9; m.nod = 0; if (n && r() < 0.6) { n.plan = 'greet'; n.who = g.p; n.till = now + 1.7; n.nod = -0.3; } } } else if (d < -2 && m.met === g) m.met = null; }
        if (now > m.till) { // what next?
          const e = r(); m.thing = null; m.act2 = 0; m.till = now + 2.5 + r() * 3.5;
          if (k && !f.child) { // two who talk: they take turns, now and then one shows something to the other, or both are quiet for a while
            const say = f.face ? 1 : 0.68; if (e < say) { const first = m.last !== 'p'; m.last = first ? 'p' : 'k'; m.plan = first ? 'speak' : 'listen'; n.plan = first ? 'listen' : 'speak'; n.till = m.till; }
            else if (e < 0.88) { const t = sight(p, chunks); if (t) { m.plan = 'show'; n.plan = 'see'; m.thing = n.thing = t; m.till = n.till = now + 3.4; } else { m.plan = n.plan = 'ahead'; } } else { m.plan = e < 0.95 ? 'drape' : 'ahead'; n.plan = 'ahead'; n.till = m.till; }
          } else if (k) { // with a child
            const t = e > 0.45 && sight(p, chunks); if (t) { m.plan = 'see'; n.plan = 'see'; m.thing = n.thing = t; } else if (e < 0.3) { m.plan = 'listen'; n.plan = 'speak'; } else { m.plan = 'down'; n.plan = 'see'; n.thing = sight(k, chunks); } n.till = m.till;
          } else { const t = e < 0.5 && sight(p, chunks); m.plan = t ? 'see' : e < 0.7 ? 'ahead' : e < 0.82 ? 'path' : e < 0.92 ? 'drape' : 'brow'; m.thing = t || null; if (m.plan === 'brow' && FEM.has(p.kind)) m.plan = 'drape'; if (m.plan === 'drape' || m.plan === 'brow') m.till = now + 2.6; }
        }
        for (const [a, c, o] of k ? [[p, m, k], [k, n, p]] : [[p, m, null]]) {
          c.toYaw = 0; c.toPitch = 0; let act = ACT.none, on = 0, hand = 1; const free = o ? ((Math.cos(a.ry) * (o.x - a.x) - Math.sin(a.ry) * (o.z - a.z)) > 0 ? -1 : 1) : 1; // the hand on the far side from the other
          // in the rain one of the two carries the umbrella, on the side of the friend, or in the hand that does not hold the child
          if (a === p) { const up = wet > 0.12 && a.im, l = o ? Math.sign(Math.cos(a.ry) * (o.x - a.x) - Math.sin(a.ry) * (o.z - a.z)) || 1 : 0; if (!f.grip || c.lift < 0.02) f.grip = a.elder ? 1 : f.child ? -l : o ? l : f.seed % 2 ? -1 : 1; c.lift = damp(c.lift || 0, up ? 1 : 0, 2.6, dt); if (!up && c.lift < 0.01) c.lift = 0; }
          if (c.lift && !a.elder) { // the other hand hangs or holds the child; before a temple the head is bowed
            if (c.act !== ACT.umbrella) { c.on = damp(c.on, 0, 7, dt); if (Math.abs(c.on) < 0.03 || c.lift > 0.95) { c.act = ACT.umbrella; c.side = f.grip; c.on = 0; } } else { c.side = f.grip; c.on = c.side * damp(Math.abs(c.on), wet > 0.12 ? 1 : 0, 5, dt); if (wet > 0.12 && Math.abs(c.on) > 0.995) c.on = c.side; }
            if (f.pray && still) { c.toYaw = 0; c.toPitch = 0.34; } else { if (c.plan === 'listen' || c.plan === 'down' || c.plan === 'speak') face(a, c, o.x, eyes(o), o.z); else if (c.thing && c.plan === 'see') { const t = c.thing, b = t[3]; if (!face(a, c, b ? b.x : t[0], b ? b.y + 0.5 * b.s : t[1], b ? b.z : t[2])) c.thing = null; } }
            c.vy = damp(c.vy || 0, clamp((c.toYaw - c.yaw) * 3.6, -2.6, 2.6), 9, dt); c.yaw += c.vy * dt; c.tilt = damp(c.tilt || 0, c.toPitch, 4, dt); c.pitch = c.tilt; continue;
          }
          if (f.pray && still) { c.on = damp(c.on, 0, 6, dt); if (Math.abs(c.on) < 0.02) c.act = 0; c.yaw = damp(c.yaw, 0, 4, dt); c.pitch = damp(c.pitch, 0, 4, dt); continue; }
          const beat = Math.sin(now * 0.9 + a.phase * 40); let nod = 0;
          if (c.plan === 'greet' && c.who && !face(a, c, c.who.x, eyes(c.who), c.who.z)) c.plan = 'ahead';
          if (c.plan === 'greet') { c.nod += dt; const u = c.nod - 0.55; if (u > 0 && u < 0.7) nod = 0.24 * Math.sin((Math.PI * u) / 0.7); }
          else if (c.plan === 'speak' && o) { if (beat > -0.45 || f.face) face(a, c, o.x, eyes(o), o.z); act = ACT.talk; on = 1; hand = free; nod = 0.03 * Math.sin(now * 5.1 + a.phase * 9); if (f.child) on = 0.6; }
          else if (c.plan === 'listen' && o) { if (beat > -0.7 || f.face) face(a, c, o.x, eyes(o), o.z); const u = (now * 0.42 + a.phase * 3) % 1; if (u < 0.22) nod = 0.13 * Math.abs(Math.sin((Math.PI * 2 * u) / 0.22)); }
          else if (c.plan === 'down' && o) face(a, c, o.x, eyes(o), o.z);
          else if ((c.plan === 'see' || c.plan === 'show') && c.thing) { const t = c.thing, b = t[3]; if (!face(a, c, b ? b.x : t[0], b ? b.y + 0.5 * b.s : t[1], b ? b.z : t[2])) { c.thing = null; c.toYaw = 0; } else if (c.plan === 'show') { act = ACT.point; on = 1; hand = c.toYaw > 0 ? 1 : -1; } }
          else if (c.plan === 'path') { c.toPitch = 0.3; } else if (c.plan === 'drape') { act = ACT.drape; on = 1; hand = -1; c.toPitch = 0.14; } else if (c.plan === 'brow') { act = ACT.brow; on = 1; hand = -1; c.toPitch = 0.05; }
          else { c.toYaw = 0.12 * Math.sin(now * 0.37 + a.phase * 20); c.toPitch = 0.03; }
          if (a.elder) { act = ACT.stick; on = 1; hand = -1; c.act = act = c.lift ? 7.6 + 0.9 * c.lift : act; c.side = -1; } else if (!act && !o && (a.kind === 'gent' || a.kind === 'man') && Math.sin(now * 0.07 + a.phase * 9) > 0.1) { act = ACT.behind; on = 1; hand = 1; } // an unhurried man walks with his hands behind his back
         
          if (act !== c.act || hand !== c.side) { on = 0; if (Math.abs(c.on) < 0.03) { c.act = act; c.side = hand; } } c.on = c.side * damp(Math.abs(c.on), a.elder ? 1 : on, act === ACT.point ? 5 : 4, dt);
          const q = Math.abs(c.toYaw - c.yaw) > 0.5 ? 3.6 : 4.6; c.vy = damp(c.vy || 0, clamp((c.toYaw - c.yaw) * q, -2.6, 2.6), 9, dt); c.yaw += c.vy * dt; c.tilt = damp(c.tilt || 0, c.toPitch, 4, dt); c.pitch = c.tilt + nod;
        }
      }
    },
  };
}
