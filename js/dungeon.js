// Rokolam's Lab: generatore procedurale di dungeon di zona.
// Nessuna dipendenza e nessun DOM: gira anche in Node (test/prova-dungeon.cjs). Tutto esce da un seme: stesso seme e stessi parametri, stessa mappa.
// Ogni ambiente ha geometria e regole sue (non una tavolozza diversa): stanze e corridoi al chiuso, radure e sentieri all'aperto,
// bacini con secche, relitti e correnti in acqua, grotte ad automa cellulare, complessi crollati, avamposti cintati.
(function (root) {
  'use strict';
  const Lab = root.Lab = root.Lab || {};
  const VERSIONE = 1;
  const T = { MURO: 0, PAV: 1, CORR: 2, PORTA: 3, SEGRETA: 4, ERBA: 5, BOSCO: 6, ROCCIA: 7, ACQUA: 8, SECCA: 9, MACERIE: 10, RELITTO: 11, BANCHINA: 12, COPERTURA: 13, CORRENTE: 14, CRESTA: 15 };
  //                 MURO PAV CORR PORTA SEGR ERBA BOSCO ROCC ACQUA SECCA MACER RELIT BANCH COPER CORRE CRESTA
  const COSTO =     [0,   1,  1,   1.5,  2,   1,   2.2,  0,   3.5,  1.8,  2.2,  1.2,  1,    0,    5,    1.6];   // 0 = non si passa
  const CIECO =     [1,   0,  0,   1,    1,   0,   1,    1,   0,    0,    0,    0,    0,    0,    0,    0];     // ferma la linea di vista
  const RIPARO =    [0,   0,  0,   0,    0,   0,   1,    1,   0,    0,    1,    0,    0,    1,    0,    0];     // copertura per chi ci sta accanto
  const F_NUOTO = 1, F_CORRENTE = 2, F_PORTA = 4, F_SEGRETA = 8, F_DIFFICILE = 16;
  const BANDIERA =  [0,   0,  0,   F_PORTA, F_SEGRETA, 0, F_DIFFICILE, 0, F_NUOTO, 0, F_DIFFICILE, 0, 0, 0, F_NUOTO | F_CORRENTE, 0];
  const METRI = 1.5;   // lato di un quadretto
  // Piu' piani: solo dove c'e' un «sotto» (sotterranei e complessi murati). All'aperto, negli avamposti e in acqua il piano resta uno.
  const FORMATO = 1;   // versione del formato del JSON esportato: sale solo quando la struttura cambia
  const MAX_PIANI = 6, SOTTO = { chiuso: 1, rovine: 1, caverna: 1, fluviale: 1 };
  const ammettePiani = amb => !!SOTTO[amb];
  const pianiDi = par => par && ammettePiani(par.ambiente) ? Math.max(1, Math.min(MAX_PIANI, par.piani | 0 || 1)) : 1;

  const AMBIENTI = [
    ['aperto', "All'aperto", 'Radure, sentieri, creste, boschi che coprono e linee di vista lunghe.'],
    ['chiuso', 'Al chiuso', 'Stanze, corridoi, porte, strozzature e sale con colonne.'],
    ['acqua', 'In acqua', 'Bacino con banchina, secche, relitti, correnti e una sala sommersa.'],
    ['caverna', 'Caverna', 'Grotta naturale: camere, cunicoli, passaggi stretti.'],
    ['fluviale', 'Caverna fluviale', 'Grotta attraversata da un corso d\'acqua, con guadi.'],
    ['rovine', 'Rovine', 'Complesso crollato a cielo aperto: muri sfondati, macerie, cortili.'],
    ['avamposto', 'Avamposto', 'Recinto con edifici in mezzo al terreno aperto: dentro e fuori insieme.']];
  const TAGLIE = { piccolo: [44, 30, 5], medio: [60, 40, 8], grande: [76, 52, 11] };
  const STRATI = [['fantasy', 'Fantasy'], ['storico', 'Storico'], ['dark', 'Dark'], ['industriale', 'Industriale / Steampunk'], ['moderno', 'Moderno'], ['postapo', 'Post-apocalittico']];
  const TECNICO = { industriale: 1, moderno: 1, postapo: 1 };

  // ---------- caso con seme ----------
  const hash = s => { let h = 2166136261 >>> 0; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  function prng(seme) {
    const base = (typeof seme === 'number' ? seme : hash(seme)) >>> 0; let a = base;
    const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.int = n => Math.floor(f() * n); f.tra = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)); f.prob = p => f() < p; f.scegli = arr => arr[Math.floor(f() * arr.length)];
    f.figlio = eti => prng(hash(base + ':' + eti));   // un flusso per ogni sistema: aggiungere un tiro al bottino non rimescola la pianta
    return f;
  }
  // Rumore di valore su reticolo, interpolato: da 0 a 1.
  function rumore(r, W, H, passo) {
    const gw = Math.ceil(W / passo) + 2, gh = Math.ceil(H / passo) + 2, g = new Float32Array(gw * gh); for (let i = 0; i < g.length; i++) g[i] = r();
    const out = new Float32Array(W * H), s = t => t * t * (3 - 2 * t);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const fx = x / passo, fy = y / passo, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = s(fx - x0), ty = s(fy - y0);
      const a = g[y0 * gw + x0], b = g[y0 * gw + x0 + 1], c = g[(y0 + 1) * gw + x0], d = g[(y0 + 1) * gw + x0 + 1]; out[y * W + x] = (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty; }
    return out;
  }

  // ---------- attrezzi di griglia ----------
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function Mucchio() { const a = []; return { n: () => a.length,
    metti(k, v) { a.push([k, v]); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } },
    togli() { const top = a[0], ult = a.pop(); if (a.length) { a[0] = ult; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; } }; }
  // Cammino di costo minimo tra due celle; costo(i) <= 0 vuol dire chiuso. Restituisce le celle, o null.
  function cammino(W, H, da, a, costo) {
    const d = new Float64Array(W * H).fill(1e9), prec = new Int32Array(W * H).fill(-1), m = Mucchio(); d[da] = 0; m.metti(0, da);
    while (m.n()) { const [k, u] = m.togli(); if (k > d[u]) continue; if (u === a) break; const ux = u % W, uy = (u - ux) / W;
      for (const [dx, dy] of D4) { const x = ux + dx, y = uy + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue; const v = y * W + x, c = v === a ? 1 : costo(v); if (c <= 0) continue; if (d[u] + c < d[v]) { d[v] = d[u] + c; prec[v] = u; m.metti(d[v], v); } } }
    if (d[a] >= 1e9) return null; const out = []; for (let v = a; v !== -1; v = prec[v]) out.push(v); return out.reverse();
  }
  function retta(W, a, b) { let x0 = a % W, y0 = (a - x0) / W; const x1 = b % W, y1 = (b - x1) / W, dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx - dy; const out = [];
    out.push(y0 * W + x0); while (x0 !== x1 || y0 !== y1) { const e2 = 2 * e; if (e2 > -dy && x0 !== x1) { e -= dy; x0 += sx; out.push(y0 * W + x0); } if (e2 < dx && y0 !== y1) { e += dx; y0 += sy; out.push(y0 * W + x0); } } return out; }   // passi solo orizzontali o verticali: quello che si scava e' percorribile
  // Albero minimo tra punti piu' qualche arco in piu', per avere anelli e non solo vicoli ciechi.
  function rete(r, pti, extra) {
    const n = pti.length, dist = (i, j) => Math.hypot(pti[i][0] - pti[j][0], pti[i][1] - pti[j][1]), dentro = [0], archi = [];
    while (dentro.length < n) { let best = null, bd = 1e9; for (const i of dentro) for (let j = 0; j < n; j++) if (!dentro.includes(j)) { const d = dist(i, j); if (d < bd) { bd = d; best = [i, j]; } } archi.push(best); dentro.push(best[1]); }
    const ha = (i, j) => archi.some(e => (e[0] === i && e[1] === j) || (e[0] === j && e[1] === i));
    for (let i = 0; i < n; i++) { const vic = []; for (let j = 0; j < n; j++) if (j !== i) vic.push([dist(i, j), j]); vic.sort((p, q) => p[0] - q[0]); for (const [, j] of vic.slice(0, 2)) if (i < j && !ha(i, j) && r.prob(extra)) archi.push([i, j]); }
    return archi;
  }
  const zonaDa = (tipo, celle, altro) => Object.assign({ tipo, celle }, altro || {});

  // ---------- al chiuso: stanze, corridoi, porte ----------
  function chiuso(r, W, H, n, conSegreto, interno) {   // interno: piano sotto il primo, senza uscita verso l'esterno (ci si arriva dalla scala)
    const c = new Uint8Array(W * H), stanze = [], nSale = n >= 7 ? 2 : 1;
    for (let prove = 0; stanze.length < n && prove < 900; prove++) {
      const sala = stanze.length < nSale, w = sala ? r.tra(9, 13) : r.tra(4, 8), h = sala ? r.tra(6, 9) : r.tra(3, 6), x = r.tra(3, W - w - 4), y = r.tra(3, H - h - 4);
      if (stanze.some(s => x - 3 < s.x + s.w && x + w + 3 > s.x && y - 3 < s.y + s.h && y + h + 3 > s.y)) continue;
      stanze.push({ x, y, w, h, sala, cx: x + (w >> 1), cy: y + (h >> 1), porte: [], grado: 0 });
    }
    const anello = new Uint8Array(W * H);
    for (const s of stanze) { for (let y = s.y - 1; y <= s.y + s.h; y++) for (let x = s.x - 1; x <= s.x + s.w; x++) anello[y * W + x] = 1; for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) c[y * W + x] = T.PAV; }
    // porta sul lato di A che guarda verso (tx, ty): cella sull'anello e cella appena fuori
    const porta = (s, tx, ty) => { const dx = tx - s.cx, dy = ty - s.cy, lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      if (Math.abs(dx) * s.h >= Math.abs(dy) * s.w) { const x = dx > 0 ? s.x + s.w : s.x - 1, y = lim(ty + r.tra(-1, 1), s.y, s.y + s.h - 1); return [y * W + x, y * W + x + (dx > 0 ? 1 : -1)]; }
      const y = dy > 0 ? s.y + s.h : s.y - 1, x = lim(tx + r.tra(-1, 1), s.x, s.x + s.w - 1); return [y * W + x, (y + (dy > 0 ? 1 : -1)) * W + x]; };
    const costo = i => { const x = i % W, y = (i - x) / W; if (x < 1 || y < 1 || x > W - 2 || y > H - 2 || anello[i]) return 0; return c[i] === T.CORR ? 0.55 : 1; };
    const archi = rete(r.figlio('rete'), stanze.map(s => [s.cx, s.cy]), 0.3);
    for (const [i, j] of archi) { const A = stanze[i], B = stanze[j], [pa, fa] = porta(A, B.cx, B.cy), [pb, fb] = porta(B, A.cx, A.cy), via = cammino(W, H, fa, fb, costo); if (!via) continue;
      for (const v of via) c[v] = T.CORR; c[pa] = T.PORTA; c[pb] = T.PORTA; A.porte.push(pa); B.porte.push(pb); A.grado++; B.grado++; }
    // ingresso: la stanza piu' vicina a un bordo, con un corridoio che esce dritto
    let ing = 0, lato = 0, bd = 1e9; stanze.forEach((s, k) => { [s.x, W - s.x - s.w, s.y, H - s.y - s.h].forEach((d, l) => { if (d < bd) { bd = d; ing = k; lato = l; } }); });
    { const s = stanze[ing], dx = lato === 0 ? -1 : lato === 1 ? 1 : 0, dy = lato === 2 ? -1 : lato === 3 ? 1 : 0; let x = dx ? (dx < 0 ? s.x - 1 : s.x + s.w) : s.cx, y = dy ? (dy < 0 ? s.y - 1 : s.y + s.h) : s.cy;
      if (interno) s.soglia = [s.cx, s.cy];
      else { c[y * W + x] = T.PORTA; s.porte.push(y * W + x); for (x += dx, y += dy; x >= 0 && y >= 0 && x < W && y < H; x += dx, y += dy) c[y * W + x] = T.CORR; s.soglia = [Math.max(0, Math.min(W - 1, x - dx)), Math.max(0, Math.min(H - 1, y - dy))]; } }
    // colonne nelle sale, ingombri nelle stanze: mai due attaccati, mai contro un muro, quindi non chiudono nulla
    const libero8 = (x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (c[(y + b) * W + x + a] !== T.PAV) return false; return true; };
    for (const s of stanze) { if (s.sala) { for (let y = s.y + 2; y < s.y + s.h - 2; y += 3) for (let x = s.x + 2; x < s.x + s.w - 2; x += 3) if (libero8(x, y)) c[y * W + x] = T.COPERTURA; }
      else if (s.w * s.h >= 15) for (let k = r.tra(1, 2); k > 0; k--) { const x = r.tra(s.x + 1, s.x + s.w - 2), y = r.tra(s.y + 1, s.y + s.h - 2); if (libero8(x, y)) c[y * W + x] = T.COPERTURA; } }
    // stanza segreta: un vicolo cieco la cui unica porta diventa un passaggio nascosto
    let segreta = -1;
    if (conSegreto && stanze.length >= 5) { const cand = stanze.map((s, k) => k).filter(k => k !== ing && !stanze[k].sala && stanze[k].grado === 1 && stanze[k].porte.length === 1); if (cand.length) { segreta = r.scegli(cand); c[stanze[segreta].porte[0]] = T.SEGRETA; } }
    const zone = stanze.map((s, k) => { const celle = []; for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) celle.push(y * W + x); return zonaDa(s.sala ? 'sala' : 'stanza', celle, { segreta: k === segreta, rett: [s.x, s.y, s.w, s.h] }); });
    return { c, zone, ingresso: ing, soglia: stanze[ing].soglia, anello };
  }

  // ---------- rovine: un complesso al chiuso, crollato e scoperchiato ----------
  function rovine(r, W, H, n, interno) {
    const g = chiuso(r, W, H, n, true, interno), c = g.c, verde = rumore(r.figlio('verde'), W, H, 6);
    if (!interno) for (let i = 0; i < c.length; i++) if (c[i] === T.MURO && !g.anello[i]) c[i] = verde[i] > 0.6 ? T.BOSCO : T.ERBA;
    const rc = r.figlio('crolli');
    g.zone.forEach((z, k) => { if (z.segreta) return; const [x, y, w, h] = z.rett;
      for (let b = rc.tra(0, 2); b > 0; b--) { const oriz = rc.prob(0.5), lung = rc.tra(2, 4), sopra = rc.prob(0.5);   // breccia nel muro
        for (let q = 0; q < lung; q++) { const px = oriz ? Math.min(x + w - 1, x + rc.int(w) + q) : (sopra ? x - 1 : x + w), py = oriz ? (sopra ? y - 1 : y + h) : Math.min(y + h - 1, y + rc.int(h) + q); if (c[py * W + px] === T.MURO) c[py * W + px] = T.MACERIE; } }
      for (const i of z.celle) if (c[i] === T.PAV && rc.prob(0.07)) c[i] = T.MACERIE;
      if (interno) return;   // sotto il primo piano non ci sono cortili: è un sotterraneo
      if (k !== g.ingresso && rc.prob(0.35)) { z.tipo = 'cortile'; z.scoperta = true; } else if (rc.prob(0.4)) z.scoperta = true; });
    for (let i = 0; i < c.length; i++) if (c[i] === T.PORTA && rc.prob(0.5)) c[i] = T.CORR;   // la porta non c'e' piu': resta il varco
    for (let k = rc.tra(2, 4); k > 0; k--) { const x = rc.tra(3, W - 8), y = rc.tra(3, H - 8), oriz = rc.prob(0.5); for (let q = 0, L = rc.tra(2, 4); q < L; q++) { const i = (y + (oriz ? 0 : q)) * W + x + (oriz ? q : 0); if (c[i] === T.ERBA) c[i] = T.MACERIE; } }
    return g;
  }

  // ---------- nascondiglio: una piccola camera chiusa, raggiungibile da un solo passaggio nascosto ----------
  function nascondiglio(r, c, W, H, occupata, pieno, interno, inRoccia) {
    const calp = i => COSTO[c[i]] > 0;
    for (let prove = 0; prove < 400; prove++) { const x = r.tra(5, W - 6), y = r.tra(5, H - 6); let ok = true;
      for (let b = -3; b <= 3 && ok; b++) for (let a = -3; a <= 3; a++) { const i = (y + b) * W + x + a; if (occupata[i] || (inRoccia && c[i] !== T.MURO)) { ok = false; break; } }
      if (!ok) continue;
      for (const [dx, dy] of D4.slice(r.int(4)).concat(D4)) { let px = x + dx * 4, py = y + dy * 4, passi = 0; const via = [];
        while (px > 0 && py > 0 && px < W - 1 && py < H - 1 && passi < 10 && !calp(py * W + px)) { via.push(py * W + px); px += dx; py += dy; passi++; }
        if (px <= 0 || py <= 0 || px >= W - 1 || py >= H - 1 || !calp(py * W + px)) continue;
        const celle = []; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const i = (y + b) * W + x + a, d = Math.hypot(a, b); if (d <= 3.6) { if (d <= 2.2) { c[i] = interno; celle.push(i); } else c[i] = pieno; occupata[i] = 1; } }
        c[(y + dy * 3) * W + x + dx * 3] = T.SEGRETA; for (const v of via) { c[v] = interno === T.ACQUA ? T.ACQUA : T.CORR; }
        return zonaDa(interno === T.ACQUA ? 'sommersa' : 'nascondiglio', celle, { segreta: true }); } }
    return null;
  }

  // ---------- all'aperto: radure, sentieri, creste, boschi ----------
  function aperto(r, W, H, n) {
    const c = new Uint8Array(W * H).fill(T.ERBA), quota = rumore(r.figlio('quota'), W, H, 9), verde = rumore(r.figlio('verde'), W, H, 6), storto = rumore(r.figlio('storto'), W, H, 3);
    for (let i = 0; i < c.length; i++) c[i] = quota[i] > 0.74 ? T.ROCCIA : quota[i] > 0.64 ? T.CRESTA : verde[i] > 0.55 ? T.BOSCO : T.ERBA;
    const ra = r.figlio('acqua'); if (ra.prob(0.5)) { let x = ra.tra(8, W - 9); for (let y = 0; y < H; y++) { x = Math.max(2, Math.min(W - 3, x + ra.tra(-1, 1))); c[y * W + x] = T.ACQUA; if (ra.prob(0.6)) c[y * W + x + 1] = T.ACQUA; } }
    const rr = r.figlio('radure'), centri = []; let sep = Math.max(8, Math.sqrt(W * H / n) * 0.72);
    for (let prove = 0; centri.length < n && prove < 600; prove++) { if (prove && prove % 150 === 0) sep *= 0.85; const x = rr.tra(5, W - 6), y = rr.tra(5, H - 6); if (centri.every(p => Math.hypot(p[0] - x, p[1] - y) >= sep)) centri.push([x, y, rr.tra(2, 4)]); }
    const occupata = new Uint8Array(W * H), zone = [];
    for (const [x, y, R] of centri) { const celle = []; for (let b = -R - 1; b <= R + 1; b++) for (let a = -R - 1; a <= R + 1; a++) { const i = (y + b) * W + x + a; if (Math.hypot(a, b) <= R + storto[i] * 1.2 - 0.2) { c[i] = T.PAV; celle.push(i); occupata[i] = 2; } } zone.push(zonaDa('radura', celle)); }
    // creste: i due rilievi camminabili piu' estesi diventano posti di osservazione
    { const visto = new Uint8Array(W * H), gruppi = []; for (let s = 0; s < c.length; s++) { if (c[s] !== T.CRESTA || visto[s]) continue; const pila = [s], g = []; visto[s] = 1; while (pila.length) { const u = pila.pop(); g.push(u); const ux = u % W, uy = (u - ux) / W; for (const [dx, dy] of D4) { const x = ux + dx, y = uy + dy; if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) continue; const v = y * W + x; if (c[v] === T.CRESTA && !visto[v]) { visto[v] = 1; pila.push(v); } } } if (g.length >= 10) gruppi.push(g); }
      gruppi.sort((a, b) => b.length - a.length || a[0] - b[0]); for (const g of gruppi.slice(0, n >= 8 ? 2 : 1)) { const mx = g.reduce((s, i) => s + i % W, 0) / g.length, my = g.reduce((s, i) => s + Math.floor(i / W), 0) / g.length; const celle = g.filter(i => Math.hypot(i % W - mx, Math.floor(i / W) - my) <= 4.5); if (celle.length >= 6) { for (const i of celle) occupata[i] = 2; zone.push(zonaDa('cresta', celle, { alta: true })); } } }
    const cen = zone.map(z => centro(z, W)), rs = r.figlio('sentieri');
    const costo = i => { const x = i % W, y = (i - x) / W; if (x < 1 || y < 1 || x > W - 2 || y > H - 2) return 0; const t = c[i]; return (t === T.ROCCIA ? 9 : t === T.ACQUA ? 6 : t === T.BOSCO ? 2.4 : t === T.CRESTA ? 1.8 : t === T.CORR ? 0.5 : t === T.PAV ? 0.8 : 1) + storto[i] * 0.9; };
    const scava = via => { for (const v of via) { if (!occupata[v]) occupata[v] = 1; if (c[v] === T.ACQUA) c[v] = T.SECCA; else if (c[v] !== T.PAV && c[v] !== T.CRESTA && c[v] !== T.SECCA) c[v] = T.CORR; } };
    for (const [i, j] of rete(rs, cen.map(k => [k % W, Math.floor(k / W)]), 0.35)) { const via = cammino(W, H, cen[i], cen[j], costo); if (via) scava(via); }
    // ingresso dal bordo piu' vicino a una radura
    let ing = 0, soglia = [0, 0], bd = 1e9; zone.forEach((z, k) => { if (z.tipo !== 'radura') return; const x = cen[k] % W, y = Math.floor(cen[k] / W); [[0, y, x], [W - 1, y, W - 1 - x], [x, 0, y], [x, H - 1, H - 1 - y]].forEach(([ex, ey, d]) => { if (d < bd) { bd = d; ing = k; soglia = [ex, ey]; } }); });
    scava(retta(W, soglia[1] * W + soglia[0], cen[ing]));
    for (const z of zone) if (z.tipo === 'radura') for (let k = r.tra(0, 2); k > 0; k--) { const i = r.scegli(z.celle), x = i % W, y = (i - x) / W; let ok = true; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (c[(y + b) * W + x + a] !== T.PAV) ok = false; if (ok) c[i] = T.COPERTURA; }
    return { c, zone, ingresso: ing, soglia, occupata };
  }

  // ---------- avamposto: un recinto con edifici dentro il terreno aperto ----------
  function avamposto(r, W, H, n) {
    const g = aperto(r, W, H, Math.max(2, n - 4)), c = g.c, ra = r.figlio('recinto');
    let best = null; for (let prove = 0; prove < 300; prove++) { const w = ra.tra(17, 21), h = ra.tra(12, 14), x = ra.tra(4, W - w - 5), y = ra.tra(4, H - h - 5); let urto = 0; for (let b = -1; b <= h; b++) for (let a = -1; a <= w; a++) if (g.occupata[(y + b) * W + x + a]) urto++; if (!best || urto < best.urto) best = { x, y, w, h, urto }; if (!urto) break; }
    const { x, y, w, h } = best, nelRecinto = i => { const px = i % W, py = (i - px) / W; return px >= x && px < x + w && py >= y && py < y + h; };
    const fuori = g.zone.filter(z => !z.celle.some(i => { const px = i % W, py = (i - px) / W; return px >= x - 1 && px <= x + w && py >= y - 1 && py <= y + h; }));
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const i = (y + b) * W + x + a; c[i] = (a === 0 || b === 0 || a === w - 1 || b === h - 1) ? T.MURO : T.ERBA; g.occupata[i] = 2; }
    const edifici = [], cortile = new Set(); for (let b = 1; b < h - 1; b++) for (let a = 1; a < w - 1; a++) cortile.add((y + b) * W + x + a);
    for (let prove = 0; edifici.length < 3 && prove < 300; prove++) { const ew = ra.tra(3, 5), eh = ra.tra(2, 3), ex = ra.tra(x + 3, x + w - ew - 4), ey = ra.tra(y + 3, y + h - eh - 4); if (edifici.some(e => ex - 3 < e.x + e.w && ex + ew + 3 > e.x && ey - 3 < e.y + e.h && ey + eh + 3 > e.y)) continue; edifici.push({ x: ex, y: ey, w: ew, h: eh }); }
    const cxr = x + (w >> 1), cyr = y + (h >> 1), dentro = [];
    for (const e of edifici) { const celle = []; for (let b = -1; b <= e.h; b++) for (let a = -1; a <= e.w; a++) { const i = (e.y + b) * W + e.x + a, bordo = a === -1 || b === -1 || a === e.w || b === e.h; c[i] = bordo ? T.MURO : T.PAV; cortile.delete(i); if (!bordo) celle.push(i); }
      const ecx = e.x + (e.w >> 1), ecy = e.y + (e.h >> 1); let px, py; if (Math.abs(cxr - ecx) * e.h >= Math.abs(cyr - ecy) * e.w) { px = cxr >= ecx ? e.x + e.w : e.x - 1; py = ecy; } else { py = cyr >= ecy ? e.y + e.h : e.y - 1; px = ecx; }
      c[py * W + px] = T.PORTA; dentro.push(zonaDa('stanza', celle)); }
    dentro.push(zonaDa('cortile', [...cortile].sort((a, b) => a - b), { scoperta: true }));
    // cancello: sul lato che guarda la prima zona esterna, o il bordo piu' vicino
    const cenF = fuori.map(z => centro(z, W)), bordi = [[x, 0], [W - 1 - (x + w - 1), 1], [y, 2], [H - 1 - (y + h - 1), 3]];
    let lato; if (cenF.length) { const tx = cenF[0] % W - cxr, ty = Math.floor(cenF[0] / W) - cyr; lato = Math.abs(tx) * h >= Math.abs(ty) * w ? (tx < 0 ? 0 : 1) : (ty < 0 ? 2 : 3); } else lato = bordi.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1])[0][1];
    const [dx, dy] = [[-1, 0], [1, 0], [0, -1], [0, 1]][lato], lungo = lato < 2 ? h : w; let gx = 0, gy = 0;
    for (let k = 0; k < lungo; k++) { const off = (lungo >> 1) + (k % 2 ? (k + 1) >> 1 : -(k >> 1)); if (off < 1 || off > lungo - 2) continue; gx = lato === 0 ? x : lato === 1 ? x + w - 1 : x + off; gy = lato === 2 ? y : lato === 3 ? y + h - 1 : y + off; if (cortile.has((gy - dy) * W + gx - dx)) break; }
    c[gy * W + gx] = T.PORTA; const esce = (gy + dy) * W + gx + dx;
    const costo = i => { const px = i % W, py = (i - px) / W; if (px < 1 || py < 1 || px > W - 2 || py > H - 2 || nelRecinto(i)) return 0; const t = c[i]; return t === T.ROCCIA ? 9 : t === T.ACQUA ? 6 : t === T.BOSCO ? 2.4 : t === T.CORR ? 0.5 : 1; };
    const scava = via => { for (const v of via || []) { if (!g.occupata[v]) g.occupata[v] = 1; if (c[v] === T.ACQUA) c[v] = T.SECCA; else if (c[v] !== T.PAV && c[v] !== T.CRESTA && c[v] !== T.SECCA) c[v] = T.CORR; } };
    scava([esce]); for (const q of cenF) scava(cammino(W, H, q, esce, costo));
    // ingresso: la zona esterna piu' vicina a un bordo; senza zone esterne si entra dal cancello
    const versoBordo = q => { const px = q % W, py = (q - px) / W; return [[0, py, px], [W - 1, py, W - 1 - px], [px, 0, py], [px, H - 1, H - 1 - py]].sort((p, t) => p[2] - t[2])[0]; };
    let ing = fuori.length + dentro.length - 1, da = esce;
    if (cenF.length) { let bd = 1e9; cenF.forEach((q, k) => { const b = versoBordo(q); if (b[2] < bd) { bd = b[2]; ing = k; da = q; } }); }
    const b = versoBordo(da); g.soglia = [b[0], b[1]]; const via = cammino(W, H, b[1] * W + b[0], da, i => { const px = i % W, py = (i - px) / W; if (nelRecinto(i)) return 0; return px < 1 || py < 1 || px > W - 2 || py > H - 2 ? 1 : costo(i); }); scava(via);
    g.zone = fuori.concat(dentro); g.ingresso = ing; return g;
  }

  // ---------- caverna: automa cellulare, camere nei punti piu' larghi ----------
  function caverna(r, W, H, n, fiume, interno) {
    let c, grande = null;
    for (let tent = 0; tent < 5; tent++) { const rc = r.figlio('roccia' + tent), p = 0.45 - tent * 0.02; c = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) c[y * W + x] = (x < 2 || y < 2 || x >= W - 2 || y >= H - 2 || rc() < p) ? T.MURO : T.PAV;
      for (let giro = 0; giro < 5; giro++) { const d = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let muri = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const px = x + a, py = y + b; if (px < 0 || py < 0 || px >= W || py >= H || c[py * W + px] === T.MURO) muri++; } d[y * W + x] = (muri >= 5 || x < 2 || y < 2 || x >= W - 2 || y >= H - 2) ? T.MURO : T.PAV; } c = d; }
      const visto = new Int32Array(W * H).fill(-1), reg = []; for (let s = 0; s < c.length; s++) { if (c[s] !== T.PAV || visto[s] >= 0) continue; const pila = [s], g = []; visto[s] = reg.length; while (pila.length) { const u = pila.pop(); g.push(u); const ux = u % W, uy = (u - ux) / W; for (const [dx, dy] of D4) { const v = (uy + dy) * W + ux + dx; if (c[v] === T.PAV && visto[v] < 0) { visto[v] = reg.length; pila.push(v); } } } reg.push(g); }
      reg.sort((a, b) => b.length - a.length || a[0] - b[0]); grande = reg[0] || [];
      for (const g of reg.slice(1)) { if (g.length < 12) { for (const i of g) c[i] = T.MURO; continue; } let best = null, bd = 1e9; const a = g[0]; for (let k = 0; k < grande.length; k += 3) { const b = grande[k], d = Math.abs(a % W - b % W) + Math.abs(Math.floor(a / W) - Math.floor(b / W)); if (d < bd) { bd = d; best = b; } } for (const v of retta(W, a, best)) if (c[v] === T.MURO) c[v] = T.PAV; grande = grande.concat(g); }
      if (grande.length >= W * H * 0.26) break; }
    if (fiume) { const rf = r.figlio('fiume'); let y = rf.tra(Math.floor(H * 0.3), Math.floor(H * 0.7)); const guadi = [rf.tra(6, Math.floor(W / 2) - 2), rf.tra(Math.floor(W / 2) + 2, W - 7)];
      for (let x = 0; x < W; x++) { y = Math.max(4, Math.min(H - 5, y + rf.tra(-1, 1))); const guado = guadi.some(gx => Math.abs(gx - x) <= 1); c[y * W + x] = guado ? T.SECCA : T.CORRENTE; c[(y + 1) * W + x] = guado ? T.SECCA : T.ACQUA; for (const b of [-1, 2]) { const i = (y + b) * W + x; if (c[i] === T.PAV && rf.prob(0.5)) c[i] = T.SECCA; } } }
    // distanza dal muro: le camere stanno dove la grotta e' piu' larga
    const dm = new Int16Array(W * H).fill(-1), coda = []; for (let i = 0; i < c.length; i++) if (c[i] === T.MURO) { dm[i] = 0; coda.push(i); }
    for (let q = 0; q < coda.length; q++) { const u = coda[q], ux = u % W, uy = (u - ux) / W; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = ux + a, y = uy + b; if (x < 0 || y < 0 || x >= W || y >= H) continue; const v = y * W + x; if (dm[v] < 0) { dm[v] = dm[u] + 1; coda.push(v); } } }
    const cand = []; for (let i = 0; i < c.length; i++) if (c[i] === T.PAV && dm[i] >= 2) cand.push(i); cand.sort((a, b) => dm[b] - dm[a] || a - b);
    const scelti = []; let sep = Math.max(7, Math.sqrt(W * H / n) * 0.75); for (let giro = 0; giro < 3 && scelti.length < n; giro++, sep *= 0.8) for (const i of cand) { if (scelti.length >= n) break; if (scelti.every(s => Math.hypot(s % W - i % W, Math.floor(s / W) - Math.floor(i / W)) >= sep)) scelti.push(i); }
    const occupata = new Uint8Array(W * H), zone = [];
    for (const s of scelti) { const R = dm[s] + 2, sx = s % W, sy = (s - sx) / W, pila = [s], celle = []; occupata[s] = 2; while (pila.length) { const u = pila.pop(); celle.push(u); const ux = u % W, uy = (u - ux) / W; for (const [dx, dy] of D4) { const x = ux + dx, y = uy + dy, v = y * W + x; if (c[v] === T.PAV && !occupata[v] && Math.hypot(x - sx, y - sy) <= R) { occupata[v] = 2; pila.push(v); } } } zone.push(zonaDa('camera', celle.sort((a, b) => a - b), { larga: dm[s] })); }
    // ingresso: dalla camera piu' vicina a un bordo si scava fino a fuori
    let ing = 0, soglia = [0, 0], bd = 1e9; scelti.forEach((s, k) => { const x = s % W, y = (s - x) / W; [[0, y, x], [W - 1, y, W - 1 - x], [x, 0, y], [x, H - 1, H - 1 - y]].forEach(([ex, ey, d]) => { if (d < bd) { bd = d; ing = k; soglia = [ex, ey]; } }); });
    if (!interno) for (const v of retta(W, soglia[1] * W + soglia[0], scelti[ing])) if (c[v] === T.MURO) c[v] = T.CORR;
    return { c, zone, ingresso: ing, soglia, occupata };
  }

  // ---------- in acqua: bacino, riva con banchina, secche, isolotti, relitti, correnti ----------
  function acqua(r, W, H, n) {
    const c = new Uint8Array(W * H).fill(T.ACQUA), fondo = rumore(r.figlio('fondo'), W, H, 8), storto = rumore(r.figlio('storto'), W, H, 4), occupata = new Uint8Array(W * H), zone = [];
    for (let i = 0; i < c.length; i++) c[i] = fondo[i] > 0.79 ? T.PAV : fondo[i] > 0.6 ? T.SECCA : T.ACQUA;
    const rv = r.figlio('riva'), lato = rv.int(4), oriz = lato >= 2, lung = oriz ? W : H, prof = oriz ? H : W, spess = rv.tra(4, 6);
    const cella = (lungo, dentro) => { const d = lato % 2 === 0 ? dentro : prof - 1 - dentro; return oriz ? d * W + lungo : lungo * W + d; };
    for (let l = 0; l < lung; l++) { const s = spess + Math.round(storto[cella(l, 0)] * 3 - 1); for (let d = 0; d < s; d++) c[cella(l, d)] = T.ERBA; }
    const l0 = rv.tra(Math.floor(lung * 0.3), Math.floor(lung * 0.6)), molo = [], lm = rv.tra(7, 10);
    for (let l = l0 - 3; l <= l0 + 3; l++) for (let d = 1; d < spess + 1; d++) { const i = cella(l, d); c[i] = T.PAV; molo.push(i); }
    for (let d = spess + 1; d < spess + 1 + lm; d++) for (const l of [l0, l0 + 1]) { const i = cella(l, d); c[i] = T.BANCHINA; molo.push(i); }
    for (const i of molo) occupata[i] = 2; zone.push(zonaDa('banchina', molo.sort((a, b) => a - b)));
    const soglia = [cella(l0, 0) % W, Math.floor(cella(l0, 0) / W)];
    // relitti: scafi inclinati, fiancate rotte
    const rr = r.figlio('relitti'), nRel = n >= 10 ? 3 : n >= 7 ? 2 : 1;
    for (let k = 0, prove = 0; k < nRel && prove < 200; prove++) { const d0 = rr.tra(spess + lm + 4, prof - 8), l1 = rr.tra(8, lung - 9), i0 = cella(l1, d0), x = i0 % W, y = (i0 - x) / W, ang = rr() * Math.PI, sa = rr.tra(4, 5), sb = 1.9, ca = Math.cos(ang), si = Math.sin(ang); let libero = true; const dentro = [], bordo = [];
      for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) { const px = x + a, py = y + b; if (px < 2 || py < 2 || px >= W - 2 || py >= H - 2) { libero = false; continue; } const u = (a * ca + b * si) / sa, v = (-a * si + b * ca) / sb, q = u * u + v * v; if (q <= 1.9 && occupata[py * W + px]) libero = false; if (q <= 1) dentro.push(py * W + px); else if (q <= 1.9) bordo.push(py * W + px); }
      if (!libero || dentro.length < 12) continue; for (const i of dentro) { c[i] = T.RELITTO; occupata[i] = 2; } for (const i of bordo) { c[i] = rr.prob(0.5) ? T.MURO : (rr.prob(0.5) ? T.SECCA : T.ACQUA); occupata[i] = 1; }
      zone.push(zonaDa('relitto', dentro.sort((a, b) => a - b), { sommerso: rr.prob(0.4) })); k++; }
    // isolotti e secche: i gruppi piu' estesi diventano zone
    const gruppi = tile => { const visto = new Uint8Array(W * H), out = []; for (let s = 0; s < c.length; s++) { if (c[s] !== tile || visto[s] || occupata[s]) continue; const pila = [s], g = []; visto[s] = 1; while (pila.length) { const u = pila.pop(); g.push(u); const ux = u % W, uy = (u - ux) / W; for (const [dx, dy] of D4) { const x = ux + dx, y = uy + dy; if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue; const v = y * W + x; if (c[v] === tile && !visto[v] && !occupata[v]) { visto[v] = 1; pila.push(v); } } } out.push(g); } return out.sort((a, b) => b.length - a.length || a[0] - b[0]); };
    const prendi = (g, tipo, raggio) => { const mx = g.reduce((s, i) => s + i % W, 0) / g.length, my = g.reduce((s, i) => s + Math.floor(i / W), 0) / g.length; let cuore = g[0], bd = 1e9; for (const i of g) { const d = Math.hypot(i % W - mx, Math.floor(i / W) - my); if (d < bd) { bd = d; cuore = i; } } const celle = g.filter(i => Math.hypot(i % W - cuore % W, Math.floor(i / W) - Math.floor(cuore / W)) <= raggio); for (const i of celle) occupata[i] = 2; zone.push(zonaDa(tipo, celle.sort((a, b) => a - b))); };
    for (const g of gruppi(T.PAV).filter(g => g.length >= 4).slice(0, Math.max(1, Math.round(n / 4)))) prendi(g, 'isolotto', 4);
    for (const g of gruppi(T.SECCA).filter(g => g.length >= 10).slice(0, Math.max(1, n - zone.length - 1))) prendi(g, 'secca', 4.5);
    // correnti: fasce che attraversano il bacino e spingono in una direzione
    const rc = r.figlio('correnti'), correnti = {};
    for (let k = rc.tra(1, 2); k > 0; k--) { let d = rc.tra(spess + lm + 2, prof - 4); const verso = rc.prob(0.5) ? 1 : -1; for (let l = 0; l < lung; l++) { if (rc.prob(0.25)) d = Math.max(spess + 3, Math.min(prof - 3, d + rc.tra(-1, 1))); const i = cella(l, d); if (c[i] === T.ACQUA && !occupata[i]) { c[i] = T.CORRENTE; correnti[i] = oriz ? [verso, 0] : [0, verso]; } } }
    return { c, zone, ingresso: 0, soglia, occupata, correnti };
  }

  // ---------- grafo delle zone: chi confina con chi, a che costo, passando da dove ----------
  function centro(z, W) { const mx = z.celle.reduce((s, i) => s + i % W, 0) / z.celle.length, my = z.celle.reduce((s, i) => s + Math.floor(i / W), 0) / z.celle.length; let best = z.celle[0], bd = 1e9; for (const i of z.celle) { const d = Math.hypot(i % W - mx, Math.floor(i / W) - my); if (d < bd) { bd = d; best = i; } } return best; }
  function grafo(c, W, H, zone, master) {
    const N = W * H, d = new Float64Array(N).fill(1e9), eti = new Int16Array(N).fill(-1), band = new Uint8Array(N), m = Mucchio();
    const chiusa = i => COSTO[c[i]] <= 0 || (!master && c[i] === T.SEGRETA);
    zone.forEach((z, k) => { if (!master && z.segreta) return; for (const i of z.celle) if (!chiusa(i)) { d[i] = 0; eti[i] = k; m.metti(0, i); } });
    while (m.n()) { const [k, u] = m.togli(); if (k > d[u]) continue; const ux = u % W, uy = (u - ux) / W;
      for (const [dx, dy] of D4) { const x = ux + dx, y = uy + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue; const v = y * W + x; if (chiusa(v) || (!master && eti[v] === -1 && zone.some(z => z.segreta && z.cset.has(v)))) continue; const nd = d[u] + COSTO[c[v]]; if (nd < d[v]) { d[v] = nd; eti[v] = eti[u]; band[v] = band[u] | BANDIERA[c[v]]; m.metti(nd, v); } } }
    const archi = new Map();
    for (let u = 0; u < N; u++) { if (eti[u] < 0) continue; const ux = u % W; for (const v of [ux < W - 1 ? u + 1 : -1, u + W < N ? u + W : -1]) { if (v < 0 || eti[v] < 0 || eti[v] === eti[u]) continue; const a = Math.min(eti[u], eti[v]), b = Math.max(eti[u], eti[v]), chiave = a * 1000 + b, costo = d[u] + d[v] + 1, e = archi.get(chiave);
      if (!e) archi.set(chiave, { a, b, passi: costo, band: band[u] | band[v], fronte: 1 }); else { e.fronte++; if (costo < e.passi) { e.passi = costo; e.band = band[u] | band[v]; } } } }
    return [...archi.values()].sort((p, q) => p.a - q.a || p.b - q.b);
  }
  function raggiunte(n, archi, da, esclusi) { const visto = new Set([da]), pila = [da]; while (pila.length) { const u = pila.pop(); for (const e of archi) { const v = e.a === u ? e.b : e.b === u ? e.a : -1; if (v >= 0 && !visto.has(v) && !(esclusi && esclusi.has(v))) { visto.add(v); pila.push(v); } } } return visto; }
  function distanze(n, archi, da) { const d = new Array(n).fill(1e9); d[da] = 0; const m = Mucchio(); m.metti(0, da); while (m.n()) { const [k, u] = m.togli(); if (k > d[u]) continue; for (const e of archi) { const v = e.a === u ? e.b : e.b === u ? e.a : -1; if (v >= 0 && d[u] + e.passi < d[v]) { d[v] = d[u] + e.passi; m.metti(d[v], v); } } } return d; }
  function vede(c, W, a, b, alta) { const via = retta(W, a, b); for (let k = 1; k < via.length - 1; k++) { const t = c[via[k]]; if (alta ? (t === T.MURO || t === T.ROCCIA) : CIECO[t]) return false; } return true; }

  // ---------- contenuti: nomi, presenze, pericoli, bottino (filtrati per strato di civilta') ----------
  const NOMI = {
    sala: { a: ['Sala delle colonne', 'Sala del consiglio', 'Navata', 'Refettorio grande'], t: ['Sala macchine', 'Capannone', 'Sala di carico', 'Atrio centrale'] },
    stanza: { a: ['Corpo di guardia', 'Armeria', 'Dormitorio', 'Cisterna', 'Archivio', 'Cappella', 'Cucine', 'Magazzino', 'Laboratorio', 'Cripta', 'Scrittoio', 'Cella'], t: ['Deposito', 'Sala controllo', 'Spogliatoio', 'Officina', 'Archivio', 'Mensa', 'Locale caldaie', 'Infermeria', 'Ufficio', 'Guardiola', 'Magazzino ricambi', 'Cabina elettrica'] },
    cortile: { a: ['Cortile', 'Chiostro', 'Corte delle macerie'], t: ['Piazzale', 'Cortile interno', 'Area di manovra'] },
    radura: { a: ['Radura', 'Radura bruciata', 'Bivacco abbandonato', 'Cerchio di pietre', 'Crocevia', 'Pozza', 'Frutteto inselvatichito', 'Vecchio recinto', 'Carbonaia', 'Prato dei cippi'], t: ['Spiazzo', 'Vecchio parcheggio', 'Piazzola', 'Discarica', 'Campo incolto', 'Pista sterrata', 'Area di sosta', 'Cantiere fermo', 'Deposito di tronchi', 'Recinto di lamiera'] },
    cresta: { a: ['Cresta', 'Belvedere', 'Sperone'], t: ['Cresta', 'Terrapieno', 'Costone del ripetitore'] },
    camera: { a: ["Camera d'ingresso", 'Sala delle stalattiti', 'Camera del lago', 'Sala bassa', "Camera dell'eco", 'Galleria larga', 'Sala dei crolli', 'Camera delle ossa', 'Sala del camino', 'Antro', 'Sala umida'], t: ["Camera d'ingresso", 'Sala delle stalattiti', 'Camera del lago', 'Sala bassa', "Camera dell'eco", 'Galleria larga', 'Sala dei crolli', 'Camera dei binari', 'Sala del pozzo', 'Antro', 'Sala umida'] },
    banchina: { a: ['Banchina', 'Approdo'], t: ['Banchina', 'Molo di carico'] }, secca: { a: ['Secca', 'Banco di sabbia', 'Bassofondo'], t: ['Secca', 'Banco di sabbia', 'Bassofondo'] },
    isolotto: { a: ['Isolotto', 'Scoglio piatto', 'Lingua di terra'], t: ['Isolotto', 'Piattaforma di cemento', 'Scoglio piatto'] }, relitto: { a: ['Relitto', 'Relitto di poppa', 'Chiatta arenata'], t: ['Relitto', 'Chiatta affondata', 'Scafo arrugginito'] },
    sommersa: { a: ['Sala sommersa'], t: ['Locale allagato'] }, nascondiglio: { a: ['Nascondiglio', 'Covo murato'], t: ['Nascondiglio', 'Rifugio sigillato'] },
    pianerottolo: { a: ['Pianerottolo', 'Vano della scala'], t: ['Pianerottolo', 'Vano scale'] } };
  const PRESENZE = {
    fantasy: [['topi grossi come gatti', 'un eremita diffidente', 'pipistrelli a nugoli', 'un mercante smarrito'], ['una pattuglia di goblin', 'scheletri di guardia', 'un branco di lupi', 'cultisti in veglia'], ['un troll di guardia', 'uno spettro legato al luogo', 'una chimera in tana', 'un negromante con i suoi servi']],
    storico: [['un pastore con il cane', 'pellegrini di passaggio', 'un contrabbandiere solo', 'un vecchio custode'], ['briganti accampati', 'una pattuglia di soldati', 'un orso', 'bracconieri armati'], ['una compagnia di mercenari', 'disertori armati e disperati', 'il capobanda con la sua guardia', 'un drappello con balestre']],
    dark: [['corvi che non volano via', 'un superstite che non parla', 'cani randagi', 'un monatto'], ['flagellanti in processione', 'appestati armati', 'un cacciatore di taglie', 'ladri di tombe'], ['una cosa che era un uomo', "l'inquisitore e i suoi armigeri", 'un branco di ghoul', 'il boia e i suoi aiutanti']],
    industriale: [['operai in sciopero', 'un ispettore curioso', 'ratti di fogna', 'un guardiano notturno'], ['guardie della compagnia', 'contrabbandieri con fucili', 'un automa a vapore di ronda', 'una squadra di picchiatori'], ["una squadra d'assalto con lanciafiamme", 'un colosso a vapore', 'il sabotatore e la sua cellula', 'tiratori scelti della compagnia']],
    moderno: [['un custode notturno', 'ragazzi entrati di nascosto', 'cani da guardia', 'un tecnico in turno'], ['vigilanza armata', 'una squadra di trafficanti', 'un drone di sorveglianza', 'due agenti in borghese'], ['una squadra tattica', 'mercenari con visori notturni', 'un tiratore appostato', 'una scorta armata pesante']],
    postapo: [['cani inselvatichiti', 'un rigattiere con una spranga', 'due fuggiaschi affamati', 'un vecchio che non se ne va'], ['predoni di strada', 'una famiglia barricata', 'un branco di cinghiali', 'esploratori di un altro insediamento'], ['una banda con un mezzo blindato', 'cecchini appostati', 'il signore del posto e i suoi', 'una muta di cani addestrati']] };
  const PERICOLI = { chiuso: ['pavimento che cede', 'porta che si richiude da sola', 'aria viziata', 'lastra a pressione'], aperto: ['terreno franoso', 'rovi fitti che rallentano', 'tagliola nascosta', 'nebbia che taglia la vista'],
    acqua: ['corrente che trascina al largo', "fondale che sprofonda all'improvviso", 'assi marce', 'acqua gelida: si resiste poco'], caverna: ['soffitto basso: si avanza carponi', 'pozzo nascosto dal buio', 'sacca di gas', 'frana pronta a muoversi'],
    rovine: ['muro pericolante', 'solaio sfondato', 'cisterna scoperta', 'macerie instabili'] };
  // Trappole per epoca: porte, passaggi, acqua bassa. Sono più di quante ne servano nel dungeon più grande (6 piani, 3 per piano), così il testo non si ripete.
  const TRAPPOLE = {
    fantasy: { porta: ['maniglia che scarica un dardo avvelenato', 'runa sullo stipite che si accende al passaggio', 'architrave che cala di colpo', 'serratura che sbuffa polvere soporifera'],
      via: ['lastra a pressione con dardi', 'botola su un pozzo di punte', 'filo di ragno che sveglia una statua', 'pavimento illusorio sopra una fossa', 'cerchio di gelo tracciato nella polvere', 'lame a pendolo nascoste nel soffitto', 'masso trattenuto da una sola corda', 'specchio che acceca chi porta una luce', 'mattonelle da calpestare nel giusto ordine', 'rete che cala dalla volta', 'fiammata da una bocca di pietra', 'campana muta che richiama i guardiani', 'gradino falso che fa scorrere la rampa', 'nicchia che esala spore'], acqua: ['anguille richiamate dal primo passo in acqua', 'catena tesa sotto il pelo dell\'acqua', 'grata sommersa che si chiude alle spalle'] },
    storico: { porta: ['trave in bilico sopra la porta', 'chiodi piantati nella soglia', 'campanaccio legato al battente', 'porta che cede e fa cadere una cesta di pietre'],
      via: ['fossa coperta di frasche', 'triboli sparsi sotto la paglia', 'laccio che stringe la caviglia', 'corda tesa ad altezza del collo', 'tavola marcia sopra la cantina', 'balestra fissata al muro con un filo', 'olio versato sulla rampa', 'calce viva in un secchio appeso', 'tagliola da lupo sotto la terra smossa', 'pali appuntiti dietro la curva', 'muro a secco pronto a franare', 'cocci sparsi che fanno rumore', 'cane legato dietro l\'angolo', 'rete da pesca appesa alle travi'], acqua: ['pali sommersi e appuntiti', 'corda tesa sotto il pelo dell\'acqua', 'fango che trattiene fino al ginocchio'] },
    dark: { porta: ['ago arrugginito nella serratura', 'battente che chiude dall\'esterno', 'uncini dietro lo stipite', 'sigillo di cera che, rotto, avverte qualcuno'],
      via: ['campanelli appesi a un filo', 'botola su una fossa comune', 'gancio da macello che scatta dall\'alto', 'tagliola con i denti sporchi', 'cenere che conserva le impronte per chi segue', 'gabbia che cala dal soffitto', 'lastra tombale in bilico', 'fumo di erbe che confonde la vista', 'corvi che si alzano tutti insieme', 'chiodi sotto un tappeto di foglie', 'cappio nascosto nell\'ombra', 'vetri murati nel passaggio stretto', 'lampada a olio pronta a rovesciarsi', 'asse che geme e sveglia chi dorme sotto'], acqua: ['ossa taglienti sotto l\'acqua nera', 'sanguisughe nel punto più basso', 'catena sommersa che tira verso il fondo'] },
    industriale: { porta: ['porta blindata a chiusura automatica', 'maniglia collegata alla corrente', 'contrappeso sganciato dietro il battente', 'sirena a manovella legata alla porta'],
      via: ['valvola in pressione pronta a sfiatare', 'grata che si apre sul vano caldaia', 'ingranaggi scoperti lungo il passaggio', 'carrello trattenuto da un cuneo', 'cavo scoperto sul pavimento bagnato', 'passerella con i bulloni allentati', 'tubo di vapore ad altezza del viso', 'nastro trasportatore che riparte da solo', 'carica da miniera con filo a strappo', 'gas di scarico in un vano senza aria', 'pressa che scatta al contatto', 'catena di sollevamento che cala di colpo', 'polvere di carbone in sospensione', 'botola di carico senza parapetto'], acqua: ['acqua di scolo con corrente dispersa', 'pompa che aspira verso la griglia', 'lamiere taglienti sul fondo'] },
    moderno: { porta: ['serratura elettronica che blocca al terzo errore', 'contatto magnetico collegato alla vigilanza', 'porta tagliafuoco che isola il settore', 'spray urticante collegato alla maniglia'],
      via: ['sensore collegato a un allarme', 'fascio a infrarossi ad altezza della caviglia', 'telecamera con riconoscimento del volto', 'nebbiogeno che riempie il corridoio', 'pannello del controsoffitto pronto a cedere', 'pavimento con sensori di peso', 'luci stroboscopiche che disorientano', 'quadro elettrico manomesso', 'filo a strappo con granata stordente', 'ascensore fermo con il vano aperto', 'microfono che registra ogni passo', 'cancello a scorrimento comandato a distanza', 'impianto antincendio che toglie l\'ossigeno', 'chiodi a tre punte sulla rampa'], acqua: ['cavo sotto tensione nell\'acqua', 'pompa di drenaggio che parte da sola', 'sensore di livello collegato alla vigilanza'] },
    postapo: { porta: ['fucile a canne mozze legato alla maniglia', 'porta d\'auto in bilico sopra l\'ingresso', 'batteria collegata al telaio di ferro', 'bidone pieno di bulloni sopra lo stipite'],
      via: ['filo teso con barattoli (o peggio)', 'fossa con ferri da cantiere', 'mina recuperata sotto un cartello stradale', 'solaio segato a metà', 'copertoni pronti a rotolare', 'bombola di gas con un accendino a strappo', 'rete elettrificata a pannello solare', 'vetri incollati al corrimano', 'balestra fatta con una balestra di camion', 'esca di scatolette sopra una botola', 'polvere radioattiva smossa dai passi', 'gabbia per cani che si apre da sola', 'cavo d\'acciaio ad altezza della gola', 'altoparlante che attira ciò che sta fuori'], acqua: ['bidoni corrosi sotto la superficie', 'filo spinato sommerso', 'chiazza di carburante pronta a prendere fuoco'] } };
  // Un testo per ogni trappola di tutto il dungeon, in un ordine deciso dal seme: si assegna alla fine, quindi piante e posizioni non cambiano.
  function nominaTrappole(par, piante) {
    const tv = prng(hash(par.seme + ':trappole:testi')), mazzo = {}; for (const [k, v] of Object.entries(TRAPPOLE[par.strato])) { const a = [...v]; for (let i = a.length - 1; i > 0; i--) { const j = tv.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } mazzo[k] = a; }
    const pesca = k => { for (const q of [k, 'via', 'porta', 'acqua']) if (mazzo[q].length) return mazzo[q].shift(); return TRAPPOLE[par.strato].via[0]; };
    for (const p of piante) for (const e of p.elementi) if (e.tipo === 'trappola') { const c = p.celle[e.y * p.W + e.x]; e.nota = pesca(c === T.PORTA ? 'porta' : c === T.SECCA ? 'acqua' : 'via'); }
  }
  const BOTTINO = { fantasy: ['uno scrigno di monete antiche', 'una pergamena sigillata', "un'arma di buona fattura", 'erbe rare'], storico: ['una cassa di sale e spezie', 'lettere compromettenti', 'argenteria da chiesa', 'un cavallo sellato'],
    dark: ['reliquie di dubbia origine', 'un registro dei morti', 'unguenti e bende', 'monete tosate'], industriale: ['un rotolo di progetti', 'una cassa di utensili di precisione', 'carbone e olio', 'buste paga non ritirate'],
    moderno: ['un borsone di contanti', 'un disco con i dati', 'medicinali', 'chiavi e tesserini'], postapo: ['taniche di carburante', 'scatolame intatto', 'filtri e batterie', 'munizioni spaiate'] };
  const SEGRETI = ['Qui qualcuno si è nascosto a lungo: ci sono provviste per settimane.', "Il vero ingresso era questo: l'altro è stato aperto dopo.", "Chi ha chiuso questo posto non voleva che si trovasse quello che c'è dentro.", 'Da qui parte una seconda uscita, che usa solo chi conosce il luogo.'];
  const FAMIGLIA = { aperto: 'aperto', chiuso: 'chiuso', acqua: 'acqua', caverna: 'caverna', fluviale: 'caverna', rovine: 'rovine', avamposto: 'aperto' };
  const TIPO_ARCO = { aperto: 'sentiero', chiuso: 'corridoio', acqua: 'guado', caverna: 'cunicolo', rovine: 'passaggio' };

  // ---------- generazione completa ----------
  // La generazione va in due tempi, cosi' piu' piani possono accordarsi sulle scale prima di ricevere i contenuti:
  // 1) pianta(): geometria, zone, riparazioni e validazione; 2) contenuti(): nomi, schede tattiche, elementi.
  // Con un piano solo i due tempi fanno, nello stesso ordine e con gli stessi flussi di caso, quello che genera() faceva in un colpo.
  function normalizza(par) {
    par = Object.assign({ seme: 1, ambiente: 'chiuso', taglia: 'medio', strato: 'fantasy', pericolo: 2 }, par || {});
    if (!AMBIENTI.some(a => a[0] === par.ambiente)) par.ambiente = 'chiuso'; if (!TAGLIE[par.taglia]) par.taglia = 'medio'; if (!PRESENZE[par.strato]) par.strato = 'fantasy'; par.pericolo = Math.max(1, Math.min(3, par.pericolo | 0 || 2));
    const np = pianiDi(par); if (np > 1) par.piani = np; else delete par.piani;   // un piano solo: il parametro non lascia traccia, il dungeon e' quello di sempre
    return par;
  }
  // Primo tempo. seme: quello del piano (il primo usa par.seme, gli altri un seme derivato); interno: piano senza uscita verso l'esterno.
  function pianta(par, seme, interno) {
    const [W, H, n] = TAGLIE[par.taglia], r = prng(hash(seme + '|' + par.ambiente + '|' + par.taglia)), fam = FAMIGLIA[par.ambiente], rp = r.figlio('pianta');
    const g = par.ambiente === 'chiuso' ? chiuso(rp, W, H, n, true, interno) : par.ambiente === 'rovine' ? rovine(rp, W, H, n, interno) : par.ambiente === 'aperto' ? aperto(rp, W, H, n) : par.ambiente === 'avamposto' ? avamposto(rp, W, H, n)
      : par.ambiente === 'acqua' ? acqua(rp, W, H, n) : caverna(rp, W, H, n, par.ambiente === 'fluviale', interno);
    const c = g.c, zone = g.zone;
    // nascondiglio segreto dove la pianta non ne ha gia' uno
    if (!zone.some(z => z.segreta) && zone.length >= 4 && g.occupata) { const z = nascondiglio(r.figlio('segreto'), c, W, H, g.occupata, fam === 'caverna' ? T.MURO : T.ROCCIA, fam === 'acqua' ? T.ACQUA : T.PAV, fam === 'caverna'); if (z) zone.push(z); }
    for (const z of zone) z.cset = new Set(z.celle);
    return valida({ W, H, r, fam, g, c, zone, riparazioni: 0 });
  }
  // Validazione di una pianta: grafo, riparazioni, zone segrete. Si puo' rilanciare dopo uno scavo: se tutto e' gia' collegato non tocca nulla.
  function valida(S) {
    const { W, H, fam, g, c, zone } = S;
    // validazione: ogni zona si raggiunge dall'ingresso. Se no, si scava e si conta la riparazione.
    let archi = grafo(c, W, H, zone, true);
    for (let giro = 0; giro < 4; giro++) { const ok = raggiunte(zone.length, archi, g.ingresso); if (ok.size === zone.length) break;
      zone.forEach((z, k) => { if (ok.has(k)) return; S.riparazioni++; let visti = 0; for (const v of retta(W, centro(z, W), centro(zone[g.ingresso], W))) { const t = c[v]; if (t === T.SEGRETA) continue; if (COSTO[t] <= 0) { if (z.segreta && !visti++) c[v] = T.SEGRETA; else c[v] = fam === 'acqua' ? T.SECCA : T.CORR; } } });
      archi = grafo(c, W, H, zone, true); }
    S.connesso = raggiunte(zone.length, archi, g.ingresso).size === zone.length;
    // vista Giocatore: senza passaggi nascosti. Una zona che resta tagliata fuori diventa segreta anche lei.
    let archiG = grafo(c, W, H, zone, false);
    { const segr = new Set(zone.map((z, k) => z.segreta ? k : -1).filter(k => k >= 0)), ok = raggiunte(zone.length, archiG, g.ingresso, segr); let cambiato = false; zone.forEach((z, k) => { if (!z.segreta && !ok.has(k)) { z.segreta = true; cambiato = true; } }); if (cambiato) archiG = grafo(c, W, H, zone, false); }
    const palesi = zone.map((z, k) => z.segreta ? -1 : k).filter(k => k >= 0), okG = raggiunte(zone.length, archiG, g.ingresso, new Set(zone.map((z, k) => z.segreta ? k : -1)));
    S.connessoGiocatore = palesi.every(k => okG.has(k)); S.archi = archi; S.palesi = palesi;
    return S;
  }

  // ---------- scale tra un piano e quello sotto: la stessa casella (stessa x, stessa y) nelle due piante ----------
  // Si cerca una casella di pavimento che stia in una zona palese in tutti e due i piani, nella zona piu' lontana (nel grafo) dall'arrivo
  // del piano di sopra: cosi' il piano va attraversato. Dentro la zona si preferisce una casella lontana dai centri, dove stanno i numeri.
  // Le zone palesi di un piano sono tutte collegate fra loro senza passaggi nascosti: da qualunque di esse si arrivi, segrete e connessione non cambiano.
  // Se i due piani non hanno caselle in comune si scava un pianerottolo nel piano di sotto e lo si collega: e' una riparazione, e si conta.
  function collega(A, B, arrivoA, vietata) {
    const W = A.W, H = A.H, N = W * H, lontano = (i, q) => Math.hypot(i % W - q % W, Math.floor(i / W) - Math.floor(q / W));
    const dist = distanze(A.zone.length, A.archi, arrivoA), ordine = A.palesi.filter(k => dist[k] < 1e9).sort((p, q) => dist[q] - dist[p] || p - q), cenA = A.zone.map(z => centro(z, W));
    { const zonaB = new Int16Array(N).fill(-1), cenB = B.zone.map(z => centro(z, W)); B.zone.forEach((z, k) => { if (!z.segreta) for (const i of z.celle) zonaB[i] = k; });
      for (const k of ordine) { let best = -1, bp = -1;
        for (const i of A.zone[k].celle) { if (i === vietata || A.c[i] !== T.PAV || zonaB[i] < 0 || B.c[i] !== T.PAV) continue; const p = Math.min(3, lontano(i, cenA[k]), lontano(i, cenB[zonaB[i]]), vietata >= 0 ? lontano(i, vietata) : 3); if (p > bp) { bp = p; best = i; } }
        if (best >= 0) return { cella: best, zonaA: k, zonaB: zonaB[best], scavo: false }; } }
    // nessuna casella in comune: pianerottolo di 3 x 3 nel piano di sotto, lontano dalle zone segrete, in un punto dove non c'e' gia' una zona.
    // La scala sta in un angolo del pianerottolo, cosi' il numero della zona (al centro) non le finisce sopra.
    const prima = B.c.slice(), eraSegreta = B.zone.map(z => z.segreta), rip = B.riparazioni;
    const stato = () => { const nascosto = new Uint8Array(N), inZona = new Uint8Array(N); B.zone.forEach(z => { for (const i of z.celle) { inZona[i] = 1; if (z.segreta) nascosto[i] = 1; } }); for (let i = 0; i < N; i++) if (B.c[i] === T.SEGRETA) nascosto[i] = 1; return { nascosto, inZona }; };
    for (const k of ordine) { const { nascosto, inZona } = stato(); let best = -1, bp = -1;
      for (const i of A.zone[k].celle) { if (i === vietata || A.c[i] !== T.PAV) continue; const x = i % W, y = (i - x) / W; if (x < 3 || y < 3 || x > W - 6 || y > H - 6) continue; let ok = true;
        for (let b = -1; b <= 3 && ok; b++) for (let a = -1; a <= 3; a++) { const j = (y + b) * W + x + a; if (nascosto[j] || (a >= 0 && a <= 2 && b >= 0 && b <= 2 && inZona[j])) { ok = false; break; } }
        if (!ok) continue; const p = Math.min(3, lontano(i, cenA[k]), vietata >= 0 ? lontano(i, vietata) : 3); if (p > bp) { bp = p; best = i; } }
      if (best < 0) continue;
      const x = best % W, y = (best - x) / W, celle = []; for (let b = 0; b <= 2; b++) for (let a = 0; a <= 2; a++) { const j = (y + b) * W + x + a; B.c[j] = T.PAV; celle.push(j); }
      const z = zonaDa('pianerottolo', celle); z.cset = new Set(celle); B.zone.push(z); B.riparazioni++;
      // corridoio fino alla zona di riferimento del piano: riusa i passaggi che trova, scava il resto, gira alla larga da cio' che e' nascosto
      const vicino = i => { const px = i % W, py = (i - px) / W; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (nascosto[(py + b) * W + px + a]) return true; return false; };
      const costo = i => { const px = i % W, py = (i - px) / W; if (px < 2 || py < 2 || px > W - 3 || py > H - 3 || B.c[i] === T.COPERTURA || vicino(i)) return 0; return COSTO[B.c[i]] > 0 ? 0.3 : 3; };
      const via = cammino(W, H, best, centro(B.zone[B.g.ingresso], W), costo);
      if (via) { for (const v of via.slice(0, -1)) if (COSTO[B.c[v]] <= 0) B.c[v] = T.CORR; valida(B); if (B.connesso && B.connessoGiocatore && !z.segreta) return { cella: best, zonaA: k, zonaB: B.zone.length - 1, scavo: true }; }
      // non e' andata: si rimette tutto com'era e si prova dalla zona successiva
      B.c.set(prima); B.zone.pop(); B.zone.forEach((q, j) => { q.segreta = eraSegreta[j]; }); B.riparazioni = rip; valida(B); }
    return null;
  }
  const testoScala = s => 'Scala che ' + (s.verso === 'giu' ? 'scende' : 'sale') + ' al piano ' + s.alPiano;

  // Secondo tempo: nomi, schede, elementi. o.arrivo: zona da cui si entra nel piano; o.esterno: ci si entra da fuori (primo piano);
  // o.ultimo: qui sta la meta; o.scale: le scale di questo piano [{ verso, cella, zona, alPiano }]; o.piano: numero del piano, solo nei dungeon a piu' piani.
  function contenuti(S, par, o) {
    const { W, H, r, fam, g, c, zone, archi, palesi } = S, ing = o.arrivo, scale = o.scale || [], discesa = scale.find(s => s.verso === 'giu');
    // meta: la zona palese piu' lontana dall'ingresso. Nei piani da cui si scende ancora non c'e': il posto da tenere e' la scala che scende.
    const dist = distanze(zone.length, archi, ing); let meta = ing; for (const k of palesi) if (dist[k] < 1e9 && dist[k] > dist[meta]) meta = k;
    if (!o.ultimo) meta = -1; const presidio = o.ultimo ? meta : discesa ? discesa.zona : -1;
    const cen = zone.map(z => centro(z, W)), grado = zone.map((_, k) => archi.filter(e => e.a === k || e.b === k).length);
    const tipoArco = e => e.band & F_SEGRETA ? 'passaggio segreto' : e.band & F_CORRENTE ? 'controcorrente' : e.band & F_NUOTO ? 'a nuoto' : e.band & F_PORTA ? 'porta' : TIPO_ARCO[fam];
    // schede tattiche: numeri letti dalla pianta, non inventati
    const rn = r.figlio('nomi'), rz = r.figlio('contenuti'), rc = r.figlio('civilta'), civ = par.civilta ? String(par.civilta).trim() : '', diCiv = civ ? (/^[aeiou]/i.test(civ) ? 'degli ' : 'dei ') + civ : '', usati = {}, gruppo = TECNICO[par.strato] ? 't' : 'a', elementi = [];
    const mazzi = {}, pesca = tipo => { const lista = (NOMI[tipo] || NOMI.stanza)[gruppo]; let m = mazzi[tipo]; if (!m) { m = mazzi[tipo] = { ord: lista.map((_, i) => i), k: 0 }; for (let i = m.ord.length - 1; i > 0; i--) { const j = rn.int(i + 1), t = m.ord[i]; m.ord[i] = m.ord[j]; m.ord[j] = t; } } return lista[m.ord[m.k++ % m.ord.length]]; };
    zone.forEach((z, k) => {
      let nome = pesca(z.tipo); if (k === ing && fam === 'chiuso' && o.esterno) nome = gruppo === 't' ? 'Ingresso' : 'Atrio';
      usati[nome] = (usati[nome] || 0) + 1; z.nome = usati[nome] > 1 ? nome + ' ' + ['', '', 'seconda', 'terza', 'quarta', 'quinta'][Math.min(5, usati[nome])] : nome; if (usati[nome] > 1 && /^(Corpo|Dormitorio|Archivio|Magazzino|Laboratorio|Scrittoio|Deposito|Spogliatoio|Ufficio|Locale|Relitto|Banco|Bassofondo|Isolotto|Scoglio|Belvedere|Sperone|Costone|Terrapieno|Cortile|Chiostro|Piazzale|Spiazzo|Vecchio|Bivacco|Cerchio|Crocevia|Frutteto|Prato|Campo|Cantiere|Recinto|Antro|Nascondiglio|Covo|Rifugio|Capannone|Atrio|Refettorio|Molo|Approdo)/.test(nome)) z.nome = nome + ' ' + ['', '', 'secondo', 'terzo', 'quarto', 'quinto'][Math.min(5, usati[nome])];
      z.id = k + 1; z.cx = cen[k] % W; z.cy = Math.floor(cen[k] / W);
      let ripari = 0, difficile = 0, bagnato = 0; const visti = new Set();
      for (const i of z.celle) { const t = c[i]; if (t === T.MACERIE || t === T.BOSCO || t === T.SECCA) difficile++; if (t === T.ACQUA || t === T.CORRENTE) bagnato++; const x = i % W, y = (i - x) / W; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const px = x + a, py = y + b; if (px < 0 || py < 0 || px >= W || py >= H) continue; const v = py * W + px; if (RIPARO[c[v]] && !visti.has(v)) { visti.add(v); ripari++; } } }
      // campo visivo: quante celle entro 9 quadretti si vedono dal centro
      let tot = 0, vis = 0; for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) { const x = z.cx + a, y = z.cy + b; if (x < 0 || y < 0 || x >= W || y >= H || Math.hypot(a, b) > 9 || (!a && !b)) continue; const v = y * W + x; if (COSTO[c[v]] <= 0) continue; tot++; if (vede(c, W, cen[k], v, z.alta)) vis++; }
      const campo = tot ? Math.round(100 * vis / tot) : 0, verso = []; zone.forEach((o, j) => { if (j !== k && !o.segreta && !z.segreta && vede(c, W, cen[k], cen[j], z.alta)) verso.push(j + 1); });
      const uscite = archi.filter(e => e.a === k || e.b === k).map(e => ({ a: (e.a === k ? e.b : e.a) + 1, tipo: tipoArco(e), passi: Math.max(1, Math.round(e.passi)), fronte: e.fronte, segreta: !!(e.band & F_SEGRETA) || zone[e.a === k ? e.b : e.a].segreta }));
      const palesiU = uscite.filter(u => !u.segreta), stretto = palesiU.length ? Math.min(...palesiU.map(u => u.tipo === 'porta' || u.tipo === 'corridoio' ? 1 : u.fronte)) : 0;
      const ruoli = []; if (k === ing) ruoli.push(o.esterno ? 'ingresso' : 'arrivo'); if (k === meta) ruoli.push('meta'); if (discesa && k === discesa.zona) ruoli.push('discesa'); if (z.segreta) ruoli.push('segreta'); if (palesiU.length >= 3) ruoli.push('snodo'); if (palesiU.length === 1 && k !== ing) ruoli.push('vicolo cieco'); if (z.alta) ruoli.push('posizione dominante');
      const luce = z.tipo === 'sommersa' ? "buio sott'acqua" : fam === 'caverna' ? 'buio' : fam === 'chiuso' ? (par.strato === 'moderno' ? "luci d'emergenza" : par.strato === 'industriale' && z.tipo === 'sala' ? 'lampade a gas' : 'buio') : fam === 'rovine' ? (!o.esterno ? 'buio' : z.scoperta ? 'giorno' : 'penombra') : z.tipo === 'relitto' ? (z.sommerso ? 'penombra sotto coperta' : 'giorno') : z.tipo === 'stanza' ? 'penombra' : (difficile > z.celle.length * 0.4 ? 'ombra fitta' : 'giorno');
      const frasi = [];
      if (z.alta) frasi.push('Posizione dominante: da qui si tiene sotto tiro ' + (verso.length ? (verso.length === 1 ? 'la zona ' : 'le zone ') + verso.join(', ') : 'il terreno attorno') + '.');
      if (palesiU.length === 1 && k !== ing) frasi.push('Vicolo cieco: chi entra ha una sola via di ritirata.'); else if (palesiU.length >= 3) frasi.push('Snodo con ' + palesiU.length + ' uscite: difficile da tenere, facile da aggirare.');
      if (stretto === 1 && palesiU.length) frasi.push("L'accesso più stretto è largo un quadretto: due difensori lo chiudono.");
      if (bagnato > z.celle.length * 0.4) frasi.push(TECNICO[par.strato] ? 'Si nuota: equipaggiamento pesante ed elettronica sono un problema.' : 'Si nuota: armature pesanti e archi bagnati sono un problema.');
      else if (campo >= 70 && !z.alta) frasi.push('Campo aperto: chi tira da lontano comanda.'); else if (campo < 40) frasi.push('Vista corta: si combatte a pochi passi.');
      if (ripari >= 6 && frasi.length < 3) frasi.push('Molti ripari (' + ripari + '): ci si avvicina a balzi.'); else if (!ripari && frasi.length < 3) frasi.push('Nessun riparo: chi arriva per secondo è allo scoperto.');
      if (!frasi.length) frasi.push(palesiU.length === 2 ? 'Passaggio obbligato tra due zone: chi lo tiene decide chi passa.' : 'Spazio senza vantaggi evidenti: decide chi arriva per primo.');
      const liv = k === presidio ? Math.min(3, par.pericolo + 1) : k === ing ? Math.max(1, par.pericolo - 1) : par.pericolo, tiro = rz();
      let presenza = k === ing && par.pericolo < 3 ? null : (tiro < 0.3 && k !== presidio ? null : PRESENZE[par.strato][Math.max(0, Math.min(2, liv - (tiro > 0.85 ? 0 : 1)))][rz.int(4)]);
      if (civ) { const t = rc(); if (presenza && !z.segreta && t < 0.55) presenza = (k === meta ? 'chi comanda qui per conto ' : liv >= 3 ? 'una squadra scelta ' : t < 0.25 ? 'due sentinelle ' : 'una pattuglia ') + diCiv; }
      const pericolo = rz.prob(0.2 + par.pericolo * 0.12) ? PERICOLI[fam][rz.int(4)] : null, bottino = (k === meta || z.segreta || rz.prob(0.22)) ? BOTTINO[par.strato][rz.int(4)] : null;
      z.scheda = { area: z.celle.length, mq: Math.round(z.celle.length * METRI * METRI), uscite, ripari, campo, vede: verso, stretto, luce, difficile: Math.round(100 * difficile / z.celle.length), acqua: Math.round(100 * bagnato / z.celle.length), ruoli, tattica: frasi.slice(0, 3).join(' '), presenza, pericolo, bottino,
        master: z.segreta ? SEGRETI[rz.int(SEGRETI.length)] : k === meta ? "Qui sta ciò per cui vale la pena entrare: decidi che cos'è prima di cominciare." : null };
      // scale della zona, dette in chiaro: il campo c'e' solo dove c'e' una scala
      const qui = scale.filter(s => s.zona === k); if (qui.length) z.scheda.scale = qui.map(s => ({ verso: s.verso, alPiano: s.alPiano, x: s.cella % W, y: Math.floor(s.cella / W), testo: testoScala(s) }));
    });
    // elementi sulla pianta: ingresso, meta, scale, trappole (solo Master), bottino
    if (o.esterno) elementi.push({ tipo: 'ingresso', x: g.soglia[0], y: g.soglia[1] }); if (meta >= 0) elementi.push({ tipo: 'meta', x: zone[meta].cx, y: zone[meta].cy });
    for (const s of scale) elementi.push({ tipo: 'scala', verso: s.verso, x: s.cella % W, y: Math.floor(s.cella / W), zona: s.zona + 1, alPiano: s.alPiano, nota: testoScala(s) });
    { const rt = r.figlio('trappole'), cand = []; for (let i = 0; i < c.length; i++) if (c[i] === T.CORR || c[i] === T.PORTA || c[i] === T.SECCA) cand.push(i); for (let k = par.pericolo, prove = 0; k > 0 && cand.length && prove < 30; prove++) { const i = cand[rt.int(cand.length)]; if (elementi.some(e => Math.hypot(e.x - i % W, e.y - Math.floor(i / W)) < 5)) continue; elementi.push({ tipo: 'trappola', x: i % W, y: Math.floor(i / W), segreto: true, nota: '' }); k--; } }
    zone.forEach(z => { if (z.scheda.bottino) elementi.push({ tipo: 'bottino', x: z.cx, y: z.cy, zona: z.id, segreto: !!z.segreta }); });
    let calp = 0; for (let i = 0; i < c.length; i++) if (COSTO[c[i]] > 0) calp++;
    const lista = e => ({ a: e.a + 1, b: e.b + 1, tipo: tipoArco(e), passi: Math.max(1, Math.round(e.passi)), fronte: e.fronte, segreto: !!(e.band & F_SEGRETA) || zone[e.a].segreta || zone[e.b].segreta });
    const correnti = {}; for (const k of Object.keys(g.correnti || {})) if (c[k] === T.CORRENTE) correnti[k] = g.correnti[k];
    const out = { v: VERSIONE, par, W, H, metri: METRI, celle: Array.from(c), correnti, ingresso: ing + 1, meta: meta >= 0 ? meta + 1 : null,
      zone: zone.map(z => ({ id: z.id, nome: z.nome, tipo: z.tipo, cx: z.cx, cy: z.cy, celle: z.celle, segreta: !!z.segreta, alta: !!z.alta, scoperta: !!z.scoperta, sommerso: !!z.sommerso, scheda: z.scheda })),
      archi: archi.map(lista), elementi,
      rapporto: { zone: zone.length, archi: archi.length, connesso: S.connesso, connessoGiocatore: S.connessoGiocatore, riparazioni: S.riparazioni, segrete: zone.filter(z => z.segreta).length, calpestabile: Math.round(100 * calp / c.length), aNuoto: archi.filter(e => e.band & F_NUOTO).length, trappole: elementi.filter(e => e.tipo === 'trappola').length } };
    if (o.piano) out.piano = o.piano;
    return out;
  }
  // Un dungeon. Con par.piani > 1 (solo negli ambienti che hanno un «sotto») restituisce il piano 1 con la forma di sempre e in piu':
  //   piani: [piano 1, piano 2, …]   ognuno con la forma di un dungeon, piu' piano: n. L'ultimo ha la meta; negli altri meta e' null.
  //   scale: [{ da: { piano, zona, cella }, a: { piano, zona, cella } }]   zona = id della zona, cella = y * W + x, uguale nei due piani.
  // Il piano n >= 2 nasce dallo stesso generatore con il seme par.seme + '#p' + n; ci si arriva dalla scala che sale (ingresso = zona d'arrivo).
  function genera(par) {
    par = normalizza(par); const N = par.piani || 1, P = [pianta(par, par.seme, false)];
    for (let n = 2; n <= N; n++) P.push(pianta(par, par.seme + '#p' + n, true));
    const arrivi = [P[0].g.ingresso], legami = [];
    for (let n = 0; n < P.length - 1; n++) { const s = collega(P[n], P[n + 1], arrivi[n], n ? legami[n - 1].cella : -1);
      if (!s) { P.length = n + 1; if (P.length > 1) par.piani = P.length; else delete par.piani; break; }   // non dovrebbe succedere: nessun punto dove far passare la scala. Il dungeon si ferma al piano che ha.
      legami.push(s); arrivi.push(s.zonaB); }
    if (P.length === 1) { const solo = contenuti(P[0], par, { arrivo: arrivi[0], esterno: true, ultimo: true }); nominaTrappole(par, [solo]); return solo; }
    const piani = P.map((S, n) => { const scale = [];
      if (n) scale.push({ verso: 'su', cella: legami[n - 1].cella, zona: arrivi[n], alPiano: n });
      if (n < P.length - 1) scale.push({ verso: 'giu', cella: legami[n].cella, zona: legami[n].zonaA, alPiano: n + 2 });
      return contenuti(S, par, { piano: n + 1, arrivo: arrivi[n], esterno: !n, ultimo: n === P.length - 1, scale }); });
    nominaTrappole(par, piani);
    const scale = legami.map((s, n) => ({ da: { piano: n + 1, zona: s.zonaA + 1, cella: s.cella }, a: { piano: n + 2, zona: s.zonaB + 1, cella: s.cella } }));
    return Object.assign({}, piani[0], { piani, scale, rapporto: Object.assign({}, piani[0].rapporto, { piani: piani.length, scale: scale.length, scavi: legami.filter(s => s.scavo).length }) });
  }

  // ---------- vista Giocatore: quello che il Master non mostra sparisce dai dati, non solo dallo schermo ----------
  // Vale per ogni piano: zone segrete e loro contenuto spariscono da tutti. Le scale restano: non stanno mai in una zona segreta.
  function vista(d, master) {
    if (master) return d;
    const v = vistaPiano(d); if (d.piani) v.piani = d.piani.map(vistaPiano);
    return v;
  }
  function vistaPiano(d) {
    const celle = d.celle.slice(), pieno = /^(aperto|avamposto|acqua)$/.test(d.par.ambiente) ? T.ROCCIA : T.MURO, via = new Set(d.zone.filter(z => z.segreta).map(z => z.id));
    for (const z of d.zone) if (z.segreta) for (const i of z.celle) celle[i] = pieno; for (let i = 0; i < celle.length; i++) if (celle[i] === T.SEGRETA) celle[i] = pieno;
    { const W = d.W, ing = d.zone.find(z => z.id === d.ingresso), visto = new Uint8Array(celle.length), pila = [ing.cy * W + ing.cx]; visto[pila[0]] = 1;
      while (pila.length) { const u = pila.pop(), ux = u % W, uy = (u - ux) / W; for (const [dx, dy] of D4) { const x = ux + dx, y = uy + dy; if (x < 0 || y < 0 || x >= W || y >= d.H) continue; const v = y * W + x; if (!visto[v] && COSTO[celle[v]] > 0) { visto[v] = 1; pila.push(v); } } }
      for (let i = 0; i < celle.length; i++) if (!visto[i] && COSTO[celle[i]] > 0) celle[i] = pieno; }
    return Object.assign({}, d, { celle, giocatore: true,
      zone: d.zone.filter(z => !z.segreta).map(z => Object.assign({}, z, { scheda: Object.assign({}, z.scheda, { master: null, presenza: null, bottino: null, pericolo: null, uscite: z.scheda.uscite.filter(u => !u.segreta && !via.has(u.a)), ruoli: z.scheda.ruoli.filter(r => r !== 'meta') }) })),
      archi: d.archi.filter(e => !e.segreto), elementi: d.elementi.filter(e => !e.segreto && e.tipo !== 'bottino' && e.tipo !== 'meta'), meta: null,
      rapporto: Object.assign({}, d.rapporto, { segrete: 0, trappole: 0, zone: d.zone.filter(z => !z.segreta).length, archi: d.archi.filter(e => !e.segreto).length }) });
  }
  // Controllo indipendente dal grafo: dal punto d'ingresso si allaga la pianta e si guarda quali zone si toccano.
  // Con piu' piani: { ok, fuori (del piano 1), piani: [{ piano, ok, fuori }], scale: true|false, scaleRotte: [n. d'ordine] }.
  // ok vuol dire che ogni piano e' connesso dal proprio arrivo e che ogni scala ha la gemella nella stessa casella del piano sotto.
  // Su un piano preso da solo (d.piani[n]) risponde { ok, fuori } di quel piano.
  function verifica(d) {
    const v = verificaPiano(d); if (!d.piani) return v;
    const piani = d.piani.map(p => Object.assign({ piano: p.piano }, verificaPiano(p))), scale = d.scale || [], scaleRotte = scale.map((s, k) => combacia(d, s) ? 0 : k + 1).filter(Boolean), combaciano = !scaleRotte.length && scale.length === d.piani.length - 1;
    return { ok: piani.every(p => p.ok) && combaciano, fuori: v.fuori, piani, scale: combaciano, scaleRotte };
  }
  // Una scala combacia se nei due piani (uno sotto l'altro, stessa griglia) sta nella stessa casella, calpestabile, dentro una zona non segreta,
  // con il suo segno su tutte e due le piante, e se il piano di sotto parte proprio da li'.
  function combacia(d, s) {
    const A = d.piani[s.da.piano - 1], B = d.piani[s.a.piano - 1]; if (!A || !B || s.a.piano !== s.da.piano + 1 || A.W !== B.W || A.H !== B.H || s.da.cella !== s.a.cella) return false;
    const i = s.da.cella, x = i % A.W, y = (i - x) / A.W, zA = A.zone.find(z => z.id === s.da.zona), zB = B.zone.find(z => z.id === s.a.zona), segno = (p, verso) => p.elementi.some(e => e.tipo === 'scala' && e.verso === verso && e.x === x && e.y === y);
    return COSTO[A.celle[i]] > 0 && COSTO[B.celle[i]] > 0 && !!zA && !!zB && !zA.segreta && !zB.segreta && zA.celle.includes(i) && zB.celle.includes(i) && B.ingresso === s.a.zona && segno(A, 'giu') && segno(B, 'su');
  }
  function verificaPiano(d) {
    // nei piani sotto il primo si parte dalla scala che sale, non dal centro della zona d'arrivo
    const su = d.piano > 1 ? d.elementi.find(e => e.tipo === 'scala' && e.verso === 'su') : null;
    const W = d.W, c = d.celle, visto = new Uint8Array(c.length), ing = d.zone.find(z => z.id === d.ingresso), pila = [su ? su.y * W + su.x : ing.cy * W + ing.cx]; visto[pila[0]] = 1;
    while (pila.length) { const u = pila.pop(), ux = u % W, uy = (u - ux) / W; for (const [dx, dy] of D4) { const x = ux + dx, y = uy + dy; if (x < 0 || y < 0 || x >= W || y >= d.H) continue; const v = y * W + x; if (!visto[v] && COSTO[c[v]] > 0) { visto[v] = 1; pila.push(v); } } }
    const fuori = d.zone.filter(z => !z.celle.some(i => visto[i])).map(z => z.id); return { ok: !fuori.length, fuori };
  }
  // Che ambiente suggerire per un luogo della mappa del simulatore.
  function suggerisci(l) {
    const t = [l && l.tipo, l && l.descr, l && l.bioma, l && l.nome].filter(Boolean).join(' ').toLowerCase();
    if (l && l.tipo === 'cave') return /fium|lago|acqua|sorgent/.test(t) ? 'fluviale' : 'caverna'; if (l && l.tipo === 'ruin') return 'rovine';
    // luoghi sotterranei dell'export: centri minerari (scavo grezzo) e insediamenti di galleria o di gente sotterranea (stanze e corridoi)
    if (/minier|minerar/.test(t)) return 'caverna'; if (/galleri|sotterrane|scavat/.test(t) || (l && l.natura === 'sotterranea')) return 'chiuso';
    if (/porto|pesc|costa|mare|lagun|baia|approdo/.test(t)) return 'acqua'; if (/citt|capitale|fortezza|rocca|castell/.test(t) || (l && l.capitale)) return 'chiuso'; if (/forest|taiga|prater|savana|tundra|steppa/.test(t)) return 'aperto'; return 'avamposto';
  }
  // Che ambiente suggerire per un punto qualunque della mappa: mare, costa, quota, fiume e luoghi vicini.
  function suggerisciPunto(pt) {
    // una zona di Esplora misura le distanze davvero (griglia a 900 m): li' «vicino» vuol dire pochi km, non la cella da cento
    if (!pt) return 'aperto'; const v = pt.vicino, b = String(pt.bioma || '').toLowerCase(), z = !!pt.zona, fiume = pt.fiume && pt.fiume.km < (z ? 5 : 40), r = z ? 8 : 45;
    if (pt.mare || pt.lago) return 'acqua';
    if (v && v.km < r && v.tipo === 'ruin') return 'rovine'; if (v && v.km < r && v.tipo === 'cave') return fiume ? 'fluviale' : 'caverna';
    if (pt.acqua === 'fiume') return 'acqua';
    // montagna: lo dice il bioma del simulatore (la quota da sola inganna: ci sono mondi con i continenti molto alti); senza bioma, la classe della maschera
    if (/montagn|alpin|rocc/.test(b) || (pt.stimato && pt.classe === 2)) return fiume ? 'fluviale' : 'caverna';
    if (pt.costa) return 'acqua'; if (pt.abitato && pt.abitato.km < (z ? 5 : 45)) return 'avamposto'; return 'aperto';
  }
  const semeDa = (...parti) => String(hash(parti.join('|')) % 1000000);

  Lab.Dungeon = { VERSIONE, FORMATO, MAX_PIANI, T, COSTO, AMBIENTI, TAGLIE, STRATI, METRI, prng, hash, genera, vista, verifica, ammettePiani, pianiDi, suggerisci, suggerisciPunto, semeDa };
})(typeof globalThis !== 'undefined' ? globalThis : this);
