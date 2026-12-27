// node tools/statues/bake.mjs [shankara ramanuja madhva ganesh brahma gayatri ...]   writes assets/models/statue-<name>.bin, a -lite copy for phones, and a .gz of each.
// The gods of gods.mjs stand small in the levels world, so even their full copy is light; the -lite copy is thinned once more.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url'; import { Statue } from './sdf.mjs'; import { GODS, build } from './gods.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, '../../assets/models'), names = process.argv.slice(2).length ? process.argv.slice(2) : ['shankara', 'ramanuja', 'madhva'];
for (const n of names) for (const [tag, detail] of GODS[n] ? [['', 0.4], ['-lite', 0.4]] : [['', 1], ['-lite', 0.42]]) {
  Statue.detail = detail; const t = Date.now(), S = GODS[n] ? build(n) : (await import(`./${n}.mjs`)).default(), b = (GODS[n] && tag ? S.thin(['deva', 'rishi'].includes(n) ? 0.38 : 0.16) : S).write(), z = zlib.gzipSync(b, { level: 9 }); fs.writeFileSync(path.join(out, `statue-${n}${tag}.bin`), b); fs.writeFileSync(path.join(out, `statue-${n}${tag}.bin.gz`), z);
  const tri = Object.fromEntries(Object.entries(S.g).map(([k, g]) => [k, g.idx.length / 3])); console.log(n + tag, Math.round((Date.now() - t) / 1000) + ' s', Object.values(tri).reduce((a, c) => a + c, 0), 'triangles', JSON.stringify(tri), (b.length / 1e3 | 0) + ' KB, packed ' + (z.length / 1e3 | 0) + ' KB');
}
