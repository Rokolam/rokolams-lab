// Il gancio per Rokolam's Lab: la pianta vista dall'alto diventa la verità dell'edificio, e la vista di lato ne è la proiezione.
// Uso: Luoghi.nuovo.aggancia(Lab) una volta sola, dopo aver caricato posti*.js. Se la pianta non riesce, Lab.Pianta dà null e il Lab usa il suo motore.
(function (root) {
  'use strict';
  const N = root.Luoghi.nuovo, MONDO = ['roma', 'medievale', 'frontiera', 'moderno', 'futuro'], CASE = new Set(['casa', 'casa_antica', 'capanna', 'appartamento_t']);
  // lo stato e il fatto scelti nel Lab si vedono dall'alto: stanze, piani e id restano gli stessi, così le due viste vanno d'accordo
  const CAUSA = { incendio: 'incendio', allagamento: 'allagata', crollo: 'bombardata' };
  function invecchia(m, q, seme) {
    const causa = CAUSA[q.fatto] || (q.stato === 'abbandonato' || q.stato === 'rovina' ? 'abbandonata' : ''); if (!causa) return null; const anni = q.stato === 'rovina' ? 60 : q.stato === 'abbandonato' ? 20 : 1;
    for (let g = 0; g < 60; g++) { const h = (m.edificio ? N.rovinaEdificio : N.rovinaCasa)(root.Luoghi.caso(['rovina', seme, causa, anni, g].join(':')), m, causa, anni); if (h && !N.verificaRovina(h).length) { if (q.fatto === 'crollo') h.rovina.terremoto = true; return h; } } return null;
  }
  N.aggancia = function (Lab) {
    Lab.Conta = { si: 0, no: {} };
    Lab.Pianta = function (T, q, h, su, o, seme, dentro) {
      const S = Lab.PostiDati.stanze, no = t => { const k = T.id + ': ' + t; Lab.Conta.no[k] = (Lab.Conta.no[k] || 0) + 1; return null; }; if (T.forma !== 'edificio' || !N.CATALOGO.tipi[T.id] && !CASE.has(T.id)) return null; dentro = dentro || [];
      for (const e of dentro) if (e.nome || !N.PIANTE[e.id]) return no('chiesta ' + e.id); if (CASE.has(T.id) && dentro.length) return no('casa con stanze chieste');
      const evento = { epidemia: 'epidemia', presenza: 'orrore', rito: 'orrore' }[q.fatto] || 'niente', mondo = q.ambiente === 'spazio' || T.id === 'base_lunare' ? 'spazio' : MONDO[q.epoca], grande = { piccola: 1, media: 2, grande: 3 }[q.taglia];
      const m = CASE.has(T.id) ? N.casa(seme, { mondo, evento, persone: T.id === 'capanna' ? 1 : grande * 2, piani: Math.min(su, 2), ambiente: 'campagna', segreto: false }) : N.edificio(seme, { tipo: T.id, mondo, evento, grande, piani: su, extra: dentro.map(e => ({ id: e.id, n: e.n })), senza: q.senza }); if (!m) return no('pianta non riuscita ' + mondo);
      const E = N.perIlLab(m, { ...o, tipo: T.id, senza: q.senza, chieste: dentro.map(e => e.id) }, S); if (E.no) return no(E.no); for (const x of E.stanze) if (dentro.some(e => e.id === x.id)) x.chiesta = true; Lab.Conta.si++; E.pianta = invecchia(m, q, seme) || m; return E;
    };
  };
  if (typeof module !== 'undefined') module.exports = N;
})(typeof globalThis !== 'undefined' ? globalThis : this);
