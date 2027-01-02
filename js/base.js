// Rokolam's Lab: strumenti comuni (DOM, archivio locale, immagini, file).
(function (root) {
  'use strict';
  const Lab = root.Lab = root.Lab || {};
  Lab.VERSIONE = '1.27.2';
  // Che cosa cambia in questa versione, in parole semplici: si legge in Impostazioni. Quando cambia un motore (scene, dungeon) va scritto qui.
  Lab.NOVITA = [
    'Nuovo: Scenari RTS. Campi di battaglia per un gioco di strategia, con monti, fiumi, miniere, villaggi, nemici e obiettivi. Per la campagna scegli la missione; per la schermaglia i giocatori, da 2 a 8, e la grandezza: compatta, normale o ampia.',
    'Scenari RTS: tocca un luogo per vederlo da vicino e sapere perché sta lì, guarda le rocce sotto il terreno, scarica la mappa come immagine o come file per il gioco.',
    'Scenari RTS: il file per il gioco ora dice a che altezza sta l\'acqua in ogni punto, e le rive non restano più sotto l\'acqua.',
    'Scenari RTS: i guadi si passano sempre a piedi, e alberi, mura e porte non finiscono più nel fiume.',
    'Regista: scrivi la tua idea in una casella e Claude ne fa una storia intera, con persone, scene, dialoghi, bivi, morti e finali. Copi la richiesta, incolli la risposta, e l\'app controlla tutte le strade prima di metterla.',
    'Regista: «Cambiala con Claude». Dici a parole che cosa deve cambiare e lui riscrive tutto quello che ne dipende.',
    'Luoghi: una voce sola invece di tre. Scrivi che posto ti serve e lo vedi dall\'alto, di lato e da fuori; i luoghi salvati stanno tutti in un elenco.',
    'Luoghi: di lato si vedono subito le stanze, non i corridoi.',
    'Luoghi: circa 55 posti nuovi, dalla diga all\'igloo, dal bowling alla palafitta. Se una parola non la conosce, te lo chiede invece di fare un altro posto.',
    'Dungeon, mappe a salti e livelli: in vista solo le scelte che contano, il resto sta chiuso sotto «Altre scelte».',
    'Luoghi: se chiedi una stanza sola, come un obitorio, si apre su quella e nella sua epoca. La pista di pattinaggio ha il ghiaccio.',
    'Esporta: in cima la sceneggiatura e Godot. «Lore» adesso si chiama «Mondo».',
    'Luoghi: molto più veloci le case con l\'aria avvelenata e gli accampamenti grandi, che prima ti lasciavano ad aspettare anche dieci secondi.',
    'Luoghi: «senza seminterrato» non mette più niente sotto; il trono sta in fondo alla sala e il centro commerciale ha i suoi negozi.',
    'Regista: i dialoghi li scrive Claude. Nella Regia copi la richiesta, la incolli in una chat con Claude e riporti la risposta: diventa copione, scelte e scene nuove già collegate.',
    'Regista: tolte le tre strade fatte di frasi pronte, col loro tutorial. Quelle che avevi già restano leggibili.',
    'Luoghi: letti, tavoli e bagni in numero giusto nei posti grandi, e frasi corrette dove dicevano una cosa che sulla mappa non c\'era.',
    'Ogni mondo ha i suoi segni sulla mappa: si capisce anche senza leggere il titolo.',
    'Al cinema lo schermo sta sempre davanti alle poltrone; museo e salina grandi hanno le due scale anche di lato.',
    'Ogni posto ha le sue cose: ponte e attrezzi in officina, slot e roulette al casinò, ring in palestra. Un centinaio di oggetti nuovi nella pianta.',
    'Teatri, musei, biblioteche, casinò e altri posti con una sala grande: ora hanno piani di sopra veri, col ballatoio.',
    'Nei posti grandi le due scale ci sono anche di lato e nei livelli 2.5D.',
    'Se nella frase chiedi un oggetto («pizzeria con un pianoforte»), ora c\'è sempre: gli altri mobili gli fanno posto.',
    'Case con cantina e posti con due piani sotto terra: anche i sotterranei hanno la pianta arredata.',
    '«Senza seminterrato» ora lo toglie davvero: prima lo metteva.',
    'Chiese, templi e teatri: altare, santuario e palco stanno dritti in fondo alla sala.',
    '«Scrivi il posto» capisce una trentina di parole in più: studio medico, garage, barbiere, mercato, posta, campeggio, rifugio…',
    'Se scrivi «con seminterrato», il seminterrato c\'è sempre, anche in case, negozi e cliniche. Vale anche per due piani sotto terra.',
    'Livelli 2.5D: chi passa una porta di fondo resta allo stesso piano.',
    'Tribunale: i giudici entrano dal lato del banco, il pubblico dal fondo, e le celle stanno accanto alla guardia.',
    'Luoghi: cambiando piano, gli indizi riprendono davanti alle scale.',
    'La pianta segue l\'epoca: portici e cortile nel condominio romano, sala grande nella locanda e nel saloon. Dietro le città antiche non ci sono più i palazzoni.',
    'Nelle locande grandi, di lato, non compare più un magazzino che sulla pianta non c\'era.',
    'Livelli 2.5D: nemici, indizi e nascondigli li mette l\'app, seguendo il ritmo della paura. Puoi spegnere tutto, oppure solo una delle tre cose.',
    'Quello che metti o sposti tu resta tuo: l\'app ci lavora attorno. Con «Questa stanza la riempio io» in quella stanza non entra.',
    'La pianta dall\'alto si disegna molto più in fretta.',
    'Le case del Medioevo e dell\'Ottocento hanno la loro pianta dall\'alto, col focolare, la dispensa e la stalla, e si fanno in un attimo.',
    'L\'appartamento ha una porta di casa sola e attorno non c\'è più il prato.',
    'Regista della storia: le storie molto grandi si controllano fino in fondo, perché l\'app non percorre più due volte strade uguali. Se una storia è davvero troppo grande lo dice, invece di mostrare la spunta verde.',
    'Mappe 2.5D: di lato e nel livello ci sono anche la scala di servizio e l\'ascensore che si vedono nella pianta. Negli edifici niente più scale a pioli fra una stanza e l\'altra. Si può scrivere «ospedale con ascensore».',
    'Livelli per 18 SECONDS: ogni stanza sta al suo piano (l\'obitorio sotto, l\'accettazione a terra, le corsie sopra) e porta il suo nome anche quando il livello nasce da un posto scritto.',
    'Quando un posto diventa un livello, l\'app dice uno per uno quali oggetti il gioco non ha ancora.',
    'Case ed edifici abbandonati, in rovina, bruciati, allagati o crollati si vedono così anche nella pianta dall\'alto.',
    'Corretto: «torre di appartamenti» diventava una torre medievale; «è accanto a» parlava di stanze su piani diversi.',
    'Corretto: quasi metà degli appartamenti usciva senza la pianta dall\'alto. Adesso ce l\'hanno tutti quelli nuovi.',
    'Dai Luoghi alle mappe 2.5D: ogni luogo fatto coi filtri ha il tasto «2.5D». Case ed edifici si vedono di lato con le stesse stanze e le stesse porte della pianta; accampamenti e avamposti si attraversano in fila, da quello che si incontra per primo. Da lì si crea il livello.',
    'Regista della storia: chi comincia arriva subito dove la storia si costruisce, con cinque passi da seguire: di che parla, la prima scena, due scelte, un finale, la prova.',
    'Nuovo esempio da aprire, «Due torte»: otto scene, tre finali, finito e giocabile. Si può cambiare senza paura.',
    'Il controllo distingue quello che manca ancora («da finire») da quello che è sbagliato. Una storia appena cominciata non risulta più rotta.',
    'Luoghi coi filtri: se una storia non sta in piedi in quel luogo ne racconta un\'altra, così nessun luogo resta senza indizi; nelle tende non si parla più di serrature.',
    'Corretto: la pianta dall\'alto di case, capanne e appartamenti non si apriva. Vale anche per quelli già salvati.',
    'Piante: un lucchetto dove una porta è chiusa a chiave, bagni più spesso uno sopra l\'altro, case del futuro che prima non riuscivano.',
    'Scrivi il posto, vista «Dall\'alto»: adesso è una pianta vera, con muri, porte, finestre, scale e mobili, piano per piano. È lo stesso edificio della vista di lato: tocchi una stanza sulla pianta e la ritrovi dentro. Vale per gli edifici; torri, grotte, navi, treni e luoghi all\'aperto restano a blocchi.',
    'Luoghi: un elenco solo, coi posti che hai scritto e i luoghi fatti coi filtri.',
    'Scrivi il posto: capisce anche le lettere scambiate («ospedlae») e nomi che prima sbagliava, come «palazzo del consiglio» e «mercato coperto».',
    'Lo stesso seme adesso può dare un edificio diverso; quelli già salvati non cambiano.',
    'Scrivi il posto: ora rispetta l\'epoca. «Ospedale medievale» ha corsia, spezieria e cappella, non la risonanza; e se in quell\'epoca il posto aveva un altro nome te lo dice.',
    'Livelli per Sutura: strade più lunghe (da 8 a 26 stanze), mai più di tre stanze di pericolo di fila, diciotto stanze nuove, arredi, muri e creature nuovi del gioco. I mobili non si accavallano più. Lo stesso seme adesso dà un livello diverso; quelli già salvati non cambiano.',
    'Livelli per Sutura: il tasto «Specchia» scambia destra e sinistra.',
    'Nuovo: scrivi il posto e l\'app lo costruisce. «Ospedale abbandonato con seminterrato», «paese sicuro in montagna», «nuraghe con tre capanne»: ogni stanza sta lì per un motivo, e i piani combaciano a blocchi. Si trova in Mappe 2.5D e in Luoghi.',
    'L\'app ti mostra che cosa ha capito della frase. Se una parola non la conosce te lo chiede: gliela spieghi una volta e se la ricorda.',
    'Luoghi sicuri: case, rifugi e paesi interi con chi ci vive e i servizi che servono.',
    'Porte sullo sfondo: tocca una stanza e apri una porta verso un\'altra stanza, solo dove c\'è posto dentro la sagoma dell\'edificio. Oppure una porta verso un altro scenario, da cui si torna indietro.',
    'Ogni posto si guarda dentro, dietro, da fuori e dall\'alto, e con un tocco diventa un livello 2.5D.',
    'La pagina iniziale è divisa in tre gruppi: mappe, storie, strumenti.'
  ];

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
