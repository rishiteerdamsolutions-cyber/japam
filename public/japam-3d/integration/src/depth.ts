import { useEffect } from 'react';
import type { Japam3DWorld } from './japam3d';

/**
 * Gives a background world its depth: the camera turns a little with the pointer, the finger and the page scroll, so near things
 * move more than far things. The page keeps every touch; nothing here blocks a button or the scrolling.
 */
export function useDepth(world: Japam3DWorld | null, strength = 1) {
  useEffect(() => {
    if (!world || world.failed || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let px: number | null = null, py = 0;
    const tops = new WeakMap<object, number>();
    const turn = (dx: number, dy: number) => world.impl?.drag?.(dx * strength, dy * strength);
    const move = (e: PointerEvent) => {
      if (px !== null) { const k = e.pointerType === 'mouse' ? 0.15 : 0.5; turn((e.clientX - px) * k, (e.clientY - py) * k * 0.6); }
      px = e.clientX; py = e.clientY;
    };
    const forget = () => { px = null; };
    const scroll = (e: Event) => {
      const el = e.target instanceof Element ? e.target : document.scrollingElement;
      if (!el) return;
      const was = tops.get(el) ?? el.scrollTop;
      tops.set(el, el.scrollTop);
      turn(0, Math.max(-60, Math.min(60, was - el.scrollTop)) * 0.35);
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', forget, { passive: true });
    window.addEventListener('pointerup', forget, { passive: true });
    document.addEventListener('scroll', scroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', forget);
      window.removeEventListener('pointerup', forget);
      document.removeEventListener('scroll', scroll, { capture: true });
    };
  }, [world, strength]);
}
