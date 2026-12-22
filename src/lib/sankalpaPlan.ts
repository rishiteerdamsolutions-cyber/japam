import type { DeityId } from '../data/deities';
import type { SankalpaIntent, SankalpaSeverity, SankalpaUnderstanding } from './sankalpaModel';
import { normalizeWish } from './sankalpaModel';

export type SankalpaDeityTarget = {
  deityId: DeityId;
  target: number;
  done: number;
};

export type SankalpaPlan = {
  intent: SankalpaIntent;
  severity: SankalpaSeverity;
  reasonKey: string;
  duties: SankalpaDeityTarget[];
};

const SEVERITY_COUNT: Record<SankalpaSeverity, number> = {
  1: 1008,
  2: 11000,
  3: 21000,
  4: 51000,
};

function namedDeity(wish: string): DeityId | null {
  const n = normalizeWish(wish);
  if (/\bsai\b|साई|సాయి|சாய்/.test(n)) return 'saiBaba';
  if (/bramham|ब्रह्मम्|బ్రహ్మంగారు/.test(n)) return 'bramhamgaaru';
  if (/dattatreya|दत्त|దత్త/.test(n)) return 'dattatreya';
  if (/\bketu\b|केतु|కేతు/.test(n)) return 'ketu';
  return null;
}

function duty(deityId: DeityId, target: number): SankalpaDeityTarget {
  return { deityId, target, done: 0 };
}

export function buildSankalpaPlan(wish: string, understood: SankalpaUnderstanding): SankalpaPlan {
  const named = namedDeity(wish);
  const primaryCount = SEVERITY_COUNT[understood.severity];
  const companion = understood.severity >= 3 ? 1008 : 108;

  if (named) {
    return {
      intent: understood.intent,
      severity: understood.severity,
      reasonKey: `sankalpa.reason.${understood.intent}`,
      duties: [duty(named, named === 'ketu' ? 17000 : primaryCount)],
    };
  }

  const intent = understood.intent;
  let duties: SankalpaDeityTarget[];
  switch (intent) {
    case 'study':
      duties = [duty('saraswati', primaryCount), duty('ganesh', companion)];
      break;
    case 'wealth':
      duties = [duty('lakshmi', primaryCount), duty('narayana', companion)];
      break;
    case 'marriage':
      duties = [duty('shakthi', primaryCount), duty('ganesh', companion)];
      break;
    case 'harmony':
      duties = [duty('rama', primaryCount), duty('shakthi', companion)];
      break;
    case 'children':
      duties = [duty('krishna', primaryCount), duty('lakshmi', companion)];
      break;
    case 'health':
      duties = [duty('shiva', understood.severity >= 4 ? 125000 : primaryCount), duty('surya', companion)];
      break;
    case 'protection':
      duties = [duty('hanuman', primaryCount), duty('durga', companion)];
      break;
    case 'courage':
      duties = [duty('shanmukha', primaryCount), duty('hanuman', companion)];
      break;
    case 'career':
      duties = [duty('ganesh', primaryCount), duty('venkateswara', companion)];
      break;
    case 'obstacles':
      duties = [duty('ganesh', understood.severity >= 2 ? Math.max(primaryCount, 21000) : primaryCount)];
      break;
    case 'delay':
      duties = [duty('shani', 23000), duty('hanuman', companion)];
      break;
    case 'confusion':
      duties = [duty('rahu', 18000), duty('ganesh', companion)];
      break;
    case 'peace':
      duties = [duty('shiva', primaryCount)];
      break;
    case 'guru':
      duties = [duty('guru', primaryCount)];
      break;
    case 'land':
      duties = [duty('shanmukha', primaryCount), duty('lakshmi', companion)];
      break;
    case 'court':
      duties = [duty('ganesh', primaryCount), duty('durga', companion)];
      break;
    case 'vow':
    default:
      duties = [duty('venkateswara', primaryCount)];
      break;
  }

  return {
    intent,
    severity: understood.severity,
    reasonKey: `sankalpa.reason.${intent}`,
    duties,
  };
}

export function sankalpaProgress(duties: SankalpaDeityTarget[]): { done: number; target: number; pct: number } {
  const target = duties.reduce((s, d) => s + d.target, 0);
  const done = duties.reduce((s, d) => s + Math.min(d.done, d.target), 0);
  const pct = target <= 0 ? 0 : Math.min(100, Math.round((done / target) * 1000) / 10);
  return { done, target, pct };
}

export function currentSankalpaDuty(duties: SankalpaDeityTarget[]): SankalpaDeityTarget | null {
  return duties.find((d) => d.done < d.target) ?? null;
}
