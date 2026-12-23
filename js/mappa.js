// Rokolam's Lab: lettura del JSON esportato dal Simulatore di Mappe.
// Tiene cio' che serve alla narrazione (luoghi, regni, fiumi, guerre, storia) e, delle griglie, solo un rilievo compatto per leggere quota e bioma di un punto.
// Funziona nel browser (Lab.Mappa) e in Node (require).
(function (root) {
  'use strict';
  const DEG = Math.PI / 180;

  // ---------- geografia ----------
  const tinta = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c.trim()) ? c.trim().toLowerCase() : null;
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
  function eMappaSimulatore(j) {
    return !!j && typeof j === 'object' && (j.generatore === 'Simulatore planetario' || (j.griglia && j.quota_m) || (j.mondo && j.mondo.settlements));
  }

  function importa(j, nomeFile, opz) {
    if (!eMappaSimulatore(j)) throw new Error('Questo file non sembra un JSON esportato dal Simulatore di Mappe.');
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
      const lim = (opz && opz.rilievo) || 360, rw = Math.min(W, lim), rh = Math.min(H, lim / 2), fx = W / rw, fy = H / rh; let dq = '', db = '';
      for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) { const i = Math.floor(y * fy) * W + Math.floor(x * fx), b = bio ? bio[i] : -1;
        dq += String.fromCharCode(1456 + Math.max(-1200, Math.min(1200, Math.round((q[i] - mare) / 10)))); db += String.fromCharCode(65 + (b >= 0 && b < 26 ? b : 26)); }
      rilievo = { w: rw, h: rh, q: dq, b: bio ? db : null, biomi: biomi.slice(0, 26) };
    }

    const topo = (j.toponimi || []).map(t => ({ tipo: t.tipo, nome: t.nome, lat: t.lat, lon: t.lon }));
    const terre = topo.filter(t => t.tipo === 'continente' || t.tipo === 'isola');
    const terraDi = p => { let best = null, bd = 1e9; for (const t of terre) { const d = distKm(p, t, R); if (d < bd) { bd = d; best = t; } } return best && bd < 4500 ? best.nome : null; };
    const montiDi = p => { let best = null, bd = 1e9; for (const t of topo) if (t.tipo === 'monti') { const d = distKm(p, t, R); if (d < bd) { bd = d; best = t; } } return best && bd < 900 ? best.nome : null; };

    // Sottorazze (export del simulatore dalla versione con i popoli): tutto facoltativo, i file vecchi restano leggibili.
    const sub = new Map(); for (const r of m.razze || []) for (const s of r.sottorazze || []) if (s && s.chiave) sub.set(s.chiave, { nome: s.nome || s.chiave, natura: s.natura || null, colore: tinta(s.colore) || tinta(r.colore) });
    const colRazza = new Map(); for (const r of m.razze || []) if (tinta(r.colore)) { colRazza.set(r.razza, tinta(r.colore)); if (r.chiave) colRazza.set(r.chiave, tinta(r.colore)); }
    const subDi = k => (k && sub.get(k)) || null;
    const regni = (m.realms || []).map(r => ({ id: r.id, nome: r.nome, razza: r.razza, sottorazza: r.sottorazza_nome && r.sottorazza ? r.sottorazza_nome : (subDi(r.sottorazza) || {}).nome || null, natura: r.natura || (subDi(r.sottorazza) || {}).natura || null, profilo: r.profilo, colore: r.colore, capitale: r.capitale }));
    const nomeRegno = id => regni.find(r => r.id === id)?.nome || null;

    const luoghi = (m.settlements || []).map(s => {
      const p = { lat: s.lat, lon: s.lon }, i = cella(s.lat, s.lon);
      return { id: 's' + s.id, sid: s.id, nome: s.nome, tipo: s.tipo, stato: s.stato, razza: s.razza_proprietaria, razzaOrig: s.razza_originaria, sottorazza: (subDi(s.sottorazza_proprietaria) || {}).nome || null, natura: (subDi(s.sottorazza_proprietaria) || {}).natura || null, sottorazzaOrig: (subDi(s.sottorazza_originaria) || {}).nome || null, tinta: (subDi(s.sottorazza_proprietaria) || {}).colore || colRazza.get(s.razza_proprietaria) || null,
        regno: s.regno >= 0 ? s.regno : null, capitale: !!s.capitale, nascosto: !!s.nascosto, descr: String(s.descrizione || '').replace(/\s+—\s+/g, ', '),
        cronaca: s.cronaca || [], lat: s.lat, lon: s.lon, terra: terraDi(p), monti: montiDi(p),
        bioma: bio && biomi[bio[i]] ? biomi[bio[i]] : null, temp: T ? T[i] : null, pioggia: Pr ? Pr[i] : null };
    });
    const perSid = new Map(luoghi.map(l => [l.sid, l]));

    // Fiumi: nel JSON non hanno nome. Qui ricevono un nome di servizio dal luogo piu' vicino (segnato come derivato).
    const visibili = luoghi.filter(l => !l.nascosto && l.tipo !== 'ruin');
    const fiumi = (m.rivers || []).map((rv, k) => {
      const pts = rv.punti || []; if (pts.length < 2) return null;
      let lung = 0; for (let i = 1; i < pts.length; i++) lung += distKm(pts[i - 1], pts[i], R);
      const tocca = []; let vicino = null, vd = 1e9;
      for (const l of luoghi) { let dm = 1e9; for (const p of pts) { const d = distKm(p, l, R); if (d < dm) dm = d; } if (dm < 130) tocca.push(l.id); }
      for (const l of visibili) { let dm = 1e9; for (const p of pts) { const d = distKm(p, l, R); if (d < dm) dm = d; } if (dm < vd) { vd = dm; vicino = l; } }
      const foce = pts[pts.length - 1], terra = terraDi(foce);
      const nome = vicino && vd < 400 ? 'Fiume di ' + vicino.nome : terra ? 'Fiume senza nome di ' + terra : 'Fiume senza nome';
      return { id: 'f' + k, nome, derivato: true, mare: !!rv.sfocia_in_mare, lung: Math.round(lung), sorgente: { lat: pts[0].lat, lon: pts[0].lon },
        foce: { lat: foce.lat, lon: foce.lon }, tocca, terra, larg: Math.max(...pts.map(p => p.larghezza || 1)),
        pts: pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1).map(p => [p.lat, p.lon]) };
    }).filter(Boolean);
    // Nomi doppi: aggiunge un ordinale.
    const visti = {}; for (const f of fiumi) { visti[f.nome] = (visti[f.nome] || 0) + 1; if (visti[f.nome] > 1) f.nome += ' (' + visti[f.nome] + ')'; }

    const conflitti = (m.conflicts || []).map((c, k) => ({ id: 'c' + k, nome: c.nome, anno: c.anno, att: c.attaccante, dif: c.difensore,
      assedi: (c.assedi || []).map(x => 's' + x).filter(x => perSid.has(+x.slice(1))), battaglie: (c.battaglie || []).map(b => ({ tipo: b.tipo, lat: b.lat, lon: b.lon })),
      effetti: c.effetti || [] }));
    const strade = (m.roads || []).map(r => ({ da: 's' + r.da, a: 's' + r.a, stato: r.stato, ponti: (r.ponti || []).length, trafori: (r.trafori || []).length }));
    const risorse = (m.resources || []).map((r, k) => { let v = null, vd = 1e9; for (const l of visibili) { const d = distKm(r, l, R); if (d < vd) { vd = d; v = l; } }
      return { id: 'r' + k, tipo: r.tipo, nota: r.nota, lat: r.lat, lon: r.lon, vicino: v && vd < 900 ? v.id : null, dist: Math.round(vd) }; });
    const storia = (m.history || []).map(h => ({ era: h.era, anno: h.year, testo: h.text }));

    const vista = m.vista || (luoghi.some(l => l.nascosto) ? 'master' : 'giocatore');
    if (vista !== 'master' && j.mondo) avvisi.push('Questo file è stato esportato in vista Giocatore: caverne e luoghi segreti non ci sono. Per averli, nel simulatore scegli «Master» prima di esportare.');

    return { fonte: { file: nomeFile || 'mappa.json', seme: j.seme ?? null, eta: j.eta_Ma ?? null, versione: j.versione_algoritmi || null, vista, importata: new Date().toISOString() },
      pianeta: { raggio: R, gravita: j.pianeta?.gravita ?? null, temp: j.pianeta?.temperatura_media_C ?? null }, maschera, rilievo, toponimi: topo,
      razze: (m.razze || []).map(r => ({ razza: r.razza, abitati: r.abitati, regni: r.regni != null ? r.regni : r.regni_vivi != null ? r.regni_vivi : 0, longevita: r.longevita_anni != null ? Math.round(r.longevita_anni) : null, profilo: r.profilo || null, colore: tinta(r.colore),
        sottorazze: (r.sottorazze || []).filter(s => s && s.nome).map(s => ({ chiave: s.chiave || null, nome: s.nome, natura: s.natura || null, tratti: s.tratti || '', abitati: s.abitati != null ? s.abitati : null, regni: s.regni_vivi != null ? s.regni_vivi : null, culla: s.culla && s.culla.massa_nome ? s.culla.massa_nome : null })) })), regni, luoghi, fiumi, conflitti, strade, risorse, storia,
      bruciate: (m.burned || []).length, avvisi };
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
    const rg = abitato ? regno(M, abitato.regno) : null, rel = (l, d) => l ? { id: l.id, nome: l.nome, tipo: l.tipo, km: Math.round(d), dir: direzione(l, p), segreto: !!l.nascosto } : null;
    const bio = !mare && M.rilievo && M.rilievo.b ? M.rilievo.biomi[M.rilievo.b.charCodeAt(cellaDi(M.rilievo, lat, lon)) - 65] || null : null;
    return { lat, lon, quota: qm == null ? null : Math.round(qm / 10) * 10, mare, costa, classe: cl, bioma: mare ? null : bio || (cl > 0 ? CLASSE_IT[cl] : mare === false ? 'costa' : null), stimato: !M.rilievo,
      terra: !mare && terra && td < 4500 ? terra.nome : null, monti: !mare && monti && md < 900 ? monti.nome : null, vicino: rel(vicino, vd), noto: rel(noto, nd), abitato: rel(abitato, ad),
      regno: rg ? { id: rg.id, nome: rg.nome, sottorazza: rg.sottorazza || null, razza: rg.razza || null, tinta: abitato.tinta || null } : null, fiume: fiume && fd < 80 ? { id: fiume.id, nome: fiume.nome, km: Math.round(fd) } : null };
  }

  // ---------- interrogazione ----------
  const perId = (M, id) => M ? (M.luoghi.find(l => l.id === id) || M.fiumi.find(f => f.id === id) || M.conflitti.find(c => c.id === id) || M.risorse.find(r => r.id === id) || null) : null;
  const regno = (M, id) => M && id != null ? M.regni.find(r => r.id === id) || null : null;

  // Elenco piatto per ricerca e filtri. Con master=false i luoghi nascosti non compaiono.
  function voci(M, master) {
    if (!M) return [];
    const out = [];
    for (const l of M.luoghi) { if (l.nascosto && !master) continue;
      const rg = regno(M, l.regno);
      out.push({ id: l.id, gruppo: l.tipo === 'ruin' ? 'rovine' : l.tipo === 'cave' ? 'caverne' : 'insediamenti', nome: l.nome, segreto: l.nascosto,
        sotto: [l.capitale ? 'capitale' : TIPO_IT[l.tipo], rg ? rg.nome : null, l.terra].filter(Boolean).join(' · '), lat: l.lat, lon: l.lon }); }
    for (const f of M.fiumi) out.push({ id: f.id, gruppo: 'fiumi', nome: f.nome, sotto: [kmTesto(f.lung).replace('circa ', '~'), f.mare ? 'sfocia in mare' : 'finisce in un lago', f.terra].filter(Boolean).join(' · '), lat: f.foce.lat, lon: f.foce.lon });
    for (const c of M.conflitti) { const b = c.battaglie[0] || perId(M, c.assedi[0]) || {}; out.push({ id: c.id, gruppo: 'conflitti', nome: c.nome, sotto: 'dall\'anno ' + c.anno + ' · ' + c.assedi.length + ' assedi, ' + c.battaglie.length + ' battaglie', lat: b.lat, lon: b.lon }); }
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
      righe.push([l.capitale ? 'Capitale' : TIPO_IT[l.tipo][0].toUpperCase() + TIPO_IT[l.tipo].slice(1), l.descr]);
      if (a.regno) righe.push(['Regno', a.regno.nome + ' (' + a.regno.profilo + ')']);
      if (l.sottorazza) righe.push(['Popolo', l.sottorazza + (l.natura ? ', natura ' + l.natura : '')]);
      if (l.stato !== 'active') righe.push(['Stato', STATO_IT[l.stato] || l.stato]);
      if (l.razzaOrig && l.razzaOrig !== l.razza && l.razzaOrig !== 'natura') righe.push(['Origine', 'fondato da ' + l.razzaOrig + ', oggi in mano a ' + l.razza]);
      if (l.terra || l.bioma) righe.push(['Territorio', [l.terra, l.monti, l.bioma, l.temp != null ? Math.round(l.temp) + ' °C di media' : null].filter(Boolean).join(' · ')]);
      if (a.fiume) righe.push(['Acqua', a.fiume.nome + (a.fiume.mare ? ', che sfocia in mare' : ', che finisce in un lago')]);
      for (const g of a.guerre) righe.push(['Guerra', g.c.nome + ' (dall\'anno ' + g.c.anno + ')' + (g.assediato ? ': questo luogo è stato assediato' : '')]);
      for (const s of a.strade) righe.push(['Strada', 'verso ' + s.verso.nome + (s.stato === 'attiva' ? '' : ' (INTERROTTA)') + (s.ponti ? ', ' + s.ponti + (s.ponti === 1 ? ' ponte' : ' ponti') : '') + (s.trafori ? ', ' + s.trafori + (s.trafori === 1 ? ' traforo' : ' trafori') : '')]);
      for (const v of a.vicini.slice(0, 3)) righe.push(['Vicino', v.l.nome + ': ' + kmTesto(v.km) + ' verso ' + v.dir]);
      for (const v of a.rovine.slice(0, 2)) righe.push(['Rovine', v.l.nome + ': ' + kmTesto(v.km) + ' verso ' + v.dir + ' (' + v.l.descr + ')']);
      for (const v of a.caverne) righe.push(['Segreto', v.l.nome + ': ' + kmTesto(v.km) + ' verso ' + v.dir + ' (' + v.l.descr + ')']);
      for (const c of l.cronaca) righe.push(['Cronaca', c]);
      return { titolo: l.nome, segreto: l.nascosto, righe };
    }
    if (id[0] === 'f') { righe.push(['Fiume', kmTesto(x.lung) + ', ' + (x.mare ? 'sfocia in mare' : 'finisce in un lago')]);
      const t = x.tocca.map(i => perId(M, i)).filter(l => l && (master || !l.nascosto)); if (t.length) righe.push(['Bagna', t.map(l => l.nome).join(', ')]);
      righe.push(['Nota', 'Il simulatore non dà un nome ai fiumi: questo è un nome di servizio, cambialo nella Lore se vuoi.']);
      return { titolo: x.nome, righe }; }
    if (id[0] === 'c') { const A = regno(M, x.att), D = regno(M, x.dif);
      righe.push(['Anno', String(x.anno)]); if (A) righe.push(['Attacca', A.nome]); if (D) righe.push(['Difende', D.nome]);
      const as = x.assedi.map(i => perId(M, i)).filter(Boolean); if (as.length) righe.push(['Assedi', as.map(l => l.nome + ' (' + (STATO_IT[l.stato] || l.stato) + ')').join(', ')]);
      if (x.battaglie.length) righe.push(['Battaglie', x.battaglie.length + ' (' + [...new Set(x.battaglie.map(b => b.tipo))].join(', ') + ')']);
      for (const h of M.storia.filter(h => (A && h.testo.includes(A.nome)) || (D && h.testo.includes(D.nome))).slice(-5)) righe.push(['Anno ' + h.anno, h.testo]);
      return { titolo: x.nome, righe }; }
    if (id[0] === 'r') { const v = perId(M, x.vicino); righe.push([x.tipo === 'miniera' ? 'Miniera' : 'Campi', x.nota || '']); if (v) righe.push(['Vicino a', v.nome + ' (' + kmTesto(x.dist) + ')']);
      return { titolo: (x.tipo === 'miniera' ? 'Miniera' : 'Campi') + (v ? ' presso ' + v.nome : ''), righe }; }
    return null;
  }

  function conteggi(M) {
    if (!M) return null;
    return { regni: M.regni.length, insediamenti: M.luoghi.filter(l => l.tipo !== 'ruin' && l.tipo !== 'cave').length, rovine: M.luoghi.filter(l => l.tipo === 'ruin').length,
      caverne: M.luoghi.filter(l => l.tipo === 'cave').length, fiumi: M.fiumi.length, conflitti: M.conflitti.length, risorse: M.risorse.length,
      interrotte: M.strade.filter(s => s.stato !== 'attiva').length, toponimi: M.toponimi.length };
  }

  const api = { importa, eMappaSimulatore, punto, quota, campo, gradi, voci, attorno, scheda, conteggi, perId, regno, forme, luogoForme, distKm, direzione, kmTesto, giorniTesto, TIPO_IT, STATO_IT };
  root.Lab = root.Lab || {}; root.Lab.Mappa = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
