import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  INTENTS,
  INTENT_PRIORITY,
  INTENT_TERMS,
  SEVERITY_TERMS,
  HARM_TERMS,
  SAFE_PROTECTION,
  normalizeWish,
  wishHasTerm,
  matchHarm,
  matchIntent,
  matchSeverity,
} from './sankalpa-lexicon.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));

export function loadShippedModel() {
  const model = JSON.parse(readFileSync(join(__dirname, '../src/data/sankalpaModel.json'), 'utf8'));
  return model;
}

function features(text) {
  const n = normalizeWish(text);
  const out = [];
  if (!n) return out;
  for (const tok of n.split(' ').filter(Boolean)) {
    out.push(`w:${tok}`);
    if (tok.length >= 3) {
      for (let i = 0; i <= tok.length - 3; i++) out.push(`c:${tok.slice(i, i + 3)}`);
    }
  }
  return out;
}

function predict(nb, text) {
  const index = new Map(nb.vocab.map((f, i) => [f, i]));
  const feats = new Set(features(text));
  let best = nb.classes[0] ?? '';
  let bestScore = -Infinity;
  let second = -Infinity;
  for (const c of nb.classes) {
    let s = nb.logPrior[c] ?? 0;
    for (const f of feats) {
      const idx = index.get(f);
      if (idx == null) continue;
      s += nb.logProb[c][idx] ?? 0;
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

export function understandWishSync(text, model = loadShippedModel()) {
  const harmful = matchHarm(text);
  const lexIntent = matchIntent(text);
  const intentPred = predict(model.intent, text);
  const intent = lexIntent || 'vow';
  const lexSev = matchSeverity(text);
  const sevPred = predict(model.severity, text);
  const severity = lexSev ?? 1;
  return {
    intent,
    severity,
    harmful,
    intentMargin: intentPred.margin,
    source: lexIntent ? 'lexicon' : 'nb',
  };
}

export {
  INTENTS,
  INTENT_PRIORITY,
  INTENT_TERMS,
  SEVERITY_TERMS,
  HARM_TERMS,
  SAFE_PROTECTION,
  wishHasTerm,
};
