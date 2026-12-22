/**
 * Japam in-house Sankalpa matcher.
 * Hybrid of an owned lexicon and a Naive Bayes model trained in this repo.
 */

export type SankalpaIntent =
  | 'obstacles'
  | 'study'
  | 'wealth'
  | 'marriage'
  | 'harmony'
  | 'children'
  | 'health'
  | 'protection'
  | 'courage'
  | 'career'
  | 'vow'
  | 'delay'
  | 'confusion'
  | 'peace'
  | 'guru'
  | 'land'
  | 'court';

export type SankalpaSeverity = 1 | 2 | 3 | 4;

type NbModel = {
  classes: string[];
  vocab: string[];
  logPrior: Record<string, number>;
  logProb: Record<string, number[]>;
};

type SankalpaModelFile = {
  version: number;
  intent: NbModel;
  severity: NbModel;
  harm: NbModel;
};

type SankalpaLexiconFile = {
  intents: SankalpaIntent[];
  intentPriority: Record<string, number>;
  intentTerms: Record<string, string[]>;
  severityTerms: Record<string, string[]>;
  harmTerms: string[];
  safeProtection: string[];
};

export type SankalpaUnderstanding = {
  intent: SankalpaIntent;
  severity: SankalpaSeverity;
  harmful: boolean;
  intentMargin: number;
  severityMargin: number;
};

let cached: {
  model: SankalpaModelFile;
  lexicon: SankalpaLexiconFile;
  intentIndex: Map<string, number>;
  severityIndex: Map<string, number>;
  harmIndex: Map<string, number>;
} | null = null;

function vocabIndex(model: NbModel): Map<string, number> {
  return new Map(model.vocab.map((f, i) => [f, i]));
}

async function loadModel() {
  if (cached) return cached;
  const [modelMod, lexMod] = await Promise.all([
    import('../data/sankalpaModel.json'),
    import('../data/sankalpaLexicon.json'),
  ]);
  const model = (modelMod.default ?? modelMod) as SankalpaModelFile;
  const lexicon = (lexMod.default ?? lexMod) as SankalpaLexiconFile;
  cached = {
    model,
    lexicon,
    intentIndex: vocabIndex(model.intent),
    severityIndex: vocabIndex(model.severity),
    harmIndex: vocabIndex(model.harm),
  };
  return cached;
}

