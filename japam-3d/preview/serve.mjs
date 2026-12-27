// Preview server for this folder only. Japam does not need it. Run: npm run preview
// It mimics Japam's addresses: /japam-3d/ is this folder, /kids-world/ is the kids page, and the kids API answers with made-up families.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = +process.env.PORT || 5180;
const MEDIA = process.env.KIDS_MEDIA && path.resolve(process.env.KIDS_MEDIA); // optional: your "VIRTUAL WORLD FOR KIDS" folder, for its songs and logo
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const inside = (dir, rel) => { const p = path.resolve(dir, '.' + path.posix.normalize('/' + rel)); return p === dir || p.startsWith(dir + path.sep) ? p : null; };
const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); };
export const calls = [];
http.createServer((req, res) => {
  let url; try { url = decodeURIComponent(req.url.split('?')[0]); } catch { return send(res, 400, '{}'); }
  if (url.startsWith('/api/kids-world/') && req.method === 'POST') {
    let body = ''; req.on('data', (d) => { if (body.length < 1e4) body += d; }); req.on('end', () => { let json = null; try { json = JSON.parse(body); } catch { /* logged as null */ } calls.push({ url, auth: req.headers.authorization, json }); if (calls.length > 50) calls.shift(); send(res, 200, JSON.stringify({ ok: true, members: [{ id: 'demo', n: 'Meera', f: 'Iyer', c: 0x8a4de8, av: '👧', day: 4, doneCount: 3, stage: 'ratha' }] })); }); return;
  }
  if (url === '/api/calls') return send(res, 200, JSON.stringify(calls));
  if (url === '/') { res.writeHead(302, { location: '/japam-3d/preview/' }); return res.end(); }
  const tries = url.startsWith('/japam-3d/') ? [inside(ROOT, url.slice(10))] : url.startsWith('/kids-world/') ? [inside(path.join(ROOT, 'kids-world'), url.slice(12)), MEDIA && inside(MEDIA, url.slice(12))] : [];
  const file = tries.filter(Boolean).map((p) => (url.endsWith('/') ? path.join(p, 'index.html') : p)).find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
  if (!file) return send(res, 404, 'Not found', 'text/plain');
  const type = TYPES[path.extname(file)] || 'application/octet-stream', size = fs.statSync(file).size, m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  if (m && +m[1] < size) { const a = +m[1], b = m[2] ? Math.min(+m[2], size - 1) : size - 1; res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1, 'accept-ranges': 'bytes' }); return fs.createReadStream(file, { start: a, end: b }).pipe(res); }
  res.writeHead(200, { 'content-type': type, 'content-length': size, 'accept-ranges': 'bytes', 'cache-control': 'no-store' }); fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`Japam 3D preview: http://localhost:${PORT}\nOn a phone on the same Wi-Fi, use this computer's address instead of localhost.`));
