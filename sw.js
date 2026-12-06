/* Offline efter första besöket. Bumpa CACHE när något i appen ändras. */
var CACHE = 'kotten-ettvatre-v2';
var ASSETS = [
  './', './index.html', './app.js', './kotten.js', './sma-ljud.js',
  './manifest.webmanifest', './larare.html',
  './icon-180.png', './icon-512.png', './delningsbild.png',
  './ljud/lines.js', './ljud/rosten.js',
  './ljud/ettvatre-01.mp3', './ljud/ettvatre-02.mp3', './ljud/ettvatre-03.mp3',
  './ljud/ettvatre-04.mp3', './ljud/ettvatre-05.mp3', './ljud/ettvatre-06.mp3',
  './ljud/ettvatre-07.mp3', './ljud/ettvatre-08.mp3', './ljud/ettvatre-09.mp3',
  './ljud/ettvatre-10.mp3', './ljud/ettvatre-11.mp3', './ljud/ettvatre-12.mp3',
  './ljud/ettvatre-13.mp3', './ljud/ettvatre-14.mp3', './ljud/ettvatre-15.mp3'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (nycklar) {
    return Promise.all(nycklar.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (svar) {
      if (svar) return svar;
      return fetch(e.request).then(function (r) {
        if (r && r.ok) {
          var kopia = r.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, kopia); });
        }
        return r;
      });
    }).catch(function () { return caches.match('./index.html'); })
  );
});
