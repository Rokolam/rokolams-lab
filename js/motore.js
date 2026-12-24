// Rokolam's Lab: motore narrativo locale.
// Nessuna AI: regole e modelli di frase che incrociano 4 pilastri
//   (1) Lore globale  (2) dati della mappa  (3) flag attivi  (4) testo dell'utente e tono.
// Prima di scrivere legge la scena: che cosa sta succedendo davvero (intento), se c'e' un conflitto in corso (livello),
// chi parla con chi, eta', passato e presente dei personaggi, epoca. Il passato e' memoria, non innesco:
// senza minacce o violenza nel testo non propone mai uno scontro.
// Produce tre strade che cambiano postura, rischio e conseguenze, piu' un blocco di dialoghi.
// E' deterministico: stessa scena e stessa variante danno lo stesso testo; «Rigenera» cambia la variante.
(function (root) {
  'use strict';
  const Mappa = root.Lab && root.Lab.Mappa ? root.Lab.Mappa : (typeof require !== 'undefined' ? require('./mappa.js') : null);

  const Morti = root.Lab && root.Lab.Morti ? root.Lab.Morti : (typeof require !== 'undefined' ? require('./morti.js') : null);
  const Indizi = root.Lab && root.Lab.Indizi ? root.Lab.Indizi : (typeof require !== 'undefined' ? require('./indizi.js') : null);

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
  function riempi(tpl, d, plur, gplur) {
    return tpl.replace(/\[([^\]|]*)\|([^\]]*)\]/g, (_, s, p) => plur ? p : s).replace(/<([^<>|]*)\|([^<>]*)>/g, (_, s, p) => gplur ? p : s).replace(/\{(\w+)\}/g, (_, k) => d[k] != null ? d[k] : '');
  }

  // ---------- (4) lettura del testo dell'utente ----------
  // Il testo viene diviso in frasi brevi. Quelle al passato (ex, un tempo, anni fa...) sono memoria e non contano come azione di adesso.
  const clausole = t => norm(t).split(/[.;:!?()«»"]|,|\s+(?:ma|pero|mentre|poi|quindi|che|dove|quando)\s+/).map(x => x.trim()).filter(Boolean);
  const RE_PASSATO = /\b(ex|un tempo|una volta|anni fa|secoli fa|in passato|tempo fa|da giovane|all'epoca|reduce|reduci|veteran\w+|sopravviss\w+|ricord\w+|memoria|aveva|avevano|era stat\w+|erano stat\w+|furono|ha smesso|hanno smesso|smise|non e piu|non sono piu|mai piu|dopo la guerra|dopo le guerre|finita la guerra)\b/;
  const RE_DISARMO = /\b(disarmat\w+|depon\w+ le armi|pos(?:a|ano) le armi|in pace|pacific\w+|a mani vuote)\b/;
  const negata = (c, pos) => RE_DISARMO.test(c) || /\b(non|senza|nessun\w*|niente|mai|evit\w+|rinunci\w+|invece di|anziche|rifiut\w+ di)\s+(?:[\w']+\s+){0,4}$/.test(c.slice(0, pos) + ' ');
  // Violenza in atto, tensione a parole, semplice cautela: tre gradini diversi.
  const RE_VIOL = /\b(attacc(?:a|ano|are|ando|ati|ata|ato|ate)|aggredi\w*|assal(?:e|gono|ire|ta|tano|tare|iti|ito)|colpi(?:sce|scono|re|ti|to)|sguain\w+|sfoder\w+|spar(?:a|ano|are)|uccid\w+|ammazz\w+|combatt(?:e|ono|ere|endo|imento|imenti)|feri(?:sce|scono|re)|pugnal\w+|accerchi\w+|irromp\w+|agguat\w+|imboscat\w+|battagli\w+|scontr[oi]|riss[ae]|duell\w+|assalt\w+|assedi(?:a|ano|are|ati)|massacr\w+|strage|sotto tiro|apr\w+ il fuoco|si avvent\w+|si scagli\w+|caric(?:a|ano) (?:contro|le|la|il|i|gli))\b/;
  const RE_TENS = /\b(minacci\w+|ultimatum|insult\w+|accus\w+|litig\w+|url(?:a|ano)|grid(?:a|ano)|sfid\w+|intim\w+|provoc\w+|ostil\w+|armi in pugno|mano all\w+ (?:spada|arma|elsa|pistola|fondina)|punt(?:a|ano) (?:[\w']+ ){1,2}(?:contro|addosso)|respin\w+|cacci(?:a|ano) via|alz(?:a|ano) la voce|sequestr\w+|arrest\w+|pretend\w+|esig\w+)\b/;
  const RE_CAUT = /\b(diffid\w+|sospett\w+|guardingh\w+|controll\w+|perquis\w+|sorvegli\w+|interrog\w+|sbarr\w+|chi va la|posto di blocco|guardi[ae]|sentinell\w+|vedett\w+|estrane\w+|stranier\w+|sconosciut\w+|vogliono sapere|vuole sapere|riconosciut\w+)\b/;
  const RE_FLAG_OSTILE = /ostil|ricercat|nemic|sorveglian|taglia sulla|vendett|sangue versato|accusa|bandit|sospett/;
  // In ordine di precedenza a parita' di punti.
  const INTENTI = [
    ['scontro', 'Scontro', RE_VIOL],
    ['tensione', 'Tensione a parole', RE_TENS],
    ['fuga', 'Fuga o inseguimento', /fugg|\bfuga\b|scapp|insegu|braccat|evas|evad|cattur|ricercat|disert|clandestin|latitant|nascond/],
    ['soglia', 'Presentazione alla soglia', /\b(si present\w+|presentarsi|alle porte|alla porta|al cancello|ai cancelli|all'ingresso|sulla soglia|buss\w+|chied\w+ (?:di )?(?:entrare|asilo|ospitalita|riparo|udienza|permesso|il permesso|accesso|passare|il passaggio)|si annunci\w+|arriv\w+ (?:(?:a|al|alla|alle|allo|ai|agli|in|davanti|presso)\b(?! (?:falo|fuoco|fuochi|tavol\w+|bancone|fiume|riva|lago|bivio|incrocio|radura|cima|vetta|sorgente|pozzo|capezzale|letto|appuntament\w+|conclusion\w+|termine|fine|punto|momento|sera|notte|tramonto|tempo|destinazione)\b)|all'(?!(?:alba|incrocio|appuntamento|improvviso|ultimo|imbrunire|ora)\b))|entr\w+ (?:in |a |al |alla |allo |nel |nella |nello |nell'|all')(?:citta|paese|villaggio|borgo|accampamento|campo|forte|fortezza|castello|palazzo|avamposto|rifugio|insediamento|colonia|base|monastero|convento)|giung\w+|varc\w+|accolt\w+|accogli\w+|posto di guardia|corpo di guardia|checkpoint|posto di blocco|dogana|lasciapassare|salvacondotto|vien\w+ riconosciut\w+|vogliono sapere|vuole sapere|chi sei|chi siete)/],
    ['negoziato', 'Trattativa', /\b(tratt(?:a|ano|are|ativa|ative)|accord\w+|alleanz\w+|consigli\w+|udienza|ambasci\w+|patt[oi]|mercant\w+|prezzo|convinc\w+|parlament\w+|propost\w+|propon\w+|offr\w+|riscatt\w+|scambi\w+|condizion\w+|compr\w+|vend(?:e|ono|ere|ita))\b/],
    ['indagine', 'Indagine', /\b(indag\w+|esamin\w+|ispezion\w+|interrog\w+|tracc\w+|indizi\w*|testimon\w+|chi e stato|frug\w+|perquis\w+|alibi|movente|sopralluog\w+|verific\w+)\b/],
    ['scoperta', 'Scoperta', /scopr|trov|mister|enigm|simbol|\bmapp|stran[oai]|antic|rovin|grott|cavern|sigill|reliqu|segret|tesor|iscrizion|tomb|artefatt/],
    ['intrigo', 'Intrigo', /tradi|\bspi[ae]|complott|corte|ricatt|menzogn|furto|rub|velen|assassin|lettera|sabot|inganno|doppio gioco|contrabband|corrott|falsific/],
    ['perdita', 'Perdita', /ferit[oaie]\b|perd[eou]|perso|lutto|distrutt|bruci|cadut|sconfitt|scompar|rapit|incendi|crolla/],
    ['rito', 'Rito o soprannaturale', /\brit[oi]|ritual|magi[ac]|incant|maledi|\bdio\b|\bdei\b|dea\b|spirit|profezi|sogn|vision|sacerdot|tempio|evoc|ombra|presagi/],
    ['riposo', 'Riposo o accampamento', /\b(ripos\w+|si accamp\w+|accampat\w+|bivacc\w+|(?:attorno|intorno|accanto|davanti) al fuoco|falo|dorm\w+|vegli\w+|cen(?:a|ano)|mangi\w+|si cur\w+|cur(?:a|ano) le ferite|medic\w+ le ferite|ripar\w+|sost(?:a|ano|e)|per la notte|montano le tende|ricostrui\w+|lavor\w+|aiut\w+ a)\b/],
    ['viaggio', 'Viaggio', /viagg|attravers|sentier|\bpont|montagn|\bmare\b|\bnav[ei]|carovan|cammin|part[oe]n|partir|valic|guado|tempesta|deserto|forest|in marcia|\brotta\b/],
    ['dialogo', 'Dialogo', /\b(parl\w+|convers\w+|chiacchier\w+|raccont\w+|confid\w+|ascolt\w+|salut\w+|incontr\w+|discut\w+|domand\w+|rispond\w+|spieg\w+|confess\w+|chied\w+|dic(?:e|ono) (?:a|al|alla|ai|che))\b/]];
  const INTENTO_NOME = Object.fromEntries(INTENTI.map(x => [x[0], x[1]])); INTENTO_NOME.svolta = 'Punto di svolta';
  const LIVELLI = ['nessun conflitto in corso', 'cautela, nessuno scontro', 'tensione a parole', 'scontro in corso'];

  // Una morte in scena: chi è morto lo dice js/morti.js, leggendo tutto il testo. Qui si aggiunge a chi va ancora detto (dire = «a Sesto», «alla madre»).
  const PARENTI = 'madre|padre|figli[oa]|fratello|sorella|marito|moglie|compagn[oa]|amic[oa]|maestr[oa]|bambin[oa]|ragazz[oa]|nonn[oa]|zi[oa]|spos[oa]|vedov[oa]|famiglia|genitori|capitan[oa]|re|regina';
  function lutto(testo, mo) {
    if (!mo.evento) return null; const tx = String(testo || '').normalize('NFC'), o = { di: mo.di, dire: '', fase: mo.fase, uccisore: mo.uccisore, nomi: mo.morti.filter(x => x.ora).map(x => x.nome) };
    if (!o.fase && /\b(spirat\w+|spir[ao]|spent[oa]|nel sonno|decedut\w+|tra le braccia|malatt\w+|febbr\w+|capezzale|letto)\b/.test(norm(tx)) && !/\b(corp[oi]|cadaver[ei]|salm[ae])\b/.test(norm(tx))) o.fase = 'quieta';
    if (o.fase === 'addio') return o;
    // «nessuno sa chi lo dirà a Sesto», «bisogna avvisare la madre». Se qualcuno glielo sta già dicendo («Pio lo dice a Sesto»), non è più una notizia da portare.
    const q = /(?<!\p{L})(?:dic(?:e|ono)|annuncia(?:no)?|racconta(?:no)?|comunica(?:no)?|avvisa(?:no)?|avvert(?:e|ono)|informa(?:no)?)(?!\p{L})/u.test(tx) ? null : tx.match(new RegExp("(?<!\\p{L})(?:dir|dic|dett|avvis|avvert|inform|notizi|raccont|annunci|comunic)\\p{L}*\\s+(?:\\p{Ll}+\\s+){0,2}?((?:a|ad)\\s+(?:su[oa]\\s+)?(?:\\p{Lu}\\p{L}+|(?:" + PARENTI + ")(?!\\p{L}))|(?:al|alla|allo|ai|agli|alle)\\s+(?:su[oa]\\s+)?(?:" + PARENTI + ")(?!\\p{L}))", 'u')), q2 = q ? null : tx.match(/(?<!\p{L})(?:avvis|avvert|inform)(?:are|ire|er[aà]|ir[aà])\s+(\p{Lu}\p{L}+)/u);
    o.dire = q ? q[1].replace(/\s+/g, ' ') : q2 ? 'a ' + q2[1] : ''; const u = norm(o.dire.split(' ').pop()); if (o.dire && (mo.morti.some(x => norm(x.nome.split(/\s+/)[0]) === u) || norm(o.di).split(/ |'/).pop() === u)) o.dire = '';
    return o;
  }
  // Letture che una morte in scena supera: il corpo ritrovato conta più del modo in cui lo si è trovato. Uno scontro, un'accusa, una fuga o un'indagine restano tali.
  const CEDONO = /^(scoperta|dialogo|viaggio|riposo|soglia|svolta|rito|negoziato)$/;

  function leggi(testo, persone) {
    const mo = Morti.leggi(testo, persone), cl = clausole(mo.pulito), vivi = cl.filter(c => !RE_PASSATO.test(c));
    const conta = (re, guardia) => { let n = 0; const g = new RegExp(re.source, 'g'); for (const c of vivi) { let m; g.lastIndex = 0; while ((m = g.exec(c))) { if (!guardia || !negata(c, m.index)) n++; if (m.index === g.lastIndex) g.lastIndex++; } } return n; };
    // Chi urla davanti a un morto non sta litigando.
    const viol = conta(RE_VIOL, true), tens = mo.evento && !vivi.some(c => RE_TENS.test(c.replace(/\b(?:url|grid)(?:a|ano)\b(?! (?:contro|addosso|a|ad|al|alla)\b)/g, ' '))) ? 0 : conta(RE_TENS, true), caut = conta(RE_CAUT, false), punti = {};
    for (const [id, , re] of INTENTI) punti[id] = id === 'scontro' ? viol : id === 'tensione' ? tens : conta(re, false);
    let best = 'svolta', bn = 0; for (const [id] of INTENTI) if (punti[id] > bn) { bn = punti[id]; best = id; }
    const lu = lutto(testo, mo); if (lu) { punti.perdita++; if (CEDONO.test(best)) best = 'perdita'; }
    const memoria = cl.some(c => RE_PASSATO.test(c) && (RE_VIOL.test(c) || /guerr|soldat|arm[ai]\b|mercenari|assassin|milizi/.test(c)));
    return { id: best, nome: INTENTO_NOME[best], punti, lutto: lu, morti: mo.morti, ruoliMorti: mo.ruoli, livello: viol ? 3 : (tens || punti.fuga) ? 2 : caut ? 1 : 0, memoria,
      accolto: /\b(accolt\w+|accogli\w+|benvenut\w+|attes[oaie]|invitat\w+)\b/.test(vivi.join(' . ')), vivi };
  }
  // Compatibilita': l'intento della scena letto dal solo testo.
  function archetipo(testo) { const l = leggi(testo); return { id: l.id, nome: l.nome }; }
  function cita(testo, nome) { const n = norm(nome).trim().replace(/^(il|lo|la|i|gli|le)\s+|^l'/, ''); if (n.length < 3) return false; return new RegExp('(^|[^a-z0-9])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9])').test(norm(testo)); }

  const esc = x => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const senzaArt = n => String(n || '').trim().replace(/^(il|lo|la|i|gli|le)\s+|^l['’]\s*/i, '');
  // Toglie dal testo i nomi interi di schede e luoghi, dal più lungo al più corto: «Last Descent» è un luogo e «Guardia dei Bastioni» una fazione,
  // non due persone di nome Descent e Bastioni, e la parola «Guardia» dentro un nome non mette una guardia in scena.
  function senzaNomi(testo, nomi, con) {
    let o = String(testo || '');
    for (const n of [...new Set(nomi.map(senzaArt).filter(x => x.length >= 3))].sort((a, b) => b.length - a.length))
      o = o.replace(new RegExp('(^|[^\\p{L}\\p{N}])' + esc(n).replace(/\s+/g, '\\s+') + '(?=$|[^\\p{L}\\p{N}])', 'giu'), (m, p) => p + con);
    return o;
  }

  // Articolo e preposizioni di un nome comune (la guardia, l'accampamento, gli anziani).
  function conArt(nome, genere, plurale) {
    const v = /^[aeiouàèéìòù]/i.test(nome), sc = /^(s[^aeiou]|z|gn|ps|x)/i.test(nome);
    const art = plurale ? (genere === 'f' ? 'le' : v || sc ? 'gli' : 'i') : v ? "l'" : genere === 'f' ? 'la' : sc ? 'lo' : 'il';
    const P = { il: ['del', 'al', 'dal', 'nel'], lo: ['dello', 'allo', 'dallo', 'nello'], la: ['della', 'alla', 'dalla', 'nella'], "l'": ["dell'", "all'", "dall'", "nell'"], i: ['dei', 'ai', 'dai', 'nei'], gli: ['degli', 'agli', 'dagli', 'negli'], le: ['delle', 'alle', 'dalle', 'nelle'] }[art];
    const u = a => a.endsWith("'") ? a + nome : a + ' ' + nome;
    return { nome, il: u(art), di: u(P[0]), a: u(P[1]), da: u(P[2]), in: u(P[3]), con: 'con ' + u(art), plurale: !!plurale };
  }
  const proprio = nome => ({ nome, il: nome, di: 'di ' + nome, a: 'a ' + nome, da: 'da ' + nome, in: 'in ' + nome, con: 'con ' + nome, plurale: false });
  const fissa = (il, prep) => ({ nome: il, il, di: 'di ' + (prep || il), a: 'a ' + (prep || il), da: 'da ' + (prep || il), in: 'in ' + (prep || il), con: 'con ' + (prep || il), plurale: false });

  // L'articolo di un nome proprio si impara da come lo scrive l'autore: «al Last Descent», «nella Cripta».
  function formeDalTesto(nome, testo) {
    const n = senzaArt(nome), m = String(testo || '').match(new RegExp("(?:^|[^\\p{L}])(il|lo|la|i|gli|le|al|allo|alla|ai|agli|alle|del|dello|della|dei|degli|delle|nel|nello|nella|nei|negli|nelle|dal|dallo|dalla|dai|dagli|dalle|sul|sullo|sulla|sui|sugli|sulle|l['’]|all['’]|dell['’]|nell['’]|dall['’]|sull['’])\\s*" + esc(n).replace(/\s+/g, '\\s+') + '(?=$|[^\\p{L}\\p{N}])', 'iu'));
    if (!m) return null; const a = m[1].toLowerCase().replace('’', "'"), art = /'$/.test(a) ? "l'" : /gli$/.test(a) ? 'gli' : /lle$|^le$/.test(a) ? 'le' : /llo$|^lo$/.test(a) ? 'lo' : /lla$|^la$/.test(a) ? 'la' : /i$/.test(a) ? 'i' : 'il';
    return Object.assign(Mappa.forme((art === "l'" ? art : art + ' ') + n), { nome: n, aLuogo: /^(al|all|ai|agli)/.test(a) });
  }
  // Le forme del nome di una scheda: l'articolo che il nome porta già, poi quello che l'autore usa nei suoi testi, poi, per un gruppo («Profughi di Cenere»), quello che suggerisce la prima parola.
  let TESTI = '';
  function formeN(nome, gruppo) {
    const base = Mappa.forme(nome); if (base.il !== base.nome) return base;
    const dt = formeDalTesto(nome, TESTI); if (dt) return dt;
    const w = String(nome || '').trim().split(/\s+/);
    if (gruppo && w.length >= 3 && /^(di|del|dello|della|dei|degli|delle|d['’]\p{L}+)$/iu.test(w[1])) { const p = w[0], voc = /^[aeiouàèéìòù]/i.test(p), imp = /^(s[^aeiou]|z|gn|ps|x)/i.test(p);
      const art = /i$/.test(p) ? (voc || imp ? 'gli' : 'i') : /a$/.test(p) ? (voc ? "l'" : 'la') : /o$/.test(p) ? (voc ? "l'" : imp ? 'lo' : 'il') : '';
      if (art) return Object.assign(Mappa.forme((art === "l'" ? art : art + ' ') + nome), { nome }); }
    return base;
  }

  // Luoghi detti con un nome comune («alle porte dell'accampamento»): servono quando la scena non ha un luogo scelto.
  const LUOGHI_M = 'accampamento|campo|villaggio|porto|mercato|tempio|bosco|passo|ponte|forte|castello|palazzo|monastero|rifugio|avamposto|cantiere|ospedale|quartiere|presidio|borgo|santuario|deposito|mulino';
  const LUOGHI_F = 'locanda|taverna|foresta|valle|fortezza|città|torre|miniera|grotta|caverna|piazza|stazione|fattoria|chiesa|biblioteca|nave|corte|rocca|colonia|base|cittadella|carovana|tendopoli|officina';
  function luogoComune(nome) { const n = String(nome || '').trim(), p = n.split(/\s+/)[0].toLowerCase(), m = new RegExp('^(' + LUOGHI_M + ')$').test(p), f = new RegExp('^(' + LUOGHI_F + ')$').test(p);
    if (!m && !f) return null; return conArt(n[0].toLowerCase() + n.slice(1), f ? 'f' : 'm', false); }
  function luogoDalTesto(testo) { const m = String(testo || '').match(new RegExp("\\b(?:al|allo|alla|all'|alle porte del|alle porte dello|alle porte della|alle porte dell'|nel|nello|nella|nell'|del|dello|della|dell')\\s*(" + LUOGHI_M + '|' + LUOGHI_F + ')\\b', 'i')); return m ? luogoComune(m[1].toLowerCase()) : null; }

  // Ruoli nominati nel testo: chi c'e' davanti al protagonista. [modello, tipo, genere (null = dalla desinenza), plurale, etichetta di chi parla]
  const RUOLI = [
    [/\bguardie\b/, 'guardia', 'f', true, 'Una guardia'], [/\bguardia\b/, 'guardia', 'f'], [/\bsentinelle\b/, 'guardia', 'f', true, 'Una sentinella'], [/\bsentinella\b/, 'guardia', 'f'], [/\bvedetta\b/, 'guardia', 'f'],
    [/\bsoldati\b/, 'guardia', 'm', true, 'Un soldato'], [/\bsoldato\b/, 'guardia', 'm'], [/\bvigilante\b/, 'guardia', 'm'], [/\bdoganiere\b/, 'guardia', 'm'], [/\bmiliziano\b/, 'guardia', 'm'], [/\bpiantone\b/, 'guardia', 'm'],
    [/\bcomandante\b/, 'autorita', 'm'], [/\bcapitan[oa]\b/, 'autorita'], [/\bcapoclan\b/, 'autorita', 'm'], [/\bcapo\b/, 'autorita', 'm'], [/\bregina\b/, 'autorita', 'f'], [/\bre\b/, 'autorita', 'm'], [/\bprincipe\b/, 'autorita', 'm'], [/\bprincipessa\b/, 'autorita', 'f'],
    [/\bgovernator[ei]\b/, 'autorita', 'm'], [/\bsindac[oa]\b/, 'autorita'], [/\bufficiale\b/, 'autorita', 'm'], [/\banziani\b/, 'autorita', 'm', true, 'Un anziano'], [/\bconsiglio\b/, 'autorita', 'm'], [/\bresponsabile\b/, 'autorita', 'm'],
    [/\bmercante\b/, 'mercante', 'm'], [/\boste\b/, 'mercante', 'm'], [/\blocandier[ea]\b/, 'mercante'], [/\bbottegai[oa]\b/, 'mercante'], [/\bvenditor[ei]\b/, 'mercante', 'm'], [/\bcarovaniere\b/, 'mercante', 'm'], [/\bbarcaiolo\b/, 'mercante', 'm'], [/\btraghettatore\b/, 'mercante', 'm'],
    [/\bsacerdote\b/, 'religioso', 'm'], [/\bsacerdotessa\b/, 'religioso', 'f'], [/\bmonac[oa]\b/, 'religioso'], [/\bprete\b/, 'religioso', 'm'], [/\bsciaman[oa]\b/, 'religioso'], [/\bpriore\b/, 'religioso', 'm'], [/\bbadessa\b/, 'religioso', 'f'],
    [/\bmedico\b/, 'sapiente', 'm'], [/\bguaritor[ei]\b/, 'sapiente', 'm'], [/\bguaritrice\b/, 'sapiente', 'f'], [/\bcerusico\b/, 'sapiente', 'm'], [/\barchivista\b/, 'sapiente', 'm'], [/\bbibliotecari[oa]\b/, 'sapiente'], [/\bcartograf[oa]\b/, 'sapiente'], [/\bingegnere\b/, 'sapiente', 'm'], [/\bmaestr[oa]\b/, 'sapiente'],
    [/\bcontadin[oa]\b/, 'popolo'], [/\bpastore\b/, 'popolo', 'm'], [/\bpescatore\b/, 'popolo', 'm'], [/\babitanti\b/, 'popolo', 'm', true, 'Un abitante'], [/\bprofughi\b/, 'popolo', 'm', true, 'Un profugo'], [/\boperai\b/, 'popolo', 'm', true, 'Un operaio'], [/\bbambin[oa]\b/, 'popolo'],
    [/\bstranier[oa]\b/, 'sconosciuto'], [/\bviandante\b/, 'sconosciuto', 'm'], [/\bsconosciut[oa]\b/, 'sconosciuto'], [/\bforestier[oa]\b/, 'sconosciuto'], [/\bpellegrin[oa]\b/, 'sconosciuto']];
  function ruoloNelTesto(vivi, esclusi, morti) {
    for (const c of vivi) for (const [re, tipo, gen, plur, eti] of RUOLI) { const m = c.match(re); if (!m || (morti || []).includes(m[0]) || esclusi.some(e => e.includes(m[0]))) continue;
      const f = conArt(m[0], gen || (/a$/.test(m[0]) ? 'f' : 'm'), !!plur); return Object.assign(f, { tipo, eti: eti || maiuscola(f.il), card: null }); }
    return null;
  }

  // Profilo di un personaggio: eta', natura, cosa e' stato (passato) e cosa fa adesso (presente).
  const MESTIERI = [
    [/ricostru|costru|murator|carpent|capomastr|edil/, 'So rimettere in piedi muri, tetti e argini', 'muri, tetti e argini', 'ricostruire'],
    [/medic|cura\b|curar|guari|cerusic|inferm|erbor/, 'So curare ferite e febbri', 'ferite e febbri', 'curare chi ne ha bisogno'],
    [/fabbr|forgia|ferrai/, 'So lavorare il ferro: attrezzi, cardini, ruote', 'attrezzi, cardini e ruote', 'lavorare il ferro'],
    [/coltiv|contadin|agricol|semin|\borto/, 'So far rendere la terra', 'campi e orti', 'lavorare la terra'],
    [/cuoc|cucin|fornai/, 'So sfamare molta gente con poco', 'pentole e forni', 'cucinare'],
    [/insegn|maestr|scriv|scrib|archiv|letter|cartograf/, 'So leggere, scrivere e tenere i conti', 'carte e registri', 'insegnare e tenere i registri'],
    [/cacci|esplor|\bguida|scout|battitor/, 'So trovare strade, acqua e selvaggina', 'strade, acqua e selvaggina', 'fare da guida'],
    [/meccanic|ingegn|tecnic|elettr|ripar/, 'So riparare quello che gli altri danno per perso', 'macchine e attrezzi', 'riparare quello che è rotto']];
  // Razze e sottorazze: schede «razza» con campi facoltativi. Una sottorazza ha una razza madre; la natura dice dove quel popolo è a casa.
  const NATURE = [
    ['silvana', 'Silvana', /bosc|forest|selv|giungl|taiga|alber/, 'gente di bosco, che legge i sentieri e si fida poco delle mura', 'tra gli alberi'],
    ['montana', 'Montana', /mont|rocc|vett|altopian|crest|valic|alpe|\bpasso\b/, 'gente di montagna, ostinata e abituata al poco', 'in quota'],
    ['marittima', 'Marittima', /\bmar[ei]\b|\bcost[ae]\b|\bport[oi]\b|isol|spiagg|\bbai[ae]\b|ocean|approd|banchin/, 'gente di mare, abituata a trattare, partire e tornare', 'vicino al mare'],
    ['desertica', 'Desertica', /desert|\bdun[ae]\b|sabbi|arid|\boasi\b|savana/, 'gente di deserto, che misura l\'acqua e le parole', 'nella terra arida'],
    ['glaciale', 'Glaciale', /ghiacc|tundra|\bnev[ei]|artic|polar|\bgelo\b|banchisa/, 'gente del gelo, paziente e di poche parole', 'nel freddo'],
    ['sotterranea', 'Sotterranea', /cavern|grott|sotterr|minier|galleri|cript|cunicol/, 'gente di galleria, che conosce la pietra meglio del cielo', 'sotto la roccia'],
    ['nomade', 'Nomade', /stepp|pianur|prateri|carovan|\bpist[ae]\b|accamp/, 'gente in cammino, per cui la parola data vale più di un muro', 'in campo aperto'],
    ['industriale', 'Industriale', /\bcitta\b|officin|fabbric|fonder|ferrovi|cantier|mercat|quartier/, 'gente di officina e di mercato, che dà un prezzo e un tempo a ogni cosa', 'tra officine e mercati']];
  const formeP = nome => { const gli = /^([aeiou]|s[^aeiou]|z|gn|ps|x)/i.test(nome), fem = /e$/i.test(nome), a = fem ? 'le' : gli ? 'gli' : 'i'; return { nome, il: a + ' ' + nome, di: (fem ? 'delle' : gli ? 'degli' : 'dei') + ' ' + nome, a: (fem ? 'alle' : gli ? 'agli' : 'ai') + ' ' + nome }; };
  // Il popolo di un personaggio: la scheda razza scelta, la sua razza madre (se è una sottorazza), natura, longevità e tratti (ereditati dalla madre quando mancano).
  // La razza collegata alla scheda (nei due versi) vale come razza scelta. Se sono più d'una, prima quella che la scheda nomina, poi la sottorazza, poi la prima.
  function razzaCollegata(lore, card) {
    const c = (lore || []).filter(r => r.tipo === 'razza' && r.nome && ((card.collegamenti || []).includes(r.id) || (r.collegamenti || []).includes(card.id))); if (!c.length) return null;
    const t = frasi([card.sommario, card.ruolo, card.testo].filter(Boolean).join('. ')).filter(x => !RE_RANCORE.test(norm(x))).join(' '), detta = c.filter(r => citaRadici(t, r.nome));
    const v = detta.length ? detta : c; return (v.find(r => r.madre && v.some(m => m.id === r.madre)) || v[0]).id;
  }
  function popolo(lore, card) {
    if (!card || card.virtuale) return null;
    if (!card.razza) { const id = razzaCollegata(lore, card); if (!id) return null; card = { razza: id }; }
    const trova = id => id ? (lore || []).find(c => c.id === id && c.tipo === 'razza') || null : null, r = trova(card.razza); if (!r) return null;
    const m0 = trova(r.madre), madre = m0 && m0 !== r ? m0 : null, nat = NATURE.find(x => x[0] === r.natura) || (madre && NATURE.find(x => x[0] === madre.natura)) || null;
    const lt = String(r.longevita || (madre && madre.longevita) || '').trim(), mv = lt.match(/(\d{2,5})/), vita = mv ? +mv[1] : null;
    return { card: r, madre, nome: r.nome, razza: (madre || r).nome, sottorazza: madre ? r.nome : null, natura: nat ? nat[0] : '', naturaNome: nat ? nat[1] : '', gente: nat ? nat[3] : '', casa: nat ? nat[4] : '', re: nat ? nat[2] : null,
      vita, longevita: lt, tratti: String(r.tratti || (madre && madre.tratti) || '').trim().replace(/[.\s]+$/, ''), forme: formeP(r.nome) };
  }
  // Senza razza scelta nella scheda, il popolo si legge da come il personaggio è descritto: la parentesi dopo il suo nome nel testo della scena, o il sommario della scheda,
  // confrontati con le schede razza del progetto. Vale per qualunque razza creata dall'utente; una razza nominata altrove nella scena (il villaggio degli altri) non conta.
  function popoloDaTesto(lore, card, testoScena) {
    const razze = (lore || []).filter(c => c.tipo === 'razza' && c.nome); if (!razze.length || !card || card.razza) return null;
    const m = card.nome ? String(testoScena || '').match(new RegExp(String(card.nome).replace(/[^\p{L}\p{N} ]/gu, '.') + '\\s*\\(([^)]*)\\)', 'iu')) : null;
    const t = ' ' + norm([m ? m[1] : '', card.virtuale ? '' : card.sommario || ''].join(' , ')).replace(/[^a-z0-9]+/g, ' ') + ' '; if (!t.trim()) return null;
    const radici = n => norm(n).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !/^(del|dei|degli|delle|della|dello|dell|con|per|dal|dai)$/.test(w)).map(w => w.replace(/[aeiou]+$/, '')).filter(w => w.length >= 3);
    const trovata = razze.map(c => ({ c, r: radici(c.nome) })).filter(o => o.r.length && o.r.every(w => t.includes(' ' + w))).sort((x, y) => y.r.length - x.r.length || y.c.nome.length - x.c.nome.length)[0];
    return trovata ? popolo(lore, { razza: trovata.c.id }) : null;
  }
  // Etichette da sceneggiatura («protagonista», «PNG»): dicono il posto del personaggio nella storia, non che cosa fa nel mondo. Non entrano mai nel testo.
  const RUOLO_META = /^(co-?)?(protagonist\w*|antagonist\w*|deuteragonist\w*|comprimari\w*|spalla|png|pg|npc|comparsa|villain|boss|narrat\w+|principale|secondari\w+|personaggio(?: \w+){0,2})$/;
  const ruoloVero = r => String(r || '').split(/[,;\/()|·–—]+/).map(x => x.trim()).filter(x => x && !RUOLO_META.test(norm(x)) && !/\b(protagonist|antagonist|comprimari|deuteragonist|personaggio (?:principale|secondario|giocante|non giocante))/.test(norm(x))).join(', ');
  // Le etichette dei campi («Rancori:», «Carattere:») servono a chi compila la scheda: qui si tolgono, e le voci dell'elenco diventano frasi. Le voci sotto «Rancori» si ricordano a parte.
  const ETICHETTE = "rancor[ei]|odi[o]?|nemic[oi]|conti aperti|conto aperto|tort[oi]|vendett[ae]|conflitt[oi]|tension[ei]|faid[ae]|debit[oi]|alleat[oi]|alleanze|amic[oi]|legam[ei]|relazion[ei]|rapport[oi]|aspetto|carattere|personalità|indole|storia|passato|origin[ei]|presente|oggi|ruolo|professione|mestiere|voce|obiettiv[oi]|scop[oi]|motivazion[ei]|desideri[o]?|paur[ae]|debolezz[ae]|difett[oi]|preg[i]|punt[oi] (?:di forza|debol[ei])|abilità|capacità|segret[oi]|motto|cultura|usanze|tradizioni|religione|credenze|valori|società|governo|territorio|habitat|tratti|descrizione|sommario|note|nota|razza|età|fazione|lingua|curiosità|memoria|dettagli|background|equipaggiamento";
  const RE_ETI = new RegExp('(^|[.;!?\\n]\\s*|[-•*]\\s*)(' + ETICHETTE + ")(?:\\s+(?:di|del|della|dei|con|verso|contro|tra|e)\\s+[\\p{L}'’ ]{2,24})?\\s*:\\s*", 'giu'), RE_ETI_RANC = /^(rancor|odi|nemic|cont[oi] apert|tort|vendett|conflitt|tension|faid|debit)/;
  function senzaEtichette(x) {
    x = String(x || ''); const ranc = []; RE_ETI.lastIndex = 0; if (!RE_ETI.test(x) && !/^\s*[-•*]\s+/m.test(x)) return { x, ranc }; RE_ETI.lastIndex = 0;
    const pezzi = []; let m, da = 0, eti = ''; while ((m = RE_ETI.exec(x))) { pezzi.push([eti, x.slice(da, m.index) + (/[.!?]/.test(m[1]) ? m[1].trim() : '')]); eti = norm(m[2]); da = RE_ETI.lastIndex; } pezzi.push([eti, x.slice(da)]);
    const out = []; for (const [e, y] of pezzi) for (const r of (e ? y.split(/;|\n+/) : [y])) { const z = r.replace(/^\s*[-•*]\s*/gm, '').trim().replace(/[;,\s]+$/, ''); if (!z) continue; const f = frase(z); out.push(f); if (RE_ETI_RANC.test(e)) for (const w of frasi(f)) ranc.push(norm(w).replace(/[.!?]+$/, '')); }
    return { x: out.join(' '), ranc };
  }
  // La scheda come la usa il motore: stessi campi, senza etichette. L'originale resta com'è.
  function schedaPulita(c) {
    const o = Object.assign({}, c, { _orig: c }), ranc = [];
    for (const k of ['sommario', 'testo', 'passato', 'oggi', 'obiettivo', 'voce', 'tratti']) if (c[k]) { const p = senzaEtichette(c[k]); if (p.x !== String(c[k])) o[k] = k === 'sommario' || k === 'testo' ? p.x : p.x.replace(/\.$/, ''); ranc.push(...p.ranc); }
    for (const k of ['passato', 'oggi']) if (o[k] && !ruoloVero(o[k])) o[k] = ''; o._ranc = new Set(ranc); return o;
  }
  // Il campo «voce» non si ricopia: se ne legge il tratto e lo si fa vedere in scena.
  const TRATTI_VOCE = [
    ['breve', /\b(poche parole|frasi cort\w+|laconic\w+|asciutt\w+|secc[oa]|tacitur\w+|parla poco|essenzial\w+|monosillab\w+|telegrafic\w+|sbrigativ\w+)\b/, '{N} usa poche parole e le sceglie: qui ogni frase in più sarebbe una concessione.'],
    ['calmo', /\b(non alza (?:mai )?la voce|calm[oa]|pacat\w+|a bassa voce|sottovoce|voce bassa|misurat\w+|tranquill\w+|fredd[oa]|controllat\w+)\b/, '{N} non alza la voce nemmeno adesso, ed è questo che fa pesare quello che dice.'],
    ['acceso', /\b(url\w+|grid\w+|alza la voce|impulsiv\w+|colleric\w+|irruent\w+|focos\w+|aggressiv\w+|sbrait\w+|rabbi\w+)\b/, '{N} parla prima di pensare, e chi c\'è lo sa prima ancora che apra bocca.'],
    ['ironico', /\b(ironi\w+|sarcas\w+|battut\w+|scherz\w+|beffard\w+|sardoni\w+|pungent\w+)\b/, '{N} ci mette una battuta, come sempre: è il suo modo di prendere le misure.'],
    ['formale', /\b(formal\w+|cerimonios\w+|cortes\w+|educat\w+|da del lei|da il voi|del voi|solenn\w+|ricercat\w+|forbit\w+)\b/, '{N} resta formale: più la cosa scotta, più le sue parole si fanno corrette.'],
    ['ruvido', /\b(ruvid\w+|brusc\w+|dur[oa]|sgarbat\w+|rude|volgar\w+|imprec\w+|grezz\w+)\b/, '{N} non addolcisce niente: dice le cose come vengono, e come vengono fanno male.'],
    ['bonario', /\b(bonari\w+|gentil\w+|dolc[ei]|affabil\w+|caloros\w+|proverb\w+|ride spesso|sorrid\w+|allegr\w+)\b/, '{N} prova a tenere leggera la cosa, come fa sempre, anche se stavolta non basta.'],
    ['diretto', /\b(guarda negli occhi|dirett[oa]|franc[oa]|schiett\w+|senza giri|sincer[oa])\b/, '{N} guarda in faccia chi ha davanti e non gira intorno alle cose.']];
  function trattiVoce(voce) { let v = norm(voce); if (!v.trim()) return []; const out = [];
    for (const [id, re, x] of TRATTI_VOCE) { if (re.test(id === 'acceso' ? v.replace(/non alza (?:mai )?la voce/g, ' ') : v)) out.push({ id, x }); } return out; }

  // ---------- rancori: il conto aperto tra due personaggi in scena, letto dalle loro schede e da quelle di razza e fazione ----------
  const RE_RANCORE = /\b(nemic\w+|odi[ao]\w*|rancor\w+|vendett\w+|vendic\w+|guerr\w+|tradi\w+|respin\w+|chius[oaie]|chiuser\w+|massacr\w+|uccis\w+|uccid\w+|mort[oaie] per (?:mano|colpa|causa)|a morte|cacci\w+|scacci\w+|perdon\w+|persegu\w+|esili\w+|schiav\w+|bruci\w+|stermin\w+|abbandon\w+|condann\w+|giustizi\w+|sangue|debito|colp[ae]|colpevol\w+|accus\w+|rifiut\w+|sconfi\w+|invas\w+|occup\w+|deport\w+|razzi\w+|saccheggi\w+|ostil\w+|faida|torto|offes\w+|umili\w+|rub\w+|ingann\w+|menti\w+|ha perso|hanno perso|perdut\w+)\b/;
  const RE_RANCORE_PERS = /\b(nemic\w+|odi[ao]\w*|rancor\w+|vendett\w+|vendic\w+|tradi\w+|accus\w+|colp[ae]|colpevol\w+|perdon\w+|uccis\w+|abbandon\w+|torto|offes\w+|umili\w+|ingann\w+|menti\w+|rub\w+|debito)\b/;
  const VUOTE = new Set('della dello delle degli dell alla allo alle agli nella nello nelle negli dalla dallo dalle dagli sulla sullo sulle sugli come dove quando mentre anche ancora molto molti molte tutti tutte ogni sono erano stato stata stati essere aveva avevano hanno questo questa questi queste quello quella quelli quelle loro dopo prima senza durante contro verso sotto sopra davanti dietro perche pero quindi allora sempre solo cosa cose volta'.split(' '));
  const radici = x => [...new Set(norm(x).split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !VUOTE.has(w)).map(w => w.replace(/[aeiou]+$/, '')).filter(w => w.length >= 3))];
  const frasi = x => String(x || '').split(/(?<=[.!?])\s+|\n+/).map(y => y.trim().replace(/\s+/g, ' ')).filter(Boolean);
  const citaRadici = (testo, nome) => { const r = radici(senzaArt(nome)), x = ' ' + norm(testo).replace(/[^a-z0-9]+/g, ' '); return r.length > 0 && r.every(w => x.includes(' ' + w)); };
  const pulita = (x, max = 170) => { x = String(x || '').trim().replace(/\s+/g, ' ').replace(/[.!?;:,\s]+$/, ''); if (x.length > max) x = x.slice(0, max).replace(/\s+\S*$/, '') + '…'; return x; };
  // Le appartenenze di un personaggio: fazioni e razze a cui è legato (collegamenti nei due versi, razza scelta) o che la sua scheda nomina senza ostilità.
  function appartenenze(lore, p) {
    if (!p || p.virtuale) return [];
    const fr = frasi([p.sommario, ruoloVero(p.ruolo), p.passato, p.oggi, p.testo].filter(Boolean).join('. ')).filter(x => !RE_RANCORE.test(norm(x))), blob = fr.join(' . ');
    return lore.filter(c => c !== p && (c.tipo === 'fazione' || c.tipo === 'razza') && c.nome && ((p.collegamenti || []).includes(c.id) || (c.collegamenti || []).includes(p.id) || p.razza === c.id || (c.tipo === 'fazione' ? cita(blob, c.nome) : citaRadici(blob, c.nome))));
  }
  // Cerca, per il protagonista e ognuno degli altri in scena, le frasi delle schede (loro, di razza, di fazione) che dicono un torto fra le due parti.
  // Vale anche una frase della scena stessa che nomina una delle due parti. Restituisce il conto più pesante, o null.
  function rancore(lore, lead, altri, momento, vedi) {
    if (!lead || lead.virtuale) return null;
    const rt = new Set(radici(Morti.maschera(momento))), A = appartenenze(lore, lead).filter(vedi); let meglio = null;
    for (const b of altri) { if (!b || b.virtuale) continue;
      const B = appartenenze(lore, b).filter(vedi), GA = A.filter(c => !B.includes(c)), GB = B.filter(c => !A.includes(c)), GAB = A.filter(c => B.includes(c)), gruppi = [...GA, ...GB, ...GAB], coinvolte = [lead, b, ...gruppi];
      const lato = c => c === lead || GA.includes(c) ? 'a' : c === b || GB.includes(c) ? 'b' : 'ab', nomina = (x, c) => c.tipo === 'razza' ? citaRadici(x, c.nome) : cita(x, c.nome), fatti = [];
      const pesa = (x, da) => { const nx = Morti.maschera(x), eti = !!(da && da._ranc && da._ranc.has(nx.replace(/[.!?]+$/, ''))); if (!eti && !RE_RANCORE.test(nx)) return;
        const nomi = coinvolte.filter(c => c !== da && nomina(x, c)), ov = radici(x).filter(w => rt.has(w)).length, ld = da ? lato(da) : 'scena';
        const cross = da ? (ld === 'ab' ? nomi.length > 0 : nomi.some(c => lato(c) !== ld)) : nomi.some(c => c.tipo !== 'personaggio');
        const soloPers = !!da && da.tipo === 'personaggio' && nomi.length > 0 && nomi.every(c => c.tipo === 'personaggio');
        if (!(cross || (da && ov >= 2)) || (soloPers && !eti && !RE_RANCORE_PERS.test(nx))) return;
        fatti.push({ x: pulita(x), da, lato: ld, ov, cross, pers: soloPers, punti: (cross ? 3 : 0) + 2 * Math.min(nomi.length, 2) + Math.min(ov, 4) + (da && da.tipo !== 'personaggio' ? 1 : 0) }); };
      for (const c of coinvolte) for (const campo of [c.sommario, c.testo, c.passato]) for (const x of frasi(campo)) pesa(x, c);
      for (const x of frasi(momento)) { const i = x.indexOf(':'); pesa(i > 0 && RE_RANCORE.test(norm(x.slice(i + 1))) && coinvolte.some(c => c.tipo !== 'personaggio' && nomina(x, c)) ? x : x, null); }
      if (!fatti.length || !(gruppi.length || fatti.some(z => z.pers))) continue;
      // Restano i torti che nominano l'altra parte; quelli generici servono solo se non c'è altro.
      fatti.sort((x, y) => y.punti - x.punti); { const propri = fatti.filter(z => !z.da || z.cross); if (propri.some(z => z.da)) fatti.splice(0, fatti.length, ...propri); }
      const nt = norm(momento), innesco = fatti.some(z => z.lato === 'scena') || gruppi.some(c => nomina(momento, c)) || /\b(riconosc\w+|rived\w+|ritrov\w+|faccia a faccia|di fronte a)\b/.test(nt) || fatti[0].ov >= 2;
      const r = { a: lead, b, GA, GB, GAB, fatti, innesco, punti: fatti[0].punti + (innesco ? 5 : 0) };
      if (!meglio || r.punti > meglio.punti) meglio = r; }
    return meglio;
  }
  // I fatti precisi della scena, da far entrare nelle strade: il dettaglio notato, che cosa vuol dire, il vincolo che tiene insieme i presenti, chi altro c'è.
  function fattiScena(momento, pg, presenti) {
    const fr = frasi(momento), out = { det: '', quel: '', spiega: '', cosa: '', vinc: '', terzi: [] };
    for (const x of fr) {
      if (!out.det) { const m = x.match(/(?:^|[^\p{L}])(?:riconosc\p{L}+|nota|notano|ved[eo]n?o?|scopr\p{L}+|trov\p{L}+|sent[eo]n?o?|legg\p{L}+|osserv\p{L}+|fiss\p{L}+)\s+((?:il|lo|la|i|gli|le|un|uno|una)\s+[^.;:!?,]+|(?:l|un)['’][^.;:!?,]+)(?::\s*([^.;!?]+))?/iu);
        if (m) { out.det = pulita(m[1], 120); out.spiega = pulita(m[2] || '', 150);
          const q = out.det.match(/^(il(?=\s)|lo(?=\s)|la(?=\s)|i(?=\s)|gli(?=\s)|le(?=\s)|una(?=\s)|uno(?=\s)|un(?=\s)|l['’]|un['’])\s*(\p{L}+)(?:\s+(\p{L}+))?/iu);
          if (q) { const dim = { il: 'quel', lo: 'quello', la: 'quella', i: 'quei', gli: 'quegli', le: 'quelle', un: 'quel', uno: 'quello', una: 'quella' }[q[1].toLowerCase()] || "quell'", agg = /^(vecchi[oa]|stess[oa]|grande|piccol[oa]|prim[oa]|ultim[oa]|nuov[oa]|lung[oa]|stran[oa])$/i.test(q[2]) && q[3];
            out.quel = (dim.endsWith("'") ? dim + q[2] : dim + ' ' + q[2]) + (agg ? ' ' + q[3] : ''); }
          const c = out.spiega.match(/^(?:è|era|sono|erano)\s+(.+)$/i); if (c) out.cosa = c[1]; } }
      if (!out.vinc && /(?:^|[^\p{L}])(dev[eo]n?o?|dovr\p{L}+|costrett\p{L}+|obbligat\p{L}+|bisogna)(?=$|[^\p{L}])/iu.test(x)) out.vinc = pulita(x, 150);
    }
    for (const c of presenti) { const x = fr.find(y => cita(y, c.nome) && !pg.some(p => cita(y, p.nome))); if (x) out.terzi.push({ c, x: pulita(x, 120) }); }
    return out;
  }

  function profilo(card, testoScena, pop) {
    const blob = [card.eta, card.sommario, card.ruolo, card.testo, testoScena].filter(Boolean).join(' . '), nb = norm(blob);
    const mEta = String(card.eta || '').match(/(\d{1,4})/) || blob.match(/(\d{1,4})\s*ann[io]\b/i), eta = mEta ? +mEta[1] : null;
    // La natura si legge da come la scheda (o la parentesi nel testo) descrive il personaggio, non da una parola qualunque della scena; se ha un popolo, vale quello.
    const par = card.nome ? String(testoScena || '').match(new RegExp(esc(card.nome) + '\\s*\\(([^)]*)\\)', 'iu')) : null, desc = pop ? '' : card.virtuale ? blob : [card.eta, card.sommario, card.ruolo, par && par[1], frasi(card.testo).filter(x => /^(?:è|era)\s|\s(?:è|era)\s+(?:un|una)\s/i.test(x)).join('. ')].filter(Boolean).join(' . ').replace(/\b(?:non è|contro|odia|padre|madre|figli[oa] di|fra|tra)\s+(?:(?:un|una|gli|le|i)\s+)?(?:uman|elf|nan|orc)\p{L}*/giu, ' ');
    const mNat = desc.match(/\b(uman[oa]|elf[oa]|nan[oa]|orc[oa]|mezzelf[oa]|mezzorc[oa]|gnom[oa]|halfling|nomade)(\s+longev[oa])?/i);
    const longevo = /longev|immortal|secolar|millenari|non invecchia/.test(nb) || (eta != null && eta >= 100) || !!(pop && pop.vita >= 150);
    // L'età si legge sulla vita del suo popolo: 130 anni sono tanti per un umano, pochi per chi ne vive 700.
    const fase = pop && pop.vita && eta != null ? (eta / pop.vita < 0.2 ? 'giovane' : eta / pop.vita < 0.65 ? 'pieno' : 'anziano') : '';
    const pul = s => String(s || '').trim().replace(/\s+/g, ' ').replace(/[.,;:]+$/, '').slice(0, 80);
    let passato = pul(card.passato);
    if (!passato) { const m = blob.match(/\bex[\s-]+([^,.;:()]+?)(?=\s+(?:ora|oggi|adesso|ormai|che)\b|\s+ed?\s+(?:ora|oggi|adesso)\b|[,.;:()]|$)/i) || blob.match(/\b(?:un tempo|una volta|in passato)\s+(?:era\s+|fu\s+|è stat[oa]\s+)?([^,.;:()]+)/i); if (m) passato = pul(m[1]); }
    let oggi = pul(card.oggi);
    if (!oggi) { const m = blob.match(/\b(?:ora|oggi|adesso|ormai)\s+((?:dedit[oaie]|impegnat[oaie]|votat[oaie]|al servizio|si dedica|si occupa|lavora|fa (?:il|la|lo|l')|vive|è)\b[^,.;:()]*)/i) || blob.match(/\b(dedit[oaie] a[^,.;:()]+)/i); if (m) oggi = pul(m[1]); }
    const daRuolo = !oggi && ruoloVero(card.ruolo); if (daRuolo) oggi = pul(card.ruolo);
    const base = norm([oggi, card.ruolo].filter(Boolean).join(' ')), mest = base ? MESTIERI.find(x => x[0].test(base)) : null;
    // La stessa cosa detta in prima persona, per i dialoghi.
    let io = '';
    if (oggi) { const o = daRuolo ? minuscola(oggi) : oggi, r = [[/^dedit[oaie]\s+(.*)$/i, 'mi dedico $1'], [/^si dedica\s+(.*)$/i, 'mi dedico $1'], [/^si occupa\s+(.*)$/i, 'mi occupo $1'], [/^impegnat[oaie]\s+(.*)$/i, 'sono al lavoro $1'], [/^votat[oaie]\s+(.*)$/i, 'mi dedico $1'],
      [/^lavora\s+(.*)$/i, 'lavoro $1'], [/^fa\s+(.*)$/i, 'faccio $1'], [/^vive\s+(.*)$/i, 'vivo $1'], [/^è\s+(.*)$/i, 'sono $1'], [/^al servizio\s+(.*)$/i, 'sono al servizio $1']].find(x => x[0].test(o));
      io = r ? o.replace(r[0], r[1]) : 'faccio altro: ' + o; }
    let natura = ''; if (mNat) { const w = mNat[1].toLowerCase(); natura = w + (mNat[2] ? mNat[2].toLowerCase() : longevo && /^uman/.test(w) ? ' longev' + (w.endsWith('a') ? 'a' : 'o') : ''); }
    return { eta, longevo, natura, pop: pop || null, fase,
      passato, oggi, daRuolo: !!daRuolo, io, so: mest ? mest[1] : 'Ho due mani e so lavorare', breve: mest ? mest[2] : '', per: mest ? mest[3] : 'lavorare', mestiere: !!mest };
  }

  // Epoca: cambia il lessico (cosa chiede una guardia, con che cosa avvisa). Vale prima il testo della scena, poi il progetto, poi le schede.
  const EPOCHE = {
    antica: { nome: 'antica o medievale', prop: 'una lancia appoggiata al palo e una lanterna ai piedi', ctrl: 'Dimmi da dove vieni e chi può garantire per te', ctrlP: 'Ditemi da dove venite e chi può garantire per voi', saluto: 'Pace a chi arriva', avviso: 'Mando qualcuno ad avvertire' },
    industriale: { nome: 'industriale', prop: 'un fucile a tracolla e un fischietto al collo', ctrl: 'Fuori le carte, se ne hai, e dimmi da che strada arrivi', ctrlP: 'Fuori le carte, se ne avete, e ditemi da che strada arrivate', saluto: 'Buongiorno', avviso: 'Mando un ragazzo ad avvertire' },
    moderna: { nome: 'moderna', prop: 'una radio alla cintura e un registro sotto il braccio', ctrl: 'Documenti, se ne hai, e il motivo della visita', ctrlP: 'Documenti, se ne avete, e il motivo della visita', saluto: 'Buonasera', avviso: 'Chiamo per radio' },
    futura: { nome: 'futura', prop: 'un visore alzato sulla fronte e un lettore al polso', ctrl: 'Identificativo, se ne hai uno, e il motivo della visita', ctrlP: 'Identificativi, se ne avete, e il motivo della visita', saluto: 'Buonasera', avviso: 'Apro un canale' },
    dopo: { nome: 'dopo il crollo', prop: 'un fucile rattoppato e un fischietto di latta', ctrl: 'Zaino a terra e mani in vista, poi mi dici da dove vieni', ctrlP: 'Zaini a terra e mani in vista, poi mi dite da dove venite', saluto: 'Salute', avviso: 'Faccio il segnale' } };
  const EPOCA_ID = [['antica', 'Antica o medievale'], ['industriale', 'Industriale'], ['moderna', 'Moderna'], ['futura', 'Futura'], ['dopo', 'Dopo il crollo']];
  const RE_EPOCA = [['dopo', /post.?apocal|dopo il crollo|dopo la caduta del mondo|radiazion|terre desolate/], ['futura', /\b(futur\w+|spazial\w+|astronav\w+|orbital\w+|cyber\w*|androide)\b/],
    ['moderna', /\b(era moderna|epoca moderna|eta moderna|contemporane\w+|giorni nostri|ventesimo secolo|ventunesimo secolo|novecento|automobil\w+|telefon\w+|elettricit\w+|modern[oa])\b/],
    ['industriale', /\b(industrial\w+|steampunk|a vapore|ferrovi\w+|ottocento|fabbrich\w+)\b/], ['antica', /\b(medioev\w+|medieval\w+|antichit\w+|eta del bronzo|eta del ferro|fantasy)\b/]];
  function leggiEpoca(testo) { const t = norm(testo); for (const [id, re] of RE_EPOCA) if (re.test(t)) return id; return null; }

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

  // Una conseguenza entra in scena da sola solo se c'entra: nomina qualcuno, il luogo o l'argomento di questa scena, oppure nasce da una scena con gli stessi personaggi.
  // Il luogo in comune non basta, nemmeno quando la conseguenza lo nomina: rafforza soltanto un legame che c'è già. Se nomina soltanto qualcuno che qui non c'è, al massimo si accenna (debole).
  function flagPertinenti(progetto, scena, flag) {
    const lore = progetto.lore || [], M = progetto.mappa, qui = [scena.momento, scena.titolo].filter(Boolean).join(' '), pers = lore.filter(c => c.tipo === 'personaggio' && c.nome), nomeId = id => { const c = lore.find(x => x.id === id), l = !c && M && id ? Mappa.perId(M, id) : null; return c ? c.nome : l ? l.nome : ''; };
    const inScena = s => { const t = [s.momento, s.titolo].filter(Boolean).join(' '); return new Set(pers.filter(c => (s.personaggi || []).includes(c.id) || cita(t, c.nome) || cita(t, c.nome.split(/\s+/)[0])).map(c => c.id)); };
    const luoghi = s => { const t = [s.momento, s.titolo].filter(Boolean).join(' '), l = s.luogo || {}, o = new Set(); const n = norm(senzaArt(l.nome || nomeId(l.id))); if (n) o.add(n); for (const c of lore) if (c.tipo === 'luogo' && cita(t, c.nome)) o.add(norm(senzaArt(c.nome))); if (M) for (const x of M.luoghi) if (cita(t, x.nome)) o.add(norm(senzaArt(x.nome))); return o; };
    const P = inScena(scena), D = luoghi(scena), nomi = new Set([...pers.map(c => c.nome), ...lore.filter(c => c.tipo === 'luogo').map(c => c.nome), ...D, ...(M ? M.luoghi.map(l => l.nome) : []), LUOGHI_M.replace(/\|/g, ' '), LUOGHI_F.replace(/\|/g, ' '), 'cripta pozzo strada sentiero cancello porta porte portone fiume riva molo muro mura casa stanza sala cortile galleria tenda campo'].flatMap(radici)), R = new Set(radici(qui).filter(w => !nomi.has(w))), GENERICHE = /^(notte|giorn|mattin|sera|scen|qualc|person|nuov|vecch|grand|prim|ultim|punt|part|mond|temp|temt|cosa|dett|fatt|apert|chius|tutt|adess|insiem|domand|rispost|chiest|chied|cont$)/;
    const voti = flag.map((f, i) => { const s = (progetto.scene || []).find(x => x.id === f.da) || {}, tf = [f.t].join(' '); let v = 0, assente = false;
      for (const c of pers) if (cita(tf, c.nome) || cita(tf, c.nome.split(/\s+/)[0])) { if (P.has(c.id)) v += 4; else assente = true; }
      const com = radici(tf).filter(w => R.has(w) && !GENERICHE.test(w)).length, comS = radici(s.momento).filter(w => R.has(w) && !nomi.has(w) && !GENERICHE.test(w)).length; v += com * 2; const debole = assente && !v;
      if ([...inScena(s)].some(id => P.has(id))) v += 2; if (v && [...D].some(n => cita(tf, n))) v++; if (v && [...luoghi(s)].some(n => D.has(n))) v++; if (v && comS >= 2) v++;
      return { f: debole ? Object.assign({}, f, { debole }) : f, v: debole ? Math.min(v, 2) : v, i }; });
    // Se qualcosa è nominato apertamente o torna in più modi, i legami deboli (solo una persona in comune) restano fuori; se ci sono solo quelli, ne basta uno.
    const ok = voti.filter(x => x.v > 0).sort((a, b) => b.v - a.v || b.i - a.i), forti = ok.filter(x => x.v >= 3), primoDi = m => ok.filter(x => !!x.f.m === m).slice(0, 1);
    return (forti.length ? forti : [...primoDi(false), ...primoDi(true)]).map(x => x.f);
  }

  // ---------- contesto: tutto cio' che la scena puo' usare ----------
  const NON_NOMI = new Set('il lo la i gli le un una uno al allo alla alle ai agli nel nella nello nei tra fra dopo quando mentre durante dentro fuori sotto sopra arrivati arrivato arrivata arrivate qualcuno tutti nessuno ogni questa questo per con da di in su a davanti dietro lungo verso oggi ieri stanotte stasera finalmente poi ormai qui due tre quattro prima appena intanto ora adesso'.split(' '));
  // Un nome proprio all'inizio del testo, quando non e' stato scelto nessun personaggio: «Ludwig (130 anni...) arriva alle porte».
  function nomeDalTesto(t) {
    const m = String(t || '').trim().match(/^([A-ZÀ-Ý][a-zà-ÿ]{2,}(?:\s+[A-ZÀ-Ý][a-zà-ÿ]{2,})?)(?:\s*[,(]|\s+(?:si|è|ha|arriva|giunge|entra|chiede|parla|bussa|torna|trova|incontra|viene|va|cerca|porta|guarda|aspetta|raggiunge|decide|offre|propone|scopre|segue|lascia|attraversa|fugge|attacca|tratta|riposa|saluta|racconta|ascolta|vuole|deve|sta)\b)/);
    if (!m) return null; const p = norm(m[1].split(/\s+/)[0]); return NON_NOMI.has(p) || NOMI.has(p) ? null : m[1];
  }
  // Altri nomi propri nel testo (non a inizio frase, non dopo un articolo o una preposizione di luogo): «Mara e Tobia cenano».
  function nomiDalTesto(t) {
    t = String(t || ''); const out = [], primo = nomeDalTesto(t); if (primo) out.push(primo);
    const re = /(^|[\s(«"'’])([A-ZÀ-Ý][a-zà-ÿ]{2,})(?=[\s,.;:!?)»"'’]|$)/g; let m;
    while ((m = re.exec(t)) && out.length < 3) {
      const w = m[2], prima = t.slice(0, m.index + m[1].length).trimEnd(); if (!prima || /[.!?:«"(]$/.test(prima)) continue;
      const p = norm(w); if (NON_NOMI.has(p) || NOMI.has(p) || out.some(o => norm(o.split(' ')[0]) === p)) continue;
      const pr = norm(prima).split(/[\s']+/), ult = pr[pr.length - 1] || '', pen = pr[pr.length - 2] || '';
      if (/^(il|lo|la|i|gli|le|l|un|uno|una|in|da|verso|presso|su|tra|fra|nel|nella|nello|nell|del|della|dello|dell|di|dal|dalla|sul|sulla|al|alla|allo|all|dei|degli|delle|ai|agli|alle|nei|negli|nelle|dai|dagli|dalle|sui|sugli|sulle)$/.test(ult)) continue;
      if (/^(a|ad)$/.test(ult) && /^(arriv|giung|torn|entr|va$|vanno$|viaggi|dirett|rest|viv|abit|ferm|nat|part|marci|scend|sal)/.test(pen)) continue;
      out.push(w); }
    return out;
  }
  function contesto(progetto, scena, master = true) {
    // Le note d'autore sono appunti di chi scrive: non entrano mai in una scena.
    const lore = (progetto.lore || []).filter(c => c.tipo !== 'nota').map(schedaPulita), M = progetto.mappa || null;
    const ART = new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'una']);
    NOMI = new Set(); for (const c of lore) { const p = norm(c.nome.split(/\s+/)[0]); if (!ART.has(p) && c.tipo === 'personaggio') NOMI.add(p); }
    if (M) { for (const l of M.luoghi) NOMI.add(norm(l.nome.split(/\s+/)[0])); for (const r of M.regni) NOMI.add(norm(r.nome.split(/\s+/).pop())); }
    const carta = id => lore.find(c => c.id === id) || null;
    const vedi = c => master || !(c.soloMaster || c.tipo === 'segreto');
    const testo = [scena.momento, scena.titolo].filter(Boolean).join(' '), nt = norm(testo);
    TESTI = [testo].concat(lore.map(c => [c.sommario, c.testo].filter(Boolean).join(' '))).join(' . ');
    // I nomi interi delle schede che non sono persone e dei luoghi della mappa non contano come parole della scena.
    const nomiCose = lore.filter(c => c.tipo !== 'personaggio' && c.nome).map(c => c.nome).concat(M ? M.luoghi.map(l => l.nome) : [], M ? M.regni.map(r => r.nome) : []);
    const let0 = leggi(senzaNomi(testo, nomiCose, ' '), lore.filter(c => c.tipo === 'personaggio').map(c => c.nome));

    // Attori: quelli scelti; se non ne e' stato scelto nessuno, i personaggi della Lore nominati nel testo, o un nome proprio in apertura.
    const posiz = c => { const i = nt.indexOf(norm(c.nome.split(/\s+/)[0])); return i < 0 ? 1e9 : i; };
    const finto = (n, i) => ({ id: '_testo' + i, tipo: 'personaggio', nome: n, sommario: '', testo: '', ruolo: '', voce: '', obiettivo: '', segreto: '', collegamenti: [], virtuale: true });
    // Chi è morto non parla e non fa da protagonista, nemmeno se è stato scelto: resta la persona di cui si parla. Unica eccezione, chi torna come spirito.
    // Chi deve ancora saperlo è altrove, a meno che non sia stato scelto in scena.
    const primo = n => norm(String(n || '').split(/\s+/)[0]), perNome = n => n ? lore.find(c => c.tipo === 'personaggio' && (norm(c.nome) === norm(n) || primo(c.nome) === norm(n))) || null : null, torna = /\b(spirit[oi]|fantasm[ai]|spettr[oi]|apparizion\w+|risort\w+|resuscit\w+)\b/.test(nt),
      nomiMorti = let0.morti.filter(x => x.ora || !torna).map(x => x.nome), morti = new Set(nomiMorti.map(perNome).filter(Boolean)), eMorto = c => morti.has(c), altrove = let0.lutto ? perNome(let0.lutto.dire.split(' ').pop()) : null;
    let pg = (scena.personaggi || []).map(carta).filter(c => c && !eMorto(c));
    // Parla solo chi ha una scheda Personaggio o è stato scelto in scena. Un nome proprio senza scheda diventa una voce soltanto quando la scena non ha nessun altro da far parlare.
    if (!pg.length) { pg = lore.filter(c => c.tipo === 'personaggio' && !eMorto(c) && c !== altrove && vedi(c) && cita(testo, c.nome)).sort((a, b) => posiz(a) - posiz(b));
      if (!pg.length) { const pezzi = new Set(); for (const n of nomiCose) for (const w of norm(n).split(/[^a-z0-9]+/)) if (w.length >= 3) pezzi.add(w);
        pg = nomiDalTesto(senzaNomi(scena.momento, nomiCose, 'xx')).filter(n => !pezzi.has(norm(n.split(' ')[0])) && !nomiMorti.some(x => primo(x) === primo(n))).map(finto); } }
    // Chi ha una scheda Personaggio ed è nominato nel testo senza essere stato scelto è presente, ma non è il soggetto della scena.
    else if (pg.length === 1) pg = pg.concat(lore.filter(c => c.tipo === 'personaggio' && !eMorto(c) && c !== altrove && vedi(c) && !pg.includes(c) && cita(testo, c.nome)).sort((a, b) => posiz(a) - posiz(b)).slice(0, 2));
    const presenti = lore.filter(c => c.tipo === 'personaggio' && !eMorto(c) && c !== altrove && vedi(c) && !pg.includes(c) && cita(testo, c.nome));
    const senzaScheda = pg.some(p => !p.virtuale) ? (() => { const noti = new Set(); for (const c of lore) for (const w of norm(c.nome).split(/[^a-z0-9]+/)) if (w.length >= 3) noti.add(w);
      return nomiDalTesto(senzaNomi(scena.momento, nomiCose.concat(pg.map(p => p.nome)), 'xx')).filter(n => !noti.has(norm(n.split(' ')[0])) && !nomiMorti.some(x => primo(x) === primo(n))); })() : [];
    for (const p of pg) NOMI.add(norm(p.nome.split(/\s+/)[0]));
    let lead = pg.length ? [...pg].sort((a, b) => posiz(a) - posiz(b))[0] : null, ospite = null;
    // Chi accoglie non e' chi arriva: «Mara accoglie Ludwig» mette Ludwig alla soglia e Mara a riceverlo.
    { const m = nt.match(/\b(accoglie|accolgono|riceve|ricevono|fa entrare|fanno entrare|lascia entrare|lasciano entrare|ospita|ospitano|apr(?:e|ono) (?:la porta|il cancello|le porte) a)\b/);
      if (m && lead && posiz(lead) < m.index) { const chi = pg.filter(p => p !== lead && posiz(p) > m.index && posiz(p) < 1e9).sort((a, b) => posiz(a) - posiz(b))[0]; if (chi) { ospite = lead; lead = chi; } } }
    // Se qualcuno ha ucciso e non è solo, la scena è di chi gli sta davanti.
    const colpevole = let0.lutto && let0.lutto.uccisore ? pg.find(p => primo(p.nome) === primo(let0.lutto.uccisore)) || null : null; if (colpevole && lead === colpevole) { const x = pg.filter(p => p !== colpevole).sort((a, b) => posiz(a) - posiz(b))[0]; if (x && !(let0.livello >= 3)) lead = x; }
    const prof = lead ? profilo(lead, scena.momento, popolo(progetto.lore || [], lead) || popoloDaTesto(progetto.lore || [], lead, scena.momento)) : null;

    // Fatti, prove e spiegazioni scritti nella scena. Con un accusato e qualcuno che gli chiede conto, le tre strade nascono da lì.
    const lavoro = let0.id, daCaso = !scena.intento || /^(indagine|tensione|intrigo|dialogo|scoperta|perdita)$/.test(scena.intento), persone = lore.filter(c => c.tipo === 'personaggio' && vedi(c) && !eMorto(c)).concat(pg.filter(p => p.virtuale));
    let caso = daCaso && lavoro !== 'scontro' && let0.livello < 3 ? Indizi.leggi(scena.momento, persone, pg) : null;

    // Luogo
    let luogo = { nome: '', il: 'questo luogo', di: 'di questo luogo', a: 'in questo luogo', loc: 'qui', map: null, card: null, descr: '' };
    const sl = scena.luogo || {};
    let mapId = sl.t === 'mappa' ? sl.id : null;
    if (sl.t === 'lore') { const c = carta(sl.id); if (c) { const f = Mappa.forme(c.nome); luogo = { nome: c.nome, il: f.il, di: f.di, a: f.a, loc: f.plurale || f.il !== f.nome ? f.in : 'a ' + c.nome, map: null, card: c, descr: '' }; if (c.mappa) mapId = c.mappa; } }
    else if (sl.t === 'libero' && sl.nome) { const k = luogoComune(sl.nome), f = k || Mappa.forme(sl.nome); luogo = { nome: sl.nome, il: f.il, di: f.di, a: f.a, loc: k || f.il !== f.nome ? f.in : 'a ' + sl.nome, map: null, card: null, descr: '' }; }
    // Nessun luogo scelto: vale la prima scheda Luogo nominata nel testo.
    if (!luogo.nome && !sl.id && !sl.nome) { const dove = c => nt.indexOf(norm(senzaArt(c.nome))), lc = lore.filter(c => c.tipo === 'luogo' && vedi(c) && cita(testo, c.nome)).sort((a, b) => dove(a) - dove(b))[0];
      if (lc) { const ft = formeDalTesto(lc.nome, testo), f = ft || Mappa.forme(lc.nome); luogo = { nome: lc.nome, il: f.il, di: f.di, a: f.a, loc: ft ? (ft.aLuogo ? f.a : f.in) : f.plurale || f.il !== f.nome ? f.in : 'a ' + lc.nome, map: null, card: lc, descr: '', daTesto: true }; if (lc.mappa) mapId = lc.mappa; } }
    if (M && mapId && mapId[0] === 's') { const a = Mappa.attorno(M, mapId, master);
      if (a) { const f = Mappa.luogoForme(a.luogo); if (sl.t === 'mappa') luogo = { nome: f.nome, il: f.il, di: f.di, a: f.a, loc: f.loc, map: a, card: null, descr: a.luogo.descr }; else { luogo.map = a; luogo.descr = a.luogo.descr; } } }
    // Luogo scelto dalla mappa ma non piu' presente (mappa tolta o sostituita): resta il nome, come luogo libero.
    if (!luogo.nome && sl.t !== 'libero' && sl.nome) { const k = luogoComune(sl.nome), f = k || Mappa.forme(sl.nome); luogo = { nome: sl.nome, il: f.il, di: f.di, a: f.a, loc: k || f.il !== f.nome ? f.in : 'a ' + sl.nome, map: null, card: null, descr: '' }; }
    if (!luogo.nome) { const k = luogoDalTesto(scena.momento); if (k) luogo = { nome: k.nome, il: k.il, di: k.di, a: k.a, loc: k.in, map: null, card: null, descr: '', daTesto: true }; }

    // Lore citata nel testo, collegata ai personaggi o al luogo
    const citate = lore.filter(c => !pg.includes(c) && c !== luogo.card && cita(testo, c.nome));
    const collegate = new Set(); for (const p of pg) for (const id of p.collegamenti || []) collegate.add(id);
    if (luogo.card) for (const id of luogo.card.collegamenti || []) collegate.add(id);
    const fazioni = lore.filter(c => c.tipo === 'fazione' && vedi(c));
    const fazPg = fazioni.filter(f => collegate.has(f.id) || pg.some(p => (f.collegamenti || []).includes(p.id)));
    const regnoLuogo = luogo.map && luogo.map.regno ? luogo.map.regno : null;
    const guerra = luogo.map && luogo.map.guerre.find(g => g.nemico) || null;

    // (3) flag: sono il presente della storia, quindi pesano sulla lettura.
    const tutti = flagAttivi(progetto, scena.id);
    // Se l'autore non ha scelto a mano, valgono solo quelle pertinenti.
    const scelti = scena.flagUsati == null ? flagPertinenti(progetto, scena, tutti) : tutti.filter(f => scena.flagUsati.includes(f.t));

    // Lettura: intento e livello di conflitto. Flag ostili o una guerra nel luogo portano al massimo alla cautela, mai allo scontro.
    let livello = let0.livello, intento = let0.id, forzato = false;
    if (livello < 1 && (scelti.some(f => RE_FLAG_OSTILE.test(norm(f.t))) || guerra)) livello = 1;
    if (scena.intento && INTENTO_NOME[scena.intento]) { intento = scena.intento; forzato = true; if (intento === 'scontro') livello = 3; else if ((intento === 'tensione' || intento === 'fuga') && livello < 2) livello = 2; }
    if (intento === 'scontro' && livello < 3) intento = livello === 2 ? 'tensione' : 'svolta';
    // Il conto aperto fra chi è in scena. Se la scena lo tocca (nomina una delle due parti, un riconoscimento, lo stesso fatto delle schede) è tensione a parole,
    // a meno che il testo dica chiaramente altro. Se non lo tocca resta un aggancio, non un innesco.
    const casoPieno = !!(caso && caso.pieno); if (casoPieno && !caso.chiede.virtuale && lead === caso.accusato && pg.includes(caso.chiede)) lead = caso.chiede;
    const conto = casoPieno ? rancore(lore, caso.chiede, [caso.accusato], scena.momento, vedi) : rancore(lore, lead, pg.filter(p => p !== lead), scena.momento, vedi), chiaro = let0.id !== 'svolta' && (let0.punti[let0.id] || 0) >= 2 && !/^(soglia|riposo|dialogo|viaggio|scoperta)$/.test(let0.id) || (let0.id === 'perdita' && !!let0.lutto);
    if (conto && !forzato && conto.innesco && livello < 3 && !let0.accolto && !chiaro) { intento = 'tensione'; if (livello < 2) livello = 2; }
    if (caso && !forzato && (casoPieno || (caso.ogg && !caso.debole))) { if (intento !== 'tensione' || !(let0.punti.tensione > 0)) intento = 'indagine'; livello = Math.max(casoPieno ? 2 : 0, Math.min(livello, 2)); }
    // Il lutto ha strade sue. Se chi deve saperlo è già in scena, non c'è una notizia da portare.
    const lt = let0.lutto && intento === 'perdita' && !casoPieno ? let0.lutto : null, saQua = lt && lt.dire && pg.some(p => norm(p.nome.split(/\s+/)[0]) === norm(lt.dire.split(' ').pop()));
    const luttoScena = lt ? { di: lt.di, dire: saQua ? '' : lt.dire, tipo: lt.fase !== 'ucciso' ? lt.fase : !colpevole ? '' : lead === colpevole ? 'colpa' : 'davanti' } : null;
    const contoAttivo = !!conto && !casoPieno && intento === 'tensione', fatti = fattiScena(scena.momento, pg, presenti);

    // Antagonista: solo se la scena e' tesa, oppure se una fazione e' nominata nel testo. Una guerra passata non crea da sola un nemico in scena.
    let ant = null, antFonte = null;
    const fc = citate.find(c => c.tipo === 'fazione' && !fazPg.includes(c));
    if (fc) { ant = { forme: formeN(fc.nome, true), card: fc, citata: true }; antFonte = 'lore'; }
    else if (livello >= 2 && !contoAttivo && !casoPieno) {
      if (guerra) { ant = { forme: Mappa.forme(guerra.nemico.nome), regno: guerra.nemico }; antFonte = 'mappa'; }
      else { const altra = fazioni.find(f => !fazPg.includes(f)); if (altra) { ant = { forme: formeN(altra.nome, true), card: altra }; antFonte = 'lore'; } } }
    // Con un conto aperto fra i presenti l'avversario non è un terzo: è la parte di chi si ha davanti.
    if (contoAttivo) { const gb = conto.GB.find(c => c.tipo === 'fazione'); ant = gb ? { forme: formeN(gb.nome, true), card: gb } : null; antFonte = gb ? 'lore' : null; }
    // Terza parte: chi comanda nel luogo, o una fazione dei personaggi, o un'altra fazione.
    let ter = null;
    if (regnoLuogo && (!ant || ant.regno !== regnoLuogo)) ter = { forme: Mappa.forme(regnoLuogo.nome), regno: regnoLuogo };
    else { const f = (contoAttivo && conto.GA.find(c => c.tipo === 'fazione')) || fazPg.find(x => !ant || x !== ant.card) || (casoPieno ? fazioni.find(x => citate.includes(x)) : fazioni.find(x => !ant || x !== ant.card)); if (f && (!ant || f !== ant.card)) ter = { forme: formeN(f.nome, true), card: f }; }

    // Controparte: con chi parla il protagonista. Alla soglia e' chi sorveglia l'ingresso; altrove un altro personaggio, o un ruolo nominato nel testo.
    const altri = pg.filter(p => p !== lead), ruolo = ruoloNelTesto(let0.vivi, pg.map(p => norm([p.nome, p.ruolo, p.sommario].join(' '))), let0.ruoliMorti);
    let contro = null;
    // Chi è al centro della scena: l'accusato, poi il più nominato e quello a cui il testo dà un'azione o una parola.
    const centro = p => { const n = esc(norm(p.nome.split(/\s+/)[0])); return (nt.match(new RegExp('(^|[^a-z0-9])' + n + '(?![a-z0-9])', 'g')) || []).length + (new RegExp('(^|[^a-z0-9])' + n + '\\s+(?:non\\s+|si\\s+|gli\\s+|le\\s+)?[a-z]{2,}(?:a|e|isce|ano|ono)\\b').test(nt) ? 1 : 0); };
    const centrali = [...altri].sort((a, b) => centro(b) - centro(a));
    if (casoPieno) { const o = lead === caso.accusato ? caso.chiede : caso.accusato; contro = Object.assign(proprio(o.nome), { tipo: 'pg', eti: o.nome, card: o }); }
    else if (intento === 'soglia') contro = ospite ? Object.assign(proprio(ospite.nome), { tipo: 'pg', eti: ospite.nome, card: ospite }) : ruolo || Object.assign(fissa('chi è di guardia'), { tipo: 'guardia', eti: 'Chi è di guardia', card: null, implicito: true });
    else if (altri.length) { const o = luttoScena && luttoScena.tipo === 'davanti' ? colpevole : conto ? conto.b : centrali[0]; contro = Object.assign(proprio(o.nome), { tipo: 'pg', eti: o.nome, card: o }); }
    else if (ruolo) contro = ruolo;
    const G = contro || Object.assign(conArt('altra parte', 'f', false), { tipo: 'altro', eti: "L'altra parte", generico: true });

    // Riferimento: un nome da spendere (strada C alla soglia). Prima chi e' nominato o legato al protagonista, poi chi comanda nel luogo.
    let rif = null;
    const candid = [...citate, ...(lead ? (lead.collegamenti || []).map(carta).filter(Boolean) : [])].filter(c => (c.tipo === 'personaggio' || c.tipo === 'fazione') && !eMorto(c) && vedi(c) && !pg.includes(c));
    if (candid.length) rif = Object.assign(candid[0].tipo === 'personaggio' ? proprio(candid[0].nome) : formeN(candid[0].nome, true), { nome: candid[0].nome, fonte: 'lore' });
    else if (ter) rif = Object.assign({}, ter.forme, { fonte: ter.regno ? 'mappa' : 'lore', autorita: true });

    // Epoca
    const eS = leggiEpoca(testo), eP = progetto.epoca && EPOCHE[progetto.epoca] ? progetto.epoca : null, eL = lead ? leggiEpoca([lead.eta, lead.sommario, lead.testo].filter(Boolean).join(' ')) : null,
      eM = leggiEpoca(lore.filter(c => c.tipo === 'mondo').map(c => c.sommario + ' ' + c.testo).join(' ')), eId = eS || eP || eL || eM || 'antica';
    const epoca = Object.assign({ id: eId, fonte: eS ? 'testo della scena' : eP ? 'progetto' : eL ? 'scheda di ' + lead.nome : eM ? 'Lore' : null }, EPOCHE[eId]);

    // Fulcro: la prima cosa citata che non sia gia' luogo, personaggio o antagonista.
    const delConto = conto ? [...conto.GA, ...conto.GB, ...conto.GAB] : [];
    let fulcro = citate.find(c => (!ant || c !== ant.card) && (!ter || c !== ter.card) && c.tipo !== 'regola' && c.tipo !== 'personaggio' && !delConto.includes(c)) || null;
    const plurale = nome => { const gli = /^([aeiou]|s[^aeiou]|z|gn|ps|x)/i.test(nome), fem = /e$/i.test(nome), a = fem ? 'le' : gli ? 'gli' : 'i'; return { nome, il: a + ' ' + nome, di: (fem ? 'delle' : gli ? 'degli' : 'dei') + ' ' + nome, a: (fem ? 'alle' : gli ? 'agli' : 'ai') + ' ' + nome, con: 'con ' + a + ' ' + nome, plurale: true }; };
    let fulcroForme = fulcro ? (fulcro.tipo === 'razza' ? plurale(fulcro.nome) : formeDalTesto(fulcro.nome, testo) || Mappa.forme(fulcro.nome)) : null, fulcroMappa = null;
    if (!fulcro && M) { let senza = nt; const regniCitati = M.regni.filter(r => cita(testo, r.nome)); for (const r of regniCitati) senza = senza.split(norm(r.nome)).join(' ');
      const rf = regniCitati.find(r => (!ant || ant.regno !== r) && (!ter || ter.regno !== r)); if (rf) { fulcroForme = Mappa.forme(rf.nome); fulcroMappa = { id: 'regno' + rf.id, nome: rf.nome }; }
      const v = fulcroForme ? null : Mappa.voci(M, master).find(x => x.id !== mapId && x.gruppo !== 'toponimi' && x.gruppo !== 'risorse' && cita(senza, x.nome));
      if (v) { fulcroMappa = v; const l = Mappa.perId(M, v.id); fulcroForme = v.id[0] === 's' ? (f => ({ nome: f.nome, il: f.il, di: f.di, a: f.a }))(Mappa.luogoForme(l)) : Mappa.forme(v.nome); } }

    return { progetto, scena, master, M, lore, pg, lead, prof, presenti, senzaScheda, conto, contoAttivo, caso, casoPieno, fatti, lutto: luttoScena, morti, morte: let0.morti.map(x => ({ nome: x.nome, ora: x.ora, torna: !x.ora && torna })), ignoto: let0.lutto && !let0.lutto.nomi.length ? let0.lutto.di || 'senza nome' : '', luogo, mapId, citate, collegate: [...collegate].map(carta).filter(Boolean), fazioni, ant, antFonte, ter, contro, G, rif, epoca,
      fulcro, fulcroForme, fulcroMappa, regole: lore.filter(c => (c.tipo === 'regola' || c.tipo === 'mondo') && vedi(c)),
      segreti: lore.filter(c => c.tipo === 'segreto' || c.soloMaster), razzeLore: lore.filter(c => c.tipo === 'razza'),
      flag: scelti.filter(f => master || !f.m), flagTutti: tutti, livello, forzato, accolto: let0.accolto, memoria: let0.memoria,
      arche: { id: intento, nome: INTENTO_NOME[intento] }, tono: scena.tono || 'teso' };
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

  // Mosse: [titolo, testo, posta in gioco, extra]. In extra: d = battute [protagonista, replica], p = postura, r = rischio, f = flag, lv = livello minimo di conflitto.
  // [singolare|plurale] segue il soggetto, <singolare|plurale> la controparte. ANT e TER non sono mai soggetto di un verbo.
  const D = (a, b) => ({ d: [a, b] });
  const MOSSE = {
    A: {
      scontro: [['Colpire per primi', '{S} non [aspetta|aspettano] la mossa {ANTdi}: [attacca|attaccano] adesso, con quello che [ha|hanno] in mano.', "Se va bene, l'iniziativa passa di mano. Se va male, lo scontro si allarga a chi non c'entrava.", D('Adesso. Non gli lascio il tempo di contarci.', 'E se è proprio quello che aspettano?')],
        ['Tenere la posizione', '{S} [pianta|piantano] i piedi e [costringe|costringono] lo scontro {L}, dove il terreno si conosce.', "Se va bene, chi attacca si logora. Se va male, non resta una via d'uscita.", D('Di qui non mi muovo. Chi vuole passare, passa da me.', "Allora ci resto anch'io. Ma dimmi dov'è l'uscita, se va male.")]],
      fuga: [['Tagliare la corda', '{S} [sceglie|scelgono] la via più corta e più esposta: via subito, prima che il cerchio si chiuda.', "Se va bene, c'è un vantaggio di qualche ora. Se va male, qualcuno resta indietro.", D('Via, adesso. La strada corta, anche se ci vedono.', 'Se ci vedono, sapranno almeno da che parte cercare.')],
        ['Voltarsi e affrontarli', 'Invece di correre, {S} si [ferma|fermano] dove chi insegue non se lo aspetta.', "Se va bene, l'inseguimento finisce qui. Se va male, finisce qui lo stesso.", D('Basta correre. Li aspetto qui.', "Qui? Non c'è nemmeno un muro dietro cui ripararsi.")]],
      negoziato: [['Rovesciare il tavolo', '{S} [smette|smettono] di trattare e [mette|mettono] sul piatto una richiesta secca: adesso, o niente.', 'Se va bene, chi bluffava cede. Se va male, la trattativa diventa un affronto.', D('Basta giri di parole. Questa è la mia richiesta: sì o no, adesso.', 'Chi mette fretta di solito ha meno tempo di quanto dice.')],
        ['Prendere quello che serve', 'Mentre gli altri parlano, {S} [passa|passano] ai fatti e si [prende|prendono] ciò che [cercava|cercavano].', "Se va bene, le parole diventano inutili. Se va male, c'è una colpa in più da spiegare.", D('Voi continuate pure a parlare. Io ho già deciso.', 'Deciso che cosa, di preciso?')]],
      scoperta: [['Aprire e guardare', "{S} non [perde|perdono] tempo in cautele: [forza|forzano] l'ingresso, il sigillo, la serratura, qualunque cosa separi dalla risposta.", 'Se va bene, la risposta arriva subito. Se va male, qualcosa che doveva restare chiuso non lo è più.', D("Si apre. Quello che c'è dentro lo scopriamo guardandolo.", "E quello che c'era fuori, a tenerlo chiuso?")],
        ['Portarlo via', "{S} [decide|decidono] che la scoperta non può restare dov'è: la si prende e ci si allontana.", 'Se va bene, nessuno arriva prima. Se va male, chi la custodiva sa esattamente chi cercare.', D('Non resta qui. Lo prendo e ce ne andiamo.', 'Qualcuno verrà a cercarlo. E saprà da dove cominciare.')]],
      viaggio: [['La via più dura', '{S} [prende|prendono] il passaggio che gli altri evitano: più corto, più faticoso, senza testimoni.', 'Se va bene, si guadagnano giorni. Se va male, il viaggio presenta il conto in fatica e provviste.', { d: ['Passo da lì. È più corta e non ci guarda nessuno.', 'Non ci guarda nessuno perché non ci passa nessuno.'], f: ['Scorciatoia presa'] }],
        ['Partire subito', '{S} non [aspetta|aspettano] compagnia né bel tempo: si [mette|mettono] in cammino adesso, con quello che [ha|hanno].', 'Se va bene, si arriva prima delle notizie. Se va male, si scopre per strada che cosa mancava.', { d: ['Si parte adesso. Quello che manca lo troviamo per strada.', 'Per strada si trova anche quello che non si cercava.'], f: ['Partenza anticipata'] }],
        ['Forzare il passaggio', "C'è un blocco sulla strada e {S} [decide|decidono] di passare comunque.", 'Se va bene, la voce corre e nessuno ci riprova. Se va male, la voce corre lo stesso.', { d: ['La strada è di tutti. Io passo.', 'Di tutti, finché qualcuno non decide il contrario.'], lv: 2 }]],
      intrigo: [['Accusare a viso aperto', '{S} [porta|portano] il sospetto alla luce, davanti a tutti, senza aspettare le prove che mancano.', "Se va bene, il colpevole si tradisce. Se va male, l'accusa ricade su chi l'ha fatta.", D('Lo dico qui, davanti a tutti: so chi è stato.', "Allora di' il nome. E spera di avere ragione.")],
        ['Prenderlo sul fatto', '{S} [tende|tendono] una trappola semplice e [aspetta|aspettano] che qualcuno ci cada dentro.', "Se va bene, c'è un nome e un testimone. Se va male, la trappola avverte tutti gli altri.", D('Lascio la porta aperta e aspetto. Qualcuno entrerà.', 'E se entra proprio la persona che non volevi vedere?')]],
      perdita: [['Non lasciarla impunita', '{S} [trasforma|trasformano] il colpo subito in una direzione: trovare chi è stato, e presto.', 'Se va bene, il dolore diventa una pista. Se va male, diventa un errore.', D('Voglio sapere chi è stato. Prima di sera.', 'E quando lo saprai?')],
        ['Salvare il salvabile', '{S} si [butta|buttano] in mezzo al disastro per tirar fuori quello che ancora si può.', 'Se va bene, non tutto è perduto. Se va male, si aggiunge un altro nome alla lista.', D("C'è ancora qualcosa da tirare fuori. Vado io.", 'Allora ci andiamo in due.')]],
      rito: [['Spezzare il rito', '{S} [interrompe|interrompono] ciò che sta accadendo, senza sapere fino in fondo cosa sia.', 'Se va bene, si ferma in tempo. Se va male, resta a metà: ed è peggio.', D('Fermate tutto. Adesso.', 'Non si interrompe a metà. Non sai che cosa resta aperto.')],
        ['Entrare nel cerchio', '{S} [fa|fanno] un passo avanti e si [mette|mettono] al centro, dove tutto converge.', "Se va bene, la forza in gioco riconosce il coraggio. Se va male, riconosce solo un'offerta.", D('Faccio io il passo. Se deve guardare qualcuno, guardi me.', 'Ti guarderà. È proprio questo il problema.')]],
      soglia: [['Dire chi si è', '{S} si [ferma|fermano] in piena luce, con le mani bene in vista, e [dice|dicono] {Ga} nome, provenienza e motivo: niente giri, niente titoli.', 'Se va bene, {G} <ha|hanno> una storia semplice da riferire e il passaggio si apre. Se va male, quel nome finisce su un registro prima che si sappia chi lo legge.', { p: 'A viso aperto', r: 'Esporsi: il nome resta agli atti', f: ['Nome dichiarato {Lf}'], d: 'sogliaA' }],
        ['Chiedere di entrare, e basta', '{S} [chiede|chiedono] {Ga} una cosa sola, detta chiara: entrare. Chi [è|sono] e che cosa [porta|portano] lo [dice|dicono] senza farselo domandare due volte.', 'Se va bene, la franchezza passa per affidabilità. Se va male, una richiesta così netta obbliga {G} a un sì o a un no davanti a tutti.', { p: 'A viso aperto', r: 'Esporsi: un no detto davanti a tutti', f: ["Richiesta d'ingresso fatta apertamente {Lf}"], d: 'sogliaA' }]],
      dialogo: [['Dire le cose come stanno', '{S} [smette|smettono] di girarci intorno e [dice|dicono] {Ga} la cosa più importante per prima, con le parole più semplici che [trova|trovano].', 'Se va bene, la conversazione parte dal punto giusto. Se va male, una frase detta troppo presto non si ritira.', { p: 'Franchezza', r: 'Dire troppo, troppo presto', f: ['Detto apertamente {Ga}'], d: ['Te lo dico come sta, senza giri.', 'Allora dillo. Ti ascolto fino in fondo.'] }],
        ['Fare la domanda che conta', "{S} [fa|fanno] {Ga} l'unica domanda che [ha|hanno] davvero, senza prepararle il terreno.", 'Se va bene, arriva una risposta vera. Se va male, arriva un silenzio che dice quasi altrettanto.', { p: 'Franchezza', r: 'Restare con un silenzio in mano', f: ['Domanda fatta {Ga}'], d: ['Ho una domanda sola. Voglio una risposta vera.', 'Fammela. Poi decido se la risposta te la devo.'] }]],
      riposo: [['Rendersi utili subito', '{S} non [resta|restano] a guardare: [prende|prendono] il lavoro più vicino (legna, acqua, un riparo da sistemare) e lo [fa|fanno] senza aspettare che qualcuno lo chieda.', 'Se va bene, ci si guadagna un posto vicino al fuoco senza doverlo domandare. Se va male, si è messo mano al lavoro di qualcun altro.', { p: 'Iniziativa', r: 'Pestare i piedi a qualcuno', f: ['Lavoro fatto senza chiedere {Lf}'], d: ['Datemi qualcosa da fare. Con le mani ferme non so stare.', "La legna è là, l'acqua è più lontana. Scegli."] }],
        ['Dire quello che serve fare', '{S} [guarda|guardano] che cosa manca prima di notte e lo [dice|dicono] chiaro: che cosa va fatto, in che ordine, chi se ne occupa.', 'Se va bene, la sosta diventa ordinata. Se va male, nessuno aveva chiesto un capo.', { p: 'Iniziativa', r: 'Passare per chi comanda senza averne il diritto', f: ['Turni decisi {Lf}'], d: ["Prima di notte servono acqua, legna e un riparo che tenga. In quest'ordine.", 'E chi ti ha messo a dare gli ordini?'] }]],
      tensione: [['Tenere il punto', '{S} non [arretra|arretrano] e non [alza|alzano] la voce: [ripete|ripetono] {Ga} la stessa cosa, più piano, guardando negli occhi.', 'Se va bene, chi minaccia capisce che non basta. Se va male, la prossima parola non è più una parola.', { p: 'Fermezza', r: 'Che le parole non bastino più', f: ['Faccia a faccia {Gcon}'], d: ['Lo ripeto, più piano: non mi sposto.', 'Allora siamo in due a non spostarci.'] }],
        ['Chiamare il bluff', '{S} [dice|dicono] {Ga} ad alta voce quello che tutti stanno pensando, e [aspetta|aspettano] la mossa successiva con le mani bene in vista.', 'Se era un bluff, cade davanti a testimoni. Se non lo era, lo si scopre subito.', { p: 'Fermezza', r: 'Scoprire che non era un bluff', f: ['Bluff chiamato {Lf}'], d: ['Dillo ad alta voce, quello che stai pensando.', 'Lo sai già. Volevo vedere se avevi il coraggio di chiederlo.'] }]],
      indagine: [["Chiedere a chi c'era", '{S} [va|vanno] dai testimoni e [fa|fanno] le domande una per una, senza giri: chi, quando, da che parte.', "Se va bene, c'è una versione dei fatti entro sera. Se va male, chi aveva qualcosa da nascondere adesso sa che si sta cercando.", { p: 'Domande dirette', r: 'Mettere in allarme chi nasconde qualcosa', f: ['Domande fatte in giro {Lf}'], c: 'Un testimone', d: ["Tu c'eri. Dimmi chi, quando e da che parte.", "C'ero. Ma se parlo, non si deve sapere da chi l'hai saputo."] }],
        ['Tornare sul posto', '{S} [torna|tornano] dove è successo e [guarda|guardano] tutto di nuovo, con calma, toccando il meno possibile.', 'Se va bene, salta fuori il dettaglio che nessuno aveva guardato. Se va male, il posto è già stato rimesso in ordine.', { p: 'Domande dirette', r: 'Arrivare tardi', f: ['Sopralluogo fatto {Lf}'], c: 'Chi era sul posto', d: ["Voglio rivedere il posto. Com'è adesso, non come me lo raccontano.", 'Qualcuno ha già messo in ordine. Vedrai meno di quanto speri.'] }]],
      svolta: [['Muoversi per primi', '{S} [sceglie|scelgono] di non aspettare: una decisione netta, adesso, e le conseguenze si vedranno.', "Se va bene, gli altri devono inseguire. Se va male, non c'è un piano di riserva.", D('Ho deciso. Si fa adesso, e delle conseguenze parliamo dopo.', 'Dopo, di solito, si parla soltanto di quelle.')],
        ['Andare dritti al punto', '{S} [punta|puntano] sulla cosa più evidente e ci [va|vanno] incontro senza giri.', "Se va bene, il nodo si scioglie in fretta. Se va male, era un'esca.", D('La cosa è davanti agli occhi. Ci vado incontro.', 'Le cose così evidenti, di solito, le ha messe lì qualcuno.')]] },
    B: {
      scontro: [['Scegliere il terreno', '{S} [rimanda|rimandano] lo scontro di quel tanto che basta per decidere dove e quando avverrà.', "Se va bene, si combatte alle proprie condizioni. Se va male, l'attesa passa per debolezza.", D('Non oggi e non qui. Scelgo io dove.', 'E se loro non aspettano?')],
        ['Dividere il fronte', "Prima delle armi, {S} [cerca|cercano] chi, dall'altra parte, ha più da perdere che da guadagnare.", 'Se va bene, il nemico si presenta dimezzato. Se va male, il messaggio arriva alla persona sbagliata.', D("Dall'altra parte c'è qualcuno che non vuole morire per questo. Voglio parlargli.", 'Trovalo in fretta. E non sbagliare persona.')]],
      fuga: [['Sparire in piena vista', '{S} non [corre|corrono]: [cambia|cambiano] aspetto, compagnia e passo, e [lascia|lasciano] che la caccia prosegua altrove.', 'Se va bene, nessuno cerca più da queste parti. Se va male, basta una faccia che ricorda.', D('Niente corsa. Cambiamo passo, abiti e compagnia.', 'E le facce? Quelle non si cambiano.')],
        ['Comprare un passaggio', '{S} [trova|trovano] qualcuno che conosce una via e ha un prezzo.', "Se va bene, si esce senza rumore. Se va male, il prezzo era doppio: una parte all'andata, l'altra a chi insegue.", D('Conosci una via. Dimmi il prezzo.', 'Il prezzo dipende da chi ti sta cercando.')]],
      negoziato: [['Offrire quello che manca', "{S} [ascolta|ascoltano] prima di parlare e [capisce|capiscono] di cosa l'altra parte ha davvero bisogno.", 'Se va bene, nasce un accordo che conviene a entrambi. Se va male, si è promesso più di quanto si possa dare.', D('Prima di chiedere, voglio capire che cosa vi serve davvero.', 'Ci serve qualcuno che mantenga quello che promette. Sei quella persona?')],
        ["Mettere fretta all'altro", "{S} [fa|fanno] sapere, senza dirlo, che c'è un'altra offerta sul tavolo.", 'Se va bene, le condizioni migliorano di colpo. Se va male, qualcuno va a controllare.', D("Prendetevi il tempo che volete. Io ho anche un'altra porta a cui bussare.", "Un'altra porta. E come si chiama?")]],
      scoperta: [['Capire prima di toccare', "{S} si [ferma|fermano] a osservare, misurare, confrontare: nessuno tocca niente finché non si sa cos'è.", "Se va bene, si evita l'errore che altri hanno già pagato. Se va male, il tempo perso serve a qualcun altro.", D('Nessuno tocca niente. Prima si guarda, si misura, si scrive.', 'E intanto il tempo passa.')],
        ['Chiedere a chi sa', '{S} [porta|portano] la domanda, non la scoperta, a qualcuno che può riconoscerla.', 'Se va bene, arrivano una risposta e un alleato. Se va male, adesso lo sa una persona in più.', D('Non ti dico che cosa ho trovato. Ti chiedo solo se riconosci questo segno.', "Lo riconosco. E adesso voglio sapere dove l'hai visto.")]],
      viaggio: [['La via lunga e sicura', '{S} [sceglie|scelgono] il percorso battuto, con soste, scorta e qualcuno che garantisca il passaggio.', 'Se va bene, si arriva interi e informati. Se va male, si arriva tardi.', D('Prendiamo la strada battuta. Più lunga, ma arriviamo interi.', 'Interi e in ritardo.')],
        ['Viaggiare con chi conviene', '{S} si [aggrega|aggregano] a chi fa già quella strada: una carovana, una scorta, una barca.', 'Se va bene, si passa inosservati e si ascolta molto. Se va male, si ereditano i guai dei compagni di viaggio.', D("Fate la stessa strada. C'è posto per qualcuno in più?", "C'è posto per chi sa stare in fila e non fa domande.")]],
      intrigo: [['Seguire il filo', '{S} [finge|fingono] di non aver capito e [lascia|lasciano] che la trama vada avanti, per vedere fin dove porta.', 'Se va bene, si arriva a chi tira i fili. Se va male, si è complici senza volerlo.', D('Faccio finta di niente. Voglio vedere dove porta.', 'Porta sempre più in alto di quanto pensi.')],
        ['Cambiare un alleato', "{S} [individua|individuano] l'anello debole e gli [offre|offrono] una via d'uscita.", "Se va bene, la trama perde un pezzo dall'interno. Se va male, l'anello debole era un'esca.", D("Tu non c'entri fino in fondo. Ti offro un modo per uscirne.", 'E che cosa vuoi, in cambio di tanta gentilezza?')]],
      perdita: [['Tenere insieme i pezzi', '{S} [mette|mettono] da parte la rabbia e [pensa|pensano] a chi resta: riparo, cure, un piano per domani.', 'Se va bene, il gruppo regge. Se va male, la pista si raffredda.', D('La rabbia dopo. Adesso riparo, cure e un piano per domani.', 'E di chi è stato, quando ne parliamo?')],
        ['Chiedere giustizia a chi può darla', "{S} [porta|portano] il torto davanti a chi ha l'autorità per rispondere.", "Se va bene, c'è un alleato potente. Se va male, c'è un debito con chi non dimentica.", D('Porto il torto davanti a chi deve rispondere. Con i nomi.', 'Chi deve rispondere vorrà qualcosa, per ascoltarti.')]],
      rito: [['Rispettare le forme', '{S} [impara|imparano] le regole di ciò che sta accadendo e le [segue|seguono] alla lettera.', 'Se va bene, si ottiene ascolto. Se va male, anche un errore piccolo viene contato.', D('Dimmi le regole. Le seguo tutte.', 'Tutte. Anche quelle che non ti piaceranno.')],
        ['Trattare con chi officia', '{S} [parla|parlano] con chi guida il rito, non con ciò che viene invocato.', 'Se va bene, si scopre cosa vuole davvero. Se va male, si è stati pesati e trovati utili.', D('Non parlo con quello che chiamate. Parlo con te.', 'È la scelta più prudente. Non per questo la più sicura.')]],
      soglia: [['Offrire le mani', '{S} non [chiede|chiedono] ospitalità: [offre|offrono] lavoro. [Dice|Dicono] {Ga} che cosa [sa|sanno] fare{COMP} e [propone|propongono] di cominciare oggi stesso, sotto gli occhi di chi vuole controllare.', "Se va bene, si entra come braccia che servono e non come bocche da sfamare. Se va male, l'offerta diventa un obbligo: si resta finché il lavoro non è finito.", { p: 'Mani utili', r: 'Impegnarsi: una promessa da mantenere', f: ['Ingresso in cambio di lavoro {Lf}', 'Lavoro promesso {Lf}'], d: 'sogliaB' }],
        ['Farsi mettere alla prova', '{S} [propone|propongono] {Ga} un patto semplice: un giorno di lavoro{COMP} prima di qualunque risposta, e poi decida chi comanda.', 'Se va bene, a garantire sono i fatti e non le parole. Se va male, un giorno diventa una settimana, e intanto si resta fuori dai recinti.', { p: 'Mani utili', r: 'Impegnarsi: restare in prova più del previsto', f: ['In prova {Lf}'], d: 'sogliaB' }]],
      dialogo: [['Ascoltare prima', "{S} [lascia|lasciano] parlare {G}: una domanda ogni tanto, molta pazienza, e l'attenzione a quello che viene evitato.", 'Se va bene, si capisce che cosa vuole chi parla prima di dover dire che cosa si vuole. Se va male, si esce sapendo molto e senza aver chiesto niente.', { p: 'Ascolto', r: 'Uscire senza aver chiesto niente', f: ['Confidenza ricevuta {Gda}'], d: ['Racconta tu. Io non ho fretta.', 'È la prima volta, da un pezzo, che qualcuno me lo dice.'] }],
        ['Dare qualcosa per avere qualcosa', '{S} [comincia|cominciano] da un pezzo vero della propria storia, e [aspetta|aspettano] che {G} <ricambi|ricambino>.', 'Se va bene, la fiducia comincia alla pari. Se va male, si è consegnato un pezzo di sé a chi non ha dato niente.', { p: 'Scambio', r: 'Esporsi senza avere niente in cambio', f: ['Confidenza scambiata {Gcon}'], d: ['Comincio io: ti dico una cosa vera di me. Poi tocca a te.', 'È un modo onesto di cominciare. Sentiamo.'] }]],
      riposo: [['Dividere i compiti', "{S} [passa|passano] da un fuoco all'altro, [chiede|chiedono] di che cosa c'è bisogno e [mette|mettono] in comune quello che [ha|hanno]: mani, provviste, un mestiere.", 'Se va bene, ci si fa conoscere da tutti in una sera. Se va male, si è promesso a troppi.', { p: 'Cura e scambio', r: 'Promettere a troppi', f: ['Un posto tra i fuochi {Lf}'], d: ["Di che cosa c'è bisogno, qui? Metto in comune quello che ho.", 'Di tutto. Siediti, intanto: si chiede meglio da seduti.'] }],
        ['Curare, riparare, sistemare', '{S} [usa|usano] la sosta per rimettere a posto ciò che il viaggio ha consumato: persone, attrezzi, provviste. Chi passa a guardare trova qualcuno con cui parlare.', 'Se va bene, domani si riparte più solidi. Se va male, il tempo speso qui manca altrove.', { p: 'Cura e scambio', r: 'Perdere tempo che serviva altrove', f: ['Sosta ben spesa {Lf}'], d: ['Fammi vedere quella ferita. E dopo, quegli attrezzi.', 'Fai con calma. Stanotte non andiamo da nessuna parte.'] }]],
      tensione: [['Abbassare i toni', '{S} [fa|fanno] un passo indietro, uno solo, e [offre|offrono] {Ga} un modo di uscirne senza perdere la faccia.', 'Se va bene, la tensione cala e resta un debito di cortesia. Se va male, il passo indietro viene contato come resa.', { p: 'Distensione', r: 'Passare per deboli', f: ['Tregua di parole {Gcon}'], d: ['Faccio un passo indietro. Uno. Adesso tocca a te.', 'Un passo. Va bene. Ma non dimentico quello che è stato detto.'] }],
        ['Portare un testimone', "{S} [sposta|spostano] la discussione dove c'è chi può ascoltare e ricordare: davanti a terzi, certe cose non si dicono.", 'Se va bene, {G} <deve|devono> misurare le parole. Se va male, adesso lo sanno tutti.', { p: 'Distensione', r: 'Rendere pubblica la lite', f: ['Discussione davanti a testimoni {Lf}'], d: ['Queste cose diciamocele davanti a qualcuno che ascolta.', 'Hai paura di restare senza testimoni?'] }]],
      indagine: [['Mettere in fila i fatti', '{S} [raccoglie|raccolgono] quello che già si sa, lo [mette|mettono] in ordine e [cerca|cercano] il punto in cui due racconti non combaciano.', 'Se va bene, basta una sola domanda, quella giusta. Se va male, si costruisce una storia ordinata e sbagliata.', { p: 'Metodo', r: 'Una storia ordinata e sbagliata', f: ['Due versioni che non combaciano'], c: 'Un testimone', d: ['Ripetimi quello che hai detto ieri, con le stesse parole.', 'Con le stesse parole non lo so ridire. È un problema?'] }],
        ['Farsi aiutare da chi conosce il posto', '{S} [cerca|cercano] chi sa come funzionano le cose {L}: orari, abitudini, chi passa e chi no.', "Se va bene, l'indagine prende una scorciatoia. Se va male, chi aiuta ha una sua idea di chi debba risultare colpevole.", { p: 'Metodo', r: 'Fidarsi della persona sbagliata', f: ['Un informatore {Lf}'], c: 'Chi conosce il posto', d: ['Tu sai come gira questo posto: chi passa, a che ora, da dove.', 'Lo so. E so anche che non conviene dirlo a tutti.'] }]],
      svolta: [['Prendere tempo', '{S} [rallenta|rallentano] tutto: una domanda in più, un passo di lato, finché il quadro non è chiaro.', 'Se va bene, si sceglie sapendo. Se va male, sceglie qualcun altro.', D('Una domanda ancora, prima di decidere.', 'Fanne una sola. Il tempo non è tuo.')],
        ['Trovare un alleato', '{S} [cerca|cercano] chi ha lo stesso problema e un buon motivo per risolverlo.', 'Se va bene, il peso si divide. Se va male, anche il segreto.', D('Abbiamo lo stesso problema. In due costa la metà.', 'Dammi una ragione per fidarmi, e ne riparliamo.')]] },
    C: {
      scontro: [['Il colpo che non arriva', 'Proprio quando tutto è pronto, chi doveva attaccare si ferma. {S} [resta|restano] con le armi in mano e una domanda.', 'Se si indaga, si scopre perché. Se si approfitta, lo si scopre dopo, e peggio.', D('Si sono fermati. Perché si sono fermati?', 'Non lo so. Ed è questo che non mi piace.')],
        ['Un terzo entra in campo', 'Lo scontro viene interrotto da qualcuno che nessuna delle due parti aveva messo in conto.', 'Se lo si ascolta, cambia chi è il nemico. Se lo si ignora, i nemici diventano due.', D('E quello chi è?', 'Non è dei nostri. E a guardare loro, nemmeno dei loro.')]],
      fuga: [['La porta lasciata aperta', "La via di fuga c'è, ed è troppo comoda: qualcuno l'ha preparata. {S} [deve|devono] decidere se fidarsi.", "Se la si prende, si esce e si resta in debito con uno sconosciuto. Se la si rifiuta, bisogna trovarne un'altra adesso.", D('È troppo facile. Qualcuno ci ha lasciato la strada.', 'Allora qualcuno vorrà essere ringraziato.')],
        ['Chi insegue chi', "{S} si [accorge|accorgono] che l'inseguitore non vuole fermare nessuno: vuole vedere dove porta la fuga.", 'Se lo si semina, la meta resta segreta. Se lo si lascia fare, si può capire per conto di chi lavora.', D('Non ci vuole prendere. Ci vuole seguire.', 'Allora decidiamo noi dove lo portiamo.')]],
      negoziato: [["L'offerta che nessuno ha chiesto", 'Al tavolo compare una proposta che non viene da nessuna delle due parti. Solo {S} [sembra|sembrano] accorgersene.', "Se la si accetta, si scopre chi l'ha fatta. Se la si smaschera, quel qualcuno sparisce con ciò che ha già sentito.", D("Questa proposta non l'ha fatta nessuno di noi. Da dove arriva?", 'Da qualcuno che sa già troppo di tutti e due.')],
        ['La parola sbagliata', 'Durante la trattativa qualcuno usa un nome che non dovrebbe conoscere.', 'Se lo si fa notare, la maschera cade davanti a tutti. Se si tace, si ha un vantaggio che dura poco.', D('Hai appena detto un nome che non dovresti conoscere.', 'Ho detto molte cose. Quale ti ha colpito?')]],
      scoperta: [['Non è la prima volta', "Ciò che è stato trovato porta segni recenti: qualcuno è passato di qui prima, e ha lasciato tutto com'era.", 'Se si cerca chi è stato, si trova un rivale o un custode. Se si prosegue, si prosegue osservati.', D('Qualcuno è stato qui prima. E ha rimesso tutto a posto.', 'Chi rimette a posto vuole tornare.')],
        ['Risponde', 'La scoperta non è inerte: reagisce alla presenza {Sdi}, in un modo che nessuna storia raccontava.', 'Se ci si avvicina, si impara qualcosa di vero e di pericoloso. Se ci si allontana, la cosa resta sveglia.', D("Si è mosso. Dimmi che l'hai visto anche tu.", "L'ho visto. Preferivo di no.")]],
      viaggio: [['La strada cambia', "Il percorso non corrisponde più a quello che si sapeva: un segnale spostato, un ponte che non c'era, un sentiero troppo nuovo.", 'Se lo si segue, porta dove qualcuno vuole. Se lo si evita, il viaggio si allunga in terre che nessuno conosce.', D("Questo sentiero ieri non c'era.", "O c'era, e qualcuno voleva che non lo vedessimo.")],
        ['Compagni di strada', 'Lungo il cammino qualcuno si affianca {Sa} con una storia che regge quasi del tutto.', 'Se lo si tiene vicino, prima o poi il resto della storia viene fuori. Se lo si allontana, va a raccontarla altrove.', D('La tua storia regge quasi tutta. È il quasi che mi interessa.', "Camminiamo ancora un po'. Il resto viene da solo.")]],
      intrigo: [['Il messaggio per qualcun altro', 'Nelle mani {Sdi} finisce un messaggio destinato ad altri.', 'Se lo si consegna, si diventa parte del gioco. Se lo si tiene, qualcuno si accorge che manca.', D('Questo non era per me.', 'No. Ma adesso lo hai letto.')],
        ['Il traditore non tradisce', 'Chi sembrava colpevole sta proteggendo qualcosa, e lo fa da più tempo di quanto esista la trama.', "Se gli si crede, bisogna cambiare bersaglio. Se non gli si crede, si perde l'unico che sapeva.", D('Non stai tradendo nessuno. Stai proteggendo qualcosa.', 'Da più tempo di quanto tu ne abbia passato a sospettare di me.')]],
      perdita: [['Quello che manca', 'In mezzo a ciò che è andato perduto manca una cosa che non poteva sparire da sola.', 'Se la si cerca, la perdita diventa una pista. Se la si ignora, qualcuno conta proprio su questo.', D('Manca una cosa. Non si è persa da sola.', 'Allora qualcuno è tornato a prenderla.')],
        ["Un'ultima parola", "Chi non c'è più ha lasciato qualcosa: un oggetto, una frase, un nome detto alla persona sbagliata.", 'Se la si segue, porta a un luogo preciso. Se la si rivela, non tutti la prendono bene.', D("Ha lasciato un nome. L'ha detto a te?", "L'ha detto a me. Non so se dovevo sentirlo io.")]],
      rito: [["Risponde qualcos'altro", 'Il rito funziona, ma non si rivolge a ciò che tutti credono.', "Se si resta ad ascoltare, si impara un nome. Se si spezza il cerchio, la cosa ricorda chi l'ha fatto.", D('Funziona. Ma non sta parlando con chi credete.', 'Allora smetti di ascoltare.')],
        ['Il segno su chi guarda', "A cose finite, {S} [porta|portano] addosso un segno che prima non c'era.", 'Se lo si nasconde, cresce in silenzio. Se lo si mostra, qualcuno lo riconosce.', D("Guarda qui. Prima non c'era.", "Coprilo. E dimmi chi altro l'ha visto.")]],
      soglia: [['Fare un nome', '{S} [chiede|chiedono] il passaggio senza parlare di sé: [fa|fanno] {Ga} il nome {RIFdi}, e [aspetta|aspettano] di vedere che effetto fa.', 'Se quel nome qui vale, la porta si apre e si entra sotto la sua garanzia. Se non vale, o vale troppo, adesso {G} <vuole|vogliono> sapere che legame ci sia davvero.', { p: 'Un nome come chiave', r: 'Dipendere da altri: quel nome può aprire o chiudere', f: ['Passaggio chiesto {RIFf}'], d: 'sogliaC' }],
        ['Lasciare che parli un nome', '{S} non [spiega|spiegano] e non [promette|promettono]: [sostiene|sostengono] che il nome {RIFdi} basti a spiegare la visita, e non [aggiunge|aggiungono] altro.', 'Se il nome regge, nessuno fa altre domande. Se non regge, il silenzio pesa come una colpa.', { p: 'Un nome come chiave', r: 'Dipendere da altri: restare senza parole proprie', f: ['Entrata {RIFg}'], d: 'sogliaC' }]],
      dialogo: [['Quello che non viene detto', "Nel mezzo della conversazione {S} [nota|notano] l'argomento che {G} <aggira|aggirano> ogni volta, e [decide|decidono] di restarci vicino senza nominarlo.", 'Se lo si lascia venire a galla, la conversazione cambia senso. Se lo si forza, si chiude.', { p: 'Sottotesto', r: 'Toccare un punto scoperto', f: ['Argomento evitato {Gda}'], d: ["C'è un argomento a cui giri intorno da quando parliamo.", "E c'è un motivo, se ci giro intorno."] }],
        ["Parlare d'altro", '{S} [porta|portano] il discorso su una cosa in apparenza lontana, e [guarda|guardano] come <reagisce|reagiscono> {G}.', 'Se la reazione arriva, si è trovato il punto. Se non arriva, si è almeno parlato da persone e non da parti.', { p: 'Sottotesto', r: 'Girare a vuoto', f: ['Qualcosa di non detto {Gcon}'], d: ["Lasciamo stare. Dimmi invece com'era questo posto, prima.", "Prima di che cosa? Qui, di prima, ce n'è più d'uno."] }]],
      riposo: [['La storia attorno al fuoco', 'A fuoco basso qualcuno racconta una storia che riguarda questo posto. {S} [riconosce|riconoscono] un dettaglio che non dovrebbe essere lì.', 'Se si chiede, il racconto si allunga in una direzione precisa. Se si tace, la storia torna al prossimo bivacco.', { p: 'Attenzione', r: 'Sapere una cosa che non si cercava', f: ['Storia sentita attorno al fuoco {Lf}'], c: 'Chi racconta', d: ["Aspetta. Quel dettaglio, nella storia: dove l'hai sentito?", 'Da mia nonna. E lei diceva di averlo visto.'] }],
        ['Chi non dorme', 'Durante la notte {S} si [accorge|accorgono] che qualcun altro è sveglio, e non per fare la guardia.', 'Se ci si avvicina, comincia una conversazione che di giorno non ci sarebbe stata. Se si finge di dormire, si vede dove va.', { p: 'Attenzione', r: 'Vedere quello che non si doveva', f: ['Incontro notturno {Lf}'], c: 'Chi non dorme', d: ['Nemmeno tu dormi.', 'Dormo poco, e di giorno parlo meno. Siediti, se vuoi.'] }]],
      tensione: [['La ragione vera', "Sotto le parole dure {Gdi} c'è una paura precisa. {S} la [intravede|intravedono], e [deve|devono] decidere se nominarla.", 'Se la si nomina con rispetto, la lite perde il suo motivo. Se la si usa come arma, non viene dimenticata.', { p: 'Lettura', r: 'Sbagliare lettura, e peggiorare le cose', f: ['Il motivo nascosto della lite'], d: ["Tu non ce l'hai con me. Hai paura di qualcosa, e non sono io.", 'Bada a quello che credi di aver capito.'] }],
        ['Qualcuno interrompe', 'Prima che la discussione degeneri arriva una voce da fuori: una notizia, una chiamata, qualcosa che riguarda tutti e due.', 'Se la si segue insieme, la lite resta in sospeso. Se la si ignora, torna più dura.', { p: 'Lettura', r: 'Lasciare la lite a metà', f: ['Lite lasciata in sospeso {Gcon}'], d: ['Hai sentito? Questa riguarda tutti e due.', 'Riguarda tutti. Finiamo dopo.'] }]],
      indagine: [["L'indizio che non c'entra", "Tra le cose raccolte ce n'è una che non appartiene a questa storia. {S} [decide|decidono] di non scartarla.", "Se la si segue, l'indagine si sdoppia. Se la si mette da parte, torna quando non serve più.", { p: 'Intuito', r: 'Inseguire due storie insieme', f: ['Indizio fuori posto {Lf}'], c: 'Un compagno', d: ["Questo non c'entra con il resto. Per questo lo tengo.", "O c'entra, e stiamo guardando la storia sbagliata."] }],
        ['Qualcuno vuole essere trovato', 'Le tracce sono troppo leggibili: qualcuno le ha lasciate apposta, e {S} [deve|devono] capire per chi.', "Se le si segue, si arriva dove quel qualcuno vuole. Se le si ignora, si perde l'unica pista.", { p: 'Intuito', r: 'Seguire la pista di qualcun altro', f: ['Tracce lasciate apposta'], c: 'Un compagno', d: ['Sono tracce troppo facili. Qualcuno vuole che le seguiamo.', 'La domanda è chi deve arrivare in fondo: noi, o qualcun altro.'] }]],
      svolta: [['Il dettaglio fuori posto', 'Nel mezzo di tutto, {S} [nota|notano] una cosa piccola che non dovrebbe essere lì.', 'Se la si segue, la scena cambia senso. Se la si lascia, torna più tardi, più grande.', D('Aspetta. Questo non dovrebbe essere qui.', "Sono sempre cose da niente, all'inizio.")],
        ['Arriva qualcuno', 'Prima che si possa decidere, si presenta chi nessuno aspettava, con una richiesta urgente.', 'Se lo si aiuta, la strada devia. Se lo si respinge, resta un conto aperto.', D('Chi sei, e perché proprio adesso?', 'Perché dopo sarebbe tardi. Mi serve aiuto, e mi serve subito.')]] } };
  const POSTURA = { A: ['Diretta', 'Alto e immediato'], B: ['Tattica', 'Rimandato: il conto arriva dopo'], C: ['Imprevista', 'Incerto: cambia il senso della scena'] };

  // Dialoghi alla soglia: presentazione, replica di chi sorveglia (secondo diffidenza ed epoca), seconda battuta, risposta.
  // x: N nome, gruppo (nessun nome proprio), eta, P passato, io (il presente in prima persona), so (cosa sa fare), per, rif, E epoca, dif 0 aperta / 1 cauta / 2 dura.
  const SOGLIA = {
    sogliaA: x => { const anni = x.eta != null && x.eta >= 90, g = x.gruppo, ctrl = g ? x.E.ctrlP : x.E.ctrl;
      return [
        ['L', g ? (x.v ? 'Chiediamo di entrare, e vi diciamo subito chi siamo.' : 'Diciamo chi siamo e che cosa cerchiamo. Poi decidete voi.')
          : `${x.v ? 'Chiedo di entrare, e vi dico subito chi sono. ' : ''}Mi chiamo ${x.N}.${x.eta != null ? ` Ho ${x.eta} anni${x.eta >= 100 ? ', e non è un modo di dire.' : '.'}` : ''}${x.P ? ` Un tempo ero ${x.P}; ho smesso.` : ''}${x.io ? ` Oggi ${x.io}.` : ''}${x.v ? '' : ' Chiedo di entrare.'}`],
        ['C', x.dif === 0 ? `${x.E.saluto}${g ? '' : ', ' + x.N}.${anni ? ` ${x.eta} anni: allora sai già come funziona una porta.` : ''} ${ctrl}, e poi si entra.`
          : x.dif === 1 ? `${g ? 'Restate dove siete.' : 'Resta dove sei.'}${x.P && !g ? ` Ex ${x.P}: qui ne arrivano tanti che hanno smesso, meno quelli che hanno smesso davvero.` : anni ? ` ${x.eta} anni, dici: allora sai perché chiedo.` : ''} ${ctrl}.`
            : `Mani dove posso vederle. ${g ? 'I nomi me li ripetete quando ve li chiedo io' : 'Il nome me lo ripeti quando te lo chiedo io'}. ${ctrl}.`],
        ['L', g ? 'Non abbiamo fretta. Controllate pure quello che volete.' : `Sono qui per ${x.per}, non per altro. Controlla pure quello che vuoi.`],
        ['C', x.dif === 0 ? (g ? 'Si entra. Prima di sistemarvi, chiedete di chi comanda.' : 'Si entra. Prima di sistemarti, chiedi di chi comanda.')
          : x.dif === 1 ? `${g ? 'Aspettate' : 'Aspetta'} qui. ${x.E.avviso}: decide chi comanda, non io.` : `${g ? 'Non vi muovete' : 'Non ti muovi'} finché non torna qualcuno con una risposta. ${x.E.avviso}.`]]; },
    sogliaB: x => { const anni = x.eta != null && x.eta >= 90, g = x.gruppo, ctrl = g ? x.E.ctrlP : x.E.ctrl;
      return [
        ['L', g ? (x.v ? 'Vi serve gente che lavora? Eccoci. Non chiediamo altro che cominciare.' : 'Non chiediamo un posto gratis. Sappiamo lavorare: dite voi che cosa serve.')
          : x.v ? `Vi serve gente che lavora? ${x.so}. Non chiedo altro che cominciare.` : `Non chiedo un letto. ${x.so}. Ditemi che cosa c'è di rotto.`],
        ['C', x.dif === 0 ? `Di rotto c'è quasi tutto.${anni ? ` Con ${x.eta} anni sulle spalle, però?` : g ? ' E in cambio che cosa volete?' : ' E in cambio che cosa vuoi?'}`
          : x.dif === 1 ? `Alla porta tutti sanno fare qualcosa.${anni ? ` E con ${x.eta} anni sulle spalle?` : ' Perché proprio qui?'}`
            : `Non ho chiesto che cosa ${g ? 'sapete' : 'sai'} fare. ${ctrl}.`],
        ['L', `${anni && x.dif < 2 ? 'Gli anni li ho, e mi hanno insegnato il mestiere. ' : ''}${g ? 'Metteteci' : 'Mettetemi'} alla prova: un giorno di lavoro, sotto gli occhi di chi volete. Poi decidete.`],
        ['C', x.dif === 0 ? "Un giorno. Si comincia all'alba, e si mangia dopo aver lavorato." : x.dif === 1 ? `Un giorno, e senza ${g ? 'muovervi' : 'muoverti'} di un passo se non c'è qualcuno accanto. ${x.E.avviso}.` : `Non decido io. ${x.E.avviso}, e fino ad allora ${g ? 'restate' : 'resti'} fuori.`]]; },
    sogliaC: x => { const r = x.rif, g = x.gruppo, ctrl = g ? x.E.ctrlP : x.E.ctrl, qui = g ? 'che siamo qui' : `che c'è ${x.N}`;
      const apre = !r ? (g ? (x.v ? 'Non vi chiediamo di fidarvi. Chiedete in giro se qualcuno aspetta visite.' : 'Qui dentro qualcuno ci conosce. Fate girare la voce che siamo arrivati.') : x.v ? `Non vi chiedo di fidarvi di me. Chiedete in giro se il nome ${x.N} dice qualcosa a qualcuno.` : `Qui dentro c'è qualcuno che mi conosce. Fate girare il mio nome: ${x.N}.`)
        : r.autorita ? (x.v ? `Portate una parola a chi risponde ${r.a}: dite ${qui}.` : `Chiedo di parlare con chi risponde ${r.a}. Fate sapere ${qui}.`) : x.v ? `Portate una parola ${r.a}: dite ${qui}.` : `Cerco ${r.il}. Fate sapere ${qui}.`;
      const nome = r ? maiuscola(r.il) : '';
      return [
        ['L', apre],
        ['C', !r ? (x.dif === 2 ? `E io dovrei crederci? ${ctrl}.` : 'E se qui dentro non risponde nessuno?')
          : x.dif === 0 ? `${nome}. È un nome che qui apre. ${g ? 'Aspettate' : 'Aspetta'}.` : x.dif === 1 ? `${nome}? Quel nome lo fanno in tanti. Che legame ${g ? 'avete' : 'hai'} con ${r.il}?` : `Quel nome qui non si dice ad alta voce. Chi ${g ? 'vi' : 'ti'} manda?`],
        ['L', !r ? (g ? 'Allora avremo chiesto per niente, e riprendiamo la strada.' : 'Allora avrò chiesto per niente, e riprendo la strada.') : x.dif === 0 ? (g ? 'Aspettiamo. Non abbiamo altro da chiedere.' : 'Aspetto. Non ho altro da chiedere.') : x.dif === 1 ? 'Abbastanza da chiedere a voce, non abbastanza da pretendere.' : (g ? 'Non ci manda nessuno. Quel nome lo conosciamo per ragioni nostre.' : 'Non mi manda nessuno. Quel nome lo conosco per ragioni mie.')],
        ['C', x.dif === 2 ? `Lo vedremo. ${x.E.avviso}.` : !r ? `${g ? 'Aspettate' : 'Aspetta'} qui. ${x.E.avviso}.` : `Allora si chiede. ${g ? 'Restate' : 'Resta'} qui: se il nome regge, torno io.`]]; } };

  // Ritratto del protagonista: una sola sfaccettatura per strada, cosi' le tre strade non ripetono la stessa frase.
  // Il presente (eta', che cosa fa oggi) viene prima; il passato resta sottotesto finche' la scena non e' tesa.
  function ritratti(ctx) {
    const p = ctx.prof, N = ctx.lead && ctx.lead.nome, out = []; if (!p || !N) return out;
    const pop = p.pop, chi = pop && (pop.sottorazza || !p.natura) ? `${N}, ${pop.forme.di},` : p.natura ? `${N}, ${p.natura},` : N;
    if (p.eta != null && p.fase) out.push({ id: 'eta', per: 'A', et: N + ': ' + p.eta + ' anni, ' + pop.nome, x: p.fase === 'giovane' ? `${N} ha ${p.eta} anni, pochi per ${pop.forme.il}: ha ancora la fretta di chi deve dimostrare tutto.`
      : p.fase === 'pieno' ? `${N} ha ${p.eta} anni, il pieno delle forze per ${pop.forme.il}: sa che cosa rischia e che cosa vale.` : `${N} ha ${p.eta} anni, tanti anche per ${pop.forme.il}: ha già visto come vanno a finire le cose fatte in fretta.` });
    else if (p.eta != null) out.push({ id: 'eta', per: 'A', et: N + ': ' + p.eta + ' anni', x: p.eta >= 100 ? `${chi} ha ${p.eta} anni: ha già visto finire male le cose fatte in fretta, e non ha più niente da dimostrare.`
      : p.eta >= 60 ? `${chi} ha ${p.eta} anni e la calma di chi ha già visto come vanno a finire le cose fatte in fretta.` : p.eta >= 25 ? `${chi} ha ${p.eta} anni: abbastanza per sapere che cosa rischia.` : `${chi} ha ${p.eta} anni e la fretta di chi deve ancora dimostrare tutto.` });
    else if (p.longevo) out.push({ id: 'eta', per: 'A', et: N + ': longevità', x: `${chi} ha più anni di quanti ne mostri, e li usa.` });
    if (p.oggi && !p.daRuolo) out.push({ id: 'oggi', per: 'B', et: N + ': oggi', x: `Quello che ${N} è adesso conta più di quello che è stato: ${minuscola(p.oggi)}.` });
    if (p.passato) out.push(ctx.livello >= 2 ? { id: 'passato', per: 'A', et: N + ': passato', x: /^(?:non )?(?:era|\p{L}+[aei]va)(?!\p{L})/iu.test(p.passato) ? `Un tempo ${N} ${p.passato}: non si dimentica, e adesso serve.` : `Quello che ${N} ha imparato come ${p.passato} non si dimentica, e adesso serve.` }
      : { id: 'passato', per: 'C', et: N + ': passato (sottotesto)', x: `Del passato di ${N} (${p.passato}) qui nessuno ha bisogno di sapere niente, finché non è ${N} a parlarne.` });
    // Il popolo: natura della sottorazza e luogo della scena. Entra nella prima strada rimasta senza ritratto.
    if (pop && (pop.gente || pop.tratti)) { const libera = ['B', 'C', 'A'].find(k => !out.some(o => o.per === k));
      if (libera) { const l = ctx.luogo || {}, ml = l.map && l.map.luogo, blob = norm([l.nome, ml && [ml.bioma, ml.descr, ml.monti ? 'monti' : '', ml.tipo === 'cave' ? 'caverna' : ''].join(' '), l.card && [l.card.sommario, l.card.testo].join(' '), ctx.scena && ctx.scena.momento].filter(Boolean).join(' '));
        const casa = !!pop.re && pop.re.test(blob), fuori = !!pop.re && !casa && NATURE.some(x => x[0] !== pop.natura && x[2].test(blob));
        out.push({ id: 'popolo', per: libera, et: N + ': ' + pop.nome + (pop.naturaNome ? ' (natura ' + pop.naturaNome.toLowerCase() + ')' : ''),
          x: pop.gente ? `${N} è ${pop.forme.di}, ${pop.gente}` + (casa ? `: ${pop.casa} si muove come a casa.` : fuori ? ': qui è fuori dal suo elemento, e chi guarda se ne accorge.' : '.') : `${N} è ${pop.forme.di}: ${minuscola(pop.tratti)}.` }); } }
    return out;
  }

  const APERTURE_LUTTO = ['{Lx} le voci si abbassano da sole.', '{Lx} per un momento nessuno ha fretta.', '{Lx} contano i gesti piccoli, quelli che si fanno quando le parole non bastano.'];
  const APERTURE_CALME = ['{Lx} nessuno parla più del necessario.', '{Lx} chi arriva viene guardato prima di essere salutato.', '{Lx} le parole si pesano una per una.'];
  const FULCRO = { A: 'Il bersaglio è chiaro: {F}.', B: 'La leva su cui fare forza {E} {F}.', C: 'E di mezzo, ancora una volta, {C} {F}.' };
  const FULCRO_CALMO = { A: 'Al centro di tutto {C} {F}.', B: 'La leva su cui fare forza {E} {F}.', C: 'E di mezzo, ancora una volta, {C} {F}.' };
  // Conto aperto fra due presenti: le tre strade nascono da quel torto. {CONTO} è il fatto preciso (dalla scena o dalle schede), {VINCa}/{VINCb} il vincolo che li tiene insieme,
  // {DETc} il dettaglio notato, {TERZO} chi altro è lì. dr = dialogo fra i due.
  const RANCORE = {
    A: [['Dirlo in faccia', '{X} non lascia passare altro tempo: va da {Y} e lo dice, senza abbassare gli occhi. {CONTO} Da {Y} vuole sentire una cosa sola: da che parte stava, e da che parte sta adesso.{VINCa}', 'Se va bene, la verità esce prima che serva fidarsi alla cieca. Se va male, {X} e {Y} restano insieme da nemici dichiarati.', { p: 'A viso aperto', r: 'Rompere prima di aver capito', f: ['Conto messo in chiaro tra {X} e {Y}'], dr: 'faccia' }],
      ['Chiedere conto davanti a tutti', "{X} si mette davanti a {Y} e chiede conto a voce alta, perché chi c'è senta. {CONTO} Non cerca vendetta, non ancora: vuole che {Y} lo dica con la sua bocca.{VINCa}", 'Se va bene, {Y} risponde e il conto ha finalmente una faccia. Se va male, la risposta è peggio del silenzio, e ci sono testimoni.', { p: 'Accusa aperta', r: 'Testimoni che non si possono più togliere', f: ['Chiesto conto a {Y} davanti a tutti'], dr: 'conto' }]],
    B: [['Un patto a tempo', '{X} tiene il conto per sé e propone a {Y} una regola. {VINCb} {CONTO} {X} mette le condizioni una per una e aspetta che {Y} le ripeta.', 'Se va bene, {X} e {Y} hanno una regola che regge finché serve. Se va male, il patto vale solo finché conviene a tutti e due.', { p: 'Tregua a condizioni', r: 'Un conto rimandato cresce', f: ['Tregua a tempo tra {X} e {Y}', 'Conto da riaprire tra {X} e {Y}'], dr: 'patto' }],
      ['Farsi pagare il debito', '{X} non chiede scuse: chiede a {Y} qualcosa in cambio. {CONTO} Un debito così non si cancella, ma si può cominciare a pagarlo: {X} dice che cosa vuole, e lo vuole adesso.{VINCa}', 'Se va bene, {Y} accetta e il rancore diventa un credito da riscuotere. Se va male, {Y} rifiuta, e adesso sa quanto vale per {X}.', { p: 'Il rancore come leva', r: 'Dare un prezzo a ciò che non ne ha', f: ['{Y} in debito con {X}'], dr: 'debito' }]],
    C: [['Tacere e guardare', '{X} non dice niente. {DETc}Lascia che sia {Y} ad accorgersi dello sguardo e a decidere se rompere il silenzio. {CONTO}{TERZO}', 'Se va bene, è {Y} a scoprirsi, e dice più di quanto {X} avrebbe ottenuto chiedendo. Se va male, il silenzio dura fino al momento peggiore per romperlo.', { p: 'Silenzio', r: 'Che parli qualcun altro al posto suo', f: ['{X} sa, e non lo ha detto'], dr: 'silenzio' }],
      ['Raccontare invece di accusare', '{X} fa la cosa che {Y} non si aspetta: non accusa, racconta. {DETc}Dice che cosa si vedeva dalla sua parte, e lascia a {Y} il resto. {CONTO}{TERZO}', 'Se va bene, {Y} riempie i vuoti e viene fuori un pezzo che non stava in nessuna versione. Se va male, {Y} capisce quanto {X} non sa, e se ne serve.', { p: 'Racconto', r: 'Mostrare quanto poco si sa', f: ['Due versioni della stessa storia'], dr: 'racconto' }]] };
  // Battute del conto aperto. v: quel («quel bracciale»), cosa (la cosa che il dettaglio vuol dire), gbdi («della Guardia dei Bastioni»), bx/by (chi parla per frasi corte), T (un terzo presente), tb (terzo bonario).
  const DIALOGHI_CONTO = {
    faccia: v => [['X', v.quel ? maiuscola(v.quel) + '. So da dove viene.' : v.gbdi ? 'Tu sei ' + v.gbdi + '. Lo so.' : 'So chi sei. E tu sai chi sono io.'],
      ['Y', v.by ? 'Lo porto da allora. Chiedi.' : 'Lo porto da allora, e non lo nascondo. Chiedi quello che devi chiedere.'],
      ['X', v.cosa ? maiuscola(v.cosa) + '. Tu da che parte stavi?' : 'Io non ho dimenticato niente. Tu da che parte stavi?'],
      ['Y', 'Dalla mia. Decidi tu se è una risposta che puoi sopportare.']],
    conto: v => [['X', v.gbdi ? 'Davanti a tutti: tu sei ' + v.gbdi + '. Dillo tu, che cosa vuol dire.' : "Davanti a tutti: dillo tu, che cosa c'è tra noi."],
      ['Y', v.by ? 'Lo sai già. Non mi serve un pubblico.' : 'Vuol dire quello che sai già. Non mi serve un pubblico per ammetterlo.'],
      ['X', v.cosa ? maiuscola(v.cosa) + '. Voglio sentirlo dalla tua bocca.' : 'Voglio sentirlo dalla tua bocca, non da quella degli altri.'],
      ['Y', 'Allora ascolta bene, perché lo dico una volta sola.']],
    patto: v => [['X', v.bx ? 'Prima quello che va fatto. Poi il conto.' : 'Prima quello che va fatto, poi il conto. Sono queste le regole.'],
      ['Y', 'Dille.'],
      ['X', "Nessuno dei due resta alle spalle dell'altro. E quando è finita ne riparliamo: tu e io."],
      ['Y', 'Accetto la prima. Per la seconda, vedremo chi dei due avrà ancora voglia di parlare.']],
    debito: v => [['X', v.bx ? 'Niente scuse. Voglio qualcosa che costi.' : 'Non voglio le tue scuse. Voglio qualcosa che costi.'],
      ['Y', "Di' il prezzo."],
      ['X', 'Comincia da questo: quando te lo chiedo, tu ci sei. Senza domande.'],
      ['Y', 'Una volta. Poi il conto lo rifacciamo insieme.']],
    silenzio: v => [['Y', v.quel ? 'Lo stai guardando da un pezzo. ' + maiuscola(v.quel) + '.' : 'Mi stai guardando da un pezzo.'],
      ['X', "Guardo quello che c'è da guardare."],
      ['Y', 'Se hai una domanda, falla adesso. Dopo non avrò tempo per risponderti bene.'],
      ['X', 'Non ho domande. Ho memoria.']].concat(v.T ? [['T', v.tb ? 'Con calma, voi due. Io da qui non mi muovo.' : 'Quando avete finito, io sono qui.']] : []),
    racconto: v => [['X', v.cosa ? 'Ti dico che cosa ho visto io. ' + maiuscola(v.cosa) + '.' : 'Ti dico che cosa ho visto io, dalla mia parte.'],
      ['Y', "Non te l'ho chiesto."],
      ['X', 'Lo so. Ascolta lo stesso, e poi dimmi che cosa manca.'],
      ['Y', 'Manca quasi tutto. Ma non è il momento, e lo sai anche tu.']].concat(v.T ? [['T', v.tb ? 'Con calma, voi due. Io da qui non mi muovo.' : 'Quando avete finito, io sono qui.']] : []) };
  // Come si dice un fatto preso da una scheda, secondo da che parte sta la scheda.
  // «Rancori: una milizia ha rifiutato i profughi» diventa «Kasimir non ha dimenticato che una milizia ha rifiutato i profughi»: subordinata se la voce ha un verbo certo, oggetto se è un nome, frase a sé negli altri casi.
  const RE_VERBO = /(^|[^\p{L}])(è|sono|era|erano|ha|hanno|aveva|avevano|fu|furono|venne|vennero|rimase|rimasero|chiuse|chiusero|tenne|tennero|\p{L}{3,}(?:arono|irono|erono|ettero|ò))(?=$|[^\p{L}])/iu;
  const RE_VERBO_SUO = /^(?:non\s+)?(?:(?:lo|la|li|le|gli|si|ne|ce)\s+)?(odia|perdona|detesta|accusa|incolpa|vuole|cerca|ha|disprezza|teme|deve|considera|ritiene|crede|sa|ricorda|rimprovera|dà|tradì|uccise|abbandonò|giurò|perse|rinfaccia|sospetta)(?=$|[^\p{L}])/iu;
  function fraseDelConto(ct, z) {
    const X = ct.a.nome, Y = ct.b.nome, d = z.da, x = z.x, c = minuscola(x), lungo = x.includes(':') || /^(ma|e|però|quella|quel|durante|quando|dopo|per|nel|nella)\s/i.test(x), due = pre => lungo ? pre + '. ' + maiuscola(x) + '.' : pre + ': ' + c + '.';
    const lega = (chi, pl) => { const no = `${chi} non ${pl ? 'hanno' : 'ha'} dimenticato`; if (lungo) return no + '. ' + maiuscola(x) + '.'; if (!RE_VERBO_SUO.test(x) && RE_VERBO.test(x)) return no + ' che ' + c + '.';
      return /^(il|lo|la|i|gli|le|un|una|uno)\s|^l['’]/i.test(x) && !RE_VERBO.test(x) && x.split(/\s+/).length <= 12 ? no + ' ' + c + '.' : no + '. ' + maiuscola(x) + '.'; };
    if (!d) return due('Una cosa è già successa e nessuno dei due può disfarla');
    if (d === ct.a || d === ct.b) { const N = d === ct.a ? X : Y; if (RE_VERBO_SUO.test(x)) return N + ' ' + x[0].toLowerCase() + x.slice(1) + '.'; if (cita(x, N)) return maiuscola(x) + '.'; return d === ct.a ? lega(X) : due(`Di ${Y} si sa questo`); }
    const f = d.tipo === 'razza' ? formeP(d.nome) : formeN(d.nome, true), pl = f.plurale || d.tipo === 'razza';
    if (z.lato === 'b') return due(`Per ${X}, ${f.il} ${pl ? 'vogliono' : 'vuol'} dire una cosa sola`);
    if (z.lato === 'a') { const chi = `${X} ${d.tipo === 'razza' ? 'è ' + f.di : 'sta con ' + f.il}`; return RE_VERBO_SUO.test(x) ? `${chi}, e anche per questo il conto resta aperto. ${maiuscola(x)}.` : chi + ', e ' + lega('chi viene da lì'); }
    return due(`Tra ${X} e ${Y} ${pl ? 'ci sono' : "c'è"} ${f.il}`);
  }
  // Strade di un lutto. {Mdi} = « di Marzia» (vuoto se non si sa chi è), {Qa} = «a Sesto» o «a chi ancora non lo sa».
  const LUTTO = {
    A: [['Dirlo di persona', "{S} [decide|decidono] che la notizia della morte{Mdi} non può aspettare e non deve arrivare per caso: [va|vanno] {Qa} e [dice|dicono] le cose come stanno, senza girarci intorno.", 'Se va bene, il dolore trova qualcuno accanto. Se va male, chi porta la notizia diventa la persona a cui dare la colpa.', { p: 'A viso aperto', r: 'Prendersi addosso il dolore di altri', f: ['Morte{Mdi} detta {Qa}'], d: ['Lo dico io{Qd}. Oggi, prima che arrivi da qualcun altro.', 'Allora ci andiamo insieme. Una notizia così non si porta da soli.'] }],
      ['Riportare il corpo', "{S} non [lascia|lasciano] il corpo{Mdi} dov'è: si [mette|mettono] in cammino con quel peso, anche se rallenta tutti.", "Se va bene, ci sarà un addio vero. Se va male, la strada chiede forze che servivano ai vivi.", { p: 'Un gesto prima delle parole', r: 'Fatica, tempo, strada allo scoperto', f: ['Corpo{Mdi} riportato indietro'], d: ['Non resta qui. Si torna tutti.', 'La strada è lunga. Facciamo a turno.'] }]],
    B: [['Capire che cosa è successo', "Prima di portare la notizia, {S} [guarda|guardano] con rispetto quello che il corpo può ancora dire: da quanto è lì, da dove arrivava, che cosa aveva con sé.", 'Se va bene, a chi chiederà come è successo si potrà rispondere. Se va male, il tempo passa e la voce arriva prima.', { p: 'Attenzione, senza fretta', r: 'Arrivare tardi con la verità', f: ['Morte{Mdi}: resta da capire come'], d: ["La prima domanda sarà com'è successo. Voglio avere una risposta.", 'E se la risposta fa più male del silenzio?'] }],
      ['Scegliere le parole', "{S} non si [muove|muovono] subito: prima [decide|decidono] chi parla, che cosa si dice {Qa} e che cosa invece si tace.", 'Se va bene, arriva una voce sola, detta con cura. Se va male, quello che si è taciuto viene fuori comunque, e pesa il doppio.', { p: 'Cura delle parole', r: 'Una verità detta a metà', f: ['Versione concordata sulla morte{Mdi}'], d: ['Prima di andare: chi parla, e che cosa diciamo.', 'E che cosa non diciamo. Anche quello va deciso adesso.'] }]],
    C: [['Una cosa di troppo', "Accanto al corpo{Mdi} c'è un oggetto che non dovrebbe essere lì: qualcuno è passato prima, e non ha chiamato nessuno.", "Se lo si segue, porta a chi c'era. Se lo si tiene per sé, prima o poi qualcuno lo riconosce.", { p: 'Una domanda in mezzo al dolore', r: "Trasformare l'addio in un sospetto", f: ['Oggetto estraneo accanto al corpo{Mdi}'], d: ['Guarda qui. Questo non è suo.', 'Allora qualcuno è stato qui. E se ne è andato in silenzio.'] }],
      ['La notizia è già arrivata', "Prima che {S} [decida|decidano] come dirlo, la notizia è già arrivata {Qa}: qualcuno ha visto, e ha parlato.", 'Se si cerca chi ha parlato, si trova un testimone. Se si lascia perdere, resta da capire perché non si è fermato ad aiutare.', { p: 'Presi in contropiede', r: 'Arrivare secondi, e doverlo spiegare', f: ["C'è un testimone della morte{Mdi}"], d: ['Come fa a saperlo? Eravamo soli.', 'A quanto pare no.'] }]] };
  // Chi se n'è andato davanti agli altri, un addio già in corso, un morto senza nome, chi ha ucciso: ogni caso ha le sue strade. {K} = chi ha ucciso.
  const ADDIO = {
    A: [['Dire due parole', "{S} [prende|prendono] la parola davanti a tutti e [dice|dicono] che cosa lascia questa morte, senza abbellirla.", 'Se va bene, chi ascolta si sente meno solo. Se va male, una parola sbagliata resta addosso per anni.', { p: 'A voce alta, davanti a tutti', r: 'Dire troppo, o troppo poco', f: ['Addio pubblico: parole che non si dimenticano'], d: ['Qualcuno deve parlare, e parlo io. Dirò solo cose vere.', 'Allora parla piano. Ti ascoltano tutti.'] }],
      ['Una promessa', "Prima che tutti se ne vadano {S} [fa|fanno] una promessa ad alta voce, e adesso ci sono dei testimoni.", 'Se va bene, il dolore trova una direzione. Se va male, è una promessa che qualcuno verrà a riscuotere.', { p: 'Un impegno preso in pubblico', r: 'Promettere più di quanto si può', f: ["Promessa fatta nel giorno dell'addio"], d: ['Quello che resta da fare lo finisco io. Lo dico davanti a tutti.', 'Ti abbiamo sentito. Ce ne ricorderemo.'] }]],
    B: [['Restare accanto a chi resta', "{S} non [cerca|cercano] parole grandi: [resta|restano] vicino a chi sta peggio e [pensa|pensano] alle cose pratiche, la cena, il fuoco, la porta da chiudere.", 'Se va bene, si crea un legame che reggerà più avanti. Se va male, la gentilezza viene presa per pena.', { p: 'Presenza, poche parole', r: 'Farsi carico di tutti', f: ['Vicinanza che non si dimentica'], d: ['Stasera nessuno resta solo. Al fuoco penso io.', 'Grazie. Non sapevo come chiederlo.'] }],
      ['Quello che resta da decidere', "C'è da stabilire che cosa fare di ciò che rimane: gli oggetti, un debito, un posto vuoto. {S} [propone|propongono] di parlarne finché ci sono tutti.", 'Se va bene, ognuno esce sapendo che cosa gli tocca. Se va male, si litiga per un oggetto e si parla di altro.', { p: 'Ordine nel momento sbagliato', r: 'Sembrare interessati', f: ["Cose{Mdi} da dividere"], d: ['Meglio parlarne adesso, che siamo tutti qui.', 'Adesso? Va bene. Ma nessuno tocchi niente prima.'] }]],
    C: [['Una presenza che nessuno aspettava', "In fondo c'è una persona che nessuno conosce. Non si avvicina, lascia un oggetto e se ne va prima della fine.", 'Se la si segue, racconta un pezzo di vita che qui nessuno sapeva. Se la si lascia andare, resta l\'oggetto, e non è un fiore.', { p: 'Uno sguardo verso il fondo', r: "Rompere il silenzio dell'addio", f: ["Una presenza sconosciuta all'addio"], d: ['Chi era quella persona?', 'Non lo so. Ma piangeva più di noi.'] }],
      ['Una cosa mai detta', "Tra le ultime cose{Mdi} viene fuori un oggetto che nessuno sa spiegare: c'era una parte di quella vita che era rimasta nascosta.", 'Se se ne parla, cambia il ricordo di tutti. Se si tace, qualcuno resta da solo con quello che ha visto.', { p: 'Un segreto fuori tempo', r: 'Rovinare un ricordo', f: ['Segreto scoperto dopo la morte{Mdi}'], d: ['Tu lo sapevi?', 'No. E adesso non so se avrei voluto saperlo.'] }]] };
  const QUIETA = {
    A: [LUTTO.A[0], ['Restare a vegliare', "{S} non [si allontana|si allontanano]: [resta|restano] lì ancora un po', in silenzio, prima che cominci tutto quello che va fatto.", 'Se va bene, l\'addio ha il suo tempo. Se va male, fuori la notizia corre da sola.', { p: 'Silenzio, senza fretta', r: 'Lasciare che la voce arrivi prima', f: ['Veglia{Mdi}'], d: ['Ancora un momento. Poi apriamo la porta.', 'Prenditi il tempo che serve. Fuori possono aspettare.'] }]],
    B: [LUTTO.B[1], ADDIO.B[0]], C: [ADDIO.C[1], LUTTO.C[1]] };
  const IGNOTO = {
    A: [['Dare un nome', "{S} [cerca|cercano] un segno che dica chi era: una cucitura, una moneta, un oggetto tenuto stretto.", "Se va bene, da qualche parte qualcuno potrà smettere di aspettare. Se va male, resta un corpo senza nome, e bisogna decidere lo stesso che cosa farne.", { p: 'Rispetto, e occhi aperti', r: 'Farsi trovare a frugare un morto', f: ['Un segno può dire chi era il morto'], d: ['Qualcuno sta aspettando notizie. Cerchiamo un nome.', 'E se il nome non ci piace?'] }],
      ['Non lasciarlo lì', "Nessuno merita di restare così: {S} [cerca|cercano] un riparo, [copre|coprono] il corpo e [segna|segnano] il posto.", 'Se va bene, chi verrà a cercare saprà dove andare. Se va male, chi passa adesso vede solo qualcuno che nasconde un corpo.', { p: 'Un gesto dovuto', r: 'Essere visti nel momento sbagliato', f: ['Corpo coperto e posto segnato'], d: ['Chiunque fosse, non resta qui così.', 'Allora facciamo in fretta. Ci vedono da lontano.'] }]],
    B: [['Chiedere chi manca', "Prima di parlare di un morto, {S} [chiede|chiedono] in giro se manca qualcuno, e [ascolta|ascoltano] chi risponde troppo in fretta.", 'Se va bene, un nome arriva da solo. Se va male, la domanda mette in allarme chi sa già la risposta.', { p: 'Domande larghe', r: 'Far capire troppo presto', f: ['Qualcuno sa chi manca'], d: ['Prima chiediamo chi manca. Poi diciamo perché.', 'Chi risponde subito sa già qualcosa.'] }],
      ['Dirlo a chi di dovere', "{S} [lascia|lasciano] tutto com'è e [va|vanno] da chi ha il compito di occuparsene, con un racconto semplice e completo.", 'Se va bene, la faccenda ha un responsabile. Se va male, le prime domande sono per chi ha trovato il corpo.', { p: 'Trasparenza', r: 'Diventare i primi sospettati', f: ['Ritrovamento denunciato'], d: ['Diciamo dove, quando e che non abbiamo toccato niente.', 'Ci chiederanno perché eravamo lì. Prepariamoci.'] }]],
    C: [['Un segno già visto', "Niente dice chi era, tranne un particolare: {S} [l'ha già visto|l'hanno già visto], uguale, addosso a una persona viva.", 'Se si va da quella persona, la notizia può essere un colpo o una conferma. Se si aspetta, sarà lei a fare domande.', { p: 'Una memoria che torna', r: 'Bussare alla porta sbagliata', f: ['Segno familiare sul corpo'], d: ['Questo segno io lo conosco.', 'Allora sappiamo a chi chiedere. Purtroppo.'] }],
      ["Non era un posto solitario", "Intorno al corpo ci sono altre tracce, più fresche: qualcuno è rimasto lì a lungo, poi se n'è andato camminando.", "Se le si segue, portano a un testimone o a un colpevole. Se si aspetta la pioggia, non portano più da nessuna parte.", { p: 'Occhi a terra', r: 'Seguire chi non vuole essere seguito', f: ["Tracce di un'altra persona accanto al corpo"], d: ["Qui c'era qualcuno. Seduto, e per ore.", 'Vegliava, o aspettava?'] }]] };
  const DAVANTI = {
    A: [['Chiedere perché', "{S} [resta|restano] davanti a {K} e [vuole|vogliono] sentire una cosa sola: perché. Il resto può aspettare, il corpo{Mdi} no.", 'Se va bene, esce una verità che si può giudicare. Se va male, {K} si chiude, e il silenzio pesa come una confessione.', { p: 'A viso aperto, senza armi', r: 'Sentire una risposta che non si vuole', f: ['{K} deve una spiegazione per la morte{Mdi}'], d: ['Guardami, e dimmi perché.', "Perché non ho visto un'altra strada. Se tu la vedi, dimmela."] }],
      ['Prima il gesto, poi le parole', "Le parole vengono dopo. {S} [chiede|chiedono] a {K} di fare tre passi indietro, lontano dal corpo{Mdi}, e di restare dove tutti possono vedere.", 'Se va bene, nessun altro si fa male. Se va male, {K} lo prende come un verdetto già scritto.', { p: 'Fermezza', r: 'Una distanza che non si ricuce', f: ['{K} resta sotto gli occhi di tutti'], d: ['Tre passi indietro. Poi parliamo.', 'Li faccio. Ma dopo mi ascolti fino in fondo.'] }]],
    B: [['Decidere chi giudica', "{S} non [lascia|lasciano] decidere alla rabbia: prima si stabilisce chi ha il diritto di giudicare, e fino ad allora nessuno tocca {K}.", 'Se va bene, ci sarà un giudizio e non una vendetta. Se va male, chi voleva vendetta se la prende con chi ha preso tempo.', { p: 'Sangue freddo', r: 'Passare per complici', f: ['{K} in attesa di giudizio'], d: ['Nessuno tocca nessuno. Prima si decide chi giudica.', 'E se chi giudica ha già deciso?'] }],
      ['Una versione sola', "Prima che la notizia esca di qui, {S} e {K} devono mettersi d'accordo su che cosa si racconta: tutto, o quasi.", 'Se va bene, la verità arriva intera e una volta sola. Se va male, basta una domanda in più per farla crollare.', { p: 'Parole pesate', r: 'Coprire qualcosa senza volerlo', f: ['Versione concordata sulla morte{Mdi}'], d: ['Questa cosa si racconta una volta sola, e tutta.', 'Anche la parte che non piacerà a nessuno?'] }]],
    C: [["La ferita non torna", "C'è un particolare che non torna: la ferita{Mdi} non è quella che {K} dovrebbe aver fatto.", "Se lo si dice, la colpa si sposta su qualcun altro. Se lo si tace, {K} paga per una cosa che forse non ha fatto.", { p: 'Un dubbio al momento sbagliato', r: 'Difendere la persona sbagliata', f: ['La morte{Mdi} non è andata come sembra'], d: ["Questa ferita non l'hai fatta tu.", 'Lascia stare. È meglio per tutti se la colpa resta mia.'] }],
      ['Un testimone', "Qualcuno ha visto tutto e non si è mosso. {S} se ne [accorge|accorgono] prima di {K}.", 'Se il testimone parla, si saprà com\'è andata. Se {K} arriva prima, forse no.', { p: 'Uno sguardo di lato', r: 'Mettere in pericolo chi ha visto', f: ["C'è un testimone della morte{Mdi}"], d: ["C'era qualcun altro, vero?", 'Se te lo dico, finisce nei guai anche quella persona.'] }]] };
  const COLPA = {
    A: [['Non andarsene', "{S} non si allontana dal corpo{Mdi}: aspetta che arrivi qualcuno e dice com'è andata prima che glielo chiedano.", 'Se va bene, la verità detta subito vale qualcosa. Se va male, nessuno ascolta oltre la prima frase.', { p: 'A viso aperto', r: 'La propria libertà', f: ['{S} ammette la morte{Mdi}'], d: ['La colpa è mia. Non cercate altri.', "Allora comincia dall'inizio, e non saltare niente."] }],
      ['Andare da chi lo piangerà', "{S} [va|vanno] a cercare chi ha più diritto di saperlo, e lo dice di persona, senza chiedere niente in cambio.", 'Se va bene, resta un filo di rispetto. Se va male, è una porta che si chiude per sempre.', { p: 'Senza difese', r: 'Trovarsi davanti a un dolore che chiede un colpevole', f: ['Morte{Mdi} confessata a chi resta'], d: ['Devo dirtelo io, e devo dirtelo adesso.', "Aspetta. Prima dimmi se c'è ancora qualcosa da fare."] }]],
    B: [['La prima domanda', "{S} ha poco tempo per decidere che cosa rispondere alla prima domanda: la verità intera, o una versione che regga.", 'Se va bene, le parole tengono. Se va male, ogni dettaglio inventato ne chiede un altro.', { p: 'Freddezza, almeno fuori', r: 'Contraddirsi', f: ['Versione di {S} sulla morte{Mdi}'], d: ['Mi chiederanno. Voglio sapere prima che cosa rispondo.', 'La verità è più facile da ricordare.'] }],
      ['Cercare una persona fidata', "Prima di tutti gli altri, {S} [cerca|cercano] una persona sola a cui dirlo: qualcuno che sappia ascoltare e poi consigliare.", 'Se va bene, quel peso si porta in due. Se va male, da qui in poi il segreto dipende da un altro.', { p: 'Una confidenza pericolosa', r: 'Un segreto in due', f: ['Qualcuno sa che cosa ha fatto {S}'], d: ["Ti dico una cosa, e dopo potrai anche andartene.", 'Dilla. Poi vediamo se me ne vado.'] }]],
    C: [['Qualcuno ha visto', "Un rumore, un passo che si ferma: qualcuno era lì, ha visto {S}, e non è scappato.", 'Se gli si parla, può diventare un alleato o un ricatto. Se lo si lascia andare, porta via la storia con sé.', { p: 'Presi alla sprovvista', r: 'Dipendere dal silenzio di un altro', f: ["C'è un testimone della morte{Mdi}"], d: ['Quanto hai visto?', 'Abbastanza. E non sono qui per denunciarti.'] }],
      ['Una ferita più vecchia', "Sul corpo{Mdi} c'è un'altra ferita, di prima: qualcuno aveva già cominciato.", 'Se lo si dimostra, la colpa si divide. Se nessuno ci crede, sembra una scusa.', { p: 'Uno sguardo in più', r: 'Sembrare in cerca di alibi', f: ['Una seconda ferita sul corpo{Mdi}'], d: ['Questa non è mia.', 'Allora qualcuno voleva che finissi tu il lavoro.'] }]] };
  const LUTTI = { '': LUTTO, addio: ADDIO, quieta: QUIETA, ignoto: IGNOTO, davanti: DAVANTI, colpa: COLPA };
  const DIETRO_ALTRI = {
    addio: { A: ['Dietro le quinte: qualcuno, qui, avrebbe voluto parlare e non lo ha fatto. Decidi chi, e che cosa ha taciuto.'], B: ['Dietro le quinte: tra chi piange c\'è una persona che da questa morte ci guadagna. Decidi se lo sa.'], C: ['Dietro le quinte: quello che viene fuori adesso era stato nascosto apposta. Decidi da chi, e per proteggere chi.'] },
    ignoto: { A: ['Dietro le quinte: decidi adesso chi era, e chi lo sta cercando.'], B: ['Dietro le quinte: una persona del posto sa già chi è. Decidi perché non lo dice.'], C: ['Dietro le quinte: il corpo è stato lasciato dove qualcuno poteva trovarlo. Decidi se è stata pietà o un messaggio.'] },
    colpa: { A: ["Dietro le quinte: decidi se è stata una scelta, un errore o una difesa. Le parole di chi ha ucciso devono poter reggere tutte e tre le letture."], B: ['Dietro le quinte: qualcuno ha interesse a chiudere in fretta. Decidi chi, e che cosa teme che venga fuori.'], C: ["Dietro le quinte: chi ha colpito non è l'unico responsabile. Decidi chi ha creato le condizioni perché succedesse."] } };
  DIETRO_ALTRI.davanti = DIETRO_ALTRI.colpa;
  const DIETRO_LUTTO = { A: ['Dietro le quinte: chi riceve la notizia la temeva già, per un motivo preciso. Decidi quale, e se lo dice.'], B: ["Dietro le quinte: in questa morte c'è un particolare che cambia il modo di raccontarla. Decidi se è stata una disgrazia o una scelta di qualcuno."], C: ['Dietro le quinte: qualcuno era lì prima. Decidi chi, e perché non ha chiesto aiuto.'] };
  // Una conseguenza che nomina soltanto qualcuno che qui non c'è: si accenna e resta aperta.
  const ACCENNO = { A: 'Sullo sfondo resta «{flag}»: non si risolve qui, ma nessuno se ne è dimenticato.', B: '«{flag}» resta sullo sfondo: riguarda altri, e per ora può aspettare.', C: 'Qualcuno pensa a «{flag}», ma non è questo il momento di parlarne.' };
  const RICHIAMO = {
    A: ['Torna a galla una cosa già successa, «{flag}»: stavolta non si può aggirare, va affrontata.', 'Il conto di «{flag}» arriva adesso, e si paga in fretta.'],
    B: ["«{flag}» diventa moneta di scambio: è l'argomento che apre la porta, o che la chiude.", 'Chi tratta sa già di «{flag}»: conviene decidere come raccontarla prima che lo faccia un altro.'],
    C: ['«{flag}» prende un altro significato: forse non è andata come tutti credono.', "C'è un legame con «{flag}» che fin qui nessuno aveva visto."] };
  const DIETRO = {
    A: ["Dietro le quinte: una reazione di forza è proprio ciò che l'altra parte ha messo in conto. Decidi che cosa aveva preparato.", 'Dietro le quinte: lo scontro fa comodo a qualcuno che non è presente. Decidi chi ci guadagna.'],
    B: ['Dietro le quinte: chi tratta ha un secondo interlocutore e sta confrontando le offerte.', "Dietro le quinte: l'accordo conviene davvero, ma ha un costo che si vedrà tra due o tre scene."],
    C: ["Dietro le quinte: l'imprevisto non è un caso. Decidi chi l'ha messo in moto prima che i giocatori lo chiedano.", 'Dietro le quinte: la stranezza ha una causa concreta e vicina. Tienila coerente con i segreti qui sotto.'] };
  const DIETRO_CONTO = {
    A: ['Dietro le quinte: {Y} si aspetta questa domanda da tempo. Decidi che risposta ha pronta, e se è quella vera.', 'Dietro le quinte: tra chi ascolta c\'è qualcuno che conosce un\'altra versione. Decidi chi, e se parla.'],
    B: ['Dietro le quinte: il patto conviene a tutti e due, per motivi diversi. Decidi che cosa {Y} conta di fare quando scade.', 'Dietro le quinte: {Y} può pagare, ma non con quello che {X} si aspetta. Decidi che cosa ha da offrire davvero.'],
    C: ['Dietro le quinte: il silenzio dà a {Y} il tempo di scegliere che cosa mostrare. Decidi che cosa non vuole che {X} veda.', 'Dietro le quinte: le due versioni non combaciano in un punto preciso. Decidi qual è, e chi delle due parti lo ha taciuto.'] };
  // Senza conflitto in corso il retroscena non presuppone uno scontro.
  const DIETRO_CALMO = {
    A: ['Dietro le quinte: chi ascolta sta decidendo se credere a quello che sente. Decidi che cosa lo convince e che cosa lo insospettisce.', 'Dietro le quinte: la franchezza viene riferita più in alto, parola per parola. Decidi a chi arriva.'],
    B: ["Dietro le quinte: l'offerta fa comodo a qualcuno e dà fastidio a qualcun altro. Decidi chi.", "Dietro le quinte: l'accordo conviene davvero, ma ha un costo che si vedrà tra due o tre scene."],
    C: ['Dietro le quinte: quello che affiora qui ha una causa precisa e vicina. Decidi chi ne sa più di quanto dica.', DIETRO.C[1]] };
  const FLAG2 = {
    A: { scontro: 'Sangue versato {Lf}', fuga: 'Ricercati {Lf}', negoziato: 'Trattativa saltata {Lf}', scoperta: '{Fa}', viaggio: 'Passaggio forzato {Lf}', intrigo: 'Accusa pubblica {Lf}', perdita: 'Giuramento di vendetta', rito: 'Rito interrotto {Lf}', svolta: 'Punto di non ritorno {Lf}' },
    B: { scontro: 'Tregua armata {Af}', fuga: 'Salvacondotto comprato', negoziato: 'Parola data {Tf}', scoperta: 'Informazione scambiata', viaggio: 'Guida ingaggiata {Lf}', intrigo: 'Doppio gioco in corso', perdita: 'Protezione accettata', rito: 'Rito concesso a condizioni', svolta: 'Favore da restituire' },
    C: { scontro: 'Il nemico non è chi sembrava', fuga: 'Qualcuno li ha lasciati passare', negoziato: 'Un terzo ascoltava', scoperta: '{Fc}', viaggio: 'Una strada che non è sulle mappe', intrigo: 'Messaggio intercettato', perdita: 'Manca qualcosa che non poteva sparire', rito: 'Qualcosa ha risposto', svolta: 'Presagio {Lf}' } };

  // ---------- (2) agganci dalla mappa ----------
  function agganciMappa(ctx) {
    const out = [], a = ctx.luogo.map, M = ctx.M, L = ctx.luogo, calmo = ctx.livello < 2;
    const K = Mappa.kmTesto;
    if (!M) return out;
    if (a) {
      for (const g of a.guerre) if (g.nemico) { const n = Mappa.forme(g.nemico.nome), et = 'Guerra: ' + g.c.nome;
        // La guerra del luogo e' contesto: senza tensione in scena rende prudenti, non fa scattare le armi.
        out.push({ k: 'guerra', id: g.c.id, per: 'A', et, x: calmo ? `La guerra ${n.con}, aperta nell'anno ${g.c.anno}, ha reso prudente chi vive ${L.loc}: chi arriva da fuori viene guardato due volte.`
          : g.c.inCorso === false && g.c.al != null ? `La guerra ${n.con}, chiusa nell'anno ${g.c.al}, ha lasciato il conto aperto: ${L.loc} basta poco per riaccendere le armi.`
          : `La guerra ${n.con}, aperta nell'anno ${g.c.anno}, non è finita: ${L.loc} basta poco per riaccendere le armi.` });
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
        out.push({ k: 'vicino', id: v.l.id, per: 'AB', et: v.l.nome + ' a ' + K(v.km), x: `${maiuscola(f.il)} è a ${K(v.km)} verso ${v.dir}, ${Mappa.giorniTesto(v.km)}: ${calmo ? 'è da lì che arrivano viandanti, merci e notizie' : 'è da lì che può arrivare un aiuto, o un inseguitore'}.` }); }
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
    const out = [], S = ctx, delConto = S.conto ? [...S.conto.GA, ...S.conto.GB, ...S.conto.GAB] : [];
    const som = c => primaFrase(c.sommario || c.testo);
    // Un conto aperto che la scena non tocca resta comunque sul tavolo: è il primo aggancio.
    if (S.conto && !S.contoAttivo) { const z = S.conto.fatti.find(y => y.da) || S.conto.fatti[0]; out.push({ id: 'conto', per: 'ACB', et: 'Conto aperto: ' + S.conto.a.nome + ' e ' + S.conto.b.nome, x: `Tra ${S.conto.a.nome} e ${S.conto.b.nome} c'è un conto aperto. ${fraseDelConto(S.conto, z)}` }); }
    // Obiettivo, voce e ruolo non si ricopiano come etichette: l'obiettivo diventa ciò che il personaggio vuole, la voce un tratto che si vede, il ruolo un mestiere che serve.
    const visti = new Set();
    for (const p of [S.lead, ...S.pg.filter(x => x !== S.lead)].filter(Boolean)) { const io = p === S.lead;
      if (p.obiettivo) { const o = minuscola(primaFrase(p.obiettivo)), inf = /^(non )?[a-z]+(are|ere|ire|arsi|ersi|irsi|rre|arl[aoie]|erl[aoie]|irl[aoie])\b/.test(norm(o));
        out.push({ id: p.id + 'o', per: io ? 'A' : 'BA', et: p.nome + ': obiettivo', x: inf ? `${p.nome} vuole ${o}: ogni mossa, qui, si misura su questo.` : `Quello che muove ${p.nome} è una cosa precisa: ${o}.` }); }
      const tvs = trattiVoce(p.voce), tv = tvs.find(z => !visti.has(z.id)) || tvs[0]; if (tv) visti.add(tv.id); if (tv) out.push({ id: p.id + 'v', per: io ? 'B' : 'CB', et: p.nome + ': voce', x: tv.x.replace('{N}', p.nome) });
      const ru = ruoloVero(p.ruolo), rc = minuscola(primaFrase(ru, 60)); if (ru && rc.split(/\s+/).length <= 4 && !/[,;:()]/.test(rc)) out.push({ id: p.id + 'r', per: 'AB', et: p.nome + ': ruolo', x: `Qui torna utile quello che ${p.nome} sa fare da ${rc}.` });
    }
    if (S.ant && S.ant.card && som(S.ant.card)) out.push({ id: S.ant.card.id, per: 'A', et: S.ant.card.nome, x: `Di fronte ${S.ant.forme.plurale ? 'ci sono' : "c'è"} ${S.ant.forme.il}: ${minuscola(som(S.ant.card))}.` });
    if (S.ter && S.ter.card && som(S.ter.card)) out.push({ id: S.ter.card.id, per: 'B', et: S.ter.card.nome, x: `${maiuscola(S.ter.forme.il)} ${S.ter.forme.plurale ? 'hanno' : 'ha'} interesse a come va a finire: ${minuscola(som(S.ter.card))}.` });
    for (const c of S.citate) if (som(c) && !S.morti.has(c) && c.tipo !== 'segreto' && !c.soloMaster && (!S.ant || c !== S.ant.card) && (!S.ter || c !== S.ter.card)) out.push({ id: c.id, per: 'ABC', et: c.nome, x: c.tipo === 'razza' ? `Entrano in gioco ${formeP(c.nome).il}: ${minuscola(som(c))}.` : `${formeN(c.nome, c.tipo === 'fazione').plurale ? 'Entrano' : 'Entra'} in gioco ${c.tipo === 'personaggio' ? c.nome : formeN(c.nome, c.tipo === 'fazione').il}: ${minuscola(som(c))}.` });
    for (const c of S.collegate) if (som(c) && !S.morti.has(c) && c.tipo !== 'segreto' && !c.soloMaster && !S.pg.includes(c) && c !== S.luogo.card && (!S.contro || c !== S.contro.card) && (!S.ant || c !== S.ant.card) && (!S.ter || c !== S.ter.card) && !S.citate.includes(c)) out.push({ id: c.id, per: 'BAC', et: c.nome, x: `C'è un legame da tenere presente, ${c.tipo === 'personaggio' ? c.nome : c.tipo === 'razza' ? formeP(c.nome).il : formeN(c.nome, c.tipo === 'fazione').il}: ${minuscola(som(c))}.` });
    if (S.luogo.card && som(S.luogo.card)) out.push({ id: S.luogo.card.id, per: 'CAB', et: S.luogo.card.nome, x: `Il luogo pesa sulla scena: ${minuscola(som(S.luogo.card))}.` });
    const rz = S.luogo.map ? S.razzeLore.find(c => norm(c.nome).startsWith(norm(S.luogo.map.luogo.razza).slice(0, 4))) : null;
    if (rz && som(rz)) out.push({ id: rz.id, per: 'BC', et: rz.nome, x: `Qui valgono gli usi di chi abita il luogo (${rz.nome}): ${minuscola(som(rz))}.` });
    for (const c of S.regole) if (som(c)) out.push({ id: c.id, per: c.tipo === 'regola' ? 'CB' : 'BC', et: c.nome, x: `Vale una legge di questo mondo, «${c.nome}»: ${minuscola(som(c))}.` });
    for (const f of S.fazioni) if (som(f) && !(S.casoPieno && !S.citate.includes(f) && !S.collegate.includes(f)) && (!S.ant || f !== S.ant.card) && (!S.ter || f !== S.ter.card) && !out.some(o => o.id === f.id) && !(S.contoAttivo && delConto.includes(f))) out.push({ id: f.id, per: 'BA', et: f.nome, x: `Sullo sfondo ${formeN(f.nome, true).plurale ? 'si muovono' : 'si muove'} ${formeN(f.nome, true).il}: ${minuscola(som(f))}.` });
    for (const o of out) { const m = o.x.match(/^([^:.!?]+): ([^:.!?]+: .+)$/); if (m) o.x = m[1] + '. ' + maiuscola(m[2]); }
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
    const idx = 'ABC'.indexOf(lettera), L = ctx.luogo, lv = ctx.livello, calmo = lv < 2, soglia = ctx.arche.id === 'soglia';
    // Alla soglia si e' «alle porte di», non dentro.
    const loc = soglia && L.nome ? 'alle porte ' + L.di : L.loc;
    // Chi fa da controparte non sta anche nel soggetto: «Mara dice a Tobia», non «Mara e Tobia dicono a Tobia».
    const nomi = ctx.pg.filter(p => !(ctx.contro && ctx.contro.card === p)).map(p => p.nome), plur = nomi.length > 1, G = ctx.G, gplur = !!G.plurale;
    const S = nomi.length ? elenco(nomi) : 'il gruppo';
    const antF = ctx.ant ? ctx.ant.forme : { nome: '', il: 'gli avversari', di: 'degli avversari', a: 'agli avversari', con: 'con gli avversari' };
    const Lf = L.nome ? loc : '';
    const d = { S, Sdi: nomi.length ? 'di ' + S : 'del gruppo', Sa: nomi.length ? 'a ' + S : 'al gruppo', L: loc, Lil: L.il, Lf, ANT: antF.il, ANTdi: antF.di, ANTa: antF.a, ANTcon: antF.con,
      G: G.il, Ga: G.a, Gdi: G.di, Gda: G.da, Gcon: G.con, COMP: ctx.prof && ctx.prof.breve ? ' (' + ctx.prof.breve + ')' : '', RIFdi: ctx.rif ? ctx.rif.di : 'di qualcuno che qui dentro conoscono', RIFf: ctx.rif ? 'in nome ' + ctx.rif.di : 'facendo un nome', RIFg: ctx.rif ? 'sotto la garanzia ' + ctx.rif.di : 'sulla parola di un nome' };

    const pezzi = [], agg = { lore: [], mappa: [], flag: [], input: [] };
    // Conto aperto: ogni strada porta un fatto preciso, preso dalla scena (il dettaglio, il vincolo, chi altro c'è) o dalle schede.
    const ct = ctx.contoAttivo ? ctx.conto : null, FS = ctx.fatti || { terzi: [] }; let vDial = null;
    if (ct) { const X = ct.a.nome, Y = ct.b.nome, carte = ct.fatti.filter(z => z.da), giro = carte.length ? carte.slice(variante % carte.length).concat(carte.slice(0, variante % carte.length)) : [], scenaF = ct.fatti.find(z => !z.da);
      const dalTesto = FS.det ? `Tutto sta in un dettaglio: ${FS.det}.` + (FS.spiega ? (FS.cosa ? ` Per ${X} ${minuscola(FS.spiega)}.` : ` Per ${X} vuol dire questo: ${minuscola(FS.spiega)}.`) : '') : scenaF ? fraseDelConto(ct, scenaF) : '';
      const pila = (dalTesto ? [{ x: dalTesto, et: 'Dal testo: ' + (FS.det || 'il fatto della scena') }] : []).concat(giro.map(z => ({ x: fraseDelConto(ct, z), et: z.da.nome, lore: true })));
      const mio = pila[idx] || (idx === 2 && (FS.det || pila.length > 1) ? null : pila[(idx + variante) % Math.max(1, pila.length)]) || null, terzo = FS.terzi[0];
      if (mio) (mio.lore ? agg.lore : agg.input).push(mio.et);
      agg.lore.push('Conto aperto: ' + X + ' e ' + Y);
      if (FS.vinc && lettera !== 'C') agg.input.push('Vincolo dal testo'); if (terzo && lettera === 'C') agg.lore.push(terzo.c.nome + ' (presente)');
      Object.assign(d, { X, Y, CONTO: mio ? mio.x : '', VINCa: FS.vinc ? ` E c'è un fatto che non aspetta: ${minuscola(FS.vinc)}.` : '',
        VINCb: FS.vinc ? `Una cosa viene prima di tutto: ${minuscola(FS.vinc)}. Fino ad allora il conto resta sospeso; dopo si riapre.` : 'Finché sono costretti a stare insieme il conto resta sospeso; dopo si riapre.',
        DETc: FS.det ? `Ha visto ${FS.det}, e fa come se niente fosse. ` : '', TERZO: terzo ? ` Intanto ${minuscola(terzo.x)}, e non perde una parola.` : '' });
      const gb = ct.GB.find(c => c.tipo === 'fazione'), ha = (p, id) => trattiVoce(p.voce).some(z => z.id === id);
      vDial = { quel: FS.quel, cosa: FS.cosa, gbdi: gb ? formeN(gb.nome, true).di : '', bx: ha(ct.a, 'breve'), by: ha(ct.b, 'breve'), T: terzo ? terzo.c.nome : '', tb: !!terzo && ha(terzo.c, 'bonario') }; }
    // Apertura: tono + dettaglio del luogo (dalla mappa quando c'e')
    const ap = ctx.lutto && !/^(davanti|colpa)$/.test(ctx.lutto.tipo) && /^(teso|tragico)$/.test(ctx.tono) ? APERTURE_LUTTO : calmo && ctx.tono === 'teso' ? APERTURE_CALME : (APERTURE[ctx.tono] || APERTURE.teso);
    const Lx = L.nome ? maiuscola(loc) + (L.descr && idx === variante % 3 ? ', ' + L.descr + ',' : '') : 'Qui';
    pezzi.push(riempi(ap[(idx + variante) % ap.length], { Lx }, plur));
    const bio = L.map && L.map.luogo.bioma && BIOMA_FRASE[L.map.luogo.bioma];
    if (bio && idx === (variante + 1) % 3) { pezzi.push(bio); agg.mappa.push('Territorio: ' + L.map.luogo.bioma); }
    if (L.map && L.descr && idx === variante % 3) agg.mappa.push(L.nome + ': ' + L.descr);
    // L'epoca si vede dagli oggetti di chi sorveglia l'ingresso.
    if (soglia && G.tipo === 'guardia' && idx === variante % 3) { pezzi.push(riempi(`${maiuscola(G.il)} <ha|hanno> ${ctx.epoca.prop}.`, {}, plur, gplur)); }

    // Mossa secondo l'intento letto nel testo. Le mosse che presuppongono un conflitto restano fuori quando il conflitto non c'e'.
    const lu = ctx.lutto; if (lu) { d.Mdi = lu.di ? ' ' + lu.di : ''; d.Qa = lu.dire || 'a chi ancora non lo sa'; d.Qd = lu.dire ? ' ' + lu.dire : ''; d.K = G.nome || G.il; }
    const cs = ctx.casoPieno ? ctx.caso : null, lista = cs ? Indizi.strade(cs)[lettera] : ct ? RANCORE[lettera] : lu ? (LUTTI[lu.tipo] || LUTTO)[lettera] : (MOSSE[lettera][ctx.arche.id] || MOSSE[lettera].svolta).filter(x => !(x[3] && x[3].lv) || lv >= x[3].lv);
    const m = lista[variante % lista.length], ex = m[3] || {};
    pezzi.push(cs ? m[1] : riempi(m[1], d, plur, gplur));
    // Se fra chi chiede conto e chi è accusato c'è già un torto nelle schede, una strada sola lo richiama.
    if (cs && ctx.conto && idx === (1 + variante) % 3) { const z = ctx.conto.fatti.find(y => y.da); if (z) { pezzi.push(`Tra ${cs.chiede.nome} e ${cs.accusato.nome} non è la prima volta. ` + fraseDelConto(ctx.conto, z)); agg.lore.push('Conto aperto: ' + cs.chiede.nome + ' e ' + cs.accusato.nome); } }
    if (lu) agg.input.push(lu.di ? 'Dal testo: la morte ' + lu.di : 'Dal testo: una morte');
    if (lu && lettera !== 'C' && lu.tipo !== 'addio' && /(?:^|[^a-z])(?:corp[oi]|salm[ae]|cadaver[ei])(?:[^a-z]|$)/.test(norm(ctx.fatti.det))) pezzi.push(lettera === 'A' ? `Negli occhi resta una cosa sola: ${ctx.fatti.det}.` : `Si parte da quello che si vede: ${ctx.fatti.det}.`);
    if (ctx.caso) agg.input.push('Dal testo: ' + ctx.caso.cose.join(', ')); if (ctx.caso && !cs) pezzi.push(Indizi.sparso[lettera](ctx.caso));
    // Senza un caso né un conto, il dettaglio notato nel testo entra comunque nelle strade: non restano frasi buone per qualunque scena.
    else if (!cs && !ct && !lu && ctx.fatti.quel && /^(scoperta|indagine|intrigo|perdita|tensione|svolta)$/.test(ctx.arche.id) && !(ctx.fulcroForme && norm(ctx.fatti.det).includes(norm(senzaArt(ctx.fulcroForme.nome)))) && !ctx.pg.concat(ctx.presenti).some(p => cita(ctx.fatti.det.split(/\s+/).slice(0, 3).join(' '), p.nome))) { pezzi.push({ A: `Il punto di partenza è uno solo: ${ctx.fatti.det}.`, B: `Chi vuole capire deve cominciare da qui: ${ctx.fatti.det}.`, C: `C'è qualcosa che non torna, e riguarda ${ctx.fatti.quel}.` }[lettera]); agg.input.push('Dal testo: ' + ctx.fatti.det); }
    agg.input.push(ctx.arche.nome + (ctx.forzato ? ' (scelto a mano)' : '')); if (norm(LIVELLI[lv]) !== norm(ctx.arche.nome)) agg.input.push(maiuscola(LIVELLI[lv]));
    if (ctx.epoca.fonte) agg.input.push('Epoca ' + ctx.epoca.nome + ' (' + ctx.epoca.fonte + ')');
    if (ctx.luogo.daTesto) agg.input.push('Luogo dal testo: ' + L.nome);
    if (ctx.contro && !ctx.contro.card && !ctx.contro.implicito) agg.input.push('Di fronte: ' + ctx.contro.il);
    // Ritratto del protagonista: eta' e presente in primo piano, passato come sottotesto.
    const rt = ritratti(ctx).find(x => x.per === lettera);
    if (rt) { pezzi.push(rt.x); (ctx.lead.virtuale ? agg.input : agg.lore).push(rt.et); }
    if (ctx.fulcroForme && (ct || cs)) { agg.input.push('cita ' + ctx.fulcroForme.nome); }
    else if (ctx.fulcroForme) { pezzi.push(riempi((calmo ? FULCRO_CALMO : FULCRO)[lettera], { F: ctx.fulcroForme.il, C: ctx.fulcroForme.plurale ? 'ci sono' : "c'è", E: ctx.fulcroForme.plurale ? 'sono' : 'è' }, plur)); agg.input.push('cita ' + ctx.fulcroForme.nome); (ctx.fulcroMappa ? agg.mappa : agg.lore).push(ctx.fulcroForme.nome); }
    if (ctx.ant && /\{ANT/.test(m[1])) (ctx.antFonte === 'mappa' ? agg.mappa : agg.lore).push(ctx.ant.forme.nome);
    if (ctx.rif && /\{RIF/.test(m[1])) (ctx.rif.fonte === 'mappa' ? agg.mappa : agg.lore).push(ctx.rif.nome);

    // (2) mappa
    const am = scegli(agganciMappa(ctx), lettera, usati.mappa, variante); if (am) { pezzi.push(am.x); agg.mappa.push(am.et); }
    // (1) lore
    const al = scegli(agganciLore(ctx), lettera, usati.lore, variante); if (al) { pezzi.push(al.x); agg.lore.push(al.et); }
    // (3) flag
    let pagato = null;
    // Ogni conseguenza sta in una strada sola: con una soltanto, le altre due non ne parlano.
    const prendiFlag = lista => lista[(idx + variante) % Math.max(3, lista.length)] || null;
    const fp = prendiFlag(ctx.flag.filter(f => !f.m)), fs = prendiFlag(ctx.flag.filter(f => f.m));
    if (fp && fp.debole) { pezzi.push(riempi(ACCENNO[lettera], { flag: fp.t }, plur)); agg.flag.push(fp.t); }
    else if (fp) { const rc = RICHIAMO[lettera]; pezzi.push(riempi(rc[variante % rc.length], { flag: fp.t }, plur)); agg.flag.push(fp.t); if (lettera === 'A') pagato = fp.t; }
    pezzi.push(cs ? m[2] : riempi(m[2], d, plur, gplur));

    // Livello Master
    const mast = [];
    const sl = scegli(segretiLore(ctx).map(x => ({ ...x, per: 'CBA' })), lettera, usati.seg, variante);
    const sm = lettera === 'C' || !sl ? scegli(segretiMappa(ctx).map(x => ({ ...x, per: 'CAB' })), lettera, usati.seg, variante) : null;
    if (calmo && lettera === 'A') {
      if (ctx.prof && ctx.prof.passato) mast.push(`Sottotesto: il passato di ${ctx.lead.nome} (${ctx.prof.passato}) qui è memoria, non innesco. Può colorare uno sguardo o una battuta; da solo non fa scattare uno scontro`);
      else if (ctx.memoria) mast.push('Sottotesto: guerre e violenze nominate nel testo appartengono al passato. Pesano sugli sguardi, non sulle armi');
    }
    if (fs) { mast.push(lettera === 'C' ? `Flag segreto in gioco, «${fs.t}»: questa strada è l'occasione per farne trapelare un pezzo` : `Flag segreto in gioco, «${fs.t}»: i giocatori non lo sanno, ma pesa su come reagisce il mondo`); agg.flag.push(fs.t + ' (master)'); }
    if (lettera === 'C') { if (sm) { mast.push(sm.x + ' È il posto giusto per ciò che questa strada nasconde.'); agg.mappa.push('Segreto: ' + sm.et); } if (sl) { mast.push(sl.x); agg.lore.push(sl.et); } }
    else { if (sl) { mast.push(sl.x); agg.lore.push(sl.et); } else if (sm) { mast.push(sm.x); agg.mappa.push('Segreto: ' + sm.et); } }
    if (cs) { d.X = cs.chiede.nome; d.Y = cs.accusato.nome; }
    const dq = (cs ? Indizi.DIETRO : ct ? DIETRO_CONTO : lu ? DIETRO_ALTRI[lu.tipo] || DIETRO_LUTTO : calmo ? DIETRO_CALMO : DIETRO)[lettera]; mast.push(riempi(dq[variante % dq.length], d, plur, gplur));

    // Conseguenze: flag proposti. Le mosse nuove portano i propri; «Ostilità aperta» esiste solo se in scena c'e' tensione vera.
    const nomeAnt = ctx.ant ? ctx.ant.forme.con : '', nomeTer = ctx.ter ? ctx.ter.forme.con : '';
    const set = [], pulisci = s => s.replace(/\s+/g, ' ').replace(/[:\s]+$/, '').trim();
    const metti = (t, mm) => { t = pulisci(t); if (t && !set.some(x => chiaveFlag(x.t) === chiaveFlag(t))) set.push({ t, m: !!mm }); };
    if (ex.f) for (const t of ex.f) metti(riempi(t, d, plur, gplur));
    else {
      if (lettera === 'A' && !calmo) metti('Ostilità aperta ' + (nomeAnt || Lf));
      if (lettera === 'B' && (nomeTer || nomeAnt)) metti('Accordo fragile ' + (nomeTer || nomeAnt));
    }
    if (lettera === 'C') { if (sm) metti('Indizio verso ' + sm.et, true); else if (sl) metti('Vicino alla verità: ' + sl.et, true); else if (!ex.f) metti('Domanda aperta ' + Lf); }
    if (!ex.f) metti(riempi(FLAG2[lettera][ctx.arche.id] || FLAG2[lettera].svolta, { Lf, Fa: ctx.fulcroForme ? 'Preso con la forza: ' + ctx.fulcroForme.nome : 'Bottino preso con la forza ' + Lf, Fc: ctx.fulcroForme ? 'Segno riconosciuto: ' + ctx.fulcroForme.nome : 'Segno riconosciuto ' + Lf, Af: nomeAnt || 'con gli avversari', Tf: ctx.ter ? ctx.ter.forme.a : (nomeAnt ? ctx.ant.forme.a : '') }, plur));

    // Dialoghi: battuta d'apertura e replica, pronte da ritoccare. Chi parla: il protagonista e chi ha davanti.
    const dialoghi = [], chiL = ctx.lead ? ctx.lead.nome : 'Qualcuno del gruppo', chiC = ctx.contro ? ctx.contro.eti : ex.c || ({ tensione: "L'altra parte", negoziato: "L'altra parte", dialogo: "L'altra persona", riposo: 'Chi divide il fuoco' })[ctx.arche.id] || (ctx.lead ? 'Chi è al suo fianco' : 'Un compagno');
    if (cs) dialoghi.push(...Indizi.dialoghi(cs, ex.dr));
    else if (ex.dr && vDial) { for (const [w, x] of DIALOGHI_CONTO[ex.dr](vDial)) dialoghi.push({ chi: w === 'X' ? ct.a.nome : w === 'Y' ? ct.b.nome : vDial.T, x }); }
    else if (typeof ex.d === 'string') { const p = ctx.prof || {};
      const righe = SOGLIA[ex.d]({ N: ctx.lead && ctx.lead.nome, gruppo: !ctx.lead, eta: p.eta, P: p.passato, io: p.io, so: p.so || 'Ho due mani e so lavorare', per: p.per || 'lavorare', rif: ctx.rif, E: ctx.epoca, dif: lv >= 2 ? 2 : ctx.accolto ? 0 : 1, v: variante % 2 });
      for (const [w, x] of righe) dialoghi.push({ chi: w === 'L' ? chiL : chiC, x: x.replace(/\s+/g, ' ').trim() }); }
    else if (ex.d) dialoghi.push({ chi: chiL, x: riempi(ex.d[0], d, plur, gplur) }, { chi: chiC, x: riempi(ex.d[1], d, plur, gplur) });

    const dopoPunto = s => s.replace(/([.!?]) ([a-zàèéìòù])/g, (_, p, c) => p + ' ' + c.toUpperCase());
    return { titolo: m[0], testo: dopoPunto(pezzi.map(frase).join(' ')), master: dopoPunto(mast.map(frase).join(' ')), set, clear: pagato ? [pagato] : [], agganci: agg, fonte: 'locale',
      dialoghi, postura: ex.p || POSTURA[lettera][0], rischio: ex.r || POSTURA[lettera][1], intento: ctx.arche.id, livello: lv };
  }

  function genera(progetto, scena, variante = 0, master = true) {
    const ctx = contesto(progetto, scena, master), usati = { mappa: new Set(), lore: new Set(), flag: new Set(), seg: new Set() };
    return { A: generaRamo(ctx, 'A', variante, usati), B: generaRamo(ctx, 'B', variante, usati), C: generaRamo(ctx, 'C', variante, usati) };
  }
  function rigeneraUno(progetto, scena, lettera, variante, master = true) {
    const ctx = contesto(progetto, scena, master), usati = { mappa: new Set(), lore: new Set(), flag: new Set(), seg: new Set() };
    return generaRamo(ctx, lettera, variante, usati);
  }

  // Dopo un'eliminazione: toglie i riferimenti a cio' che non esiste piu' (schede, luoghi della mappa, immagini, flag non piu' ereditati).
  // Restituisce quanti riferimenti ha sistemato. Il testo gia' scritto non viene toccato.
  function pulisci(p, immagini) {
    let n = 0; const lore = new Set((p.lore || []).map(c => c.id)), M = p.mappa, haLuogo = (id, nome) => { const l = M && id ? Mappa.perId(M, id) : null; return !!l && (nome == null || !l.nome || l.nome === nome); };
    const tieni = (lista, ok) => { const k = (lista || []).filter(ok); if (k.length !== (lista || []).length) n++; return k; };
    for (const c of p.lore || []) { c.collegamenti = tieni(c.collegamenti, id => lore.has(id) && id !== c.id); if (c.mappa && !haLuogo(c.mappa)) { c.mappa = null; n++; }
      const eRazza = id => (p.lore || []).some(x => x.id === id && x.tipo === 'razza' && x !== c);
      if (c.madre && (c.tipo !== 'razza' || !eRazza(c.madre))) { c.madre = null; n++; } if (c.razza && !eRazza(c.razza)) { c.razza = null; n++; } }
    for (const s of p.scene || []) {
      s.personaggi = tieni(s.personaggi, id => lore.has(id));
      const l = s.luogo; if (l && ((l.t === 'lore' && !lore.has(l.id)) || (l.t === 'mappa' && !haLuogo(l.id, l.nome)))) { s.luogo = { t: 'libero', id: null, nome: l.nome || '' }; n++; }
      if (immagini && s.immagini) s.immagini = tieni(s.immagini, id => immagini.has(id));
      const ered = new Set(flagAttivi(p, s.id).map(f => chiaveFlag(f.t))), vivo = t => ered.has(chiaveFlag(t));
      if (s.flagUsati) s.flagUsati = tieni(s.flagUsati, vivo);
      if (s.flagClear) s.flagClear = tieni(s.flagClear, vivo);
      if (s.rami) for (const k of 'ABC') { const r = s.rami[k]; if (r && r.clear) r.clear = tieni(r.clear, vivo); }
      if (s.scelta && !(s.rami && s.rami[s.scelta])) { s.scelta = null; n++; }
    }
    return n;
  }

  // Come il motore ha letto la scena: lo mostra l'interfaccia prima di generare, cosi' l'autore puo' correggere.
  function lettura(progetto, scena) {
    const c = contesto(progetto, scena, true), p = c.prof;
    return { intento: c.arche, livello: c.livello, livelloNome: LIVELLI[c.livello], forzato: c.forzato, memoria: c.memoria,
      epoca: { id: c.epoca.id, nome: c.epoca.nome, fonte: c.epoca.fonte },
      protagonista: c.lead ? { nome: c.lead.nome, dalTesto: !!c.lead.virtuale, eta: p.eta, natura: p.natura, oggi: p.daRuolo ? '' : p.oggi, passato: p.passato,
        razza: p.pop ? p.pop.razza : '', sottorazza: p.pop ? p.pop.sottorazza || '' : '', naturaPopolo: p.pop ? p.pop.natura : '', longevita: p.pop ? p.pop.longevita : '', fase: p.fase } : null,
      caso: c.caso ? { cose: c.caso.cose, fatto: c.caso.fatto, accusato: c.caso.accusato ? c.caso.accusato.nome : '', chiede: c.casoPieno ? c.caso.chiede.nome : '', dice: c.caso.dice || '', pieno: c.casoPieno } : null,
      controparte: c.contro ? { nome: c.contro.eti, implicita: !!c.contro.implicito } : null,
      presenti: c.presenti.map(x => x.nome), senzaScheda: c.senzaScheda, morti: c.morte, mortoIgnoto: c.ignoto,
      conto: c.conto ? (z => ({ tra: [c.conto.a.nome, c.conto.b.nome], fatto: z.x, fonte: z.da ? z.da.nome : 'testo della scena', dalleSchede: !!z.da, attivo: c.contoAttivo }))(c.conto.fatti.find(y => y.da) || c.conto.fatti[0]) : null,
      luogo: c.luogo.nome ? { nome: c.luogo.nome, dalTesto: !!c.luogo.daTesto } : null };
  }

  // Quali pilastri sono disponibili per questa scena (serve all'interfaccia per dire cosa manca).
  function pilastri(progetto, scena) {
    const c = contesto(progetto, scena, true);
    return { lore: (progetto.lore || []).length > 0, mappa: !!progetto.mappa, mappaLuogo: !!c.luogo.map, flag: c.flag.length > 0, input: !!(scena.momento || '').trim(), arche: c.arche, livello: c.livello };
  }

  // Contesto in testo semplice per l'AI facoltativa: la lettura della scena e gli stessi quattro pilastri, niente di piu'.
  function contestoAI(progetto, scena) {
    const c = contesto(progetto, scena, true), M = c.M, r = [], p = c.prof;
    const nomeRz = id => { const z = id ? c.lore.find(y => y.id === id && y.tipo === 'razza') : null; return z ? z.nome : ''; };
    const card = y => (x => `- [${x.tipo === 'razza' && nomeRz(x.madre) ? 'sottorazza' : x.tipo}] ${x.nome}: ${[x.sommario, x.testo].filter(Boolean).join(' ').slice(0, 500)}` + (x.tipo === 'razza' && nomeRz(x.madre) ? ` | Razza madre: ${nomeRz(x.madre)}` : '') + (x.tipo === 'razza' && x.natura ? ` | Natura: ${x.natura}` : '') + (x.tipo === 'razza' && x.longevita ? ` | Longevità: ${x.longevita}` : '') + (x.tipo === 'razza' && x.tratti ? ` | Tratti: ${x.tratti}` : '') + (x.tipo === 'personaggio' && nomeRz(x.razza) ? ` | Popolo: ${nomeRz(x.razza)}` : '') + (x.eta ? ` | Età: ${x.eta}` : '') + (x.oggi ? ` | Oggi: ${x.oggi}` : '') + (x.passato ? ` | Passato (sottotesto): ${x.passato}` : '') + (x.voce ? ` | Voce: ${x.voce}` : '') + (x.ruolo ? ` | Ruolo: ${x.ruolo}` : '') + (x.obiettivo ? ` | Obiettivo: ${x.obiettivo}` : '') + (x.segreto ? ` | SEGRETO (solo master): ${x.segreto}` : '') + (x.soloMaster || x.tipo === 'segreto' ? ' | SOLO MASTER' : ''))(y._orig || y);
    r.push('PROGETTO: ' + (progetto.titolo || 'Senza titolo'));
    r.push('\n## 0. LETTURA DELLA SCENA (vincolante)');
    r.push('Intento: ' + c.arche.nome + (c.forzato ? ' (scelto dall\'autore)' : '') + '.');
    r.push('Livello di conflitto: ' + LIVELLI[c.livello] + '.' + (c.livello < 2 ? ' Nessuno scontro, imboscata o rissa: al massimo diffidenza, controlli, cautela.' : ''));
    r.push('Epoca: ' + c.epoca.nome + '.');
    if (c.lead) r.push('Protagonista: ' + c.lead.nome + (p.natura ? ', ' + p.natura : '') + (p.pop ? ', ' + p.pop.forme.di + (p.pop.sottorazza ? ' (sottorazza ' + formeP(p.pop.razza).di + ')' : '') + (p.pop.naturaNome ? ', natura ' + p.pop.naturaNome.toLowerCase() : '') + (p.pop.longevita ? ', longevità ' + p.pop.longevita : '') : '') + (p.eta != null ? ', ' + p.eta + ' anni' : '') + (p.oggi ? '. Oggi: ' + p.oggi : '') + (p.passato ? '. Passato (solo sottotesto, mai innesco): ' + p.passato : '') + '.');
    r.push('Con chi parla: ' + (c.contro ? c.contro.il : '(nessuno indicato)') + '.');
    if (c.caso) r.push('Fatti e prove scritti nella scena (devono comparire in tutte e tre le strade): ' + c.caso.cose.join(', ') + '.' + (c.caso.accusato ? ' Accusato, e deve parlare: ' + c.caso.accusato.nome + '.' : '') + (c.caso.dice ? ' ' + c.caso.dice + '.' : ''));
    if (c.conto) r.push('Conto aperto tra ' + c.conto.a.nome + ' e ' + c.conto.b.nome + ' (le tre strade devono nascere da qui): ' + c.conto.fatti.slice(0, 3).map(z => z.x + ' [' + (z.da ? z.da.nome : 'testo della scena') + ']').join(' | ') + '.');
    if (c.morte.length || c.ignoto) r.push('Chi è morto: ' + (c.morte.map(x => x.nome + (x.ora ? '' : x.torna ? ' (morte passata, può apparire come spirito)' : ' (morte passata)')).concat(c.ignoto ? ['una persona, ' + c.ignoto] : []).join(', ')) + '. Chi è morto non parla e non agisce.');
    if (c.presenti.length) r.push('Presenti ma non protagonisti: ' + c.presenti.map(x => x.nome).join(', ') + '. Parlano solo i personaggi con scheda o scelti in scena.');
    r.push('\n## 1. LORE GLOBALE'); const rile = new Set([...c.pg.filter(x => !x.virtuale), ...c.citate, ...c.collegate, c.luogo.card, c.ant && c.ant.card, c.ter && c.ter.card].filter(Boolean));
    const resto = c.lore.filter(x => !rile.has(x)); r.push('Schede direttamente in scena:'); r.push([...rile].map(card).join('\n') || '(nessuna)'); r.push('Altre schede del mondo:'); r.push(resto.slice(0, 40).map(card).join('\n') || '(nessuna)');
    r.push('\n## 2. DATI DELLA MAPPA');
    if (!M) r.push('(nessuna mappa importata)');
    else { r.push(`Mondo dal seme ${M.fonte.seme}. Regni: ${M.regni.map(x => x.nome + ' (' + x.profilo + ')').join('; ')}.`); r.push('Guerre: ' + (M.conflitti.map(x => x.nome + ' dall\'anno ' + x.anno).join('; ') || 'nessuna') + '.');
      if (c.mapId) { const s = Mappa.scheda(M, c.mapId, true); if (s) { r.push('LUOGO DELLA SCENA: ' + s.titolo + (s.segreto ? ' (LUOGO SEGRETO, solo master)' : '')); for (const [k, v] of s.righe) r.push(`- ${k}: ${v}` + (k === 'Segreto' ? ' (SOLO MASTER)' : '')); } }
      else r.push('La scena non è agganciata a un luogo della mappa. Luoghi noti: ' + M.luoghi.filter(l => !l.nascosto).slice(0, 25).map(l => l.nome + ' (' + Mappa.TIPO_IT[l.tipo] + ')').join(', ') + '. Luoghi segreti (solo master): ' + (M.luoghi.filter(l => l.nascosto).map(l => l.nome + ': ' + l.descr).join('; ') || 'nessuno') + '.');
      r.push('Storia recente: ' + M.storia.slice(-6).map(h => h.anno + ': ' + h.testo).join(' | ')); }
    r.push('\n## 3. FLAG ATTIVI (conseguenze delle scene precedenti)'); r.push(c.flag.map(f => '- ' + f.t + (f.m ? ' (SOLO MASTER)' : '')).join('\n') || '(nessuno)');
    r.push('\n## 4. SCENA'); r.push('Cosa sta succedendo in questo momento: ' + (scena.momento || '(non indicato)')); r.push('Personaggi in scena: ' + (c.pg.map(x => x.nome).join(', ') || '(il gruppo)'));
    r.push('Luogo: ' + (c.luogo.nome || '(non indicato)')); r.push('Tono: ' + ((TONI.find(t => t.id === c.tono) || {}).nome || c.tono));
    return r.join('\n');
  }

  const api = { TONI, APPROCCI, genera, rigeneraUno, contesto, contestoAI, flagAttivi, flagPertinenti, chiaveFlag, archetipo, pilastri, primaFrase, lettura, leggi, pulisci, popolo, LIVELLI, EPOCA_ID, NATURE: NATURE.map(x => [x[0], x[1], x[3]]),
    INTENTI: INTENTI.map(x => [x[0], x[1]]).concat([['svolta', 'Punto di svolta']]) };
  root.Lab = root.Lab || {}; root.Lab.Motore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
