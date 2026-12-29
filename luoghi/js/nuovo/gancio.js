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
  // la stanza che si apriva solo fuori (l'isolamento) prende una porta su un passaggio, dove non dà contro un mobile
  const soloPianerottolo = m => { for (const P of m.piani) { const fuori = P.porte.filter(p => p.b === null && p.tipo !== 'ingresso'); P.porte = P.porte.filter(p => !fuori.includes(p)); for (const z of P.stanze) { if (P.porte.some(p => p.a === z.id || p.b === z.id)) continue; const c = P.stanze.filter(y => y !== z && !/^(bagno|wc|ripostiglio|dispensa)$/.test(y.tipo)).sort((a, b) => (b.passa ? 1 : 0) - (a.passa ? 1 : 0)); let fatta = false; for (const y of c) { const t = N.tocca(z.r, y.r); if (!t || t.a - t.da < 1.3 || fatta) continue; for (let u = t.da + 0.2; u + 0.9 < t.a - 0.15 && !fatta; u += 0.1) { const q = t.dir === 'v' ? { x: t.c - 0.9, y: u, w: 1.8, h: 0.9 } : { x: u, y: t.c - 0.9, w: 0.9, h: 1.8 }; if (P.arredi.some(a => N.sovrappone(a.r, q)) || P.porte.some(p => N.sovrappone(p.dir === 'v' ? { x: p.c - 0.5, y: p.da, w: 1, h: p.l } : { x: p.da, y: p.c - 0.5, w: p.l, h: 1 }, q))) continue; P.porte.push({ a: z.id, b: y.id, dir: t.dir, c: t.c, da: Math.round(u * 100) / 100, l: 0.9, tipo: 'porta', perche: 'si apre da dentro casa' }); fatta = true; } } } if (P.stanze.some(z => !P.porte.some(p => p.a === z.id || p.b === z.id))) return false; } return true; };
  N.aggancia = function (Lab) {
    Lab.Conta = { si: 0, no: {} };
    Lab.Pianta = function (T, q, h, su, o, seme, dentro) {
      const S = Lab.PostiDati.stanze, no = t => { const k = T.id + ': ' + t; Lab.Conta.no[k] = (Lab.Conta.no[k] || 0) + 1; return null; }; if (T.forma !== 'edificio' || !N.CATALOGO.tipi[T.id] && !CASE.has(T.id)) return null; dentro = dentro || [];
      for (const e of dentro) if (e.nome || !N.PIANTE[e.id]) return no('chiesta ' + e.id); const conCantina = CASE.has(T.id) && T.id !== 'appartamento_t' && dentro.length === 1 && dentro[0].id === 'cantina' && (dentro[0].n || 1) < 2; if (CASE.has(T.id) && dentro.length && !conCantina) return no('casa con stanze chieste');
      const evento = { epidemia: 'epidemia', presenza: 'orrore', rito: 'orrore' }[q.fatto] || 'niente', mondo = q.ambiente === 'spazio' || T.id === 'base_lunare' ? 'spazio' : MONDO[q.epoca], grande = { piccola: 1, media: 2, grande: 3 }[q.taglia];
      // un appartamento sta dentro un palazzo: si entra dal pianerottolo e basta. Se la prima pianta non ha tutto quello che il posto deve avere, si prende la prossima
      const giuC = h && h.sotto > 0 ? Math.min(2, h.sotto) : conCantina ? 1 : 0;   // quanti piani sotto terra chiede la frase; il Lab scrive -1 quando non lo dice
      if (CASE.has(T.id) && giuC > 1) return no('una casa ha un sotterraneo solo');
      if (CASE.has(T.id)) { const app = T.id === 'appartamento_t'; let perche = 'pianta non riuscita ' + mondo; for (let k = 0; k < ((app && [1, 2].includes(q.epoca)) || (T.id === 'casa' && q.epoca < 3) ? 2 : app ? 40 : 6); k++) { const m = N.casa(seme + (k ? '-' + k : ''), { mondo, evento, persone: T.id === 'capanna' ? 1 : grande * 2, piani: app ? 1 : Math.min(su, 2), ambiente: 'campagna', segreto: false, sotto: app ? 0 : Math.min(1, giuC) }); if (!m) continue; if (app && !soloPianerottolo(m)) { perche = 'una stanza si apre solo fuori'; continue; } const E = N.perIlLab(m, { ...o, tipo: T.id, senza: q.senza, chieste: m.piani.filter(P => P.liv < 0).flatMap(P => P.stanze.map(z => z.tipo)) }, S); if (E.no) { perche = E.no; continue; } if (app) m.palazzo = true; if (conCantina) { const x = E.stanze.find(x => x.id === 'cantina'); if (!x) { perche = 'cantina chiesta e non trovata'; continue; } x.chiesta = true; } Lab.Conta.si++; E.pianta = invecchia(m, q, seme) || m; return E; } return no(perche); }
      const m = N.edificio(seme, { tipo: T.id, mondo, evento, grande, piani: su, extra: dentro.map(e => ({ id: e.id, n: e.n })), senza: q.senza, sotto: giuC }); const giu = m ? m.piani.filter(P => P.liv < 0).flatMap(P => P.stanze.map(z => z.tipo)) : []; if (m && giuC && m.piani.filter(P => P.liv < 0).length !== giuC) return no('piani sotto terra'); if (!m) return no('pianta non riuscita ' + mondo);
      const E = N.perIlLab(m, { ...o, tipo: T.id, senza: q.senza, chieste: dentro.map(e => e.id).concat(giuC ? giu : []) }, S); if (E.no) return no(E.no); for (const x of E.stanze) if (dentro.some(e => e.id === x.id)) x.chiesta = true; Lab.Conta.si++; E.pianta = invecchia(m, q, seme) || m; return E;
    };
  };
  if (typeof module !== 'undefined') module.exports = N;
})(typeof globalThis !== 'undefined' ? globalThis : this);
