// Rokolam's Lab: stato, navigazione e schermate generali (Home, elenco progetti, simulatore, impostazioni).
(function (root) {
  'use strict';
  const Lab = root.Lab, { h, icona, avviso, Archivio, uid, antirimbalzo } = Lab;

  const S = Lab.S = { progetti: [], p: null, mini: {}, master: localStorage.getItem('lab.vista') !== 'giocatore', sim: null, cattura: null, ui: {}, rottaPrec: '' };
  const Viste = Lab.Viste = {};

  // ---------- salvataggio ----------
  const scrivi = antirimbalzo(() => { if (!S.p || !S.sporco) return; S.sporco = false; S.p.aggiornato = new Date().toISOString(); Archivio.salvaProgetto(S.p).catch(() => avviso('Salvataggio non riuscito: spazio esaurito?', 'errore')); }, 450);
  Lab.tocca = () => { S.sporco = true; scrivi(); };
  Lab.salvaSubito = () => scrivi.subito();
  addEventListener('pagehide', () => scrivi.subito());
  document.addEventListener('visibilitychange', () => { if (document.hidden) scrivi.subito(); });

  // ---------- navigazione ----------
  const vai = Lab.vai = (r, sostituisci) => { const u = '#/' + r; if (sostituisci) { history.replaceState(null, '', u); disegna(); } else if (location.hash === u) disegna(); else location.hash = u; };
  const rotta = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  Lab.indietro = (riserva) => { if (S.rottaPrec && history.length > 1) history.back(); else vai(riserva); };

  function cresce(t) { if (!t.offsetParent) return; t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }
  Lab.cresciTutte = (dove) => (dove || document).querySelectorAll('textarea').forEach(cresce);
  // Area di testo che si allunga da sola.
  Lab.area = (valore, suCambio, o = {}) => { const t = h('textarea' + (o.cls || ''), { rows: o.righe || 2, placeholder: o.ph || '', 'aria-label': o.aria || null, oninput: () => { suCambio(t.value); cresce(t); } }); t.value = valore || ''; return t; };
  Lab.testo = (valore, suCambio, o = {}) => { const t = h('input' + (o.cls || ''), { type: o.tipo || 'text', placeholder: o.ph || '', 'aria-label': o.aria || null, autocomplete: 'off', oninput: () => suCambio(t.value) }); t.value = valore || ''; return t; };
  Lab.campo = (eti, el, aiuto) => h('label.campo', h('span', eti, aiuto ? h('small', '  ' + aiuto) : null), el);
  Lab.sez = (eti, azione, ...figli) => h('section.sez', h('div.eti', h('span', eti), azione || null), ...figli);

  function barra({ titolo, sotto, indietro, vista, azioni }) {
    return h('header.barra',
      indietro ? h('button.tasto', { 'aria-label': 'Indietro', onclick: indietro }, icona('indietro')) : h('span', { style: 'width:10px' }),
      h('div.tit', h('b', titolo), sotto ? h('small', sotto) : null),
      azioni || null,
      vista ? h('button.vista-sw' + (S.master ? '.master' : ''), { 'aria-pressed': String(S.master), title: 'Cambia tra vista Master e vista Giocatore', onclick: () => { S.master = !S.master; localStorage.setItem('lab.vista', S.master ? 'master' : 'giocatore'); avviso(S.master ? 'Vista Master: segreti visibili' : 'Vista Giocatore: segreti nascosti'); disegna(true); } },
        icona(S.master ? 'lucchetto' : 'occhio'), S.master ? 'Master' : 'Giocatore') : null);
  }
  Lab.barra = barra;

  async function caricaProgetto(id) {
    if (S.p && S.p.id === id) return S.p;
    scrivi.subito();
    const p = await Archivio.progetto(id); if (!p) return null;
    p.lore = p.lore || []; p.scene = p.scene || []; p.pdf = Object.assign({ lore: true, mappa: true, immagini: true, alternative: true }, p.pdf);
    S.p = p; S.sporco = false; S.mini = {}; S.ui = {};
    for (const i of await Archivio.immaginiDi(id)) S.mini[i.id] = { mini: i.mini, nota: i.nota, spunti: i.spunti || [], nome: i.nome, descr: i.descr || '' };
    return p;
  }
  async function elenca() { S.progetti = (await Archivio.progetti()).sort((a, b) => (b.aggiornato || '').localeCompare(a.aggiornato || '')); return S.progetti; }
  Lab.elenca = elenca;

  let giro = 0;
  async function disegna(stessa) {
    const mio = ++giro, r = rotta(), chiave = r.join('/'), app = document.getElementById('app');
    const stessaRotta = stessa === true || chiave === S.rottaAtt, y = scrollY;
    if (!stessaRotta) { S.ui.selScene = S.ui.selLore = null; S.selProg = null; S.selDg = null; Lab.chiudiFoglio(); }   // cambiando pagina: via la selezione multipla e i fogli aperti
    let pagina;
    try {
      if (r[0] === 'p') { const p = await caricaProgetto(r[1]); if (mio !== giro) return; pagina = p ? Viste.progetto(p, r.slice(2)) : await paginaStory('Progetto non trovato su questo dispositivo.'); }
      else if (r[0] === 'story') pagina = await paginaStory();
      else if (r[0] === 'cervello') { pagina = await Lab.CervelloViste.pagina(r.slice(1)); if (mio !== giro) return; }
      else if (r[0] === 'guida') pagina = Lab.Guida.pagina();
      else if (r[0] === 'impostazioni') { pagina = await paginaImpostazioni(); if (mio !== giro) return; }
      else if (r[0] === 'luoghi') { pagina = await Lab.LuoghiViste.pagina(r.slice(1)); if (mio !== giro) return; }
      else if (r[0] === 'volto') { pagina = await Lab.VoltoViste.pagina(r.slice(1)); if (mio !== giro) return; }
      else if (r[0] === 'posti') { pagina = await Lab.PostiViste.pagina(r.slice(1)); if (mio !== giro) return; }
      else if (r[0] === 'sutura') { pagina = await Lab.SuturaViste.pagina(r.slice(1)); if (mio !== giro) return; }
      else if (r[0] === 'scorri') { pagina = await Lab.ScorriViste.pagina(r.slice(1)); if (mio !== giro) return; }
      else if (r[0] === 'dungeon') { pagina = await Lab.DungeonViste.pagina(r.slice(1)); if (mio !== giro) return; }
      else if (r[0] === 'simulatore') { await statoSim(); if (mio !== giro) return; pagina = paginaSimulatore(r[1]); }
      else pagina = await paginaHub();
    } catch (e) { console.error(e); pagina = { barra: barra({ titolo: "Rokolam's Lab", indietro: () => vai('') }), main: h('main', h('div.vuoto', h('h2', 'Qualcosa non ha funzionato'), h('p', String(e && e.message || e)), h('div.fila', h('a.btn', { href: '#/' }, 'Torna alla Home')))) }; }
    if (mio !== giro) return;
    document.body.className = [pagina.nav ? 'con-nav' : '', S.master ? 'master' : 'giocatore', pagina.classe || ''].join(' ').trim();
    app.replaceChildren(...[pagina.barra, pagina.main, pagina.nav].filter(Boolean));
    if (!stessaRotta) { S.rottaPrec = S.rottaAtt || ''; S.rottaAtt = chiave; scrollTo(0, 0); } else scrollTo(0, y);
    Lab.cresciTutte();
    if (pagina.dopo) pagina.dopo();
    dispatchEvent(new Event('lab:disegnata'));
  }
  Lab.ridisegna = () => disegna(true);
  addEventListener('hashchange', () => disegna());
  addEventListener('resize', antirimbalzo(() => Lab.cresciTutte(), 150));

  // ---------- Home dell'hub ----------
  const ARTE_DUNGEON = '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="14" width="38" height="28" rx="2"/><rect x="72" y="20" width="34" height="24" rx="2" fill="currentColor" fill-opacity=".14"/><rect x="20" y="72" width="30" height="32" rx="2"/><rect x="68" y="66" width="40" height="38" rx="2"/><path d="M52 28h20M34 42v30M88 44v22M50 88h18" stroke-dasharray="3 4"/><circle cx="33" cy="28" r="6" fill="currentColor" fill-opacity=".2"/><path d="M79 78l6 6m0-6l-6 6"/><path d="M95 86l5 5-5 5-5-5z" fill="currentColor" fill-opacity=".3"/><path d="M4 28h10"/><path d="M8 24l-4 4 4 4"/></svg>';
  const ARTE_LUOGO = '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 20h88v80H70M54 100H16z" fill="currentColor" fill-opacity=".08"/><path d="M16 20h88v80H70M54 100H16V20M16 56h30M58 56h46M62 20v14M62 46v10M74 56v20M74 88v12"/><path d="M54 100a16 16 0 0 1 16-16" opacity=".55"/><rect x="23" y="27" width="20" height="13" rx="2"/><circle cx="84" cy="38" r="7"/><path d="M84 72h13v20" opacity=".55"/><path d="M36 108v6M88 108v6" opacity=".4"/></svg>';
  const ARTE_SCORRI = '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 46h44V14h24v32h32v28H78v32H28V74H10z" fill="currentColor" fill-opacity=".07"/><path d="M10 74h18M54 46v0M78 74h32M28 106h50"/><path d="M58 30h12M64 60h14M34 92h14M56 82h14"/><rect x="88" y="54" width="14" height="20"/><path d="M88 54l4 5h6l4-5M92 59v15M98 59v15"/><circle cx="20" cy="63" r="3" fill="currentColor"/><path d="M20 66v8"/><path d="M36 60h10m-4-4l4 4-4 4"/></svg>';
  const ARTE_VOLTO = '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M30 46c0-22 13-34 30-34s30 12 30 34c0 14-3 26-9 37-6 10-13 18-21 18s-15-8-21-18c-6-11-9-23-9-37z" fill="currentColor" fill-opacity=".08"/><path d="M39 52c4-5 11-5 15 0-4 4-11 4-15 0zM66 52c4-5 11-5 15 0-4 4-11 4-15 0z"/><path d="M58 55l-4 15c2 3 10 3 12 0"/><path d="M48 83c5-4 9-3 12-1 3-2 7-3 12 1-7 6-17 6-24 0z" fill="currentColor" fill-opacity=".16"/><path d="M60 6v108M20 52h80" stroke-dasharray="2 5" opacity=".6"/><g fill="var(--bg-2)"><circle cx="39" cy="52" r="3"/><circle cx="81" cy="52" r="3"/><circle cx="48" cy="83" r="3"/><circle cx="72" cy="83" r="3"/><circle cx="60" cy="101" r="3"/></g></svg>';
  const ARTE_GLOBO = '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="60" cy="60" r="43"/><ellipse cx="60" cy="60" rx="19" ry="43" opacity=".55"/><path d="M17 60h86M24 38h72M24 82h72" opacity=".55"/><path d="M40 44c5-6 13-7 18-3 4 3 9 2 12 6 3 5-1 9-6 10-5 2-6 8-12 9-7 1-9-6-13-9-4-4-3-9 1-13z" fill="currentColor" fill-opacity=".16"/><path d="M72 72c4-2 9-1 11 3s-2 8-6 8-8-6-5-11z" fill="currentColor" fill-opacity=".16"/><circle cx="52" cy="52" r="2.2" fill="currentColor" stroke="none"/><circle cx="79" cy="77" r="1.8" fill="currentColor" stroke="none"/><path d="M52 52q12 14 27 25" stroke-dasharray="2 4"/><path d="M8 78c18 26 78 32 104 -6" opacity=".3" stroke-dasharray="1 5"/></svg>';
  const ARTE_BIVI = '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 60h26"/><circle cx="40" cy="60" r="4.5" fill="currentColor" fill-opacity=".2"/><path d="M44 58C62 50 62 26 84 24"/><path d="M45 60h39"/><path d="M44 62c18 8 18 32 40 34"/><circle cx="96" cy="24" r="11"/><circle cx="96" cy="60" r="11" fill="currentColor" fill-opacity=".16"/><circle cx="96" cy="96" r="11"/><g fill="currentColor" stroke="none" font-family="Georgia, serif" font-size="13" text-anchor="middle"><text x="96" y="28.6">A</text><text x="96" y="64.6">B</text><text x="96" y="100.6">C</text></g><path d="M14 44h14M14 76h10" opacity=".4"/></svg>';

  async function statoSim() {
    if (S.sim !== null) return S.sim;
    if (location.protocol === 'file:') { S.sim = { ok: true, url: '../Simulatore%20Planetario/simulatore-planetario.html', incornicia: false }; return S.sim; }
    try { const r = await fetch('__lab/stato', { cache: 'no-store' }); const j = await r.json(); S.sim = { ok: !!j.simulatore, url: 'simulatore/', incornicia: true, build: j.build || '', motori: [] };
      // I motori conservati: servono a riaprire i mondi fatti con una build precedente.
      try { const m = await (await fetch('motori/elenco.json', { cache: 'no-store' })).json(); if (Array.isArray(m)) S.sim.motori = m.filter(b => /^[\w-]+$/.test(b) && b !== S.sim.build); } catch { /* senza elenco resta solo quello attuale */ } }
    catch { S.sim = { ok: false, url: null, incornicia: false }; }
    return S.sim;
  }

  Lab.statoSim = statoSim;
  // Il mondo di un progetto è nato con una build precisa del simulatore. Se quella in uso è un'altra, lo stesso seme dà un mondo diverso: si dice prima di aprirlo.
  const STESSO_MONDO = { '2026-12-23f': '2026-12-23g', '2026-12-24c': '2026-12-25e', '2026-12-24d': '2026-12-25e' };   // confrontate: stessa storia a parità di seme (la 25e aggiunge i centri minori)
  function motoreDi(M) { const mia = String(M && M.fonte && M.fonte.versione || '').match(/20\d\d-\d\d-\d\d[a-z]/), ora = S.sim && S.sim.build; if (!mia || !ora || mia[0] === ora || STESSO_MONDO[mia[0]] === ora) return null; const usa = [mia[0], STESSO_MONDO[mia[0]]].find(b => (S.sim.motori || []).includes(b)); return { mia: mia[0], ora, usa, conservato: !!usa }; }
  Lab.motoreDi = motoreDi;
  async function apriMondo(p) {
    await statoSim(); const M = p.mappa, d = motoreDi(M), va = b => { S.mondo = M ? { seme: M.fonte.seme, eta: M.fonte.eta, titolo: p.titolo, ricetta: M.fonte.ricetta || null } : null; vai('simulatore' + (b ? '/' + b : '')); };
    if (!d) return va('');
    Lab.menu('Mondo fatto con un altro motore', [
      d.conservato ? { eti: 'Apri con il motore ' + d.usa, icona: 'mappa', fai: () => va(d.usa) } : null,
      { eti: 'Apri con quello attuale (' + d.ora + ')', icona: d.conservato ? 'freccia' : 'mappa', fai: () => va('') }].filter(Boolean),
      'Il seme ' + M.fonte.seme + ' di questo progetto viene dal motore ' + d.mia + '. Con quello attuale lo stesso seme dà un mondo diverso.' + (d.conservato ? '' : ' Quel motore non è fra quelli conservati.'));
  }
  Lab.apriMondo = apriMondo;

  async function paginaHub() {
    const [prog, sim, nLu, nDg, nVo, nSc, nSu0, nPo] = await Promise.all([elenca(), statoSim(), Lab.LuoghiViste.conta().catch(() => 0), Lab.DungeonViste.conta().catch(() => 0), Lab.VoltoViste.conta().catch(() => 0), Lab.ScorriViste.conta().catch(() => 0), Lab.SuturaViste.conta().catch(() => 0), Lab.PostiViste.conta().catch(() => 0)]), nSu = nSu0 + nPo;
    const ult = prog.find(p => !p.guida) || prog[0];
    const main = h('main.hub',
      h('div.marchio', h('span.eti', 'Hub Suite'), h('span.eti', { style: 'color:var(--testo-3)' }, 'v' + Lab.VERSIONE)),
      h('h1', "Rokolam's ", h('em', 'Lab')),
      h('p.sotto', 'Mondi da costruire, storie da raccontare. Tutto resta su questo dispositivo.'),
      h('div.filo'),
      h('h2.eti.gruppo', 'Mappe'),
      h('div.moduli',
        h('a.modulo', { href: '#/simulatore' }, h('span.n', '01'), h('span.arte', { html: ARTE_GLOBO }), h('h2', 'Simulatore di Mappe'), h('p', 'Pianeti, regni, fiumi e guerre generati da un seme. Esporta il mondo in JSON.'),
          h('span.stato', sim.ok ? (/^(localhost|127\.|192\.168\.|10\.|\[::1\])/.test(location.host) || location.protocol === 'file:' ? 'Pronto su questo computer' : 'Pronto, anche sul telefono') : 'Si apre dal computer dove è installato', h('span.apri', 'Apri', icona('freccia')))),
        h('a.modulo', { href: '#/luoghi' }, h('span.n', '02'), h('span.arte', { html: ARTE_LUOGO }), h('h2', 'Luoghi'), h('p', 'Scrivi che posto ti serve, dall\'ospedale al paese sicuro: lo costruisce stanza per stanza.'),
          h('span.stato', nLu ? (nLu === 1 ? '1 luogo salvato' : nLu + ' luoghi salvati') : 'Nessun luogo ancora', h('span.apri', nLu ? 'Apri' : 'Comincia', icona('freccia')))),
        h('a.modulo', { href: '#/dungeon' }, h('span.n', '03'), h('span.arte', { html: ARTE_DUNGEON }), h('h2', 'Dungeon di Zona'), h('p', 'Piante da un seme per ogni ambiente, con schede tattiche e vista Master o Giocatore.'),
          h('span.stato', nDg ? (nDg === 1 ? '1 dungeon salvato' : nDg + ' dungeon salvati') : 'Nessun dungeon ancora', h('span.apri', nDg ? 'Apri' : 'Comincia', icona('freccia')))),
        h('a.modulo', { href: '#/posti' }, h('span.n', '04'), h('span.arte', { html: ARTE_SCORRI }), h('h2', 'Mappe 2.5D'), h('p', 'Un posto visto di lato, a blocchi: piani, scale e porte sullo sfondo. Poi diventa un livello del gioco.'),
          h('span.stato', nSu + nSc ? (nSu + nSc === 1 ? '1 mappa salvata' : (nSu + nSc) + ' mappe salvate') : 'Nessuna mappa ancora', h('span.apri', nSu + nSc ? 'Apri' : 'Comincia', icona('freccia'))))),
      h('div.gruppi',
        h('section', h('h2.eti.gruppo', 'Storie'), h('div.moduli',
        h('a.modulo', { href: ult ? '#/p/' + ult.id + '/' + Lab.casaDi(ult) : '#/story' }, h('span.n', '05'), h('span.arte', { html: ARTE_BIVI }), h('h2', 'Regista della storia'), h('p', 'La tua storia a bivi: scene, scelte, chi muore e chi vive, finali. Controlla che ogni strada arrivi in fondo.'),
          h('span.stato', ult ? 'Riprendi: ' + ult.titolo : 'Nessun progetto ancora', h('span.apri', ult ? 'Continua' : 'Comincia', icona('freccia')))))),
        h('section', h('h2.eti.gruppo', 'Strumenti'), h('div.moduli',
        h('a.modulo', { href: '#/volto' }, h('span.n', '06'), h('span.arte', { html: ARTE_VOLTO }), h('h2', 'Misura Volto'), h('p', 'Ritaglia le viste di un volto, segna le linee sulla foto e confrontale con il modello.'),
          h('span.stato', nVo ? (nVo === 1 ? '1 volto salvato' : nVo + ' volti salvati') : 'Nessun volto ancora', h('span.apri', nVo ? 'Apri' : 'Comincia', icona('freccia'))))))),
      h('div.piede',
        prog.length ? h('a', { href: '#/story' }, icona('documento'), 'Tutti i progetti', h('small', prog.length === 1 ? '1 progetto' : prog.length + ' progetti')) : null,
        h('a', { href: '#/guida' }, icona('aiuto'), 'Guida al Regista', h('small', 'Tutorial e domande')),
        h('a', { href: '#/impostazioni' }, icona('ingranaggio'), 'Impostazioni', h('small', 'Versione, novità e dati'))),
      h('p.versione', 'Funziona per intero senza rete e senza AI.'));
    return { main, classe: 'hub-pagina' };
  }

  // ---------- elenco progetti ----------
  function nuovoProgetto(titolo) { const ora = new Date().toISOString(); return { id: uid('p'), titolo: titolo || 'Nuovo progetto', sottotitolo: '', autore: '', creato: ora, aggiornato: ora, lore: [], mappa: null, scene: [], pdf: { lore: true, mappa: true, immagini: true, alternative: true } }; }
  Lab.nuovoProgetto = nuovoProgetto;

  async function importaBackup(files) {
    const f = files && files[0]; if (!f) return;
    let j; try { j = JSON.parse(await Lab.leggiTesto(f)); } catch { return avviso('Il file non è un JSON valido.', 'errore'); }
    if (Lab.Mappa.eMappaSimulatore(j) && !j.progetto) return avviso('Questo è un JSON del simulatore: importalo dalla scheda Mappa di un progetto.', 'errore');
    if (!j || j.tipo !== 'rokolams-lab-backup' || !j.progetto) return avviso('Questo file non è un backup di Rokolam\'s Lab.', 'errore');
    const p = j.progetto, imgs = j.immagini || [];
    if (await Archivio.progetto(p.id)) { // esiste gia': ne crea una copia, con immagini rinumerate
      const mappa = {}; for (const i of imgs) { const n = uid('i'); mappa[i.id] = n; i.id = n; }
      for (const s of p.scene || []) s.immagini = (s.immagini || []).map(x => mappa[x] || x);
      p.id = uid('p'); p.titolo += ' (ripristinato)'; }
    p.aggiornato = new Date().toISOString();
    for (const i of imgs) { i.progetto = p.id; await Archivio.salvaImmagine(i); }
    await Archivio.salvaProgetto(p); avviso('Backup ripristinato: ' + p.titolo); vai('p/' + p.id + '/' + Lab.casaDi(p));
  }
  Lab.importaBackup = importaBackup;

  // L'esempio: le prime due scene hanno gia' le tre strade (una scelta), la terza resta da generare, per provarlo di persona.
  function creaEsempio(tutte) {
    const p = Lab.Demo.crea(Lab.DEMO_MAPPA ? JSON.parse(JSON.stringify(Lab.DEMO_MAPPA)) : null);
    p.pdf = { lore: true, mappa: true, immagini: true, alternative: true };
    for (const s of p.scene) if (s.scelta || tutte) { s.rami = Lab.Motore.genera(p, s, 0, true); s.varianti = { A: 0, B: 0, C: 0 }; }
    return p;
  }
  // Dove si apre un progetto: nella Trama, tranne quelli nati con le tre strade e mai collegati a bivi.
  Lab.casaDi = p => p.guida === true || (p.scene || []).some(s => s.rami || s.scelta) && !Lab.Trama.usaTrama(p) ? 'scene' : 'trama';
  // «Due torte», la storia a bivi già finita: si riapre com'e' rimasta, o da capo.
  async function esempioStoria() {
    if (await Archivio.progetto('p_esempio') && !await Lab.conferma({ titolo: 'Riportare l\'esempio allo stato iniziale?', testo: 'L\'esempio esiste già: se lo riporti all\'inizio, le modifiche che gli hai fatto vanno perse.', ok: 'Ripristina', annulla: 'Aprilo com\'è', pericolo: false })) return vai('p/p_esempio/trama');
    const p = Object.assign(JSON.parse(JSON.stringify(Lab.ESEMPIO_STORIA)), { aggiornato: new Date().toISOString() }); if (S.p && S.p.id === p.id) { S.sporco = false; S.p = null; } await Archivio.salvaProgetto(p); vai('p/p_esempio/trama');
  }
  Lab.esempioStoria = esempioStoria;
  async function caricaEsempio() {
    const esiste = await Archivio.progetto('p_demo');
    if (esiste && !await Lab.conferma({ titolo: 'Riportare l\'esempio allo stato iniziale?', testo: 'L\'esempio esiste già: se lo riporti all\'inizio, le modifiche che gli hai fatto vanno perse.', ok: 'Ripristina', annulla: 'Aprilo com\'è', pericolo: false })) return vai('p/p_demo/scene');
    const p = creaEsempio(false);
    if (S.p && S.p.id === 'p_demo') S.p = null;
    await Archivio.salvaProgetto(p); vai('p/p_demo/scene');
  }
  Lab.caricaEsempio = caricaEsempio;

  // ---------- gestione dei progetti dall'elenco: duplica, rinomina, elimina (con Annulla) ----------
  const interoDi = async v => S.p && S.p.id === v.id ? S.p : await Archivio.progetto(v.id);
  async function duplicaProgetto(v) {
    const p = JSON.parse(JSON.stringify(await interoDi(v))), imgs = await Archivio.immaginiDi(v.id), nuovi = {};
    p.id = uid('p'); p.titolo = (p.titolo || 'Progetto') + ' (copia)'; p.creato = p.aggiornato = new Date().toISOString();
    for (const i of imgs) { const n = uid('i'); nuovi[i.id] = n; i.id = n; i.progetto = p.id; await Archivio.salvaImmagine(i); }
    for (const s of p.scene || []) s.immagini = (s.immagini || []).map(x => nuovi[x]).filter(Boolean);
    await Archivio.salvaProgetto(p); avviso('Progetto duplicato'); disegna(true);
  }
  async function rinominaProgetto(v) {
    const n = await Lab.chiedi({ titolo: 'Titolo del progetto', valore: v.titolo, ph: 'Titolo' }); if (n == null || !n.trim()) return;
    const p = await interoDi(v); if (!p) return; p.titolo = n.trim(); p.aggiornato = new Date().toISOString(); await Archivio.salvaProgetto(p); disegna(true);
  }
  // Toglie i progetti dal dispositivo tenendone una copia in memoria finche' resta a schermo «Annulla».
  async function eliminaProgetti(lista) {
    const tenuti = [];
    for (const v of lista) { const p = await interoDi(v); if (!p) continue; tenuti.push([JSON.parse(JSON.stringify(p)), await Archivio.immaginiDi(p.id)]);
      if (S.p && S.p.id === p.id) { S.sporco = false; S.p = null; } await Archivio.eliminaProgetto(p.id); }
    if (!tenuti.length) return;
    avviso(tenuti.length === 1 ? 'Progetto eliminato' : tenuti.length + ' progetti eliminati', null, { eti: 'Annulla', fai: async () => {
      for (const [p, imgs] of tenuti) { await Archivio.salvaProgetto(p); for (const i of imgs) await Archivio.salvaImmagine(i); }
      avviso('Ripristinato'); disegna(true); } });
  }
  Lab.eliminaProgetti = eliminaProgetti;
  const chiediElimina = lista => Lab.conferma({ titolo: lista.length === 1 ? 'Eliminare il progetto «' + lista[0].titolo + '»?' : 'Eliminare ' + lista.length + ' progetti?',
    testo: (lista.length === 1 ? 'Viene tolto' : 'Vengono tolti') + ' da questo dispositivo con Lore, scene, mappa e immagini. Hai qualche secondo per annullare; dopo, senza un backup, non si ' + (lista.length === 1 ? 'recupera.' : 'recuperano.') })
    .then(async ok => { if (ok) { await eliminaProgetti(lista); S.selProg = null; disegna(true); } return ok; });

  async function paginaStory(errore) {
    const prog = await elenca(), sel = S.selProg || null;
    const dove = p => 'p/' + p.id + '/' + (S.cattura ? 'mappa' : Lab.casaDi(p));
    const menuProg = p => Lab.menu(p.titolo, [
      { eti: 'Apri', icona: 'freccia', fai: () => vai(dove(p)) },
      { eti: 'Modifica il titolo', icona: 'penna', fai: () => rinominaProgetto(p) },
      { eti: 'Duplica', icona: 'copia', fai: () => duplicaProgetto(p) },
      { eti: 'Scarica il backup', icona: 'esporta', fai: async () => { const x = await caricaProgetto(p.id); if (x) Lab.scaricaBackup(x); } },
      prog.length > 1 ? { eti: 'Seleziona più progetti', icona: 'spunta', fai: () => { S.selProg = new Set([p.id]); disegna(true); } } : null,
      { eti: 'Elimina', icona: 'cestino', pericolo: true, fai: () => chiediElimina([p]) }], (p.scene || []).length + ((p.scene || []).length === 1 ? ' scena' : ' scene') + ' · ' + (p.lore || []).length + ' schede');
    const rigaProg = p => { const testi = [h('b', p.titolo), h('small', [(p.scene || []).length + ((p.scene || []).length === 1 ? ' scena' : ' scene'), (p.lore || []).length + ' schede', p.mappa ? 'mappa del seme ' + p.mappa.fonte.seme : 'senza mappa', Lab.dataBreve(p.aggiornato)].join(' · '))];
      if (sel) { const su = sel.has(p.id); return h('button.riga.selez', { role: 'checkbox', 'aria-checked': String(su), onclick: () => { if (su) sel.delete(p.id); else sel.add(p.id); disegna(true); } }, h('span.casella', su ? icona('spunta', 'p') : null), h('span.corpo', ...testi)); }
      return Lab.pressione(h('div.riga', h('a.corpo', { href: '#/' + dove(p), draggable: 'false' }, ...testi), h('span.fine', Lab.tastoAltro(p.titolo, () => menuProg(p)))), () => menuProg(p)); };
    const scelti = sel ? prog.filter(p => sel.has(p.id)) : [], fine = () => { S.selProg = null; disegna(true); };
    const nome = h('input', { type: 'text', placeholder: 'Titolo del nuovo progetto', 'aria-label': 'Titolo del nuovo progetto', autocomplete: 'off', onkeydown: e => { if (e.key === 'Enter') crea(); } });
    const crea = async () => { const p = nuovoProgetto(nome.value.trim()); await Archivio.salvaProgetto(p); Archivio.proteggi(); vai(dove(p)); };
    const main = h('main',
      h('div.testa', h('h1.titolone', prog.length ? 'Progetti' : 'Regista della storia'), prog.length ? h('p.sotto', 'Ogni progetto è una storia, con le sue scene, le sue schede e la sua mappa.') : null),
      Lab.CervelloViste.disponibile() && !sel && !S.cattura ? h('div.lista', { style: 'margin-bottom:22px' }, h('div.riga', h('a.corpo', { href: '#/cervello' }, h('b', 'Banco di scrittura'), h('small', 'Le scene scritte per i tuoi giochi: approva, correggi, boccia')), h('span.fine', icona('freccia', 'p')))) : null,
      errore ? h('div.avvertenza.err', icona('avviso'), errore) : null,
      S.cattura ? h('div.avvertenza', { style: 'background:var(--accento-fondo);color:var(--accento)' }, icona('mappa'), h('span', 'Dal simulatore è pronta una mappa: ', h('b', S.cattura.nome), prog.length ? '. Apri il progetto che deve riceverla.' : '. Crea un progetto qui sotto: la trovi subito nella sua scheda Mappa.')) : null,
      prog.length && !sel ? Lab.Guida.invito() : null,
      prog.length ? h('div', h('div.lista', prog.map(rigaProg)), sel ? null : h('p.nota', 'Tieni premuto un progetto, o tocca i tre puntini, per duplicarlo, rinominarlo o eliminarlo.'))
        : S.cattura ? null : Lab.Guida.benvenuto(),
      Lab.sez(prog.length || S.cattura ? 'Nuovo progetto' : 'Oppure comincia subito il tuo', null, h('div.fila', h('div.cresce', nome), h('button.btn.pri', { onclick: crea }, icona('piu'), 'Crea'))),
      Lab.sez('Altro', null, h('div.fila',
        h('button.btn', { onclick: esempioStoria }, icona('stella'), 'Apri l\'esempio'), h('button.btn', { onclick: caricaEsempio }, icona('mappa'), 'Esempio con la mappa'),
        Lab.tastoFile('.btn', '.json,application/json', false, importaBackup, icona('esporta'), 'Ripristina un backup'))),
      sel ? Lab.barraSel(scelti.length, ['progetto', 'progetti'], [
        h('button.btn.piccolo.peri', { disabled: !scelti.length, onclick: () => chiediElimina(scelti) }, icona('cestino', 'p'), 'Elimina')], fine) : null);
    return { barra: barra({ titolo: 'Regista della storia', sotto: "Rokolam's Lab", indietro: () => vai(''),
      azioni: !prog.length ? null : [sel ? null : h('a.altro.gd-tasto', { href: '#/guida', 'aria-label': 'Guida al Regista' }, icona('aiuto')), prog.length < 2 ? null : h('button.btn.piccolo.nudo', { 'aria-pressed': String(!!sel), onclick: () => { S.selProg = sel ? null : new Set(); disegna(true); } }, sel ? 'Fine' : 'Seleziona')] }), main, classe: sel ? 'con-sel' : '' };
  }

  // ---------- simulatore ----------
  // Il simulatore viene mostrato cosi' com'e'. L'hub ascolta soltanto: se l'utente esporta un JSON, lo tiene pronto per il Regista.
  function agganciaCattura(frame, mostra) {
    try { const w = frame.contentWindow; if (!w || w.__labAgganciato) return; w.__labAgganciato = true;
      const orig = w.URL.createObjectURL.bind(w.URL);
      w.URL.createObjectURL = function (b) { try { if (b && b.type === 'application/json') b.text().then(t => { try { const j = JSON.parse(t); if (Lab.Mappa.eZona(j)) { S.zona = { json: j, quando: Date.now(), nome: Lab.Mappa.gradi(+j.centro.lat, +j.centro.lon) + ', seme ' + j.seme }; mostra('zona'); }
        else if (Lab.Mappa.eMappaSimulatore(j)) { const vista = v => v === 'player' ? 'giocatore' : v || ''; S.cattura = { json: j, quando: Date.now(), nome: 'seme ' + j.seme + (j.formato === 'rokolam-master' ? ' (JSON Master' + (j.vista ? ', ' + vista(j.vista) : '') + ')' : j.mondo ? ' (' + vista(j.mondo.vista) + ')' : '') }; mostra('mappa'); } } catch { /* non e' una mappa */ } }); } catch { /* lascia fare al simulatore */ } return orig(b); };
    } catch { /* origine diversa: resta il caricamento a mano del file */ }
  }
  // Margini di sicurezza (alto, destra, basso, sinistra) come li vede un documento: quello dell'hub o quello dentro la cornice.
  function margini(doc) { const p = doc.createElement('div'); p.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    doc.documentElement.appendChild(p); const c = doc.defaultView.getComputedStyle(p), v = [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map(x => parseFloat(x) || 0); p.remove(); return v; }
  // Di quanto spostare la cornice: in alto sale sotto la barra di quanto il simulatore si scosta gia' da se'; sugli altri lati l'hub aggiunge solo quello che al simulatore manca.
  function scartiCornice(fuori, dentro) { return { su: Math.min(fuori[0], dentro[0]), destra: Math.max(0, fuori[1] - dentro[1]), giu: Math.max(0, fuori[2] - dentro[2]), sinistra: Math.max(0, fuori[3] - dentro[3]) }; }
  Lab.scartiCornice = scartiCornice;
  function paginaSimulatore(build) {
    const sim = S.sim || { ok: false }, motori = sim.motori || [], vecchio = build && motori.includes(build) ? build : '', mondo = S.mondo; S.mondo = null;
    const scegliMotore = () => Lab.menu('Motore del simulatore', [
      { eti: sim.build + ' · attuale' + (vecchio ? '' : ' (in uso)'), icona: 'mappa', fai: () => vai('simulatore') },
      ...motori.map(m => ({ eti: m + (m === vecchio ? ' (in uso)' : ''), icona: 'mappa', fai: () => vai('simulatore/' + m) }))], 'Con lo stesso seme motori diversi possono dare mondi diversi. Quelli precedenti servono a riaprire i mondi fatti allora.');
    const b = barra({ titolo: 'Simulatore di Mappe', sotto: vecchio ? 'Motore ' + vecchio + ', non quello attuale' : "Rokolam's Lab", indietro: () => vai(''),
      azioni: sim.ok && sim.incornicia && motori.length ? h('button.btn.piccolo.nudo', { 'data-motore': '', 'aria-label': 'Scegli il motore del simulatore', onclick: scegliMotore }, 'Motore ' + (vecchio || sim.build).replace(/^20\d\d-\d\d-/, '')) : null });
    if (!sim.ok) return { barra: b, main: h('main', h('div.vuoto', h('h2', 'Il simulatore qui non c\'è'), h('p', 'Aprilo dal PC con «Avvia Rokolams Lab», esporta il mondo in formato JSON (vista Master) e caricalo qui, nella scheda Mappa di un progetto.'), h('div.fila', h('a.btn.pri', { href: '#/story' }, 'Vai al Regista')))) };
    if (!sim.incornicia) { // aperto da file: niente cornice, si apre in una nuova scheda
      return { barra: b, main: h('main', h('div.vuoto', h('h2', 'Apri il simulatore'), h('p', 'Si apre in una nuova scheda. Quando hai il mondo che ti serve, esporta in formato JSON (vista Master) e caricalo nella scheda Mappa del tuo progetto.'), h('div.fila', h('a.btn.pri', { href: sim.url, target: '_blank', rel: 'noopener' }, 'Apri il Simulatore di Mappe', icona('freccia'))))) };
    }
    const striscia = h('div.cattura', { hidden: true, role: 'status' });
    const mostra = cosa => { const zona = S.zona && (cosa === 'zona' || !S.cattura || (cosa !== 'mappa' && S.zona.quando > S.cattura.quando)); if (!zona && !S.cattura) return; striscia.hidden = false;
      striscia.replaceChildren(...(zona ? [h('span', 'Zona esportata: ', h('b', S.zona.nome), '. È pronta per un dungeon.'), h('button.btn.piccolo.pri', { 'data-zona': '', onclick: async () => { const c = S.zona; S.zona = null; striscia.hidden = true; await Lab.DungeonViste.daZona(c.json); } }, 'Crea il dungeon')]
        : [h('span', 'Mappa esportata: ', h('b', S.cattura.nome), '. È pronta per il Regista.'), h('a.btn.piccolo.pri', { href: S.progetti[0] ? '#/p/' + S.progetti[0].id + '/mappa' : '#/story' }, 'Importa')]),
      h('button.tasto', { 'aria-label': 'Nascondi l\'avviso', onclick: () => { striscia.hidden = true; } }, icona('chiudi'))); };
    // Aperto dal progetto: il seme del suo mondo è pronto. Si usa il campo e il bottone del simulatore, come farebbe l'utente.
    // Con la ricetta (file dalla build 24d) il simulatore rigenera il mondo intero da solo e ne controlla l'impronta. Senza, resta il seme.
    const proponi = () => { if (!mondo || mondo.seme == null) return; striscia.hidden = false; const via = () => { striscia.hidden = true; };
      const w = frame.contentWindow, chiudi = () => h('button.tasto', { 'aria-label': 'Nascondi l\'avviso', onclick: via }, icona('chiudi'));
      if (mondo.ricetta && typeof w.riapriMondo === 'function') {
        const dillo = testo => { if (frame.isConnected) { striscia.hidden = false; striscia.replaceChildren(h('span', { 'data-esito': '' }, testo), chiudi()); } };
        dillo('Rigenero il mondo di ' + mondo.titolo + ' (seme ' + mondo.seme + ') con le sue impostazioni…');
        Promise.resolve().then(() => w.riapriMondo(mondo.ricetta)).then(e => dillo(typeof w.ricettaEsito === 'function' ? w.ricettaEsito(e) : e.ok ? 'Mondo ' + e.seme + ' riaperto.' : e.errore)).catch(() => dillo('Non sono riuscito a riaprire il mondo. Il seme è ' + mondo.seme + '.')); return; }
      striscia.replaceChildren(h('span', 'Mondo di ', h('b', mondo.titolo), ': seme ' + mondo.seme + '. Le altre impostazioni sono da rimettere come allora.'),
        h('button.btn.piccolo.pri', { 'data-genera': '', onclick: () => { try { const d = frame.contentDocument, c = d.getElementById('seed'), g = d.getElementById('gen'); c.value = String(mondo.seme); c.dispatchEvent(new frame.contentWindow.Event('input', { bubbles: true })); if (String(c.value) !== String(mondo.seme)) throw 0; g.click(); via(); } catch { avviso('Scrivi tu il seme ' + mondo.seme + ' nel simulatore e premi «Genera nuovo pianeta».', 'errore'); } } }, 'Genera'),
        chiudi()); };
    // web-share: il «Condividi» del visore del simulatore funziona anche dentro la cornice.
    const frame = h('iframe.sim-cornice', { src: vecchio ? 'motori/' + vecchio + '.html' : sim.url, title: 'Simulatore di Mappe', allow: 'web-share; fullscreen; clipboard-write', onload: () => { agganciaCattura(frame, mostra); proponi(); adatta(); try { frame.contentWindow.addEventListener('resize', adatta); } catch { /* origine diversa */ } } });
    // Safe-area: il simulatore si scosta gia' da solo da notch e barra di sistema. Se dentro la cornice vede gli stessi margini
    // dell'hub (Safari li passa alle cornici), la cornice sale sotto la barra dell'hub di quel tanto, cosi' non resta un vuoto doppio;
    // se non li vede, e' l'hub a tenere la cornice dentro i margini. Si misura, non si indovina.
    const adatta = (fuoriFinto, dentroFinto) => { if (!frame.isConnected) return removeEventListener('resize', adatta);
      let fuori = [0, 0, 0, 0], dentro = [0, 0, 0, 0];
      try { fuori = Array.isArray(fuoriFinto) ? fuoriFinto : margini(document); dentro = Array.isArray(dentroFinto) ? dentroFinto : margini(frame.contentDocument); } catch { /* cornice non leggibile: restano gli zeri */ }
      const s = scartiCornice(fuori, dentro);
      frame.style.marginTop = -s.su + 'px'; frame.style.marginBottom = s.giu + 'px'; frame.style.marginLeft = s.sinistra + 'px'; frame.style.marginRight = s.destra + 'px';
      frame.style.width = 'calc(100% - ' + (s.sinistra + s.destra) + 'px)'; frame.style.height = frame.style.minHeight = 'calc(100dvh - var(--barra) - var(--st) - 1px + ' + (s.su - s.giu) + 'px)'; return s; };
    addEventListener('resize', adatta); Lab.adattaCornice = adatta;
    return { barra: b, main: h('main', frame, striscia), classe: 'sim', dopo: () => { mostra(); adatta(); } };
  }

  // ---------- impostazioni ----------
  async function paginaImpostazioni() {
    const uguale = Lab.Cassetto ? await Lab.Cassetto.sezione() : null;
    const spazio = h('p.nota', ''); Archivio.spazio().then(s => { if (s) spazio.textContent = 'Spazio usato su questo dispositivo: ' + (s.usato / 1048576).toFixed(1) + ' MB.'; });
    const main = h('main',
      h('div.testa', h('h1.titolone', 'Impostazioni')),
      Lab.sez('Sul telefono', null,
        h('p.sotto', 'Su iPhone apri l\'indirizzo dell\'hub in Safari, tocca Condividi e poi «Aggiungi alla schermata Home»: si apre a tutto schermo come un\'app. I dati restano nel telefono: ' + (uguale ? 'per averli anche sul computer usa la sezione qui sotto.' : 'usa il backup per spostarli.'))), uguale,
      Lab.sez('Dati', null, spazio,
        h('div.fila', { style: 'margin-top:12px' }, h('a.btn', { href: '#/story' }, 'Progetti e backup'))),
      Lab.sez('Novità della ' + Lab.VERSIONE, null, h('ul.novita', { style: 'margin:0;padding-left:20px;color:var(--testo-2);font-size:14.5px;line-height:1.5' }, (Lab.NOVITA || []).map(x => h('li', { style: 'margin:0 0 7px' }, x)))),
      h('p.versione', { style: 'margin-top:28px;color:var(--testo-3);font-size:12.5px' }, "Rokolam's Lab " + Lab.VERSIONE));
    return { barra: barra({ titolo: 'Impostazioni', sotto: "Rokolam's Lab", indietro: () => Lab.indietro('') }), main };
  }

  // ---------- aggiornamento automatico ----------
  // Si guarda se c'e' una versione nuova all'apertura, quando si torna sull'app e, se resta davanti, ogni mezz'ora. Se nessuno sta facendo qualcosa si ricarica da sola; altrimenti lo dice, e decide chi la usa.
  const Agg = { nato: Date.now(), via: 0, ultimo: 0, toccato: false, OGNI: 30 * 60000, FERMO: 60000 };
  const occupato = () => { const a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || !!document.querySelector('.velo.aperto, .visore, .gd-carta, .su-provando') || document.documentElement.classList.contains('su-provando') || /^(cervello|simulatore)|\/prova$/.test(rotta().join('/')); };
  Lab.occupato = occupato;
  async function ricarica(v) {
    Lab.salvaSubito(); try { sessionStorage.setItem('lab.agg', v); } catch { return; }   // una volta sola per versione: se qualcosa va storto non gira in tondo
    // I file nuovi si chiedono tutti prima di ricaricare: il browser li tiene in tasca dieci minuti, e meta' vecchi e meta' nuovi non vanno d'accordo.
    const pag = await (await fetch('index.html', { cache: 'reload' })).text(), file = [...pag.matchAll(/(?:src|href)="((?:js|css|demo)\/[^"]+)"/g)].map(m => m[1]).concat('js/posti-lavoro.js');
    // Il generatore dei luoghi si carica solo quando serve, quindi non sta in index.html: i suoi file sono in luoghi/elenco.json.
    try { const e = await (await fetch('luoghi/elenco.json', { cache: 'reload' })).json(); file.push(...[...e.js, ...e.css].map(f => 'luoghi/' + f)); } catch { /* si aggiorna alla prossima apertura */ }
    const esiti = await Promise.all(file.map(f => fetch(f, { cache: 'reload' }).then(r => r.ok))); if (!esiti.every(Boolean)) { sessionStorage.removeItem('lab.agg'); return; }
    await new Promise(r => setTimeout(r, 500)); location.reload();
  }
  async function aggiorna(daSola) {
    if (location.protocol === 'file:' || navigator.onLine === false || Date.now() - Agg.ultimo < 20000) return; Agg.ultimo = Date.now();
    try {
      const r = await fetch('js/base.js', { cache: 'no-store' }), v = r.ok && (/Lab\.VERSIONE = '([^']+)'/.exec(await r.text()) || [])[1]; if (!v || v === Lab.VERSIONE) return;
      let fatta; try { fatta = sessionStorage.getItem('lab.agg') === v; } catch { fatta = true; }
      if (daSola && !fatta && !Agg.toccato && !occupato()) return await ricarica(v);
      avviso('È pronta la versione ' + v, '', { eti: 'Aggiorna', fai: () => ricarica(v) });
    } catch { /* senza rete: si riprova la prossima volta */ }
  }
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { Agg.toccato = true; }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { Agg.via = Date.now(); return; } const fermo = Date.now() - Agg.via > Agg.FERMO; if (fermo) Agg.toccato = false; aggiorna(!Agg.toccato); });   // se nessuno ha ancora toccato niente non c'e' lavoro da interrompere
  setInterval(() => { if (!document.hidden) aggiorna(false); }, Agg.OGNI);

  // ---------- avvio ----------
  addEventListener('DOMContentLoaded', () => {
    // ?esempio=master|giocatore apre l'anteprima di stampa dell'esempio senza toccare l'archivio (serve a produrre il PDF dimostrativo).
    const es = new URLSearchParams(location.search).get('esempio');
    if (es) { S.p = creaEsempio(true); S.mini = {}; S.ui = {}; S.master = es !== 'giocatore'; history.replaceState(null, '', location.pathname + location.search + '#/p/p_demo/stampa/' + (S.master ? 'master' : 'giocatore')); }
    try { localStorage.removeItem('lab.ai'); } catch { /* niente da togliere */ }   // la chiave del vecchio connettore AI, che non esiste piu'
    disegna();
    if (!es) { let v; try { v = sessionStorage.getItem('lab.agg'); } catch { /* niente */ } if (v === Lab.VERSIONE) { sessionStorage.removeItem('lab.agg'); setTimeout(() => avviso('Aggiornata alla ' + v), 600); } setTimeout(() => aggiorna(true), 1500); }
    if ('serviceWorker' in navigator && isSecureContext && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
