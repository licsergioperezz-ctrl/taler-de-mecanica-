/* Service worker de Control de Taller.
   Guarda la app en el dispositivo para abrirla sin internet.
   Al publicar una versión nueva, la VERSION cambia y la app avisa al usuario. */
'use strict';
var VERSION = '1.0-19830bdf';
var CACHE = 'taller-' + VERSION;
var SHELL = [
  'index.html',
  'pwa.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png'
];

self.addEventListener('install', function (e) {
  // No se llama a skipWaiting aquí: la página decide cuándo actualizar para no interrumpir una captura.
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) { return c.add(new Request(u, { cache: 'reload' })); }));
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf('taller-') === 0 && k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Cualquier navegación abre la app guardada, con o sin internet.
  if (req.mode === 'navigate') {
    e.respondWith(
      caches.match('index.html', { cacheName: CACHE }).then(function (r) { return r || fetch(req); })
    );
    return;
  }

  e.respondWith(
    caches.match(req, { cacheName: CACHE }).then(function (r) {
      if (r) return r;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
