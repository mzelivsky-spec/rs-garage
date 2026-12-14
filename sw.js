/* RS GARAGE: nejdřív síť (ať je vždy čerstvá verze), bez signálu poslední uložená kopie */
const KES = 'rsg-1797271532';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== KES).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const moje = new URL(e.request.url).origin === location.origin;
  /* vlastní soubory vždy ověřit na serveru, jinak by telefon až 10 minut ukazoval starou verzi */
  e.respondWith((moje ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request)).then(r => { if (r && (r.ok || r.type === 'opaque')) { const c = r.clone(); caches.open(KES).then(k => k.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
