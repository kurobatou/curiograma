// Guarda una copia completa del juego para poder jugar sin conexión.
// vite.config.ts escribe este archivo en dist/sw.js y rellena la versión y la lista de archivos.
const PREFIJO = 'curiograma-'
const CACHE = PREFIJO + '__VERSION__'
const ARCHIVOS = __ARCHIVOS__

self.addEventListener('install', (e) => {
  // «reload» evita copiar una versión vieja que el navegador tenga a mano. Si falla un archivo, sigue la copia anterior.
  const pedidos = ARCHIVOS.map((a) => new Request(a, { cache: 'reload' }))
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(pedidos)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  // Solo se borran copias de este juego: otros sitios de la misma cuenta de GitHub comparten almacén.
  const borrar = (claves) =>
    Promise.all(claves.filter((k) => k.startsWith(PREFIJO) && k !== CACHE).map((k) => caches.delete(k)))
  e.waitUntil(caches.keys().then(borrar).then(() => self.clients.claim()))
})

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  const buscado = request.mode === 'navigate' ? './' : request
  e.respondWith(
    caches.open(CACHE).then((c) => c.match(buscado, { ignoreSearch: true })).then((r) => r ?? fetch(request)),
  )
})
