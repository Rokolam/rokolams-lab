// Rokolam's Lab: scelta di un punto qualunque della mappa del Simulatore, dal mondo intero fino a una finestra di 50 km.
// La mappa sta sopra, scala e lettura del punto stanno sotto in un'area separata. Niente dipendenze.
// Con una mappa presa dal «JSON Master» disegna anche confini di nazioni e regioni, strade vere, ponti, cascate e passi, e propone i luoghi vicini da toccare.
(function () {
  'use strict';
  const { h } = Lab, Mp = Lab.Mappa;
  const FINESTRE = [[0, 'Mondo'], [2000, '2000 km'], [500, '500 km'], [150, '150 km'], [50, '50 km']];
  const TERRA = [null, [102, 116, 90], [141, 138, 120], [205, 213, 216], [173, 154, 108], [70, 97, 74]], ALTO = [222, 214, 196], BASSO = [29, 50, 70], FONDO = [14, 22, 33];
  const mix = (a, b, t) => 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')';
  const tonda = km => [10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5].find(v => v <= km / 3) || 5;

  // Finestra locale: proiezione piana attorno al centro, larga `km`. Rilievo a blocchi con curve di livello, poi fiumi, strade, luoghi (i più importanti sopra, nomi senza sovrapposizioni).
  function disegnaZona(cv, M, master, c, km, sel) {
    const W = cv.width, H = cv.height, x = cv.getContext('2d'), u = W / 520, kmGrado = Math.PI * M.pianeta.raggio / 180, cosL = Math.max(0.2, Math.cos(c.lat * Math.PI / 180)), kmPx = km / W;
    const aLat = py => c.lat - (py - H / 2) * kmPx / kmGrado, aLon = px => c.lon + (px - W / 2) * kmPx / (kmGrado * cosL);
    const px = (lat, lon) => { const d = ((lon - c.lon + 540) % 360) - 180; return [W / 2 + d * kmGrado * cosL / kmPx, H / 2 - (lat - c.lat) * kmGrado / kmPx]; };
    const B = Math.max(2, Math.round(3 * u)), nx = Math.ceil(W / B), ny = Math.ceil(H / B), q = new Float32Array(nx * ny), cl = new Uint8Array(nx * ny), pol = km <= 2000 && M.rilievo && M.rilievo.n ? new Int32Array(nx * ny * 2) : null, passo = km > 1000 ? 1000 : km > 300 ? 500 : km > 100 ? 200 : 100;
    for (let j = 0; j < ny; j++) { const la = aLat(j * B + B / 2); for (let i = 0; i < nx; i++) { const lo = aLon(i * B + B / 2), k = j * nx + i;
      if (la > 89.9 || la < -89.9) { q[k] = NaN; continue; } const f = Mp.campo(M, la, lo); q[k] = f[0]; cl[k] = f[1]; if (pol) { const z = Mp.politica(M, la, lo); pol[2 * k] = z[0]; pol[2 * k + 1] = z[1]; } } }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, v = q[k];
      if (v !== v) { x.fillStyle = '#0b1016'; x.fillRect(i * B, j * B, B, B); continue; }
      const d = i + 1 < nx ? q[k + 1] : v, s = j + 1 < ny ? q[k + nx] : v;
      if ((v > 0) !== (d > 0) || (v > 0) !== (s > 0)) x.fillStyle = '#d7dfe2';
      else if (v > 0 && (Math.floor(v / passo) !== Math.floor(d / passo) || Math.floor(v / passo) !== Math.floor(s / passo))) x.fillStyle = 'rgba(30,26,20,0.55)';
      else x.fillStyle = v <= 0 ? mix(BASSO, FONDO, Math.min(1, -v / 5000)) : mix(TERRA[cl[k]] || TERRA[1], ALTO, Math.min(0.75, v / 5200));
      x.fillRect(i * B, j * B, B, B); }
    // confini: dove cambia la nazione (segno forte) o la regione (segno leggero), a passo di cella della mappa
    if (pol) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (!(q[k] > 0)) continue; let forza = 0;
      for (const o of [i + 1 < nx ? k + 1 : -1, j + 1 < ny ? k + nx : -1]) { if (o < 0 || !(q[o] > 0)) continue; if (pol[2 * k] !== pol[2 * o]) forza = 2; else if (!forza && pol[2 * k + 1] !== pol[2 * o + 1]) forza = 1; }
      if (forza) { x.fillStyle = forza === 2 ? 'rgba(246,240,226,0.82)' : 'rgba(246,240,226,0.4)'; x.fillRect(i * B, j * B, B, B); } }
    const dentro = p => p[0] > -30 * u && p[0] < W + 30 * u && p[1] > -30 * u && p[1] < H + 30 * u;
    x.lineJoin = 'round'; x.strokeStyle = '#6fb1d6'; x.lineWidth = 1.6 * u;
    for (const f of M.fiumi) { x.beginPath(); let prec = null; for (const [la, lo] of f.pts) { const p = px(la, lo); if (!prec || Math.abs(p[0] - prec[0]) > W) x.moveTo(p[0], p[1]); else x.lineTo(p[0], p[1]); prec = p; } x.stroke(); }
    const vede = l => master || !l.nascosto, perId = new Map(M.luoghi.map(l => [l.id, l]));
    x.strokeStyle = 'rgba(233,228,214,0.6)'; x.lineWidth = 1 * u; x.setLineDash([4 * u, 3 * u]);
    for (const s of M.strade || []) { const a = perId.get(s.da), b = perId.get(s.a); if (!a || !b || !vede(a) || !vede(b)) continue;
      const linea = (s.pts && s.pts.length > 1 ? s.pts : [[a.lat, a.lon], [b.lat, b.lon]]).map(o => px(o[0], o[1])); if (!linea.some(dentro)) continue;
      x.strokeStyle = s.tipo === 'rotta' ? 'rgba(150,205,235,0.5)' : s.stato && s.stato !== 'attiva' ? 'rgba(233,228,214,0.32)' : 'rgba(233,228,214,0.6)';
      x.beginPath(); let prec = null; for (const p of linea) { if (!prec || Math.abs(p[0] - prec[0]) > W) x.moveTo(p[0], p[1]); else x.lineTo(p[0], p[1]); prec = p; } x.stroke(); }
    x.setLineDash([]); x.strokeStyle = '#e0634f'; x.lineWidth = 1.7 * u; const g = 3.4 * u;
    for (const k of M.conflitti) for (const b of k.battaglie) { const p = px(b.lat, b.lon); if (!dentro(p)) continue; x.beginPath(); x.moveTo(p[0] - g, p[1] - g); x.lineTo(p[0] + g, p[1] + g); x.moveTo(p[0] + g, p[1] - g); x.lineTo(p[0] - g, p[1] + g); x.stroke(); }
    const notevoli = km <= 500 ? (M.punti || []).filter(o => master || !o.segreto).map(o => ({ o, p: px(o.lat, o.lon) })).filter(o => dentro(o.p)) : [];
    for (const { o, p: [a, b] } of notevoli) { const r = 3 * u; x.lineWidth = 1.5 * u; x.strokeStyle = '#11161b';
      if (o.tipo === 'cascata') { x.fillStyle = '#8fd0f0'; x.beginPath(); x.moveTo(a - r, b - r); x.lineTo(a + r, b - r); x.lineTo(a, b + r); x.closePath(); x.fill(); x.stroke(); }
      else if (o.tipo === 'ponte') { x.lineWidth = 4.2 * u; x.beginPath(); x.moveTo(a - r * 1.3, b); x.lineTo(a + r * 1.3, b); x.stroke(); x.strokeStyle = '#f3efe4'; x.lineWidth = 2 * u; x.beginPath(); x.moveTo(a - r * 1.3, b); x.lineTo(a + r * 1.3, b); x.stroke(); }
      else { x.lineWidth = 4.2 * u; x.beginPath(); x.moveTo(a - r, b + r * 0.7); x.lineTo(a, b - r * 0.7); x.lineTo(a + r, b + r * 0.7); x.stroke(); x.strokeStyle = '#f3efe4'; x.lineWidth = 2 * u; x.beginPath(); x.moveTo(a - r, b + r * 0.7); x.lineTo(a, b - r * 0.7); x.lineTo(a + r, b + r * 0.7); x.stroke(); } }
    const ord = M.luoghi.filter(vede).map(l => ({ l, p: px(l.lat, l.lon), pr: l.capitale ? 0 : l.tipo === 'city' ? 1 : l.tipo === 'ruin' ? 3 : l.tipo === 'cave' ? 4 : 2 })).filter(o => dentro(o.p)).sort((a, b) => a.pr - b.pr);
    for (let n = ord.length - 1; n >= 0; n--) { const { l, p: [a, b] } = ord[n];
      if (l.tipo === 'cave') { const r = 3.6 * u; x.fillStyle = '#11161b'; x.beginPath(); x.moveTo(a, b - r - 1.6 * u); x.lineTo(a + r + 1.6 * u, b); x.lineTo(a, b + r + 1.6 * u); x.lineTo(a - r - 1.6 * u, b); x.closePath(); x.fill(); x.fillStyle = '#e8b85a'; x.beginPath(); x.moveTo(a, b - r); x.lineTo(a + r, b); x.lineTo(a, b + r); x.lineTo(a - r, b); x.closePath(); x.fill(); }
      else if (l.tipo === 'ruin') { const r = 2.4 * u; x.strokeStyle = '#11161b'; x.lineWidth = 3.2 * u; x.strokeRect(a - r, b - r, 2 * r, 2 * r); x.strokeStyle = '#e9e4d6'; x.lineWidth = 1.3 * u; x.strokeRect(a - r, b - r, 2 * r, 2 * r); }
      else { const r = (l.capitale ? 4.2 : l.tipo === 'city' ? 3.2 : 2.2) * u; x.fillStyle = '#11161b'; x.beginPath(); x.arc(a, b, r + 1.4 * u, 0, 7); x.fill(); x.fillStyle = '#f3efe4'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); if (l.capitale) { x.fillStyle = '#11161b'; x.beginPath(); x.arc(a, b, 1.6 * u, 0, 7); x.fill(); } } }
    const occupati = [], selP = sel ? px(sel.lat, sel.lon) : null; x.textBaseline = 'middle'; x.lineJoin = 'round';
    for (const { l, p: [a, b], pr } of ord) { if (km >= 2000 && pr > 1) continue; const corpo = (pr === 0 ? 12.5 : 11) * u; x.font = (pr <= 1 ? '700 ' : '600 ') + corpo + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
      const sopra = selP && Math.hypot(a - selP[0], b - selP[1]) < 12 * u, st = (sopra ? 21 : 7) * u; // sotto il mirino il nome si sposta, per restare leggibile
      const w = x.measureText(l.nome).width, r = [a + st, b - corpo * 0.7, w + 4 * u, corpo * 1.4]; if (r[0] + r[2] > W) r[0] = a - st - w;
      if (occupati.some(o => r[0] < o[0] + o[2] && r[0] + r[2] > o[0] && r[1] < o[1] + o[3] && r[1] + r[3] > o[1])) continue; occupati.push(r);
      x.strokeStyle = 'rgba(12,16,20,0.85)'; x.lineWidth = 3 * u; x.strokeText(l.nome, r[0], b); x.fillStyle = l.tipo === 'cave' ? '#e8b85a' : '#f3efe4'; x.fillText(l.nome, r[0], b); }
    if (km <= 150) for (const { o, p: [a, b] } of notevoli) { const nome = o.nome || (o.tipo ? o.tipo[0].toUpperCase() + o.tipo.slice(1) : ''); if (!nome) continue; const corpo = 10 * u; x.font = '600 ' + corpo + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
      const w = x.measureText(nome).width, r = [a + 6 * u, b - corpo * 0.7, w + 4 * u, corpo * 1.4]; if (r[0] + r[2] > W) r[0] = a - 6 * u - w;
      if (occupati.some(k => r[0] < k[0] + k[2] && r[0] + r[2] > k[0] && r[1] < k[1] + k[3] && r[1] + r[3] > k[1])) continue; occupati.push(r);
      x.strokeStyle = 'rgba(12,16,20,0.85)'; x.lineWidth = 3 * u; x.strokeText(nome, r[0], b); x.fillStyle = o.tipo === 'cascata' ? '#a9dcf4' : '#d9d4c6'; x.fillText(nome, r[0], b); }
    if (sel) { const [a, b] = px(sel.lat, sel.lon), r = 9 * u; x.strokeStyle = '#0c1014'; x.lineWidth = 4.4 * u; x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); x.strokeStyle = '#69d9c0'; x.lineWidth = 2.2 * u; x.beginPath(); x.arc(a, b, r, 0, 7); x.moveTo(a - r * 1.9, b); x.lineTo(a - r * 0.45, b); x.moveTo(a + r * 0.45, b); x.lineTo(a + r * 1.9, b); x.moveTo(a, b - r * 1.9); x.lineTo(a, b - r * 0.45); x.moveTo(a, b + r * 0.45); x.lineTo(a, b + r * 1.9); x.stroke(); }
    return { aLat, aLon };
  }

  // o: { M, master, stato: { lat, lon, km } (ricordato da chi chiama), azioni: pt => [bottoni] }
  function scelta(o) {
    const M = o.M, st = o.stato, R = M.pianeta.raggio;
    if (st.lat == null) { const cap = M.luoghi.find(l => l.capitale && (o.master || !l.nascosto)) || M.luoghi.find(l => o.master || !l.nascosto); st.lat = cap ? cap.lat : 0; st.lon = cap ? cap.lon : 0; }
    if (!FINESTRE.some(f => f[0] === st.km)) st.km = 0;
    const cv = h('canvas', { width: 1200, height: 600, role: 'img', 'aria-label': 'Mappa per scegliere un punto' }), sotto = h('div.pt-sotto'); let geo = null;
    const cella = M.rilievo ? Math.round(2 * Math.PI * R / M.rilievo.w) : Math.round(2 * Math.PI * R / 180);
    const ridis = () => {
      const pt = Mp.punto(M, st.lat, st.lon, o.master), mondo = st.km === 0, larg = mondo ? 2 * Math.PI * R : st.km, nb = tonda(larg);
      if (mondo) { Lab.disegnaMappa(cv, M, o.master, { lat: st.lat, lon: st.lon }); geo = null; } else geo = disegnaZona(cv, M, o.master, { lat: st.lat, lon: st.lon }, st.km, { lat: st.lat, lon: st.lon });
      cv.setAttribute('aria-label', 'Mappa per scegliere un punto: ' + (mondo ? 'mondo intero' : 'finestra di ' + st.km + ' km') + ', punto a ' + Mp.gradi(pt.lat, pt.lon));
      const righe = [['Punto', Mp.gradi(pt.lat, pt.lon)], ['Quota', pt.quota == null ? null : pt.quota <= 0 ? 'fondale a ' + (-pt.quota) + ' m' : pt.quota + ' m sul mare'], ['Terreno', pt.mare ? (pt.costa ? 'mare sotto costa' : 'mare aperto') : [pt.bioma, pt.costa ? 'sulla costa' : null].filter(Boolean).join(', ') || null],
        ['Terra', [pt.terra, pt.monti].filter(Boolean).join(' · ') || null], ['Fiume', pt.fiume ? pt.fiume.nome + (pt.fiume.km > 5 ? ', a ' + pt.fiume.km + ' km' : '') : null],
        ['Vicino', pt.vicino ? (pt.vicino.km < 3 ? 'è ' + pt.vicino.nome : 'a ' + pt.vicino.km + ' km a ' + pt.vicino.dir + ' di ' + pt.vicino.nome) : null], ['Notevole', pt.punto ? (pt.punto.nome || pt.punto.tipo[0].toUpperCase() + pt.punto.tipo.slice(1)) + (pt.punto.km < 3 ? ' qui' : ' a ' + pt.punto.km + ' km') : null],
        [pt.confini ? 'Nazione' : 'Regno', pt.regno && (pt.regno.esatto || pt.abitato.km < 600) ? pt.regno.nome + (pt.regno.sottorazza ? ' (' + pt.regno.sottorazza + ')' : '') : pt.confini && !pt.mare ? 'nessuna: terra di nessuno' : null], ['Regione', pt.regione]].filter(r => r[1]);
      // selezione rapida: i luoghi e i punti notevoli più vicini, uno per tipo e poi per distanza
      const raggio = mondo ? 1500 : Math.max(60, st.km * 0.75), qui = { lat: st.lat, lon: st.lon }, cand = [];
      for (const l of M.luoghi) { if (l.nascosto && !o.master) continue; const d = Mp.distKm(qui, l, R); if (d >= 1 && d <= raggio) cand.push({ nome: l.nome, lat: l.lat, lon: l.lon, km: d, pr: l.tipo === 'cave' ? 0 : l.tipo === 'ruin' ? 1 : l.capitale ? 2 : l.tipo === 'city' ? 3 : 5, seg: !!l.nascosto }); }
      for (const k of M.punti || []) { if (k.segreto && !o.master) continue; const d = Mp.distKm(qui, k, R); if (d >= 1 && d <= raggio) cand.push({ nome: k.nome || k.tipo[0].toUpperCase() + k.tipo.slice(1), lat: k.lat, lon: k.lon, km: d, pr: k.tipo === 'ponte' ? 6 : 4, seg: false }); }
      cand.sort((a, b) => a.km - b.km); const scelti = []; for (const pr of [0, 1, 2, 3, 4, 5, 6]) { const c = cand.find(k => k.pr === pr); if (c) scelti.push(c); } // niente doppioni (due cascate nella stessa cella) e al più due punti senza nome proprio, così restano i luoghi
      for (const c of cand) { if (scelti.length >= 6) break; if (scelti.includes(c) || scelti.some(k => k.nome === c.nome && Math.round(k.km) === Math.round(c.km)) || (c.pr === 4 || c.pr === 6) && scelti.filter(k => k.pr === 4 || k.pr === 6).length >= 2) continue; scelti.push(c); }
      scelti.sort((a, b) => a.km - b.km); const rapidi = scelti.slice(0, 6);
      sotto.replaceChildren(
        h('div.pt-scala', { 'aria-label': 'Scala: ' + nb + ' km' }, h('span.pt-barra', { style: '--k:' + (nb / larg).toFixed(5) }), h('span', nb + ' km' + (mondo ? ' all\'equatore' : '')), h('span.pt-fin', mondo ? 'mondo intero' : 'finestra di ' + st.km + ' km')),
        h('dl.pt-dati', righe.flatMap(([k, v]) => [h('dt', k), h('dd', v)])),
        rapidi.length ? h('div.pt-rapidi', h('span.pt-eti', 'Qui vicino'), h('div.chips.scorri', rapidi.map(c => h('button.chip' + (c.seg ? '.m' : ''), { type: 'button', dataset: { rapido: c.nome }, 'aria-label': 'Sposta il punto su ' + c.nome + ', a ' + Math.round(c.km) + ' km',
          onclick: () => { st.lat = c.lat; st.lon = c.lon; if (st.km === 0 || st.km > 500) { st.km = 500; scale.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.km === '500'))); } ridis(); } }, c.nome, h('small', ' ' + Math.round(c.km) + ' km'))))) : null,
        h('div.fila', { style: 'margin-top:12px' }, o.azioni(pt)),
        h('p.nota', pt.stimato ? 'Questa mappa è stata importata prima che l\'hub tenesse il rilievo: del punto si sa solo il tipo di terreno. Reimporta il JSON del simulatore per avere quota e bioma.'
          : !mondo && st.km <= cella * 5 ? 'Questa mappa ha celle di circa ' + cella + ' km: a questa scala quota e curve di livello sono una stima interpolata fra le celle, non un rilievo misurato. Il dettaglio vero di 58 km sta nel simulatore: in Esplora tieni premuto sul punto, scegli «Esporta la zona» e caricala qui sotto.'
            : 'Tocca la mappa per spostare il punto. Lo stesso punto dà sempre la stessa pianta.')); };
    cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
      if (geo) { st.lat = Math.max(-89.5, Math.min(89.5, geo.aLat(fy * cv.height))); st.lon = ((geo.aLon(fx * cv.width) + 540) % 360) - 180; } else { st.lat = Math.max(-89.5, Math.min(89.5, 90 - fy * 180)); st.lon = fx * 360 - 180; } ridis(); });
    const scale = h('div.chips.scorri', { role: 'radiogroup', 'aria-label': 'Quanto da vicino' }, FINESTRE.map(([km, n]) => h('button.chip', { type: 'button', role: 'radio', 'aria-pressed': String(st.km === km), dataset: { km: String(km) },
      onclick: e => { st.km = km; scale.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); ridis(); } }, n)));
    const el = h('div.pt', scale, h('div.mini-mappa.pt-mappa', cv), sotto); ridis();
    // la scala vale solo se la barra è misurata sulla mappa disegnata, che in orizzontale è più stretta della pagina
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (cv.clientWidth) el.style.setProperty('--larg', cv.clientWidth + 'px'); }).observe(cv);
    return el;
  }

  Lab.Punto = { scelta, disegnaZona, FINESTRE };
})();
