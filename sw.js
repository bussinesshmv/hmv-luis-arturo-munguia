/* HMV Soluciones — tarjeta digital que funciona sin conexion */
const CACHE = 'hmv-card-v2';

const PRECACHE = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './contacto.vcf',
  './assets/logo.png',
  './assets/logo-192x192.png',
  './assets/logo-512x512.png',
  './assets/android-chrome-192x192.png',
  './assets/android-chrome-512x512.png',
  './assets/apple-touch-icon.png',
  './assets/favicon-32x32.png',
  './assets/favicon-16x16.png',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(
      PRECACHE.map(async (url) => {
        try {
          const request = new Request(url, { cache: 'reload', mode: url.startsWith('http') ? 'cors' : 'same-origin' });
          const response = await fetch(request);
          if (response && (response.ok || response.type === 'opaque')) {
            await cache.put(url, response);
          }
        } catch (error) {
          // Un recurso que falle no debe impedir la instalacion del resto.
          console.warn('No se pudo guardar en cache:', url);
        }
      })
    );
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function redPrimero(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const guardado =
      (await cache.match(request, { ignoreSearch: true })) ||
      (await cache.match('./index.html')) ||
      (await cache.match('./'));
    if (guardado) return guardado;
    return new Response('Sin conexion', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

async function cachePrimero(request) {
  const cache = await caches.open(CACHE);
  const guardado = await cache.match(request, { ignoreSearch: true });
  if (guardado) return guardado;
  try {
    const response = await fetch(request);
    if (response && (response.ok || response.type === 'opaque')) {
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    return new Response('', { status: 504 });
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (request.mode === 'navigate') {
    event.respondWith(redPrimero(request));
    return;
  }
  event.respondWith(cachePrimero(request));
});
