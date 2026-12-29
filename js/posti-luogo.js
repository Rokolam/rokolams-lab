// Rokolam's Lab: un luogo fatto coi filtri (js/luoghi-viste.js) diventa un posto 2.5D, da vedere di lato e da portare nei livelli.
// Case ed edifici: le stesse stanze e le stesse porte, lette dalla pianta vera. Accampamenti e avamposti: le cose del campo in fila, da quella piu' vicina all'arrivo alla piu' lontana.
(function (root) {
  'use strict';
  const Lab = root.Lab, { stanze: S, tipi: TIPI } = Lab.PostiDati, copia = x => JSON.parse(JSON.stringify(x));
  const EPOCA = { roma: 0, medievale: 1, fantasy: 1, gotico: 1, frontiera: 2, moderno: 3, futuro: 4, spazio: 4 }, FATTO = { orrore: 'presenza', epidemia: 'epidemia', zombie: 'epidemia', guerra: 'assedio' }, TERRA = { arido: 'deserto', neve: 'neve', pianeta: 'spazio', citta: 'citta' };
  // che cosa diventa ogni cosa del terreno: all'aperto (f) o una costruzione con la sua stanza (c); il primo che esisteva in quell'epoca
  const COSE = { fuoco: 'f:fuoco_campo', fuoco_cucina: 'f:fuoco_campo', lavatoio: 'f:pozzo_fuori', tenda: 'f:tende', piazza: 'f:piazza_armi', campo_armi: 'f:piazza_armi', torretta: 'f:torretta_t', acqua: 'f:pozzo_fuori', pozzo: 'f:pozzo_fuori', cisterna: 'f:pozzo_fuori', presa: 'f:ruscello', legna: 'f:legnaia', legnaia: 'f:legnaia', recinto: 'f:recinto_t', mezzo: 'f:hangar_f,carrozzoni', carro: 'f:carrozzoni', rover: 'f:hangar_f', orto: 'f:orto', incolto: 'f:orto', cerchio: 'f:menhir_t,radura', arnie: 'f:apiario', pannelli: 'f:pannelli', piazzola: 'f:piazzola_nave', distributore: 'f:distributore_t', rimessa: 'f:rimessa_f', capanno: 'c:deposito_attrezzi', portico: 'f:rimessa_f', quercia: 'f:radura',
    guardia: 'c:sala_guardie', alloggi: 'c:dormitorio', mensa: 'c:mensa', cucina: 'c:cucina', viveri: 'c:dispensa', magazzino: 'c:magazzino', armeria: 'c:armeria', deposito: 'c:deposito_attrezzi', latrine: 'c:bagno,latrina', energia: 'c:officina_int,fucina', serra: 'c:serra_int', stagna: 'c:camera_stagna', cupola: 'c:sala_controllo', reattore: 'c:sala_reattore', capsula: 'c:modulo_abitativo', pollaio: 'c:pollaio', forno: 'c:cucina', latrina: 'c:latrina,bagno', comando: 'c:comando', infermeria: 'c:ambulatorio' };
  const CAMPO = { comando: 'f:tenda_comando', infermeria: 'f:tenda_medica', guardia: 'f:cancello_t', latrine: 'f:tende', cucina: 'f:fuoco_campo', viveri: 'f:tende' };
  const esiste = (id, ep) => S[id] && (!S[id].ep || ep >= S[id].ep[0] && ep <= S[id].ep[1]);
  const mezzo = r => [r.x + r.w / 2, r.y + r.h / 2];

  // Le cose del terreno, dall'arrivo in poi. Le uguali vicine diventano una sola: dieci tende non sono dieci schermate.
  function terreno(sito, ep, tenda, note, max) {
    const da = sito.arrivo || sito.centro || [sito.W / 2, 0], viste = new Map(), persi = new Set(); let l = [];
    for (const c of sito.cose || []) {
      if (!c.r) continue; const scelta = tenda && c.che in CAMPO ? CAMPO[c.che] || COSE[c.che] : COSE[c.che]; if (!scelta) { if (c.nome) persi.add(c.nome.replace(/ \d+$/, '')); continue; }
      const [dove, ids] = scelta.split(':'), id = ids.split(',').find(x => esiste(x, ep)); if (!id) { if (c.nome) persi.add(c.nome.replace(/ \d+$/, '')); continue; }
      const [x, y] = mezzo(c.r), d = Math.hypot(x - da[0], y - da[1]), nome = (c.nome || '').replace(/ \d+$/, ''), k = id + '|' + nome, v = viste.get(k) || []; viste.set(k, v); if (!nome && [...viste.keys()].some(q => q !== k && q.startsWith(id + '|'))) continue; v.push(d); const n = { tende: 3, sala_guardie: 1, dormitorio: 3 }[id] || 2; if (v.length > n) continue; l.push({ dove, id, nome: nome || S[id].nome, d });
    }
    if (persi.size) note.push('Restano fuori, perché di lato non hanno una stanza: ' + [...persi].slice(0, 8).join(', ').toLowerCase() + '.');
    l.sort((a, b) => a.d - b.d); if (l.length > max) { note.push('All\'aperto c\'è molto: ho tenuto ' + max + ' posti su ' + l.length + ', uno almeno per tipo.'); const visti = new Set(), primi = l.filter(x => !visti.has(x.id) && visti.add(x.id)), resto = l.filter(x => !primi.includes(x)); l = primi.concat(resto).slice(0, max).sort((a, b) => a.d - b.d); }
    return l.map((x, ord) => Object.assign(x, { ord }));
  }

  // luogo: la mappa del generatore. scelte: i filtri. Rende { mappa, note } oppure { errore }.
  function converti(luogo, scelte, nome) {
    const N = root.Luoghi && root.Luoghi.nuovo, P = Lab.Posti; if (!N || !N.perIlLab) return { errore: 'Il generatore dei luoghi non è pronto: riprova fra un momento.' };
    const L = copia(luogo), ep = EPOCA[L.mondo] == null ? 3 : EPOCA[L.mondo], sito = L.sito || null, note = [], rovina = !!L.rovina, miei = {}, seme = String(scelte.seme || 1);
    const stanza = (id, eti) => { const k = 'pl_' + id + '_' + Object.keys(miei).length; miei[k] = { id: k, nome: eti, nomi: [], ep, forma: 'edificio', tetto: ep > 2 ? 'piano' : 'falde', piani: [1, 1], sotto: [0, 0], tema: 'casa', stanze: [{ id, deve: true, fino: 1 }], fuori: [], idea: '' }; return k; };
    const base = L.piani ? (L.edificio && TIPI[L.edificio] ? L.edificio : ep < 2 ? 'casa_antica' : 'casa') : L.tipo === 'avamposto' ? (ep < 3 ? 'forte' : ep === 4 && L.mondo === 'spazio' ? 'base_lunare' : 'base_militare') : 'accampamento', B = TIPI[base];
    const fuori = sito ? terreno(sito, ep, L.tipo === 'accampamento', note, L.piani ? 6 : 16) : []; if (!L.piani && !fuori.length) return { errore: 'In questo luogo non c\'è niente da mettere in fila.' };
    const h = { tipo: 'pl_luogo', titolo: nome, testo: '', epoca: ep, piani: 0, sotto: L.piani ? Math.max(0, -Math.min(...L.piani.map(p => p.liv))) : 0, taglia: 'media', stato: rovina ? 'rovina' : 'vivo', fatto: rovina ? '' : FATTO[L.evento] || '', ambiente: L.mondo === 'spazio' ? 'spazio' : sito && sito.citta ? 'citta' : TERRA[(sito || {}).terreno] || 'pianura', ora: '', senza: [], ignote: [], inFila: true, stanze: [], corpi: [] };
    const via = h.ambiente === 'citta' || ep === 3 ? 'strada' : 'sentiero'; if (L.piani) h.stanze.push({ id: via, n: 1, nome: S[via].nome, ord: -1 });
    for (const x of fuori) if (x.dove === 'f') h.stanze.push({ id: x.id, n: 1, nome: x.nome, ord: x.ord }); else h.corpi.push({ id: stanza(x.id, x.nome), n: 1, nome: x.nome, ord: x.ord });
    miei.pl_luogo = Object.assign(copia(B), { id: 'pl_luogo', nome, forma: L.piani ? 'edificio' : 'aperto', fuori: [], stanze: L.piani ? copia(B.stanze) : [], ep, inEpoca: null, nomiEpoca: null });   // l'epoca l'ha gia' decisa il luogo: niente scambio di tipo
    // la pianta e' quella del luogo: per il tempo di questo conto il costruttore riceve lei, invece di farne una nuova
    const prima = Lab.Pianta; let motivo = '', m = null, murate = 0; const piano = L.piani ? L : null; if (piano) { delete piano.sito; for (const p of piano.piani) for (const z of p.stanze) delete z.est; }
    Lab.Pianta = (T, q, _h, su, oo) => { if (T.id !== 'pl_luogo' || !piano) return null; const V = copia(piano); for (const p of V.piani) for (const z of p.stanze) if (z.tipo === 'murata') { z.tipo = 'ripostiglio'; z.murata = true; z.nome = z.nome || 'Stanza murata'; murate++; } const E = N.perIlLab(V, Object.assign({}, oo, { tipo: casa || base, senza: [], chieste: Object.keys(S), epoca: ep }), S); if (E.no) { motivo = E.no; return null; } E.pianta = copia(piano); return E; };
    // una casa puo' somigliare a piu' tipi del catalogo (senza bagno e' una casa antica): si prende il primo che la riconosce
    let casa = ''; try { for (casa of piano && !L.edificio ? [base, 'casa_antica', 'capanna', 'casa'] : ['']) { m = P.crea(h, seme, miei); if (m && (!piano || m.pianta)) break; } } finally { Lab.Pianta = prima; }
    if (!m || piano && !m.pianta) return { errore: 'Questo edificio non si riesce a vedere di lato' + (motivo ? ': ' + motivo : '') + '. Prova con un altro numero.' };
    if (murate) note.push('Sulla pianta c\'è una stanza murata. Di lato ha un passaggio, altrimenti nel livello non ci si arriverebbe: se deve restare nascosto lo decidi tu.');
    m.tipo = base; for (const c of m.corpi) if (/^pl_/.test(c.tipo)) c.tipo = c.tipo === 'pl_luogo' ? base : (Object.keys(TIPI).find(k => TIPI[k].stanze.some(s => s.id === (miei[c.tipo].stanze[0] || {}).id)) || 'casa'); m.idea = piano ? 'Le stanze e le porte sono quelle della pianta.' : 'In fila, da quello che si incontra per primo arrivando.'; m.note = note.concat(m.note || []);
    return { mappa: m, note: m.note, base };
  }
  Lab.PostiLuogo = { converti };
})(typeof globalThis !== 'undefined' ? globalThis : this);
