// Altri filtri. Un mondo nuovo è un elenco di stanze, mobili e muri; una minaccia nuova deve cambiare la pianta, se no non si aggiunge.
(function (root) {
  'use strict';
  const N = root.Luoghi.nuovo, M = N.MONDI, E = N.EVENTI, da = (b, o) => Object.assign({}, b, o, { tipi: Object.assign({}, b.tipi, o.tipi), fin: Object.assign({}, b.fin, o.fin), mobili: Object.assign({}, b.mobili, o.mobili) });
  for (const k of ['medievale', 'fantasy', 'frontiera']) M[k].antico = true;
  N.antico = m => !!(M[m] || {}).antico; N.epoca = m => N.antico(m) ? 'medievale' : m === 'spazio' ? 'spazio' : 'moderno';
  Object.assign(N.MOBILI, { altare: { l: 1.4, p: 0.7, davanti: 1, nome: 'altare' }, teca: { l: 0.8, p: 0.6, davanti: 0.7, nome: 'teca' }, triclinio: { l: 2, p: 0.9, davanti: 0.6, nome: 'letto da mensa' }, braciere: { l: 0.6, p: 0.6, davanti: 0.7, nome: 'braciere' }, schermi: { l: 1.6, p: 0.6, davanti: 0.8, nome: 'parete di schermi' } });
  // la casa romana si chiude attorno alla corte: fuori quasi cieca, dentro tutta aperta
  M.roma = da(M.medievale, { nome: 'Antica Roma', muro: 0.4, unica: 0, braciere: true, passaggio: 'Passaggio', forme: ['corte', 'corte', 'corte', 'ala'], tipi: { cucina: { nome: 'Cucina', min: 2.5, mq: [9, 18], acqua: 0 }, pranzo: { nome: 'Triclinio', min: 4.2, mq: [17, 28], giorno: 1 }, matrimoniale: { nome: 'Camera' }, studio: { nome: 'Tablino', min: 2.5, mq: [9, 18] }, biblioteca: { nome: 'Biblioteca', min: 2.5, mq: [8, 16] }, officina: { nome: 'Bottega', min: 2.5, mq: [10, 20] } },
    fin: { cucina: [0.7, 1 / 18], pranzo: [0.9, 1 / 16], studio: [0.7, 1 / 18], biblioteca: [0.7, 1 / 18] },
    mobili: { cucina: o => [['focolare', 1], ...(o.pranzo ? [] : [['TAVOLO', 1]]), ['botte', 1], ['cassapanca'], ['scaffale']], pranzo: [['TAVOLO', 1], ['cassapanca']], studio: [['scrivania', 1], ['cassapanca', 1], ['scaffale']], biblioteca: [['libreria', 1], ['leggio', 1], ['libreria']] },
    programma(r, n, piani) { const pg = M.medievale.programma(r, n, piani, false); pg.S[0] = pg.S[0].filter(t => t !== 'stalla'); pg.S[0].splice(1, 0, 'pranzo'); pg.extra = r.mescola(['studio', 'officina', 'telaio']); if (piani === 1 || n < 6) pg.extra.push('biblioteca'); pg.sopra = ['biblioteca', 'salotto', 'telaio', 'guardaroba', 'ripostiglio']; return pg; } });
  // il gotico: muri grossi, finestre strette, una cappella in casa e le reliquie sotto chiave
  M.gotico = da(M.medievale, { nome: 'Gotico, dark fantasy', muro: 0.55, unica: 0, braciere: true, passaggio: 'Andito', tipi: { cucina: { nome: 'Sala grande', min: 4, mq: [18, 36], acqua: 0 }, cappella: { nome: 'Cappella', min: 3, mq: [12, 24] }, biblioteca: { nome: 'Biblioteca', min: 2.5, mq: [9, 20] }, ripostiglio: { nome: 'Attrezzi', min: 2 }, legna: { min: 2 }, reliquie: { nome: 'Reliquie', min: 2.5, mq: [6, 12] }, salotto: { nome: 'Sala dei ritratti' } },
    fin: { grande: [0.5, 1 / 26], cucina: [0.5, 1 / 26], matrimoniale: [0.45, 1 / 28], doppia: [0.45, 1 / 28], singola: [0.45, 1 / 28], salotto: [0.5, 1 / 26], officina: [0.5, 1 / 26], telaio: [0.5, 1 / 26], cappella: [0.5, 1 / 22], biblioteca: [0.5, 1 / 26], reliquie: [0, 0], corridoio: [0.5, 0] },
    mobili: { cappella: [['altare', 1], ['panca', 1], ['panca'], ['panca']], biblioteca: M.fantasy.mobili.biblioteca, reliquie: [['teca', 1], ['cassapanca', 1], ['teca']], salotto: [['poltrona', 1], ['cassapanca', 1], ['credenza']] },
    programma(r, n, piani) { const pg = M.medievale.programma(r, n, piani, false); pg.S[0] = pg.S[0].filter(t => t !== 'stalla'); pg.S[0].push('cappella'); pg.extra = ['reliquie', 'biblioteca']; pg.sopra = ['biblioteca', 'reliquie', 'salotto', 'telaio', 'guardaroba']; return pg; } });
  // il futuro in città: muri sottili, si coltiva in casa, una stanza guarda la rete e una fabbrica quello che serve
  M.futuro = da(M.moderno, { nome: 'Futuro, città al neon', muro: 0.25, tipi: { comando: { nome: 'Stanza degli schermi', min: 2.5, mq: [7.5, 14] }, serra: { nome: 'Orto idroponico', min: 2.5, mq: [8, 16], acqua: 0 }, officina: { nome: 'Officina dei droni', min: 3, mq: [10, 20] }, lavanderia: { nome: 'Impianti' }, soggiorno: { nome: 'Sala' } }, fin: { comando: [0, 0], serra: [1.2, 1 / 14] },
    mobili: { comando: [['schermi', 1], ['consolle', 1], ['armadietto']], serra: [['coltura', 1], ['coltura', 1], ['coltura']], lavanderia: [['filtro', 1], ['serbatoio', 1], ['lavatrice']] },
    programma(r, n, piani, unica) { const pg = M.moderno.programma(r, n, piani, unica); if (!unica) { if (piani > 1 || n < 7) pg.S[piani > 2 ? 1 : 0].push('comando'); pg.S[piani - 1].push('serra'); } pg.extra = piani === 1 && n > 5 ? ['ripostiglio'] : ['officina', 'lavanderia']; pg.sopra = ['officina', 'studio', 'salotto', 'guardaroba', 'ripostiglio']; if (piani > 2) { pg.S[2] = pg.S[2].filter(t => t !== 'serra'); pg.S[n < 5 ? 2 : 1].push('serra'); } pg.cima = null; return pg; } });

  // L'aria di fuori fa male: si entra da una porta sola, ci si lava prima di passare, tutto è sigillato e in casa si filtra quello che si respira
  const ant = N.antico;
  E.aria = { nome: 'Aria avvelenata', solo: 'casa', latrina_dentro: true, chiuso: true, scorte: true, bussola: true, tipi: { ingresso: { nome: 'Lavaggio', min: 2, mq: [6, 11] }, filtri: { nome: 'Aria e acqua pulita', min: 2, mq: [6, 12], snella: 3 } }, fin: { filtri: [0, 0] },
    programma(pg) { if (pg.antico && !pg.S.flat().some(t => ['wc', 'bagno'].includes(t))) pg.S[0].push('wc'); if (!pg.tenuta) pg.S[0].push('filtri'); pg.extra = pg.extra.filter(t => t !== 'lavanderia' && t !== 'stalla'); pg.S[0] = pg.S[0].filter(t => t !== 'stalla'); },
    dopo(r, h) { for (const P of h.piani) { for (const f of P.finestre) f.nastro = true; for (const q of P.porte) if (q.b === null && q.tipo === 'servizio' && h.mondo !== 'spazio') q.sbarrata = true; } },
    mobili: { ingresso: o => ant(o.mondo) ? [['lavatoio', 1], ['attaccapanni']] : [['doccia', 1], ['tute', 1]], filtri: o => ant(o.mondo) ? [['botte', 1], ['botte', 1], ['scaffale'], ['botte']] : [['filtro', 1], ['serbatoio', 1], ['taniche']] }, in_piu: () => [] };
  // C'è chi è malato: una stanza a parte, con la sua porta verso fuori, e chi porta il piatto si ferma sulla soglia
  E.epidemia = { nome: 'Epidemia', solo: 'casa', scorte: true, tipi: { isolamento: { nome: 'Stanza del malato', min: 2.6, mq: [8, 15] } }, fin: { isolamento: [0.8, 1 / 16] },
    programma(pg) { pg.S[0].push('isolamento'); },
    dopo(r, h) { const P = h.piani[0], z = P.stanze.find(q => q.tipo === 'isolamento'); if (z) for (const q of P.porte) if ((q.a === z.id || q.b === z.id) && q.b !== null) q.chiavistello = true; },
    mobili: { isolamento: o => [['branda', 1], [ant(o.mondo) ? 'lavatoio' : 'lavamani', 1], ['scaffale'], ['branda']] }, in_piu: () => [] };
  if (typeof module !== 'undefined') module.exports = N;
})(typeof globalThis !== 'undefined' ? globalThis : this);
