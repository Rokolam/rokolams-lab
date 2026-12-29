// Rokolam's Lab: impara il Regista della storia. Tutorial sull'app vera con una storia di prova, primi passi del primo progetto, aiuto di pagina («?») e Guida.
(function (root) {
  'use strict';
  const Lab = root.Lab = root.Lab || {}, nodo = typeof module !== 'undefined' && module.exports, Motore = nodo ? require('./motore.js') : Lab.Motore;

  // =====================================================================
  //  LA STORIA DI PROVA (solo dati: si collauda da Node)
  // =====================================================================
  const ID = 'p_prova';
  const TESTI = {
    prima: "La barca della locanda è sparita. Bruno, che l'aveva in prestito, giura che è affondata, ma i suoi vestiti sono asciutti. Nina non gli crede.",
    dopo: 'Il giorno dopo la barca ricompare al molo, ridipinta di rosso. Nina riconosce una tacca sul legno e ne chiede conto a Bruno.',
    // Se la prima scena l'ha scritta l'utente, della barca non si sa niente: la seconda resta generica.
    dopoLibera: 'Il giorno dopo Nina va a cercare Bruno e gli parla, da soli.' };
  function creaProva() {
    const c = (id, tipo, nome, o) => Object.assign({ id, tipo, nome, sommario: '', testo: '', segreto: '', voce: '', ruolo: '', eta: '', oggi: '', passato: '', obiettivo: '', collegamenti: [], mappa: null, soloMaster: false, razza: null, madre: null, natura: '', longevita: '', tratti: '' }, o), ora = new Date().toISOString();
    return { id: ID, titolo: 'La barca sparita', sottotitolo: 'Storia di prova del tutorial', autore: '', creato: ora, aggiornato: ora, guida: true, mappa: null, pdf: { lore: true, mappa: true, immagini: true, alternative: true },
      lore: [
        c('g_nina', 'personaggio', 'Nina', { sommario: 'Tiene la locanda del porto e presta a tutti quello che ha.', ruolo: 'Locandiera', voce: 'diretta, con ironia', obiettivo: 'tenere aperta la locanda' }),
        c('g_bruno', 'personaggio', 'Bruno', { sommario: 'Pescatore, amico di Nina da sempre.', ruolo: 'Pescatore', voce: 'poche parole, guarda a terra', obiettivo: 'ripagare un debito senza che si sappia', segreto: "La barca non è affondata: l'ha venduta per pagare un debito." }),
        c('g_porto', 'luogo', 'Porto Vecchio', { sommario: 'Un molo, dodici barche, una locanda. Si sa tutto di tutti.' })],
      scene: [{ id: 'g_s1', titolo: '', momento: '', personaggi: ['g_nina'], luogo: { t: 'lore', id: 'g_porto', nome: 'Porto Vecchio' }, tono: 'teso', flagUsati: null, immagini: [], rami: null, scelta: null, variante: 0, esito: '', notaMaster: '', flagSet: [], flagClear: [] }] };
  }
  const secondoTesto = p => p.scene[0] && p.scene[0].momento === TESTI.prima ? TESTI.dopo : TESTI.dopoLibera;
  // La strada in cui torna la conseguenza della scena precedente: è quella da mostrare.
  function stradaCheRicorda(s) {
    const k = s && s.rami ? 'ABC'.split('').find(x => s.rami[x] && s.rami[x].agganci && (s.rami[x].agganci.flag || []).length) : null;
    return k ? { k, flag: s.rami[k].agganci.flag[0] } : null;
  }

  // ---------- la storia del secondo tutorial: la Trama ----------
  function creaTrama() {
    const p = creaProva(), nota = (id, titolo, momento, personaggi, o) => Object.assign({}, p.scene[0], { id, titolo, momento, personaggi, copione: [], effetti: [], scelte: [], senza: {}, intenti: {}, poi: null, finale: false }, o), [nina, bruno, porto] = p.lore;
    Object.assign(p, { id: 'p_prova_trama', titolo: 'La cima', sottotitolo: 'Storia di prova della Trama', guida: 'trama', trama: { fatti: [], linee: [], inizio: 't_molo', genere: 'Dramma di mare', tono: 'asciutto', premessa: 'Irma è rimasta sullo scoglio e il mare cresce. Bruno vuole uscire a prenderla con una barca che fa acqua.', domanda: '' } });
    Object.assign(bruno, { segreto: '', obiettivo: 'andare a prendere Irma prima che faccia buio', futuro: 'Finire di pagare la barca a settembre, e poi insegnare a suo figlio a portarla.' }); nina.obiettivo = 'che stasera non manchi nessuno';
    p.lore = [nina, bruno, porto, Object.assign({}, porto, { id: 't_debito', tipo: 'oggetto', nome: 'Il debito della barca', sommario: 'Bruno deve ancora tre rate alla cooperativa.', dipende: [{ id: 'g_bruno', come: '', a: null, testo: '' }] })];
    p.scene = [
      nota('t_molo', 'Il molo', 'Irma è bloccata sullo scoglio e il mare cresce. Bruno è già sulla barca. Nina tiene la cima.', ['g_nina', 'g_bruno'], { copione: [{ chi: 'g_bruno', x: 'Molla.' }, { chi: 'g_nina', x: 'Fa acqua da giugno, Bruno.' }, { chi: 'g_bruno', x: 'E lei è là da stamattina.' }], scelte: [{ id: 't_c1', x: 'Molla la cima', verso: 't_mare', se: [], effetti: [] }, { id: 't_c2', x: 'Fa un altro nodo', verso: null, se: [], effetti: [] }] }),
      nota('t_mare', 'Mare grosso', 'A metà strada un\'onda gira la barca. Dal molo si vede solo lo scafo.', ['g_bruno'], { copione: [{ chi: '', x: 'Lo scafo sale, scende. Poi non sale più.' }], poi: 't_mattina' }),
      nota('t_mattina', 'La mattina dopo', 'Irma è tornata da sola, con la bassa marea. Sul molo la aspettavano.', ['g_nina', 'g_bruno'], { copione: [{ chi: '', x: 'Irma ha le scarpe in mano.' }, { chi: 'g_bruno', x: 'Stavo venendo.' }, { chi: 'g_nina', x: 'Vieni dentro, che è caldo.' }], poi: 't_uomini' }),
      nota('t_uomini', 'Quelli della cooperativa', 'Due uomini scendono da un furgone. Vengono a prendersi quello che Bruno deve.', ['g_nina'], { copione: [{ chi: 'g_nina', x: 'La cassa resta dov\'è.' }], poi: 't_vuoto' }),
      nota('t_vuoto', 'A mani vuote', 'I due risalgono sul furgone senza niente. Nina resta sul molo finché non lo sente più.', ['g_nina'], { finale: true, copione: [{ chi: '', x: 'Nina rimette la sbarra alla porta.' }] }),
      nota('t_cassa', 'Le tre rate', 'Si portano via la cassa, la bilancia e le reti.', ['g_nina'], { finale: true, copione: [{ chi: '', x: 'Sul bancone resta il segno chiaro dove stava la bilancia.' }] })];
    return p;
  }
  // Che cosa vuol dire «deciso» nei passi della Trama. Qui, per poterlo provare senza la pagina.
  const DECISO = {
    legame: p => p.lore.every(c => (c.dipende || []).every(d => d.come && (d.come !== 'passa' || d.a))),
    senza: s => { const d = (s.senza || {}).g_bruno; return !!d && !!d.come && (d.come !== 'altri' || !!d.a) && (d.come !== 'salta' || !!d.verso); } };

  if (nodo) { module.exports = { ID, TESTI, creaProva, secondoTesto, stradaCheRicorda, creaTrama, DECISO }; return; }

  const { h, icona, avviso, Archivio } = Lab, S = Lab.S;
  const base = 'p/' + ID + '/', qui = () => location.hash.replace(/^#\/?/, '');
  // I tutorial sono due e ognuno ricorda dov'era: quello della storia sta alla radice, quello della Trama in «trama».
  let C = null; const tutta = () => { try { return JSON.parse(localStorage.getItem('lab.guida') || '{}'); } catch { return {}; } };
  const memoria = (k = C.k) => k === 'storia' ? tutta() : tutta()[k] || {};
  const ricorda = (o, k = C.k) => { const t = tutta(); try { localStorage.setItem('lab.guida', JSON.stringify(k === 'storia' ? Object.assign(t, o) : Object.assign(t, { [k]: Object.assign(t[k] || {}, o) }))); } catch { /* spazio pieno: pazienza */ } };
  const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // =====================================================================
  //  I PASSI
  //  el      riquadro illuminato (se sono più elementi li abbraccia tutti)
  //  premi   che cosa si può toccare lì dentro; su = un pezzo fuori dal riquadro che resta acceso
  //  fatto   quando è vero si va avanti da soli; fai = «Fallo per me»
  //  serve   senza questa condizione il passo non ha senso: si torna indietro fino a trovarla
  // =====================================================================
  const s1 = () => base + 'scena/g_s1', s2 = p => base + 'scena/' + (p.scene[1] ? p.scene[1].id : 'g_s1'), scheda = () => base + 'scheda/g_bruno';
  const testoDi = s => ((s && s.momento) || '').trim(), lungo = s => testoDi(s).length >= 20;
  const clic = sel => () => { const e = document.querySelector(sel); if (e) e.click(); };
  const primoFlag = s => ((s && s.flagSet) || []).map(f => f.t)[0] || '';
  let vistoGiocatore = false;
  const affiancate = () => innerWidth >= 960;      // su schermo largo le tre strade si vedono tutte, senza le lettere da toccare
  const PASSI_STORIA = [
    { cap: 0, rotta: s1, el: '[data-g=momento]', premi: '[data-g=momento]', scrivi: () => TESTI.prima, scena: p => p.scene[0], tit: 'Una storia è fatta di scene',
      testo: p => lungo(p.scene[0]) ? 'Bastano due o tre frasi così: chi fa cosa, e che cosa non va.' : 'Qui racconti che cosa succede, come lo diresti a un amico. Scrivi tu, oppure usa la storia già pronta.' },
    { cap: 0, rotta: s1, serve: p => lungo(p.scene[0]), el: '[data-g=lettura]', apri: true, premi: 'summary, select', tit: "L'app ha letto la scena",
      testo: p => { const L = Motore.lettura(p, p.scene[0]); return 'Per lei è «' + L.intento.nome + '»' + (L.protagonista ? ', con ' + L.protagonista.nome + (L.controparte ? ' davanti a ' + L.controparte.nome : ' al centro') : '') + '. Se capisce male, aggiungi un dettaglio al testo o scegli tu il tipo di scena.'; } },
    { cap: 0, rotta: s1, el: '[data-g=personaggi]', apri: true, premi: '[data-pg=g_bruno]', tit: 'Chi è in scena può parlare', testo: 'Nina c\'è già. Fai entrare anche Bruno.', invito: 'Tocca Bruno',
      fatto: p => p.scene[0].personaggi.includes('g_bruno'), fai: clic('[data-pg=g_bruno]') },
    { cap: 0, rotta: s1, serve: p => lungo(p.scene[0]), el: '[data-g=genera]', premi: 'button', tit: 'E adesso che cosa succede?', testo: 'Chiedi tre modi di andare avanti. È gratis, e funziona anche senza rete.', invito: 'Tocca «Genera»',
      fatto: p => !!p.scene[0].rami, fai: clic('[data-g=genera]') },

    { cap: 1, rotta: s1, serve: p => !!p.scene[0].rami, el: '.col-rami .rami-nav, .ramo.attivo .capo, .ramo.attivo > textarea', premi: '.rami-nav button', tit: 'Tre strade, tre storie diverse',
      testo: () => 'A va dritta al punto, B ragiona, C cambia le carte in tavola. ' + (affiancate() ? 'Scorri' : 'Tocca le lettere') + ' e leggi: ognuna porta altrove.' },
    { cap: 1, rotta: s1, serve: p => !!p.scene[0].rami, el: '.ramo.attivo .blocco-dialoghi', premi: 'input, textarea, button', tit: 'È già scritto, ma è tuo', testo: 'Battute, testo e titolo si cambiano con un tocco. Prendili come una prima stesura.' },
    { cap: 1, rotta: s1, serve: p => !!p.scene[0].rami, el: '.ramo.attivo .azioni', su: '.rami-nav, .ramo .azioni', premi: '.azioni .btn:first-child, .rami-nav button', tit: 'Scegli come va avanti',
      testo: () => 'Prendi la strada che ti piace di più: ' + (affiancate() ? 'le altre due sono più in basso.' : 'le lettere in alto le cambiano.') + ' Le due scartate restano lì, se ci ripensi.', invito: 'Tocca «Scegli»', fatto: p => !!p.scene[0].scelta, fai: clic('.ramo.attivo .azioni .btn') },
    { cap: 1, rotta: s1, serve: p => !!p.scene[0].scelta, el: '[data-g=lasciati]', tit: 'Ogni scelta lascia un segno',
      testo: p => (primoFlag(p.scene[0]) ? '«' + primoFlag(p.scene[0]) + '» viene' : 'Quello che resta viene') + ' dalla strada che hai scelto. È una conseguenza, e qui si chiama flag. Tienila a mente.' },

    { cap: 2, rotta: s1, serve: p => !!p.scene[0].scelta, el: '[data-g=successiva]', premi: 'a, button', tit: 'Vai avanti con la storia', testo: 'Una scena finisce, ne comincia un\'altra.', invito: 'Tocca «Scena successiva»',
      fatto: p => !!p.scene[1] && qui() === s2(p), fai: clic('[data-g=successiva]') },
    { cap: 2, rotta: s2, serve: p => !!p.scene[1], el: '[data-g=momento]', premi: '[data-g=momento]', scrivi: secondoTesto, scena: p => p.scene[1], tit: 'Il giorno dopo',
      testo: p => lungo(p.scene[1]) ? 'Personaggi e luogo sono rimasti quelli di prima: non li devi rimettere.' : 'Che cosa succede adesso? Anche qui puoi scrivere tu o usare il testo pronto.' },
    { cap: 2, rotta: s2, serve: p => lungo(p.scene[1]), el: '[data-g=ereditati]', apri: true, premi: '.chip', tit: 'La storia si ricorda',
      testo: p => { const s = p.scene[1], acc = s.flagUsati || Motore.flagPertinenti(p, s, Motore.flagAttivi(p, s.id)); return 'Il segno che hai lasciato è arrivato fin qui' + (acc.length ? ', e si è acceso da solo perché c\'entra con questa scena' : '') + '. Se non vuoi che pesi, lo spegni con un tocco.'; } },
    { cap: 2, rotta: s2, serve: p => lungo(p.scene[1]), el: '[data-g=genera]', premi: 'button', tit: 'Guarda che cosa cambia', testo: 'Chiedi le tre strade anche per questa scena.', invito: 'Tocca «Genera»',
      fatto: p => !!p.scene[1].rami, fai: clic('[data-g=genera]') },
    { cap: 2, rotta: s2, serve: p => !!(p.scene[1] && p.scene[1].rami), el: '.ramo.attivo .capo, .ramo.attivo > textarea', prima: p => { const r = stradaCheRicorda(p.scene[1]); if (r && S.ui.ramo !== r.k) { S.ui.ramo = r.k; Lab.ridisegna(); } },
      tit: p => stradaCheRicorda(p.scene[1]) ? 'La tua scelta è tornata' : 'Una scena dopo l\'altra',
      testo: p => { const r = stradaCheRicorda(p.scene[1]); return r ? 'Cercala nel testo della strada ' + r.k + ': «' + r.flag + '». Con un\'altra scelta, qui leggeresti altro. È così che una fila di scene diventa una storia.' : 'Hai spento le conseguenze, e il testo non le nomina. Riaccendile quando vuoi che la storia si ricordi.'; } },

    { cap: 3, rotta: s2, serve: p => !!p.scene[1], el: '[data-g=nav-lore]', premi: 'a', tit: 'Chi sono Nina e Bruno?', testo: 'Stanno nella Lore: le schede di persone, luoghi e regole del tuo mondo.', invito: 'Tocca «Lore»', fatto: () => qui() === base + 'lore', fai: () => Lab.vai(base + 'lore') },
    { cap: 3, rotta: () => base + 'lore', el: '[data-scheda=g_bruno]', premi: 'a', tit: 'Una scheda a testa', testo: 'Apri quella di Bruno.', invito: 'Tocca Bruno', fatto: () => qui() === scheda(), fai: () => Lab.vai(scheda()) },
    { cap: 3, rotta: scheda, el: '[data-g=carattere]', premi: 'textarea', tit: 'Due righe che contano', testo: 'Come parla e che cosa vuole: l\'app le usa per scrivere le sue scene. Il resto della scheda lo riempi quando ti serve.' },
    { cap: 3, rotta: scheda, el: '[data-g=segreto]', su: '.barra', premi: '.vista-sw', prima: () => { vistoGiocatore = false; if (!S.master) { S.master = true; Lab.ridisegna(); } },
      tit: () => S.master ? 'I segreti li vedi solo tu' : 'Segreto sparito',
      testo: () => S.master ? 'Questo lo sa chi scrive, non chi gioca o legge. Guarda che cosa succede con l\'altra vista.' : 'Così la scheda la vedono gli altri. Adesso torna a vedere tutto.',
      invito: () => S.master ? 'Tocca «Master» in alto' : 'Tocca «Giocatore» in alto', aggiorna: () => { if (!S.master) vistoGiocatore = true; }, fatto: () => vistoGiocatore && S.master, pausa: 700, fai: () => { clic('.vista-sw')(); if (!S.master) vistoGiocatore = true; } },
    { cap: 3, rotta: scheda, el: '[data-g=nav-mappa], [data-g=nav-esporta]', tit: 'Due cose per dopo', testo: 'Mappa: ambienti la storia in un mondo creato col Simulatore. Esporta: la salvi in PDF e ne fai una copia di sicurezza. Per cominciare non servono.', avanti: 'Ho finito' }];

  // ---------- il secondo tutorial: strade, morti, scontri, finali ----------
  const bt = 'p/p_prova_trama/', T = Lab.Trama, tr = () => bt + 'trama', reg = id => () => bt + 'regia/' + id, sc = (p, id) => T.scena(p, id), cambia = f => () => { f(S.p); Lab.tocca(); Lab.ridisegna(); };
  const fuBruno = p => !!sc(p, 't_mare') && sc(p, 't_mare').effetti.some(e => e.t === 'via' && e.id === 'g_bruno'), esitoDi = (p, k) => (sc(p, 't_uomini').scelte || []).find(c => c.esito === k), provaOra = p => { const G = S.ui.prova && S.ui.prova.p === p.id && T.gioca(p, S.ui.prova.passi); return G ? G.ora : null; };
  const PASSI_TRAMA = [
    { cap: 0, rotta: tr, el: '.tr-mappa', premi: '.tr-nodo[href$="t_molo"]', tit: 'La storia vista dall\'alto', testo: 'Ogni riquadro è una scena, ogni linea una strada. Qui c\'è già qualcosa di scritto, ma manca un pezzo.', invito: 'Tocca «Il molo»', fatto: () => qui() === reg('t_molo')(), fai: () => Lab.vai(reg('t_molo')()) },
    { cap: 0, rotta: reg('t_molo'), el: '.tr-scelta + .tr-scelta', premi: 'select', tit: 'Una risposta che non porta da nessuna parte', testo: 'Se Nina molla la cima, Bruno esce in mare. Se fa un altro nodo, resta a terra: ma la storia non sa dove andare.', invito: 'Accanto a «porta a» scegli «La mattina dopo»', fatto: p => !!sc(p, 't_molo').scelte[1] && !!sc(p, 't_molo').scelte[1].verso, fai: cambia(p => { sc(p, 't_molo').scelte[1].verso = 't_mattina'; }) },
    { cap: 0, rotta: tr, el: '.tr-mappa', tit: 'Due strade, e poi una', testo: 'Una passa dal mare, l\'altra no. Si ritrovano la mattina dopo: succede spesso, e va bene così. Conta che cosa è cambiato nel frattempo.' },

    { cap: 1, rotta: reg('t_mare'), el: '[data-g=tr-cambia]', premi: 'button', tit: 'Bruno non torna', testo: 'Qui lui muore, e la storia lo deve sapere.', invito: 'Tocca «Che cosa cambia», poi «Qualcuno muore», poi Bruno', fatto: fuBruno, fai: cambia(p => { sc(p, 't_mare').effetti.push({ t: 'via', id: 'g_bruno' }); }) },
    { cap: 1, rotta: reg('t_mare'), serve: fuBruno, el: '.tr-lascia .tr-leg', premi: 'select, input', tit: 'Che cosa si porta via', testo: 'Il debito della barca era suo. Adesso fallisce, svanisce, cambia, o passa a qualcun altro?', invito: 'Scegli tu', fatto: DECISO.legame, pausa: 900, fai: cambia(p => { Object.assign(T.scheda(p, 't_debito').dipende[0], { come: 'passa', a: 'g_nina' }); }) },
    { cap: 1, rotta: reg('t_mare'), serve: fuBruno, el: '.tr-linee', tit: 'Il tempo si divide', testo: 'A sinistra la storia se vive, a destra se non c\'è più: finali, scene, e come va a finire ogni cosa. Da qui puoi aprire una linea che esiste solo senza di lui.' },
    { cap: 1, rotta: reg('t_mattina'), serve: fuBruno, el: '[data-g=tr-senza]', premi: 'select', tit: 'Una scena con un posto vuoto', testo: 'La mattina dopo Bruno era sul molo. Su una delle due strade non può esserci. Che cosa fa la scena?', invito: 'Scegli tu', fatto: p => DECISO.senza(sc(p, 't_mattina')), pausa: 900, fai: cambia(p => { sc(p, 't_mattina').senza.g_bruno = { come: 'resta', a: null, verso: null }; }) },

    { cap: 2, rotta: reg('t_uomini'), el: '[data-g=tr-continua]', premi: 'button', tit: 'Anche uno scontro è un bivio', testo: 'Arrivano in due per il debito, e Nina non li fa entrare.', invito: 'Tocca «Si combatte»', fatto: p => !!sc(p, 't_uomini').scontro, fai: clic('[data-g=tr-continua] button:nth-child(2)') },
    { cap: 2, rotta: reg('t_uomini'), serve: p => !!sc(p, 't_uomini').scontro, el: '[data-g=tr-contro]', premi: 'button', tit: 'Contro chi', testo: 'Un personaggio, una fazione, oppure chi vuoi: lo scrivi tu.', invito: 'Tocca «Contro chi?»', fatto: p => sc(p, 't_uomini').scontro.contro.length > 0, fai: cambia(p => { Object.assign(sc(p, 't_uomini').scontro, { contro: [{ id: null, nome: 'uomini della cooperativa', quanti: 2 }], gioco: 'la cassa della locanda' }); }) },
    { cap: 2, rotta: reg('t_uomini'), serve: p => !!sc(p, 't_uomini').scontro, el: '[data-g=tr-altro-esito]', premi: 'button', tit: 'E se perde?', testo: 'Se non dici niente, chi perde riprova. Se invece la sconfitta deve contare, dille dove porta.', invito: 'Tocca «Un altro esito», poi «Perdi»', fatto: p => !!esitoDi(p, 'perdi'), fai: cambia(p => { sc(p, 't_uomini').scelte.push({ id: Lab.uid('c'), x: '', esito: 'perdi', verso: null }); }) },
    { cap: 2, rotta: reg('t_uomini'), serve: p => !!esitoDi(p, 'perdi'), el: '[data-esito=perdi]', premi: 'select', tit: 'La sconfitta ha un seguito', testo: 'C\'è un finale che aspetta ancora la sua strada.', invito: 'Accanto a «porta a» scegli «Le tre rate»', fatto: p => !!esitoDi(p, 'perdi').verso, fai: cambia(p => { esitoDi(p, 'perdi').verso = 't_cassa'; }) },

    { cap: 3, rotta: tr, el: '.tr-esito', tit: 'L\'app le ha percorse tutte', testo: p => { const V = T.controlla(p).voci.filter(v => v.liv !== 'consiglio').length; return (V ? 'Qui sotto c\'è ' + (V === 1 ? 'una cosa' : V + ' cose') + ' da guardare: tocchi, e arrivi al punto.' : 'Nessuna strada rotta, nessuna cosa lasciata a metà.') + ' Ogni volta che cambi qualcosa, il Controllo rifà tutti i percorsi.'; } },
    { cap: 3, rotta: tr, prima: () => { S.ui.prova = null; }, el: '[data-g=tr-prova]', premi: 'a', tit: 'Adesso vivila', testo: 'Una scelta alla volta, come farà chi gioca.', invito: 'Tocca «Prova la storia»', fatto: () => qui() === bt + 'prova', fai: () => Lab.vai(bt + 'prova') },
    { cap: 3, rotta: () => bt + 'prova', el: '.tr-prova .testa, .tr-letto, .tr-cambia, .tr-lotta, .tr-scelte, .tr-fine', premi: '.tr-scelte button', aggiorna: () => {}, pausa: 1400, tit: p => { const o = provaOra(p); return o && o.s.finale ? 'Sei arrivato in fondo' : 'Tocca a te'; }, testo: p => { const o = provaOra(p); return o && o.st.via.g_bruno ? 'Bruno non c\'è più: guarda chi parla, e chi no.' : 'Leggi, scegli, vai avanti.'; }, invito: 'Arriva a un finale', fatto: p => { const o = provaOra(p); return !!o && !!o.s.finale; }, fai: () => { const b = [...document.querySelectorAll('.tr-scelte button')].find(e => !e.disabled); if (b) b.click(); } },
    { cap: 3, rotta: tr, el: '[data-g=tr-fuori]', tit: 'Quando è pronta, esce da qui', testo: 'La sceneggiatura da leggere, e i file per far girare la storia in Godot: strade, morti e scontri funzionano già.', avanti: 'Ho finito' }];

  const CORSI = {
    storia: { k: 'storia', id: ID, passi: PASSI_STORIA, capitoli: ['Scrivi', 'Scegli', 'Continua', 'Il tuo mondo'], crea: creaProva, inizio: s1, segno: true, nome: 'il tutorial', dopo: 'scene', fine: 'Hai visto quello che serve: scrivi, scegli, continua. Come si chiama la tua storia?' },
    trama: { k: 'trama', id: 'p_prova_trama', passi: PASSI_TRAMA, capitoli: ['Le strade', 'Chi manca', 'Lo scontro', 'La prova'], crea: creaTrama, inizio: tr, segno: 'trama', nome: 'il tutorial della Trama', dopo: 'trama', fine: 'Strade, morti, scontri, finali: il grosso è questo. Come si chiama la tua storia?' } };
  C = CORSI.storia;

  // =====================================================================
  //  LA REGIA
  // =====================================================================
  let on = false, n = 0, montato = -1, gia = false, attesa = 0, battitura = 0, caricamento = false, foro = null, carta = null, sosta = null, osserva = null;
  const val = (x, p) => typeof x === 'function' ? x(p) : x, passo = () => C.passi[n];
  const visibili = sel => sel ? [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }) : [];
  const abbraccia = els => els.length ? els.map(e => e.getBoundingClientRect()).reduce((a, r) => ({ left: Math.min(a.left, r.left), top: Math.min(a.top, r.top), right: Math.max(a.right, r.right), bottom: Math.max(a.bottom, r.bottom) }), { left: 1e6, top: 1e6, right: -1e6, bottom: -1e6 }) : null;
  const fisso = e => !!e.closest('.schede, .barra');
  const sottoBarra = () => { const b = document.querySelector('.barra'); return b ? b.getBoundingClientRect().bottom : 0; };

  function smonta() {
    for (const e of [foro, carta, sosta]) if (e) e.remove();
    foro = carta = sosta = null; montato = -1; if (osserva) { osserva.disconnect(); osserva = null; }
    document.body.classList.remove('gd', 'gd-kb'); document.querySelectorAll('.gd-su').forEach(e => e.classList.remove('gd-su'));
  }
  function spegni() { on = false; clearTimeout(attesa); clearInterval(battitura); attesa = battitura = 0; caricamento = false; smonta(); }

  // Dove sta il riquadro adesso: segue scorrimento, tastiera e rotazione.
  function segui() {
    if (!on || !foro || !carta) return;
    const els = visibili(passo().el), r = abbraccia(els); if (!r) { foro.className = 'gd-foro niente'; return; }
    const f = els.some(fisso), m = f ? 0 : 7, su = f ? r.top : Math.max(sottoBarra() + 3, r.top - m), giu = f ? r.bottom : Math.min(carta.getBoundingClientRect().top - 8, r.bottom + m), sin = Math.max(3, r.left - m), des = Math.min(innerWidth - 3, r.right + m);
    foro.className = 'gd-foro' + (giu - su < 12 ? ' niente' : '');
    Object.assign(foro.style, { left: sin + 'px', top: su + 'px', width: Math.max(0, des - sin) + 'px', height: Math.max(0, giu - su) + 'px' });
  }
  // Porta il riquadro nello spazio libero fra la barra e la carta. Se non ci sta tutto, se ne vede l'inizio.
  function coperto() { const r = foro && carta && abbraccia(visibili(passo().el)); return !!r && foro.offsetHeight < Math.min(r.bottom - r.top, 120); }
  function porta(subito) {
    if (!on || !carta) return;
    document.documentElement.style.setProperty('--gd-carta', Math.ceil(carta.offsetHeight) + 'px');
    const els = visibili(passo().el); if (!els.length || els.some(fisso)) return segui();
    const b = sottoBarra() + 14, spazio = carta.getBoundingClientRect().top - 18 - b, r = abbraccia(els);
    let d = r.top - (b + Math.max(0, (spazio - (r.bottom - r.top)) / 2)); if (Math.abs(d) < 4) return segui();
    for (let g = els[0].parentElement; g && g !== document.body; g = g.parentElement) if (/auto|scroll/.test(getComputedStyle(g).overflowY) && g.scrollHeight > g.clientHeight + 2) { const y = g.scrollTop; g.scrollTop += d; d -= g.scrollTop - y; break; }
    scrollBy({ top: d, behavior: subito === true || calmo() ? 'instant' : 'smooth' }); segui();
  }

  // «Scrivi per me»: il testo compare come se lo si battesse, poi vale come scritto dall'utente.
  function scrivi(testo, scena) {
    const t = document.querySelector('[data-g=momento] textarea'); if (!t || battitura) return;
    const fine = () => { clearInterval(battitura); battitura = 0; if (!t.isConnected) { scena.momento = testo; Lab.tocca(); return Lab.ridisegna(); } t.value = testo; t.dispatchEvent(new Event('input', { bubbles: true })); porta(); };
    if (calmo()) return fine();
    let i = 0; battitura = setInterval(() => { i += 4; if (i >= testo.length || !t.isConnected) return fine(); t.value = testo.slice(0, i); t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; segui(); }, 22);
  }

  // Ridisegna la carta del passo. nuovo = si è appena arrivati qui: apre la sezione che serve e porta il fuoco sul titolo.
  function mostra(nuovo) {
    const p = S.p, x = passo();
    if (!carta) { foro = h('div.gd-foro.niente', { 'aria-hidden': 'true' }); carta = h('aside.gd-carta', { role: 'dialog', 'aria-label': 'Tutorial del Regista' }); document.body.append(foro, carta); if (root.ResizeObserver) { osserva = new ResizeObserver(segui); osserva.observe(document.getElementById('app')); osserva.observe(carta); } }
    document.body.classList.add('gd');
    document.querySelectorAll('.gd-su').forEach(e => e.classList.remove('gd-su')); if (x.su) document.querySelectorAll(x.su).forEach(e => e.classList.add('gd-su'));
    if (x.apri && nuovo) { const d = document.querySelector(x.el); if (d && !d.open) { d.open = true; Lab.cresciTutte(d); } }
    const delCap = C.passi.filter(y => y.cap === x.cap), pos = delCap.indexOf(x) + 1, prec = C.passi[n - 1], scritto = x.scrivi ? testoDi(x.scena(p)) : null, tit = h('h2', { tabindex: '-1' }, val(x.tit, p));
    const avanti = scritto === '' ? h('button.btn.pri', { onclick: () => scrivi(val(x.scrivi, p), x.scena(p)) }, icona('penna', 'p'), 'Scrivi per me')
      : scritto !== null && !lungo(x.scena(p)) ? h('button.btn.pri', { disabled: true }, 'Ancora qualche parola')
        : x.fatto && !gia ? h('button.btn', { onclick: () => { if (!attesa && !x.fatto(S.p)) x.fai(); } }, 'Fallo per me')
          : h('button.btn.pri', { onclick: () => va(n + 1) }, x.avanti || 'Avanti');
    carta.replaceChildren(
      h('div.gd-testa', h('span.eti', C.capitoli[x.cap] + ' · ' + pos + ' di ' + delCap.length), h('button.gd-x', { 'aria-label': 'Esci dal tutorial', onclick: esci }, icona('chiudi', 'p'))),
      h('div.gd-avanza', { role: 'progressbar', 'aria-label': 'Avanzamento del tutorial', 'aria-valuemin': '1', 'aria-valuemax': String(C.passi.length), 'aria-valuenow': String(n + 1) }, C.capitoli.map((_, i) => h('i', h('span', { style: 'transform:scaleX(' + (i < x.cap ? 1 : i > x.cap ? 0 : pos / delCap.length) + ')' })))),
      h('div.gd-corpo', { 'aria-live': 'polite' }, tit, h('p', val(x.testo, p), x.fatto && !gia && x.invito ? h('b', ' ' + val(x.invito, p) + '.') : null)),
      h('div.gd-azioni', prec && val(prec.rotta, p) === val(x.rotta, p) ? h('button.btn.nudo.piccolo.gd-prec', { onclick: () => va(n - 1) }, 'Indietro') : null, h('span.cresce'), ...[].concat(avanti)));
    if (nuovo) try { tit.focus({ preventScroll: true }); } catch { /* niente */ }
    segui();
  }
  function monta() {
    const x = passo(); montato = n; gia = !!(x.fatto && x.fatto(S.p)); if (sosta) { sosta.remove(); sosta = null; } mostra(true); setTimeout(porta, 140);
    for (const ms of [700, 1400]) setTimeout(() => { if (coperto()) porta(true); }, ms);   // la pagina appena aperta può spostare lo scorrimento
    const fino = Date.now() + 1500, passi = () => { segui(); if (on && Date.now() < fino) requestAnimationFrame(passi); }; requestAnimationFrame(passi);
  }

  function va(k) {
    if (!on) return; clearTimeout(attesa); clearInterval(battitura); attesa = battitura = 0;
    if (k >= C.passi.length) return finito();
    const p = S.p; k = Math.max(0, k); while (k > 0 && C.passi[k].serve && !C.passi[k].serve(p)) k--;
    n = k; ricorda({ passo: n, corso: true }); Lab.salvaSubito();
    const x = passo(); if (x.prima) x.prima(p);
    const r = val(x.rotta, p); if (qui() !== r) return Lab.vai(r);        // arrivati sulla pagina, controlla() monta il passo
    monta();
  }
  // Dopo ogni tocco e ogni ridisegno: passo compiuto? siamo ancora nella pagina giusta?
  function controlla(disegnata) {
    if (!on || attesa || battitura || caricamento) return; const p = S.p, x = passo();
    if (!p || p.id !== C.id) return pausa();
    if (montato !== n) return qui() === val(x.rotta, p) ? monta() : disegnata ? pausa() : undefined;
    if (x.aggiorna) x.aggiorna();
    if (x.fatto && !gia && x.fatto(p)) { attesa = setTimeout(() => { attesa = 0; va(n + 1); }, x.pausa || 420); segui(); return; }
    if (qui() !== val(x.rotta, p)) return pausa();
    if (x.aggiorna) mostra(); else segui();
  }
  // L'utente ha cambiato pagina (tasto indietro del telefono, un collegamento): nessuna trappola, solo una riga per tornare.
  function pausa() {
    if (sosta) return;
    if (!qui().startsWith('p/' + C.id + '/')) { spegni(); ricorda({ passo: n, corso: true, aperto: false }); return avviso('Tutorial in pausa: lo riprendi dai Progetti'); }
    smonta();
    sosta = h('div.gd-sosta', { role: 'status' }, h('span', 'Tutorial in pausa'), h('button.btn.piccolo.nudo', { onclick: esci }, 'Esci'), h('button.btn.piccolo.pri', { onclick: () => riprendi() }, 'Riprendi')); document.body.append(sosta);
  }
  function esci() { spegni(); Lab.salvaSubito(); ricorda({ passo: n, corso: true, visto: true, aperto: false }); if (/^(story|guida)$/.test(qui())) Lab.ridisegna(); avviso('Tutorial in pausa: lo riprendi dal «?»'); }

  async function comincia(quale) {
    spegni(); C = CORSI[quale] || CORSI.storia; if (S.p && S.p.id === C.id) { S.sporco = false; S.p = null; }
    await Archivio.eliminaProgetto(C.id); await Archivio.salvaProgetto(C.crea());
    S.master = true; vistoGiocatore = false; n = 0; on = true; ricorda({ passo: 0, corso: true, visto: true }); if (qui() === C.inizio()) Lab.ridisegna(); else Lab.vai(C.inizio());
  }
  async function riprendi(quale) {
    const ora = CORSI[quale] || C; if (!await Archivio.progetto(ora.id)) return comincia(ora.k);
    spegni(); C = ora; const k = Math.min(C.passi.length - 1, memoria().passo || 0); on = true; S.master = true;
    if (S.p && S.p.id === C.id) return va(k);
    // Il progetto si carica con la sua pagina: poi si riparte dal passo giusto.
    caricamento = true; n = k; addEventListener('lab:disegnata', () => { if (caricamento) { caricamento = false; va(k); } }, { once: true }); Lab.vai(C.inizio());
  }
  const inCorso = (k = C.k) => !!memoria(k).corso, aPasso = k => (memoria(k).passo || 0) + 1 + ' di ' + CORSI[k].passi.length;
  // Finito: la storia di prova diventa un progetto come gli altri, così un nuovo giro non la tocca. Poi si parte con la propria.
  async function finito() {
    spegni(); ricorda({ passo: 0, corso: false, visto: true, finito: true, aperto: false });
    if (S.p && S.p.id === C.id) {
      const c = JSON.parse(JSON.stringify(S.p)), vecchia = (await Archivio.progetti()).find(x => x.guida === C.segno && x.finita && x.finita === x.aggiornato);   // rifatto il giro: la copia di prima, se nessuno l'ha toccata, lascia il posto
      if (vecchia) await Archivio.eliminaProgetto(vecchia.id);
      c.id = Lab.uid('p'); c.aggiornato = c.finita = new Date().toISOString();
      for (const i of await Archivio.immaginiDi(C.id)) { i.progetto = c.id; await Archivio.salvaImmagine(i); }
      await Archivio.salvaProgetto(c); S.sporco = false; S.p = null; await Archivio.eliminaProgetto(C.id); await new Promise(ok => { addEventListener('lab:disegnata', ok, { once: true }); Lab.vai('p/' + c.id + '/' + C.dopo, true); }); }
    const nome = h('input', { type: 'text', placeholder: 'Titolo, anche provvisorio', autocomplete: 'off', 'aria-label': 'Titolo della tua storia' });
    const v = await Lab.foglio(chiudi => { nome.addEventListener('keydown', e => { if (e.key === 'Enter') chiudi('mia'); });
      return [h('h2', { 'data-primo': '', tabindex: '-1' }, 'Adesso tocca alla tua'), h('p', C.fine), nome,
        h('div.pannello-azioni', h('button.btn', { onclick: () => chiudi('prova') }, 'Resto qui'), h('button.btn.pri', { onclick: () => chiudi('mia') }, 'Comincia'))]; });
    if (v !== 'mia') return avviso('La storia di prova resta fra i tuoi progetti');
    const mio = Lab.nuovoProgetto(nome.value.trim() || 'La mia storia'); await Archivio.salvaProgetto(mio); Archivio.proteggi(); Lab.vai('p/' + mio.id + '/' + Lab.casaDi(mio));
  }

  // ---------- durante il tutorial si tocca solo il riquadro acceso: il resto è spento, ma scorre ----------
  const attivo = () => on && !sosta && !!carta, nostro = t => !!(t && t.closest && t.closest('.gd-carta, .velo, #avviso'));
  function libero(t) { if (!attivo() || nostro(t) || !t || !t.closest) return true;
    const x = passo(), b = x.premi && t.closest(x.premi); return !!b && !attesa && (visibili(x.el).some(e => e.contains(b)) || !!(x.su && b.closest(x.su))); }
  const ferma = e => { if (libero(e.target)) return; e.stopPropagation(); e.preventDefault(); if (e.type !== 'click') return;
    carta.classList.remove('gd-spinta'); void carta.offsetWidth; carta.classList.add('gd-spinta'); porta(); };
  document.addEventListener('click', ferma, true); document.addEventListener('mousedown', ferma, true);
  document.addEventListener('pointerdown', e => { if (attivo() && !nostro(e.target)) e.stopPropagation(); }, true);   // la pressione prolungata qui non apre i menu
  document.addEventListener('click', () => { if (on) setTimeout(controlla, 0); });
  document.addEventListener('input', () => { if (attivo() && !battitura) { if (passo().scrivi) mostra(); else segui(); } });
  addEventListener('lab:disegnata', () => { if (carta) document.body.classList.add('gd'); controlla(true); });   // disegna() riscrive le classi del body
  addEventListener('scroll', segui, { passive: true, capture: true });
  addEventListener('resize', Lab.antirimbalzo(porta, 160));
  // Tastiera del telefono aperta: la carta le sta sopra, ridotta al necessario.
  if (root.visualViewport) { const kb = () => { if (!attivo()) return; const v = visualViewport, a = Math.max(0, innerHeight - v.height - v.offsetTop), su = a > 120 && v.scale < 1.05; document.documentElement.style.setProperty('--gd-tasti', a + 'px'); document.body.classList.toggle('gd-kb', su); segui(); };
    visualViewport.addEventListener('resize', kb); visualViewport.addEventListener('scroll', kb); }
  // Pagina ricaricata a metà: si riparte dallo stesso passo.
  addEventListener('pagehide', () => { for (const k in CORSI) if (inCorso(k)) ricorda({ aperto: on && C.k === k }, k); });
  addEventListener('lab:disegnata', () => { const k = Object.keys(CORSI).find(k => S.p && S.p.id === CORSI[k].id && memoria(k).corso && memoria(k).aperto); if (!on && k) riprendi(k); }, { once: true });

  // =====================================================================
  //  STORY IN TRE MOSSE (benvenuto e Guida)
  // =====================================================================
  const giro = () => h('ol.gd-giro',
    h('li', h('b', 'Scrivi una scena'), h('p.prosa', '«La barca della locanda è sparita. Bruno giura che è affondata, ma i suoi vestiti sono asciutti.»')),
    h('li', h('b', 'Scegli una strada'), h('ul', [['A', 'Le prove sul tavolo'], ['B', 'Prima rimediare, poi giudicare'], ['C', 'Il motivo pesa più della colpa']].map(([l, t], i) => h('li' + (i ? '' : '.presa'), h('span.L', l), t)))),
    h('li', h('b', 'La storia se ne ricorda'), h('p', 'Nella scena dopo torna ', h('span.tag.a', 'Prove contro Bruno mostrate a tutti'))));
  const giroTrama = () => h('ol.gd-giro',
    h('li', h('b', 'Scrivi una scena'), h('p.prosa', '«La torta di quattro piani è sul pavimento. Lello è l\'unico con le scarpe pulite.»')),
    h('li', h('b', 'Dai le scelte a chi gioca'), h('ul', ['Bisogna dirlo a sua madre', 'Abbiamo venti minuti'].map((x, i) => h('li' + (i ? '' : '.presa'), h('span.L', i ? '↳' : '↳'), x)))),
    h('li', h('b', 'Quello che succede resta'), h('p', 'Se qualcuno muore o se ne va, tutto quello che dipendeva da lui ', h('span.tag.a', 'fallisce, cambia o passa a un altro'))),
    h('li', h('b', 'L\'app percorre tutte le strade'), h('p', 'Ti dice dove la storia si ferma, quali finali si raggiungono e da dove non si torna più indietro.')));
  const DURATA = 'Circa quattro minuti, con una storia già pronta.';
  const parte = k => () => inCorso(k) ? riprendi(k) : comincia(k);
  const tastoTutorial = () => h('button.btn.pri', { onclick: parte('storia') }, icona('freccia'), inCorso('storia') ? 'Riprendi il tutorial' : memoria('storia').finito ? 'Rifai il tutorial' : 'Impara provando');
  const daCapo = () => inCorso('storia') ? h('p.nota', 'Eri al passo ' + aPasso('storia') + '. ', h('button.gd-testuale', { onclick: () => comincia('storia') }, 'Ricomincia da capo')) : h('p.nota', DURATA);
  const tastoTrama = pri => h('button.btn' + (pri ? '.pri' : ''), { onclick: parte('trama') }, icona('trama'), inCorso('trama') ? 'Riprendi' : memoria('trama').finito ? 'Rifallo' : 'Impara la Trama');
  const dopoTrama = () => inCorso('trama') ? h('p.nota', 'Eri al passo ' + aPasso('trama') + '. ', h('button.gd-testuale', { onclick: () => comincia('trama') }, 'Ricomincia da capo')) : h('p.nota', 'Si impara facendo, con una storia da finire. Ti fermi quando vuoi.');
  const benvenuto = () => h('section.gd-benvenuto', h('h2', 'La tua storia a bivi, dalla prima scena ai finali.'), giroTrama(), h('div.fila', tastoTrama(true), h('a.btn', { href: '#/guida' }, 'Leggi la guida')), dopoTrama());
  // Per chi ha già dei progetti: una riga sola, che si toglie per sempre.
  function invito() {
    const m = memoria('trama'); if (!m.corso && (m.finito || m.visto)) return null;
    return h('div.gd-riga', h('span', h('b', m.corso ? 'Tutorial in pausa' : 'Prima volta col Regista?'), h('small', m.corso ? 'Passo ' + aPasso('trama') : 'Bivi, morti e finali, con una storia da finire')), h('button.btn.piccolo.pri', { onclick: parte('trama') }, m.corso ? 'Riprendi' : 'Impara'),
      h('button.gd-x', { 'aria-label': 'Nascondi', onclick: e => { ricorda({ visto: true, corso: false }, 'trama'); e.currentTarget.closest('.gd-riga').remove(); } }, icona('chiudi', 'p')));
  }

  // =====================================================================
  //  PRIMI PASSI NEL PROPRIO PROGETTO
  // =====================================================================
  // Il giro del regista: premessa, scena, scelte, finale, prova. Sparisce quando la storia sta in piedi da sola.
  function primiPassi(p) {
    if (p.guida || p.id === 'p_demo' || p.id === 'p_esempio' || memoria('storia').passiVia || Lab.casaDi(p) === 'scene') return null;
    const t = p.trama || {}, piena = s => testoDi(s) || (s.copione || []).some(r => (r.x || '').trim()), bivio = s => s.scontro || (s.scelte || []).filter(c => c.verso).length > 1, finale = p.scene.find(s => s.finale), ultima = p.scene[p.scene.length - 1];
    if (p.scene.length > 3 && finale) return null;
    const regia = s => () => Lab.vai('p/' + p.id + '/regia/' + (s || Lab.nuovaScena(p)).id), come = s => () => { regia(s)(); setTimeout(() => { const e = document.querySelector('[data-g=tr-continua]'); if (e) e.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 350); };
    const voci = [
      { t: 'Di\' in una riga di che parla', d: 'Chi vuole che cosa, e che cosa glielo impedisce.', ok: !!(t.premessa || '').trim(), eti: 'Scrivi la premessa', fai: async () => { const v = await Lab.chiedi({ titolo: 'Chi vuole che cosa, e che cosa glielo impedisce?', valore: '', ph: 'Ada vuole aprire la diga, ma il fratello dorme a valle' }); if (v && v.trim()) { p.trama = Object.assign(p.trama || {}, { premessa: v.trim() }); Lab.tocca(); Lab.ridisegna(); } } },
      { t: 'Scrivi la prima scena', d: 'Che cosa succede e chi c\'è. Le battute possono aspettare.', ok: p.scene.some(piena), eti: 'Scrivi', fai: regia(p.scene[0]) },
      { t: 'Dai due scelte a chi gioca', d: 'In fondo alla scena, «Sceglie chi gioca»: ogni scelta porta a una scena nuova.', ok: p.scene.some(bivio), eti: 'Vai alle scelte', fai: come(p.scene.find(piena)) },
      { t: 'Segna dove finisce', d: 'Apri una delle scene nuove e in fondo tocca «Finisce qui».', ok: !!finale, eti: 'Apri l\'ultima scena', fai: come(ultima) },
      { t: 'Prova la storia', d: 'La giochi una scelta alla volta. Quello che manca lo trovi in «Controllo».', ok: memoria('trama').provata === p.id, eti: 'Prova', fai: () => { ricorda({ provata: p.id }, 'trama'); Lab.vai('p/' + p.id + '/prova'); } }];
    const ora = voci.findIndex(v => !v.ok), conto = 'Primi passi · ' + voci.filter(v => v.ok).length + ' di ' + voci.length; if (ora < 0) return null;
    return h('section.gd-passi', { 'aria-label': 'Primi passi' },
      h('div.gd-testa', h('span.eti', conto), h('button.gd-x', { 'aria-label': 'Nascondi i primi passi', onclick: () => { ricorda({ passiVia: true }, 'storia'); Lab.ridisegna(); avviso('Primi passi nascosti'); } }, icona('chiudi', 'p'))),
      h('ol', voci.map((v, i) => h('li' + (v.ok ? '.ok' : i === ora ? '.ora' : ''), h('span.segno', v.ok ? icona('spunta', 'p') : String(i + 1)), h('div', h('b', v.t), i === ora ? [h('small', v.d), h('button.btn.pri.piccolo', { onclick: v.fai }, v.eti)] : null)))));
  }

  // =====================================================================
  //  «?»: L'AIUTO DELLA PAGINA IN CUI SEI
  // =====================================================================
  const AIUTI = {
    scene: ['Scene', 'La storia, una scena sotto l\'altra.', [['Nuova scena', 'Aggiunge un pezzo in fondo alla storia.'], ['L\'ordine conta', 'Ogni scena riceve le conseguenze di quelle sopra. Le frecce le spostano.'], ['La lettera a destra', 'È la strada che hai scelto in quella scena.'], ['Tieni premuto', 'Su una scena, per duplicarla, spostarla o eliminarla.']]],
    scena: ['Scrivere una scena', 'Dall\'alto in basso: racconti, generi, scegli.', [['Cosa sta succedendo', 'Due o tre frasi. È l\'unica cosa obbligatoria.'], ['Lettura', 'Come l\'app ha capito il testo. Se sbaglia, scegli tu il tipo di scena.'], ['Personaggi, luogo, tono', 'Chi parla, dove, con che atmosfera.'], ['Le tre strade', 'A diretta, B tattica, C imprevista. Il tasto tondo ne riscrive una sola.'], ['Scegli la strada', 'Salva le sue conseguenze, i flag, per le scene dopo.']]],
    trama: ['Trama', 'La storia vista dall\'alto: strade, morti e finali.', [['Mappa dei rami', 'Ogni riquadro è una scena. Toccala per aprirla.'], ['† e ⚑', 'La croce segna dove qualcuno può morire. La bandierina è un punto di non ritorno: da lì resta un finale solo.'], ['Controllo', 'L\'app percorre tutte le strade e ti dice che cosa è rotto, che cosa devi decidere e che cosa consiglia.'], ['Storie secondarie', 'Partono da una scena, hanno i loro rami e poi si rientra. Quello che è successo resta vero.']]],
    regia: ['Regia di una scena', 'Che cosa succede, chi parla, che cosa cambia, dove si va.', [['Copione', 'Battute e gesti. Dal menu di una riga scegli quando si sente.'], ['Che cosa cambia qui', 'Qualcuno muore, comincia una missione, una cosa diventa vera.'], ['Si combatte', 'Di\' contro chi e che cosa si può perdere. Vincere, vincere in tempo, perdere e scappare sono strade diverse.'], ['Se qualcuno muore', 'L\'app elenca tutto quello che dipendeva da lui e ti chiede: fallisce, svanisce, cambia o passa a un altro?'], ['Le due linee', 'La storia se vive e la storia se muore, una accanto all\'altra. Da lì apri la linea nuova.'], ['Come continua', 'Sceglie chi gioca, va avanti da sola, oppure finisce.']]],
    prova: ['Prova la storia', 'La vivi come chi gioca, una scelta alla volta.', [['Scelte spente', 'Non si possono fare su questa strada: sotto c\'è scritto perché.'], ['Che cosa cambia', 'Le conseguenze di quello che hai appena scelto.'], ['Un passo indietro', 'Torni alla scelta di prima e ne provi un\'altra.']]],
    lore: ['Lore', 'Il tuo mondo in schede. Le scene pescano da qui.', [['Personaggi', 'Le schede più utili: chi ne ha una può parlare.'], ['Luoghi, fazioni, razze, regole', 'Aggiungile quando la storia le nomina.'], ['Segreti e note d\'autore', 'Li vedi solo tu. Le note non entrano mai nelle scene.'], ['Con una mappa caricata', '«Dalla mappa» crea da solo le schede di regni e razze.']]],
    scheda: ['Una scheda', 'Riempi solo quello che ti serve: il nome e una frase bastano.', [['In una frase', 'È la riga che entra nelle scene.'], ['Tono di voce e obiettivo', 'Cambiano come un personaggio parla e che cosa cerca.'], ['Oggi e passato', 'Il presente guida la scena, il passato resta un ricordo.'], ['Segreto', 'Lo vede solo il master.'], ['Schede collegate', 'Dicono chi sta con chi.']]],
    mappa: ['Mappa', 'Facoltativa. Serve se la storia si muove in un mondo grande.', [['Da dove arriva', 'Dal Simulatore di Mappe: generi un mondo e lo esporti in JSON, vista Master.'], ['A che cosa serve', 'Città, rovine, fiumi e guerre diventano luoghi da usare nelle scene.'], ['Senza mappa', 'Il luogo lo scrivi a parole. Funziona tutto lo stesso.']]],
    esporta: ['Esporta', 'Per stampare la storia e per metterla al sicuro.', [['PDF Master', 'C\'è tutto, segreti compresi.'], ['PDF Giocatore', 'Quello da dare agli altri, senza segreti.'], ['Backup', 'Un file con l\'intero progetto. Fallo ogni tanto: i dati stanno solo su questo dispositivo.']]] };
  const voci = l => h('dl.gd-voci', l.map(([a, b]) => h('div', h('dt', a), h('dd', b))));
  function aiuto(nome) {
    const [tit, sotto, l] = AIUTI[nome] || AIUTI.scene, k = ['trama', 'regia', 'prova'].includes(nome) ? 'trama' : 'storia', c = inCorso(k), dopo = fai => () => { Lab.chiudiFoglio(); setTimeout(fai, 0); };
    return Lab.foglio(chiudi => [h('div.pannello-testa', h('b', tit), h('small', sotto)), voci(l),
      h('div.pannello-azioni', h('button.btn', { onclick: dopo(() => Lab.vai('guida')) }, 'Guida completa'), h('button.btn', { onclick: dopo(parte(k)) }, c ? 'Riprendi tutorial' : 'Tutorial')),
      h('button.btn.pri.largo.gd-ok', { 'data-primo': '', onclick: () => chiudi(null) }, 'Ho capito')]);
  }
  const tasto = nome => h('button.altro.gd-tasto', { 'aria-label': 'Aiuto su questa pagina', 'aria-haspopup': 'dialog', onclick: () => aiuto(nome) }, icona('aiuto'));

  // =====================================================================
  //  LA GUIDA
  // =====================================================================
  const PAROLE = [
    ['Scena', 'Un momento della storia: poche frasi su chi fa cosa.'], ['Strade A, B, C', 'Tre proposte per andare avanti: A diretta, B tattica, C imprevista.'],
    ['Linea', 'La storia da un certo punto in poi. Quando qualcuno muore ne nasce una nuova, che può ricongiungersi alla prima o staccarsene per sempre.'], ['Punto di non ritorno', 'Da lì in avanti il finale è deciso, qualunque cosa si faccia.'], ['Storia secondaria', 'Una storia più piccola che parte da una scena della principale e ci rientra.'],
    ['Flag', 'Una conseguenza che la storia si ricorda, per esempio «Bruno sa qualcosa che non dice». Nasce dalla strada scelta e passa alle scene dopo, finché una scena non la chiude.'],
    ['Lettura', 'Come l\'app ha capito il tuo testo: che tipo di momento è, chi parla con chi.'], ['Lore', 'Tutto quello che esiste nel tuo mondo, in schede: persone, luoghi, fazioni, regole.'], ['Tono', 'L\'atmosfera della scena: teso, intimo, misterioso e così via.'],
    ['Conto aperto', 'Un torto fra due personaggi scritto nelle loro schede. Se la scena lo tocca, le strade nascono da lì.'],
    ['Master e Giocatore', 'Due modi di guardare lo stesso progetto: Master vede i segreti, Giocatore no. Se scrivi un racconto e non un gioco, resta su Master.'], ['Solo master', 'I riquadri color ocra: colpi di scena e verità nascoste, che non finiscono nella copia per gli altri.']];
  const DOMANDE = [
    ['Come faccio una storia a bivi con più finali?', () => [h('p', 'Apri «Trama» nel tuo progetto.'), h('ol', h('li', 'Crea le scene e scrivi che cosa succede.'), h('li', 'In fondo a ogni scena, «Come continua»: scrivi le scelte e dove portano.'), h('li', 'Segna le scene che chiudono la storia con «Finisce qui».'), h('li', 'Torna in Trama: leggi il Controllo e tocca «Prova la storia».'))]],
    ['Un personaggio può morire: che cosa succede al resto?', 'Nella sua scheda scrivi il futuro che avrebbe e lega a lui missioni, eventi e oggetti. Nella scena o nella scelta in cui muore, tocca «Che cosa cambia». L\'app chiede di ogni cosa legata a lui se fallisce, svanisce, cambia o passa a un altro, e ti mostra la storia con lui e senza di lui.'],
    ['Che cos\'è un punto di non ritorno?', 'La scelta dopo la quale resta possibile un finale solo. Non lo segni tu: l\'app lo trova percorrendo tutte le strade, e lo mostra con una bandierina.'],
    ['Come metto un combattimento nella storia?', 'Nella regia, in «Come continua», tocca «Si combatte». Dici contro chi, che cosa si può perdere e dove porta ogni esito. Il combattimento lo fa il tuo gioco: la storia vuole sapere solo com\'è andata. Se non scrivi l\'esito «Perdi», chi perde riprova.'],
    ['Come porto la storia nel mio gioco?', () => [h('p', 'In fondo alla Trama, «Porta in Godot» scarica due file.'), h('ol', h('li', 'Mettili nella cartella del tuo progetto Godot.'), h('li', 'Il primo contiene la storia, il secondo la fa andare avanti: scene, scelte, morti e conseguenze.'), h('li', 'I segreti e gli appunti d\'autore non escono.'))]],
    ['Non so che cosa scrivere in una scena', () => [h('p', 'Parti da qui: qualcuno vuole una cosa, e qualcosa si mette in mezzo.'), h('dl.gd-confronto', h('dt', 'Troppo poco'), h('dd', 'I personaggi arrivano in città.'), h('dt', 'Così funziona'), h('dd', 'Nina deve vendere l\'anello di sua madre entro sera. L\'unico compratore è Bruno, che un anno fa glielo aveva rubato.')), h('p', 'Nomi, oggetti precisi e una fretta danno strade migliori.')]],
    ['L\'app ha capito male la scena', 'Apri «Lettura» sotto il testo: ti dice che cosa ha capito. Aggiungi un dettaglio, oppure scegli tu il «Tipo di scena», e genera di nuovo.'],
    ['Un personaggio non parla', 'Parla chi ha una scheda Personaggio o è acceso in «Personaggi in scena». Se nel testo c\'è un nome senza scheda, la Lettura ti offre di crearla. Chi nella scena è morto non parla.'],
    ['Le strade non mi convincono', 'Il tasto tondo accanto a «Scegli la strada» ne riscrive una, «Rigenera le 3 strade» le cambia tutte. Oppure tocca il testo e correggilo. Più dettagli metti nelle schede, meno le proposte sono generiche.'],
    ['Ho scelto una strada e ho cambiato idea', 'Apri un\'altra lettera e scegli quella: le conseguenze si aggiornano. Le scene dopo, se hanno già le loro strade, restano com\'erano finché non tocchi «Rigenera».'],
    ['Serve internet? Serve l\'AI?', 'No. Le proposte nascono da regole che girano sul tuo dispositivo, gratis e senza rete. Non ci sono chiavi da inserire né costi.'],
    ['Dove finisce quello che scrivo?', 'Resta su questo dispositivo e si salva da solo. Se cambi telefono o cancelli i dati del browser si perde: per questo, da Esporta, scarica ogni tanto il backup.'],
    ['Come la faccio leggere a qualcuno?', 'Da Esporta apri l\'anteprima di stampa e salva il PDF. La versione Giocatore non contiene i segreti.'],
    ['Devo per forza usare una mappa?', 'No, il luogo puoi scriverlo a parole. La mappa serve quando la storia attraversa un mondo grande: la crei col Simulatore e la carichi nella pagina Mappa.']];
  function pagina() {
    const main = h('main.gd-guida', h('div.testa', h('h1.titolone', 'Guida al Regista'), h('p.sotto', 'Scrivi le scene, dai le scelte, decidi chi può morire. L\'app percorre ogni strada e ti dice che cosa manca.')),
      giroTrama(), h('div.fila', { style: 'margin-top:20px' }, tastoTrama(true), h('a.btn', { href: '#/story' }, 'Vai ai progetti')), dopoTrama(),
      Lab.sez('Se non sai come andare avanti', null, h('p', { style: 'margin:0 0 14px' }, 'In ogni scena, «Idee: 3 strade» legge quello che hai scritto e ti propone tre modi di continuare. Li scegli, li cambi o li ignori.'), giro(), h('div.fila', { style: 'margin-top:20px' }, tastoTutorial()), daCapo()),
      Lab.sez('Domande', null, h('div.gd-domande', DOMANDE.map(([d, r]) => h('details', h('summary', h('span', d), icona('giu', 'p')), h('div', typeof r === 'string' ? h('p', r) : r()))))),
      Lab.sez('Le parole del Regista', null, voci(PAROLE)));
    return { barra: Lab.barra({ titolo: 'Guida', sotto: 'Regista della storia', indietro: () => Lab.indietro('story') }), main };
  }

  Lab.Guida = { ID, CORSI, attiva: () => on, passo: () => n, comincia, riprendi, esci, benvenuto, invito, primiPassi, tasto, aiuto, pagina };
})(typeof globalThis !== 'undefined' ? globalThis : this);
