// Rokolam's Lab: stili grafici del dungeon.
// Uno stile decide carta, colori, bordi e forma delle caselle; l'epoca decide il carattere e il segno delle porte;
// la civiltà che presidia il luogo dà la tinta a porte, cancelli e filetto della tavola.
// Legenda e scala non stanno mai sopra la pianta: sulla pagina sono elementi a parte, nella tavola esportata hanno una fascia loro.
(function (root) {
  'use strict';
  const Lab = root.Lab, D = Lab.Dungeon, T = D.T, h = Lab.h;
  const SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif', SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
    SLAB = 'Rockwell, "Roboto Slab", "Courier New", Georgia, serif', MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  const CARATTERE = { fantasy: SERIF, storico: SERIF, dark: SERIF, industriale: SLAB, moderno: SANS, postapo: MONO };
  const PORTA = { fantasy: 'asse', storico: 'asse', dark: 'asse', industriale: 'paratia', moderno: 'paratia', postapo: 'rotta' };
  const AUTO = { fantasy: 'pergamena', storico: 'pergamena', dark: 'inchiostro', industriale: 'blueprint', moderno: 'blueprint', postapo: 'inchiostro' };
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

  //           MURO       PAV        CORR       PORTA      SEGRETA    ERBA       BOSCO      ROCCIA     ACQUA      SECCA      MACERIE    RELITTO    BANCHINA   COPERTURA  CORRENTE   CRESTA
  const STILI = {
    pergamena: { nome: 'Pergamena', sotto: 'Atlante: carta calda, inchiostro seppia, muri tratteggiati.',
      pal: ['#d3bf90', '#f5e9c9', '#ecddb6', '#f5e9c9', '#f5e9c9', '#dbd8a2', '#b3b878', '#ad9774', '#a8c3c1', '#cfdccb', '#d8c79d', '#b98f5c', '#cfa96c', '#f5e9c9', '#a8c3c1', '#d9c793'],
      carta: '#efe0b9', testo: '#3b2a17', tenue: '#7d6646', ink: '#3b2a17', riga: 'rgba(59,42,23,0.13)', acc: '#2f6b4f', oro: '#a2600a', rosso: '#9c2f1c', porta: '#6b3f12', corrente: '#4f7f86',
      disco: '#3b2a17', cifra: '#f8efd6', orlo: '#f5e9c9', bordo: ['#3b2a17', 0.14], tratteggio: 'rgba(59,42,23,0.3)' },
    blueprint: { nome: 'Blueprint', sotto: 'Tattico: tavola tecnica blu, linee bianche, carattere da disegno.',
      pal: ['#173f7c', '#2a62a8', '#2a62a8', '#2a62a8', '#2a62a8', '#27609d', '#225688', '#143868', '#3b7fc4', '#5795cf', '#2f66a8', '#3f73a8', '#477db3', '#2a62a8', '#3b7fc4', '#3069ad'],
      carta: '#1a4788', testo: '#eaf2ff', tenue: '#a9c3ea', ink: '#0f2f5e', riga: 'rgba(232,241,255,0.17)', acc: '#ffe27a', oro: '#ffb85c', rosso: '#ff9a8a', porta: '#ffffff', corrente: '#d6e8ff',
      disco: '#0f2f5e', cifra: '#ffffff', orlo: '#eaf2ff', bordo: ['#eaf2ff', 0.1], tratteggio: 'rgba(232,241,255,0.14)', tratto: 'rgba(232,241,255,0.78)', carattere: MONO },
    holo: { nome: 'Holo', sotto: 'Sci-fi: proiezione su fondo nero, contorni luminosi.',
      pal: ['#05080d', '#0e2a33', '#0b222a', '#0e2a33', '#0e2a33', '#0d2a1f', '#0a2218', '#151a24', '#101a3a', '#16305a', '#1a2228', '#2a1a33', '#22203a', '#0e2a33', '#101a3a', '#16302a'],
      carta: '#05080d', testo: '#c9f6ff', tenue: '#5b93a0', ink: '#04070b', riga: 'rgba(92,242,255,0.12)', acc: '#5cf2ff', oro: '#ffd45c', rosso: '#ff4f8b', porta: '#b6ff7a', corrente: '#8f9bff',
      disco: '#04070b', cifra: '#c9f6ff', orlo: '#5cf2ff', bordo: ['#5cf2ff', 0.09], bagliore: 0.5, tratto: 'rgba(92,242,255,0.7)', carattere: MONO },
    inchiostro: { nome: 'Inchiostro', sotto: 'Dark editorial: fondo scuro, pietra chiara. In stampa passa su carta.',
      pal: ['#1b1c18', '#bfb69f', '#a29a83', '#bfb69f', '#bfb69f', '#5a6d44', '#374b30', '#4f4e48', '#2c5d7c', '#7da5ac', '#978d73', '#8f6f49', '#b3965f', '#bfb69f', '#2c5d7c', '#93916f'],
      carta: '#1b1c18', testo: '#e9e4d4', tenue: '#9c978a', ink: '#12130f', riga: 'rgba(0,0,0,0.17)', acc: '#74d6bb', oro: '#e8b85f', rosso: '#f08469', porta: '#d9a441', corrente: '#9fd0e6',
      disco: '#12130f', cifra: '#f6f2e6', orlo: '#e9e4d4', stampa: 'carta' },
    tavolo: { nome: 'Esagoni', sotto: 'Hex-crawl da tavolo: esagoni pieni, colori netti. Passi e fronti restano contati sulla griglia quadra.',
      pal: ['#3a3d38', '#e9dfc6', '#d5c9aa', '#e9dfc6', '#e9dfc6', '#8fbf5a', '#4f8f3f', '#8a8780', '#3f8fd0', '#8fc8e6', '#c2b18a', '#a9743f', '#c99a52', '#e9dfc6', '#3f8fd0', '#c9c08a'],
      carta: '#262a25', testo: '#f1ecdc', tenue: '#a7a391', ink: '#1f211d', riga: 'rgba(0,0,0,0.3)', acc: '#39c79f', oro: '#f2b233', rosso: '#e2503a', porta: '#7a4a12', corrente: '#e8f6ff',
      disco: '#1f211d', cifra: '#ffffff', orlo: '#ffffff', forma: 'esagoni' },
    // solo per la stampa: «Inchiostro» su carta, e la scelta «carta chiara» per risparmiare inchiostro con qualsiasi stile
    carta: { nascosto: true, nome: 'Inchiostro su carta', sotto: '',
      pal: ['#34322d', '#fbf9f2', '#efe9d8', '#fbf9f2', '#fbf9f2', '#e2ebd3', '#b1c799', '#918e86', '#abcee1', '#d9eaeb', '#ddd4bd', '#cfae84', '#dec697', '#fbf9f2', '#abcee1', '#ddd7bc'],
      carta: '#fbf9f2', testo: '#1c1b18', tenue: '#6d6a62', ink: '#1c1b18', riga: 'rgba(28,27,24,0.12)', acc: '#17685a', oro: '#9a6200', rosso: '#a3321f', porta: '#7a4a12', corrente: '#3f7fa3',
      disco: '#1c1b18', cifra: '#f6f2e6', orlo: '#fbf9f2' } };
  const ORDINE = ['pergamena', 'blueprint', 'holo', 'inchiostro', 'tavolo'];
  const LEGENDA = [[T.PAV, 'Pavimento, radura'], [T.CORR, 'Corridoio, sentiero'], [T.PORTA, 'Porta, cancello'], [T.SEGRETA, 'Passaggio segreto'], [T.ERBA, 'Erba'], [T.BOSCO, 'Bosco: copre e rallenta'], [T.CRESTA, 'Cresta: domina'], [T.ROCCIA, 'Roccia: non si passa'],
    [T.ACQUA, 'Acqua profonda: a nuoto'], [T.SECCA, 'Secca, guado'], [T.CORRENTE, 'Corrente'], [T.MACERIE, 'Macerie'], [T.RELITTO, 'Relitto'], [T.BANCHINA, 'Banchina'], [T.COPERTURA, 'Riparo'], [T.MURO, 'Muro, roccia piena']];

  // Tinta della civiltà: se il JSON del Simulatore porta il colore del popolo vale quello (par.tinta); altrimenti i colori delle quattro razze di base e, per un nome qualunque, una tinta stabile ricavata dal nome.
  const RAZZE = [['uman', '#c43a30'], ['elf', '#2e8c48'], ['nan', '#786096'], ['noma', '#d68c1e']];
  const tintaDi = civ => { const n = norm(civ); if (!n) return null; const r = RAZZE.find(x => n.split(/[^a-z]+/).some(w => w.startsWith(x[0]))); return r ? r[1] : 'hsl(' + (D.hash(n) % 360) + ', 52%, 50%)'; };

  const idDi = x => x && STILI[x.stile] && !STILI[x.stile].nascosto ? x.stile : AUTO[x && x.par && x.par.strato] || 'inchiostro';
  const autoDi = x => AUTO[x && x.par && x.par.strato] || 'inchiostro';
  // o.stampa: lo stile sceglie la sua versione per la carta; o.carta: carta chiara comunque
  function risolvi(x, o) {
    o = o || {}; let id = idDi(x); if (o.carta) id = 'carta'; else if (o.stampa && STILI[id].stampa) id = STILI[id].stampa;
    const s = STILI[id], strato = x && x.par ? x.par.strato : 'fantasy', tinta = (x && x.par && /^#[0-9a-f]{6}$/i.test(x.par.tinta || '') ? x.par.tinta : null) || tintaDi(x && x.par && x.par.civilta);
    return Object.assign({ id }, s, { carattere: s.carattere || CARATTERE[strato] || SANS, portaTipo: PORTA[strato] || 'asse', tinta, porta: tinta || s.porta, esagoni: s.forma === 'esagoni' });
  }
  const scurisci = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = 1 - k, r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f); return 'rgb(' + r + ',' + g + ',' + b + ')'; };
  const R3 = 0.8660254, RE = 0.5773503;

  function dipingi(cv, d, st, o) {
    o = o || {}; const c = o.cella || 16, W = d.W, H = d.H, pal = st.pal, g = cv.getContext('2d'), celle = d.celle, esa = st.esagoni;
    cv.width = Math.ceil((W + (esa ? 0.5 : 0)) * c); cv.height = Math.ceil(esa ? (H - 1) * c * R3 + c * RE * 2 : H * c);
    const centro = (x, y) => esa ? [(x + 0.5 + (y & 1) * 0.5) * c, y * c * R3 + c * RE] : [x * c + c / 2, y * c + c / 2];
    const esagono = (cx, cy) => { g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3, px = cx + Math.cos(a) * c * RE, py = cy + Math.sin(a) * c * RE; if (k) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); };
    const pieno = (x, y) => x < 0 || y < 0 || x >= W || y >= H || celle[y * W + x] === T.MURO;
    const caso = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 7;
    const segno = (t, k) => st.tratto || scurisci(pal[t], k);
    g.fillStyle = st.carta; g.fillRect(0, 0, cv.width, cv.height); g.lineCap = 'round'; g.lineJoin = 'round';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = celle[y * W + x], [cx, cy] = centro(x, y), q = esa ? c * 0.8 : c, px = cx - q / 2, py = cy - q / 2, k = caso(x, y);
      g.fillStyle = pal[t];
      if (esa) { esagono(cx, cy); g.fill(); if (t !== T.MURO) { g.strokeStyle = st.riga; g.lineWidth = Math.max(1, c * 0.05); g.stroke(); } }
      else { g.fillRect(px, py, c, c);
        if (t === T.MURO && st.tratteggio) { g.strokeStyle = st.tratteggio; g.lineWidth = Math.max(1, c * 0.06); g.beginPath(); g.moveTo(px, py + c); g.lineTo(px + c, py); g.moveTo(px, py + c / 2); g.lineTo(px + c / 2, py); g.moveTo(px + c / 2, py + c); g.lineTo(px + c, py + c / 2); g.stroke(); }
        if (t !== T.MURO && t !== T.ROCCIA) { g.strokeStyle = st.riga; g.lineWidth = 1; g.strokeRect(px + 0.5, py + 0.5, c, c); } }
      if (t === T.BOSCO) { g.fillStyle = segno(t, 0.25); g.beginPath(); g.arc(px + q * (0.38 + k * 0.04), py + q * (0.42 + ((k * 3) % 7) * 0.03), q * 0.3, 0, 7); if (st.tratto) { g.strokeStyle = st.tratto; g.lineWidth = Math.max(1, q * 0.07); g.stroke(); } else g.fill(); }
      else if (t === T.ROCCIA) { g.strokeStyle = segno(t, 0.28); g.lineWidth = Math.max(1, q * 0.09); g.beginPath(); g.moveTo(px + q * 0.2, py + q * (0.7 - k * 0.03)); g.lineTo(px + q * 0.5, py + q * 0.3); g.lineTo(px + q * 0.82, py + q * 0.66); g.stroke(); }
      else if (t === T.MACERIE) { g.fillStyle = segno(t, 0.4); for (let n = 0; n < 3; n++) { g.beginPath(); g.arc(px + q * (0.25 + ((k + n * 3) % 5) * 0.13), py + q * (0.28 + ((k * 2 + n * 2) % 5) * 0.12), q * 0.1, 0, 7); g.fill(); } }
      else if (t === T.COPERTURA) { const m = q * 0.18; g.beginPath(); if (g.roundRect) g.roundRect(px + m, py + m, q - 2 * m, q - 2 * m, q * 0.16); else g.rect(px + m, py + m, q - 2 * m, q - 2 * m); if (st.tratto) { g.strokeStyle = st.tratto; g.lineWidth = Math.max(1, q * 0.09); g.stroke(); } else { g.fillStyle = segno(t, 0.6); g.fill(); } }
      else if (t === T.PORTA || t === T.SEGRETA) {
        const oriz = pieno(x - 1, y) && pieno(x + 1, y) || (!pieno(x, y - 1) && !pieno(x, y + 1) && (celle[y * W + x - 1] === T.MURO || celle[y * W + x + 1] === T.MURO));
        const linea = (a, b, s) => { g.beginPath(); if (oriz) { g.moveTo(px + q * a, cy + q * s); g.lineTo(px + q * b, cy + q * s); } else { g.moveTo(cx + q * s, py + q * a); g.lineTo(cx + q * s, py + q * b); } g.stroke(); };
        if (t === T.SEGRETA) { g.strokeStyle = st.oro; g.lineWidth = Math.max(2, q * 0.26); g.setLineDash([q * 0.22, q * 0.2]); linea(0.08, 0.92, 0); g.setLineDash([]); }
        else { g.strokeStyle = st.porta;
          if (st.portaTipo === 'paratia') { g.lineWidth = Math.max(1.5, q * 0.11); linea(0.06, 0.94, -0.15); linea(0.06, 0.94, 0.15); g.fillStyle = st.porta; g.fillRect(cx - q * 0.09, cy - q * 0.09, q * 0.18, q * 0.18); }
          else if (st.portaTipo === 'rotta') { g.lineWidth = Math.max(2, q * 0.24); linea(0.08, 0.38, 0); linea(0.66, 0.92, 0.06); }
          else { g.lineWidth = Math.max(2, q * 0.26); linea(0.08, 0.92, 0); } } }
      else if (t === T.SECCA) { g.strokeStyle = segno(t, 0.22); g.lineWidth = Math.max(1, q * 0.07); g.beginPath(); g.moveTo(px + q * 0.2, py + q * (0.45 + (k % 3) * 0.1)); g.quadraticCurveTo(px + q * 0.5, py + q * (0.3 + (k % 3) * 0.1), px + q * 0.8, py + q * (0.45 + (k % 3) * 0.1)); g.stroke(); }
      else if (t === T.RELITTO || t === T.BANCHINA) { g.strokeStyle = segno(t, 0.3); g.lineWidth = 1; g.beginPath(); g.moveTo(px, cy); g.lineTo(px + q, cy); g.stroke(); }
      else if (t === T.CRESTA) { g.strokeStyle = segno(t, 0.22); g.lineWidth = Math.max(1, q * 0.07); g.beginPath(); g.moveTo(px + q * 0.2, py + q * 0.75); g.lineTo(px + q * 0.75, py + q * 0.2); g.stroke(); }
      else if (t === T.CORRENTE) { const v = (d.correnti || {})[y * W + x] || [1, 0], a = q * 0.3; g.strokeStyle = st.corrente; g.lineWidth = Math.max(1.2, q * 0.1);
        g.beginPath(); g.moveTo(cx - v[0] * a, cy - v[1] * a); g.lineTo(cx + v[0] * a, cy + v[1] * a); g.moveTo(cx + v[0] * a - (v[0] * 0.5 - v[1] * 0.5) * a, cy + v[1] * a - (v[1] * 0.5 + v[0] * 0.5) * a); g.lineTo(cx + v[0] * a, cy + v[1] * a); g.lineTo(cx + v[0] * a - (v[0] * 0.5 + v[1] * 0.5) * a, cy + v[1] * a - (v[1] * 0.5 - v[0] * 0.5) * a); g.stroke(); }
    }
    // bordo tra ciò che si calpesta e il pieno: è il tratto che dà il carattere allo stile
    if (st.bordo && !esa) { g.strokeStyle = st.bordo[0]; g.lineWidth = Math.max(1.5, c * st.bordo[1]); if (st.bagliore) { g.shadowColor = st.bordo[0]; g.shadowBlur = c * st.bagliore; } g.beginPath();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (celle[y * W + x] === T.MURO) continue; const px = x * c, py = y * c;
        if (pieno(x - 1, y)) { g.moveTo(px, py); g.lineTo(px, py + c); } if (pieno(x + 1, y)) { g.moveTo(px + c, py); g.lineTo(px + c, py + c); } if (pieno(x, y - 1)) { g.moveTo(px, py); g.lineTo(px + c, py); } if (pieno(x, y + 1)) { g.moveTo(px, py + c); g.lineTo(px + c, py + c); } }
      g.stroke(); g.shadowBlur = 0; g.shadowColor = 'transparent'; }
    // zona scelta: contorno
    const sel = o.sel ? d.zone.find(z => z.id === o.sel) : null;
    if (sel) { const set = new Set(sel.celle); g.strokeStyle = st.acc; g.lineWidth = Math.max(2, c * 0.2);
      if (esa) { g.lineWidth = Math.max(1.5, c * 0.12); for (const i of sel.celle) { const x = i % W, y = (i - x) / W; if (set.has(i - 1) && set.has(i + 1) && set.has(i - W) && set.has(i + W)) continue; const p = centro(x, y); esagono(p[0], p[1]); g.stroke(); } }
      else { g.beginPath(); for (const i of sel.celle) { const x = i % W, y = (i - x) / W, px = x * c, py = y * c; if (!set.has(i - 1) || x === 0) { g.moveTo(px, py); g.lineTo(px, py + c); } if (!set.has(i + 1) || x === W - 1) { g.moveTo(px + c, py); g.lineTo(px + c, py + c); } if (!set.has(i - W)) { g.moveTo(px, py); g.lineTo(px + c, py); } if (!set.has(i + W)) { g.moveTo(px, py + c); g.lineTo(px + c, py + c); } } g.stroke(); } }
    // segni: trappole e bottino (arrivano solo al Master), ingresso
    for (const e of d.elementi) { const [cx, cy] = centro(e.x, e.y);
      if (e.tipo === 'trappola') { g.strokeStyle = st.rosso; g.lineWidth = Math.max(2, c * 0.18); const a = c * 0.3; g.beginPath(); g.moveTo(cx - a, cy - a); g.lineTo(cx + a, cy + a); g.moveTo(cx + a, cy - a); g.lineTo(cx - a, cy + a); g.stroke(); }
      else if (e.tipo === 'bottino') { const bx = cx + c * 1.25, by = cy - c * 0.9, a = c * 0.42; g.fillStyle = st.oro; g.strokeStyle = st.ink; g.lineWidth = Math.max(1, c * 0.08); g.beginPath(); g.moveTo(bx, by - a); g.lineTo(bx + a, by); g.lineTo(bx, by + a); g.lineTo(bx - a, by); g.closePath(); g.fill(); g.stroke(); }
      else if (e.tipo === 'ingresso') { g.fillStyle = st.acc; g.strokeStyle = st.ink; g.lineWidth = Math.max(1, c * 0.1); g.beginPath(); g.arc(cx, cy, c * 0.62, 0, 7); g.fill(); g.stroke(); g.fillStyle = st.ink; g.font = '700 ' + Math.round(c * 0.56) + 'px ' + SANS; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('IN', cx, cy + c * 0.04); } }
    // numeri delle zone
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const z of d.zone) { const [cx, cy] = centro(z.cx, z.cy), ke = o.numeri || 1, r = c * ke * (z.id > 9 ? 0.86 : 0.78), ing = z.id === d.ingresso, meta = d.meta && z.id === d.meta;
      g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = ing ? st.acc : meta ? st.oro : st.disco; g.fill(); g.lineWidth = Math.max(1.5, c * 0.12); g.strokeStyle = z.segreta ? st.oro : st.orlo; if (z.segreta) g.setLineDash([c * 0.24, c * 0.2]); g.stroke(); g.setLineDash([]);
      g.fillStyle = ing || meta ? st.ink : st.cifra; g.font = '700 ' + Math.round(c * ke * (z.id > 9 ? 0.8 : 0.93)) + 'px ' + st.carattere; g.fillText(String(z.id), cx, cy + c * ke * 0.05); }
    // scale tra i piani: targhetta con il profilo dei gradini e una freccia (in giù per chi scende, in su per chi sale). Sopra i numeri, così non restano mai nascoste.
    for (const e of d.elementi) { if (e.tipo !== 'scala') continue; const [cx, cy] = centro(e.x, e.y), s = c * 1.3, x0 = cx - s / 2, y0 = cy - s / 2, giu = e.verso === 'giu', P = (u, v) => [x0 + u * s, y0 + (giu ? v : 1 - v) * s];
      g.fillStyle = st.acc; g.strokeStyle = st.ink; g.lineWidth = Math.max(1, c * 0.1); g.beginPath(); g.rect(x0, y0, s, s); g.fill(); g.stroke();
      g.lineWidth = Math.max(1.2, c * 0.12); g.beginPath(); [[0.16, 0.3], [0.38, 0.3], [0.38, 0.52], [0.6, 0.52], [0.6, 0.74], [0.84, 0.74]].forEach(([u, v], k) => { const p = P(u, v); if (k) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke();
      const a = P(0.74, 0.46), b = P(0.6, 0.18), q = P(0.88, 0.18); g.fillStyle = st.ink; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(q[0], q[1]); g.closePath(); g.fill(); }
    return cv;
  }

  // voci della legenda: solo ciò che su questa pianta c'è davvero
  function voci(d, st) {
    const presenti = new Set(d.celle), ha = (tipo, verso) => d.elementi.some(e => e.tipo === tipo && (!verso || e.verso === verso)), segni = ha('ingresso') ? [['IN', 'Ingresso', st.acc]] : [];
    if (ha('scala', 'su')) segni.push(['▲', 'Scala che sale', st.acc]); if (ha('scala', 'giu')) segni.push(['▼', 'Scala che scende', st.acc]);
    if (d.meta) segni.push(['◆', 'Meta e bottino', st.oro]); else if (ha('bottino')) segni.push(['◆', 'Bottino', st.oro]); if (ha('trappola')) segni.push(['✕', 'Trappola', st.rosso]);
    return { terreni: LEGENDA.filter(l => presenti.has(l[0])).map(([t, n]) => [t, n, t === T.PORTA ? st.porta : t === T.SEGRETA ? st.oro : t === T.COPERTURA ? st.tratto || scurisci(st.pal[t], 0.6) : st.pal[t]]), segni };
  }
  const virgola = n => String(Math.round(n * 10) / 10).replace('.', ',');
  const unita = st => st.esagoni ? 'esagono' : 'quadretto';
  function legenda(d, st) {
    const v = voci(d, st);
    return h('div.dg-legenda', v.terreni.map(([t, n, col]) => h('span', h('i', { style: 'background:' + col }), n)), v.segni.map(([s, n, col]) => h('span', h('b', { style: 'color:' + col + ';background:' + st.carta }, s), n)));
  }
  // scala grafica: dieci caselle, larga in proporzione alla pianta che ha sopra
  function scala(d, st) {
    const larg = '--k:' + (10 / (d.W + (st.esagoni ? 0.5 : 0))).toFixed(5);
    return h('div.dg-scala', { role: 'img', 'aria-label': 'Scala: dieci caselle fanno ' + virgola(d.metri * 10) + ' metri' }, h('div.dg-scala-barra', { style: larg }, h('i'), h('i')),
      h('div.dg-scala-num', { style: larg }, h('span', '0'), h('span', virgola(d.metri * 5) + ' m'), h('span', virgola(d.metri * 10) + ' m')),
      h('small', '1 ' + unita(st) + ' = ' + virgola(d.metri) + ' m · griglia ' + d.W + ' × ' + d.H + ' · ' + Math.round(d.W * d.metri) + ' × ' + Math.round(d.H * d.metri) + ' m'));
  }

  // Tavola da esportare (visore, PNG): pianta in alto, sotto una fascia separata con titolo, legenda e scala.
  // I testi della fascia sono in proporzione alla larghezza della tavola (non alla casella), cosi' restano leggibili anche stampati su un A4.
  function tavola(d, x, st, o) {
    o = o || {}; const c = o.cella || 28, P = dipingi(document.createElement('canvas'), d, st, { cella: c, numeri: o.numeri }), u = Math.max(c, Math.round(P.width / 40)), m = Math.round(u * 0.9), v = voci(d, st), righeV = v.terreni.concat(v.segni.map(s => ['s', s[1], s[2], s[0]]));
    const largSx = u * 13.5, largLeg = P.width - largSx - u * 1.5, col = Math.max(1, Math.floor(largLeg / (u * 9.6))), nr = Math.ceil(righeV.length / col), rigaH = u * 1.14;
    const fascia = Math.round(Math.max(nr * rigaH + u * 2.1, u * 8.6)), cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = P.width + 2 * m; cv.height = m + P.height + Math.round(u * 0.9) + fascia + Math.round(m * 0.7);
    g.fillStyle = st.carta; g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(P, m, m); g.strokeStyle = st.bordo ? st.bordo[0] : st.tenue; g.lineWidth = Math.max(2, u * 0.08); g.strokeRect(m, m, P.width, P.height);
    // fascia: filetto con la tinta della civiltà
    const y0 = m + P.height + Math.round(u * 0.9); g.fillStyle = st.tinta || st.tenue; g.fillRect(m, y0, P.width, Math.max(3, Math.round(u * 0.16)));
    const car = (peso, px, fam) => { g.font = peso + ' ' + Math.round(px) + 'px ' + (fam || st.carattere); }, taglia = (t, larg) => { if (g.measureText(t).width <= larg) return t; while (t.length > 3 && g.measureText(t + '…').width > larg) t = t.slice(0, -1); return t.trim() + '…'; };
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    let y = y0 + u * 1.75; g.fillStyle = st.testo; car(700, u * 1.02); g.fillText(taglia(x.nome || 'Dungeon', largSx - u * 0.6), m, y);
    const AMB = D.AMBIENTI.find(a => a[0] === x.par.ambiente), STR = D.STRATI.find(s => s[0] === x.par.strato);
    g.fillStyle = st.tenue; car(500, u * 0.6); y += u * 0.95; g.fillText(taglia([AMB ? AMB[1] : '', STR ? STR[1] : '', x.par.civilta || ''].filter(Boolean).join(' · '), largSx - u * 0.6), m, y);
    y += u * 0.82; g.fillText(taglia((o.master ? 'Vista Master' : 'Vista Giocatore') + ' · seme ' + x.par.seme, largSx - u * 0.6), m, y);
    // scala: dieci caselle
    y += u * 1.25; car(700, u * 0.46, SANS); g.fillText('SCALA', m, y); y += u * 0.42;
    const bl = 10 * c, bh = Math.max(4, Math.round(u * 0.3)); g.strokeStyle = st.testo; g.lineWidth = Math.max(1, u * 0.05); g.fillStyle = st.testo; g.fillRect(m, y, bl / 2, bh); g.strokeRect(m, y, bl, bh);
    g.fillStyle = st.tenue; car(500, u * 0.52); g.fillText('0', m, y + bh + u * 0.68); g.textAlign = 'center'; g.fillText(virgola(d.metri * 5) + ' m', m + bl / 2, y + bh + u * 0.68); g.textAlign = 'right'; g.fillText(virgola(d.metri * 10) + ' m', m + bl, y + bh + u * 0.68);
    g.textAlign = 'left'; g.fillText('1 ' + unita(st) + ' = ' + virgola(d.metri) + ' m', m, y + bh + u * 1.42);
    // legenda
    const lx = m + largSx + u * 1.5, lw = largLeg / col; g.fillStyle = st.tenue; car(700, u * 0.46, SANS); g.fillText('LEGENDA', lx, y0 + u * 1.2);
    righeV.forEach((r, i) => { const cx = lx + (i % col) * lw, cy = y0 + u * 1.75 + Math.floor(i / col) * rigaH, q = u * 0.78;
      if (r[0] === 's') { g.fillStyle = r[2]; g.textAlign = 'center'; car(700, u * (r[3] === 'IN' ? 0.5 : 0.74), SANS); g.fillText(r[3], cx + q / 2, cy + q * 0.84); g.textAlign = 'left'; }
      else { g.fillStyle = r[0] === T.PORTA || r[0] === T.SEGRETA ? st.pal[T.PAV] : r[2]; g.fillRect(cx, cy, q, q);
        if (r[0] === T.MURO && st.tratteggio) { g.strokeStyle = st.tratteggio; g.lineWidth = Math.max(1, u * 0.06); g.beginPath(); g.moveTo(cx, cy + q); g.lineTo(cx + q, cy); g.stroke(); }
        if (r[0] === T.PORTA || r[0] === T.SEGRETA) { g.strokeStyle = r[2]; g.lineWidth = Math.max(2, u * 0.2); if (r[0] === T.SEGRETA) g.setLineDash([u * 0.18, u * 0.16]); g.beginPath(); g.moveTo(cx + q * 0.1, cy + q / 2); g.lineTo(cx + q * 0.9, cy + q / 2); g.stroke(); g.setLineDash([]); }
        g.strokeStyle = st.tenue; g.lineWidth = 1; g.strokeRect(cx + 0.5, cy + 0.5, q, q); }
      g.fillStyle = st.testo; car(500, u * 0.6); g.fillText(taglia(r[1], lw - u * 1.5), cx + u * 1.15, cy + q * 0.8); });
    return cv;
  }

  Lab.DungeonStili = { STILI, ORDINE, AUTO, idDi, autoDi, risolvi, dipingi, tavola, legenda, scala, voci, tintaDi };
})(typeof globalThis !== 'undefined' ? globalThis : this);
