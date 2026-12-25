// Quality tiers. `auto` guesses from the device; the runtime can still step the pixel ratio down if frames are slow.
export const TIERS = {
  low: { name: 'low', pixelRatio: 1, minPixelRatio: 0.7, shadow: 0, metal: false, density: 0.55, antialias: false, crowd: 0.45, bursts: 220 },
  medium: { name: 'medium', pixelRatio: 1.5, minPixelRatio: 0.85, shadow: 1024, metal: true, density: 0.8, antialias: true, crowd: 0.75, bursts: 420 },
  high: { name: 'high', pixelRatio: 2, minPixelRatio: 1, shadow: 2048, metal: true, density: 1, antialias: true, crowd: 1, bursts: 700 },
};

export function detectTier() {
  const n = navigator, mem = n.deviceMemory || 4, cores = n.hardwareConcurrency || 4;
  const touch = matchMedia('(pointer: coarse)').matches;
  if (n.connection?.saveData || mem <= 2 || cores <= 2) return 'low';
  if (!touch && mem >= 8 && cores >= 8) return 'high';
  return 'medium';
}

export function resolveQuality(name) {
  const t = TIERS[name] || TIERS[detectTier()];
  return { ...t, pixelRatio: Math.min(window.devicePixelRatio || 1, t.pixelRatio) };
}

export function prefersReducedMotion() {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

export function hasWebGL() {
  try {
    const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch { return false; }
}
