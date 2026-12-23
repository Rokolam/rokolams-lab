// Rokolam's Lab: motore narrativo locale.
// Nessuna AI: regole e modelli di frase che incrociano 4 pilastri
//   (1) Lore globale  (2) dati della mappa  (3) flag attivi  (4) testo dell'utente e tono.
// Produce tre strade: A diretta/azione, B tattica/diplomatica, C misteriosa/imprevista.
// E' deterministico: stessa scena e stessa variante danno lo stesso testo; «Rigenera» cambia la variante.
(function (root) {
  'use strict';
  const Mappa = root.Lab && root.Lab.Mappa ? root.Lab.Mappa : (typeof require !== 'undefined' ? require('./mappa.js') : null);

  const TONI = [
    { id: 'teso', nome: 'Teso' }, { id: 'epico', nome: 'Epico' }, { id: 'cupo', nome: 'Cupo' }, { id: 'misterioso', nome: 'Misterioso' },
    { id: 'intimo', nome: 'Intimo' }, { id: 'ironico', nome: 'Ironico' }, { id: 'tragico', nome: 'Tragico' }, { id: 'avventuroso', nome: 'Avventuroso' }];
  const APPROCCI = { A: { nome: 'Diretta', sotto: 'azione' }, B: { nome: 'Tattica', sotto: 'diplomazia' }, C: { nome: 'Imprevista', sotto: 'mistero' } };

  // ---------- strumenti ----------
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seme) { let a = seme >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const maiuscola = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const frase = s => { s = String(s || '').trim().replace(/\s+/g, ' '); if (!s) return ''; s = maiuscola(s); return /[.!?»:]$/.test(s) ? s : s + '.'; };
  const primaFrase = (s, max = 170) => { s = String(s || '').trim().replace(/\s+/g, ' '); if (!s) return ''; const m = s.match(/^.*?[.!?](\s|$)/); let o = (m ? m[0] : s).trim().replace(/[.!?]+$/, ''); if (o.length > max) o = o.slice(0, max).replace(/\s+\S*$/, '') + '…'; return o; };
  // Abbassa l'iniziale di una frase da incastrare dopo i due punti, ma non tocca i nomi propri (schede della Lore e luoghi della mappa).
  let NOMI = new Set();
  const minuscola = s => { if (!s) return s; const p = norm(s.split(/[\s,;:.!?']/)[0]); if (!p || NOMI.has(p) || /^[A-ZÀ-Ý]{2}/.test(s) || /^[^\s]+\s+[A-ZÀ-Ý]/.test(s) && p.length > 3) return s; return s[0].toLowerCase() + s.slice(1); };
  const elenco = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];

  // Riempie un modello: {chiave} dal dizionario, [singolare|plurale] secondo il soggetto.
  function riempi(tpl, d, plur) {
    return tpl.replace(/\[([^\]|]*)\|([^\]]*)\]/g, (_, s, p) => plur ? p : s).replace(/\{(\w+)\}/g, (_, k) => d[k] != null ? d[k] : '');
  }

  // ---------- (4) lettura del testo dell'utente ----------
  const ARCHETIPI = [
    ['scontro', 'Scontro', /attacc|combatt|battagl|agguat|imboscat|sangue|\barm[ai]\b|spad|assalt|nemic|duell|uccid|guardie|soldat|esercit|assedi|rissa|colp/],
    ['fuga', 'Fuga o inseguimento', /fugg|fuga|scapp|insegu|cacciat|braccat|evas|evad|prigion|cattur|ricercat|nascond|disert|clandestin|rifugi|asilo|latitant/],
    ['negoziato', 'Trattativa', /tratt|accord|alleanz|consigli|udienza|ambasci|patt[oi]|mercant|prezzo|convinc|parlament|incontr|propost|chied|riscatt|\bre\b|regina|capo/],
    ['scoperta', 'Scoperta', /scopr|trov|mister|enigm|simbol|\bmapp|indizi|stran[oai]|antic|rovin|grott|cavern|sigill|reliqu|segret|tesor|iscrizion|porta|tomb|artefatt/],
    ['viaggio', 'Viaggio', /viagg|attravers|strad|sentier|\bpont|fiume|montagn|\bmare\b|\bnav[ei]|carovan|cammin|arriv|part[oe]n|partir|valic|guado|tempesta|deserto|forest/],
    ['intrigo', 'Intrigo', /tradi|\bspi[ae]|complott|corte|ricatt|menzogn|sospett|furto|rub|velen|assassin|accus|lettera|sabot|inganno|doppio gioco|perquis|contrabband|corrott|falsific/],
    ['perdita', 'Perdita', /mort[oaie]|muore|ferit|perd[eou]|perso|lutto|distrutt|bruci|cadut|sconfitt|scompar|rapit|incendi|crolla/],
    ['rito', 'Rito o soprannaturale', /\brit[oi]|ritual|magi[ac]|incant|maledi|\bdio\b|\bdei\b|dea\b|spirit|profezi|sogn|vision|sacerdot|tempio|evoc|ombra|presagi/]];
  function archetipo(testo) {
    const t = norm(testo); let best = ['svolta', 'Punto di svolta'], bn = 0;
    for (const [id, nome, re] of ARCHETIPI) { const n = (t.match(new RegExp(re.source, 'g')) || []).length; if (n > bn) { bn = n; best = [id, nome]; } }
    return { id: best[0], nome: best[1] };
  }
  function cita(testo, nome) { const n = norm(nome).trim().replace(/^(il|lo|la|i|gli|le)\s+|^l'/, ''); if (n.length < 3) return false; return new RegExp('(^|[^a-z0-9])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9])').test(norm(testo)); }

  // ---------- (3) flag ----------
  const chiaveFlag = t => norm(t).replace(/\s+/g, ' ').trim();
  // Flag attivi prima della scena indicata (o alla fine, se sceneId manca).
  function flagAttivi(progetto, sceneId) {
    const att = new Map();
    for (const s of progetto.scene || []) {
      if (sceneId && s.id === sceneId) break;
      for (const c of s.flagClear || []) att.delete(chiaveFlag(c));
      for (const f of s.flagSet || []) { const t = typeof f === 'string' ? f : f.t; if (t && t.trim()) att.set(chiaveFlag(t), { t: t.trim(), m: !!(f && f.m), da: s.id, daTitolo: s.titolo || '' }); }
    }
    return [...att.values()];
  }

  // ---------- contesto: tutto cio' che la scena puo' usare ----------
  function contesto(progetto, scena, master = true) {
    const lore = progetto.lore || [], M = progetto.mappa || null;
    const ART = new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'una']);
    NOMI = new Set(); for (const c of lore) { const p = norm(c.nome.split(/\s+/)[0]); if (!ART.has(p) && c.tipo === 'personaggio') NOMI.add(p); }
    if (M) { for (const l of M.luoghi) NOMI.add(norm(l.nome.split(/\s+/)[0])); for (const r of M.regni) NOMI.add(norm(r.nome.split(/\s+/).pop())); }
    const carta = id => lore.find(c => c.id === id) || null;
    const pg = (scena.personaggi || []).map(carta).filter(Boolean);
    const testo = [scena.momento, scena.titolo].filter(Boolean).join(' ');

    // Luogo
    let luogo = { nome: '', il: 'questo luogo', di: 'di questo luogo', a: 'in questo luogo', loc: 'qui', map: null, card: null, descr: '' };
    const sl = scena.luogo || {};
    let mapId = sl.t === 'mappa' ? sl.id : null;
    if (sl.t === 'lore') { const c = carta(sl.id); if (c) { const f = Mappa.forme(c.nome); luogo = { nome: c.nome, il: f.il, di: f.di, a: f.a, loc: f.plurale || f.il !== f.nome ? f.in : 'a ' + c.nome, map: null, card: c, descr: '' }; if (c.mappa) mapId = c.mappa; } }
    else if (sl.t === 'libero' && sl.nome) { const f = Mappa.forme(sl.nome); luogo = { nome: sl.nome, il: f.il, di: f.di, a: f.a, loc: f.il !== f.nome ? f.in : 'a ' + sl.nome, map: null, card: null, descr: '' }; }
    if (M && mapId && mapId[0] === 's') { const a = Mappa.attorno(M, mapId, master);
      if (a) { const f = Mappa.luogoForme(a.luogo); if (sl.t === 'mappa') luogo = { nome: f.nome, il: f.il, di: f.di, a: f.a, loc: f.loc, map: a, card: null, descr: a.luogo.descr }; else { luogo.map = a; luogo.descr = a.luogo.descr; } } }

    // Lore citata nel testo, collegata ai personaggi o al luogo
    const citate = lore.filter(c => !pg.includes(c) && c !== luogo.card && cita(testo, c.nome));
    const collegate = new Set(); for (const p of pg) for (const id of p.collegamenti || []) collegate.add(id);
    if (luogo.card) for (const id of luogo.card.collegamenti || []) collegate.add(id);
    const vedi = c => master || !(c.soloMaster || c.tipo === 'segreto');
    const fazioni = lore.filter(c => c.tipo === 'fazione' && vedi(c));
    const fazPg = fazioni.filter(f => collegate.has(f.id) || pg.some(p => (f.collegamenti || []).includes(p.id)));
    const regnoLuogo = luogo.map && luogo.map.regno ? luogo.map.regno : null;
    const guerra = luogo.map && luogo.map.guerre.find(g => g.nemico) || null;

    // Antagonista: fazione citata non dei personaggi, poi regno nemico sulla mappa, poi un'altra fazione.
    let ant = null, antFonte = null;
    const fc = citate.find(c => c.tipo === 'fazione' && !fazPg.includes(c));
    if (fc) { ant = { forme: Mappa.forme(fc.nome), card: fc }; antFonte = 'lore'; }
    else if (guerra) { ant = { forme: Mappa.forme(guerra.nemico.nome), regno: guerra.nemico }; antFonte = 'mappa'; }
    else { const altra = fazioni.find(f => !fazPg.includes(f)); if (altra) { ant = { forme: Mappa.forme(altra.nome), card: altra }; antFonte = 'lore'; } }
    // Terza parte: chi comanda nel luogo, o una fazione dei personaggi, o un'altra fazione.
    let ter = null;
    if (regnoLuogo && (!ant || ant.regno !== regnoLuogo)) ter = { forme: Mappa.forme(regnoLuogo.nome), regno: regnoLuogo };
    else { const f = fazPg[0] || fazioni.find(x => !ant || x !== ant.card); if (f && (!ant || f !== ant.card)) ter = { forme: Mappa.forme(f.nome), card: f }; }

    // Fulcro: la prima cosa citata che non sia gia' luogo, personaggio o antagonista.
    let fulcro = citate.find(c => (!ant || c !== ant.card) && (!ter || c !== ter.card) && c.tipo !== 'regola') || null;
    const plurale = nome => { const gli = /^([aeiou]|s[^aeiou]|z|gn|ps|x)/i.test(nome), fem = /e$/i.test(nome), a = fem ? 'le' : gli ? 'gli' : 'i'; return { nome, il: a + ' ' + nome, di: (fem ? 'delle' : gli ? 'degli' : 'dei') + ' ' + nome, a: (fem ? 'alle' : gli ? 'agli' : 'ai') + ' ' + nome, con: 'con ' + a + ' ' + nome }; };
    let fulcroForme = fulcro ? (fulcro.tipo === 'razza' ? plurale(fulcro.nome) : Mappa.forme(fulcro.nome)) : null, fulcroMappa = null;
    if (!fulcro && M) { let senza = norm(testo); const regniCitati = M.regni.filter(r => cita(testo, r.nome)); for (const r of regniCitati) senza = senza.split(norm(r.nome)).join(' ');
      const rf = regniCitati.find(r => (!ant || ant.regno !== r) && (!ter || ter.regno !== r)); if (rf) { fulcroForme = Mappa.forme(rf.nome); fulcroMappa = { id: 'regno' + rf.id, nome: rf.nome }; }
      const v = fulcroForme ? null : Mappa.voci(M, master).find(x => x.id !== mapId && x.gruppo !== 'toponimi' && x.gruppo !== 'risorse' && cita(senza, x.nome));
      if (v) { fulcroMappa = v; const l = Mappa.perId(M, v.id); fulcroForme = v.id[0] === 's' ? (f => ({ nome: f.nome, il: f.il, di: f.di, a: f.a }))(Mappa.luogoForme(l)) : Mappa.forme(v.nome); } }

    const tutti = flagAttivi(progetto, scena.id);
    const scelti = scena.flagUsati == null ? tutti : tutti.filter(f => scena.flagUsati.includes(f.t));
    return { progetto, scena, master, M, lore, pg, luogo, mapId, citate, collegate: [...collegate].map(carta).filter(Boolean), fazioni, ant, antFonte, ter,
      fulcro, fulcroForme, fulcroMappa, regole: lore.filter(c => (c.tipo === 'regola' || c.tipo === 'mondo') && vedi(c)),
      segreti: lore.filter(c => c.tipo === 'segreto' || c.soloMaster), razzeLore: lore.filter(c => c.tipo === 'razza'),
      flag: scelti.filter(f => master || !f.m), flagTutti: tutti, arche: archetipo(testo), tono: scena.tono || 'teso' };
  }

  // ---------- modelli ----------
  const APERTURE = {
    teso: ['{Lx} nessuno parla più del necessario.', '{Lx} ogni rumore sembra un segnale.', '{Lx} il tempo stringe, e tutti lo sanno.'],
    epico: ['{Lx} la giornata ha il peso delle cose che si raccontano per anni.', '{Lx} si decide qualcosa di più grande di chi è presente.', '{Lx} anche il vento sembra aspettare.'],
    cupo: ['{Lx} la luce arriva stanca e se ne va presto.', "{Lx} c'è odore di cenere vecchia e di cose taciute.", '{Lx} nessuno si aspetta più buone notizie.'],
    misterioso: ['{Lx} qualcosa non torna, e non è la prima volta.', '{Lx} i dettagli sbagliati sono piccoli, ma sono troppi.', "{Lx} c'è un silenzio che sembra scelto."],
    intimo: ['{Lx} per un momento il mondo si restringe a poche persone.', '{Lx} le voci si abbassano da sole.', '{Lx} conta di più quello che non viene detto.'],
    ironico: ['{Lx} le cose vanno male con una certa puntualità.', '{Lx} il piano era buono, sulla carta.', '{Lx} la fortuna oggi ha altri impegni.'],
    tragico: ['{Lx} si capisce presto che qualcuno pagherà.', '{Lx} ogni scelta costa qualcosa che non torna indietro.', '{Lx} è tardi per rimediare, ma non per scegliere come finisce.'],
    avventuroso: ["{Lx} c'è una strada aperta e nessuna buona ragione per non prenderla.", "{Lx} l'occasione passa una volta sola.", "{Lx} l'aria sa di partenza."] };
  const BIOMA_FRASE = { 'Calotta glaciale': 'Il ghiaccio scricchiola sotto ogni passo.', 'Tundra': 'Il vento della tundra non trova ostacoli.', 'Taiga': 'Gli abeti fitti chiudono la vista a pochi passi.',
    'Prateria temperata': "L'erba alta si piega tutta dalla stessa parte.", 'Foresta temperata': 'Sotto gli alberi la luce arriva a chiazze.', 'Deserto': 'La sabbia entra dappertutto.',
    'Savana': "L'erba secca fruscia a ogni movimento.", 'Foresta pluviale': "L'aria è così umida che si beve.", "Roccia d'alta quota": "L'aria sottile accorcia il fiato.",
    'Deserto freddo': 'La polvere gelata scricchiola sotto i piedi.', 'Palude': "L'acqua ferma restituisce ogni rumore.", 'Macchia mediterranea': 'Il vento porta odore di resina e di sale.',
    'Steppa': "L'orizzonte è una linea senza ripari.", 'Prateria alpina': "I prati d'altura finiscono contro la roccia nuda." };

  // Mosse: [titolo, testo, posta in gioco]. ANT e TER non sono mai soggetto di un verbo (evita errori di accordo).
  const MOSSE = {
    A: {
      scontro: [['Colpire per primi', '{S} non [aspetta|aspettano] la mossa {ANTdi}: [attacca|attaccano] adesso, con quello che [ha|hanno] in mano.', "Se va bene, l'iniziativa passa di mano. Se va male, lo scontro si allarga a chi non c'entrava."],
        ['Tenere la posizione', '{S} [pianta|piantano] i piedi e [costringe|costringono] lo scontro {L}, dove il terreno si conosce.', "Se va bene, chi attacca si logora. Se va male, non resta una via d'uscita."]],
      fuga: [['Tagliare la corda', '{S} [sceglie|scelgono] la via più corta e più esposta: via subito, prima che il cerchio si chiuda.', "Se va bene, c'è un vantaggio di qualche ora. Se va male, qualcuno resta indietro."],
        ['Voltarsi e affrontarli', 'Invece di correre, {S} si [ferma|fermano] dove chi insegue non se lo aspetta.', "Se va bene, l'inseguimento finisce qui. Se va male, finisce qui lo stesso."]],
      negoziato: [['Rovesciare il tavolo', '{S} [smette|smettono] di trattare e [mette|mettono] sul piatto una richiesta secca: adesso, o niente.', 'Se va bene, chi bluffava cede. Se va male, la trattativa diventa un affronto.'],
        ['Prendere quello che serve', 'Mentre gli altri parlano, {S} [passa|passano] ai fatti e si [prende|prendono] ciò che [cercava|cercavano].', "Se va bene, le parole diventano inutili. Se va male, c'è una colpa in più da spiegare."]],
      scoperta: [['Aprire e guardare', "{S} non [perde|perdono] tempo in cautele: [forza|forzano] l'ingresso, il sigillo, la serratura, qualunque cosa separi dalla risposta.", 'Se va bene, la risposta arriva subito. Se va male, qualcosa che doveva restare chiuso non lo è più.'],
        ['Portarlo via', "{S} [decide|decidono] che la scoperta non può restare dov'è: la si prende e ci si allontana.", 'Se va bene, nessuno arriva prima. Se va male, chi la custodiva sa esattamente chi cercare.']],
      viaggio: [['La via più dura', '{S} [prende|prendono] il passaggio che gli altri evitano: più corto, più rischioso, senza testimoni.', 'Se va bene, si guadagnano giorni. Se va male, il viaggio presenta il conto in ferite e provviste.'],
        ['Forzare il passaggio', "C'è un blocco sulla strada e {S} [decide|decidono] di passare comunque.", 'Se va bene, la voce corre e nessuno ci riprova. Se va male, la voce corre lo stesso.']],
      intrigo: [['Accusare a viso aperto', '{S} [porta|portano] il sospetto alla luce, davanti a tutti, senza aspettare le prove che mancano.', "Se va bene, il colpevole si tradisce. Se va male, l'accusa ricade su chi l'ha fatta."],
        ['Prenderlo sul fatto', '{S} [tende|tendono] una trappola semplice e [aspetta|aspettano] che qualcuno ci cada dentro.', "Se va bene, c'è un nome e un testimone. Se va male, la trappola avverte tutti gli altri."]],
      perdita: [['Non lasciarla impunita', '{S} [trasforma|trasformano] il colpo subito in una direzione: trovare chi è stato, e presto.', 'Se va bene, il dolore diventa una pista. Se va male, diventa un errore.'],
        ['Salvare il salvabile', '{S} si [butta|buttano] in mezzo al disastro per tirar fuori quello che ancora si può.', 'Se va bene, non tutto è perduto. Se va male, si aggiunge un altro nome alla lista.']],
      rito: [['Spezzare il rito', '{S} [interrompe|interrompono] ciò che sta accadendo, senza sapere fino in fondo cosa sia.', 'Se va bene, si ferma in tempo. Se va male, resta a metà: ed è peggio.'],
        ['Entrare nel cerchio', '{S} [fa|fanno] un passo avanti e si [mette|mettono] al centro, dove tutto converge.', "Se va bene, la forza in gioco riconosce il coraggio. Se va male, riconosce solo un'offerta."]],
      svolta: [['Muoversi per primi', '{S} [sceglie|scelgono] di non aspettare: una decisione netta, adesso, e le conseguenze si vedranno.', "Se va bene, gli altri devono inseguire. Se va male, non c'è un piano di riserva."],
        ['Andare dritti al punto', '{S} [punta|puntano] sulla cosa più evidente e ci [va|vanno] incontro senza giri.', "Se va bene, il nodo si scioglie in fretta. Se va male, era un'esca."]] },
    B: {
      scontro: [['Scegliere il terreno', '{S} [rimanda|rimandano] lo scontro di quel tanto che basta per decidere dove e quando avverrà.', "Se va bene, si combatte alle proprie condizioni. Se va male, l'attesa passa per debolezza."],
        ['Dividere il fronte', "Prima delle armi, {S} [cerca|cercano] chi, dall'altra parte, ha più da perdere che da guadagnare.", 'Se va bene, il nemico si presenta dimezzato. Se va male, il messaggio arriva alla persona sbagliata.']],
      fuga: [['Sparire in piena vista', '{S} non [corre|corrono]: [cambia|cambiano] aspetto, compagnia e passo, e [lascia|lasciano] che la caccia prosegua altrove.', 'Se va bene, nessuno cerca più da queste parti. Se va male, basta una faccia che ricorda.'],
        ['Comprare un passaggio', '{S} [trova|trovano] qualcuno che conosce una via e ha un prezzo.', "Se va bene, si esce senza rumore. Se va male, il prezzo era doppio: una parte all'andata, l'altra a chi insegue."]],
      negoziato: [['Offrire quello che manca', "{S} [ascolta|ascoltano] prima di parlare e [capisce|capiscono] di cosa l'altra parte ha davvero bisogno.", 'Se va bene, nasce un accordo che conviene a entrambi. Se va male, si è promesso più di quanto si possa dare.'],
        ["Mettere fretta all'altro", "{S} [fa|fanno] sapere, senza dirlo, che c'è un'altra offerta sul tavolo.", 'Se va bene, le condizioni migliorano di colpo. Se va male, qualcuno va a controllare.']],
      scoperta: [['Capire prima di toccare', "{S} si [ferma|fermano] a osservare, misurare, confrontare: nessuno tocca niente finché non si sa cos'è.", "Se va bene, si evita l'errore che altri hanno già pagato. Se va male, il tempo perso serve a qualcun altro."],
        ['Chiedere a chi sa', '{S} [porta|portano] la domanda, non la scoperta, a qualcuno che può riconoscerla.', 'Se va bene, arrivano una risposta e un alleato. Se va male, adesso lo sa una persona in più.']],
      viaggio: [['La via lunga e sicura', '{S} [sceglie|scelgono] il percorso battuto, con soste, scorta e qualcuno che garantisca il passaggio.', 'Se va bene, si arriva interi e informati. Se va male, si arriva tardi.'],
        ['Viaggiare con chi conviene', '{S} si [aggrega|aggregano] a chi fa già quella strada: una carovana, una scorta, una barca.', 'Se va bene, si passa inosservati e si ascolta molto. Se va male, si ereditano i nemici dei compagni di viaggio.']],
      intrigo: [['Seguire il filo', '{S} [finge|fingono] di non aver capito e [lascia|lasciano] che la trama vada avanti, per vedere fin dove porta.', 'Se va bene, si arriva a chi tira i fili. Se va male, si è complici senza volerlo.'],
        ['Cambiare un alleato', "{S} [individua|individuano] l'anello debole e gli [offre|offrono] una via d'uscita.", "Se va bene, la trama perde un pezzo dall'interno. Se va male, l'anello debole era un'esca."]],
      perdita: [['Tenere insieme i pezzi', '{S} [mette|mettono] da parte la rabbia e [pensa|pensano] a chi resta: riparo, cure, un piano per domani.', 'Se va bene, il gruppo regge. Se va male, la pista si raffredda.'],
        ['Chiedere giustizia a chi può darla', "{S} [porta|portano] il torto davanti a chi ha l'autorità per rispondere.", "Se va bene, c'è un alleato potente. Se va male, c'è un debito con chi non dimentica."]],
      rito: [['Rispettare le forme', '{S} [impara|imparano] le regole di ciò che sta accadendo e le [segue|seguono] alla lettera.', 'Se va bene, si ottiene ascolto. Se va male, anche un errore piccolo viene contato.'],
        ['Trattare con chi officia', '{S} [parla|parlano] con chi guida il rito, non con ciò che viene invocato.', 'Se va bene, si scopre cosa vuole davvero. Se va male, si è stati pesati e trovati utili.']],
      svolta: [['Prendere tempo', '{S} [rallenta|rallentano] tutto: una domanda in più, un passo di lato, finché il quadro non è chiaro.', 'Se va bene, si sceglie sapendo. Se va male, sceglie qualcun altro.'],
        ['Trovare un alleato', '{S} [cerca|cercano] chi ha lo stesso problema e non ancora lo stesso nemico.', 'Se va bene, il peso si divide. Se va male, anche il segreto.']] },
    C: {
      scontro: [['Il colpo che non arriva', 'Proprio quando tutto è pronto, chi doveva attaccare si ferma. {S} [resta|restano] con le armi in mano e una domanda.', 'Se si indaga, si scopre perché. Se si approfitta, lo si scopre dopo, e peggio.'],
        ['Un terzo entra in campo', 'Lo scontro viene interrotto da qualcuno che nessuna delle due parti aveva messo in conto.', 'Se lo si ascolta, cambia chi è il nemico. Se lo si ignora, i nemici diventano due.']],
      fuga: [['La porta lasciata aperta', "La via di fuga c'è, ed è troppo comoda: qualcuno l'ha preparata. {S} [deve|devono] decidere se fidarsi.", "Se la si prende, si esce e si resta in debito con uno sconosciuto. Se la si rifiuta, bisogna trovarne un'altra adesso."],
        ['Chi insegue chi', "{S} si [accorge|accorgono] che l'inseguitore non vuole fermare nessuno: vuole vedere dove porta la fuga.", 'Se lo si semina, la meta resta segreta. Se lo si lascia fare, si può capire per conto di chi lavora.']],
      negoziato: [["L'offerta che nessuno ha chiesto", 'Al tavolo compare una proposta che non viene da nessuna delle due parti. Solo {S} [sembra|sembrano] accorgersene.', "Se la si accetta, si scopre chi l'ha fatta. Se la si smaschera, quel qualcuno sparisce con ciò che ha già sentito."],
        ['La parola sbagliata', 'Durante la trattativa qualcuno usa un nome che non dovrebbe conoscere.', 'Se lo si fa notare, la maschera cade davanti a tutti. Se si tace, si ha un vantaggio che dura poco.']],
      scoperta: [['Non è la prima volta', "Ciò che è stato trovato porta segni recenti: qualcuno è passato di qui prima, e ha lasciato tutto com'era.", 'Se si cerca chi è stato, si trova un rivale o un custode. Se si prosegue, si prosegue osservati.'],
        ['Risponde', 'La scoperta non è inerte: reagisce alla presenza {Sdi}, in un modo che nessuna storia raccontava.', 'Se ci si avvicina, si impara qualcosa di vero e di pericoloso. Se ci si allontana, la cosa resta sveglia.']],
      viaggio: [['La strada cambia', "Il percorso non corrisponde più a quello che si sapeva: un segnale spostato, un ponte che non c'era, un sentiero troppo nuovo.", 'Se lo si segue, porta dove qualcuno vuole. Se lo si evita, il viaggio si allunga in terre che nessuno conosce.'],
        ['Compagni di strada', 'Lungo il cammino qualcuno si affianca {Sa} con una storia che regge quasi del tutto.', 'Se lo si tiene vicino, prima o poi il resto della storia viene fuori. Se lo si allontana, va a raccontarla altrove.']],
      intrigo: [['Il messaggio per qualcun altro', 'Nelle mani {Sdi} finisce un messaggio destinato ad altri.', 'Se lo si consegna, si diventa parte del gioco. Se lo si tiene, qualcuno si accorge che manca.'],
        ['Il traditore non tradisce', 'Chi sembrava colpevole sta proteggendo qualcosa, e lo fa da più tempo di quanto esista la trama.', "Se gli si crede, bisogna cambiare bersaglio. Se non gli si crede, si perde l'unico che sapeva."]],
      perdita: [['Quello che manca', 'In mezzo a ciò che è andato perduto manca una cosa che non poteva sparire da sola.', 'Se la si cerca, la perdita diventa una pista. Se la si ignora, qualcuno conta proprio su questo.'],
        ["Un'ultima parola", "Chi non c'è più ha lasciato qualcosa: un oggetto, una frase, un nome detto alla persona sbagliata.", 'Se la si segue, porta a un luogo preciso. Se la si rivela, non tutti la prendono bene.']],
      rito: [["Risponde qualcos'altro", 'Il rito funziona, ma non si rivolge a ciò che tutti credono.', "Se si resta ad ascoltare, si impara un nome. Se si spezza il cerchio, la cosa ricorda chi l'ha fatto."],
        ['Il segno su chi guarda', "A cose finite, {S} [porta|portano] addosso un segno che prima non c'era.", 'Se lo si nasconde, cresce in silenzio. Se lo si mostra, qualcuno lo riconosce.']],
      svolta: [['Il dettaglio fuori posto', 'Nel mezzo di tutto, {S} [nota|notano] una cosa piccola che non dovrebbe essere lì.', 'Se la si segue, la scena cambia senso. Se la si lascia, torna più tardi, più grande.'],
        ['Arriva qualcuno', 'Prima che si possa decidere, si presenta chi nessuno aspettava, con una richiesta urgente.', 'Se lo si aiuta, la strada devia. Se lo si respinge, resta un conto aperto.']] } };

  const FULCRO = { A: 'Il bersaglio è chiaro: {F}.', B: 'La leva su cui fare forza è {F}.', C: 'E di mezzo, ancora una volta, c\'è {F}.' };
  const RICHIAMO = {
    A: ['Torna a galla una cosa già successa, «{flag}»: stavolta non si può aggirare, va affrontata.', 'Il conto di «{flag}» arriva adesso, e si paga in fretta.'],
    B: ["«{flag}» diventa moneta di scambio: è l'argomento che apre la porta, o che la chiude.", 'Chi tratta sa già di «{flag}»: conviene decidere come raccontarla prima che lo faccia un altro.'],
    C: ['«{flag}» prende un altro significato: forse non è andata come tutti credono.', "C'è un legame con «{flag}» che fin qui nessuno aveva visto."] };
  const DIETRO = {
    A: ["Dietro le quinte: una reazione di forza è proprio ciò che l'altra parte ha messo in conto. Decidi che cosa aveva preparato.", 'Dietro le quinte: lo scontro fa comodo a qualcuno che non è presente. Decidi chi ci guadagna.'],
    B: ['Dietro le quinte: chi tratta ha un secondo interlocutore e sta confrontando le offerte.', "Dietro le quinte: l'accordo conviene davvero, ma ha un costo che si vedrà tra due o tre scene."],
    C: ["Dietro le quinte: l'imprevisto non è un caso. Decidi chi l'ha messo in moto prima che i giocatori lo chiedano.", 'Dietro le quinte: la stranezza ha una causa concreta e vicina. Tienila coerente con i segreti qui sotto.'] };
  const FLAG2 = {
    A: { scontro: 'Sangue versato {Lf}', fuga: 'Ricercati {Lf}', negoziato: 'Trattativa saltata {Lf}', scoperta: '{Fa}', viaggio: 'Passaggio forzato {Lf}', intrigo: 'Accusa pubblica {Lf}', perdita: 'Giuramento di vendetta', rito: 'Rito interrotto {Lf}', svolta: 'Punto di non ritorno {Lf}' },
    B: { scontro: 'Tregua armata {Af}', fuga: 'Salvacondotto comprato', negoziato: 'Parola data {Tf}', scoperta: 'Informazione scambiata', viaggio: 'Guida ingaggiata {Lf}', intrigo: 'Doppio gioco in corso', perdita: 'Protezione accettata', rito: 'Rito concesso a condizioni', svolta: 'Favore da restituire' },
    C: { scontro: 'Il nemico non è chi sembrava', fuga: 'Qualcuno li ha lasciati passare', negoziato: 'Un terzo ascoltava', scoperta: '{Fc}', viaggio: 'Una strada che non è sulle mappe', intrigo: 'Messaggio intercettato', perdita: 'Manca qualcosa che non poteva sparire', rito: 'Qualcosa ha risposto', svolta: 'Presagio {Lf}' } };

  // ---------- (2) agganci dalla mappa ----------
  function agganciMappa(ctx) {
    const out = [], a = ctx.luogo.map, M = ctx.M, L = ctx.luogo;
    const K = Mappa.kmTesto;
    if (!M) return out;
    if (a) {
      for (const g of a.guerre) if (g.nemico) { const n = Mappa.forme(g.nemico.nome), et = 'Guerra: ' + g.c.nome;
        out.push({ k: 'guerra', id: g.c.id, per: 'A', et, x: `La guerra ${n.con}, aperta nell'anno ${g.c.anno}, non è finita: ${L.loc} basta poco per riaccendere le armi.` });
        out.push({ k: 'guerra', id: g.c.id, per: 'B', et, x: `La guerra ${n.con} (dall'anno ${g.c.anno}) ha lasciato prigionieri, debiti e conti in sospeso: ${L.loc} tutti cercano qualcuno con cui trattare.` });
        out.push({ k: 'guerra', id: g.c.id, per: 'C', et, x: `Della guerra ${n.con} si racconta una versione sola; ${L.loc} qualcuno ne conosce un'altra.` }); }
      const st = a.luogo.stato;
      if (st === 'damaged') out.push({ k: 'stato', id: 'stato', per: 'ABC', et: L.nome + ': segni dell\'assedio', x: `${maiuscola(L.il)} porta ancora i segni dell'assedio: mura riparate in fretta, case vuote.` });
      if (st === 'reconquered') out.push({ k: 'stato', id: 'stato', per: 'BCA', et: L.nome + ': ha cambiato padrone', x: `${maiuscola(L.il)} ha cambiato padrone da poco: i vecchi signori hanno ancora occhi e orecchie tra le mura.` });
      if (st === 'destroyed') out.push({ k: 'stato', id: 'stato', per: 'CAB', et: L.nome + ': rovina' + (a.luogo.cronaca.length ? ' (' + a.luogo.cronaca[a.luogo.cronaca.length - 1] + ')' : ''), x: `Di ${L.nome} restano pietre e fumo vecchio${a.luogo.cronaca.length ? ' (' + minuscola(a.luogo.cronaca[a.luogo.cronaca.length - 1]) + ')' : ''}: chi è rimasto ha un motivo per non andarsene.` });
      for (const s of a.strade) { if (s.stato !== 'attiva') { out.push({ k: 'strada', id: 'st' + s.verso.id, per: 'A', et: 'Strada interrotta verso ' + s.verso.nome, x: `La strada per ${s.verso.nome} è interrotta: chi vuole passare deve aprirsela o trovarne un'altra.` });
          out.push({ k: 'strada', id: 'st' + s.verso.id, per: 'B', et: 'Strada interrotta verso ' + s.verso.nome, x: `La strada per ${s.verso.nome} è interrotta: chi controlla il passaggio alternativo può chiedere qualunque prezzo.` }); }
        else if (s.ponti) out.push({ k: 'strada', id: 'st' + s.verso.id, per: 'B', et: 'Strada per ' + s.verso.nome, x: `La strada per ${s.verso.nome} passa su ${s.ponti === 1 ? 'un ponte' : s.ponti + ' ponti'}: basta sorvegliare quel punto per sapere chi entra e chi esce.` });
        else if (s.trafori) out.push({ k: 'strada', id: 'st' + s.verso.id, per: 'B', et: 'Strada per ' + s.verso.nome, x: `La strada per ${s.verso.nome} passa ${s.trafori === 1 ? 'in un traforo' : 'in ' + s.trafori + ' trafori'} sotto la montagna: chi tiene l'imbocco decide chi passa.` }); }
      if (a.regno) out.push({ k: 'regno', id: 'rg' + a.regno.id, per: 'B', et: a.regno.nome, x: `${maiuscola(L.il)} risponde ${Mappa.forme(a.regno.nome).a}: qui la legge è la sua, e ogni accordo passa da lì.` });
      for (const v of a.rovine) { const f = Mappa.luogoForme(v.l), cr = v.l.cronaca.length ? minuscola(v.l.cronaca[v.l.cronaca.length - 1]) : v.l.descr;
        out.push({ k: 'rovina', id: v.l.id, per: 'C', et: 'Rovine di ' + v.l.nome, x: `A ${K(v.km)} verso ${v.dir} ci sono ${f.il} (${cr}): chi ci è stato di recente non lo racconta volentieri.` });
        out.push({ k: 'rovina', id: v.l.id, per: 'A', et: 'Rovine di ' + v.l.nome, x: `${maiuscola(f.il)}, a ${K(v.km)} verso ${v.dir}, sono l'unico riparo che nessuno sorveglia.` }); }
      if (a.fiume) { out.push({ k: 'fiume', id: a.fiume.id, per: 'B', et: a.fiume.nome, x: `Il fiume passa da qui e ${a.fiume.mare ? 'sfocia in mare' : 'finisce in un lago'}: è la via più rapida per muovere persone e notizie.` });
        out.push({ k: 'fiume', id: a.fiume.id, per: 'C', et: a.fiume.nome, x: "Da qualche giorno l'acqua del fiume porta a valle cose che non dovrebbero esserci." });
        out.push({ k: 'fiume', id: a.fiume.id, per: 'A', et: a.fiume.nome, x: "Il fiume taglia la strada: chi ha fretta lo passa dove capita, non dove è sicuro." }); }
      for (const r of a.risorse.slice(0, 1)) out.push({ k: 'risorsa', id: r.r.id, per: 'B', et: (r.r.tipo === 'miniera' ? 'Miniera' : 'Campi') + ' a ' + K(r.km), x: r.r.tipo === 'miniera' ? `La miniera a ${K(r.km)} verso ${r.dir} (${r.r.nota}) fa gola a più di un padrone.` : `I campi a ${K(r.km)} verso ${r.dir} sfamano la regione: chi li controlla detta le condizioni.` });
      for (const v of a.vicini.slice(0, 2)) { const f = Mappa.luogoForme(v.l);
        out.push({ k: 'vicino', id: v.l.id, per: 'AB', et: v.l.nome + ' a ' + K(v.km), x: `${maiuscola(f.il)} è a ${K(v.km)} verso ${v.dir}, ${Mappa.giorniTesto(v.km)}: è da lì che può arrivare un aiuto, o un inseguitore.` }); }
      for (const h of a.storia.slice(-2)) out.push({ k: 'storia', id: 'h' + h.anno + h.testo.length, per: 'C', et: 'Cronaca, anno ' + h.anno, x: `Le cronache dell'anno ${h.anno} dicono: «${h.testo.replace(/\.$/, '')}». Qualcuno, qui, c'era.` });
    } else {
      // Scena fuori dalla mappa (o luogo libero): agganci generali presi dal mondo.
      for (const c of M.conflitti) { out.push({ k: 'guerra', id: c.id, per: 'AB', et: 'Guerra: ' + c.nome, x: `Sul mondo pesa la ${minuscola(c.nome)}, cominciata nell'anno ${c.anno}: le sue conseguenze arrivano fin qui.` }); }
      const rov = M.luoghi.filter(l => l.tipo === 'ruin');
      for (const l of rov.slice(0, 6)) out.push({ k: 'rovina', id: l.id, per: 'C', et: 'Rovine di ' + l.nome, x: `Si parla ${Mappa.luogoForme(l).di}${l.terra ? ', nel continente di ' + l.terra : ''} (${l.descr}): una voce che torna troppo spesso per essere un caso.` });
      for (const r of M.regni.slice(0, 4)) out.push({ k: 'regno', id: 'rg' + r.id, per: 'B', et: r.nome, x: `Gli emissari ${Mappa.forme(r.nome).di} hanno orecchie anche da queste parti.` });
    }
    return out;
  }
  function segretiMappa(ctx) {
    const a = ctx.luogo.map, out = [];
    if (!ctx.master || !ctx.M) return out;
    const K = Mappa.kmTesto;
    if (a) for (const v of a.caverne) { const f = Mappa.luogoForme(v.l); out.push({ id: v.l.id, et: v.l.nome, x: `A ${K(v.km)} verso ${v.dir} c'è ${f.il} (${v.l.descr}). I giocatori non lo sanno.` }); }
    else for (const l of ctx.M.luoghi.filter(l => l.nascosto).slice(0, 3)) out.push({ id: l.id, et: l.nome, x: `Luogo segreto disponibile: ${Mappa.luogoForme(l).il}${l.terra ? ', ' + l.terra : ''} (${l.descr}).` });
    return out;
  }

  // ---------- (1) agganci dalla Lore ----------
  function agganciLore(ctx) {
    const out = [], S = ctx;
    const som = c => primaFrase(c.sommario || c.testo);
    for (const p of S.pg) {
      if (p.obiettivo) out.push({ id: p.id + 'o', per: 'A', et: p.nome + ': obiettivo', x: `${p.nome} ha un motivo preciso per esporsi: ${minuscola(primaFrase(p.obiettivo))}.` });
      if (p.voce) out.push({ id: p.id + 'v', per: 'B', et: p.nome + ': voce', x: `A parlare è ${p.nome}, a modo suo: ${minuscola(primaFrase(p.voce))}.` });
      if (p.ruolo) out.push({ id: p.id + 'r', per: 'AB', et: p.nome + ': ruolo', x: `${p.nome} fa quello che sa fare (${minuscola(primaFrase(p.ruolo, 90))}), e stavolta conta.` });
    }
    if (S.ant && S.ant.card && som(S.ant.card)) out.push({ id: S.ant.card.id, per: 'A', et: S.ant.card.nome, x: `Di fronte c'è ${S.ant.forme.il}: ${minuscola(som(S.ant.card))}.` });
    if (S.ter && S.ter.card && som(S.ter.card)) out.push({ id: S.ter.card.id, per: 'B', et: S.ter.card.nome, x: `${maiuscola(S.ter.forme.il)} ha interesse a come va a finire: ${minuscola(som(S.ter.card))}.` });
    for (const c of S.citate) if (som(c) && c.tipo !== 'segreto' && !c.soloMaster && (!S.ant || c !== S.ant.card) && (!S.ter || c !== S.ter.card)) out.push({ id: c.id, per: 'ABC', et: c.nome, x: `Entra in gioco ${Mappa.forme(c.nome).il}: ${minuscola(som(c))}.` });
    for (const c of S.collegate) if (som(c) && c.tipo !== 'segreto' && !c.soloMaster && !S.pg.includes(c) && (!S.ant || c !== S.ant.card) && (!S.ter || c !== S.ter.card) && !S.citate.includes(c)) out.push({ id: c.id, per: 'BAC', et: c.nome, x: `C'è un legame da tenere presente, ${Mappa.forme(c.nome).il}: ${minuscola(som(c))}.` });
    if (S.luogo.card && som(S.luogo.card)) out.push({ id: S.luogo.card.id, per: 'CAB', et: S.luogo.card.nome, x: `Il luogo pesa sulla scena: ${minuscola(som(S.luogo.card))}.` });
    const rz = S.luogo.map ? S.razzeLore.find(c => norm(c.nome).startsWith(norm(S.luogo.map.luogo.razza).slice(0, 4))) : null;
    if (rz && som(rz)) out.push({ id: rz.id, per: 'BC', et: rz.nome, x: `Qui valgono gli usi di chi abita il luogo (${rz.nome}): ${minuscola(som(rz))}.` });
    for (const c of S.regole) if (som(c)) out.push({ id: c.id, per: c.tipo === 'regola' ? 'CB' : 'BC', et: c.nome, x: `Vale una legge di questo mondo, «${c.nome}»: ${minuscola(som(c))}.` });
    for (const f of S.fazioni) if (som(f) && (!S.ant || f !== S.ant.card) && (!S.ter || f !== S.ter.card) && !out.some(o => o.id === f.id)) out.push({ id: f.id, per: 'BA', et: f.nome, x: `Sullo sfondo si muove ${Mappa.forme(f.nome).il}: ${minuscola(som(f))}.` });
    return out;
  }
  function segretiLore(ctx) {
    const out = []; if (!ctx.master) return out;
    for (const p of ctx.pg) if (p.segreto) out.push({ id: p.id + 's', et: 'Segreto di ' + p.nome, x: `Segreto di ${p.nome}: ${minuscola(primaFrase(p.segreto, 220))}. Questa strada può farlo venire fuori.` });
    for (const c of [ctx.ant && ctx.ant.card, ctx.ter && ctx.ter.card, ctx.luogo.card, ...ctx.citate].filter(Boolean)) if (c.segreto) out.push({ id: c.id + 's', et: 'Segreto: ' + c.nome, x: `Segreto su ${c.nome}: ${minuscola(primaFrase(c.segreto, 220))}.` });
    const pri = ctx.segreti.filter(c => ctx.citate.includes(c) || ctx.collegate.includes(c)), altri = ctx.segreti.filter(c => !pri.includes(c));
    for (const c of [...pri, ...altri]) { const t = primaFrase(c.segreto || c.sommario || c.testo, 220); if (t) out.push({ id: c.id, et: c.nome, x: `Segreto in gioco, «${c.nome}»: ${minuscola(t)}.` }); }
    return out;
  }

  // Sceglie il primo candidato adatto alla strada, non ancora usato dalle altre, ruotando con la variante.
  function scegli(lista, lettera, usati, giro) {
    const pos = c => { const i = (c.per || 'ABC').indexOf(lettera); return i < 0 ? 9 : i; };
    const ok = lista.filter(c => pos(c) < 9 && !usati.has(c.id)).sort((x, y) => pos(x) - pos(y));
    const prime = ok.filter(c => pos(c) === (ok[0] ? pos(ok[0]) : 0));
    const pick = prime.length ? prime[giro % prime.length] : (lista.filter(c => !usati.has(c.id))[giro % Math.max(1, lista.filter(c => !usati.has(c.id)).length)] || null);
    if (pick) usati.add(pick.id);
    return pick || null;
  }

  // ---------- generazione ----------
  function generaRamo(ctx, lettera, variante, usati) {
    usati = usati || { mappa: new Set(), lore: new Set(), flag: new Set(), seg: new Set() };
    const r = rng(hash(ctx.scena.id + '|' + lettera + '|' + variante)), idx = 'ABC'.indexOf(lettera), L = ctx.luogo;
    const nomi = ctx.pg.map(p => p.nome), plur = nomi.length > 1;
    const S = nomi.length ? elenco(nomi) : 'il gruppo';
    const antF = ctx.ant ? ctx.ant.forme : { nome: '', il: 'gli avversari', di: 'degli avversari', a: 'agli avversari', con: 'con gli avversari' };
    const d = { S, Sdi: nomi.length ? 'di ' + S : 'del gruppo', Sa: nomi.length ? 'a ' + S : 'al gruppo', L: L.loc, Lil: L.il, ANT: antF.il, ANTdi: antF.di, ANTa: antF.a, ANTcon: antF.con };

    const pezzi = [], agg = { lore: [], mappa: [], flag: [], input: [] };
    // Apertura: tono + dettaglio del luogo (dalla mappa quando c'e')
    const ap = APERTURE[ctx.tono] || APERTURE.teso;
    const Lx = L.nome ? maiuscola(L.loc) + (L.descr && idx === variante % 3 ? ', ' + L.descr + ',' : '') : 'Qui';
    pezzi.push(riempi(ap[(idx + variante) % ap.length], { Lx }, plur));
    const bio = L.map && L.map.luogo.bioma && BIOMA_FRASE[L.map.luogo.bioma];
    if (bio && idx === (variante + 1) % 3) { pezzi.push(bio); agg.mappa.push('Territorio: ' + L.map.luogo.bioma); }
    if (L.map && L.descr && idx === variante % 3) agg.mappa.push(L.nome + ': ' + L.descr);

    // Mossa secondo l'archetipo letto nel testo
    const mosse = MOSSE[lettera][ctx.arche.id] || MOSSE[lettera].svolta;
    const m = mosse[(variante + (r() < 0.5 ? 0 : 0)) % mosse.length];
    pezzi.push(riempi(m[1], d, plur));
    agg.input.push(ctx.arche.nome);
    if (ctx.fulcroForme) { pezzi.push(riempi(FULCRO[lettera], { F: ctx.fulcroForme.il }, plur)); agg.input.push('cita ' + ctx.fulcroForme.nome); (ctx.fulcroMappa ? agg.mappa : agg.lore).push(ctx.fulcroForme.nome); }
    if (ctx.ant && /\{ANT/.test(m[1])) (ctx.antFonte === 'mappa' ? agg.mappa : agg.lore).push(ctx.ant.forme.nome);

    // (2) mappa
    const am = scegli(agganciMappa(ctx), lettera, usati.mappa, variante); if (am) { pezzi.push(am.x); agg.mappa.push(am.et); }
    // (1) lore
    const al = scegli(agganciLore(ctx), lettera, usati.lore, variante); if (al) { pezzi.push(al.x); agg.lore.push(al.et); }
    // (3) flag
    let pagato = null;
    const prendiFlag = lista => { if (!lista.length) return null; const liberi = lista.filter(f => !usati.flag.has(f.t)), da = liberi.length ? liberi : lista; const f = da[(idx + variante) % da.length]; usati.flag.add(f.t); return f; };
    const fp = prendiFlag(ctx.flag.filter(f => !f.m)), fs = prendiFlag(ctx.flag.filter(f => f.m));
    if (fp) { const rc = RICHIAMO[lettera]; pezzi.push(riempi(rc[variante % rc.length], { flag: fp.t }, plur)); agg.flag.push(fp.t); if (lettera === 'A') pagato = fp.t; }
    pezzi.push(m[2]);

    // Livello Master
    const mast = [];
    const sl = scegli(segretiLore(ctx).map(x => ({ ...x, per: 'CBA' })), lettera, usati.seg, variante);
    const sm = lettera === 'C' || !sl ? scegli(segretiMappa(ctx).map(x => ({ ...x, per: 'CAB' })), lettera, usati.seg, variante) : null;
    if (fs) { mast.push(lettera === 'C' ? `Flag segreto in gioco, «${fs.t}»: questa strada è l'occasione per farne trapelare un pezzo` : `Flag segreto in gioco, «${fs.t}»: i giocatori non lo sanno, ma pesa su come reagisce il mondo`); agg.flag.push(fs.t + ' (master)'); }
    if (lettera === 'C') { if (sm) { mast.push(sm.x + ' È il posto giusto per ciò che questa strada nasconde.'); agg.mappa.push('Segreto: ' + sm.et); } if (sl) { mast.push(sl.x); agg.lore.push(sl.et); } }
    else { if (sl) { mast.push(sl.x); agg.lore.push(sl.et); } else if (sm) { mast.push(sm.x); agg.mappa.push('Segreto: ' + sm.et); } }
    const dq = DIETRO[lettera]; mast.push(dq[variante % dq.length]);

    // Conseguenze: flag proposti
    const Lf = L.nome ? L.loc : '', nomeAnt = ctx.ant ? ctx.ant.forme.con : '', nomeTer = ctx.ter ? ctx.ter.forme.con : '';
    const set = [];
    const pulisci = s => s.replace(/\s+/g, ' ').replace(/[:\s]+$/, '').trim();
    if (lettera === 'A') set.push({ t: pulisci('Ostilità aperta ' + (nomeAnt || Lf)), m: false });
    if (lettera === 'B') set.push({ t: pulisci('Accordo fragile ' + (nomeTer || nomeAnt || Lf)), m: false });
    if (lettera === 'C') { if (sm) set.push({ t: 'Indizio verso ' + sm.et, m: true }); else if (sl) set.push({ t: 'Vicino alla verità: ' + sl.et, m: true }); else set.push({ t: pulisci('Domanda aperta ' + Lf), m: false }); }
    const f2 = riempi(FLAG2[lettera][ctx.arche.id] || FLAG2[lettera].svolta, { Lf, Fa: ctx.fulcroForme ? 'Preso con la forza: ' + ctx.fulcroForme.nome : 'Bottino preso con la forza ' + Lf, Fc: ctx.fulcroForme ? 'Segno riconosciuto: ' + ctx.fulcroForme.nome : 'Segno riconosciuto ' + Lf, Af: nomeAnt || 'con gli avversari', Tf: ctx.ter ? ctx.ter.forme.a : (nomeAnt ? ctx.ant.forme.a : '') }, plur);
    if (pulisci(f2) && !set.some(x => chiaveFlag(x.t) === chiaveFlag(f2))) set.push({ t: pulisci(f2), m: false });

    const dopoPunto = s => s.replace(/([.!?]) ([a-zàèéìòù])/g, (_, p, c) => p + ' ' + c.toUpperCase());
    return { titolo: m[0], testo: dopoPunto(pezzi.map(frase).join(' ')), master: dopoPunto(mast.map(frase).join(' ')), set, clear: pagato ? [pagato] : [], agganci: agg, fonte: 'locale' };
  }

  function genera(progetto, scena, variante = 0, master = true) {
    const ctx = contesto(progetto, scena, master), usati = { mappa: new Set(), lore: new Set(), flag: new Set(), seg: new Set() };
    return { A: generaRamo(ctx, 'A', variante, usati), B: generaRamo(ctx, 'B', variante, usati), C: generaRamo(ctx, 'C', variante, usati) };
  }
  function rigeneraUno(progetto, scena, lettera, variante, master = true) {
    const ctx = contesto(progetto, scena, master), usati = { mappa: new Set(), lore: new Set(), flag: new Set(), seg: new Set() };
    return generaRamo(ctx, lettera, variante, usati);
  }

  // Quali pilastri sono disponibili per questa scena (serve all'interfaccia per dire cosa manca).
  function pilastri(progetto, scena) {
    const c = contesto(progetto, scena, true);
    return { lore: (progetto.lore || []).length > 0, mappa: !!progetto.mappa, mappaLuogo: !!c.luogo.map, flag: c.flag.length > 0, input: !!(scena.momento || '').trim(), arche: c.arche };
  }

  // Contesto in testo semplice per l'AI facoltativa: gli stessi quattro pilastri, niente di piu'.
  function contestoAI(progetto, scena) {
    const c = contesto(progetto, scena, true), M = c.M, r = [];
    const card = x => `- [${x.tipo}] ${x.nome}: ${[x.sommario, x.testo].filter(Boolean).join(' ').slice(0, 500)}` + (x.voce ? ` | Voce: ${x.voce}` : '') + (x.ruolo ? ` | Ruolo: ${x.ruolo}` : '') + (x.obiettivo ? ` | Obiettivo: ${x.obiettivo}` : '') + (x.segreto ? ` | SEGRETO (solo master): ${x.segreto}` : '') + (x.soloMaster || x.tipo === 'segreto' ? ' | SOLO MASTER' : '');
    r.push('PROGETTO: ' + (progetto.titolo || 'Senza titolo'));
    r.push('\n## 1. LORE GLOBALE'); const rile = new Set([...c.pg, ...c.citate, ...c.collegate, c.luogo.card, c.ant && c.ant.card, c.ter && c.ter.card].filter(Boolean));
    const resto = c.lore.filter(x => !rile.has(x)); r.push('Schede direttamente in scena:'); r.push([...rile].map(card).join('\n') || '(nessuna)'); r.push('Altre schede del mondo:'); r.push(resto.slice(0, 40).map(card).join('\n') || '(nessuna)');
    r.push('\n## 2. DATI DELLA MAPPA');
    if (!M) r.push('(nessuna mappa importata)');
    else { r.push(`Mondo dal seme ${M.fonte.seme}. Regni: ${M.regni.map(x => x.nome + ' (' + x.profilo + ')').join('; ')}.`); r.push('Guerre: ' + (M.conflitti.map(x => x.nome + ' dall\'anno ' + x.anno).join('; ') || 'nessuna') + '.');
      if (c.mapId) { const s = Mappa.scheda(M, c.mapId, true); if (s) { r.push('LUOGO DELLA SCENA: ' + s.titolo + (s.segreto ? ' (LUOGO SEGRETO, solo master)' : '')); for (const [k, v] of s.righe) r.push(`- ${k}: ${v}` + (k === 'Segreto' ? ' (SOLO MASTER)' : '')); } }
      else r.push('La scena non è agganciata a un luogo della mappa. Luoghi noti: ' + M.luoghi.filter(l => !l.nascosto).slice(0, 25).map(l => l.nome + ' (' + Mappa.TIPO_IT[l.tipo] + ')').join(', ') + '. Luoghi segreti (solo master): ' + (M.luoghi.filter(l => l.nascosto).map(l => l.nome + ': ' + l.descr).join('; ') || 'nessuno') + '.');
      r.push('Storia recente: ' + M.storia.slice(-6).map(h => h.anno + ': ' + h.testo).join(' | ')); }
    r.push('\n## 3. FLAG ATTIVI (conseguenze delle scene precedenti)'); r.push(c.flag.map(f => '- ' + f.t + (f.m ? ' (SOLO MASTER)' : '')).join('\n') || '(nessuno)');
    r.push('\n## 4. SCENA'); r.push('Cosa sta succedendo in questo momento: ' + (scena.momento || '(non indicato)')); r.push('Personaggi in scena: ' + (c.pg.map(p => p.nome).join(', ') || '(il gruppo)'));
    r.push('Luogo: ' + (c.luogo.nome || '(non indicato)')); r.push('Tono: ' + ((TONI.find(t => t.id === c.tono) || {}).nome || c.tono));
    return r.join('\n');
  }

  const api = { TONI, APPROCCI, genera, rigeneraUno, contesto, contestoAI, flagAttivi, chiaveFlag, archetipo, pilastri, primaFrase };
  root.Lab = root.Lab || {}; root.Lab.Motore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
