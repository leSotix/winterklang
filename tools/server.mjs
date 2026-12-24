// Kleiner Testserver ohne Abhängigkeiten: node tools/server.mjs [Port]
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { join, normalize, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = normalize(fileURLToPath(new URL('..', import.meta.url))), port = +(process.argv[2] || 8123);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.svg': 'image/svg+xml', '.wav': 'audio/wav' };
http.createServer(async (q, s) => {
  try {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = normalize(join(root, p)); if (!f.startsWith(root.endsWith(sep) ? root : root + sep)) throw 0;
    const b = await readFile(f); s.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(b);
  } catch { s.writeHead(404); s.end('nicht gefunden'); }
}).listen(port, () => {
  console.log(`Winterklang läuft: http://localhost:${port}`);
  for (const l of Object.values(networkInterfaces()).flat()) if (l.family === 'IPv4' && !l.internal) console.log(`Im selben WLAN:   http://${l.address}:${port}`);
});
