/** Device-only free limits. Counting never calls the server. */

const KEY = 'japam-local-free-use-v1';

export const FREE_PUSHPA_LIMIT = 108;

type RoundKind = 'japa108' | 'manual' | 'auto';

type Shape = {
  japa108: boolean;
  manual: number;
  auto: number;
  pushpa: number;
};

function empty(): Shape {
  return { japa108: false, manual: 0, auto: 0, pushpa: 0 };
}

function read(): Shape {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const p = JSON.parse(raw) as Partial<Shape>;
    return {
      japa108: p.japa108 === true,
      manual: clamp(p.manual),
      auto: clamp(p.auto),
      pushpa: clamp(p.pushpa),
    };
  } catch {
    return empty();
  }
}

function write(next: Shape) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

function clamp(n: unknown): number {
  const v = typeof n === 'number' ? n : 0;
  if (!Number.isFinite(v) || v <= 0) return 0;
  return Math.min(FREE_PUSHPA_LIMIT, Math.floor(v));
}

export function free108RoundUsed(kind: RoundKind): boolean {
  const s = read();
  if (kind === 'japa108') return s.japa108;
  return (kind === 'manual' ? s.manual : s.auto) >= FREE_PUSHPA_LIMIT;
}

export function markFree108RoundUsed(kind: RoundKind): void {
  const s = read();
  if (kind === 'japa108') s.japa108 = true;
  else if (kind === 'manual') s.manual = FREE_PUSHPA_LIMIT;
  else s.auto = FREE_PUSHPA_LIMIT;
  write(s);
}

export function readFreeCounterUsed(kind: 'manual' | 'auto'): number {
  const s = read();
  return kind === 'manual' ? s.manual : s.auto;
}

/** Adds toward the one free 108. Does not go backwards. */
export function addFreeCounterUsed(kind: 'manual' | 'auto', delta: number): number {
  if (delta <= 0) return readFreeCounterUsed(kind);
  const s = read();
  const next = Math.min(FREE_PUSHPA_LIMIT, (kind === 'manual' ? s.manual : s.auto) + delta);
  if (kind === 'manual') s.manual = next;
  else s.auto = next;
  write(s);
  return next;
}

export function readPushpaOffered(): number {
  return read().pushpa;
}

export function addPushpaOffered(delta = 1): number {
  if (delta <= 0) return readPushpaOffered();
  const s = read();
  s.pushpa = Math.min(FREE_PUSHPA_LIMIT, s.pushpa + delta);
  write(s);
  return s.pushpa;
}
