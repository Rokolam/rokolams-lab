// Rokolam's Lab: far scrivere una scena a Claude. L'app non scrive niente da se': mette insieme quello che sa della scena, e rilegge la risposta.
// Nessuna rete e nessuna API: la richiesta la porta a Claude chi usa l'app, e riporta la risposta. Qui niente pagina: si prova da Node (test/prova-scrivi.cjs).
(function (root) {
  'use strict';
  const Lab = root.Lab = root.Lab || {}, T = Lab.Trama || (typeof require === 'function' ? require('./trama.js') : null);
  const u = x => typeof x === 'string' ? x.trim() : '', punto = l => l.map(u).filter(Boolean).map(x => /[.!?…»]$/.test(x) ? x : x + '.').join(' ');
  const piana = x => u(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  // Che cosa puo' portare la scena oltre alle battute: dove la storia ha gia' una strada decisa non se ne aprono altre.
  const vuoleScelte = s => !(s.finale || s.torna || s.scontro || s.poi && !(s.scelte || []).length);
  // Quello che manca perche' venga bene. «ferma» = senza non si puo' chiedere.
  function manca(p, s) {
    const v = [], qui = (s.personaggi || []).map(x => T.scheda(p, x)).filter(Boolean);
    if (!u(s.momento)) v.push({ ferma: true, t: 'Scrivi prima che cosa succede.' });
    if (!qui.length) v.push({ t: 'Nessun personaggio in scena: chi c\'è?' });
    for (const c of qui) { if (!u(((s.intenti || {})[c.id] || {}).vuole) && !u(c.obiettivo)) v.push({ t: 'Che cosa vuole ' + (c.nome || 'chi è in scena') + '?' }); if (!u(c.voce)) v.push({ t: 'Come parla ' + (c.nome || 'chi è in scena') + '?' }); }
    if (!u((s.luogo || {}).nome)) v.push({ t: 'Dove si svolge?' });
    return v;
  }

  const REGOLE = [
    'Parti dal fatto e da chi c\'è. Ogni battuta risponde a quella prima o a quello che si è appena visto: se ne togli una e il resto regge uguale, era di troppo.',
    'Ognuno parla a modo suo. Coprendo i nomi si deve capire chi parla da come costruisce la frase.',
    'L\'emozione si sente da come uno parla e da che cosa fa. Non si nomina e non si spiega.',
    'Con un pericolo addosso si parla poco: prima il corpo, poi una frase corta. In uno scontro si gridano solo comandi.',
    'Se in scena c\'è una persona sola, non inventare chi le risponde. Lavora su quello che si vede e si sente, su che cosa prova a fare e su che cosa le va storto; se parla, sono poche parole che direbbe davvero da sola.',
    '«SI VEDE» racconta solo cose che si vedono o si sentono, al presente, senza sentimenti e senza significati.',
    'Usa tutto quello che c\'è scritto nel fatto, nell\'ordine in cui succede: oggetti, luci, distanze, chi si muove.',
    'Niente frasi buone per qualunque storia. Niente «non è X, è Y», niente tre cose in fila, niente chiusa a effetto, niente domande messe lì per far parlare l\'altro.',
    'Chi scrive la storia è l\'autore. Non decidere cose che non ha detto: chi o che cosa è una creatura, perché succede, chi è il colpevole, come va a finire. Se ti serve, chiedilo in DOMANDE e scrivi lo stesso senza.',
    'Italiano parlato, parole comuni. Fra 8 e 20 righe in tutto.'];

  function richiesta(p, s, E) {
    const t = p.trama || {}, R = [], sez = (tit, ...righe) => { const l = righe.flat().filter(Boolean); if (l.length) R.push('## ' + tit, ...l, ''); };
    const qui = (s.personaggi || []).map(x => T.scheda(p, x)).filter(Boolean), l = s.luogo || {}, lc = l.id && l.t === 'lore' ? T.scheda(p, l.id) : null, tutta = E ? E.stradaDi(s.id) : [];
    // nella strada ogni scena porta la scelta con cui ci si entra: quella fatta in una scena sta quindi sulla successiva
    const via = tutta.slice(0, -1).map((x, i) => ({ s: T.scena(p, x.scena), x: tutta[i + 1].x })).filter(x => x.s).slice(-4), viene = via.at(-1), altre2 = p.scene.filter(x => x !== s && !(viene && x === viene.s) && (x.poi === s.id || (x.scelte || []).some(c => c.verso === s.id)));
    const mancare = E ? [...(E.assenze.get(s.id) || [])].filter(x => (s.personaggi || []).includes(x)).map(x => T.nome(p, x)) : [], scelte = (s.scelte || []), apre = vuoleScelte(s);
    const parla = r => (r.chi ? T.nome(p, r.chi).toUpperCase() : 'SI VEDE') + ': ' + u(r.x);
    R.push('Scrivi una scena di «' + (u(p.titolo) || 'una storia') + '», una storia a bivi per un videogioco. Sei lo sceneggiatore: scrivi quello che si vede, quello che si dice' + (apre ? ' e che cosa può fare chi gioca.' : '.'), 'Leggi tutto, poi rispondi solo nella forma chiesta in fondo.', '');
    sez('La storia', u(t.genere) && 'Genere: ' + u(t.genere), u(t.tono) && 'Tono: ' + u(t.tono), u(t.premessa) && 'Premessa: ' + u(t.premessa), u(t.domanda) && 'La domanda che tiene chi legge: ' + u(t.domanda));
    sez('Il mondo', p.lore.filter(c => ['mondo', 'regola'].includes(c.tipo) && !c.soloMaster && punto([c.sommario, c.testo])).map(c => '- ' + (c.nome || 'Regola') + ': ' + punto([c.sommario, c.testo])));
    sez('Quello che chi gioca non sa ancora (non farlo capire)', p.lore.filter(c => c.tipo === 'segreto' && punto([c.sommario, c.testo, c.segreto])).map(c => '- ' + (c.nome || 'Segreto') + ': ' + punto([c.sommario, c.testo, c.segreto])));
    sez('Prima di questa scena', via.length ? via.map(({ s: x, x: scelta }) => '- ' + T.titolo(p, x) + ': ' + (u(x.momento) || 'da scrivere') + (scelta ? ' Poi, ' + T.presa(scelta) + ', si va avanti.' : '')) : 'La storia comincia qui.', altre2.length && 'Qui si arriva anche da ' + altre2.map(x => '«' + T.titolo(p, x) + '»').join(', ') + ': non dare per successo quello che accade su una strada sola.');
    const ult = via.at(-1), coda = ult ? (ult.s.copione || []).filter(r => u(r.x)).slice(-4) : []; if (coda.length) sez('Le ultime righe della scena prima', coda.map(parla));
    sez('La scena: ' + T.titolo(p, s), 'Che cosa succede: ' + u(s.momento), u(s.tono) && s.tono !== 'teso' && 'Tono della scena: ' + s.tono, u(l.nome) && 'Dove: ' + u(l.nome) + (lc && punto([lc.sommario, lc.testo]) ? '. ' + punto([lc.sommario, lc.testo]) : ''), (s.effetti || []).length && 'Alla fine della scena: ' + s.effetti.map(e => T.effettoAParole(p, e)).join('; '),
      s.scontro && 'Si combatte contro ' + (T.contro(p, s) || 'qualcuno') + (u(s.scontro.gioco) ? '. Si può perdere: ' + u(s.scontro.gioco) : '') + '. Il combattimento lo fa il gioco: scrivi quello che si vede e si sente attorno.', s.finale && 'Con questa scena la storia finisce.', s.poi && !scelte.length && 'Poi si va a «' + T.titolo(p, T.scena(p, s.poi)) + '».',
      mancare.length && 'Su qualche strada qui può mancare ' + mancare.join(', ') + ': la scena deve reggere anche senza.');
    sez('Chi c\'è', qui.length ? qui.map(c => { const d = (s.intenti || {})[c.id] || {}; return '- ' + (c.nome || 'Senza nome').toUpperCase() + ': ' + ([punto([c.ruolo, u(c.eta) && u(c.eta) + (/\D/.test(u(c.eta)) ? '' : ' anni'), c.sommario, c.oggi, c.passato, c.testo]), (u(d.vuole) || u(c.obiettivo)) && 'Vuole: ' + punto([u(d.vuole) || c.obiettivo]), u(c.voce) && 'Come parla: ' + punto([c.voce]), (u(d.tace) || u(c.segreto)) && 'Non dice, e tu non farglielo dire: ' + punto([u(d.tace) || c.segreto])].filter(Boolean).join(' ') || 'l\'autore non ha ancora scritto niente su questa persona. Non inventarle un passato.'); }) : 'L\'autore non ha indicato nessuno: usa solo chi è nominato nel fatto.');
    const mie = (s.copione || []).filter(r => u(r.x)); if (mie.length) sez('Quello che c\'è già (riscrivilo se puoi fare meglio, tieni i fatti)', mie.map(parla));
    if (apre && scelte.some(c => u(c.x) || c.verso)) sez('Le scelte già decise dall\'autore (tienile, in quest\'ordine)', scelte.map((c, i) => (i + 1) + '. ' + (u(c.x) || '(da scrivere)') + (c.verso && T.scena(p, c.verso) ? ' → porta a «' + T.titolo(p, T.scena(p, c.verso)) + '»' : ' → la scena dopo è da inventare')));
    const altre = p.scene.filter(x => x !== s).map(x => T.titolo(p, x)); if (apre && altre.length) sez('Scene che esistono già (per portarci una scelta usa lo stesso titolo)', altre.slice(0, 40).map(x => '- ' + x));
    R.push('## Come si scrive', ...REGOLE.map(x => '- ' + x), '');
    R.push('## Come rispondere', 'Solo questo testo, senza commenti prima o dopo. Una riga per ogni battuta o per ogni cosa che si vede. Il nome di chi parla in maiuscolo, com\'è scritto sopra.', '', '=== SCENA ===', 'SI VEDE: …', (qui[0] ? (qui[0].nome || 'NOME').toUpperCase() : 'NOME') + ': …', 'SI VEDE: …');
    if (apre) R.push('', '=== SCELTE ===', 'SCELTA: che cosa fa o che cosa dice chi gioca', 'PORTA A: il titolo della scena che ne nasce', 'SUCCEDE: in due o tre frasi, il fatto con cui quella scena comincia', 'DOVE: solo se il posto cambia', '', scelte.length ? '(una SCELTA per ognuna di quelle già decise, nello stesso ordine)' : '(da due a tre SCELTE. Ognuna risponde alla cosa più forte appena successa e porta a un seguito davvero diverso)');
    R.push('', '=== DOMANDE ===', '- solo quello che può decidere l\'autore e che ti è mancato');
    return R.join('\n').replace(/\n{3,}/g, '\n\n');
  }

  // La risposta torna da una chat: puo' avere grassetti, elenchi, virgolette, righe spezzate. Quello che non si capisce si dice, non si butta.
  function leggi(p, s, testo) {
    const grezzo = u(testo); if (!grezzo) return { errore: 'Qui non c\'è ancora niente: incolla la risposta di Claude.' };
    if (/## Come rispondere/.test(grezzo) && /## Come si scrive/.test(grezzo)) return { errore: 'Questa è la richiesta, non la risposta. Incollala a Claude, poi copia qui quello che ti scrive.' };
    const gente = p.lore.filter(c => c.tipo === 'personaggio' && u(c.nome)), chi = n => { const k = piana(n), qui = c => (s.personaggi || []).includes(c.id); return gente.find(c => piana(c.nome) === k) || (l => l.length === 1 ? l[0] : l.filter(qui).length === 1 ? l.filter(qui)[0] : null)(gente.filter(c => piana(c.nome).split(' ').includes(k) || k.split(' ').includes(piana(c.nome)))); };
    const righe = [], scelte = [], domande = [], nuovi = []; let dove = 'scena', ult = null;
    for (const g of grezzo.split(/\r?\n/)) {
      const forte = /^\W*\*\*/.test(g), r = g.replace(/^\s*(?:[-•>]\s+|#{1,6}\s*)+/, '').replace(/\*\*|__|`{3}\w*|`/g, '').replace(/^\*(.*)\*$/, '$1').trim(); if (!r || /^[-_*]{3,}$/.test(r)) continue;
      const tit = r.match(/^=+\s*(SCENA|SCELTE|DOMANDE)\b[^=]*=*$/i) || r.match(/^(SCENA|SCELTE|DOMANDE)\s*:?$/i); if (tit) { dove = tit[1].toLowerCase(); ult = null; if (dove === 'scena') while (righe.length && righe.every(x => x.dubbia)) righe.pop(); continue; }
      if (dove === 'domande') { const d = r.replace(/^\d+[.)]\s*/, ''); if (!/^(nessuna|niente|—|-)\W*$/i.test(d)) domande.push(d); continue; }
      const m = r.match(/^([^:]{1,48}?)\s*(?:\(([^)]*)\))?\s*:\s*(.*)$/), k = m ? piana(m[1]) : '';
      if (m && /^scelta( \d+)?$/.test(k)) { dove = 'scelte'; scelte.push(ult = { x: m[3], titolo: '', momento: '', dove: '' }); ult.campo = 'x'; continue; }
      if (dove === 'scelte' && ult && m && ['porta a', 'succede', 'dove'].includes(k)) { ult.campo = { 'porta a': 'titolo', succede: 'momento', dove: 'dove' }[k]; ult[ult.campo] = m[3]; continue; }
      if (dove === 'scelte') { if (ult) ult[ult.campo] = (ult[ult.campo] + ' ' + r).trim(); continue; }
      if (m && /^(si vede|si sente|si vede e si sente|azione|gesto)$/.test(k)) { righe.push(ult = { chi: '', x: m[3] }); continue; }
      const c = m && m[1].split(' ').length < 6 ? chi(m[1]) : null, nome = m && !c && m[1].split(' ').length < 6 && (forte || m[1] === m[1].toUpperCase() && /[A-ZÀ-Ý]/.test(m[1])) ? m[1].trim() : '';
      if (c || nome) { if (nome && !nuovi.some(x => piana(x) === k)) nuovi.push(nome.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (x, a, b) => a + b.toUpperCase())); righe.push(ult = { chi: c ? c.id : '', nuovo: nome ? k : '', x: (m[2] ? '(' + m[2] + ') ' : '') + m[3] }); continue; }
      if (ult) ult.x = (ult.x + ' ' + r).trim(); else righe.push(ult = { chi: '', x: r, dubbia: true });
    }
    const netta = x => { const v = u(x); return /^[«"“][^«»"“”]*[»"”]$/.test(v) ? v.slice(1, -1).trim() : v; };
    const R = { righe: righe.map(r => ({ ...r, x: r.chi || r.nuovo ? netta(r.x) : u(r.x) })).filter(r => r.x && r.x !== '…'), scelte: vuoleScelte(s) ? scelte.map(({ campo, ...c }) => ({ x: u(c.x), titolo: netta(c.titolo).replace(/\.$/, ''), momento: u(c.momento), dove: u(c.dove).replace(/\.$/, '') })).filter(c => c.x && c.x !== '…') : [], domande, nuovi };
    if (!R.righe.length || R.righe.every(r => r.dubbia)) return { errore: 'Non trovo la scena in questo testo. Deve avere righe come «SI VEDE: …» e «NOME: …»: copia la risposta intera di Claude.' };
    return R;
  }

  // Mette la risposta nella scena. «fai» crea schede, scene e nomi: li da' la pagina, o la prova.
  function applica(p, s, R, fai) {
    const nati = {}, prima = new Map((s.copione || []).map(r => [r.chi + '|' + u(r.x), r])), fatte = [];
    for (const n of R.nuovi) { const c = fai.scheda(n); nati[piana(n)] = c.id; }
    s.copione = R.righe.map(r => { const chi = r.nuovo ? nati[r.nuovo] || '' : r.chi; if (chi && !s.personaggi.includes(chi)) s.personaggi.push(chi); return { ...prima.get(chi + '|' + r.x), chi, x: r.x }; });
    if (!R.scelte.length) return { scene: fatte };
    // una scena col nome giusto c'e' gia': la scelta ci porta, non se ne fa una seconda
    const verso = c => { if (!c.titolo && !c.momento) return null; const k = piana(c.titolo), e = k && p.scene.find(x => x !== s && piana(T.titolo(p, x)) === k); if (e) return e.id; const n = fai.scena({ titolo: c.titolo, momento: c.momento, personaggi: [...s.personaggi], luogo: c.dove ? { t: 'libero', id: null, nome: c.dove } : { ...(s.luogo || { t: 'libero', id: null, nome: '' }) }, linea: s.linea || '' }); fatte.push(n); return n.id; };
    const mie = s.scelte || [], vere = mie.some(c => u(c.x) || c.verso);
    s.scelte = vere ? mie.map((c, i) => { const n = R.scelte[i]; return n ? { ...c, x: u(c.x) || n.x, verso: c.verso || verso(n) } : c; }) : R.scelte.map(c => ({ id: fai.id(), x: c.x, verso: verso(c) }));
    return { scene: fatte };
  }

  Lab.Scrivi = { richiesta, leggi, applica, manca, vuoleScelte, REGOLE };
  if (typeof module !== 'undefined' && module.exports) module.exports = Lab.Scrivi;
})(typeof globalThis !== 'undefined' ? globalThis : this);
