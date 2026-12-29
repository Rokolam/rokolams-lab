// Rokolam's Lab: «Scrivi il posto», il disegno. Da una mappa a un SVG: di lato (dentro, dietro, facciata) e dall'alto. Misure in metri, come nella mappa: una cella e' 6 x 3,6.
(function (root) {
  'use strict';
  const Lab = root.Lab, P = Lab.Posti, { cose, stanze: S } = Lab.PostiDati, L = 6, A = 3.6, prng = Lab.Dungeon.prng;
  // Una forma e' una riga: pezzi separati da spazi, ognuno colore + tipo + numeri in centesimi della cosa. r x,y,largo,alto | e cx,cy,rx,ry | c cx,cy,raggio (sull'altezza) | p punti | l spessore(cm),punti. *n,dx ripete.
  const COL = { w: '#8a6242', W: '#5b3f2b', m: '#8d979b', M: '#535d62', s: '#9b9484', S: '#6b665b', c: '#7d8f86', C: '#4f5f5a', b: '#d9d3c1', g: '#6f8f4e', G: '#456238', a: '#4f8394', f: '#e39a45', k: '#23221f', l: '#a9c3c4', r: '#a34f43', y: '#c5a35b', o: '#75593d', v: '#7a6a94' };
  const FORME = {}; `
capanna=sr6,50,88,50 yp0,54,50,0,100,54 kr42,64,17,36 Sl4,8,70,92,70
pannelli=Ml6,20,100,20,60 Ml6,80,100,80,60 ap2,70,18,10,98,10,82,70 bl3,34,70,46,10 bl3,58,70,70,10
letto=Wr0,20,5,80 Wr95,50,5,50 wr0,66,100,14 br5,46,90,22 cr30,44,65,24 br7,36,20,14
castello=Wr0,0,5,100 Wr95,0,5,100 wr0,24,100,6 br5,14,90,11 cr28,13,67,12 wr0,74,100,6 br5,62,90,12 cr28,61,67,13
culla=wr6,34,88,40 Wl5,0,96,16,100,84,100,100,96 br12,24,76,12 Wr20,72,6,26 Wr74,72,6,26
tappeto=rr0,40,100,60 yr6,60,88,16
barella=mr4,38,92,8 br6,22,88,18 br6,12,18,12 Ml4,16,46,30,88 Ml4,84,46,70,88 kc16,92,8 kc84,92,8
tavolo=wr0,0,100,12 Wr6,12,7,88 Wr87,12,7,88
scrivania=wr0,0,100,10 Wr2,10,34,90 wr6,20,26,20 wr6,48,26,20 Wr90,10,7,90
sedia=wr0,0,14,100 wr0,50,100,9 Wr84,58,14,42
sedie=cr0,0,28,60*3,35 Ml4,2,96,98,96 Mr4,60,4,40*3,35 Mr20,60,4,40*3,35
panca=wr0,20,100,22 Wr8,42,8,58 Wr84,42,8,58
sgabello=wr0,0,100,18 Wr14,18,14,82 Wr72,18,14,82
poltrona=cr10,0,80,60 Cr0,38,20,50 Cr80,38,20,50 cr16,54,68,22 Wr8,88,8,12 Wr84,88,8,12
divano=cr6,0,88,60 Cr0,34,10,54 Cr90,34,10,54 cr10,52,39,24 cr51,52,39,24 Wr6,88,6,12 Wr88,88,6,12
trono=yp10,0,50,-8,90,0,90,56,10,56 rr20,10,60,46 yr0,54,100,10 Wr6,64,12,36 Wr82,64,12,36 rr16,50,68,8
scaffale=Wr0,0,6,100 Wr94,0,6,100 wr0,22,100,4 wr0,48,100,4 wr0,74,100,4 yr12,8,18,14 cr36,10,22,12 rr66,6,16,16 br14,34,28,14 cr56,36,26,12 yr20,58,24,16 br54,60,30,14 wr0,96,100,4
libreria=Wr0,0,100,100 kr5,4,90,20 kr5,28,90,20 kr5,52,90,20 kr5,76,90,20 rr8,8,8,16*4,24 cr18,10,7,14*4,24 yr27,6,5,18*3,24 br10,32,8,16*4,23 rr20,34,7,14*3,24 cr8,56,9,16*4,24 yr19,58,6,14*4,24 br9,80,8,16*4,24
armadio=wr0,0,100,96 Wr48,3,3,90 Wl3,6,8,42,8,42,88,6,88,6,8 Wl3,57,8,94,8,94,88,57,88,57,8 yc44,50,2 yc56,50,2 Wr4,96,8,4 Wr88,96,8,4
armadietti=mr0,0,24,98*4,25.3 Mr5,10,14,2*4,25.3 Mr5,16,14,2*4,25.3 Mr18,48,3,10*4,25.3
cassettiera=wr0,0,100,96 Wl3,6,8,94,8,94,32,6,32,6,8 Wl3,6,38,94,38,94,62,6,62,6,38 Wl3,6,68,94,68,94,92,6,92,6,68 yc50,20,4 yc50,50,4 yc50,80,4
cassa=wr0,0,100,100 Wl5,4,4,96,4,96,96,4,96,4,4,96,96
casse=wr0,46,52,54 Wl4,2,48,50,48,50,98,2,98,2,48,50,98 wr54,46,46,54 Wl4,56,48,98,48,98,98,56,98,56,48,98,98 wr22,0,48,46 Wl4,24,2,68,2,68,44,24,44,24,2,68,44
baule=wr0,40,100,60 wp0,40,8,6,92,6,100,40 Wl4,0,42,100,42 yr42,34,16,24
credenza=wr0,46,100,54 Wr6,4,88,42 br12,10,16,10*4,20 br12,28,16,10*4,20 wr0,0,100,6 Wl3,50,48,50,98 yc44,72,3 yc56,72,3
cassaforte=Mr0,0,100,94 mr8,7,84,80 Mc62,46,18 mc62,46,10 Mr22,36,6,22 kr6,94,12,6 kr82,94,12,6
quadro=yr0,0,100,100 ar8,12,84,76 gp8,88,34,48,58,72,78,40,92,88
specchio=yr0,0,100,100 lr9,6,82,88 bl3,20,60,60,16
orologio=We50,50,50,50 be50,50,40,40 kl3,50,50,50,20 kl3,50,50,70,56
arazzo=Wr0,0,100,4 rr6,4,88,88 yp50,24,72,48,50,72,28,48 yl3,6,92,20,100,34,92,50,100,66,92,80,100,94,92
croce=yr40,0,20,100 yr10,24,80,14
armi=Wr0,30,100,6 Wr0,76,100,6 Wr0,20,4,80 Wr96,20,4,80 ml5,18,96,18,4 ml5,40,96,40,8 ml5,62,96,62,2 wl5,82,96,82,20 mp76,24,88,24,82,6 mp34,14,46,14,40,0
scudi=rp0,10,40,10,40,60,20,96,0,60 yp60,10,100,10,100,60,80,96,60,60 yr17,10,6,80 rr60,36,40,8
barile=wp10,0,90,0,100,50,90,100,10,100,0,50 Ml4,6,20,94,20 Ml4,6,80,94,80 Wl2,36,2,36,98 Wl2,64,2,64,98
botte=we50,46,49,46 Wl4,50,2,50,90 Ml5,22,14,22,78 Ml5,78,14,78,78 We50,46,10,10 Wr6,86,88,14
vaso=op30,0,70,0,64,12,94,46,72,96,28,96,6,46,36,12 yl4,12,40,88,40
sacchi=be24,76,24,26 be74,76,26,26 ye50,34,26,32 Wl3,44,6,56,6
cesti=yp4,30,96,30,86,100,14,100 Wl4,6,46,92,46 Wl4,10,68,88,68 Wl4,20,30,30,2,70,2,80,30
serbatoio=me50,12,50,12 mr0,12,100,72 Mr0,40,100,4 Mr10,84,10,16 Mr80,84,10,16 Mr44,20,14,12
bombole=me24,16,20,10 mr4,16,40,84 re76,20,20,10 rr56,20,40,80 kr18,0,12,8 kr70,4,12,8
lavabo=br0,14,100,22 bp20,36,80,36,62,100,38,100 Ml5,50,14,50,0,66,0
catino=bp0,20,100,20,82,64,18,64 Wr14,64,8,36 Wr78,64,8,36
lavello=mr0,16,100,12 br4,28,92,72 Ml4,60,16,60,0,46,0 Ml2,50,30,50,98
vasca=bp0,20,100,20,90,90,10,90 br0,10,100,14 Mr14,90,8,10 Mr78,90,8,10 Ml4,88,10,88,0,76,0
doccia=Ml4,90,100,90,2,60,2 mr48,2,24,4 lr4,8,4,90 br0,96,100,4 al1,54,10,50,92 al1,62,10,64,92
water=bp0,48,86,48,70,82,24,82 br24,82,40,18 br78,4,22,56
latrina=wr0,20,100,80 kr30,16,40,10 Wr0,12,100,12
acqua=ar0,20,100,80 ll4,6,34,26,34 ll4,46,46,70,46 ll4,78,30,94,30
fontana=sp0,62,100,62,90,100,10,100 sr0,54,100,10 ar6,56,88,4 sr44,14,12,42 sp26,18,74,18,62,28,38,28 al4,30,20,18,54 al4,70,20,82,54
pozzo=sr6,58,88,42 Sl3,6,78,94,78 Sr2,54,96,6 Wr12,14,6,42 Wr82,14,6,42 wp0,16,50,-4,100,16 yl3,50,16,50,46 Wr42,44,16,10
fornelli=br0,8,100,92 kr0,2,100,8 kr10,40,80,42 mr10,22,8,8*4,24 fr18,50,64,4
frigo=br0,0,100,97 Ml3,0,34,100,34 Mr84,12,5,16 Mr84,42,5,24 kr6,97,88,3
forno=rp0,30,20,4,80,4,100,30,100,100,0,100 Sr40,-20,20,26 kp28,74,28,52,50,40,72,52,72,74 fp34,74,42,56,50,66,58,54,66,74 Sr0,74,100,5
focolare=se50,80,50,20 Wl9,20,78,80,64 Wl9,20,64,80,78 fp26,70,40,20,50,46,60,0,76,70 yp40,70,50,36,62,70
camino=Sr0,16,100,84 sr-4,10,108,10 kr20,40,60,60 Wl8,28,94,72,88 fp30,94,42,62,50,76,60,54,70,94 sr20,0,60,12
stufa=Mr10,34,80,58 mr6,30,88,6 kr26,48,48,24 fr32,56,36,14 Ml9,50,30,50,-80 kr14,92,10,8 kr76,92,10,8
paiolo=Ml4,8,100,50,0,92,100 Mp18,46,82,46,72,80,28,80 fp30,100,42,82,52,92,62,80,72,100
pentole=Mr0,0,100,8 Ml3,16,8,16,36*3,34 mp4,36,28,36,26,76,6,76 rp38,36,62,36,58,90,42,90 mp72,36,96,36,94,70,74,70
ganci=Mr0,0,100,6 ml4,16,6,16,60,24,72,10,76*3,34
mensola=wr0,80,100,14 br8,40,14,40 rr30,28,12,52 yr50,46,18,34 cr78,34,12,46
bancone=wr0,0,100,12 Wr3,12,94,88 wr8,24,24,60*3,30
vetrina=lr2,4,96,60 Mr0,0,100,5 Mr0,62,100,38 ml3,2,32,98,32 rr10,20,12,12*4,22 yr12,46,14,14*4,21
registratore=Wr0,40,100,60 mr14,14,72,28 lr30,0,40,14
macina=se50,70,50,30 Se50,56,42,22 Wl6,50,50,78,20
macine=Wr0,70,100,30 sr12,48,76,20 Sr12,28,76,18 Wr46,0,8,30 Wl6,50,8,96,8
monitor=kr0,0,100,42 lr8,5,84,30 Mr42,42,16,40 Mr14,82,72,6 al3,12,22,34,22,44,10,56,30,64,20,88,20
schermi=kr0,0,48,46 kr52,0,48,46 kr0,52,48,46 kr52,52,48,46 ar4,6,40,34 gr56,6,40,34 lr4,58,40,34 ar56,58,40,34
console=Mp0,40,14,8,86,8,100,40 mr0,40,100,14 Mr6,54,88,46 lr22,14,24,18 ar54,14,24,18 rc14,46,3 gc22,46,3 yc30,46,3
server=kr0,0,31,100*3,34.5 Mr3,6,25,5*3,34.5 Mr3,16,25,5*3,34.5 Mr3,40,25,5*3,34.5 gc8,30,2*3,34.5 ac16,30,2*3,34.5 Mr3,60,25,5*3,34.5 fc10,80,2*3,34.5
radio=wr0,30,100,70 lr10,38,50,18 kc78,46,8 kr12,64,76,24 Ml3,80,30,96,0
telefono=Mr40,40,20,60 kr0,0,100,44 mr20,20,50,18 kl8,8,6,8,36
quadroel=mr0,0,100,100 Ml3,6,4,94,4,94,96,6,96,6,4 kr18,14,64,24 yp50,46,70,70,30,70 rr22,78,14,10 gr62,78,14,10
motore=Mr0,86,100,14 mr8,34,56,52 mr64,20,28,66 kr16,14,40,20 Mc26,60,18 mc26,60,8 Ml4,64,28,56,4
caldaia=Me50,14,48,14 Mr2,14,96,78 mr10,26,80,4 mr10,66,80,4 kr30,38,40,22 fr36,44,28,12 bc72,20,6 Ml8,30,4,30,-60 kr8,92,12,8 kr80,92,12,8
tubi=Ml12,8,0,8,100 ml9,34,0,34,56,70,56,70,100 Ml9,90,0,90,100 rc34,30,6 ml4,8,20,90,20
ventola=Me50,50,50,50 ke50,50,42,42 mp50,50,34,12,58,12 mp50,50,90,40,86,62 mp50,50,58,90,36,86 mp50,50,10,60,12,38 mc50,50,8
reattore=Mr0,90,100,10 mr14,8,72,82 lr28,16,44,66 ar36,20,28,58 Mr8,30,84,5 Mr8,62,84,5 Mr24,0,52,9
macchina=Mr0,30,70,70 mr70,46,30,54 lr10,40,30,20 yr50,40,12,12 rc56,72,5 Mr20,10,14,20 kr74,56,20,18
nastro=kr0,26,100,16 Mr6,42,4,58 Mr90,42,4,58 mc4,34,9 mc96,34,9 wr16,0,14,26 wr48,4,12,22 wr76,0,14,26
pressa=Mr0,88,100,12 Mr4,0,12,90 Mr84,0,12,90 mr0,0,100,16 mr42,16,16,30 mr22,46,56,10 yr18,82,64,6
braccio=Mr10,90,60,10 yl22,40,90,30,50 yl18,30,50,72,20 yl12,72,20,94,44 Mc30,50,6 Mc72,20,5 kl6,94,44,86,54 kl6,94,44,100,54
capsula=Me50,50,50,50 le50,46,38,40 be50,28,14,8 cr36,36,28,34 Mr10,92,80,8
lavatrici=br0,0,48,100 br52,0,48,100 Me24,56,16,26 le24,56,11,18 Me76,56,16,26 le76,56,11,18 Mr4,8,24,8*2,52
tornelli=mr0,14,14,86*3,43 Mr0,8,16,8*3,42 rl5,14,46,36,46 rl5,57,46,79,46
varco=mr0,0,12,100 mr88,0,12,100 Mr0,0,100,10 gr40,2,20,5
flebo=ml4,50,100,50,4,20,4 Ml4,10,100,90,100 lr4,8,34,20 ll2,20,28,30,70
lampadaop=Mr46,0,6,50 me50,70,48,28 le50,80,40,14
tenda=Ml4,0,2,100,2 cp4,2,24,2,30,98,2,98 Cp24,2,44,2,48,98,30,98 cp44,2,66,2,70,98,48,98 Cp66,2,96,2,98,98,70,98
paravento=br0,0,31,94*3,34 Wl4,1,1,30,1,30,99*3,34 Wl4,1,1,1,99
celle=mr0,0,100,100 Ml4,2,2,48,2,48,32,2,32,2,2*2,50 Ml4,2,35,48,35,48,65,2,65,2,35*2,50 Ml4,2,68,48,68,48,98,2,98,2,68*2,50 kr20,24,12,4*2,50 kr20,57,12,4*2,50 kr20,90,12,4*2,50
altare=sr0,12,100,16 Sr8,28,84,72 br30,8,40,60 yr48,-34,4,40 yr42,-24,16,6 yr12,-14,4,26 yr84,-14,4,26 fc14,-18,4 fc86,-18,4
bancolab=br0,40,100,10 mr4,50,92,50 lp10,40,16,20,16,10,22,10,22,20,28,40 gr12,30,14,8 lr40,12,5,28 ar50,20,5,20 Mr70,6,18,34 kr74,10,10,10
alambicchi=wr0,60,100,10 Wr6,70,6,30 Wr88,70,6,30 gc20,46,14 ll3,20,30,20,16,44,22 ac52,46,12 ll3,52,34,60,14,80,40 rr74,40,12,20
erbe=Wr0,0,100,8 gp4,8,20,8,16,80,8,80*4,25 Gl2,12,8,12,92*4,25
rotelle=cr10,0,10,56 cr10,46,66,10 Ml5,14,50,20,76 kc34,74,24 bc34,74,18 kc82,90,9 Ml4,70,54,88,80,100,80
bilancia=yr46,8,8,80 yr20,88,60,10 yl4,8,16,92,16 yl2,8,16,0,48,18,48,8,16 yl2,92,16,82,48,100,48,92,16 yr0,46,18,5 yr82,46,18,5
leggio=Wr44,24,12,68 Wr14,92,72,8 wp0,24,20,0,100,14,84,34 bp10,18,26,2,92,14,78,28
organo=Wr0,64,100,36 yr4,14,8,50 yr15,6,8,58 yr26,0,8,64 yr37,8,8,56 yr48,14,8,50 yr59,8,8,56 yr70,0,8,64 yr81,8,8,56 br14,72,72,6 Wr30,92,40,8
confessionale=Wr0,6,100,94 wp0,8,50,-6,100,8 kr36,16,28,80 rr38,18,24,60 wr8,30,20,22 wr72,30,20,22 Wl2,8,36,28,36,28,42,8,42 Wl2,72,36,92,36,92,42,72,42
candele=yr48,30,6,60 yr28,90,44,10 yl4,8,40,8,30 yl4,8,44,50,54,92,44,92,30 br5,14,8,18 br46,6,10,24 br87,14,8,18 fe9,8,5,7 fe51,0,5,7 fe91,8,5,7
statua=Sr10,84,80,16 sp30,84,26,44,36,24,64,24,74,44,70,84 sc50,13,9 sl10,30,30,16,54 sl10,70,30,86,46
colonne=sr4,8,20,86 Sr0,0,28,8 Sr0,94,28,6 Sl3,10,8,10,94 Sl3,17,8,17,94 sr76,8,20,86 Sr72,0,28,8 Sr72,94,28,6 Sl3,82,8,82,94 Sl3,89,8,89,94
campana=Wr0,0,100,10 yp36,16,64,16,72,64,92,88,8,88,28,64 yc50,94,7
sarcofago=Sr0,88,100,12 sr4,40,92,48 Sr0,28,100,14 sp14,28,24,12,76,12,86,28 Sl3,16,52,84,52,84,78,16,78,16,52
loculi=Sr0,0,100,100 kr4,6,28,24*3,32 kr4,38,28,24*3,32 kr4,70,28,24*3,32 be18,24,10,4 be82,56,10,4 be50,88,10,4
vasi=op10,20,24,20,32,60,24,100,8,100,2,60 yp44,0,60,0,68,50,60,100,44,100,36,50 op78,30,90,30,98,64,90,100,78,100,70,64
betilo=sp14,100,20,24,50,0,80,24,86,100 Sc50,30,8 Sl3,24,60,76,60
torcia=Wr36,40,28,60 Mr24,34,52,10 fe50,20,38,24 ye50,24,18,14
braciere=Mp4,34,96,34,76,60,24,60 Ml5,30,60,12,100 Ml5,70,60,88,100 fp14,34,32,2,46,22,62,-8,86,34 yp36,34,50,12,64,34
sbarre=Ml6,4,0,4,100*9,11.5 Mr0,14,100,4 Mr0,80,100,4
catene=ml4,20,0,20,56 ml4,80,0,80,40 Me20,66,14,10 Me80,50,14,10
gabbia=Mr0,0,100,6 Mr0,92,100,8 Ml4,4,0,4,100*7,15.3
gogna=Wr6,0,10,100 Wr84,0,10,100 wr0,24,100,22 ke50,35,10,8 ke26,35,5,4 ke74,35,5,4
forca=Wr10,0,7,100 Wr10,0,80,5 Wl8,12,24,34,3 yl3,78,4,78,34 yl3,78,34,72,40,78,48,84,40,78,34 Wr0,96,40,4
bersaglio=Wl6,20,100,50,40,80,100 ye50,32,48,28 be50,32,36,21 re50,32,22,13 ye50,32,9,5
manichino=Wr46,56,8,38 Wr20,94,60,6 yp24,24,76,24,68,58,32,58 yc50,13,9 Wl6,4,34,96,34
cannone=Mp10,34,100,14,100,34,14,62 wp0,60,60,50,70,80,4,90 Wc34,76,22 wc34,76,13
muretto=se14,80,16,22 Se40,82,16,20 se66,80,18,22 se90,84,13,18 se26,46,17,20 Se54,46,16,20 se80,48,15,18 se42,18,16,16 Se68,20,14,15
filo=Wr6,0,3,100 Wr50,0,3,100 Wr92,0,3,100 ml3,0,24,20,18,40,28,60,18,80,28,100,20 ml3,0,60,20,54,40,64,60,54,80,64,100,56 ml2,6,24,50,60,92,24
lampione=Mr42,14,16,82 Mr20,96,60,4 Mp20,14,80,14,64,2,36,2 fe50,10,22,5
incudine=Wr20,52,60,48 Mp0,10,28,6,100,6,100,24,70,30,66,44,80,52,24,52,38,44,34,30
attrezzi=Wr0,0,100,6 ml5,10,6,10,60 mr4,56,12,16 wl5,30,6,30,70 mp22,66,40,66,36,90,26,90 ml5,52,6,52,80 wl5,72,6,72,50 mr64,50,16,14 ml5,90,6,90,84
banco=wr0,20,100,14 Wr6,34,9,66 Wr84,34,9,66 Wr6,70,88,6 mr64,4,18,16 yr20,10,22,10
telaio=Wr0,0,6,100 Wr94,0,6,100 wr0,4,100,5 wr0,58,100,6 bl2,12,9,12,58*9,9.4 rr8,38,84,20
ponteauto=Mr0,0,8,100 Mr92,0,8,100 yr0,40,100,4 rp12,34,24,22,40,14,64,14,76,24,90,28,90,38,12,38 kc28,40,6 kc76,40,6 mr0,96,100,4
gomme=ke50,86,48,14 ke50,60,48,14 ke50,34,48,14 Me50,30,22,7
carrello=mr6,20,78,50 Ml4,84,20,100,0 Ml3,6,36,84,36 Ml3,6,54,84,54 kc20,88,10 kc72,88,10
muletto=yr20,46,54,34 yr20,40,14,10 Ml5,26,42,30,4,66,4,72,46 Mr78,0,6,90 mr78,84,22,5 kc32,86,13 kc66,86,13 wr84,54,16,30
legna=wc12,84,15*4,25 Wc12,84,8*4,25 wc24,54,15*3,25 Wc24,54,8*3,25 wc37,24,15*2,25 Wc37,24,8*2,25
mucchio=op0,100,16,50,38,16,60,10,82,44,100,100 yl3,24,60,40,44 yl3,54,34,70,50
puntelli=Wr4,8,8,92 Wr88,8,8,92 Wr0,0,100,8 Wl9,12,30,28,8 Wl9,88,30,72,8
vagoncino=Mp4,26,96,26,82,78,18,78 kp12,26,30,6,52,14,74,2,90,26 kc28,88,11 kc72,88,11
argano=Wl8,14,100,44,0 Wl8,86,100,56,0 Wr10,70,80,5 Wc50,30,14 yc50,30,8 yl3,50,40,50,96 Wr40,88,20,12
ruota=We50,50,50,50 ae50,50,42,42 Wl6,50,2,50,98 Wl6,2,50,98,50 Wl6,16,16,84,84 Wl6,84,16,16,84 Wc50,50,8
carcasse=Mr0,0,100,4 Ml3,16,4,16,18*3,34 rp8,18,24,18,30,60,20,96,6,60*3,34 bl3,12,40,24,40*3,34 bl3,12,56,24,56*3,34
palco=wr0,0,100,22 Wr0,22,100,78 wl3,20,24,20,98*4,20
sipario=yr0,0,100,3 rp0,3,22,3,14,60,4,100,0,100 rp100,3,78,3,86,60,96,100,100,100 rp0,3,100,3,100,14,75,20,50,14,25,20,0,14 Cl3,8,14,4,96 Cl3,92,14,96,96
platea=rr2,0,14,64*6,16.4 rr4,54,16,16*6,16.4 Wr8,70,4,30*6,16.4
gradinate=sr0,80,100,20 Sr16,60,84,20 sr32,40,68,20 Sr48,20,52,20 sr64,0,36,20
piano=kp0,20,80,8,100,20,100,46,0,46 kr6,46,6,54 kr86,46,6,54 br4,44,40,6 kl4,30,20,70,-24
cavalletto=Wl5,10,100,44,0 Wl5,90,100,56,0 Wl5,50,10,50,96 br12,14,76,50 ar18,20,64,20 gr18,40,64,18 Wr6,64,88,4
lampada=yp10,0,90,0,100,18,0,18 Mr44,18,12,76 Mr10,94,80,6
costumi=Ml4,4,100,4,4,96,4,96,100 rp8,8,24,8,28,70,4,70 cp28,8,42,8,46,80,26,80 yp48,8,60,8,66,64,44,64 vp66,8,80,8,88,86,62,86
scheletro=bl8,6,30,24,24,50,20,76,34,96,60 bc6,26,11 bl4,30,24,26,62*5,8 bl7,30,30,24,98 bl7,70,30,76,98 kr4,96,92,4
globo=ae50,34,44,30 ge40,28,16,12 ge64,42,12,10 yl4,8,14,92,56 Wr46,64,8,24 Wr20,88,60,12
telescopio=ml20,10,50,90,10 kl24,84,13,94,8 Ml5,46,40,20,100 Ml5,46,40,72,100 Ml5,46,40,46,96
pesi=Ml5,8,40,92,40 kr6,18,8,44 kr86,18,8,44 kr16,26,5,28 kr79,26,5,28 Mr20,70,60,8 Mr28,78,6,22 Mr66,78,6,22
ring=br0,64,100,12 Cr0,76,100,24 rr2,8,3,58 rr95,8,3,58 rl4,4,18,96,18 bl4,4,34,96,34 rl4,4,50,96,50
trapezio=yl3,14,0,14,84 yl3,86,0,86,84 wr8,84,84,8
tendone=rp0,46,50,0,100,46 bp18,46,50,0,34,46 bp66,46,50,0,82,46 rr6,46,88,54 br20,46,14,54 br66,46,14,54 kp42,100,50,56,58,100 yl4,50,0,50,-8
montagne=ml7,0,96,14,60,30,14,44,60,60,86,76,40,88,30,100,90 Ml3,14,60,14,100 Ml3,30,14,30,100 Ml3,44,60,44,100 Ml3,76,40,76,100 Ml3,88,30,88,100 rr26,10,8,6
acquario=Mr0,90,100,10 ar3,6,94,84 ll3,3,14,97,14 gl5,20,90,16,62,22,44 gl5,78,90,82,58 fe44,44,7,5 fe62,64,6,4 Mr0,0,100,6
binario=Wr2,50,5,50*12,8.4 mr0,10,100,40
vagone=mr0,8,100,74 lr6,20,14,28*6,15.4 rr0,56,100,6 Mr0,2,100,7 kc12,90,8 kc24,90,8 kc76,90,8 kc88,90,8
sedili=cr4,0,10,60*4,25 cr4,48,18,14*4,25 Mr10,62,5,38*4,25
auto=rp0,66,4,44,24,38,38,8,68,8,82,38,98,46,100,74,0,74 lp28,38,40,14,52,14,52,38 lp56,38,56,14,66,14,76,38 kc20,78,19 kc80,78,19 mc20,78,9 mc80,78,9
camion=cr0,4,66,70 rp68,24,86,24,100,50,100,76,68,76 lp72,30,85,30,94,50,72,50 kc14,86,13 kc30,86,13 kc84,86,13 Mr0,74,100,6
moto=kc16,74,24 kc84,74,24 mc16,74,13 mc84,74,13 rp24,50,46,26,70,30,64,56,34,62 Ml5,70,30,84,74 Ml5,66,12,76,12 kr26,28,24,8
carro=wr14,30,72,20 Wl6,86,42,100,56 Wc34,68,30 wc34,68,20 Wl4,34,38,34,98 Wl4,17,68,51,68 Wr12,14,4,18*5,17
trattore=rr40,40,50,28 gp4,10,38,10,42,50,8,50 lr10,16,24,24 kc24,72,27 yc24,72,12 kc84,82,17 yc84,82,8 Ml6,72,40,72,8
aratro=Wl8,0,10,60,60 Wl7,30,36,96,40 Mp46,60,70,64,54,100 kc88,80,18 mc88,80,10
barca=wp0,30,100,24,86,86,14,86 Wl5,0,32,100,26 Wl5,20,56,90,54 Wr34,30,20,8 Wl5,30,10,66,60
gru=yl12,30,100,30,4 yl8,4,8,100,8 yl4,30,-4,6,8 yl4,30,-4,92,8 yl3,24,100,36,86,24,72,36,58,24,44,36,30,24,16 Ml3,80,8,80,46 Ml5,78,46,82,52 kr24,8,12,6 Mr14,97,32,3
elicottero=re36,56,30,28 le24,52,15,18 rr56,42,40,9 rp92,20,100,20,98,50,92,50 Ml5,38,28,38,12 kl4,0,10,80,10 kl5,14,92,64,92 Ml4,24,82,24,92 Ml4,50,82,50,92
aereo=bp0,50,12,34,76,32,100,6,100,46,84,62,10,62 lr18,40,4,8*7,7 mp36,52,62,52,44,86,34,86 kc18,80,8 kc52,88,8
timone=We50,38,38,26 ke50,38,30,20 Wl5,50,4,50,72 Wl5,4,38,96,38 Wl5,18,14,82,62 Wl5,82,14,18,62 Wr42,60,16,40
vela=Wr48,0,3,100 Wr10,14,80,1.5 bp12,15,88,15,82,46,18,46 Wr4,50,92,1.5 bp6,52,94,52,86,84,14,84
ancora=Mr44,16,12,74 Me50,10,14,9 Mr22,24,56,7 Ml10,6,58,22,86,50,96,78,86,94,58
tubo=Mr10,0,80,100 mr0,14,100,5 mr0,74,100,5
siluri=me50,20,48,16 Mr88,8,6,24 me50,56,48,16 Mr88,44,6,24 re8,20,7,14 re8,56,7,14 Mr10,72,6,28 Mr80,72,6,28
amache=Wr0,0,4,100 Wr96,0,4,100 cp4,14,30,34,70,34,96,14,72,46,28,46 cp4,56,30,78,70,78,96,56,72,90,28,90
lente=lr20,8,60,72 yl4,20,8,80,8 yl4,20,80,80,80 ye50,44,14,14 fe50,44,8,8 Mr10,82,80,18 Mp10,8,50,-10,90,8
antenna=ml6,20,100,50,0,80,100 ml3,30,68,70,68 ml3,38,42,62,42 ml3,26,84,70,68 ml3,74,84,38,42 rc50,0,2
parabola=me46,34,46,30 Me50,32,34,20 Ml4,46,34,80,10 Ml8,48,60,48,100 Mr20,94,60,6
albero=Wp44,100,46,50,54,50,58,100 Ge50,34,50,30 ge36,26,28,18 ge64,36,28,18
ulivo=Wp40,100,48,66,38,46,46,46,54,62,62,44,68,48,58,70,62,100 Ge34,32,34,24 ge66,30,34,26 ge50,20,28,18
abete=Wr46,86,8,14 Gp0,88,50,40,100,88 Gp10,64,50,18,90,64 gp20,40,50,0,80,40
cipresso=Wr44,90,12,10 Ge50,48,48,48 ge40,44,20,34
palma=Wp44,100,48,30,54,30,58,100 Gl9,50,30,20,22,0,36 Gl9,50,30,80,22,100,36 gl9,50,30,30,8,10,8 gl9,50,30,70,8,92,8 gl9,50,30,24,38,14,54 gl9,50,30,76,38,86,54
secco=Wp44,100,48,40,52,40,58,100 Wl8,49,60,20,36,8,12 Wl7,51,50,78,30,94,8 Wl5,50,42,44,10 Wl4,24,38,30,16
cespuglio=Ge30,66,30,34 Ge70,66,30,34 ge50,46,32,42
siepe=Gr0,14,100,86 ge12,18,14,18 ge38,14,16,18 ge64,16,16,18 ge88,18,13,18
fiori=gl3,10,100,10,40*6,16 rc10,30,16 yc26,34,16 rc42,28,16 vc58,34,16 yc74,30,16 rc90,34,16
erba=gl4,4,100,2,40*10,10 Gl4,8,100,12,16*10,9.6
pianta=op20,66,80,66,70,100,30,100 gl10,50,66,20,20 gl10,50,66,50,0 gl10,50,66,82,18 Gl9,50,66,6,46 Gl9,50,66,96,44
funghi=br20,50,10,50 re25,42,24,30 br64,40,10,60 re69,30,28,28 bc20,36,5 bc72,24,5
canne=gl4,8,100,4,14*9,11 Gl4,14,100,18,2*8,11.4 Wl8,18,16,18,0*4,22.8
roccia=Sp0,100,8,46,30,10,60,0,88,34,100,100 sp14,100,20,50,34,18,58,8,50,60,40,100
stalagmiti=Sp0,100,10,30,20,100 sp16,100,34,0,50,100 Sp46,100,60,44,72,100 sp68,100,84,18,100,100
cristalli=vp6,100,16,40,28,34,36,100 lp30,100,44,4,58,0,66,100 vp60,100,78,36,90,44,96,100 al2,44,4,48,98
ombrellone=Wr48,8,4,92 rp0,34,20,8,50,0,80,8,100,34 bp34,34,42,3,58,3,66,34
grano=yl4,1,100,0,24*26,3.9 fe1,16,1,12*26,3.9 yr0,70,100,30
mais=Gl6,3,100,3,10*14,7.2 gl5,3,60,0,40*14,7.2 gl5,3,46,6,26*14,7.2 ye4,44,1,7*14,7.2 or0,96,100,4
vite=Wr2,0,2,100*5,23.5 Wl2,0,24,100,24 Ge12,34,12,28*4,25 ge22,30,10,22*4,24 vc16,56,8*4,25
ortaggi=or0,60,100,40 ge6,46,5,40*9,11 Ge10,56,3,30*9,11
covoni=yp0,100,20,16,34,0,48,16,64,100 fl4,18,46,48,46 yp48,100,66,30,78,18,88,30,100,100 fl4,62,60,90,60
fieno=yc36,60,40 fc36,60,26 yc36,60,12 yr62,56,38,44 fl2,62,70,100,70
spaventa=Wr47,20,6,80 Wr0,34,100,5 rp22,32,78,32,70,70,30,70 yc50,18,12 yp20,10,80,10,60,-6,40,-6
recinto=Wr1,0,3,100*5,23.6 wr0,18,100,12 wr0,56,100,12
mangiatoia=wp0,20,100,20,86,66,14,66 yp4,20,30,0,70,4,96,20 Wl7,16,66,8,100 Wl7,84,66,92,100
nidi=Wr0,0,100,100 kr6,8,26,34*3,31 kr6,54,26,34*3,31 ye19,38,11,8*3,31 ye19,84,11,8*3,31 bc19,32,4 bc50,78,4
arnie=yr2,24,28,60*3,34 Wr0,16,32,10*3,34 kr10,70,12,6*3,34 Wr6,84,4,16*3,34 Wr22,84,4,16*3,34
bancale=Wr0,60,100,40 or4,50,92,14 ge12,34,10,30*4,25 Ge22,40,8,24*4,24
tendina=cp0,100,50,0,100,100 Cp50,0,100,100,62,100 kp38,100,50,40,60,100 Wl4,46,-6,54,6
palizzata=wp0,100,0,14,4,0,8,14,8,100*12,8.35 Wr0,34,100,4 Wr0,74,100,4
torretta=Wl8,14,100,24,34 Wl8,86,100,76,34 Wl4,16,86,80,50 Wl4,84,86,20,50 wr6,30,88,4 wr10,18,80,12 Wp0,8,50,-4,100,8 Wr14,6,5,14 Wr81,6,5,14
cancello=Sr0,10,14,90 Sr86,10,14,90 Ml5,18,14,18,100*8,9.3 Mr14,24,72,4 Mr14,84,72,4 sc7,6,8 sc93,6,8
bandiera=Mr0,0,8,100 rp8,2,100,8,82,16,100,26,8,28
bancarella=Wr6,20,4,80 Wr90,20,4,80 rp0,24,10,6,90,6,100,24 bp22,24,28,6,40,6,40,24 bp60,24,60,6,72,6,78,24 wr2,58,96,6 rc14,54,5*4,10 gc56,54,5*4,10 Wr8,64,84,36
insegna=Wr0,0,8,100 Wr0,6,100,5 rr26,16,66,34 yr32,22,54,6 yr32,34,40,6
tombe=sp2,100,2,30,8,10,18,10,24,30,24,100 sr44,16,6,84 sr37,34,20,10 sp72,100,72,40,80,22,90,22,98,40,98,100
menhir=sp4,100,8,24,20,0,32,20,34,100 Sp40,100,44,40,54,18,64,44,64,100 sp72,100,74,30,84,12,94,30,96,100
esedra=sp42,100,44,8,50,0,56,8,58,100 sp30,100,31,34,42,30,42,100 sp58,100,58,30,69,34,70,100 Sp18,100,19,54,30,50,30,100 Sp70,100,70,50,81,54,82,100 sp6,100,7,70,18,66,18,100 sp82,100,82,66,93,70,94,100 kr47,72,6,28
macerie=Sp0,100,10,60,26,50,34,80,46,30,62,20,70,66,84,56,100,100 sr18,74,16,14 sr54,60,18,16 Wl8,30,50,70,90
cassonetti=Gr0,16,46,72 Mr0,8,48,10 ar54,16,46,72 Mr52,8,48,10 kc8,94,6*2,30 kc62,94,6*2,30
altalena=Ml6,4,100,16,2 Ml6,28,100,16,2 Ml6,72,100,84,2 Ml6,96,100,84,2 rr14,0,72,4 yl2,34,4,34,70 yl2,46,4,46,70 wr31,70,18,4 yl2,56,4,56,70 yl2,68,4,68,70 wr53,70,18,4
scivolo=rl10,24,14,60,78,98,94 Ml5,24,14,14,100 Ml5,14,14,4,100 Ml3,11,40,20,40 Ml3,9,62,18,62 Ml3,6,84,16,84
porta_calcio=bl7,2,100,2,2,98,2,98,100 bl1,2,20,98,20 bl1,2,44,98,44 bl1,2,70,98,70 bl1,14,2,14,98*7,12
ponteggio=Ml5,3,0,3,100*4,31 wr0,20,100,2 wr0,48,100,2 wr0,76,100,2 Ml3,3,48,34,20 Ml3,65,76,96,48 Ml3,34,98,65,76
reti=Wl5,4,0,4,100 Wl5,96,0,96,100 cp4,6,40,26,70,20,96,6,92,60,60,44,20,56 Cl2,10,14,80,50 Cl2,24,46,90,14
uova=be14,70,13,30*4,24 be26,34,12,28*3,24
ragnatela=bl1,0,0,100,0 bl1,0,0,80,60 bl1,0,0,30,100 bl1,30,0,26,20,8,34 bl1,60,0,50,38,18,64 bl1,90,0,72,54,26,94
cerchio=rr0,0,100,100
portale=Sp0,100,4,26,28,2,50,-4,72,2,96,26,100,100,82,100,80,34,66,18,50,14,34,18,20,34,18,100 vp20,100,22,36,36,20,50,16,64,20,78,36,80,100 lp34,100,36,46,50,30,64,46,66,100
leva=Mr0,80,100,20 ml8,50,84,84,10 rc84,8,9
lame=ml5,8,90,16,0*5,18 Mr0,88,100,12
`.trim().split('\n').forEach(r => { const i = r.indexOf('='); FORME[r.slice(0, i)] = r.slice(i + 1).split(' ').map(t => { const [a, b] = t.split('*'), [n, dx] = b ? b.split(',').map(Number) : [1, 0]; return { q: a[0], t: a[1], v: a.slice(2).split(',').map(Number), n, dx }; }); });
  FORME.hangar = [['m','p',[0,100,0,34,14,12,50,0,86,12,100,34,100,100]],['M','p',[7,100,7,40,18,20,50,10,82,20,93,40,93,100]],['k','p',[9,100,9,42,19,23,50,13,81,23,91,42,91,96,9,96]],['b','e',[50,68,10,20]],['b','p',[14,70,86,70,84,74,16,74]],['b','p',[48,24,52,24,54,56,46,56]],['M','c',[28,78,7]],['M','c',[72,78,7]],['l','r',[44,58,12,6]],['k','r',[49,86,2,12]],['y','r',[20,97,60,2]]].map(([q, t, v]) => ({ q, t, v, n: 1, dx: 0 }));
  const N = v => String(Math.round(v * 100) / 100);
  function pezzi(id, x, y, w, hh, tinta) {   // x,y = angolo in alto a sinistra, in metri
    const F = FORME[id] || FORME.cassa; let o = ''; for (const f of F) for (let i = 0; i < f.n; i++) { const X = v => N(x + (v + i * f.dx) / 100 * w), Y = v => N(y + v / 100 * hh), c = tinta || COL[f.q] || COL.s, v = f.v;
      if (f.t === 'r') o += `<path fill="${c}" d="M${X(v[0])} ${Y(v[1])}h${N(v[2] / 100 * w)}v${N(v[3] / 100 * hh)}h${N(-v[2] / 100 * w)}z"/>`; else if (f.t === 'e') o += `<ellipse fill="${c}" cx="${X(v[0])}" cy="${Y(v[1])}" rx="${N(v[2] / 100 * w)}" ry="${N(v[3] / 100 * hh)}"/>`; else if (f.t === 'c') o += `<circle fill="${c}" cx="${X(v[0])}" cy="${Y(v[1])}" r="${N(v[2] / 100 * hh)}"/>`;
      else { const k = f.t === 'l' ? 1 : 0, pt = []; for (let j = k; j < v.length; j += 2) pt.push(X(v[j]) + ' ' + Y(v[j + 1])); o += k ? `<polyline fill="none" stroke="${c}" stroke-width="${N(v[0] / 100)}" stroke-linecap="round" stroke-linejoin="round" points="${pt.join(' ')}"/>` : `<polygon fill="${c}" points="${pt.join(' ')}"/>`; } } return o;
  }
  const rett = (x, y, w, h2, c, extra) => `<path fill="${c}" d="M${N(x)} ${N(y)}h${N(w)}v${N(h2)}h${N(-w)}z"${extra || ''}/>`, esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), poli = (c, p, extra) => `<polygon fill="${c}" points="${p.map(N).join(' ')}"${extra || ''}/>`, linea = (c, s, p, extra) => `<polyline fill="none" stroke="${c}" stroke-width="${N(s)}" points="${p.map(N).join(' ')}"${extra || ''}/>`;

  // ---------- materiali: li decide l'epoca e dove si sta ----------
  const MURO = [['#5a5243', '#473f33'], ['#5c5548', '#463f34'], ['#54483f', '#3d322b'], ['#525a59', '#3d4443'], ['#434f56', '#2e383e']], TERRA = { pianura: '#4a3d2c', citta: '#3f3a34', bosco: '#40382a', montagna: '#4a463f', mare: '#54492f', neve: '#5b6166', deserto: '#7b6239', palude: '#39392a', spazio: '#4b4b50', abisso: '#2c3a3c' }, PRATO = { pianura: '#5c7342', citta: '#5a5a55', bosco: '#4b6237', montagna: '#6d6b5f', mare: '#8d7d55', neve: '#c9d3d6', deserto: '#b08f57', palude: '#4f5c37', spazio: '#74747a', abisso: '#4d6462' };
  const CIELO = { giorno: ['#7fa6b4', '#c3d3cb'], tramonto: ['#3e4660', '#c08a63'], notte: ['#0f1420', '#2b3447'] };
  let nCielo = 0;
  // Il fondale: due file di sagome, secondo l'ambiente. Non cambia la mappa: dice solo dove siamo.
  function fondale(m, x0, x1, yT, yS, r) {
    const [a, b] = m.ambiente === 'spazio' ? ['#07090f', '#141a28'] : m.ambiente === 'abisso' ? ['#123640', '#0a2028'] : CIELO[m.ora], W = x1 - x0, idc = 'pd-cielo' + ++nCielo; let o = `<defs><linearGradient id="${idc}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>` + `<path fill="url(#${idc})" d="M${N(x0)} ${N(yT)}h${N(W)}V${N(yS)}h${N(-W)}z"/>`;
    if (m.ora === 'notte' || m.ambiente === 'spazio') for (let i = 0; i < W * 0.9; i++) o += `<circle cx="${N(x0 + r() * W)}" cy="${N(yT + r() * (yS - yT) * 0.8)}" r="${N(0.03 + r() * 0.05)}" fill="#dfe4ea" opacity="${N(0.3 + r() * 0.6)}"/>`; if (m.ambiente !== 'spazio' && m.ambiente !== 'abisso') { const lx = x0 + W * 0.78, ly = yT + (yS - yT) * 0.26; o += `<circle cx="${N(lx)}" cy="${N(ly)}" r="1.1" fill="${m.ora === 'notte' ? '#dbe0e2' : m.ora === 'giorno' ? '#f3e6bd' : '#efb27a'}" opacity=".85"/>`; }
    const sagoma = (alt, passo, aspro, c, op) => { const p = [x0, yS]; for (let x = x0; x <= x1 + passo; x += passo) p.push(Math.min(x, x1), yS - alt * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.13 + aspro) * 0.6 + r() * 0.4))); p.push(x1, yS); return poli(c, p, ` opacity="${op}"`); }, scuro = m.ora === 'giorno' ? '#6d8b8c' : m.ora === 'tramonto' ? '#5a4a57' : '#1b2231', piu = m.ora === 'giorno' ? '#56716c' : m.ora === 'tramonto' ? '#443a48' : '#151b27';
    if (m.ambiente === 'montagna' || m.ambiente === 'neve') o += sagoma(10, 4.4, 1, m.ambiente === 'neve' ? '#aebcc4' : scuro, 0.8) + sagoma(5.5, 3, 4, piu, 0.9); else if (m.ambiente === 'citta' && m.epoca < 3) {   // prima del Novecento niente palazzoni: case basse coi tetti, e ogni tanto una torre, un tempio o una ciminiera
      const P = [0.5, 1.5, 1.15][m.epoca] || 1.2; for (const [c, al] of [[scuro, 4.6], [piu, 3]]) for (let x = x0; x < x1;) { const w = Math.min(2 + r() * 2.6, x1 - x), q = al * (0.55 + r() * 0.45), y = yS - q; if (w > 0.8) { o += rett(x, y, w, q, c, ' opacity=".85"') + `<path d="M${N(x - 0.2)} ${N(y)}L${N(x + w / 2)} ${N(y - P * (0.7 + r() * 0.5))}L${N(x + w + 0.2)} ${N(y)}z" fill="${c}" opacity=".85"/>`; if (r() < 0.16) { const t = x + w + 0.35; if (t + 1 < x1) { o += rett(t, yS - al * 1.75, m.epoca === 2 ? 0.55 : 1, al * 1.75, c, ' opacity=".85"') + (m.epoca === 1 ? `<path d="M${N(t - 0.12)} ${N(yS - al * 1.75)}l.62 -1.3l.62 1.3z" fill="${c}" opacity=".85"/>` : ''); x += 1.4; } } } x += w + 0.25 + r() * 0.7; } } else if (m.ambiente === 'citta') { for (const [c, al] of [[scuro, 9], [piu, 6]]) for (let x = x0; x < x1;) { const w = 2 + r() * 3.4, q = al * (0.4 + r() * 0.6); o += rett(x, yS - q, Math.min(w, x1 - x), q, c, ' opacity=".85"'); x += w + r() * 0.8; } }
    else if (m.ambiente === 'bosco' || m.ambiente === 'palude') for (const [c, al, passo] of [[scuro, 6.5, 2.2], [piu, 4.6, 1.7]]) for (let x = x0; x < x1; x += passo * (0.6 + r() * 0.7)) { const q = al * (0.6 + r() * 0.4), w = q * 0.36; o += poli(c, [x - w, yS, x, yS - q, x + w, yS], ' opacity=".85"'); } else if (m.ambiente === 'mare') o += rett(x0, yS - 2.6, W, 2.6, m.ora === 'giorno' ? '#5f8d9a' : m.ora === 'tramonto' ? '#6a6473' : '#1c2a3c', ' opacity=".9"'); else if (m.ambiente !== 'spazio' && m.ambiente !== 'abisso') o += sagoma(3.6, 5, 2, scuro, 0.7) + sagoma(2, 4, 5, piu, 0.8); return o;
  }

  // ---------- una stanza di lato ----------
  const tonda = m => m.forma === 'grotta', FUORI_COSE = z => z.fuori;
  const aperta = (m, z) => z.corpo >= 0 && P.APERTE.test(z.id) && !z.dietro && z.p >= 0 && !m.stanze.some(q => q.corpo === z.corpo && !q.dietro && q.p === z.p + 1 && q.c < z.c + z.w && q.c + q.w > z.c);
  function stanza(m, z, x, y, o) {
    const w = z.w * L, C = z.corpo >= 0 ? m.corpi[z.corpo] : null, F = C ? C.forma : '', r = prng('dis' + m.seme + z.k), segni = new Set((z.segni || []).map(s => s.segno)), sotto = z.p < 0 && !P.SOSPESO(F); let g = '';
    const [mu, zo] = F === 'grotta' ? ['#3f3a34', '#2f2b27'] : sotto && m.epoca < 4 ? ['#48443c', '#37332d'] : MURO[C && m.epoca !== undefined ? m.epoca : 1];
    if (aperta(m, z)) { g += rett(x, y + A - 0.9, w, 0.9, zo) + rett(x, y + A - 0.98, w, 0.12, mu); return g; }
    if (!z.fuori) {
      const cielo = segni.has('cielo'); if (!cielo) g += rett(x, y, w, A, mu); else g += rett(x, y + 1.2, w, A - 1.2, mu) + poli(mu, [x, y + 1.3, x, y + 0.1, x + w * 0.12, y + 0.6, x + w * 0.2, y + 1.3, x + w * 0.45, y + 1, x + w * 0.62, y + 1.3, x + w * 0.85, y + 0.3, x + w, y + 0.7, x + w, y + 1.3]);
      if (F === 'grotta') { const p = [x, y]; for (let i = 0; i <= w; i += 0.75) p.push(x + i, y + 0.12 + r() * 0.42); p.push(x + w, y); g += poli('#26221e', p); } else { g += rett(x, y + A - 1.05, w, 1.05, zo); if (m.epoca < 2 || sotto) for (let i = 0; i < z.w * 7; i++) g += rett(x + 0.2 + r() * (w - 1), y + 0.35 + r() * (A - 0.9), 0.35 + r() * 0.4, 0.18, zo, ' opacity=".55"'); else if (m.epoca === 4) for (let i = 1; i < z.w * 2; i++) g += rett(x + i * 3 - 0.03, y, 0.06, A, zo); }
      // finestre: solo dove il muro guarda fuori e dietro non c'e' una stanza
      if (!z.dietro && !sotto && !cielo && !z.scala && F !== 'grotta' && F !== 'sotto' && m.ambiente !== 'abisso' && !/^(cella|segreta|bagno|latrina|dispensa|caveau|camera_stagna|cabina_el|magazzino|cripta)/.test(z.id)) for (let c = 0; c < z.w; c++) if (!m.stanze.some(q => q.dietro && q.corpo === z.corpo && q.p === z.p && z.c + c >= q.c && z.c + c < q.c + q.w) && !z.cose.some(q => P.strato(cose[q.id]) !== 't' && Math.abs(q.x - (c * L + 3)) < P.quanto(q, z) / 2 + 0.8 && (cose[q.id].dove || cose[q.id].h > 1.5))) { const X = x + c * L + 3, a = m.epoca < 2; const vetro = m.ambiente === 'spazio' ? '#10141f' : CIELO[m.ora][1]; g += a ? rett(X - 0.22, y + 0.9, 0.44, 1.2, vetro, ' opacity=".8"') : rett(X - 0.72, y + 0.72, 1.44, 1.25, zo) + rett(X - 0.62, y + 0.82, 1.24, 1.05, vetro, ' opacity=".85"') + rett(X - 0.03, y + 0.82, 0.06, 1.05, zo); }
    }
    return g;
  }
  function vesti(m, z, x, y, o) {
    let g = ''; const w = z.w * L, terra = y + A, segni = new Set((z.segni || []).map(s => s.segno)), r = prng('seg' + m.seme + z.k), giu = segni.has('sparso') || segni.has('vuoto');
    if (z.scala) g += scalaVano(m, z, x, y); if (z.id === 'davanti') return g;
    for (const q of z.cose) if (cose[q.id].dove === 'e') { const c = cose[q.id], qx = x + Math.max(0.3, Math.min(w - c.w - 0.3, q.x - c.w / 2)); g += rett(qx + c.w / 2 - 0.45, terra, 0.9, 1.15, COL.M) + rett(qx + c.w / 2 - 0.65, terra + 0.75, 1.3, 0.28, COL.m) + pezzi(c.forma, qx, terra + 0.95, c.w, c.h); } if (z.id === 'eliporto') g += rett(x + 0.6, terra - 0.13, w - 1.2, 0.13, COL.y) + `<text x="${N(x + w - 1.1)}" y="${N(terra - 0.32)}" font-size=".9" font-weight="800" fill="${COL.y}">H</text>`;
    const v = z.cose.filter(q => cose[q.id].dove !== 'e').sort((a, b) => (cose[a.id].dove ? 0 : 1) - (cose[b.id].dove ? 0 : 1)); for (const q of v) { const c = cose[q.id], qw = P.quanto(q, z), hh = Math.min(c.h, z.fuori || aperta(m, z) ? 99 : c.dove === 'a' ? 1.6 : A - 0.35), qx = x + q.x - qw / 2, qy = c.dove === 'm' ? y + 0.75 + Math.max(0, 0.6 - hh / 2) : c.dove === 'a' ? y : terra - hh; if (z.chiusa && r.prob(0.5)) continue; const cade = segni.has('sparso') && !c.dove && qw < 1 && r.prob(0.6); g += cade ? `<g transform="rotate(${r.prob(0.5) ? 82 : -82} ${N(qx + qw / 2)} ${N(terra - qw / 2)}) translate(0 ${N(-(qw - hh) / 2 - qw / 2 + hh / 2)})">${pezzi(c.forma, qx, qy, qw, hh)}</g>` : pezzi(c.forma, qx, qy, qw, hh); }
    for (const p of z.persone || []) g += persona(x + p.x, terra, p.che, m.epoca); for (const s of segni) g += segno(s, x, y, w, r, z); return g;
  }
  const VESTE = { guardia: '#7a4a42', comune: '#b08a3c', riposo: '#6f7f5a', cura: '#cfd3c8', mercante: '#54788a', mestiere: '#5f5148' };
  const persona = (x, y, che) => { const c = VESTE[che] || '#777'; return `<g>${poli('#33302c', [x - 0.17, y, x - 0.15, y - 0.8, x + 0.15, y - 0.8, x + 0.17, y, x + 0.04, y, x, y - 0.6, x - 0.04, y])}${poli(c, [x - 0.24, y - 0.72, x - 0.2, y - 1.4, x + 0.2, y - 1.4, x + 0.24, y - 0.72])}<circle cx="${N(x)}" cy="${N(y - 1.56)}" r=".15" fill="#c79a78"/>${che === 'guardia' ? linea('#8d979b', 0.05, [x + 0.34, y, x + 0.34, y - 2]) : ''}</g>`; };
  function segno(s, x, y, w, r) {
    const t = y + A; let g = ''; if (/^fuoco/.test(s)) { const n = +s.slice(-1), q = [0, 0.9, 1.9, A][n]; g += rett(x, y, w, q, '#0d0b0a', ` opacity="${[0, 0.45, 0.6, 0.72][n]}"`); const p = [x, y + q]; for (let i = 0; i <= w; i += 0.6) p.push(x + i, y + q + (n === 3 ? -0.2 : r() * 0.7)); p.push(x + w, y + q); g += poli('#0d0b0a', p, ' opacity=".5"'); if (n === 3) for (let i = 0; i < 4; i++) g += rett(x + 0.5 + r() * (w - 1), t - 0.12, 0.5, 0.1, '#c65a2a'); }
    else if (s === 'acqua3') g += rett(x, t - 0.62, w, 0.62, '#4f8394', ' opacity=".62"') + linea('#a9c3c4', 0.04, [x, t - 0.62, x + w, t - 0.62]); else if (s === 'acqua1') g += rett(x, t - 0.5, w, 0.06, '#8b7a55') + rett(x, t - 0.06, w, 0.06, '#4f8394', ' opacity=".7"'); else if (s === 'croce') g += linea('#a93c30', 0.14, [x + w / 2 - 1.9, y + 0.7, x + w / 2 - 1.1, y + 1.7]) + linea('#a93c30', 0.14, [x + w / 2 - 1.1, y + 0.7, x + w / 2 - 1.9, y + 1.7]);
    else if (s === 'barricata') g += pezzi('casse', x + 0.25, t - 1.5, 1.7, 1.5) + pezzi('tavolo', x + 0.1, t - 2.1, 1.5, 0.7); else if (s === 'colpi') for (let i = 0; i < 9; i++) g += `<circle cx="${N(x + 0.6 + r() * (w - 1.2))}" cy="${N(y + 0.7 + r() * 1.7)}" r=".06" fill="#15120f"/>`; else if (s === 'malati') g += rett(x + 0.6, t - 0.14, 1.8, 0.12, '#b9b39f') + rett(x + w - 2.6, t - 0.14, 1.8, 0.12, '#b9b39f'); else if (s === 'macchia') g += `<ellipse cx="${N(x + w / 2)}" cy="${N(t - 0.05)}" rx="1.15" ry=".09" fill="#6d1f1a"/>`; else if (s === 'gocce') for (let i = 0; i < 6; i++) g += `<circle cx="${N(x + (i + 0.5) * w / 6)}" cy="${N(t - 0.05)}" r="${N(0.03 + r() * 0.04)}" fill="#6d1f1a"/>`;
    else if (s === 'impronte') for (let i = 0; i < 6; i++) g += rett(x + (i + 0.4) * w / 6, t - 0.06, 0.24, 0.05, '#14120f'); else if (/^graffi/.test(s)) for (let k = 0; k < (s === 'graffi3' ? 3 : 1); k++) { const X = x + 1 + k * 1.7; for (let i = 0; i < 4; i++) g += linea('#1a1714', 0.05, [X + i * 0.14, y + 1.35, X + i * 0.14 + 0.42, y + 2.2]); } else if (s === 'cerchio') g += `<ellipse cx="${N(x + w / 2)}" cy="${N(t - 0.08)}" rx="1.5" ry=".12" fill="none" stroke="#b8463a" stroke-width=".07"/>` + [-1.4, -0.7, 0.7, 1.4].map(d => rett(x + w / 2 + d, t - 0.34, 0.1, 0.24, '#d9d3c1') + `<circle cx="${N(x + w / 2 + d + 0.05)}" cy="${N(t - 0.42)}" r=".07" fill="#e39a45"/>`).join(''); else if (s === 'cera') for (let i = 0; i < 5; i++) g += `<circle cx="${N(x + 0.6 + r() * (w - 1.2))}" cy="${N(t - 0.04)}" r=".06" fill="#e6dfca"/>`;
    else if (s === 'ombra') g += poli('#0e0d0c', [x + 1, t, x + 1.1, y + 1.5, x + 1.3, y + 1, x + 1.55, y + 1.5, x + 1.7, t], ' opacity=".55"'); else if (s === 'freddo') g += rett(x, y, w, A, '#8fb3c4', ' opacity=".16"'); else if (s === 'macerie3') g += pezzi('macerie', x + 0.2, t - 2.2, w - 0.4, 2.2); else if (s === 'crepe') g += linea('#191613', 0.05, [x + 1, y, x + 1.3, y + 0.7, x + 1.1, y + 1.3, x + 1.5, y + 2.2, x + 1.35, t]) + linea('#191613', 0.04, [x + 1.1, y + 1.3, x + 0.7, y + 1.9]); else if (s === 'polvere') g += pezzi('ragnatela', x + 0.05, y + 0.05, 1.2, 1) ; return g;
  }
  function scalaVano(m, z, x, y) { const su = m.scale.some(s => s.vano && s.c === z.c && s.p === z.p), giu = m.scale.some(s => s.vano && s.c === z.c && s.p === z.p - 1), legno = m.epoca < 3 ? COL.W : COL.M, chiaro = m.epoca < 3 ? COL.w : COL.m; let g = ''; if (z.ascensore) g += rett(x + 0.35, y + A - 2.3, 1.7, 2.3, '#2b2f31') + rett(x + 0.47, y + A - 2.18, 0.71, 2.18, '#9aa3a4') + rett(x + 1.22, y + A - 2.18, 0.71, 2.18, '#8d9697') + rett(x + 0.75, y + A - 2.62, 0.9, 0.2, '#e8b765'); if (su) { const n = 9, p = []; for (let i = 0; i < n; i++) { const X = x + 0.8 + i * 4.2 / n, Y = y + A - (i + 1) * A / n; g += rett(X, Y, 4.2 / n + 0.02, 0.12, chiaro) + rett(X, Y + 0.12, 4.2 / n + 0.02, Math.min(0.5, y + A - Y - 0.12), legno); } g += linea(chiaro, 0.07, [x + 0.8, y + A - 1.3, x + 4.6, y - 0.35]); } if (giu) g += rett(x + 4.1, y + A - 0.95, 0.07, 0.95, chiaro) + rett(x + 5.1, y + A - 0.95, 0.07, 0.95, chiaro) + rett(x + 4.1, y + A - 0.95, 1.07, 0.07, chiaro); return g; }

  // ---------- tetti: seguono le stanze piu' alte, mai il contrario ----------
  function tetto(m, C, n, X, Y, sopra) {
    const st = m.stanze.filter(z => z.corpo === n && !z.dietro), libero = c => st.some(z => c >= z.c && c < z.c + z.w && aperta(m, z)), prof = []; for (let c = C.c; c < C.c + C.w; c++) prof.push(libero(c) ? -1 : st.filter(z => c >= z.c && c < z.c + z.w && z.p >= 0).reduce((a, z) => Math.max(a, z.p), -1)); let g = '', T = C.tetto, i = 0; const tegola = m.epoca < 2 ? '#7d5a3e' : '#8b4f3f', pietra = MURO[Math.min(1, m.epoca)][0], scuro = MURO[m.epoca][1];
    const gruppi = []; while (i < prof.length) { let j = i; while (j + 1 < prof.length && prof[j + 1] === prof[i]) j++; if (prof[i] >= 0) gruppi.push({ a: C.c + i, w: j - i + 1, p: prof[i] }); i = j + 1; } const alto = gruppi.length ? gruppi.reduce((a, b) => b.p > a.p || (b.p === a.p && b.w > a.w) ? b : a) : null;
    for (const q of gruppi) { const x = X(q.a), w = q.w * L, y = Y(q.p), rotto = m.stanze.some(z => z.corpo === n && z.p === q.p && z.c < q.a + q.w && z.c + z.w > q.a && (z.segni || []).some(s => s.segno === 'cielo')), eU = q === alto; if (rotto || T === 'rovina') { g += poli(scuro, [x, y, x, y - 0.8, x + w * 0.12, y - 0.3, x + w * 0.24, y - 0.9, x + w * 0.35, y]) + poli(scuro, [x + w * 0.74, y, x + w * 0.84, y - 0.6, x + w, y - 1.1, x + w, y]); continue; }
      if (T === 'falde' || T === 'campanile') { const hh = Math.min(3.4, 0.9 + w * 0.13); g += poli(tegola, [x - 0.45, y, x + Math.min(w * 0.3, 3), y - hh, x + w - Math.min(w * 0.3, 3), y - hh, x + w + 0.45, y]) + linea('#0002', 0.08, [x - 0.2, y - hh * 0.33, x + w + 0.2, y - hh * 0.33]) + linea('#0002', 0.08, [x + 0.6, y - hh * 0.66, x + w - 0.6, y - hh * 0.66]); if (eU && m.epoca > 0 && T === 'falde') g += rett(x + w * 0.72, y - hh - 0.6, 0.7, 1.2, scuro); if (eU && T === 'campanile') { const bx = x + w - 2.2; g += rett(bx, y - 6.4, 2, 6.4, pietra) + poli(tegola, [bx - 0.3, y - 6.4, bx + 1, y - 8.6, bx + 2.3, y - 6.4]) + rett(bx + 0.5, y - 5.9, 1, 1.5, '#1d1a17') + pezzi('campana', bx + 0.6, y - 5.8, 0.8, 1) + pezzi('croce', bx + 0.72, y - 9.6, 0.56, 1); } }
      else if (T === 'paglia' || T === 'cono') { const hh = T === 'cono' ? 1.6 + w * 0.42 : 1.5 + w * 0.16; g += poli(T === 'cono' ? '#5a5270' : '#a98a4b', [x - 0.6, y + 0.35, x + w / 2 - (T === 'cono' ? 0 : w * 0.12), y - hh, x + w / 2 + (T === 'cono' ? 0 : w * 0.12), y - hh, x + w + 0.6, y + 0.35]); for (let k = 1; k < w * 1.4; k++) g += linea('#0002', 0.05, [x + k * w / (w * 1.4), y + 0.3, x + w / 2 + (k / (w * 1.4) - 0.5) * w * 0.25, y - hh]); }
      else if (T === 'merli' || T === 'nuraghe') { g += rett(x - 0.15, y - 0.55, w + 0.3, 0.55, pietra); for (let k = 0; k * 1.2 < w; k++) g += rett(x + k * 1.2, y - 1.2, T === 'merli' ? 0.7 : 0.4, 0.7, pietra); if (eU && T === 'merli') g += pezzi('bandiera', x + w / 2, y - 4.6, 0.9, 3.6); }
      else if (T === 'cupola' || T === 'vetro') { g += rett(x - 0.2, y - 0.45, w + 0.4, 0.45, pietra); if (eU) { const R = Math.min(w / 2 - 0.3, 4.6), cx = x + w / 2; g += `<path d="M${N(cx - R)} ${N(y - 0.45)}A${N(R)} ${N(R * 0.8)} 0 0 1 ${N(cx + R)} ${N(y - 0.45)}z" fill="${T === 'vetro' || m.epoca === 4 ? '#6f97a0' : '#7f8a7a'}"/>` + rett(cx - 0.12, y - 0.45 - R * 0.8 - 0.9, 0.24, 1, COL.y); } }
      else if (T === 'frontone') { const hh = Math.min(3, 0.8 + w * 0.14); g += rett(x - 0.4, y - 0.5, w + 0.8, 0.5, '#9b9484') + poli('#8a8374', [x - 0.6, y - 0.5, x + w / 2, y - 0.5 - hh, x + w + 0.6, y - 0.5]) + poli('#6b665b', [x + 0.8, y - 0.75, x + w / 2, y - 0.2 - hh * 0.9, x + w - 0.8, y - 0.75]); }
      else if (T === 'capannone') { const n2 = Math.max(1, Math.round(w / 6)); for (let k = 0; k < n2; k++) { const a = x + k * w / n2, b = w / n2; g += poli('#5d676b', [a, y, a, y - 1.9, a + b, y - 0.25, a + b, y]) + poli('#8fa9ab', [a + 0.06, y - 0.2, a + 0.06, y - 1.7, a + 0.5, y - 1.55, a + 0.5, y - 0.2]); } if (eU) g += rett(x + w - 1.6, y - 5, 0.9, 5, '#6d4a40') + rett(x + w - 1.7, y - 5.1, 1.1, 0.3, '#4a332d'); }
      else if (T === 'faro') { g += rett(x - 0.2, y - 0.3, w + 0.4, 0.3, COL.M); if (eU) g += rett(x + w / 2 - 1.6, y - 0.6, 3.2, 0.3, '#a34f43') + poli('#a34f43', [x + w / 2 - 1.8, y - 0.5, x + w / 2, y - 2.3, x + w / 2 + 1.8, y - 0.5]) + poli('#efd9a0', [x + w / 2, y + 1.7, x + w / 2 - 26, y - 1.5, x + w / 2 - 26, y + 3.6], ' opacity=".13"'); }
      else if (T === 'piano' || !T || T === 'aperto') { if (T !== 'aperto') g += rett(x - 0.1, y - 0.5, w + 0.2, 0.5, scuro) + rett(x - 0.2, y - 0.58, w + 0.4, 0.14, MURO[m.epoca][0]); if (eU && T === 'piano' && m.epoca > 2) g += pezzi('antenna', x + w * 0.8, y - 3, 0.9, 2.5) + rett(x + w * 0.3, y - 1.3, 1.6, 0.8, COL.M); } }
    // sagome intere: scafi, vagoni, colline
    if (gruppi.length) { const x = X(C.c), w = C.w * L, st2 = st.concat(m.stanze.filter(z => z.corpo === n && z.dietro)), yb = Y(Math.min(0, C.basso)) + A, yt = Y(C.alto); if (T === 'nave' || T === 'veliero') { const c = T === 'veliero' ? '#4d3524' : '#38454c'; g = poli(c, [x - 3.4, yt + A * 0.3, x - 0.4, yb + 1.2, x + w + 0.4, yb + 1.2, x + w + 5, yt + A * 0.1, x + w, yt + A * 0.3, x, yt + A * 0.3]) + g.replace(/^.*$/, ''); if (T === 'veliero' && !st.some(z => z.cose.some(q => cose[q.id].forma === 'vela'))) for (const k of [0.2, 0.5, 0.8]) g += pezzi('vela', x + w * k - 3, yt - 6, 6, 9.4); else if (T === 'nave') g += rett(x + w * 0.4, yt - 3.2, 1.7, 3.3, '#8b4f3f') + rett(x + w * 0.4, yt - 3.2, 1.7, 0.6, '#23221f'); }
      else if (T === 'sottomarino') g = `<path d="M${N(x - 4)} ${N((yt + yb) / 2)}Q${N(x - 1)} ${N(yt - 1)} ${N(x + 1)} ${N(yt - 0.7)}H${N(x + w - 1)}Q${N(x + w + 4.4)} ${N(yt - 0.4)} ${N(x + w + 5)} ${N((yt + yb) / 2)}Q${N(x + w + 4.4)} ${N(yb + 0.6)} ${N(x + w - 1)} ${N(yb + 0.7)}H${N(x + 1)}Q${N(x - 1)} ${N(yb + 0.8)} ${N(x - 4)} ${N((yt + yb) / 2)}z" fill="#2f3b40"/>` + rett(x + w * 0.45, yt - 2.6, 4, 2.2, '#2f3b40') + rett(x + w * 0.45 + 1.8, yt - 4.2, 0.2, 1.8, COL.m); else if (T === 'dirigibile') g = `<ellipse cx="${N(x + w / 2)}" cy="${N(yt - 5.4)}" rx="${N(w / 2 + 5)}" ry="4.4" fill="#8a7650"/>` + [0.1, 0.35, 0.65, 0.9].map(k => linea('#3b332a', 0.08, [x + w * k, yt, x + w * k, yt - 3.2])).join('') + linea('#6a5a3d', 0.12, [x - 4.6, yt - 5.4, x + w + 4.6, yt - 5.4]);
      else if (T === 'aereo' || T === 'astronave') { const c = T === 'aereo' ? '#9aa2a3' : '#4a545c'; g = `<path d="M${N(x - 4)} ${N(yt - 1.6)}L${N(x - 1)} ${N(yt - 0.6)}H${N(x + w - 1)}Q${N(x + w + 3)} ${N(yt)} ${N(x + w + 5)} ${N(yb - 0.8)}Q${N(x + w + 2)} ${N(yb + 0.7)} ${N(x + w - 1)} ${N(yb + 0.7)}H${N(x - 1)}z" fill="${c}"/>` + poli(c, [x - 4, yt - 1.6, x - 4.6, yt - 5, x - 2, yt - 5, x + 2.4, yt - 0.5]) + poli('#5d676b', [x + w * 0.35, yb + 0.4, x + w * 0.62, yb + 0.4, x + w * 0.4, yb + 3, x + w * 0.28, yb + 3]) + (T === 'astronave' ? poli('#7fb6c9', [x - 1, yb, x - 1, yt + 1, x - 5.5, (yt + yb) / 2 + 0.4], ' opacity=".55"') : ''); } else if (T === 'stazione') g = rett(x - 0.5, yt - 0.5, w + 1, yb - yt + 1, '#4a545c') + rett(x - 9, (yt + yb) / 2 - 1.4, 8, 1.2, '#35506b') + rett(x + w + 1, (yt + yb) / 2 - 1.4, 8, 1.2, '#35506b') + rett(x - 9, (yt + yb) / 2 + 0.4, 8, 1.2, '#35506b') + rett(x + w + 1, (yt + yb) / 2 + 0.4, 8, 1.2, '#35506b');
      else if (T === 'treno') { g = ''; for (const z of st) { const X1 = X(z.c); g += rett(X1 + 0.1, yt - 0.4, z.w * L - 0.2, A + 0.7, '#4a3b38') + rett(X1 + 0.3, yt - 0.6, z.w * L - 0.6, 0.3, '#2b2724') + [0.9, 2, z.w * L - 2, z.w * L - 0.9].map(k => `<circle cx="${N(X1 + k)}" cy="${N(yb + 0.55)}" r=".48" fill="#23221f"/><circle cx="${N(X1 + k)}" cy="${N(yb + 0.55)}" r=".2" fill="#8d979b"/>`).join(''); } } else if (T === 'piattaforma') g += [0.08, 0.36, 0.64, 0.92].map(k => rett(x + w * k - 0.4, yb, 0.8, 14, COL.M)).join('') + linea(COL.M, 0.25, [x + w * 0.08, yb + 1, x + w * 0.36, yb + 8, x + w * 0.64, yb + 1, x + w * 0.92, yb + 8]);
      if (T === 'piramide' || T === 'roccia') { const yy = Y(C.alto), al = T === 'piramide' ? 4 + w * 0.42 : 5; const p = T === 'piramide' ? [x - 3, Y(0) + A, x + w / 2, yy - al, x + w + 3, Y(0) + A] : [x - 1, Y(0) + A, x + 1, yy - 1.2, x + w * 0.2, yy - 2.6, x + w * 0.38, yy - 4.2, x + w * 0.55, yy - 3.4, x + w * 0.75, yy - 5, x + w - 1, yy - 1.6, x + w + 1.5, Y(0) + A]; g = poli(T === 'piramide' ? '#b08f57' : '#4d483f', p) + (T === 'piramide' ? poli('#8f7344', [x + w / 2, yy - al, x + w + 3, Y(0) + A, x + w * 0.62, Y(0) + A]) : ''); } }
    return g;
  }
  const PRIMA = new Set(['nave', 'veliero', 'sottomarino', 'aereo', 'astronave', 'stazione', 'treno', 'piramide', 'roccia', 'dirigibile']);   // sagome che stanno dietro alle stanze

  // ---------- la facciata: gli stessi blocchi visti da fuori. Porte e finestre stanno dove ci sono le stanze vere ----------
  function facciata(m, C, n, X, Y) {
    let g = ''; const muro = m.epoca < 2 ? '#8b8270' : m.epoca === 2 ? '#94765c' : m.epoca === 3 ? '#a39a88' : '#6d7a82', ombra = '#0003'; for (const z of m.stanze) { if (z.corpo !== n || z.dietro || z.p < 0) continue; const x = X(z.c), y = Y(z.p), w = z.w * L; if (aperta(m, z)) { g += rett(x, y + A - 1, w, 1, muro) + z.cose.filter(q => cose[q.id].h > 1.2 && !cose[q.id].dove).map(q => pezzi(cose[q.id].forma, x + q.x - P.quanto(q, z) / 2, y + A - 1 - cose[q.id].h * 0.6, P.quanto(q, z), cose[q.id].h * 0.6)).join(''); continue; } g += rett(x, y, w, A, muro); if (m.epoca < 2) for (let i = 0; i < z.w * 6; i++) { const r = prng('f' + z.k + i); g += rett(x + r() * (w - 0.7), y + r() * (A - 0.3), 0.7, 0.2, ombra); } const entra = z.k === C.entra;
      for (let c = 0; c < z.w; c++) { const cx = x + c * L + 3, dentroPorta = entra && c === (C.strada ? 0 : 0); if (dentroPorta) { const px = C.strada ? cx : x + 1.2; g += rett(px - 0.75, y + A - 2.5, 1.5, 2.5, '#4a3526') + rett(px - 0.6, y + A - 2.35, 1.2, 2.35, '#6b4b34') + `<circle cx="${N(px + 0.4)}" cy="${N(y + A - 1.1)}" r=".07" fill="#c5a35b"/>`; if (C.strada) continue; }
        if (/garage|rimessa|officina|fienile|stalla/.test(z.id)) { g += rett(cx - 1.7, y + A - 2.7, 3.4, 2.7, '#5d676b') + [0.6, 1.2, 1.8, 2.3].map(k => rett(cx - 1.7, y + A - k, 3.4, 0.05, ombra)).join(''); continue; } if (/^(dispensa|caveau|cella|segreta|cripta|magazzino|latrina)/.test(z.id)) { g += rett(cx - 0.25, y + 0.8, 0.5, 0.5, '#23272a'); continue; } const luce = m.stato === 'vivo' && m.ora !== 'giorno' ? '#e8b765' : m.stato === 'vivo' ? '#a9c3c4' : '#22262a', stretta = m.epoca < 2 || z.scala, piccola = /bagno/.test(z.id), W2 = stretta ? 0.5 : piccola ? 0.8 : 1.5, H2 = piccola ? 0.8 : 1.35; for (const d of stretta || piccola ? [0] : z.w > 0 && m.epoca > 1 ? [-1.45, 1.45] : [0]) { if (entra && !C.strada && c === 0 && d < 0) continue; g += rett(cx + d - W2 / 2 - 0.1, y + 0.85, W2 + 0.2, H2 + 0.2, '#0004') + rett(cx + d - W2 / 2, y + 0.95, W2, H2, luce) + rett(cx + d - 0.03, y + 0.95, 0.06, H2, '#0005') + rett(cx + d - W2 / 2 - 0.15, y + 0.95 + H2, W2 + 0.3, 0.1, '#0004'); } } if (z.p) g += rett(x, y + A - 0.08, w, 0.12, ombra); } return g;
  }

  // ---------- di lato ----------
  // o: {vista: 'dentro' | 'dietro' | 'facciata', sel, nomi}
  function lato(m, o) {
    o = Object.assign({ vista: 'dentro', nomi: true }, o); const pmin = Math.min(0, ...m.stanze.map(z => z.p)), pmax = Math.max(0, ...m.stanze.map(z => z.p)), treno = m.corpi[0] && m.corpi[0].tetto === 'treno', sosp = P.SOSPESO(m.forma) && !treno, BANDA = pmin < 0 ? 0.95 : treno ? 1.05 : 0, r = prng('fondo' + m.seme), marg = sosp ? 10 : 2.6, x0 = -marg, x1 = m.colonne * L + marg, alto = { piramide: 6 + m.colonne * L * 0.45, campanile: 10, veliero: 11, dirigibile: 11, cono: 7, cupola: 7, piattaforma: 8, faro: 4, capannone: 6.5, merli: 6, roccia: 6 }, extra = Math.max(4, ...m.corpi.map(c => (alto[c.tetto] || 4.6) - (pmax - c.alto) * A), ...m.stanze.filter(z => z.fuori).flatMap(z => (z.cose || []).map(q => cose[q.id].h - A + 1 - pmax * A))), yT = -extra, X = c => c * L, Y = p => (pmax - p) * A + (p < 0 ? BANDA : 0), suolo = Y(0) + A + (treno ? BANDA : 0), yB = Math.max(Y(pmin) + A, suolo) + (sosp ? 4.6 : 1.5);
    let g = fondale(m, x0, x1, yT, sosp ? yB : suolo + 0.1, r); const acqua = m.forma === 'nave' && m.ambiente !== 'spazio' && m.corpi[0] && !['sottomarino', 'dirigibile'].includes(m.corpi[0].tetto); if (acqua) g += rett(x0, m.corpi[0].tetto === 'piattaforma' ? yB - 2.6 : yB - 5.4, x1 - x0, 6, '#2c5563');
    if (!sosp) { g += rett(x0, suolo, x1 - x0, yB - suolo, TERRA[m.ambiente] || TERRA.pianura); for (let i = 0; i < (x1 - x0) * 0.8; i++) g += `<ellipse cx="${N(x0 + r() * (x1 - x0))}" cy="${N(suolo + 0.5 + r() * Math.max(0.2, yB - suolo - 0.8))}" rx="${N(0.15 + r() * 0.3)}" ry="${N(0.08 + r() * 0.14)}" fill="#0002"/>`; if (treno) g += pezzi('binario', x0, suolo - 0.02, x1 - x0, 0.22); }
    const dietroVista = o.vista === 'dietro', fac = o.vista === 'facciata'; m.corpi.forEach((C, n) => { if (PRIMA.has(C.tetto)) g += tetto(m, C, n, X, Y); }); if (acqua) g += rett(x0, m.corpi[0].tetto === 'piattaforma' ? yB - 1.6 : yB - 3.2, x1 - x0, 5, '#2c5563', ' opacity=".55"');
    const visibile = z => z.dietro ? dietroVista : true, ordine = m.stanze.filter(z => visibile(z) && z.id !== 'davanti').sort((a, b) => (a.dietro ? 1 : 0) - (b.dietro ? 1 : 0) || (a.fuori ? 0 : 1) - (b.fuori ? 0 : 1)); let etichette = '';
    for (const z of ordine) { const C = z.corpo >= 0 ? m.corpi[z.corpo] : null, chiuso = fac && C && z.p >= 0 && !PRIMA.has(C.tetto) && !P.SOTTO(C.forma); if (chiuso) continue; const x = X(z.c), y = Y(z.p), w = z.w * L, sel = o.sel === z.k; let q = stanza(m, z, x, y, o) + (z.fuori ? terreno(m, z, x, suolo, w) : '');
      if (!dietroVista) for (const p of m.porte) if (p.tipo === 'fondo' && p.a === z.k) q += portaFondo(m, x + (p.c - z.c) * L + 3, y + A, m.stanze[p.b], o); for (const u of m.uscite || []) if (u.k === z.k) { q += uscita(m, z, u, x + (u.c - z.c) * L + 3, y + A); etichette += nome('→ ' + u.nome, x + (u.c - z.c) * L + 1.1, y + A - (z.fuori ? 2.75 : 2.55), L - 1.4, false, true, true); } q += vesti(m, z, x, y, o); if (!z.scala) for (const s of m.scale) if (!s.vano && s.corpo === z.corpo) { const sx = X(s.c) + 3; if (z.p === s.p && s.c >= z.c && s.c < z.c + z.w && !z.dietro) q += scalaPioli(m, sx, y + A, y - 0.95); }
      if (!z.fuori) { const lum = o.vista === 'dentro' || z.dietro ? 0 : 0.62; if (lum) q += rett(x, y, w, A, '#100f0d', ` opacity="${lum}"`); const sp = '#1c1a17'; q += rett(x - 0.09, y + A - 0.12, w + 0.18, 0.24, sp) + ((z.segni && z.segni.some(s => s.segno === 'cielo')) || aperta(m, z) ? '' : rett(x - 0.09, y - 0.12, w + 0.18, 0.24, sp)); if (z.dietro) q += rett(x - 0.09, y, 0.18, A, sp) + rett(x + w - 0.09, y, 0.18, A, sp); }
      const dim = dietroVista && !z.dietro; if (o.nomi && !(dim && ordine.some(b => b.dietro && b.corpo === z.corpo && b.p === z.p && b.c < z.c + z.w && b.c + b.w > z.c)) && !(z.scala)) etichette += nome(z.nome, x + 0.2, z.fuori ? suolo + 0.62 : y + 0.52, w - 0.3, dim, z.fuori);
      if (z.k === m.inizio && !z.dietro) etichette += `<g><path d="M${N(x + 0.5)} ${N(y + A - 0.1)}l-.42 -.6h.26v-.55h.32v.55h.26z" fill="#8fd6c3" transform="rotate(-90 ${N(x + 0.5)} ${N(y + A - 0.7)})"/></g>`; g += `<g class="pd-s" data-k="${z.k}" tabindex="0" role="button" aria-label="${esc(z.nome)}">${q}${rett(x, y, w, A, sel ? '#8fd6c31f' : 'transparent', sel ? ' stroke="#8fd6c3" stroke-width=".16"' : '')}</g>`; }
    // fra piano terra e sottosuolo c'e' lo spessore della terra: le scale lo attraversano
    if (BANDA && !treno) for (const s of m.scale) if (s.p === -1) { const x = X(s.c), mu = MURO[Math.min(1, m.epoca)][1]; g += rett(x + (s.vano ? 0 : 2.2), suolo - 0.1, s.vano ? L : 1.6, BANDA + 0.2, mu) + (s.vano ? rett(x - 0.15, suolo, 0.3, BANDA, '#1c1a17') + rett(x + L - 0.15, suolo, 0.3, BANDA, '#1c1a17') + poli(m.epoca < 3 ? COL.W : COL.M, [x + 4.5, suolo + BANDA + 0.1, x + 5, suolo + BANDA + 0.1, x + 5.7, suolo, x + 5.2, suolo]) : scalaPioli(m, x + 3, suolo + BANDA + 0.1, suolo - 0.1)); }
    // muri fra le stanze e porte
    if (!dietroVista) for (const p of m.porte) { const a = m.stanze[p.a], b = m.stanze[p.b]; if (['fondo', 'scala', 'ingresso_fondo'].includes(p.tipo) || (a.fuori && b.fuori)) continue; const C = m.corpi[a.corpo >= 0 ? a.corpo : b.corpo]; if (fac && !P.SOTTO(C.forma) && a.p >= 0 && !PRIMA.has(C.tetto)) continue; g += muroPorta(m, X(p.c), Y(a.p), p, a, b); }
    m.corpi.forEach((C, n) => { const via = fac && !PRIMA.has(C.tetto) && !P.SOTTO(C.forma); if (via) g += facciata(m, C, n, X, Y); else for (const z of m.stanze) { if (z.corpo !== n || z.dietro || C.forma === 'treno') continue; for (const [c, lx] of [[z.c - 1, X(z.c)], [z.c + z.w, X(z.c + z.w)]]) { if (aperta(m, z)) { g += rett(lx - 0.1, Y(z.p) + A - 1, 0.2, 1, '#1c1a17'); continue; } if (m.stanze.some(q => q.corpo === n && !q.dietro && q.p === z.p && c >= q.c && c < q.c + q.w)) continue; if (m.porte.some(p => (p.tipo === 'ingresso' || p.tipo === 'uscita') && p.c === (c < z.c ? z.c : c) && (p.a === z.k || p.b === z.k))) continue; g += rett(lx - 0.15, Y(z.p) - 0.12, 0.3, A + 0.24, '#1c1a17'); } } if (!PRIMA.has(C.tetto)) g += tetto(m, C, n, X, Y); if (C.strada && !via) { const cx = X(m.stanze[C.entra].c) + 3; etichette += `<path d="M${N(cx - 0.3)} ${N(suolo + 0.72)}l.3 -.42l.3 .42z" fill="#8fd6c3"/>`; } if (o.nomi && m.corpi.length > 1) etichette += nome(C.nome, X(C.c) + 0.2, suolo + 0.62, C.w * L - 0.4, false, true, true); });
    return { banda: BANDA, svg: `<svg class="pd" xmlns="http://www.w3.org/2000/svg" viewBox="${N(x0)} ${N(yT)} ${N(x1 - x0)} ${N(yB - yT)}" role="group" aria-label="${esc(m.titolo)}, visto di lato">${g}<g pointer-events="none">${etichette}</g></svg>`, w: x1 - x0, h: yB - yT, x0, yT, Y, X };
  }
  const CAR = 0.235; function nome(t, x, y, max, spento, fuori, forte) { const n = Math.floor(max / CAR), s = t.length > n ? t.slice(0, Math.max(3, n - 1)).trim() + '…' : t; return `<text data-n="${esc(t)}" data-m="${N(max)}" x="${N(x)}" y="${N(y)}" font-size=".44" font-weight="${forte ? 700 : 600}" fill="${forte ? '#8fd6c3' : '#f2ecdc'}" stroke="#12110f" stroke-width=".13" paint-order="stroke" stroke-linejoin="round" opacity="${spento ? 0.45 : 1}">${esc(s)}</text>`; }
  function portaFondo(m, x, t, b) { const c = m.epoca < 3 ? ['#3a2a1e', '#6b4b34'] : ['#2d3538', '#7b888c'], sb = /^cella|^segreta/.test(b.id); return rett(x - 0.62, t - 2.3, 1.24, 2.3, c[0]) + (sb ? [0, 1, 2, 3, 4].map(i => rett(x - 0.5 + i * 0.23, t - 2.2, 0.06, 2.2, COL.M)).join('') : rett(x - 0.5, t - 2.18, 1, 2.18, c[1]) + `<circle cx="${N(x + 0.34)}" cy="${N(t - 1.05)}" r=".06" fill="#c5a35b"/>`); }
  // La porta che porta a un altro scenario: verde acqua, cosi' non si confonde con quelle di casa. All'aperto e' una strada che si allontana.
  function uscita(m, z, u, x, t) { const v = '#8fd6c3'; if (u.come === 'strada') return poli('#8a7a5a', [x - 1.5, t, x - 0.22, t - 1.5, x + 0.22, t - 1.5, x + 1.5, t]) + poli('#a8966f', [x - 0.9, t, x - 0.12, t - 1.5, x + 0.12, t - 1.5, x + 0.9, t], ' opacity=".6"') + rett(x + 1.35, t - 2.1, 0.12, 2.1, COL.W) + poli(v, [x + 0.7, t - 2.2, x + 1.9, t - 2.2, x + 2.2, t - 1.95, x + 1.9, t - 1.7, x + 0.7, t - 1.7]); if (u.come === 'galleria') return `<path d="M${N(x - 1)} ${N(t)}V${N(t - 1.3)}A1 1 0 0 1 ${N(x + 1)} ${N(t - 1.3)}V${N(t)}z" fill="#0c0b0a" stroke="${v}" stroke-width=".12"/>` + poli('#2a2622', [x - 0.7, t, x - 0.25, t - 0.9, x + 0.25, t - 0.9, x + 0.7, t]); return rett(x - 0.7, t - 2.38, 1.4, 2.38, v) + rett(x - 0.56, t - 2.24, 1.12, 2.24, m.ambiente === 'spazio' ? '#10141f' : CIELO[m.ora][1]) + poli(m.epoca < 3 ? '#6b4b34' : '#7b888c', [x - 0.56, t - 2.24, x - 0.1, t - 2, x - 0.1, t, x - 0.56, t]); }
  const scalaPioli = (m, x, giu, su) => { const c = m.epoca < 3 ? COL.w : COL.m; let g = rett(x - 0.36, su, 0.09, giu - su, c) + rett(x + 0.27, su, 0.09, giu - su, c); for (let y = giu - 0.3; y > su; y -= 0.36) g += rett(x - 0.3, y, 0.6, 0.07, c); return g; };
  function muroPorta(m, x, y, p, a, b) { const c = '#1c1a17', l = m.epoca < 3 ? '#7a573c' : '#7b888c', h2 = 2.35; if (p.tipo === 'aperto' || (m.corpi[(a.corpo >= 0 ? a : b).corpo].forma === 'grotta')) return rett(x - 0.1, y, 0.2, 0.55, c); let g = rett(x - 0.14, y, 0.28, A - h2, c); if (p.tipo === 'arco') return g; if (p.tipo === 'sbarre') return g + rett(x - 0.05, y + A - h2, 0.1, h2, COL.M) + [0.4, 1, 1.6].map(k => rett(x - 0.12, y + A - k, 0.24, 0.06, COL.m)).join(''); return g + poli(l, [x - 0.06, y + A - h2, x + 0.62, y + A - h2 + 0.18, x + 0.62, y + A - 0.02, x - 0.06, y + A - 0.02], ' opacity=".9"') + rett(x - 0.07, y + A - h2, 0.12, h2, l) + (p.tipo === 'ingresso' ? `<circle cx="${N(x + 0.45)}" cy="${N(y + A - 1.1)}" r=".07" fill="#c5a35b"/>` : ''); }
  function terreno(m, z, x, suolo, w) { const q = z.id, c = /strada|piazzale/.test(q) ? '#4c4b49' : /piazza|ingresso_mon|cortile/.test(q) ? '#8a8272' : /fossato|ruscello|molo|porto/.test(q) ? '#4f8394' : /campo_|orto|vigna|frutteto/.test(q) ? '#6b5233' : /deserto|spiaggia|oasi/.test(q) ? '#b08f57' : PRATO[m.ambiente] || PRATO.pianura; return rett(x, suolo - 0.02, w, 0.24, c); }

  // ---------- dall'alto, un piano per volta ----------
  function alto(m, piano, o) {
    o = Object.assign({ nomi: true }, o); const D = 4.6, r = prng('alto' + m.seme), st = m.stanze.filter(z => z.p === piano), x1 = m.colonne * L, riga = z => { const C = z.corpo >= 0 ? m.corpi[z.corpo] : null; return (z.dietro ? 1 : 0) + (C && C.strada ? 1 : 0); }, alte = Math.max(1, ...m.stanze.map(z => riga(z) + 1 + (z.corpo >= 0 && !z.dietro && m.corpi[z.corpo].forma !== 'treno' ? 1 : 0))), Y = z => (alte - 1 - riga(z)) * D; let g = rett(-1.5, -1.5, x1 + 3, alte * D + 3, piano < 0 || P.SOSPESO(m.forma) ? '#1d1c1a' : TERRA[m.ambiente] || TERRA.pianura), et = '';
    if (piano < 0) g += rett(-1.5, -1.5, x1 + 3, alte * D + 3, TERRA[m.ambiente] || TERRA.pianura, ' opacity=".55"'); for (const z of st) { const x = z.c * L, y = Y(z), w = z.w * L, sel = o.sel === z.k, fuori = z.fuori; let q = fuori ? rett(x, y, w, D, /strada|piazzale|davanti/.test(z.id) ? '#4c4b49' : /piazza|cortile|ingresso_mon/.test(z.id) ? '#8a8272' : /fossato|ruscello/.test(z.id) ? '#4f8394' : /campo_|orto|vigna|frutteto/.test(z.id) ? '#6b5233' : /deserto|spiaggia/.test(z.id) ? '#b08f57' : PRATO[m.ambiente] || PRATO.pianura) : rett(x, y, w, D, m.epoca < 2 ? '#7a7161' : m.epoca === 2 ? '#7b5f45' : m.epoca === 3 ? '#8b8271' : '#59666e');
      if (!fuori && m.epoca === 2) for (let i = 1; i < 6; i++) q += rett(x, y + i * D / 6, w, 0.04, '#0003'); else if (!fuori) for (let i = 1; i < z.w * 3; i++) q += rett(x + i * 2, y, 0.04, D, '#0002');
      for (const c of z.cose || []) { const C = cose[c.id], qw = P.quanto(c, z), pr = C.dove === 'm' ? 0.18 : Math.min(1.6, Math.max(0.45, C.forma === 'letto' ? 1.1 : qw * 0.5)); if (C.dove === 'a' || C.dove === 'e') continue; const col = COL[(FORME[C.forma] || FORME.cassa).slice().sort((a, b) => (b.t === 'r' ? b.v[2] * b.v[3] : 0) - (a.t === 'r' ? a.v[2] * a.v[3] : 0))[0].q], tondo = /alber|ulivo|abete|cipresso|palma|secco|cespuglio|botte|barile|pozzo|fontana|vaso|pianta|betilo|colonne|macin|braciere|falo|focolare|roccia|statua/.test(C.forma), py = C.dove === 'm' ? y + 0.16 : y + 0.35, bx = x + c.x; q += tondo ? `<circle cx="${N(bx)}" cy="${N(y + 1.25)}" r="${N(Math.min(qw / 2, 1.1))}" fill="${/alber|ulivo|abete|cipresso|palma|cespuglio/.test(C.forma) ? COL.G : col}" stroke="#0004" stroke-width=".06"/>` : `<rect x="${N(bx - qw / 2)}" y="${N(py)}" width="${N(qw)}" height="${N(pr)}" rx=".08" fill="${col}" stroke="#0005" stroke-width=".06"/>`; }
      if (z.scala || m.scale.some(s => !s.vano && s.corpo === z.corpo && (s.p === z.p || s.p === z.p - 1) && !z.dietro && s.c >= z.c && s.c < z.c + z.w)) { const s = z.scala ? z.c : m.scale.find(t => !t.vano && t.corpo === z.corpo && (t.p === z.p || t.p === z.p - 1) && t.c >= z.c && t.c < z.c + z.w).c, su = m.scale.some(t => t.corpo === z.corpo && t.c === s && t.p === z.p), giu = m.scale.some(t => t.corpo === z.corpo && t.c === s && t.p === z.p - 1), W2 = z.scala ? 3.6 : 1.4, sx = s * L + 3 - W2 / 2; for (let i = 0; i < W2 / 0.3; i++) q += rett(sx + i * 0.3, y + 1.6, 0.22, 1.5, '#d9d3c1', ' opacity=".75"'); et += `<text x="${N(s * L + 3)}" y="${N(y + 1.4)}" text-anchor="middle" font-size=".4" font-weight="700" fill="#f2ecdc">${[su ? 'su' : '', giu ? 'giù' : ''].filter(Boolean).join(' e ')}</text>`; }
      for (const p of z.persone || []) q += `<circle cx="${N(x + p.x)}" cy="${N(y + 3)}" r=".26" fill="${VESTE[p.che]}" stroke="#1c1a17" stroke-width=".08"/>`; for (const s of z.segni || []) q += /fuoco/.test(s.segno) ? rett(x, y, w, D, '#0d0b0a', ` opacity="${0.15 * +s.segno.slice(-1)}"`) : /acqua/.test(s.segno) ? rett(x, y, w, D, '#4f8394', ` opacity="${s.segno === 'acqua3' ? 0.5 : 0.18}"`) : s.segno === 'macerie3' ? pezzi('macerie', x + 0.3, y + 1, w - 0.6, 2.6) : /macchia|cerchio/.test(s.segno) ? `<circle cx="${N(x + w / 2)}" cy="${N(y + 3)}" r=".9" fill="${s.segno === 'macchia' ? '#6d1f1a' : 'none'}" stroke="#b8463a" stroke-width=".1"/>` : '';
      if (!fuori) q += `<rect x="${N(x)}" y="${N(y)}" width="${N(w)}" height="${N(D)}" fill="none" stroke="#1c1a17" stroke-width=".26"/>`; if (o.nomi) et += nome(z.scala ? z.servizio ? 'Servizio' : 'Scale' : z.id === 'davanti' ? 'Davanti' : z.nome, x + 0.25, y + D - 0.35, w - 0.4); g += `<g class="pd-s" data-k="${z.k}" tabindex="0" role="button" aria-label="${esc(z.nome)}">${q}${rett(x, y, w, D, sel ? '#8fd6c326' : 'transparent', sel ? ' stroke="#8fd6c3" stroke-width=".18"' : '')}</g>`; }
    // la scatola dell'edificio e' profonda due stanze: dove dietro e' libero si vede tratteggiato, e li' si puo' aprire una porta
    let vuoti = ''; if (Lab.PostiPorte) for (const z of st) { if (z.fuori || z.dietro || z.corpo < 0 || aperta(m, z) || m.corpi[z.corpo].forma === 'treno') continue; for (let c = z.c; c < z.c + z.w; c++) if (Lab.PostiPorte.libero(m, z, c)) vuoti += `<rect x="${N(c * L)}" y="${N(Y(z) - D)}" width="${L}" height="${D}" fill="#0000001f" stroke="#1c1a17" stroke-width=".14" stroke-dasharray=".5 .4"/>`; } g = g.replace(/(<g class="pd-s")/, () => vuoti + '<g class="pd-s"');
    for (const u of m.uscite || []) { const z = m.stanze[u.k]; if (z.p !== piano) continue; const x = u.c * L + 3, y = Y(z); et += rett(x - 0.8, y - 0.2, 1.6, 0.4, '#8fd6c3') + poli('#8fd6c3', [x - 0.45, y - 0.45, x, y - 1, x + 0.45, y - 0.45]) + nome('→ ' + u.nome, x - 2.6, y - 1.15, L - 0.5, false, true, true); }
    // le porte: un varco nel muro, dove si passa davvero
    for (const p of m.porte) { const a = m.stanze[p.a], b = m.stanze[p.b]; if (a.p !== piano || p.tipo === 'scala' || (a.fuori && b.fuori)) continue; const c = p.tipo === 'aperto' || p.tipo === 'arco' ? (a.fuori ? '#8fd6c3' : '#b3a993') : p.tipo === 'sbarre' ? COL.m : /ingresso|uscita/.test(p.tipo) ? '#8fd6c3' : '#b98a5c'; if (p.tipo === 'fondo' || p.tipo === 'ingresso_fondo') g += rett(p.c * L + 2.35, Y(a) - 0.17, 1.3, 0.34, c); else { const y = Math.max(Y(a), Y(b)), q = p.tipo === 'aperto' ? 2 : 1.3; g += rett(p.c * L - 0.17, y + D - 1.05 - q, 0.34, q, c); } }
    return { svg: `<svg class="pd" xmlns="http://www.w3.org/2000/svg" viewBox="-1.5 -1.5 ${N(x1 + 3)} ${N(alte * D + 3)}" role="group" aria-label="${esc(m.titolo)}, visto dall'alto">${g}<g pointer-events="none">${et}</g></svg>`, w: x1 + 3, h: alte * D + 3 };
  }
  Lab.PostiDisegno = { aperta, FORME, lato, alto, pezzi, COL };
})(typeof globalThis !== 'undefined' ? globalThis : this);
