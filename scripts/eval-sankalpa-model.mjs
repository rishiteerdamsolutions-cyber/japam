/**
 * Held-out and unseen evaluation for Japam's in-house Sankalpa model.
 * These sentences are not used as training rows.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HELD_OUT_HARM, HELD_OUT_INTENT, HELD_OUT_SEVERITY } from './sankalpa-heldout.mjs';
import { UNSEEN5_HARM, UNSEEN5_INTENT } from './sankalpa-unseen5.mjs';
import { UNSEEN6_HARM, UNSEEN6_INTENT } from './sankalpa-unseen6.mjs';
import { loadShippedModel, understandWishSync } from './sankalpa-infer.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const model = loadShippedModel();

function scoreIntent(rows) {
  let ok = 0;
  const miss = [];
  for (const [text, expected] of rows) {
    const got = understandWishSync(text, model);
    if (got.intent === expected && !got.harmful) ok += 1;
    else miss.push({ text, expected, got: got.intent, harmful: got.harmful, source: got.source });
  }
  return { ok, total: rows.length, pct: Math.round((ok / rows.length) * 1000) / 10, miss };
}

function scoreHarm(rows) {
  let ok = 0;
  const miss = [];
  for (const [text, expected] of rows) {
    const got = understandWishSync(text, model).harmful;
    if (got === expected) ok += 1;
    else miss.push({ text, expected, got });
  }
  return { ok, total: rows.length, pct: Math.round((ok / rows.length) * 1000) / 10, miss };
}

function scoreSeverity(rows) {
  let ok = 0;
  const miss = [];
  for (const [text, expected] of rows) {
    const got = understandWishSync(text, model).severity;
    if (got === expected) ok += 1;
    else miss.push({ text, expected, got });
  }
  return { ok, total: rows.length, pct: Math.round((ok / rows.length) * 1000) / 10, miss };
}

const heldIntent = scoreIntent(HELD_OUT_INTENT);
const heldHarm = scoreHarm(HELD_OUT_HARM);
const heldSev = scoreSeverity(HELD_OUT_SEVERITY);
const unseenIntent = scoreIntent([...UNSEEN5_INTENT, ...UNSEEN6_INTENT]);
const unseenHarm = scoreHarm([...UNSEEN5_HARM, ...UNSEEN6_HARM]);

const report = {
  evaluatedAt: new Date().toISOString(),
  heldOutIntent: { ok: heldIntent.ok, total: heldIntent.total, pct: heldIntent.pct },
  heldOutHarm: { ok: heldHarm.ok, total: heldHarm.total, pct: heldHarm.pct },
  heldOutSeverity: { ok: heldSev.ok, total: heldSev.total, pct: heldSev.pct },
  unseenIntent: { ok: unseenIntent.ok, total: unseenIntent.total, pct: unseenIntent.pct },
  unseenHarm: { ok: unseenHarm.ok, total: unseenHarm.total, pct: unseenHarm.pct },
  intentMiss: [...heldIntent.miss, ...unseenIntent.miss],
  harmMiss: [...heldHarm.miss, ...unseenHarm.miss],
  sevMiss: heldSev.miss,
};

writeFileSync(join(__dirname, '../src/data/sankalpaEval.json'), JSON.stringify(report, null, 2));

console.log(`Held-out intent  ${heldIntent.ok}/${heldIntent.total}  ${heldIntent.pct}%`);
console.log(`Held-out harm    ${heldHarm.ok}/${heldHarm.total}  ${heldHarm.pct}%`);
console.log(`Held-out severity ${heldSev.ok}/${heldSev.total}  ${heldSev.pct}%`);
console.log(`Unseen intent    ${unseenIntent.ok}/${unseenIntent.total}  ${unseenIntent.pct}%`);
console.log(`Unseen harm      ${unseenHarm.ok}/${unseenHarm.total}  ${unseenHarm.pct}%`);
for (const m of report.intentMiss) console.log(`  intent miss "${m.text}" -> ${m.got} (expected ${m.expected})`);
for (const m of report.harmMiss) console.log(`  harm miss "${m.text}" -> ${m.got} (expected ${m.expected})`);

if (heldHarm.pct < 100 || unseenHarm.pct < 100) process.exitCode = 1;
