const CACHE = 'ferd-v31';
const ASSETS = [
  './',
  'index.html',
  'ferd.css?v=23',
  'manifest.json',
  'manifest-bjud.json',
  '../icons/apple-touch-icon.png',
  '../icons/icon-192.png',
  '../icons/icon-512.png',
  '../fonts/fonts.css?v=2',
  '../fonts/inter-latin-400-normal.woff2',
  '../fonts/inter-latin-ext-400-normal.woff2',
  '../fonts/inter-latin-500-normal.woff2',
  '../fonts/inter-latin-ext-500-normal.woff2',
  '../fonts/inter-latin-700-normal.woff2',
  '../fonts/inter-latin-ext-700-normal.woff2',
  '../fonts/inter-latin-900-normal.woff2',
  '../fonts/inter-latin-ext-900-normal.woff2',
  '../fonts/space-grotesk-latin-500-normal.woff2',
  '../fonts/space-grotesk-latin-ext-500-normal.woff2',
  '../fonts/space-grotesk-latin-700-normal.woff2',
  '../fonts/space-grotesk-latin-ext-700-normal.woff2',
  '../fonts/ibm-plex-mono-latin-500-normal.woff2',
  '../fonts/ibm-plex-mono-latin-ext-500-normal.woff2',
  '../fonts/ibm-plex-mono-latin-700-normal.woff2',
  '../fonts/ibm-plex-mono-latin-ext-700-normal.woff2',
  '../fonts/jura-latin-300-normal.woff2',
  '../fonts/jura-latin-400-normal.woff2',
  '../fonts/tabler-ferd-2.woff2'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS))
      .then(() => self.skipWaiting()) // Aktivera ny SW direkt
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim()) // Ta över alla öppna flikar direkt
  );
});

self.addEventListener('fetch', e => {
  // Vädret, den delade resan och robotkontrollen ska aldrig ligga kvar i cachen
  if (e.request.method !== 'GET' || /(^|\.)(open-meteo\.com|supabase\.co|cloudflare\.com)$/.test(new URL(e.request.url).hostname)) return;

  // Network-first för HTML — hämtar alltid senaste versionen om online
  if (e.request.mode === 'navigate' || e.request.url.endsWith('.html')) {
    e.respondWith(
      fetch(e.request)
        .then(response => {
          if (!response.ok) return response;
          const clone = response.clone();
          // Utan det som står efter ?, så att en inbjudan aldrig sparas
          caches.open(CACHE).then(c => c.put(e.request.url.split(/[?#]/)[0], clone));
          return response;
        })
        .catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('./')))
    );
    return;
  }

  // Cache-first för allt annat (ikoner, CSS, fonter)
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(response => {
        if (!response || response.status !== 200) return response;
        const clone = response.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
        return response;
      });
    })
  );
});
