// Whitetail Window offline support: always try the network first so updates show up,
// fall back to the last saved copy when there is no signal.
const CACHE = 'whitetail-v1';
const SHELL = ['./whitetail-window.html', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const isTile = u.hostname === 'server.arcgisonline.com';
  if (isTile) {
    // map tiles: use a saved tile if we have one, otherwise fetch and save it
    e.respondWith(caches.open('whitetail-tiles').then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }
  e.respondWith(fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: u.hostname !== 'api.open-meteo.com' })));
});
