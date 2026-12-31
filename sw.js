// Service Worker: syarat aplikasi terpasang dan cadangan saat luring. Selalu Network-First, jadi versi baru dari
// server tidak pernah tertahan cache. Memuat ulang halaman tetap tugas js/versi.js. Nomor versi dinaikkan alat/versi.py.
const VERSI = '20261231-12';
const AWALAN = 'blokc-', CACHE = AWALAN + VERSI, AKAR = new URL('./', self.location).pathname;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.add(new Request(AKAR, { cache: 'no-cache' }))).catch(() => {}));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const n of await caches.keys()) if (n.startsWith(AWALAN) && n !== CACHE) await caches.delete(n);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  // Hanya berkas portal sendiri. Supabase dan pustaka luar tidak disentuh, sehingga data warga tidak pernah masuk cache.
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  const inti = u.pathname === AKAR || u.pathname === AKAR + 'index.html';
  if (!inti && !/^(css|js|assets|peta)\/|^manifest\.webmanifest$/.test(u.pathname.slice(AKAR.length))) return;
  const kunci = inti ? AKAR : r;
  e.respondWith((async () => {
    try {
      const h = await (inti ? fetch(r, { cache: 'no-cache' }) : fetch(r));
      if (h.ok && h.type === 'basic') { const s = h.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(kunci, s)).catch(() => {})); }
      return h;
    } catch (galat) {
      const h = await caches.match(kunci); if (h) return h; throw galat;
    }
  })());
});
