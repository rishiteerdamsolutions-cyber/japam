// People who are at home along the road: somebody offers flowers before the shrine, somebody rings its bell, two talk by the way, a few sit together under the trees.
// Each destination has its places (see buildEpisode, `meets`); the same few people play them wherever the traveller is.
import * as THREE from './three.js';
import { Batch, cyl, ball, bbox } from './batch.js';
import * as T from './temple.js';
import { ACT } from './people.js';

/** Who takes part in what. at: place in the circle, or before the shrine. */
const CAST = [['woman', 'offer'], ['man', 'pray'], ['gent', 'bell'], ['woman', 'talk', 0], ['man', 'talk', 1], ['lady', 'sit', 0], ['gent', 'sit', 1], ['woman', 'sit', 2], ['man', 'sit', 3]];
export const CAST_SIZE = { man: 2, woman: 3, lady: 1, gent: 2 }, SETS = 2;
export const BELL_AT = 2.55;

export function createGatherings(ctx, crowd) {
  const sets = Array.from({ length: SETS }, (_, k) => ({ id: 0, k, folk: CAST.map(([kind, act, n]) => ({ act, n: n ?? 0, p: crowd.add(kind, { hidden: true, mode: act === 'sit' ? 'seated' : 'walk', mind: act === 'pray' || act === 'talk' ? { yaw: 0, pitch: 0, act: 0, on: 0 } : undefined }), off: 0, a: 0, mode: null })) }));
  const bb = new Batch(); bb.add(cyl(0.012, 0.012, 0.3, 5), 'gold', T.C.brass, { y: -0.3 }); T.bell(bb, 0, 0.22, 0, 1); bb.add(cyl(0.011, 0.011, 0.36, 5), 'cloth', '#c8322a', { y: -1.12 }); bb.add(cyl(0.022, 0.03, 0.09, 8), 'cloth', '#e8b93a', { y: -1.16 });
  const bells = bb.build(ctx.mats, { shadow: false }).children.map((m) => { const im = new THREE.InstancedMesh(m.geometry, m.material, SETS); im.frustumCulled = false; im.count = 0; im.name = 'bells'; ctx.scene.add(im); return im; });
  const m4 = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), damp = THREE.MathUtils.damp;
  /** Fade from one gesture to another through hands at rest. */
  function gesture(f, want, dt, strength = 1) { if (f.mode !== want) { f.a = damp(f.a, 0, 5, dt); if (f.a < 0.02 || !f.mode) { f.mode = want; f.a = 0; } } else f.a = damp(f.a, want === 'walk' ? 0 : strength, 3.4, dt); f.p.mode = f.mode; f.p.blend = f.a; }
  function place(set, ch) {
    set.id = ch ? ch.ep.id : 0; set.ch = ch; const M = ch?.meets || [];
    for (const [i, f] of set.folk.entries()) {
      const m = M.find((o) => o.act === f.act && (o.n ?? 0) === f.n); f.on = !!m; f.p.hidden = !m; f.off = ((set.id * 7.3 + i * 3.7) % 11); f.mode = null; f.a = 0; f.was = -1; f.mate = null; if (f.p.mind) Object.assign(f.p.mind, { yaw: 0, pitch: 0, act: 0, on: 0 });
      if (m) { Object.assign(f.p, { x: m.x, y: m.y, z: m.z, ry: m.ry, blend: 0 }); f.ry = m.ry; f.p.gx = undefined; crowd.dress(f.p, ch.ep.style, set.id * 3 + i * 5); } crowd.put(f.p);
    }
    set.bell = M.find((o) => o.act === 'rope') || null; set.swing = 0;
  }
  /** In a land of rain one holds an umbrella over two: before the shrine the man over the woman who offers flowers, by the road one of the two who talk. */
  function shield(s, f, t) { const p = f.p, o = s.folk.find((g) => g.on && (f.act === 'pray' ? g.act === 'offer' : g.act === 'talk' && g.n === 1))?.p; p.mode = 'walk'; p.blend = 0; if (!o) return; const x = Math.cos(p.ry) * (o.x - p.x) - Math.sin(p.ry) * (o.z - p.z), sd = f.act === 'pray' ? Math.sign(x) || 1 : 1; Object.assign(p.mind, { act: ACT.umbrella, on: sd, pitch: f.act === 'pray' ? 0.24 + 0.08 * Math.sin((t + f.off) * 0.5) : 0.03 + 0.05 * Math.sin((t + f.off) * 0.9), yaw: 0 }); f.sd = sd; f.mate = { x: o.x, z: o.z, s: o.s, share: 0.5 }; }
  return {
    /** Everybody here who carries an umbrella holds it up. */
    shield(brolly) { for (const s of sets) if (s.ch?.wet) for (const f of s.folk) if (f.on && f.mate) brolly.hold(f.p, f.sd, 1, { mate: f.mate, r: f.act === 'pray' ? 0.68 : 0.72, look: s.id + (f.act === 'pray' ? 0 : 3) }); },
    update(chunks, view, dt, t) {
      const near = [...chunks.values()].filter((c) => c.meets?.length).sort((a, b) => Math.abs((a.ep.id - 0.5) * 10 - view) - Math.abs((b.ep.id - 0.5) * 10 - view)).slice(0, SETS);
      for (const s of sets) if (s.ch && !near.includes(s.ch)) place(s, null); for (const c of near) if (!sets.some((s) => s.ch === c)) place(sets.find((s) => !s.ch), c);
      let n = 0;
      for (const s of sets) {
        if (!s.ch) continue; let pull = 0;
        for (const f of s.folk) {
          if (!f.on) continue; const p = f.p, u = t + f.off;
          if (s.ch.wet && (f.act === 'pray' || (f.act === 'talk' && f.n === 0))) shield(s, f, t);
          else if (f.act === 'offer') { const c = u % 17; gesture(f, c < 7 ? 'offer' : c < 14.5 ? 'namaste' : 'walk', dt); const k = c > 4.2 && c < 6 ? Math.floor(c * 5) : -1; if (k > 0 && k !== f.was && dt) ctx.bursts.emit(v.set(p.x + Math.sin(p.ry) * 0.42, p.y + 1.02, p.z + Math.cos(p.ry) * 0.42), { count: 1, up: 0.5, spread: 0.45, size: 0.075, life: 1.5, colors: [0xff9d1c, 0xff5f7e, 0xfff0d0, 0xffd75a] }); f.was = k; }
          else if (f.act === 'pray') { const c = u % 23; gesture(f, c < 17 ? 'namaste' : 'walk', dt); }
          else if (f.act === 'bell') { const c = u % 15; gesture(f, c < 5 ? 'bell' : c < 11 ? 'namaste' : 'walk', dt); if (f.mode === 'bell') pull = f.a; }
          else if (f.act === 'talk') { const c = Math.floor(t / 5.2 + s.id * 0.37) % 2 === f.n; gesture(f, 'talk', dt, c ? 1 : 0.12); p.ry = f.ry + Math.sin(t * 0.21 + f.off) * 0.05; }
          else { const c = Math.floor(t / 6.3 + s.id * 0.6) % 4; f.a = damp(f.a, c === f.n ? 1 : c === (f.n + 2) % 4 ? 0.12 : 0, 2.4, dt); p.mode = 'seated'; p.blend = 1 + f.a; }
          crowd.put(p);
        }
        if (s.bell) { s.swing = damp(s.swing, pull, pull > s.swing ? 2.2 : 0.7, dt); { const w = Math.sin(t * 6.0 + 0.5) > 0; if (w !== s.way && w && s.swing > 0.35) ctx.bellRung?.(s.bell.x, s.bell.z); s.way = w; } q.setFromEuler(e.set(Math.sin(t * 6.0 + 0.5) * 0.24 * s.swing, s.bell.ry, 0)); m4.compose(v.set(s.bell.x, s.bell.y + BELL_AT, s.bell.z), q, one); for (const im of bells) im.setMatrixAt(n, m4); n++; }
      }
      for (const im of bells) { im.count = n; im.instanceMatrix.needsUpdate = true; }
    },
    dispose() { for (const im of bells) { im.geometry.dispose(); im.dispose(); im.removeFromParent(); } },
  };
}

