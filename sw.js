// Офлайн ажиллагаа: апп-ын файлуудыг кэшлэнэ (stale-while-revalidate). Загвар, өгөгдөл IndexedDB-д байна.
const CACHE = 'talbai-v3';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html', './manifest.webmanifest', './wasm/web-ifc.wasm', './icons/icon-192.png', './mgl-logo.jpg']).catch(() => { })));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const u = new URL(req.url);
  // Компьютерийн IFC жагсаалт/файл ба төв серверийн API — кэшлэхгүй (үргэлж шинэ өгөгдөл)
  if (req.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/pc-files/') || u.pathname.includes('/api/')) return;
  // Хуудас (index.html): сүлжээ эхэлж — шинэ хувилбар шууд очно; офлайн үед кэшээс
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)); } return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit || (req.mode === 'navigate' ? c.match('./index.html') : undefined));
    return hit || net;
  }));
});
