// Che cosa c'è di sopra nei luoghi fatti di una sala grande: la sala resta alta, un ballatoio le gira attorno, e ci si aprono le stanze di quel mestiere.
(function (root) {
  'use strict';
  const L = root.Luoghi, N = L.nuovo = L.nuovo || {}, VECCHI = 'roma medievale fantasy', CARTA = 'gotico frontiera', OGGI = 'moderno futuro spazio', TUTTI = [VECCHI, CARTA, OGGI].join(' ');
  // una stanza con un nome e dei mobili suoi; chi la usa è il pubblico, se non si dice altro
  const st = (nome, mq, arredi, serve, al_massimo, piu, mondi) => ['magazzino', mq, { nome, arredi, serve, al_massimo, fin: 'luce', lato: 'b', personale: undefined, ...piu }, mondi || TUTTI], LAVORO = { personale: 1 };
  const conti = k => [['ufficio', [12, 24], { al_massimo: k }, CARTA + ' ' + OGGI], st('Stanza dei conti', [11, 20], 'scrivania! scaffale*2 cassapanca', 'Entrate e uscite si scrivono qui, lontano dagli occhi di chi compra', 1, LAVORO, VECCHI)];
  const personale = st('Stanza di chi lavora', [18, 36], 'TAVOLI:4*3!1 credenza', 'Si mangia e ci si riposa a turno', 1, LAVORO), sopra = k => st('Magazzino di sopra', [18, 44], 'scaffale*5!2 casse*3', 'Quello che pesa poco si tiene in alto', k, { ...LAVORO, fin: 'piccola', lato: 'a' });
  const casa = k => [['camera', [12, 22], { al_massimo: k }], st('Stanza di casa', [18, 34], 'TAVOLI:4!1 credenza cassapanca', 'La famiglia mangia qui, sopra il lavoro', 1, LAVORO), ['ripostiglio', [6, 12], { al_massimo: 1 }]];
  const fabbrica = [...conti(3), personale, sopra(3), ['spogliatoio', [12, 24], { al_massimo: 1 }], ['archivio', [10, 22], { al_massimo: 1 }, 'medievale fantasy ' + CARTA + ' ' + OGGI]], bottega = [...casa(3), ...conti(1), sopra(1)];
  // dove si dorme in tanti non si ripetono camerate all'infinito: ci si lava, ci si cambia, si passa il tempo
  const lava = st('Lavatoio', [12, 24], 'lavabo*4!2 doccia*3!1', 'Ci si lava a turni, prima di scendere', 1, { fin: 'piccola' }), giorno = (nome, serve) => st(nome, [26, 48], 'TAVOLI:6*4!2 panca*2', serve, 1), roba = (nome, serve) => st(nome, [12, 26], 'armadietti*4!2 scaffale*3', serve, 1, { fin: 'piccola' });
  const truppa = [['dormitorio', [28, 60], { al_massimo: 2 }], giorno('Sala della truppa', 'Fuori servizio si mangia, si gioca e si scrive a casa'), lava, roba('Vestiario', 'Divise, coperte e stivali di ricambio'), ['camera', [12, 20], { al_massimo: 2, nome: 'Stanza dell\'ufficiale' }], ['ripostiglio', [6, 12], { al_massimo: 1 }]];
  const D = {
    forte: truppa, base_militare: truppa,
    orfanotrofio: [['dormitorio', [28, 60], { al_massimo: 2 }], ['aula', [30, 54], { al_massimo: 2 }], giorno('Stanza dei giochi', 'Quando piove si sta tutti qui'), lava, roba('Guardaroba', 'I vestiti passano dai grandi ai piccoli'), ['camera', [12, 20], { al_massimo: 1, nome: 'Stanza di chi sorveglia' }], ['ripostiglio', [6, 12], { al_massimo: 1 }]],
    biblioteca_t: [st('Sala di lettura', [18, 40], 'TAVOLI:4*4!1 libreria*2', 'Si legge in silenzio, lontano da chi va e viene', 4), ['studio', [11, 22], { al_massimo: 2 }, TUTTI], st('Libri rari', [12, 24], 'teca*3!1 scaffale*3', 'I libri che non si prestano si guardano solo qui', 1, { ...LAVORO, fin: 'piccola' }), st('Restauro dei libri', [14, 26], 'banco*2!1 scaffale*2', 'Si ricuciono le pagine che si staccano', 1, LAVORO)],
    museo: [['sala_esposizione', [30, 60], { al_massimo: 5 }], st('Restauro', [16, 30], 'cavalletto*2!1 banco scaffale', 'Quello che si rovina si aggiusta qui, prima di tornare in mostra', 1, LAVORO), ['studio', [11, 22], { al_massimo: 1 }, TUTTI], st('Sala dei disegni', [16, 30], 'teca*4!2 panca', 'La luce è poca, per non rovinare la carta', 2, { fin: 'piccola' })],
    casino: [['camera_ospite', [14, 28], { al_massimo: 4 }], st('Salotto', [20, 36], 'panca*3!1 credenza', 'Chi ha smesso di giocare aspetta qui gli altri', 1), st('Sala privata', [22, 40], 'roulette! panca*2', 'Chi gioca forte non vuole essere guardato', 2, null, CARTA + ' ' + OGGI), st('Sala privata', [20, 38], 'dadi! panca*2', 'Chi gioca forte non vuole essere guardato', 2, null, VECCHI), ...conti(1)],
    ristorante: [st('Saletta privata', [16, 30], 'TAVOLI:6*2!1 credenza', 'Si apparecchia per chi vuole stare per conto suo', 3), ['camera', [12, 22], { al_massimo: 2 }], ['ripostiglio', [6, 12], { al_massimo: 1 }], ...conti(1)],
    bar: casa(3),
    palestra: [st('Sala dei corsi', [30, 60], 'specchio*2!1 stuoia*8!3', 'Si lavora a corpo libero, davanti allo specchio', 2, null, OGGI), st('Sala dei pesi', [26, 50], 'attrezzo*6!3 panca', 'Chi solleva sta lontano da chi corre', 1, null, OGGI), st('Sala degli esercizi', [28, 56], 'fantoccio*2!1 rastrelliera panca*2', 'Ci si prova a due a due, prima di scendere in sala', 2, null, VECCHI + ' ' + CARTA), ['spogliatoio', [12, 24], { al_massimo: 1 }], ...conti(2)],
    banca: [...conti(5), ['sala_riunioni', [18, 36], { al_massimo: 1 }, CARTA + ' ' + OGGI], ['archivio', [12, 26], { al_massimo: 2 }, 'medievale fantasy ' + CARTA + ' ' + OGGI], st('Stanza dei contratti', [14, 26], 'TAVOLI:4!1 credenza', 'Qui si firma, con la porta chiusa', 2)],
    teatro: [st('Palchetto', [8, 15], 'panca*2!1', 'Si vede il palco senza stare in mezzo agli altri', 12, { fin: 0 }), st('Ridotto', [24, 46], 'BANCONE:2.5! TAVOLI:2*3', 'Fra un atto e l\'altro si beve e si chiacchiera', 1), st('Sala prove', [26, 50], 'specchio! panca*3', 'Le scene si provano qui finché non vengono', 1, LAVORO), ['camerino', [9, 18], { al_massimo: 3, nome: 'Camerino' }, 'medievale fantasy ' + CARTA + ' ' + OGGI]],
    cinema: [st('Sala piccola', [40, 72], 'FILE:poltrone*24!4 schermo!', 'Qui passano i film che guardano in pochi', 1, { fin: 0 }), ['ufficio', [12, 22], { al_massimo: 2 }], ['archivio', [10, 22], { nome: 'Archivio delle pellicole', al_massimo: 1 }], ['ripostiglio', [6, 12], { al_massimo: 1 }]],
    discoteca: [st('Stanza riservata', [14, 28], 'divano*2!1 tavolo_basso', 'Si paga per vedere la pista dall\'alto', 4, { fin: 0 }), ['ufficio', [12, 22], { al_massimo: 2 }], ['camerino', [9, 18], { al_massimo: 1 }], sopra(1)],
    pompieri: [['dormitorio', [24, 48], { al_massimo: 2 }], personale, ['spogliatoio', [12, 24], { al_massimo: 1 }], ...conti(2), ['ripostiglio', [6, 12], { al_massimo: 1 }]],
    magazzino_t: [sopra(6), ...conti(2), personale], stalla_t: [['fienile', [20, 60], { al_massimo: 6 }], st('Stanza dello stalliere', [12, 22], 'letto! cassapanca', 'Chi bada alle bestie dorme sopra di loro, al caldo', 2, LAVORO), st('Selleria', [12, 24], 'rastrelliera*2!1 scaffale', 'Selle e finimenti stanno all\'asciutto', 1, LAVORO)],
    centrale: [['sala_controllo', [16, 28], { al_massimo: 1 }], ['quadri_elettrici', [10, 18], { al_massimo: 2 }], ...conti(3), personale, st('Pezzi di ricambio', [16, 34], 'scaffale*5!2 casse*2', 'Quando si rompe qualcosa non si aspetta il corriere', 2, { ...LAVORO, fin: 'piccola' })],
    aeroporto: [st('Sala d\'attesa', [26, 52], 'sedie*10!4', 'Da qui si vede la sala imbarchi, senza la ressa', 3), st('Ristoro', [24, 44], 'BANCONE:2.5! TAVOLI:4*3', 'Si mangia aspettando la chiamata', 1), ['ufficio', [12, 24], { al_massimo: 3 }], ['camera', [12, 20], { al_massimo: 2, nome: 'Stanza dell\'equipaggio' }]],
    fabbrica, birrificio: fabbrica, salina_t: fabbrica, macello: fabbrica, opificio_m: fabbrica, frantoio: fabbrica, segheria: fabbrica, sartoria: bottega, officina: bottega, fucina_t: bottega
  };
  Object.assign(N.RIEMPI_LUOGO, D);
  // come si chiama il giro attorno alla sala
  N.NOME_GIRO = { teatro: 'Galleria', biblioteca_t: 'Loggiato', museo: 'Loggiato', banca: 'Loggiato', casino: 'Loggiato', ...Object.fromEntries('fabbrica birrificio salina_t macello opificio_m frantoio segheria centrale magazzino_t officina'.split(' ').map(t => [t, 'Passerella'])) };
  // chi si allena nell'olio e nella polvere poi si lava
  N.STANZA_LUOGO.sala_armi = { ...N.STANZA_LUOGO.sala_armi, spogliatoio: { nome: { a: 'Spogliatoio con la vasca', m: 'Spogliatoio' }, arredi: { a: 'vasca! catino*2!1 attaccapanni*3 panca*2', m: 'armadietti*5!2 panca*2 doccia*3' } }, camera: { nome: { a: 'Camera del maestro', m: 'Camera del maestro' } } };
  // dove si vive c'è sempre una latrina, anche in un monastero piccolo
  N.IN_PIU_LUOGO.monastero = (N.IN_PIU_LUOGO.monastero || []).concat([['bagno', 1, 1]]);
  // chi viene a messa entra dalla chiesa, non dalla portineria
  for (const t of ['monastero', 'missione']) { const C = N.STANZA_LUOGO[t] = N.STANZA_LUOGO[t] || {}; C.navata = { ...C.navata, fuori: 'servizio', perche_fuori: 'chi viene a messa entra di qui e non attraversa il chiostro' }; }
  // la roulette arriva tardi: prima si gioca a dadi e a carte
  { const C = N.STANZA_LUOGO.casino = N.STANZA_LUOGO.casino || {}; C.sala_casino = { ...C.sala_casino, nome: { a: 'Sala dei dadi', m: 'Sala delle roulette', s: 'Sala da gioco' } }; }
  // queste stanze possono salire: chi le usa non ha bisogno della strada
  N.SALGONO = new Set('ufficio direzione sala_riunioni studio archivio camera camera_ospite dormitorio torre_controllo'.split(' '));
  // quanti piani può avere un luogo; il bar di solito ne ha uno, ma con la casa di chi lo tiene sopra ne ha due
  const DI_PIU = { bar: 2 };
  N.pianiMax = (t, m) => { if (m && N.tipoVero) t = N.tipoVero(t, m); const T = N.CATALOGO.tipi[t]; if (!T) return 1; if (N.SCHEMI(t)[0] === 'sala' && !D[t]) return 1; return Math.max(1, Math.min(3, Math.max(T.piani[1] || 1, DI_PIU[t] || 1), N.PIANI_MAX[t] || 3)); };
  if (typeof module !== 'undefined') module.exports = N;
})(typeof globalThis !== 'undefined' ? globalThis : this);
