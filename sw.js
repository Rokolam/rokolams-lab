// Rokolam's Lab: service worker. Prima la rete (cosi' gli aggiornamenti arrivano subito), poi la copia locale quando la rete manca.
const NOME = 'rokolams-lab-v1';
const GUSCIO = ['./', 'index.html', 'manifest.webmanifest', 'css/lab.css', 'css/stampa.css', 'js/base.js', 'js/mappa.js', 'js/motore.js', 'js/ai.js', 'js/app.js', 'js/viste.js', 'js/stampa.js',
  'demo/demo.js', 'demo/mappa-demo.js', 'icone/icona-192.png', 'icone/icona-180.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(NOME).then(c => c.addAll(GUSCIO)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== NOME).map(n => caches.delete(n)))).then(() => self.clients.claim())); });

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // Solo le pagine dell'hub: il simulatore, le rotte di servizio e le chiamate all'AI passano dritte.
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/simulatore') || u.pathname.includes('/__')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copia = r.clone(); caches.open(NOME).then(c => c.put(e.request, copia)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
