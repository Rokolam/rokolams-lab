// Rokolam's Lab: la trama di un progetto. Rami, conseguenze, chi c'è e chi non c'è più, finali, e il controllo che percorre tutte le strade.
// Solo dati e regole, niente pagina: gira uguale nel browser e in Node (test/prova-trama.mjs).
//
//   progetto.trama   { genere, tono, premessa, domanda, inizio, fatti: [{ id, nome, conto }], linee: [{ id, nome }] }   linee = storie secondarie
//   scena.linea      a quale storia secondaria appartiene (niente = principale); scena.torna = la secondaria finisce e si rientra da dove era partita
//   scheda.dipende   [{ id, come, a, testo }]   questa cosa dipende da quella: se viene a mancare, come finisce
//   scena.copione    [{ chi, x, se }]           chi vuoto = gesto, quello che si vede
//   scena.effetti    [{ t, id, n }]             t: via, inizia, compi, segna, togli, conta
//   scena.scelte     [{ id, x, se, effetti, verso }]      oppure scena.poi (va avanti da sola) oppure scena.finale
//   scena.scontro    { contro: [{ id, nome, quanti }], gioco, giri }   si combatte dopo l'ultima battuta: le scelte sono gli esiti, e ognuna ha «esito»
//                    esito: tempo, vinci, perdi, scappi. Vale il primo possibile di ogni tipo. Senza un esito «perdi» si riprova, e la storia non lo sa
//   riga.giro        la battuta si sente mentre si combatte, a quel giro
//   scena.senza      { idScheda: { come, a, verso } }     che cosa fa la scena se chi doveva esserci non c'è più
//   condizioni       [{ t, id, n }]             t: ce, via, compiuta, aperta, cambiata, si, no, almeno, almassimo   (tutte vere insieme)
(function (root) {
  'use strict';
  const Lab = root.Lab = root.Lab || {};
  const COME = [['fallisce', 'fallisce'], ['svanisce', 'svanisce'], ['cambia', 'cambia forma'], ['passa', 'passa a un altro'], ['resta', 'resta com\'è']];
  const SENZA = [['resta', 'la scena si fa lo stesso, senza'], ['altri', 'le sue battute le dice un altro'], ['salta', 'si va a un\'altra scena'], ['ricordo', 'è un ricordo: c\'è lo stesso']];
  const ESITI = [['tempo', 'Vinci in tempo'], ['vinci', 'Vinci'], ['perdi', 'Perdi'], ['scappi', 'Scappi']], SPADE = '\u2694\uFE0E ';
  const MAX_STATI = 20000, LUNGA = 160;

  const scheda = (p, id) => (p.lore || []).find(c => c.id === id) || null;
  const scena = (p, id) => (p.scene || []).find(s => s.id === id) || null;
  const nome = (p, id) => (scheda(p, id) || {}).nome || 'Senza nome';
  const fatto = (p, id) => ((p.trama || {}).fatti || []).find(f => f.id === id) || null;
  const tra = x => /^[«"“\u2694]/.test(x || '') ? x : '«' + (x || '…') + '»';     // una scelta che è già una battuta ha già le sue virgolette
  // «scegliendo «Resta»», oppure «se vinci»: com'è stata presa una strada
  const presa = x => (x || '').startsWith(SPADE) ? 'se ' + x.slice(SPADE.length).toLowerCase() : 'scegliendo ' + tra(x);
  const nomeEsito = e => (ESITI.find(x => x[0] === e) || ESITI[1])[1];
  const etichetta = (s, c) => s.scontro ? SPADE + nomeEsito(c.esito) : c.x || '';
  const nomeNemico = (p, n) => (scheda(p, n.id) || {}).nome || n.nome || 'qualcuno';
  const contro = (p, s) => ((s.scontro || {}).contro || []).map(n => (n.quanti > 1 ? n.quanti + ' × ' : '') + nomeNemico(p, n)).join(', ');
  const titolo = (p, s) => !s ? '?' : s.titolo || (s.momento ? s.momento.split(/(?<=[.!?])\s/)[0].slice(0, 46) : 'Scena ' + (p.scene.indexOf(s) + 1));
  const inizio = p => scena(p, (p.trama || {}).inizio) || (p.scene || [])[0] || null;
  const dipendenti = (p, id) => (p.lore || []).filter(c => (c.dipende || []).some(d => d.id === id)).map(c => ({ c, d: c.dipende.find(d => d.id === id) }));
  const linea = (p, id) => ((p.trama || {}).linee || []).find(l => l.id === id) || null;
  const lineaDi = (p, s) => s && linea(p, s.linea) ? s.linea : '';
  const usaTrama = p => (p.scene || []).some(s => s.finale || s.torna || s.poi || (s.scelte || []).length || (s.effetti || []).length);

  // ---------- lo stato di una partita ----------
  // via: chi o che cosa non c'è più, e come. mano: a chi è passata una cosa. nuova: com'è diventata. fatti: segni e conti.
  const vuoto = () => ({ via: {}, aperte: {}, fatte: {}, nuova: {}, mano: {}, fatti: {}, linee: {}, da: '', rientro: '' });
  const copia = st => ({ via: { ...st.via }, aperte: { ...st.aperte }, fatte: { ...st.fatte }, nuova: { ...st.nuova }, mano: { ...st.mano }, fatti: { ...st.fatti }, linee: { ...st.linee }, da: st.da, rientro: st.rientro });
  const ord = o => Object.keys(o).sort().map(k => k + ':' + o[k]).join(',');
  const chiave = (st, vivi) => [st.via, st.aperte, st.fatte, st.nuova, st.mano, vivi ? Object.fromEntries(Object.entries(st.fatti).filter(x => vivi.has(x[0]))) : st.fatti, st.linee].map(ord).join('|') + '|' + st.da + '|' + st.rientro;

  // Una cosa viene a mancare, e con lei cade a catena tutto quello che ne dipendeva. Ogni passo resta scritto in «ev».
  function leva(p, st, id, modo, ev, da) {
    if (st.via[id]) return;
    st.via[id] = modo; delete st.aperte[id]; ev.push({ t: 'via', id, modo, da });
    for (const { c, d } of dipendenti(p, id)) {
      if (st.via[c.id] || st.fatte[c.id]) continue;                       // già finita prima: non la tocca più
      if (d.come === 'fallisce' || d.come === 'svanisce') leva(p, st, c.id, d.come, ev, id);
      else if (d.come === 'cambia') { st.nuova[c.id] = id; ev.push({ t: 'cambia', id: c.id, testo: d.testo || '', da: id }); }
      else if (d.come === 'passa') {
        if (!d.a || !scheda(p, d.a)) ev.push({ t: 'aperto', id: c.id, da: id, perche: 'a chi' });
        else if (st.via[d.a]) ev.push({ t: 'aperto', id: c.id, da: id, perche: 'via', a: d.a });
        else { st.mano[c.id] = d.a; ev.push({ t: 'passa', id: c.id, a: d.a, testo: d.testo || '', da: id }); }
      } else if (d.come !== 'resta') ev.push({ t: 'aperto', id: c.id, da: id, perche: 'decidi' });
    }
    // quello che era passato in mano sua, e che nessuno ha detto come finisce
    for (const k of Object.keys(st.mano)) if (st.mano[k] === id && !st.via[k] && !st.fatte[k] && !((scheda(p, k) || {}).dipende || []).some(d => d.id === id)) ev.push({ t: 'aperto', id: k, da: id, perche: 'decidi' });
  }
  function applica(p, st, effetti, ev) {
    for (const e of effetti || []) {
      if (e.t === 'via') leva(p, st, e.id, (scheda(p, e.id) || {}).tipo === 'missione' ? 'fallisce' : 'via', ev);
      else if (e.t === 'inizia') { if (st.via[e.id]) ev.push({ t: 'contro', id: e.id, che: 'inizia' }); else if (!st.fatte[e.id]) { st.aperte[e.id] = 1; ev.push({ t: 'inizia', id: e.id }); } }
      else if (e.t === 'compi') { if (st.via[e.id]) ev.push({ t: 'contro', id: e.id, che: 'compi' }); else { delete st.aperte[e.id]; st.fatte[e.id] = 1; ev.push({ t: 'compi', id: e.id }); } }
      else if (e.t === 'segna') { st.fatti[e.id] = 1; ev.push({ t: 'segna', id: e.id }); }
      else if (e.t === 'togli') { delete st.fatti[e.id]; ev.push({ t: 'togli', id: e.id }); }
      else if (e.t === 'conta') { const v = Math.max(-99, Math.min(99, (st.fatti[e.id] || 0) + (+e.n || 0))); if (v) st.fatti[e.id] = v; else delete st.fatti[e.id]; ev.push({ t: 'conta', id: e.id, n: +e.n || 0, v }); }
    }
  }
  const PROVA = { ce: (st, c) => !st.via[c.id], via: (st, c) => !!st.via[c.id], compiuta: (st, c) => !!st.fatte[c.id], aperta: (st, c) => !!st.aperte[c.id], cambiata: (st, c) => !!st.nuova[c.id] || !!st.mano[c.id],
    si: (st, c) => !!st.fatti[c.id], no: (st, c) => !st.fatti[c.id], almeno: (st, c) => (st.fatti[c.id] || 0) >= (+c.n || 0), almassimo: (st, c) => (st.fatti[c.id] || 0) <= (+c.n || 0) };
  const vale = (st, se) => (se || []).every(c => PROVA[c.t] ? PROVA[c.t](st, c) : true);

  // Entrare in una scena: chi manca, che cosa si sente, che cosa succede, dove si può andare.
  function entra(p, id, prima) {
    let s = scena(p, id); const giri = [], ev = [], assenti = [];
    for (let i = 0; s && i < 30; i++) {     // se chi doveva esserci non c'è più, la scena può mandare altrove
      const via = (s.personaggi || []).find(x => prima.via[x] && ((s.senza || {})[x] || {}).come === 'salta');
      const v = via && s.senza[via].verso; if (!via || !v || !scena(p, v) || giri.includes(v)) break;
      giri.push(s.id); s = scena(p, v);
    }
    if (!s) return null;
    // si rientra da una storia secondaria: la scena c'è già stata, restano solo le scelte
    const voce = {}, st = copia(prima), rientro = prima.rientro === s.id; st.rientro = '';
    if (!rientro) for (const x of s.personaggi || []) if (prima.via[x]) { const d = (s.senza || {})[x] || {};
      if (d.come === 'ricordo') continue;
      if (d.come === 'altri' && d.a && scheda(p, d.a) && !prima.via[d.a]) { voce[x] = d.a; assenti.push({ id: x, come: 'altri', a: d.a }); continue; }
      voce[x] = null; assenti.push({ id: x, come: d.come === 'resta' ? 'resta' : 'aperto', perche: d.come === 'altri' ? 'a chi' : d.come === 'salta' ? 'dove' : 'decidi' }); }
    const righe = rientro ? [] : (s.copione || []).filter(r => (r.x || '').trim() && vale(prima, r.se)).map(r => ({ chi: r.chi && r.chi in voce ? voce[r.chi] : r.chi || '', x: r.x, tolta: !!r.chi && voce[r.chi] === null, di: r.chi || '', giro: s.scontro && +r.giro > 0 ? +r.giro : 0, r })).sort((a, b) => a.giro - b.giro);
    if (!rientro) applica(p, st, s.effetti, ev);
    const vissuta = v => { const l = lineaDi(p, scena(p, v)); return !!l && l !== lineaDi(p, s) && !!st.linee[l]; };
    const tutte = (s.scelte || []).map((c, i) => ({ k: c.id || 'c' + i, c, x: etichetta(s, c), verso: c.verso || null, ok: vale(st, c.se) && !vissuta(c.verso), vissuta: vissuta(c.verso) }));
    // in uno scontro, di ogni esito vale il primo possibile: gli altri restano coperti
    if (s.scontro) { const presi = new Set(); for (const u of tutte) { u.esito = u.c.esito || 'vinci'; if (u.ok && presi.has(u.esito)) { u.ok = false; u.coperta = true; } else if (u.ok) presi.add(u.esito); } }
    const uscite = s.finale ? [] : s.torna ? (st.da ? [{ k: 'torna', c: null, x: '', verso: st.da.split('>').pop(), ok: true }] : []) : tutte.length ? tutte.filter(u => u.ok) : s.poi ? [{ k: 'poi', c: null, x: '', verso: s.poi, ok: true }] : [];
    return { s, st, ev, righe, assenti, tutte, uscite, saltate: giri, rientro };
  }
  // Prendere un'uscita. Entrando in una storia secondaria si ricorda da dove si è partiti; finendola si rientra lì, e non si può rifare.
  const dopo = (p, q, u) => { const st = copia(q.st), ev = [], qui = lineaDi(p, q.s), la = lineaDi(p, scena(p, u.verso)); if (u.c) applica(p, st, u.c.effetti, ev);
    if (u.k === 'torna') { if (qui) st.linee[qui] = 1; const v = st.da.split('>'); st.rientro = v.pop(); st.da = v.join('>'); }
    else if (la && la !== qui) st.da = (st.da ? st.da + '>' : '') + q.s.id;
    return { st, ev }; };

  // Rifà una partita dai passi scelti: serve a provare la storia e a tornare indietro di un passo.
  function gioca(p, passi) {
    const i = inizio(p); if (!i) return null; let q = entra(p, i.id, vuoto()); const via = [q];
    for (const k of passi || []) { const u = q.uscite.find(x => x.k === k); if (!u || !u.verso || !scena(p, u.verso)) break; const d = dopo(p, q, u); q = entra(p, u.verso, d.st); q.primaEv = d.ev; q.scelta = u.x; via.push(q); }
    return { ora: q, via };
  }

  // ---------- tutte le strade ----------
  // Quali fatti contano ancora da ogni scena in poi: quelli letti da una condizione li' o in una scena che si puo' ancora raggiungere.
  // Due situazioni che differiscono solo per gli altri vanno avanti uguali: tenerle distinte moltiplica le strade per niente.
  const LEGGE = new Set(['si', 'no', 'almeno', 'almassimo']);
  function fattiVivi(p) {
    const giu = new Map(), vivi = new Map(), entrano = [], va = (s, v) => { if (v && scena(p, v)) giu.get(s.id).add(v); };
    for (const s of p.scene || []) { giu.set(s.id, new Set()); vivi.set(s.id, new Set([...(s.copione || []), ...(s.scelte || [])].flatMap(r => r.se || []).filter(c => LEGGE.has(c.t)).map(c => c.id))); }
    for (const s of p.scene || []) { const v = [s.poi, ...(s.scelte || []).map(c => c.verso)]; for (const x of v) va(s, x); for (const d of Object.values(s.senza || {})) if (d) va(s, d.verso);
      if (v.some(x => { const l = lineaDi(p, scena(p, x)); return l && l !== lineaDi(p, s); })) entrano.push(s.id); }
    for (const s of p.scene || []) if (s.torna) for (const x of entrano) giu.get(s.id).add(x);      // da una secondaria si rientra dove si era partiti
    for (let cambia = true; cambia;) { cambia = false; for (const s of [...(p.scene || [])].reverse()) { const v = vivi.get(s.id), n = v.size; for (const x of giu.get(s.id)) for (const f of vivi.get(x)) v.add(f); if (v.size !== n) cambia = true; } }
    return vivi;
  }
  // da: { id, st } per partire da un punto preciso della storia invece che dall'inizio.
  // intere: tiene distinte anche le situazioni uguali da li' in poi. Serve solo alla prova che le confronta.
  function esplora(p, max, da, intere) {
    const vivi = intere ? null : fattiVivi(p);
    const nodi = new Map(), passi = [], esiti = new Map(), viste = new Map(), arrivi = new Map(), finali = new Map(), scelteViste = new Set(), strade = new Map(), prob = new Map(), morti = new Map(), assenze = new Map(); let troncato = false;
    const strada = n => { const r = []; for (let x = n; x; x = x.su) r.unshift({ scena: x.id, x: x.x }); return r; };
    const segna = (k, o, n) => { if (!prob.has(k)) prob.set(k, { ...o, strada: strada(n) }); };
    const guardaEv = (ev, s, n, ini) => { for (const e of ev) {
      if (e.t === 'via' && !morti.has(e.id)) morti.set(e.id, { scena: s.id, strada: strada(n), modo: e.modo, ini, da: e.da });
      if (e.t === 'aperto') segna('legame:' + e.id + ':' + e.da, { liv: 'decidi', che: 'legame', scena: s.id, id: e.id, da: e.da, testo: '«' + nome(p, e.id) + '» dipendeva da ' + nome(p, e.da) + ': ' + (e.perche === 'a chi' ? 'manca a chi passa.' : e.perche === 'via' ? 'passa a ' + nome(p, e.a) + ', che non c\'è più nemmeno lui o lei.' : 'non hai detto come finisce.') }, n);
      if (e.t === 'contro') segna('contro:' + e.id + ':' + s.id, { liv: 'errore', che: 'contro', scena: s.id, id: e.id, testo: '«' + nome(p, e.id) + '» ' + (e.che === 'compi' ? 'qui si compie' : 'qui comincia') + ', ma su una strada era già finita male.' }, n);
    } };
    const i = da ? scena(p, da.id) : inizio(p); if (!i) return { stati: 0, stradaDi: () => [], nodi, passi, esiti, arrivi, finali, problemi: [], morti, assenze, scelteViste, troncato };
    const coda = [{ id: i.id, st: da ? copia(da.st) : vuoto(), su: null, x: '' }]; let testa = 0;
    const tetto = max || MAX_STATI;
    while (testa < coda.length) {
      const n = coda[testa++], q = entra(p, n.id, n.st); if (!q) continue;
      const k = q.s.id + '#' + chiave(n.st, vivi && vivi.get(q.s.id)); if (n.pk != null) passi.push({ da: n.pk, a: k, scena: n.ps, k: n.uk, x: n.x }); if (viste.has(k)) continue;
      if (viste.size >= tetto) { troncato = true; break; }
      n.id = q.s.id; viste.set(k, n); nodi.set(k, { scena: q.s.id, fine: !!q.s.finale, st: q.st, prima: n.st }); arrivi.set(q.s.id, (arrivi.get(q.s.id) || 0) + 1); if (!strade.has(q.s.id)) strade.set(q.s.id, { su: n, st: n.st });
      for (const x of q.saltate) if (!arrivi.has(x)) arrivi.set(x, 0);
      for (const x of q.s.personaggi || []) if (n.st.via[x]) { if (!assenze.has(q.s.id)) assenze.set(q.s.id, new Set()); assenze.get(q.s.id).add(x); }
      for (const x of q.saltate) for (const y of (scena(p, x) || {}).personaggi || []) if (n.st.via[y]) { if (!assenze.has(x)) assenze.set(x, new Set()); assenze.get(x).add(y); }
      for (const a of q.assenti) if (a.come === 'aperto') segna('assente:' + q.s.id + ':' + a.id, { liv: 'decidi', che: 'assente', scena: q.s.id, id: a.id, testo: 'Qui dovrebbe esserci ' + nome(p, a.id) + ', che su una strada non c\'è più: ' + (a.perche === 'a chi' ? 'manca chi ne prende il posto.' : a.perche === 'dove' ? 'manca la scena dove andare.' : 'non hai detto che cosa succede.') }, n);
      guardaEv(q.ev, q.s, n, { prima: { id: n.id, st: n.st } });
      q.righe.forEach((r, j) => { const o = q.righe[j + 1]; if (r.tolta && o && o.chi && !o.tolta && !(o.r.se || []).length) segna('vuoto:' + q.s.id + ':' + j, { liv: 'consiglio', che: 'risponde', scena: q.s.id, id: r.di, testo: 'Quando ' + nome(p, r.di) + ' non c\'è, ' + nome(p, o.chi) + ' risponde a una battuta che nessuno ha detto: «' + (o.x.length > 60 ? o.x.slice(0, 58) + '…' : o.x) + '». Falla sentire solo se c\'è ancora, o scrivine una per la sua assenza.' }, n); });
      // una riga raccontata non ha chi la dice: se chi è morto lì fa qualcosa, nessuno la toglie. Subito dopo la morte può essere la morte stessa.
      q.righe.forEach((r, j) => { if (r.di || (r.r.se || []).length) return; for (const x of Object.keys(n.st.via)) { const o = scheda(p, x), qui = (q.s.personaggi || []).includes(x), nm = o && o.tipo === 'personaggio' ? (o.nome || '').trim().split(/\s+/)[0] : ''; if (nm.length < 3 || ((q.s.senza || {})[x] || {}).come === 'ricordo' || (!qui && n.su && !n.su.st.via[x])) continue;
        if (r.x.trim().toLowerCase().split(/[^\p{L}\p{N}]+/u)[0] === nm.toLowerCase()) segna('agisce:' + q.s.id + ':' + j + ':' + x, { liv: 'consiglio', che: 'agisce', scena: q.s.id, id: x, testo: '«' + (r.x.length > 60 ? r.x.slice(0, 58) + '…' : r.x) + '» si legge anche quando ' + nome(p, x) + ' non c\'è più. Se lì fa qualcosa, mostrala solo se c\'è ancora e scrivine una per la sua assenza.' }, n); } });
      if (q.s.torna) { if (!esiti.has(q.s.id)) esiti.set(q.s.id, { strada: strada(n), st: q.st }); if (!q.uscite.length) segna('torna:' + q.s.id, { liv: 'errore', che: 'torna', scena: q.s.id, testo: 'Questa storia secondaria finisce qui, ma su una strada ci si è entrati senza passare da un\'altra storia: non si sa dove rientrare.' }, n); }
      for (const u of q.tutte) if (u.ok) scelteViste.add(q.s.id + '/' + u.k);
      if (q.s.finale) { if (!finali.has(q.s.id)) finali.set(q.s.id, { strada: strada(n), st: q.st }); for (const m of Object.keys(q.st.aperte)) segna('sospesa:' + m + ':' + q.s.id, { liv: 'consiglio', che: 'sospesa', scena: q.s.id, id: m, testo: 'La storia finisce qui e «' + nome(p, m) + '» resta in sospeso: né compiuta né fallita.' }, n); continue; }
      if (q.s.scontro && !q.s.finale && !q.s.torna && q.tutte.length) { const ha = e => q.uscite.some(u => u.esito === e), scritto = e => q.tutte.some(u => u.esito === e);
        if (!ha('vinci')) segna('vinci:' + q.s.id, { liv: 'errore', che: 'vinci', scena: q.s.id, testo: 'Su una strada si vince lo scontro e la storia non sa dove andare: aggiungi un esito «Vinci» senza condizioni.' }, n);
        if (scritto('perdi') && !ha('perdi')) segna('perdi:' + q.s.id, { liv: 'decidi', che: 'perdi', scena: q.s.id, testo: 'Su una strada nessuno degli esiti «Perdi» è possibile: lì si riprova e basta. Va bene così? Se no, aggiungine uno senza condizioni.' }, n); }
      else if (q.tutte.length && !q.uscite.length) segna('ferma:' + q.s.id, { liv: 'errore', che: 'ferma', scena: q.s.id, testo: 'Su una strada nessuna delle scelte è disponibile: chi gioca resta fermo qui.' }, n);
      for (const u of q.uscite) { const d = dopo(p, q, u); const va = u.verso && scena(p, u.verso); guardaEv(d.ev, q.s, n, va ? { prima: { id: q.s.id, st: n.st }, scelta: u.k, x: u.x } : null); if (va) coda.push({ id: u.verso, st: d.st, su: n, x: u.x, pk: k, ps: q.s.id, uk: u.k }); }
    }
    return { stati: viste.size, stradaDi: id => strade.has(id) ? strada(strade.get(id).su) : [], nodi, passi, esiti, arrivi, finali, problemi: [...prob.values()], morti, assenze, scelteViste, troncato };
  }

  // ---------- i punti di non ritorno ----------
  // Da ogni passaggio, quali finali sono ancora possibili? Dove da più di uno ne resta uno solo, lì la storia ha deciso.
  function percorsi(p, E) {
    const verso = new Map(), aperti = new Map(); for (const a of E.passi) (verso.get(a.a) || verso.set(a.a, []).get(a.a)).push(a.da);
    for (const [k, n] of E.nodi) if (n.fine) { const pila = [k], visti = new Set([k]); while (pila.length) { const x = pila.pop(); (aperti.get(x) || aperti.set(x, new Set()).get(x)).add(n.scena); for (const y of verso.get(x) || []) if (!visti.has(y)) { visti.add(y); if (!(aperti.get(y) || new Set()).has(n.scena)) pila.push(y); } } }
    const punti = new Map(), visti = new Set(), n = k => (aperti.get(k) || new Set()).size;
    for (const a of E.passi) if (n(a.da) > 1 && n(a.a) === 1) { const f = [...aperti.get(a.a)][0], c = f + '/' + a.scena + '/' + a.k; if (visti.has(c)) continue; visti.add(c); (punti.get(f) || punti.set(f, []).get(f)).push({ scena: a.scena, x: a.x, k: a.k }); }
    const primo = E.nodi.keys().next().value, uniti = new Map(); for (const a of archi(p)) if (a.t !== 'torna') uniti.set(a.a, (uniti.get(a.a) || 0) + 1);
    const pieni = new Set([...E.nodi].map(x => x[1].scena)); for (const [k, x] of E.nodi) if (n(k) < E.finali.size) pieni.delete(x.scena);   // scene dove tutti i finali sono ancora possibili, da qualunque parte si arrivi
    return { punti, pieni, dallInizio: primo != null && n(primo) === 1, decide: new Set([...punti.values()].flat().map(x => x.scena)), siUniscono: [...uniti].filter(x => x[1] > 1).map(x => x[0]), senzaFine: [...E.nodi].filter(([k]) => !n(k)).map(([, x]) => x.scena) };
  }

  // ---------- le due linee temporali ----------
  // Stesso punto della storia, stesso passato: in una viene a mancare, nell'altra no. Si percorrono tutte e due fino in fondo e si guarda che cosa cambia.
  function linee(p, id, E) {
    E = E || esplora(p); const m = E.morti.get(id); if (!m || !m.ini || m.da) return null;
    const viva = l => (l || []).filter(e => !(e.t === 'via' && e.id === id)), p2 = { ...p, scene: p.scene.map(s => ({ ...s, effetti: viva(s.effetti), scelte: (s.scelte || []).map(c => ({ ...c, effetti: viva(c.effetti) })) })) };
    // si riparte dall'istante prima: stessa scena, stessa scelta, senza quella morte
    let ini = m.ini.prima, inizioSenza = m.ini.prima;
    if (m.ini.scelta != null) { const passa = pr => { const q = entra(pr, ini.id, ini.st), u = q.tutte.find(x => x.k === m.ini.scelta); return { id: u.verso, st: dopo(pr, q, u).st }; }; inizioSenza = passa(p);
      // vive chi gioca un'altra scelta; se non ce n'è una possibile, si guarda la stessa scelta senza quella morte
      const q = entra(p, ini.id, ini.st), qui = scena(p2, ini.id), letale = c => (((scena(p, ini.id).scelte || []).find(x => x.id === c.id) || {}).effetti || []).some(e => e.t === 'via' && e.id === id);
      if (q.uscite.some(u => u.c && !letale(u.c) && !lineaDi(p, scena(p, u.verso)))) qui.scelte = qui.scelte.filter(c => !letale(c)); else ini = passa(p2); }
    // scene che si possono vedere prima di quella morte: non sono di una linea sola
    const tutto = esplora(p, 6000, m.ini.prima), indietro = new Map(), prima = new Set(), pila = []; for (const a of tutto.passi) (indietro.get(a.a) || indietro.set(a.a, []).get(a.a)).push(a.da);
    for (const [k, n] of tutto.nodi) if (n.st.via[id]) pila.push(k); const visti = new Set(pila); while (pila.length) for (const y of indietro.get(pila.pop()) || []) if (!visti.has(y)) { visti.add(y); pila.push(y); } for (const k of visti) if (!tutto.nodi.get(k).st.via[id]) prima.add(tutto.nodi.get(k).scena);
    const senza = esplora(p, 6000, inizioSenza), con = esplora(p2, 6000, ini), sc = X => [...X.arrivi.keys()].filter(x => X.arrivi.get(x)), A = sc(con), B = sc(senza), fine = X => [...X.finali.keys()];
    const come = X => { const o = {}; for (const n of X.nodi.values()) if (n.fine) for (const c of p.lore || []) if (['missione', 'evento', 'oggetto', 'personaggio'].includes(c.tipo) && c.id !== id) { const v = n.st.via[c.id] ? 'via:' + n.st.via[c.id] : n.st.fatte[c.id] ? 'fatta' : n.st.mano[c.id] ? 'mano:' + n.st.mano[c.id] : n.st.nuova[c.id] ? 'nuova' : ''; (o[c.id] = o[c.id] || new Set()).add(v); } return o; };
    const parziale = tutto.troncato || senza.troncato || con.troncato, oA = come(con), oB = come(senza), cose = []; for (const c of p.lore || []) if (oA[c.id] && oB[c.id] && [...oA[c.id]].sort().join() !== [...oB[c.id]].sort().join()) cose.push({ id: c.id, con: [...oA[c.id]], senza: [...oB[c.id]] });
    return { id, scena: m.scena, scelta: m.ini.x || '', sceltaId: m.ini.scelta == null ? null : m.ini.scelta, conLui: A.filter(x => !B.includes(x) && !prima.has(x)), senzaDiLui: B.filter(x => !A.includes(x)), insieme: A.filter(x => B.includes(x) && x !== m.scena), sueScene: A.filter(x => x !== m.scena && ((scena(p, x) || {}).personaggi || []).includes(id)), finaliCon: fine(con), finaliSenza: fine(senza), cose, parziale };
  }
  const esitoAParole = (p, id, v) => v === '' ? 'come prima' : v === 'fatta' ? 'si compie' : v === 'nuova' ? 'cambia forma' : v.startsWith('mano:') ? 'passa a ' + nome(p, v.slice(5)) : manca(p, id, v.slice(4));

  // ---------- il controllo ----------
  // errore: la storia si rompe. incompleto: il controllo si è fermato prima della fine, e quello che non ha visto non si può dire giusto. decidi: manca una decisione dell'autore. consiglio: regge, ma rende meno (regole imparate scrivendo e rifacendo storie vere).
  function controlla(p, E) {
    E = E || esplora(p); const out = [], scene = p.scene || [], T = p.trama || {}, di = (liv, che, testo, extra) => out.push({ liv, che, testo, ...extra });
    if (!scene.length) return { E, voci: [{ liv: 'decidi', che: 'vuota', testo: 'Non c\'è ancora nessuna scena.' }] };
    const haRami = usaTrama(p);
    for (const s of scene) {
      const sc = s.scelte || [];
      if (!s.finale && !s.torna && !sc.length && !s.poi) di('errore', 'aperta', 'Dopo questa scena non c\'è niente: aggiungi le scelte, la scena che segue, o segnala come finale.', { scena: s.id });
      sc.forEach((c, i) => { if (!c.verso || !scena(p, c.verso)) di('errore', 'scelta', (s.scontro ? 'L\'esito ' : 'La scelta ') + tra(etichetta(s, c) || String(i + 1)) + ' non porta da nessuna parte.', { scena: s.id }); });
      if (!E.arrivi.has(s.id)) { if (haRami && !E.troncato) di('errore', 'mai', s.finale ? 'Questo finale non si raggiunge mai.' : 'Nessuna strada arriva a questa scena.', { scena: s.id }); }
      else if (!E.troncato) sc.forEach((c, i) => { if (E.arrivi.get(s.id) && !E.scelteViste.has(s.id + '/' + (c.id || 'c' + i))) di('errore', 'maiscelta', (s.scontro ? 'L\'esito ' : 'La scelta ') + tra(etichetta(s, c) || String(i + 1)) + (s.scontro ? ' non capita mai: le sue condizioni non si avverano, o ce n\'è uno uguale prima che vale sempre.' : ' non è mai disponibile: le sue condizioni non si avverano.'), { scena: s.id }); });
      if (s.scontro && !s.finale && !s.torna) { const n = s.scontro, ha = e => sc.some(c => (c.esito || 'vinci') === e);
        if (!(n.contro || []).length) di('decidi', 'nemici', 'Si combatte, ma non hai detto contro chi.', { scena: s.id });
        if (sc.length && !ha('vinci')) di('errore', 'vinci', 'Manca che cosa succede quando si vince.', { scena: s.id });
        if (ha('tempo') && !(n.giri > 0)) di('decidi', 'giri', 'C\'è un esito «Vinci in tempo», ma non hai detto entro quanti giri.', { scena: s.id }); }
      if (!(s.momento || '').trim() && !(s.copione || []).some(r => (r.x || '').trim())) di('decidi', 'davuoto', 'È ancora vuota: né che cosa succede né battute.', { scena: s.id });
    }
    if (!scene.some(s => s.finale)) di('errore', 'finale', 'Nessuna scena è segnata come finale: la storia non finisce.', {});
    // la stessa missione rimasta aperta in più finali è una cosa sola da sistemare
    const sosp = new Map(); for (const v of E.problemi) if (v.che === 'sospesa') sosp.set(v.id, [...(sosp.get(v.id) || []), v]); out.push(...E.problemi.filter(v => v.che !== 'sospesa'));
    for (const l of sosp.values()) out.push(l.length === 1 ? l[0] : { ...l[0], scena: null, testo: '«' + nome(p, l[0].id) + '» resta in sospeso in ' + l.length + ' finali, né compiuta né fallita: ' + l.map(v => titolo(p, scena(p, v.scena))).join(', ') + '.', strada: null });
    const V = percorsi(p, E); if (E.troncato) Object.assign(V, { punti: new Map(), pieni: new Set(), decide: new Set(), senzaFine: [], dallInizio: false });      // su mezza storia i punti di non ritorno sarebbero inventati
    if (haRami) consigli(p, E, di, V);
    if (haRami && !E.troncato && E.finali.size && V.senzaFine.length && !out.some(v => v.liv === 'errore')) di('errore', 'senzafine', 'Da qui in poi una strada gira su sé stessa e non arriva mai a un finale.', { scena: V.senzaFine[0] });
    if (E.troncato) { const no = scene.filter(s => !E.arrivi.has(s.id)), f = no.filter(s => s.finale), vivi = fattiVivi(p), quanto = new Map(); for (const v of vivi.values()) for (const x of v) if (fatto(p, x)) quanto.set(x, (quanto.get(x) || 0) + (fatto(p, x).conto ? 1000 : 1));
      const pesano = [...quanto].sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => tra(fatto(p, x[0]).nome)), elenco = l => l.slice(0, 4).map(s => tra(titolo(p, s))).join(', ') + (l.length > 4 ? ' e altre ' + (l.length - 4) : '');
      di('incompleto', 'troppe', 'Mi sono fermato a ' + E.stati + ' passaggi: le strade sono di più, e quello che c\'è dopo non l\'ho guardato.' + (f.length ? ' Finali che non ho ancora incontrato, e non so dirti se si raggiungono: ' + elenco(f) + '.' : '') + (no.length > f.length ? ' Scene non incontrate: ' + elenco(no.filter(s => !s.finale)) + '.' : '') + (pesano.length ? ' A moltiplicare le strade ' + (pesano.length === 1 ? 'è ' : 'sono soprattutto ') + pesano.join(', ') + ': ' + (pesano.length === 1 ? 'resta importante' : 'restano importanti') + ' per molte scene. Falli contare prima, o unisci quelli che dicono la stessa cosa.' : ''), {}); }
    const peso = { errore: 0, incompleto: 1, decidi: 2, consiglio: 3 }; out.sort((a, b) => peso[a.liv] - peso[b.liv]);
    return { E, V, voci: out, genere: T.genere || '' };
  }
  function consigli(p, E, di, V) {
    const scene = p.scene, testoDi = s => [s.titolo, s.momento, ...(s.copione || []).map(r => r.x), ...(s.scelte || []).map(c => c.x)].join(' ').toLowerCase();
    // chi muore: lo si è conosciuto? e dopo conta ancora?
    for (const [id, m] of E.morti) { const c = scheda(p, id); if (!c || c.tipo !== 'personaggio') continue;
      const prima = new Set(m.strada.slice(0, -1).map(x => x.scena).filter(x => ((scena(p, x) || {}).personaggi || []).includes(id))).size;
      if (prima < 2) di('consiglio', 'presto', c.nome + ' viene a mancare dopo ' + (prima ? 'una sola scena' : 'nessuna scena') + ' insieme: chi legge non ha avuto il tempo di affezionarsi. Dagli prima un desiderio e un\'abitudine.', { scena: m.scena, id });
      const n = (c.nome || '').split(/\s+/)[0].toLowerCase(), poi = n.length > 2 && scene.some(s => s.id !== m.scena && !m.strada.some(x => x.scena === s.id) && testoDi(s).includes(n));
      if (!dipendenti(p, id).length && !poi) di('consiglio', 'senzapeso', c.nome + ' viene a mancare e dopo non cambia niente: nessuna cosa dipendeva da lui o da lei, e nessuno ne parla più.', { scena: m.scena, id }); }
    // chi può morire: che cosa avrebbe fatto, se viveva?
    for (const [id, m] of E.morti) { const c = scheda(p, id); if (c && c.tipo === 'personaggio' && !(c.futuro || '').trim()) di('consiglio', 'futuro', c.nome + ' può morire, ma non hai scritto che futuro avrebbe: senza, chi gioca non sa che cosa si è perso.', { scena: m.scena, id }); }
    // quanto pesano le scelte sul finale
    if (!E.troncato && E.finali.size > 1) { const conScelte = scene.filter(s => (s.scelte || []).length > 1 && E.arrivi.get(s.id) && !lineaDi(p, s)); const x = [...V.decide][0]; if (V.decide.size === 1 && V.pieni.has(x) && conScelte.length > 1) { di('consiglio', 'ultimo', 'Il finale si decide tutto qui: fino a questo punto ogni strada può ancora finire in ogni modo. Fa\' pesare anche una scelta di prima.', { scena: x }); } }
    // storie secondarie: qualcosa di quello che succede lì torna nella principale?
    for (const l of (p.trama || {}).linee || []) { const sue = scene.filter(s => s.linea === l.id); if (!sue.length) { di('decidi', 'lineavuota', 'La storia secondaria «' + l.nome + '» non ha ancora scene.', {}); continue; }
      const lascia = new Set(sue.flatMap(s => [...(s.effetti || []), ...(s.scelte || []).flatMap(c => c.effetti || [])]).map(e => e.id)); for (let n = -1; n !== lascia.size;) { n = lascia.size; for (const x of [...lascia]) for (const d of dipendenti(p, x)) lascia.add(d.c.id); }
      const altre = scene.filter(s => s.linea !== l.id), torna = altre.some(s => (s.personaggi || []).some(x => lascia.has(x)) || [...(s.copione || []), ...(s.scelte || [])].some(r => (r.se || []).some(c => lascia.has(c.id))));
      if (!torna) di('consiglio', 'staccata', '«' + l.nome + '» non tocca mai la storia principale: niente di quello che succede lì cambia una scelta, una battuta o una presenza altrove.', { scena: sue[0].id });
      if (!sue.some(s => s.torna || s.finale)) di('errore', 'nontorna', '«' + l.nome + '» non finisce: in una sua scena scegli «Torna alla principale».', { scena: sue[sue.length - 1].id }); }
    // scontri: che cosa c'è in gioco, che cosa lasciano, quanti di fila
    const lotta = s => !!s.scontro && !s.finale && !s.torna; for (const s of scene.filter(lotta)) { const sc = s.scelte || [], n = s.scontro;
      if (!(n.gioco || '').trim()) di('consiglio', 'posta', 'Non hai scritto che cosa si può perdere in questo scontro: senza, chi gioca combatte solo per andare avanti.', { scena: s.id });
      if (sc.length && new Set(sc.map(c => c.verso)).size === 1 && !sc.some(c => (c.effetti || []).length)) di('consiglio', 'senzasegno', sc.length > 1 ? 'Vincere, perdere o scappare portano allo stesso punto e non lasciano segno: questo scontro non cambia la storia.' : 'Si vince e basta, e dopo non è cambiato niente: fa\' perdere o guadagnare qualcosa a chi combatte.', { scena: s.id });
      for (const x of n.contro || []) { const c = scheda(p, x.id); if (c && c.tipo === 'personaggio' && !sc.some(e => ['vinci', 'tempo'].includes(e.esito || 'vinci') && ((e.effetti || []).some(f => f.id === c.id))) && !scene.some(y => y !== s && sc.some(e => e.verso === y.id) && ((y.personaggi || []).includes(c.id) || (y.effetti || []).some(f => f.id === c.id)))) di('consiglio', 'vinto', 'Si vince contro ' + c.nome + ', ma poi che ne è di lui o di lei? Muore, scappa, si arrende: dillo in un esito o nella scena dopo.', { scena: s.id, id: c.id }); }
      const segue = x => (x.scelte || []).map(c => scena(p, c.verso)).filter(y => y && lotta(y)); for (const y of segue(s)) if (y !== s) for (const z of segue(y)) if (z !== s && z !== y) { di('consiglio', 'difila', 'Da qui si combatte tre volte di fila senza una scena per respirare: metti in mezzo un momento in cui si parla, o si conta chi manca.', { scena: s.id }); break; } }
    // scelte che non cambiano niente
    for (const s of scene) { const sc = s.scelte || []; if (!s.scontro && sc.length > 1 && new Set(sc.map(c => c.verso)).size === 1 && !sc.some(c => (c.effetti || []).length)) di('consiglio', 'finta', 'Tutte le risposte portano allo stesso punto e non lasciano segno: è una scelta finta.', { scena: s.id }); }
    // fatti segnati che nessuno legge più, e fatti letti che nessuno segna
    const cond = [], eff = []; for (const s of scene) { eff.push(...(s.effetti || [])); for (const r of s.copione || []) cond.push(...(r.se || [])); for (const c of s.scelte || []) { cond.push(...(c.se || [])); eff.push(...(c.effetti || [])); } }
    for (const f of (p.trama || {}).fatti || []) { const messo = eff.some(e => e.id === f.id), letto = cond.some(c => c.id === f.id);
      if (messo && !letto) di('consiglio', 'nonletto', '«' + f.nome + '» viene segnato ma poi non conta mai: fallo tornare in una scelta o in una battuta.', { fatto: f.id });
      if (!messo && letto) di('errore', 'nonmesso', '«' + f.nome + '» è una condizione, ma nessuna scena lo segna.', { fatto: f.id }); }
    const inScena = new Map(); for (const s of scene) for (const x of s.personaggi || []) inScena.set(x, (inScena.get(x) || 0) + 1);
    for (const [id, n] of inScena) { const c = scheda(p, id); if (c && n > 1 && !(c.obiettivo || '').trim()) di('consiglio', 'vuole', c.nome + ' è in ' + n + ' scene ma non sai che cosa vuole: senza, le sue battute vengono tutte uguali.', { id }); }
    for (const s of scene) { const l = (s.copione || []).filter(r => r.chi && (r.x || '').length > LUNGA); if (l.length) di('consiglio', 'lunga', (l.length === 1 ? 'Una battuta è molto lunga' : l.length + ' battute sono molto lunghe') + ': spezzala, o falla interrompere.', { scena: s.id }); }
    // lo stesso innesco che torna: chi legge smette di avere paura
    const ini = new Map(); for (const s of scene) { const g = (s.copione || []).find(r => !r.chi && r.x) || null, k = g && g.x.toLowerCase().replace(/[^\p{L}\s]/gu, '').trim().split(/\s+/).slice(0, 3).join(' '); if (k && k.includes(' ')) ini.set(k, [...(ini.get(k) || []), s.id]); }
    for (const [k, v] of ini) if (v.length > 2) di('consiglio', 'innesco', v.length + ' scene cominciano allo stesso modo («' + k + '…»): cambia l\'innesco di qualcuna.', { scena: v[1] });
    if (scene.some(s => (s.scelte || []).length > 1) && scene.filter(s => s.finale).length === 1) di('consiglio', 'unfinale', 'Ci sono delle scelte ma un finale solo: chi rigioca arriva sempre lì.', {});
  }

  // ---------- la mappa dei rami ----------
  // Righe dall'alto in basso: una scena sta sotto tutte quelle che ci portano. Chi non è raggiunto da nessuno finisce in fondo.
  function archi(p) { const out = []; for (const s of p.scene || []) { const giu = (verso, x, t) => { if (verso && scena(p, verso)) out.push({ da: s.id, a: verso, x, t }); };
    if (!s.finale) { if ((s.scelte || []).length) for (const c of s.scelte) giu(c.verso, etichetta(s, c), 'scelta'); else giu(s.poi, '', 'poi'); }
    if (s.torna) for (const x of p.scene) if (lineaDi(p, x) !== lineaDi(p, s) && [x.poi, ...(x.scelte || []).map(c => c.verso)].some(v => v && lineaDi(p, scena(p, v)) === lineaDi(p, s))) out.push({ da: s.id, a: x.id, x: '', t: 'torna' });
    for (const [x, d] of Object.entries(s.senza || {})) if (d.come === 'salta') giu(d.verso, 'se manca ' + nome(p, x), 'senza'); } return out; }
  function disponi(p) {
    const A = archi(p), giu = new Map(); for (const a of A) giu.set(a.da, [...(giu.get(a.da) || []), a.a]);
    const liv = new Map(), aperto = new Set(), indietro = new Set(), ordine = [], fatto = new Set();
    const visita = id => { const pila = [[id, 0]]; aperto.add(id); while (pila.length) { const f = pila[pila.length - 1], fi = giu.get(f[0]) || []; if (f[1] < fi.length) { const y = fi[f[1]++]; if (aperto.has(y)) indietro.add(f[0] + '>' + y); else if (!fatto.has(y)) { aperto.add(y); pila.push([y, 0]); } } else { aperto.delete(f[0]); fatto.add(f[0]); ordine.unshift(f[0]); pila.pop(); } } };
    const i = inizio(p); if (i) visita(i.id); const dentro = new Set(fatto);
    for (const id of ordine) { if (!liv.has(id)) liv.set(id, 0); for (const y of giu.get(id) || []) if (!indietro.has(id + '>' + y)) liv.set(y, Math.max(liv.get(y) || 0, liv.get(id) + 1)); }
    let fondo = Math.max(-1, ...liv.values()) + 1; for (const s of p.scene || []) if (!dentro.has(s.id)) liv.set(s.id, fondo);
    const righe = []; for (const s of p.scene || []) (righe[liv.get(s.id)] = righe[liv.get(s.id)] || []).push(s.id);
    // ogni riga si ordina guardando dove stanno i genitori: meno incroci
    const col = new Map(); righe.forEach((r, y) => { if (y) { const med = id => { const g = A.filter(a => a.a === id && col.has(a.da) && !indietro.has(a.da + '>' + id)).map(a => col.get(a.da) / Math.max(1, righe[liv.get(a.da)].length - 1 || 1)); return g.length ? g.reduce((a, b) => a + b, 0) / g.length : 9; }; const m = new Map(r.map(id => [id, med(id)])); r.sort((a, b) => m.get(a) - m.get(b)); } r.forEach((id, x) => col.set(id, x)); });
    return { righe, archi: A, dentro, indietro };
  }

  // ---------- a parole ----------
  const MANCA = { personaggio: 'non c\'è più', missione: 'fallisce', evento: 'non succede più', oggetto: 'va perso', luogo: 'non esiste più', fazione: 'non esiste più' };
  const manca = (p, id, modo) => modo === 'svanisce' ? 'svanisce' : modo === 'fallisce' ? 'fallisce' : MANCA[(scheda(p, id) || {}).tipo] || 'non c\'è più';
  function effettoAParole(p, e) { const f = fatto(p, e.id); switch (e.t) {
    case 'via': return nome(p, e.id) + ' ' + manca(p, e.id); case 'inizia': return 'Comincia «' + nome(p, e.id) + '»'; case 'compi': return 'Si compie «' + nome(p, e.id) + '»';
    case 'segna': return 'Da qui: ' + (f ? f.nome : '?'); case 'togli': return 'Non vale più: ' + (f ? f.nome : '?'); case 'conta': return (f ? f.nome : '?') + ' ' + (+e.n > 0 ? '+' : '') + (+e.n || 0); } return '?'; }
  function condAParole(p, c) { const f = fatto(p, c.id), n = scheda(p, c.id) ? nome(p, c.id) : ''; switch (c.t) {
    case 'ce': return n + ' c\'è ancora'; case 'via': return n + ' ' + manca(p, c.id); case 'compiuta': return '«' + n + '» compiuta'; case 'aperta': return '«' + n + '» in corso'; case 'cambiata': return '«' + n + '» ha cambiato forma o mano';
    case 'si': return f ? f.nome : '?'; case 'no': return 'non: ' + (f ? f.nome : '?'); case 'almeno': return (f ? f.nome : '?') + ' almeno ' + (+c.n || 0); case 'almassimo': return (f ? f.nome : '?') + ' al massimo ' + (+c.n || 0); } return '?'; }
  function eventoAParole(p, e) { switch (e.t) {
    case 'via': return e.da ? '«' + nome(p, e.id) + '» ' + manca(p, e.id, e.modo) + ', perché ' + nome(p, e.da) + ' non c\'è più' : effettoAParole(p, { t: 'via', id: e.id });
    case 'cambia': return '«' + nome(p, e.id) + '» cambia forma' + (e.testo ? ': ' + e.testo : ''); case 'passa': return '«' + nome(p, e.id) + '» passa a ' + nome(p, e.a) + (e.testo ? ': ' + e.testo : '');
    case 'aperto': return '«' + nome(p, e.id) + '»: come finisce non è deciso'; case 'contro': return '«' + nome(p, e.id) + '» era già finita'; default: return effettoAParole(p, e); } }

  // ---------- pulizia: via i riferimenti a schede, scene e fatti che non esistono più ----------
  function pulisci(p) {
    let n = 0; const L = new Set((p.lore || []).map(c => c.id)), SC = new Set((p.scene || []).map(s => s.id)), F = new Set(((p.trama || {}).fatti || []).map(f => f.id));
    const tieni = (l, ok) => { if (!l) return l; const k = l.filter(ok); n += l.length - k.length; return k; }, vivo = e => ['segna', 'togli', 'conta', 'si', 'no', 'almeno', 'almassimo'].includes(e.t) ? F.has(e.id) : L.has(e.id);
    for (const c of p.lore || []) if (c.dipende) { c.dipende = tieni(c.dipende, d => L.has(d.id) && d.id !== c.id); for (const d of c.dipende) if (d.a && !L.has(d.a)) { d.a = null; n++; } }
    for (const s of p.scene || []) { if (s.effetti) s.effetti = tieni(s.effetti, vivo); if (s.poi && !SC.has(s.poi)) { s.poi = null; n++; }
      for (const r of s.copione || []) { if (r.se) r.se = tieni(r.se, vivo); if (r.chi && !L.has(r.chi)) { r.chi = ''; n++; } }
      for (const c of s.scelte || []) { if (c.se) c.se = tieni(c.se, vivo); if (c.effetti) c.effetti = tieni(c.effetti, vivo); if (c.verso && !SC.has(c.verso)) { c.verso = null; n++; } }
      // un nemico tolto dalla Lore resta col nome che aveva
      if (s.scontro) for (const x of s.scontro.contro || []) if (x.id && !L.has(x.id)) { x.id = null; x.nome = x.nome || 'Un nemico'; n++; }
      for (const [x, d] of Object.entries(s.senza || {})) { if (!L.has(x)) { delete s.senza[x]; n++; continue; } if (d.a && !L.has(d.a)) d.a = null; if (d.verso && !SC.has(d.verso)) d.verso = null; }
      for (const x of Object.keys(s.intenti || {})) if (!L.has(x)) { delete s.intenti[x]; n++; } }
    if (p.trama && p.trama.inizio && !SC.has(p.trama.inizio)) { p.trama.inizio = null; n++; }
    return n;
  }

  // ---------- la sceneggiatura in un testo solo, da leggere o da dare a chi si vuole ----------
  function testo(p) {
    const T = p.trama || {}, r = [], riga = (...x) => r.push(...x), voce = (e, v) => { if ((v || '').trim()) riga(e + ': ' + v.trim()); };
    riga('# ' + (p.titolo || 'Senza titolo'), ''); voce('Genere', T.genere); voce('Tono', T.tono); voce('Premessa', T.premessa); voce('La domanda che tiene chi legge', T.domanda); riga('');
    const tipi = [['personaggio', 'Personaggi'], ['luogo', 'Luoghi'], ['fazione', 'Fazioni'], ['missione', 'Missioni'], ['evento', 'Eventi'], ['oggetto', 'Oggetti'], ['mondo', 'Mondo'], ['regola', 'Regole'], ['segreto', 'Segreti']];
    for (const [t, eti] of tipi) { const l = (p.lore || []).filter(c => c.tipo === t); if (!l.length) continue; riga('## ' + eti, '');
      for (const c of l) { riga('### ' + (c.nome || 'Senza nome')); voce('In una frase', c.sommario); voce('Ruolo', c.ruolo); voce('Vuole', c.obiettivo); voce('Come parla', c.voce); voce('Oggi', c.oggi); voce('Passato', c.passato); voce('Il futuro che avrebbe', c.futuro); voce('Dettagli', c.testo); voce('Segreto', c.segreto);
        for (const d of c.dipende || []) riga('Se manca ' + nome(p, d.id) + ': ' + ((COME.find(x => x[0] === d.come) || [0, 'da decidere'])[1]) + (d.come === 'passa' && d.a ? ' (' + nome(p, d.a) + ')' : '') + (d.testo ? ', ' + d.testo : '')); riga(''); } }
    riga('## Scene', '');
    for (const s of p.scene || []) { riga('### ' + titolo(p, s) + (s === inizio(p) ? ' (inizio)' : '') + (s.finale ? ' (finale)' : '') + (lineaDi(p, s) ? ' [storia secondaria: ' + linea(p, s.linea).nome + ']' : '')); voce('Dove', (s.luogo || {}).nome); voce('Chi c\'è', (s.personaggi || []).map(x => nome(p, x)).join(', ')); voce('Che cosa succede', s.momento);
      for (const [x, d] of Object.entries(s.intenti || {})) { voce(nome(p, x) + ' vuole', d.vuole); voce(nome(p, x) + ' non dice', d.tace); }
      if ((s.copione || []).length) { riga(''); for (const b of s.copione) if ((b.x || '').trim()) riga((s.scontro && b.giro ? '(mentre si combatte, giro ' + b.giro + ') ' : '') + ((b.se || []).length ? '(solo se ' + b.se.map(c => condAParole(p, c)).join(' e ') + ') ' : '') + (b.chi ? nome(p, b.chi) + ': ' + b.x.trim() : '[' + b.x.trim() + ']')); }
      if ((s.effetti || []).length) riga('', 'Qui cambia: ' + s.effetti.map(e => effettoAParole(p, e)).join('; '));
      for (const [x, d] of Object.entries(s.senza || {})) if (d.come) riga('Se ' + nome(p, x) + ' non c\'è più: ' + (SENZA.find(y => y[0] === d.come) || [0, ''])[1] + (d.come === 'altri' && d.a ? ' (' + nome(p, d.a) + ')' : d.come === 'salta' && d.verso ? ' («' + titolo(p, scena(p, d.verso)) + '»)' : ''));
      if (s.scontro && !s.finale && !s.torna) { const n = s.scontro; riga('', 'SI COMBATTE contro ' + (contro(p, s) || 'nemici da decidere')); voce('In gioco', n.gioco); if (n.giri) riga('In tempo: entro ' + n.giri + (n.giri === 1 ? ' giro' : ' giri')); if (!(s.scelte || []).some(c => c.esito === 'perdi')) riga('Se si perde, si riprova.'); }
      if (!s.finale) { for (const c of s.scelte || []) riga('- ' + (s.scontro ? nomeEsito(c.esito) + (c.x ? ': ' + c.x : '') : c.x || '…') + ((c.se || []).length ? ' (solo se ' + c.se.map(y => condAParole(p, y)).join(' e ') + ')' : '') + ((c.effetti || []).length ? ' {' + c.effetti.map(e => effettoAParole(p, e)).join('; ') + '}' : '') + ' → ' + (c.verso ? '«' + titolo(p, scena(p, c.verso)) + '»' : 'da decidere')); if (!(s.scelte || []).length && s.poi) riga('Poi → «' + titolo(p, scena(p, s.poi)) + '»'); } riga(''); }
    return r.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  // ---------- la storia per il gioco ----------
  // Formato «rokolam-regia» 1: tutto quello che serve a farla andare avanti fuori da qui, senza le note dell'autore (segreti, intenti, che cosa si può perdere).
  // Lo legge godot/addons/rokolam_regia/regia.gd, con le stesse regole di «entra» e «dopo»: test/prova-regia-godot.mjs confronta i due passo per passo.
  function esporta(p) {
    const sc = id => scena(p, id) ? id : '', sk = id => scheda(p, id) ? id : '', vivo = l => (l || []).filter(e => scheda(p, e.id) || fatto(p, e.id)).map(e => ({ t: e.t, id: e.id, ...(e.n != null ? { n: +e.n || 0 } : {}) })), i = inizio(p);
    return { formato: 'rokolam-regia', versione: 1, id: p.id || '', titolo: p.titolo || '', inizio: i ? i.id : '',
      schede: (p.lore || []).map(c => ({ id: c.id, tipo: c.tipo, nome: c.nome || '', dipende: (c.dipende || []).filter(d => scheda(p, d.id)).map(d => ({ id: d.id, come: d.come || '', a: sk(d.a), testo: d.testo || '' })) })),
      fatti: ((p.trama || {}).fatti || []).map(f => ({ id: f.id, nome: f.nome, conto: !!f.conto })), linee: ((p.trama || {}).linee || []).map(l => ({ id: l.id, nome: l.nome })),
      scene: (p.scene || []).map(s => ({ id: s.id, titolo: titolo(p, s), luogo: (s.luogo || {}).nome || '', momento: s.momento || '', linea: lineaDi(p, s), finale: !!s.finale, torna: !s.finale && !!s.torna, poi: sc(s.poi),
        personaggi: (s.personaggi || []).filter(sk), copione: (s.copione || []).filter(r => (r.x || '').trim()).map(r => ({ chi: sk(r.chi), x: r.x.trim(), se: vivo(r.se), giro: s.scontro && +r.giro > 0 ? +r.giro : 0 })), effetti: vivo(s.effetti),
        senza: Object.fromEntries(Object.entries(s.senza || {}).filter(([x, d]) => sk(x) && d.come).map(([x, d]) => [x, { come: d.come, a: sk(d.a), verso: sc(d.verso) }])),
        scelte: (s.scelte || []).map((c, n) => ({ id: c.id || 'c' + n, x: c.x || '', esito: s.scontro ? c.esito || 'vinci' : '', se: vivo(c.se), effetti: vivo(c.effetti), verso: sc(c.verso) })),
        scontro: s.scontro && !s.finale && !s.torna ? { contro: (s.scontro.contro || []).map(n => ({ id: sk(n.id), nome: nomeNemico(p, n), quanti: n.quanti || 1 })), giri: s.scontro.giri || 0 } : null })) };
  }

  Lab.Trama = { esporta, COME, SENZA, ESITI, SPADE, presa, nomeEsito, etichetta, nomeNemico, contro, scheda, scena, nome, fatto, linea, lineaDi, tra, titolo, inizio, dipendenti, percorsi, linee, esitoAParole, usaTrama, vuoto, vale, applica, entra, gioca, esplora, fattiVivi, controlla, archi, disponi, effettoAParole, condAParole, eventoAParole, manca, pulisci, testo };
  if (typeof module !== 'undefined' && module.exports) module.exports = Lab.Trama;
})(typeof globalThis !== 'undefined' ? globalThis : this);
