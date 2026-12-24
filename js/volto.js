// Misura Volto: schermate. Elenco, volto, ritaglio delle viste, editor (curve, volumi, confronto), ZIP.
// I conti stanno in volto-dati.js. Qui c'è solo quello che si vede e si tocca.
(function (root) {
  'use strict';
  const Lab = root.Lab, { h, icona, avviso, Archivio, uid, antirimbalzo } = Lab, V = Lab.Volto;
  const KP = 'volto:', KI = 'volto-img:', KE = 'volti', ZOOM_MAX = 8;
  const COL = { labbra: '#ff9a9a', occhio: '#86d6ff', sopracciglio: '#cdaeff', naso: '#ffd571', viso: '#97efb8', orecchio: '#ffb888', collo_cranio: '#c3cdd8', profilo: '#f4f0a4' }, ATTIVA = '#62f0c6', SCURO = 'rgba(10,12,11,.62)', NOTA = '#ff6f61', VOL = { sporge: '#ffb454', rientra: '#58a6ff' };
  const mem = () => { try { return JSON.parse(localStorage.getItem('lab.volto')) || {}; } catch { return {}; } }, ricorda = o => { try { localStorage.setItem('lab.volto', JSON.stringify(Object.assign(mem(), o))); } catch { /* niente */ } };
  const nomeVista = v => { const p = att && att.viste.filter(x => x.vista === v.vista) || []; return V.vistaDi(v.vista).nome + (p.length > 1 ? ' ' + (p.indexOf(v) + 1) : ''); };
  const mb = n => n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';

  // ---------- archivio ----------
  let elenco = null, att = null, sporco = false; const foto = new Map();   // foto: immagini aperte del volto corrente
  const tutti = async () => elenco || (elenco = ((await Archivio.leggi(KE)) || []).filter(x => x && x.id));
  const voce = p => ({ id: p.id, titolo: p.titolo, aggiornato: p.aggiornato, viste: p.viste.length, prima: p.viste[0] ? p.viste[0].id : null });
  async function scriviVolto(p) { p.aggiornato = new Date().toISOString(); await Archivio.scrivi(KP + p.id, p); const e = await tutti(), i = e.findIndex(x => x.id === p.id); if (i >= 0) e[i] = voce(p); else e.push(voce(p)); await Archivio.scrivi(KE, e); }
  const salvaPiano = antirimbalzo(() => { if (!att || !sporco) return; sporco = false; scriviVolto(att).catch(() => avviso('Salvataggio non riuscito: spazio esaurito?', 'errore')); }, 400);
  const tocca = () => { sporco = true; salvaPiano(); };
  addEventListener('pagehide', () => salvaPiano.subito()); document.addEventListener('visibilitychange', () => { if (document.hidden) salvaPiano.subito(); });
  function lascia() { for (const f of foto.values()) f.then(i => i && URL.revokeObjectURL(i.src), () => { }); foto.clear(); }
  async function apri(id) { if (att && att.id === id) return att; salvaPiano.subito(); const p = await Archivio.leggi(KP + id); if (!p) return null; lascia(); att = p; sporco = false; ed = null; return p; }
  const mettiImg = async (id, blob) => { await Archivio.scrivi(KI + id, { buf: await blob.arrayBuffer(), tipo: blob.type || 'image/png' }); const v = foto.get(id); if (v) { foto.delete(id); v.then(i => i && URL.revokeObjectURL(i.src), () => { }); } };
  const blobImg = async id => { const x = await Archivio.leggi(KI + id); return x ? new Blob([x.buf], { type: x.tipo }) : null; };
  const daBlob = b => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { URL.revokeObjectURL(i.src); ko(new Error('Immagine non leggibile')); }; i.src = URL.createObjectURL(b); });
  function immagine(id) { if (!foto.has(id)) foto.set(id, blobImg(id).then(b => b ? daBlob(b) : null)); return foto.get(id); }

  // Il PNG di una vista, alla risoluzione originale. Si rifà solo quando il riquadro è cambiato.
  const idPng = v => v.id + '.png';
  async function ritaglia(v) {
    if (!v.vecchia) return true; const f = att.fogli.find(x => x.id === v.foglio), im = f && await immagine(f.id); if (!im) return false;
    const c = document.createElement('canvas'); c.width = v.w; c.height = v.h; const x = c.getContext('2d'), troppo = () => new Error('Ritaglio troppo grande per questo dispositivo (' + v.w + ' × ' + v.h + '). Fai un riquadro più piccolo o usa il computer.'); if (!x) throw troppo();
    x.drawImage(im, v.ritaglio.x, v.ritaglio.y, v.w, v.h, 0, 0, v.w, v.h);
    // Su telefono una tela troppo grande resta vuota senza dare errore: si controlla.
    if (v.w * v.h > 16e6) { x.fillStyle = '#000'; const q = x.getImageData(0, 0, 1, 1).data; x.globalCompositeOperation = 'destination-over'; x.fillRect(0, 0, 1, 1); if (!q[3] && !x.getImageData(0, 0, 1, 1).data[3]) throw troppo(); x.clearRect(0, 0, 1, 1); x.globalCompositeOperation = 'source-over'; x.drawImage(im, v.ritaglio.x, v.ritaglio.y, 1, 1, 0, 0, 1, 1); }
    const b = await new Promise(ok => c.toBlob(ok, 'image/png')); c.width = c.height = 0; if (!b) throw troppo(); await mettiImg(idPng(v), b); v.vecchia = false; tocca(); return true;
  }
  const fotoVista = async v => (await ritaglia(v)) ? immagine(idPng(v)) : null;
  async function togliVista(p, v) { p.viste.splice(p.viste.indexOf(v), 1); await Archivio.togli(KI + idPng(v)); if (v.render) await Archivio.togli(KI + v.render.img); }
  async function eliminaVolto(id) { const p = await Archivio.leggi(KP + id); if (p) { for (const f of p.fogli) await Archivio.togli(KI + f.id); for (const v of p.viste) { await Archivio.togli(KI + idPng(v)); if (v.render) await Archivio.togli(KI + v.render.img); } } await Archivio.togli(KP + id); elenco = (await tutti()).filter(x => x.id !== id); await Archivio.scrivi(KE, elenco); if (att && att.id === id) { sporco = false; att = null; lascia(); } }
  const nuovoVolto = titolo => { const ora = new Date().toISOString(); return { id: uid('volto'), titolo: titolo || 'Volto', creato: ora, aggiornato: ora, fogli: [], viste: [] }; };

  // ---------- tela: immagine che si sposta e si ingrandisce, con la lente ----------
  // o: { w, h, disegna(cx, T, pannello, lente), giu(p, info), tocco, doppio, rotella, pizzico, pannelli, passa }
  function tela(box, o) {
    const cv = h('canvas', { tabindex: '-1', 'aria-label': 'Immagine. Due dita per spostare e ingrandire.' }), cx = cv.getContext('2d'); box.prepend(cv);
    const t = { c: [o.w / 2, o.h / 2], k: 1, W: 0, H: 0, sopra: null, lente: null, adatta: true, cv }, dita = new Map(); let dpr = 1, inCoda = 0, vivo = true, anima = 0, g = null, ult = { t: 0, x: 0, y: 0 }, spazio = false;
    const pann = () => o.pannelli ? o.pannelli(t.W, t.H) : [{ x: 0, y: 0, w: t.W, h: t.H, i: 0 }];
    const T = p => ({ k: t.k, ox: p.x + p.w / 2 - t.c[0] * t.k, oy: p.y + p.h / 2 - t.c[1] * t.k }), dove = (x, y) => { const pp = pann(); return pp.find(p => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h) || pp[0]; };
    const inImg = (x, y, p) => { const q = T(p || dove(x, y)); return [(x - q.ox) / q.k, (y - q.oy) / q.k]; };
    t.intera = () => { const p = pann()[0]; return Math.max(.01, Math.min(ZOOM_MAX, (p.w - 20) / o.w, (p.h - 20) / o.h)); };
    const limita = () => { t.k = Math.max(Math.min(1, t.intera()) * .6, Math.min(ZOOM_MAX, t.k)); t.c = [Math.max(0, Math.min(o.w, t.c[0])), Math.max(0, Math.min(o.h, t.c[1]))]; };
    const segnaZoom = () => { if (o.zoom) o.zoom(t.k); };
    t.ridisegna = () => { if (!inCoda && vivo) inCoda = requestAnimationFrame(() => { inCoda = 0; disegna(); }); };
    function disegna() {
      if (!vivo || !t.W) return; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, t.W, t.H);
      for (const p of pann()) { cx.save(); cx.beginPath(); cx.rect(p.x, p.y, p.w, p.h); cx.clip(); o.disegna(cx, T(p), p, false); cx.restore(); }
      const l = t.lente; if (!l || !(o.lente && o.lente())) return;
      const r = Math.min(l.dito ? 68 : 60, t.H * .24), sc = l.dito ? r + 48 : r + 22, p = dove(l.x, l.y), k = Math.min(24, Math.max(t.k * 2.6, 1.5)), q = l.p; let x = l.dito ? l.x : l.x + sc, y = l.y - sc; if (y - r < 4) { y = Math.max(r + 4, Math.min(t.H - r - 4, l.y)); x = l.x + (l.x > t.W / 2 ? -sc : sc); } if (x + r > t.W - 4) x = l.dito ? t.W - r - 4 : l.x - sc; x = Math.max(r + 4, x);
      cx.save(); cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.closePath(); cx.fillStyle = '#11110f'; cx.fill(); cx.save(); cx.clip(); o.disegna(cx, { k, ox: x - q[0] * k, oy: y - q[1] * k }, p, true); cx.restore();
      cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.lineWidth = 3.5; cx.strokeStyle = 'rgba(8,8,7,.9)'; cx.stroke(); cx.lineWidth = 1.5; cx.strokeStyle = '#e9e6dc'; cx.stroke();
      for (const [c, w] of [['rgba(8,8,7,.7)', 3], ['#fdfbf3', 1]]) { cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { cx.moveTo(x + a * 5, y + b * 5); cx.lineTo(x + a * 14, y + b * 14); } cx.stroke(); } cx.restore();
    }
    t.zoomSu = (k, x, y) => { cancelAnimationFrame(anima); const p = dove(x, y), q = inImg(x, y, p); t.k = k; t.adatta = false; limita(); t.c = [q[0] - (x - p.x - p.w / 2) / t.k, q[1] - (y - p.y - p.h / 2) / t.k]; limita(); segnaZoom(); t.ridisegna(); };
    t.porta = (c, k, subito) => { cancelAnimationFrame(anima); const c0 = t.c.slice(), k0 = t.k, t0 = performance.now(), fine = () => { t.c = c.slice(); t.k = k; limita(); segnaZoom(); t.ridisegna(); }; t.adatta = false; if (subito || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return fine();
      const giro = ora => { const u = Math.min(1, (ora - t0) / 240), s = 1 - Math.pow(1 - u, 4); if (u >= 1) return fine(); t.k = k0 * Math.pow(k / k0, s); t.c = [c0[0] + (c[0] - c0[0]) * s, c0[1] + (c[1] - c0[1]) * s]; segnaZoom(); disegna(); anima = requestAnimationFrame(giro); }; anima = requestAnimationFrame(giro); };
    t.tutta = subito => { t.porta([o.w / 2, o.h / 2], t.intera(), subito); t.adatta = true; };
    t.passo = f => t.zoomSu(t.k * f, pann()[0].x + pann()[0].w / 2, t.H / 2);
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const due = () => { const [a, b] = [...dita.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 }; };
    cv.addEventListener('pointerdown', e => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); try { cv.setPointerCapture(e.pointerId); } catch { /* niente */ } const [x, y] = pos(e); dita.set(e.pointerId, [x, y]); cancelAnimationFrame(anima);
      if (dita.size === 2) { if (g && g.tipo === 'att' && g.a.annulla) g.a.annulla(); const c = due(), p = dove(c.x, c.y); t.lente = null; g = { tipo: 'pizzico', p, d: c.d, k: t.k, q: inImg(c.x, c.y, p), prima: c }; t.ridisegna(); return; } if (dita.size > 2) return;
      const dito = e.pointerType !== 'mouse', p = dove(x, y), q = inImg(x, y, p), altro = !dito && (e.button !== 0 || spazio), a2 = altro ? null : o.giu && o.giu(q, { dito, k: t.k, p, x, y });
      g = { tipo: a2 ? 'att' : 'sposta', a: a2, x, y, q, p, c: t.c.slice(), mosso: false, dito, altro }; if (a2 && a2.lente !== false) { t.lente = { x, y, dito, p: a2.centro ? a2.centro() : q }; } else if (dito) t.lente = null; t.ridisegna(); });
    cv.addEventListener('pointermove', e => { const [x, y] = pos(e); if (!dita.has(e.pointerId)) { if (e.pointerType !== 'mouse') return; const q = inImg(x, y); t.sopra = q; t.lente = { x, y, dito: false, p: q }; if (o.passa) cv.style.cursor = o.passa(q, { k: t.k, dito: false }) || ''; t.ridisegna(); return; }
      dita.set(e.pointerId, [x, y]); if (!g) return;
      if (g.tipo === 'pizzico') { if (dita.size < 2) return; const c = due(); if (o.pizzico && o.pizzico(c.d / g.prima.d, inImg(c.x, c.y, g.p), [(c.x - g.prima.x) / t.k, (c.y - g.prima.y) / t.k])) { g.prima = c; t.ridisegna(); return; } g.prima = c; t.k = g.k * c.d / g.d; t.adatta = false; limita(); t.c = [g.q[0] - (c.x - g.p.x - g.p.w / 2) / t.k, g.q[1] - (c.y - g.p.y - g.p.h / 2) / t.k]; limita(); segnaZoom(); t.ridisegna(); return; }
      if (!g.mosso && Math.hypot(x - g.x, y - g.y) < (g.dito ? 5 : 2)) return; g.mosso = true;
      if (g.tipo === 'sposta') { t.c = [g.c[0] - (x - g.x) / t.k, g.c[1] - (y - g.y) / t.k]; t.adatta = false; limita(); if (!g.dito) t.lente = null; } else { const q = inImg(x, y, g.p); t.sopra = g.dito ? null : q; if (g.a.muovi) g.a.muovi(q, [q[0] - g.q[0], q[1] - g.q[1]]); if (g.a.lente !== false) t.lente = { x, y, dito: g.dito, p: g.a.centro ? g.a.centro() : q }; } t.ridisegna(); });
    const su = e => { if (!dita.has(e.pointerId)) return; const [x, y] = pos(e); dita.delete(e.pointerId); const z = g; if (!z) return;
      if (z.tipo === 'pizzico') { if (dita.size === 1) { const [q] = [...dita.values()]; g = { tipo: 'sposta', x: q[0], y: q[1], c: t.c.slice(), mosso: true, dito: true, p: z.p }; } else if (!dita.size) { g = null; if (o.pizzicoFine) o.pizzicoFine(); } return; } if (dita.size) return; g = null; const info = { dito: z.dito, k: t.k, p: z.p, x, y }, q = inImg(x, y, z.p);
      if (z.tipo === 'att') { if (e.type === 'pointercancel') { if (z.a.annulla) z.a.annulla(); } else if (z.a.su) z.a.su(z.mosso, q, info); }
      if (e.type !== 'pointercancel' && !z.mosso && !z.altro) { const ora = Date.now(), doppio = ora - ult.t < 340 && Math.hypot(x - ult.x, y - ult.y) < 30; ult = doppio ? { t: 0, x: 0, y: 0 } : { t: ora, x, y }; if (doppio && o.doppio && o.doppio(q, info)) { /* fatto */ } else if (z.tipo === 'sposta' && o.tocco) o.tocco(q, info); }
      if (z.dito) t.lente = null; t.ridisegna(); };
    cv.addEventListener('pointerup', su); cv.addEventListener('pointercancel', su); cv.addEventListener('pointerleave', () => { if (!dita.size) { t.lente = null; t.sopra = null; t.ridisegna(); } });
    cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = pos(e), f = Math.pow(1.0016, -Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode ? 30 : 1)))); if (o.rotella && o.rotella(f, inImg(x, y))) { t.ridisegna(); return; } t.zoomSu(t.k * f, x, y); if (t.lente) t.lente.p = inImg(x, y); }, { passive: false });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    const tasti = e => { if (document.querySelector('.velo') || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) return; if (e.code === 'Space') { spazio = e.type === 'keydown'; if (spazio && (e.target === document.body || e.target === cv)) e.preventDefault(); return; } if (e.type !== 'keydown') return; if (!e.ctrlKey && !e.metaKey) { if (e.key === '+' || e.key === '=') return t.passo(1.4); if (e.key === '-') return t.passo(1 / 1.4); if (e.key === '0') return t.tutta(); } if (o.tasto && o.tasto(e)) e.preventDefault(); };
    addEventListener('keydown', tasti); addEventListener('keyup', tasti);
    const misura = () => { const r = box.getBoundingClientRect(); if (!r.width || !r.height) return; const prima = !t.W; t.W = r.width; t.H = r.height; dpr = Math.min(3, root.devicePixelRatio || 1, Math.sqrt(6e6 / (t.W * t.H))); cv.width = Math.round(t.W * dpr); cv.height = Math.round(t.H * dpr); if (prima || t.adatta) t.tutta(true); else limita(); if (prima && o.pronta) o.pronta(); disegna(); };
    const ro = new ResizeObserver(misura); ro.observe(box); t.dpr = () => dpr; t.misura = misura;
    t.chiudi = () => { vivo = false; ro.disconnect(); cancelAnimationFrame(anima); cancelAnimationFrame(inCoda); removeEventListener('keydown', tasti); removeEventListener('keyup', tasti); };
    misura(); return t;
  }
  let viva = null;   // la tela aperta: si chiude da sola quando la pagina cambia
  addEventListener('lab:disegnata', () => { if (viva && !viva.t.cv.isConnected) { viva.fine(); viva = null; salvaPiano.subito(); } });
  function accendi(t, fine) { if (viva) viva.fine(); viva = { t, fine: () => { t.chiudi(); if (fine) fine(); } }; }

  // ---------- pezzi comuni ----------
  const carica = (testo, cls, accetta, multiplo, fai, ico) => Lab.tastoFile('.btn' + cls, accetta, multiplo, f => Promise.resolve(fai(f)).catch(e => { console.error(e); avviso(e.message || 'Qualcosa non ha funzionato', 'errore'); }), icona(ico || 'foto'), testo);
  const scelta = (voci, ora, fai, aria) => h('div.segmento', { role: 'group', 'aria-label': aria }, voci.map(([k, n, ic]) => h('button', { 'aria-pressed': String(k === ora), onclick: () => fai(k) }, ic || null, n)));
  // Quale vista è: si sceglie da un elenco, con quelle già fatte segnate.
  const chiediVista = (titolo, sotto, proposta) => Lab.foglio(chiudi => [h('div.pannello-testa', h('b', titolo), h('small', sotto || 'Sinistra e destra sono quelle del volto, non della foto.')), h('div.vl-nomi', V.VISTE.map(x => { const n = att.viste.filter(v => v.vista === x.id).length; return h('button.btn' + (x.id === proposta ? '.pri' : ''), { onclick: () => chiudi(x.id), 'data-primo': x.id === proposta ? '' : null }, schema(x.id, null, 40), h('span', x.nome, n ? h('small', 'già presente') : null)); })), h('button.btn.largo', { onclick: () => chiudi(null) }, 'Annulla')]);
  // Disegnino di una vista, fatto con le stesse curve pronte. ev = indice del punto di riferimento da mettere in evidenza.
  function schema(vista, ev, lato) { const W = 100, H = 124, v = V.nuovaVista(vista, null, { x: 0, y: 0, w: W, h: H }), d = V.CURVE.filter(c => v.curve[c.id].stato !== 'non_visibile').map(c => { const k = v.curve[c.id]; return k.centro ? `<circle cx="${k.centro[0]}" cy="${k.centro[1]}" r="${k.raggio}"/>` : '<path d="M' + V.traccia(k.punti, V.chiusaIn(vista, c), 4).punti.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L') + '"/>'; }).join('');
    const r = ev == null ? '' : V.riferimentiSupposti(vista, W, H).map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === ev ? 6 : 3.4}" class="${i === ev ? 'ora' : i < ev ? 'fatto' : 'poi'}"/>`).join(''); return h('span.vl-schema', { 'aria-hidden': 'true', style: `width:${lato}px;height:${Math.round(lato * 1.24)}px`, html: `<svg viewBox="0 0 ${W} ${H}" fill="none" stroke="currentColor" stroke-width="${lato < 60 ? 2 : 1.1}" stroke-linecap="round">${d}${r}</svg>` }); }
  const miniatura = (idImg, v) => { const b = h('span.vl-mini'); (v ? fotoVista(v) : immagine(idImg)).then(i => { if (!i) { b.append(icona('foto')); return; } const c = document.createElement('canvas'), k = Math.min(1, 168 / Math.max(i.naturalWidth, i.naturalHeight)); c.width = Math.max(1, i.naturalWidth * k); c.height = Math.max(1, i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); b.append(c); }).catch(() => b.append(icona('avviso'))); return b; };
  const testoAvanz = v => { const a = V.avanzamento(v); return v.manca ? "Manca l'immagine" : a.restano ? `${a.fatte} di ${a.visibili} curve posizionate` : `${a.fatte} curve, tutte posizionate`; };
  const nomeSenza = f => String(f.name || 'foto').replace(/\.[a-z0-9]+$/i, '');

  async function aggiungiFogli(p, files) {
    const nuovi = []; for (const f of files) { try { const im = await daBlob(f), x = { id: uid('foglio'), nome: f.name || 'foto', w: im.naturalWidth, h: im.naturalHeight }; URL.revokeObjectURL(im.src); if (!x.w || !x.h) throw new Error(); await mettiImg(x.id, f); p.fogli.push(x); nuovi.push(x); const q = files.length > 1 && V.indovinaVista(f.name); if (q) { const v = V.nuovaVista(q, x.id, { x: 0, y: 0, w: x.w, h: x.h }); v.vecchia = true; p.viste.push(v); } } catch { avviso('«' + f.name + '» non si apre come immagine.', 'errore'); } }
    if (Archivio.proteggi) Archivio.proteggi(); return nuovi;
  }
  const daRitagliare = p => p.fogli.find(f => !f.assente && !p.viste.some(v => v.foglio === f.id));
  async function nuovoDaFile(files) { const p = nuovoVolto(files.length === 1 ? nomeSenza(files[0]) : 'Volto'); lascia(); att = p; ed = null; const n = await aggiungiFogli(p, files); if (!n.length) { att = null; return; } await scriviVolto(p); const f = daRitagliare(p); Lab.vai('volto/' + p.id + (f ? '/ritaglia/' + f.id : '')); }

  // ---------- elenco ----------
  async function paginaElenco(errore) {
    const e = (await tutti()).slice().sort((a, b) => (b.aggiornato || '').localeCompare(a.aggiornato || ''));
    const main = h('main', h('div.testa', h('h1.titolone', 'Misura Volto'), h('p.sotto', 'Ritaglia le viste di un volto, segna le linee sulla foto e portale fuori in pixel. Le foto restano su questo dispositivo.')),
      errore ? h('p.avvertenza', errore) : null,
      h('div.fila', carica('Carica un foglio o più foto', '.pri', 'image/*', true, nuovoDaFile), carica('Apri uno ZIP o un JSON', '', '.zip,.json,application/zip,application/json,image/png', true, apriFile, 'documento')),
      e.length ? h('div.lista', { style: 'margin-top:24px' }, e.map(x => { const r = h('a.riga', { href: '#/volto/' + x.id }, h('span.corpo', h('b', x.titolo), h('small', (x.viste === 1 ? '1 vista' : x.viste + ' viste') + ' · ' + Lab.dataBreve(x.aggiornato))), h('button.altro', { 'aria-label': 'Azioni per ' + x.titolo, 'data-no-lunga': '', onclick: ev => { ev.preventDefault(); ev.stopPropagation(); menuVolto(x); } }, icona('altro'))); return Lab.pressione(r, () => menuVolto(x)); }))
        : h('div.vuoto', h('h2', 'Come funziona'), h('ol.vl-passi', h('li', 'Carica il foglio con le viste, o una foto per vista.'), h('li', 'Tira un riquadro attorno a ogni vista e scegli il nome.'), h('li', 'Tocca tre punti del volto: le curve si mettono quasi al loro posto. Poi le sistemi.'), h('li', 'Esporta lo ZIP con i PNG e le misure.'))));
    return { barra: Lab.barra({ titolo: 'Misura Volto', sotto: "Rokolam's Lab", indietro: () => Lab.vai('') }), main };
  }
  const menuVolto = x => Lab.menu(x.titolo, [{ eti: 'Apri', icona: 'freccia', fai: () => Lab.vai('volto/' + x.id) }, { eti: 'Elimina', icona: 'cestino', pericolo: true, fai: async () => { if (await Lab.conferma({ titolo: 'Eliminare «' + x.titolo + '»?', testo: 'Si perdono foto, curve e note di questo volto. Se ti servono, esporta prima lo ZIP.' })) { await eliminaVolto(x.id); avviso('Volto eliminato'); Lab.ridisegna(); } } }]);

  // ---------- un volto ----------
  const apriVista = v => Lab.vai('volto/' + att.id + '/vista/' + v.id);
  function menuVista(p, v) {
    const f = p.fogli.find(x => x.id === v.foglio && !x.assente);
    Lab.menu(nomeVista(v), [{ eti: 'Misura', icona: 'penna', fai: () => apriVista(v) }, f ? { eti: 'Cambia il ritaglio', icona: 'foto', fai: () => { ritSel = v.id; Lab.vai('volto/' + p.id + '/ritaglia/' + f.id); } } : null, { eti: 'Cambia nome', icona: 'scene', fai: async () => { if (await rinomina(v)) Lab.ridisegna(); } },
      { eti: 'Elimina', icona: 'cestino', pericolo: true, fai: async () => { if (await Lab.conferma({ titolo: 'Eliminare «' + nomeVista(v) + '»?', testo: 'Si perdono curve, volumi e note di questa vista.' })) { await togliVista(p, v); await scriviVolto(p); Lab.ridisegna(); } } }].filter(Boolean));
  }
  async function rinomina(v) { const n = await chiediVista('Che vista è?', null, v.vista); if (!n || n === v.vista) return false; v.vista = n; v.riferimenti = null; v.asse = null; v.saltato = false; const vecchie = v.curve; V.ricomincia(v); for (const id in vecchie) if (vecchie[id].stato === 'posizionata') v.curve[id] = vecchie[id]; tocca(); return true; }

  function paginaVolto(p) {
    const titolo = Lab.testo(p.titolo, t => { p.titolo = t.trim() || 'Volto'; tocca(); }, { aria: 'Nome del volto', ph: 'Nome del volto' }); const presenti = p.fogli.filter(f => !f.assente), manca = daRitagliare(p);
    const aggiungi = async f => { const n = await aggiungiFogli(p, f); if (!n.length) return; await scriviVolto(p); const q = n.find(x => !p.viste.some(v => v.foglio === x.id)); if (q) Lab.vai('volto/' + p.id + '/ritaglia/' + q.id); else Lab.ridisegna(); };
    const conR = h('input', { type: 'checkbox', checked: !!mem().conRender, onchange: () => ricorda({ conRender: conR.checked }) }), nr = p.viste.filter(v => v.render).length, nn = p.viste.reduce((s, v) => s + v.note.length, 0);
    const main = h('main', h('div.testa.grande', titolo),
      Lab.sez('Viste', null, p.viste.length ? h('div.lista.vl-l', p.viste.map(v => { const r = h('a.riga', { href: '#/volto/' + p.id + '/vista/' + v.id }, miniatura(null, v), h('span.corpo', h('b', nomeVista(v)), h('small', testoAvanz(v)), h('small', [v.w + ' × ' + v.h + ' px', v.volumi.length ? 'volumi' : '', v.render ? 'render' : '', v.note.length ? (v.note.length === 1 ? '1 nota' : v.note.length + ' note') : ''].filter(Boolean).join(' · '))), h('button.altro', { 'aria-label': 'Azioni per ' + nomeVista(v), 'data-no-lunga': '', onclick: ev => { ev.preventDefault(); ev.stopPropagation(); menuVista(p, v); } }, icona('altro'))); return Lab.pressione(r, () => menuVista(p, v)); }))
        : h('p.sotto', presenti.length ? 'Tira un riquadro attorno a ogni vista del foglio.' : 'Carica il foglio con le viste, o una foto per vista.'), manca ? h('a.btn.pri', { href: '#/volto/' + p.id + '/ritaglia/' + manca.id, style: 'margin-top:14px' }, icona('foto'), 'Ritaglia le viste') : null),
      Lab.sez('Foto e fogli', null, p.fogli.length ? h('div.lista.vl-l', p.fogli.map(f => { const n = p.viste.filter(v => v.foglio === f.id).length; return h(f.assente ? 'div.riga' : 'a.riga', f.assente ? {} : { href: '#/volto/' + p.id + '/ritaglia/' + f.id }, f.assente ? h('span.vl-mini', icona('foto')) : miniatura(f.id), h('span.corpo', h('b', f.nome), h('small', f.w + ' × ' + f.h + ' px · ' + (f.assente ? 'non è su questo dispositivo' : n === 1 ? '1 vista' : n + ' viste'))), f.assente ? null : h('button.altro', { 'aria-label': 'Elimina ' + f.nome, onclick: async ev => { ev.preventDefault(); ev.stopPropagation(); if (!await Lab.conferma({ titolo: 'Togliere «' + f.nome + '»?', testo: n ? 'Le viste già ritagliate restano, ma non potrai più spostare il ritaglio.' : 'Il foglio non ha ancora viste.', ok: 'Togli' })) return; for (const v of p.viste) if (v.foglio === f.id) await ritaglia(v); await Archivio.togli(KI + f.id); if (n) f.assente = true; else p.fogli.splice(p.fogli.indexOf(f), 1); await scriviVolto(p); Lab.ridisegna(); } }, icona('cestino'))); })) : null, h('div.fila', { style: 'margin-top:14px' }, carica('Aggiungi foto', '', 'image/*', true, aggiungi, 'piu'))),
      p.viste.length ? Lab.sez('Confronto con il modello', null, h('p.sotto', nr ? (nr === 1 ? 'Una vista ha il suo render.' : nr + ' viste hanno il loro render.') + ' Si guardano dalla scheda Confronto di ogni vista.' : 'Carica i render del modello. Se il file ha il nome della vista (fronte.png, profilo_sinistro.png) va da solo al suo posto.'), h('div.fila', { style: 'margin-top:14px' }, carica(nr ? 'Carica nuovi render' : 'Carica i render', '', 'image/*', true, async f => { const n = await assegnaRender(p, f, null); if (n) { avviso(n === 1 ? 'Render caricato' : n + ' render caricati'); Lab.ridisegna(); } }))) : null,
      p.viste.length ? Lab.sez('Esporta', null, h('p.sotto', riepilogo(p)), nr ? h('label.spunta', conR, h('span', 'Metti nello ZIP anche i render', h('small', 'Serve per riaprire il confronto su un altro dispositivo.'))) : null, h('div.fila', { style: 'margin-top:14px' }, h('button.btn.pri', { onclick: e => esportaZip(p, e.currentTarget, conR.checked) }, icona('esporta'), 'Esporta ZIP'), h('button.btn', { onclick: () => consegna(new Blob([testoJson(p)], { type: 'application/json' }), nomeUscita(p) + '.json', 'Solo le misure, senza immagini.') }, 'Solo il JSON')), nn ? h('p.nota', nn === 1 ? 'Dentro c\'è anche una nota di confronto.' : 'Dentro ci sono anche ' + nn + ' note di confronto.') : null) : null);
    return { barra: Lab.barra({ titolo: p.titolo, sotto: 'Misura Volto', indietro: () => Lab.vai('volto') }), main };
  }
  function riepilogo(p) { const a = p.viste.map(V.avanzamento), r = a.reduce((s, x) => s + x.restano, 0), f = a.reduce((s, x) => s + x.fatte, 0); return `${p.viste.length === 1 ? '1 vista' : p.viste.length + ' viste'}, ${f} curve posizionate.` + (r ? ` Ne restano ${r} da posizionare: nel JSON compaiono con lo stato «da_posizionare» e senza coordinate.` : ''); }

  // ---------- ZIP ----------
  const testoJson = p => JSON.stringify(V.esporta(p, "Rokolam's Lab " + Lab.VERSIONE)), nomeUscita = p => 'misura-volto_' + Lab.nomeFile(p.titolo);
  // Il file è pronto: salvare o condividere sono due tocchi diversi, perché il telefono li permette solo subito dopo un tocco.
  function consegna(blob, nome, sotto) { const file = new File([blob], nome, { type: blob.type }), puo = !!(navigator.canShare && navigator.canShare({ files: [file] })); const salva = () => { const u = URL.createObjectURL(blob), a = h('a', { href: u, download: nome }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
    return Lab.foglio(chiudi => [h('div.pannello-testa', h('b', nome), h('small', mb(blob.size) + '. ' + (sotto || ''))), h('div.pannello-azioni', puo ? h('button.btn', { onclick: async () => { try { await navigator.share({ files: [file], title: nome }); chiudi(null); } catch (e) { if (!e || e.name !== 'AbortError') avviso('Condivisione non riuscita: usa Salva', 'errore'); } } }, icona('collega'), 'Condividi') : h('button.btn', { onclick: () => chiudi(null) }, 'Annulla'), h('button.btn.pri', { 'data-primo': '', onclick: () => { salva(); chiudi(null); } }, icona('esporta'), 'Salva'))]); }
  async function creaZip(p, conRender) {
    const senza = [], file = [], nomi = V.nomiFile(p.viste), u8 = async b => new Uint8Array(await b.arrayBuffer());
    for (let i = 0; i < p.viste.length; i++) { const v = p.viste[i], b = (await ritaglia(v)) ? await blobImg(idPng(v)) : null; if (b) file.push({ nome: nomi[i], dati: await u8(b) }); else senza.push(nomeVista(v)); if (conRender && v.render) { const r = await blobImg(v.render.img); if (r) file.push({ nome: 'render/' + nomi[i], dati: await u8(r) }); } }
    file.unshift({ nome: 'misura-volto.json', dati: new TextEncoder().encode(testoJson(p)) }); return { blob: new Blob(V.zip(file), { type: 'application/zip' }), senza, n: file.length };
  }
  async function esportaZip(p, bt, conRender) { bt.classList.add('attesa'); try { const z = await creaZip(p, conRender); await consegna(z.blob, nomeUscita(p) + '.zip', z.senza.length ? 'Senza immagine: ' + z.senza.join(', ') + '.' : 'PNG alla risoluzione originale e misure.'); } catch (e) { console.error(e); avviso(e.message || 'ZIP non riuscito', 'errore'); } finally { bt.classList.remove('attesa'); } }

  // Riapre uno ZIP, un JSON, o un JSON insieme ai suoi PNG.
  async function apriFile(files) {
    let testo = null; const pezzi = new Map(), base = n => n.split('/').pop().toLowerCase(), chiave = n => (/(^|\/)render\//i.test(n) ? 'render/' : '') + base(n);
    for (const f of files) { if (/\.zip$/i.test(f.name) || f.type === 'application/zip') { for (const x of await V.leggiZip(new Uint8Array(await f.arrayBuffer()))) if (/\.json$/i.test(x.nome)) testo = new TextDecoder().decode(x.dati); else pezzi.set(chiave(x.nome), new Blob([x.dati], { type: /\.jpe?g$/i.test(x.nome) ? 'image/jpeg' : 'image/png' })); } else if (/\.json$/i.test(f.name) || f.type === 'application/json') testo = await Lab.leggiTesto(f); else pezzi.set(chiave(f.name), f); }
    if (testo == null) throw new Error('Manca il JSON: scegli lo ZIP, oppure il JSON insieme ai PNG.'); let j; try { j = JSON.parse(testo.replace(/^\uFEFF/, '')); } catch (e) { throw new Error('Il JSON ha un errore di scrittura: ' + e.message); }
    const { progetto: p, file, avvisi } = V.importa(j), c = p.id && await Archivio.leggi(KP + p.id); let copia = !p.id;
    if (c) { const s = await Lab.foglio(ch => [h('h2', '«' + c.titolo + '» c\'è già'), h('p', 'Vuoi sostituirlo con quello del file, o tenerli tutti e due?'), h('div.pannello-azioni', h('button.btn', { onclick: () => ch('copia') }, 'Tieni entrambi'), h('button.btn.pri', { onclick: () => ch('sost') }, 'Sostituisci'))]); if (!s) return; copia = s === 'copia'; }
    if (att && c && att.id === c.id) { salvaPiano.subito(); sporco = false; }
    if (copia) { p.id = uid('volto'); if (c) p.titolo += ' (copia)'; }
    const vecchie = c ? c.viste : [];
    for (let i = 0; i < p.viste.length; i++) { const v = p.viste[i], pr = vecchie.find(x => x.id === v.id && x.w === v.w && x.h === v.h), atteso = v.renderAtteso; delete v.renderAtteso; if (copia) v.id = uid('v'); let b = pezzi.get(base(file[i])) || null;
      if (b) { try { const im = await daBlob(b), w = im.naturalWidth, a = im.naturalHeight; URL.revokeObjectURL(im.src); if (w !== v.w || a !== v.h) { avvisi.push(`«${file[i]}» misura ${w} × ${a}, il JSON dice ${v.w} × ${v.h}: non l'ho usata.`); b = null; } } catch { avvisi.push(`«${file[i]}» non si apre come immagine.`); b = null; } }
      if (!b && pr) { b = await blobImg(idPng(pr)); if (!b && pr.vecchia && !copia) v.vecchia = true; } if (b) await mettiImg(idPng(v), b); else if (!v.vecchia) { v.manca = true; avvisi.push(`Manca l'immagine di «${V.vistaDi(v.vista).nome}» (${file[i]}).`); }
      if (atteso) { let r = pezzi.get('render/' + base(file[i])); if (!r && pr && pr.render) r = await blobImg(pr.render.img); if (r) { const id = uid('render'); await mettiImg(id, r); v.render = Object.assign(atteso, { img: id }); } else v.renderAtteso = atteso; } }
    for (const f of p.fogli) { const o = c && c.fogli.find(x => x.id === f.id && !x.assente); if (o && !copia) delete f.assente; }
    if (c && !copia) { for (const f of c.fogli) if (!f.assente && !p.fogli.some(x => x.id === f.id)) await Archivio.togli(KI + f.id); for (const v of c.viste) { if (!p.viste.some(x => x.id === v.id)) await Archivio.togli(KI + idPng(v)); if (v.render) await Archivio.togli(KI + v.render.img); } }
    lascia(); att = p; ed = null; await scriviVolto(p); if (avvisi.length) await Lab.foglio(ch => [h('h2', 'Aperto, con qualche avviso'), h('ul.vl-avvisi', avvisi.slice(0, 12).map(a => h('li', a)), avvisi.length > 12 ? h('li', 'e altri ' + (avvisi.length - 12)) : null), h('button.btn.pri.largo', { onclick: () => ch(null) }, 'Va bene')]); else avviso('Aperto «' + p.titolo + '»');
    Lab.vai('volto/' + p.id);
  }

  // ---------- render ----------
  async function mettiRender(v, f) { const im = await daBlob(f), w = im.naturalWidth, a = im.naturalHeight; URL.revokeObjectURL(im.src); const id = uid('render'), old = v.render || v.renderAtteso; await mettiImg(id, f); if (v.render) await Archivio.togli(KI + v.render.img); delete v.renderAtteso;
    // Stesso formato di prima: l'allineamento già fatto vale anche per il render nuovo.
    const k = Math.min(v.w / w, v.h / a); v.render = old && old.w === w && old.h === a ? Object.assign({}, old, { img: id, nome: f.name || 'render' }) : { img: id, nome: f.name || 'render', w, h: a, k, x: V.arr((v.w - w * k) / 2), y: V.arr((v.h - a * k) / 2) }; }
  async function assegnaRender(p, files, qui) {
    let n = 0; for (const f of files) { const g = V.indovinaVista(f.name); let v = qui && files.length === 1 ? qui : g ? p.viste.find(x => x.vista === g) : null; if (!v) v = p.viste.length === 1 ? p.viste[0] : await Lab.foglio(ch => [h('div.pannello-testa', h('b', 'Di quale vista è questo render?'), h('small', f.name)), h('div.vl-nomi', p.viste.map(x => h('button.btn', { onclick: () => ch(x) }, schema(x.vista, null, 40), h('span', nomeVista(x))))), h('button.btn.largo', { onclick: () => ch(null) }, 'Salta questo')]); if (!v) continue; try { await mettiRender(v, f); n++; } catch { avviso('«' + f.name + '» non si apre come immagine.', 'errore'); } }
    if (n) await scriviVolto(p); return n;
  }

  // ---------- ritaglio ----------
  let ritSel = null;
  function paginaRitaglia(p, f) {
    const palco = h('div.vl-palco'), pan = h('div.vl-pan.rit'), mie = () => p.viste.filter(v => v.foglio === f.id && v.ritaglio); let im = null, t = null, bozza = null; if (!mie().some(v => v.id === ritSel)) ritSel = mie()[0] ? mie()[0].id : null;
    const sel = () => mie().find(v => v.id === ritSel) || null, R = v => ({ x: v.ritaglio.x, y: v.ritaglio.y, w: v.w, h: v.h });
    const norma = r => { const x0 = Math.max(0, Math.min(f.w, Math.round(Math.min(r.x, r.x + r.w)))), y0 = Math.max(0, Math.min(f.h, Math.round(Math.min(r.y, r.y + r.h)))), x1 = Math.max(0, Math.min(f.w, Math.round(Math.max(r.x, r.x + r.w)))), y1 = Math.max(0, Math.min(f.h, Math.round(Math.max(r.y, r.y + r.h)))); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; };
    const applicaR = (v, r) => { if (r.x === v.ritaglio.x && r.y === v.ritaglio.y && r.w === v.w && r.h === v.h) return; V.trasla(v, v.ritaglio.x - r.x, v.ritaglio.y - r.y); v.ritaglio = { x: r.x, y: r.y }; v.w = r.w; v.h = r.h; v.vecchia = true; v.manca = false; if (!v.riferimenti) V.riposiziona(v); tocca(); };
    const MIN = 16, MAN = [[0, 0], [.5, 0], [1, 0], [1, .5], [1, 1], [.5, 1], [0, 1], [0, .5]];
    async function crea(r) { const libera = V.VISTE.find(x => !p.viste.some(v => v.vista === x.id)), n = await chiediVista('Che vista è?', null, V.indovinaVista(f.nome) || (libera && libera.id)); bozza = null; if (n) { const v = V.nuovaVista(n, f.id, r); v.vecchia = true; p.viste.push(v); ritSel = v.id; tocca(); } pannello(); if (t) t.ridisegna(); }
    function giu(q, i) {
      const s = sel(), tol = (i.dito ? 24 : 10) / i.k; if (s) { const r = R(s); let m = null, md = tol; MAN.forEach((a, j) => { const d = Math.hypot(q[0] - r.x - r.w * a[0], q[1] - r.y - r.h * a[1]); if (d < md) { md = d; m = j; } });
        if (m != null) { const a = MAN[m], r0 = r; let r1 = r; return { centro: () => [r1.x + r1.w * a[0], r1.y + r1.h * a[1]], muovi: (_, d) => { let x0 = r0.x, y0 = r0.y, x1 = r0.x + r0.w, y1 = r0.y + r0.h; if (a[0] === 0) x0 = Math.min(x1 - MIN, x0 + d[0]); if (a[0] === 1) x1 = Math.max(x0 + MIN, x1 + d[0]); if (a[1] === 0) y0 = Math.min(y1 - MIN, y0 + d[1]); if (a[1] === 1) y1 = Math.max(y0 + MIN, y1 + d[1]); r1 = norma({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }); bozza = { v: s, r: r1 }; }, su: () => { applicaR(s, r1); bozza = null; pannello(); }, annulla: () => { bozza = null; } }; } }
      const dentro = [s, ...mie()].filter(Boolean).find(v => { const r = R(v); return q[0] >= r.x && q[0] <= r.x + r.w && q[1] >= r.y && q[1] <= r.y + r.h && !(r.x === 0 && r.y === 0 && r.w === f.w && r.h === f.h && v !== s); });
      if (dentro) { const r0 = R(dentro); let r1 = r0; return { lente: false, muovi: (_, d) => { r1 = { x: Math.round(Math.max(0, Math.min(f.w - r0.w, r0.x + d[0]))), y: Math.round(Math.max(0, Math.min(f.h - r0.h, r0.y + d[1]))), w: r0.w, h: r0.h }; bozza = { v: dentro, r: r1 }; }, su: () => { ritSel = dentro.id; applicaR(dentro, r1); bozza = null; pannello(); }, annulla: () => { bozza = null; } }; }
      const m = 30 / i.k; if (q[0] < -m || q[1] < -m || q[0] > f.w + m || q[1] > f.h + m) return null;
      let r1 = null; return { muovi: a => { r1 = norma({ x: q[0], y: q[1], w: a[0] - q[0], h: a[1] - q[1] }); bozza = { v: null, r: r1 }; }, su: mosso => { if (!mosso || !r1 || r1.w < MIN || r1.h < MIN) { bozza = null; return; } crea(r1); }, annulla: () => { bozza = null; } };
    }
    function disegna(cx, T, _, lente) {
      cx.imageSmoothingEnabled = T.k < 3; if (im) cx.drawImage(im, T.ox, T.oy, f.w * T.k, f.h * T.k); const tutte = mie().map(v => ({ v, r: bozza && bozza.v === v ? bozza.r : R(v) })); if (bozza && !bozza.v && bozza.r) tutte.push({ v: null, r: bozza.r }); if (!tutte.length) return;
      cx.fillStyle = 'rgba(8,9,8,.5)'; cx.beginPath(); cx.rect(T.ox, T.oy, f.w * T.k, f.h * T.k); for (const { r } of tutte) { const x = T.ox + r.x * T.k, y = T.oy + r.y * T.k, w = r.w * T.k, a = r.h * T.k; cx.moveTo(x, y); cx.lineTo(x, y + a); cx.lineTo(x + w, y + a); cx.lineTo(x + w, y); cx.closePath(); } cx.fill();
      for (const { v, r } of tutte) { const on = !v || v.id === ritSel, x = T.ox + r.x * T.k, y = T.oy + r.y * T.k, w = r.w * T.k, a = r.h * T.k; cx.lineWidth = 4; cx.strokeStyle = SCURO; cx.strokeRect(x, y, w, a); cx.lineWidth = on ? 2 : 1.25; cx.strokeStyle = on ? ATTIVA : '#e9e6dc'; cx.strokeRect(x, y, w, a); if (lente) continue;
        if (v) { cx.font = '600 13px system-ui, sans-serif'; const n = nomeVista(v), l = cx.measureText(n).width + 14, ey = y > 26 ? y - 25 : y + 3; cx.fillStyle = on ? ATTIVA : '#e9e6dc'; cx.beginPath(); cx.roundRect(x, ey, l, 21, 5); cx.fill(); cx.fillStyle = '#10140f'; cx.fillText(n, x + 7, ey + 15); }
        if (v && on) for (const m of MAN) { const px = x + w * m[0], py = y + a * m[1]; cx.beginPath(); cx.arc(px, py, 6, 0, 7); cx.fillStyle = '#10140f'; cx.fill(); cx.lineWidth = 2; cx.strokeStyle = ATTIVA; cx.stroke(); } }
    }
    const fatto = async () => { const bt = pan.querySelector('.btn.pri'); if (bt) bt.classList.add('attesa'); try { for (const v of mie()) await ritaglia(v); } catch (e) { if (bt) bt.classList.remove('attesa'); return avviso(e.message, 'errore'); } await scriviVolto(p); const q = daRitagliare(p); Lab.vai('volto/' + p.id + (q && q.id !== f.id && mie().length ? '/ritaglia/' + q.id : '')); };
    function pannello() {
      const s = sel(), m = mie(); pan.replaceChildren(...[
        h('p.vl-dico', m.length ? (s ? h('span', h('b', nomeVista(s)), ` ${s.w} × ${s.h} px`) : 'Tocca un riquadro per sceglierlo.') : h('span', h('b', 'Tira un riquadro'), ' attorno a una vista. Due dita per ingrandire e spostarti.')),
        m.length > 1 ? h('div.chips.scorri', m.map(v => h('button.chip', { 'aria-pressed': String(v.id === ritSel), onclick: () => { ritSel = v.id; const r = R(v), P = t; P.porta([r.x + r.w / 2, r.y + r.h / 2], Math.min(ZOOM_MAX, P.W * .8 / r.w, P.H * .8 / r.h)); pannello(); } }, nomeVista(v)))) : null,
        s ? h('div.vl-tre', h('button.btn.piccolo', { onclick: async () => { if (await rinomina(s)) pannello(); t.ridisegna(); } }, 'Cambia nome'), h('button.btn.piccolo', { onclick: async () => { const a = V.avanzamento(s); if (a.fatte && !await Lab.conferma({ titolo: 'Togliere «' + nomeVista(s) + '»?', testo: 'Ha già ' + a.fatte + ' curve posizionate: si perdono.', ok: 'Togli' })) return; await togliVista(p, s); ritSel = null; tocca(); pannello(); t.ridisegna(); } }, 'Togli')) : null,
        h('div.vl-tre', m.some(v => v.w === f.w && v.h === f.h) ? null : h('button.btn', { onclick: () => crea({ x: 0, y: 0, w: f.w, h: f.h }) }, "Tutta l'immagine"), h('button.btn' + (m.length ? '.pri' : ''), { disabled: !m.length, onclick: fatto }, 'Fatto')),
        m.length ? h('p.nota', 'Per aggiungere una vista tira un altro riquadro.') : null].filter(Boolean));
    }
    pannello();
    return { barra: Lab.barra({ titolo: 'Ritaglia le viste', sotto: f.nome, indietro: () => Lab.vai('volto/' + p.id) }), main: h('main', palco, pan), classe: 'vl', dopo: async () => { im = await immagine(f.id).catch(() => null); if (!palco.isConnected) return; if (!im) return avviso('Il foglio non si apre su questo dispositivo.', 'errore'); t = tela(palco, { w: f.w, h: f.h, disegna, giu, lente: () => mem().lente !== false, passa: () => 'crosshair' }); accendi(t); } };
  }

  // ---------- editor di una vista ----------
  let ed = null;
  const eti = c => c.gruppo === 'profilo' ? 'Profilo: ' + c.nome.toLowerCase() : c.gruppoNome + ': ' + c.nome.toLowerCase();
  function paginaVista(p, v) {
    if (!ed || ed.v !== v) ed = { v, modo: 'curve', id: null, pt: null, muovi: 'punti', storia: [], avanti: [], pen: Object.assign({ tipo: 'sporge', i: 3, r: .03 }, mem().pen), cf: Object.assign({ come: 'accanto', alfa: 50, vel: 2, curve: true, attrezzo: '' }, mem().cf, { attrezzo: '' }), lampo: false, passo: null, rif: [] };
    const E = ed, palco = h('div.vl-palco'), pan = h('div.vl-pan'), dico = h('div.vl-guida', { hidden: true }), zoomB = h('button.vl-z', { 'aria-label': 'Ingrandimento', onclick: menuZoom }, '100%'), lenteB = h('button.vl-z.ic', { 'aria-label': 'Lente vicino al dito o al cursore', 'aria-pressed': String(mem().lente !== false), onclick: () => { ricorda({ lente: mem().lente === false }); lenteB.setAttribute('aria-pressed', String(mem().lente !== false)); avviso(mem().lente === false ? 'Lente spenta' : 'Lente accesa'); t && t.ridisegna(); } }, icona('cerca'));
    palco.append(dico, h('div.vl-angolo', lenteB, zoomB)); let im = null, ren = null, t = null, tratto = null, giro = null, strato = null, lampT = null;
    if (!E.passo && !v.riferimenti && !v.saltato) { E.modo = 'riferimenti'; E.rif = []; }
    const C = id => V.PER_ID[id], K = id => v.curve[id], vis = () => V.CURVE.filter(c => K(c.id).stato !== 'non_visibile'), rid = () => t && t.ridisegna();
    if (!E.id) E.id = (vis().find(c => K(c.id).stato === 'da_posizionare') || vis()[0] || V.CURVE[0]).id;

    // annulla e ripeti
    const foto1 = () => JSON.stringify({ curve: v.curve, volumi: v.volumi, note: v.note, asse: v.asse, riferimenti: v.riferimenti, render: v.render ? { x: v.render.x, y: v.render.y, k: v.render.k } : null });
    const segna = s => { E.storia.push(s || foto1()); if (E.storia.length > 60) E.storia.shift(); E.avanti = []; tasti(); };
    const rimetti = s => { const o = JSON.parse(s), r = o.render; delete o.render; Object.assign(v, o); if (r && v.render) Object.assign(v.render, r); E.pt = null; tocca(); pannello(); rid(); };
    const annulla = () => { if (!E.storia.length) return; E.avanti.push(foto1()); rimetti(E.storia.pop()); tasti(); }, ripeti = () => { if (!E.avanti.length) return; E.storia.push(foto1()); rimetti(E.avanti.pop()); tasti(); };
    const bA = h('button.tasto', { 'aria-label': 'Annulla', onclick: annulla }, icona('annulla')), bR = h('button.tasto', { 'aria-label': 'Ripeti', onclick: ripeti }, icona('ripeti')), tasti = () => { bA.disabled = !E.storia.length; bR.disabled = !E.avanti.length; }; tasti();
    const cambiata = id => { const k = K(id); k.toccata = true; delete k.specchiata; if (k.stato === 'da_posizionare') k.stato = 'posizionata'; tocca(); };

    function menuZoom() { Lab.menu('Ingrandimento', [{ eti: 'Vista intera', icona: 'foto', fai: () => t.tutta() }, ...[1, 2, 4, 8].map(k => ({ eti: k * 100 + '%', icona: 'cerca', fai: () => { const q = E.modo === 'curve' && E.pt != null && K(E.id).punti ? K(E.id).punti[E.pt] : t.c; t.porta(q.slice(), k); } }))], '100% vuol dire un pixel della foto per ogni punto dello schermo.'); }
    // Porta la curva scelta al centro. Per occhi, bocca, orecchie si inquadra tutto il gruppo, così la vista non salta a ogni curva.
    function inquadra(id, subito) { if (!t) return; const c = C(id), g = /^(viso|collo_cranio|profilo)$/.test(c.gruppo) ? [c] : V.CURVE.filter(x => x.gruppo === c.gruppo && (x.id === id || K(x.id).stato !== 'non_visibile')), bb = g.map(x => V.limitiCurva(K(x.id))), x0 = Math.min(...bb.map(b => b.x)), y0 = Math.min(...bb.map(b => b.y)), x1 = Math.max(...bb.map(b => b.x + b.w)), y1 = Math.max(...bb.map(b => b.y + b.h)); const w = Math.max(4, x1 - x0), a = Math.max(4, y1 - y0); t.porta([(x0 + x1) / 2, (y0 + y1) / 2], Math.max(t.intera(), Math.min(4, t.W * .68 / w, t.H * .62 / a)), subito); }
    const scegli = (id, va) => { E.id = id; E.pt = null; if (va) inquadra(id); pannello(); rid(); };
    const accanto = d => { const e = vis(), i = e.findIndex(c => c.id === E.id); if (!e.length) return; scegli(e[i < 0 ? 0 : (i + d + e.length) % e.length].id, true); };
    const prossima = () => { const i = V.CURVE.findIndex(c => c.id === E.id), giroC = [...V.CURVE.slice(i + 1), ...V.CURVE.slice(0, i + 1)], n = giroC.find(c => K(c.id).stato === 'da_posizionare'); if (n) scegli(n.id, true); else { avviso('Tutte le curve di questa vista sono a posto'); pannello(); rid(); } };

    // ---- disegno
    const P = (T, p) => [T.ox + p[0] * T.k, T.oy + p[1] * T.k];
    function linea(cx, T, pp, chiudi) { cx.beginPath(); pp.forEach((p, i) => { const [x, y] = P(T, p); i ? cx.lineTo(x, y) : cx.moveTo(x, y); }); if (chiudi) cx.closePath(); }
    function curvaSu(cx, T, c, on, lente) { const k = K(c.id), col = on ? ATTIVA : COL[c.famiglia], w = on ? 2.2 : 1.3; if (k.centro) { const [x, y] = P(T, k.centro); cx.beginPath(); cx.arc(x, y, k.raggio * T.k, 0, 7); } else linea(cx, T, V.traccia(k.punti, V.chiusaIn(v.vista, c), T.k > 3 ? 18 : 10).punti); cx.setLineDash([]); cx.lineWidth = w + (on && !lente ? 2 : 1.2); cx.strokeStyle = on ? SCURO : 'rgba(10,12,11,.45)'; cx.stroke(); cx.setLineDash(k.stato === 'posizionata' ? [] : [6, 5]); cx.lineWidth = w; cx.strokeStyle = col; cx.stroke(); cx.setLineDash([]); }
    const tuttiPunti = id => { const k = K(id); return k.centro ? [k.centro, [k.centro[0] + k.raggio, k.centro[1]]] : k.punti; };
    function maniglie(cx, T, pp, sel, lente) { const r = lente ? 4 : 6; pp.forEach((p, i) => { const [x, y] = P(T, p); cx.beginPath(); cx.arc(x, y, i === sel ? r + 2 : r, 0, 7); cx.fillStyle = i === sel ? ATTIVA : 'rgba(12,16,14,.72)'; if (!lente || i !== sel) cx.fill(); cx.lineWidth = 3.4; cx.strokeStyle = SCURO; cx.stroke(); cx.lineWidth = 1.8; cx.strokeStyle = i === sel ? '#fdfbf3' : ATTIVA; cx.stroke(); }); }
    function volumiSu(cx, T) { const tt = tratto ? [...v.volumi, tratto] : v.volumi; if (!tt.length || !t) return; const d = t.dpr(); if (!strato) strato = document.createElement('canvas'); if (strato.width !== t.cv.width || strato.height !== t.cv.height) { strato.width = t.cv.width; strato.height = t.cv.height; } const s = strato.getContext('2d'); s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, strato.width, strato.height); s.setTransform(d, 0, 0, d, 0, 0); s.lineCap = s.lineJoin = 'round';
      for (const z of tt) { const passa = () => { if (z.punti.every(p => p[0] === z.punti[0][0] && p[1] === z.punti[0][1])) { const [x, y] = P(T, z.punti[0]); s.beginPath(); s.arc(x, y, z.raggio * T.k, 0, 7); s.fill(); } else { linea(s, T, z.punti); s.lineWidth = 2 * z.raggio * T.k; s.stroke(); } }; s.globalAlpha = 1; s.globalCompositeOperation = 'destination-out'; s.fillStyle = s.strokeStyle = '#000'; passa(); s.globalCompositeOperation = 'source-over'; s.globalAlpha = .1 + .13 * z.intensita; s.fillStyle = s.strokeStyle = VOL[z.tipo]; passa(); } s.globalAlpha = 1; cx.drawImage(strato, 0, 0, t.W, t.H); }
    const cerchia = (cx, T) => { v.note.forEach((n, i) => { linea(cx, T, n.contorno, true); cx.lineWidth = 4; cx.strokeStyle = SCURO; cx.stroke(); cx.lineWidth = 2; cx.strokeStyle = NOTA; cx.stroke(); const b = V.limiti(n.contorno), [x, y] = P(T, [b.x, b.y]); cx.beginPath(); cx.arc(x, y, 11, 0, 7); cx.fillStyle = NOTA; cx.fill(); cx.fillStyle = '#1b0f0d'; cx.font = '700 12.5px system-ui, sans-serif'; cx.textAlign = 'center'; cx.fillText(String(i + 1), x, y + 4.5); cx.textAlign = 'start'; }); if (giro) { linea(cx, T, giro); cx.lineWidth = 2.4; cx.strokeStyle = NOTA; cx.stroke(); } };
    function disegna(cx, T, pa, lente) {
      cx.imageSmoothingEnabled = T.k < 3; cx.imageSmoothingQuality = 'medium'; const cf = E.modo === 'confronto' && ren, q = [T.ox, T.oy, v.w * T.k, v.h * T.k], fotoSu = () => { if (im) cx.drawImage(im, ...q); else { cx.fillStyle = '#23231f'; cx.fillRect(...q); } }, r = v.render, renSu = a => { cx.globalAlpha = a; cx.drawImage(ren, T.ox + r.x * T.k, T.oy + r.y * T.k, r.w * r.k * T.k, r.h * r.k * T.k); cx.globalAlpha = 1; };
      if (!cf) fotoSu(); else if (E.cf.come === 'accanto') { if (pa.i === 0) fotoSu(); else renSu(1); } else if (E.cf.come === 'sopra') { fotoSu(); renSu(E.cf.alfa / 100); } else if (E.lampo) renSu(1); else fotoSu();
      if (E.modo === 'riferimenti') { E.rif.forEach((p, i) => { const [x, y] = P(T, p); cx.beginPath(); cx.arc(x, y, 7, 0, 7); cx.lineWidth = 4; cx.strokeStyle = SCURO; cx.stroke(); cx.lineWidth = 2; cx.strokeStyle = ATTIVA; cx.stroke(); cx.fillStyle = '#fdfbf3'; cx.font = '700 13px system-ui, sans-serif'; cx.fillText(String(i + 1), x + 11, y + 5); }); return; }
      if (E.modo === 'volumi') { volumiSu(cx, T); if (E.pen.curve !== false) for (const c of vis()) curvaSu(cx, T, c, false, lente); const s = t && t.sopra; if (s && !lente) { const [x, y] = P(T, s); cx.beginPath(); cx.arc(x, y, raggio() * T.k, 0, 7); cx.lineWidth = 3; cx.strokeStyle = SCURO; cx.stroke(); cx.lineWidth = 1.4; cx.strokeStyle = E.pen.tipo === 'gomma' ? '#fdfbf3' : VOL[E.pen.tipo]; cx.stroke(); } return; }
      if (E.modo === 'confronto') { if (E.cf.curve) for (const c of vis()) if (K(c.id).stato === 'posizionata') curvaSu(cx, T, c, false, lente); cerchia(cx, T); if (cf && E.cf.come === 'accanto' && !lente) { cx.font = '600 12px system-ui, sans-serif'; const n = pa.i ? 'Render' : 'Foto', l = cx.measureText(n).width + 14; cx.fillStyle = 'rgba(10,12,11,.75)'; cx.beginPath(); cx.roundRect(pa.x + 8, pa.y + 8, l, 21, 5); cx.fill(); cx.fillStyle = '#e9e6dc'; cx.fillText(n, pa.x + 15, pa.y + 23); } return; }
      const a = C(E.id), asseOn = E.modo === 'asse' || (a.lato && !v.vista.startsWith('profilo')); for (const c of vis()) if (c !== a) curvaSu(cx, T, c, false, lente);
      if (asseOn) { const s = V.asseDi(v), on = E.modo === 'asse', d = [s[1][0] - s[0][0], s[1][1] - s[0][1]]; linea(cx, T, [[s[0][0] - d[0], s[0][1] - d[1]], [s[1][0] + d[0], s[1][1] + d[1]]]); cx.setLineDash([2, 6]); cx.lineWidth = on ? 2 : 1; cx.strokeStyle = on ? '#fdfbf3' : 'rgba(253,251,243,.45)'; cx.stroke(); cx.setLineDash([]); if (on) { maniglie(cx, T, s, -1, lente); return; } }
      if (K(a.id).stato !== 'non_visibile') { curvaSu(cx, T, a, true, lente); if (E.muovi === 'punti') maniglie(cx, T, tuttiPunti(a.id), E.pt, lente); }
    }

    // ---- gesti
    const raggio = () => Math.max(.5, E.pen.r * Math.max(v.w, v.h)), piuVicino = (pp, q, lim) => { let m = null, md = lim; pp.forEach((p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < md) { md = d; m = i; } }); return m; };
    const muoviCurva = (k, k0, d) => { if (k0.centro) k.centro = [V.arr(k0.centro[0] + d[0]), V.arr(k0.centro[1] + d[1])]; else k.punti = k0.punti.map(p => [V.arr(p[0] + d[0]), V.arr(p[1] + d[1])]); };
    function giu(q, i) {
      const lim = (i.dito ? 26 : 12) / i.k;
      if (E.modo === 'riferimenti') { let u = q; return { centro: () => u, muovi: a => { u = a; }, su: (_, a) => punto(a) }; }
      if (E.modo === 'asse') { const s = V.asseDi(v), n = piuVicino(s, q, lim * 1.3); if (n == null) return null; const prima = foto1(), p0 = s[n].slice(); v.asse = s.map(x => x.slice()); return { centro: () => v.asse[n], muovi: (_, d) => { v.asse[n] = [V.arr(p0[0] + d[0]), V.arr(p0[1] + d[1])]; }, su: m => { if (m) { segna(prima); tocca(); } }, annulla: () => rimetti(prima) }; }
      if (E.modo === 'curve') {
        const c = C(E.id), k = K(E.id); if (k.stato === 'non_visibile') return null;
        if (E.muovi !== 'punti') { const prima = foto1(), quali = E.muovi === 'gruppo' ? V.CURVE.filter(x => x.gruppo === c.gruppo && K(x.id).stato !== 'non_visibile') : [c], k0 = quali.map(x => JSON.parse(JSON.stringify(K(x.id)))); return { lente: false, muovi: (_, d) => quali.forEach((x, j) => muoviCurva(K(x.id), k0[j], d)), su: m => { if (!m) return; segna(prima); quali.forEach(x => { K(x.id).toccata = true; if (E.muovi === 'curva') cambiata(x.id); }); tocca(); pannello(); }, annulla: () => rimetti(prima) }; }
        const n = piuVicino(tuttiPunti(E.id), q, lim); if (n == null) return null; const prima = foto1(), p0 = tuttiPunti(E.id)[n].slice(), prec = E.pt; E.pt = n;
        return { centro: () => tuttiPunti(E.id)[n], muovi: (_, d) => { const a = [V.arr(p0[0] + d[0]), V.arr(p0[1] + d[1])]; if (!k.centro) k.punti[n] = a; else if (n === 0) k.centro = a; else k.raggio = V.arr(Math.max(.5, Math.hypot(a[0] - k.centro[0], a[1] - k.centro[1]))); }, su: m => { if (m) { segna(prima); cambiata(E.id); } else if (prec === n) E.pt = null; pannello(); }, annulla: () => { E.pt = prec; rimetti(prima); } };
      }
      if (E.modo === 'volumi') { const scia = [q], r = raggio(); if (E.pen.tipo === 'gomma') { const prima = foto1(), v0 = v.volumi; let tolto = false; const via = () => { const x = V.cancella(v0, scia, r); v.volumi = x.volumi; tolto = x.tolto; }; return { lente: false, muovi: a => { scia.push(a); via(); }, su: () => { via(); if (tolto) { segna(prima); tocca(); pannello(); } }, annulla: () => { v.volumi = v0; } }; }
        tratto = { tipo: E.pen.tipo, intensita: E.pen.i, raggio: V.arr(r), punti: scia }; return { lente: false, muovi: a => { const u = scia[scia.length - 1]; if (Math.hypot(a[0] - u[0], a[1] - u[1]) >= Math.max(.5, r * .12)) scia.push(a); }, su: (_, a) => { segna(); tratto.punti = V.sfoltisci([...scia, a], Math.max(.5, r / 4)); if (tratto.punti.length === 2 && Math.hypot(tratto.punti[0][0] - tratto.punti[1][0], tratto.punti[0][1] - tratto.punti[1][1]) < .5) tratto.punti.pop(); v.volumi.push(tratto); tratto = null; tocca(); pannello(); }, annulla: () => { tratto = null; } }; }
      if (E.modo === 'confronto') {
        if (E.cf.attrezzo === 'cerchia') { giro = [q]; return { lente: false, muovi: a => { giro.push(a); }, su: async m => { const g = giro; giro = null; if (!m || !g || g.length < 3) return; const b = V.limiti(g); if (Math.max(b.w, b.h) * i.k < 14) return; await nuovaNota(V.sfoltisci(g, Math.max(.5, 3 / i.k))); }, annulla: () => { giro = null; } }; }
        if (E.cf.attrezzo === 'allinea' && v.render) { const prima = foto1(), x0 = v.render.x, y0 = v.render.y; return { lente: false, muovi: (_, d) => { v.render.x = V.arr(x0 + d[0]); v.render.y = V.arr(y0 + d[1]); }, su: m => { if (m) { segna(prima); tocca(); } }, annulla: () => { v.render.x = x0; v.render.y = y0; } }; } }
      return null;
    }
    const allinea = () => E.modo === 'confronto' && E.cf.attrezzo === 'allinea' && v.render; let primaZ = null;
    const scalaRender = (f, q, d) => { if (!allinea()) return false; const r = v.render, k = Math.max(.01, Math.min(50, r.k * f)), g = k / r.k; r.x = V.arr(q[0] - (q[0] - (d ? d[0] : 0) - r.x) * g); r.y = V.arr(q[1] - (q[1] - (d ? d[1] : 0) - r.y) * g); r.k = k; tocca(); return true; };
    function tocco(q, i) {
      if (E.modo === 'confronto') { const n = v.note.findIndex(x => { const b = V.limiti(x.contorno); return Math.hypot(q[0] - b.x, q[1] - b.y) * i.k < 24; }); if (n >= 0) menuNota(n); return; } if (E.modo !== 'curve') return;
      let m = null, md = (i.dito ? 20 : 10) / i.k; for (const c of vis()) { const d = V.vicino(K(c.id), V.chiusaIn(v.vista, c), q).d; if (d < md) { md = d; m = c.id; } } if (m && m !== E.id) scegli(m); else if (E.pt != null) { E.pt = null; pannello(); }
    }
    function doppio(q, i) { if (E.modo !== 'curve' || E.muovi !== 'punti' || K(E.id).stato === 'non_visibile' || K(E.id).centro) return false; const n = V.vicino(K(E.id), V.chiusaIn(v.vista, C(E.id)), q); if (n.d * i.k > (i.dito ? 22 : 12) || piuVicino(tuttiPunti(E.id), q, 8 / i.k) != null) return false; segna(); K(E.id).punti.splice(n.seg + 1, 0, n.q.map(V.arr)); E.pt = n.seg + 1; cambiata(E.id); pannello(); return true; }
    // Un punto in più: dopo quello scelto, oppure nel tratto più lungo.
    function piuPunto() { const k = K(E.id), ch = V.chiusaIn(v.vista, C(E.id)), n = k.punti.length; let s = E.pt; if (s == null || (!ch && s === n - 1)) { s = 0; let m = -1; for (let i = 0; i < (ch ? n : n - 1); i++) { const a = k.punti[i], b = k.punti[(i + 1) % n], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > m) { m = d; s = i; } } } const tr = V.traccia(k.punti, ch, 10); segna(); k.punti.splice(s + 1, 0, tr.punti[s * 10 + 5] ? tr.punti[s * 10 + 5].map(V.arr) : [V.arr((k.punti[0][0] + k.punti[1][0]) / 2), V.arr((k.punti[0][1] + k.punti[1][1]) / 2)]); E.pt = s + 1; cambiata(E.id); pannello(); rid(); }
    const minimo = () => V.chiusaIn(v.vista, C(E.id)) ? 3 : 2; function menoPunto() { const k = K(E.id); if (E.pt == null || k.centro || k.punti.length <= minimo()) return; segna(); k.punti.splice(E.pt, 1); E.pt = null; cambiata(E.id); pannello(); rid(); }
    function tasto(e) {
      const z = (e.ctrlKey || e.metaKey) && e.key.toLowerCase(); if (z === 'z') { e.shiftKey ? ripeti() : annulla(); return true; } if (z === 'y') { ripeti(); return true; } if (z || E.modo !== 'curve') return false;
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { const k = K(E.id), f = e.shiftKey ? 10 : e.altKey ? .1 : 1; if (k.stato === 'non_visibile') return false; if (!e.repeat) segna(); const dd = [d[0] * f, d[1] * f]; if (E.pt == null) muoviCurva(k, JSON.parse(JSON.stringify(k)), dd); else if (!k.centro) k.punti[E.pt] = [V.arr(k.punti[E.pt][0] + dd[0]), V.arr(k.punti[E.pt][1] + dd[1])]; else if (E.pt === 0) k.centro = [V.arr(k.centro[0] + dd[0]), V.arr(k.centro[1] + dd[1])]; else k.raggio = V.arr(Math.max(.5, k.raggio + dd[0] - dd[1])); cambiata(E.id); rid(); return true; }
      if (e.key === 'Delete' || e.key === 'Backspace') { menoPunto(); return true; } if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { vaBene(); return true; } return false;
    }

    // ---- azioni sulle curve
    const vaBene = () => { const k = K(E.id); if (k.stato === 'da_posizionare' || k.specchiata) { segna(); cambiata(E.id); } prossima(); };
    const visibile = () => { segna(); const k = K(E.id); if (k.stato === 'non_visibile') { k.stato = k.toccata ? 'posizionata' : 'da_posizionare'; tocca(); scegli(E.id, true); } else { k.stato = 'non_visibile'; tocca(); prossima(); } };
    function specchia() {
      const c = C(E.id), g = V.gemella(E.id), op = V.vistaDi(v.vista).opposta, w = op && att.viste.find(x => x.vista === op), voci = [], profilo = v.vista.startsWith('profilo');
      const fai = (fn, dopo) => { segna(); if (fn()) { tocca(); dopo(); pannello(); rid(); } else { E.storia.pop(); tasti(); avviso('Qui non riesco a specchiarla: controlla l\'asse del volto.', 'errore'); } };
      if (g && !profilo) voci.push({ eti: 'Copia su: ' + eti(C(g)).toLowerCase(), icona: 'copia', fai: () => fai(() => V.specchia(v, E.id), () => { avviso('Specchiata sull\'altro lato'); scegli(g, true); }) });
      if (!g && !K(E.id).centro && !profilo && c.famiglia !== 'profilo') for (const l of ['sinistro', 'destro']) voci.push({ eti: `Simmetrica, tieni la metà ${l === 'sinistro' ? 'sinistra' : 'destra'}`, icona: 'copia', fai: () => fai(() => V.simmetrica(v, E.id, l), () => { E.pt = null; }) });
      if (w) voci.push({ eti: 'Copia nella vista: ' + nomeVista(w), icona: 'foto', fai: () => { const x = V.specchiaIn(v, E.id, w); if (x) { tocca(); avviso('Copiata in «' + nomeVista(w) + '»' + (w.riferimenti ? '' : '. Segna lì i tre punti: finirà più vicina')); } } });
      if (!profilo) voci.push({ eti: "Regola l'asse del volto", icona: 'penna', fai: () => { E.modo = 'asse'; pannello(); t.tutta(); rid(); } }); if (!voci.length) return avviso('Per specchiare un profilo serve anche la vista del profilo opposto.');
      if (g && !profilo && !w) { voci[0].fai(); return; } Lab.menu('Specchia', voci, eti(c));
    }
    const riga = (c, chiudi) => { const s = K(c.id).stato; return h('button.vl-voce' + (c.id === E.id ? '.ora' : ''), { 'data-stato': s, onclick: () => { if (chiudi) chiudi(null); scegli(c.id, s !== 'non_visibile'); } }, h('i', { style: 'background:' + COL[c.famiglia] }), h('span', c.nome), h('small', s === 'posizionata' ? 'a posto' : s === 'non_visibile' ? 'non visibile' : 'da fare')); };
    const lista = chiudi => { const out = []; let g = null; for (const c of V.CURVE) { if (c.gruppo !== g) { g = c.gruppo; out.push(h('div.eti', c.gruppoNome)); } out.push(riga(c, chiudi)); } return h('div.vl-lista', out); };

    // ---- note
    const testoNota = (tit, val) => Lab.foglio(chiudi => { const a = h('textarea', { rows: 3, placeholder: 'Che cosa non torna qui?', 'aria-label': tit, 'data-primo': '' }); a.value = val || ''; return [h('h2', tit), a, h('div.pannello-azioni', h('button.btn', { onclick: () => chiudi(null) }, 'Annulla'), h('button.btn.pri', { onclick: () => chiudi({ t: a.value.trim() }) }, 'Salva'))]; });
    async function nuovaNota(contorno) { giro = [...contorno, contorno[0]]; rid(); const r = await testoNota('Nota ' + (v.note.length + 1)); giro = null; if (r && typeof r === 'object') { segna(); v.note.push({ testo: r.t, contorno }); tocca(); } pannello(); rid(); }
    const menuNota = i => { const n = v.note[i]; Lab.menu('Nota ' + (i + 1), [{ eti: 'Vai alla zona', icona: 'cerca', fai: () => { const b = V.limiti(n.contorno), pz = E.cf.come === 'accanto' && ren ? .5 : 1; t.porta([b.x + b.w / 2, b.y + b.h / 2], Math.max(t.intera(), Math.min(4, t.W * pz * .7 / Math.max(4, b.w), t.H * pz * .7 / Math.max(4, b.h)))); } }, { eti: 'Modifica il testo', icona: 'penna', fai: async () => { const r = await testoNota('Nota ' + (i + 1), n.testo); if (r && typeof r === 'object') { segna(); v.note[i].testo = r.t; tocca(); pannello(); } } }, { eti: 'Elimina', icona: 'cestino', pericolo: true, fai: () => { segna(); v.note.splice(i, 1); tocca(); pannello(); rid(); avviso('Nota eliminata', '', { eti: 'Annulla', fai: annulla }); } }], n.testo || 'Senza testo'); };

    // ---- tre punti
    function punto(q) { E.rif.push([V.arr(Math.max(0, Math.min(v.w, q[0]))), V.arr(Math.max(0, Math.min(v.h, q[1])))]); if (E.rif.length === 3) { if (!V.riferimentiValidi(v.vista, E.rif, v.w, v.h)) { E.rif = []; avviso('Quei tre punti sono troppo vicini o in fila: riprova.', 'errore'); } else { segna(); v.riferimenti = E.rif; E.rif = []; V.riposiziona(v); tocca(); E.modo = 'curve'; E.passo = 'fatto'; E.id = (vis().find(c => K(c.id).stato === 'da_posizionare') || vis()[0]).id; pannello(); inquadra(E.id); avviso('Curve messe al loro posto: ora sistemale'); return; } } pannello(); rid(); }
    const saltaRif = () => { if (!v.riferimenti) v.saltato = true; E.rif = []; E.passo = 'fatto'; E.modo = 'curve'; tocca(); pannello(); rid(); };

    // ---- pannello
    const cursore = (nome, min, max, passo, val, dico2, fai) => { const o = h('output', dico2(val)), r = h('input', { type: 'range', min, max, step: passo, 'aria-label': nome, oninput: () => { fai(+r.value); o.textContent = dico2(+r.value); } }); r.value = val; return h('label.vl-cursore', h('span', nome), r, o); };
    const lampeggia = () => { clearInterval(lampT); lampT = null; if (E.modo === 'confronto' && ren && E.cf.come === 'lampo' && E.vai !== false) lampT = setInterval(() => { if (document.hidden) return; E.lampo = !E.lampo; rid(); }, 1000 / E.cf.vel); };
    const cfCambia = o => { Object.assign(E.cf, o); ricorda({ cf: { come: E.cf.come, alfa: E.cf.alfa, vel: E.cf.vel, curve: E.cf.curve } }); if (t && 'come' in o) { t.misura(); } lampeggia(); pannello(); rid(); };
    function pannello() {
      const M = E.modo, out = []; dico.hidden = true; pan.classList.toggle('conLista', M === 'curve'); lampeggia();
      if (!im) { pan.replaceChildren(h('p.vl-dico', h('b', "Manca l'immagine"), ` di questa vista: serve il PNG da ${v.w} × ${v.h} px esportato con il JSON.`), carica("Carica l'immagine", '.pri', 'image/*', false, async f => { const i = await daBlob(f[0]), ok = i.naturalWidth === v.w && i.naturalHeight === v.h; URL.revokeObjectURL(i.src); if (!ok) return avviso(`Misura ${i.naturalWidth} × ${i.naturalHeight}: servono ${v.w} × ${v.h} px.`, 'errore'); await mettiImg(idPng(v), f[0]); v.manca = false; tocca(); im = await immagine(idPng(v)); pannello(); rid(); })); return; }
      if (M === 'riferimenti') { const n = E.rif.length, r = V.riferimenti(v.vista)[n]; pan.replaceChildren(h('div.vl-tre-punti', schema(v.vista, n, 92), h('div', h('p.vl-dico', h('small', `Punto ${n + 1} di 3`), h('b', 'Tocca ' + r.testo)), h('p.nota', /sinistr|destr/.test(r.testo) && !/^nuca|^profilo/.test(v.vista) ? 'Destra e sinistra sono quelle del volto: guarda il disegno.' : 'Tieni premuto e sposta il dito: la lente mostra il punto esatto.'))), h('div.vl-tre', n ? h('button.btn.piccolo', { onclick: () => { E.rif.pop(); pannello(); rid(); } }, 'Rifai il punto') : null, h('button.btn.piccolo', { onclick: saltaRif }, v.riferimenti ? 'Lascia com\'era' : 'Salta'))); return; }
      if (M === 'asse') { pan.replaceChildren(h('p.vl-dico', h('b', 'Asse del volto. '), 'Sposta i due punti sulla linea a metà del viso. Lo specchio lavora su questa linea.'), h('button.btn.pri', { onclick: () => { E.modo = 'curve'; pannello(); inquadra(E.id); } }, 'Fatto')); return; }
      out.push(scelta([['curve', 'Curve'], ['volumi', 'Volumi'], ['confronto', 'Confronto']], M, k => { E.modo = k; if (t) t.adatta && t.misura(); if (k !== 'curve' || M === 'confronto') t.tutta(); pannello(); rid(); }, 'Che cosa fare'));
      if (M === 'curve') {
        const c = C(E.id), k = K(E.id), s = k.stato, a = V.avanzamento(v), nv = s === 'non_visibile';
        out.push(h('div.vl-ora', h('button.tasto', { 'aria-label': 'Curva precedente', onclick: () => accanto(-1) }, icona('indietro')), h('button.vl-nome', { onclick: () => Lab.foglio(ch => [h('div.pannello-testa', h('b', 'Curve'), h('small', testoAvanz(v))), lista(ch), h('button.btn.largo', { onclick: () => ch(null) }, 'Chiudi')]) }, h('b', eti(c)), h('small', (nv ? 'non visibile qui' : s === 'posizionata' ? (k.specchiata ? 'specchiata' : 'a posto') : 'da posizionare') + ` · ${a.fatte} di ${a.visibili}`)), h('button.tasto.gira', { 'aria-label': 'Curva successiva', onclick: () => accanto(1) }, icona('indietro'))));
        if (nv) out.push(h('button.btn.pri', { onclick: visibile }, icona('occhio'), 'Rendila visibile'));
        else { out.push(h('div.vl-muovi', scelta([['punti', 'Punti'], ['curva', 'Curva'], ['gruppo', 'Gruppo']], E.muovi, x => { E.muovi = x; E.pt = null; pannello(); rid(); }, 'Che cosa si sposta'), k.centro || E.muovi !== 'punti' ? null : h('div.vl-pp', h('button.btn.piccolo', { 'aria-label': 'Aggiungi un punto', onclick: piuPunto }, '+'), h('button.btn.piccolo', { 'aria-label': 'Togli il punto scelto', disabled: E.pt == null || k.punti.length <= minimo(), onclick: menoPunto }, '−'))),
          h('div.vl-tre', h('button.btn.piccolo', { onclick: specchia }, 'Specchia'), h('button.btn.piccolo', { onclick: visibile }, 'Non visibile'), h('button.btn.piccolo.pri', { onclick: vaBene }, icona('spunta', 'p'), 'Va bene'))); }
        const l = lista(null); l.classList.add('lato'); out.push(l);
      } else if (M === 'volumi') {
        const pen = o => { Object.assign(E.pen, o); ricorda({ pen: E.pen }); pannello(); rid(); };
        out.push(scelta([['sporge', 'Sporge', h('i.vl-tinta', { style: 'background:' + VOL.sporge })], ['rientra', 'Rientra', h('i.vl-tinta', { style: 'background:' + VOL.rientra })], ['gomma', 'Gomma']], E.pen.tipo, k => pen({ tipo: k }), 'Pennello'));
        if (E.pen.tipo !== 'gomma') out.push(h('div.vl-int', h('span', 'Intensità'), scelta([1, 2, 3, 4, 5].map(n => [n, String(n)]), E.pen.i, n => pen({ i: n }), 'Intensità')));
        out.push(cursore('Pennello', 0, 100, 1, Math.round(Math.log(E.pen.r / .004) / Math.log(.14 / .004) * 100), () => Math.round(raggio() * 2) + ' px', x => { E.pen.r = .004 * Math.pow(.14 / .004, x / 100); ricorda({ pen: E.pen }); if (t) { t.sopra = t.c.slice(); rid(); clearTimeout(E.tp); E.tp = setTimeout(() => { if (t) { t.sopra = null; rid(); } }, 900); } }));
        out.push(h('div.vl-tre', h('button.chip', { 'aria-pressed': String(E.pen.curve !== false), onclick: () => pen({ curve: E.pen.curve === false }) }, 'Mostra le curve'), v.volumi.length ? h('button.chip', { onclick: () => { segna(); v.volumi = []; tocca(); pannello(); rid(); avviso('Volumi cancellati', '', { eti: 'Annulla', fai: annulla }); } }, 'Cancella tutto') : null), h('p.nota', 'Un dito dipinge, due dita spostano e ingrandiscono.'));
      } else {
        const cR = carica(ren ? 'Cambia render' : 'Carica il render', ren ? '.piccolo' : '.pri', 'image/*', false, async f => { if (await assegnaRender(p, f, v)) { ren = await immagine(v.render.img); pannello(); if (t) { t.adatta = true; t.misura(); } rid(); } });
        if (!ren) out.push(h('p.vl-dico', 'Carica il render del modello visto da qui: lo confronti con la foto accanto, sopra o a lampeggio.'), cR);
        else { out.push(scelta([['accanto', 'Accanto'], ['sopra', 'Sovrapposti'], ['lampo', 'Lampeggio']], E.cf.come, k => { cfCambia({ come: k }); t.tutta(true); }, 'Come confrontare'));
          if (E.cf.come === 'sopra') out.push(cursore('Render', 0, 100, 1, E.cf.alfa, x => x + '%', x => { E.cf.alfa = x; rid(); })); if (E.cf.come === 'lampo') out.push(h('div.vl-int', cursore('Velocità', .5, 3, .5, E.cf.vel, x => String(x).replace('.', ',') + ' al s', x => { E.cf.vel = x; lampeggia(); }), h('button.btn.piccolo', { onclick: () => { E.vai = E.vai === false; if (!E.vai) E.lampo = !E.lampo; pannello(); rid(); } }, E.vai === false ? 'Avvia' : 'Ferma'))); }
        out.push(h('div.chips', ren ? h('button.chip', { 'aria-pressed': String(E.cf.attrezzo === 'allinea'), onclick: () => cfCambia({ attrezzo: allinea() ? '' : 'allinea' }) }, 'Allinea') : null, h('button.chip', { 'aria-pressed': String(E.cf.attrezzo === 'cerchia'), onclick: () => cfCambia({ attrezzo: E.cf.attrezzo === 'cerchia' ? '' : 'cerchia' }) }, 'Cerchia e annota'), h('button.chip', { 'aria-pressed': String(!!E.cf.curve), onclick: () => cfCambia({ curve: !E.cf.curve }) }, 'Curve')));
        if (allinea()) out.push(h('div.vl-tre', h('p.nota', 'Un dito sposta il render, due dita lo ingrandiscono.'), h('button.btn.piccolo', { onclick: () => { segna(); const r = v.render; r.k = Math.min(v.w / r.w, v.h / r.h); r.x = V.arr((v.w - r.w * r.k) / 2); r.y = V.arr((v.h - r.h * r.k) / 2); tocca(); rid(); } }, 'Rimetti')));
        else if (E.cf.attrezzo === 'cerchia') out.push(h('p.nota', 'Gira attorno alla zona con un dito, poi scrivi la nota.'));
        if (v.note.length) out.push(h('div.vl-note', v.note.map((n, i) => h('button', { onclick: () => menuNota(i) }, h('b', String(i + 1)), h('span', n.testo || 'Senza testo'))))); if (ren) out.push(cR);
      }
      pan.replaceChildren(...out);
      const o = pan.querySelector('.vl-voce.ora'); if (o && o.offsetParent) { const l = pan, y = o.offsetTop - l.clientHeight / 2; if (E.id !== E.vista) l.scrollTop = Math.max(0, y); } E.vista = E.id; if (M !== 'curve') pan.scrollTop = 0;
    }
    const menuPag = () => Lab.menu(nomeVista(v), [...att.viste.filter(x => x !== v).map(x => ({ eti: 'Vai a: ' + nomeVista(x), icona: 'foto', fai: () => apriVista(x) })), { eti: 'Rifai i tre punti', icona: 'rigenera', fai: () => { E.modo = 'riferimenti'; E.rif = []; pannello(); t.tutta(); rid(); } }, { eti: "Regola l'asse del volto", icona: 'penna', fai: () => { E.modo = 'asse'; pannello(); t.tutta(); rid(); } }], testoAvanz(v));
    const pannelli = (W, H) => { if (E.modo !== 'confronto' || !ren || E.cf.come !== 'accanto') return [{ x: 0, y: 0, w: W, h: H, i: 0 }]; const a = Math.min((W / 2) / v.w, H / v.h), b = Math.min(W / v.w, (H / 2) / v.h); return a >= b ? [{ x: 0, y: 0, w: W / 2 - 1, h: H, i: 0 }, { x: W / 2 + 1, y: 0, w: W / 2 - 1, h: H, i: 1 }] : [{ x: 0, y: 0, w: W, h: H / 2 - 1, i: 0 }, { x: 0, y: H / 2 + 1, w: W, h: H / 2 - 1, i: 1 }]; };
    return { barra: Lab.barra({ titolo: nomeVista(v), sotto: p.titolo, indietro: () => Lab.vai('volto/' + p.id), azioni: [bA, bR, h('button.tasto', { 'aria-label': 'Altre azioni', onclick: menuPag }, icona('altro'))] }), main: h('main', palco, pan), classe: 'vl', dopo: async () => {
      try { im = await fotoVista(v); if (v.render) ren = await immagine(v.render.img); } catch (e) { avviso(e.message, 'errore'); } if (!palco.isConnected) return; if (!im) v.manca = true;
      t = tela(palco, { w: v.w, h: v.h, disegna, giu, tocco, doppio, tasto, pannelli, lente: () => mem().lente !== false && E.modo !== 'volumi' && !(E.modo === 'confronto' && E.cf.attrezzo === 'allinea'), zoom: k => { zoomB.textContent = Math.round(k * 100) + '%'; },
        rotella: (f, q) => { if (!allinea()) return false; if (!primaZ) { primaZ = foto1(); } clearTimeout(E.tz); E.tz = setTimeout(() => { if (primaZ) segna(primaZ); primaZ = null; }, 500); return scalaRender(f, q); }, pizzico: (f, q, d) => { if (!allinea()) return false; if (!primaZ) primaZ = foto1(); return scalaRender(f, q, d); }, pizzicoFine: () => { if (primaZ) { segna(primaZ); primaZ = null; } },
        passa: (q, i) => E.modo === 'riferimenti' ? 'crosshair' : E.modo === 'volumi' ? 'none' : E.modo === 'confronto' ? (E.cf.attrezzo === 'cerchia' ? 'crosshair' : 'grab') : E.modo === 'curve' && E.muovi !== 'punti' ? 'move' : piuVicino(E.modo === 'asse' ? V.asseDi(v) : tuttiPunti(E.id), q, 12 / i.k) != null ? 'pointer' : 'grab' });
      accendi(t, () => { clearInterval(lampT); if (strato) strato.width = strato.height = 0; }); pannello(); if (E.modo === 'curve') inquadra(E.id, true); rid(); } };
  }

  // ---------- rotta ----------
  async function pagina(r) {
    if (!r.length) { if (att) salvaPiano.subito(); return paginaElenco(); } const p = await apri(r[0]); if (!p) return paginaElenco('Quel volto non c\'è più su questo dispositivo.');
    if (r[1] === 'ritaglia') { const f = p.fogli.find(x => x.id === r[2] && !x.assente); if (f) return paginaRitaglia(p, f); } if (r[1] === 'vista') { const v = p.viste.find(x => x.id === r[2]); if (v) return paginaVista(p, v); } return paginaVolto(p);
  }
  Lab.VoltoViste = { pagina, conta: async () => (await tutti()).length, tutti, creaZip, apriFile, nuovoDaFile, stato: () => ({ att, ed, viva }) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
