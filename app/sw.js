// Service worker: la app funciona sin conexión. Sube VERSION (y APP_VERSION en js/version.js) cada vez que cambies un archivo.
const VERSION = 'ensayo-v88';
const ASSETS = [
  './', './index.html', './style.css', './escenari.css', './manifest.webmanifest',
  './js/main.js', './js/cataleg.js', './js/inici.js', './js/cercle.js', './js/escenari.js', './js/circulo-logic.js', './js/ultima.js', './js/mapa.js', './js/coreo.js', './js/mcd.js', './js/mcd-logic.js', './js/mcm.js', './js/mcm-logic.js', './js/problemes.js', './js/problemes-logic.js', './js/primers.js', './js/primers-logic.js', './js/acentos.js', './js/acentos-logic.js', './js/coreo-logic.js', './js/mapa-logic.js', './js/ultima-logic.js', './js/circle.js', './js/geo.js', './js/geo-logic.js', './js/geo-mapa.js', './js/oli.js', './img/olivia.jpg',
  './kpop.css', './js/parelles.js', './js/enters-logic.js', './js/enters-text.js', './js/kpop.js', './js/kpop-musica.js', './js/recta.js', './js/recta-logic.js', './js/recta-text.js', './js/mirall.js', './js/mirall-logic.js', './js/mirall-text.js', './js/assaig.js', './js/assaig-logic.js', './js/assaig-text.js', './js/gira.js', './js/gira-logic.js', './js/gira-text.js', './data/gira.json', './js/formacio.js', './js/formacio-logic.js', './js/formacio-text.js',
  './js/audio.js', './js/voice.js', './js/store.js', './js/version.js', './js/i18n.js',
  './data/palabras.json', './data/problemes.json', './data/geo.json', './data/mapes.json', './img/relleu-espanya.jpg', './img/relleu-catalunya.jpg', './fonts/lexend-latin-wght-normal.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Primero la red (siempre revalidando), así las actualizaciones llegan al momento.
// Sin conexión se usa la copia guardada.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'))),
  );
});
