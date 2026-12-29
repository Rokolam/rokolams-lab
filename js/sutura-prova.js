// Rokolam's Lab: «Prova», un omino che cammina nel livello con le velocita' vere del gioco.
// La prima parte (Lab.SuturaProva.crea, passo, pilota) e' pura e gira anche in Node: la usano le prove. La seconda disegna.
(function (root) {
  'use strict';
  const Lab = root.Lab, U = Lab.Sutura;
  // Metri al secondo e tempi letti nel gioco.
  const V = { passo: 2, corsa: 4.6, basso: 1.15, scala: 1.75, porta: 0.55, assi: 0.6, fondo: 2.5, usa: 0.5, caduta: 0.8 }, FIATO = { corsa: 15, fermo: 13, passo: 8.5, affanno: 2.2 };
  const MURO = 0.32, L = U.LARGA, C = U.CENTRO, vicino = (a, b, d) => Math.abs(a - b) < d, limite = l => 42 + 8 * l.stanze.length;

  // Stato della prova. Si lavora su una copia del livello: porte aperte, assi rotte e cose prese cambiano lei, mai il livello vero.
  function crea(livello) {
    const l = U.copia(livello), G = { l, R: U.rete(l), k: U.kDi(l.inizio), x: 1.75, verso: 1, y: 0, fare: null, basso: false, corre: false, muove: false, fiato: 100, affanno: 0, t: 0, fusibile: false, corrente: !l.porta_chiusa, pezzo: false, andata: null, ritorno: 0, limite: limite(l), finito: false, viste: new Set(), scattati: new Set(), buchi: new Set(), prese: 0, ultima: 0, calma: 0, cadute: 0, giri: 0, detto: '', dettoA: 0, rev: 0 };
    entra(G); G.ultima = 0; return G;
  }
  const stanza = G => G.R.st.get(G.k), dire = (G, t) => { G.detto = t; G.dettoA = G.t; }, sveglia = G => { G.calma = Math.max(G.calma, G.t - G.ultima); G.ultima = G.t; };
  const cambia = G => { G.R = U.rete(G.l); G.rev++; };
  function scatta(G, quando) {
    const s = stanza(G); for (const [i, e] of (s.eventi || []).entries()) { const id = G.k + '|' + i; if (e.quando !== quando || G.scattati.has(id)) continue; if (e.tipo === 'pavimento') { if (vicino(G.x, C, 1.25)) { G.scattati.add(id); G.buchi.add(G.k); s.buco = true; dire(G, 'Il pavimento cede'); sveglia(G); cambia(G); } continue; } G.scattati.add(id); dire(G, U.EVENTI[e.tipo] || e.tipo); sveglia(G); }
  }
  function entra(G) { const s = stanza(G), nuova = !G.viste.has(G.k); G.viste.add(G.k); G.giri++; if (nuova && (s.nemici || []).length) { dire(G, s.nemici.map(n => U.NEMICI[n.tipo] || n.tipo).join(', ')); sveglia(G); } }
  // Che cosa succede premendo «usa» qui: [testo, azione] oppure null.
  function qui(G) {
    if (G.fare) return null; const s = stanza(G), [c, p, z] = U.daK(G.k), lato = G.x > L - 0.9 ? 1 : G.x < 0.9 ? -1 : 0;
    const cosa = (s.oggetti || []).filter(o => o.tipo !== 'arredo' && vicino(o.x, G.x, 0.75)).sort((a, b) => Math.abs(a.x - G.x) - Math.abs(b.x - G.x)); for (const o of cosa) { if (o.tipo === 'fusibile' && !G.fusibile) return ['Prendi il fusibile', o]; if (o.tipo === 'quadro' && !G.corrente) return [G.fusibile ? 'Metti il fusibile nel quadro' : 'Il quadro: serve il fusibile', o]; if (o.tipo === 'pezzo' && !G.pezzo) return ['Prendi il pezzo', o]; if (['raccolta', 'cassa', 'frammento', 'superstite'].includes(o.tipo)) return [U.OGGETTI[o.tipo].replace(/ \(.*/, ''), o]; }
    if (lato) { const a = lato > 0 ? G.k : U.K(c - 1, p, z), t = G.R.varchi.get(a); if (t === 'porta') return ['Apri la porta', { varco: a, tempo: V.porta }]; if (t === 'assi') return ['Rompi le assi', { varco: a, tempo: V.assi }]; if (t === 'chiusa') return ['Porta elettrica: manca la corrente', null]; }
    return null;
  }
  function usa(G) {
    const q = qui(G); if (!q || !q[1]) { if (q) dire(G, q[0]); return; } const o = q[1]; if (o.varco) { G.fare = { tipo: 'apre', t: 0, fino: o.tempo, varco: o.varco }; return; } if (o.tipo === 'quadro' && !G.fusibile) return dire(G, q[0]); G.fare = { tipo: 'usa', t: 0, fino: V.usa, cosa: o };
  }
  function fatto(G, f) {
    const s = stanza(G), via = o => { s.oggetti = s.oggetti.filter(q => q !== o); };
    if (f.tipo === 'apre') { const [c, p, z] = U.daK(f.varco); for (const v of G.l.varchi) if (v.c === c && v.p === p && (v.s || 0) === z) v.tipo = 'aperto'; return cambia(G); }
    if (f.tipo === 'fondo') { G.k = f.a; G.x = C; return entra(G); }
    const o = f.cosa; if (o.tipo === 'fusibile') { G.fusibile = true; via(o); dire(G, 'Fusibile preso'); } else if (o.tipo === 'quadro') { G.corrente = true; for (const v of G.l.varchi) if (v.tipo === 'chiusa') v.tipo = 'aperto'; dire(G, 'Torna la corrente: la porta elettrica si apre'); scatta(G, 'corrente'); } else if (o.tipo === 'pezzo') { G.pezzo = true; via(o); G.andata = G.t; dire(G, 'Pezzo preso: adesso si torna indietro'); sveglia(G); scatta(G, 'pezzo'); } else { via(o); G.prese++; dire(G, U.OGGETTI[o.tipo].replace(/ \(.*/, '')); } cambia(G);
  }
  // Un passo di tempo. tasti: { dir: -1 0 1, corri, basso, su, giu, usa }
  function passo(G, dt, tasti) {
    if (G.finito) return G; G.t += dt; if (G.pezzo) G.ritorno += dt; const q = tasti || {}, dir = Math.sign(q.dir || 0); G.basso = !!q.basso; G.muove = false; const correva = G.corre; G.corre = false;
    if (G.affanno > 0) G.affanno = Math.max(0, G.affanno - dt); const riposa = v => { G.fiato = Math.min(100, G.fiato + v * dt); };
    if (G.fare && G.fare.tipo === 'scala') {   // y: metri saliti dal piano di sotto
      const f = G.fare; f.verso = q.su ? 1 : q.giu ? -1 : dir ? 0 : f.verso; f.y += f.verso * V.scala * dt; G.muove = !!f.verso; riposa(FIATO.passo); if (f.y >= U.ALTA || f.y <= 0) { const k = f.y > 0 ? f.su : f.giu, nuova = k !== G.k; G.k = k; G.y = 0; G.fare = null; if (nuova) entra(G); } else G.y = f.su === G.k ? f.y - U.ALTA : f.y; return G;
    }
    if (G.fare) { const f = G.fare; f.t += dt; riposa(FIATO.fermo); if (f.tipo === 'cade') G.y = -U.ALTA * Math.min(1, f.t / f.fino) ** 2; if (f.t >= f.fino) { G.fare = null; if (f.tipo === 'cade') { G.k = f.a; G.y = 0; G.cadute++; entra(G); } else fatto(G, f); } return G; }
    const [c, p, z] = U.daK(G.k); if (q.su || q.giu) {
      const su = U.K(c, p + 1, z), giu = U.K(c, p - 1, z), sale = q.su && G.R.scale.has(G.k) && G.R.st.has(su), scende = q.giu && G.R.scale.has(giu) && G.R.st.has(giu); if ((sale || scende) && vicino(G.x, C, 0.62)) { G.x = C; G.fare = sale ? { tipo: 'scala', y: 0.001, su, giu: G.k, verso: 1 } : { tipo: 'scala', y: U.ALTA - 0.001, su: G.k, giu, verso: -1 }; return G; }
      const f = G.R.passaggi.get(G.k); if (f && G.R.st.has(f) && vicino(G.x, C, 0.75)) { G.fare = { tipo: 'fondo', t: 0, fino: V.fondo, a: f }; return G; }
    }
    if (q.usa) { usa(G); if (G.fare) return G; }
    if (dir) {
      const corre = !!q.corri && !G.basso && G.affanno <= 0 && G.fiato > (correva ? 0 : 4); if (corre) { G.fiato -= FIATO.corsa * dt; if (G.fiato <= 1) { G.fiato = 1; G.affanno = FIATO.affanno; } } else riposa(FIATO.passo);
      G.corre = corre; G.muove = true; G.verso = dir; G.x += dir * (G.basso ? V.basso : corre ? V.corsa : V.passo) * dt; const a = dir > 0 ? G.k : U.K(c - 1, p, z), t = G.R.varchi.get(a), libero = t === 'aperto' || (t === 'basso' && G.basso), n = U.K(c + dir, p, z);
      if (!libero) { const max = L - MURO; if (dir > 0 && G.x > max) { G.x = max; G.muove = false; } if (dir < 0 && G.x < MURO) { G.x = MURO; G.muove = false; } if (!G.muove && t === 'basso') dire(G, 'Varco basso: abbassati'); } else if (G.x > L || G.x < 0) { G.x -= dir * L; G.k = n; entra(G); }
    } else riposa(FIATO.fermo);
    scatta(G, 'passa'); if (G.pezzo) scatta(G, 'ritorno'); if (G.buchi.has(G.k) && vicino(G.x, C, 0.6)) { const giu = U.K(...U.daK(G.k).map((v, i) => i === 1 ? v - 1 : v)); if (G.R.st.has(giu)) G.fare = { tipo: 'cade', t: 0, fino: V.caduta, a: giu }; }
    const ini = U.kDi(G.l.inizio), fine = U.kDi(G.l.fine); if (G.l.approdo ? G.k === fine : G.pezzo && G.k === ini) { G.finito = true; sveglia(G); if (G.l.approdo) G.andata = G.t; } return G;
  }

  // Dove si va adesso: [stanza, x, che cosa]
  function meta(G) {
    const l = G.l, trova = t => { for (const [k, s] of G.R.st) for (const o of s.oggetti || []) if (o.tipo === t) return [k, o.x, t]; return null; }, a = U.percorso(G.R, G.k, U.kDi(l.fine), { chiavi: G.corrente }).length;
    if (G.pezzo) return [U.kDi(l.inizio), C, 'inizio']; if (!G.corrente && !a) return (G.fusibile ? trova('quadro') : trova('fusibile')) || null; return l.approdo ? [U.kDi(l.fine), C, 'fine'] : trova('pezzo');
  }
  // Il pilota: i tasti che premerebbe chi conosce la strada. Serve al tasto «Fai da solo» e alle prove.
  function pilota(G, corri) {
    const m = meta(G); if (!m || G.finito) return {}; if (G.fare) return G.fare.tipo === 'scala' ? { su: G.fare.verso > 0, giu: G.fare.verso < 0 } : {}; const va = (x, poi, d) => vicino(G.x, x, d || 0.12) ? poi : { dir: x > G.x ? 1 : -1, corri }; if (G.k === m[0]) return m[2] === 'inizio' || m[2] === 'fine' ? {} : va(m[1], { usa: true }, 0.3);
    const o = { chiavi: G.corrente, murati: new Set([...G.buchi].flatMap(k => { const [c, p, z] = U.daK(k); return [k, U.K(c - 1, p, z)]; })) }; let v = U.percorso(G.R, G.k, m[0], o); if (!v.length) v = U.percorso(G.R, G.k, m[0], { chiavi: G.corrente }); if (v.length < 2) return {}; const n = v[1], [c, p, z] = U.daK(G.k), [c2, p2, z2] = U.daK(n);
    if (z2 !== z || G.R.passaggi.get(G.k) === n) return va(C, { su: true }, 0.3); if (p2 !== p) return va(C, p2 > p ? { su: true } : { giu: true }, 0.3); const dir = c2 - c, t = G.R.varchi.get(dir > 0 ? G.k : n), bordo = dir > 0 ? L - G.x : G.x; if ((t === 'porta' || t === 'assi') && bordo < 0.85) return { usa: true }; return { dir, corri, basso: t === 'basso' && bordo < 1.2 };
  }
  // Tutto il giro in un colpo solo. Torna lo stato finale (finito = false se il pilota si e' incastrato).
  function gira(livello, corri, massimo) { const G = crea(livello), max = massimo || 1200; while (!G.finito && G.t < max) passo(G, 1 / 30, pilota(G, corri)); return G; }

  // ---------- schermo ----------
  const tempo = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  let aperta = null;
  function chiudi() { if (!aperta) return; const a = aperta; aperta = null; cancelAnimationFrame(a.giro); removeEventListener('keydown', a.giu, true); removeEventListener('keyup', a.su, true); removeEventListener('hashchange', chiudi); removeEventListener('blur', a.lascia); a.el.remove(); document.documentElement.classList.remove('su-provando'); if (a.prima && a.prima.isConnected) a.prima.focus({ preventScroll: true }); }
  const OMINO = '<svg viewBox="-1 -2.1 2 2.2" aria-hidden="true"><g class="su-corpo"><circle cx=".05" cy="-1.5" r=".2"/><path d="M-.2 -1.26h.42l.06 .66h-.52z"/><path class="g1" d="M-.12 -.62L-.14 0"/><path class="g2" d="M.12 -.62L.14 0"/></g></svg>';
  function apri(x) {
    chiudi(); const { h, icona } = Lab, premuti = new Set(), una = new Set(); let G = crea(x.livello), auto = false, quale = '', disegno = null, px = 60, camX = null, camY = null, prima = 0, passi = 0;
    const scena = h('div.sp-scena'), omino = h('div.sp-omino', { html: OMINO }), vista = h('div.sp-vista', scena, omino), dove = h('b'), scopo = h('small'), crono = h('b.sp-tempo'), sotto = h('small'), fiato = h('i'), detto = h('div.sp-detto', { role: 'status' }), suggerimento = h('div.sp-qui'), esito = h('div.sp-esito', { hidden: true });
    const tasto = (id, testo, aria) => { const giu = e => { e.preventDefault(); premi(id); }, su = () => premuti.delete(id); return h('button.sp-tasto', { type: 'button', 'aria-label': aria, dataset: { tasto: id }, onpointerdown: giu, onpointerup: su, onpointercancel: su, onpointerleave: su }, testo); };
    const daSolo = h('button.chip', { type: 'button', 'aria-pressed': 'false', 'data-dasolo': '', onclick: () => { auto = !auto; daSolo.setAttribute('aria-pressed', String(auto)); daSolo.blur(); } }, 'Fai da solo'), ricomincia = () => { G = crea(x.livello); quale = ''; camX = null; esito.hidden = true; premuti.clear(); };
    const el = h('div.su-prova', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Prova del livello' }, h('div.sp-testa', h('div.sp-dove', dove, scopo), h('div.sp-crono', crono, sotto, h('span.sp-fiato', { 'aria-hidden': 'true' }, fiato)), h('div.sp-comandi', daSolo, h('button.chip', { type: 'button', 'data-ricomincia': '', onclick: e => { ricomincia(); e.currentTarget.blur(); } }, 'Ricomincia'), h('button.su-quadro', { type: 'button', 'aria-label': 'Chiudi la prova', 'data-chiudi-prova': '', onclick: chiudi }, icona('chiudi')))), vista, detto, suggerimento, esito,
      h('div.sp-dita', h('div', tasto('sinistra', '◀', 'Sinistra'), tasto('destra', '▶', 'Destra')), h('div', tasto('basso', 'Giù', 'Abbassati'), tasto('corri', 'Corri', 'Corri')), h('div', tasto('giu', '▼', 'Scendi'), tasto('su', '▲', 'Sali o entra'), tasto('usa', 'Usa', 'Usa'))), h('p.sp-aiuto', 'A D o frecce: cammina. Maiusc: corri. C: abbassati. W S: scale e porte di fondo. E: usa. F: fai da solo. R: ricomincia. Esc: chiudi.'));
    const TASTI = { ArrowLeft: 'sinistra', KeyA: 'sinistra', ArrowRight: 'destra', KeyD: 'destra', ArrowUp: 'su', KeyW: 'su', ArrowDown: 'giu', KeyS: 'giu', ShiftLeft: 'corri', ShiftRight: 'corri', KeyC: 'basso', ControlLeft: 'basso', KeyE: 'usa', Enter: 'usa', Space: 'usa' }, premi = id => { if (auto) daSolo.click(); if (id === 'usa') una.add(id); else premuti.add(id); };
    const dita = el.querySelector('.sp-dita'); const giu = e => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); return chiudi(); } if (e.target.closest && e.target.closest('.su-prova button') && ['Enter', 'Space'].includes(e.code)) return; if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) return ricomincia(); if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey) return daSolo.click(); const t = TASTI[e.code]; if (!t || (e.ctrlKey && t !== 'basso') || e.metaKey) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) premi(t); }, su = e => { const t = TASTI[e.code]; if (t) premuti.delete(t); }, lascia = () => premuti.clear();
    const fine = () => { const r = (n, v, no) => h('div' + (no ? '.no' : ''), h('dt', n), h('dd', v)), giro = G.l.approdo; esito.replaceChildren(h('h2', giro ? 'Attraversato' : 'Uscito vivo'), h('dl', r(giro ? 'Tempo' : 'Andata', tempo(G.andata)), giro ? null : r('Ritorno', tempo(G.ritorno) + ' su ' + tempo(G.limite), G.ritorno > G.limite), giro ? null : r('Attesa più lunga senza che succeda niente', Math.round(G.calma) + ' secondi'), r('Stanze viste', G.viste.size + ' su ' + G.l.stanze.length), G.cadute ? r('Cadute di un piano', String(G.cadute)) : null), h('div.pannello-azioni', h('button.btn', { type: 'button', onclick: chiudi }, 'Torna alla mappa'), h('button.btn.pri', { type: 'button', onclick: ricomincia }, 'Ricomincia'))); esito.hidden = false; esito.querySelector('.btn.pri').focus({ preventScroll: true }); };
    function disegna(dt) {
      const [c, p, z] = U.daK(G.k), W = vista.clientWidth, H = vista.clientHeight, px2 = Math.max(34, Math.min(96, H / 8, W / 7)), id = z + '|' + G.rev + '|' + Math.round(px2) + '|' + G.giri; if (id !== quale) { const stessa = quale.split('|')[0] === String(z); quale = id; px = px2; disegno = Lab.SuturaViste.striscia(G.l, z, { fasce: { fondo: true, corsia: true, primo: false }, sel: '', rosse: new Set(), gialle: new Set(), modifica: false, px }); scena.innerHTML = disegno.testo; if (!stessa) camX = null; }
      const X = (disegno.x(c) - disegno.vx + G.x) * px, Y = (disegno.y(p) - disegno.vy + U.ALTA - G.y) * px, tx = X - W / 2, H2 = H - (dita.offsetParent && getComputedStyle(dita).position === 'absolute' ? 74 : 0), ty = Math.min(Y - H2 * 0.62, disegno.h * px - H2 * 0.92), f = camX == null ? 1 : 1 - Math.exp(-7 * dt); if (camX == null) { camX = tx; camY = ty; } camX += (tx - camX) * f; camY += (ty - camY) * f; const fondo = G.fare && G.fare.tipo === 'fondo' ? Math.abs(1 - 2 * G.fare.t / G.fare.fino) : 1;
      scena.style.transform = `translate(${(-camX).toFixed(1)}px, ${(-camY).toFixed(1)}px)`; omino.style.width = 2 * px + 'px'; omino.style.height = 2.2 * px + 'px'; if (G.muove) passi += dt * (G.corre ? 13 : G.basso ? 5 : 8); omino.style.transform = `translate(${(X - camX - px).toFixed(1)}px, ${(Y - camY - 2.24 * px).toFixed(1)}px) scale(${G.verso * (0.55 + 0.45 * fondo)}, ${(G.basso ? 0.68 : 1) * (0.55 + 0.45 * fondo)})`; vista.style.opacity = String(0.15 + 0.85 * fondo); const o = G.muove ? Math.sin(passi) * 24 : 0; omino.querySelector('.g1').setAttribute('transform', `rotate(${o.toFixed(1)} -.12 -.62)`); omino.querySelector('.g2').setAttribute('transform', `rotate(${(-o).toFixed(1)} .12 -.62)`);
      const s = stanza(G), ruolo = s.ruolo && U.nomeRuolo(G.l.tema, s.ruolo), m = meta(G), testo = (n, v) => { if (n.textContent !== v) n.textContent = v; }; testo(dove, ruolo || maiu(U.nomeStanza(G.k))); testo(scopo, !m ? 'Non si arriva alla fine: correggi le stanze in rosso' : { fusibile: 'Cerca il fusibile', quadro: 'Porta il fusibile al quadro', pezzo: 'Raggiungi il pezzo', inizio: 'Torna alla partenza', fine: 'Attraversa il paese' }[m[2]]); testo(crono, tempo(G.pezzo ? G.ritorno : G.t)); testo(sotto, G.pezzo ? 'ritorno, limite ' + tempo(G.limite) : G.l.approdo ? 'passeggiata' : 'andata'); fiato.style.width = G.fiato + '%'; fiato.classList.toggle('no', G.affanno > 0); testo(detto, G.t - G.dettoA < 2.6 ? G.detto : ''); const a = qui(G), scala = !G.fare && vicino(G.x, C, 0.62) && (G.R.scale.has(G.k) ? 'W: sali' : G.R.scale.has(U.K(c, p - 1, z)) ? 'S: scendi' : G.R.passaggi.has(G.k) ? 'W: entra' : ''); testo(suggerimento, a ? (a[1] ? 'E: ' : '') + a[0] : scala || '');
    }
    const maiu = t => t[0].toUpperCase() + t.slice(1), giro = ora => { if (!aperta) return; const dt = Math.min(0.05, prima ? (ora - prima) / 1000 : 0); prima = ora; if (!G.finito && dt) { const T = premuti, t = auto ? pilota(G, T.has('corri')) : { dir: (T.has('destra') ? 1 : 0) - (T.has('sinistra') ? 1 : 0), corri: T.has('corri'), basso: T.has('basso'), su: T.has('su'), giu: T.has('giu'), usa: una.has('usa') }; una.clear(); passo(G, dt, t); if (G.finito) fine(); } disegna(dt); aperta.giro = requestAnimationFrame(giro); };
    aperta = { el, giu, su, lascia, giro: 0, prima: document.activeElement, stato: () => G }; document.body.append(el); document.documentElement.classList.add('su-provando'); addEventListener('keydown', giu, true); addEventListener('keyup', su, true); addEventListener('hashchange', chiudi); addEventListener('blur', lascia); el.tabIndex = -1; el.focus({ preventScroll: true }); aperta.giro = requestAnimationFrame(giro);
  }
  Lab.SuturaProva = { V, crea, passo, pilota, gira, qui, meta, limite, apri, chiudi, aperta: () => aperta && aperta.stato() };
})(typeof globalThis !== 'undefined' ? globalThis : this);
