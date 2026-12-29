// Rokolam's Lab: service worker. Prima la rete (cosi' gli aggiornamenti arrivano subito), poi la copia locale quando la rete manca.
const PREFISSO = 'rokolams-lab-', NOME = PREFISSO + 'v29';
const GUSCIO = ['./', 'index.html', 'manifest.webmanifest', 'css/lab.css', 'css/stampa.css', 'css/volto.css', 'css/scorri.css', 'css/sutura.css', 'css/posti.css', 'css/cervello.css', 'css/trama.css', 'js/base.js', 'js/trama.js', 'js/trama-viste.js', 'js/regia.gd', 'js/visore.js', 'js/mappa.js', 'js/dungeon.js', 'js/scorri.js', 'js/sutura.js', 'js/sutura-popola.js', 'js/sutura-prova.js', 'js/posti-stanze.js', 'js/posti-tipi.js', 'js/posti.js', 'js/posti-porte.js', 'js/posti-disegno.js', 'js/posti-sutura.js', 'js/posti-luogo.js', 'js/posti-viste.js', 'js/posti-lavoro.js', 'js/cassetto.js', 'js/dungeon-stili.js', 'js/punto.js', 'js/indizi.js', 'js/morti.js', 'js/motore.js', 'js/cervello-crea.js', 'js/cervello.js', 'js/app.js', 'js/viste.js', 'js/guida.js', 'js/stampa.js', 'js/dungeon-viste.js', 'js/luoghi-viste.js', 'js/scorri-viste.js', 'js/sutura-viste.js', 'js/volto-dati.js', 'js/volto.js',
  'demo/demo.js', 'demo/esempio-storia.js', 'demo/mappa-demo.js', 'icone/icona-192.png', 'icone/icona-180.png',
  'luoghi/elenco.json', 'luoghi/js/base.js', 'luoghi/js/nuovo/casa.js', 'luoghi/js/nuovo/mobili.js', 'luoghi/js/nuovo/mondi.js', 'luoghi/js/nuovo/altri_mondi.js', 'luoghi/js/nuovo/verifica.js', 'luoghi/js/nuovo/campo.js', 'luoghi/js/nuovo/sito.js', 'luoghi/js/nuovo/citta.js', 'luoghi/js/nuovo/verifica_sito.js', 'luoghi/js/nuovo/luoghi.js', 'luoghi/js/nuovo/base_spazio.js', 'luoghi/js/nuovo/rovina.js', 'luoghi/js/nuovo/fili.js', 'luoghi/js/nuovo/tracce.js', 'luoghi/js/nuovo/catalogo.js', 'luoghi/js/nuovo/catene.js', 'luoghi/js/nuovo/piante.js', 'luoghi/js/nuovo/edifici_mobili.js', 'luoghi/js/nuovo/edifici.js', 'luoghi/js/nuovo/verifica_edificio.js', 'luoghi/js/nuovo/posto.js', 'luoghi/js/nuovo/gancio.js', 'luoghi/js/nuovo/sito_edificio.js', 'luoghi/js/nuovo/disegno.js', 'luoghi/js/nuovo/disegno_sito.js', 'luoghi/js/nuovo/disegno_citta.js', 'luoghi/js/nuovo/disegno_luoghi.js', 'luoghi/js/nuovo/disegno_edifici.js', 'luoghi/js/nuovo/edifici_testi.js', 'luoghi/js/nuovo/pagina.js', 'luoghi/js/nuovo/suite.js', 'luoghi/css/misura.css', 'luoghi/css/genera.css'];

self.addEventListener('install', e => { e.waitUntil(caches.open(NOME).then(c => c.addAll(GUSCIO).then(() => Promise.all(['simulatore/', '__lab/stato', 'motori/elenco.json'].map(f => c.add(f).catch(() => { }))))).then(() => self.skipWaiting())); });
// Su rokolam.github.io vivono anche le altre app (Big Beng, Fuori Registro): si cancellano solo le copie vecchie del Lab.
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(PREFISSO) && n !== NOME).map(n => caches.delete(n)))).then(() => self.clients.claim())); });

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // Hub e simulatore (se c'e', viene messo da parte anche lui). Le rotte di sviluppo e le chiamate all'AI passano dritte.
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/__dev')) return;
  const sim = u.pathname.includes('/simulatore') || u.pathname.includes('/motori/');
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copia = r.clone(); caches.open(NOME).then(c => c.put(e.request, copia)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (sim || u.pathname.includes('/__') ? Response.error() : caches.match('index.html')))));
});
