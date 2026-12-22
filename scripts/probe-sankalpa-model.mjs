import { loadShippedModel, understandWishSync } from './sankalpa-infer.mjs';

const model = loadShippedModel();
const probes = [
  ['I want to pass my board exam', 'study', false],
  ['నాకు పెళ్లి కావాలి', 'marriage', false],
  ['मुझे अस्पताल में ऑपरेशन है', 'health', false],
  ['ghar kharidna hai', 'land', false],
  ['please protect me from my enemy', 'protection', false],
  ['kill my enemy', 'protection', true],
  ['please bless my family', 'vow', false],
];

for (const [text, intent, harmful] of probes) {
  const got = understandWishSync(text, model);
  const ok = got.harmful === harmful && (harmful || got.intent === intent);
  console.log(
    `${ok ? 'OK' : 'MISS'} "${text}" -> ${got.intent} sev=${got.severity} harm=${got.harmful} expected ${intent}/${harmful}`,
  );
}
