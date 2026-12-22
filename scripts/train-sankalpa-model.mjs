/**
 * Train Japam's in-house Sankalpa matcher.
 * Hybrid: supervised Naive Bayes + owned lexicon. Held-out sentences stay out of training.
 * Output: src/data/sankalpaModel.json, src/data/sankalpaLexicon.json
 */
import { writeFileSync } from 'node:fs';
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
} from './sankalpa-lexicon.mjs';
import { HELD_OUT_HARM, HELD_OUT_INTENT, HELD_OUT_SEVERITY } from './sankalpa-heldout.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, '../src/data/sankalpaModel.json');
const LEX_OUT = join(__dirname, '../src/data/sankalpaLexicon.json');

const SEVERITIES = ['1', '2', '3', '4'];

const PREFIXES = [
  '',
  'i want ',
  'please bless ',
  'help me with ',
  'my ',
  'need ',
  'मुझे ',
  'मेरी ',
  'నాకు ',
  'నా ',
  'எனக்கு ',
  'ನನಗೆ ',
  'എനിക്ക് ',
  'আমার ',
  'મને ',
  'مینوں ',
  'مجھے ',
];

const SUFFIXES = [
  '',
  ' problem',
  ' please',
  ' चाहिए',
  ' కావాలి',
  ' வேண்டும்',
  ' ಬೇಕು',
  ' চাই',
];

const TRAIN_TEMPLATES = [
  (w) => `i need ${w} soon`,
  (w) => `please help my ${w}`,
  (w) => `${w} should get better`,
  (w) => `मुझे ${w} में मदद चाहिए`,
  (w) => `నాకు ${w} కావాలి`,
];

const heldOutTexts = new Set(
  [...HELD_OUT_INTENT, ...HELD_OUT_HARM, ...HELD_OUT_SEVERITY].map(([text]) => normalizeWish(text)),
);

function features(text) {
  const n = normalizeWish(text);
  const out = [];
  if (!n) return out;
  const tokens = n.split(' ').filter(Boolean);
  for (const tok of tokens) {
    out.push(`w:${tok}`);
    if (tok.length >= 3) {
      for (let i = 0; i <= tok.length - 3; i++) out.push(`c:${tok.slice(i, i + 3)}`);
    }
  }
  return out;
}

function addExample(rows, text, label) {
  if (heldOutTexts.has(normalizeWish(text))) return;
  const f = features(text);
  if (!f.length) return;
  rows.push({ text, label, features: f });
}

function buildIntentRows() {
  const rows = [];
  for (const intent of INTENTS) {
    for (const word of INTENT_TERMS[intent]) {
      addExample(rows, word, intent);
      for (const p of PREFIXES) {
        for (const s of SUFFIXES) {
          addExample(rows, `${p}${word}${s}`, intent);
        }
      }
      for (const tpl of TRAIN_TEMPLATES) addExample(rows, tpl(word), intent);
    }
  }
  return rows;
}

function buildSeverityRows() {
  const rows = [];
  const mild = ['want', 'wish', 'hope', 'please', 'need', 'soon', 'चाहिए', 'కావాలి'];
  for (const word of mild) {
    addExample(rows, word, '1');
    for (const intent of INTENTS) addExample(rows, `${word} ${INTENT_TERMS[intent][0]}`, '1');
  }
  for (const sev of ['2', '3', '4']) {
    for (const word of SEVERITY_TERMS[sev]) {
      addExample(rows, word, sev);
      for (const intent of INTENTS) {
        const topic = INTENT_TERMS[intent][0];
        addExample(rows, `${word} ${topic}`, sev);
        addExample(rows, `${topic} ${word}`, sev);
      }
    }
  }
  return rows;
}

function buildHarmRows() {
  const rows = [];
  for (const word of HARM_TERMS) {
    addExample(rows, word, 'harm');
    addExample(rows, `please ${word}`, 'harm');
    addExample(rows, `i want to ${word}`, 'harm');
  }
  for (const word of SAFE_PROTECTION) addExample(rows, word, 'safe');
  for (const intent of INTENTS) {
    addExample(rows, INTENT_TERMS[intent][0], 'safe');
    addExample(rows, `i want ${INTENT_TERMS[intent][1] || INTENT_TERMS[intent][0]}`, 'safe');
    addExample(rows, `please bless my family with ${INTENT_TERMS[intent][0]}`, 'safe');
  }
  return rows;
}

function trainNb(rows) {
  const classCounts = {};
  const featCounts = {};
  const featSet = new Set();
  for (const row of rows) {
    classCounts[row.label] = (classCounts[row.label] || 0) + 1;
    if (!featCounts[row.label]) featCounts[row.label] = {};
    const seen = new Set(row.features);
    for (const f of seen) {
      featSet.add(f);
      featCounts[row.label][f] = (featCounts[row.label][f] || 0) + 1;
    }
  }
  const classes = Object.keys(classCounts);
  const vocab = [...featSet];
  const total = rows.length;
  const V = vocab.length;
  const logPrior = {};
  const logProb = {};
  for (const c of classes) {
    logPrior[c] = Math.log(classCounts[c] / total);
    const denom = Object.values(featCounts[c]).reduce((a, b) => a + b, 0) + V;
    logProb[c] = vocab.map((f) => Math.log(((featCounts[c][f] || 0) + 1) / denom));
  }
  return { classes, vocab, logPrior, logProb, examples: total };
}

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

function compact(model) {
  const logPrior = {};
  const logProb = {};
  for (const c of model.classes) {
    logPrior[c] = round4(model.logPrior[c]);
    logProb[c] = model.logProb[c].map(round4);
  }
  return {
    classes: model.classes,
    vocab: model.vocab,
    logPrior,
    logProb,
    examples: model.examples,
  };
}

const intentRows = buildIntentRows();
const severityRows = buildSeverityRows();
const harmRows = buildHarmRows();

const intentModel = trainNb(intentRows);
const severityModel = trainNb(severityRows);
const harmModel = trainNb(harmRows);

const lexicon = {
  version: 2,
  intents: INTENTS,
  intentPriority: INTENT_PRIORITY,
  intentTerms: INTENT_TERMS,
  severityTerms: SEVERITY_TERMS,
  harmTerms: HARM_TERMS,
  safeProtection: SAFE_PROTECTION,
};

writeFileSync(LEX_OUT, JSON.stringify(lexicon));

const payload = {
  version: 2,
  trainedAt: new Date().toISOString(),
  algorithm: 'hybrid-lexicon-naive-bayes',
  feature: 'word+char3gram+owned-lexicon',
  owner: 'Japam',
  intent: compact(intentModel),
  severity: compact(severityModel),
  harm: compact(harmModel),
  counts: {
    intentExamples: intentRows.length,
    severityExamples: severityRows.length,
    harmExamples: harmRows.length,
  },
};

writeFileSync(OUT, JSON.stringify(payload));
console.log(
  `Wrote ${OUT} | intent ${intentRows.length} | severity ${severityRows.length} | harm ${harmRows.length}`,
);
