// Rokolam's Lab: strumenti comuni (DOM, archivio locale, immagini, file).
(function (root) {
  'use strict';
  const Lab = root.Lab = root.Lab || {};
  Lab.VERSIONE = '1.17.0';
  // Che cosa cambia in questa versione, in parole semplici: si legge in Impostazioni. Quando cambia un motore (scene, dungeon) va scritto qui.
  Lab.NOVITA = [
    'Nuovo: Luoghi. Case, accampamenti, avamposti e rovine, dentro e fuori, in tanti mondi diversi. Tocca una stanza per sapere perché sta lì. I luoghi salvati si riaprono sempre uguali, anche senza rete.',
    'La pagina iniziale è divisa in tre gruppi: mappe, storie, strumenti.',
    'Regista della storia: il controllo si accorge anche di chi, da morto, fa ancora qualcosa in una riga raccontata. E un progetto ripristinato con la storia già scritta non ti chiede più di scrivere la prima scena.',
    'L\'app si aggiorna da sola, sul telefono e sul computer: quando la riapri o ci torni sopra. Se stai scrivendo non ti interrompe: te lo dice e aggiorni tu.',
    'Regista della storia: la Trama. Scene collegate in una mappa dei rami, scelte con conseguenze, finali, missioni, eventi e oggetti. Funziona anche dal telefono e senza rete.',
    'Regista della storia: se un personaggio muore, quello che dipendeva da lui fallisce, svanisce, cambia o passa a un altro, e l\'app ti chiede di ogni cosa che non hai deciso.',
    'Regista della storia: per chi può morire vedi le due linee, la storia con lui e quella senza, e i punti di non ritorno, dove il finale è ormai deciso. In più, storie secondarie che si incrociano con la principale.',
    'Regista della storia: il controllo percorre tutte le strade e trova quelle chiuse, i finali che non si raggiungono e i morti che parlano. Con «Prova la storia» la vivi come chi gioca.',
    'Regista della storia: gli scontri sono strade della storia. Dici contro chi e che cosa si può perdere; vincere, vincere in tempo, perdere e scappare portano in posti diversi.',
    'Regista della storia: «Porta in Godot» scarica la storia e il lettore che la fa andare avanti nel gioco, con le stesse scelte, morti e conseguenze.',
    'Regista della storia: un secondo tutorial, «Impara la Trama», dalla prima strada al finale. Lo trovi nella Guida e nel «?» della Trama.',
    'Regista della storia: ogni gioco è diviso in categorie (scene, copione, scelte, scontri, personaggi, luoghi, lore), con una ricerca che guarda anche dentro le battute.',
    'Regista della storia: le battute possono sentirsi anche durante uno scontro, al giro che vuoi. Nel copione si leggono sotto lo scontro.',
    'Regista della storia: il Banco di scrittura, sul computer. Leggi le scene in italiano e in inglese, approva, correggi o boccia ogni battuta, e il Regista impara solo da quello. Una scena della Trama ci va con un tocco, e le battute approvate tornano al loro posto.',
    'Regista della storia: il cervello del progetto. Canone, voci, scene, quest e correzioni collegati fra loro, con la mappa e la storia di ogni voce.',
    'Regista della storia: controlli sui bivi (strade chiuse, variabili dimenticate, testi mancanti) e quanti percorsi genera la storia.',
    'Tolto il collegamento con le AI a pagamento: niente chiavi e niente costi.',
    'Livelli per Sutura: corretta la forma «Anello», che con 5 colonne e 2 piani a volte non riusciva a fare un livello.',
    'Livelli per Sutura: ogni stanza ha un ruolo (sala operatoria, vasche, cucina, sacello) che decide arredi, muro, luce e inquadratura. Il menu «Che stanza è» la riarreda.',
    'Livelli per Sutura: il ritmo della paura. Sotto la mappa una barra per ogni stanza della strada, da respiro a picco, che cambia mentre sposti le cose.',
    'Livelli per Sutura: cinque forme (traversata, discesa, pozzo, anello, due ali) e strisce dietro con due porte, che escono in un altro punto della mappa.',
    'Livelli per Sutura: «Prova» fa camminare un omino nel livello con le velocità del gioco, con cronometro, scale, porte e ritorno. «Fai da solo» percorre la strada per te.',
    'Livelli per Sutura: «Percorso» mostra la strada vera, dal fusibile al quadro al pezzo, con il tempo stimato.',
    'Livelli per Sutura: persone giuste per ogni mondo, due posti per la storia, missioni sulle persone, eventi da mettere dove vuoi, paesi con la piazza al centro.',
    'Livelli per Sutura: sul computer la mappa occupa tutta l\'altezza. Rotella per ingrandire, trascina lo sfondo per spostarti, frecce per cambiare stanza, Ctrl+Z per annullare.'];

  // ---------- DOM ----------
  // h('div.classe#id', {attributi}, figli...)  —  on* = ascoltatori, html = innerHTML fidato (solo icone interne).
  function h(sel, att, ...figli) {
    const m = sel.match(/^([a-z0-9]+)?(.*)$/i), el = document.createElement(m[1] || 'div');
    for (const p of (m[2].match(/[.#][^.#]+/g) || [])) { if (p[0] === '.') el.classList.add(p.slice(1)); else el.id = p.slice(1); }
    if (att && (typeof att !== 'object' || att.nodeType || Array.isArray(att))) { figli.unshift(att); att = null; }
    for (const k in att || {}) { const v = att[k]; if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'html') el.innerHTML = v; else if (k === 'value') el.value = v;
      else if (k === 'checked' || k === 'disabled' || k === 'selected' || k === 'multiple' || k === 'hidden') el[k] = !!v; else if (k === 'dataset') Object.assign(el.dataset, v); else el.setAttribute(k, v === true ? '' : v); }
    const metti = f => { if (f == null || f === false) return; if (Array.isArray(f)) return f.forEach(metti); el.append(f.nodeType ? f : document.createTextNode(String(f))); };
    figli.forEach(metti);
    return el;
  }
  const uid = p => (p || 'x') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const antirimbalzo = (fn, ms) => { let t; const g = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; g.subito = (...a) => { clearTimeout(t); fn(...a); }; return g; };
  const dataBreve = iso => { try { return new Date(iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return ''; } };

  // Icone: tratto sottile, stessa famiglia ovunque.
  const P = {
    indietro: '<path d="M15 5l-7 7 7 7"/>', piu: '<path d="M12 5v14M5 12h14"/>', chiudi: '<path d="M6 6l12 12M18 6L6 18"/>', su: '<path d="M6 15l6-6 6 6"/>', giu: '<path d="M6 9l6 6 6-6"/>',
    scene: '<path d="M5 4v16M5 6h9l-2 3 2 3H5"/><path d="M12 15h7M12 19h5"/>', lore: '<path d="M4 5.5C6.5 4 9.5 4 12 5.5v14C9.5 18 6.5 18 4 19.5z"/><path d="M20 5.5C17.5 4 14.5 4 12 5.5v14c2.5-1.5 5.5-1.5 8 0z"/>',
    mappa: '<path d="M9 4L3 6.5v13.5L9 17.5l6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>', esporta: '<path d="M12 4v11M8 8l4-4 4 4"/><path d="M5 14v5h14v-5"/>',
    ingranaggio: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    lucchetto: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 018 0v3"/>', occhio: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    cestino: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7"/>', foto: '<rect x="3" y="6" width="18" height="13" rx="2"/><circle cx="12" cy="12.5" r="3.2"/><path d="M8.5 6l1.2-2h4.6l1.2 2"/>',
    aiuto: '<circle cx="12" cy="12" r="8.6"/><path d="M9.6 9.7a2.45 2.45 0 114 1.9c-.95.7-1.6 1.2-1.6 2.2"/><path d="M12 16.6v.2"/>',
    stella: '<path d="M12 4l2.3 5 5.2.6-3.9 3.6 1.1 5.3L12 15.9 7.3 18.5l1.1-5.3L4.5 9.6 9.7 9z"/>', rigenera: '<path d="M19 12a7 7 0 11-2.2-5.1"/><path d="M19 4.5v4.2h-4.2"/>',
    spunta: '<path d="M5 12.5l4.5 4.5L19 7"/>', cerca: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', collega: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
    penna: '<path d="M4 20l1-4L16.5 4.5l3 3L8 19z"/><path d="M14.5 6.5l3 3"/>', scintilla: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    stampa: '<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="1.5"/><path d="M7 14h10v6H7z"/>', documento: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
    avviso: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.2v.3"/>', freccia: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    altro: '<circle cx="5.5" cy="12" r="1.25"/><circle cx="12" cy="12" r="1.25"/><circle cx="18.5" cy="12" r="1.25"/>', copia: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/><path d="M15.5 8.5V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7.5a2 2 0 002 2h2.5"/>',
    annulla: '<path d="M8 5L4 9l4 4"/><path d="M4 9h10a5 5 0 010 10H9"/>', ripeti: '<path d="M16 5l4 4-4 4"/><path d="M20 9H10a5 5 0 000 10h5"/>',
    persona: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.6-4 3.4-6 7-6s6.4 2 7 6"/>', trama: '<circle cx="6" cy="12" r="2.2"/><circle cx="18" cy="5.5" r="2.2"/><circle cx="18" cy="18.5" r="2.2"/><path d="M8.2 12c5 0 3.5-6.5 7.6-6.5M8.2 12c5 0 3.5 6.5 7.6 6.5"/>',
    dialogo: '<path d="M4.5 5h15v10.5H11l-4.5 3.8v-3.8h-2z"/><path d="M8.5 9h7M8.5 12h4.5"/>' };
  const icona = (n, cls) => h('span.ico' + (cls ? '.' + cls : ''), { 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${P[n] || ''}</svg>` });

  // ---------- avvisi brevi ----------
  let tT;
  // azione = { eti, fai }: un tasto dentro l'avviso (di solito «Annulla»), che resta piu' a lungo.
  function avviso(testo, tipo, azione) {
    let el = document.getElementById('avviso'); if (!el) { el = h('div#avviso', { role: 'status', 'aria-live': 'polite' }); document.body.append(el); }
    const via = () => { el.className = ''; };
    el.replaceChildren(...[h('span', testo), azione ? h('button', { onclick: () => { clearTimeout(tT); via(); azione.fai(); } }, azione.eti) : null].filter(Boolean));
    el.className = 'visibile' + (tipo ? ' ' + tipo : '') + (azione ? ' con-azione' : ''); clearTimeout(tT); tT = setTimeout(via, azione ? 7000 : tipo === 'errore' ? 5200 : 2600);
  }

  // ---------- foglio dal basso: conferme, menu di azioni, una riga da scrivere ----------
  // Mai confirm() o prompt() del browser: su telefono sono scomodi e non si possono annullare con un tocco fuori.
  let aperto = null;
  function chiudiFoglio(esito) {
    const f = aperto; if (!f) return; aperto = null; f.velo.classList.remove('aperto'); removeEventListener('keydown', f.tasti, true);
    setTimeout(() => f.velo.remove(), 240); if (f.prima && f.prima.isConnected) try { f.prima.focus({ preventScroll: true }); } catch { /* niente */ }
    f.ok(esito);
  }
  function foglio(costruisci) {
    if (aperto) chiudiFoglio(null);
    return new Promise(ok => {
      const pan = h('div.pannello', { role: 'dialog', 'aria-modal': 'true' }), velo = h('div.velo', pan), nato = Date.now();
      const tasti = e => { if (e.key === 'Escape') { e.preventDefault(); chiudiFoglio(null); return; }
        if (e.key !== 'Tab') return; const fz = [...pan.querySelectorAll('button:not([disabled]), input, select, textarea, a[href]')]; if (!fz.length) return;
        const pr = fz[0], ul = fz[fz.length - 1]; if (!pan.contains(document.activeElement)) { e.preventDefault(); pr.focus(); } else if (e.shiftKey && document.activeElement === pr) { e.preventDefault(); ul.focus(); } else if (!e.shiftKey && document.activeElement === ul) { e.preventDefault(); pr.focus(); } };
      aperto = { velo, ok, tasti, prima: document.activeElement };
      pan.append(...[].concat(costruisci(chiudiFoglio)).filter(Boolean));
      const tit = pan.querySelector('h2, .pannello-testa b'); if (tit) { tit.id = 'pannello-tit'; pan.setAttribute('aria-labelledby', 'pannello-tit'); }
      // Il dito che ha appena fatto la pressione prolungata si alza sopra il velo: quel tocco non deve chiudere.
      velo.addEventListener('click', e => { if (e.target === velo && Date.now() - nato > 380) chiudiFoglio(null); });
      addEventListener('keydown', tasti, true); document.body.append(velo); requestAnimationFrame(() => velo.classList.add('aperto'));
      const primo = pan.querySelector('[data-primo]') || pan.querySelector('button'); if (primo) setTimeout(() => { try { primo.focus({ preventScroll: true }); } catch { /* niente */ } }, 60);
    });
  }
  const conferma = ({ titolo, testo, ok = 'Elimina', annulla = 'Annulla', pericolo = true }) => foglio(chiudi => [
    h('h2', titolo), testo ? h('p', testo) : null,
    h('div.pannello-azioni', h('button.btn', { 'data-primo': '', onclick: () => chiudi(false) }, annulla), h('button.btn' + (pericolo ? '.elimina' : '.pri'), { onclick: () => chiudi(true) }, ok))]).then(v => v === true);
  // voci: [{ eti, icona, fai, pericolo, spento }]
  const menu = (titolo, voci, sotto) => foglio(chiudi => [
    h('div.pannello-testa', h('b', titolo), sotto ? h('small', sotto) : null),
    h('div.pannello-voci', { role: 'menu' }, voci.filter(Boolean).map(v => h('button' + (v.pericolo ? '.peri' : ''), { role: 'menuitem', disabled: !!v.spento, onclick: () => { chiudi(null); setTimeout(v.fai, 0); } }, icona(v.icona || 'freccia'), h('span', v.eti)))),
    h('button.btn.largo', { onclick: () => chiudi(null) }, 'Chiudi')]);
  const chiedi = ({ titolo, valore, ph, ok = 'Salva' }) => foglio(chiudi => { const i = h('input', { type: 'text', placeholder: ph || '', autocomplete: 'off', 'aria-label': titolo, 'data-primo': '' }); i.value = valore || ''; i.addEventListener('keydown', e => { if (e.key === 'Enter') chiudi(i.value); });
    return [h('h2', titolo), i, h('div.pannello-azioni', h('button.btn', { onclick: () => chiudi(null) }, 'Annulla'), h('button.btn.pri', { onclick: () => chiudi(i.value) }, ok))]; }).then(v => typeof v === 'string' ? v : null);

  // ---------- pressione prolungata ----------
  // Tocco breve = apre, come sempre. Dito fermo per mezzo secondo = menu, e il tocco di apertura non parte. Vale anche il tasto destro.
  function pressione(el, suLunga, ms = 480) {
    let t = null, x0 = 0, y0 = 0, lunga = false;
    const via = () => { clearTimeout(t); t = null; el.classList.remove('premuto'); };
    el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button !== 0) return; if (e.target.closest('input, textarea, select, [data-no-lunga]')) return;
      lunga = false; x0 = e.clientX; y0 = e.clientY; via(); el.classList.add('premuto');
      t = setTimeout(() => { t = null; lunga = true; el.classList.remove('premuto'); try { if (navigator.vibrate) navigator.vibrate(12); } catch { /* niente */ } suLunga(e); }, ms); });
    el.addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) via(); });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, () => { via(); if (lunga) setTimeout(() => { lunga = false; }, 450); });
    el.addEventListener('click', e => { if (lunga) { lunga = false; e.preventDefault(); e.stopPropagation(); } }, true);
    el.addEventListener('contextmenu', e => { if (e.target.closest('input, textarea, select')) return; e.preventDefault(); if (!lunga) { via(); suLunga(e); } });
    el.addEventListener('dragstart', e => e.preventDefault());
    el.classList.add('lunga');
    return el;
  }

  // ---------- archivio locale (IndexedDB) ----------
  let dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise((ok, ko) => { const r = indexedDB.open('rokolams-lab', 1);
      r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('progetti')) d.createObjectStore('progetti', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('immagini')) d.createObjectStore('immagini', { keyPath: 'id' }).createIndex('progetto', 'progetto'); if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); };
      r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
    return dbP;
  }
  const tx = async (store, modo, fn) => { const d = await db(); return new Promise((ok, ko) => { const t = d.transaction(store, modo), s = t.objectStore(store); let out; const r = fn(s); if (r) r.onsuccess = () => { out = r.result; }; t.oncomplete = () => ok(out); t.onerror = t.onabort = () => ko(t.error); }); };
  const Archivio = {
    progetti: () => tx('progetti', 'readonly', s => s.getAll()),
    progetto: id => tx('progetti', 'readonly', s => s.get(id)),
    salvaProgetto: p => tx('progetti', 'readwrite', s => s.put(p)),
    eliminaProgetto: async id => { const imgs = await Archivio.immaginiDi(id); await tx('immagini', 'readwrite', s => { for (const i of imgs) s.delete(i.id); }); return tx('progetti', 'readwrite', s => s.delete(id)); },
    immagine: id => tx('immagini', 'readonly', s => s.get(id)),
    immaginiDi: pid => tx('immagini', 'readonly', s => s.index('progetto').getAll(pid)),
    salvaImmagine: i => tx('immagini', 'readwrite', s => s.put(i)),
    eliminaImmagine: id => tx('immagini', 'readwrite', s => s.delete(id)),
    leggi: k => tx('kv', 'readonly', s => s.get(k)),
    scrivi: (k, v) => tx('kv', 'readwrite', s => s.put(v, k)),
    togli: k => tx('kv', 'readwrite', s => { s.delete(k); }),
    // Chiede al browser di non cancellare i dati quando lo spazio scarseggia (su iPhone conta molto).
    proteggi: async () => { try { return navigator.storage && navigator.storage.persist ? await navigator.storage.persist() : false; } catch { return false; } },
    spazio: async () => { try { const e = await navigator.storage.estimate(); return { usato: e.usage || 0, totale: e.quota || 0 }; } catch { return null; } }
  };

  // ---------- immagini: ridotte prima di salvarle (foto da iPhone = molti MB) ----------
  function caricaImg(file) { return new Promise((ok, ko) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); ok(im); }; im.onerror = () => { URL.revokeObjectURL(u); ko(new Error('Immagine non leggibile')); }; im.src = u; }); }
  function riduci(im, lato, q) { const k = Math.min(1, lato / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * k)), hh = Math.max(1, Math.round(im.naturalHeight * k));
    const c = document.createElement('canvas'); c.width = w; c.height = hh; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, hh); x.drawImage(im, 0, 0, w, hh); return { url: c.toDataURL('image/jpeg', q), w, h: hh }; }
  async function preparaImmagine(file) { const im = await caricaImg(file), g = riduci(im, 1600, 0.82), m = riduci(im, 360, 0.72);
    return { id: uid('i'), nome: file.name || 'immagine', data: g.url, mini: m.url, w: g.w, h: g.h, nota: '', spunti: [], creata: new Date().toISOString() }; }

  // ---------- file ----------
  function scarica(nome, testo, tipo) { const b = new Blob([testo], { type: tipo || 'application/json' }), u = URL.createObjectURL(b), a = h('a', { href: u, download: nome }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  function scegliFile(accetta, multiplo) { return new Promise(ok => { const i = h('input', { type: 'file', accept: accetta, multiple: multiplo, style: 'position:fixed;left:-9999px' }); i.addEventListener('change', () => { ok([...i.files]); i.remove(); }); document.body.append(i); i.click(); }); }
  function tastoFile(cls, accetta, multiplo, suFile, ...figli) { const i = h('input.file-nascosto', { type: 'file', accept: accetta, multiple: multiplo }); i.addEventListener('change', () => { const f = [...i.files]; i.value = ''; if (f.length) suFile(f); }); return h('label' + cls, i, ...figli); }
  const leggiTesto = f => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ko(r.error); r.readAsText(f); });
  const nomeFile = s => String(s || 'progetto').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 48) || 'progetto';

  Object.assign(Lab, { h, uid, antirimbalzo, dataBreve, icona, avviso, foglio, conferma, menu, chiedi, pressione, chiudiFoglio: () => chiudiFoglio(null), Archivio, preparaImmagine, scarica, scegliFile, tastoFile, leggiTesto, nomeFile });
  // Tocco: la pressione lunga sulla cornice dell'app (barre, pulsanti, icone, collegamenti) non apre il menu del browser. Col mouse il tasto destro resta.
  let ultimoPunt = 'mouse'; addEventListener('pointerdown', e => { ultimoPunt = e.pointerType || 'mouse'; }, true);
  addEventListener('contextmenu', e => { if (ultimoPunt === 'mouse') return; const t = e.target; if (!t || !t.closest || t.closest('input, textarea, select, [contenteditable], .foglio')) return;
    if (t.closest('a, button, .btn, .barra, nav, summary, img, svg, .riga, .chip, .cattura')) e.preventDefault(); });
})(typeof globalThis !== 'undefined' ? globalThis : this);
