// Rokolam's Lab: lettura del JSON esportato dal Simulatore di Mappe.
// Legge i due formati del mondo (il JSON di sempre e il «JSON Master» semantico, anche a tessere) e la zona di 58 km di Esplora.
// Tiene cio' che serve alla narrazione (luoghi, regni, regioni, fazioni, fiumi, guerre, storia) e, delle griglie, solo un rilievo compatto per leggere quota, bioma, nazione e regione di un punto.
// Funziona nel browser (Lab.Mappa) e in Node (require).
(function (root) {
  'use strict';
  const DEG = Math.PI / 180;

  // ---------- geografia ----------
  const tinta = c => Array.isArray(c) && c.length >= 3 && c.slice(0, 3).every(v => typeof v === 'number' && v >= 0 && v <= 255) ? '#' + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('') : typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c.trim()) ? c.trim().toLowerCase() : null;
  function distKm(a, b, R) {
    const p1 = a.lat * DEG, p2 = b.lat * DEG, dl = (b.lon - a.lon) * DEG;
    const h = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
    return 2 * (R || 6371) * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  const ROSA = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'];
  function direzione(a, b) {
    const p1 = a.lat * DEG, p2 = b.lat * DEG, dl = (b.lon - a.lon) * DEG;
    const y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    const g = (Math.atan2(y, x) / DEG + 360) % 360;
    return ROSA[Math.round(g / 45) % 8];
  }
  // Distanza leggibile: arrotondata, mai finta precisione.
  function kmTesto(km) {
    if (km < 15) return 'pochi chilometri';
    if (km < 100) return 'circa ' + Math.round(km / 10) * 10 + ' km';
    if (km < 1000) return 'circa ' + Math.round(km / 50) * 50 + ' km';
    return 'circa ' + (Math.round(km / 100) * 100).toLocaleString('it-IT') + ' km';
  }
  // Giorni di cammino (30 km al giorno), solo come ordine di grandezza.
  function giorniTesto(km) {
    const g = km / 30;
    if (g < 1) return 'meno di un giorno di cammino';
    if (g < 2) return 'un giorno di cammino';
    if (g < 14) return Math.round(g) + ' giorni di cammino';
    if (g < 60) return 'circa ' + Math.round(g / 7) + ' settimane di cammino';
    return 'mesi di viaggio';
  }

  // ---------- nomi con articolo ----------
  const GENERE = { regno: 'il', reame: 'il', rocca: 'la', orda: "l'", impero: "l'", clan: 'il', lega: 'la', 'tribù': 'la', tribu: 'la', dominio: 'il',
    principato: 'il', ducato: 'il', repubblica: 'la', confederazione: 'la', casa: 'la', 'città': 'la', contea: 'la', marca: 'la', khanato: 'il',
    signoria: 'la', alleanza: "l'", unione: "l'", ordine: "l'", trono: 'il', corona: 'la', corte: 'la', gilda: 'la', culto: 'il', chiesa: 'la',
    setta: 'la', compagnia: 'la', circolo: 'il', consiglio: 'il', esercito: "l'", banda: 'la', fratellanza: 'la', accademia: "l'", tempio: 'il',
    grotta: 'la', caverna: 'la', forte: 'il', isola: "l'", monti: 'i', mare: 'il', oceano: "l'", torre: 'la', taverna: 'la', locanda: 'la',
    palazzo: 'il', porto: 'il', foresta: 'la', bosco: 'il', valle: 'la', passo: 'il', ponte: 'il', mercato: 'il', villaggio: 'il', fiume: 'il', lago: 'il' };
  const PREP = { di: { il: 'del', lo: 'dello', la: 'della', "l'": "dell'", i: 'dei', gli: 'degli', le: 'delle' },
    a: { il: 'al', lo: 'allo', la: 'alla', "l'": "all'", i: 'ai', gli: 'agli', le: 'alle' },
    da: { il: 'dal', lo: 'dallo', la: 'dalla', "l'": "dall'", i: 'dai', gli: 'dagli', le: 'dalle' },
    in: { il: 'nel', lo: 'nello', la: 'nella', "l'": "nell'", i: 'nei', gli: 'negli', le: 'nelle' },
    con: { il: 'con il', lo: 'con lo', la: 'con la', "l'": "con l'", i: 'con i', gli: 'con gli', le: 'con le' } };
  // forme('Regno di X') -> { il:'il Regno di X', di:'del Regno di X', a:'al Regno di X', ... }; un nome proprio resta senza articolo.
  function forme(nome) {
    nome = String(nome || '').trim();
    let art = null, resto = nome;
    const m = nome.match(/^(il|lo|la|i|gli|le)\s+(.+)$/i) || nome.match(/^(l')\s*(.+)$/i);
    if (m) { art = m[1].toLowerCase(); resto = m[2]; }
    else { const p = nome.split(/\s+/)[0].toLowerCase(); if (GENERE[p]) art = GENERE[p]; }
    const unisci = (a) => a.endsWith("'") ? a + resto : a + ' ' + resto;
    if (!art) return { nome, il: nome, di: 'di ' + nome, a: 'a ' + nome, da: 'da ' + nome, in: 'in ' + nome, con: 'con ' + nome, plurale: false };
    return { nome, il: unisci(art), di: unisci(PREP.di[art]), a: unisci(PREP.a[art]), da: unisci(PREP.da[art]), in: unisci(PREP.in[art]),
      con: unisci(PREP.con[art]), plurale: art === 'i' || art === 'gli' || art === 'le' };
  }

  const TIPO_IT = { city: 'città', village: 'villaggio', outpost: 'avamposto', ruin: 'rovine', cave: 'caverna' };
  // Il nome del tipo di un luogo, in minuscolo. Dalla build 2026-12-24b il simulatore dice anche la classe del centro e se è un accampamento stabile.
  const tipoLuogo = l => l.capitale ? 'capitale' : l.accampamento && l.tipo === 'outpost' ? 'piazzaforte' : l.accampamento && l.tipo === 'village' ? 'accampamento' : l.tipo === 'city' && l.classe === 'metropoli' ? 'metropoli' : TIPO_IT[l.tipo];
  const STATO_IT = { active: 'integro', damaged: 'danneggiato', destroyed: 'distrutto', reconquered: 'conquistato di recente', hidden: 'nascosto' };
  // Come nominare un luogo della mappa dentro una frase.
  function luogoForme(l) {
    const n = l.nome;
    if (l.tipo === 'ruin') return { nome: n, il: 'le rovine di ' + n, di: 'delle rovine di ' + n, a: 'alle rovine di ' + n, loc: 'tra le rovine di ' + n, da: 'dalle rovine di ' + n };
    if (l.tipo === 'cave') { const f = forme(/^(grotta|caverna)/i.test(n) ? n : 'caverna di ' + n); return { nome: n, il: f.il, di: f.di, a: f.a, loc: f.in, da: f.da }; }
    if (/^forte\s/i.test(n)) { const f = forme(n); return { nome: n, il: f.il, di: f.di, a: f.a, loc: f.a, da: f.da }; }
    const cosa = l.capitale ? 'la capitale ' : l.tipo === 'village' ? 'il villaggio di ' : l.tipo === 'outpost' ? "l'avamposto di " : 'la città di ';
    const diCosa = l.capitale ? 'della capitale ' : l.tipo === 'village' ? 'del villaggio di ' : l.tipo === 'outpost' ? "dell'avamposto di " : 'della città di ';
    return { nome: n, il: cosa + n, di: diCosa + n, a: 'a ' + n, loc: 'a ' + n, da: 'da ' + n };
  }

  // ---------- importazione ----------
  const eMaster = j => !!j && typeof j === 'object' && j.formato === 'rokolam-master';
  const eZona = j => !!j && typeof j === 'object' && j.formato === 'rokolam-zona' && !!j.griglia && !!j.centro;
  function eMappaSimulatore(j) {
    if (!j || typeof j !== 'object' || j.formato === 'rokolam-zona' || j.formato === 'rokolam-punto') return false;
    return eMaster(j) || j.generatore === 'Simulatore planetario' || !!(j.griglia && j.quota_m) || !!(j.mondo && j.mondo.settlements);
  }

  // Il «JSON Master» dice le stesse cose con altri nomi: qui torna alla forma dell'export di sempre, cosi' la lettura resta una sola.
  // La griglia puo' essere intera o a tessere (ogni tessera porta il suo pezzo): le tessere si ricompongono.
  function daMaster(j) {
    const g = j.griglia || {}, W = g.larghezza || 360, H = g.altezza || 180, n = W * H, CAMPI = ['quota_m', 'bioma', 'nazione', 'regione'], gr = {};
    for (const k of CAMPI) gr[k] = Array.isArray(g[k]) && g[k].length === n ? g[k] : null;
    const tl = g.tile;
    if (!gr.quota_m && tl && Array.isArray(tl.elenco)) { const lc = tl.lato_celle || 1;
      for (const k of CAMPI) gr[k] = new Array(n).fill(k === 'quota_m' ? 0 : k === 'bioma' ? 255 : -1);
      for (const q of tl.elenco) for (let y = 0; y < q.altezza; y++) for (let x = 0; x < q.larghezza; x++) { const i = (q.riga * lc + y) * W + q.colonna * lc + x, k2 = y * q.larghezza + x; if (i < n && q.colonna * lc + x < W) for (const k of CAMPI) if (q[k]) gr[k][i] = q[k][k2]; } }
    const sr = new Map((j.sottorazze || []).map(x => [x.chiave, x])), pdi = j.punti_di_interesse || [], ge = j.guerre_eventi || {}, pt = p => Array.isArray(p) ? { lat: p[0], lon: p[1] } : p;
    return { generatore: j.generatore || 'Simulatore planetario', seme: j.seme, eta_Ma: j.eta_Ma, versione_algoritmi: j.versione_algoritmi, pianeta: j.pianeta, griglia: { larghezza: W, altezza: H },
      livello_mare_m: g.livello_mare_m != null ? g.livello_mare_m : (j.pianeta || {}).livello_mare_m, quota_m: gr.quota_m, bioma: gr.bioma, biomi: g.biomi || [], toponimi: j.toponimi || [],
      mondo: { vista: j.vista, anno_civile: j.anno_civile,
        razze: (j.razze || []).map(r => Object.assign({}, r, { sottorazze: (r.sottorazze || []).map(k => typeof k === 'string' ? sr.get(k) : k).filter(Boolean) })),
        realms: (j.nazioni || []).map(z => Object.assign({}, z, { capitale: z.capitale_id, sottorazza_nome: (sr.get(z.sottorazza) || {}).nome || null })),
        settlements: (j.insediamenti || []).map(x => Object.assign({}, x, { razza_proprietaria: x.razza, sottorazza_proprietaria: x.sottorazza, regno: x.nazione })),
        rivers: (j.fiumi || []).map(x => Object.assign({}, x, { punti: (x.punti || []).map(pt) })),
        roads: (j.strade || []).map(x => Object.assign({}, x, { ponti: pdi.filter(p => p.tipo === 'ponte' && p.via === x.id), trafori: pdi.filter(p => p.tipo === 'traforo' && p.via === x.id) })),
        conflicts: ge.guerre || [], resources: pdi.filter(p => p.tipo === 'miniera' || p.tipo === 'campi'),
        history: (ge.eventi || []).map(e => ({ era: e.era, year: e.anno, text: e.testo })), burned: [] },
      extra: { master: true, passo: g.passo_gradi || null, nazione: gr.nazione, regione: gr.regione, regioni: j.regioni || [], fazioni: j.fazioni || [], punti: pdi, masse: j.masse_di_terra || [] } };
  }

  // Masse di terra contigue della griglia (il mondo si chiude in longitudine). Servono quando il file non porta i toponimi: ogni massa riprende il suo nome
  // dall'elenco del simulatore, prima dalle culle dei popoli (che dicono su quale terra stanno), poi per grandezza quando il confronto non lascia dubbi.
  function terreDaGriglia(q, W, H, mare, masse, culle, passo) {
    const lab = new Int16Array(W * H).fill(-1), comp = [];
    for (let s0 = 0; s0 < W * H; s0++) { if (lab[s0] >= 0 || !(q[s0] - mare > 0)) continue; const id = comp.length, pila = [s0]; lab[s0] = id; let n = 0, sy = 0, cx = 0, cy = 0;
      while (pila.length) { const i = pila.pop(), x = i % W, y = (i - x) / W, a = ((x + 0.5) / W * 360 - 180) * DEG; n++; sy += 90 - (y + 0.5) * 180 / H; cx += Math.cos(a); cy += Math.sin(a);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const yy = y + dy; if (yy < 0 || yy >= H) continue; const k = yy * W + ((x + dx + W) % W); if (lab[k] < 0 && q[k] - mare > 0) { lab[k] = id; pila.push(k); } } }
      comp.push({ id, celle: n * passo * passo, lat: sy / n, lon: Math.atan2(cy, cx) / DEG, nome: null }); }
    const liberi = new Set(masse.map(m => m.nome));
    for (const c of culle) { if (!c || !c.massa_nome || !liberi.has(c.massa_nome)) continue; const k = lab[Math.min(H - 1, Math.max(0, Math.floor((90 - c.lat) * H / 180))) * W + ((Math.floor((c.lon + 180) * W / 360) % W) + W) % W]; if (k >= 0 && !comp[k].nome) { comp[k].nome = c.massa_nome; liberi.delete(c.massa_nome); } }
    for (const m of masse.filter(x => liberi.has(x.nome) && x.celle > 0).sort((a, b) => b.celle - a.celle)) { // per grandezza: la piu' vicina, se non ce n'e' un'altra quasi uguale
      const cand = comp.filter(c => !c.nome).map(c => ({ c, d: Math.abs(Math.log(c.celle / m.celle)) })).sort((a, b) => a.d - b.d);
      const simili = masse.filter(x => x !== m && liberi.has(x.nome) && Math.abs(Math.log(x.celle / m.celle)) < 0.07).length;
      if (cand[0] && cand[0].d < 0.3 && !simili && (!cand[1] || cand[1].d - cand[0].d > 0.06)) { cand[0].c.nome = m.nome; liberi.delete(m.nome); } }
    return { lab, comp };
  }

  function importa(j, nomeFile, opz) {
    if (j && j.formato === 'rokolam-zona') throw new Error('Questo è il file di una zona di Esplora: si apre da Dungeon di Zona, non come mappa del mondo.');
    if (!eMappaSimulatore(j)) throw new Error('Questo file non sembra un JSON esportato dal Simulatore di Mappe.');
    // Dalla build 2026-12-24d il file porta la ricetta del mondo (cursori, clima, popoli): con quella il simulatore lo rigenera identico. Si tiene com'e'.
    const ric = j.ricetta || (j.stato && j.stato.ricetta), ricetta = ric && typeof ric === 'object' && ric.formato === 'rokolam-ricetta' ? ric : null;
    if (eMaster(j)) j = daMaster(j);
    const X = j.extra || {};
    const W = j.griglia?.larghezza || 360, H = j.griglia?.altezza || 180, R = j.pianeta?.raggio_km || 6371;
    const mare = j.livello_mare_m ?? null, q = j.quota_m, bio = j.bioma, biomi = j.biomi || [], T = j.temperatura_C, Pr = j.piogge_mm;
    const cella = (lat, lon) => { const r = Math.min(H - 1, Math.max(0, Math.floor((90 - lat) * H / 180))), c = ((Math.floor((lon + 180) * W / 360) % W) + W) % W; return r * W + c; };
    const m = j.mondo || {};
    const avvisi = [];
    if (!j.mondo) avvisi.push('Il file contiene solo il terreno: mancano regni, insediamenti e storia. Nel simulatore porta il tempo oltre 300 Ma e accendi «Mondo» prima di esportare.');

    // Maschera terra/mare a 180x90 per la mini mappa (0 mare, 1 terra, 2 monti, 3 ghiaccio, 4 deserto, 5 foresta).
    let maschera = null;
    if (q && q.length === W * H && mare != null) {
      const mw = 180, mh = 90, fx = W / mw, fy = H / mh; let d = '';
      for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
        const i = Math.floor(y * fy) * W + Math.floor(x * fx), alt = q[i] - mare;
        if (alt <= 0) { d += '0'; continue; }
        const b = bio ? bio[i] : -1;
        d += b === 0 ? '3' : alt > 2200 ? '2' : (b === 5 || b === 9) ? '4' : (b === 2 || b === 4 || b === 7) ? '5' : '1';
      }
      maschera = { w: mw, h: mh, d };
    }

    // Rilievo compatto: un carattere per cella (quota in decine di metri sul mare, bioma come indice). Serve a leggere un punto qualunque, non solo i luoghi.
    let rilievo = null;
    if (q && q.length === W * H && mare != null) {
      const lim = (opz && opz.rilievo) || 360, rw = Math.min(W, lim), rh = Math.min(H, lim / 2), fx = W / rw, fy = H / rh, xn = X.nazione, xr = X.regione; let dq = '', db = '', dn = '', dr = '';
      for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) { const i = Math.floor(y * fy) * W + Math.floor(x * fx), b = bio ? bio[i] : -1;
        dq += String.fromCharCode(1456 + Math.max(-1200, Math.min(1200, Math.round((q[i] - mare) / 10)))); db += String.fromCharCode(65 + (b >= 0 && b < 26 ? b : 26));
        if (xn) dn += String.fromCharCode(300 + Math.max(-1, Math.min(50000, xn[i]))); if (xr) dr += String.fromCharCode(300 + Math.max(-1, Math.min(50000, xr[i]))); }
      rilievo = { w: rw, h: rh, q: dq, b: bio ? db : null, biomi: biomi.slice(0, 26) };
      if (xn) rilievo.n = dn; if (xr) rilievo.r = dr; // nazione e regione per cella (JSON Master): 300 + id, 299 = nessuna
    }

    const topo = (j.toponimi || []).map(t => ({ tipo: t.tipo, nome: t.nome, lat: t.lat, lon: t.lon }));
    // Quando il file elenca le masse di terra, le terre si ritrovano dalla griglia: cosi' ogni luogo sa su quale terra sta dalla sua cella, non dal baricentro piu' vicino.
    // Il JSON Master fino alla build 23f non porta i toponimi: li' continenti e isole nascono da qui. Dalla 23g li porta: allora fanno da ancora (il punto del toponimo dice quale massa e')
    // e, dove la griglia non distingue una terra, vale il toponimo piu' vicino come nei file di sempre.
    let terreG = null; const masse = X.masse || m.masse_di_terra || [], topoFile = topo.some(t => t.tipo === 'continente' || t.tipo === 'isola');
    if (masse.length && q && q.length === W * H && mare != null) {
      terreG = terreDaGriglia(q, W, H, mare, masse, topo.filter(t => t.tipo === 'continente' || t.tipo === 'isola').map(t => ({ lat: t.lat, lon: t.lon, massa_nome: t.nome })).concat((m.razze || []).flatMap(r => (r.sottorazze || []).map(x => x && x.culla))), 360 / W);
      if (!topo.length) for (const c of terreG.comp) if (c.nome) topo.push({ tipo: /^isol[ae]\b/i.test(c.nome) ? 'isola' : 'continente', nome: c.nome, lat: +c.lat.toFixed(2), lon: +c.lon.toFixed(2) });
      if (rilievo && topoFile) rilievo.tf = 1; // terre anche dai toponimi del file
      if (rilievo && rilievo.w === W) { const nomi = terreG.comp.filter(c => c.nome).map(c => c.nome); let dt = ''; for (let i = 0; i < W * H; i++) { const k = terreG.lab[i]; dt += String.fromCharCode(65 + (k >= 0 && terreG.comp[k].nome ? 1 + nomi.indexOf(terreG.comp[k].nome) : 0)); } rilievo.t = dt; rilievo.terre = nomi; }
      if (X.master && !topoFile && masse.some(k => !terreG.comp.some(c => c.nome === k.nome))) avvisi.push('A questa risoluzione qualche terra minore non si distingue: i luoghi che ci stanno sopra restano senza il nome della terra. Esporta il JSON Master a 1° o 2° per averle tutte.');
    }
    const terre = topo.filter(t => t.tipo === 'continente' || t.tipo === 'isola');
    // un luogo di costa puo' cadere in una cella che la griglia conta come mare: vale la terra della cella accanto
    const terraDi = p => { if (terreG) { const i = cella(p.lat, p.lon), x0 = i % W, y0 = (i - x0) / W; for (let r = 0; r <= 2; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || y0 + dy < 0 || y0 + dy >= H) continue; const k = terreG.lab[(y0 + dy) * W + ((x0 + dx + W) % W)]; if (k >= 0 && (terreG.comp[k].nome || !topoFile)) return terreG.comp[k].nome; } if (!topoFile) return null; }
      let best = null, bd = 1e9; for (const t of terre) { const d = distKm(p, t, R); if (d < bd) { bd = d; best = t; } } return best && bd < 4500 ? best.nome : null; };
    const montiDi = p => { let best = null, bd = 1e9; for (const t of topo) if (t.tipo === 'monti') { const d = distKm(p, t, R); if (d < bd) { bd = d; best = t; } } return best && bd < 900 ? best.nome : null; };

    // Sottorazze (export del simulatore dalla versione con i popoli): tutto facoltativo, i file vecchi restano leggibili.
    const sub = new Map(); for (const r of m.razze || []) for (const s of r.sottorazze || []) if (s && s.chiave) sub.set(s.chiave, { nome: s.nome || s.chiave, natura: s.natura || null, colore: tinta(s.colore) || tinta(r.colore) });
    const colRazza = new Map(); for (const r of m.razze || []) if (tinta(r.colore)) { colRazza.set(r.razza, tinta(r.colore)); if (r.chiave) colRazza.set(r.chiave, tinta(r.colore)); }
    const subDi = k => (k && sub.get(k)) || null;
    const nomeRazza = new Map(); for (const r of m.razze || []) if (r.chiave) nomeRazza.set(r.chiave, r.razza);
    const profiloDi = r => { const sn = r.sottorazza_nome || (subDi(r.sottorazza) || {}).nome, rn = nomeRazza.get(r.razza) || r.razza, nat = r.natura || (subDi(r.sottorazza) || {}).natura; return sn ? sn + ' (' + [rn, nat ? 'natura ' + nat : null].filter(Boolean).join(', ') + ')' : rn || ''; };
    const regni = (m.realms || []).map(r => { const o = { id: r.id, nome: r.nome, razza: r.razza, sottorazza: r.sottorazza_nome && r.sottorazza ? r.sottorazza_nome : (subDi(r.sottorazza) || {}).nome || null, natura: r.natura || (subDi(r.sottorazza) || {}).natura || null, profilo: r.profilo || profiloDi(r), colore: r.colore, capitale: r.capitale };
      const tn = (subDi(r.sottorazza) || {}).colore || colRazza.get(r.razza) || null; if (tn) o.tinta = tn; if (r.vivo === false) o.caduto = r.caduto_anno != null ? r.caduto_anno : true; if (r.popolazione != null) o.pop = r.popolazione; return o; });
    const nomeRegno = id => regni.find(r => r.id === id)?.nome || null;
    const regioni = (X.regioni || []).map(g => ({ id: 'g' + g.id, rid: g.id, nome: g.nome, regno: g.nazione, capoluogo: g.capoluogo_id != null ? 's' + g.capoluogo_id : null, capitale: !!g.capitale, marca: !!g.marca, pop: g.popolazione != null ? g.popolazione : null, centri: g.centri != null ? g.centri : null, area: g.area_km2 != null ? g.area_km2 : null, lat: g.lat, lon: g.lon }));
    const regionePerId = new Map(regioni.map(g => [g.rid, g]));

    const luoghi = (m.settlements || []).map(s => {
      const p = { lat: s.lat, lon: s.lon }, i = cella(s.lat, s.lon);
      const o = { id: 's' + s.id, sid: s.id, nome: s.nome, tipo: s.tipo, stato: s.stato, razza: s.razza_proprietaria, razzaOrig: s.razza_originaria, sottorazza: (subDi(s.sottorazza_proprietaria) || {}).nome || null, natura: (subDi(s.sottorazza_proprietaria) || {}).natura || null, sottorazzaOrig: (subDi(s.sottorazza_originaria) || {}).nome || null, tinta: (subDi(s.sottorazza_proprietaria) || {}).colore || colRazza.get(s.razza_proprietaria) || null,
        regno: s.regno >= 0 ? s.regno : null, capitale: !!s.capitale, nascosto: !!s.nascosto, descr: String(s.descrizione || '').replace(/\s+—\s+/g, ', '),
        cronaca: s.cronaca || [], lat: s.lat, lon: s.lon, terra: terraDi(p), monti: montiDi(p),
        bioma: bio && biomi[bio[i]] ? biomi[bio[i]] : null, temp: T ? T[i] : null, pioggia: Pr ? Pr[i] : null };
      if (s.regione != null && regionePerId.has(s.regione)) o.regione = regionePerId.get(s.regione).nome; if (s.popolazione) o.pop = s.popolazione; if (s.porto) o.porto = true; if (s.fortezza) o.fortezza = true;
      if (s.accampamento) o.accampamento = true; if (s.classe) o.classe = s.classe;
      return o;
    });
    const perSid = new Map(luoghi.map(l => [l.sid, l]));

    // Fiumi: i file vecchi non danno il nome. Li' ricevono un nome di servizio dal luogo piu' vicino (segnato come derivato).
    const visibili = luoghi.filter(l => !l.nascosto && l.tipo !== 'ruin');
    const fiumi = (m.rivers || []).map((rv, k) => {
      const pts = rv.punti || []; if (pts.length < 2) return null;
      let lung = 0; for (let i = 1; i < pts.length; i++) lung += distKm(pts[i - 1], pts[i], R);
      const tocca = []; let vicino = null, vd = 1e9;
      for (const l of luoghi) { let dm = 1e9; for (const p of pts) { const d = distKm(p, l, R); if (d < dm) dm = d; } if (dm < 130) tocca.push(l.id); }
      for (const l of visibili) { let dm = 1e9; for (const p of pts) { const d = distKm(p, l, R); if (d < dm) dm = d; } if (dm < vd) { vd = dm; vicino = l; } }
      const foce = pts[pts.length - 1], terra = terraDi(foce);
      const suo = typeof rv.nome === 'string' && rv.nome.trim() ? rv.nome.trim() : null, fine = rv.termina_in || (rv.sfocia_in_mare ? 'mare' : 'lago');
      const nome = suo || (vicino && vd < 400 ? 'Fiume di ' + vicino.nome : terra ? 'Fiume senza nome di ' + terra : 'Fiume senza nome');
      return { id: 'f' + k, nome, derivato: !suo, mare: fine === 'mare', fine, lung: Math.round(lung), sorgente: { lat: pts[0].lat, lon: pts[0].lon },
        foce: { lat: foce.lat, lon: foce.lon }, tocca, terra, larg: Math.max(...pts.map(p => p.larghezza || 1)),
        pts: pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1).map(p => [p.lat, p.lon]) };
    }).filter(Boolean);
    // Nomi doppi: aggiunge un ordinale.
    const visti = {}; for (const f of fiumi) { visti[f.nome] = (visti[f.nome] || 0) + 1; if (visti[f.nome] > 1) f.nome += ' (' + visti[f.nome] + ')'; }

    // Guerre: nei file il regno e' un numero oppure un nome, l'anno e' «anno» oppure «dal», gli assedi sono numeri, nomi o citta' prese. Qui tornano tutti alla stessa forma.
    const regnoDa = v => typeof v === 'number' ? v : typeof v === 'string' ? (regni.find(r => r.nome === v) || {}).id ?? null : null;
    const luogoDa = v => { const sid = typeof v === 'number' ? v : v && typeof v === 'object' ? (v.id != null ? v.id : (luoghi.find(l => l.nome === v.luogo) || {}).sid) : null; return sid != null && perSid.has(sid) ? 's' + sid : null; };
    const conflitti = (m.conflicts || []).map((c, k) => { const o = { id: 'c' + k, nome: c.nome, anno: c.anno != null ? c.anno : c.dal != null ? c.dal : null, att: regnoDa(c.attaccante), dif: regnoDa(c.difensore),
      assedi: [...new Set((c.assedi || []).concat(c.citta_prese || []).map(luogoDa).filter(Boolean))], battaglie: (c.battaglie || []).map(b => ({ tipo: b.tipo, lat: b.lat, lon: b.lon })),
      effetti: c.effetti || [] };
      if (c.al != null) o.al = c.al; if (c.in_corso != null) o.inCorso = !!c.in_corso; if (c.esito) o.esito = c.esito; if (c.classe) o.classe = c.classe; return o; });
    const strade = (m.roads || []).map(r => { const o = { da: 's' + r.da, a: 's' + r.a, stato: r.stato, ponti: (r.ponti || []).length, trafori: (r.trafori || []).length }; if (r.tipo) o.tipo = r.tipo;
      const pc = (r.percorso || []).map(p => Array.isArray(p) ? p : [p.lat, p.lon]); if (pc.length > 1) o.pts = pc.filter((_, i) => i % 2 === 0 || i === pc.length - 1); return o; });
    const risorse = (m.resources || []).map((r, k) => { let v = null, vd = 1e9; for (const l of visibili) { const d = distKm(r, l, R); if (d < vd) { vd = d; v = l; } }
      return { id: 'r' + k, tipo: r.tipo, nota: r.nota, lat: r.lat, lon: r.lon, vicino: v && vd < 900 ? v.id : null, dist: Math.round(vd) }; });
    const storia = (m.history || []).map(h => ({ era: h.era, anno: h.year, testo: h.text }));

    // JSON Master: fazioni e punti di interesse (passi, ponti, cascate, trafori). Grotte, rovine e miniere ci sono gia' come luoghi e risorse.
    const fazioni = (X.fazioni || []).map((z, k) => ({ id: 'z' + k, nome: z.nome, tipo: z.tipo || null, regno: z.nazione != null && z.nazione >= 0 ? z.nazione : null, sede: z.sede || null, popolo: (subDi(z.sottorazza) || {}).nome || nomeRazza.get(z.razza) || z.razza || null,
      natura: z.natura || null, stile: z.stile_di_vita || null, att: z.atteggiamento || null, tratti: z.tratti || '', guerre: z.guerre_combattute || 0, caduta: z.caduta_anno != null ? z.caduta_anno : null }));
    const punti = (X.punti || []).filter(p => p && p.lat != null && !['miniera', 'campi', 'grotta', 'rovina', 'battaglia'].includes(p.tipo)).map(p => { const o = { tipo: p.tipo, lat: p.lat, lon: p.lon }; if (p.nome) o.nome = p.nome; if (p.quota_m != null && mare != null) o.quota = Math.round(p.quota_m - mare); if (p.nascosto) o.segreto = true; return o; });

    const vistaFile = m.vista === 'player' ? 'giocatore' : m.vista;
    // Un JSON Master preso prima che il simulatore abbia finito di calcolare il mondo porta solo pianeta e griglia: va detto, non scambiato per un file «Giocatore».
    const vuoto = !!X.master && !luoghi.length && !regni.length;
    if (vuoto) avvisi.push('Questo file ha solo il pianeta: nessun regno e nessun luogo. Nel simulatore porta il tempo al presente, accendi «Mostra il mondo», aspetta che compaiano gli insediamenti e poi esporta di nuovo.');
    const vista = vistaFile || (vuoto || luoghi.some(l => l.nascosto) ? 'master' : 'giocatore');
    if (vista !== 'master' && j.mondo) avvisi.push('Questo file è stato esportato in vista Giocatore: caverne e luoghi segreti non ci sono. Per averli, nel simulatore scegli «Master» prima di esportare.');

    const fuori = {}; if (X.master) { fuori.regioni = regioni; fuori.fazioni = fazioni; fuori.punti = punti; }
    return Object.assign({ fonte: Object.assign({ file: nomeFile || 'mappa.json', seme: j.seme ?? null, eta: j.eta_Ma ?? null, versione: j.versione_algoritmi || null, vista, importata: new Date().toISOString() }, X.master ? { formato: 'master', passo: X.passo || 360 / W } : null, m.anno_civile != null ? { anno: m.anno_civile } : null, ricetta ? { ricetta } : null),
      pianeta: { raggio: R, gravita: j.pianeta?.gravita ?? null, temp: j.pianeta?.temperatura_media_C ?? null }, maschera, rilievo, toponimi: topo,
      razze: (m.razze || []).map(r => Object.assign({ razza: r.razza, abitati: r.abitati, regni: r.regni != null ? r.regni : r.regni_vivi != null ? r.regni_vivi : 0, longevita: r.longevita_anni != null ? Math.round(r.longevita_anni) : null, profilo: r.profilo || null, colore: tinta(r.colore),
        sottorazze: (r.sottorazze || []).filter(s => s && s.nome).map(s => ({ chiave: s.chiave || null, nome: s.nome, natura: s.natura || null, tratti: s.tratti || '', abitati: s.abitati != null ? s.abitati : null, regni: s.regni_vivi != null ? s.regni_vivi : null, culla: s.culla && s.culla.massa_nome ? s.culla.massa_nome : null })) }, r.chiave ? { chiave: r.chiave } : null, r.stile_di_vita ? { stile: r.stile_di_vita_nome || r.stile_di_vita } : null, r.bioma_preferito ? { biomaPref: r.bioma_preferito } : null, r.personalizzata ? { personalizzata: true } : null)), regni, luoghi, fiumi, conflitti, strade, risorse, storia,
      bruciate: (m.burned || []).length, avvisi }, fuori);
  }

  // ---------- un punto qualunque ----------
  const cellaDi = (g, lat, lon) => Math.min(g.h - 1, Math.max(0, Math.floor((90 - lat) * g.h / 180))) * g.w + ((Math.floor((lon + 180) * g.w / 360) % g.w) + g.w) % g.w;
  const quotaCella = (rl, x, y) => (rl.q.charCodeAt(Math.max(0, Math.min(rl.h - 1, y)) * rl.w + ((x % rl.w) + rl.w) % rl.w) - 1456) * 10;
  const classe = (M, lat, lon) => M && M.maschera ? M.maschera.d.charCodeAt(cellaDi(M.maschera, lat, lon)) - 48 : null;
  // Quota in metri sul mare, interpolata fra i centri delle celle: il simulatore lavora a celle, sotto quella misura e' una stima.
  function quota(M, lat, lon) {
    const rl = M && M.rilievo; if (!rl) return null;
    const fx = (lon + 180) / 360 * rl.w - 0.5, fy = (90 - lat) / 180 * rl.h - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    return (quotaCella(rl, x0, y0) * (1 - tx) + quotaCella(rl, x0 + 1, y0) * tx) * (1 - ty) + (quotaCella(rl, x0, y0 + 1) * (1 - tx) + quotaCella(rl, x0 + 1, y0 + 1) * tx) * ty;
  }
  // [quota, classe di terreno] per disegnare: senza rilievo (mappe importate prima) la quota e' un segnaposto ricavato dalla classe.
  function campo(M, lat, lon) { const c = classe(M, lat, lon) || 0, v = quota(M, lat, lon); return v == null ? [c === 0 ? -1500 : c === 2 ? 2600 : 300, c] : [v, v > 0 && c === 0 ? 1 : c]; }
  const CLASSE_IT = ['mare', 'pianura', 'montagna', 'ghiaccio', 'deserto', 'foresta'];
  const gradi = (lat, lon) => Math.abs(lat).toFixed(2).replace('.', ',') + '° ' + (lat >= 0 ? 'N' : 'S') + ', ' + Math.abs(lon).toFixed(2).replace('.', ',') + '° ' + (lon >= 0 ? 'E' : 'O');
  // Tutto cio' che la mappa sa di un punto: quota, terreno, costa, fiume, terra, luogo e regno piu' vicini. `noto` e' il luogo non segreto piu' vicino (per i nomi).
  // Nazione e regione della cella (numeri del file, -1 = nessuna); null se la mappa non le porta.
  const politica = (M, lat, lon) => { const rl = M && M.rilievo; if (!rl || !rl.n) return null; const i = cellaDi(rl, lat, lon); return [rl.n.charCodeAt(i) - 300, rl.r ? rl.r.charCodeAt(i) - 300 : -1]; };
  function punto(M, lat, lon, master) {
    if (!M) return null;
    lat = Math.max(-89.5, Math.min(89.5, +lat || 0)); lon = (((+lon || 0) + 540) % 360) - 180;
    const R = M.pianeta.raggio, p = { lat, lon }, qm = quota(M, lat, lon), cl = classe(M, lat, lon), mare = qm != null ? qm <= 0 : cl != null ? cl === 0 : null, g = M.rilievo || M.maschera;
    let costa = false; if (mare != null && g) { const dLat = 72 / g.h, dLon = 144 / g.w / Math.max(0.3, Math.cos(lat * DEG)); // mare (o terra) entro 0,4 celle: una quarantina di km con la griglia del simulatore
      for (const [a, b] of [[dLat, 0], [-dLat, 0], [0, dLon], [0, -dLon]]) { const la = Math.max(-89.5, Math.min(89.5, lat + a)), m2 = M.rilievo ? quota(M, la, lon + b) <= 0 : classe(M, la, lon + b) === 0; if (m2 !== mare) { costa = true; break; } } }
    let vicino = null, vd = 1e9, noto = null, nd = 1e9, abitato = null, ad = 1e9;
    for (const l of M.luoghi) { if (l.nascosto && !master) continue; const d = distKm(p, l, R); if (d < vd) { vd = d; vicino = l; } if (!l.nascosto && d < nd) { nd = d; noto = l; }
      if (l.tipo !== 'ruin' && l.tipo !== 'cave' && l.stato !== 'destroyed' && !l.nascosto && d < ad) { ad = d; abitato = l; } }
    let fiume = null, fd = 1e9; for (const f of M.fiumi) for (const pt of f.pts || []) { const d = distKm(p, { lat: pt[0], lon: pt[1] }, R); if (d < fd) { fd = d; fiume = f; } }
    let terra = null, td = 1e9, monti = null, md = 1e9; for (const t of M.toponimi || []) { const d = distKm(p, t, R); if ((t.tipo === 'continente' || t.tipo === 'isola') && d < td) { td = d; terra = t; } if (t.tipo === 'monti' && d < md) { md = d; monti = t; } }
    const rl = M.rilievo, ic = rl ? cellaDi(rl, lat, lon) : -1, nz = rl && rl.n ? rl.n.charCodeAt(ic) - 300 : null, rn = rl && rl.r ? rl.r.charCodeAt(ic) - 300 : null;
    const esatto = nz != null, rg = esatto ? (nz >= 0 ? regno(M, nz) : null) : abitato ? regno(M, abitato.regno) : null, regione = rn != null && rn >= 0 ? (M.regioni || []).find(g => g.rid === rn) || null : null;
    const terraG = rl && rl.t ? rl.terre[rl.t.charCodeAt(ic) - 66] || null : undefined;
    let pdi = null, pd = 1e9; for (const o of M.punti || []) { if (o.segreto && !master) continue; const d = distKm(p, o, R); if (d < pd) { pd = d; pdi = o; } }
    const rel = (l, d) => l ? { id: l.id, nome: l.nome, tipo: l.tipo, km: Math.round(d), dir: direzione(l, p), segreto: !!l.nascosto } : null;
    const bio = !mare && M.rilievo && M.rilievo.b ? M.rilievo.biomi[M.rilievo.b.charCodeAt(cellaDi(M.rilievo, lat, lon)) - 65] || null : null;
    return { lat, lon, quota: qm == null ? null : Math.round(qm / 10) * 10, mare, costa, classe: cl, bioma: mare ? null : bio || (cl > 0 ? CLASSE_IT[cl] : mare === false ? 'costa' : null), stimato: !M.rilievo,
      terra: mare ? null : terraG || (terraG !== undefined && !rl.tf) ? terraG || null : terra && td < 4500 ? terra.nome : null, monti: !mare && monti && md < 900 ? monti.nome : null, vicino: rel(vicino, vd), noto: rel(noto, nd), abitato: rel(abitato, ad),
      regno: rg ? { id: rg.id, nome: rg.nome, sottorazza: rg.sottorazza || null, razza: rg.razza || null, tinta: rg.tinta || (!esatto && abitato ? abitato.tinta : null) || null, esatto } : null, confini: esatto, regione: regione ? regione.nome : null,
      punto: pdi && pd < 60 ? { tipo: pdi.tipo, nome: pdi.nome || null, km: Math.round(pd), dir: direzione(pdi, p) } : null, fiume: fiume && fd < 80 ? { id: fiume.id, nome: fiume.nome, km: Math.round(fd) } : null };
  }

  // Una zona di Esplora (58 km attorno a un punto, griglia a circa 900 m) letta come un punto: stessa forma di «punto», ma con il dettaglio locale del simulatore.
  // Se la mappa del progetto e' lo stesso mondo, aggiunge il nome della terra e il colore del popolo.
  function daZona(z, master, M) {
    if (!eZona(z) || !z.griglia.lato) throw new Error('Questo file non è una zona esportata dal Simulatore (in Esplora: pressione lunga su un punto, «Esporta la zona»).');
    const g = z.griglia, n = g.lato, meta = n >> 1, c = meta * n + meta, passo = (g.passo_m || 900) / 1000, lat = +z.centro.lat, lon = +z.centro.lon, P = z.punto || {}, LEG = g.acqua_legenda || ['terra', 'mare', 'lago', 'lago salato', 'fiume'];
    const ferma = a => a === 'mare' || a === 'lago' || a === 'lago salato', acqua = g.acqua ? LEG[g.acqua[c]] || 'terra' : 'terra', q = g.quota_sul_mare_m ? g.quota_sul_mare_m[c] : null, bagnato = ferma(acqua);
    let costa = false; if (g.acqua) { const r = Math.max(1, Math.round(4 / passo)); for (let dy = -r; dy <= r && !costa; dy++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dy * dy > r * r || meta + dy < 0 || meta + dy >= n || meta + dx < 0 || meta + dx >= n) continue; if (ferma(LEG[g.acqua[(meta + dy) * n + meta + dx]]) !== bagnato) { costa = true; break; } } }
    // dir: dove sta il punto rispetto alla cosa (come in «punto»); verso: dove sta la cosa rispetto al punto
    const rel = (o, tipo, segreto, id) => ({ id: id || null, nome: o.nome, tipo, km: Math.round(Math.hypot(o.x_km, o.y_km)), dir: direzione({ lat: o.y_km / 111, lon: o.x_km / 111 }, { lat: 0, lon: 0 }), verso: direzione({ lat: 0, lon: 0 }, { lat: o.y_km / 111, lon: o.x_km / 111 }), segreto: !!segreto });
    const tipoP = t => /grott|cavern|imbocc|antro/i.test(t) ? 'cave' : /rovin|ruder/i.test(t) ? 'ruin' : /frazion|borg|casal|villag/i.test(t) ? 'village' : null;
    const cose = [];
    for (const l of z.luoghi || []) if (master || !l.nascosto) cose.push(rel(l, l.tipo, l.nascosto, l.id != null ? 's' + l.id : null));
    for (const o of z.punti || []) { const t = tipoP(String(o.tipo || '')); if (t && o.nome && (master || t !== 'cave')) cose.push(rel(o, t, t === 'cave')); }
    cose.sort((a, b) => a.km - b.km);
    const eAb = o => o.tipo !== 'ruin' && o.tipo !== 'cave' && !o.segreto;
    let vicino = cose[0] || null, noto = cose.find(o => !o.segreto) || null, abitato = cose.find(eAb) || null;
    const lv = P.luogo_vicino; if (lv && lv.nome && lv.distanza_km != null && (master || lv.tipo !== 'cave')) { const o = { id: lv.id != null ? 's' + lv.id : null, nome: lv.nome, tipo: lv.tipo, km: Math.round(lv.distanza_km), dir: null, segreto: false }; if (!vicino) vicino = o; if (!noto && lv.tipo !== 'cave') noto = o; if (!abitato && eAb(o)) abitato = o; }
    let fiume = acqua === 'fiume' ? { id: null, nome: null, km: 0 } : null;
    if (!fiume) { let fd = 1e9, fn = null; for (const f of z.fiumi || []) for (const o of f.punti || []) { const d = Math.hypot(o.x_km, o.y_km); if (d < fd) { fd = d; fn = f.nome; } } if (fd < 80) fiume = { id: null, nome: fn || null, km: Math.round(fd) }; }
    const mp = M && M.fonte && String(M.fonte.seme) === String(z.seme) ? punto(M, lat, lon, master) : null;
    const dett = (z.punti || []).filter(o => o.nome && (master || tipoP(String(o.tipo || '')) !== 'cave')).map(o => rel(o, String(o.tipo || ''), false)).concat((z.luoghi || []).filter(l => master || !l.nascosto).map(l => rel(l, l.tipo === 'ruin' ? 'rovine di' : '', l.nascosto))).sort((a, b) => a.km - b.km).slice(0, 6);
    // il tipo va davanti al nome solo se il nome non lo dice gia' («Frazione Drakdol», ma «Guado di Dumgund», «Monte Galrho», «Grotta Zansil»)
    const voce = o => { const tp = String(o.tipo || ''), n = o.nome.toLowerCase(), giaDetto = !tp || /^(cima|vetta)$/i.test(tp) || tp.toLowerCase().split(/\s+/).some(w => w.length > 3 && n.includes(w));
      return (giaDetto ? o.nome : tp[0].toUpperCase() + tp.slice(1) + ' ' + o.nome) + (o.km < 1 ? ' sul posto' : ' a ' + o.km + ' km a ' + o.verso); };
    return { lat, lon, quota: q == null ? null : Math.round(q / 10) * 10, mare: acqua === 'mare', lago: acqua === 'lago' || acqua === 'lago salato', acqua, costa, classe: null,
      bioma: bagnato ? null : (g.biomi && g.bioma && g.biomi[g.bioma[c]]) || P.terreno || null, stimato: false, terra: bagnato ? null : mp ? mp.terra : null, monti: mp ? mp.monti : null, vicino, noto, abitato,
      regno: P.nazione ? { id: mp && mp.regno && mp.regno.nome === P.nazione ? mp.regno.id : null, nome: P.nazione, sottorazza: P.sottorazza || null, razza: P.razza || null, tinta: mp && mp.regno && mp.regno.nome === P.nazione ? mp.regno.tinta : null, esatto: true } : null, confini: true, regione: P.regione || null, punto: null, fiume,
      zona: { seme: z.seme, lato: z.lato_km, passo: g.passo_m || null, cose: dett.map(voce) } };
  }

  // ---------- il sito: quello che la mappa consegna a chi costruisce un luogo ----------
  // Accordo con Luoghi in docs/MAPPA_LUOGO_TRAMA.md. o: { luogo, zona, master, epoca }. Quello che la mappa non sa resta null: lo inventa chi costruisce, dal seme.
  // «verso» dice sempre dove sta la cosa vista dal sito (in «punto» il campo dir e' il contrario).
  const rosa = (est, nord) => ROSA[Math.round(Math.atan2(est, nord) / Math.PI * 4 + 8) % 8];
  function sito(M, lat, lon, o) {
    o = o || {}; const z = eZona(o.zona) ? o.zona : null, l = o.luogo ? M && M.luoghi.find(x => x.id === o.luogo) : null; if (o.luogo && (!l || (l.nascosto && !o.master))) return null;
    if (z) { lat = +z.centro.lat; lon = +z.centro.lon; } else if (l) { lat = l.lat; lon = l.lon; }
    const pt = z ? daZona(z, o.master, M) : punto(M, lat, lon, o.master); if (!pt) return null;
    const P = z ? z.punto || {} : {}, R = M ? M.pianeta.raggio : 6371, F = M && (!z || String(M.fonte.seme) === String(z.seme)) ? M.fonte : {}, un = v => v == null ? null : Math.round(v * 10) / 10;
    let acqua = null, strada = null, pendenza = null;
    const tieni = (v, tipo, nome, est, nord) => { const km = Math.hypot(est, nord); return !v || km < v._km ? { tipo, nome: nome || null, km: un(km), verso: km < 0.5 ? null : rosa(est, nord), _km: km } : v; };
    if (z) { const g = z.griglia, n = g.lato, m = n >> 1, p = (g.passo_m || 900) / 1000, LEG = g.acqua_legenda || ['terra', 'mare', 'lago', 'lago salato', 'fiume'];
      if (g.acqua) g.acqua.forEach((a, i) => { if (a && LEG[a]) acqua = tieni(acqua, LEG[a], null, (i % n - m) * p, (m - Math.floor(i / n)) * p); });
      for (const f of z.fiumi || []) for (const q of f.punti || []) acqua = tieni(acqua, 'fiume', f.nome, q.x_km, q.y_km);
      for (const s of z.strade || []) for (const q of s.punti || []) { const v = tieni(strada, s.tipo, null, q.x_km, q.y_km); if (v !== strada) strada = Object.assign(v, { attiva: s.stato === 'active' || s.stato === 'attiva' }); }
      const Q = g.quota_sul_mare_m; if (Q) { const e = (Q[m * n + m + 1] - Q[m * n + m - 1]) / (2000 * p), v = (Q[(m - 1) * n + m] - Q[(m + 1) * n + m]) / (2000 * p), t = Math.hypot(e, v); pendenza = { percento: Math.round(t * 100), scende_verso: t < 0.01 ? null : rosa(-e, -v), su_metri: Math.round(2000 * p) }; } }
    else { if (pt.fiume) { const f = M.fiumi.find(x => x.id === pt.fiume.id); let b = null, bd = 1e9; for (const q of f.pts || []) { const d = distKm(pt, { lat: q[0], lon: q[1] }, R); if (d < bd) { bd = d; b = { lat: q[0], lon: q[1] }; } } acqua = { tipo: 'fiume', nome: f.derivato ? null : f.nome, km: pt.fiume.km, verso: pt.fiume.km < 1 ? null : direzione(pt, b) }; }
      if (pt.costa && !pt.mare) { const g = M.rilievo || M.maschera, a = 72 / g.h, b = 144 / g.w / Math.max(0.3, Math.cos(lat * DEG)); let e = 0, n = 0; for (const [y, x] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const la = Math.max(-89.5, Math.min(89.5, lat + y * a)); if (M.rilievo ? quota(M, la, lon + x * b) <= 0 : classe(M, la, lon + x * b) === 0) { n += y; e += x; } } acqua = { tipo: 'mare', nome: null, km: null, verso: e || n ? rosa(e, n) : null }; }
      if (l) { const v = attorno(M, l.id, o.master).strade[0]; if (v) strada = { tipo: null, nome: 'verso ' + v.verso.nome, km: 0, verso: direzione(l, v.verso), attiva: v.stato === 'attiva' }; } }
    for (const v of [acqua, strada]) if (v) delete v._km;
    const vic = pt.noto && pt.noto.km > 0 ? (() => { const w = M && M.luoghi.find(x => x.id === pt.noto.id); return { nome: pt.noto.nome, tipo: pt.noto.tipo, km: pt.noto.km, verso: pt.noto.verso || (w ? direzione(pt, w) : null) }; })() : null;
    const gente = l ? { razza: l.razza || null, popolo: l.sottorazza || null, natura: l.natura || null } : { razza: pt.regno ? pt.regno.razza : null, popolo: pt.regno ? pt.regno.sottorazza : null, natura: null };
    return { formato: 'rokolam-sito', versione: 1, mondo: { seme: z ? z.seme : F.seme, impronta: F.ricetta ? F.ricetta.impronta_mondo || null : null, anno: F.anno != null ? F.anno : null },
      da: z ? 'zona' : l ? 'luogo' : 'punto', lat, lon, punto: (Math.round(lat * 20) / 20).toFixed(2) + ',' + (Math.round(lon * 20) / 20).toFixed(2), segreto: !!(l && l.nascosto),
      luogo: l ? { id: l.id, nome: l.nome, tipo: l.tipo, stato: l.stato, descr: l.descr || null, abitanti: l.pop || null, capitale: !!l.capitale, porto: !!l.porto, fortezza: !!l.fortezza, costruttori: l.sottorazzaOrig || l.razzaOrig || null } : null,
      terreno: { bioma: pt.bioma || (l && l.bioma) || null, quota: pt.quota, mare: !!pt.mare, costa: !!pt.costa, terra: pt.terra || null, monti: pt.monti || null }, pendenza, acqua, strada, vicino: vic,
      clima: { temperatura: un(P.temperatura_C != null ? P.temperatura_C : l ? l.temp : null), pioggia: P.pioggia_mm != null ? P.pioggia_mm : l && l.pioggia != null ? l.pioggia : null, vento: null },
      gente: Object.assign(gente, { regno: pt.regno && (pt.regno.esatto || l) ? pt.regno.nome : null, regione: pt.regione || (l && l.regione) || null }), epoca: o.epoca || null };
  }

  // ---------- interrogazione ----------
  const perId = (M, id) => M ? (M.luoghi.find(l => l.id === id) || M.fiumi.find(f => f.id === id) || M.conflitti.find(c => c.id === id) || M.risorse.find(r => r.id === id) || (M.regioni || []).find(g => g.id === id) || (M.fazioni || []).find(z => z.id === id) || null) : null;
  const fineFiume = f => f.fine === 'fiume' ? 'confluisce in un altro fiume' : f.mare ? 'sfocia in mare' : 'finisce in un lago';
  const anniGuerra = c => c.anno == null ? '' : c.al != null && c.al !== c.anno ? "dall'anno " + c.anno + ' al ' + c.al : c.al != null ? "nell'anno " + c.anno : "dall'anno " + c.anno;
  const migliaia = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const regno = (M, id) => M && id != null ? M.regni.find(r => r.id === id) || null : null;

  // Elenco piatto per ricerca e filtri. Con master=false i luoghi nascosti non compaiono.
  function voci(M, master) {
    if (!M) return [];
    const out = [];
    for (const l of M.luoghi) { if (l.nascosto && !master) continue;
      const rg = regno(M, l.regno);
      out.push({ id: l.id, gruppo: l.tipo === 'ruin' ? 'rovine' : l.tipo === 'cave' ? 'caverne' : 'insediamenti', nome: l.nome, segreto: l.nascosto,
        sotto: [tipoLuogo(l), rg ? rg.nome : null, l.terra].filter(Boolean).join(' · '), lat: l.lat, lon: l.lon }); }
    for (const g of M.regioni || []) { const rg = regno(M, g.regno); out.push({ id: g.id, gruppo: 'regioni', nome: g.nome, sotto: [rg ? rg.nome : null, g.capitale ? 'regione della capitale' : g.marca ? 'marca staccata' : null, g.pop ? migliaia(g.pop) + ' abitanti' : null].filter(Boolean).join(' · '), lat: g.lat, lon: g.lon }); }
    for (const z of M.fazioni || []) { const sede = z.sede ? M.luoghi.find(l => l.nome === z.sede && (master || !l.nascosto)) : null; out.push({ id: z.id, gruppo: 'fazioni', nome: z.nome, sotto: [z.tipo, z.popolo, z.att].filter(Boolean).join(' · '), lat: sede ? sede.lat : null, lon: sede ? sede.lon : null }); }
    for (const f of M.fiumi) out.push({ id: f.id, gruppo: 'fiumi', nome: f.nome, sotto: [kmTesto(f.lung).replace('circa ', '~'), fineFiume(f), f.terra].filter(Boolean).join(' · '), lat: f.foce.lat, lon: f.foce.lon });
    for (const c of M.conflitti) { const b = c.battaglie[0] || perId(M, c.assedi[0]) || {}; out.push({ id: c.id, gruppo: 'conflitti', nome: c.nome, sotto: [anniGuerra(c), c.esito || null, c.assedi.length + ' assedi, ' + c.battaglie.length + ' battaglie'].filter(Boolean).join(' · '), lat: b.lat, lon: b.lon }); }
    for (const r of M.risorse) { const v = perId(M, r.vicino); out.push({ id: r.id, gruppo: 'risorse', nome: (r.tipo === 'miniera' ? 'Miniera' : 'Campi') + (v ? ' presso ' + v.nome : ''), sotto: r.nota || '', lat: r.lat, lon: r.lon }); }
    for (const t of M.toponimi) out.push({ id: 't:' + t.nome, gruppo: 'toponimi', nome: t.nome, sotto: t.tipo, lat: t.lat, lon: t.lon });
    return out;
  }

  // Tutto cio' che la mappa sa attorno a un luogo: e' il materiale che il motore narrativo incrocia.
  function attorno(M, luogoId, master) {
    const l = M && M.luoghi.find(x => x.id === luogoId); if (!l) return null;
    const R = M.pianeta.raggio, vede = x => master || !x.nascosto;
    const rel = x => ({ l: x, km: Math.round(distKm(l, x, R)), dir: direzione(l, x) });
    const altri = M.luoghi.filter(x => x.id !== l.id && vede(x)).map(rel).sort((a, b) => a.km - b.km);
    const rg = regno(M, l.regno);
    const guerre = M.conflitti.filter(c => c.assedi.includes(l.id) || (rg && (c.att === rg.id || c.dif === rg.id)))
      .map(c => ({ c, nemico: rg ? regno(M, c.att === rg.id ? c.dif : c.att) : null, aggressore: !!rg && c.att === rg.id, assediato: c.assedi.includes(l.id) }));
    const strade = M.strade.filter(s => s.da === l.id || s.a === l.id).map(s => ({ verso: M.luoghi.find(x => x.id === (s.da === l.id ? s.a : s.da)), stato: s.stato, ponti: s.ponti, trafori: s.trafori || 0 })).filter(s => s.verso && vede(s.verso));
    const fiume = M.fiumi.find(f => f.tocca.includes(l.id)) || null;
    const risorse = M.risorse.map(r => ({ r, km: Math.round(distKm(l, r, R)), dir: direzione(l, r) })).filter(x => x.km < 700).sort((a, b) => a.km - b.km).slice(0, 3);
    return { luogo: l, regno: rg, vicini: altri.filter(x => x.l.tipo !== 'ruin' && x.l.tipo !== 'cave').slice(0, 4),
      rovine: altri.filter(x => x.l.tipo === 'ruin').slice(0, 3), caverne: altri.filter(x => x.l.tipo === 'cave').slice(0, 2),
      guerre, strade, fiume, risorse, storia: M.storia.filter(h => h.testo.includes(l.nome) || (rg && h.testo.includes(rg.nome))).slice(-4) };
  }

  // Riassunto in parole semplici, per la scheda del luogo e per il contesto mandato all'AI.
  function scheda(M, id, master) {
    const x = perId(M, id); if (!x) return null;
    const righe = [];
    if (id[0] === 's') {
      const a = attorno(M, id, master), l = a.luogo;
      righe.push([tipoLuogo(l)[0].toUpperCase() + tipoLuogo(l).slice(1), l.descr]);
      if (a.regno) righe.push(['Regno', a.regno.nome + (a.regno.profilo ? ' (' + a.regno.profilo + ')' : '')]);
      if (l.regione) righe.push(['Regione', l.regione]);
      if (l.pop) righe.push(['Abitanti', [migliaia(l.pop), l.porto ? 'porto' : null, l.fortezza ? 'fortezza' : null].filter(Boolean).join(' · ')]);
      if (l.sottorazza) righe.push(['Popolo', l.sottorazza + (l.natura ? ', natura ' + l.natura : '')]);
      if (l.stato !== 'active') righe.push(['Stato', STATO_IT[l.stato] || l.stato]);
      if (l.razzaOrig && l.razzaOrig !== l.razza && l.razzaOrig !== 'natura') righe.push(['Origine', 'fondato da ' + l.razzaOrig + ', oggi in mano a ' + l.razza]);
      if (l.terra || l.bioma) righe.push(['Territorio', [l.terra, l.monti, l.bioma, l.temp != null ? Math.round(l.temp) + ' °C di media' : null].filter(Boolean).join(' · ')]);
      if (a.fiume) righe.push(['Acqua', a.fiume.nome + ', che ' + fineFiume(a.fiume)]);
      for (const g of a.guerre) righe.push(['Guerra', g.c.nome + (anniGuerra(g.c) ? ' (' + anniGuerra(g.c) + ')' : '') + (g.assediato ? ': questo luogo è stato assediato' : '')]);
      for (const s of a.strade) righe.push(['Strada', 'verso ' + s.verso.nome + (s.stato === 'attiva' ? '' : ' (INTERROTTA)') + (s.ponti ? ', ' + s.ponti + (s.ponti === 1 ? ' ponte' : ' ponti') : '') + (s.trafori ? ', ' + s.trafori + (s.trafori === 1 ? ' traforo' : ' trafori') : '')]);
      for (const v of a.vicini.slice(0, 3)) righe.push(['Vicino', v.l.nome + ': ' + kmTesto(v.km) + ' verso ' + v.dir]);
      for (const v of a.rovine.slice(0, 2)) righe.push(['Rovine', v.l.nome + ': ' + kmTesto(v.km) + ' verso ' + v.dir + ' (' + v.l.descr + ')']);
      for (const v of a.caverne) righe.push(['Segreto', v.l.nome + ': ' + kmTesto(v.km) + ' verso ' + v.dir + ' (' + v.l.descr + ')']);
      for (const c of l.cronaca) righe.push(['Cronaca', c]);
      return { titolo: l.nome, segreto: l.nascosto, righe };
    }
    if (id[0] === 'f') { righe.push(['Fiume', kmTesto(x.lung) + ', ' + fineFiume(x)]);
      const t = x.tocca.map(i => perId(M, i)).filter(l => l && (master || !l.nascosto)); if (t.length) righe.push(['Bagna', t.map(l => l.nome).join(', ')]);
      if (x.derivato) righe.push(['Nota', 'Questo file non dà un nome ai fiumi: è un nome di servizio, cambialo nelle schede se vuoi.']);
      return { titolo: x.nome, righe }; }
    if (id[0] === 'c') { const A = regno(M, x.att), D = regno(M, x.dif);
      righe.push(['Anno', x.al != null && x.al !== x.anno ? x.anno + '–' + x.al : String(x.anno)]); if (x.classe || x.esito) righe.push(['Esito', [x.classe, x.esito].filter(Boolean).join(', ')]); if (A) righe.push(['Attacca', A.nome]); if (D) righe.push(['Difende', D.nome]);
      const as = x.assedi.map(i => perId(M, i)).filter(Boolean); if (as.length) righe.push(['Assedi', as.map(l => l.nome + ' (' + (STATO_IT[l.stato] || l.stato) + ')').join(', ')]);
      if (x.battaglie.length) righe.push(['Battaglie', x.battaglie.length + ' (' + [...new Set(x.battaglie.map(b => b.tipo))].join(', ') + ')']);
      for (const h of M.storia.filter(h => (A && h.testo.includes(A.nome)) || (D && h.testo.includes(D.nome))).slice(-5)) righe.push(['Anno ' + h.anno, h.testo]);
      return { titolo: x.nome, righe }; }
    if (id[0] === 'g') { const rg = regno(M, x.regno), cap = perId(M, x.capoluogo);
      if (rg) righe.push(['Nazione', rg.nome + (rg.profilo ? ' (' + rg.profilo + ')' : '')]); righe.push(['Tipo', x.capitale ? 'regione della capitale' : x.marca ? 'marca: sta staccata dal corpo della nazione' : 'provincia']);
      if (cap && (master || !cap.nascosto)) righe.push(['Capoluogo', cap.nome]); if (x.pop) righe.push(['Abitanti', migliaia(x.pop)]); if (x.centri != null) righe.push(['Centri', String(x.centri)]); if (x.area) righe.push(['Estensione', migliaia(x.area) + ' km²']);
      const dentro = M.luoghi.filter(l => l.regione === x.nome && (master || !l.nascosto)).map(l => l.nome); if (dentro.length) righe.push(['Luoghi', dentro.slice(0, 8).join(', ') + (dentro.length > 8 ? ' e altri ' + (dentro.length - 8) : '')]);
      return { titolo: x.nome, righe }; }
    if (id[0] === 'z') { const rg = regno(M, x.regno), vita = { nomade: 'nomade', seminomade: 'seminomade', sedentario: 'sedentaria', marittimo: 'marittima' }[x.stile] || x.stile;
      if (x.tipo) righe.push(['Tipo', x.tipo + (x.caduta != null ? ", caduta nell'anno " + x.caduta : '')]); if (x.popolo) righe.push(['Popolo', x.popolo + (x.natura ? ', natura ' + x.natura : '') + (vita ? ', vita ' + vita : '')]);
      if (x.sede) righe.push(['Sede', x.sede]); if (rg && rg.nome !== x.nome) righe.push(['Nazione', rg.nome]); if (x.att || x.guerre) righe.push(['Verso gli altri', [x.att, x.guerre ? x.guerre + (x.guerre === 1 ? ' guerra combattuta' : ' guerre combattute') : null].filter(Boolean).join(' · ')]); if (x.tratti) righe.push(['Tratti', x.tratti]);
      return { titolo: x.nome, righe }; }
    if (id[0] === 'r') { const v = perId(M, x.vicino); righe.push([x.tipo === 'miniera' ? 'Miniera' : 'Campi', x.nota || '']); if (v) righe.push(['Vicino a', v.nome + ' (' + kmTesto(x.dist) + ')']);
      return { titolo: (x.tipo === 'miniera' ? 'Miniera' : 'Campi') + (v ? ' presso ' + v.nome : ''), righe }; }
    return null;
  }

  function conteggi(M) {
    if (!M) return null;
    return { regni: M.regni.length, insediamenti: M.luoghi.filter(l => l.tipo !== 'ruin' && l.tipo !== 'cave').length, rovine: M.luoghi.filter(l => l.tipo === 'ruin').length,
      caverne: M.luoghi.filter(l => l.tipo === 'cave').length, fiumi: M.fiumi.length, conflitti: M.conflitti.length, risorse: M.risorse.length,
      interrotte: M.strade.filter(s => s.stato !== 'attiva').length, toponimi: M.toponimi.length, regioni: (M.regioni || []).length, fazioni: (M.fazioni || []).length };
  }

  const api = { importa, eMappaSimulatore, eMaster, eZona, daZona, sito, politica, punto, quota, campo, gradi, voci, attorno, scheda, conteggi, perId, regno, forme, luogoForme, distKm, direzione, kmTesto, giorniTesto, TIPO_IT, STATO_IT, tipoLuogo };
  root.Lab = root.Lab || {}; root.Lab.Mappa = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
