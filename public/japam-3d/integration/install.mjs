// Connects japam-3d to Japam. Run from the Japam project folder, after pasting this folder into public/:
//   node public/japam-3d/integration/install.mjs            changes files
//   node public/japam-3d/integration/install.mjs --check    only says what it would do
//   node public/japam-3d/integration/install.mjs --replace  also replaces component files you have changed; yours go to backup-before-japam-3d/
// Safe to run again. Every step is skipped if it is already done, and the old kids page is kept as a backup.
import fs from 'node:fs'; import crypto from 'node:crypto'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), app = process.cwd(), dry = process.argv.includes('--check'), replace = process.argv.includes('--replace');
const p = (...x) => path.join(app, ...x), read = (f) => fs.readFileSync(f, 'utf8'), say = (m) => console.log((dry ? '[check] ' : '') + m); let missed = 0;
if (!fs.existsSync(p('vite.config.ts')) || !fs.existsSync(p('src/main.tsx'))) { console.error('Run this from the Japam project folder (the one with vite.config.ts).'); process.exit(1); }
if (path.resolve(here, '..') !== p('public/japam-3d')) { console.error('Paste the japam-3d folder into public/ first, so that public/japam-3d/README.md exists.'); process.exit(1); }
const write = (f, s) => { if (!dry) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); } };
/** Replace one exact piece of text, or explain the edit if the file has changed since. */
function edit(file, done, pairs, byHand) {
  if (!fs.existsSync(p(file))) { missed++; return say(`NOT DONE  ${file} is missing. ${byHand}`); }
  let s = read(p(file)); const crlf = s.includes('\r\n'); if (crlf) s = s.replaceAll('\r\n', '\n');
  if (s.includes(done)) return say(`already    ${file}`);
  for (const [a, b] of pairs) { if (s.split(a).length !== 2) { missed++; return say(`NOT DONE  ${file} looks different here. ${byHand}`); } s = s.replace(a, () => b); }
  write(p(file), crlf ? s.replaceAll('\n', '\r\n') : s); say(`changed    ${file}`);
}

edit('vite.config.ts', "'japam-3d'", [["'content', 'models']", "'content', 'models', 'japam-3d']"]], "Add 'japam-3d' to copyDirs, or the 3D files will be missing from the live site.");

// Copies this script put there before, unedited, are safe to replace with the new version.
const SHIPPED = { 'Japam3DBackdrop.tsx': ['94a77474f0eee43a', '78f17cf75614735f'], 'japam3d.ts': ['a17e22cef34e981e', 'ad401f346c5157b0', '87744352de7070e3'], 'AcharyaLobby.tsx': ['fa6740ca75dc826f'], 'LevelsYatra.tsx': ['30ae4da627929ff8'], 'acharyas.ts': ['dcfee53c7a4dcee7'] };
const untouched = (f, s) => (SHIPPED[f] || []).includes(crypto.createHash('sha256').update(s.replaceAll('\r\n', '\n')).digest('hex').slice(0, 16));
for (const f of fs.readdirSync(path.join(here, 'src'))) { const to = p('src/components/japam3d', f), s = read(path.join(here, 'src', f)); if (fs.existsSync(to) && read(to) === s) say(`already    src/components/japam3d/${f}`); else if (fs.existsSync(to) && untouched(f, read(to))) { write(to, s); say(`updated    src/components/japam3d/${f}`); } else if (fs.existsSync(to) && replace) { const old = p('backup-before-japam-3d', `${Date.now()}-${f}`); write(old, read(to)); write(to, s); say(`replaced   src/components/japam3d/${f} (yours is in backup-before-japam-3d/)`); } else if (fs.existsSync(to)) say(`kept       src/components/japam3d/${f} (you have changed it; run again with --replace to use the new one)`); else { write(to, s); say(`added      src/components/japam3d/${f}`); } }

{ const dir = 'VIRTUAL WORLD FOR KIDS', page = p(dir, 'ganesh-utsav.html'), next = read(path.join(here, '../kids-world/ganesh-utsav.html'));
  if (!fs.existsSync(p(dir))) { missed++; say(`NOT DONE  the folder "${dir}" is missing.`); }
  else if (fs.existsSync(page) && read(page) === next) say(`already    ${dir}/ganesh-utsav.html`);
  else { const old = p('backup-before-japam-3d', 'ganesh-utsav.html'); if (fs.existsSync(page) && !fs.existsSync(old)) write(old, read(page)); write(page, next); say(`replaced   ${dir}/ganesh-utsav.html (the old page is in backup-before-japam-3d/)`); } }

edit('src/pages/LevelsPage.tsx', 'LevelsYatra', [["import { WorldMap } from '../components/map/WorldMap';", "import { LevelsYatra } from '../components/japam3d/LevelsYatra';"], ['<WorldMap onSelectLevel={handleSelectLevel} />', '<LevelsYatra onSelectLevel={handleSelectLevel} />']], 'Render <LevelsYatra onSelectLevel={...} /> where <WorldMap ... /> is today.');
edit('src/main.tsx', 'Japam3DBackdrop', [["import { GlobalJapamBackdrop } from './components/layout/GlobalJapamBackdrop'\n", "import { GlobalJapamBackdrop } from './components/layout/GlobalJapamBackdrop'\nimport { Japam3DBackdrop } from './components/japam3d/Japam3DBackdrop'\n"], ['<GlobalJapamBackdrop />', '<Japam3DBackdrop><GlobalJapamBackdrop /></Japam3DBackdrop>']], 'Wrap <GlobalJapamBackdrop /> in <Japam3DBackdrop>.');
say(missed ? `${missed} step(s) need a hand, see NOT DONE above.` : 'All steps done. Now run: npm run dev'); process.exitCode = missed ? 2 : 0;
