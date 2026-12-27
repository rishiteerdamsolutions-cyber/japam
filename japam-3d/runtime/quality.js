// Quality tiers. `auto` guesses from the device and from how the last visit went; while a world runs, the Governor below keeps it smooth and cool.
export const TIERS = {
  low: { name: 'low', pixelRatio: 1, minPixelRatio: 0.7, shadow: 0, metal: false, density: 0.55, antialias: false, crowd: 0.45, bursts: 220 },
  medium: { name: 'medium', pixelRatio: 1.5, minPixelRatio: 0.85, shadow: 1024, metal: true, density: 0.8, antialias: true, crowd: 0.75, bursts: 420 },
  high: { name: 'high', pixelRatio: 2, minPixelRatio: 1, shadow: 2048, metal: true, density: 1, antialias: true, crowd: 1, bursts: 700 },
};

export function detectTier() {
  const was = recall(); if (was?.tier && TIERS[was.tier]) return was.tier;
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

/* What this phone managed last time. A small note on the device itself, a month at most; nothing is sent anywhere. */
const KEY = 'j3d-speed';
export function recall() { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && Date.now() - o.at < 2.6e9 ? o : null; } catch { return null; } }
export function remember(o) { try { localStorage.setItem(KEY, JSON.stringify({ ...o, at: Date.now() })); } catch { /* private mode */ } }

/**
 * Keeps a world smooth on any phone without anybody choosing a setting. It watches the time between frames and moves up and down a ladder:
 * first a little less resolution, then fewer blades of grass and simpler skins, then fewer far animals. It climbs back when there is room, and stops trying a rung that failed twice.
 * It also keeps the phone cool: on a touch screen the world runs at 30 frames a second while nobody touches it, and always when the battery is low.
 */
export const LADDER = [{ res: 1, trim: 0 }, { res: 0.86, trim: 0 }, { res: 0.86, trim: 1 }, { res: 0.74, trim: 1 }, { res: 0.74, trim: 2 }, { res: 0.6, trim: 2 }];
export class Governor {
  /** apply(rung) is called on every change. `full`: quality is 'auto', so detail may change too; otherwise only the resolution does. */
  constructor(q, apply, { full = true, touch = matchMedia('(pointer: coarse)').matches } = {}) {
    this.q = q; this.apply = apply; this.full = full; this.touch = touch; this.rung = 0; this.t = 0; this.n = 0; this.good = 0; this.bad = 0; this.tries = LADDER.map(() => 0); this.idle = 0; this.tired = false; this.age = 0; this.fps = 0;
    const was = full && recall(); if (was && was.tier === q.name) this.rung = Math.min(LADDER.length - 1, was.rung || 0);
    navigator.getBattery?.().then((b) => { const f = () => { this.tired = !b.charging && b.level < 0.2; }; f(); b.onlevelchange = b.onchargingchange = f; this.battery = b; }).catch(() => {});
  }
  get trim() { return this.full ? LADDER[this.rung].trim : 0; }
  get ratio() { return Math.max(Math.min(this.q.pixelRatio, this.q.minPixelRatio), this.q.pixelRatio * LADDER[this.rung].res); }
  /** Somebody touched the world, or it is on its way somewhere. */
  wake() { this.idle = 0; }
  /** Shortest time between two frames, in seconds. Screens of 90 or 120 Hz gain nothing here but heat. */
  get pace() { return this.tired || (this.touch && this.idle > 6) ? 1 / 31 : 1 / 64; }
  frame(raw) {
    if (raw > 0.25) return; this.idle += raw; this.age += raw; this.t += raw; this.n++; if (this.t < 2) return;
    const avg = this.t / this.n, slow = avg > (this.pace > 0.03 ? 0.042 : 0.03), fast = this.pace < 0.03 && avg < 0.0195; this.fps = Math.round(1 / avg); this.t = this.n = 0;
    if (this.age < 3) return; // the first seconds are spent loading
    this.bad = slow ? this.bad + (avg > 0.05 ? 2 : 1) : 0; this.good = fast ? this.good + 1 : 0;
    if (this.bad >= 2) { this.bad = 0; if (this.rung < LADDER.length - 1) { this.tries[this.rung]++; this.go(this.rung + 1); } else if (this.full && this.q.name !== 'low') remember({ tier: this.q.name === 'high' ? 'medium' : 'low', rung: 0 }); } // the next visit starts lighter
    else if (this.good >= 8 && this.rung && this.tries[this.rung - 1] < 2) this.go(this.rung - 1);
  }
  go(r) { this.rung = r; this.good = 0; if (this.full) remember({ tier: this.q.name, rung: r }); this.apply(r); }
  dispose() { if (this.battery) this.battery.onlevelchange = this.battery.onchargingchange = null; }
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
