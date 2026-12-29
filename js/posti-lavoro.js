// «Scrivi il posto» in un filo a parte: con la pianta dall'alto un edificio grande chiede anche qualche secondo, e la pagina non si deve fermare.
// Lo apre js/posti-viste.js. Riceve { n, r, seme, miei } e risponde { n, m } oppure { n, errore }.
self.Lab = {};
const pronto = (async () => {
  // Tutti i file insieme e poi in ordine: uno dopo l'altro, con importScripts, il primo posto si faceva aspettare parecchi secondi.
  const prendi = async f => { const r = await fetch(f); if (!r.ok) throw new Error(f + ' non si carica'); return (await r.text()) + '\n//# sourceURL=' + f; };
  const luoghi = prendi('../luoghi/elenco.json').then(t => JSON.parse(t.slice(0, t.lastIndexOf('\n//#')))).then(e => Promise.all(e.js.map(f => prendi('../luoghi/' + f))));
  const nostri = await Promise.all(['dungeon.js', 'posti-stanze.js', 'posti-tipi.js', 'posti.js'].map(prendi)); for (const t of [...nostri, ...await luoghi]) (0, eval)(t);
  self.Luoghi.nuovo.aggancia(self.Lab);
})();
self.onmessage = async ({ data: d }) => { try { await pronto; self.postMessage({ n: d.n, m: self.Lab.Posti.crea(d.r, d.seme, d.miei) }); } catch (e) { self.postMessage({ n: d.n, errore: String(e && e.message || e) }); } };
