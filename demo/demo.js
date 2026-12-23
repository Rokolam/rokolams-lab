// Rokolam's Lab: progetto dimostrativo, costruito sopra la mappa del seme 76534.
// Serve per provare subito l'app e per i collaudi (import, generazione A/B/C, PDF).
(function (root) {
  'use strict';
  function crea(mappa) {
    let n = 0; const id = p => p + '_demo' + (++n);
    const L = nome => { const l = mappa && mappa.luoghi.find(x => x.nome === nome); return l ? l.id : null; };
    const c = (tipo, nome, o) => Object.assign({ id: id('l'), tipo, nome, sommario: '', testo: '', segreto: '', voce: '', ruolo: '', obiettivo: '', collegamenti: [], mappa: null, soloMaster: false }, o);

    const mondo = c('mondo', 'Le Terre dopo le Guerre', { sommario: 'Sette regni si dividono continenti lontani; due guerre recenti hanno lasciato rovine fresche e strade interrotte.', testo: 'Il mare unisce più di quanto dividano i confini. Chi ha navi ha notizie, chi ha notizie ha potere. Le cronache ufficiali le scrivono i vincitori, ma le rovine parlano a chi sa leggere.' });
    const wick = c('fazione', 'Regno di Wickvalber', { sommario: 'Regno mercantile di porti e ponti, che ha portato la guerra agli elfi per ragioni che non dichiara.', testo: 'La corona vive di dazi. I ponti di Dunan sono la sua cassaforte.', segreto: 'La corona è indebitata con la Compagnia del Sale: la guerra serviva a pagare quel debito.', mappa: L('Wickvalber') });
    const thal = c('fazione', 'Reame silvano di Thallynnae', { sommario: 'Reame elfico ferito ma non vinto: la capitale ha retto all\'assedio, Laseriyth no.', testo: 'Gli elfi non dimenticano i nomi di chi ha bruciato la foresta.', mappa: L('Thallynnae') });
    const sale = c('fazione', 'La Compagnia del Sale', { sommario: 'Lega di mercanti e contrabbandieri che presta denaro ai re e non perde mai una guerra.', testo: 'Ufficialmente commercia sale e pesce secco. In pratica compra debiti e li rivende come favori.', segreto: 'La Compagnia sa dove si trova la sorgente di Laseriyth e la vuole per sé.' });
    const cust = c('fazione', 'I Custodi della Sorgente', { sommario: 'Pochi elfi sopravvissuti di Laseriyth, legati da un giuramento che non spiegano a nessuno.', soloMaster: false, mappa: L('Laseriyth') });
    const umani = c('razza', 'Umani', { sommario: 'Gente di mare e di mercato: per loro ogni cosa ha un prezzo, compresa la pace.' });
    const elfi = c('razza', 'Elfi', { sommario: 'Vivono a lungo e contano i torti con precisione: l\'ospitalità è sacra, il perdono è raro.' });
    const nani = c('razza', 'Nani', { sommario: 'Scavano rocche nella montagna e sigillano ciò che non vogliono ricordare.' });
    const nomadi = c('razza', 'Nomadi', { sommario: 'Clan a cavallo che seguono le stagioni: la parola data davanti al fuoco vale più di un trattato.' });
    const ilse = c('personaggio', 'Ilse Varn', { sommario: 'Capitana di una nave mercantile di Wickvalber, con più debiti che vele.', ruolo: 'Capitana e contrabbandiera', voce: 'frasi corte, battute asciutte, non alza mai la voce', obiettivo: 'riscattare la sua nave prima che la Compagnia del Sale se la prenda', segreto: 'Ha trasportato lei, senza saperlo, le armi dell\'assedio di Laseriyth.', collegamenti: [] });
    const thalen = c('personaggio', 'Thalen', { sommario: 'Esule elfo di Laseriyth, guida e interprete.', ruolo: 'Guida dei boschi', eta: '212 anni', oggi: 'fa da guida e da interprete a chi attraversa i boschi', passato: 'custode della Sorgente di Laseriyth, prima dell\'assedio', voce: 'parla piano, per immagini, e tace quando è arrabbiato', obiettivo: 'tornare tra le rovine di Laseriyth e scoprire chi ha aperto le porte agli assedianti', segreto: 'È l\'ultimo dei Custodi della Sorgente a conoscere il rito per aprirla.' });
    const dorrik = c('personaggio', 'Dorrik', { sommario: 'Nano superstite della caduta di Barrak, fabbro senza più fucina.', ruolo: 'Fabbro e combattente', eta: '140 anni', oggi: 'ripara attrezzi e serrature per chi gli dà un tetto', passato: 'fabbro della rocca di Barrak, in armi il giorno della caduta', voce: 'brusco, pratico, giura sulle pietre', obiettivo: 'ritrovare i sigilli della rocca di Barrak prima che li trovi l\'Orda' });
    const oreste = c('personaggio', 'Maestro Oreste', { sommario: 'Cartografo di corte a Wickvalber: gentile, preciso, sempre informato.', ruolo: 'Cartografo e informatore', voce: 'cortese fino all\'eccesso, corregge i dettagli degli altri', obiettivo: 'tenere le sue mappe più aggiornate di quelle di chiunque altro', segreto: 'Lavora per la Compagnia del Sale e disegna mappe sbagliate di proposito per chi non paga.' });
    const patto = c('regola', 'Il Patto dell\'Acqua', { sommario: 'Chi nega l\'acqua a un viandante perde la protezione di ogni legge, in tutti i regni.' });
    const nome = c('regola', 'La magia chiede un nome vero', { sommario: 'Nessun incanto funziona su ciò di cui non si conosce il nome vero, e ogni nome usato lascia un debito.' });
    const sorg = c('segreto', 'La sorgente sotto Laseriyth', { sommario: 'La guerra non è cominciata per i confini: sotto Laseriyth c\'è una sorgente che guarisce e che lega chi ne beve.', testo: 'Il Regno di Wickvalber ha distrutto la città senza trovarla. I Custodi l\'hanno sigillata la notte prima della caduta.', soloMaster: true, mappa: L('Laseriyth') });
    const grotta = c('segreto', 'La via delle grotte', { sommario: 'Le grotte carsiche sono collegate: chi conosce i passaggi può attraversare un regno senza essere visto.', soloMaster: true });

    ilse.collegamenti = [wick.id, sale.id]; thalen.collegamenti = [thal.id, cust.id, sorg.id]; dorrik.collegamenti = [nani.id]; oreste.collegamenti = [wick.id, sale.id];
    wick.collegamenti = [sale.id, umani.id]; thal.collegamenti = [elfi.id, cust.id]; cust.collegamenti = [sorg.id, thal.id]; sale.collegamenti = [wick.id];

    const lore = [mondo, wick, thal, sale, cust, umani, elfi, nani, nomadi, ilse, thalen, dorrik, oreste, patto, nome, sorg, grotta];
    const scena = (o) => Object.assign({ id: id('s'), titolo: '', momento: '', personaggi: [], luogo: { t: 'libero', id: null, nome: '' }, tono: 'teso', flagUsati: null, immagini: [], rami: null, scelta: null, variante: 0, esito: '', notaMaster: '', flagSet: [], flagClear: [] }, o);
    const mappaLuogo = nomeL => L(nomeL) ? { t: 'mappa', id: L(nomeL), nome: nomeL } : { t: 'libero', id: null, nome: nomeL };

    const s1 = scena({ titolo: 'Il carico sbagliato', tono: 'teso', personaggi: [ilse.id, oreste.id], luogo: mappaLuogo('Wickvalber'),
      momento: 'Al porto di Wickvalber le guardie del Regno sequestrano il carico di Ilse. Maestro Oreste offre il suo aiuto, a un prezzo: una consegna per la Compagnia del Sale.',
      scelta: 'B', esito: 'Ilse accetta la consegna. Oreste le dà una mappa della costa elfica e un sigillo della Compagnia: il carico viene liberato quella notte stessa.',
      notaMaster: 'La mappa di Oreste ha un errore voluto: porta dritta alla foce sorvegliata.',
      flagSet: [{ t: 'Debito con la Compagnia del Sale', m: false }, { t: 'La mappa di Oreste è sbagliata di proposito', m: true }], flagClear: [] });
    const s2 = scena({ titolo: 'Ponti bruciati', tono: 'cupo', personaggi: [ilse.id, thalen.id], luogo: mappaLuogo('Thallynnae'),
      momento: 'Arrivati a Thallynnae, Thalen viene riconosciuto come esule di Laseriyth. Gli elfi vogliono sapere perché viaggia con una capitana di Wickvalber.',
      scelta: 'A', esito: 'Thalen risponde con la verità e sfida chi lo accusa. Il consiglio lo lascia passare, ma una sentinella li segue.',
      notaMaster: 'La sentinella è una dei Custodi della Sorgente: sta verificando se Thalen ricorda il rito.',
      flagSet: [{ t: 'Sotto sorveglianza a Thallynnae', m: false }, { t: 'I Custodi tengono d\'occhio Thalen', m: true }], flagClear: [] });
    const s3 = scena({ titolo: 'Tra le pietre di Laseriyth', tono: 'misterioso', personaggi: [thalen.id, ilse.id, dorrik.id], luogo: mappaLuogo('Laseriyth'),
      momento: 'Tra le rovine di Laseriyth il gruppo trova un sigillo intatto sotto le radici. Qualcuno è già passato di qui: ci sono tracce fresche e un simbolo della Compagnia del Sale inciso sulla pietra.' });

    return { id: 'p_demo', titolo: 'Le Terre dopo le Guerre', sottotitolo: 'Campagna dimostrativa sulla mappa del seme 76534', autore: '', creato: new Date().toISOString(), aggiornato: new Date().toISOString(), demo: true, lore, mappa: mappa || null, scene: [s1, s2, s3] };
  }
  root.Lab = root.Lab || {}; root.Lab.Demo = { crea };
  if (typeof module !== 'undefined' && module.exports) module.exports = { crea };
})(typeof globalThis !== 'undefined' ? globalThis : this);
