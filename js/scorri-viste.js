// Rokolam's Lab: schermate e disegno del modulo «Mappe 2.5D» (il generatore sta in js/scorri.js e non sa nulla dello schermo).
// Una mappa salvata e' fatta di parametri + seme, piu' i nomi e gli appunti scritti a mano: si rigenera identica ogni volta.
(function (root) {
  'use strict';
  const Lab = root.Lab, { h, icona, avviso, Archivio } = Lab, C = Lab.Scorri, T = C.T, S = Lab.S, MW = C.MW, MH = C.MH;
  const CHIAVE = 'scorri', ora = () => new Date().toISOString(), semeACaso = () => String(100000 + Math.floor(Math.random() * 900000));
  const TAGLIE = [['piccola', 'Piccola'], ['media', 'Media'], ['grande', 'Grande']], PERICOLI = [[1, 'Basso'], [2, 'Medio'], [3, 'Alto']], NOMI_PIANI = ['Davanti', 'Dietro', 'In fondo'];
  const LATI = { O: ['sinistra', 'indietro'], E: ['destra', 'freccia'], N: ['sopra', 'su'], S: ['sotto', 'giu'], F: ['verso lo sfondo (premi su)', 'su'], P: ['verso il primo piano (premi giù)', 'giu'] };
  const RUOLO = Object.fromEntries(C.RUOLI), sicura = s => C.TIPI[s.tipo].hub || s.tipo === 'salvataggio', quanti = (n, uno, piu) => n + ' ' + (n === 1 ? uno : piu);

  // ---------- disegno ----------
  const COLORI = { caverna: ['#2b2a3a', '#6d6788', '#a79fd0'], rovine: ['#3a3427', '#97835a', '#d9c48f'], fabbrica: ['#33291f', '#8a5f3a', '#e39a52'], giungla: ['#1f3327', '#4d7f4a', '#96cf78'], cripta: ['#2b2531', '#6e5a78', '#c39ad0'], ghiaccio: ['#22343f', '#6a9db5', '#bfe8f7'], palazzo: ['#38232a', '#92505c', '#e6a0a0'] };
  const STILI = {
    gioco: { nome: 'A colori', sotto: 'Ogni regione ha il suo colore.', carta: '#14141a', testo: '#efeade', tenue: '#9a968c', cielo: k => COLORI[k][0], muro: k => COLORI[k][1], filo: k => COLORI[k][2] },
    blueprint: { nome: 'Blueprint', sotto: 'Tavola tecnica blu.', carta: '#1a4788', testo: '#eaf2ff', tenue: '#a9c3ea', cielo: () => '#235796', muro: () => '#123463', filo: () => '#dbe8ff' },
    carta: { nome: 'Carta', sotto: 'Chiara, buona anche da stampare.', carta: '#f6f1e2', testo: '#2b2417', tenue: '#7c705a', cielo: () => '#fffdf6', muro: () => '#4b4434', filo: () => '#2b2417' } };
  const SEGNO = { salvataggio: '#5fd9a8', png: '#7cc4ff', nemico: '#ff7a66', tesoro: '#f3c14e', abilita: '#d79bff', boss: '#ff4d5e' }, NOME_EL = { salvataggio: 'Salvataggio', png: 'Personaggio', nemico: 'Nemico', tesoro: 'Tesoro', abilita: 'Abilità', boss: 'Boss' };
  const stileDi = x => STILI[x.stile] || STILI.gioco;

  function simbolo(g, e, x, y, c) {   // x, y: angolo in alto a sinistra della casella dei piedi
    const u = Math.max(c, 5), cx = x + c / 2, by = y + c; g.fillStyle = SEGNO[e.tipo]; g.strokeStyle = 'rgba(0,0,0,.65)'; g.lineWidth = Math.max(0.6, u * 0.09); g.beginPath();
    if (e.tipo === 'png') { g.arc(cx, by - u * 1.55, u * 0.36, 0, 7); g.closePath(); g.moveTo(cx - u * 0.42, by); g.lineTo(cx - u * 0.3, by - u * 1.1); g.lineTo(cx + u * 0.3, by - u * 1.1); g.lineTo(cx + u * 0.42, by); g.closePath(); }
    else if (e.tipo === 'nemico') { g.moveTo(cx, by - u * 1.2); g.lineTo(cx + u * 0.65, by); g.lineTo(cx - u * 0.65, by); g.closePath(); }
    else if (e.tipo === 'tesoro') g.rect(cx - u * 0.55, by - u * 0.8, u * 1.1, u * 0.8);
    else if (e.tipo === 'salvataggio') { g.moveTo(cx, by - u * 1.9); g.quadraticCurveTo(cx + u * 0.9, by - u * 0.7, cx, by); g.quadraticCurveTo(cx - u * 0.9, by - u * 0.7, cx, by - u * 1.9); }
    else if (e.tipo === 'abilita') { const R = u * 0.95, oy = by - u; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? R * 0.45 : R; g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, oy + Math.sin(a) * q); } g.closePath(); }
    else { const R = u * 1.5; g.moveTo(cx, by - 2 * R); g.lineTo(cx + R, by - R); g.lineTo(cx, by); g.lineTo(cx - R, by - R); g.closePath(); }
    g.fill(); g.stroke();
  }
  // Una stanza. vicino = vista grande, con corridoi in prospettiva, facciate delle case, scritte.
  function dipingiStanza(g, m, s, ox, oy, c, st, vicino) {
    const w = s.w * MW, H = s.h * MH, tema = m.regioni[s.reg].tema, muro = st.muro(tema), filo = st.filo(tema), t = s.t, pieno = (x, y) => x < 0 || y < 0 || x >= w || y >= H || t[y * w + x] === T.PIENO;
    g.fillStyle = st.cielo(tema); g.fillRect(ox, oy, w * c, H * c);
    if (vicino) { const gr = g.createLinearGradient(0, oy, 0, oy + H * c); gr.addColorStop(0, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(255,255,255,.07)'); g.fillStyle = gr; g.fillRect(ox, oy, w * c, H * c); }
    // dietro a tutto: case e passaggi verso lo sfondo
    for (const u of s.usc) { if (u.lato !== 'F') continue; const q = m.stanze.find(k => k.id === u.verso), px = ox + (u.col - 1) * c, py = oy + (u.riga - 2) * c, lw = 3 * c, lh = 3 * c, dest = q ? m.regioni[q.reg].tema : tema;
      if (vicino && q && q.tipo === 'casa') { const a = ox + (u.col - 4) * c, b = oy + (u.riga - 5) * c; g.fillStyle = muro; g.globalAlpha = 0.75; g.fillRect(a, b, 9 * c, 6 * c); g.beginPath(); g.moveTo(a - c, b); g.lineTo(a + 4.5 * c, b - 3 * c); g.lineTo(a + 10 * c, b); g.closePath(); g.fill(); g.globalAlpha = 1; g.strokeStyle = filo; g.lineWidth = Math.max(1, c * 0.12); g.stroke(); g.strokeRect(a, b, 9 * c, 6 * c); g.fillStyle = '#f3d48a'; g.fillRect(a + 0.7 * c, b + 1.2 * c, 1.5 * c, 1.5 * c); g.fillRect(a + 6.8 * c, b + 1.2 * c, 1.5 * c, 1.5 * c); }
      g.fillStyle = 'rgba(0,0,0,.62)'; g.fillRect(px, py, lw, lh);
      if (vicino) { const r = 0.28; g.fillStyle = st.cielo(dest); g.fillRect(px + lw * r, py + lh * r * 0.9, lw * (1 - 2 * r), lh * (1 - 2 * r * 0.9)); g.strokeStyle = filo; g.globalAlpha = 0.6; g.lineWidth = Math.max(0.7, c * 0.07); g.beginPath(); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.moveTo(px + i * lw, py + j * lh); g.lineTo(px + lw * (i ? 1 - r : r), py + lh * (j ? 1 - r * 0.9 : r * 0.9)); } g.stroke(); g.globalAlpha = 1; }
      g.strokeStyle = u.serve ? SEGNO.tesoro : u.segreto ? SEGNO.abilita : filo; g.lineWidth = Math.max(0.8, c * 0.16); g.strokeRect(px, py, lw, lh); freccia(g, px + lw / 2, py + lh / 2, c, st.testo, -1); }
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const k = t[y * w + x]; if (!k) continue; const X = ox + x * c, Y = oy + y * c;
      if (k === T.PIENO) { g.fillStyle = muro; g.fillRect(X, Y, c + 0.4, c + 0.4); }
      else if (k === T.PIATT) { g.fillStyle = filo; g.fillRect(X, Y, c + 0.4, Math.max(1, c * 0.34)); }
      else if (k === T.SCALA) { g.fillStyle = filo; g.fillRect(X + c * 0.1, Y, Math.max(0.6, c * 0.13), c + 0.3); g.fillRect(X + c * 0.77, Y, Math.max(0.6, c * 0.13), c + 0.3); if (c > 3) g.fillRect(X + c * 0.1, Y + c * 0.4, c * 0.8, Math.max(0.6, c * 0.14)); }
      else if (k === T.SPUNTONI) { g.fillStyle = SEGNO.nemico; g.beginPath(); g.moveTo(X, Y + c); g.lineTo(X + c / 2, Y + c * 0.1); g.lineTo(X + c, Y + c); g.fill(); }
      else if (k === T.ACQUA) { g.fillStyle = muro; g.fillRect(X, Y, c + 0.4, c + 0.4); g.fillStyle = '#4aa3d8'; g.fillRect(X, Y, c + 0.4, c * 0.62); }
      else if (k === T.CREPATO) { g.fillStyle = muro; g.fillRect(X, Y, c, c); g.strokeStyle = SEGNO.tesoro; g.lineWidth = Math.max(0.6, c * 0.1); g.beginPath(); g.moveTo(X + c * 0.15, Y + c * 0.1); g.lineTo(X + c * 0.6, Y + c * 0.45); g.lineTo(X + c * 0.35, Y + c * 0.95); g.stroke(); }
      else if (k === T.FINTO) { g.fillStyle = muro; g.fillRect(X, Y, c, c); g.fillStyle = SEGNO.abilita; g.globalAlpha = 0.55; g.fillRect(X, Y, c, c); g.globalAlpha = 1; }
      else if (k === T.CANCELLO) { g.fillStyle = SEGNO.tesoro; g.fillRect(X + c * 0.35, Y, Math.max(0.8, c * 0.3), c + 0.3); } }
    // filo sul bordo dei pieni
    g.strokeStyle = filo; g.lineWidth = Math.max(0.5, c * 0.12); g.beginPath();
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { if (t[y * w + x] !== T.PIENO) continue; const X = ox + x * c, Y = oy + y * c; if (!pieno(x, y - 1)) { g.moveTo(X, Y); g.lineTo(X + c, Y); } if (!pieno(x, y + 1)) { g.moveTo(X, Y + c); g.lineTo(X + c, Y + c); } if (!pieno(x - 1, y)) { g.moveTo(X, Y); g.lineTo(X, Y + c); } if (!pieno(x + 1, y)) { g.moveTo(X + c, Y); g.lineTo(X + c, Y + c); } } g.stroke();
    for (const e of s.el) simbolo(g, e, ox + e.x * c, oy + e.y * c, vicino ? c * 1.05 : c * 1.35);
    // davanti a tutto: passaggi verso chi guarda
    for (const u of s.usc) { if (u.lato !== 'P') continue; const px = ox + (u.col - 1) * c, py = oy + (u.riga + 1) * c; g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 3 * c, py); g.lineTo(px + 4 * c, py + 1.9 * c); g.lineTo(px - c, py + 1.9 * c); g.closePath(); g.fill(); g.strokeStyle = u.serve ? SEGNO.tesoro : u.segreto ? SEGNO.abilita : filo; g.lineWidth = Math.max(0.8, c * 0.16); g.stroke(); freccia(g, px + 1.5 * c, py + 0.95 * c, c, st.testo, 1); }
  }
  function freccia(g, x, y, c, col, v) { const k = Math.max(c * 0.75, 2.6); g.strokeStyle = col; g.lineWidth = Math.max(1, k * 0.32); g.beginPath(); g.moveTo(x - k, y - v * k * 0.45); g.lineTo(x, y + v * k * 0.45); g.lineTo(x + k, y - v * k * 0.45); g.stroke(); }
  // Un piano di profondita'. Le stanze degli altri piani restano in filigrana, cosi' si vede che cosa c'e' davanti o dietro.
  function dipingiPiano(cv, m, z, st, o) {
    const c = o.c, mar = Math.round(6 * c); cv.width = Math.round(m.W * c + 2 * mar); cv.height = Math.round(m.H * c + 2 * mar); const g = cv.getContext('2d'); g.fillStyle = st.carta; g.fillRect(0, 0, cv.width, cv.height); g.lineJoin = 'round';
    const X = s => mar + s.x * MW * c, Y = s => mar + s.y * MH * c;
    g.setLineDash([3 * c, 2 * c]); g.lineWidth = Math.max(1, c * 0.55); g.strokeStyle = st.tenue; g.globalAlpha = 0.7; for (const s of m.stanze) if (s.z !== z) g.strokeRect(X(s) + c, Y(s) + c, s.w * MW * c - 2 * c, s.h * MH * c - 2 * c); g.setLineDash([]); g.globalAlpha = 1;
    for (const s of m.stanze) if (s.z === z) dipingiStanza(g, m, s, X(s), Y(s), c, st, false);
    for (const s of m.stanze) { if (s.z !== z) continue; const sel = s.id === o.sel; g.lineWidth = sel ? c * 1.5 : c * 0.5; g.strokeStyle = sel ? '#ffffff' : st.carta; g.strokeRect(X(s), Y(s), s.w * MW * c, s.h * MH * c); if (sel) { g.lineWidth = c * 0.6; g.strokeStyle = '#111'; g.strokeRect(X(s), Y(s), s.w * MW * c, s.h * MH * c); }
      const px = Math.max(9, 5.2 * c), n = String(s.id), lw = px * (0.7 + n.length * 0.52), lx = X(s) + 1.6 * c, ly = Y(s) + 1.6 * c; g.fillStyle = sicura(s) ? SEGNO.salvataggio : s.tipo === 'boss' ? SEGNO.boss : s.tipo === 'segreta' ? SEGNO.abilita : '#f4f0e4'; g.fillRect(lx, ly, lw, px * 1.22); g.fillStyle = '#14141a'; g.font = '700 ' + px + 'px -apple-system, "Segoe UI", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, lx + lw / 2, ly + px * 0.66); }
    return cv;
  }
  function telaStanza(m, s, st, c) { const cv = document.createElement('canvas'); cv.width = s.w * MW * c; cv.height = s.h * MH * c; dipingiStanza(cv.getContext('2d'), m, s, 0, 0, c, st, true); return cv; }
  // Tavola PNG: titolo sopra, poi un piano sotto l'altro.
  function tavola(m, x, st) {
    const c = Math.min(8, Math.max(4, Math.floor(3000 / m.W))), pezzi = Array.from({ length: m.piani }, (_, z) => dipingiPiano(document.createElement('canvas'), m, z, st, { c })), u = Math.round(pezzi[0].width / 60), testa = u * 5, riga = u * 2.4;
    const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = pezzi[0].width; cv.height = Math.round(testa + pezzi.reduce((a, p) => a + p.height + riga, 0) + u); g.fillStyle = st.carta; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = st.testo; g.textBaseline = 'alphabetic';
    g.font = '600 ' + Math.round(u * 1.9) + 'px Georgia, serif'; g.fillText(x.nome, u, u * 2.6, cv.width - 2 * u); g.font = '500 ' + Math.round(u * 0.85) + 'px -apple-system, "Segoe UI", system-ui, sans-serif'; g.fillStyle = st.tenue; g.fillText('Seme ' + x.par.seme + ' · ' + m.stanze.length + ' stanze · ' + (m.giocatore ? 'vista Giocatore' : 'vista Master') + ' · 1 casella = 1 m', u, u * 4.2, cv.width - 2 * u);
    let y = testa; pezzi.forEach((p, z) => { g.fillStyle = st.testo; g.font = '700 ' + Math.round(u) + 'px -apple-system, "Segoe UI", system-ui, sans-serif'; if (m.piani > 1) g.fillText(NOMI_PIANI[z], u, y + u * 1.5); y += riga; g.drawImage(p, 0, Math.round(y)); y += p.height; }); return cv;
  }

  // ---------- archivio ----------
  let cache = null; const fatte = new Map();
  const tutte = async () => cache || (cache = ((await Archivio.leggi(CHIAVE)) || []).filter(x => x && x.id && x.par)), salva = async () => { await Archivio.scrivi(CHIAVE, cache); if (Archivio.proteggi) Archivio.proteggi(); }, salvaPiano = Lab.antirimbalzo(() => { salva(); }, 450);
  // Una cosa arrivata dall'altro dispositivo (js/cassetto.js): entra nell'elenco gia' aperto, senza riscrivere quello che c'era.
  const metti = async (id, v) => { const l = await tutte(), i = l.findIndex(x => x.id === id); if (v) { if (i >= 0) l[i] = v; else l.unshift(v); } else if (i >= 0) l.splice(i, 1); await salva(); };
  const copia = x => JSON.parse(JSON.stringify(x));
  async function genera(x) { const k = JSON.stringify(C.normalizza(x.par)); let m = fatte.get(k); if (!m) { avviso('Costruisco e collaudo la mappa…'); await new Promise(ok => setTimeout(ok, 40)); m = C.genera(x.par); if (fatte.size > 5) fatte.clear(); fatte.set(k, m); } return m; }
  const conNomi = (m, x) => Object.assign({}, m, { stanze: m.stanze.map(s => x.nomi && x.nomi[s.id] ? Object.assign({}, s, { nome: x.nomi[s.id] }) : s) });
  const sotto = x => { const p = C.normalizza(x.par); return [TAGLIE.find(t => t[0] === p.taglia)[1].toLowerCase(), quanti(p.piani, 'piano', 'piani') + ' di profondità', quanti(p.hub, 'paese', 'paesi'), 'seme ' + p.seme].join(' · '); };
  async function crea(nome, par) { const l = await tutte(), x = { id: 'm_' + Lab.uid(), nome, par: C.normalizza(par), nomi: {}, note: {}, creato: ora(), aggiornato: ora() }; try { await genera(x); } catch (e) { avviso(e.message, 'errore'); return null; } l.unshift(x); await salva(); Lab.vai('scorri/' + x.id); return x; }
  async function rinomina(x) { const v = await Lab.chiedi({ titolo: 'Nome della mappa', valore: x.nome, ph: 'Come si chiama questo mondo' }); if (v == null || !v.trim()) return; x.nome = v.trim(); x.aggiornato = ora(); await salva(); Lab.ridisegna(); }
  async function duplica(x) { const l = await tutte(), y = copia(x); y.id = 'm_' + Lab.uid(); y.nome += ' (copia)'; y.creato = y.aggiornato = ora(); l.splice(l.indexOf(x) + 1, 0, y); await salva(); Lab.ridisegna(); avviso('Duplicata'); }
  async function elimina(x, dopo) { if (!await Lab.conferma({ titolo: 'Eliminare «' + x.nome + '»?', testo: 'Sparisce dall\'elenco con i nomi e gli appunti delle stanze. Subito dopo puoi ancora annullare.' })) return; const prima = cache.slice(); cache = cache.filter(q => q.id !== x.id); await salva(); if (dopo) dopo(); else Lab.ridisegna(); avviso('Mappa eliminata', '', { eti: 'Annulla', fai: async () => { cache = prima; await salva(); Lab.ridisegna(); } }); }
  async function cambia(x, par, messaggio) { const prima = copia(x), nuovo = Object.assign({}, x, { par: C.normalizza(par) }); try { await genera(nuovo); } catch (e) { return avviso(e.message, 'errore'); } x.par = nuovo.par; x.nomi = {}; x.note = {}; x.aggiornato = ora(); S.ui.scv = null; await salva(); Lab.ridisegna(); avviso(messaggio, '', { eti: 'Annulla', fai: async () => { Object.assign(x, prima); S.ui.scv = null; await salva(); Lab.ridisegna(); } }); }
  async function json(x, master) { const m = conNomi(C.vista(await genera(x), master), x); return C.comeJson(m, x.nome, master ? x.note : null); }
  const scaricaJson = async (x, master) => { Lab.scarica(Lab.nomeFile(x.nome) + '-' + (master ? 'master' : 'giocatore') + '.json', JSON.stringify(await json(x, master))); avviso('JSON scaricato'); };

  // ---------- parametri ----------
  function form(st) {
    const gruppo = (voci, k, aria) => { const box = h('div.chips', { role: 'radiogroup', 'aria-label': aria }, voci.map(([id, n]) => h('button.chip', { type: 'button', role: 'radio', 'aria-pressed': String(st[k] === id), dataset: { par: k + '-' + id }, onclick: e => { st[k] = id; box.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); } }, n))); return box; };
    const blocco = (eti, el, aiuto) => h('div.campo', h('span', eti, aiuto ? h('small', '  ' + aiuto) : null), el), num = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, String(a + i)]);
    const tema = h('select', { 'aria-label': 'Ambientazione', onchange: () => { st.tema = tema.value; } }, [['misto', 'Una diversa per ogni regione']].concat(Object.entries(C.TEMI).map(([k, v]) => [k, v.nome])).map(([k, n]) => h('option', { value: k, selected: st.tema === k }, n)));
    const seme = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'vuoto = a caso', 'aria-label': 'Seme', oninput: () => { st.seme = seme.value; } }); seme.value = st.seme || '';
    return h('div.dg-form',
      blocco('Grandezza', gruppo(TAGLIE, 'taglia', 'Grandezza')),
      blocco('Piani di profondità', gruppo(num(1, C.MAX_PIANI), 'piani', 'Piani di profondità'), 'con 2 o 3 si entra nei corridoi sullo sfondo'),
      blocco('Paesi sicuri (hub)', gruppo(num(1, C.MAX_HUB), 'hub', 'Paesi sicuri'), 'si parte sempre da uno'),
      blocco('Varchi da sbloccare', gruppo(num(0, C.MAX_VARCHI), 'varchi', 'Varchi'), 'zone chiuse finché non trovi l\'abilità'),
      h('label.campo', h('span', 'Ambientazione'), tema),
      blocco('Pericolo', gruppo(PERICOLI, 'pericolo', 'Pericolo')),
      h('details.sc-salto', h('summary', 'Salto del personaggio'), h('p.nota', 'In caselle da 1 metro. Mettici i numeri del tuo gioco: piattaforme e varchi si misurano su questi. Il corpo occupa 1 × 2 caselle.'), blocco('Altezza', gruppo(num(3, 5), 'salto', 'Altezza del salto')), blocco('Lunghezza', gruppo(num(5, 9), 'lungo', 'Lunghezza del salto'))),
      blocco('Seme', h('div.fila', h('div.cresce', seme), h('button.btn', { type: 'button', onclick: () => { seme.value = st.seme = semeACaso(); } }, icona('rigenera'), 'Tira')), 'stesso seme, stessa mappa'));
  }
  const parDa = st => Object.assign({}, st, { seme: String(st.seme || '').trim() || semeACaso() });

  async function paginaElenco(errore) {
    const lista = await tutte(), ui = S.ui.sc = S.ui.sc || Object.assign(C.normalizza({}), { seme: '' });
    const menu = x => Lab.menu(x.nome, [{ eti: 'Apri', icona: 'freccia', fai: () => Lab.vai('scorri/' + x.id) }, { eti: 'Modifica il nome', icona: 'penna', fai: () => rinomina(x) }, { eti: 'Duplica', icona: 'copia', fai: () => duplica(x) }, { eti: 'Scarica il JSON', icona: 'esporta', fai: () => scaricaJson(x, S.master) }, { eti: 'Elimina', icona: 'cestino', pericolo: true, fai: () => elimina(x) }], sotto(x));
    const nome = h('input', { type: 'text', placeholder: 'Nome (facoltativo)', 'aria-label': 'Nome della nuova mappa', autocomplete: 'off' });
    return { barra: Lab.barra({ titolo: 'Mappe 2.5D', sotto: "Rokolam's Lab", indietro: () => Lab.vai(''), vista: true }), main: h('main', Lab.SuturaViste.cambioStile('scorri'),
      h('div.testa', h('h1.titolone', 'Mappe a salti'), h('p.sotto', 'Mondi a scorrimento visti di lato: pozzi, cunicoli, saloni, stanze segrete, paesi sicuri e corridoi che vanno verso lo sfondo.')),
      errore ? h('div.avvertenza.err', icona('avviso'), errore) : null,
      lista.length ? h('div.lista', lista.map(x => Lab.pressione(h('div.riga', h('a.corpo', { href: '#/scorri/' + x.id, draggable: 'false' }, h('b', x.nome), h('small', sotto(x) + ' · ' + Lab.dataBreve(x.aggiornato))), h('span.fine', Lab.tastoAltro(x.nome, () => menu(x)))), () => menu(x)))) : null,
      Lab.sez(lista.length ? 'Nuova mappa' : 'La prima mappa', null, form(ui), h('div.fila', { style: 'margin-top:18px' }, h('div.cresce', nome), h('button.btn.pri', { 'data-genera': '', onclick: () => { const p = parDa(ui); ui.seme = ''; crea(nome.value.trim() || 'Mappa ' + p.seme, p); } }, icona('piu'), 'Genera')))) };
  }

  // ---------- una mappa ----------
  function descriviEl(m, e) { return e.tipo === 'png' ? [e.nome, RUOLO[e.ruolo] + (e.negozio ? ', con negozio' : '')] : e.tipo === 'nemico' ? [e.nemico[0].toUpperCase() + e.nemico.slice(1), 'nemico, grado ' + e.grado] : e.tipo === 'abilita' ? [C.ABILITA[e.abilita].nome, 'abilità: ' + C.ABILITA[e.abilita].cosa] : e.tipo === 'tesoro' ? ['Tesoro', e.raro ? 'raro' : 'comune'] : [NOME_EL[e.tipo], '']; }
  function pannello(m, s, x, st, master, vai) {
    const reg = m.regioni[s.reg], cv = telaStanza(m, s, st, Math.max(4, Math.min(16, Math.floor(1500 / (s.w * MW))))), tipo = C.TIPI[s.tipo].nome, titolo = s.nome;
    const apri = () => Lab.visore({ titolo: s.id + ' · ' + s.nome, sotto: reg.nome, elemento: telaStanza(m, s, st, Math.max(10, Math.min(40, Math.floor(2800 / (s.w * MW))))), nomeFile: Lab.nomeFile(x.nome) + '-stanza' + s.id + '.png', info: [['Stanza', tipo], ['Misura', s.w * MW + ' × ' + s.h * MH + ' caselle'], ['Piano', NOMI_PIANI[s.z]], ['Regione', reg.nome], ['Seme', x.par.seme]] });
    const el = s.el.slice().sort((a, b) => Object.keys(SEGNO).indexOf(a.tipo) - Object.keys(SEGNO).indexOf(b.tipo));
    return h('section.sc-stanza', { 'aria-label': 'Stanza ' + s.id }, h('div.sc-tit', h('span.num' + (sicura(s) ? '.sic' : ''), String(s.id)), h('div', h('h2', titolo), h('small', [tipo, reg.nome, m.piani > 1 ? NOMI_PIANI[s.z].toLowerCase() : null].filter(Boolean).join(' · ')))),
      h('div.sc-tela' + (s.w * MW / (s.h * MH) > 2.4 ? '.larga' : ''), { style: 'background:' + st.carta, tabindex: '0' }, cv), h('button.btn.piccolo.sc-grande', { onclick: apri }, icona('cerca', 'p'), 'Stanza a tutto schermo'),
      sicura(s) ? h('p.dg-verifica', icona('spunta', 'p'), h('span', h('b', 'Zona sicura.'), ' Nessun nemico e nessuna trappola' + (s.el.some(e => e.tipo === 'salvataggio') ? ', con punto di salvataggio.' : '.'))) : null,
      h('h3.eti', 'Uscite'), h('div.sc-uscite', s.usc.map(u => { const q = m.stanze.find(k => k.id === u.verso); return h('button.btn', { dataset: { verso: u.verso }, onclick: () => vai(u.verso) }, icona(LATI[u.lato][1], 'p'), h('span', h('b', u.verso + ' · ' + (q ? q.nome : '')), h('small', LATI[u.lato][0] + (u.serve ? ', serve ' + C.ABILITA[u.serve].nome.toLowerCase() : '') + (u.segreto ? ', passaggio segreto' : '')))); })),
      el.length ? [h('h3.eti', 'Dentro'), h('ul.sc-dentro', el.map(e => { const [a, b] = descriviEl(m, e); return h('li', h('i', { style: 'background:' + SEGNO[e.tipo] }), h('div', h('b', a), b ? h('small', b) : null, e.battute ? h('p', '«' + e.battute.join(' ') + '»') : null)); }))] : null,
      master ? h('details.sc-mod', h('summary', 'Nome e appunti'), h('label.campo', h('span', 'Nome della stanza'), Lab.testo(x.nomi && x.nomi[s.id] || '', v => { x.nomi = x.nomi || {}; if (v.trim()) x.nomi[s.id] = v.trim(); else delete x.nomi[s.id]; x.aggiornato = ora(); salvaPiano(); }, { ph: s.nome, aria: 'Nome della stanza ' + s.id })),
        h('label.campo', h('span', 'Appunti', h('small', '  escono solo nel JSON Master')), Lab.area(x.note && x.note[s.id] || '', v => { x.note = x.note || {}; if (v.trim()) x.note[s.id] = v; else delete x.note[s.id]; x.aggiornato = ora(); salvaPiano(); }, { ph: 'Dialoghi, eventi, che cosa succede qui…', aria: 'Appunti sulla stanza ' + s.id }))) : null);
  }
  async function paginaMappa(x) {
    const master = S.master; let m; try { m = conNomi(C.vista(await genera(x), master), x); } catch (e) { return paginaElenco(e.message); }
    const ui = S.ui.scv = S.ui.scv && S.ui.scv.id === x.id ? S.ui.scv : { id: x.id, sel: m.inizio, z: 0, sx: 0, sy: 0 }; let s = m.stanze.find(q => q.id === ui.sel); if (!s) { s = m.stanze.find(q => q.id === m.inizio); ui.sel = s.id; ui.z = s.z; }
    const st = stileDi(x), v = m.verifica, cScala = Math.min(3, Math.max(2, 4200 / m.W)), cv = dipingiPiano(h('canvas', { role: 'img', 'aria-label': 'Mappa, piano ' + NOMI_PIANI[ui.z].toLowerCase() }), m, ui.z, st, { c: cScala * 2, sel: ui.sel }); cv.style.width = cv.width / 2 + 'px';
    const finestra = h('div.sc-mappa', { style: 'background:' + st.carta, tabindex: '0', onscroll: () => { ui.sx = finestra.scrollLeft; ui.sy = finestra.scrollTop; } }, cv);
    const vai = (id, dallaMappa) => { const q = m.stanze.find(k => k.id === id); if (!q) return; ui.sel = id; ui.z = q.z; ui.centra = !dallaMappa; Lab.ridisegna(); };
    cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(), k = cv.width / r.width, c = cScala * 2, mar = Math.round(6 * c), a = Math.floor(((e.clientX - r.left) * k - mar) / c / MW), b = Math.floor(((e.clientY - r.top) * k - mar) / c / MH), dentro = q => a >= q.x && a < q.x + q.w && b >= q.y && b < q.y + q.h, q = m.stanze.find(k => k.z === ui.z && dentro(k)) || m.stanze.find(dentro); if (q) vai(q.id, true); });
    const visTutta = () => { const t = tavola(m, x, st); Lab.visore({ titolo: x.nome, sotto: (master ? 'Vista Master' : 'Vista Giocatore') + ' · seme ' + x.par.seme, elemento: t, nomeFile: Lab.nomeFile(x.nome) + '-' + (master ? 'master' : 'giocatore') + '.png', info: [['Seme', x.par.seme], ['Stanze', m.stanze.length], ['Griglia', m.W + ' × ' + m.H + ' caselle, ' + quanti(m.piani, 'piano', 'piani')], ['Immagine', 'PNG ' + t.width + ' × ' + t.height + ' px'], ['Salto', x.par.salto + ' in alto, ' + x.par.lungo + ' in lungo']] }); };
    const parametri = () => { const q = Object.assign({}, x.par); Lab.foglio(chiudi => [h('h2', 'Parametri'), form(q), h('div.pannello-azioni', h('button.btn', { onclick: () => chiudi(null) }, 'Annulla'), h('button.btn.pri', { 'data-primo': '', onclick: () => chiudi(true) }, 'Rigenera'))]).then(ok => { if (ok === true) cambia(x, parDa(q), 'Mappa rigenerata'); }); };
    const nuova = () => cambia(x, Object.assign({}, x.par, { seme: semeACaso() }), 'Nuova mappa');
    const menu = () => Lab.menu(x.nome, [{ eti: 'Nuova mappa (altro seme)', icona: 'rigenera', fai: nuova }, { eti: 'Parametri', icona: 'ingranaggio', fai: parametri }, { eti: 'Modifica il nome', icona: 'penna', fai: () => rinomina(x) }, { eti: 'Duplica', icona: 'copia', fai: () => duplica(x) }, { eti: 'Scarica il JSON (' + (master ? 'Master' : 'Giocatore') + ')', icona: 'esporta', fai: () => scaricaJson(x, master) }, { eti: 'Elimina', icona: 'cestino', pericolo: true, fai: () => elimina(x, () => Lab.vai('scorri')) }], sotto(x));
    const nSeg = m.stanze.filter(q => q.tipo === 'segreta').length, nPaesi = m.stanze.filter(q => q.tipo === 'paese').length, nProf = m.colleg.filter(c => c.lato === 'F' || c.lato === 'P').length;
    const legenda = [['png', 'Personaggio'], ['salvataggio', 'Salvataggio']].concat(master ? [['nemico', 'Nemico, spuntoni'], ['tesoro', 'Tesoro, cancello'], ['abilita', 'Abilità, segreti'], ['boss', 'Boss']] : []);
    const main = h('main.dg.sc',
      h('div.chips.dg-dati', h('span.tag.a', quanti(m.stanze.length, 'stanza', 'stanze')), h('span.tag', quanti(nPaesi, 'paese', 'paesi')), m.piani > 1 ? h('span.tag', quanti(nProf, 'passaggio in profondità', 'passaggi in profondità')) : null, h('span.tag', m.W + ' × ' + m.H + ' m'), h('button.tag.seme', { 'aria-label': 'Copia il seme ' + x.par.seme, onclick: async () => { try { await navigator.clipboard.writeText(x.par.seme); avviso('Seme copiato: ' + x.par.seme); } catch { avviso('Seme: ' + x.par.seme); } } }, icona('copia'), 'seme ' + x.par.seme)),
      m.piani > 1 ? h('div.chips.dg-piani', { role: 'radiogroup', 'aria-label': 'Piano di profondità' }, Array.from({ length: m.piani }, (_, z) => h('button.chip', { role: 'radio', 'aria-pressed': String(z === ui.z), dataset: { piano: z }, onclick: () => { ui.z = z; Lab.ridisegna(); } }, NOMI_PIANI[z] + ' (' + m.stanze.filter(q => q.z === z).length + ')'))) : null,
      finestra, h('p.nota', 'Scorri la mappa col dito e tocca una stanza per aprirla qui sotto.' + (m.piani > 1 ? ' Il tratteggio segna le stanze degli altri piani.' : '')),
      h('div.dg-legenda', legenda.map(([k, n]) => h('span', h('i', { style: 'background:' + SEGNO[k] }), n)), m.piani > 1 ? h('span', h('b', '⌃'), 'verso lo sfondo') : null, m.piani > 1 ? h('span', h('b', '⌄'), 'verso il primo piano') : null),
      h('p.dg-verifica' + (v.ok ? '' : '.no'), icona(v.ok ? 'spunta' : 'avviso', 'p'), v.ok ? h('span', h('b', 'Si può finire.'), ' Provata casella per casella con salto ' + x.par.salto + ' × ' + x.par.lungo + ': dal paese si arriva in tutte le stanze, da ogni punto si torna indietro' + (m.ordine.length ? ' e nessun varco si passa prima della sua abilità' : '') + '.' + (master && nSeg ? ' ' + quanti(nSeg, 'stanza segreta', 'stanze segrete') + '.' : '')) : h('span', h('b', 'Da rifare.'), ' ' + v.errori.join('. ') + '. Tira un altro seme.')),
      pannello(m, s, x, st, master, vai),
      Lab.sez('Percorso', null, h('ol.sc-percorso', m.regioni.map(r => { const al = m.stanze.find(q => q.tipo === 'altare' && q.reg === r.id), n = m.stanze.filter(q => q.reg === r.id).length; return h('li', h('b', r.nome), h('small', quanti(n, 'stanza', 'stanze') + (r.serve ? ' · si apre con ' + C.ABILITA[r.serve].nome.toLowerCase() + ' (' + C.ABILITA[r.serve].varco + ')' : ' · si parte da qui')),
        master && r.da && al ? h('button.btn.piccolo', { onclick: () => { vai(al.id); } }, C.ABILITA[r.da].nome + ' nella stanza ' + al.id) : master && !r.da ? (b => b ? h('button.btn.piccolo', { onclick: () => vai(b.id) }, 'Boss nella stanza ' + b.id) : null)(m.stanze.find(q => q.tipo === 'boss')) : null); }))),
      Lab.sez('Stanze', null, m.regioni.map(r => h('details.sc-elenco', h('summary', r.nome), h('div.lista.dg-zone', m.stanze.filter(q => q.reg === r.id).map(q => h('button.riga', { onclick: () => vai(q.id) }, h('span.num' + (sicura(q) ? '.in' : q.tipo === 'boss' ? '.meta' : ''), String(q.id)), h('div.corpo', h('b', q.nome), h('small', C.TIPI[q.tipo].nome + ' · ' + q.w * MW + ' × ' + q.h * MH + (m.piani > 1 ? ' · ' + NOMI_PIANI[q.z].toLowerCase() : ''))), h('span.fine', q.tipo === 'segreta' ? h('span.tag.m', icona('lucchetto'), 'segreta') : null, icona('freccia')))))))),
      h('div.campo.dg-stile', h('span', 'Stile'), h('div.chips', { role: 'radiogroup', 'aria-label': 'Stile' }, Object.entries(STILI).map(([k, q]) => h('button.chip', { role: 'radio', 'aria-pressed': String(st === q), dataset: { stile: k }, onclick: async () => { x.stile = k; await salva(); Lab.ridisegna(); } }, q.nome))), h('p.nota', st.sotto)),
      h('div.fila.dg-azioni', h('button.btn', { onclick: nuova }, icona('rigenera'), 'Nuova mappa'), h('button.btn', { onclick: parametri }, icona('ingranaggio'), 'Parametri'), h('button.btn', { 'data-json': '', onclick: () => scaricaJson(x, master) }, icona('esporta'), 'JSON per Godot'), h('button.btn', { 'data-hd': '', onclick: visTutta }, icona('cerca'), 'PNG HD')),
      h('p.nota', master ? 'Il JSON Master contiene tutto: caselle, uscite, corridoi in profondità, personaggi con le battute, nemici e segreti. È quello da dare all\'importatore per Godot.' : 'Vista Giocatore: niente segreti, nemici, tesori né boss. Per Godot serve il JSON della vista Master.'));
    return { barra: Lab.barra({ titolo: x.nome, sotto: 'Mappa 2.5D', indietro: () => Lab.vai('scorri'), vista: true, azioni: Lab.tastoAltro(x.nome, menu) }), main, dopo: () => {
      if (ui.centra !== false && (ui.centra || !ui.visto)) { const c = cScala; ui.sx = (s.x + s.w / 2) * MW * c + 6 * c - finestra.clientWidth / 2; ui.sy = (s.y + s.h / 2) * MH * c + 6 * c - finestra.clientHeight / 2; if (ui.centra) { const y = main.querySelector('.sc-stanza').getBoundingClientRect().top; scrollBy({ top: y - 66, behavior: 'smooth' }); } } ui.centra = false; ui.visto = true; finestra.scrollLeft = ui.sx; finestra.scrollTop = ui.sy; } };
  }
  async function pagina(r) { if (!r.length) return paginaElenco(); const x = (await tutte()).find(q => q.id === r[0]); return x ? paginaMappa(x) : paginaElenco('Quella mappa non c\'è più su questo dispositivo.'); }
  Lab.ScorriViste = { metti, pagina, conta: async () => (await tutte()).length, crea, json, tutte };
})(typeof globalThis !== 'undefined' ? globalThis : this);
