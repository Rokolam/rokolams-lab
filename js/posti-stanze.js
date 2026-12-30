// Rokolam's Lab: il vocabolario delle stanze e delle cose (Mappe 2.5D, «Scrivi il posto»). Solo dati, gira anche in Node. Il motore e' js/posti.js.
// Una riga per stanza:  id | nome,altri nomi | zona | piano | p/c | larghezza | epoche | cose | a che serve § perche' sta a quel piano | vicino a
//   zona: 0 aperta a tutti, 1 dove si vive o si lavora, 2 servizio, 3 riservata.   piano: 0 terra, - sotto, + sopra, ^ in cima, = dove c'e' posto, f fuori.
//   p = ci si passa attraverso, c = in fondo o dietro una porta (nessuno la attraversa per andare altrove).   epoche: 0 antico, 1 medioevo, 2 ottocento, 3 oggi, 4 futuro; «3-», «-2», «2-3», vuoto = tutte.
//   La parte dopo § si dice solo se la stanza e' finita davvero a quel piano. Una cosa che non esiste nell'epoca scelta non si mette.
(function (root) {
  'use strict';
  const Lab = root.Lab = root.Lab || {};
  // id : nome : forma : largo : alto : epoche : m = al muro, a = appesa
  const COSE = `
letto:Letto:letto:2:.7|branda:Branda:letto:1.8:.5|castello_letti:Letto a castello:castello:1.9:1.7|culla:Culla:culla:.9:.8|pagliericcio:Pagliericcio:tappeto:1.7:.2:-2|barella:Barella:barella:1.9:.9:2-|tavolo:Tavolo:tavolo:1.7:.8|tavolone:Tavolo lungo:tavolo:2.6:.8|scrivania:Scrivania:scrivania:1.5:.8:1-|sedia:Sedia:sedia:.5:.95|sedie:Sedie in fila:sedie:1.7:.9:2-|panca:Panca:panca:1.5:.5|sgabello:Sgabello:sgabello:.4:.55|poltrona:Poltrona:poltrona:.95:1:2-|divano:Divano:divano:1.9:.9:2-|trono:Trono:trono:1.1:2:-2
scaffale:Scaffale:scaffale:1.2:1.9|libreria:Libreria:libreria:1.6:2.3|armadio:Armadio:armadio:1.2:2|armadietti:Armadietti:armadietti:1.6:1.9:3-|cassettiera:Cassettiera:cassettiera:1:1:1-|cassa:Cassa:cassa:.9:.6|casse:Casse:casse:1.6:1.2|baule:Baule:baule:1:.6|credenza:Credenza:credenza:1.4:1.9:1-|cassaforte:Cassaforte:cassaforte:.9:1.1:2-|archivio:Schedario:cassettiera:.9:1.4:2-|pallet:Bancale:casse:1.5:1.1:3-|bacheca:Bacheca:quadro:1.3:.9:2-:m|quadro:Quadro:quadro:.9:.7:1-:m|specchio:Specchio:specchio:.7:1.1:1-:m|orologio:Orologio:orologio:.5:.5:2-:m|carta:Carta geografica:quadro:1.6:1:1-:m|lavagna:Lavagna:quadro:2:1.1:2-:m|arazzo:Arazzo:arazzo:1.1:1.7:1-2:m|crocifisso:Crocifisso:croce:.5:.8:1-:m|armi:Rastrelliera delle armi:armi:1.3:1.7|scudi:Scudi al muro:scudi:1.3:.8:-1:m
barile:Barile:barile:.7:.9|botte:Botte:botte:1.5:1.5|vaso:Vaso:vaso:.6:.9|giara:Giara:vaso:.8:1.1:-2|sacchi:Sacchi:sacchi:1.3:.8|cesto:Cesti:cesti:.8:.5|bidone:Bidone:barile:.6:.95:2-|serbatoio:Serbatoio:serbatoio:1.6:2.2:2-|silo:Silo:serbatoio:2.4:5.5:2-|bombola:Bombole:bombole:.7:1.4:3-|taniche:Taniche:cesti:.8:.5:3-
lavabo:Lavabo:lavabo:.7:.95:2-|catino:Catino:catino:.6:.7:-2|lavello:Lavello:lavello:1.2:.9:2-|vasca:Vasca da bagno:vasca:1.7:.65:2-|vasche:Vasca:vasca:2.2:.9|doccia:Doccia:doccia:1:2.1:3-|water:Water:water:.6:.8:2-|latrina:Seduta di legno col foro:latrina:1:.6:-2|piscina:Acqua:acqua:4.4:.35|fontana:Fontana:fontana:1.7:1.5|abbeveratoio:Abbeveratoio:vasca:1.6:.6|pozzo:Pozzo:pozzo:1.5:1.9
cucina:Fornelli:fornelli:1.4:.95:2-|frigo:Frigorifero:frigo:.8:1.8:3-|forno:Forno:forno:1.7:1.9|focolare:Focolare:focolare:1.1:.6:-2|camino:Camino:camino:1.6:1.9:1-|stufa:Stufa:stufa:.7:1.3:2-|paiolo:Paiolo:paiolo:.9:1.1:-2|fornace:Fornace:forno:2.3:2.6|pentole:Pentole appese:pentole:1.2:.6::a|prosciutti:Salumi appesi:ganci:1.3:.9::a|ganci:Ganci:ganci:1.5:1.1:2-:a|spezie:Mensola:mensola:1:.5::m|bancone:Bancone:bancone:2.2:1.05|vetrina:Vetrina:vetrina:1.6:1.6:2-|registratore:Cassa:registratore:.6:1.2:2-|macina:Macina:macina:1.2:.8:-2|macine:Macine:macine:1.7:1.4|spiedo:Spiedo:paiolo:1.2:1:-2
monitor:Schermo:monitor:.8:1.4:3-|schermi:Parete di schermi:schermi:2.2:1.3:3-:m|console:Quadro comandi:console:1.8:1.1:3-|server:Armadi dei computer:server:1.6:2:3-|radio:Radio:radio:.8:1.1:3-|televisore:Televisore:monitor:1:1.2:3-|telefono:Telefono:telefono:.4:1.5:2-|quadro_el:Quadro elettrico:quadroel:.8:1.3:3-:m|generatore:Generatore:motore:1.7:1.2:3-|motore:Motore:motore:2.5:1.7:2-|caldaia:Caldaia:caldaia:1.6:2.1:2-|tubi:Tubi:tubi:2:2.4:2-|ventola:Ventola:ventola:1:1:3-:m|pompa:Pompa:motore:1.3:1:2-|reattore:Nocciolo:reattore:2.4:2.8:3-|turbina:Turbina:motore:3:1.9:2-|macchinario:Macchinario:macchina:2.2:1.8:2-|nastro:Nastro trasportatore:nastro:3.2:.9:2-|pressa:Pressa:pressa:1.4:2.2:2-|robot:Braccio meccanico:braccio:1.4:2.1:3-|capsula:Capsula:capsula:.9:2.1:4-|distributore:Distributore:frigo:.9:1.8:3-|lavatrice:Lavatrici:lavatrici:1.5:.9:3-|tornello:Tornelli:tornelli:1.6:1.1:3-|metal:Varco di controllo:varco:1:2.2:3-
flebo:Flebo:flebo:.4:1.8:3-|lampada_op:Lampada operatoria:lampadaop:1.2:.8:3-:a|tenda:Tenda:tenda:1.2:2.2:2-|paravento:Paravento:paravento:1.3:1.7:1-|celle_frigo:Celle frigorifere:celle:2.2:2:3-|tavolo_anat:Tavolo di marmo:altare:2:.9:1-|rx:Apparecchio per i raggi:braccio:1.6:2:3-|microscopio:Banco con microscopio:bancolab:1.8:1.2:2-|alambicchi:Alambicchi:alambicchi:1.7:1.3:1-|medicine:Armadio dei medicinali:vetrina:1:1.9:2-|erbe:Erbe appese:erbe:1.3:.6:-2:a|rotelle:Sedia a rotelle:rotelle:.8:1:2-|bilancia:Bilancia:bilancia:.7:1.2|contenzione:Letto con le cinghie:letto:2:.8:2-
altare:Altare:altare:1.8:1.05|leggio:Leggio:leggio:.5:1.3|organo:Organo:organo:2.4:3:1-|confessionale:Confessionale:confessionale:1.4:2.2:1-|candele:Candele:candele:.9:1:1-|acquasantiera:Acquasantiera:catino:.6:1:1-|statua:Statua:statua:.9:2.2|statua_grande:Statua grande:statua:1.4:3|colonna:Colonne:colonne:2.2:3.2|campana:Campana:campana:1.3:1.4:1-:a|sarcofago:Sarcofago:sarcofago:2.1:1|loculi:Loculi:loculi:2.4:2|urna:Urne:vasi:1.2:.7|betilo:Betilo:betilo:.7:1.7:-1|torcia:Torcia:torcia:.3:.7:-1:m|braciere:Braciere:braciere:.8:1.1:-2|offerte:Offerte:cesti:.9:.5|tappeti:Tappeti:tappeto:2.6:.12|tamburo:Tamburo:barile:.9:.9|affresco:Affresco:arazzo:2.4:1.6:-2:m|mosaico:Mosaico a terra:tappeto:2.8:.1:0-1
sbarre:Sbarre:sbarre:2.4:2.6:1-|ceppi:Catene al muro:catene:1:1.2::m|gabbia:Gabbia:gabbia:1.5:1.7|gogna:Gogna:gogna:1.2:1.6:1-2|forca:Forca:forca:1.8:3:1-2|bersaglio:Bersaglio:bersaglio:.9:1.6|manichino:Manichino:manichino:.7:1.7|cannone:Cannone:cannone:2:1.1:1-|mortaio:Mortaio:cannone:1.1:1:2-|mitragliatrice:Mitragliatrice:cannone:1.2:.9:2-|sacchi_sabbia:Sacchi di sabbia:muretto:1.9:.9:2-|filo:Filo spinato:filo:2.4:.9:2-|munizioni:Casse di munizioni:casse:1.4:1:2-|polvere:Barili di polvere:casse:1.4:1:1-2|balista:Balista:cannone:1.8:1.4:0-1|sirena:Sirena:lampione:.4:2.9:3-
incudine:Incudine:incudine:.9:.8|attrezzi:Attrezzi al muro:attrezzi:1.6:.9::m|banco:Banco da lavoro:banco:1.8:.9|sega:Sega:macchina:2.2:1.1:2-|tornio:Tornio:macchina:1.8:1.2:2-|telaio:Telaio:telaio:1.5:1.6|macchina_cucire:Macchina da cucire:scrivania:1.1:1:2-|stoffe:Rotoli di stoffa:mensola:1.5:.9|torchio:Torchio:pressa:1.4:1.9|ponte_auto:Ponte sollevatore:ponteauto:2.6:2.1:3-|gomme:Gomme:gomme:1.1:1:3-|carrello:Carrello:carrello:1:.9:2-|muletto:Muletto:muletto:1.8:2:3-|legna:Legna:legna:1.5:.9|carbone:Carbone:mucchio:1.8:.9:2-|minerale:Minerale:mucchio:1.6:.8|sale:Mucchi di sale:mucchio:2.4:1.3|puntelli:Puntelli:puntelli:2.4:2.9|vagoncino:Vagoncino:vagoncino:1.5:1:2-|argano:Argano:argano:1.5:2.4|ruota:Ruota:ruota:2.4:2.6|stampa:Macchina da stampa:macchina:2.2:1.7:2-|carcasse:Carni appese:carcasse:2:1.7::a
palco:Palco:palco:4.6:.6|sipario:Sipario:sipario:4.4:3.1:1-:a|platea:Poltrone in fila:platea:3.6:.95:2-|gradinate:Gradinate:gradinate:4.4:2|pianoforte:Pianoforte:piano:1.6:1.2:2-|cavalletto:Cavalletto:cavalletto:.9:1.7:1-|proiettore:Proiettore:monitor:.9:1.4:3-|schermo_cinema:Schermo grande:quadro:3.8:1.9:3-:m|microfono:Microfono:lampada:.3:1.6:3-|telecamera:Telecamera:cavalletto:.9:1.7:3-|costumi:Costumi appesi:costumi:1.5:1.7:1-|casse_audio:Casse acustiche:server:1.3:1.9:3-|biliardo:Biliardo:tavolo:2.4:.85:2-|slot:Macchinette:armadietti:1.8:1.7:3-|roulette:Tavolo da gioco:tavolo:2.2:.85:2-|teca:Teca:vetrina:1.3:1.5:2-|scheletro:Scheletro montato:scheletro:3:2.2:2-|globo:Mappamondo:globo:.8:1.2:1-|telescopio:Telescopio:telescopio:1.6:1.9:2-|pesi:Pesi:pesi:1.4:1:3-|cyclette:Attrezzi da palestra:macchina:1.6:1.4:3-|ring:Ring:ring:3.8:1.6:3-|trapezio:Trapezio:trapezio:1.4:1.6:2-:a|giostra:Giostra:tendone:4.4:3.6:2-|ruota_pan:Ruota panoramica:ruota:5.6:6.6:3-|binari_mont:Montagne russe:montagne:5.6:5:3-|acquario:Vasca di vetro:acquario:3:2.3:3-
binario:Binario:binario:5.4:.15:2-|treno:Vagone:vagone:5.2:2.6:2-|sedili:Sedili:sedili:3.2:1.1:2-|sedile_guida:Posto di guida:sedili:1:1.2:3-|tabellone:Tabellone:schermi:2.2:.9:3-:m|panchina:Panchina:panca:1.6:.85:2-|auto:Automobile:auto:4:1.45:3-|camion:Camion:camion:5.4:2.6:3-|ambulanza:Ambulanza:camion:4.8:2.3:3-|autopompa:Autopompa:camion:5.5:2.6:3-|moto:Motocicletta:moto:1.9:1.1:3-|carro:Carro:carro:3.2:1.7:-2|carrozza:Carrozza:carro:3.2:2:1-2|trattore:Trattore:trattore:3.2:2.3:3-|aratro:Aratro:aratro:1.8:.9:-2|barca:Barca:barca:4:1.2|scialuppa:Scialuppa:barca:3:1|gru:Gru:gru:4:6.5:2-|elicottero:Elicottero:elicottero:5.2:2.3:3-|aereo:Aereo:aereo:5.6:2.3:3-|navetta:Navetta:aereo:5.4:2.6:4-|navetta_att:Navetta agganciata allo scafo:aereo:5.4:2.6:4-:e|hangar_aereo:Hangar con un aereo dentro:hangar:11:5.6:3-|timone:Timone:timone:1.1:1.6|albero_nave:Albero con la vela:vela:4:6.5:-2|ancora:Ancora:ancora:1:1.3|periscopio:Periscopio:tubo:.5:3.2:3-|siluri:Siluri:siluri:3:1.2:3-|amache:Amache:amache:2:1.4|pompa_benzina:Pompe di benzina:frigo:1:1.7:3-|lente:Grande lampada:lente:1.6:2.6:1-|antenna:Antenna:antenna:1.4:5:3-|parabola:Parabola:parabola:1.8:2.2:3-
albero:Albero:albero:2.4:4.2|sughera:Sughera:albero:3:4.6|ulivo:Ulivo:ulivo:2.6:3|abete:Abete:abete:2:5|cipresso:Cipresso:cipresso:.9:4.8|palma:Palma:palma:2.2:4.6|alberello:Alberello da frutto:albero:1.6:2.4|secco:Albero secco:secco:2:3.8|cespuglio:Cespuglio:cespuglio:1.4:.9|siepe:Siepe:siepe:2.6:1.1|fiori:Fiori:fiori:1.8:.5|erba:Erba alta:erba:2.4:.6|pianta:Pianta in vaso:pianta:.7:1.4|funghi:Funghi:funghi:1.2:.7|canne:Canne:canne:1.8:1.7|roccia:Rocce:roccia:1.8:1.1|roccia_g:Roccione:roccia:3:2.3|stalagmiti:Stalagmiti:stalagmiti:2.2:1.8|cristalli:Cristalli:cristalli:1.3:1.5|dune:Dune:mucchio:4.6:1|ombrellone:Ombrellone:ombrellone:1.9:2.2:2-|stagno:Acqua:acqua:4:.25
grano:Grano:grano:5:1.05|mais:Granturco:mais:5:2|vite:Filari di vite:vite:5:1.5|ortaggi:File di ortaggi:ortaggi:4.4:.45|covoni:Covoni:covoni:2.2:1.4|fieno:Balle di fieno:fieno:1.9:1.3|spaventapasseri:Spaventapasseri:spaventa:1.3:2|recinto:Recinto:recinto:4:1.1|mangiatoia:Mangiatoia:mangiatoia:1.6:.8|nido:Nidi delle galline:nidi:1.3:1.3|arnie:Arnie:arnie:2:.9|zangola:Zangola:barile:.5:1:-2|tini:Tini:serbatoio:1.6:2|bancali:Bancali di piantine:bancale:2.4:1
antenna_g:Traliccio:antenna:2.4:8:3-|cascata_c:Cascata:cascata:4.6:5.2|igloo_c:Igloo:igloo:4.4:2.5|eolica:Pala eolica:eolica:3.6:7.4:3-|pali:Pali piantati nell'acqua:pali:4.6:2.5|casello_c:Cabina con la sbarra:casello:4.2:2.4:3-|muro_diga:Muro della diga:diga:11.4:6:2-|gradoni:Gradoni di roccia:gradoni:5.2:4.2|ghiaccio:Pista di ghiaccio:ghiaccio:5:.5:3-|corsia_b:Pista da bowling:bowling:4.6:1:3-|rete_t:Rete da tennis:rete_t:4.4:1.1:2-|bandierina:Bandierina della buca:bandierina:.9:2.2:2-|arcata:Arcata del ponte:arcata:11.8:4.2|arcata_a:Arcate dell'acquedotto:arcata:5.8:5.2|mongolf:Mongolfiera:mongolf:4.6:7:2-|yurta:Tenda rotonda:yurta:4.4:3.2
tenda_campo:Tenda:tendina:3:2.1|falo:Fuoco da campo:focolare:1.3:.7|palizzata:Palizzata:palizzata:4.8:2.5|torretta:Torretta di guardia:torretta:1.8:4.6|cancello:Cancello:cancello:2.4:2.4|lampione:Lampione:lampione:.5:3.6:2-|bandiera:Bandiera:bandiera:1.1:4.4|bancarella:Bancarella:bancarella:2.3:2.3|insegna:Insegna:insegna:1.1:2.1|tomba:Tombe:tombe:2.4:1|croci:Croci:tombe:2.4:1.1|muretto:Muretto a secco:muretto:3.6:.9|menhir:Pietre ritte:menhir:2.8:2.4:-1|esedra:Stele e pietre ad arco:esedra:5:3:0-0|macerie:Macerie:macerie:2.2:.9|cassonetto:Cassonetti:cassonetti:1.6:1.2:3-|altalena:Altalena:altalena:2.2:2.3:2-|scivolo:Scivolo:scivolo:2.2:1.9:3-|porta_calcio:Porta:porta_calcio:2.8:1.9:3-|ponteggio:Ponteggio:ponteggio:3.4:5:3-|betoniera:Betoniera:motore:1.4:1.4:3-|tendone:Tendone:tendone:5.4:4.6|passerella:Passerella:palco:3:.8|boa:Boe e reti:cesti:1.2:.7|reti:Reti stese:reti:2.2:1.6|tesoro:Mucchio d'oro:mucchio:2.4:1|uova:Uova grandi:uova:1.6:.9|ragnatele:Ragnatele:ragnatela:1.4:1.2::m|cerchio_mag:Cerchio disegnato a terra:cerchio:2.8:.12:-2|portale:Arco di pietra:portale:2.2:2.9|sfera:Sfera di cristallo:globo:.7:1.1:-2|calderone:Calderone:paiolo:1.2:1.2:-2|leva:Leva:leva:.5:1|trappola:Lame dal pavimento:lame:1.8:.9`;

  const STANZE = `
# ingressi e passaggi
ingresso|Ingresso,entrata,anticamera|0|0|p|1||panca specchio quadro|Si entra da qui, e da qui si capisce dove andare|
atrio|Atrio,hall,androne,foyer|0|0|p|2||colonna panca pianta statua|È il primo spazio di tutti: chi arriva si ferma, guarda e sceglie dove andare|ingresso accettazione portineria
portineria|Portineria,guardiola,portierato|0|0|p|1|2-|scrivania sedia telefono bacheca|Chi sta qui vede ogni persona che entra e ogni persona che esce|ingresso atrio
corridoio|Corridoio,disimpegno,galleria di passaggio|1|=|p|1||quadro torcia|Serve a raggiungere le altre stanze senza attraversarle|
pianerottolo|Pianerottolo|1|+|p|1||pianta|Ci si arriva dalle scale e da qui partono le porte del piano|scale
scale|Scale,vano scala,scalinata|1|=|p|1|||Unisce i piani: sta nello stesso punto a ogni piano|
galleria|Galleria,galleria nella roccia,cunicolo,passaggio sotterraneo,tunnel|2|-|p|1||puntelli|È il passaggio più stretto e più buio: serve solo ad andare da una parte all'altra|
portico|Portico,porticato,loggia|0|0|p|1||colonna panca|Coperto ma aperto: ci si ripara dal sole e dalla pioggia|cortile
passaggio_segreto|Passaggio segreto,stanza segreta,nascondiglio|3|=|c|1||cassa candele|Non compare su nessuna pianta: chi l'ha voluto non l'ha detto a tutti|biblioteca studio
# casa
soggiorno|Soggiorno,salotto,salone,sala|1|0|p|1|2-|divano poltrona televisore libreria camino|È la stanza dove si sta insieme quando il lavoro è finito|cucina ingresso
sala_focolare|Sala del focolare,stanza grande|1|0|p|1|-2|focolare panca tavolo pagliericcio|Si vive tutti attorno al fuoco: qui si cucina, si mangia e si parla|dispensa
sala_pranzo|Sala da pranzo,tinello|1|0|p|1|1-|tavolone sedia credenza quadro|Si mangia seduti, lontano dal fumo dei fornelli|cucina
cucina|Cucina,cucine|2|0|p|1||cucina focolare lavello tavolo pentole frigo|Qui si prepara da mangiare § sta a terra perché legna, acqua e viveri entrano da fuori|dispensa sala_pranzo mensa
dispensa|Dispensa,cambusa,deposito viveri|2|-|c|1||scaffale giara sacchi prosciutti|Tiene i viveri al fresco e lontani dalla luce § sta sotto, dove il caldo non arriva|cucina
cantina|Cantina|2|-|c|1||botte botte scaffale|Il vino vuole buio e temperatura ferma § per questo sta sotto terra|cucina scale
camera|Camera da letto,camera,stanza da letto|3|+|c|1||letto armadio pagliericcio sedia|Si dorme, lontano dalla porta di strada § sta sopra, dove il rumore arriva meno|bagno pianerottolo
camera_padronale|Camera padronale,camera dei genitori,camera grande|3|+|c|1|1-|letto armadio specchio poltrona|È la camera più grande: ci dorme chi comanda in casa|bagno
cameretta|Cameretta,camera dei bambini,camera dei figli|3|+|c|1|2-|letto culla scrivania cesto|Ci dormono i bambini, abbastanza vicino ai grandi da farsi sentire|camera camera_padronale
bagno|Bagno,bagni,gabinetto,servizi igienici,toilette|2|=|c|1|2-|water lavabo vasca specchio|Ci si lava e si chiude la porta: per questo nessuno ci passa attraverso|camera
latrina|Latrina|2|0|c|1|-2|latrina catino|Sta in fondo, dove l'odore dà meno fastidio|
studio|Studio,ufficio privato|3|=|c|1|1-|scrivania libreria sedia globo|Una persona sola ci lavora con la porta chiusa|biblioteca
soffitta|Soffitta,mansarda,solaio|2|^|c|1||baule casse culla|Ci finisce quello che non serve più e che nessuno butta § sta sotto il tetto, dove non si può vivere|
lavanderia|Lavanderia|2|-|c|1||lavatrice vasche cesto|Si lavano panni e lenzuola § sta sotto perché l'acqua fa umido e rumore|bagno
ripostiglio|Ripostiglio,sgabuzzino|2|=|c|1||scaffale cassa|Tiene le cose che servono poco|
garage|Garage,autorimessa,box auto|2|0|p|1|3-|auto scaffale attrezzi|L'auto entra direttamente dalla strada|ingresso
veranda|Veranda,terrazza coperta|0|0|p|1||panca pianta|È mezza casa e mezzo fuori: da qui si vede chi arriva|ingresso
terrazza|Terrazza,terrazzo,tetto praticabile,belvedere|0|t|p|1||pianta panca|Da qui si vede tutto intorno § sta sul tetto, a cielo aperto|
balcone|Balcone|1|+|c|1||pianta sedia|È l'unico punto all'aperto dei piani alti|camera soggiorno
stanza_servitu|Stanza della servitù,alloggi della servitù|2|^|c|1|1-2|branda baule catino|Ci dorme chi lavora in casa § sotto il tetto, dove fa più caldo d'estate e più freddo d'inverno|
salone_ballo|Salone da ballo,sala da ballo,salone delle feste|0|0|p|2|1-|colonna pianoforte specchio sedie|È vuoto al centro apposta: serve posto per ballare|atrio
guardaroba|Guardaroba,spogliatoio signorile|1|=|c|1|1-|costumi specchio|Si lasciano mantelli e cappotti prima di entrare|atrio ingresso
monolocale|Alloggio,unità abitativa|3|+|c|1||letto tavolo sedia armadio|Una persona ci vive con tutto quello che ha|corridoio
appartamento|Appartamento,interno|3|+|c|1|2-|divano tavolo cucina letto|Dietro questa porta vive una famiglia|pianerottolo corridoio
# salute
accettazione|Accettazione,reception,banco informazioni,segreteria|0|0|p|1|2-|bancone sedie monitor bacheca|Chi arriva dice chi è, e da qui viene mandato nel posto giusto|ingresso atrio
sala_attesa|Sala d'attesa,sala d'aspetto|0|0|p|1|2-|sedie pianta distributore orologio|Si aspetta il proprio turno, seduti e sotto gli occhi di chi lavora|accettazione
pronto_soccorso|Pronto soccorso,triage,sala emergenze|1|0|p|1|3-|barella flebo tenda monitor|I feriti gravi arrivano da fuori e non hanno tempo per le scale § sta a terra, vicino all'entrata|accettazione sala_operatoria
corsia|Corsia,reparto,degenza,camerata dei malati|1|+|p|2||letto flebo tenda letto pagliericcio|I malati stanno dove chi li cura passa di continuo|sala_infermieri
stanza_paziente|Stanza dei pazienti,camera di degenza,camera ospedaliera|1|+|c|1|2-|letto flebo sedia rotelle|Un malato riposa qui con la porta chiusa|sala_infermieri corsia
sala_infermieri|Sala infermieri,infermieri,guardia medica|2|+|p|1|2-|scrivania medicine sedia orologio|Da qui chi è di turno sente subito se un malato chiama|corsia stanza_paziente
sala_operatoria|Sala operatoria,sala chirurgica,chirurgia|3|=|c|1||lampada_op barella monitor lavabo tavolo_anat catino tavolo|Si opera a porte chiuse, lontano da chi passa|sterilizzazione terapia_intensiva pronto_soccorso
sterilizzazione|Sterilizzazione,sala ferri|2|=|c|1|3-|macchinario lavello scaffale|I ferri si puliscono qui prima di tornare in uso|sala_operatoria
terapia_intensiva|Terapia intensiva,rianimazione|3|+|c|1|3-|letto monitor flebo monitor|Chi sta peggio viene guardato ogni minuto|sala_operatoria sala_infermieri
radiologia|Radiologia,sala raggi,raggi|2|-|c|1|3-|rx barella monitor|I muri attorno devono fermare i raggi § per questo sta sotto terra|pronto_soccorso
laboratorio_analisi|Laboratorio analisi,analisi del sangue|2|=|c|1|3-|microscopio frigo scaffale|Qui arrivano le provette e da qui escono le risposte|corsia
ambulatorio|Ambulatorio,sala visite,studio medico|1|0|c|1||tavolo_anat medicine sedia scrivania|Si visita una persona per volta|sala_attesa
farmacia_int|Farmacia interna,deposito medicinali,dispensario|2|0|c|1||medicine scaffale bilancia|Le medicine stanno sotto chiave|sala_infermieri ambulatorio
obitorio|Obitorio,camera mortuaria,morgue|3|-|c|1||celle_frigo tavolo_anat pagliericcio|Qui si portano i morti § sta sotto, al freddo e lontano dai malati e dalle visite|sala_operatoria
isolamento|Isolamento,quarantena,stanza degli infetti|3|=|c|1||letto tenda paravento|Chi può contagiare gli altri sta qui da solo|terapia_intensiva
reparto_bambini|Reparto dei bambini,pediatria,nido|1|+|p|1|2-|culla letto cesto|I bambini hanno letti più piccoli e qualcuno sempre accanto|sala_infermieri
sala_parto|Sala parto,ostetricia|3|+|c|1||letto lampada_op catino culla|Si nasce qui|reparto_bambini
cella_imbottita|Cella imbottita,stanza di contenzione|3|=|c|1|2-|contenzione|Chi sta dentro non può farsi male, e non può uscire|corridoio
sala_terapie|Sala delle terapie,idroterapia,elettroshock|3|-|c|1|2-|vasca macchinario contenzione|Le cure più dure si fanno dove non si sentono § sta sotto|cella_imbottita
sala_comune|Sala comune,sala ricreativa|1|0|p|1|2-|tavolo sedia televisore libreria|È l'unico posto dove si sta insieme senza un motivo|mensa
tenda_medica|Tenda medica,tenda dei feriti|1|f|p|1||tenda_campo barella casse|I feriti si raccolgono qui, vicino alla strada da cui arrivano|
veterinario_box|Box degli animali,ricovero degli animali|2|=|c|1|2-|gabbia gabbia cesto|Gli animali aspettano qui, chiusi e tranquilli|ambulatorio
# mangiare, dormire, ospitare
mensa|Mensa,refettorio|1|0|p|2||tavolone panca tavolone panca|Si mangia tutti insieme e alla stessa ora|cucina
sala_ristorante|Sala del ristorante,sala clienti|0|0|p|2||tavolo sedia tavolo sedia quadro|I clienti mangiano qui e vedono arrivare i piatti|cucina bancone_bar
sala_taverna|Sala della taverna,sala comune della locanda|0|0|p|2|-2|tavolo panca camino barile tavolo|Si beve, si mangia e si sentono le notizie di chi viaggia|cucina bancone_bar
bancone_bar|Bancone,bar interno,mescita|0|0|p|1||bancone sgabello scaffale barile|Si ordina e si paga qui|sala_ristorante sala_taverna
pizzeria_forno|Forno delle pizze,banco della pizza|2|0|p|1||forno bancone legna|Il forno sta in vista e non si spegne mai durante il servizio|cucina sala_ristorante
camera_ospite|Camera degli ospiti,camera d'albergo,stanza d'albergo,camera d'hotel,stanza d'hotel,stanza della locanda|3|+|c|1||letto armadio catino sedia|Chi è di passaggio dorme qui e chiude a chiave|corridoio pianerottolo
suite|Suite,camera di lusso|3|^|c|1|2-|letto divano specchio vasca|È la camera più cara § sta in alto, dove la vista è migliore|corridoio
dormitorio|Dormitorio,camerata,dormitori|3|=|c|2||castello_letti pagliericcio baule castello_letti|Si dorme in tanti nella stessa stanza|bagno
cella_frigo|Cella frigorifera,frigo grande|2|-|c|1|3-|carcasse scaffale|Tiene la carne sotto zero|cucina
panificio_lab|Laboratorio del pane,laboratorio di pasticceria|2|0|p|1||forno tavolone sacchi|Si impasta di notte, si vende al mattino|negozio
# scuola, sapere, spettacolo
aula|Aula,classe|1|=|c|1|1-|lavagna scrivania sedie cattedra|Si fa lezione con la porta chiusa|corridoio
aula_magna|Aula magna,sala conferenze|0|0|p|2|2-|palco platea leggio|Ci sta tutta la scuola insieme|atrio
laboratorio_scienze|Laboratorio di scienze,laboratorio di chimica|2|=|c|1|2-|microscopio alambicchi scaffale|Si fanno le prove che in aula sono pericolose|aula
sala_insegnanti|Sala insegnanti,sala professori|3|=|c|1|2-|tavolone sedia armadietti|Gli alunni non entrano|aula presidenza
presidenza|Presidenza,ufficio del preside|3|0|c|1|1-|scrivania libreria poltrona|Ci si va quando si è chiamati|accettazione atrio
palestra_int|Palestra,sala ginnica|1|0|p|2|2-|pesi cyclette panca|Ha il soffitto alto e il pavimento che regge i salti|spogliatoio
spogliatoio|Spogliatoio,spogliatoi|2|=|c|1||armadietti panca doccia baule|Ci si cambia prima e dopo|palestra_int bagno
biblioteca|Biblioteca,sala lettura,scriptorium|1|=|p|1|1-|libreria tavolo leggio libreria|Si legge in silenzio|studio
deposito_libri|Deposito dei libri,archivio dei libri,libri proibiti|3|-|c|1|1-|libreria libreria casse|Ci stanno i libri che non si danno a tutti § sta sotto, al chiuso|biblioteca
archivio|Archivio,archivi,sala dei documenti|3|-|c|1|1-|archivio scaffale archivio|Le carte vecchie si tengono finché qualcuno non le chiede § stanno sotto, dove non prendono luce|ufficio studio
sala_esposizione|Sala d'esposizione,sala del museo|0|=|p|2||teca statua quadro teca vaso|I visitatori girano attorno alle cose senza toccarle|atrio sala_esposizione
sala_fossili|Sala dei fossili,sala dei dinosauri|0|=|p|2|2-|scheletro teca|È la sala per cui la gente viene|sala_esposizione
deposito_opere|Deposito delle opere,caveau del museo,restauro|3|-|c|1|1-|casse statua banco|Quello che si vede nelle sale è solo una parte: il resto sta qui|sala_esposizione
platea|Platea,sala del teatro,sala degli spettatori|0|0|p|2||platea sedie quadro panca|Il pubblico guarda tutto nella stessa direzione|atrio palcoscenico
palcoscenico|Palcoscenico,palco,scena|1|0|p|2||palco sipario|Tutto è costruito per guardare qui|platea camerino
camerino|Camerino,camerini,trucco|3|=|c|1|1-|specchio costumi sedia|Chi va in scena si prepara qui|palcoscenico
sartoria_teatro|Sartoria teatrale,deposito dei costumi|2|-|c|1|1-|costumi manichino macchina_cucire|Ogni costume è già servito a qualcuno|camerino
cabina_proiezione|Cabina di proiezione|2|+|c|1|3-|proiettore scaffale|Da qui parte la luce che arriva sullo schermo § sta in alto, dietro il pubblico|sala_cinema
sala_cinema|Sala del cinema,sala di proiezione|0|0|p|2|3-|platea schermo_cinema|Tutti guardano lo stesso schermo al buio|atrio
pista_ballo|Pista da ballo,dancefloor|0|0|p|2|3-|casse_audio tavolo casse_audio|Il centro resta vuoto e la musica viene dai lati|bancone_bar
studio_tv|Studio televisivo,studio di registrazione,studio radiofonico|1|0|c|1|3-|telecamera microfono schermi|Quando la luce rossa è accesa non si entra|regia
regia|Regia,sala regia|3|=|c|1|3-|schermi console sedia|Vede tutto senza essere vista|studio_tv
redazione|Redazione,ufficio dei giornalisti|1|=|p|1|2-|scrivania monitor scrivania telefono|Le notizie arrivano qui e qui si decide che cosa dire|studio_tv
sala_casino|Sala delle roulette,sala giochi del casinò,sala da gioco,sala slot|0|0|p|2|2-|roulette slot slot roulette|Non c'è un orologio, e non è una dimenticanza|bancone_bar
osservatorio|Osservatorio,specola|1|^|c|1|1-|telescopio carta scrivania|Si guardano le stelle § sta in cima, sopra i tetti e le luci|studio
# lavoro, negozi, uffici
negozio|Negozio,bottega,sala di vendita|0|0|p|1||bancone scaffale registratore|Si entra dalla strada e si compra|ingresso magazzino
corsie|Corsie,scaffali del supermercato|0|0|p|2|3-|scaffale scaffale carrello scaffale|Si gira fra gli scaffali prima di arrivare alle casse|casse_uscita
casse_uscita|Casse,uscita con le casse|0|0|p|1|3-|registratore bancone carrello|Non si esce senza passare da qui|corsie
magazzino|Magazzino,retrobottega,retro,deposito merci|2|=|c|1||scaffale casse pallet sacchi|La merce aspetta qui prima di essere usata o venduta|negozio
ufficio|Ufficio,uffici|1|+|p|1|2-|scrivania monitor sedia archivio|Si lavora alla scrivania|sala_riunioni
open_space|Open space,ufficio grande|1|+|p|2|3-|scrivania monitor scrivania monitor pianta|Lavorano tutti nella stessa stanza, e tutti si vedono|sala_riunioni ufficio
sala_riunioni|Sala riunioni|1|+|c|1|2-|tavolone sedia schermi|Si decide a porta chiusa|ufficio direzione
direzione|Direzione,ufficio del direttore,ufficio del capo|3|^|c|1|1-|scrivania poltrona quadro cassaforte|Chi comanda sta qui § in alto, dove si arriva solo se si è attesi|ufficio sala_riunioni
sportelli|Sportelli,salone della banca|0|0|p|2|2-|bancone sedie bacheca|Il pubblico sta da una parte del vetro, i soldi dall'altra|atrio
caveau|Caveau,camera blindata|3|-|c|1||cassaforte casse tesoro|Ha un ingresso solo § sta sotto terra perché nessuno possa scavare di lato senza farsi sentire|ufficio
sala_server|Sala server,sala macchine dei computer,ced|3|-|c|1|3-|server quadro_el server|Fa freddo apposta, e il rumore non smette mai|ufficio
aula_tribunale|Aula del tribunale,aula delle udienze|0|0|p|2||bancone panca trono panca|Chi giudica sta più in alto di tutti|atrio
sala_consiglio|Sala del consiglio,aula consiliare|1|+|p|1||tavolone sedia bandiera panca|Qui si discute e si vota|ufficio
sala_controllo|Sala di controllo,sala comandi,sala operativa|3|=|c|1|3-|console schermi sedia|Da qui si accende, si spegne e si chiude tutto|sala_macchine
macello_sala|Sala di macellazione,linea di macellazione|2|0|p|2||carcasse banco vasche ganci|La carne si muove appesa, sempre nello stesso verso|cella_frigo
officina_bordo|Officina di bordo|2|=|c|1|2-|banco attrezzi tornio casse|Fuori non c'è nessuno a cui chiedere un ricambio: si ripara qui|sala_motori magazzino
officina_int|Officina,officina meccanica|2|0|p|1|2-|ponte_auto attrezzi gomme banco|Si ripara quello che entra dalla strada|magazzino
fucina|Fucina,forgia|2|0|p|1||fornace incudine attrezzi barile|Il ferro si lavora caldo, vicino al fuoco e all'acqua|
falegnameria|Falegnameria|2|0|p|1||banco sega legna attrezzi|Odora di segatura e ha sempre una finestra aperta|
filanda|Sala dei telai,tessitoria,tessitura|2|=|p|2||telaio stoffe telaio cesto|I telai stanno in fila, uno accanto all'altro|
reparto_macchine|Reparto macchine,capannone,reparto produzione,catena di montaggio|1|0|p|2|2-|macchinario nastro robot macchinario|Il pezzo entra da una parte ed esce finito dall'altra|magazzino
sala_macchine|Sala macchine,locale tecnico|2|-|c|1|2-|motore tubi quadro_el|Senza questa stanza si ferma tutto il resto § sta sotto, dove rumore e peso danno meno fastidio|sala_controllo
caldaia|Locale caldaia,caldaia,centrale termica|2|-|c|1|2-|caldaia tubi carbone|Scalda tutto l'edificio § sta sotto perché il calore sale|
altoforno|Altoforno,forni di fusione,fonderia interna|2|0|p|2||fornace fornace carrello minerale|Il metallo si scioglie e si versa: qui non si sta mai fermi|
sala_reattore|Sala del reattore,reattore,nocciolo|3|-|c|1|3-|reattore tubi console|È il motivo per cui esistono tutti gli altri muri|sala_controllo
sala_turbine|Sala delle turbine|2|0|p|2|2-|turbina tubi turbina|Il vapore gira le turbine e le turbine fanno la corrente|sala_controllo
quadri_elettrici|Quadri elettrici,cabina elettrica|2|-|c|1|3-|quadro_el quadro_el generatore|La corrente si divide qui|sala_macchine
carico|Zona di carico,banchina di carico|2|0|p|1|2-|pallet muletto casse|I camion si fermano qui dietro|magazzino
imbottigliamento|Imbottigliamento|2|0|p|1|2-|nastro casse macchinario|È l'ultimo passaggio prima di spedire|magazzino
sala_tini|Sala dei tini,fermentazione|2|0|p|2||tini tini botte|Qui il tempo lavora al posto delle persone|cantina
essiccatoio|Essiccatoio|2|0|c|1||erbe scaffale stufa|Serve aria che gira e niente acqua|
vasche_sale|Vasche del sale,salamoia|2|0|p|2||vasche sale vasche|L'acqua se ne va e il sale resta|deposito_sale
deposito_sale|Deposito del sale|2|0|c|1||sale sacchi|Il sale si ammucchia all'asciutto|vasche_sale
sala_stampa|Sala di stampa,rotativa|2|0|p|1|1-|stampa casse banco|Qui la carta diventa giornale|redazione
laboratorio|Laboratorio,laboratorio di ricerca|3|=|c|1|2-|microscopio alambicchi monitor|Quello che si prova qui non deve uscire|magazzino
camera_stagna|Camera stagna,decontaminazione,airlock|2|0|p|1|3-|doccia armadietti quadro_el|Le due porte non si aprono mai insieme|ingresso
celle_campioni|Sala dei campioni,celle dei soggetti|3|-|c|1|3-|capsula gabbia monitor|Quello che c'è qui dentro viene guardato giorno e notte|laboratorio
banco_orafo|Banco dell'orafo,laboratorio dell'orafo|2|0|c|1||banco scrivania teca|Si lavora con la luce addosso e la porta chiusa|negozio
sala_libri|Sala dei libri,reparto libri|0|0|p|2|1-|libreria tavolo libreria poltrona|Si gira fra gli scaffali e nessuno mette fretta|negozio
sala_videogiochi|Sala dei videogiochi,sala giochi,sala biliardo,sala dei biliardi,flipper|0|0|p|2|3-|slot slot biliardo slot|Le luci delle macchine bastano a illuminare tutto|bancone_bar
piste_bowling|Piste da bowling,piste|0|0|p|2|3-|corsia_b corsia_b|Le piste finiscono contro il muro in fondo, dove nessuno passa|bancone_bar
pista_ghiaccio|Pista di ghiaccio,pista del ghiaccio|0|0|p|2|3-|ghiaccio panca|Sotto il ghiaccio passano i tubi che lo tengono freddo|noleggio_pattini
noleggio_pattini|Noleggio dei pattini|0|0|p|1|3-|bancone scaffale panca|Si lasciano le scarpe e si prendono i pattini|pista_ghiaccio
studio_radio|Studio radio,sala della diretta|1|0|c|1|3-|microfono console casse_audio|Quando la luce rossa è accesa non si parla|regia
sala_colonne|Sala delle colonne,sala ipostila|0|0|p|2|-1|colonna statua colonna|Le colonne sono così fitte che la luce non arriva a terra|vestibolo_tempio
sala_preghiera_s|Sala dei rotoli|0|0|p|2||panca leggio armadio candelabro panca|I rotoli stanno nell'armadio in fondo, e tutti sono rivolti lì|
lavaggio_int|Tunnel di lavaggio,lavaggio|0|0|p|2|3-|auto tubi serbatoio|Le macchine entrano da un lato ed escono dall'altro|
posti_auto|Posti auto,piano dei posti auto|0|=|p|2|3-|auto auto|Ogni piano è uguale all'altro, e infatti ci si perde|
vasche_acqua|Vasche di decantazione|2|0|p|2|2-|vasche pompa vasche|L'acqua sta ferma finché lo sporco non va a fondo|camera_pompe
forno_grande|Sala del forno|2|0|p|2|2-|fornace tubi console|Il fuoco non si spegne mai: riaccenderlo costa troppo|sala_controllo
sala_lavatrici|Sala delle lavatrici|0|0|p|2|2-|lavatrice lavatrice panca|Si aspetta seduti davanti al proprio bucato|
sala_tatuaggi|Sala dei tatuaggi,cabina trattamenti,sala trattamenti|1|0|c|1|3-|poltrona specchio scaffale|Si entra uno per volta|accettazione
sala_enigmi|Stanza degli enigmi|0|0|p|1|3-|baule cassaforte quadro orologio|La porta si chiude, e per aprirla bisogna capire|sala_enigmi
sotto_pali|Sotto i pali|2|0|p|1||barca|L'acqua passa sotto casa, e le bestie restano fuori|
sala_palafitta|Stanza sopra l'acqua,sala della palafitta|1|+|p|1||focolare pagliericcio reti giara|Si cucina e si dorme nella stessa stanza § sta in alto, dove l'acqua non arriva|
piedi_albero|Ai piedi dell'albero|0|0|p|1||cespuglio|La scala si tira su la sera|
sala_albero|Stanza fra i rami|1|+|p|1||branda baule casse|Da qui si vede chi arriva prima che lui veda te § sta fra i rami|
cunicolo_igloo|Cunicolo d'entrata|0|0|p|1||cesto|Si entra strisciando, così il freddo resta in basso|sala_igloo
sala_igloo|Stanza di neve|1|0|c|1||pagliericcio pagliericcio focolare|Il fiato di chi dorme basta a scaldarla|cunicolo_igloo
# legge e guerra
sala_guardie|Corpo di guardia,sala delle guardie,posto di guardia|2|0|p|1||tavolo sgabello armi panca|Chi vuole entrare passa prima davanti a loro|ingresso
armeria|Armeria,deposito delle armi|3|=|c|1||armi casse munizioni scudi|Le armi stanno sotto chiave, vicino a chi le deve prendere in fretta|sala_guardie
polveriera|Polveriera,santabarbara,deposito munizioni|3|-|c|1|1-|polvere munizioni|Una scintilla qui basta per tutto § sta sotto, lontana dai fuochi|armeria
cella|Cella,celle,prigione|3|=|c|1||sbarre branda pagliericcio ceppi|Si apre solo da fuori|sala_guardie
cella_isolamento|Cella di isolamento,cella di punizione|3|-|c|1||pagliericcio ceppi|Non c'è finestra e non c'è compagnia § sta sotto|cella
sala_interrogatori|Sala interrogatori|3|=|c|1|2-|tavolo sedia specchio|Uno chiede, uno risponde, e qualcuno guarda|sala_guardie
sala_torture|Sala delle torture|3|-|c|1|-2|ceppi gabbia braciere tavolo_anat|Si trova dove le urla non arrivano § sta sotto terra|cella
parlatorio|Parlatorio,sala colloqui|0|0|c|1||bancone sedie panca|Ci si vede e non ci si tocca|sala_guardie
sala_trono|Sala del trono|0|0|p|2|-2|trono arazzo colonna|Chi entra deve attraversarla tutta sotto gli occhi di chi siede in fondo|atrio
sala_guerra|Sala della guerra,sala tattica,stato maggiore|3|=|c|1||tavolone carta sgabello|Si decide sulla mappa quello che altri faranno sul terreno|comando
comando|Comando,posto di comando,ufficio del comandante|3|=|c|1||scrivania carta baule radio tavolo|Gli ordini partono da qui|sala_radio
sala_radio|Sala radio,comunicazioni|2|^|c|1|3-|radio console antenna_int|È l'unica voce con l'esterno § sta in alto, dove il segnale è migliore|comando
camminamento|Camminamento,mura,cammino di ronda|2|t|p|2|-2|scudi balista bandiera|Si cammina in alto e si guarda fuori § sta in cima alle mura|sala_guardie
rifugio|Rifugio,stanza sicura,panic room|3|-|c|1||branda scaffale taniche|Ci si chiude quando non c'è altro da fare § sta sotto, dietro il muro più spesso|
trincea_tratto|Tratto di trincea,trincea|1|f|p|1|2-|sacchi_sabbia mitragliatrice casse|Si sta bassi, e si va avanti piegati|
ricovero|Ricovero interrato|3|-|c|1||branda casse stufa|Quando sparano ci si infila qui sotto|
hangar|Hangar,rimessa degli aerei|2|f|p|2|3-|hangar_aereo bidone|È grande quanto quello che deve contenere, per questo sta fuori, accanto alla pista|pista
autorimessa_mezzi|Rimessa delle autopompe,rimessa delle ambulanze|1|0|p|2|3-|autopompa attrezzi|I mezzi stanno col muso verso la strada: si parte in un minuto|spogliatoio
poligono|Poligono di tiro|2|-|c|1|1-|bersaglio bersaglio panca|Si spara in una direzione sola § sta sotto, dove i colpi si fermano nella terra|armeria
# sacro e antico
navata|Navata,aula della chiesa|0|0|p|2||panca colonna panca candele|La gente sta qui, rivolta verso l'altare|presbiterio
presbiterio|Presbiterio,altare maggiore,abside|1|0|p|1||altare candele crocifisso leggio|È il punto verso cui guarda tutta la chiesa|navata sagrestia
sagrestia|Sagrestia,sacrestia|3|0|c|1|1-|armadio tavolo crocifisso|Il prete si prepara qui prima della messa|presbiterio
cappella|Cappella|0|=|c|1|1-|altare panca candele|È piccola: ci si viene in pochi, o da soli|atrio
campanile|Campanile,cella campanaria|2|^|c|1|1-|campana|Il suono deve arrivare lontano § per questo la campana sta in cima|
cripta|Cripta|3|-|c|1||sarcofago candele loculi|Ci riposano i morti più importanti § sotto il pavimento su cui si prega|navata presbiterio
chiostro|Chiostro|1|0|p|2|1-|colonna pozzo siepe|Si cammina in cerchio, in silenzio, senza uscire|mensa sala_capitolare
sala_capitolare|Sala capitolare|3|0|c|1|1-|panca leggio crocifisso|I monaci si riuniscono qui per decidere|chiostro
cella_monaco|Cella del monaco,celle dei monaci|3|+|c|1|1-|branda leggio crocifisso|Un letto, un leggio e nient'altro|corridoio
sala_preghiera|Sala di preghiera|0|0|p|2||tappeti colonna leggio|Si prega tutti rivolti dalla stessa parte|abluzioni
abluzioni|Fontana delle abluzioni,abluzioni|0|0|p|1||fontana panca|Ci si lava prima di pregare|sala_preghiera
minareto|Minareto|2|^|c|1|1-|lampada_t tappeti|Da qui si chiama alla preghiera § sta in alto|
vestibolo_tempio|Vestibolo del tempio,pronao|0|0|p|1||colonna braciere statua|Ci si ferma e si abbassa la voce|sala_sacra
sala_sacra|Sala sacra,cella del tempio,naos|1|0|p|2||statua_grande braciere altare colonna|È costruita attorno a quello che si venera|santuario_int
santuario_int|Santuario interno,sancta sanctorum|3|0|c|1||altare offerte braciere|Entra solo chi officia|sala_sacra
sala_offerte|Sala delle offerte|2|0|c|1||offerte giara tavolo|Quello che la gente porta finisce qui|sala_sacra
camera_funeraria|Camera funeraria,tomba reale|3|-|c|1||sarcofago vaso tesoro affresco|Tutto il resto è stato costruito per proteggere questa stanza § sta nel punto più profondo|anticamera_tomba
anticamera_tomba|Anticamera della tomba|2|-|p|1||vaso affresco statua|Ci sono le cose che il morto doveva trovare per prime|camera_funeraria
loculi|Gallerie dei loculi,loculi|1|-|p|2||loculi loculi candele|I morti stanno nei muri, uno sopra l'altro|cripta
ossario|Ossario|3|-|c|1||loculi urna|Quando i loculi erano pieni, le ossa finivano qui|loculi
camera_nuraghe|Camera della torre,camera a tholos,tholos|1|0|p|1|0-1|focolare giara stuoia_t panca|È la stanza tonda al centro della torre: i muri si stringono salendo finché si chiudono|corte_nuraghe
camera_alta_nur|Camera alta|3|+|c|1|0-1|giara braciere sgabello|Ci si arriva dalla scala dentro il muro: da qui si vedono le altre torri|camera_nuraghe
nicchia|Nicchia,nicchie nel muro|2|0|c|1|0-1|giara betilo|È scavata nello spessore del muro|camera_nuraghe
corte_nuraghe|Corte interna del nuraghe|0|0|p|1|0-1|pozzo giara panca|Tutte le torri si affacciano qui|camera_nuraghe
torre_laterale|Torre laterale,torre minore|2|0|c|1|0-1|giara giara macina|È più bassa della torre centrale e tiene le provviste|corte_nuraghe
capanna_riunioni|Capanna delle riunioni,sala del consiglio nuragico|1|0|p|1|0-1|panca betilo focolare|Il sedile gira tutto attorno: si parla guardandosi in faccia|
vano_pozzo|Vano del pozzo,camera dell'acqua|3|-|c|1|0-1|stagno offerte|L'acqua sta in fondo alla scala § sotto terra, dove nasce|atrio_pozzo
atrio_pozzo|Atrio del pozzo sacro,vestibolo del pozzo|0|0|p|1|0-1|panca offerte betilo|Ci si ferma prima di scendere all'acqua|
corridoio_tomba|Corridoio della tomba|3|0|c|2|0-0|loculi giara|Dentro stavano i morti di tutto il villaggio, insieme|
atrio_romano|Atrio romano,impluvio|0|0|p|1|0-1|vasche colonna mosaico|La pioggia entra dal tetto e si raccoglie nella vasca|triclinio
triclinio|Triclinio|1|0|p|1|0-1|panca tavolo affresco|Si mangia sdraiati, e gli ospiti guardano le pitture|cucina
peristilio|Peristilio,giardino interno|1|0|p|2|0-1|colonna fontana siepe|È un giardino chiuso fra le stanze: porta luce a tutte|triclinio
frigidario|Frigidario,sala fredda|0|0|p|1|0-1|piscina colonna|Si finisce qui, nell'acqua fredda|tepidario
tepidario|Tepidario,sala tiepida|0|0|p|1|0-1|panca mosaico|Prepara il corpo al caldo|calidario
calidario|Calidario,sala calda|1|0|p|1|0-1|piscina braciere|È la sala più calda: il fuoco sta sotto il pavimento|forni_terme
forni_terme|Forni delle terme,ipocausto|2|-|c|1|0-1|fornace legna|Gli schiavi tenevano il fuoco acceso § sotto i pavimenti, dove i bagnanti non li vedevano|calidario
arena_sala|Arena,pista dell'arena|0|0|p|3||gradinate armi|Tutti guardano il centro, e dal centro non si scappa|
gabbie_belve|Gabbie delle belve|2|-|c|1|-2|gabbia gabbia|Le bestie aspettano al buio § sotto l'arena|arena_sala
sala_gladiatori|Sala dei gladiatori|2|-|p|1|0-1|panca armi scudi|È l'ultima stanza prima della luce § sotto l'arena|arena_sala
# sottoterra
imbocco|Imbocco,bocca della miniera|0|0|p|1||puntelli attrezzi casse|È il confine fra il giorno e il buio|
pozzo_miniera|Pozzo d'estrazione|2|=|p|1|2-|argano vagoncino|Uomini e minerale passano tutti da qui|
fronte_scavo|Fronte di scavo,vena del minerale|3|-|c|1||minerale puntelli carrello|È il punto dove la galleria finisce, per ora|galleria
deposito_attrezzi|Deposito degli attrezzi|2|=|c|1||attrezzi casse banco|Gli attrezzi si prendono all'andata e si lasciano al ritorno|imbocco
sala_grotta|Sala della grotta,caverna,antro|1|-|p|2||stalagmiti roccia roccia|L'acqua ha impiegato millenni a farla così|
lago_sotterraneo|Lago sotterraneo|1|-|p|2||stagno stalagmiti|L'acqua si raccoglie nel punto più basso|sala_grotta
cunicolo_grotta|Strettoia|2|-|p|1||roccia|Si passa uno alla volta|
sala_cristalli|Sala dei cristalli|3|-|c|1||cristalli cristalli|È la parte della grotta che pochi hanno visto|sala_grotta
tana|Tana,covo della bestia|3|-|c|1||uova roccia erba|Qualcosa ci dorme|sala_grotta
sala_tesoro|Sala del tesoro|3|-|c|1||tesoro baule casse|Quello che è costato di più sta più in fondo § nel punto più lontano dall'entrata|
sala_drago|Sala del drago,antro del drago|3|-|p|2|-2|tesoro roccia_g uova|È grande abbastanza da girarcisi dentro con le ali|sala_tesoro
sala_trappole|Sala delle trappole|2|-|p|1|-2|trappola leva statua|Il pavimento non è tutto uguale: chi abita qui sa dove mettere i piedi|
sala_rituali|Sala dei rituali,sala del rito|3|-|c|1||cerchio_mag candele altare|Qualcuno ha disegnato in terra con molta pazienza|
sala_boss|Sala del guardiano,arena del capo|3|-|p|2||colonna statua_grande braciere|Lo spazio è largo perché qui ci si batte|sala_tesoro
canale_fogna|Canale delle fogne,collettore|1|-|p|2|1-|stagno tubi|Quello che la città butta passa di qui|
camera_pompe|Camera delle pompe|2|-|c|1|2-|pompa tubi quadro_el|Se si ferma, l'acqua sale|canale_fogna
banchina_metro|Banchina della metropolitana,binario della metro|0|-|p|2|3-|binario panchina tabellone|Il treno arriva dal buio|mezzanino
mezzanino|Mezzanino,tornelli|0|-|p|1|3-|tornello tabellone distributore|Da qui in poi serve il biglietto|banchina_metro
# viaggi
biglietteria|Biglietteria|0|0|p|1|2-|bancone tabellone sedie|Si compra il biglietto prima di andare ai binari|atrio
banchina|Banchina,binari|0|0|p|2|2-|binario treno panchina|Si aspetta sotto la pensilina|biglietteria
controlli|Controlli di sicurezza|2|0|p|1|3-|metal nastro|Oltre questo punto passano solo i viaggiatori|biglietteria
sala_imbarchi|Sala imbarchi,gate|0|0|p|2|3-|sedie tabellone distributore sedie|Si aspetta guardando gli aerei|controlli
torre_controllo|Torre di controllo|3|^|c|1|3-|console schermi|Deve vedere tutta la pista § per questo sta in cima|
nastro_bagagli|Ritiro bagagli|2|0|p|1|3-|nastro carrello|I bagagli arrivano qui dalla pancia degli aerei|sala_imbarchi
ponte|Ponte,coperta,ponte di coperta|0|^|p|2||albero_nave scialuppa argano|È l'unico posto della nave dove si vede il cielo § sta in cima|plancia
plancia|Plancia,ponte di comando,timoneria|3|^|c|1||timone carta console|Da qui si governa la rotta § sta in alto, dove si vede davanti|ponte
cabina|Cabina,cabine,cuccetta|3|=|c|1||branda baule amache|È stretta: a bordo lo spazio si conta|corridoio
cabina_capitano|Cabina del capitano|3|^|c|1||letto carta scrivania baule|Il capitano dorme vicino al comando|plancia
alloggi_equipaggio|Alloggi dell'equipaggio|2|=|p|1||amache castello_letti baule|Si dorme a turno, nello stesso letto di un altro|mensa
stiva|Stiva|2|-|p|2||casse barile casse sacchi|Il carico pesa § sta in fondo, e tiene dritta la nave|
sala_cannoni|Ponte dei cannoni,batteria|2|=|p|2|1-2|cannone polvere cannone|I cannoni sparano di lato, dai portelli|polveriera
sala_motori|Sala motori|2|-|c|1|2-|motore tubi motore|Spinge tutto il resto § sta in fondo, vicino all'elica|
sala_siluri|Sala siluri|3|=|c|1|3-|siluri branda|Qualcuno ci dorme sopra, perché altro posto non c'è|
sala_periscopio|Camera di manovra|3|+|p|1|3-|periscopio console carta|Da qui si vede fuori senza farsi vedere|sala_radio
locomotiva|Locomotiva,cabina del macchinista|3|0|c|1|2-|console caldaia sedile_guida|Tira tutto il treno|
vagone_passeggeri|Vagone passeggeri,carrozza passeggeri|0|0|p|2|2-|sedili sedili|Si viaggia seduti, col corridoio in mezzo|
vagone_ristorante|Vagone ristorante|0|0|p|2|2-|tavolo sedia bancone|Si mangia mentre il paesaggio scorre|vagone_passeggeri
vagone_letto|Vagone letto|3|0|p|2|2-|castello_letti castello_letti|Di notte si abbassano le cuccette|vagone_passeggeri
vagone_merci|Vagone merci|2|0|p|2|2-|casse barile casse|Nessun viaggiatore dovrebbe arrivare fin qui|
cabina_piloti|Cabina di pilotaggio,cockpit|3|=|c|1|3-|console sedile_guida schermi|Chi guida sta davanti, e la porta resta chiusa|
cabina_passeggeri|Cabina passeggeri|0|=|p|2|3-|sedili sedili|Si sta seduti, in fila, tutti rivolti avanti|cabina_piloti
idroponica|Serra idroponica,idroponica|2|=|c|1|4-|bancali bancali tubi|Fa il cibo e fa l'aria|dispensa mensa
sala_capsule|Sala delle capsule,criosonno|3|=|c|1|4-|capsula capsula capsula|Chi è qui dentro non sa quanto tempo è passato|sala_controllo
modulo_abitativo|Modulo abitativo|3|=|c|1|4-|castello_letti armadietti monitor|È l'unico modulo che qualcuno ha provato a rendere casa|mensa
hangar_navette|Attracco delle navette,hangar delle navette,attracco|0|0|p|2|4-|navetta_att console casse|Si parte e si arriva da qui: la navetta resta fuori, agganciata allo scafo|camera_stagna
supporto_vitale|Supporto vitale,ossigeno|2|=|c|1|4-|serbatoio tubi quadro_el|Aria, acqua e calore: se si ferma, si contano le ore|sala_motori
cupola|Cupola panoramica,cupola|0|^|c|1|3-|telescopio panca|È l'unica finestra grande § sta in alto|
eliporto|Eliporto,piazzola dell'elicottero|1|t|c|2|3-|elicottero lampione|È la via più veloce per andarsene § sta sul tetto, a cielo aperto, dove non ci sono ostacoli|
torre_trivella|Torre di trivellazione|2|t|p|2|3-|gru tubi|È il motivo per cui qualcuno vive in mezzo al mare § sta sul ponte più alto|sala_controllo
camera_lampada|Camera della lampada,lanterna|3|^|c|1||lente braciere|La luce si deve vedere da lontano § per questo sta in cima|stanza_guardiano
stanza_guardiano|Stanza del guardiano,alloggio del guardiano|3|=|p|1||branda stufa tavolo sedia|Il guardiano vive a pochi scalini dal suo lavoro|camera_lampada
sala_ingranaggi|Sala delle macine,sala degli ingranaggi|2|0|p|1||macine sacchi ruota|La ruota gira fuori e muove le macine qui dentro|granaio
# magia e segreti
laboratorio_alchemico|Laboratorio alchemico,laboratorio del mago,laboratorio di pozioni|3|=|c|1|-2|alambicchi calderone scaffale erbe|Le cose che si mescolano qui è meglio non mescolarle altrove|biblioteca
sala_evocazione|Sala dell'evocazione,sala degli incantesimi|3|^|c|1|-2|cerchio_mag candele leggio|§ sta in cima: se qualcosa va storto, sotto c'è ancora la torre|laboratorio_alchemico
sala_portale|Sala del portale,portale|3|-|c|1||portale candele|C'è un arco che non porta nella stanza accanto|
sala_pozioni|Dispensa delle erbe,erboristeria|2|=|c|1||erbe scaffale vaso|Quello che si raccoglie in primavera si usa d'inverno|laboratorio_alchemico
sala_mappe|Sala delle mappe,sala dei piani|3|=|c|1||tavolone carta candele|Si studia la strada prima di uscire|comando
covo|Covo,rifugio dei ladri|3|-|p|1||tavolo casse branda barile|Chi vive qui non vuole visite § sta sotto, dove nessuno passa per caso|
bisca|Bisca,bottino|3|-|c|1||tavolo casse tesoro|Quello che si ruba di giorno si gioca di notte|covo
# campagna: stanze degli edifici
stalla|Stalla,scuderia,scuderie|2|0|p|1||mangiatoia recinto fieno|Le bestie si tengono al coperto, vicino al fieno|fienile
fienile|Fienile|2|+|c|1||fieno fieno|Il fieno deve restare asciutto § sta sopra la stalla, così basta buttarlo giù|stalla
granaio|Granaio|2|=|c|1||sacchi sacchi giara|Il raccolto di un anno sta qui, lontano dall'umido e dai topi|
pollaio|Pollaio|2|0|c|1||nido recinto|Le galline tornano da sole la sera|cucina
porcile|Porcile|2|0|c|1||mangiatoia recinto|Sta lontano dalle camere, e si capisce perché|
caseificio_lab|Caseificio,stanza del formaggio|2|0|c|1||paiolo scaffale zangola|Il latte arriva ancora caldo dalla mungitura|stalla
ovile_int|Ovile|2|0|p|1||recinto mangiatoia|Le pecore passano qui la notte|caseificio_lab
rimessa|Rimessa,capanno degli attrezzi|2|0|p|1||attrezzi trattore aratro carro|Gli attrezzi si riparano dalla pioggia|
frantoio_sala|Sala del frantoio|2|0|p|1||macine torchio giara|Le olive diventano olio in poche ore|
serra_int|Serra,giardino d'inverno|1|0|p|1|2-|bancali pianta bancali|Il vetro tiene fuori il freddo e dentro la luce|
sala_vasche|Sala delle vasche,sala degli squali|0|=|p|2|3-|acquario acquario|I visitatori camminano al buio e la luce viene dall'acqua|
piscina_sala|Vasca grande,piscina coperta|0|0|p|2||piscina panchina|L'umido resta chiuso qui dentro|spogliatoio
# fuori
strada|Strada,marciapiede|0|f|p|2||lampione auto carro muretto|Si arriva da qui|
sentiero|Sentiero,mulattiera,viottolo|0|f|p|1||muretto erba|Ci passano persone e bestie, uno dietro l'altro|
cortile|Cortile,cortiletto|1|f|p|1||panca pozzo pianta|È chiuso fra i muri: aria e luce senza stare in strada|
piazza|Piazza,piazzetta,slargo|0|f|p|2||fontana panca statua lampione|Tutte le strade finiscono qui, e la gente pure|
mercato|Mercato,bancarelle|0|f|p|2||bancarella bancarella cesto|Si vende dove passa più gente|piazza
piazzale|Piazzale,parcheggio|0|f|p|2|3-|auto lampione|I mezzi si fermano qui|
piazzale_ambulanze|Piazzale delle ambulanze|0|f|p|2|3-|ambulanza lampione|Le ambulanze arrivano a pochi passi dal pronto soccorso|
giardino|Giardino,parco|0|f|p|2||siepe albero panca fiori|È verde curato: qualcuno ci lavora ogni settimana|
orto|Orto,orti|2|f|p|1||ortaggi spaventapasseri|Sta vicino alla cucina di chi lo zappa|
campo_grano|Campo di grano,campo,campi,campi di grano|1|f|p|2||grano spaventapasseri|Dà il pane di un anno intero|aia
campo_mais|Campo di mais,granturco|1|f|p|2||mais|È più alto di un uomo: dentro non si vede chi c'è|
vigna|Vigna,vigneto,filari|1|f|p|2||vite cesto|I filari guardano il sole|
uliveto|Uliveto,oliveto,ulivi|1|f|p|2||ulivo ulivo muretto|Gli ulivi li ha piantati qualcuno che non c'è più|
frutteto|Frutteto|1|f|p|2||alberello alberello cesto|Fiorisce prima di tutto il resto|
pascolo|Pascolo,prato|1|f|p|2||erba muretto abbeveratoio|Le bestie mangiano qui di giorno|
aia|Aia|1|f|p|1||covoni carro|È il piano pulito dove si batte il grano|campo_grano
pozzo_fuori|Pozzo|2|f|p|1||pozzo cesto|L'acqua si prende qui, lontano da stalla e letame|
apiario|Apiario,arnie|2|f|p|1||arnie fiori|Le api lavorano dove ci sono fiori|
bosco_t|Bosco,foresta|0|f|p|2||albero cespuglio abete|Gli alberi chiudono la vista: si sente prima di vedere|
bosco_sughere|Bosco di sughere,sughereta|0|f|p|2||sughera cespuglio sughera|I tronchi sono rossi dove il sughero è stato tolto|
radura|Radura|1|f|p|1||erba roccia fiori|È il primo punto dove torna la luce|
ruscello|Ruscello,fiume,torrente|1|f|p|1||stagno canne|Si attraversa dove l'acqua è bassa|
palude_t|Palude,acquitrino|1|f|p|2||stagno canne secco|La terra sembra ferma e non lo è|
spiaggia_t|Spiaggia,riva|0|f|p|2||stagno ombrellone barca|La terra finisce qui|
deserto_t|Dune,deserto|0|f|p|2||dune roccia|Niente ombra e niente riferimenti|
oasi_t|Oasi,palmeto|1|f|p|2||palma stagno palma|C'è acqua, quindi c'è qualcuno|
roccia_t|Pietraia,parete rocciosa|0|f|p|1||roccia_g roccia|Ci si arrampica o si gira attorno|
cimitero_t|Cimitero,camposanto,tombe|1|f|p|2||tomba cipresso croci|I nomi si leggono camminando|
molo|Molo,pontile,banchina del porto|0|f|p|2||barca boa ancora|Le barche si legano qui|
cantiere_navale|Scalo delle barche,darsena|2|f|p|2||barca gru attrezzi_t|Le barche si riparano fuori dall'acqua|
container|Deposito dei container|2|f|p|2|3-|gru casse casse|La merce passa dalla nave al camion|molo
campo_sportivo|Campo sportivo,campo da calcio|0|f|p|2|3-|porta_calcio gradinate|Si gioca al centro e si guarda dai lati|
area_giochi|Area giochi,parco giochi|0|f|p|1|3-|altalena scivolo|I bambini stanno dove i grandi li vedono|
giostre|Giostre|0|f|p|2|2-|giostra bancarella|La musica si sente prima di vedere le luci|
ruota_panoramica|Ruota panoramica|0|f|p|2|3-|ruota_pan bancarella|Si vede da tutto il parco: ci si dà appuntamento qui|
montagne_russe|Montagne russe|0|f|p|2|3-|binari_mont|È la fila più lunga del parco|
tendone_t|Tendone,pista del circo|0|f|p|2||tendone|Sotto il telo c'è una pista sola e la guardano tutti|
carrozzoni|Carrozzoni,roulotte|3|f|p|2||carro casse falo|Chi lavora qui ci vive anche|
recinto_t|Recinto degli animali,gabbie dello zoo|1|f|p|2||recinto albero roccia|Da fuori si guarda, da dentro pure|
tende|Tende,tende dormitorio|3|f|p|2||tenda_campo tenda_campo|Si dorme per terra, uno accanto all'altro|
fuoco_campo|Fuoco del campo,falò|1|f|p|1||falo panca legna|È il centro: ci si scalda, si cucina e si parla|tende
tenda_comando|Tenda del comando|3|f|p|1||tenda_campo bandiera casse|Guarda il centro del campo|
cancello_t|Cancello,varco,posto di blocco|0|f|p|1||cancello sacchi_sabbia palizzata|Si entra da un punto solo, e quel punto è guardato|
torretta_t|Torretta,torre di guardia|2|f|p|1||torretta filo|Chi sta su vede il varco|cancello_t
filo_spinato|Reticolato,filo spinato,terra di nessuno|2|f|p|1|2-|filo filo|Rallenta chi arriva quanto basta per vederlo|
piazza_armi|Piazza d'armi,campo d'addestramento|1|f|p|2||bersaglio manichino bandiera|Ci si allena e ci si mette in fila|
fossato|Fossato,ponte levatoio|0|f|p|1|-2|stagno passerella|Prima delle mura c'è l'acqua|
pista|Pista,pista d'atterraggio|1|f|p|2|3-|aereo lampione|È dritta, lunga e senza niente intorno|
piazzola_nave|Piazzola di atterraggio|0|f|p|2|4-|navetta antenna|Sta lontana dai moduli, per via dei motori|
pannelli|Campo dei pannelli solari|2|f|p|2|3-|pannelli_t|La corrente viene da qui|
distributore_t|Pompe di benzina|0|f|p|2|3-|pompa_benzina auto pompa_benzina|Ci si ferma il tempo di un pieno|
ponteggi|Ponteggi,scavo del cantiere|2|f|p|2|3-|ponteggio betoniera gru|L'edificio per ora è solo un'idea con i tubi attorno|
capanne|Capanne di pietra,capanne|3|f|p|1|-1|capanna_t focolare|Muri tondi di pietra e tetto di frasche|
menhir_t|Pietre ritte,menhir,cerchio di pietre|1|f|p|1|-1|menhir offerte|Qualcuno le ha portate qui da lontano e le ha alzate|
esedra|Esedra,stele della tomba|1|f|p|2|0-0|esedra offerte|Il villaggio si raccoglieva qui davanti ai suoi morti|
vasche_fuori|Saline,vasche all'aperto|2|f|p|2||vasche sale vasche|Il sole fa metà del lavoro|
catasta|Catasta di legname,deposito di tronchi|2|f|p|1||legna legna|I tronchi asciugano all'aperto|
legnaia|Legnaia|2|f|p|1||legna attrezzi_t|La legna si taglia un anno prima di bruciarla|
discarica|Discarica,sfasciacarrozze|2|f|p|2|3-|macerie auto gomme|Quello che gli altri buttano, qui ha ancora un prezzo|
lago_f|Riva del lago|0|f|p|2||stagno barca canne|L'acqua è ferma e fa da specchio|
canneto_f|Canneto|1|f|p|1||canne canne|Si sente muovere qualcosa, e non si vede che cosa|
antenna_f|Antenna|2|f|p|1|3-|antenna_g|I cavi che la tengono dritta fischiano col vento|
vicolo_f|Vicolo,vicolo cieco,stradina|1|f|p|2||lampione cassonetto casse|È così stretto che in due non ci si passa|strada
brughiera_f|Brughiera,landa|0|f|p|2||roccia_g cespuglio erba|Il vento qui non trova niente che lo fermi|
cascata_f|Cascata,salto d'acqua|0|f|p|2||cascata_c roccia|Il rumore copre i passi di chi arriva|ruscello
neve_f|Distesa di neve,ghiacciaio|0|f|p|2||roccia abete|Le tracce restano finché non nevica di nuovo|
igloo_f|Igloo|3|f|p|2||igloo_c|È fatto di neve, e dentro si sta al caldo|neve_f
parco_eolico_f|Pale eoliche|2|f|p|2|3-|eolica|Stanno dove il vento non si ferma mai|
pista_casello|Pista del casello|0|f|p|2|3-|casello_c lampione|Ogni macchina si ferma un momento e paga|strada
corona_diga|Corona della diga,muro della diga|1|f|p|2|2-|muro_diga|Da una parte c'è il lago, dall'altra il vuoto|lago_diga
lago_diga|Lago della diga|0|f|p|2|2-|stagno boa|Sotto quest'acqua una volta c'era una valle|corona_diga
gradone_f|Gradoni della cava|1|f|p|2||gradoni roccia_g|Si taglia dall'alto verso il basso, un gradino alla volta|
campata_f|Campata del ponte|0|f|p|2||arcata|È l'unico modo di passare dall'altra parte|
piazzola_eli|Pista degli elicotteri|1|f|p|2|3-|elicottero lampione|Deve restare libera anche quando non si aspetta nessuno|
campo_tennis_f|Campo da tennis|0|f|p|2|2-|rete_t panca|Si gioca da una parte e dall'altra della rete|
buca_golf|Buca del campo da golf,buca|0|f|p|2|2-|erba bandierina alberello|Il prato è rasato, e intorno c'è l'erba alta che si mangia le palline|
tribuna_f|Tribuna|0|f|p|2|2-|gradinate|Si guarda dai lati, seduti|
pista_corsa_f|Pista da corsa,tracciato|0|f|p|2|2-|muretto bandiera|Gira in tondo e torna dove è cominciata|tribuna_f
ombrelloni_f|Ombrelloni,file di ombrelloni|0|f|p|2|2-|ombrellone ombrellone ombrellone|Ogni famiglia ha la sua fila, anno dopo anno|spiaggia_t
tenda_grande|Tenda grande,tenda rotonda|1|f|p|2||yurta cesto|Si smonta in un'ora e si carica sugli animali|fuoco_campo
decollo_f|Prato del decollo|0|f|p|2|2-|mongolf cesto|Si parte all'alba, quando il vento è fermo|
baracche_f|Baracche|3|f|p|2|2-|capanna_l cassonetto taniche|Sono fatte con quello che è avanzato alla città|
galleria_auto|Tunnel della galleria|0|f|p|2|3-|auto lampione|Non si vede l'uscita, solo le luci in fila|
arcate_acq|Arcate dell'acquedotto|0|f|p|2||arcata_a arcata_a|L'acqua ci corre sopra, sempre un po' in discesa|
bancali_bus|Pensiline degli autobus|0|f|p|2|3-|camion panchina tabellone|Ogni corsa ha la sua pensilina|
ingresso_monumentale|Viale d'ingresso,viale|0|f|p|2||cipresso statua cipresso|Serve a far capire dove si sta entrando|`;

  const VARIE = { cattedra: 'scrivania', stuoia_t: 'tappeti', lampada_t: 'braciere', attrezzi_t: 'cesto', antenna_int: 'telefono', capanna_t: 0, pannelli_t: 0 };
  const epoca = t => { if (!t) return [0, 4]; const m = /^(\d?)-(\d?)$/.exec(t); return m ? [m[1] === '' ? 0 : +m[1], m[2] === '' ? 4 : +m[2]] : [+t, +t]; };
  const cose = { capanna_l: { nome: 'Baracca', forma: 'capanna', w: 3.2, h: 2.4, ep: [2, 4] }, capanna_t: { nome: 'Capanna', forma: 'capanna', w: 3.4, h: 2.9, ep: [0, 1] }, pannelli_t: { nome: 'Pannelli solari', forma: 'pannelli', w: 4.6, h: 1.5, ep: [3, 4] } };
  for (const r of COSE.trim().split(/[|\n]/)) { const [id, nome, forma, w, h, ep, dove] = r.trim().split(':'); cose[id] = { nome, forma, w: +w, h: +h, ep: epoca(ep) }; if (dove) cose[id].dove = dove; }
  const stanze = {};
  for (const r of STANZE.trim().split('\n')) { if (r[0] === '#') continue; const [id, nomi, z, piano, t, w, ep, c, perche, vic] = r.split('|'), [serve, sta] = perche.split('§').map(x => x.trim()); stanze[id] = { id, nomi: nomi.split(','), nome: nomi.split(',')[0], z: +z, piano, passa: t === 'p', w: +w, ep: epoca(ep), cose: c.split(' ').filter(Boolean).map(x => VARIE[x] || x), serve, sta: sta || '', vicino: (vic || '').split(' ').filter(Boolean) }; }
  Lab.PostiDati = { cose, stanze, epoca };
})(typeof globalThis !== 'undefined' ? globalThis : this);
