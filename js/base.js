// Rokolam's Lab: strumenti comuni (DOM, archivio locale, immagini, file).
(function (root) {
  'use strict';
  const Lab = root.Lab = root.Lab || {};
  Lab.VERSIONE = '1.14.0';
  // Che cosa cambia in questa versione, in parole semplici: si legge in Impostazioni. Quando cambia un motore (scene, dungeon) va scritto qui.
  Lab.NOVITA = [
    'Nuovo: Livelli per Sutura. Da un seme e pochi filtri esce un livello nel formato del gioco: stanze, scale, varchi, porte di fondo, nemici, oggetti, eventi. Ci sono anche i paesi sicuri.',
    'Livelli per Sutura: si correggono a mano. Tieni premuto e trascina oggetti, nemici e persone, aggiungi stanze, cambia i varchi, entra nelle porte di fondo. Se qualcosa non torna, la stanza diventa rossa e c\'è scritto perché.',
    'Livelli per Sutura: il JSON esportato va in data/livelli del gioco. Si può anche importarne uno.',
    'Nuovo: Mappe a salti. Da un seme esce un mondo a scorrimento visto di lato: pozzi, corridoi bassi, saloni, stanze segrete, boss, e corridoi sullo sfondo in cui si entra premendo su.',
    'Mappe a salti: si parte sempre da un paese sicuro, con case, personaggi che parlano e punto di salvataggio. I paesi possono essere fino a tre.',
    'Mappe a salti: ogni mappa viene provata con il salto che scegli tu. Si arriva dappertutto, si torna sempre indietro e nessuna zona si apre prima della sua abilità.',
    'Mappe a salti: il JSON Master si apre in Godot 4.7 con l\'importatore che sta nella cartella «godot» del Lab, sul computer.',
    'Simulatore nuovo, build 2026-12-25e. A parità di seme e impostazioni la storia è la stessa della 24c e della 24d: i mondi già fatti si riaprono identici.',
    'Simulatore: in Esplora, «Zona per Godot» esporta uno ZIP con quote, acque, luoghi, vie e densità di alberi e rocce, da aprire con l\'importatore per Godot 4.7.',
    'Simulatore: carta, rilievo 3D ed esportazioni usano lo stesso terreno. I fiumi scendono sempre e gli affluenti si innestano senza gradini.',
    'Simulatore: i luoghi rispettano quota, pendenza, acqua e distanze, oppure elencano le regole mancate. Ogni popolo ha almeno tre centri: quelli aggiunti sono «centri minori», fuori dalla storia.',
    'Misura Volto, orecchio a punta: dopo i tre punti l\'app chiede di toccare anche la punta dell\'orecchio e il lobo, e gira e allunga tutte le curve dell\'orecchio su quei due punti. Vale anche per i volti già iniziati; si rifà dai tre puntini.',
    'Misura Volto, orecchio: nove curve in più (elice interna, radice dell\'elice, antelice con i due rami, fossetta triangolare, trago, antitrago, attaccatura alla testa). Si sceglie fra orecchio umano e a punta: a punta le curve partono allungate e il bordo arriva fino alla punta.',
    'Misura Volto, occhio: ci sono anche pupilla, bordo umido della palpebra e angolo interno.',
    'Misura Volto: «Rughe» e «Segni». Le rughe si disegnano con un dito, con tipo, larghezza e profondità da 1 a 5; nei, lentiggini e macchie si mettono con un tocco e hanno il loro diametro. Finiscono nel JSON.',
    'Misura Volto: i fogli pesanti si caricano (provati fino a 89 MB) e anche i ritagli enormi escono identici all\'originale. I volti e i file della 1.11.0 si aprono come prima: le curve nuove compaiono da posizionare.',
    'Nuovo: Misura Volto. Ritagli le viste di un volto da un foglio, segni labbra, occhi, naso, viso e orecchie con curve già pronte, dipingi dove sporge e dove rientra, confronti con i render del modello ed esporti uno ZIP con PNG e misure in pixel.',
    'Dalla 1.10.0, Story ha un tutorial: circa quattro minuti sull\'app vera, con una storia già pronta. Scrivi una scena, scegli una strada e vedi la tua scelta tornare nella scena dopo. Si può interrompere e riprendere.',
    'Story: il tasto «?» in alto spiega la pagina in cui sei e riapre il tutorial.',
    'Story: c\'è una Guida, anche dalla schermata iniziale: come funziona in tre mosse, le domande più comuni e il significato di parole come flag, Lore e Lettura.',
    'Story: un progetto nuovo mostra i primi passi, che si spuntano da soli e si possono nascondere.',
    'Story: in «la barca che gli aveva prestato è sparita» la cosa sparita è la barca.',
    'Dalla 1.9.3, Story: prima di tutto si riconosce chi è morto, in molti modi di dirlo (morto, spirato, ucciso, sepolto, «funerale di», «corpo di», «non ce l\'ha fatta»). Chi è morto non fa da protagonista e non parla, nemmeno se è fra i personaggi scelti. La Lettura lo mostra alla riga «Chi è morto».',
    'Story: «non è morto», «stanco morto», «crede che sia morto» e una morte di anni fa non fanno più una «Perdita», e la parola «morto» da sola non crea un rancore.',
    'Story: la «Perdita» ha strade diverse per un addio o una sepoltura, per chi si è spento davanti agli altri, per un corpo senza nome e per chi ha ucciso.',
    'Story: una conseguenza che ha in comune con la scena solo il luogo resta spenta, anche se lo nomina. Quelle accese a mano entrano sempre.',
    'Le strade già scritte non cambiano: per avere le nuove, tocca «Rigenera».',
    'Dalla 1.9.1, simulatore: build 2026-12-24d. A parità di seme e impostazioni i mondi sono gli stessi della 24c.',
    'Mappa: i JSON esportati da questa build contengono tutte le impostazioni del mondo (cursori, clima, popoli, anni). «Apri nel simulatore» lo rigenera da solo e controlla che sia identico.',
    'Per i mondi esportati prima resta solo il seme: se avevi spostato i cursori, vanno rimessi a mano. Per avere la riapertura completa, rigenerali ed esportali di nuovo.',
    'Simulatore: corretto un difetto della 24c. Muovere i cursori del clima mentre il pianeta si formava dava un mondo che poi non si poteva rifare.',
    'Dalla 1.9.0: scene d\'indagine con prove e accusato che parla, conseguenze solo se c\'entrano, trappole tutte diverse, motori precedenti selezionabili (ora anche la 24c).'];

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
