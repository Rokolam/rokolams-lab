// Che cosa serve alla pianta e il catalogo non dice: metri quadri, da che parte sta, quanta luce, mobili a misura. Gli id sono quelli del catalogo di Rokolam's Lab.
// id | metri quadri | lato e rango | luce | mobili | deve parlare con | porta verso fuori
//   lato: c davanti al centro, a servizio, b chi ci sta o ci dorme, d sul fondo.  luce: luce, poca, piccola, 0 = senza finestre
(function (root) {
  'use strict';
  const L = root.Luoghi, N = L.nuovo = L.nuovo || {};
  const T = `
accettazione|18-44|c0|luce|BANCONE:2! sedie*4 schedario
atrio|24-64|c0|luce|sedie*4 statua*2
ingresso|12-34|c0|luce|sedie*2 attaccapanni
portineria|14-36|c0|luce|BANCONE:1.8! sedie*2 schedario
sala_guardie|16-36|c0|luce|rastrelliera! TAVOLI:4! panca*2 armadietto
biglietteria|14-34|c0|luce|BANCONE:2! sedie*2
controlli|14-30|c0|poca|BANCONE:1.8! armadietti
sala_attesa|14-36|c1|luce|sedie*8!3
pronto_soccorso|24-50|c2|luce|lettino*5!2 lavabo! scaffale*2|sala_operatoria|servizio:chi arriva in ambulanza entra di qui, senza passare dall'accettazione
corsia|32-66|b2|luce|letto_osp*12!5 lavabo
sala_infermieri|10-22|b0|luce|scrivania! scaffale*2 lavabo|corsia
sala_operatoria|20-36|b4|0|CENTRO:tavolo_op! lavabo! scaffale*3!
obitorio|14-28|a5|0|celle_frigo*2! CENTRO:tavolo_op lavabo
stanza_paziente|14-26|b2|luce|letto_osp*2! armadietto lavabo
caldaia|9-20|a4|piccola|caldaia! quadro_el
radiologia|16-28|b1|0|raggi! consolle!
terapia_intensiva|20-40|b4|luce|letto_osp*6!3 consolle! lavabo|sala_operatoria
farmacia_int|9-20|a1|piccola|scaffale*5!2 BANCONE:1.8
laboratorio_analisi|14-28|a2|luce|banco*3! frigo scaffale lavello
laboratorio|18-40|a2|luce|banco*5!2 scaffale*2 lavello
laboratorio_scienze|24-48|b2|luce|banco*6!3 scaffale*2 lavello
bagno|9-18|a1|piccola|cabina*4!1 lavabo*3!
reparto_bambini|20-40|b3|luce|lettino*6!3 poltrona scaffale
mensa|34-80|a1|luce|TAVOLI:8*8!2|cucina
cappella|18-44|b1|luce|altare! FILE:panca*10!2
sala_parto|16-28|b4|0|CENTRO:tavolo_op! lavabo! scaffale
isolamento|12-22|b5|luce|letto_osp! lavabo! wc
archivio|10-28|a3|0|schedario*8!3 scaffale*2
direzione|16-32|a2|luce|scrivania! libreria*2 cassaforte poltrona*2
lavanderia|10-24|a3|piccola|lavatrice*4!2 lavatoio! scaffale
ambulatorio|12-22|b1|luce|lettino! scrivania! lavabo! scaffale
ufficio|12-26|a1|luce|scrivania*2! schedario*2 libreria
sala_comune|28-64|c2|luce|divano*2! TAVOLI:6*3!1 libreria*2 bacheca
cella_imbottita|7-11|b3|piccola|branda!
sala_terapie|16-30|a3|0|lettino*2! vasca! scaffale
cucina|16-36|a2|luce|fornelli+fornelli+lavello+piano! piano+piano frigo! scaffale*2|mensa sala_ristorante sala_pranzo|servizio:la roba da cucinare entra di qui e i rifiuti escono di qui
dormitorio|28-64|b3|luce|cuccetta*12!4 armadietti*3
veterinario_box|14-28|a2|poca|gabbia*6!3 lavello
negozio|18-54|c0|luce|BANCONE:2! scaffale*8!2
magazzino|18-60|a3|0|scaffale*6!2 casse*4 pallet*2||portone:la merce entra di qui
camera|11-22|b3|luce|matrimoniale! armadietto!
soggiorno|18-40|c2|luce|divano! poltrona*2 libreria
camera_padronale|18-32|b4|luce|matrimoniale! armadio! scrivania poltrona
cameretta|10-18|b3|luce|letto! scrivania armadietto
sala_pranzo|20-44|c2|luce|TAVOLI:8! credenza*2|cucina
studio|11-24|b1|luce|scrivania! libreria*3 poltrona
cantina|12-34|a4|0|botte*6!2 scaffale*2
soffitta|12-34|b5|piccola|casse*3! cassapanca*2 scaffale
garage|20-36|a4|poca|mezzo! scaffale||portone:il mezzo esce di qui
ripostiglio|5-12|a2|0|scaffale*2!
sala_focolare|24-50|c0|luce|focolare! TAVOLI:6! panca*2
dispensa|6-16|a3|0|scaffale*3! botte*2|cucina
granaio|14-34|a4|0|botte*4! casse*4!
latrina|6-12|a5|piccola|cabina*3!1
salone_ballo|60-130|c1|luce|sedie*8!2 COLONNE:5
biblioteca|28-70|b1|luce|LETTURA*24!3 TAVOLI:6*3!1 libreria*6
camera_ospite|12-20|b2|luce|matrimoniale! armadietto! scrivania
guardaroba|8-20|c2|0|BANCONE:1.8 attaccapanni*4!2
stanza_servitu|10-20|a4|luce|letto*2! cassapanca
passaggio_segreto|5-9|b5|0|casse
appartamento|28-46|b2|luce|fornelli+lavello+piano! TAVOLI:4! letto*2! armadietto
open_space|36-90|b2|luce|FILE:scrivania*18!4 libreria*2
sala_riunioni|18-36|b1|luce|TAVOLI:8! scaffale
sala_server|10-24|a4|0|server*4!2 quadro_el
sala_ristorante|36-100|c2|luce|TAVOLI:4*14!4 credenza
bancone_bar|18-40|c1|luce|BANCONE:3! TAVOLI:2*3 scaffale*2
suite|26-44|b5|luce|matrimoniale! divano! scrivania armadio
piscina_sala|90-260|c2|luce|CENTRO:piscina! panca*4
sala_taverna|36-90|c1|luce|focolare! TAVOLI:6*8!3 botte*3|cucina
stalla|24-60|a5|poca|mangiatoia*4!2 fieno*2||portone:le bestie entrano da dietro
sala_trono|50-120|c2|luce|CENTRO:trono:fondo! COLONNE panca*4
armeria|12-28|a3|0|rastrelliera*5!2 casse*2|sala_guardie
segreta|7-12|b4|piccola|branda! wc
sala_torture|16-30|b5|0|lettino! gabbia braciere
sala_guerra|22-44|b2|luce|TAVOLI:8! libreria*2
caveau|10-24|a5|0|cassaforte*3! scaffale*2
aula|34-60|b1|luce|lavagna! FILE:banchi*16!6 CENTRO:cattedra:fondo! libreria
presidenza|14-26|a1|luce|scrivania! libreria*2 poltrona*2
infermeria_c|12-24|a2|luce|lettino*2! lavabo! scaffale
cella_isolamento|6-10|b5|0|branda! wc
sala_capitolare|28-60|b1|luce|panca*10!4 CENTRO:leggio
presbiterio|24-60|d0|luce|CENTRO:altare!
sagrestia|12-26|d2|luce|armadio*2! TAVOLI:4|presbiterio
cella_monaco|8-13|b3|luce|letto! leggio cassapanca
cripta|20-44|a5|0|CENTRO:sarcofago! sarcofago*2
laboratorio_alchemico|18-36|b3|luce|banco*3! calderone! scaffale*2
sala_pozioni|10-22|a2|0|scaffale*5!2 BANCONE:1.8
campanile|9-16|c4|piccola|
banchina|60-120|a3|luce|panca*6!2
minareto|9-16|c4|piccola|
sala_insegnanti|18-34|a1|luce|TAVOLI:8! armadietti*2 libreria
spogliatoio|12-28|a2|piccola|armadietti*5!2 panca*2 doccia*3
aula_magna|70-140|c2|luce|FILE:poltrone*40!4 leggio
osservatorio|18-36|b5|luce|CENTRO:telescopio! scrivania
deposito_libri|16-44|a4|0|scaffale*4! ISOLE:libreria*6!1
sala_esposizione|40-100|b1|poca|teca*10!3 CENTRO:statua
sala_fossili|40-90|b2|poca|CENTRO:statua! teca*8!2
deposito_opere|16-40|a4|0|casse*6!2 scaffale*3
sala_controllo|12-28|a2|poca|consolle*3!1 schermi! armadietti
sala_evocazione|20-40|b5|0|CENTRO:cerchio! leggio braciere*2
sala_portale|20-40|b5|0|CENTRO:cerchio!
palcoscenico|44-110|d0|0|leggio
camerino|9-18|d3|piccola|scrivania! armadio! |palcoscenico
sartoria_teatro|14-28|d4|luce|telaio! armadio*2 banco
cabina_proiezione|8-14|c3|0|consolle! scaffale
regia|10-22|a2|0|consolle*2! schermi
sala_casino|60-140|c1|0|TAVOLI:6*10!3
pizzeria_forno|14-26|a1|luce|forno! banco! casse|sala_ristorante
cella_frigo|7-18|a4|0|scaffale*3! casse|cucina
sala_rituali|18-40|b5|0|CENTRO:cerchio! altare
studio_tv|40-80|b2|0|consolle! BANCONE:3|regia
sala_vasche|36-90|b1|0|vasca_grande*6!2
camera_pompe|12-26|a4|0|caldaia*2! quadro_el
tepidario|40-90|b1|luce|panca*6!2
calidario|36-80|b2|poca|CENTRO:piscina! panca*2|forni_terme
frigidario|36-84|b3|luce|CENTRO:piscina! panca*2
forni_terme|14-28|b4|0|forno*2! catasta*2
panificio_lab|18-40|a1|luce|forno*2! banco*3! casse*2|negozio
carico|18-44|a4|poca|pallet*5!2 scaffale|magazzino|portone:i carri e i camion scaricano di qui
sportelli|28-70|c1|luce|BANCONE:5! sedie*5!2
cella_x|8-18|a5|0|armadietti*4!2|caveau
sala_consiglio|34-80|b2|luce|TAVOLI:8*2! panca*4
cella|7-12|b4|piccola|branda! wc
aula_tribunale|50-110|c1|luce|CENTRO:bancone_alto:fondo! FILE:panca*12!3
redazione|34-80|b2|luce|FILE:scrivania*14!4 libreria*2
sala_stampa|24-56|a3|poca|ISOLE:macchina*3!1 casse*3
sala_radio|10-22|a2|luce|radio! consolle scrivania
sala_interrogatori|9-16|b2|0|TAVOLI:2!
poligono|40-80|a5|0|banco*3!
parlatorio|14-30|c2|luce|TAVOLI:2*5!2
altoforno|40-90|a3|poca|forno*3!2 casse*2
officina_int|34-80|a2|poca|mezzo! banco*3! scaffale*2||portone:i mezzi entrano di qui
quadri_elettrici|8-18|a4|0|quadro_el*4!2 generatore
camera_stagna|7-16|a1|0|doccia*2! tute!
sala_turbine|60-140|c2|poca|ISOLE:macchina*4!2
sala_reattore|40-90|b5|0|CENTRO:reattore! consolle!
rifugio|14-34|a3|0|branda*4!2 scaffale taniche!
celle_campioni|18-40|b3|0|teca*4! gabbia*3 frigo
generatore_c|10-22|a5|0|generatore! taniche quadro_el||servizio:la nafta non passa dentro
deposito_sale|18-50|a3|0|casse*8!3
essiccatoio|16-40|a3|poca|stufa! scaffale*8!3
imbottigliamento|24-54|a2|poca|ISOLE:macchina*3!1 casse*3
fucina|28-56|c1|luce|forno! INCUDINE*1! banco*2|
caseificio_lab|14-30|a2|luce|calderone! banco! scaffale*2
fienile|20-60|a5|0|fieno*8!3
rimessa|24-50|a5|poca|carro! banco||portone:carri e attrezzi escono di qui
porcile|14-30|a5|poca|mangiatoia*3! fieno||servizio:i maiali escono di qui, senza passare fra le altre bestie
pollaio|10-22|a5|poca|scaffale*3!||servizio:le galline escono la mattina e tornano la sera
ossario|10-24|a5|0|scaffale*4!
abluzioni|14-34|c0|luce|lavatoio*4!2 panca*2
vestibolo_tempio|18-44|c0|luce|braciere*2! statua*2
santuario_int|16-40|d0|0|CENTRO:altare! braciere
sala_offerte|14-32|a2|0|TAVOLI:4! botte*3 casse*2
atrio_romano|24-50|c1|luce|CENTRO:vasca_acqua!
triclinio|18-36|b1|luce|TAVOLI:6! credenza|cucina
gabbie_belve|18-40|a4|0|gabbia*5!2
sala_gladiatori|24-50|a2|poca|panca*4!2 rastrelliera*2!
comando|18-40|b2|luce|scrivania! TAVOLI:6! radio libreria
polveriera|10-24|a5|0|botte*5!2 casse*3
latrina_m|7-16|a4|piccola|cabina*4!2
deposito_b|10-26|a2|0|armadietti*4!2 BANCONE:1.8
torre_controllo|14-30|b5|luce|consolle*3! schermi
nastro_bagagli|34-80|a2|poca|nastro_lungo!
modulo_abitativo|18-36|b2|poca|cuccetta*3! armadietti!
idroponica|24-60|a2|poca|coltura*8!4
supporto_vitale|12-28|a3|0|filtro*2! serbatoio!
sala_imbarchi|60-160|b1|luce|sedie*16!6
serra_int|30-80|b1|luce|coltura*10!4
navata|120-300|c0|luce|FILE:panca_chiesa*40!6
sala_preghiera|100-260|c0|luce|COLONNE leggio
platea|120-300|c0|0|FILE:poltrone*120!8
sala_cinema|100-240|c0|0|FILE:poltrone*100!8 schermo!
pista_ballo|80-180|c0|0|BANCONE:4 TAVOLI:2*8
palestra_int|100-240|c0|luce|attrezzo*10!4 panca*4
corsie|140-360|c0|poca|ISOLE:scaffalone*20!6 frigo*4
casse_uscita|18-40|c1|luce|BANCONE:4!
magazzino_g|160-420|c0|0|ISOLE:scaffalone*24!6 pallet*6
reparto_macchine|140-380|c0|poca|ISOLE:macchina*20!6 COLONNE
falegnameria|90-200|c0|luce|ISOLE:macchina*4!2 banco*6!2 catasta*3
filanda|90-220|c0|luce|ISOLE:telaio*12!4 scaffale*3
sala_tini|90-220|c0|poca|ISOLE:tino*12!4 botte*6
macello_sala|80-180|c0|poca|ISOLE:banco*8!2 lavello*3
vasche_sale|100-240|c0|poca|ISOLE:vasca_grande*8!3
autorimessa_mezzi|130-220|c0|poca|PORTONI:autopompa*5!2 scaffale*4
arena_sala|240-600|c0|luce|
sala_sacra|90-240|c0|0|CENTRO:statua:fondo! COLONNE:3 braciere*4!2 panca*4
portico|40-90|c0|luce|BANCONE:2 panca*4
sala_mappe|18-32|b1|luce|TAVOLI:6! libreria*2
deposito_attrezzi|10-20|a3|0|scaffale*3! casse
banco_orafo|12-26|a1|luce|banco*2! scrivania cassaforte
sala_libri|40-100|b1|luce|libreria*8!3 ISOLE:libreria*6!1 TAVOLI:2*2
sala_videogiochi|50-130|c1|0|ISOLE:macchina*6!2 TAVOLI:4*2
pista_ghiaccio|180-360|c0|luce|CENTRO:ghiaccio! panca*6
noleggio_scarpe|18-40|c1|luce|BANCONE:3! scaffale*4!2 panca*2
piste_bowling|120-260|c2|0|TAVOLI:4*4!1 panca*4
noleggio_pattini|18-40|c1|luce|BANCONE:3! scaffale*4!2 panca*2
studio_radio|16-34|b2|0|consolle! scrivania
sala_colonne|80-200|c0|0|COLONNE:3 braciere*2
sala_preghiera_s|90-220|c0|luce|FILE:panca_chiesa*24!4
lavaggio_int|60-120|c0|poca|mezzo! serbatoio||portone:le macchine entrano di qui
vasche_acqua|80-180|c1|poca|ISOLE:vasca_acqua*8!3
forno_grande|50-110|a2|poca|forno*3!2 quadro_el
sala_lavatrici|34-80|c0|luce|lavatrice*10!4 panca*3
sala_tatuaggi|12-22|b1|luce|lettino! scrivania scaffale
sala_enigmi|16-34|b1|0|cassaforte! tavolo scaffale
frantoio_sala|50-110|c0|poca|CENTRO:macina! banco*2 botte*6!2`;
  const P = N.PIANTE = {}; for (const riga of T.trim().split('\n')) { const [id, mq, lato, luce, arredi, accanto, fuori] = riga.split('|'), f = fuori && fuori.split(':'); P[id] = { mq: mq.split('-').map(Number), lato: lato[0], rango: +lato.slice(1), fin: luce === '0' ? 0 : luce, arredi: arredi.trim(), accanto: accanto ? accanto.trim().split(' ').filter(Boolean) : [], fuori: f && f[0], perche_fuori: f && f[1] }; }
  // com'è fatta la pianta. Un tipo può averne più di una: decide il seme. «sala» dice quale stanza è quella grande, in mezzo
  const S = { chiesa: 'navata', chiesetta: 'navata', moschea: 'sala_preghiera', tempio: 'sala_sacra', teatro: 'platea', cinema: 'sala_cinema', discoteca: 'pista_ballo', pista_ghiaccio_t: 'pista_ghiaccio', tempio_egizio: 'sala_colonne', sinagoga_t: 'sala_preghiera_s', autolavaggio_t: 'lavaggio_int', lavanderia_t: 'sala_lavatrici', palestra: 'palestra_int', piscina_t: 'piscina_sala', supermercato: 'corsie', magazzino_t: 'magazzino_g', fabbrica: 'reparto_macchine', officina: 'officina_int', segheria: 'falegnameria', sartoria: 'filanda', birrificio: 'sala_tini', macello: 'macello_sala', salina_t: 'vasche_sale', pompieri: 'autorimessa_mezzi', biblioteca_t: 'biblioteca', museo: 'sala_esposizione', casino: 'sala_casino', ristorante: 'sala_ristorante', anfiteatro: 'arena_sala', stadio: 'arena_sala', centrale: 'sala_turbine', fucina_t: 'fucina', aeroporto: 'sala_imbarchi', frantoio: 'frantoio_sala', serra: 'serra_int', banca: 'sportelli', stalla_t: 'stalla', bar: 'bancone_bar' };
  Object.assign(S, { opificio_m: 'filanda', sala_armi: 'arena_sala' });
  const C = 'ospedale_m monastero universita orfanotrofio manicomio forte base_militare reggia castello domus accademia_magia prigione mercato_m terme'.split(' '), solo = 'monastero domus mercato_m'.split(' ');
  // ogni epoca costruisce a modo suo. A Roma si gira attorno a un cortile; nel Medioevo c'e' la corte, o la sala comune con le stanze attorno; alla frontiera la
  // sala grande appena entrati; di la' dal cielo si gira attorno al giardino sotto la cupola; nel futuro attorno a un atrio; oggi quasi sempre un corridoio
  const saleDi = { medievale: { ospedale_m: 'corsia', locanda: 'sala_taverna', palazzo_m: 'sala_consiglio' }, roma: { palazzo_m: 'sala_consiglio' }, frontiera: { locanda: 'sala_taverna' } }; saleDi.fantasy = saleDi.medievale;
  const corti = { roma: 'palazzo_m ospedale_m condominio locanda hotel villa clinica ospizio orfanotrofio manicomio scrivani uffici scuola casa_stregata fattoria prigione forte castello reggia', medievale: 'condominio hotel villa clinica ospizio orfanotrofio manicomio scrivani scuola fattoria universita accademia_magia castello', gotico: 'hotel ospizio orfanotrofio manicomio scuola universita prigione', frontiera: 'fattoria forte', moderno: 'condominio scuola', futuro: 'condominio hotel uffici scuola clinica ospedale centro_commerciale municipio laboratorio_t', spazio: 'condominio hotel ospedale clinica scuola uffici laboratorio_t municipio ospizio base_militare universita' }; corti.fantasy = corti.medievale;
  const quanto = { roma: 5, medievale: 2, fantasy: 2, gotico: 1, frontiera: 2, moderno: 0.34, futuro: 1, spazio: 1.5 };   // quante corti per ogni corridoio
  for (const k in corti) corti[k] = new Set(corti[k].split(' '));
  N.SALA = (t, m) => S[t] || (saleDi[m] || {})[t];
  N.SCHEMI = (t, m) => { if (S[t]) return ['sala']; if (solo.includes(t)) return ['chiostro']; const base = C.includes(t) ? ['chiostro', 'spina'] : ['spina'], sala = (saleDi[m] || {})[t], co = corti[m] && corti[m].has(t); if (!sala && !co) return base; const v = sala ? ['sala', 'sala', 'sala'] : [], q = quanto[m] || 1; if (co) { const a = Math.max(1, Math.round(q)), b = Math.max(1, Math.round(1 / q)); for (let i = 0; i < a; i++) v.push('chiostro'); for (let i = 0; i < b; i++) v.push('spina'); } else v.push(...base); return v; };
  // dove comincia la parte chiusa a chi viene da fuori
  N.CANCELLI = { aeroporto: { sala: 'di qui si esce soltanto: chi parte passa dai controlli' }, prigione: { b: 'oltre il cancello ci sono le celle: si apre una porta per volta' }, manicomio: { b: 'la porta si chiude dalla parte di chi sorveglia' }, polizia: { b: 'le celle stanno oltre una porta chiusa a chiave' }, laboratorio_t: { b: 'oltre questa porta entra solo chi è stato autorizzato' }, tribunale: {}, ospedale: { b: 'qui si entra solo per curare o per farsi curare' } };
  // il nome giusto in ogni mondo, quando quello del catalogo stona
  N.NOMI_LUOGO = { locanda: { frontiera: 'Saloon' }, ospedale: { a: 'Ospizio dei malati', gotico: 'Ospedale', frontiera: 'Infermeria', s: 'Infermeria della colonia' }, polizia: { a: 'Corpo di guardia', gotico: 'Gendarmeria', frontiera: 'Ufficio dello sceriffo', s: 'Sicurezza' }, hotel: { a: 'Locanda grande', gotico: 'Albergo', frontiera: 'Albergo', s: 'Alloggi per chi passa' }, prigione: { a: 'Prigione' }, supermercato: { a: 'Mercato coperto', s: 'Spaccio' }, fabbrica: { a: 'Opificio', gotico: 'Fabbrica' }, palestra: { a: 'Sala d\'armi', roma: 'Palestra' }, uffici: { a: 'Casa degli scrivani' }, clinica: { a: 'Casa del cerusico', roma: 'Casa del medico', gotico: 'Studio del medico', frontiera: 'Studio del medico', s: 'Clinica della colonia' }, negozio_t: { a: 'Bottega', frontiera: 'Emporio' }, municipio: { a: 'Palazzo del consiglio', gotico: 'Municipio', frontiera: 'Municipio', s: 'Consiglio della colonia' }, scuola: { a: 'Scuola', s: 'Scuola della colonia' }, stazione_treni: { a: null, frontiera: 'Stazione ferroviaria' }, aeroporto: { a: null, s: null }, cinema: { a: null }, centrale: { a: null }, pompieri: { a: null, s: 'Squadra antincendio' }, stazione_servizio: { a: null, s: 'Stazione di rifornimento' }, laboratorio_t: { a: 'Laboratorio segreto' }, grattacielo: { a: null }, discoteca: { a: null }, redazione_t: { a: null, frontiera: 'Redazione del giornale' }, base_lunare: { m: null, a: null }, domus: { m: null, a: null, s: null, roma: 'Domus' }, veterinario: { a: null }, piscina_t: { a: 'Bagni', s: null }, acquario_t: { a: null }, casino: { a: 'Casa da gioco' }, universita: { a: 'Studio generale', gotico: 'Università' }, ospizio: { a: 'Ospizio per i vecchi', s: 'Casa degli anziani' }, farmacia: { a: 'Spezieria', gotico: 'Farmacia', frontiera: 'Farmacia', s: 'Farmacia della colonia' }, condominio: { gotico: 'Palazzo d\'affitto', roma: 'Insula', s: 'Alloggi della colonia' }, rifugio_monte: { a: 'Rifugio dei viandanti' }, reggia: { roma: 'Palazzo dell\'imperatore' }, monastero: { frontiera: 'Missione' }, biblioteca_t: { s: 'Archivio della colonia' }, ristorante: { a: 'Taverna', gotico: 'Ristorante', frontiera: 'Ristorante', s: 'Refettorio comune' }, bar: { a: 'Osteria', roma: 'Termopolio', frontiera: 'Saloon' }, anfiteatro: { fantasy: 'Arena', s: null }, panificio: { a: 'Forno' }, banca: { a: 'Banco dei cambiavalute', gotico: 'Banca', frontiera: 'Banca' }, magazzino_t: { a: 'Granaio', gotico: 'Magazzino', frontiera: 'Magazzino', s: 'Deposito' }, officina: { a: 'Bottega del carradore', s: 'Officina dei mezzi' }, birrificio: { a: 'Birreria' }, orfanotrofio: { s: 'Casa dei bambini' }, chiesetta: { s: 'Cappella della colonia' }, terme: { a: 'Terme', s: null } };
  // Luoghi che in quel mondo non hanno senso: la pagina non li propone. Chi li chiede lo stesso, per nome, li ottiene.
  N.NON_QUI = Object.fromEntries(Object.entries({
    medievale: 'manicomio condominio condominio_p uffici_p museo accademia_magia stadio anfiteatro centro_commerciale cantiere serra base_militare tempio casa_stregata casa_strega',
    fantasy: 'manicomio condominio condominio_p uffici_p stadio centro_commerciale cantiere serra base_militare',
    gotico: 'condominio_p uffici_p stadio anfiteatro centro_commerciale cantiere base_militare tempio moschea supermercato palestra',
    roma: 'banca manicomio ospizio condominio condominio_p uffici_p rifugio_monte castello orfanotrofio monastero museo accademia_magia casa_stregata casa_strega stadio centro_commerciale cantiere birrificio segheria serra chiesa chiesetta moschea base_militare universita cura_t',
    frontiera: 'condominio condominio_p uffici_p castello reggia museo accademia_magia stadio terme anfiteatro centro_commerciale cantiere frantoio serra moschea tempio base_militare universita palestra supermercato uffici casa_strega cura_t',
    moderno: 'cura_t condominio_p uffici_p casa_strega', futuro: 'cura_t condominio_p uffici_p casa_strega fucina_t frantoio locanda stalla_t reggia castello casa_stregata',
    spazio: 'manicomio veterinario villa condominio_p grattacielo locanda rifugio_monte castello reggia monastero universita museo accademia_magia teatro discoteca casino casa_stregata casa_strega stadio acquario_t panificio banca tribunale redazione_t cantiere macello salina_t birrificio segheria sartoria fucina_t frantoio fattoria stalla_t chiesa moschea tempio forte stazione_treni uffici_p cura_t'
  }).map(([m, v]) => [m, new Set((v + ' rovine' + (/moderno|futuro/.test(m) ? '' : ' gioielleria_t libreria_t tipografia_t sala_giochi_t bowling_t pista_ghiaccio_t radio_t autolavaggio_t lavanderia_t centro_estetico escape_t crematorio_t inceneritore_t depuratore_t centrale_idro centro_acc osservatorio_t cantina_vini') + ' tempio_egizio palafitta casa_albero igloo_p spogliatoi_p cantiere_np rifugio_gal casello_p bus_p discarica_p cava_p eli_p cabina_e baracca_b funivia_p stanza_sola').split(' '))]));
  // Pezzi di un posto piu' grande, o case sospese: non si propongono mai da soli e qui non hanno una pianta. L'app li disegna con le sue caselle.
  N.SENZA_PIANTA = new Set('palafitta casa_albero igloo_p spogliatoi_p cantiere_np rifugio_gal casello_p discarica_p cava_p cabina_e baracca_b funivia_p'.split(' '));
  if (typeof module !== 'undefined') module.exports = N;
})(typeof globalThis !== 'undefined' ? globalThis : this);
