// Offline-Modus: zeigt sofort die gespeicherte Fassung und holt im Hintergrund die neue
const NAME = 'winterklang-v8';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['main', 'ui', 'config', 'levels', 'audio', 'store', 'scenes', 'orte', 'gfx', 'game', 'fx', 'gifts', 'karte', 'huette', 'tiere', 'kleidung', 'buch', 'eggs', 'eigene', 'youtube', 'tube', 'takt', 'custom', 'pals', 'worker', 'songs', 'lieder', 'noten', 'synth', 'analyze', 'stretch'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('winterklang-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok && r.status === 200) c.put(e.request.url.split('?')[0], r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net.catch(() => (e.request.mode === 'navigate' ? c.match('./') : Response.error()));
  }));
});
