// Il lavoro passa da una stanza all'altra: quali stanze devono avere una porta in comune, qualunque sia il luogo, e che cosa cambia da un luogo all'altro.
(function (root) {
  'use strict';
  const L = root.Luoghi, N = L.nuovo = L.nuovo || {};
  // a, b: chi finisce in a comincia in b. Vale dove ci sono tutte e due, sullo stesso piano
  const OVUNQUE = [['dispensa', 'cucina'], ['cella_frigo', 'cucina'], ['cella_frigo', 'carico'], ['falegnameria', 'magazzino'], ['essiccatoio', 'deposito_sale'], ['deposito_sale', 'carico'], ['imbottigliamento', 'magazzino'], ['panificio_lab', 'magazzino'], ['fienile', 'stalla'], ['sala_stampa', 'magazzino'], ['tepidario', 'calidario'], ['tepidario', 'frigidario'], ['sala_operatoria', 'terapia_intensiva'], ['sala_pozioni', 'ambulatorio'], ['farmacia_int', 'ambulatorio'], ['bancone_bar', 'sala_taverna'], ['direzione', 'sala_riunioni'], ['quadri_elettrici', 'sala_controllo'], ['deposito_libri', 'biblioteca'], ['caseificio_lab', 'cantina'], ['caseificio_lab', 'stalla'], ['camera_stagna', 'isolamento'], ['camera_stagna', 'celle_campioni'], ['sala_interrogatori', 'sala_guardie'], ['sala_mappe', 'archivio'], ['laboratorio_alchemico', 'sala_pozioni'], ['officina_int', 'magazzino'], ['deposito_opere', 'carico'], ['sala_gladiatori', 'gabbie_belve'], ['passaggio_segreto', 'biblioteca'], ['salone_ballo', 'atrio'], ['negozio', 'fucina'], ['passaggio_segreto', 'camera_padronale']];
  const amici = {}; for (const [a, b] of OVUNQUE) { (amici[a] = amici[a] || []).push(b); (amici[b] = amici[b] || []).push(a); }
  N.vicini = (tipo, id) => amici[id] || [];
  // le stanze che a quel luogo servono e nel catalogo non ci sono
  N.IN_PIU_LUOGO = { clinica: [['cucina', 1, 1]], palazzo_m: [['archivio', 1, 1], ['studio', 1, 2]], fattoria: [['stalla', 1, 1]], cura_t: [['stanza_paziente', 1, 1]], lab_segreto: [['camera', 1, 1]], forte: [['mensa', 1, 1]], terme: [['palestra_int', 0, 1], ['biblioteca', 0, 1, ['roma']], ['magazzino', 0, 1]], scrivani: [['open_space', 1, 1]], prigione: [['dormitorio', 1, 1]], castello: [['dormitorio', 1, 1]], tribunale: [['sala_riunioni', 1, 1]], negozio_t: [['laboratorio', 1, 1], ['cucina', 0, 1]], panificio: [['cucina', 0, 1]], farmacia: [['cucina', 0, 1]], fucina_t: [['cucina', 0, 1]] };
  // botteghe dove chi lavora abita: se c'è il letto c'è anche dove cucinare
  N.ALLOGGIO = new Set(['negozio_t', 'panificio', 'farmacia', 'fucina_t']);
  // la stessa stanza, in un altro luogo, si chiama e si arreda in un altro modo
  // stanze che stanno sempre al piano terra; luoghi dove vive una famiglia sola: di sopra basta una latrina, non quella di una caserma
  N.GIU_LUOGO = { cura_t: ['stanza_paziente'], tribunale: ['sala_riunioni', 'cella'], municipio: ['cella'] }; N.FAMIGLIA = new Set(['cura_t', 'fattoria', 'casa_strega', 'lab_segreto', 'sala_armi', 'sartoria', 'panificio', 'fucina_t', 'negozio_t', 'ristorante', 'mulino', 'faro', 'farmacia']);
  // quante volte la stessa stanza può tornare su un piano quando si riempie; e i luoghi che si riempiono così solo nei mondi antichi
  N.MAX_PIANO = { studio: 1, ripostiglio: 1, guardaroba: 1, soggiorno: 1, sala_mappe: 1, biblioteca: 1, archivio: 1, laboratorio_alchemico: 2, sala_riunioni: 2, magazzino: 2, sala_pozioni: 1, ufficio: 6 }; N.RIEMPI_ANTICO = new Set([]);
  // stanze che stanno sempre sotto terra; luoghi dove la scala che scende sta dietro una parete che si apre; luoghi con l'ascensore quando il mondo ha la corrente
  N.SOTTO_LUOGO = { lab_segreto: ['laboratorio_alchemico', 'sala_pozioni', 'gabbia_c'], laboratorio_t: ['laboratorio', 'celle_campioni', 'sala_operatoria', 'isolamento', 'sala_server', 'camera_stagna'] }; N.SCALA_SEGRETA = new Set(['lab_segreto', 'laboratorio_t']); N.ASCENSORE = new Set('ospizio clinica ospedale manicomio hotel uffici grattacielo condominio centro_commerciale universita tribunale municipio'.split(' '));
  N.STANZA_LUOGO = {
    // prima del Novecento a scuola non c'era la palestra: ci si riuniva tutti in una sala, e all'ingresso si lasciavano i mantelli
    scuola: { palestra_int: { nome: { a: 'Sala comune', m: 'Palestra' }, arredi: { a: 'panca*8!4 leggio', m: 'attrezzo*10!4 panca*4' } }, spogliatoio: { nome: { a: 'Guardaroba', m: 'Spogliatoio' }, arredi: { a: 'attaccapanni*5!2 panca*2', m: 'armadietti*5!2 panca*2 doccia*3' } } },
    negozio_t: { negozio: { mq: [24, 44] }, magazzino: { mq: [9, 20], arredi: 'scaffale*3!1 casse*3!1' }, laboratorio: { nome: 'Laboratorio', mq: [12, 26], lato: 'a', rango: 1, accanto: ['magazzino'] }, camera: { mq: [10, 18] }, cucina: { mq: [10, 18] } },
    panificio: { negozio: { mq: [18, 34] }, magazzino: { nome: 'Magazzino della farina', mq: [10, 20], arredi: 'pallet*2!1 scaffale*2 casse' }, camera: { mq: [10, 18] }, cucina: { mq: [10, 18] } }, farmacia: { negozio: { mq: [22, 44] }, magazzino: { mq: [9, 18] }, cucina: { mq: [10, 18] } },
    laboratorio_t: { camera_stagna: { nome: 'Decontaminazione', arredi: 'doccia*2! tute', lato: 'c', rango: 0 }, mensa: { mq: [24, 40], arredi: 'TAVOLI:8*4!2' } },
    birrificio: { sala_ristorante: { fuori: 'servizio', perche_fuori: 'chi viene a mangiare entra di qui, senza passare fra i tini' }, sala_tini: { arredi: 'calderone*2! lavatoio! ISOLE:tino*10!3' }, magazzino: { nome: 'Magazzino del malto', arredi: 'scaffale*3!1 casse*5!2 botte*2' } }, fattoria: { cucina: { mq: [20, 38], arredi: 'fornelli+fornelli+lavello+piano! TAVOLI:8! credenza scaffale' } },
    scrivani: { open_space: { nome: 'Sala di scrittura', arredi: 'FILE:scrivania*12!4 cassapanca', lato: 'c', rango: 1 } }, prigione: { dormitorio: { nome: 'Camerata delle guardie', lato: 'a', rango: 2 } },
    aeroporto: { sala_imbarchi: { arredi: 'FILE:panca*14!4 sedie*6' }, torre_controllo: { nome: 'Torre di controllo', mq: [14, 24], quadra: 1, lar: 3.5, larMax: 4.5, arredi: '', fin: 'piccola' } },
    forte: { mensa: { nome: 'Refettorio', mq: [28, 56], arredi: 'TAVOLI:8*4!2', accanto: ['cucina'] } },
    terme: { spogliatoio: { lato: 'b', rango: 0, scarto: 0.4, accanto: ['frigidario'] }, frigidario: { lato: 'b', rango: 1, scarto: 0.4, accanto: ['tepidario'] }, tepidario: { lato: 'b', rango: 2, scarto: 0.4, accanto: ['calidario'] }, calidario: { lato: 'b', rango: 3, scarto: 0.4 }, palestra_int: { nome: 'Palestra', mq: [40, 80], lato: 'c', rango: 2 }, magazzino: { nome: 'Olio e panni', mq: [8, 16], arredi: 'scaffale*3!1 casse', fuori: null }, biblioteca: { nome: 'Sala di lettura', mq: [24, 44] } },
    ospizio: { mensa: { mq: [26, 48], arredi: 'TAVOLI:8*4!2' }, sala_comune: { mq: [24, 44] } }, clinica: { mensa: { mq: [24, 40], arredi: 'TAVOLI:6*4!1' } }, orfanotrofio: { mensa: { mq: [30, 56], arredi: 'TAVOLI:8*5!2' } },
    cura_t: { stanza_paziente: { nome: 'Stanza dei malati', mq: [16, 28] }, dispensa: { nome: 'Dispensa delle erbe' } },
    biblioteca_t: { sala_insegnanti: { nome: 'Sala del personale' }, bancone_bar: { nome: 'Prestito', mq: [12, 24], arredi: 'BANCONE:0! scaffale*3!1 schedario*2' } },
    tribunale: { sala_riunioni: { nome: 'Camera dei giudici', accanto: ['aula_tribunale'] }, sala_guardie: { lato: 'b', rango: 4, presso: ['cella'] } }, mercato_m: { portico: { nome: 'Ingresso' }, negozio: { nome: 'Bottega' } },
    palazzo_m: { sala_consiglio: { arredi: { roma: 'CURIA!', m: 'TAVOLI:8*2! panca*4' } } },
    castello: { dormitorio: { nome: 'Camerata dei soldati' } }, sala_armi: { mensa: { mq: [24, 48], arredi: 'TAVOLI:8*4!2' } },
    sartoria: { filanda: { nome: 'Laboratorio', mq: [44, 110], arredi: 'ISOLE:banco*6!3 telaio*2!1 scaffale*3!1' }, camerino: { nome: 'Prova', mq: [6, 12], lato: 'a', rango: 1, accanto: ['negozio'], arredi: 'panca! armadio' }, negozio: { mq: [18, 40] } },
    stalla_t: { stalla: { arredi: 'FILE:mangiatoia*8!3 fieno*2' } },
    stazione_treni: { banchina: { nome: 'Banchina coperta', banda: 'A', lato: 'c', rango: 0, arredi: 'panca*6!2', fuori: 'servizio', perche_fuori: 'di qui si sale sui treni', lar: 6 } },
    domus: { sala_offerte: { nome: 'Larario', mq: [6, 14] }, triclinio: { arredi: 'letto_tric*3!3 CENTRO:tavolo_basso! credenza' } },
    bar: { cucina: { accanto: ['sala_ristorante', 'dispensa', 'cella_frigo'] }, bancone_bar: { nome: 'Sala col bancone', arredi: 'BANCONE:5! TAVOLI:4*7!2 scaffale*2' }, sala_ristorante: { nome: 'Saletta', mq: [20, 44], arredi: 'TAVOLI:4*6!2 credenza', aperta: 1, porta: 2.5 } }
  };
  // con che cosa si riempiono i piani di sopra dove ripetere sempre la stessa stanza farebbe un albergo
  N.RIEMPI_LUOGO = { tribunale: [['ufficio', [12, 24]], ['studio', [12, 22]], ['ufficio', [16, 28]], ['archivio', [12, 26]]], palazzo_m: [['studio', [12, 22]], ['archivio', [12, 26]], ['camera', [12, 20]]], cura_t: [['camera', [14, 22]], ['studio', [12, 20]], ['ripostiglio', [6, 10]]], fattoria: [['camera', [14, 22]], ['ripostiglio', [8, 14]], ['soggiorno', [18, 28]]], villa: [['camera_ospite', [18, 30]], ['studio', [16, 28]], ['soggiorno', [22, 40]], ['guardaroba', [10, 18]]], universita: [['aula', [40, 70]], ['laboratorio', [30, 60]], ['ufficio', [12, 20]], ['sala_riunioni', [18, 30]]], castello: [['camera_ospite', [18, 34]], ['studio', [16, 30]], ['guardaroba', [10, 18]], ['sala_mappe', [20, 34]]], reggia: [['camera_ospite', [20, 38]], ['soggiorno', [24, 44]], ['studio', [16, 30]], ['guardaroba', [10, 20]]], casa_stregata: [['camera_ospite', [14, 26]], ['studio', [12, 22]], ['ripostiglio', [6, 10]]] };
  // quello che fuori serve a quel mestiere anche se il catalogo non lo dice, e come si chiama lì
  N.FUORI_PIU = { birrificio: [['pozzo_fuori', 1, 2]], forte: [['pozzo_fuori', 1, 2]] }; N.FUORI_LUOGO = { birrificio: { vigna: ['Luppoleto', 'il luppolo si arrampica sui filari, al sole'] } };
  // luoghi che stanno in mezzo ai campi anche quando si sceglie la città
  N.FUORI_CITTA = new Set('aeroporto fattoria stalla_t faro mulino frantoio serra segheria salina_t base_militare prigione baita centrale castello forte monastero villa macello rifugio_m tempio nuraghe'.split(' '));
  // quante torri agli angoli del recinto
  N.TORRI = { castello: 4, forte: 4, base_militare: 2 };
  N.MISURA_SALA = { biblioteca_t: [70, 150], bar: [48, 90], aeroporto: [110, 200], stalla_t: [45, 110] };
  // la sala grande è una sola: non se ne fa un'altra uguale di fianco
  N.SALA_UNICA = new Set(['stalla_t', 'aeroporto', 'bar', 'banca', 'museo', 'biblioteca_t']);
  // da dove si entra, quando non è la sala grande: il cliente non passa dove si lavora
  N.ENTRA = { fucina_t: 'negozio' };
  /* Una bottega vende e fa qualcosa di preciso: lo dicono il nome, gli scaffali e il laboratorio. [nome, negozio, laboratorio, arredi del laboratorio] */
  const MES = {
    antico: [['Bottega del vasaio', 'BANCONE:2! scaffale*8!3', 'Stanza del tornio', 'forno! banco*2! scaffale*2'], ['Bottega del calzolaio', 'BANCONE:2! scaffale*6!2 panca', 'Banco del calzolaio', 'banco*3!2 scaffale*2 cassapanca'], ['Bottega del tessitore', 'BANCONE:2! scaffale*6!3 cassapanca*2', 'Stanza dei telai', 'telaio*2! banco cassapanca'], ['Bottega delle candele', 'BANCONE:2! scaffale*8!3', 'Stanza della cera', 'calderone! banco*2! casse'], ['Bottega del vinaio', 'BANCONE:2! botte*8!4 scaffale*2', 'Stanza dei travasi', 'tino*2! banco botte*2']],
    medievale: [['Bottega dello speziale', 'BANCONE:2! scaffale*8!3', 'Stanza delle erbe', 'calderone! banco*2! scaffale*2'], ['Bottega del libraio', 'BANCONE:2! libreria*6!3 leggio', 'Stanza della legatura', 'leggio*2! banco! scaffale']],
    fantasy: [['Bottega delle pozioni', 'BANCONE:2! teca*2!1 scaffale*6!2', 'Stanza dei calderoni', 'calderone*2! banco! scaffale*2'], ['Bottega dei cristalli', 'BANCONE:2! cristallo*3!2 teca*3!1 scaffale*3', 'Banco dei cristalli', 'banco*2! cristallo*2! scaffale'], ['Bottega degli incanti', 'BANCONE:2! libreria*4!2 teca*2!1 leggio', 'Stanza del cerchio', 'cerchio! leggio! libreria']],
    gotico: [['Bottega dell\'antiquario', 'BANCONE:2! statua*3!2 teca*3!1 libreria*2', 'Stanza del restauro', 'banco*2! statua scaffale*2'], ['Bottega dello speziale', 'BANCONE:2! teca*2!1 scaffale*6!2', 'Stanza delle erbe', 'calderone! banco*2! scaffale*2'], ['Bottega del libraio', 'BANCONE:2! libreria*8!4', 'Legatoria', 'banco*2! leggio! libreria'], ['Bottega dell\'orologiaio', 'BANCONE:2! teca*4!2 scaffale*3', 'Banco dell\'orologiaio', 'banco*3!2 scaffale']],
    frontiera: [['Emporio', 'BANCONE:2! scaffale*6!3 botte*3!1 casse*3', 'Banco della cernita', 'banco! casse*3!1 scaffale*2'], ['Selleria', 'BANCONE:2! rastrelliera*2!1 scaffale*5!2', 'Banco del sellaio', 'banco*3!2 scaffale*2'], ['Sartoria del paese', 'BANCONE:2! scaffale*6!3', 'Stanza del cucito', 'telaio! banco*2! cassapanca']],
    moderno: [['Ferramenta', 'BANCONE:2! ISOLE:scaffale*6!2 rastrelliera', 'Banco delle riparazioni', 'banco*2! scaffale*2'], ['Libreria', 'BANCONE:2! ISOLE:libreria*6!2 poltrona', 'Banco degli imballi', 'banco*2! scaffale*2 casse'], ['Alimentari', 'BANCONE:2! celle_frigo! ISOLE:scaffale*4!1', 'Banco della preparazione', 'piano+lavello! frigo! banco'], ['Negozio di elettronica', 'BANCONE:2! teca*3!1 scaffale*6!2', 'Banco delle riparazioni', 'banco*3!2 scaffale*2']],
    futuro: [['Negozio di innesti', 'BANCONE:2! teca*4!2 schermi', 'Sala degli innesti', 'tavolo_op! banco! scaffale*2'], ['Ricambi per automi', 'BANCONE:2! rastrelliera*2!1 scaffale*5!2', 'Banco degli automi', 'banco*2! server scaffale*2'], ['Negozio di dati', 'BANCONE:2! schermi! consolle*2!1 teca*2', 'Sala delle macchine', 'server*2! consolle! banco']],
    spazio: [['Negozio delle tute', 'BANCONE:2! tute*4!2 scaffale*4!1', 'Banco delle tute', 'banco*2! tute scaffale'], ['Ricambi', 'BANCONE:2! ISOLE:scaffale*4!2 casse*2', 'Banco delle riparazioni', 'banco*3!2 scaffale*2'], ['Negozio dei semi', 'BANCONE:2! coltura*3!2 scaffale*4', 'Stanza dei semi', 'coltura*2! banco! lavello']]
  };
  N.mestieri = m => N.antico(m) ? MES.antico.concat(MES[m] || []).slice(m === 'fantasy' ? 2 : 0).concat(m === 'fantasy' || m === 'gotico' ? MES[m] : []) : MES[m] || MES.moderno;
  // più di così non ha senso, anche se si chiedono tre piani
  N.PIANI_MAX = { lab_segreto: 1, laboratorio_t: 1, villa: 2 };
  // chi riceve molta gente ha due scale già a misura normale
  N.OBBLIGO = { reggia: { sala_trono: 1 }, mercato_m: { negozio: 3 }, chiesetta: { sagrestia: 1 }, villa: { camera_ospite: 2, stanza_servitu: 1 }, castello: { cappella: 1 }, prigione: { infermeria_c: 1 }, sartoria: { camerino: 1 } };
  // dove passa tanta gente la latrina ha molti posti; altrove ne bastano due
  // chi ci va resta poco e sono in pochi: una panca di latrina per volta
  N.CATALOGO.stanze.farmacia_int.serve = 'Le medicine stanno in armadi chiusi a chiave'; N.CATALOGO.stanze.pannelli.nome = 'Pannelli solari';
  N.POCHI = new Set('rifugio_monte tribunale palazzo_m municipio biblioteca_t sala_armi locanda'.split(' '));
  N.TANTA_GENTE = new Set('accademia_magia universita scuola ospedale_m ospizio terme anfiteatro teatro castello forte monastero locanda hotel manicomio orfanotrofio prigione reggia sala_armi palazzo_m opificio_m tribunale fabbrica stazione_treni base_militare caserma biblioteca_t universita municipio stadio'.split(' '));
  N.DUE_SCALE = new Set('reggia universita scuola ospedale ospedale_m clinica hotel manicomio orfanotrofio tribunale municipio uffici grattacielo condominio centro_commerciale ospizio'.split(' '));
  // al massimo quante, anche se il catalogo ne ammette di più
  N.MASSIMO = { stazione_treni: { banchina: 1 }, tribunale: { cella: 3 } };
  // luoghi dove chi sta dentro non deve uscire: due porte all'entrata e nessuna uscita sul corridoio
  N.CUSTODITI = new Set(['prigione', 'manicomio']);
  if (typeof module !== 'undefined') module.exports = N;
})(typeof globalThis !== 'undefined' ? globalThis : this);
