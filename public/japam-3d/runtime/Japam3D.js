/**
 * Japam3D: small engine around Three.js that mounts one world at a time into a canvas or div.
 * No React, no routing, no game rules, no network calls except its own static assets.
 */
import * as THREE from './kit/three.js';
import { resolveQuality, prefersReducedMotion, hasWebGL, Governor } from './quality.js';
import { showPoster, hidePoster, levelList } from './fallback.js';
import { Labels, LABEL_CSS } from './labels.js';
import { createMaterials } from './kit/materials.js';
import { Lamps, Bursts } from './kit/lamps.js';
import { Atmosphere } from './kit/atmosphere.js';
import { EPISODES, DEITIES } from './data.js';
import { LOBBIES } from './acharyas.js';

const BASE = new URL('../', import.meta.url).href;
const SCENES = {
  hub: () => import('../scenes/hub/index.js'),
  'levels-yatra': () => import('../scenes/levels-yatra/index.js'),
  pushpa: () => import('../scenes/pushpa-mandap/index.js'),
  yagna: () => import('../scenes/yagna-ground/index.js'),
  'utsav-mandap': () => import('../scenes/utsav-mandap/index.js'),
  'kids-city': () => import('../scenes/kids-city/index.js'),
  'lobby-shankara': () => import('../scenes/acharya-lobby/index.js'),
  'lobby-ramanuja': () => import('../scenes/acharya-lobby/index.js'),
  'lobby-madhva': () => import('../scenes/acharya-lobby/index.js'),
};
export const SCENE_NAMES = Object.keys(SCENES);
export { EPISODES, DEITIES, LOBBIES };

/** Level state, identical to the rules in Japam's WorldMap.tsx. */
export function levelState(i, o) {
  const cur = o.currentLevelIndex ?? 0, lock = o.lockedFromIndex ?? Infinity;
  if (i >= lock) return i === lock && cur >= lock ? 'pro-gate' : 'pro';
  if (i === cur) return 'current';
  if (o.completed.has(i) || i < cur) return 'completed';
  return 'locked';
}

class World {
  constructor(target, opts) {
    const isCanvas = target instanceof HTMLCanvasElement;
    this.host = isCanvas ? target.parentElement : target;
    if (!this.host) throw new Error('Japam3D.mount needs a canvas inside a parent, or a div');
    if (getComputedStyle(this.host).position === 'static') { this.host.style.position = 'relative'; this._setPos = true; }
    this.ownCanvas = !isCanvas;
    this.canvas = isCanvas ? target : document.createElement('canvas');
    this.handlers = {}; this.disposed = false; this.failed = false; this.pauses = new Set(); this.off = []; this.gl = null; this.api = {};
    this.opts = { quality: 'auto', locale: 'en', mode: 'general', deityId: 'ganesh', currentLevelIndex: 0, completedLevelIndexes: [], lockedFromIndex: undefined, labels: true, interactive: undefined, ...opts };
    if (opts.reducedMotion === undefined) this.opts.reducedMotion = prefersReducedMotion();
    this.opts.completed = new Set(this.opts.completedLevelIndexes);
    if (this.opts.episodeId === undefined) this.opts.episodeId = Math.floor((this.opts.currentLevelIndex || 0) / 10) + 1;
  }

  /* ------------------------------------------------ events */
  on(name, fn) { (this.handlers[name] ||= new Set()).add(fn); if (name === 'ready' && this.isReady) queueMicrotask(() => fn({ scene: this.opts.scene, fallback: this.failed })); if (name === 'error' && this.lastError) queueMicrotask(() => fn(this.lastError)); return () => this.handlers[name]?.delete(fn); }
  emit(name, data) { for (const fn of this.handlers[name] || []) { try { fn(data); } catch (e) { console.error('[Japam3D] handler failed', e); } } }
  listen(t, n, f, o) { t.addEventListener(n, f, o); this.off.push(() => t.removeEventListener(n, f, o)); }

