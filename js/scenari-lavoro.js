// Scenari per RTS in un filo a parte: una mappa da otto chiede parecchi secondi e la pagina non si deve fermare.
// Lo apre js/scenari-viste.js. Riceve { n, ...richiesta di G.servi } e risponde { n, dice } lungo la strada, poi { n, m, foto, piccola, testo } oppure { n, errore }.
self.Lab = {};
const pronto = Promise.all(['scenari', 'scenari-terra', 'scenari-luoghi', 'scenari-missioni', 'scenari-disegno', 'scenari-servi'].map(async f => { const r = await fetch(f + '.js'); if (!r.ok) throw new Error(f + ' non si carica'); return (await r.text()) + '\n//# sourceURL=' + f + '.js'; })).then(t => { for (const x of t) (0, eval)(x); });
self.onmessage = async ({ data: d }) => {
  try { await pronto; const r = self.Lab.Scenari.servi(d, dice => self.postMessage({ n: d.n, dice })); self.postMessage({ n: d.n, m: r.m, testo: r.testo, foto: r.tela && await r.tela.convertToBlob({ type: 'image/jpeg', quality: 0.9 }), piccola: r.piccola && await r.piccola.convertToBlob({ type: 'image/jpeg', quality: 0.9 }) }); }
  catch (e) { self.postMessage({ n: d.n, errore: String(e && e.message || e) }); }
};
