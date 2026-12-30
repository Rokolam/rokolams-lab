// Rokolam's Lab: schermate del modulo «Dungeon di zona».
// Il generatore sta in js/dungeon.js e non sa nulla dello schermo. Qui: elenco dei dungeon salvati, pianta su canvas,
// schede tattiche, vista Master/Giocatore, aggancio ai luoghi della mappa, JSON e stampa.
// Un dungeon salvato e' fatto di parametri + seme: la pianta si rigenera identica ogni volta.
(function (root) {
  'use strict';
  const Lab = root.Lab, { h, icona, avviso, Archivio } = Lab, D = Lab.Dungeon, T = D.T, S = Lab.S;
  const CHIAVE = 'dungeon';
  const AMB = Object.fromEntries(D.AMBIENTI.map(a => [a[0], a])), STRATO = Object.fromEntries(D.STRATI);
  const TAGLIE = [['piccolo', 'Piccolo'], ['medio', 'Medio'], ['grande', 'Grande']], PERICOLI = [[1, 'Basso'], [2, 'Medio'], [3, 'Alto']];
  const TIPO_ZONA = { sommersa: 'sala sommersa' };
  const DA_EPOCA = { antica: 'fantasy', industriale: 'industriale', moderna: 'moderno', futura: 'moderno', dopo: 'postapo' };
  const maiuscola = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const pezziOr = or => (or.tipo === 'punto' ? [or.bioma, or.quota == null ? null : or.quota <= 0 ? 'fondale a ' + (-or.quota) + ' m' : or.quota + ' m di quota', or.vicino, or.regno, or.regione, or.terra] : [Lab.Mappa.TIPO_IT[or.tipo], or.popolo, or.regno, or.terra]).filter(Boolean);
  const semeACaso = () => String(100000 + Math.floor(Math.random() * 900000));
  const ora = () => new Date().toISOString();

  // ---------- archivio ----------
  let cache = null;
  const tutti = async () => cache || (cache = ((await Archivio.leggi(CHIAVE)) || []).filter(x => x && x.id && x.par));
  const salva = async () => { await Archivio.scrivi(CHIAVE, cache); if (Archivio.proteggi) Archivio.proteggi(); };
  const salvaPiano = Lab.antirimbalzo(() => { salva(); }, 450);
  // Una cosa arrivata dall'altro dispositivo (js/cassetto.js): entra nell'elenco gia' aperto, senza riscrivere quello che c'era.
  const metti = async (id, v) => { const l = await tutti(), i = l.findIndex(x => x.id === id); if (v) { if (i >= 0) l[i] = v; else l.unshift(v); } else if (i >= 0) l.splice(i, 1); await salva(); };
  const nuovo = (nome, par, origine) => ({ id: 'd_' + Lab.uid(), nome: nome || 'Dungeon', par: Object.assign({}, par), origine: origine || null, nomi: {}, note: {}, creato: ora(), aggiornato: ora() });
  const copia = x => JSON.parse(JSON.stringify(x));

  const fatti = new Map();
  const genera = x => { const k = JSON.stringify(x.par); let d = fatti.get(k); if (!d) { if (fatti.size > 10) fatti.clear(); d = D.genera(x.par); fatti.set(k, d); } return d; };
  // Chiave di nomi e appunti di una zona: nel primo piano (e nei dungeon a un piano) e' l'id della zona, come sempre; dal secondo in giu' 'p2:3', 'p3:1'…
  const kz = (d, id) => d.piano > 1 ? 'p' + d.piano + ':' + id : id;
  const nomiSu = (d, x) => Object.assign({}, d, { zone: d.zone.map(z => x.nomi && x.nomi[kz(d, z.id)] ? Object.assign({}, z, { nome: x.nomi[kz(d, z.id)] }) : z) });
  const conNomi = (d, x) => { const o = nomiSu(d, x); if (d.piani) o.piani = d.piani.map(p => nomiSu(p, x)); return o; };
  const quantiPiani = x => D.pianiDi(x.par);
  const sottoDi = x => [AMB[x.par.ambiente][1], (TAGLIE.find(t => t[0] === x.par.taglia) || TAGLIE[1])[1].toLowerCase(), quantiPiani(x) > 1 ? quantiPiani(x) + ' piani' : null, 'seme ' + x.par.seme].filter(Boolean).join(' · ');

  // ---------- pianta su canvas: colori, bordi e forme stanno in js/dungeon-stili.js ----------
  const St = Lab.DungeonStili;
  const dipingi = (cv, d, o) => St.dipingi(cv, d, (o && o.st) || St.risolvi(null, { carta: !!(o && o.chiaro) }), o);
  let oss = null;   // tiene la scala larga quanto dieci caselle della pianta che ha sopra, anche quando la pianta si stringe
  const chiave = (d, st) => h('div.dg-chiave', { style: 'font-family:' + st.carattere }, St.scala(d, st), St.legenda(d, st));

  // ---------- azioni sui dungeon ----------
  async function crea(nome, par, origine) { const l = await tutti(), x = nuovo(nome, par, origine); l.unshift(x); await salva(); Lab.vai('dungeon/' + x.id); return x; }
  async function rinomina(x) { const v = await Lab.chiedi({ titolo: 'Nome del dungeon', valore: x.nome, ph: 'Come si chiama questo posto' }); if (v == null || !v.trim() || v.trim() === x.nome) return; const prima = x.nome; x.nome = v.trim(); x.aggiornato = ora(); await salva(); Lab.ridisegna();
    avviso('Nome cambiato', '', { eti: 'Annulla', fai: async () => { x.nome = prima; await salva(); Lab.ridisegna(); } }); }
  async function duplica(x) { const l = await tutti(), y = copia(x); y.id = 'd_' + Lab.uid(); y.nome = x.nome + ' (copia)'; y.creato = y.aggiornato = ora(); l.splice(l.indexOf(x) + 1, 0, y); await salva(); Lab.ridisegna();
    avviso('Duplicato', '', { eti: 'Annulla', fai: async () => { cache = cache.filter(q => q.id !== y.id); await salva(); Lab.ridisegna(); } }); }
  async function chiediElimina(xs, dopo) {
    const uno = xs.length === 1;
    if (!await Lab.conferma({ titolo: uno ? 'Eliminare «' + xs[0].nome + '»?' : 'Eliminare ' + xs.length + ' dungeon?', testo: (uno ? 'Sparisce' : 'Spariscono') + ' dall\'elenco insieme ai nomi e agli appunti delle zone. Subito dopo puoi ancora annullare.' })) return;
    const prima = cache.slice(), ids = new Set(xs.map(x => x.id)); cache = cache.filter(x => !ids.has(x.id)); await salva(); S.selDg = null; if (dopo) dopo(); else Lab.ridisegna();
    avviso(uno ? 'Dungeon eliminato' : xs.length + ' dungeon eliminati', '', { eti: 'Annulla', fai: async () => { cache = prima; await salva(); avviso(uno ? 'Dungeon ripristinato' : 'Dungeon ripristinati'); Lab.ridisegna(); } });
  }
  // Cambia i parametri (o solo il seme) tenendo pronta la versione di prima per l'Annulla.
  async function cambia(x, par, messaggio) {
    const prima = copia(x), stessaPianta = String(par.seme) === String(x.par.seme) && par.ambiente === x.par.ambiente && par.taglia === x.par.taglia;
    x.par = Object.assign({}, par); if (!x.par.civilta) delete x.par.civilta; if (!stessaPianta) { x.nomi = {}; x.note = {}; } x.aggiornato = ora(); if (S.ui.dgv) { S.ui.dgv.zona = null; if (!stessaPianta) S.ui.dgv.piano = 1; } await salva(); Lab.ridisegna();
    avviso(messaggio, '', { eti: 'Annulla', fai: async () => { Object.assign(x, prima); await salva(); avviso('Tornato com\'era'); Lab.ridisegna(); } });
  }
  // JSON esportato. In testa: formato e versione_formato (D.FORMATO: un intero che sale solo quando la struttura cambia).
  // Le chiavi di sempre descrivono il dungeon, o il suo piano 1 se i piani sono piu' d'uno. Solo con piu' piani si aggiungono:
  //   piani: [{ piano, griglia, righe, correnti, ingresso, meta, zone, passaggi, elementi, verifica }]   stesse forme delle chiavi di primo livello; c'e' anche il piano 1
  //   scale: [{ da: { piano, zona, casella: [x, y] }, a: { piano, zona, casella: [x, y] } }]              stessa casella nei due piani
  //   verifica.piani e verifica.scale_combaciano
  const ESA = '0123456789abcdef';
  // Le chiavi che descrivono una pianta: valgono per il dungeon intero quando ha un piano solo, e per ogni piano quando ne ha di piu'.
  function jsonPianta(d, x, master) {
    const ver = D.verifica(d);
    return { griglia: { larghezza: d.W, altezza: d.H, metri_per_quadretto: d.metri },
      righe: Array.from({ length: d.H }, (_, y) => d.celle.slice(y * d.W, (y + 1) * d.W).map(t => ESA[t]).join('')), correnti: d.correnti, ingresso: d.ingresso, meta: master ? d.meta : null,
      zone: d.zone.map(z => Object.assign({ id: z.id, nome: z.nome, tipo: z.tipo, centro: [z.cx, z.cy], celle: z.celle, segreta: z.segreta, scheda: z.scheda }, master && x.note && x.note[kz(d, z.id)] ? { appunti: x.note[kz(d, z.id)] } : null)),
      passaggi: d.archi, elementi: d.elementi,
      verifica: { grafo_connesso: master ? d.rapporto.connesso : d.rapporto.connessoGiocatore, zone_raggiunte_a_piedi: ver.ok, zone: d.zone.length, passaggi: d.archi.length, riparazioni: d.rapporto.riparazioni } };
  }
  function comeJson(x, master) {
    const d = conNomi(D.vista(genera(x), master), x), p1 = jsonPianta(d.piani ? d.piani[0] : d, x, master);
    const out = { formato: 'rokolam-dungeon', versione_formato: D.FORMATO,
      generatore: "Rokolam's Lab · Dungeon di zona", versione: Lab.VERSIONE, versione_generatore: D.VERSIONE, nome: x.nome, vista: master ? 'master' : 'giocatore', parametri: x.par, stile: St.idDi(x),
      origine: x.origine && (master || !x.origine.segreto) ? x.origine : null,
      griglia: p1.griglia, legenda: Object.fromEntries(Object.entries(T).map(([k, v]) => [ESA[v], k.toLowerCase()])),
      righe: p1.righe, correnti: p1.correnti, ingresso: p1.ingresso, meta: p1.meta, zone: p1.zone, passaggi: p1.passaggi, elementi: p1.elementi, verifica: p1.verifica };
    if (d.piani) { const ver = D.verifica(d), casella = i => [i % d.W, Math.floor(i / d.W)];
      out.verifica = Object.assign({}, p1.verifica, { piani: d.piani.length, scale_combaciano: ver.scale });
      out.piani = d.piani.map(p => Object.assign({ piano: p.piano }, jsonPianta(p, x, master)));
      out.scale = d.scale.map(s => ({ da: { piano: s.da.piano, zona: s.da.zona, casella: casella(s.da.cella) }, a: { piano: s.a.piano, zona: s.a.zona, casella: casella(s.a.cella) } })); }
    return out;
  }
  const scaricaJson = (x, master) => { Lab.scarica(Lab.nomeFile(x.nome) + '-' + (master ? 'master' : 'giocatore') + '.json', JSON.stringify(comeJson(x, master), null, 1)); avviso('JSON scaricato (vista ' + (master ? 'Master' : 'Giocatore') + ')'); };

  // ---------- modulo dei parametri (nuovo dungeon e «Parametri») ----------
  function formPar(st) {
    const blocco = (eti, el, aiuto) => h('div.campo', h('span', eti, aiuto ? h('small', '  ' + aiuto) : null), el);
    const descr = h('p.nota', AMB[st.ambiente][2]);
    st.piani = Math.max(1, Math.min(D.MAX_PIANI, st.piani | 0 || 1));
    const gruppo = (voci, chiave, aria) => { const box = h('div.chips', { role: 'radiogroup', 'aria-label': aria }, voci.map(([id, nome]) => h('button.chip', { type: 'button', role: 'radio', 'aria-pressed': String(st[chiave] === id),
      onclick: e => { st[chiave] = id; box.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); if (chiave === 'ambiente') { descr.textContent = AMB[id][2]; piani.hidden = !D.ammettePiani(id); } } }, nome))); return box; };
    // piani: solo dove c'e' un «sotto» (al chiuso, rovine, caverne). Cambiando ambiente il controllo compare o sparisce; il numero scelto resta.
    const piani = h('div.campo.dg-campo-piani', { hidden: !D.ammettePiani(st.ambiente) }, h('span', 'Piani', h('small', '  uno sotto l\'altro, con le scale che combaciano')),
      gruppo(Array.from({ length: D.MAX_PIANI }, (_, k) => [k + 1, String(k + 1)]), 'piani', 'Numero di piani'));
    const strato = h('select', { 'aria-label': 'Epoca', onchange: () => { st.strato = strato.value; } }, D.STRATI.map(([id, n]) => h('option', { value: id, selected: st.strato === id }, n)));
    const seme = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'vuoto = a caso', 'aria-label': 'Seme', oninput: () => { st.seme = seme.value; } }); seme.value = st.seme == null ? '' : st.seme;
    const civ = h('input', { type: 'text', autocomplete: 'off', placeholder: 'es. Nani, Elfi dei boschi', 'aria-label': 'Civiltà che lo presidia', oninput: () => { st.civilta = civ.value; } }); civ.value = st.civilta || '';
    return h('div.dg-form',
      blocco('Ambiente', gruppo(D.AMBIENTI.map(a => [a[0], a[1]]), 'ambiente', 'Ambiente')), descr,
      blocco('Taglia', gruppo(TAGLIE, 'taglia', 'Taglia')), piani,
      blocco('Pericolo', gruppo(PERICOLI, 'pericolo', 'Pericolo')),
      Lab.altre('dungeon', h('label.campo', h('span', 'Epoca', h('small', '  decide presenze, trappole e bottino')), strato),
      h('label.campo', h('span', 'Civiltà che lo presidia', h('small', '  facoltativa')), civ),
      blocco('Seme', h('div.fila', h('div.cresce', seme), h('button.btn', { type: 'button', onclick: () => { seme.value = st.seme = semeACaso(); } }, icona('rigenera'), 'Tira')), 'stesso seme, stessa pianta')));
  }
  const parDa = st => { const p = { seme: String(st.seme == null ? '' : st.seme).trim() || semeACaso(), ambiente: st.ambiente, taglia: st.taglia, strato: st.strato, pericolo: st.pericolo }; const c = String(st.civilta || '').trim(); if (c) p.civilta = c; if (D.pianiDi({ ambiente: p.ambiente, piani: st.piani }) > 1) p.piani = D.pianiDi({ ambiente: p.ambiente, piani: st.piani }); return p; };

  // ---------- dai luoghi della mappa ----------
  const stratoDi = p => DA_EPOCA[p.epoca] || 'fantasy';
  async function daLuogo(p, l) {
    const gia = (await tutti()).find(x => x.origine && x.origine.progetto === p.id && x.origine.luogo === l.id);
    if (gia) { Lab.vai('dungeon/' + gia.id); avviso('Questo luogo ha già il suo dungeon'); return gia; }
    const M = p.mappa, rg = Lab.Mappa.regno(M, l.regno), abitato = l.tipo !== 'ruin' && l.tipo !== 'cave' && l.stato !== 'destroyed';
    const par = { seme: D.semeDa(M.fonte.seme, l.id), ambiente: D.suggerisci(l), taglia: l.capitale || l.tipo === 'city' ? 'grande' : l.tipo === 'village' || l.tipo === 'outpost' ? 'piccolo' : 'medio', strato: stratoDi(p), pericolo: l.tipo === 'cave' || l.tipo === 'ruin' ? 3 : 2 };
    if (abitato && (l.sottorazza || l.razza)) { par.civilta = l.sottorazza || maiuscola(l.razza); if (l.tinta) par.tinta = l.tinta; }
    return crea(l.nome, par, { progetto: p.id, titolo: p.titolo, luogo: l.id, nome: l.nome, tipo: l.tipo, regno: rg ? rg.nome : null, terra: l.terra || null, bioma: l.bioma || null, razza: l.razza || null, popolo: l.sottorazza || null, natura: l.natura || null, costruttori: l.sottorazzaOrig || l.razzaOrig || null, semeMappa: M.fonte.seme, segreto: !!l.nascosto });
  }
  // Un punto qualunque della mappa: il seme viene dal mondo e dalle coordinate (a passi di 0,05 gradi, circa 5 km), l'ambiente da mare, costa, quota e luoghi vicini.
  const chiavePunto = pt => (Math.round(pt.lat * 20) / 20).toFixed(2) + ',' + (Math.round(pt.lon * 20) / 20).toFixed(2);
  const nomePunto = pt => (pt.mare ? (pt.costa ? 'Bassofondo' : 'Fondale') : pt.lago ? 'Lago' : pt.acqua === 'fiume' ? 'Ansa del fiume' : maiuscola(pt.bioma || 'Terra')) + (pt.noto && pt.noto.km < 400 ? ' presso ' + pt.noto.nome : pt.terra ? ' di ' + pt.terra : '');
  function parDaPunto(p, pt, seme) {
    const selvaggio = !pt.abitato || pt.abitato.km > 400, estremo = /rocc|calotta|ghiacc/i.test(pt.bioma || '') || (pt.mare && pt.quota != null && pt.quota < -3000);
    const par = { seme: D.semeDa(seme != null ? seme : p.mappa.fonte.seme, 'punto', chiavePunto(pt)), ambiente: D.suggerisciPunto(pt), taglia: 'medio', strato: p ? stratoDi(p) : 'fantasy', pericolo: selvaggio || estremo ? 3 : pt.abitato.km < 60 ? 1 : 2 };
    if (pt.regno && (pt.regno.esatto || pt.abitato.km < 150) && (pt.regno.sottorazza || pt.regno.razza)) { par.civilta = pt.regno.sottorazza || maiuscola(pt.regno.razza); if (pt.regno.tinta) par.tinta = pt.regno.tinta; }
    return par;
  }
  async function daPunto(p, pt) {
    const k = chiavePunto(pt), gia = (await tutti()).find(x => x.origine && x.origine.progetto === p.id && x.origine.punto === k);
    if (gia) { Lab.vai('dungeon/' + gia.id); avviso('Questo punto ha già il suo dungeon'); return gia; }
    return crea(nomePunto(pt), parDaPunto(p, pt), origineDi(p, pt, p.mappa.fonte.seme));
  }
  const origineDi = (p, pt, seme) => ({ progetto: p ? p.id : null, titolo: p ? p.titolo : null, punto: chiavePunto(pt), lat: pt.lat, lon: pt.lon, nome: Lab.Mappa.gradi(pt.lat, pt.lon), tipo: 'punto',
    bioma: pt.mare ? (pt.costa ? 'mare sotto costa' : 'mare aperto') : pt.lago ? 'lago' : pt.acqua === 'fiume' ? [pt.bioma, 'sul fiume'].filter(Boolean).join(', ') : pt.bioma || null, quota: pt.quota,
    vicino: pt.noto && pt.noto.km < 400 ? (pt.noto.km < 3 ? 'a ' + pt.noto.nome : 'a ' + pt.noto.km + ' km da ' + pt.noto.nome) : null, regno: pt.regno && (pt.regno.esatto || pt.abitato.km < 150) ? pt.regno.nome : null, regione: pt.regione || null, terra: pt.terra || null, semeMappa: seme, segreto: false });
  // Una zona esportata da Esplora (58 km attorno a un punto): il dungeon nasce dal suo centro, con quota, acqua e luoghi veri di quei chilometri.
  // Stesso seme e stesse coordinate danno la stessa pianta del «punto» scelto sulla mappa dell'hub. Se c'e' un progetto con lo stesso mondo, il dungeon gli resta agganciato.
  async function daZona(z) {
    const p = (await Archivio.progetti()).filter(q => q.mappa && q.mappa.fonte && z && String(q.mappa.fonte.seme) === String(z.seme)).sort((a, b) => (b.aggiornato || '').localeCompare(a.aggiornato || ''))[0] || null;
    let pt; try { pt = Lab.Mappa.daZona(z, S.master, p ? p.mappa : null); } catch (e) { avviso(e.message, 'errore'); return null; }
    const k = chiavePunto(pt), gia = (await tutti()).find(x => x.origine && x.origine.punto === k && String(x.origine.semeMappa) === String(z.seme));
    if (gia) { Lab.vai('dungeon/' + gia.id); avviso('Questo punto ha già il suo dungeon'); return gia; }
    return crea(nomePunto(pt), parDaPunto(p, pt, z.seme), Object.assign(origineDi(p, pt, z.seme), { zona: { lato: pt.zona.lato, passo: pt.zona.passo, cose: pt.zona.cose } }));
  }
  async function caricaZona(files) { const f = files && files[0]; if (!f) return; let j; try { j = JSON.parse(await Lab.leggiTesto(f)); } catch { return avviso('Il file non è un JSON valido.', 'errore'); }
    if (!Lab.Mappa.eZona(j)) return avviso(Lab.Mappa.eMappaSimulatore(j) ? 'Questo è un mondo intero: caricalo nella scheda Mappa di un progetto del Regista.' : 'Questo file non è una zona esportata dal Simulatore.', 'errore');
    return daZona(j); }
  // Zona dal simulatore: quella appena esportata dentro l'hub, oppure un file.
  const bloccoZona = () => h('div.dg-zona', { style: 'margin-top:16px' },
    S.zona ? h('div.avvertenza', { style: 'background:var(--accento-fondo);color:var(--accento);margin-top:0' }, icona('mappa'), h('span', { style: 'flex:1' }, 'Dal simulatore è appena uscita una zona: ', h('b', S.zona.nome), '.'), h('button.btn.piccolo.pri', { 'data-zona': '', onclick: async () => { const c = S.zona; S.zona = null; await daZona(c.json); } }, 'Crea il dungeon')) : null,
    h('div.fila', { style: 'margin-top:10px' }, Lab.tastoFile('.btn.piccolo', '.json,application/json', false, caricaZona, icona('esporta', 'p'), 'Carica una zona (JSON)')),
    h('p.nota', 'Per il dettaglio vero a 50 km: nel simulatore apri Vista → «Esplora fino a 50 km», tieni premuto sul punto e scegli «Esporta la zona». Qui diventa un dungeon con quota, acqua e luoghi di quei 58 km.'));
  async function sezMappa(ui) {
    const progetti = (await Archivio.progetti()).filter(p => p.mappa && p.mappa.luoghi && p.mappa.luoghi.length).sort((a, b) => (b.aggiornato || '').localeCompare(a.aggiornato || ''));
    if (!progetti.length) return Lab.sez('Da un luogo della mappa', null, h('p.nota', { style: 'margin-top:0' }, 'Quando un progetto del Regista ha una mappa del Simulatore, qui scegli una caverna, una rovina o un insediamento e il dungeon nasce da lì: stesso luogo, stessa pianta.'),
      h('div.fila', { style: 'margin-top:12px' }, h('a.btn.piccolo', { href: '#/story' }, icona('scene', 'p'), 'Apri Regista'), h('a.btn.piccolo', { href: '#/simulatore' }, icona('mappa', 'p'), 'Apri il simulatore')), bloccoZona());
    const p = progetti.find(q => q.id === ui.prog) || progetti[0], M = p.mappa, voci = Lab.Mappa.voci(M, S.master).filter(v => v.id[0] === 's');
    const GR = [['caverne', 'Caverne'], ['rovine', 'Rovine'], ['insediamenti', 'Insediamenti']].filter(g => voci.some(v => v.gruppo === g[0])).concat([['punto', 'Un punto']]);
    if (!GR.some(g => g[0] === ui.gr)) ui.gr = GR[0][0];
    if (!ui.pt || ui.pt.prog !== p.id) ui.pt = { prog: p.id, lat: null, lon: null, km: 0 };
    const lista = h('div.lista'), piu = h('p.nota'), corpo = h('div');
    const dis = () => { const t = (ui.q || '').trim().toLowerCase(), el = voci.filter(v => t ? (v.nome + ' ' + v.sotto).toLowerCase().includes(t) : v.gruppo === ui.gr), mostrati = el.slice(0, 24);
      lista.replaceChildren(...(mostrati.length ? mostrati.map(v => { const l = Lab.Mappa.perId(M, v.id), amb = D.suggerisci(l);
        return h('button.riga', { 'aria-label': 'Genera il dungeon di ' + v.nome, onclick: () => daLuogo(p, l) }, h('div.corpo', h('b', v.nome), h('small', v.sotto)), h('span.fine', v.segreto ? h('span.tag.m', icona('lucchetto'), 'segreto') : null, h('span.tag', AMB[amb][1]), icona('freccia'))); })
        : [h('p.nota', { style: 'padding:14px 0' }, 'Nessun luogo con questo nome.')]));
      piu.textContent = el.length > mostrati.length ? 'Altri ' + (el.length - mostrati.length) + ': scrivi un nome per trovarli.' : ''; };
    const q = h('input', { type: 'search', placeholder: 'Cerca un luogo', 'aria-label': 'Cerca un luogo della mappa', autocomplete: 'off', oninput: () => { ui.q = q.value; dis(); } }); q.value = ui.q || '';
    const gruppi = h('div.chips', { role: 'radiogroup', 'aria-label': 'Tipo di luogo' }, GR.map(([id, n]) => h('button.chip', { role: 'radio', 'aria-pressed': String(ui.gr === id), onclick: e => { ui.gr = id; ui.q = q.value = ''; gruppi.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); mostra(); } }, n)));
    const scegliP = progetti.length > 1 ? h('label.campo', { style: 'margin-top:0' }, h('span', 'Progetto'), (() => { const s = h('select', { 'aria-label': 'Progetto', onchange: () => { ui.prog = s.value; ui.q = ''; Lab.ridisegna(); } }, progetti.map(q2 => h('option', { value: q2.id, selected: q2.id === p.id }, q2.titolo))); return s; })()) : null;
    const scegli = () => Lab.Punto.scelta({ M, master: S.master, stato: ui.pt, azioni: pt => { const amb = D.suggerisciPunto(pt), qui = pt.vicino && pt.vicino.km < 30 ? Lab.Mappa.perId(M, pt.vicino.id) : null;
      return [h('button.btn.pri', { 'data-punto': '', onclick: () => daPunto(p, pt) }, icona('piu', 'p'), 'Dungeon qui'), h('span.tag', AMB[amb][1]), qui ? h('button.btn.piccolo', { onclick: () => daLuogo(p, qui) }, 'Dungeon di ' + qui.nome) : null]; } });
    const mostra = () => { if (ui.gr === 'punto') corpo.replaceChildren(scegli()); else { corpo.replaceChildren(h('div.cerca', { style: 'margin:12px 0 4px' }, icona('cerca'), q), lista, piu); dis(); } };
    mostra();
    return Lab.sez('Da un luogo della mappa', null,
      h('p.nota', { style: 'margin-top:0' }, progetti.length > 1 ? 'Il seme viene dal mondo e dal luogo: lo stesso posto dà sempre la stessa pianta.' : '«' + p.titolo + '», mondo del seme ' + M.fonte.seme + '. Lo stesso posto dà sempre la stessa pianta; epoca e civiltà vengono dal progetto e dal luogo.'),
      scegliP, h('div', { style: 'margin-top:12px' }, gruppi), corpo,
      S.master ? null : h('p.nota', 'Vista Giocatore: caverne e luoghi segreti non compaiono.'), bloccoZona());
  }

  // ---------- elenco ----------
  async function paginaElenco(errore) {
    const lista = await tutti(), sel = S.selDg || null;
    const ui = S.ui.dg = S.ui.dg || { ambiente: 'chiuso', taglia: 'medio', strato: 'fantasy', pericolo: 2, seme: '', civilta: '', q: '', gr: null, prog: null };
    const menuDg = x => Lab.menu(x.nome, [
      { eti: 'Apri', icona: 'freccia', fai: () => Lab.vai('dungeon/' + x.id) },
      { eti: 'Modifica il nome', icona: 'penna', fai: () => rinomina(x) },
      { eti: 'Duplica', icona: 'copia', fai: () => duplica(x) },
      { eti: 'Scarica il JSON', icona: 'esporta', fai: () => scaricaJson(x, S.master) },
      lista.length > 1 ? { eti: 'Seleziona più dungeon', icona: 'spunta', fai: () => { S.selDg = new Set([x.id]); Lab.ridisegna(); } } : null,
      { eti: 'Elimina', icona: 'cestino', pericolo: true, fai: () => chiediElimina([x]) }], sottoDi(x));
    const riga = x => { const testi = [h('b', x.nome), h('small', [sottoDi(x), x.origine ? 'da ' + x.origine.nome : null, Lab.dataBreve(x.aggiornato)].filter(Boolean).join(' · '))];
      if (sel) { const su = sel.has(x.id); return h('button.riga.selez', { role: 'checkbox', 'aria-checked': String(su), onclick: () => { if (su) sel.delete(x.id); else sel.add(x.id); Lab.ridisegna(); } }, h('span.casella', su ? icona('spunta', 'p') : null), h('span.corpo', ...testi)); }
      return Lab.pressione(h('div.riga', h('a.corpo', { href: '#/dungeon/' + x.id, draggable: 'false' }, ...testi), h('span.fine', Lab.tastoAltro(x.nome, () => menuDg(x)))), () => menuDg(x)); };
    const scelti = sel ? lista.filter(x => sel.has(x.id)) : [];
    const nome = h('input', { type: 'text', placeholder: 'Nome (facoltativo)', 'aria-label': 'Nome del nuovo dungeon', autocomplete: 'off' });
    const generaNuovo = () => { const par = parDa(ui); ui.seme = ''; crea(nome.value.trim() || AMB[par.ambiente][1] + ' ' + par.seme, par, null); };
    const main = h('main',
      h('div.testa', h('h1.titolone', 'Dungeon di zona'), h('p.sotto', 'Scegli l\'ambiente e tocca «Genera»: esce la pianta, con una scheda per ogni zona.')),
      errore ? h('div.avvertenza.err', icona('avviso'), errore) : null,
      lista.length ? h('div', h('div.lista', lista.map(riga)), sel ? null : h('p.nota', 'Tieni premuto un dungeon, o tocca i tre puntini, per duplicarlo, rinominarlo o eliminarlo.')) : null,
      Lab.sez(lista.length ? 'Nuovo dungeon' : 'Il primo dungeon', null, formPar(ui), h('div.fila', { style: 'margin-top:18px' }, h('div.cresce', nome), h('button.btn.pri', { onclick: generaNuovo }, icona('piu'), 'Genera'))),
      await sezMappa(ui),
      sel ? Lab.barraSel(scelti.length, ['dungeon', 'dungeon'], [h('button.btn.piccolo.peri', { disabled: !scelti.length, onclick: () => chiediElimina(scelti) }, icona('cestino', 'p'), 'Elimina')], () => { S.selDg = null; Lab.ridisegna(); }) : null);
    return { barra: Lab.barra({ titolo: 'Dungeon di zona', sotto: 'Luoghi', indietro: () => Lab.vai('luoghi'), vista: true,
      azioni: lista.length > 1 ? h('button.btn.piccolo.nudo', { 'aria-pressed': String(!!sel), onclick: () => { S.selDg = sel ? null : new Set(); Lab.ridisegna(); } }, sel ? 'Fine' : 'Seleziona') : null }), main, classe: sel ? 'con-sel' : '' };
  }

  // ---------- scheda tattica di una zona ----------
  // vai(piano, x, y): porta al piano dall'altra parte di una scala (solo sulla pagina del dungeon)
  function scheda(z, d, x, master, vai) {
    const s = z.scheda, nomeZ = id => { const q = d.zone.find(k => k.id === id); return q ? q.nome : 'zona ' + id; }, righe = [], kn = kz(d, z.id);
    righe.push(['Misura', s.area + ' quadretti, circa ' + s.mq + ' m²']);
    righe.push(['Uscite', s.uscite.length ? h('ul', s.uscite.map(u => h('li' + (u.segreta ? '.m' : ''), h('b', String(u.a)), ' ' + nomeZ(u.a) + ': ' + u.tipo + ', ' + u.passi + (u.passi === 1 ? ' passo' : ' passi') + (u.tipo === 'porta' || u.tipo === 'passaggio segreto' ? '' : u.fronte === 1 ? ', largo un quadretto' : ', largo ' + u.fronte))))
      : 'nessuna in vista']);
    if (s.scale && s.scale.length) righe.push(['Scale', h('ul.dg-scale', s.scale.map(q => h('li', h('span', q.testo + ' (colonna ' + (q.x + 1) + ', riga ' + (q.y + 1) + ')'),
      vai ? h('button.btn.piccolo', { type: 'button', 'aria-label': 'Vai al piano ' + q.alPiano, dataset: { vaiPiano: q.alPiano }, onclick: () => vai(q.alPiano, q.x, q.y) }, icona(q.verso === 'giu' ? 'giu' : 'su', 'p'), 'Piano ' + q.alPiano) : null)))]);
    righe.push(['Strettoia', s.stretto ? (s.stretto === 1 ? 'un quadretto (' + String(d.metri).replace('.', ',') + ' m): la tengono in due' : s.stretto + ' quadretti nel punto più stretto') : 'nessuna']);
    righe.push(['Ripari', s.ripari ? String(s.ripari) : 'nessuno']);
    righe.push(['Vista', s.campo + '% del terreno entro 9 quadretti' + (s.vede.length ? '; vede ' + (s.vede.length === 1 ? 'la zona ' : 'le zone ') + s.vede.join(', ') : '; nessun\'altra zona in vista')]);
    righe.push(['Luce', s.luce]);
    if (s.difficile || s.acqua) righe.push(['Terreno', [s.difficile ? s.difficile + '% difficile' : null, s.acqua ? s.acqua + '% a nuoto' : null].filter(Boolean).join(', ')]);
    righe.push(['Tattica', s.tattica]);
    const segrete = master && (s.presenza || s.pericolo || s.bottino || s.master) ? h('div.solo-m', h('div.eti', icona('lucchetto', 'p'), 'Solo Master'), h('dl',
      s.presenza ? [h('dt', 'Presenze'), h('dd', maiuscola(s.presenza))] : null, s.pericolo ? [h('dt', 'Pericolo'), h('dd', maiuscola(s.pericolo))] : null, s.bottino ? [h('dt', 'Bottino'), h('dd', maiuscola(s.bottino))] : null, s.master ? [h('dt', 'Nota'), h('dd', s.master)] : null)) : null;
    const modifica = master ? h('div.dg-mod',
      h('label.campo', h('span', 'Nome della zona'), Lab.testo(x.nomi && x.nomi[kn] || '', v => { x.nomi = x.nomi || {}; if (v.trim()) x.nomi[kn] = v.trim(); else delete x.nomi[kn]; x.aggiornato = ora(); salvaPiano(); }, { ph: z.nome, aria: 'Nome della zona ' + z.id })),
      h('label.campo', h('span', 'Appunti', h('small', '  restano al Master')), Lab.area(x.note && x.note[kn] || '', v => { x.note = x.note || {}; if (v.trim()) x.note[kn] = v; else delete x.note[kn]; x.aggiornato = ora(); salvaPiano(); }, { ph: 'Chi c\'è davvero, che cosa succede se…', aria: 'Appunti sulla zona ' + z.id }))) : null;
    return h('div.dg-scheda', h('dl', righe.flatMap(([k, v]) => [h('dt', k), h('dd', v)])), segrete, modifica);
  }

  // ---------- un dungeon ----------
  // La tavola del visore è già quella in alta definizione (circa 3000 px di lato lungo): Salva e Condividi danno il PNG HD.
  // d e' il piano mostrato; nP quanti piani ha il dungeon. Con piu' piani titolo, tavola e nome del file dicono di che piano si tratta.
  function apriVisore(x, d, master, nP) {
    const piu = nP > 1, titolo = x.nome + (piu ? ' · piano ' + d.piano : ''), st = St.risolvi(x), cv = St.tavola(d, piu ? Object.assign({}, x, { nome: titolo }) : x, st, { cella: Math.round(3000 / d.W), master });
    Lab.visore({ titolo, sotto: (master ? 'Vista Master' : 'Vista Giocatore') + ' · seme ' + x.par.seme, elemento: cv, nomeFile: Lab.nomeFile(x.nome) + (piu ? '-piano' + d.piano : '') + '-' + (master ? 'master' : 'giocatore') + '.png',
      info: [['Seme', x.par.seme], ['Ambiente', AMB[x.par.ambiente][1]], ['Piano', piu ? d.piano + ' di ' + nP : null], ['Griglia', d.W + ' × ' + d.H + ' quadretti da ' + String(d.metri).replace('.', ',') + ' m'], ['Immagine', 'PNG ' + cv.width + ' × ' + cv.height + ' px'], ['Epoca', STRATO[x.par.strato]], ['Civiltà', x.par.civilta || null], ['Pericolo', PERICOLI[x.par.pericolo - 1][1]], ['Stile', st.nome + (x.stile ? '' : ' (dall\'epoca)')],
        ['Zone', d.zone.length + (master && d.rapporto.segrete ? ' (' + d.rapporto.segrete + (d.rapporto.segrete === 1 ? ' segreta)' : ' segrete)') : '')], ['Passaggi', d.archi.length], ['Vista', master ? 'Master: segreti visibili' : 'Giocatore: segreti nascosti'],
        ['Origine', x.origine && (master || !x.origine.segreto) ? x.origine.nome + ', mondo del seme ' + x.origine.semeMappa : null]] });
  }
  async function paginaDungeon(x) {
    // tutto: il dungeon intero; d: il piano mostrato (con un piano solo sono la stessa cosa). Pianta, zone, schede, visore e PNG riguardano d.
    const master = S.master, tutto = conNomi(D.vista(genera(x), master), x), nP = tutto.piani ? tutto.piani.length : 1;
    const ui = S.ui.dgv = S.ui.dgv && S.ui.dgv.id === x.id ? S.ui.dgv : { id: x.id, zona: null, piano: 1 }; ui.piano = Math.max(1, Math.min(nP, ui.piano | 0 || 1));
    const d = nP > 1 ? tutto.piani[ui.piano - 1] : tutto, ver = D.verifica(d), connesso = ver.ok && (master ? d.rapporto.connesso : d.rapporto.connessoGiocatore), verTutto = nP > 1 ? D.verifica(tutto) : null;
    if (ui.zona && !d.zone.some(z => z.id === ui.zona)) ui.zona = null;
    const vaiPiano = (n, zona) => { if (n === ui.piano) return; ui.piano = n; ui.zona = zona || null; ui.scorri = null; Lab.ridisegna(); };
    // dall'altra parte di una scala: stessa casella, nel piano accanto; si apre la zona dove la scala arriva
    const oltreScala = (n, sx, sy) => { const cella = sy * d.W + sx, s = tutto.scale.find(q => q.da.cella === cella && ((q.da.piano === ui.piano && q.a.piano === n) || (q.a.piano === ui.piano && q.da.piano === n))); vaiPiano(n, s ? (s.da.piano === n ? s.da.zona : s.a.zona) : null); };
    const filaPiani = nP > 1 ? h('div.chips.dg-piani', { role: 'radiogroup', 'aria-label': 'Piano mostrato' }, tutto.piani.map(p => h('button.chip', { type: 'button', role: 'radio', 'aria-pressed': String(p.piano === ui.piano), dataset: { piano: p.piano }, onclick: () => vaiPiano(p.piano) }, 'Piano ' + p.piano))) : null;
    const st = St.risolvi(x);
    const cv = St.dipingi(h('canvas', { role: 'img', 'aria-label': 'Pianta di ' + x.nome + (nP > 1 ? ', piano ' + ui.piano + ' di ' + nP : '') + ': ' + d.zone.length + ' zone numerate, stile ' + st.nome }), d, st, { cella: 16, sel: ui.zona, numeri: d.W > 64 ? 1.7 : d.W > 50 ? 1.45 : 1.2 });
    const scegliStile = async id => { if ((x.stile || null) === id) return; x.stile = id; if (!id) delete x.stile; x.aggiornato = ora(); await salva(); Lab.ridisegna(); };
    const stili = h('div.campo.dg-stile', h('span', 'Stile della pianta', h('small', '  vale anche per PNG e stampa')),
      h('div.chips', { role: 'radiogroup', 'aria-label': 'Stile della pianta' }, [[null, 'Dall\'epoca']].concat(St.ORDINE.map(id => [id, St.STILI[id].nome])).map(([id, nome]) =>
        h('button.chip', { type: 'button', role: 'radio', 'aria-pressed': String((x.stile || null) === id), dataset: { stile: id || 'auto' }, onclick: () => scegliStile(id) }, nome))),
      h('p.nota', (x.stile ? '' : 'Per «' + STRATO[x.par.strato] + '» esce ' + st.nome + '. ') + st.sotto + (st.tinta ? ' Porte e filetto prendono il colore di chi presidia: ' + x.par.civilta + '.' : '')));
    const tornaElenco = () => Lab.vai('dungeon');
    const parametri = () => { const st = Object.assign({ civilta: '' }, x.par); Lab.foglio(chiudi => [h('h2', 'Parametri'), formPar(st),
      h('div.pannello-azioni', h('button.btn', { onclick: () => chiudi(null) }, 'Annulla'), h('button.btn.pri', { 'data-primo': '', onclick: () => chiudi(true) }, 'Rigenera'))]).then(v => { if (v === true) cambia(x, parDa(st), 'Dungeon rigenerato'); }); };
    const nuovoSeme = () => cambia(x, Object.assign({}, x.par, { seme: semeACaso() }), 'Nuova pianta');
    const stampa = () => Lab.vai('dungeon/' + x.id + '/stampa/' + (master ? 'master' : 'giocatore'));
    const menuDg = () => Lab.menu(x.nome, [
      { eti: 'Nuova pianta (altro seme)', icona: 'rigenera', fai: nuovoSeme },
      { eti: 'Parametri', icona: 'ingranaggio', fai: parametri },
      { eti: 'Modifica il nome', icona: 'penna', fai: () => rinomina(x) },
      { eti: 'Duplica', icona: 'copia', fai: () => duplica(x) },
      { eti: 'Scarica il JSON (' + (master ? 'Master' : 'Giocatore') + ')', icona: 'esporta', fai: () => scaricaJson(x, master) },
      { eti: 'Anteprima di stampa', icona: 'stampa', fai: stampa },
      { eti: 'Elimina', icona: 'cestino', pericolo: true, fai: () => chiediElimina([x], tornaElenco) }], sottoDi(x));
    const copiaSeme = async () => { try { await navigator.clipboard.writeText(String(x.par.seme)); avviso('Seme copiato: ' + x.par.seme); } catch { avviso('Seme: ' + x.par.seme); } };
    const or = x.origine && (master || !x.origine.segreto) ? x.origine : null;
    const zone = h('div.lista.dg-zone', d.zone.flatMap(z => { const aperta = ui.zona === z.id, ing = z.id === d.ingresso, meta = d.meta && z.id === d.meta;
      const r = h('button.riga', { 'aria-expanded': String(aperta), dataset: { zona: z.id }, onclick: () => { ui.zona = aperta ? null : z.id; Lab.ridisegna(); } },
        h('span.num' + (ing ? '.in' : meta ? '.meta' : ''), String(z.id)),
        h('div.corpo', h('b', z.nome), h('small', [TIPO_ZONA[z.tipo] || z.tipo].concat(z.scheda.ruoli).join(' · '))),
        h('span.fine', z.segreta ? h('span.tag.m', icona('lucchetto'), 'segreta') : null, icona(aperta ? 'su' : 'giu')));
      return aperta ? [r, scheda(z, d, x, master, nP > 1 ? oltreScala : null)] : [r]; }));
    const main = h('main.dg',
      h('div.chips.dg-dati', h('span.tag.a', AMB[x.par.ambiente][1]), nP > 1 ? h('span.tag', nP + ' piani') : null, h('span.tag', d.W + '×' + d.H + ' · ' + Math.round(d.W * d.metri) + '×' + Math.round(d.H * d.metri) + ' m'), h('span.tag', STRATO[x.par.strato]), x.par.civilta ? h('span.tag', x.par.civilta) : null, h('span.tag', 'pericolo ' + PERICOLI[x.par.pericolo - 1][1].toLowerCase()),
        h('button.tag.seme', { 'aria-label': 'Copia il seme ' + x.par.seme, onclick: copiaSeme }, icona('copia'), 'seme ' + x.par.seme)),
      or ? h('p.nota.dg-origine', icona('mappa', 'p'), h('span', or.tipo === 'punto' ? 'Da un punto a ' : 'Da ', h('b', or.nome), pezziOr(or).length ? ' (' + pezziOr(or).join(', ') + ')' : '', ', mondo del seme ' + or.semeMappa + '.', or.costruttori && or.tipo === 'ruin' ? ' Costruito da: ' + or.costruttori + '.' : '', or.zona ? ' Dettaglio dalla zona di ' + Math.round(or.zona.lato) + ' km del simulatore' + (or.zona.cose && or.zona.cose.length ? ': ' + or.zona.cose.join(', ') : '') + '.' : '')) : null,
      filaPiani,
      h('button.dg-mappa', { 'aria-label': 'Apri la pianta' + (nP > 1 ? ' del piano ' + ui.piano : '') + ' a tutto schermo', style: 'background:' + st.carta, onclick: () => apriVisore(x, d, master, nP) }, cv, h('span.apri', icona('cerca', 'p'), 'Ingrandisci')),
      h('p.dg-verifica' + (connesso ? '' : '.no'), icona(connesso ? 'spunta' : 'avviso', 'p'), connesso
        ? h('span', h('b', nP > 1 ? 'Piano ' + ui.piano + ' connesso.' : 'Connesso.'), ' ' + d.zone.length + ' zone e ' + d.archi.length + ' passaggi: ' + (d.piano > 1 ? 'dalla scala d\'arrivo' : 'dall\'ingresso') + ' si arriva a piedi o a nuoto in tutte' + (master ? (d.rapporto.segrete ? '; ' + d.rapporto.segrete + (d.rapporto.segrete === 1 ? ' zona segreta' : ' zone segrete') + ' dietro un passaggio nascosto' : '') + (d.rapporto.trappole ? ', ' + d.rapporto.trappole + (d.rapporto.trappole === 1 ? ' trappola' : ' trappole') : '') + '.' : ', senza passaggi segreti.'))
        : h('span', h('b', nP > 1 ? 'Piano ' + ui.piano + ' non connesso.' : 'Non connesso.'), ' La verifica ha trovato zone isolate (' + ver.fuori.join(', ') + '): tira un altro seme.')),
      verTutto ? h('p.dg-verifica' + (verTutto.ok ? '' : '.no'), icona(verTutto.ok ? 'spunta' : 'avviso', 'p'), verTutto.ok
        ? h('span', h('b', nP + ' piani collegati.'), (tutto.scale.length === 1 ? ' La scala combacia: sta' : ' Le ' + tutto.scale.length + ' scale combaciano: ognuna sta') + ' nella stessa casella del piano di sopra e di quello di sotto.' + (master ? ' La meta è all\'ultimo piano.' : ''))
        : h('span', h('b', 'Piani da controllare.'), ' ' + [verTutto.piani.filter(p => !p.ok).length ? 'Piani con zone isolate: ' + verTutto.piani.filter(p => !p.ok).map(p => p.piano).join(', ') + '.' : null, verTutto.scale ? null : 'Scale che non combaciano' + (verTutto.scaleRotte.length ? ': ' + verTutto.scaleRotte.join(', ') : '') + '.'].filter(Boolean).join(' ') + ' Tira un altro seme.')) : null,
      chiave(d, st), stili,
      Lab.sez(nP > 1 ? 'Zone del piano ' + ui.piano : 'Zone', h('span.eti-n', master ? 'Vista Master' : 'Vista Giocatore'), zone),
      h('div.fila.dg-azioni', h('button.btn', { onclick: nuovoSeme }, icona('rigenera'), 'Nuova pianta'), h('button.btn', { onclick: parametri }, icona('ingranaggio'), 'Parametri'),
        h('button.btn', { onclick: () => scaricaJson(x, master) }, icona('esporta'), 'JSON'), h('button.btn', { 'data-hd': '', onclick: () => apriVisore(x, d, master, nP) }, icona('cerca'), nP > 1 ? 'PNG HD piano ' + ui.piano : 'PNG HD'), h('button.btn', { onclick: stampa }, icona('stampa'), 'Stampa o PDF')),
      h('p.nota', master ? 'Stai guardando tutto: zone segrete, trappole, presenze e bottino. Passa a Giocatore (in alto) per la pianta da mostrare al tavolo.' : 'Vista da mostrare ai giocatori: niente zone segrete, trappole, presenze né bottino. Anche JSON e stampa escono così.'));
    return { barra: Lab.barra({ titolo: x.nome, sotto: 'Dungeon · ' + AMB[x.par.ambiente][1], indietro: tornaElenco, vista: true, azioni: Lab.tastoAltro(x.nome, menuDg) }), main,
      dopo: () => { if (oss) oss.disconnect(); const ch = main.querySelector('.dg-chiave'), misura = () => { if (cv.clientWidth) ch.style.setProperty('--larg', cv.clientWidth + 'px'); };
        misura(); if (root.ResizeObserver) { oss = new ResizeObserver(misura); oss.observe(cv); }
        // il tasto del piano mostrato resta in vista dentro la sua fila (che scorre da sola, senza muovere la pagina)
        if (filaPiani) { const su = filaPiani.querySelector('[aria-pressed="true"]'); if (su) filaPiani.scrollLeft = Math.max(0, su.getBoundingClientRect().left - filaPiani.getBoundingClientRect().left + filaPiani.scrollLeft - (filaPiani.clientWidth - su.offsetWidth) / 2); }
        if (ui.zona && ui.scorri !== ui.zona) { ui.scorri = ui.zona; const el = document.querySelector('[data-zona="' + ui.zona + '"]'); if (el) { const y = el.getBoundingClientRect().top; if (y < 60 || y > innerHeight - 160) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } } else if (!ui.zona) ui.scorri = null; } };
  }

  // ---------- documento da stampare ----------
  // Con piu' piani il documento li contiene tutti, uno dopo l'altro: ognuno con il titolo «Piano n», la sua pianta, la legenda e le sue schede.
  function documento(x, master) {
    const tutto = conNomi(D.vista(genera(x), master), x), piani = tutto.piani || [tutto], piu = piani.length > 1, d = piani[0], ver = D.verifica(tutto), oggi = new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
    const st = St.risolvi(x, { stampa: true, carta: !!S.ui.dgCarta });
    const or = x.origine && (master || !x.origine.segreto) ? x.origine : null;
    const connesso = ver.ok && piani.every(p => master ? p.rapporto.connesso : p.rapporto.connessoGiocatore), nZone = piani.reduce((s, p) => s + p.zone.length, 0), nArchi = piani.reduce((s, p) => s + p.archi.length, 0);
    const guasti = piu ? [ver.piani.filter(p => !p.ok).map(p => 'piano ' + p.piano + ' (zone isolate ' + p.fuori.join(', ') + ')').join('; '), ver.scale ? '' : 'scale che non combaciano'].filter(Boolean).join('; ') : 'zone isolate ' + ver.fuori.join(', ');
    return h('article.doc.dg-doc',
      h('header.dg-testa', h('div.cop-marchio', h('span', "Rokolam's Lab"), h('span', 'Dungeon di zona')),
        h('p.cop-sopra', master ? 'Copia del master' : 'Copia dei giocatori'), h('h1', x.nome),
        h('p.cop-sotto', AMB[x.par.ambiente][1] + '. ' + AMB[x.par.ambiente][2]),
        h('div.cop-vista' + (master ? '.m' : ''), master ? 'Versione Master · riservata' : 'Versione Giocatore'),
        h('dl.dati', h('dt', 'Seme'), h('dd', String(x.par.seme)), h('dt', 'Griglia'), h('dd', d.W + ' × ' + d.H + ' quadretti da ' + String(d.metri).replace('.', ',') + ' m (' + Math.round(d.W * d.metri) + ' × ' + Math.round(d.H * d.metri) + ' m)'),
          piu ? [h('dt', 'Piani'), h('dd', piani.length + ', collegati da ' + tutto.scale.length + (tutto.scale.length === 1 ? ' scala' : ' scale') + ' nella stessa casella dei due piani')] : null,
          h('dt', 'Epoca'), h('dd', STRATO[x.par.strato] + (x.par.civilta ? ' · presidiato da: ' + x.par.civilta : '')), master ? [h('dt', 'Pericolo'), h('dd', PERICOLI[x.par.pericolo - 1][1])] : null, h('dt', 'Stile'), h('dd', st.nome),
          or ? [h('dt', 'Origine'), h('dd', or.nome + pezziOr(or).map(t => ', ' + t).join('') + ' · mondo del seme ' + or.semeMappa)] : null,
          h('dt', 'Verifica'), h('dd', connesso ? 'Connesso: ' + nZone + ' zone, ' + nArchi + ' passaggi, tutte raggiungibili dall\'ingresso' + (piu ? ' scendendo per le scale; le scale combaciano' : '') : 'Non connesso: ' + guasti))),
      piani.map(p => pianoStampa(p, x, master, st, piu)),
      h('footer.colofone', "Composto con Rokolam's Lab · " + oggi + ' · seme ' + x.par.seme + (master ? ' · Copia riservata al master' : '')));
  }
  // Un piano nel documento: pianta, legenda, tabella delle zone, schede, trappole. Con un piano solo esce senza titolo, come sempre.
  function pianoStampa(d, x, master, st, piu) {
    const img = h('img', { alt: 'Pianta di ' + x.nome + (piu ? ', piano ' + d.piano : ''), src: St.dipingi(document.createElement('canvas'), d, st, { cella: d.W > 64 ? 20 : 24, numeri: 1.5 }).toDataURL('image/png') });
    const nomeZ = id => { const q = d.zone.find(k => k.id === id); return q ? q.nome : 'zona ' + id; }, scaleDi = s => (s.scale || []).map(q => q.testo);
    return [piu ? h('h2.dg-piano-tit', { dataset: { piano: d.piano } }, h('small', x.nome), 'Piano ' + d.piano) : null,
      h('figure.dg-fig', img, h('figcaption', { style: 'font-family:' + st.carattere + (st.tinta ? ';border-top-color:' + st.tinta : '') }, St.scala(d, st), St.legenda(d, st))),
      h('section.dg-sez', h('h2', 'Zone'),
        h('table.tab', h('thead', h('tr', h('th', 'N.'), h('th', 'Zona'), h('th', 'Tipo e ruolo'), h('th', 'Uscite'), h('th', 'Luce'))),
          h('tbody', d.zone.map(z => h('tr', h('td.stretta', String(z.id)), h('td.nome', z.nome, z.segreta ? h('span.marca', 'segreta') : null), h('td', [TIPO_ZONA[z.tipo] || z.tipo].concat(z.scheda.ruoli).join(', ')), h('td', z.scheda.uscite.map(u => u.a + ' (' + u.tipo + ')').concat(scaleDi(z.scheda).map(t => t.replace(/^Scala che /, 'scala che '))).join(', ') || 'nessuna'), h('td', z.scheda.luce)))))),
      h('section.dg-sez', h('h2', 'Schede tattiche'),
        d.zone.map(z => { const s = z.scheda, app = master && x.note && x.note[kz(d, z.id)];
          return h('div.voce.dg-zona', h('h4', h('span.dg-n', String(z.id)), z.nome, z.segreta ? h('span.marca', 'segreta') : null, z.id === d.ingresso ? h('span.marca.v', d.piano > 1 ? 'arrivo' : 'ingresso') : null, d.meta && z.id === d.meta ? h('span.marca', 'meta') : null),
            h('p.sommario', s.tattica),
            h('dl.dati', h('dt', 'Misura'), h('dd', s.area + ' quadretti, circa ' + s.mq + ' m²'),
              h('dt', 'Uscite'), h('dd', s.uscite.map(u => u.a + ' ' + nomeZ(u.a) + ' (' + u.tipo + ', ' + u.passi + (u.passi === 1 ? ' passo' : ' passi') + ')').join('; ') || 'nessuna in vista'),
              scaleDi(s).length ? [h('dt', 'Scale'), h('dd', s.scale.map(q => q.testo + ' (colonna ' + (q.x + 1) + ', riga ' + (q.y + 1) + ')').join('; '))] : null,
              h('dt', 'Strettoia'), h('dd', s.stretto ? (s.stretto === 1 ? 'un quadretto' : s.stretto + ' quadretti') : 'nessuna'), h('dt', 'Ripari'), h('dd', s.ripari ? String(s.ripari) : 'nessuno'),
              h('dt', 'Vista'), h('dd', s.campo + '% entro 9 quadretti' + (s.vede.length ? '; vede ' + s.vede.join(', ') : '')), h('dt', 'Luce'), h('dd', s.luce),
              s.difficile || s.acqua ? [h('dt', 'Terreno'), h('dd', [s.difficile ? s.difficile + '% difficile' : null, s.acqua ? s.acqua + '% a nuoto' : null].filter(Boolean).join(', '))] : null),
            master && (s.presenza || s.pericolo || s.bottino || s.master || app) ? h('aside.riservato', h('div.eti-r', 'Solo master'),
              s.presenza ? h('p', h('b', 'Presenze. '), maiuscola(s.presenza) + '.') : null, s.pericolo ? h('p', h('b', 'Pericolo. '), maiuscola(s.pericolo) + '.') : null, s.bottino ? h('p', h('b', 'Bottino. '), maiuscola(s.bottino) + '.') : null,
              s.master ? h('p', s.master) : null, app ? String(app).split(/\n+/).filter(t => t.trim()).map(t => h('p', h('b', 'Appunti. '), t.trim())) : null) : null); })),
      master && d.elementi.some(e => e.tipo === 'trappola') ? h('section.dg-sez', h('h2', 'Trappole'), h('aside.riservato', h('div.eti-r', 'Solo master'),
        h('ul.cronaca', d.elementi.filter(e => e.tipo === 'trappola').map(e => h('li', 'Colonna ' + (e.x + 1) + ', riga ' + (e.y + 1) + ': ' + e.nota + '.'))))) : null];
  }
  function paginaStampa(x, master) {
    const doc = documento(x, master); delete document.documentElement.dataset.stampa;
    return { barra: Lab.barra({ titolo: 'Anteprima di stampa', sotto: (master ? 'Versione Master' : 'Versione Giocatore') + ' · ' + x.nome, indietro: () => Lab.vai('dungeon/' + x.id),
      azioni: h('button.btn.piccolo.pri', { onclick: () => window.print(), style: 'margin-right:6px' }, icona('stampa', 'p'), 'Stampa o salva PDF') }),
      main: h('main.foglio-area', h('div.fila.dg-vista-st', h('a.chip', { href: '#/dungeon/' + x.id + '/stampa/master', 'aria-pressed': String(master) }, 'Master'), h('a.chip', { href: '#/dungeon/' + x.id + '/stampa/giocatore', 'aria-pressed': String(!master) }, 'Giocatore'),
        St.risolvi(x, { stampa: true }).id === 'carta' ? null : h('button.chip.dg-carta', { type: 'button', 'aria-pressed': String(!!S.ui.dgCarta), onclick: () => { S.ui.dgCarta = !S.ui.dgCarta; Lab.ridisegna(); } }, 'Carta chiara')), h('div.foglio', doc)),
      classe: 'in-stampa', dopo: () => { const pronto = () => { document.documentElement.dataset.stampa = 'pronta'; };   // pronta quando tutte le piante (una per piano) sono decodificate
        Promise.all([...doc.querySelectorAll('img')].map(im => im.decode ? im.decode().catch(() => {}) : null)).then(pronto, pronto); } };
  }

  async function pagina(r) {
    if (!r.length) return paginaElenco();
    const x = (await tutti()).find(q => q.id === r[0]); if (!x) return paginaElenco('Quel dungeon non c\'è più su questo dispositivo.');
    return r[1] === 'stampa' ? paginaStampa(x, r[2] !== 'giocatore') : paginaDungeon(x);
  }
  const conta = async () => (await tutti()).length;
  Lab.DungeonViste = { metti, pagina, conta, dipingi, comeJson, documento, tutti, crea, daLuogo, daPunto, daZona, caricaZona, parDaPunto, apriPunto: (p, pt) => { S.ui.dg = Object.assign(S.ui.dg || { ambiente: 'chiuso', taglia: 'medio', strato: 'fantasy', pericolo: 2, seme: '', civilta: '', q: '' }, { gr: 'punto', prog: p.id, pt: Object.assign({ prog: p.id, lat: null, lon: null, km: 0 }, pt || {}) }); Lab.vai('dungeon'); }, svuotaCache: () => { cache = null; } };
})(typeof globalThis !== 'undefined' ? globalThis : this);
