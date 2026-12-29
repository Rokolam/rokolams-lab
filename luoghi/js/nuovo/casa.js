// Casa: prima chi ci vive, poi la struttura, poi porte e finestre. Misure in metri, il fronte sulla strada è in basso (y grande).
(function (root) {
  'use strict';
  const L = root.Luoghi, N = L.nuovo = L.nuovo || {};
  const A = 0.5, sn = v => Math.round(v / A) * A, r2 = v => Math.round(v * 100) / 100;
  // min: lato più corto; mq: da, a; prof: quanto può essere lunga e stretta
  const BASE = N.TIPI = {
    cucina: { nome: 'Cucina', min: 2.5, mq: [8, 17], acqua: 1, giorno: 1 }, soggiorno: { nome: 'Soggiorno', min: 3.5, mq: [15, 32], giorno: 1 }, pranzo: { nome: 'Sala da pranzo', min: 3, mq: [11, 20], giorno: 1 },
    bagno: { nome: 'Bagno', min: 1.5, mq: [4, 9.5], acqua: 1, snella: 3 }, matrimoniale: { nome: 'Camera matrimoniale', min: 3, mq: [12, 20], letti: 2, notte: 1 }, doppia: { nome: 'Camera a due letti', min: 2.5, mq: [10.5, 18], letti: 2, notte: 1 }, singola: { nome: 'Cameretta', min: 2.5, mq: [8, 13], letti: 1, notte: 1 },
    studio: { nome: 'Studio', min: 2.5, mq: [7.5, 15] }, lavanderia: { nome: 'Lavanderia', min: 1.5, mq: [4, 9], acqua: 1, snella: 3 }, coppia: { nome: '', min: 1.5, mq: [4, 10], snella: 4 }, ingresso: { nome: 'Ingresso', min: 2, mq: [5, 11], snella: 3 }, scala: { nome: 'Scala', min: 2.2, mq: [6, 14] }, officina: { nome: 'Laboratorio', min: 3, mq: [11, 24] }, dispensa: { nome: 'Dispensa', min: 1.5, mq: [4, 10], snella: 4 }, uscita: { nome: 'Uscita di servizio', min: 1.5, mq: [4, 9], snella: 4 }, guardaroba: { nome: 'Guardaroba', min: 1.5, mq: [4, 11], snella: 4 }, salotto: { nome: 'Salotto', min: 2.5, mq: [9, 22] }, ripostiglio: { nome: 'Ripostiglio', min: 1.5, mq: [3, 8], snella: 4 }, soffitta: { nome: 'Soffitta', min: 2.5, mq: [8, 42], snella: 4 }, deposito: { nome: 'Deposito', min: 2.5, mq: [8, 34], snella: 3.5 }, grande: { nome: 'Cucina e soggiorno', min: 4, mq: [20, 48], acqua: 1, giorno: 1 }
  };
  const ALTEZZA = 3, GRADINI = 17, PEDATA = 0.27;       // tre metri da pavimento a pavimento: 17 alzate da 17,6 cm

  // Il mondo scelto cambia nomi, misure e stanze; quello che non dice resta come sopra
  let TIPI = BASE, MO = null, EV = null;
  const monta = (m, e, n) => { MO = N.MONDI[m]; EV = N.EVENTI[e]; TIPI = {}; for (const src of [BASE, MO.tipi || {}, (EV || {}).tipi || {}]) for (const k in src) TIPI[k] = Object.assign({}, TIPI[k], src[k]); if (TIPI.rifugio) TIPI.rifugio.mq = [Math.max(6, 4.5 + n * 0.8), Math.max(14, 8 + n * 1.4)]; };

  // Un pezzo di fascia da riempire: le lunghezze seguono le superfici, poi si arrotondano al mezzo metro
  function riempi(r, lung, prof, tipi) {
    if (!tipi.length) return lung < 0.01 ? [] : null;
    const lo = tipi.map(t => { const T = TIPI[t]; return Math.max(T.min, Math.ceil(T.mq[0] / prof / A) * A, prof / (T.snella || 2)); }).map(v => Math.ceil(v / A - 1e-6) * A), hi = tipi.map((t, i) => Math.max(lo[i], Math.floor(TIPI[t].mq[1] / prof / A + 1e-6) * A)); let resto = lung - lo.reduce((a, b) => a + b, 0); if (resto < -0.01 || lung > hi.reduce((a, b) => a + b, 0) + 0.01) return null;
    for (const t of tipi) if (prof < TIPI[t].min) return null;
    const v = lo.slice(); let giri = 0; while (resto > 0.01 && giri++ < 400) { const p = tipi.map((t, i) => v[i] < hi[i] - 0.01 ? (hi[i] - v[i]) * (TIPI[t].giorno || TIPI[t].notte ? 2 : 1) : 0), s = p.reduce((a, b) => a + b, 0); let u = r() * s, i = 0; while (i < p.length - 1 && (u -= p[i]) > 0) i++; if (p[i] <= 0) continue; v[i] += A; resto -= A; }
    return resto > 0.01 ? null : v;
  }

  // Un tentativo intero. u corre lungo il corridoio, v lo attraversa. verso 'dritto': il corridoio parte dalla porta; 'traverso': corre dietro le stanze del fronte.
  function prova(r, o) {
    const piani = o.piani, unica = piani === 1 && !MO.solo && o.persone <= 4 && r.prob(MO.unica || (o.persone <= 2 ? 0.7 : 0.4)), pg = MO.programma(r.figlio('chi'), o.persone, piani, unica), { S, extra } = pg, verso = MO.solo || r.uno(['dritto', 'traverso']), scala = piani > 1;
    pg.tenuta = MO.tenuta; if (EV.programma) EV.programma(pg, piani, unica, r, o.persone); const pA = sn(r.reale(3, 5)), pB = unica ? 0 : sn(r.reale(3, 5)), c = unica ? sn(r.reale(4, 5.5)) : verso === 'dritto' ? (scala ? 2.5 : 1.5) : 1.5;
    if (pg.cima) { S[S.length - 1].push(pg.cima); if (o.persone === 1) for (let i = 1; i < piani; i++) if (!S[i].some(t => TIPI[t].notte)) { S[i].push(MO.deposito || 'studio'); break; } }
    // in una casa di una stanza grande la dispensa si apre lì dentro, senza anticamera
    if (unica) S.forEach((s, i) => { S[i] = s.map(t => t === 'coppia' ? 'dispensa' : t); });
    const mq = Math.max(...S.map(s => s.reduce((a, t) => a + (TIPI[t].mq[0] * 0.55 + TIPI[t].mq[1] * 0.45), 0))) + (verso === 'traverso' && !unica ? 7 + (scala ? 9 : 0) : 0), vuole = !unica && r.prob(0.6), vl = vuole ? sn(r.reale(2.5, 4.5)) : 0, lung = sn(mq / (pA + pB) + (vuole ? vl * 0.5 : 0) + r.reale(-0.6, 0.8));
    if (lung < 5 || lung > 17 || (unica && (lung * c < 20 || lung * c > 48 || lung > c * 2))) return null;
    // non tutte le case sono una scatola: un angolo resta fuori (portico, cortile) o manca solo di sopra (terrazzo)
    const vu = vuole ? { lato: r.uno(['A', 'B']), u: r.prob(0.5) ? 0 : lung - vl, l: vl, dal: piani > 1 && r.prob(0.5) ? 1 : 0 } : null;
    // la scala: accanto al corridoio che parte dalla porta, oppure in un vano suo sul retro
    let sc = null; if (scala) { if (verso === 'dritto') { const lu = 4.5; if (lung < lu + 2.6) return null; sc = { lato: r.uno(['A', 'B']), u: sn(r.reale(1.5, Math.max(1.5, lung - lu - 1))), l: lu, w: 1 }; } else { const pr = pA, l = 2.5; sc = { vano: 1, lato: 'A', u: r.prob(0.3) ? 0 : sn(r.reale(0, lung - l)), l, p: pr }; if (pr - MO.muro - 0.06 < 3.1) return null; } }
    // dove di sopra manca un pezzo il muro diventa esterno, spesso: la scala non ci sta contro
    if (sc && !sc.vano && vu && vu.lato === sc.lato && vu.u < sc.u + sc.l && sc.u < vu.u + vu.l) sc.lato = sc.lato === 'A' ? 'B' : 'A';
    const fine = []; let ing = null; if (verso === 'traverso' && !unica) { ing = { u: sn(r.reale(0, lung - 2.5)), l: r.uno([2, 2.5]) }; if (ing.u + ing.l > lung) return null; }
    const fissi = (lato, i) => { const f = []; if (sc && sc.vano && lato === 'A') f.push({ t: 'scala', u: sc.u, l: sc.l }); if (ing && lato === 'B' && i === 0) f.push({ t: 'ingresso', u: ing.u, l: ing.l }); if (vu && vu.lato === lato) f.push(i >= vu.dal ? { t: 'vuoto', u: vu.u, l: vu.l } : { t: 'taglio', u: vu.u === 0 ? vu.l : vu.u, l: 0 }); return f.sort((a, b) => a.u - b.u); };
    for (let i = 0; i < piani; i++) for (const s of ['A', 'B']) { const f = fissi(s, i); for (let k = 1; k < f.length; k++) if (f[k].u < f[k - 1].u + f[k - 1].l - 0.01) return null; }
    const out = [], gia = new Set(S.flat());
    for (let i = 0; i < piani; i++) {
      // i pezzi liberi delle due fasce
      const pezzi = []; for (const [lato, p] of [['A', pA], ['B', pB]]) { let da = 0; if (p) for (const f of fissi(lato, i).concat({ u: lung, l: 0, stop: 1 })) { if (f.u - da > 0.01) pezzi.push({ lato, p, u: da, l: f.u - da }); da = f.u + f.l; } }
      if (pezzi.some(q => q.l < 1.5)) return null;
      const lib = pezzi.reduce((a, q) => a + q.l * q.p, 0); let st = S[i].slice(), media = v => v.reduce((a, t) => a + (TIPI[t].mq[0] + TIPI[t].mq[1]) / 2, 0), ex = i === 0 ? extra : pg.sopra; for (const e of ex) if (media(st) < lib * 0.86 && st.length < 9 && !st.includes(e) && (e === 'ripostiglio' || !gia.has(e))) { st.push(e); gia.add(e); } if (i && !st.includes('deposito')) if (media(st) < lib * 0.86 && st.length < 9) st.push('deposito');
      let bene = null; for (let g = 0; g < 26 && !bene; g++) { const q = pezzi.map(z => ({ ...z, st: [] })), ord = r.mescola(st); let ok = true; for (const t of ord) { const liberi = q.filter(z => { const v = z.st.concat(t); return v.reduce((a, x) => a + Math.max(TIPI[x].min, TIPI[x].mq[0] / z.p, z.p / (TIPI[x].snella || 2)), 0) <= z.l + 0.01; }); if (!liberi.length) { ok = false; break; } liberi.sort((a, b) => (b.l - b.st.reduce((s, x) => s + TIPI[x].mq[0] / b.p, 0)) - (a.l - a.st.reduce((s, x) => s + TIPI[x].mq[0] / a.p, 0))); (r.prob(0.7) ? liberi[0] : r.uno(liberi)).st.push(t); }
        if (!ok) continue; if (st.includes('coppia') && !q.some(z => z.st.includes('coppia') && z.st.includes('cucina'))) continue; for (const z of q) { z.st = r.mescola(z.st); { const a = z.st.indexOf('coppia'), c = z.st.indexOf('cucina'); if (a >= 0 && c >= 0 && Math.abs(a - c) > 1) { z.st.splice(a, 1); const k = z.st.indexOf('cucina'); z.st.splice(k + (r.prob(0.5) ? 1 : 0), 0, 'coppia'); } } { const k = z.st.indexOf('rifugio'), g0 = z.u < 0.01 || (vu && vu.lato === z.lato && Math.abs(vu.u + vu.l - z.u) < 0.01), g1 = z.u + z.l > lung - 0.01 || (vu && vu.lato === z.lato && Math.abs(z.u + z.l - vu.u) < 0.01), n = z.st.length; if (k >= 0 && ((k === 0 && g0) || (k === n - 1 && g1))) { const posti = [...Array(n).keys()].filter(i => !(i === 0 && g0) && !(i === n - 1 && g1)); if (!posti.length) { ok = false; break; } const i = r.uno(posti); [z.st[k], z.st[i]] = [z.st[i], z.st[k]]; const a = z.st.indexOf('coppia'), c = z.st.indexOf('cucina'); if (a >= 0 && c >= 0 && Math.abs(a - c) > 1) { ok = false; break; } } } z.v = riempi(r, z.l, z.p, z.st); if (!z.v) { ok = false; break; } } if (ok) bene = q; }
      if (!bene) return null; const cel = []; for (const z of bene) { let u = z.u; z.st.forEach((t, k) => { cel.push({ t, lato: z.lato, u, l: z.v[k] }); u += z.v[k]; }); } for (const lato of ['A', 'B']) for (const f of fissi(lato, i)) if (f.t !== 'taglio') cel.push({ t: f.t, lato, u: f.u, l: f.l }); out.push(cel);
    }
    const ali = []; if (piani === 1 && !MO.solo && r.prob(0.7)) { const c0 = out[0].filter(q => !['vuoto', 'scala', 'ingresso', 'coppia', 'bagno', 'wc', 'rifugio', 'cisterna'].includes(q.t) && !(q.lato === 'B' && verso === 'traverso') && (q.u < 0.01 || q.u + q.l > lung - 0.01) && q.l >= 2.5); for (const q of r.mescola(c0)) { if (ali.length && r.prob(0.5)) break; const p = q.lato === 'A' ? pA : pB, T = TIPI[q.t], e = [3, 2.5, 2, 1.5, 1].filter(v => (p + v) * q.l <= T.mq[1] * 1.05 && Math.max(q.l, p + v) / Math.min(q.l, p + v) <= Math.min(1.9, T.snella || 2) && Math.min(q.l, p + v) <= 5.5); if (e.length) ali.push(Object.assign(q, { ala: r.uno(e.slice(0, 2)) })); } }
    return { verso, pA, pB, c, lung, sc, ing, vu, unica, ali: ali.length, eA: Math.max(0, ...ali.filter(q => q.lato === 'A').map(q => q.ala)), eB: Math.max(0, ...ali.filter(q => q.lato === 'B').map(q => q.ala)), piani: out };
  }

  // Da fasce a rettangoli veri: specchi compresi
  function posa(r, q) {
    const tot = q.pA + q.c + q.pB + q.eA + q.eB, W = q.verso === 'dritto' ? tot : q.lung, D = q.verso === 'dritto' ? q.lung : tot, sx = r.prob(0.5);
    const rett = (u, l, v0, p) => { const v = v0 + q.eA; let x, y, w, h; if (q.verso === 'dritto') { x = v; w = p; h = l; y = D - u - l; } else { x = u; w = l; y = v; h = p; } if (sx) x = W - x - w; return { x: r2(x), y: r2(y), w: r2(w), h: r2(h) }; };
    const P = q.piani.map((cel, i) => { const z = []; const agg = (t, R, o) => { const s = Object.assign({ id: i + '.' + z.length, tipo: t, nome: (TIPI[t] || {}).nome || t, piano: i, r: R }, o); z.push(s); return s; };
      agg(q.unica ? 'grande' : 'corridoio', rett(0, q.lung, q.pA, q.c), q.unica ? {} : { nome: q.verso === 'dritto' && i === 0 ? (MO.passaggio || 'Ingresso') : i ? 'Pianerottolo' : 'Corridoio', passa: true });
      for (const c of cel) { if (c.t === 'vuoto') continue; const dentro = c.lato === 'A' ? [-(c.ala || 0), q.pA + (c.ala || 0)] : [q.pA + q.c, q.pB + (c.ala || 0)]; if (c.t === 'coppia') { const p = dentro[1], a = Math.max(1.5, Math.min(2, sn(p / 2))), i0 = c.lato === 'A' ? dentro[0] + p - a : dentro[0], f0 = c.lato === 'A' ? dentro[0] : dentro[0] + a; agg(i === 0 && q.piani.length > 1 && !MO.wc ? 'wc' : 'ripostiglio', rett(c.u, c.l, i0, a), { nome: i === 0 && q.piani.length > 1 && !MO.wc ? 'Gabinetto' : TIPI.ripostiglio.nome, cieco: true }); agg('dispensa', rett(c.u, c.l, f0, p - a), { nome: 'Dispensa' }); } else agg(c.t, rett(c.u, c.l, dentro[0], dentro[1]), c.t === 'scala' ? { passa: true } : {}); }
      return { liv: i, stanze: z, porte: [], finestre: [], arredi: [] }; });
    let sc = null; if (q.sc) { if (q.sc.vano) { const H_ = { piani: P, muro: MO.muro }; let R = rett(q.sc.u, q.sc.l, 0, q.pA); for (const F of P) { const b = N.netto(H_, F.stanze.find(z => z.tipo === 'scala')), x0 = Math.max(R.x, b.x), y0 = Math.max(R.y, b.y); R = { x: r2(x0), y: r2(y0), w: r2(Math.min(R.x + R.w, b.x + b.w) - x0), h: r2(Math.min(R.y + R.h, b.y + b.h) - y0) }; } sc = { forma: 'U', r: R }; } else { const v = q.sc.lato === 'A' ? q.pA : q.pA + q.c - q.sc.w; sc = { forma: 'I', r: rett(q.sc.u, q.sc.l, v, q.sc.w), sale: 'su' }; } }
    if (sc) { const v = sc.r.h >= sc.r.w; if (sc.forma === 'I') sc.piede = q.verso === 'dritto' ? 1 : 0;   // si sale voltando le spalle alla porta: il primo gradino è dalla parte dell'ingresso
      else { const k = P[0].stanze[0].r; sc.apre = v ? (k.y > sc.r.y ? 'giu' : 'su') : (k.x > sc.r.x ? 'destra' : 'sinistra'); } }
    return { W, D, muro: MO.muro, verso: q.verso, unica: q.unica, vuoto: q.vu, piani: P, scala: sc, fasce: q };
  }

  // ---------- muri in comune ----------
  const tocca = N.tocca = (a, b) => { const e = 1e-6; if (Math.abs(a.x + a.w - b.x) < e || Math.abs(b.x + b.w - a.x) < e) { const y0 = Math.max(a.y, b.y), y1 = Math.min(a.y + a.h, b.y + b.h); if (y1 - y0 > e) return { dir: 'v', c: Math.abs(a.x + a.w - b.x) < e ? b.x : a.x, da: y0, a: y1 }; } if (Math.abs(a.y + a.h - b.y) < e || Math.abs(b.y + b.h - a.y) < e) { const x0 = Math.max(a.x, b.x), x1 = Math.min(a.x + a.w, b.x + b.w); if (x1 - x0 > e) return { dir: 'o', c: Math.abs(a.y + a.h - b.y) < e ? b.y : a.y, da: x0, a: x1 }; } return null; };
  // muri verso fuori: si cerca a mezzi metri che cosa c'è dall'altra parte, così vale per ogni forma
  const pieno = N.pieno = (P, x, y) => P.stanze.some(z => x > z.r.x && x < z.r.x + z.r.w && y > z.r.y && y < z.r.y + z.r.h);
  const esterni = N.esterni = (h, z) => { const P = h.piani[z.piano], R = z.r, v = [], q = A / 2; for (const [lato, dir, c, da, a, dx, dy] of [['dietro', 'o', R.y, R.x, R.x + R.w, 0, -q], ['fronte', 'o', R.y + R.h, R.x, R.x + R.w, 0, q], ['sinistra', 'v', R.x, R.y, R.y + R.h, -q, 0], ['destra', 'v', R.x + R.w, R.y, R.y + R.h, q, 0]]) { let s = null; for (let u = da; u < a - 1e-6; u += A) { const libero = dir === 'o' ? !pieno(P, u + q, c + dy) : !pieno(P, c + dx, u + q); if (libero) { if (!s) { s = { lato, dir, c, da: u, a: u }; v.push(s); } s.a = r2(Math.min(a, u + A)); } else s = null; } } return v.filter(s => s.a - s.da > 0.01); };

  function aperture(r, h) {
    for (const P of h.piani) {
      const Z = P.stanze, cor = Z[0], di = t => Z.filter(z => z.tipo === t), porta = (a, b, m, o) => { o = Object.assign({ l: 0.8, tipo: 'porta' }, o); let da = m.da + 0.15, fi = m.a - 0.15; for (const z of [a, b]) if (z && N.netto) { const R = N.netto(h, z), [i0, i1] = m.dir === 'v' ? [R.y, R.y + R.h] : [R.x, R.x + R.w]; da = Math.max(da, r2(i0 + 0.05)); fi = Math.min(fi, r2(i1 - 0.05)); } if (o.evita) { const [e0, e1] = o.evita; if (e0 - da >= fi - e1) fi = Math.min(fi, e0 - 0.1); else da = Math.max(da, e1 + 0.1); } if (fi - da < o.l - 0.01) { o.l = Math.max(0.7, r2(fi - da)); if (fi - da < 0.69) return null; } const k = o.dove === undefined ? r.uno([0, 0, 1, 1, 0.5]) : o.dove, p = da + (fi - da - o.l) * k; const q = { a: a.id, b: b ? b.id : null, dir: m.dir, c: m.c, da: r2(p), l: o.l, tipo: o.tipo, cardine: k <= 0.5 ? 0 : 1, perche: o.perche }; P.porte.push(q); return q; };
      const S = h.scala && h.scala.forma === 'I' ? h.scala.r : null, evita = m => { if (!S) return null; const su = m.dir === 'v' ? (Math.abs(m.c - S.x) < 1e-6 || Math.abs(m.c - S.x - S.w) < 1e-6) && [S.y, S.y + S.h] : (Math.abs(m.c - S.y) < 1e-6 || Math.abs(m.c - S.y - S.h) < 1e-6) && [S.x, S.x + S.w]; return su && su[1] > m.da && su[0] < m.a ? su : null; };
      for (const z of Z) { if (z === cor) continue; if (z.tipo === 'dispensa') { const cu = [...di('cucina'), ...di('grande'), ...di('ripostiglio')].find(q => tocca(q.r, z.r)); const m = cu && tocca(cu.r, z.r); if (!m || !porta(z, cu, m, { l: 0.7 })) return false; continue; }
        if (z.tipo === 'stalla' && !EV.stalla_dentro) continue;                 // le bestie entrano solo da fuori; se fuori è pericoloso si governano da dentro
        const m = tocca(z.r, cor.r); if (!m) return false; const largo = ['soggiorno', 'ingresso', 'scala'].includes(z.tipo) && !(MO.tenuta && z.tipo !== 'scala') && !(EV.chiuso && z.tipo !== 'scala'), ok = porta(z, cor, m, largo ? { l: z.tipo === 'soggiorno' ? 1.4 : Math.min(1.6, r2(m.a - m.da - 0.4)), tipo: 'varco', evita: evita(m), dove: z.tipo === 'soggiorno' ? undefined : 0.5 } : { l: ['wc', 'bagno', 'ripostiglio', 'lavanderia'].includes(z.tipo) ? 0.7 : 0.8, evita: evita(m), perche: z.tipo === 'stalla' ? 'le bestie si governano da dentro: fuori non si va' : undefined }); if (!ok) return false; if (z.tipo === 'soggiorno' && ok.l < 1.1) ok.tipo = 'porta'; }
      // la cucina parla con la stanza dove si mangia
      { const cu = di('cucina')[0], man = di('pranzo')[0] || di('soggiorno')[0]; if (cu && man) { const m = tocca(cu.r, man.r); if (m && m.a - m.da > 1.3) porta(cu, man, m, { l: 0.9, perche: 'i piatti vanno a tavola senza passare dal corridoio' }); } }
      // l'ingresso di casa, e una porta sul retro per la cucina
      if (P.liv === 0) { const f = h.verso === 'dritto' || h.unica ? cor : di('ingresso')[0], e = esterni(h, f).find(q => q.lato === 'fronte'); if (!e) return false; const lb = h.verso === 'dritto' && S && S.y + S.h > h.D - 1.2 ? [S.x, S.x + S.w] : null; if (!porta(f, null, e, { l: 1, tipo: 'ingresso', dove: 0.5, evita: h.verso === 'dritto' && S ? [S.x, S.x + S.w] : null, perche: 'la porta di casa guarda la strada' })) return false;
        const cu = di(MO.tenuta ? 'uscita' : 'cucina')[0] || cor, ec = esterni(h, cu).filter(q => q.lato !== 'fronte' || MO.tenuta).sort((a, b) => ['dietro', 'sinistra', 'destra', 'fronte'].indexOf(a.lato) - ['dietro', 'sinistra', 'destra', 'fronte'].indexOf(b.lato))[0]; if (ec) porta(cu, null, ec, { l: 0.9, tipo: 'servizio', dove: r.uno([0, 1]), perche: MO.tenuta ? 'il portello fuori si apre solo se quello dentro è chiuso' : 'dalla cucina si esce verso l\'orto e la legna' }); else if (MO.tenuta) return false;
        for (const t of ['stalla', 'officina', 'rimessa']) for (const z of di(t)) { const e = esterni(h, z).sort((a, b) => (b.a - b.da) - (a.a - a.da))[0]; if (e && (t !== 'officina' || EV.officina)) porta(z, null, e, { l: Math.min(t === 'stalla' ? 1.4 : 2.4, r2(e.a - e.da - 1)), tipo: 'portone', dove: 0.5, perche: t === 'stalla' ? 'gli animali entrano ed escono senza passare per la casa' : 'ci passa un mezzo' }); } if (di('stalla').some(z => !P.porte.some(q => q.a === z.id))) return false; }
      if (N.ante && !MO.tenuta && !N.ante(h, P, true)) return false;
      // finestre: almeno un ottavo del pavimento dove si vive, piccole dove basta l'aria
      const FI = { grande: [1.4, 1 / 9], cucina: [1.2, 1 / 9], soggiorno: [1.4, 1 / 8], pranzo: [1.4, 1 / 8], matrimoniale: [1.2, 1 / 8], doppia: [1.2, 1 / 8], singola: [1, 1 / 8], studio: [1.2, 1 / 8], officina: [1.2, 1 / 9], bagno: [0.6, 0], lavanderia: [0.6, 0], dispensa: [0.4, 0], ingresso: [0, 0], scala: [0.8, 0], corridoio: [0.8, 0], wc: [0, 0], ripostiglio: [0, 0], uscita: [0, 0], guardaroba: [0, 0], salotto: [1.2, 1 / 9] };
      Object.assign(FI, MO.fin || {}, EV.fin || {});
      for (const z of Z) { const [lar, quota] = FI[z.tipo] || [0, 0]; if (!lar) continue; const E = esterni(h, z); if (!E.length) { if (z.tipo === 'corridoio') continue; return false; } let serve = quota * z.r.w * z.r.h; const lati = z.tipo === 'corridoio' ? E.filter(e => e.lato !== 'fronte' || h.verso !== 'dritto' || P.liv > 0) : E.slice().sort((a, b) => (b.a - b.da) - (a.a - a.da)); let messe = 0;
        for (const e of lati) { const lu = e.a - e.da, occ = P.porte.filter(q => q.dir === e.dir && Math.abs(q.c - e.c) < 1e-6 && q.b === null).map(q => [q.da - 0.2, q.da + q.l + 0.2]); if (S && z.tipo === 'corridoio' && (e.dir === 'o' ? [S.y, S.y + S.h].some(y => Math.abs(y - e.c) < 0.3) : [S.x, S.x + S.w].some(x => Math.abs(x - e.c) < 0.3))) occ.push(e.dir === 'o' ? [S.x, S.x + S.w] : [S.y, S.y + S.h]); const k = Math.max(1, Math.min(3, Math.floor(lu / (lar + 1.1)), quota ? Math.ceil(serve / (lar * 1.3)) || 1 : 1)); if (messe && serve <= 0 && !(quota && r.prob(0.45))) break; for (let i = 0; i < k; i++) { const c = e.da + lu * (i + 0.5) / k; let p = null; for (const s of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6]) { const a = c + s - lar / 2; if (a < e.da + 0.25 || a + lar > e.a - 0.25) continue; if (occ.some(([m, n]) => a < n && a + lar > m)) continue; p = a; break; } if (p === null) continue; occ.push([p - 0.4, p + lar + 0.4]); P.finestre.push({ di: z.id, dir: e.dir, c: e.c, da: r2(p), l: lar, lato: e.lato, piccola: lar < 0.7 }); messe++; serve -= lar * 1.3; } if (!quota) break; }
        if (quota && serve > 0.35) return false; if (z.tipo !== 'corridoio' && !messe) return false; }
    }
    return true;
  }

  // ---------- quanto è buona ----------
  function giudizio(h) {
    let v = 0; const P0 = h.piani[0].stanze, di = (P, t) => P.stanze.filter(z => z.tipo === t), ce = z => [z.r.x + z.r.w / 2, z.r.y + z.r.h / 2], so_ = h.piani[0].stanze[0], d = (a, b) => Math.abs(ce(a)[0] - ce(b)[0]) + Math.abs(ce(a)[1] - ce(b)[1]);
    if (h.unica) { for (const z of P0) { const s = Math.max(z.r.w, z.r.h) / Math.min(z.r.w, z.r.h); if (!z.cieco) v -= Math.max(0, s - 1.5) * 2.5; } return v + 2; }
    const cu = di(h.piani[0], 'cucina')[0], so = di(h.piani[0], 'soggiorno')[0] || cu, pr = di(h.piani[0], 'pranzo')[0], m = tocca(cu.r, (pr || so).r); if (so !== cu) v += m && m.a - m.da > 1.3 ? 8 : -6; if (pr && tocca(pr.r, so.r)) v += 2;
    if (cu.r.y < 1e-6) v += 3; if (so.r.y + so.r.h > h.D - 1e-6) v += 2;                          // cucina verso l'orto, soggiorno verso la strada
    for (const P of h.piani) { const N_ = P.stanze.filter(z => TIPI[z.tipo] && TIPI[z.tipo].notte), G = P.stanze.filter(z => TIPI[z.tipo] && TIPI[z.tipo].giorno), B = di(P, 'bagno'); for (const c of N_) { if (B.length) v -= Math.min(...B.map(b => d(b, c))) * 0.35; for (const g of G) { const t = tocca(c.r, g.r); if (t) v -= 1.5; } } for (const z of P.stanze) { const s = Math.max(z.r.w, z.r.h) / Math.min(z.r.w, z.r.h); if (!z.passa && !z.cieco) v -= Math.max(0, s - 1.5) * 2.5; } }
    if (h.piani.length === 1) { const f = P0[0], b = P0.filter(z => (TIPI[z.tipo] || {}).notte), g = P0.filter(z => (TIPI[z.tipo] || {}).giorno), in_ = h.piani[0].porte.find(q => q.tipo === 'ingresso'), dp = z => Math.abs(ce(z)[0] - (in_.da + 0.5)) + Math.abs(ce(z)[1] - h.D); const mb = b.reduce((a, z) => a + dp(z), 0) / Math.max(1, b.length), mg = g.reduce((a, z) => a + dp(z), 0) / g.length; v += Math.max(-6, Math.min(6, (mb - mg) * 1.2)); }
    return v;
  }
  // chi sta al riparo sta in mezzo alla casa, non in un angolo
  // l'acqua sta in colonna: ogni bagno di sopra ha sotto un'altra stanza con l'acqua
  const colonna = h => h.piani.slice(1).every((P, i) => P.stanze.filter(z => (TIPI[z.tipo] || {}).acqua).every(z => h.piani[i].stanze.some(s => ((TIPI[s.tipo] || {}).acqua || s.tipo === 'wc') && Math.min(z.r.x + z.r.w, s.r.x + s.r.w) - Math.max(z.r.x, s.r.x) > 0.9 && Math.min(z.r.y + z.r.h, s.r.y + s.r.h) - Math.max(z.r.y, s.r.y) > 0.9)));

  N.casa = function (seme, o) {
    o = Object.assign({ persone: 4, piani: 2, mondo: 'moderno', evento: 'niente' }, o); monta(o.mondo, o.evento, o.persone); const r = L.caso('casa:' + seme + ':' + o.persone + ':' + o.piani + ':' + o.mondo + ':' + o.evento); const tutte = []; let buone = 0;
    for (let g = 0; g < (buone ? 900 : 20000) && buone < 16; g++) { const rr = r.figlio('t' + g), q = prova(rr, o); if (!q) continue; const h = posa(rr, q); if (!colonna(h)) continue; { const f = h.piani[0].stanze.find(z => z.tipo === 'rifugio'); if (f && (new Set(esterni(h, f).map(e => e.lato)).size > 1 || h.piani[0].stanze.some(z => ['ingresso', 'uscita'].includes(z.tipo) && MO.tenuta && tocca(z.r, f.r)))) continue; const st = h.piani[0].stanze.find(z => z.tipo === 'stalla'); if (st && h.piani[0].stanze.some(z => ['dispensa', 'cisterna'].includes(z.tipo) && tocca(z.r, st.r))) continue; if (MO.tenuta) { const u = h.piani[0].stanze.find(z => z.tipo === 'uscita'); if (!u || !esterni(h, u).some(e => e.lato !== 'fronte')) continue; } } if (!aperture(rr, h)) continue; if (EV.dopo) EV.dopo(rr, h, o); if (N.arreda && !N.arreda(rr, h, o)) continue; if (EV.fine) EV.fine(rr, h, o); Object.assign(h, { tipo: 'casa', persone: o.persone, mondo: o.mondo, evento: o.evento, seme, voto: giudizio(h), giro: g });
      if (N.verificaCasa && N.verificaCasa(h).length) continue; buone++; tutte.push(h); }
    const meglio = tutte.sort((a, b) => b.voto - a.voto)[0] || null;
    if (meglio) meglio.buone = buone; return meglio;
  };
  Object.assign(N, { ALTEZZA, GRADINI, PEDATA });
  if (typeof module !== 'undefined') module.exports = N;
})(typeof globalThis !== 'undefined' ? globalThis : this);