/** A mat with a dish of flowers for people who sit together. */
export function mat(b, x, y, z, ry = 0) { b.at(x, y, z, ry, () => { b.add(bbox(2.9, 0.035, 2.5, 0.01), 'plain', '#b8863e', { ao: 0 }); b.add(bbox(2.6, 0.04, 2.2, 0.01), 'plain', '#d8b060', { ao: 0 }); for (const e of [-1, 1]) b.add(bbox(2.6, 0.042, 0.09, 0.01), 'plain', '#a8322a', { z: e * 0.85, ao: 0 }); b.add(cyl(0.2, 0.16, 0.05, 14), 'gold', T.C.brass, { y: 0.045 }); for (let i = 0; i < 6; i++) b.add(ball(0.055, 7, 5), 'flower', ['#ff9d1c', '#ffd75a', '#e8558a'][i % 3], { x: Math.cos(i) * 0.09, y: 0.12, z: Math.sin(i) * 0.09, ao: 0 }); }); }
/** Where the n-th of four sits on such a mat, looking at its middle. */
export const onMat = (n, x, y, z, ry = 0) => { const a = ry + n * 1.571 + 0.3; return { x: x + Math.sin(a) * 0.92, y: y + 0.045, z: z + Math.cos(a) * 0.82, ry: a + Math.PI }; };

/** Lets people who stay in one place do things in turn, each at their own pace: `acts` = [[gesture, seconds], ...], or partners in a talk who take turns. */
export function createManners() {
  const list = [], OWN = new Set(['idle', 'namaste', 'offer', 'talk', 'bell', 'seated']), damp = THREE.MathUtils.damp;
  return {
    add(p, acts, off = p.phase * 40) { if (p.im) { p.blend = p.mode === 'seated' ? 1 : acts[0][0] === p.mode ? 1 : 0; list.push({ p, acts, off, all: acts.reduce((n, a) => n + a[1], 0), a: p.mode === 'idle' ? 0 : 1, crowd: null }); } return p; },
    /** Partners speak in turn. */
    talk(folk, pace = 5.4) { folk.forEach((p, n) => p.im && list.push({ p, n, of: folk.length, pace, off: folk[0].phase * 9, a: 0 })); return folk; },
    update(crowd, dt, t) {
      for (const f of list) {
        const p = f.p; if (!OWN.has(p.mode) || p.hidden) { f.a = 0; continue; } const sit = p.mode === 'seated', was = p.blend, m0 = p.mode;
        if (f.of) { const c = Math.floor((t + f.off) / f.pace) % f.of; f.a = damp(f.a, c === f.n ? 1 : c === (f.n + 1) % f.of ? 0.12 : 0, 3, dt); if (sit) p.blend = 1 + f.a; else { p.mode = 'talk'; p.blend = f.a; } }
        else { let u = (t + f.off) % f.all, k = 0; while (u > f.acts[k][1]) u -= f.acts[k++][1]; const want = f.acts[k][0]; if (p.mode !== want) { f.a = damp(f.a, 0, 5, dt); if (f.a < 0.02) p.mode = want; } else f.a = damp(f.a, 1, 3.2, dt); p.blend = f.a; }
        if (p.mode !== m0 || Math.abs(p.blend - was) > 1e-4) crowd.put(p);
      }
    },
  };
}
