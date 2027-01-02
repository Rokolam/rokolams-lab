// Rokolam's Lab, scenari: chi fa il lavoro pesante. Gira nel filo a parte (js/scenari-lavoro.js) e, dove il filo non sa disegnare, nella pagina stessa.
// Tiene in mano l'ultima mappa fatta: disegno, dettaglio di un luogo e file per il gioco non la rifanno da capo.
(function (root) {
  'use strict';
  const G = root.Lab.Scenari; let tenuta = null;
  const chiave = par => G.VERSIONE + ' ' + JSON.stringify(G.normalizza(par));
  // Quello che serve alla pagina, senza il terreno: cosi' si tiene da parte insieme alla foto.
  const riassunto = M => ({ l: M.l, a: M.a, titolo: M.titolo, apertura: M.apertura, durata: M.durata, tentativo: M.tentativo, ok: M.verifica.ok, prove: M.verifica.prove, rocce: [...new Set(M.lito)].sort().map(i => [G.LITO[i].nome, 'rgb(' + G.STRATI[i].join(',') + ')']),
    obiettivi: M.obiettivi.map(o => ({ testo: o.testo, principale: !!o.principale, premio: o.premio || '', siti: o.siti || [] })), eventi: M.eventi.filter(e => e.dice).map(e => ({ nome: e.nome, dice: e.dice })),
    luoghi: M.siti.map(s => ({ id: s.id, tipo: s.tipo, nome: s.nome, parte: s.parte, x: s.x * G.C + 1, y: s.y * G.C + 1, r: s.r * G.C, perche: s.perche || '', serve: G.SITI[s.tipo].serve, risorsa: s.risorsa ? G.RISORSE[s.risorsa] : '', creature: s.creature || '', forza: s.forza || 0 })) });
  // d = { fa: 'foto' | 'luogo' | 'gioco', par, da (tentativo gia' buono), lato (pixel del lato lungo), pagina e larga (pixel dell'immagine piccola e quanti ne occupa sullo schermo), strato, id, nome }; dice(testo) racconta a che punto siamo
  function servi(d, dice) {
    const k = chiave(d.par);
    if (!tenuta || tenuta.k !== k) { tenuta = null; tenuta = { k, M: G.genera(d.par, { da: d.da || 0, passo: n => dice(n > (d.da || 0) ? 'Qualcosa non tornava: ne provo un\'altra' : 'Rocce, fiumi, poi i luoghi') }) }; }
    const M = tenuta.M;
    if (d.fa === 'gioco') { dice('Preparo il file'); return { testo: JSON.stringify(Object.assign({ nome: d.nome || M.titolo }, G.comeJson(M))) }; }
    if (d.fa === 'luogo') { const s = M.siti.find(q => q.id === d.id), l = Math.min(M.l, Math.max(110, s.r * G.C * 5)), a = Math.min(M.a, l * 0.72), dentro = (v, lato, tot) => Math.max(0, Math.min(tot - lato, v - lato / 2)); return { tela: G.disegna(M, { scala: d.lato / l, x: dentro(s.x * G.C, l, M.l), y: dentro(s.y * G.C, a, M.a), l, a, segno: 1.5 }) }; }
    dice('Disegno la mappa');
    // Due immagini dallo stesso terreno: quella grande coi nomi di tutto, da ingrandire, e quella della pagina, piccola, coi segni grandi e solo i nomi che contano.
    const scala = d.lato / Math.max(M.l, M.a), pochi = M.P.modo === 'schermaglia' && M.siti.length > 60;
    const segno = Math.max(0.85, Math.min(1.6, d.lato / 2048 * (pochi ? 1.1 : Math.max(0.9, Math.min(1.45, 640 / M.l * 1.1))))); const rocce = d.strato === 'rocce', t = G.disegna(M, { scala, strato: d.strato, nomi: rocce ? undefined : false, vie: false, segno }), q = d.pagina / Math.max(M.l, M.a), p = G.tela(M.l * q, M.a * q), c = p.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(rocce ? G.disegna(M, { scala: q, strato: 'rocce', nomi: false }) : t, 0, 0, rocce ? p.width : t.width, rocce ? p.height : t.height, 0, 0, p.width, p.height);
    G.segni(c, M, q, 0, 0, { nomi: pochi ? 'basi' : 'capi', segno: d.pagina / d.larga * (d.larga < 500 ? 0.62 : pochi ? 0.8 : 0.95) }); if (!rocce) G.segni(t.getContext('2d'), M, scala, 0, 0, { segno }); return { m: riassunto(M), tela: t, piccola: p };
  }
  Object.assign(G, { servi, chiave });
})(typeof globalThis !== 'undefined' ? globalThis : this);
