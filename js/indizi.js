// Rokolam's Lab: fatti, prove e spiegazioni lette dal testo di una scena.
// Quando qualcosa è stato tagliato, rubato, manomesso e in scena c'è una prova o qualcuno che si spiega, la scena è un'indagine:
// qui si legge che cosa è successo, che cosa lo prova, chi è accusato e che cosa dice, e si scrivono le tre strade con quegli oggetti.
// Nessuna AI: regole di lettura e modelli di frase. Se il testo non dà abbastanza elementi, leggi() restituisce null e il motore va avanti come sempre.
(function (root) {
  'use strict';
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const maiuscola = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const elenco = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
  const frasi = x => String(x || '').split(/(?<=[.!?;])\s+|\n+/).map(y => y.trim().replace(/\s+/g, ' ').replace(/[.!?;:,\s]+$/, '')).filter(Boolean);
  const L = '\\p{L}', ART = "(?:il|lo|la|i|gli|le|un|uno|una)\\s+|(?:l|un)['’]\\s*", PARTITIVI = "(?:dei|degli|delle|del|dello|della|alcuni|alcune)\\s+|dell['’]\\s*|";

  // Che cosa può essere successo a una cosa. «assente»: la cosa non c'è più, quindi non si può mettere sul tavolo.
  const GUASTI = 'tagliat|recis|spezzat|manomess|sabotat|forzat|scassinat|svuotat|sostituit|avvelenat|strappat|danneggiat|falsificat|cancellat|segat|allentat|sciolt|lacerat|rovinat|contraffatt|rott|apert|spostat|rovesciat|versat|bruciat|distrutt';
  const ASSENTI = 'rubat|trafugat|sparit|scompars|svanit|sottratt|portat[oaie] via|nascost|vendut|consegnat';
  const DEBOLI = /^(rott|apert|spostat|rovesciat|versat|bruciat|distrutt|nascost|vendut|consegnat)/;
  const RE_TROVA = "(?:trov[ao]|trovano|scopr[eo]|scoprono|nota|notano|ved[eo]|vedono|riconosce|riconoscono|scova|raccoglie|scorge|rinviene|estrae|tira fuori)";
  const RE_DIFESA = "(giura|ammette|confessa|nega|si difende|si giustifica|protesta|insiste|sostiene|assicura|ripete|spiega|risponde|dice)";
  const PASSATO = /\b(un tempo|anni fa|secoli fa|in passato|da giovane|una volta)\b/;

  // Articolo di una preposizione articolata: «sul coltello» → «il coltello».
  const daPrep = p => { p = norm(p).replace('’', "'"); return /'$/.test(p) ? "l'" : /gli$/.test(p) ? 'gli' : /lle$/.test(p) ? 'le' : /llo$/.test(p) ? 'lo' : /lla$/.test(p) ? 'la' : /(sui|nei|dai|ai|dei)$/.test(p) ? 'i' : 'il'; };
  // Forma determinata: «dei fili di canapa» → «i fili di canapa», «un pugnale» → «il pugnale».
  function determinata(n) {
    n = String(n || '').trim().replace(/’/g, "'");
    const m = n.match(/^(il|lo|la|i|gli|le|un|uno|una|dei|degli|delle|del|dello|della|alcuni|alcune)\s+(.+)$/i) || n.match(/^(l'|un'|dell')\s*(.+)$/i); if (!m) return null;
    const a = m[1].toLowerCase(), r = m[2], voc = /^[aeiouàèéìòù]/i.test(r), imp = /^(s[^aeiou]|z|gn|ps|x)/i.test(r);
    const d = { un: voc ? "l'" : 'il', uno: 'lo', una: voc ? "l'" : 'la', "un'": "l'", dei: 'i', degli: 'gli', delle: 'le', del: 'il', dello: 'lo', della: 'la', "dell'": "l'", alcuni: voc || imp ? 'gli' : 'i', alcune: 'le' }[a] || a;
    const plur = /^(i|gli|le)$/.test(d), testa = r.split(/\s+/)[0].toLowerCase(), gen = /^(la|le)$/.test(d) ? 'f' : /^(il|lo|i|gli)$/.test(d) ? 'm' : /(a|ione|ta|tà)$/.test(testa) ? 'f' : /o$/.test(testa) ? 'm' : '';
    return { art: d, resto: r, testa, plur, gen, il: d.endsWith("'") ? d + r : d + ' ' + r };
  }
  // «il coltello di Bastiano» detto da o a qualcuno: «il tuo coltello», «la mia fune».
  function possessivo(o, chi, basso) {
    if (!o.gen) return basso ? o.breve : maiuscola(o.breve);
    const P = { mio: { m: ['il mio', 'i miei'], f: ['la mia', 'le mie'] }, tuo: { m: ['il tuo', 'i tuoi'], f: ['la tua', 'le tue'] }, suo: { m: ['il suo', 'i suoi'], f: ['la sua', 'le sue'] } }[chi];
    return (basso ? x => x : maiuscola)(P[o.gen][o.plur ? 1 : 0] + ' ' + o.breve.replace(/^(il|lo|la|i|gli|le)\s+|^l'/, ''));
  }
  // Una cosa con il suo proprietario: «la fune di Grask» → breve «la fune», di Grask.
  function cosa(n, chiE) {
    const o = determinata(n); if (!o) return null;
    const m = o.il.match(/^(.*?)\s+(?:di|d')\s*([A-ZÀ-Ý][\p{L}'’-]+(?:\s+[A-ZÀ-Ý][\p{L}'’-]+)*)$/u);
    o.di = m ? chiE(m[2]) : null; o.breve = m && o.di ? m[1] : o.il; return o;
  }

  // Da terza a prima persona, quando il verbo si lascia girare con certezza. Se si parla alla persona nominata, «impedire a Grask» diventa «impedirti».
  function primaPersona(x, aChi, nega) {
    if (nega) { if (/\bnon\b/.test(x)) return null; x = x.replace(/^(di|che)\s+/i, '$1 non '); }
    let m = x.match(/^di\s+(non\s+)?(?:averlo|averla|averli|averle)\s+(.+)$/i), o = null;
    if (m) o = (m[1] || '') + ({ lo: "l'ho", la: "l'ho", li: 'li ho', le: 'le ho' })[x.match(/aver(lo|la|li|le)/i)[1].toLowerCase()] + ' ' + m[2];
    else if ((m = x.match(/^di\s+(non\s+)?aver(?:e)?\s+(.+)$/i))) o = (m[1] || '') + 'ho ' + m[2];
    else if ((m = x.match(/^di\s+(non\s+)?essere\s+(.+)$/i))) o = (m[1] || '') + 'sono ' + m[2];
    else if ((m = x.match(/^(?:che\s+)?(non\s+|lo\s+|la\s+)?(\p{L}+)(\s+.+)?$/iu))) {
      const v = m[2].toLowerCase(), io = { ha: 'ho', aveva: 'avevo', era: 'ero', 'è': 'sono', sa: 'so', deve: 'devo', vuole: 'voglio', 'può': 'posso', ama: 'amo', cerca: 'cerco' }[v] || (/^\p{L}{2,}[aei]va$/u.test(v) ? v.replace(/a$/, 'o') : null);
      // «che è stato Guido», «che era già tagliata»: il soggetto non è chi parla.
      if (io && !(v === 'è' || (v === 'era' && !/^\s+(solo|lì|qui|fuori|altrove|con)\b/.test(m[3] || '')))) o = (m[1] || '') + io + (m[3] || ''); }
    if (!o) return null;
    if (aChi && norm(o).includes(norm(aChi))) { const n = aChi.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const i = o.search(new RegExp("(\\p{L}+[aei]r)e\\s+(?:a\\s+|ad\\s+)?" + n + '(?!\\p{L})', 'u')); if (i < 0) return null;
      const re = new RegExp("(\\p{L}+[aei]r)e\\s+(?:a\\s+|ad\\s+)?" + n + '(?!\\p{L})', 'u'); let dopo = o.slice(i).replace(re, '$1ti');
      dopo = dopo.replace(/(che|chi|dove|cosa)\s+(?:lo|la|gli|le)\s+(?=\p{L})/gu, '$1 ti ').replace(/(che|chi|dove|cosa)\s+l['’]\s*(?=\p{L})/gu, '$1 ti ');
      o = o.slice(0, i) + dopo; if (norm(o).includes(norm(aChi))) return null; }
    if (/\b(suo|sua|suoi|sue)\b/.test(o)) return null;
    return maiuscola(o);
  }

  // persone: schede Personaggio visibili e personaggi scelti in scena; scelti: quelli messi in scena.
  function leggi(momento, persone, scelti) {
    const primo = c => norm(c.nome).split(/\s+/)[0], chiE = n => { const w = norm(n).split(/\s+/)[0]; return persone.find(c => norm(c.nome) === norm(n)) || persone.find(c => primo(c) === w) || (/^[A-ZÀ-Ý]/.test(String(n)) ? { nome: String(n).trim(), estraneo: true } : null); };
    // L'ultimo nome prima di un verbo è chi lo compie.
    const soggetto = x => { const a = [...x.matchAll(/(?:^|[^\p{L}])([A-ZÀ-Ý][\p{L}'’-]{1,})/gu)].map(m => m[1]).filter(w => persone.some(c => primo(c) === norm(w))); if (a.length) return chiE(a[a.length - 1]); const u = x.match(/([A-ZÀ-Ý][a-zà-ÿ]{2,})\s*$/); return u && !/^(All|Alla|Allo|Quando|Mentre|Poi|Ma|Qualcuno)$/.test(u[1]) ? chiE(u[1]) : null; };
    const c = { ogg: null, danno: '', assente: false, debole: false, ritrovata: false, verbo: '', fatto: '', prova: null, dove: null, difesa: '', tipo: '', accusato: null, scopre: null, trova: null, accusa: null };
    const mette = (nome, resto) => { const o = cosa(nome, chiE); if (!o || persone.some(p => primo(p) === norm(o.testa))) return false; c.ogg = o; c.danno = resto.trim().replace(/\s+(?:da|dal|dalla|per mano di)\s+[A-ZÀ-Ý].*$/u, ''); c.assente = new RegExp('^(?:' + ASSENTI + ')', 'i').test(resto.trim()); c.debole = DEBOLI.test(norm(resto)) && !/^(bruciat|distrutt)/.test(norm(resto)); return true; };
    for (const f of frasi(momento)) { if (PASSATO.test(norm(f))) continue;
      // 1. il fatto: «la fune di Grask è stata tagliata a metà», «qualcuno ha rubato la mappa», «manca la cassa»
      if (!c.ogg) { let m = f.match(new RegExp('^(.*?)(?:^|[^' + L + "])((?:" + ART + ")[^.,;:!?]*?)\\s+(?:è|sono|era|erano)\\s+(stat[oaie]\\s+)?((?:" + GUASTI + '|' + ASSENTI + ')[oaie]?(?![' + L + '])[^.,;:!?]*)', 'iu'));
        // «la barca che gli aveva prestato è sparita»: la cosa è la barca, il «gli» dopo il «che» non è un articolo.
        const rel = m && m[2].match(/^(.+?)\s+che\s+(?:.*\s)?(?:gli|le|lo|la|li|mi|ti|ci|vi)\s+(?:aveva|avevano|ha|hanno)\s+\p{L}+$/iu);
        if (m) { const taglio = m[2].match(/^.*(?:^|\s)(?:che|dove|perché|e)\s+((?:il|lo|la|i|gli|le|un|uno|una)\s.+|(?:l|un)['’].+)$/iu), nome = rel ? rel[1] : taglio ? taglio[1] : m[2], forte = !!m[3] || !DEBOLI.test(norm(m[4]));
          if (forte && mette(nome, m[4])) { c.fatto = determinata(nome).il + ' ' + f.slice(f.indexOf(m[2]) + m[2].length).trim().split(/[.,;:!?]/)[0]; const v = f.slice(0, f.indexOf(nome)); if (new RegExp(RE_TROVA + '(?![' + L + '])', 'iu').test(v)) c.scopre = soggetto(v.replace(new RegExp(RE_TROVA + '.*$', 'iu'), '')); } }
        if (!c.ogg && (m = f.match(new RegExp('^(.*?)(?:^|[^' + L + '])(ha|hanno|aver|avere)\\s+(?:già\\s+|appena\\s+)?((?:' + GUASTI + '|' + ASSENTI + ')o?)\\s+((?:' + ART + ')[^.,;:!?]+)', 'iu')))) {
          const nome = m[4].trim(), o = determinata(nome), part = norm(m[3]).replace(/o$/, '') + (o && o.gen === 'f' ? (o.plur ? 'e' : 'a') : o && o.plur ? 'i' : 'o');
          if (mette(nome, part)) { c.fatto = c.ogg.il + (c.ogg.plur ? ' sono stat' + (c.ogg.gen === 'f' ? 'e ' : 'i ') : ' è stat' + (c.ogg.gen === 'f' ? 'a ' : 'o ')) + part;
            const s = soggetto(m[1]), ac = f.match(/accus\p{L}*\s+([A-ZÀ-Ý][\p{L}'’-]+)/u); if (ac) { c.accusa = chiE(ac[1]); c.scopre = c.scopre || soggetto(f.slice(0, ac.index)); } else if (s && !new RegExp('(?:nega|giura|sostiene|assicura)\\s+di\\s+non', 'iu').test(f) && /^ha/i.test(m[2])) c.accusa = s; } }
        if (!c.ogg && (m = f.match(new RegExp('^(.*?)(?:^|[^' + L + '])(?:manca|mancano|è\\s+sparit[oa]|sono\\s+sparit[ie]|è\\s+scompars[oa]|sono\\s+scompars[ie])\\s+((?:' + ART + ')[^.,;:!?]+)', 'iu'))) && mette(m[2], 'sparit' + ((o => o && o.gen === 'f' ? (o.plur ? 'e' : 'a') : o && o.plur ? 'i' : 'o')(determinata(m[2]))))) { c.assente = true; c.fatto = (c.ogg.plur ? 'mancano ' : 'manca ') + c.ogg.il; } }
      // 2. la prova: «trova sul coltello di Bastiano dei fili di canapa», «trova la lettera nella borsa di Bastiano»
      if (!c.prova) { const PREP = "((?:sul|sullo|sulla|sui|sugli|sulle|nel|nello|nella|nei|negli|nelle)\\s+|(?:sull|nell)['’]\\s*|(?:tra|fra|sotto|dentro|dietro|accanto a|vicino a)\\s+(?=(?:il|lo|la|i|gli|le)\\s|l['’])|(?:addosso a|in mano a|in tasca a)\\s+)", v = new RegExp('(?:^|[^' + L + '])' + RE_TROVA + '\\s+(.*)$', 'iu');
        const g = f.match(new RegExp('^(?:.*?[,;:]\\s*)?' + PREP + '([^,;:]+?)\\s+((?:[A-ZÀ-Ý][' + L + "'’-]+\\s+)?" + ')' + RE_TROVA + '\\s+((?:' + PARTITIVI + ART + ')[^,;:]+)$', 'iu'));
        if (g && !/^(tra|fra|sotto|dentro|dietro|accanto|vicino|addosso|in )/i.test(g[1])) { const p = determinata(g[4]), z = daPrep(g[1].trim()), dove = cosa(z.endsWith("'") ? z + g[2] : z + ' ' + g[2], chiE), chi = dove && dove.di; if (p && (chi || c.ogg)) { c.prova = Object.assign(p, { breve: p.il }); c.dove = dove; c.trova = g[3].trim() ? soggetto(g[3]) : null; if (chi && !(c.trova && chi.nome === c.trova.nome)) c.sospetto = chi; } }
        const m = c.prova ? null : f.match(v); if (m) { const r = m[1].split(/[,;:]/)[0], prima = f.slice(0, m.index + 1);
          let a = r.match(new RegExp('^' + PREP + '(.+?)\\s+((?:' + PARTITIVI + ART + ').+)$', 'iu')), b = a ? null : r.match(new RegExp('^((?:' + PARTITIVI + ART + ').+?)\\s+' + PREP + '(.+)$', 'iu'));
          // «sul coltello di Bastiano dei fili»: il taglio giusto è dopo il nome proprio.
          const pr = a ? a[1] : b ? b[2] : '', lu = a ? a[2] : b ? b[3] : '', pv = a ? a[3] : b ? b[1] : '';
          if (pr) { const nudo = /^(addosso|in mano|in tasca)/i.test(pr), p = determinata(pv), dove = nudo ? null : cosa(/^(sul|sull|nel|nell)/i.test(pr) ? (z => z.endsWith("'") ? z + lu : z + ' ' + lu)(daPrep(pr.trim())) : lu, chiE), chi = nudo ? chiE(lu) : dove && dove.di;
            if (p && (chi || c.ogg)) { c.prova = Object.assign(p, { breve: p.il }); c.dove = dove; c.trova = soggetto(prima); if (chi && !(c.trova && chi.nome === c.trova.nome)) c.sospetto = chi; } } } }
      // 3. la spiegazione: «Bastiano giura che voleva solo…», «nega di aver toccato la cassa»
      { const m = f.match(new RegExp('^(.*?)(?:^|[^' + L + '])' + RE_DIFESA + '(?:\\s+(.*))?$', 'iu'));
        if (m) { const chi = soggetto(m[1]) || (m[1].trim() ? null : c.sospetto || c.accusa), v = m[2].toLowerCase(), r = (m[3] || '').trim();
          const debole = /^(dice|risponde|spiega|ripete|insiste|sostiene|assicura|protesta)$/.test(v); if (chi && !(debole && !(c.sospetto && c.sospetto.nome === chi.nome) && !(c.accusa && c.accusa.nome === chi.nome)) && !c.difesaDi) {
            const s = r.match(/^(che\s+|di\s+)(.+)$/i); c.difesaDi = chi; c.verbo = v; c.difesa = s ? r : ''; c.dice = s ? maiuscola(chi.nome) + ' ' + v + ' ' + r : '';
            c.tipo = v === 'nega' || /^(?:che |di )?non\b/.test(r) || /innocen|non c'entra|estrane/.test(r) ? 'nega' : v === 'ammette' || v === 'confessa' || /\b(per impedire|per proteggere|per salvare|voleva|doveva|cercava di)\b/.test(r) ? 'ammette' : 'spiega'; } } }
      if (!c.accusa) { const m = f.match(/accus(?:a|ano|ato|ata)\s+(?:è\s+)?([A-ZÀ-Ý][\p{L}'’-]+)/u) || f.match(/([A-ZÀ-Ý][\p{L}'’-]+)\s+(?:è|viene)\s+accusat[oa]/u) || f.match(/sospett\p{L}*\s+(?:di\s+)?([A-ZÀ-Ý][\p{L}'’-]+)/u); if (m) { c.accusa = chiE(m[1]); if (/^accus|^sospett/.test(m[0])) c.scopre = c.scopre || soggetto(f.slice(0, m.index)); } }
    }
    if (c.ogg && c.assente && c.prova && c.prova.testa === c.ogg.testa) { c.ritrovata = true; c.assente = false; c.danno = ''; c.prova = null; }
    const elementi = [c.ogg, c.prova, c.difesaDi, c.accusa].filter(Boolean).length;
    c.accusato = c.sospetto || c.accusa || (c.ogg || c.prova ? c.difesaDi : null) || null;
    if (c.difesaDi && c.accusato && c.difesaDi.nome !== c.accusato.nome) { c.difesa = ''; c.dice = ''; c.tipo = ''; }
    if (!(c.ogg || c.prova) || (elementi < 2 && !c.ritrovata && !(c.ogg && !c.debole))) return null;
    const Y = c.accusato, diverso = (p, ...x) => p && !x.some(z => z && z.nome === p.nome), S = p => p && scelti.some(z => z.nome === p.nome);
    // Chi chiede conto: chi ha subito il danno, poi chi ha trovato la prova, poi chi ha scoperto il fatto, poi un altro scelto in scena.
    const cand = [c.ogg && c.ogg.di, c.trova, c.scopre].filter(p => p && !p.estraneo && diverso(p, Y));
    c.chiede = cand.find(S) || scelti.find(p => diverso(p, Y)) || cand[0] || null;
    c.vittima = !!(c.ogg && c.ogg.di && c.chiede && c.ogg.di.nome === c.chiede.nome);
    c.testimone = [c.trova, c.scopre].find(p => p && diverso(p, Y, c.chiede)) || null;
    c.primo = [c.scopre].find(p => p && diverso(p, Y, c.chiede, c.testimone)) || null;
    c.pieno = !!(Y && !Y.estraneo && c.chiede);
    // Le cose della scena, nell'ordine in cui raccontano il fatto.
    c.cose = [c.ogg && (c.assente ? 'il posto vuoto dove ' + (c.ogg.plur ? 'stavano ' : 'stava ') + c.ogg.il : (c.vittima ? possessivo(c.ogg, 'suo', true) : c.ogg.il) + (c.danno ? ' ' + c.danno : '')), c.dove && c.dove.il, c.prova && c.prova.il].filter(Boolean);
    return c;
  }

  // ---------- le tre strade ----------
  // Ogni voce: [titolo, testo, esito, { p: postura, r: rischio, f: conseguenze, dr: dialogo }], come le altre mosse del motore.
  function strade(c) {
    const X = c.chiede.nome, Y = c.accusato.nome, Z = c.testimone && c.testimone.nome, T = c.primo && c.primo.nome, O = c.ogg, P = c.prova, D = c.dove, lista = elenco(c.cose), am = c.tipo === 'ammette', ne = c.tipo === 'nega';
    const v = (o, s, p) => o && o.plur ? p : s, dice = c.dice ? c.dice + '. ' : '', ult = P || D || O, vuoto = c.assente && !P && !D, ultima = vuoto ? 'il posto vuoto' : ult.il, piu = c.cose.length > 1, fine = O && O.gen === 'f' ? (O.plur ? 'e' : 'a') : O && O.plur ? 'i' : 'o';
    const corto = [O && !c.assente && O.breve, D && D.breve, P && P.breve].filter(Boolean), breve = corto.length ? elenco(corto) : O.breve, breveO = O ? O.breve : 'il danno';
    const fatto = c.fatto || lista, spiegazione = c.dice ? `${X} non accetta la spiegazione di ${Y} e non la scarta: la mette tra le cose da verificare.` : '';
    // Le cose in una frase in cui chi chiede conto non è il soggetto: niente «la sua fune».
    const listaN = elenco([O && (c.assente ? 'il posto vuoto dove ' + v(O, 'stava ', 'stavano ') + O.il : O.il + (c.danno ? ' ' + c.danno : '')), D && D.il, P && P.il].filter(Boolean));
    return {
      A: [['Le prove sul tavolo', (piu ? `${X} mette in fila quello che c'è, davanti a tutti: ${lista}. ` : `${X} dice la cosa com'è, davanti a tutti: ${fatto}. `) + `Poi guarda ${Y} e chiede ${am ? 'perché' : 'una spiegazione'}. ${dice}` + (am ? `Così la domanda cambia: non è più chi è stato, ma con che diritto ${Y} ha scelto per gli altri.` : ne ? `Ma ${ultima} ${vuoto ? 'racconta' : v(ult, 'racconta', 'raccontano')} un'altra cosa, e ${Y} deve spiegarlo adesso.` : `${c.dice ? 'Può bastare, o può non bastare: a decidere' : Y + ' non ha ancora risposto, e il silenzio pesa quanto ' + ultima}` + (c.dice ? ` ${v(ult, 'è', 'sono')} ${ultima}.` : '.')),
          `Se va bene, ${Y} dice tutto, compresa la parte che finora ha lasciato fuori. Se va male, ${Y} si sente sotto processo e smette di parlare.`, { p: 'A viso aperto', r: 'Chiudere la bocca a chi sa', f: [`Prove contro ${Y} mostrate a tutti`], dr: 'prove' }],
        ['Una domanda sola', `${X} non aspetta che altri facciano ordine: va da ${Y} e ` + (piu ? `nomina le cose una per una, ${breve}. ` : `dice soltanto quello che è successo: ${fatto}. `) + `Poi fa una domanda sola: ${am ? 'da quanto tempo lo aveva deciso' : "dov'era quando è successo"}. ${dice}` + (am ? `Il motivo può anche essere buono: ${O && c.danno && !c.assente ? O.breve + ' ' + v(O, 'resta', 'restano') + ' ' + c.danno : 'quello che è fatto è fatto'}, e ${X} non finge che non conti.` : `${X} ascolta la risposta e intanto guarda ${ultima}.`),
          `Se va bene, la risposta arriva subito ed è quella vera. Se va male, ${Y} capisce che cosa ${X} non sa ancora, e tace proprio quello.`, { p: 'Domanda diretta', r: 'Scoprire le proprie carte', f: [`${Y} ha dovuto rispondere a ${X}`], dr: 'domanda' }]],
      B: [['Prima rimediare, poi giudicare', `${X} separa quello che è successo da quello che serve adesso. ` + (O ? `${maiuscola(O.breve)} ${c.ritrovata ? v(O, "torna dov'era", "tornano dov'erano") : v(O, 'va ', 'vanno ') + (c.assente ? 'ritrovat' + fine : 'rimess' + fine + ' in sesto')}, e se ne occuperà ${Y}, sotto gli occhi di tutti. ` : `Tocca a ${Y} rimediare, sotto gli occhi di tutti. `)
          + (D ? `${maiuscola(D.il)} intanto ${v(D, 'resta', 'restano')} a ${Z || X}` + (P ? `, con ${P.il} ancora lì a ricordare perché. ` : '. ') : P ? `${maiuscola(P.il)} ${v(P, 'resta', 'restano')} in vista, a ricordare perché. ` : '') + spiegazione,
          `Se va bene, il danno si ripara e ${Y} ha un modo per riprendersi la fiducia. Se va male, ${X} si affida alla persona sbagliata due volte.`, { p: 'Riparazione a condizioni', r: 'Fidarsi troppo presto', f: [`${Y} deve rimediare: ${breveO}`, `Giudizio su ${Y} rimandato`], dr: 'rimedio' }],
        ['Silenzio in cambio della verità', `${X} propone a ${Y} uno scambio. ${maiuscola(breve)}: fuori da qui non ne parlerà nessuno, se ${Y} racconta tutto quello che sa, dall'inizio. ` + (am ? `Il motivo che ha dato è un pezzo della verità, e ${X} vuole l'altro: chi altro lo sapeva, e da quando.` : `${X} mette sul piatto l'unica cosa che ha: il tempo, prima che lo sappiano tutti.`),
          `Se va bene, ${Y} parla e ${X} sa finalmente che cosa c'è in gioco. Se va male, il patto copre una bugia, e adesso la coprono in due.`, { p: 'Scambio', r: 'Diventare complice', f: [`Patto di silenzio tra ${X} e ${Y}`], dr: 'scambio' }]],
      C: [['Il motivo pesa più della colpa', `${X} lascia stare ${breve}: quello che c'era da capire, lì, si è capito. A non tornare è il resto. ` + (dice || `${Y} non spiega niente, e non sembra paura. `) + (am ? `Allora ${Y} sa qualcosa che ${X} non sa, e ha preferito arrivare a questo piuttosto che dirlo.` : ne ? `Se è vero, qualcuno vuole che i sospetti finiscano proprio lì.` : `${X} comincia a chiedersi chi ${Y} stia coprendo.`) + (T ? ` E ${T}, che ha scoperto tutto prima degli altri, non ha ancora detto che cosa ha visto.` : ''),
          `Se va bene, viene fuori il pericolo vero, quello che ${Y} teneva per sé. Se va male, ${X} insegue un segreto mentre il danno resta lì.`, { p: 'Dubbio', r: 'Lasciare aperta la colpa', f: [`${Y} sa qualcosa che non dice`], dr: 'motivo' }],
        ['Torna tutto troppo bene', `${piu ? maiuscola(listaN) + ': tutto' : maiuscola(fatto) + '. Tutto'} porta a ${Y}, e ci porta in fretta. ${Z || X} riguarda ${ultima} e si ferma su un particolare che non combacia. ` + (am ? `${Y} un motivo lo ha dato subito, e chi si prende la colpa così presto di solito la toglie a qualcun altro.` : `Quello che dice ${Y} può essere una bugia, o l'unica cosa vera detta finora.`) + (T ? ` ${T} era lì prima degli altri: conviene chiedere che cosa ha trovato, e che cosa ha spostato.` : ''),
          `Se va bene, il particolare porta a un secondo nome. Se va male, ${X} concede a ${Y} il tempo di far sparire quello che manca.`, { p: 'Sospetto', r: 'Dare tempo a chi ne ha bisogno', f: [`Un particolare non combacia: ${ult.breve}`], dr: 'dubbio' }]] };
  }
  // Battute: parla sempre chi è accusato; chi chiede conto e chi ha trovato la prova gli rispondono.
  function dialoghi(c, tipo) {
    const X = c.chiede, Y = c.accusato, Z = c.testimone && !c.testimone.estraneo ? c.testimone : null, O = c.ogg, D = c.dove, P = c.prova || (c.ritrovata ? O : null), am = c.tipo === 'ammette', ne = c.tipo === 'nega';
    const io = c.difesa ? primaPersona(c.difesa, X.nome, c.verbo === 'nega') : null, des = o => o.gen === 'f' ? (o.plur ? 'e' : 'a') : o.plur ? 'i' : 'o';
    const mia = O && !c.assente ? (O.di && O.di.nome === X.nome ? possessivo(O, 'mio') : maiuscola(O.breve)) : '', tuo = D ? (D.di && D.di.nome === Y.nome ? possessivo(D, 'tuo') : maiuscola(D.breve)) : '';
    const nomi = [mia, tuo, c.prova && maiuscola(c.prova.breve)].filter(Boolean), cose = nomi.length > 1 ? nomi.map(x => x + '.').join(' ') : c.fatto ? maiuscola(c.fatto) + '.' : nomi[0] + '.';
    const scusa = io ? io + '.' : am ? 'Avevo un motivo. Ascoltalo, prima di decidere.' : ne ? "Io non c'entro, e non lo dirò due volte." : 'So come sembra. Non è tutta la storia.';
    const ancora = am ? "So che cosa ho fatto. E so perché l'ho fatto." : ne ? "Te l'ho già detto: non sono la persona che cerchi." : 'So come sembra. Non è tutta la storia.';
    const visto = P ? `${maiuscola(P.breve)} non ci ${P.plur ? 'sono' : 'è'} finit${des(P)} da sol${des(P)}. Ho guardato bene.` : 'Io ho visto quello che ho visto.';
    const prima = !O ? 'Prima si rimedia.' : c.ritrovata ? `Prima ${O.breve} ${O.plur ? "tornano dov'erano" : "torna dov'era"}.` : `Prima si ${c.assente ? (O.plur ? 'ritrovano' : 'ritrova') : O.plur ? 'rimettono a posto' : 'rimette a posto'} ${O.breve}.`;
    const R = {
      prove: [[X, cose + ' Adesso parla tu.'], [Y, scusa], Z && [Z, visto], [X, am ? (c.vittima ? 'E chi ti ha chiesto di decidere per me?' : 'E chi ti ha dato il diritto di decidere per tutti?') : 'E dovrei crederti sulla parola?'], [Y, am ? "Nessuno. L'ho deciso lo stesso." : ne ? 'No. Dovresti guardare meglio.' : 'Dovresti farmi finire.']],
      domanda: [[X, am ? 'Una domanda sola. Da quanto tempo lo avevi deciso?' : "Una domanda sola. Dov'eri quando è successo?"], [Y, scusa], [X, 'Non è quello che ho chiesto.'], [Y, am ? 'Da quando ho capito che a parole non sarebbe bastato.' : "Dov'ero sempre. Chiedilo a chi mi ha visto."], Z && [Z, visto]],
      rimedio: [[X, prima + ' Poi parliamo di te.'], [Y, ancora], [X, 'Lo hai detto. Adesso rimedia, dove possiamo vederti.'], Z && [Z, D && D.gen ? `${maiuscola(D.breve)}, intanto, ${({ mf: 'lo tengo', ff: 'la tengo', mt: 'li tengo', ft: 'le tengo' })[D.gen + (D.plur ? 't' : 'f')]} io.` : 'Io resto a guardare.'], [Y, 'Va bene. Ma quello che ho detto resta, e prima o poi dovrete ascoltarlo.']],
      scambio: [[X, "Quello che ho visto resta tra noi. In cambio voglio tutto, dall'inizio."], [Y, ancora], [X, 'Questo è un pezzo. Chi altro lo sapeva?'], [Y, 'Se te lo dico, non puoi più fare finta di niente. Lo vuoi davvero?']],
      motivo: [[X, `Lascia stare ${P ? P.breve : O ? O.breve : 'il resto'}. Che cosa sai, che io non so?`], [Y, scusa], [X, am ? 'E perché non dirmelo, invece di arrivare a questo?' : 'Non ti ho chiesto questo. Ti ho chiesto che cosa sai.'], [Y, am ? 'Perché non mi avresti creduto. E adesso è tardi per provarci con calma.' : 'Abbastanza da aver paura di dirlo.'], Z && [Z, am ? 'Allora provaci in fretta. Ti ascoltiamo.' : 'Dillo lo stesso. Ti ascoltiamo.']],
      dubbio: [[Z || X, 'Torna tutto. È questo che non mi piace.'], [Y, ancora], [X, 'Lo dici in fretta. Chi stai coprendo?'], [Y, am ? 'Nessuno che tu possa aiutare.' : 'Me. Di solito basta.']] }[tipo] || [];
    return R.filter(Boolean).map(([p, x]) => ({ chi: p.nome, x }));
  }
  const DIETRO = {
    A: ['Dietro le quinte: {Y} ha detto solo la parte che si poteva dire. Decidi che cosa tace, e chi in scena lo intuisce.', 'Dietro le quinte: la risposta vera cambia il modo in cui {X} guarda tutto il gruppo. Decidila prima di giocare la scena.'],
    B: ['Dietro le quinte: mentre rimedia, {Y} può lasciare un difetto o un avvertimento. Decidi quale dei due.', 'Dietro le quinte: il silenzio di {X} ha un prezzo. Decidi chi lo scopre per primo.'],
    C: ['Dietro le quinte: il motivo di {Y} è fondato, almeno in parte. Decidi che cosa succede se nessuno lo ascolta.', 'Dietro le quinte: il particolare che non combacia ha una spiegazione. Decidi se porta a una seconda persona o a un errore di chi indaga.'] };
  // Una frase per ogni strada quando c'è un fatto ma non un accusato: gli oggetti della scena entrano comunque.
  const sparso = { A: c => `Il punto di partenza è concreto: ${elenco(c.cose)}.`, B: c => `Prima di fare un nome conviene mettere d'accordo le versioni su ${elenco([c.ogg && c.ogg.breve, c.dove && c.dove.breve, c.prova && c.prova.breve].filter(Boolean))}.`, C: c => `C'è una cosa che non torna, ed è sotto gli occhi di tutti: ${elenco(c.cose)}.` };

  const api = { leggi, strade, dialoghi, DIETRO, sparso, primaPersona };
  root.Lab = root.Lab || {}; root.Lab.Indizi = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
