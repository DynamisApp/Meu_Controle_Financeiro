// Service worker simples: rede primeiro, cache só se estiver sem internet.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copia = res.clone()
        caches.open('meucontrole-v1').then((c) => c.put(req, copia))
        return res
      })
      .catch(() => caches.match(req))
  )
})
