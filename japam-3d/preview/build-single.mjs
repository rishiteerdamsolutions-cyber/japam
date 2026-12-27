// Packs the preview, the runtime and its pictures into one file that opens with a double click: node preview/build-single.mjs
// The landing-page lobbies have their own file: node preview/build-single.mjs lobbies
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), LOBBIES = process.argv[2] === 'lobbies', PAGE = path.join(ROOT, LOBBIES ? 'preview/lobbies.html' : 'preview/index.html'), OUT = path.join(ROOT, LOBBIES ? 'japam-3d-lobbies.html' : 'japam-3d-worlds.html'), mods = new Map();
const pairs = (list, sep) => list.split(',').map((s) => s.trim()).filter(Boolean).map((s) => { const [a, b = a] = s.split(/\s+as\s+/); return sep(a, b); });

/** Turn one module into a function body: imports become lookups, exports become live getters. */
function convert(src, dir) {
  const out = [], ref = (spec) => { const p = path.resolve(dir, spec); load(p); return `__need(${JSON.stringify(path.relative(ROOT, p))})`; }, give = (name, expr) => out.push(`${JSON.stringify(name)}:()=>${expr}`);
  let star = '';
  src = src
    .replace(/^import\s*\*\s*as\s+(\w+)\s+from\s*['"]([^'"]+)['"];?/gm, (_, n, s) => `const ${n}=${ref(s)};`)
    .replace(/^import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?/gm, (_, l, s) => `const {${pairs(l, (a, b) => `${a}:${b}`)}}=${ref(s)};`)
    .replace(/^export\s*\*\s*from\s*['"]([^'"]+)['"];?/gm, (_, s) => { star += `__star(__out,${ref(s)});`; return ''; })
    .replace(/^export\s+default\s+(async\s+function|function|class)\s+(\w+)/gm, (_, k, n) => { give('default', n); return `${k} ${n}`; })
    .replace(/^export\s+default\s+/gm, () => { give('default', '__default'); return 'const __default='; })
    .replace(/(^|;[ \t]*)export\s+((?:async\s+)?function\*?|class)\s+(\w+)/gm, (_, pre, k, n) => { give(n, n); return `${pre}${k} ${n}`; })
    .replace(/^export\s+(const|let)\s+([^\n]+)/gm, (_, k, rest) => { for (const n of declared(rest)) give(n, n); return `${k} ${rest}`; })
    .replace(/(^|;|\})export\s*\{([^}]+)\};?/gm, (_, pre, l) => { pairs(l, (a, b) => give(b, a)); return pre; })
    .replace(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g, (_, s) => `Promise.resolve().then(()=>${ref(s)})`)
    .replace(/import\.meta\.url/g, 'document.baseURI');
  if (/^\s*(import|export)\b/m.test(src)) throw new Error('Unhandled import or export in ' + dir + ': ' + src.match(/^\s*(import|export)\b.*/m)[0].slice(0, 120));
  return `__live(__out,{${out.join(',')}});${star}\n${src}`;
}
/** Names declared by `a = 1, b = f(x, y)`: only commas outside brackets and strings separate them. */
function declared(s) {
  const names = []; let depth = 0, want = true, q = '';
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; continue; } if (want) { const m = /^\s*([A-Za-z_$][\w$]*)\s*=/.exec(s.slice(i)); if (!m) break; names.push(m[1]); i += m[0].length - 1; want = false; continue; } if ('\'"`'.includes(c)) q = c; else if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth--; else if (c === '/' && s[i + 1] === '/') break; else if (!depth && c === ';') break; else if (!depth && c === ',') want = true; }
  return names;
}
function load(p) { const id = path.relative(ROOT, p); if (mods.has(id)) return; mods.set(id, ''); mods.set(id, convert(fs.readFileSync(p, 'utf8'), path.dirname(p))); }

const html = fs.readFileSync(PAGE, 'utf8'), m = /<script type="module">([\s\S]*?)<\/script>/.exec(html);
mods.set('main', ''); mods.set('main', convert(m[1].trim(), path.join(ROOT, 'preview')));
const names = [...fs.readFileSync(path.join(ROOT, 'runtime/Japam3D.js'), 'utf8').matchAll(/import\('\.\.\/scenes\/([\w-]+)\//g)].length, PIC = {};
const pics = (key, dir, ok = () => true) => { for (const f of fs.readdirSync(path.join(ROOT, 'assets', dir)).sort()) if (f.endsWith('.webp') && ok(f)) PIC[`${key}/${f.slice(0, -5)}`] = 'data:image/webp;base64,' + fs.readFileSync(path.join(ROOT, 'assets', dir, f)).toString('base64'); };
const used = html;
const statues = (re) => { for (const f of fs.readdirSync(path.join(ROOT, 'assets/models')).sort()) if (re.test(f)) PIC['s/' + f.slice(7, -7)] = 'data:application/octet-stream;base64,' + fs.readFileSync(path.join(ROOT, 'assets/models', f)).toString('base64'); };
if (LOBBIES) { pics('p', 'posters', (f) => f.startsWith('lobby-')); statues(/^statue-(shankara|ramanuja|madhva)(-lite)?\.bin\.gz$/); }
else statues(/^statue-(?!shankara|ramanuja|madhva)[a-z]+\.bin\.gz$/); // the murtis; their light copies are left out to keep this file small
if (!LOBBIES) pics('p', 'posters', (f) => used.includes(`'${f.slice(0, -5)}'`)); if (!LOBBIES) { pics('d', 'textures/deities'); pics('m', 'textures/murtis', (f) => /^\d+\.webp$/.test(f)); }
const boot = `const __defs={},__made={},__live=(o,g)=>{for(const k in g)Object.defineProperty(o,k,{get:g[k],enumerable:true,configurable:true})},__star=(o,f)=>{for(const k of Object.keys(f))if(k!=='default'&&!(k in o))Object.defineProperty(o,k,{get:()=>f[k],enumerable:true})},__need=(id)=>{if(!__made[id]){const o=__made[id]={};__defs[id](o)}return __made[id]};\n`;
const code = boot + [...mods].map(([id, body]) => `__defs[${JSON.stringify(id)}]=(__out)=>{'use strict';\n${body}\n};`).join('\n') + `\n__need('main');`;
const safe = (s) => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
{ const song = !LOBBIES && fs.readFileSync(path.join(ROOT, 'runtime/destinations.js'), 'utf8').match(/music: '([^']+)'/)?.[1]; if (song) PIC['a/music'] = `data:audio/${{ m4a: 'mp4', mp3: 'mpeg' }[song.split('.').pop()] || song.split('.').pop()};base64,` + fs.readFileSync(path.join(ROOT, 'assets/audio', song)).toString('base64'); } // the music of Salokyam, once it is there
for (const [i, f] of ['temple-bell-1.m4a', 'temple-bell-2.m4a', 'temple-bell-3.m4a'].entries()) if (!LOBBIES) PIC['a/bell' + i] = 'data:audio/mp4;base64,' + fs.readFileSync(path.join(ROOT, 'assets/audio', f)).toString('base64');
fs.writeFileSync(OUT, html.replace(m[0], () => `<script>const PIC=${JSON.stringify(PIC)};</script>\n<script type="module">\n${safe(code)}\n</script>`));
console.log(`${path.basename(OUT)}: ${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB, ${mods.size} modules, ${names} worlds, ${Object.keys(PIC).length} pictures`);