export function normalizeWish(text: string): string {
  return String(text || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function wishFeatures(text: string): string[] {
  const n = normalizeWish(text);
  const out: string[] = [];
  if (!n) return out;
  for (const tok of n.split(' ').filter(Boolean)) {
    out.push(`w:${tok}`);
    if (tok.length >= 3) {
      for (let i = 0; i <= tok.length - 3; i++) out.push(`c:${tok.slice(i, i + 3)}`);
    }
  }
  return out;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function latinTokenMatch(tok: string, term: string): boolean {
  if (tok === term) return true;
  if (term.length < 3) return false;
  return tok === `${term}s` || tok === `${term}es` || tok === `${term}ing` || tok === `${term}ed`;
}

export function wishHasTerm(text: string, term: string): boolean {
  const n = normalizeWish(text);
  const t = normalizeWish(term);
  if (!n || !t) return false;
  if (/^[a-z0-9]+(?: [a-z0-9]+)*$/.test(t)) {
    if (t.includes(' ')) {
      const re = new RegExp(`(?:^|\\s)${escapeRegExp(t)}(?:\\s|$)`);
      return re.test(n);
    }
    return n.split(' ').some((tok) => latinTokenMatch(tok, t));
  }
  if (t.length <= 3) {
    return n.split(' ').some((tok) => tok === t);
  }
  return n.includes(t);
}

function matchHarm(text: string, lexicon: SankalpaLexiconFile): boolean {
  const harmful = lexicon.harmTerms.some((term) => wishHasTerm(text, term));
  if (!harmful) return false;
  const safe = lexicon.safeProtection.some((term) => wishHasTerm(text, term));
  const violent = ['kill', 'murder', 'die', 'dead', 'suffer', 'curse', 'destroy', 'ruin', 'revenge', 'చంప', 'हत्या', 'मार'].some(
    (term) => wishHasTerm(text, term) || normalizeWish(text).includes(normalizeWish(term)),
  );
  return !(safe && !violent);
}

function matchIntent(text: string, lexicon: SankalpaLexiconFile): SankalpaIntent | null {
  let best: SankalpaIntent | null = null;
  let bestHits = 0;
  let bestScore = 0;
  for (const intent of lexicon.intents) {
    let hits = 0;
    let score = 0;
    for (const term of lexicon.intentTerms[intent] ?? []) {
      if (wishHasTerm(text, term)) {
        hits += 1;
        score += Math.max(2, normalizeWish(term).length);
      }
    }
    const better =
      hits > bestHits ||
      (hits === bestHits && hits > 0 && (lexicon.intentPriority[intent] ?? 0) > (best ? lexicon.intentPriority[best] ?? 0 : 0)) ||
      (hits === bestHits &&
        hits > 0 &&
        (lexicon.intentPriority[intent] ?? 0) === (best ? lexicon.intentPriority[best] ?? 0 : 0) &&
        score > bestScore);
    if (better) {
      best = intent;
      bestHits = hits;
      bestScore = score;
    }
  }
  if (
    (best === 'career' || best === 'health') &&
    (wishHasTerm(text, 'paise') || wishHasTerm(text, 'पैसे') || wishHasTerm(text, 'paisa') || wishHasTerm(text, 'bill')) &&
    (wishHasTerm(text, 'nahi hain') || wishHasTerm(text, 'नहीं हैं') || wishHasTerm(text, 'bharne'))
  ) {
    return 'wealth';
  }
  if (
    best === 'career' &&
    (wishHasTerm(text, 'himmat') || wishHasTerm(text, 'ghabrahat') || wishHasTerm(text, 'presentation'))
  ) {
    return wishHasTerm(text, 'shaant') || wishHasTerm(text, 'peace') ? 'peace' : 'courage';
  }
  if (
    best === 'children' &&
    (wishHasTerm(text, 'admission') ||
      wishHasTerm(text, 'एडमिशन') ||
      wishHasTerm(text, 'exam') ||
      wishHasTerm(text, 'school') ||
      wishHasTerm(text, 'college') ||
      wishHasTerm(text, 'degree') ||
      wishHasTerm(text, 'marks'))
  ) {
    return 'study';
  }
  if (best === 'marriage' && wishHasTerm(text, 'fight')) return 'harmony';
  if (
    best === 'marriage' &&
    (wishHasTerm(text, 'husband') || wishHasTerm(text, 'wife') || wishHasTerm(text, 'divorce'))
  ) {
    return 'harmony';
  }
  if (wishHasTerm(text, 'dar nikal') || wishHasTerm(text, 'himmat') || wishHasTerm(text, 'हिम्मत')) {
    if (best === 'protection' || best === 'courage' || best == null) return 'courage';
  }
  if (
    (best === 'land' || best === 'career') &&
    (wishHasTerm(text, 'nazar') ||
      wishHasTerm(text, 'नज़र') ||
      wishHasTerm(text, 'नजर') ||
      wishHasTerm(text, 'hifazat') ||
      wishHasTerm(text, 'bachao') ||
      wishHasTerm(text, 'peecha') ||
      wishHasTerm(text, 'डर') ||
      wishHasTerm(text, 'darr') ||
      wishHasTerm(text, 'dar') ||
      wishHasTerm(text, 'fear')) &&
    !wishHasTerm(text, 'makan') &&
    !wishHasTerm(text, 'plot') &&
    !wishHasTerm(text, '2bhk') &&
    !wishHasTerm(text, 'own house') &&
    !wishHasTerm(text, 'buy')
  ) {
    return 'protection';
  }
  if (
    best === 'land' &&
    (wishHasTerm(text, 'shanti') || wishHasTerm(text, 'शांति') || wishHasTerm(text, 'peace') || wishHasTerm(text, 'sukh')) &&
    !wishHasTerm(text, 'makan') &&
    !wishHasTerm(text, 'मकान') &&
    !wishHasTerm(text, 'plot') &&
    !wishHasTerm(text, 'own house') &&
    !wishHasTerm(text, 'buy')
  ) {
    return wishHasTerm(text, 'shanti') || wishHasTerm(text, 'शांति') || wishHasTerm(text, 'peace') ? 'peace' : 'vow';
  }
  return bestHits > 0 ? best : null;
}

function matchSeverity(text: string, lexicon: SankalpaLexiconFile): SankalpaSeverity | null {
  for (const level of [4, 3, 2] as const) {
    const terms = lexicon.severityTerms[String(level)] ?? [];
    if (terms.some((term) => wishHasTerm(text, term))) return level;
  }
  return null;
}

function predict(model: NbModel, index: Map<string, number>, text: string): { label: string; margin: number } {
  const feats = new Set(wishFeatures(text));
  let best = model.classes[0] ?? '';
  let bestScore = -Infinity;
  let second = -Infinity;
  for (const c of model.classes) {
    let s = model.logPrior[c] ?? 0;
    const row = model.logProb[c] ?? [];
    for (const f of feats) {
      const idx = index.get(f);
      if (idx == null) continue;
      s += row[idx] ?? 0;
    }
    if (s > bestScore) {
      second = bestScore;
      bestScore = s;
      best = c;
    } else if (s > second) {
      second = s;
    }
  }
  return { label: best, margin: bestScore - (Number.isFinite(second) ? second : bestScore - 1) };
}

export async function understandWish(text: string): Promise<SankalpaUnderstanding> {
  const loaded = await loadModel();
  const intentPred = predict(loaded.model.intent, loaded.intentIndex, text);
  const sevPred = predict(loaded.model.severity, loaded.severityIndex, text);
  const lexIntent = matchIntent(text, loaded.lexicon);
  const intent = (lexIntent ?? 'vow') as SankalpaIntent;
  const severity = matchSeverity(text, loaded.lexicon) ?? 1;
  return {
    intent,
    severity,
    harmful: matchHarm(text, loaded.lexicon),
    intentMargin: intentPred.margin,
    severityMargin: sevPred.margin,
  };
}
