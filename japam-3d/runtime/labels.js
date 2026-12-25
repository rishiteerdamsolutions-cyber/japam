// Readable text stays in HTML: small labels that follow 3D points.
export class Labels {
  constructor(host) {
    this.el = document.createElement('div');
    this.el.className = 'j3d-labels';
    this.el.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1;';
    host.appendChild(this.el); this.items = new Map();
  }
  /** `lines` is an array of [text, className]. */
  set(id, pos, lines, cls = '', o = {}) {
    let it = this.items.get(id);
    if (!it) { const el = document.createElement('div'); this.el.appendChild(el); it = { el }; this.items.set(id, it); }
    const sig = cls + JSON.stringify(lines);
    if (it.sig !== sig) {
      it.sig = sig; it.el.className = 'j3d-label ' + cls; it.el.textContent = '';
      for (const [t, c] of lines) { const s = document.createElement('span'); s.className = c || ''; s.textContent = t; it.el.appendChild(s); }
    }
    it.pos = pos; it.max = o.max ?? 60; it.min = o.min ?? 1.5; it.scale = o.scale ?? 0; return it;
  }
  remove(id) { const it = this.items.get(id); if (it) { it.el.remove(); this.items.delete(id); } }
  clear(prefix = '') { for (const id of [...this.items.keys()]) if (id.startsWith(prefix)) this.remove(id); }
  update(camera, w, h, v) {
    for (const it of this.items.values()) {
      v.copy(it.pos); const d = v.distanceTo(camera.position); v.project(camera);
      const on = v.z < 1 && d < it.max && d > it.min && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.1;
      if (on !== it.on) { it.el.style.visibility = on ? 'visible' : 'hidden'; it.on = on; }
      if (!on) continue;
      const k = it.scale ? Math.max(0.62, Math.min(1.12, it.scale / d)) : 1;
      it.el.style.transform = `translate(${((v.x * 0.5 + 0.5) * w).toFixed(1)}px,${((-v.y * 0.5 + 0.5) * h).toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(3)})`;
      it.el.style.opacity = Math.min(1, (it.max - d) / (it.max * 0.25)).toFixed(2);
      it.el.style.zIndex = String(1000 - Math.min(999, d * 5 | 0));
    }
  }
  dispose() { this.el.remove(); this.items.clear(); }
}

// Every label is a small temple plaque: golden line, scooped corners, dark ground. --r corner, --g ground, --l line.
const plaque = (() => { const c = (x, y) => `radial-gradient(circle at ${x} ${y},#0000 calc(var(--r) - .6px),var(--l) var(--r),var(--l) calc(var(--r) + 1px),var(--g) calc(var(--r) + 1.8px)) ${x} ${y}/51% 51% no-repeat`; const e = (p, s) => `linear-gradient(var(--l),var(--l)) ${p}/${s} no-repeat`, w = 'calc(100% - 2*var(--r)) 1.4px', h = '1.4px calc(100% - 2*var(--r))'; return `background:${[e('50% 0', w), e('50% 100%', w), e('0 50%', h), e('100% 50%', h), c('0', '0'), c('100%', '0'), c('0', '100%'), c('100%', '100%')].join(',')}`; })();
export const LABEL_CSS = `
.j3d-label{position:absolute;left:0;top:0;transform-origin:50% 100%;visibility:hidden;display:flex;flex-direction:column;align-items:center;gap:2px;white-space:nowrap;box-sizing:border-box;
 --r:5px;--g:#4d0f1c;--l:#e9b248;font:700 14px/1.15 "Noto Serif","Iowan Old Style",Palatino,"Palatino Linotype","Times New Roman",serif;font-variant-numeric:lining-nums tabular-nums;color:#ffe6ab;text-shadow:0 1px 1px #1c0208;filter:drop-shadow(0 2px 3px #0007);will-change:transform;${plaque}}
.j3d-label.lv{min-width:32px;padding:5px 10px 6px}
.j3d-label.lv .n{font-size:16px}
.j3d-label.lv .s{font:600 10px/1.1 system-ui,-apple-system,"Noto Sans",sans-serif;color:#ffd07a}
.j3d-label.lv.completed{--g:#6a3208;--l:#ffd264}
.j3d-label.lv.current{--r:8px;--g:#fbc04a;--l:#8a2a10;color:#4a0f0c;text-shadow:0 1px 0 #ffe9ae;padding:7px 20px 8px;min-width:64px}
.j3d-label.lv.current .n{font-size:24px;line-height:1}.j3d-label.lv.current .s{font-size:12px;font-weight:700;color:#6d1c0c}
.j3d-label.lv.locked{--g:#332a33;--l:#a3968c;color:#eadfd2}
.j3d-label.lv.pro{--g:#4a1238;--l:#f2bd4b}
.j3d-label.sign{padding:6px 14px;--r:6px}
.j3d-label.who{padding:5px 13px 6px;font-size:13px}
.j3d-label.who .live{font:600 9px/1.1 system-ui,sans-serif;color:#8ff0a8}
.j3d-label.ep{--r:8px;padding:8px 22px 9px;font-size:18px;color:#ffdc86}
.j3d-label.ep .k{font:600 11px/1.1 system-ui,-apple-system,"Noto Sans",sans-serif;color:#ffcf8a}
`;
