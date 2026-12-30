// Rokolam's Lab: far scrivere a Claude una storia intera. L'idea va in una richiesta, la risposta torna e diventa persone, scene, bivi, morti e finali.
// Nessuna rete e nessuna API: la richiesta la porta a Claude chi usa l'app, e riporta la risposta. Qui niente pagina: si prova da Node (test/prova-scrivi-storia.cjs).
(function (root) {
  'use strict';
  const Lab = root.Lab = root.Lab || {}, T = Lab.Trama || (typeof require === 'function' ? require('./trama.js') : null), W = Lab.Scrivi || (typeof require === 'function' ? require('./scrivi.js') : null);
  const u = x => typeof x === 'string' ? x.trim() : x == null || typeof x === 'object' ? '' : String(x), arr = x => Array.isArray(x) ? x : x == null || x === '' ? [] : [x], piana = x => u(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const TAGLIE = { breve: ['Breve', 'fra 6 e 8 scene, 2 finali, almeno 2 bivi veri', 'una decina di minuti'], media: ['Media', 'fra 11 e 15 scene, 3 finali, almeno 4 bivi veri e una storia secondaria', 'una mezz\'ora'], lunga: ['Lunga', 'fra 18 e 24 scene, 4 finali, almeno 7 bivi veri e due storie secondarie', 'un\'ora'] };
  const TIPI = ['personaggio', 'luogo', 'fazione', 'missione', 'evento', 'oggetto', 'mondo', 'razza', 'regola', 'segreto', 'nota'], EFF = ['via', 'inizia', 'compi', 'segna', 'togli', 'conta'], CON = ['ce', 'via', 'compiuta', 'aperta', 'cambiata', 'si', 'no', 'almeno', 'almassimo'], FATTI = ['segna', 'togli', 'conta', 'si', 'no', 'almeno', 'almassimo'];

  const FORMA = `{
 "titolo": "La cima",
 "trama": { "genere": "", "tono": "", "premessa": "chi vuole che cosa, e che cosa glielo impedisce", "domanda": "la domanda che tiene chi gioca", "inizio": "cucina",
  "fatti": [ { "id": "corda", "nome": "hai tenuto la corda" }, { "id": "fiducia", "nome": "fiducia di Nina", "conto": true } ],
  "linee": [ { "id": "debito_l", "nome": "Il debito" } ] },
 "lore": [
  { "id": "nina", "tipo": "personaggio", "nome": "Nina", "ruolo": "", "sommario": "", "obiettivo": "che cosa vuole", "voce": "come costruisce le frasi", "segreto": "che cosa non dice", "futuro": "che cosa avrebbe fatto, se può morire" },
  { "id": "bruno", "tipo": "personaggio", "nome": "Bruno" },
  { "id": "rete", "tipo": "missione", "nome": "Rimettere a posto la rete", "dipende": [ { "id": "bruno", "come": "fallisce", "testo": "la sapeva cucire solo lui" } ] } ],
 "scene": [
  { "id": "cucina", "titolo": "La rete", "momento": "due righe: dove siamo e che cosa sta succedendo", "luogo": "Cucina della locanda", "personaggi": ["nina", "bruno"],
   "copione": [ { "chi": "", "x": "Bruno cuce la rete sul tavolo dove si mangia." }, { "chi": "nina", "x": "Su quel tavolo ci mangiamo." } ],
   "effetti": [ { "t": "inizia", "id": "rete" } ], "poi": "molo" },
  { "id": "molo", "titolo": "Il molo", "momento": "", "luogo": "Molo", "personaggi": ["nina", "bruno"], "copione": [],
   "scelte": [ { "x": "Molla la cima", "verso": "mare" }, { "x": "Fai un altro nodo", "verso": "mattina", "effetti": [ { "t": "segna", "id": "corda" }, { "t": "conta", "id": "fiducia", "n": 1 } ] } ] },
  { "id": "mare", "titolo": "Mare grosso", "momento": "", "luogo": "Molo", "personaggi": ["bruno"], "copione": [], "effetti": [ { "t": "via", "id": "bruno" } ], "poi": "mattina" },
  { "id": "mattina", "titolo": "La mattina dopo", "momento": "", "luogo": "Locanda", "personaggi": ["nina", "bruno"], "senza": { "bruno": { "come": "resta" } }, "finale": true,
   "copione": [ { "chi": "bruno", "x": "Stavo venendo." }, { "chi": "nina", "x": "La rete è ancora sul tavolo.", "se": [ { "t": "via", "id": "bruno" } ] } ] } ],
 "domande": [ "solo quello che può decidere l'autore" ]
}`;
  const SPIEGA = [
    'Gli "id" sono parole corte, minuscole, senza spazi né accenti, una volta sola in tutto il file. Dove si rimanda a qualcosa si usa l\'id, mai il nome.',
    '"lore": le schede. "tipo" è uno fra: ' + TIPI.join(', ') + '. Chi parla deve avere una scheda "personaggio".',
    '"luogo" è l\'unico che si scrive per esteso. "personaggi": chi è in scena su ogni strada; per chi manca perché non c\'è più si usa "senza".',
    '"copione": le righe in ordine. "chi": "" vuol dire che si vede o si sente. Chi parla deve stare anche in "personaggi" di quella scena.',
    'Una scena ha "scelte" (almeno due), oppure "poi" (va avanti da sola), oppure "finale": true. Mai due di queste insieme, mai nessuna, salvo l\'ultima di una storia secondaria. Le scene secondarie contano nel totale.',
    '"effetti", su una scena o su una scelta: "via" (muore, parte o si rompe), "inizia" e "compi" (missioni), "segna" e "togli" (fatti), "conta" (fatti con "conto": true, con "n"). Quelli di una scena succedono dopo il suo copione e prima delle sue scelte: chi muore lì, in quella scena parla ancora.',
    '"se", su una battuta o su una scelta: si vede solo se è vero. "ce" e "via" (la persona c\'è o non c\'è più), "compiuta", "aperta" (missioni), "si" e "no" (fatti), "almeno" e "almassimo" (conti, con "n"). Più condizioni nello stesso "se" devono essere vere tutte. In ogni scena deve restare almeno una scelta possibile su ogni strada.',
    '"dipende", su una scheda: che cosa le succede se una persona viene a mancare. "come": "fallisce", "svanisce", "cambia" (di\' in "testo" come), "passa" (di\' in "a" a chi), "resta".',
    '"senza", su una scena a cui può mancare qualcuno: { "id di chi manca": { "come": "resta" } } se si fa lo stesso, { "come": "salta", "verso": "id scena" } se si va altrove, { "come": "altri", "a": "id" } se le sue battute le dice un altro.',
    'Uno scontro: "scontro": { "contro": [ { "nome": "uomini del porto", "quanti": 2 } ], "gioco": "che cosa si perde", "giri": 3 } e nelle "scelte" "esito": "vinci", "tempo", "perdi" o "scappi", ognuno col suo "verso". Si usa solo se la storia lo chiede.',
    'Una storia secondaria: le sue scene hanno "linea": "id della linea". Ci si entra con una scelta normale; l\'ultima scena ha "torna": true al posto di "poi" e chi gioca ritrova le scelte della scena da cui era partito, meno quella già fatta. Lì deve quindi restarci almeno un\'altra scelta.'];
  const TRAMA = [
    'Quello che ha scritto l\'autore è vero e non si cambia. Quello che manca lo proponi tu, coerente con il resto; le cose grosse che hai deciso tu mettile anche in "domande".',
    'Ogni scelta cambia qualcosa che si vede: chi c\'è, che cosa si dice, dove si finisce. Una scelta che non cambia niente si toglie.',
    'Le strade a volte si riuniscono e a volte si staccano per sempre. Ogni finale ha un punto dopo il quale non si torna indietro.',
    'Se qualcuno muore, tutto quello che dipendeva da lui fallisce, cambia o passa a un altro. Prima di morire deve esserci stato: almeno due scene insieme, un\'abitudine, qualcosa che dopo resta vuoto.',
    'Una battuta che parla di prima vale solo sulle strade dove quel prima è successo: usa "se", o scrivila in modo che regga sempre.',
    'Le scene sono scritte per intero, con i dialoghi: fra 8 e 18 righe di copione l\'una. Niente riassunti al posto delle scene.'];

  function pulita(p) {   // la storia com'e' adesso, senza i campi vuoti: a Claude serve quello che c'e'
    const via = (k, v) => v === '' || v == null || v === false || Array.isArray(v) && !v.length || typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length ? undefined : v, t = p.trama || {};
    const c = ({ id, tipo, nome, ruolo, eta, sommario, testo, oggi, passato, obiettivo, voce, segreto, futuro, dipende }) => ({ id, tipo, nome, ruolo, eta, sommario, testo, oggi, passato, obiettivo, voce, segreto, futuro, dipende }), senzaId = c => { const { id, ...x } = c; return x; };
    const s = x => ({ id: x.id, titolo: x.titolo, momento: x.momento, luogo: u((x.luogo || {}).nome), personaggi: x.personaggi, copione: (x.copione || []).filter(r => u(r.x)).map(r => ({ chi: r.chi || undefined, x: r.x, se: r.se, giro: r.giro })), effetti: x.effetti, senza: x.senza, scontro: x.scontro, scelte: (x.scelte || []).map(senzaId), poi: x.poi, finale: x.finale, linea: x.linea, torna: x.torna });
    const senzaCampiVuoti = o => { const w = JSON.stringify(o, via, 1); return w; };
    return senzaCampiVuoti({ titolo: p.titolo, trama: { genere: t.genere, tono: t.tono, premessa: t.premessa, domanda: t.domanda, inizio: (T.inizio(p) || {}).id, fatti: t.fatti, linee: t.linee }, lore: p.lore.filter(x => x.tipo !== 'nota').map(c), scene: p.scene.map(s) });
  }

  // o: { taglia, cambia }. Con «cambia» la storia esiste gia' e si riscrive intera con le modifiche chieste.
  function richiesta(p, o = {}) {
    const t = p.trama || {}, R = [], sez = (tit, l) => R.push('## ' + tit, ...l, ''), cambia = u(o.cambia), tg = TAGLIE[o.taglia] || TAGLIE.media, regole = (W ? W.REGOLE : []).filter(x => !/^(Chi scrive la storia|Usa tutto|Italiano parlato)/.test(x));
    if (cambia) { R.push('Questa è una storia a bivi per un videogioco, scritta in JSON. L\'autore vuole cambiarla: fai la modifica, sistema tutto quello che ne dipende e ridammi la storia intera.', ''); sez('Che cosa cambiare', [cambia]); sez('La storia com\'è adesso', ['```json', pulita(p), '```']); R.push('Tieni gli stessi "id" a quello che resta. Le scene che la modifica non tocca le ricopi uguali, parola per parola.', ''); }
    else { R.push('Scrivi una storia a bivi per un videogioco, completa: persone, scene con i dialoghi, scelte, conseguenze, morti e finali. Sei lo sceneggiatore.', ''); sez('L\'idea dell\'autore', [u(t.premessa) || u(p.titolo)]);
      if (p.lore.some(c => u(c.nome))) sez('Quello che l\'autore ha già deciso', p.lore.filter(c => u(c.nome) && c.tipo !== 'nota').map(c => '- ' + c.nome + ' (' + c.tipo + '): ' + ([c.ruolo, c.sommario, c.obiettivo && 'vuole ' + c.obiettivo, c.voce && 'parla così: ' + c.voce, c.segreto && 'non dice: ' + c.segreto].map(u).filter(Boolean).join('. ') || 'da inventare')));
      sez('Quanto è grande', ['Storia ' + tg[0].toLowerCase() + ': ' + tg[1] + '.']); }
    sez('Come regge la storia', TRAMA.map(x => '- ' + x)); sez('Come si scrivono le scene', regole.concat('Italiano parlato, parole comuni.').map(x => '- ' + x));
    sez('Come rispondere', ['Un solo blocco di codice JSON, intero e valido, senza commenti dentro. Nei testi usa «» al posto delle virgolette doppie. La forma è questa (il contenuto è solo un esempio):', '', '```json', FORMA, '```', '', ...SPIEGA.map(x => '- ' + x), '', 'Prima di rispondere ripercorri ogni strada dall\'inizio: ogni "verso" e ogni "poi" porta a una scena che esiste, ogni finale si raggiunge, nessuno che è morto parla.']);
    return R.join('\n').replace(/\n{3,}/g, '\n\n');
  }

  // La risposta torna da una chat, magari in due pezzi, con parole prima e dopo.
  function estrai(testo) {
    const g = u(testo).replace(/^\uFEFF/, ''), pezzi = [...g.matchAll(/```[a-z]*\s*\n([\s\S]*?)(?:```|$)/gi)].map(m => m[1].trim()).filter(Boolean), prove = [];
    if (pezzi.length) { prove.push(pezzi.join('\n'), pezzi.join(''), ...pezzi.slice().sort((a, b) => b.length - a.length)); } const a = g.indexOf('{'), b = g.lastIndexOf('}'); if (a >= 0 && b > a) prove.push(g.slice(a, b + 1));
    for (const x of prove) for (const y of [x, x.replace(/,(\s*[}\]])/g, '$1').replace(/^\s*\/\/.*$/gm, ''), x.replace(/[“”]/g, '"').replace(/,(\s*[}\]])/g, '$1')]) try { const j = JSON.parse(y); if (j && typeof j === 'object') return j; } catch { /* si prova il prossimo */ }
    return null;
  }

  function leggi(testo) {
    const g = u(testo); if (!g) return { errore: 'Qui non c\'è ancora niente: incolla la risposta di Claude.' };
    if (/## Come rispondere/.test(g) && /## Come regge la storia/.test(g)) return { errore: 'Questa è la richiesta, non la risposta. Incollala a Claude, poi copia qui quello che ti scrive.' };
    let j = estrai(g); if (j && j.progetto) j = j.progetto; if (Array.isArray(j)) j = { scene: j };
    if (!j) { const a = (g.match(/[{[]/g) || []).length, b = (g.match(/[}\]]/g) || []).length; return { errore: !a ? 'Non trovo la storia in questo testo. Copia tutto il riquadro col codice che ti ha scritto Claude.' : a > b ? 'La storia si ferma a metà. Scrivi a Claude «continua da dove ti sei fermato», poi incolla qui i due pezzi, uno sotto l\'altro.' : 'La storia è arrivata rovinata e non riesco a leggerla. Chiedi a Claude: «ridammi il JSON intero e valido».' }; }
    if (!arr(j.scene).length) return { errore: 'In questo testo non ci sono scene. Chiedi a Claude di rispondere con la storia intera.' };
    const avvisi = [], dico = x => { if (!avvisi.includes(x)) avvisi.push(x); }, usati = new Set(), chiave = (x, base) => { let k = piana(x).replace(/ /g, '_').slice(0, 28) || base, n = 2; const r = k; while (usati.has(k)) k = r + '_' + n++; usati.add(k); return k; };
    // chi scrive a volte rimanda col nome invece che con l'id: si capisce lo stesso
    const elenco = (l, base, campo) => { const mp = new Map(), out = arr(l).filter(x => x && typeof x === 'object').map((x, i) => { const id = chiave(x.id || x[campo], base + (i + 1)); for (const k of [x.id, x[campo]]) if (u(k) && !mp.has(piana(k))) mp.set(piana(k), id); return { x, id }; }); return { out, di: k => u(k) ? mp.get(piana(k)) || null : null }; };
    const t0 = j.trama && typeof j.trama === 'object' ? j.trama : {}, LO = elenco(j.lore || j.personaggi, 'scheda', 'nome'), SC = elenco(j.scene, 'scena', 'titolo'), FA = elenco(t0.fatti || j.fatti, 'fatto', 'nome'), LI = elenco(t0.linee || j.linee, 'linea', 'nome');
    const lore = LO.out.map(({ x, id }) => { const c = { id, tipo: TIPI.includes(piana(x.tipo)) ? piana(x.tipo) : 'personaggio', collegamenti: [], mappa: null, soloMaster: false, razza: null, madre: null, natura: '', longevita: '', tratti: '' }; for (const k of ['nome', 'sommario', 'testo', 'segreto', 'voce', 'ruolo', 'eta', 'oggi', 'passato', 'obiettivo', 'futuro']) c[k] = u(x[k]); if (!c.nome) c.nome = id; return c; });
    const nuovo = nome => { const n = u(nome), c = { id: chiave(n, 'scheda'), tipo: 'personaggio', nome: n, sommario: '', testo: '', segreto: '', voce: '', ruolo: '', eta: '', oggi: '', passato: '', obiettivo: '', futuro: '', collegamenti: [], mappa: null, soloMaster: false, razza: null, madre: null, natura: '', longevita: '', tratti: '', dipende: [] }; lore.push(c); extra.set(piana(n), c.id); return c.id; }, extra = new Map(), CH = k => LO.di(k) || extra.get(piana(k)) || null;
    const fatti = FA.out.map(({ x, id }) => ({ id, nome: u(x.nome) || id, ...(x.conto ? { conto: true } : {}) })), linee = LI.out.map(({ x, id }) => ({ id, nome: u(x.nome) || id })), fattoNuovo = new Map(), FT = (k, conto) => FA.di(k) || fattoNuovo.get(piana(k)) || (u(k) ? (() => { const id = chiave(k, 'fatto'); fatti.push({ id, nome: u(k).replace(/_/g, ' '), ...(conto ? { conto: true } : {}) }); fattoNuovo.set(piana(k), id); return id; })() : null);
    const regola = (e, ok, w, cosa) => { if (!e || !ok.includes(e.t)) { dico(w + ': ' + cosa + ' che non conosco, l\'ho tolta.'); return null; } const f = FATTI.includes(e.t), id = f ? FT(e.id, ['conta', 'almeno', 'almassimo'].includes(e.t)) : CH(e.id); if (!id) { dico(w + ': ' + cosa + ' su «' + u(e.id) + '», che non c\'è. L\'ho tolta.'); return null; } return { t: e.t, id, ...(e.n != null ? { n: +e.n || 0 } : {}) }; };
    const eff = (l, w) => arr(l).map(e => regola(e, EFF, w, 'una conseguenza')).filter(Boolean), se = (l, w) => arr(l).map(e => regola(e, CON, w, 'una condizione')).filter(Boolean);
    LO.out.forEach(({ x }, i) => { lore[i].dipende = arr(x.dipende).map(d => { const id = d && CH(d.id); return id ? { id, come: T.COME.some(k => k[0] === d.come) ? d.come : '', a: CH(d.a) || null, testo: u(d.testo) } : null; }).filter(Boolean); });
    const scene = SC.out.map(({ x, id }) => { const nome = u(x.titolo) || id, w = '«' + nome + '»', personaggi = []; for (const k of arr(x.personaggi)) { const c = CH(k) || (u(k) ? nuovo(k) : null); if (c && !personaggi.includes(c)) personaggi.push(c); }
      const copione = arr(x.copione).map(r => { if (typeof r === 'string') r = { chi: '', x: r }; if (!r || !u(r.x)) return null; let chi = ''; if (u(r.chi) && !/^(si vede|si sente|narratore|azione)$/.test(piana(r.chi))) { chi = CH(r.chi) || nuovo(r.chi); if (!personaggi.includes(chi)) personaggi.push(chi); } const q = se(r.se, w); return { chi, x: u(r.x), ...(q.length ? { se: q } : {}), ...(+r.giro ? { giro: +r.giro } : {}) }; }).filter(Boolean);
      const va = k => { const v = SC.di(k); if (u(k) && !v) dico(w + ' porta a «' + u(k) + '», una scena che non c\'è.'); return v; }, sc = x.scontro && typeof x.scontro === 'object' ? { contro: arr(x.scontro.contro).map(c => typeof c === 'string' ? { id: null, nome: c, quanti: 1 } : { id: CH(c.id) || null, nome: u(c.nome), quanti: +c.quanti || 1 }), gioco: u(x.scontro.gioco), giri: +x.scontro.giri || null } : null;
      const scelte = arr(x.scelte).filter(c => c && typeof c === 'object').map((c, i) => { const es = sc && T.ESITI.some(k => k[0] === c.esito) ? c.esito : null; return { id: 'c' + (i + 1), x: u(c.x), verso: va(c.verso), se: se(c.se, w), effetti: eff(c.effetti, w), ...(es ? { esito: es } : {}) }; }), senza = {};
      for (const [k, d] of Object.entries(x.senza && typeof x.senza === 'object' && !Array.isArray(x.senza) ? x.senza : {})) { const c = CH(k), come = d && typeof d === 'object' ? d.come : d; if (c && T.SENZA.some(y => y[0] === come)) senza[c] = { come, ...(d.a && CH(d.a) ? { a: CH(d.a) } : {}), ...(d.verso && SC.di(d.verso) ? { verso: SC.di(d.verso) } : {}) }; }
      return { id, titolo: u(x.titolo), momento: u(x.momento), personaggi, luogo: { t: 'libero', id: null, nome: u(typeof x.luogo === 'object' && x.luogo ? x.luogo.nome : x.luogo) }, copione, effetti: eff(x.effetti, w), scelte, poi: scelte.length || x.finale === true ? null : va(x.poi), finale: x.finale === true && !scelte.length, senza, linea: LI.di(x.linea) || '', ...(x.torna === true ? { torna: true } : {}), ...(sc ? { scontro: sc } : {}) }; });
    const inizio = SC.di(t0.inizio) || scene[0].id;
    return { titolo: u(j.titolo), trama: { genere: u(t0.genere), tono: u(t0.tono), premessa: u(t0.premessa), domanda: u(t0.domanda), inizio, fatti, linee }, lore, scene, domande: arr(j.domande).map(u).filter(Boolean), avvisi };
  }

  const VUOTA = { titolo: '', momento: '', personaggi: [], tono: 'teso', flagUsati: null, immagini: [], rami: null, scelta: null, variante: 0, esito: '', notaMaster: '', flagSet: [], flagClear: [], intenti: {} };
  // Mette la storia nel progetto. Quello che Claude non sa (immagini, note, appunti, mappa) resta dov'era, scena per scena e scheda per scheda.
  function applica(p, R) {
    const era = (l, x) => (l || []).find(y => y.id === x.id), copia = x => JSON.parse(JSON.stringify(x));
    const idea = u((p.trama || {}).premessa); p.idea = p.idea || idea; if (R.titolo) p.titolo = R.titolo; p.trama = Object.assign({}, p.trama, R.trama, { premessa: R.trama.premessa || idea });
    const note = (p.lore || []).filter(c => c.tipo === 'nota' && !era(R.lore, c)); p.lore = R.lore.map(c => { const v = era(p.lore, c); return v ? Object.assign({}, v, Object.fromEntries(Object.entries(c).filter(([k, x]) => k in v ? Array.isArray(x) ? true : u(x) || typeof x === 'boolean' && x : true))) : copia(c); }).concat(note);
    p.scene = R.scene.map(s => { const v = era(p.scene, s), n = Object.assign(copia(VUOTA), v || {}, copia(s)); if (v && v.luogo && v.luogo.t !== 'libero' && piana(v.luogo.nome) === piana(s.luogo.nome)) n.luogo = v.luogo; if (!s.torna) delete n.torna; if (!s.scontro) delete n.scontro; n.scritta = true; return n; });
    p.domande = R.domande; return p;
  }

  Lab.ScriviStoria = { TAGLIE, richiesta, leggi, applica, pulita, FORMA };
  if (typeof module !== 'undefined' && module.exports) module.exports = Lab.ScriviStoria;
})(typeof globalThis !== 'undefined' ? globalThis : this);
