// Winterklang auf dem PC: node tools/server.mjs [Port]
// 1. liefert das Spiel aus   2. holt über den mp3converter den Ton zu YouTube-Links
// Der Konverter liegt im Nachbarordner ../mp3converter (oder in der Umgebungsvariable MP3CONVERTER) und wird bei Bedarf gestartet.
import http from 'node:http';
import { spawn } from 'node:child_process';
import { randomInt, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { join, normalize, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = normalize(fileURLToPath(new URL('..', import.meta.url))), port = +(process.argv[2] || 8123);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.svg': 'image/svg+xml', '.wav': 'audio/wav' };
const APP = 'https://lesotix.github.io'; // die veröffentlichte Fassung darf den PC ebenfalls fragen

/* ---------- Kopplungscode: andere Geräte brauchen ihn einmal, dieser PC nicht ---------- */
const codeFile = fileURLToPath(new URL('.kopplung', import.meta.url));
let code = existsSync(codeFile) ? readFileSync(codeFile, 'utf8').trim() : '';
if (!/^\d{6}$/.test(code)) { code = String(randomInt(1e5, 1e6)); writeFileSync(codeFile, code); }
let wrong = 0, pauseTill = 0;
const isHome = q => /^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(q.socket.remoteAddress) && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(q.headers.host || '') && !q.headers['x-forwarded-for'] && !q.headers.forwarded;
function codeOk(q) {
  if (isHome(q)) return true; const c = String(q.headers['x-code'] || ''); if (!c || Date.now() < pauseTill) return false;
  if (c.length === 6 && timingSafeEqual(Buffer.from(c.replace(/[^\x20-\x7e]/g, '?')), Buffer.from(code))) { wrong = 0; return true; } if (++wrong >= 8) { wrong = 0; pauseTill = Date.now() + 6e4; } return false;
}
// Fremde Webseiten dürfen diesen PC nicht benutzen
const originOk = q => { const o = q.headers.origin; if (!o) return !/cross-site/.test(q.headers['sec-fetch-site'] || ''); return o === APP || o === `http://${q.headers.host}` || o === `https://${q.headers.host}`; };

/* ---------- mp3converter ---------- */
const convDir = process.env.MP3CONVERTER || join(root, '..', 'mp3converter'), OWN_PORT = 5017; let child = null, conv = process.env.MP3CONVERTER_URL || null, starting = null;
async function isConv(url) { try { const r = await fetch(url + '/api/jobs/winterklang', { signal: AbortSignal.timeout(1500) }); return r.status === 404 && 'error' in (await r.json()); } catch { return false; } }
async function converter() {
  if (conv && (await isConv(conv))) return conv; if (process.env.MP3CONVERTER_URL) return null;
  for (const p of [5000, OWN_PORT]) if (await isConv(`http://127.0.0.1:${p}`)) return (conv = `http://127.0.0.1:${p}`);
  return (starting ||= boot().finally(() => (starting = null)));
}
async function boot() {
  const py = [join(convDir, '.venv', 'Scripts', 'python.exe'), join(convDir, '.venv', 'bin', 'python')].find(existsSync); if (!py || !existsSync(join(convDir, 'app.py'))) return null;
  console.log('Starte den mp3converter …'); child = spawn(py, ['-m', 'flask', '--app', 'app', 'run', '--host', '127.0.0.1', '--port', String(OWN_PORT)], { cwd: convDir, stdio: 'ignore', windowsHide: true }); child.on('exit', () => (child = null)); child.on('error', () => (child = null));
  for (let i = 0; i < 60 && child; i++) { await new Promise(r => setTimeout(r, 500)); if (await isConv(`http://127.0.0.1:${OWN_PORT}`)) { console.log('mp3converter ist bereit.'); return (conv = `http://127.0.0.1:${OWN_PORT}`); } } return null;
}
const bye = () => { if (child) child.kill(); }; process.on('exit', bye); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit());
const present = () => !!process.env.MP3CONVERTER_URL || existsSync(join(convDir, 'app.py'));

const body = q => new Promise((ok, no) => { let s = ''; q.on('data', d => { s += d; if (s.length > 4000) { no(new Error('zu lang')); q.destroy(); } }); q.on('end', () => ok(s)); q.on('error', no); });
async function api(q, s, path) {
  const send = (c, o) => { s.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); s.end(JSON.stringify(o)); };
  if (!originOk(q)) return send(403, { error: 'Diese Seite darf den PC nicht benutzen.' });
  if (q.headers.origin === APP) { s.setHeader('access-control-allow-origin', APP); s.setHeader('vary', 'Origin'); }
  if (q.method === 'OPTIONS') { s.writeHead(204, { 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type, x-code', 'access-control-allow-private-network': 'true', 'access-control-allow-local-network': 'true' }); return s.end(); }
  if (!codeOk(q)) return send(401, { error: 'Der Kopplungscode stimmt nicht. Er steht am PC im Fenster von Winterklang.' });
  if (path === '/api/hier') return send(200, { winterklang: 1, converter: present(), why: present() ? '' : 'Der Ordner mp3converter wurde nicht gefunden.' });
  const job = path.match(/^\/api\/jobs\/([0-9a-f]{32})(\/file)?$/);
  if (!(job && q.method === 'GET') && !(path === '/api/jobs' && q.method === 'POST')) return send(404, { error: 'nicht gefunden' });
  const base = await converter(); if (!base) return send(503, { error: 'Der mp3converter lässt sich nicht starten. Starte ihn einmal über seine start.bat und probier es noch einmal.' });
  let r;
  if (path === '/api/jobs') { let d; try { d = JSON.parse(await body(q)); } catch { return send(400, { error: 'Ungültige Anfrage.' }); } r = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: String(d.url || ''), format: 'mp3', start: String(d.start ?? ''), end: String(d.end ?? '') }) }); }
  else r = await fetch(base + path);
  s.writeHead(r.status, { 'content-type': r.headers.get('content-type') || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(Buffer.from(await r.arrayBuffer()));
}

http.createServer(async (q, s) => {
  let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { s.writeHead(400); return s.end(); }
  if (p.startsWith('/api/')) return api(q, s, p).catch(() => { if (!s.headersSent) s.writeHead(502, { 'content-type': 'application/json' }); s.end('{"error":"Der mp3converter antwortet nicht."}'); });
  try {
    if (p === '/youtube') p = '/tools/youtube.html'; if (p.endsWith('/')) p += 'index.html';
    const f = normalize(join(root, p)); if (!f.startsWith(root.endsWith(sep) ? root : root + sep) || /[\\/]\./.test(f.slice(root.length - 1))) throw 0;
    const b = await readFile(f); s.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(b);
  } catch { s.writeHead(404); s.end('nicht gefunden'); }
}).on('error', e => { console.log(e.code === 'EADDRINUSE' ? `Winterklang läuft schon: http://localhost:${port}` : e.message); process.exit(1); }).listen(port, () => {
  console.log(`Winterklang läuft:  http://localhost:${port}`);
  for (const l of Object.values(networkInterfaces()).flat()) if (l.family === 'IPv4' && !l.internal) console.log(`Im selben WLAN:     http://${l.address}:${port}   (Songs fürs iPhone: http://${l.address}:${port}/youtube)`);
  console.log(`Kopplungscode:      ${code}   (nur für andere Geräte)`); console.log(present() ? 'YouTube-Links:      bereit' : 'YouTube-Links:      mp3converter nicht gefunden');
});
