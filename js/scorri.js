// Rokolam's Lab: generatore di mappe a scorrimento per giochi 2.5D (visti di lato, con stanze collegate anche in profondita').
// Nessuna dipendenza e nessun DOM: gira anche in Node (test/prova-scorri.cjs). Stesso seme e stessi parametri, stessa mappa.
//
// Il mondo e' una griglia di moduli da 24 x 14 caselle su uno o piu' piani di profondita' (z = 0 davanti, poi verso lo sfondo).
// Una stanza occupa uno o piu' moduli di un solo piano. Tre tipi di passaggio: di lato, in verticale, in profondita' (premi su / giu').
// Le regioni si aprono una alla volta: l'abilita' k sta nella regione k e apre il varco della regione k+1.
// Niente e' dato per buono: «Passo» prova camminate, salti, cadute, scale e porte casella per casella con il salto scelto, e «verifica» lo usa sulla mappa intera.
(function (root) {
  'use strict';
  const Lab = root.Lab = root.Lab || {}, prng = Lab.Dungeon.prng;
  const VERSIONE = 1, FORMATO = 1, MW = 24, MH = 14, SUOLO = MH - 3;   // SUOLO: riga dei piedi in un modulo
  const T = { VUOTO: 0, PIENO: 1, PIATT: 2, SCALA: 3, SPUNTONI: 4, ACQUA: 5, CREPATO: 6, FINTO: 7, CANCELLO: 8 };
  const SEGNI = '.#=H^~x?D';   // stesso ordine di T: e' la legenda del JSON
  const TAGLIE = { piccola: { stanze: 12, w: 11, h: 6, segrete: 1 }, media: { stanze: 22, w: 15, h: 8, segrete: 3 }, grande: { stanze: 36, w: 20, h: 11, segrete: 5 } };
  const MAX_PIANI = 3, MAX_VARCHI = 5, MAX_HUB = 3, SCATTO = 7;   // SCATTO: caselle percorse in aria con lo scatto
  const ABILITA = {
    doppio: { nome: 'Doppio salto', varco: 'muro alto', art: 'un', cosa: 'un secondo salto a mezz\'aria' },
    scatto: { nome: 'Scatto', varco: 'fossa larga', art: 'una', cosa: 'uno scatto in aria di ' + SCATTO + ' caselle' },
    scivolata: { nome: 'Scivolata', varco: 'cunicolo basso', art: 'un', cosa: 'passare nei cunicoli alti una casella' },
    colpo: { nome: 'Colpo pesante', varco: 'muro crepato', art: 'un', cosa: 'rompere i muri crepati' },
    chiave: { nome: 'Chiave antica', varco: 'cancello chiuso', art: 'un', cosa: 'aprire il cancello chiuso' } };
  const TEMI = {
    caverna: { nome: 'Caverne', di: 'Caverne di', agg: ['umida', 'dei cristalli', 'cieca', 'del gocciolio', 'delle radici', 'franata', 'dell\'eco'], nemici: ['pipistrello', 'ragno di roccia', 'verme cieco'] },
    rovine: { nome: 'Rovine', di: 'Rovine di', agg: ['spezzata', 'delle colonne', 'senza tetto', 'del mosaico', 'delle statue', 'dell\'edera', 'del vento'], nemici: ['sentinella di pietra', 'predone', 'corvo'] },
    fabbrica: { nome: 'Fabbrica', di: 'Fabbrica di', agg: ['delle caldaie', 'dei nastri', 'del vapore', 'delle presse', 'degli ingranaggi', 'spenta', 'delle condotte'], nemici: ['automa', 'drone', 'torretta'] },
    giungla: { nome: 'Giungla', di: 'Giungla di', agg: ['delle liane', 'delle felci', 'del fango', 'delle orchidee', 'dei tronchi cavi', 'verde', 'delle spore'], nemici: ['vespa gigante', 'rettile', 'pianta che morde'] },
    cripta: { nome: 'Cripte', di: 'Cripte di', agg: ['delle ossa', 'dei sigilli', 'muta', 'delle candele', 'dei nomi cancellati', 'profonda', 'della cenere'], nemici: ['scheletro', 'spettro', 'topo delle tombe'] },
    ghiaccio: { nome: 'Ghiacci', di: 'Ghiacci di', agg: ['azzurra', 'della brina', 'delle stalattiti', 'sospesa', 'del respiro', 'dello specchio', 'crepata'], nemici: ['lupo bianco', 'golem di neve', 'gufo'] },
    palazzo: { nome: 'Palazzo', di: 'Palazzo di', agg: ['degli arazzi', 'degli specchi', 'delle armature', 'del ballo', 'dei ritratti', 'dell\'orologio', 'dei servi'], nemici: ['guardia', 'armatura vuota', 'gargolla'] } };
  // w, h in moduli; foglia: non ci si attacca altro; peso: quanto spesso esce tra le stanze normali
  const TIPI = {
    paese: { nome: 'Paese', hub: true }, casa: { nome: 'Interno', foglia: true, hub: true }, varco: { nome: 'Varco', foglia: true },
    corridoio: { nome: 'Corridoio', peso: 4, forme: [[2, 1], [3, 1]] }, pozzo: { nome: 'Pozzo', peso: 3, forme: [[1, 2], [1, 3], [1, 4]] },
    stanza: { nome: 'Stanza', peso: 4, forme: [[1, 1], [2, 1]] }, salone: { nome: 'Salone', peso: 2, forme: [[2, 2], [3, 2]] },
    salvataggio: { nome: 'Rifugio', foglia: true, forme: [[1, 1]] }, altare: { nome: 'Altare', foglia: true, forme: [[1, 1]] },
    boss: { nome: 'Arena', foglia: true, forme: [[2, 1], [2, 2]] }, segreta: { nome: 'Stanza segreta', foglia: true, forme: [[1, 1]] } };
  const RUOLI = [['anziano', 'Anziano del paese'], ['mercante', 'Mercante'], ['fabbro', 'Fabbro'], ['locanda', 'Chi tiene la locanda'], ['cartografo', 'Cartografo'], ['guaritrice', 'Guaritrice'], ['guardia', 'Guardia'], ['bambina', 'Bambina']];
  const CASE = [['locanda', 'Locanda'], ['mercante', 'Bottega'], ['fabbro', 'Fucina'], ['cartografo', 'Studio delle mappe'], ['guaritrice', 'Erboristeria']];
  const SIL_A = ['Bor', 'Cal', 'Mon', 'Ser', 'Tra', 'Val', 'Or', 'Lum', 'Fal', 'Gri', 'Nor', 'Pie', 'Sca', 'Ru', 'Ter', 'Bru'], SIL_B = ['go', 'vara', 'dena', 'teso', 'mira', 'lago', 'netto', 'bruna', 'senna', 'cinta', 'vento', 'dola', 'raso', 'monda'];
  const NOMI_F = ['Ada', 'Cosima', 'Elvira', 'Gavina', 'Livia', 'Nevia', 'Piera', 'Sabina', 'Vera', 'Irma', 'Bruna', 'Delia'], NOMI_M = ['Berto', 'Dario', 'Fosco', 'Ilario', 'Mauro', 'Oreste', 'Rocco', 'Tullio', 'Ugo', 'Zeno', 'Celso', 'Efisio'], FEMMINA = { guaritrice: 1, bambina: 1, locanda: 1, guardia: 1 };

  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  function normalizza(p) {
    p = p || {}; const n = (v, d, a, b) => lim(v == null || v === '' || !isFinite(+v) ? d : Math.round(+v), a, b);
    return { seme: String(p.seme == null ? '1' : p.seme), taglia: TAGLIE[p.taglia] ? p.taglia : 'media', piani: n(p.piani, 2, 1, MAX_PIANI), hub: n(p.hub, 1, 1, MAX_HUB), varchi: n(p.varchi, 3, 0, MAX_VARCHI),
      tema: TEMI[p.tema] ? p.tema : 'misto', pericolo: n(p.pericolo, 2, 1, 3), salto: n(p.salto, 4, 3, 5), lungo: n(p.lungo, 7, 5, 9) };
  }

  // ---------- il personaggio: che cosa raggiunge da una casella ----------
  // Corpo 1 x 2 caselle. Un passo di tempo = una casella in orizzontale alla corsa. L'arco e' quello vero (gravita' costante) e le caselle
  // toccate si arrotondano sempre per eccesso: se Passo dice «si arriva», in gioco c'e' un po' di margine.
  function Passo(W, H, nz, griglie, fis, inv, porte) {
    const SH = W * H, N = SH * nz, solido = new Uint8Array(N), regge = new Uint8Array(N), somma = new Int32Array(W * (H + 1) * nz);
    const g2 = 4 * fis.salto / (fis.lungo * fis.lungo), VT = 3;   // g2 = meta' della gravita', in caselle per passo al quadrato
    for (let z = 0; z < nz; z++) { const G = griglie[z]; for (let i = 0; i < SH; i++) { const t = G[i], s = t === T.PIENO || (t === T.CREPATO && !inv.colpo) || (t === T.CANCELLO && !inv.chiave); solido[z * SH + i] = s ? 1 : t === T.SPUNTONI ? 2 : 0; regge[z * SH + i] = s ? 1 : t === T.PIATT || t === T.SCALA ? 2 : 0; }
      for (let x = 0; x < W; x++) for (let y = 0, o = z * W * (H + 1); y < H; y++) somma[o + (y + 1) * W + x] = somma[o + y * W + x] + (solido[z * SH + y * W + x] ? 1 : 0); }
    const libero = (x, y0, y1, z) => { if (x < 0 || x >= W || y0 < 0 || y1 >= H) return false; const o = z * W * (H + 1); return somma[o + (y1 + 1) * W + x] === somma[o + y0 * W + x]; };
    const sostegno = (x, y, z) => y >= H ? 0 : regge[z * SH + y * W + x];
    const scala = (x, y, z) => x >= 0 && x < W && y >= 0 && y < H && griglie[z][y * W + x] === T.SCALA;
    const inPiedi = (x, y, z) => libero(x, y - 1, y, z) && (sostegno(x, y + 1, z) > 0 || scala(x, y, z));
    const carponi = (x, y, z) => !!inv.scivolata && libero(x, y, y, z) && !libero(x, y - 1, y, z) && sostegno(x, y + 1, z) > 0;
    const R = 70, buf = []; for (let i = 0; i < 6; i++) buf.push([new Uint8Array(2 * R + 1), new Uint8Array(2 * R + 1)]);
    const visto = new Int32Array(N).fill(-1); let giro = 0;
    const arriva = (x, y, z, fuori) => { const i = z * SH + y * W + x; if (visto[i] !== giro) { visto[i] = giro; fuori.push(i); } };
    // Un volo: parte da (x0, y0) all'altezza h0 con velocita' v0. seme: le colonne di partenza (null = solo x0). mosse: che cosa resta da spendere in aria.
    function volo(x0, y0, z, h0, v0, partenza, doppio, scatto, prof, fuori) {
      const [A, B] = buf[prof]; let cur = A, nx = B, lo, hi;
      if (partenza) { cur.fill(0); lo = 2 * R; hi = 0; for (const d of partenza) { cur[d + R] = 1; lo = Math.min(lo, d + R); hi = Math.max(hi, d + R); } } else { cur.fill(0); cur[R] = 1; lo = hi = R; }
      const tc = v0 / (2 * g2), picco = h0 + v0 * tc - g2 * tc * tc, Tl = (VT + v0) / (2 * g2), hT = h0 + v0 * Tl - g2 * Tl * Tl, alt = n => n <= Tl ? h0 + v0 * n - g2 * n * n : hT - VT * (n - Tl);
      let fattoPicco = false, fattoPari = false;
      for (let n = 0; n < 120; n++) {
        const a = alt(n), b = alt(n + 1), scende = n + 1 > tc, ha = n <= tc && scende ? picco : a, alto = Math.max(ha, b), cima = y0 - Math.ceil(alto - 1e-6) - 1, base = y0 - Math.floor(a + 1e-6), arrivo = scende ? y0 - Math.floor(ha + 1e-6) : base;
        if (!fattoPicco && scende) { fattoPicco = true; if (doppio || scatto) ramo(cur, lo, hi, x0, y0, z, picco, doppio, scatto, prof, fuori); }
        if (doppio && !fattoPari && fattoPicco && b < h0 && a >= h0 - 1e-6 && n > 0) { fattoPari = true; ramo(cur, lo, hi, x0, y0, z, a, true, false, prof, fuori); }
        nx.fill(0); let nlo = 2 * R, nhi = 0, vivi = false;
        for (let i = lo; i <= hi; i++) { if (!cur[i]) continue; const x = x0 + i - R; if (!libero(x, cima, base, z)) continue;
          for (let d = -1; d <= 1; d++) { const j = i + d, xx = x + d; if (j < 1 || j >= 2 * R || nx[j] === 1 || (d && !libero(xx, cima, arrivo, z))) continue;
            let ok = true;
            if (scende) for (let k = Math.floor(ha + 1e-6); k >= b - 1e-6; k--) { const yk = y0 - k;
              if (sostegno(xx, yk + 1, z)) { if (libero(xx, yk - 1, yk, z)) arriva(xx, yk, z, fuori); ok = false; break; }
              if (b > k - 1e-6) break;
              if (!libero(xx, yk + 1, yk + 1, z) || (d && !libero(x, yk + 1, yk + 1, z))) { ok = false; break; } }
            if (ok) { nx[j] = 1; vivi = true; if (j < nlo) nlo = j; if (j > nhi) nhi = j; } } }
        if (!vivi) return; [cur, nx] = [nx, cur]; lo = nlo; hi = nhi;
      }
    }
    // A mezz'aria: secondo salto e/o scatto orizzontale.
    function ramo(cur, lo, hi, x0, y0, z, h, doppio, scatto, prof, fuori) {
      const col = []; for (let i = lo; i <= hi; i++) if (cur[i]) col.push(i - R); if (!col.length || prof >= 4) return;
      if (doppio) for (const s of [fis.salto, Math.max(1, fis.salto - 2)]) volo(x0, y0, z, h, Math.sqrt(4 * g2 * s), col, false, scatto, prof + 1, fuori);
      if (scatto) { const cima = y0 - Math.ceil(h - 1e-6) - 1, base = y0 - Math.floor(h + 1e-6), dopo = new Set();
        for (const c of col) for (const d of [-1, 1]) { if (!libero(x0 + c, cima, base, z)) continue; for (let k = 1; k <= SCATTO; k++) { if (!libero(x0 + c + d * k, cima, base, z) || Math.abs(c + d * k) > R - 4) break; dopo.add(c + d * k); } }
        if (dopo.size) volo(x0, y0, z, h, 0, [...dopo], doppio, false, prof + 1, fuori); }
    }
    function vicini(i, fuori) {
      giro++; visto[i] = giro; const z = Math.floor(i / SH), r = i - z * SH, x = r % W, y = (r - x) / W;
      if (porte) for (const q of porte.get(i) || []) if (!q.serve || inv[q.serve]) { if (visto[q.a] !== giro) { visto[q.a] = giro; fuori.push(q.a); } }
      for (const d of [-1, 1]) if (inPiedi(x + d, y, z) || carponi(x + d, y, z)) arriva(x + d, y, z, fuori);
      if (carponi(x, y, z)) return;
      if (scala(x, y, z) && libero(x, y - 2, y - 1, z) && inPiedi(x, y - 1, z)) arriva(x, y - 1, z, fuori);
      if (scala(x, y + 1, z)) arriva(x, y + 1, z, fuori);
      for (const d of [-1, 1]) if (libero(x + d, y - 1, y, z) && !sostegno(x + d, y + 1, z)) volo(x + d, y, z, 0, 0, null, false, false, 0, fuori);
      if (sostegno(x, y + 1, z) === 2 && libero(x, y, y + 1, z)) volo(x, y + 1, z, 0, 0, null, false, false, 0, fuori);
      for (let s = 1; s <= fis.salto; s++) volo(x, y, z, 0, Math.sqrt(4 * g2 * s), null, !!inv.doppio && s === fis.salto, !!inv.scatto && s >= fis.salto - 1, 0, fuori);
    }
    // Tutto quello che si raggiunge da qui; con «archi» torna anche il grafo, per sapere da dove si puo' tornare indietro.
    function esplora(da, conArchi) {
      const preso = new Uint8Array(N), coda = []; for (const i of [].concat(da)) if (!preso[i]) { preso[i] = 1; coda.push(i); }
      const F = [], Q = []; for (let c = 0; c < coda.length; c++) { const out = []; vicini(coda[c], out); for (const v of out) { if (conArchi) { F.push(coda[c]); Q.push(v); } if (!preso[v]) { preso[v] = 1; coda.push(v); } } }
      return { preso, coda, F, Q };
    }
    // Caselle prese da cui NON si torna alla partenza.
    function senzaRitorno(e, da) {
      const testa = new Int32Array(N).fill(-1), poi = new Int32Array(e.F.length); for (let k = 0; k < e.F.length; k++) { poi[k] = testa[e.Q[k]]; testa[e.Q[k]] = k; }
      const torna = new Uint8Array(N), coda = [da]; torna[da] = 1; for (let c = 0; c < coda.length; c++) for (let k = testa[coda[c]]; k >= 0; k = poi[k]) if (!torna[e.F[k]]) { torna[e.F[k]] = 1; coda.push(e.F[k]); }
      return e.coda.filter(i => !torna[i]);
    }
    return { esplora, senzaRitorno, inPiedi, libero, id: (x, y, z) => z * SH + y * W + x };
  }
  // Distanza massima (fisica, senza margini) che si copre in aria tornando alla stessa altezza: serve a fare fosse che senza lo scatto non si passano davvero.
  function gittata(fis, inv) {
    // due salti di fila tornano alla stessa altezza dopo due archi interi: scendere prima di rifare il salto non allunga
    const d = fis.lungo * (inv.doppio ? 2 : 1);
    return d + (inv.scatto ? SCATTO : 0);
  }

  // ---------- varchi: stanze-ostacolo la cui misura si cerca provando ----------
  // La misura giusta e' la prima che senza l'abilita' non si passa e con l'abilita' si', nei due versi.
  function costruisciVarco(tipo, misura, mw) {
    const w = mw * MW, h = MH, t = new Uint8Array(w * h), m = (x, y, v) => { t[y * w + x] = v; };
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (y === 0 || y >= h - 2 || x === 0 || x === w - 1) m(x, y, T.PIENO);
    for (const x of [0, w - 1]) for (let y = SUOLO - 2; y <= SUOLO; y++) m(x, y, T.VUOTO);
    const c = w >> 1;
    if (tipo === 'doppio') for (let y = 0; y < misura; y++) for (let x = c - 3; x < c + 3; x++) m(x, SUOLO - y, T.PIENO);
    else if (tipo === 'scatto') { const a = c - (misura >> 1); for (let x = a; x < a + misura; x++) m(x, h - 2, T.SPUNTONI); }
    else if (tipo === 'scivolata') { for (let y = 1; y < SUOLO; y++) for (let x = c - 3; x < c + 3; x++) m(x, y, T.PIENO); }
    else { for (let y = 1; y < SUOLO - 2; y++) for (let x = c - 2; x < c + 2; x++) m(x, y, T.PIENO); for (let y = SUOLO - 2; y <= SUOLO; y++) for (let x = c - 1; x < c + 1; x++) m(x, y, tipo === 'colpo' ? T.CREPATO : T.CANCELLO); }
    return t;
  }
  function cercaVarco(tipo, fis, prima) {
    const dopo = Object.assign({}, prima, { [tipo]: true }), da = tipo === 'doppio' ? fis.salto + 1 : tipo === 'scatto' ? Math.ceil(gittata(fis, prima)) + 2 : 1, a = tipo === 'doppio' ? 10 : tipo === 'scatto' ? 40 : 1;
    for (let k = da; k <= a; k++) { const mw = tipo === 'scatto' && k > MW - 8 ? 2 : 1, w = mw * MW; if (k > w - 8 && tipo === 'scatto') continue; const t = costruisciVarco(tipo, k, mw);
      const passa = inv => { const P = Passo(w, MH, 1, [t], fis, inv), s = P.id(0, SUOLO, 0), d = P.id(w - 1, SUOLO, 0); return [!!P.esplora(s).preso[d], !!P.esplora(d).preso[s]]; };
      const p = passa(prima); if (p[0] || p[1]) continue; const q = passa(dopo); if (q[0] && q[1]) return { t, mw, misura: k }; }
    return null;
  }

  // ---------- pianta: stanze sulla griglia dei moduli ----------
  const OPP = { O: 'E', E: 'O', N: 'S', S: 'N', F: 'P', P: 'F' };   // F: verso lo sfondo, P: verso il primo piano
  function pianta(r, par, varchi) {
    const base = TAGLIE[par.taglia], largo = par.varchi + par.hub - 1, TG = { stanze: base.stanze, segrete: base.segrete, w: base.w + largo, h: base.h + (par.piani === 1 ? 2 : 0) + (largo > 3 ? 1 : 0) }, occ = new Map(), stanze = [], colleg = [], k3 = (x, y, z) => x + ',' + y + ',' + z; let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    const libera = (x, y, z, w, h) => { if (z < 0 || z >= par.piani) return false; if (Math.max(x1, x + w) - Math.min(x0, x) > TG.w || Math.max(y1, y + h) - Math.min(y0, y) > TG.h) return false; for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (occ.has(k3(a, b, z))) return false; return true; };
    const metti = (tipo, reg, x, y, z, w, h, altro) => { const s = Object.assign({ id: stanze.length + 1, tipo, reg, x, y, z, w, h, passi: 0 }, altro || {}); stanze.push(s); for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) occ.set(k3(a, b, z), s); x0 = Math.min(x0, x); x1 = Math.max(x1, x + w); y0 = Math.min(y0, y); y1 = Math.max(y1, y + h); return s; };
    // x, y: il modulo di contatto dalla parte della stanza «a»; lato: da che parte si esce da «a»
    const lega = (a, b, lato, x, y, altro) => { const c = Object.assign({ id: colleg.length + 1, a: a.id, b: b.id, lato, x, y, serve: null, segreto: false }, altro || {}); colleg.push(c); return c; };
    function attacca(tipo, reg, padri, forme, lati, altro, altroC) {
      for (let prove = 0; prove < 70; prove++) { const P = padri[Math.floor(Math.pow(r(), 1.5) * padri.length)], lato = r.scegli(lati), [w, h] = r.scegli(forme); let x, y, z = P.z, cx, cy;
        if (lato === 'E' || lato === 'O') { cy = P.y + r.int(P.h); x = lato === 'E' ? P.x + P.w : P.x - w; y = cy - r.int(h); cx = lato === 'E' ? P.x + P.w - 1 : P.x; }
        else if (lato === 'N' || lato === 'S') { cx = P.x + r.int(P.w); y = lato === 'S' ? P.y + P.h : P.y - h; x = cx - r.int(w); cy = lato === 'S' ? P.y + P.h - 1 : P.y; }
        else { z = P.z + (lato === 'F' ? 1 : -1); cx = P.x + r.int(P.w); cy = P.y + r.int(P.h); x = cx - r.int(w); y = cy - r.int(h); }
        if (!libera(x, y, z, w, h)) continue; const s = metti(tipo, tipo === 'varco' ? P.reg : reg, x, y, z, w, h, altro); s.passi = P.passi + 1; lega(P, s, lato, cx, cy, altroC); return s; }
      return null;
    }
    const LATI = ['E', 'E', 'E', 'O', 'O', 'O', 'N', 'N', 'S', 'S'].concat(par.piani > 1 ? ['F', 'F', 'P', 'P'] : []);
    const nReg = varchi.length + 1, aperte = reg => stanze.filter(s => s.reg === reg && !TIPI[s.tipo].foglia), pesi = Object.keys(TIPI).flatMap(t => Array(TIPI[t].peso || 0).fill(t));
    const paese = (reg, s) => {   // le case stanno dietro, nel piano di fondo: ci si entra premendo su
      if (par.piani > 1 && s.z < par.piani - 1) { const quante = r.tra(1, s.w); let fatte = 0; for (const m of mescola(r, Array.from({ length: s.w }, (_, i) => i))) { if (fatte >= quante) break; if (!libera(s.x + m, s.y, s.z + 1, 1, 1)) continue; const c = metti('casa', reg, s.x + m, s.y, s.z + 1, 1, 1, { paese: s.id }); c.passi = s.passi + 1; lega(s, c, 'F', s.x + m, s.y); fatte++; } } };
    for (let reg = 0; reg < nReg; reg++) {
      let prima;
      if (!reg) { prima = metti('paese', 0, 0, 0, 0, 3, 1); paese(0, prima); }
      else { const v = varchi[reg - 1], padri = aperte(reg - 1).concat(stanze.filter(s => s.reg < reg - 1 && !TIPI[s.tipo].foglia)), forme = [[1, 1], [2, 1], [1, 2]];
        if (v.abilita === 'chiave' && par.piani > 1 && r.prob(0.55)) { prima = attacca('stanza', reg, padri, forme, ['F', 'P'], null, { serve: 'chiave' }); if (!prima) return null; }
        else { let fatto = null; for (let p = 0; p < 12 && !fatto; p++) { const n = stanze.length, lato = r.scegli(['E', 'O']), q = attacca('varco', reg - 1, padri, [[v.mw, 1]], [lato], { varco: v.abilita });
            if (!q) return null; q.apre = reg; fatto = attacca('stanza', reg, [q], forme, [lato], null, null);
            if (!fatto) { while (stanze.length > n) { const s = stanze.pop(); for (let b = s.y; b < s.y + s.h; b++) for (let a = s.x; a < s.x + s.w; a++) occ.delete(k3(a, b, s.z)); } colleg.pop(); } }
          if (!fatto) return null; prima = fatto; } }
      prima.soglia = true;
      const hubQui = reg > 0 && Array.from({ length: par.hub - 1 }, (_, i) => Math.max(1, Math.round((i + 1) * (nReg - 1) / (par.hub - 1)))).filter(q => q === reg).length || (nReg === 1 ? par.hub - 1 : 0);
      const n = Math.max(2, Math.round(TG.stanze / nReg) - 2 - hubQui), lista = []; for (let i = 0; i < n; i++) lista.push(r.scegli(pesi)); if (reg === 0 && TG.stanze > 12 && !lista.includes('pozzo')) lista[0] = 'pozzo';
      if (n > 3 && !lista.includes('salone')) lista[1] = 'salone';
      for (let i = 0; i < hubQui; i++) lista.splice(1 + r.int(lista.length), 0, 'paese');
      for (const tipo of lista) { const s = attacca(tipo, reg, aperte(reg).reverse(), tipo === 'paese' ? [[2, 1], [3, 1]] : TIPI[tipo].forme, LATI); if (!s) { if (tipo === 'paese') return null; continue; } if (tipo === 'paese') paese(reg, s); }
      const lontane = aperte(reg).filter(s => s.tipo !== 'paese').sort((a, b) => b.passi - a.passi); if (!lontane.length) return null;
      if (reg < nReg - 1) { const s = attacca('altare', reg, lontane, TIPI.altare.forme, LATI, { abilita: varchi[reg].abilita }); if (!s) return null; }
      else if (!attacca('boss', reg, lontane, TIPI.boss.forme, ['E', 'O'])) return null;
      attacca('salvataggio', reg, lontane.slice().reverse(), TIPI.salvataggio.forme, LATI);
    }
    // anelli: stanze della stessa regione che gia' si toccano
    const uniti = new Set(colleg.map(c => Math.min(c.a, c.b) + '-' + Math.max(c.a, c.b)));
    for (const s of stanze.slice()) { if (TIPI[s.tipo].foglia) continue; for (const lato of par.piani > 1 ? ['E', 'S', 'F'] : ['E', 'S']) { const punti = [];
      for (let b = s.y; b < s.y + s.h; b++) for (let a = s.x; a < s.x + s.w; a++) { if ((lato === 'E' && a !== s.x + s.w - 1) || (lato === 'S' && b !== s.y + s.h - 1)) continue; const q = occ.get(k3(a + (lato === 'E' ? 1 : 0), b + (lato === 'S' ? 1 : 0), s.z + (lato === 'F' ? 1 : 0))); if (q && q !== s && q.reg === s.reg && !TIPI[q.tipo].foglia && !uniti.has(Math.min(s.id, q.id) + '-' + Math.max(s.id, q.id))) punti.push([a, b, q]); }
      if (punti.length && r.prob(lato === 'F' ? 0.3 : 0.35)) { const [a, b, q] = r.scegli(punti); uniti.add(Math.min(s.id, q.id) + '-' + Math.max(s.id, q.id)); lega(s, q, lato, a, b); } } }
    let seg = 0; const cand = stanze.filter(s => ['corridoio', 'stanza', 'salone', 'pozzo'].includes(s.tipo));
    for (let i = 0; i < TG.segrete * 3 && seg < TG.segrete; i++) { const P = r.scegli(cand); if (P && attacca('segreta', P.reg, [P], TIPI.segreta.forme, par.piani > 1 ? ['E', 'O', 'E', 'O', 'F'] : ['E', 'O'], null, { segreto: true })) seg++; }
    if (!seg) return null;
    for (const s of stanze) { s.x -= x0; s.y -= y0; } for (const c of colleg) { c.x -= x0; c.y -= y0; }
    return { stanze, colleg, W: x1 - x0, H: y1 - y0 };
  }
  function mescola(r, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // Dove si mette piede arrivando da un passaggio (caselle della stanza). In profondita' la colonna e' la stessa nei due piani: il corridoio va dritto.
  function uscite(s, colleg) {
    const out = []; for (const c of colleg) { if (c.a !== s.id && c.b !== s.id) continue; const daA = c.a === s.id, lato = daA ? c.lato : OPP[c.lato];
      let mx = c.x, my = c.y; if (!daA) { if (c.lato === 'E') mx++; else if (c.lato === 'O') mx--; else if (c.lato === 'S') my++; else if (c.lato === 'N') my--; }
      const m = (mx - s.x) * MW, riga = (my - s.y) * MH + SUOLO, zMin = lato === 'F' ? s.z : s.z - 1, off = zMin % 2 ? 16 : 6;
      out.push({ c, lato, verso: daA ? c.b : c.a, col: lato === 'O' ? 0 : lato === 'E' ? s.w * MW - 1 : lato === 'F' || lato === 'P' ? m + off : m + 11, riga: lato === 'N' ? -3 : riga, m }); }
    return out;
  }

  // ---------- interni ----------
  function interno(s, usc, r, fis, inv, tema, prova) {
    const W = s.w * MW, H = s.h * MH, t = new Uint8Array(W * H), suolo = H - 3, dv = Math.max(2, fis.salto - 1), semplice = prova >= 8;
    const get = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? T.PIENO : t[y * W + x], set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) t[y * W + x] = v; }, riemp = (xa, ya, w, h, v) => { for (let y = ya; y < ya + h; y++) for (let x = xa; x < xa + w; x++) set(x, y, v); };
    riemp(0, 0, W, 1, T.PIENO); riemp(0, H - 2, W, 2, T.PIENO); riemp(0, 0, 1, H, T.PIENO); riemp(W - 1, 0, 1, H, T.PIENO);
    const occupate = new Uint8Array(W), prot = (a, b) => { for (let x = Math.max(0, a); x <= Math.min(W - 1, b); x++) occupate[x] = 1; };
    prot(0, 4); prot(W - 5, W - 1);
    for (const u of usc) { if (u.lato === 'S') prot(u.col - 3, u.col + 4); else if (u.lato === 'F' || u.lato === 'P') prot(u.col - 3, u.col + 3); else if (u.lato === 'N') prot(u.col - 2, u.col + 3); }
    // soffitto: basso nei corridoi e nelle case, frastagliato nelle zone naturali
    let cielo = 1; if (s.tipo === 'corridoio') cielo = r.tra(5, 7); else if (s.tipo === 'casa') cielo = 5; else if (s.tipo === 'altare' || s.tipo === 'segreta' || s.tipo === 'salvataggio') cielo = r.tra(3, 5);
    if (cielo > 1) riemp(1, 1, W - 2, cielo - 1, T.PIENO);
    if (s.tipo === 'casa') { const u = usc[0], c = u ? u.col : W >> 1, a = Math.max(1, c - 8), b = Math.min(W - 2, c + 8); riemp(1, 1, a - 1, H - 2, T.PIENO); riemp(b + 1, 1, W - 2 - b, H - 2, T.PIENO); }
    const natura = tema === 'caverna' || tema === 'giungla' || tema === 'ghiaccio';
    if (natura && !semplice && !TIPI[s.tipo].hub) for (let x = 2; x < W - 2; x += r.tra(3, 7)) { const l = r.tra(1, 3), a = r.tra(1, 2); riemp(x, cielo, Math.min(l, W - 2 - x), a, T.PIENO); }
    // aperture
    for (const u of usc) {
      if (u.lato === 'O' || u.lato === 'E') { riemp(u.col, u.riga - 2, 1, 3, u.c.segreto ? T.FINTO : T.VUOTO); riemp(u.lato === 'O' ? 1 : W - 6, u.riga - 3, 5, 4, T.VUOTO); }
      else if (u.lato === 'N') riemp(u.col - 1, 0, 4, Math.max(cielo + 3, 4), T.VUOTO);
      else if (u.lato === 'S') { riemp(u.col - 1, H - 2, 4, 1, T.PIATT); riemp(u.col - 1, H - 1, 4, 1, T.VUOTO); }
      else riemp(u.col - 2, u.riga - 3, 5, 4, T.VUOTO);
    }
    const piatto = TIPI[s.tipo].hub || s.tipo === 'salvataggio' || s.tipo === 'altare' || s.tipo === 'boss';
    // terreno: gobbe, fosse con spuntoni, acqua bassa
    if (!piatto && !semplice) for (let x = 6; x < W - 8;) { const l = r.tra(2, 6); let ok = true; for (let a = x - 2; a < x + l + 2; a++) if (occupate[a]) ok = false;
      if (ok) { const d = r(); if (d < 0.42) { const alt = r.tra(1, Math.min(2, fis.salto - 1)); riemp(x, suolo - alt + 1, l, alt, T.PIENO); if (l > 4 && alt === 1 && r.prob(0.4)) riemp(x + 1, suolo - 1, l - 2, 1, T.PIENO); }
        else if (d < 0.42 + 0.1 * inv.pericolo) riemp(x, H - 2, Math.min(l, fis.lungo > 6 ? 4 : 3), 1, T.SPUNTONI); else if (d < 0.8 && natura) riemp(x, H - 2, l, 1, T.ACQUA); }
      x += l + r.tra(3, 7); }
    // piattaforme: una pila sotto ogni arrivo in quota, sfalsata quanto il salto permette
    const piatt = (xc, y, l) => { for (let x = xc - (l >> 1); x < xc - (l >> 1) + l; x++) if (x > 0 && x < W - 1 && get(x, y) === T.VUOTO) set(x, y, T.PIATT); };
    const pila = (col, cima, camino) => { const sfalsa = semplice || prova > 4 ? 0 : r.tra(2, 5), conScala = !semplice && r.prob(0.25);
      if (conScala) { for (let y = cima + 1; y <= suolo; y++) if (get(col, y) !== T.PIENO) set(col, y, T.SCALA); return; }
      let verso = r.prob(0.5) ? 1 : -1, xc = col; for (let y = cima + dv; y < suolo - 1; y += dv) { if (y > camino) { xc = lim(xc + verso * (sfalsa ? r.tra(1, sfalsa) : 0), 3, W - 5); if (Math.abs(xc - col) > 5 || r.prob(0.35)) verso = -verso; } piatt(xc, y + 1, y > camino ? r.tra(4, 6) : 4); } };
    for (const u of usc) {
      if (u.lato === 'N') pila(u.col, -3, Math.max(cielo + 2, 3));
      else if (u.riga < suolo) { const x = u.lato === 'O' ? 3 : u.lato === 'E' ? W - 4 : u.col; for (let k = (u.lato === 'O' ? 1 : x - 2); k <= (u.lato === 'E' ? W - 2 : x + 2); k++) if (get(k, u.riga + 1) !== T.PIENO) set(k, u.riga + 1, T.PIATT); pila(x, u.riga, u.riga); }
    }
    // stanze grandi: isole piene e ripiani in piu', anche dove non serve passare
    if (!semplice && (s.tipo === 'salone' || s.tipo === 'pozzo' || s.tipo === 'stanza')) for (let k = s.w * s.h * (s.tipo === 'pozzo' ? 1 : 2); k > 0; k--) { const l = r.tra(3, 6), x = r.tra(2, W - 3 - l), y = r.tra(4, Math.max(4, suolo - 3)); let vuoto = true; for (let b = y - 3; b < y + 4 && vuoto; b++) for (let a = x - 1; a <= x + l; a++) if (get(a, b) !== T.VUOTO) { vuoto = false; break; } if (vuoto) riemp(x, y, l, 1, s.tipo === 'salone' && r.prob(0.45) ? T.PIENO : T.PIATT); }
    if (s.tipo === 'boss') { piatt(8, suolo - dv + 1, 5); piatt(W - 9, suolo - dv + 1, 5); }
    // prova: dentro la stanza ogni arrivo raggiunge ogni altro, e ogni casella raggiunta torna indietro. Sopra si aggiunge il pezzetto di stanza dove sbuca la botola.
    const HH = H + 4, G = new Uint8Array(W * HH).fill(T.PIENO); G.set(t, 4 * W); for (const u of usc) if (u.lato === 'N') for (let x = u.col - 1; x < u.col + 3; x++) { G[x] = G[W + x] = G[3 * W + x] = T.VUOTO; G[2 * W + x] = T.PIATT; }
    const P = Passo(W, HH, 1, [G], fis, inv), id = u => P.id(u.col, u.riga + 4, 0), e = usc.length ? P.esplora(id(usc[0]), true) : null;
    if (!e || usc.some(u => !e.preso[id(u)]) || P.senzaRitorno(e, id(usc[0])).length) return null;
    const stanno = e.coda.map(i => [i % W, Math.floor(i / W) - 4]).filter(q => q[1] >= 1);
    return { t, stanno, suolo };
  }

  // ---------- contenuti ----------
  function contenuti(s, usc, I, r, par, reg, D) {
    const W = s.w * MW, H = s.h * MH, el = [], metti = (tipo, x, y, altro) => { const e = Object.assign({ tipo, x, y }, altro || {}); el.push(e); return e; }, liberi = I.stanno.filter(([x, y]) => { const sotto = I.t[(y + 1) * W + x]; const qui = I.t[y * W + x], testa = I.t[(y - 1) * W + x]; return x > 1 && x < W - 2 && sotto !== T.SCALA && (qui === T.VUOTO || qui === T.ACQUA) && testa === T.VUOTO && !usc.some(u => Math.abs(u.col - x) < 6 && Math.abs(Math.max(1, u.riga) - y) < 5); });
    const pulito = ([x, y]) => I.t[y * W + x] === T.VUOTO && I.t[(y - 1) * W + x] === T.VUOTO && I.t[(y + 1) * W + x] === T.PIENO;   // paesi e case: piedi a terra, niente sulla testa
    const centro = () => { const g = liberi.filter(q => q[1] === I.suolo).sort((a, b) => Math.abs(a[0] - W / 2) - Math.abs(b[0] - W / 2)); return g[0] || I.stanno[I.stanno.length >> 1]; };
    const lontano = q => el.every(e => Math.abs(e.x - q[0]) > 3 || Math.abs(e.y - q[1]) > 2), prendi = f => { const c = liberi.filter(q => lontano(q) && (!f || f(q))); if (!c.length) return null; return r.scegli(c); };
    if (s.tipo === 'paese') { const g = I.stanno.filter(q => q[1] === I.suolo && pulito(q) && !usc.some(u => (u.lato === 'F' || u.lato === 'P' || u.lato === 'S' || u.lato === 'N') && Math.abs(u.col - q[0]) < 3)); const vicino = x => g.filter(lontano).sort((a, b) => Math.abs(a[0] - x) - Math.abs(b[0] - x))[0];
      const a = vicino(W >> 1); metti('salvataggio', a[0], a[1]); const n = r.tra(2, 2 + s.w); for (let i = 0; i < n; i++) { const q = vicino(r.tra(6, W - 7)); if (q) metti('png', q[0], q[1], { ruolo: i === 0 ? 'anziano' : D.fuori[(i + s.id) % D.fuori.length] }); } }
    else if (s.tipo === 'casa') { const u = usc[0], q = I.stanno.filter(k => k[1] === I.suolo && pulito(k) && k[0] > 2 && k[0] < W - 3 && Math.abs(k[0] - u.col) > 3).sort((a, b) => Math.abs(Math.abs(a[0] - u.col) - 5) - Math.abs(Math.abs(b[0] - u.col) - 5))[0]; metti('png', q[0], q[1], { ruolo: s.mestiere, negozio: s.mestiere === 'mercante' || s.mestiere === 'fabbro' || s.mestiere === 'guaritrice' }); }
    else if (s.tipo === 'salvataggio') { const q = centro(); metti('salvataggio', q[0], q[1]); }
    else if (s.tipo === 'altare') { const q = centro(); metti('abilita', q[0], q[1], { abilita: s.abilita }); }
    else if (s.tipo === 'boss') { const q = centro(); metti('boss', q[0], q[1]); }
    else if (s.tipo === 'segreta') { const q = centro(); metti('tesoro', q[0], q[1], { raro: true }); }
    else if (s.tipo !== 'varco') {
      const nem = TEMI[reg.tema].nemici, n = Math.max(s.soglia ? 0 : 1, Math.round(s.w * s.h * (0.35 + 0.35 * par.pericolo))); for (let i = 0; i < n; i++) { const q = prendi(); if (q) metti('nemico', q[0], q[1], { nemico: r.scegli(nem), grado: lim(1 + Math.floor((reg.id + par.pericolo - 1) / 2), 1, 4) }); }
      if (r.prob(0.45)) { const alti = Math.min(...liberi.map(q => q[1])), q = prendi(k => k[1] <= alti + 4) || prendi(); if (q) metti('tesoro', q[0], q[1], { raro: false }); }
    }
    return el;
  }
  const nomeProprio = r => r.scegli(SIL_A) + r.scegli(SIL_B);

  // ---------- la mappa intera ----------
  function componi(par, tentativo) {
    const r0 = prng(par.seme + '|' + [par.taglia, par.piani, par.hub, par.varchi, par.salto, par.lungo].join(',') + '|' + tentativo), fis = { salto: par.salto, lungo: par.lungo };
    const ordine = mescola(r0.figlio('abilita'), Object.keys(ABILITA)).slice(0, par.varchi), varchi = [], prima = {};
    for (const a of ordine) { const v = cercaVarco(a, fis, prima); if (!v) return null; varchi.push(Object.assign({ abilita: a }, v)); prima[a] = true; }
    const p = pianta(r0.figlio('pianta'), par, varchi); if (!p) return null;
    const rn = r0.figlio('nomi'), usati = new Set(), unico = f => { for (let i = 0; i < 60; i++) { const n = f(); if (!usati.has(n)) { usati.add(n); return n; } } return f(); };
    const temi = par.tema === 'misto' ? mescola(r0.figlio('temi'), Object.keys(TEMI)) : null;
    const regioni = Array.from({ length: par.varchi + 1 }, (_, i) => { const tema = temi ? temi[i % temi.length] : par.tema; return { id: i, tema, nome: unico(() => TEMI[tema].di + ' ' + nomeProprio(rn)), serve: i ? ordine[i - 1] : null, da: ordine[i] || null }; });
    const invDi = reg => { const o = { pericolo: par.pericolo }; for (let i = 0; i < reg; i++) o[ordine[i]] = true; return o; };
    // case: ogni paese ha mestieri diversi
    const perPaese = {}; for (const s of p.stanze) if (s.tipo === 'casa') { const l = perPaese[s.paese] = perPaese[s.paese] || mescola(r0.figlio('case' + s.paese), CASE); const c = l.shift(); s.mestiere = c[0]; s.nome = c[1]; }
    for (const s of p.stanze) {
      const usc = uscite(s, p.colleg), reg = regioni[s.reg]; let I = null;
      if (s.tipo === 'varco') { const v = varchi.find(q => q.abilita === s.varco); I = { t: v.t, stanno: [], suolo: SUOLO }; s.misura = v.misura; }
      else for (let k = 0; k < 10 && !I; k++) I = interno(s, usc, r0.figlio('stanza' + s.id + '.' + k), fis, invDi(s.reg), reg.tema, k);
      if (!I) return null;
      const casette = p.stanze.filter(q => q.paese === s.id).map(q => q.mestiere), fuori = RUOLI.map(q => q[0]).filter(q => q !== 'anziano' && !casette.includes(q));
      s.t = I.t; s.el = contenuti(s, usc, I, r0.figlio('dentro' + s.id), par, reg, { fuori });
      if (!s.nome) s.nome = s.tipo === 'paese' ? unico(() => nomeProprio(rn)) : s.tipo === 'varco' ? 'Varco: ' + ABILITA[s.varco].varco : unico(() => TIPI[s.tipo].nome + ' ' + concorda(s.tipo, rn.scegli(TEMI[reg.tema].agg)));
      s.usc = usc.map(u => ({ lato: u.lato, verso: u.verso, col: u.col, riga: u.riga, serve: u.c.serve, segreto: u.c.segreto, c: u.c.id }));
    }
    const nomiF = mescola(rn, NOMI_F), nomiM = mescola(rn, NOMI_M); let k = 0, kf = 0, km = 0; for (const s of p.stanze) for (const e of s.el) if (e.tipo === 'png') { e.nome = FEMMINA[e.ruolo] ? nomiF[kf++ % nomiF.length] : nomiM[km++ % nomiM.length]; e.id = 'png_' + ++k; }
    const m = { versione: VERSIONE, par, W: p.W * MW, H: p.H * MH, piani: par.piani, stanze: p.stanze, colleg: p.colleg, regioni, ordine, inizio: p.stanze[0].id, tentativo };
    battute(m); return m;
  }
  const MASCH = { Corridoio: 1, Pozzo: 1, Salone: 1, Altare: 1, Rifugio: 1 }, concorda = (tipo, a) => MASCH[TIPI[tipo].nome] && /^(umida|cieca|franata|spezzata|spenta|muta|profonda|azzurra|sospesa|crepata)$/.test(a) ? a.slice(0, -1) + 'o' : a;
  // Le battute dicono cose vere di questa mappa: dove si va, che cosa serve. Sono spunti da riscrivere: l'aggancio e' l'id del PNG.
  function battute(m) {
    const reg = i => m.regioni[i]; for (const s of m.stanze) for (const e of s.el) { if (e.tipo !== 'png') continue; const R = reg(s.reg), poi = reg(s.reg + 1), ab = R.da && ABILITA[R.da], altro = m.stanze.find(q => q.tipo === 'paese' && q.id !== s.id && q.id !== s.paese);
      const b = { anziano: poi ? ['La prossima regione è «' + poi.nome + '», ma la strada è chiusa da ' + ABILITA[poi.serve].art + ' ' + ABILITA[poi.serve].varco + '.', ab.nome + ': è quello che ti serve per passare. Si trova in «' + R.nome + '».'] : ['Qui finisce la strada. Chi comanda «' + R.nome + '» ti aspetta nella sua arena.'],
        cartografo: ['Ho segnato ' + m.stanze.filter(q => q.reg === s.reg && q.tipo !== 'segreta').length + ' stanze in «' + R.nome + '».', m.stanze.some(q => q.reg === s.reg && q.tipo === 'segreta') ? 'Alcune pareti, però, suonano a vuoto.' : 'Qui le pareti sono tutte piene, le ho battute una per una.'],
        mercante: ['Guarda pure con calma. Qui dentro non entra nessuna bestia.'], fabbro: ['Se torni intero, ti sistemo la lama.'], locanda: ['Il letto è caldo e la porta tiene. Riposati.'], guaritrice: ['Fammi vedere quelle ferite prima di ripartire.'],
        guardia: [altro ? 'Se ti serve un altro posto sicuro, c\'è ' + altro.nome + '.' : 'Questo è l\'unico posto sicuro della zona. Non fare tardi.'], bambina: [m.piani > 1 ? 'Lo sai che dietro le case c\'è altro? Basta girarsi e andare in fondo.' : 'Io da grande faccio l\'esploratrice.'] };
      e.battute = b[e.ruolo] || ['…']; }
  }
  function griglie(m) { const G = Array.from({ length: m.piani }, () => new Uint8Array(m.W * m.H).fill(T.PIENO)); for (const s of m.stanze) { const w = s.w * MW, h = s.h * MH; for (let y = 0; y < h; y++) G[s.z].set(s.t.subarray(y * w, y * w + w), (s.y * MH + y) * m.W + s.x * MW); } return G; }
  function portePiano(m) { const M = new Map(), SH = m.W * m.H, perId = new Map(m.stanze.map(s => [s.id, s])), id = (s, u) => s.z * SH + (s.y * MH + u.riga) * m.W + s.x * MW + u.col;
    for (const s of m.stanze) for (const u of s.usc) if (u.lato === 'F' || u.lato === 'P') { const q = perId.get(u.verso), v = q && q.usc.find(k => k.c === u.c); if (!v) continue; const i = id(s, u); if (!M.has(i)) M.set(i, []); M.get(i).push({ a: id(q, v), serve: u.serve }); } return M; }
  // La partita vera, senza credere alla costruzione: si parte dal paese a mani vuote, si raccoglie quello che si tocca, si riprova.
  //   raggiunte: ogni stanza si raggiunge     ordine: nessuna regione si apre prima della sua abilita'     ritorno: da ogni casella si torna al paese (niente vicoli senza uscita)
  function verifica(m) {
    const casa = m.stanze.find(s => s.id === m.inizio); if (!casa || !casa.el.some(e => e.tipo === 'salvataggio')) return { ok: false, errori: ['Manca il salvataggio di partenza'], tappe: [], stanze: m.stanze.length };
    const G = griglie(m), porte = portePiano(m), SH = m.W * m.H, fis = { salto: m.par.salto, lungo: m.par.lungo }, inv = {}, ini = m.stanze.find(s => s.id === m.inizio), sv = ini.el.find(e => e.tipo === 'salvataggio'), idE = (s, e) => s.z * SH + (s.y * MH + e.y) * m.W + s.x * MW + e.x, start = idE(ini, sv), tappe = [];
    const stanzaDi = Array.from({ length: m.piani }, () => new Int16Array(m.W / MW * (m.H / MH))); for (const s of m.stanze) for (let b = s.y; b < s.y + s.h; b++) for (let a = s.x; a < s.x + s.w; a++) stanzaDi[s.z][b * (m.W / MW) + a] = s.id;
    const doveSta = i => { const z = Math.floor(i / SH), q = i - z * SH, x = q % m.W, y = (q - x) / m.W; return stanzaDi[z][Math.floor(y / MH) * (m.W / MW) + Math.floor(x / MW)]; };
    const errori = []; let raggiunte = new Set(), preso = null;
    for (let giro = 0; giro <= m.ordine.length + 1; giro++) { const P = Passo(m.W, m.H, m.piani, G, fis, inv, porte), e = P.esplora(start, true); preso = e.preso; raggiunte = new Set(e.coda.map(doveSta));
      const fuori = P.senzaRitorno(e, start); if (fuori.length) errori.push('Senza ritorno in: ' + [...new Set(fuori.map(doveSta))].join(', '));
      const n = Object.keys(inv).length, troppo = m.stanze.filter(s => s.reg > n && raggiunte.has(s.id)); if (troppo.length) errori.push('Aperte prima del tempo: ' + troppo.map(s => s.id).join(', '));
      const tardi = m.stanze.filter(s => s.reg <= n && s.el.some(q => !e.preso[idE(s, q)])).map(s => s.id); if (tardi.length) errori.push('Con le abilità della zona non si arriva a tutto in: ' + tardi.join(', '));
      const nuove = m.stanze.flatMap(s => s.el.filter(q => q.tipo === 'abilita' && !inv[q.abilita] && e.preso[idE(s, q)]).map(q => q.abilita));
      tappe.push({ con: Object.keys(inv), stanze: raggiunte.size, trova: nuove.slice() }); if (!nuove.length) break; for (const a of nuove) inv[a] = true; }
    const perse = m.stanze.filter(s => !raggiunte.has(s.id)).map(s => s.id); if (perse.length) errori.push('Stanze irraggiungibili: ' + perse.join(', '));
    const cose = m.stanze.flatMap(s => s.el.filter(e => !preso[idE(s, e)]).map(e => e.tipo + ' in ' + s.id)); if (cose.length) errori.push('Cose irraggiungibili: ' + cose.join(', '));
    return { ok: !errori.length, errori, tappe, stanze: m.stanze.length };
  }
  function genera(p) {
    const par = normalizza(p); let ultima = null;
    for (let k = 0; k < 80; k++) { const m = componi(par, k); if (!m) continue; m.verifica = verifica(m); ultima = m; if (m.verifica.ok) break; }
    if (!ultima) throw new Error('Con questi parametri non trovo una mappa: prova un altro seme o meno varchi.');
    return ultima;
  }
  // Vista Giocatore: via stanze segrete, passaggi nascosti e contenuti da scoprire. I muri finti diventano muri, arena e altari stanze qualunque.
  function vista(m, master) {
    if (master) return m; const via = new Set(m.stanze.filter(s => s.tipo === 'segreta').map(s => s.id));
    return Object.assign({}, m, { giocatore: true, stanze: m.stanze.filter(s => !via.has(s.id)).map(s => Object.assign({}, s, s.tipo === 'boss' || s.tipo === 'altare' ? { tipo: 'stanza', nome: 'Stanza da scoprire', abilita: undefined } : null, { t: s.t.map(q => q === T.FINTO ? T.PIENO : q), usc: s.usc.filter(u => !u.segreto), el: s.el.filter(e => e.tipo === 'salvataggio' || e.tipo === 'png') })), colleg: m.colleg.filter(c => !c.segreto) });
  }

  // ---------- JSON ----------
  function comeJson(m, nome, note) {
    const LATO = { O: 'sinistra', E: 'destra', N: 'sopra', S: 'sotto', F: 'sfondo', P: 'primo_piano' }, reg = m.regioni, v = m.verifica || {};
    return { formato: 'rokolam-scorrimento', versione_formato: FORMATO, nome: nome || 'Mappa', vista: m.giocatore ? 'giocatore' : 'master', parametri: m.par,
      unita: { casella_m: 1, modulo: [MW, MH], griglia: [m.W, m.H], piani: m.piani, distanza_piani: 12, origine: 'in alto a sinistra, y verso il basso' },
      personaggio: { larghezza: 1, altezza: 2, salto_alto: m.par.salto, salto_lungo: m.par.lungo, scatto: SCATTO },
      legenda: { '.': 'vuoto', '#': 'pieno', '=': 'piattaforma (si attraversa da sotto, giù per scendere)', H: 'scala', '^': 'spuntoni', '~': 'acqua bassa (si cammina sul fondo)', x: 'muro crepato (colpo pesante)', '?': 'muro finto (si attraversa)', D: 'cancello (chiave)' },
      inizio: m.inizio, regioni: reg.map(r => ({ id: r.id, nome: r.nome, tema: r.tema, serve: r.serve, abilita_da_trovare: m.giocatore ? null : r.da })),
      abilita: m.ordine.map(a => Object.assign({ id: a }, ABILITA[a])),
      stanze: m.stanze.map(s => { const w = s.w * MW, h = s.h * MH, righe = []; for (let y = 0; y < h; y++) { let q = ''; for (let x = 0; x < w; x++) q += SEGNI[s.t[y * w + x]]; righe.push(q); }
        return { id: s.id, nome: s.nome, tipo: s.tipo, sicura: !!TIPI[s.tipo].hub || s.tipo === 'salvataggio', segreta: s.tipo === 'segreta', regione: s.reg, piano: s.z, x: s.x * MW, y: s.y * MH, larghezza: w, altezza: h, righe,
          uscite: s.usc.map(u => ({ verso: u.verso, lato: LATO[u.lato], casella: [u.col, Math.max(0, u.riga)], profondita: u.lato === 'F' || u.lato === 'P', comando: u.lato === 'F' ? 'su' : u.lato === 'P' ? 'giu' : null, serve: u.serve, segreta: u.segreto })),
          elementi: s.el.map(e => Object.assign({}, e)), note: note && note[s.id] || undefined }; }),
      verifica: { ok: !!v.ok, errori: v.errori || [], tappe: m.giocatore ? undefined : v.tappe } };
  }

  Lab.Scorri = { VERSIONE, FORMATO, T, SEGNI, MW, MH, TAGLIE, TEMI, TIPI, ABILITA, RUOLI, MAX_PIANI, MAX_VARCHI, MAX_HUB, SCATTO, normalizza, genera, componi, vista, verifica, griglie, portePiano, comeJson, Passo, cercaVarco, gittata };
})(typeof globalThis !== 'undefined' ? globalThis : this);
