// Retire the previous Vite cache worker. Next handles its own hashed bundles;
// page props, previews, RSC, APIs and account data must always reach the server.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith('gathos-landing-')).map(key => caches.delete(key)))
    await self.clients.claim()
    await self.registration.unregister()
  })())
})
