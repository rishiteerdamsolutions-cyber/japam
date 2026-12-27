// When WebGL is missing or crashes, Japam still gets a full-bleed still image and, for the yatra, a plain level list.
import { EPISODES } from './data.js';

export function posterUrl(base, scene) { return `${base}assets/posters/${scene}.webp`; }

export function showPoster(host, base, scene, override) {
  let el = host.querySelector(':scope > .j3d-poster');
  if (!el) {
    el = document.createElement('div'); el.className = 'j3d-poster'; el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:absolute;inset:0;z-index:0;background:#1d0b12 center/cover no-repeat;transition:opacity .6s;pointer-events:none;';
    host.prepend(el);
  }
  el.style.backgroundImage = `url("${override || posterUrl(base, scene)}")`; el.style.opacity = '1'; el.style.display = '';
  return el;
}
export function hidePoster(host) {
  const el = host.querySelector(':scope > .j3d-poster'); if (!el) return;
  el.style.display = 'none';
}

/** Simple 2D level list with the same rules and the same `selectLevel` event as the 3D path. */
export function levelList(host, opts, emit, stateOf) {
  const el = document.createElement('div'); el.className = 'j3d-list';
  el.style.cssText = 'position:absolute;inset:0;z-index:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:calc(88px + env(safe-area-inset-top)) 16px calc(96px + env(safe-area-inset-bottom));color:#ffe9b8;font:500 14px system-ui,sans-serif;';
  host.appendChild(el);
  const render = () => {
    el.textContent = '';
    const max = Math.min(999, opts.revealedMaxIndex ?? 999), first = Math.max(0, Math.floor(opts.currentLevelIndex / 10) - 1), last = Math.min(Math.floor(max / 10), first + 6);
    for (let e = first; e <= last; e++) {
      const wrap = document.createElement('section'); wrap.style.cssText = 'max-width:32rem;margin:0 auto 22px'; const h = document.createElement('h3'); h.textContent = EPISODES[e].name; h.style.cssText = 'margin:0 0 8px;font-size:16px;color:#ffc970'; wrap.appendChild(h);
      const grid = document.createElement('div'); grid.style.cssText = 'display:grid;grid-template-columns:repeat(5,1fr);gap:8px';
      for (let i = e * 10; i < e * 10 + 10 && i <= max; i++) {
        const s = stateOf(i), b = document.createElement('button'), ok = s === 'current' || s === 'completed' || s === 'pro-gate';
        b.type = 'button'; b.textContent = String(i + 1); b.disabled = !ok; b.setAttribute('aria-label', `Level ${i + 1}, ${s}`);
        b.style.cssText = `min-height:52px;border-radius:12px;border:1.5px solid ${s === 'current' ? '#fff0c4' : '#c98f3566'};font:700 16px system-ui;color:${ok ? '#fff3d6' : '#a89a90'};background:${s === 'current' ? '#c9761a' : s === 'completed' ? '#6d3a0be0' : '#241620cc'}`;
        b.onclick = () => emit('selectLevel', { levelIndex: i, mode: opts.mode, state: s }); grid.appendChild(b);
      }
      wrap.appendChild(grid); el.appendChild(wrap);
    }
  };
  render(); return { render, dispose: () => el.remove() };
}
