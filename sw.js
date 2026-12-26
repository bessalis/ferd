// Appen har flyttat till app/ och har en egen sw.js där.
// Den här städar bort den gamla, som låg på den här adressen.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.registration.unregister()));