  /* ------------------------------------------------ lifecycle */
  async start() {
    const { opts, host } = this;
    if (!document.getElementById('j3d-css')) { const s = document.createElement('style'); s.id = 'j3d-css'; s.textContent = LABEL_CSS; document.head.appendChild(s); }
    showPoster(host, BASE, opts.scene, opts.poster);
    if (this.ownCanvas) { this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;z-index:0;opacity:0'; this.canvas.setAttribute('aria-hidden', 'true'); host.appendChild(this.canvas); }
    if (opts.forceFallback || !hasWebGL()) return this.fail(new Error('WebGL is not available'));
    try {
      const q = resolveQuality(opts.quality);
      const renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: q.antialias, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: !!opts.preserveDrawingBuffer });
      this.renderer = renderer; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
      const gov = (this.gov = new Governor(q, () => { this.renderer.setPixelRatio(gov.ratio); this.ctx.uniforms.uFine.value = gov.trim ? 0 : 1; this.impl?.trim?.(gov.trim); this.resize(true); }, { full: !['low', 'medium', 'high'].includes(opts.quality) }));
      renderer.setPixelRatio(gov.ratio);
      if (q.shadow) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; }
      const scene = (this.scene = new THREE.Scene()), camera = (this.camera = new THREE.PerspectiveCamera(55, 1, 0.3, 420));
      const m = (this.mat = createMaterials(renderer, q)), lamps = new Lamps(q.name === 'low' ? 700 : 1400), bursts = new Bursts(q.bursts);
      scene.add(lamps.points, bursts.points);
      const atmo = new Atmosphere(scene, q, lamps);
      const self = this, texCache = new Map(), loader = new THREE.TextureLoader();
      if (opts.labels) this.labels = new Labels(host);
      this.ctx = {
        THREE, scene, camera, renderer, opts, q, mats: m.mats, extendMats: m.extend, uniforms: m.uniforms, detail: m.detail, env: m.env, sq: m.sq, lamps, bursts, atmo, labels: this.labels, base: BASE, size: { w: 1, h: 1 },
        /** 0 full detail, 1 lighter, 2 lightest. Changes while running, see Governor; a scene hears of it through trim(). */
        get trim() { return gov.trim; }, wake: () => gov.wake(),
        get motion() { return opts.reducedMotion ? 0 : 1; },
        emit: (n, d) => self.emit(n, d),
        refreshShadows: () => { renderer.shadowMap.needsUpdate = true; },
        fov(f) { const a = camera.aspect, base = f || (a < 0.8 ? 60 : a < 1.2 ? 52 : 44); if (Math.abs(camera.fov - base) > 0.01) { camera.fov = base; camera.updateProjectionMatrix(); } },
        /** Load an image once; freed with the world. */
        tex(path) {
          const url = /^(https?:|blob:|data:|\/)/.test(path) ? path : BASE + path;
          if (!texCache.has(url)) texCache.set(url, loader.loadAsync(url).then((t) => { if (self.disposed) { t.dispose(); return null; } t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; renderer.initTexture(t); return t; }).catch(() => { console.warn('[Japam3D] image missing:', url); return null; }));
          return texCache.get(url);
        },
        dropTex(path) { const url = BASE + path, p = texCache.get(url); if (p) { texCache.delete(url); p.then((t) => t?.dispose()); } },
        deityTex(id) { const src = opts.deityImageUrl?.(id); return this.tex(src || `assets/textures/deities/${DEITIES[id] ? id : 'ganesh'}.webp`); },
        murtiTex(n) { const src = opts.murtiImageUrl?.(n); return this.tex(src || `assets/textures/murtis/${Math.max(1, Math.min(31, n | 0 || 5))}.webp`); },
        texCache,
      };
      this.listen(this.canvas, 'webglcontextlost', (e) => { e.preventDefault(); if (this.disposed) return; this.pause('context'); showPoster(host, BASE, opts.scene, opts.poster); this.canvas.style.opacity = '0'; this.emit('contextlost', {}); });
      this.listen(this.canvas, 'webglcontextrestored', () => { if (this.disposed) return; this.renderer.shadowMap.needsUpdate = true; this.resume('context'); this.reveal(); this.emit('contextrestored', {}); });
      const mod = await SCENES[opts.scene]();
      if (this.disposed) return this;
      this.resize();
      this.impl = await mod.default(this.ctx);
      if (this.disposed) { this.impl?.dispose?.(); return this; }
      this.api = this.impl.api || {};
      this.interactive = opts.interactive ?? this.impl.interactive ?? false;
      this.canvas.style.pointerEvents = this.interactive ? 'auto' : 'none'; if (this.interactive) { this.canvas.style.touchAction = 'none'; this.bindInput(); }
      this.t = 0; m.uniforms.uFine.value = gov.trim ? 0 : 1; if (gov.trim) this.impl.trim?.(gov.trim); this.resize();
      if (renderer.compileAsync && !opts.manual) await renderer.compileAsync(scene, camera).catch(() => {});
      if (this.disposed) return this;
      this.renderFrame(0);
      if (typeof ResizeObserver !== 'undefined') { this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); }
      for (const n of ['pointerdown', 'pointermove', 'wheel', 'keydown']) this.listen(window, n, () => gov.wake(), { passive: true });
      this.listen(window, 'resize', () => this.resize());
      this.listen(document, 'visibilitychange', () => (document.hidden ? this.pause('hidden') : this.resume('hidden')));
      if (document.hidden) this.pauses.add('hidden');
      this.isReady = true; this.reveal(); this.loop();
      this.emit('ready', { scene: opts.scene, fallback: false });
    } catch (e) { return this.fail(e); }
    return this;
  }
  /**
   * Cut from the poster to the live world. Not a cross-fade: the poster has its own idol in it, and a half-transparent canvas
   * over it shows two at once. The poster goes only after the canvas covers it, so slow phones never see black.
   */
  reveal() { if (!this.ownCanvas) return hidePoster(this.host); this.canvas.style.opacity = '1'; setTimeout(() => { if (!this.disposed && !this.failed && this.canvas.style.opacity === '1') hidePoster(this.host); }, 500); }
  fail(err) {
    console.warn('[Japam3D] showing the poster instead:', err?.message || err);
    this.failed = true; this.lastError = err; this.release();
    this.canvas.style.display = 'none'; showPoster(this.host, BASE, this.opts.scene, this.opts.poster);
    if (this.opts.scene === 'levels-yatra' && this.opts.fallbackList !== false) this.list = levelList(this.host, this.opts, (n, d) => this.emit(n, d), (i) => levelState(i, this.opts));
    this.isReady = true; this.emit('error', err); this.emit('ready', { scene: this.opts.scene, fallback: true });
    return this;
  }

  /* ------------------------------------------------ frame loop */
  pause(why = 'user') { this.pauses.add(why); cancelAnimationFrame(this.raf); this.raf = 0; this.impl?.still?.(true); }
  resume(why = 'user') { this.pauses.delete(why); if (!this.pauses.size) this.impl?.still?.(false); if (!this.pauses.size && this.isReady && !this.raf && !this.failed) this.loop(); }
  loop() {
    if (this.raf || this.pauses.size || this.disposed || this.failed || this.opts.manual) return;
    this.last = performance.now();
    const tick = (now) => {
      this.raf = requestAnimationFrame(tick);
      const raw = Math.max(0, (now - this.last) / 1000); // after a stall the first frame's timestamp can lie before `last`
      if (this.opts.reducedMotion && raw < 0.08) return; // calm mode: about 12 frames a second is plenty
      if (this.impl?.busy?.()) this.gov.wake(); if (raw < this.gov.pace) return;
      this.last = now; this.renderFrame(Math.min(0.05, raw)); if (!this.opts.reducedMotion) this.gov.frame(raw);
    };
    this.raf = requestAnimationFrame(tick);
  }
  renderFrame(dt) {
    if (!this.impl || this.disposed) return;
    const { ctx } = this; this.t += dt; const t = this.t;
    ctx.uniforms.uTime.value = ctx.motion ? t : 0.4;
    this.impl.update?.(dt, t);
    ctx.atmo.update(dt, ctx.motion ? t : 0); ctx.lamps.update(ctx.motion ? t : 0, this.camera, this.buf.y); ctx.bursts.update(dt, t, this.camera, this.buf.y);
    this.camera.updateMatrixWorld();
    this.labels?.update(this.camera, ctx.size.w, ctx.size.h, _v);
    this.renderer.render(this.scene, this.camera);
  }
  resize(force) {
    if (!this.renderer || this.disposed) return;
    const r = this.host.getBoundingClientRect(), w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (!force && this.ctx.size.w === w && this.ctx.size.h === h) return;
    this.ctx.size.w = w; this.ctx.size.h = h; this.renderer.setSize(w, h, false); this.buf = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.impl?.resize?.(w, h);
    if (this.isReady && !this.raf && !this.failed) this.renderFrame(0);
  }

  /* ------------------------------------------------ touch */
  bindInput() {
    const c = this.canvas, pts = new Map(); let moved = 0, t0 = 0, dist = 0, sx = 0, sy = 0;
    const xy = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    this.listen(c, 'pointerdown', (e) => { const [x, y] = xy(e); pts.set(e.pointerId, [x, y]); try { c.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } if (pts.size === 1) { moved = 0; t0 = e.timeStamp; sx = x; sy = y; this.impl.press?.(x, y, true); } else dist = 0; });
    this.listen(c, 'pointermove', (e) => {
      const p = pts.get(e.pointerId); if (!p) return; const [x, y] = xy(e), dx = x - p[0], dy = y - p[1]; p[0] = x; p[1] = y;
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dist) this.impl.pinch?.(d / dist); dist = d; moved = 99; return; }
      moved = Math.max(moved, Math.hypot(x - sx, y - sy)); if (moved > 7) this.impl.drag?.(dx, dy, x, y);
    });
    const up = (e) => { if (!pts.delete(e.pointerId)) return; const [x, y] = xy(e); if (!pts.size) { this.impl.press?.(x, y, false); if (e.type === 'pointerup' && moved < 10 && e.timeStamp - t0 < 600) this.tap(x, y); else this.impl.release?.(); } };
    this.listen(c, 'pointerup', up); this.listen(c, 'pointercancel', up);
    this.listen(c, 'wheel', (e) => { e.preventDefault(); this.impl.wheel ? this.impl.wheel(e.deltaY) : this.impl.pinch?.(e.deltaY > 0 ? 0.94 : 1.06); }, { passive: false });
  }
  /** Nearest hotspot within a comfortable thumb radius. */
  tap(x, y) {
    let best = null, bd = 1e9; const { w, h } = this.ctx.size;
    for (const s of this.impl.hotspots?.() || []) {
      for (const p of s.top ? [s.pos, s.top] : [s.pos]) { // the object itself, and its label
        const d = _v.copy(p).distanceTo(this.camera.position); _v.project(this.camera); if (_v.z > 1) continue;
        const px = (_v.x * 0.5 + 0.5) * w, py = (-_v.y * 0.5 + 0.5) * h, R = Math.max(26, ((p === s.top ? 0.8 : s.r || 1) * h * 0.5 * this.camera.projectionMatrix.elements[5]) / d), q = Math.hypot(px - x, py - y) / R;
        if (q < 1.15 && q + d * 0.01 < bd) { bd = q + d * 0.01; best = s; }
      }
    }
    if (best && this.impl.tap?.(best) !== false && !best.silent) this.emit('hotspot', { id: best.id, ...best.data });
    else if (!best) this.impl.tapEmpty?.(x, y);
  }

  /* ------------------------------------------------ public controls */
  /** Update any of currentLevelIndex, completedLevelIndexes, lockedFromIndex, revealedMaxIndex, mode, deityId, episodeId. */
  setProgress(p = {}) {
    Object.assign(this.opts, p); if (p.completedLevelIndexes) this.opts.completed = new Set(p.completedLevelIndexes);
    if (p.currentLevelIndex !== undefined && p.episodeId === undefined) this.opts.episodeId = Math.floor(p.currentLevelIndex / 10) + 1;
    this.gov?.wake(); this.list?.render(); this.impl?.setProgress?.(p); return this;
  }
  setMode(mode) { return this.setProgress({ mode }); }
  setReducedMotion(v) { this.opts.reducedMotion = !!v; this.impl?.motionChanged?.(); return this; }
  /** Fly the camera to a named anchor, for example `hub.levels`. */
  focus(name, seconds) { this.gov?.wake(); return Promise.resolve(this.impl?.focus?.(name, seconds) ?? false); }
  /** Names usable with focus() and getAnchor(). */
  anchorNames() { return this.impl?.anchorNames?.() || []; }
  /** Where a named anchor is on screen, in CSS pixels, so HTML can be placed on it. */
  getAnchor(name) {
    const p = this.impl?.anchorPos?.(name); if (!p || this.failed) return null;
    this.camera.updateMatrixWorld(); _v.copy(p).project(this.camera); const { w, h } = this.ctx.size, x = (_v.x * 0.5 + 0.5) * w, y = (-_v.y * 0.5 + 0.5) * h;
    return { x, y, visible: _v.z < 1 && x >= 0 && y >= 0 && x <= w && y <= h };
  }
  /** Numbers for the README and for debugging. */
  stats() { const i = this.renderer?.info; return i ? { calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs?.length ?? 0, pixelRatio: this.renderer.getPixelRatio(), fps: this.gov.fps, tier: this.ctx.q.name, rung: this.gov.rung } : null; }

  release() {
    cancelAnimationFrame(this.raf); this.raf = 0; this.off.forEach((f) => f()); this.off = []; this.ro?.disconnect();
    try { this.impl?.dispose?.(); } catch (e) { console.warn(e); }
    this.gov?.dispose(); this.impl = null; this.labels?.dispose(); this.labels = null;
    const c = this.ctx;
    if (this.scene) {
      const seen = new Set(), kill = (o) => { if (o && !seen.has(o)) { seen.add(o); o.dispose?.(); } };
      this.scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); kill(o.geometry); for (const m of [].concat(o.material || [])) { for (const k of ['map', 'alphaMap']) kill(m[k]); kill(m); } if (o.shadow?.map) o.shadow.dispose(); });
      this.scene.clear();
    }
    if (c) { c.texCache.forEach((p) => p.then((t) => t?.dispose())); c.lamps.dispose(); c.bursts.dispose(); c.atmo.dispose(); }
    this.mat?.dispose();
    if (this.renderer) { this.memoryAfterDispose = { ...this.renderer.info.memory }; this.renderer.renderLists.dispose(); this.renderer.dispose(); if (this.ownCanvas) this.renderer.forceContextLoss(); this.renderer = null; }
    this.scene = this.camera = this.ctx = this.mat = null;
  }
  /** Free all GPU memory, listeners and DOM. Safe to call twice, or before `mount` has finished. */
  dispose() {
    if (this.disposed) return; this.disposed = true; this.release(); this.list?.dispose();
    this.host.querySelector(':scope > .j3d-poster')?.remove(); if (this.ownCanvas) this.canvas.remove(); if (this._setPos) this.host.style.position = '';
    this.handlers = {};
  }
}
const _v = new THREE.Vector3();

/**
 * Mount a world. Resolves when the first frame is on screen, or with a poster-only world when WebGL is missing.
 * @param {HTMLElement} target canvas or div
 */
export async function mount(target, options) {
  if (!SCENES[options?.scene]) throw new Error(`Unknown scene "${options?.scene}". Use one of: ${SCENE_NAMES.join(', ')}`);
  const w = new World(target, options); options.signal?.addEventListener('abort', () => w.dispose(), { once: true });
  await w.start(); return w;
}
export const Japam3D = { mount, levelState, SCENE_NAMES, EPISODES, DEITIES, LOBBIES };
export default Japam3D;
if (typeof window !== 'undefined') window.Japam3D = Japam3D;
