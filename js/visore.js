// Rokolam's Lab: visore interno per immagini e mappe.
// Niente vicoli ciechi: si apre sopra la pagina, ha sempre un tasto Chiudi dentro l'area sicura, si chiude con Indietro
// (del telefono o del browser) senza cambiare pagina, si ingrandisce col pizzico e torna intero col doppio tocco.
(function (root) {
  'use strict';
  const Lab = root.Lab, { h, icona } = Lab;
  let att = null;
  const K_MAX = 8;

  // o = { titolo, sotto, elemento (img o canvas), nomeFile, info: [[voce, valore]], azioni: [{ eti, icona, fai }] }
  function apri(o) {
    if (att) chiudi(true);
    const el = o.elemento; el.classList.add('visore-ogg'); el.setAttribute('draggable', 'false');
    const st = { k: 1, x: 0, y: 0 }, punti = new Map();
    const palco = h('div.visore-palco', { 'aria-label': 'Tocca due volte per ingrandire, pizzica per lo zoom' }, el);
    const zoomEti = h('button.visore-zoom', { 'aria-label': 'Torna alla vista intera', onclick: () => porta(1, 0, 0, true) }, '100%');
    const limita = () => { const r = palco.getBoundingClientRect(), w = el.offsetWidth * st.k, a = el.offsetHeight * st.k, mx = Math.max(0, (w - r.width) / 2) + (st.k > 1 ? 40 : 0), my = Math.max(0, (a - r.height) / 2) + (st.k > 1 ? 40 : 0);
      st.x = Math.max(-mx, Math.min(mx, st.x)); st.y = Math.max(-my, Math.min(my, st.y)); };
    // l'oggetto entra intero nel palco, qualunque sia la sua misura vera
    const adatta = () => { const r = palco.getBoundingClientRect(), lw = el.tagName === 'CANVAS' ? el.width : el.naturalWidth, la = el.tagName === 'CANVAS' ? el.height : el.naturalHeight; if (!lw || !la || !r.width) return; const k = Math.min((r.width - 8) / lw, (r.height - 8) / la); el.style.width = Math.max(1, Math.floor(lw * k)) + 'px'; el.style.height = Math.max(1, Math.floor(la * k)) + 'px'; };
    const applica = () => { limita(); el.style.transform = 'translate3d(' + st.x.toFixed(1) + 'px,' + st.y.toFixed(1) + 'px,0) scale(' + st.k.toFixed(3) + ')'; zoomEti.textContent = Math.round(st.k * 100) + '%'; zoomEti.classList.toggle('su', st.k > 1.02); };
    const porta = (k, x, y, morbido) => { st.k = Math.max(1, Math.min(K_MAX, k)); st.x = x; st.y = y; if (st.k === 1) { st.x = 0; st.y = 0; } el.classList.toggle('anim', !!morbido); applica(); if (morbido) setTimeout(() => el.classList.remove('anim'), 260); };
    // ingrandisce tenendo fermo il punto dello schermo (px, py)
    const zoomSu = (k, px, py, morbido) => { const r = palco.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, k1 = Math.max(1, Math.min(K_MAX, k)), qx = (px - cx - st.x) / st.k, qy = (py - cy - st.y) / st.k; porta(k1, px - cx - k1 * qx, py - cy - k1 * qy, morbido); };

    let gesto = null, ultimoTocco = { t: 0, x: 0, y: 0 }, mosso = false;
    const centroDue = () => { const [a, b] = [...punti.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
    palco.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button !== 0) return; try { palco.setPointerCapture(e.pointerId); } catch { /* niente */ } punti.set(e.pointerId, { x: e.clientX, y: e.clientY }); el.classList.remove('anim');
      if (punti.size === 1) { gesto = { tipo: 'sposta', x0: e.clientX, y0: e.clientY, sx: st.x, sy: st.y }; mosso = false; }
      else if (punti.size === 2) { const c = centroDue(), r = palco.getBoundingClientRect(); gesto = { tipo: 'pizzico', d0: c.d, k0: st.k, qx: (c.x - r.left - r.width / 2 - st.x) / st.k, qy: (c.y - r.top - r.height / 2 - st.y) / st.k }; mosso = true; } });
    palco.addEventListener('pointermove', e => { if (!punti.has(e.pointerId) || !gesto) return; punti.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (gesto.tipo === 'pizzico' && punti.size >= 2) { const c = centroDue(), r = palco.getBoundingClientRect(), k = Math.max(1, Math.min(K_MAX, gesto.k0 * c.d / gesto.d0)); st.k = k; st.x = c.x - r.left - r.width / 2 - k * gesto.qx; st.y = c.y - r.top - r.height / 2 - k * gesto.qy; applica(); }
      else if (gesto.tipo === 'sposta') { const dx = e.clientX - gesto.x0, dy = e.clientY - gesto.y0; if (Math.hypot(dx, dy) > 6) mosso = true; if (st.k > 1) { st.x = gesto.sx + dx; st.y = gesto.sy + dy; applica(); } } });
    const su = e => { if (!punti.has(e.pointerId)) return; punti.delete(e.pointerId);
      if (punti.size === 1) { const p = [...punti.values()][0]; gesto = { tipo: 'sposta', x0: p.x, y0: p.y, sx: st.x, sy: st.y }; return; }
      if (punti.size) return; gesto = null; if (st.k < 1.02) porta(1, 0, 0, true);
      if (e.type === 'pointerup' && !mosso) { const ora = Date.now(); if (ora - ultimoTocco.t < 320 && Math.hypot(e.clientX - ultimoTocco.x, e.clientY - ultimoTocco.y) < 34) { ultimoTocco.t = 0; if (st.k > 1.05) porta(1, 0, 0, true); else zoomSu(2.6, e.clientX, e.clientY, true); } else ultimoTocco = { t: ora, x: e.clientX, y: e.clientY }; } };
    palco.addEventListener('pointerup', su); palco.addEventListener('pointercancel', su);
    palco.addEventListener('wheel', e => { e.preventDefault(); zoomSu(st.k * (e.deltaY < 0 ? 1.18 : 1 / 1.18), e.clientX, e.clientY, false); }, { passive: false });
    palco.addEventListener('contextmenu', e => e.preventDefault());

    const blob = () => new Promise((ok, ko) => { try { if (el.tagName === 'CANVAS') el.toBlob(b => b ? ok(b) : ko(new Error('immagine non disponibile')), 'image/png'); else fetch(el.currentSrc || el.src).then(r => r.blob()).then(ok, ko); } catch (e) { ko(e); } });
    const nome = () => { const n = o.nomeFile || 'immagine'; return /\.[a-z0-9]{3,4}$/i.test(n) ? n : n + '.png'; };
    const salva = async () => { try { const b = await blob(), u = URL.createObjectURL(b), a = h('a', { href: u, download: nome().replace(/\.png$/i, b.type === 'image/jpeg' ? '.jpg' : '.png'), style: 'display:none' }); document.body.append(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(u); }, 800); Lab.avviso('Immagine salvata'); } catch { Lab.avviso('Non riesco a salvare questa immagine', 'errore'); } };
    const condividi = async () => { try { const b = await blob(), f = new File([b], nome(), { type: b.type || 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: o.titolo || '' }); else Lab.avviso('Condivisione non disponibile su questo dispositivo: usa Salva'); }
      catch (e) { if (!e || e.name !== 'AbortError') Lab.avviso('Condivisione non riuscita: usa Salva', 'errore'); } };
    const info = () => Lab.foglio(chiudiF => [h('div.pannello-testa', h('b', o.titolo || 'Immagine'), o.sotto ? h('small', o.sotto) : null),
      h('dl.visore-info', (o.info || []).filter(r => r && r[1] != null && r[1] !== '').flatMap(([k, v]) => [h('dt', k), h('dd', String(v))])),
      h('button.btn.largo', { onclick: () => chiudiF(null) }, 'Chiudi')]);

    const tChiudi = h('button.visore-chiudi', { 'aria-label': 'Chiudi e torna alla pagina', onclick: () => chiudi() }, icona('indietro'), h('span', 'Chiudi'));
    const azioni = [{ eti: 'Salva', icona: 'esporta', fai: salva }, { eti: 'Condividi', icona: 'collega', fai: condividi }, (o.info || []).length ? { eti: 'Info', icona: 'documento', fai: info } : null].concat(o.azioni || []).filter(Boolean);
    const velo = h('div.visore', { role: 'dialog', 'aria-modal': 'true', 'aria-label': o.titolo || 'Immagine' },
      h('div.visore-testa', tChiudi, h('div.visore-tit', h('b', o.titolo || ''), o.sotto ? h('small', o.sotto) : null), zoomEti),
      palco,
      h('div.visore-piede', azioni.map(a => h('button', { onclick: a.fai }, icona(a.icona || 'freccia'), h('span', a.eti)))));
    const tasti = e => { if (e.key === 'Escape' && !document.querySelector('.velo')) { e.preventDefault(); chiudi(); } else if (e.key === '+' || e.key === '=') { const r = palco.getBoundingClientRect(); zoomSu(st.k * 1.4, r.left + r.width / 2, r.top + r.height / 2, true); } else if (e.key === '-') { const r = palco.getBoundingClientRect(); zoomSu(st.k / 1.4, r.left + r.width / 2, r.top + r.height / 2, true); } else if (e.key === '0') porta(1, 0, 0, true); };
    const suIndietro = () => { if (att && att.velo === velo) chiudi(true); };
    const suRotta = () => { if (att && att.velo === velo) chiudi(true); };
    const suMisura = () => { adatta(); applica(); }; if (el.tagName === 'IMG' && !el.complete) el.addEventListener('load', suMisura, { once: true });
    att = { velo, tasti, suIndietro, suRotta, suMisura, prima: document.activeElement, storia: false, suChiuso: o.suChiuso };
    // Una voce in piu' nella cronologia: cosi' il gesto Indietro chiude il visore e lascia la pagina dov'era.
    try { history.pushState({ labVisore: 1 }, ''); att.storia = true; } catch { /* resta il tasto Chiudi */ }
    addEventListener('popstate', suIndietro); addEventListener('hashchange', suRotta); addEventListener('keydown', tasti, true); addEventListener('resize', suMisura);
    document.documentElement.classList.add('visore-aperto'); document.body.append(velo);
    adatta(); requestAnimationFrame(() => { velo.classList.add('aperto'); adatta(); applica(); }); setTimeout(() => { try { tChiudi.focus({ preventScroll: true }); } catch { /* niente */ } }, 60);
    return { chiudi: () => chiudi(), stato: () => Object.assign({}, st), zoomSu, porta };
  }

  // giaTornato = true quando a chiudere e' stato il tasto Indietro: la voce di cronologia e' gia' stata consumata.
  function chiudi(giaTornato) {
    const v = att; if (!v) return; att = null;
    removeEventListener('popstate', v.suIndietro); removeEventListener('hashchange', v.suRotta); removeEventListener('keydown', v.tasti, true); removeEventListener('resize', v.suMisura);
    document.documentElement.classList.remove('visore-aperto'); v.velo.classList.remove('aperto'); setTimeout(() => v.velo.remove(), 200);
    if (v.storia && !giaTornato && history.state && history.state.labVisore) try { history.back(); } catch { /* niente */ }
    if (v.prima && v.prima.isConnected) try { v.prima.focus({ preventScroll: true }); } catch { /* niente */ }
    if (v.suChiuso) v.suChiuso();
  }

  Lab.visore = apri; Lab.chiudiVisore = () => chiudi(); Lab.visoreAperto = () => !!att;
})(typeof globalThis !== 'undefined' ? globalThis : this);
