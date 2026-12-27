// Camera rig for place-based scenes: named anchors, gentle drift, limited drag to look, smooth travel.
import * as THREE from './kit/three.js';
const ease = (k) => k * k * k * (k * (k * 6 - 15) + 10);

export class Rig {
  /** anchors: { name: { pos:[x,y,z], look:[x,y,z], fov? } } */
  constructor(ctx, anchors, start, { yaw = 0.35, pitch = 0.16, drift = 1 } = {}) {
    this.ctx = ctx; this.anchors = anchors; this.lim = { yaw, pitch }; this.drift = drift;
    this.pos = new THREE.Vector3(); this.look = new THREE.Vector3(); this.yaw = this.pitch = this.vy = this.vp = 0; this.zoom = 1; this.jump(start);
  }
  jump(name) { const a = this.anchors[name]; if (!a) return; this.at = name; this.pos.set(...a.pos); this.look.set(...a.look); this.fov = a.fov || 0; this.move = null; }
  /** Travel to an anchor. Resolves on arrival. */
  go(name, sec = 1.8) {
    const a = this.anchors[name]; if (!a) return Promise.resolve(false);
    if (!this.ctx.motion || sec <= 0) { this.jump(name); return Promise.resolve(true); }
    this.at = name; this.move?.done(false);
    return new Promise((done) => { this.move = { k: 0, sec, p0: this.pos.clone(), l0: this.look.clone(), p1: new THREE.Vector3(...a.pos), l1: new THREE.Vector3(...a.look), f0: this.fov, f1: a.fov || 0, done }; });
  }
  drag(dx, dy) { const s = 2.2 / Math.max(320, this.ctx.size.w); this.vy = dx * s; this.vp = dy * s * 0.7; this.yaw += this.vy; this.pitch += this.vp; this.clamp(); this.idle = 0; }
  clamp() { const { yaw, pitch } = this.lim, c = THREE.MathUtils.clamp; this.yaw = c(this.yaw, -yaw, yaw); this.pitch = c(this.pitch, -pitch * 0.5, pitch); }
  update(dt, t) {
    const m = this.move, cam = this.ctx.camera;
    if (m) { m.k = Math.min(1, m.k + dt / m.sec); const e = ease(m.k); this.pos.lerpVectors(m.p0, m.p1, e); this.look.lerpVectors(m.l0, m.l1, e); this.fov = m.f0 + (m.f1 - m.f0) * e; if (m.k >= 1) { this.move = null; m.done(true); } }
    this.idle = (this.idle || 0) + dt; if (this.idle > 2.5) { const f = Math.exp(-dt * 0.9); this.yaw *= f; this.pitch *= f; }
    const d = this.ctx.motion * this.drift, ya = this.yaw + Math.sin(t * 0.13) * 0.035 * d, pa = this.pitch + Math.sin(t * 0.17 + 1) * 0.012 * d;
    const v = _v.subVectors(this.pos, this.look); const s = _s.setFromVector3(v); s.theta -= ya; s.phi = THREE.MathUtils.clamp(s.phi - pa, 0.25, 1.62);
    cam.position.setFromSpherical(s).add(this.look); cam.lookAt(this.look);
    this.ctx.fov(this.fov);
  }
}
const _v = new THREE.Vector3(), _s = new THREE.Spherical();
