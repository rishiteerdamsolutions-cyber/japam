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
      it.sig = sig; it.w = 0; it.el.className = 'j3d-label ' + cls; it.el.textContent = '';
      for (const [t, c] of lines) { const s = document.createElement('span'); s.className = c || ''; s.textContent = t; it.el.appendChild(s); }
    }
    it.pos = pos; it.max = o.max ?? 60; it.min = o.min ?? 1.5; it.scale = o.scale ?? 0; it.edge = o.edge; return it;
  }
  remove(id) { const it = this.items.get(id); if (it) { it.el.remove(); this.items.delete(id); } }
  clear(prefix = '') { for (const id of [...this.items.keys()]) if (id.startsWith(prefix)) this.remove(id); }
  update(camera, w, h, v) {
    const shown = [];
    for (const it of this.items.values()) {
      v.copy(it.pos); const d = v.distanceTo(camera.position); v.project(camera);
      const on = v.z < 1 && d < it.max && d > it.min && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
      if (on !== it.on) { it.el.style.visibility = on ? 'visible' : 'hidden'; it.on = on; }
      if (!on) continue;
      const k = it.scale ? Math.max(0.62, Math.min(1.12, it.scale / d)) : 1;
      if (!it.w) { it.w = it.el.offsetWidth || 1; it.h = it.el.offsetHeight || 1; }
      // A name is either whole on the screen or not there: near the edge it stays just inside, or fades when its own board is behind it.
      const px = (v.x * 0.5 + 0.5) * w, py = (-v.y * 0.5 + 0.5) * h, hw = (it.w * k) / 2, hh = it.h * k, M = 6, cut = Math.max(hw + M - px, px + hw + M - w, hh + M - py, 0); let a = Math.min(1, (it.max - d) / (it.max * 0.25)), x = px, y = py;
      if (cut > 0) { if (it.edge === 'hide') a = 0; else { x = Math.min(w - hw - M, Math.max(hw + M, px)); y = Math.min(h - M, Math.max(hh + M, py)); a *= Math.max(0, Math.min(1, 2.4 - cut / (hw * 0.5))); } }
      it.r = [x - hw, y - hh, x + hw, y, d]; it.a = a; shown.push(it);
      it.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(3)})`;
      it.el.style.zIndex = String(1000 - Math.min(999, d * 5 | 0));
    }
    shown.sort((p, q) => p.r[4] - q.r[4]); // the nearer name is read, the one behind it steps back
    shown.forEach((it, i) => { let a = it.a; const r = it.r; for (let j = 0; j < i && a > 0; j++) { const s = shown[j].r; if (shown[j].a > 0.3 && r[0] < s[2] - 3 && r[2] > s[0] + 3 && r[1] < s[3] - 3 && r[3] > s[1] + 3) a = 0; } const o = a.toFixed(2); if (o !== it.o) it.el.style.opacity = it.o = o; });
  }
  dispose() { this.el.remove(); this.items.clear(); }
}

// Every label is a small temple plaque: golden line, scooped corners, dark ground. --r corner, --g ground, --l line.
const plaque = (() => { const c = (x, y) => `radial-gradient(circle at ${x} ${y},#0000 calc(var(--r) - .6px),var(--l) var(--r),var(--l) calc(var(--r) + 1px),var(--g) calc(var(--r) + 1.8px)) ${x} ${y}/51% 51% no-repeat`; const e = (p, s) => `linear-gradient(var(--l),var(--l)) ${p}/${s} no-repeat`, w = 'calc(100% - 2*var(--r)) 1.4px', h = '1.4px calc(100% - 2*var(--r))'; return `background:${[e('50% 0', w), e('50% 100%', w), e('0 50%', h), e('100% 50%', h), c('0', '0'), c('100%', '0'), c('0', '100%'), c('100%', '100%')].join(',')}`; })();
export const LABEL_CSS = `
.j3d-label{position:absolute;left:0;top:0;transform-origin:50% 100%;visibility:hidden;display:flex;flex-direction:column;align-items:center;gap:2px;white-space:nowrap;box-sizing:border-box;
 --r:5px;--g:#4d0f1c;--l:#e9b248;font:700 14px/1.15 "Noto Serif","Iowan Old Style",Palatino,"Palatino Linotype","Times New Roman",serif;font-variant-numeric:lining-nums tabular-nums;color:#ffe6ab;text-shadow:0 1px 1px #1c0208;filter:drop-shadow(0 2px 3px #0007);will-change:transform;transition:opacity .22s;${plaque}}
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
