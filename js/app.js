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
    let pagina;
    try {
      if (r[0] === 'p') { const p = await caricaProgetto(r[1]); if (mio !== giro) return; pagina = p ? Viste.progetto(p, r.slice(2)) : await paginaStory('Progetto non trovato su questo dispositivo.'); }
      else if (r[0] === 'story') pagina = await paginaStory();
      else if (r[0] === 'impostazioni') pagina = paginaImpostazioni();
      else if (r[0] === 'simulatore') { await statoSim(); if (mio !== giro) return; pagina = paginaSimulatore(); }
      else pagina = await paginaHub();
    } catch (e) { console.error(e); pagina = { barra: barra({ titolo: "Rokolam's Lab", indietro: () => vai('') }), main: h('main', h('div.vuoto', h('h2', 'Qualcosa non ha funzionato'), h('p', String(e && e.message || e)), h('div.fila', h('a.btn', { href: '#/' }, 'Torna alla Home')))) }; }
    if (mio !== giro) return;
    document.body.className = [pagina.nav ? 'con-nav' : '', S.master ? 'master' : 'giocatore', pagina.classe || ''].join(' ').trim();
    app.replaceChildren(...[pagina.barra, pagina.main, pagina.nav].filter(Boolean));
    if (!stessaRotta) { S.rottaPrec = S.rottaAtt || ''; S.rottaAtt = chiave; scrollTo(0, 0); } else scrollTo(0, y);
    Lab.cresciTutte();
    if (pagina.dopo) pagina.dopo();
  }
  Lab.ridisegna = () => disegna(true);
  addEventListener('hashchange', () => disegna());
  addEventListener('resize', antirimbalzo(() => Lab.cresciTutte(), 150));

  // ---------- Home dell'hub ----------
  const ARTE_GLOBO = '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="60" cy="60" r="43"/><ellipse cx="60" cy="60" rx="19" ry="43" opacity=".55"/><path d="M17 60h86M24 38h72M24 82h72" opacity=".55"/><path d="M40 44c5-6 13-7 18-3 4 3 9 2 12 6 3 5-1 9-6 10-5 2-6 8-12 9-7 1-9-6-13-9-4-4-3-9 1-13z" fill="currentColor" fill-opacity=".16"/><path d="M72 72c4-2 9-1 11 3s-2 8-6 8-8-6-5-11z" fill="currentColor" fill-opacity=".16"/><circle cx="52" cy="52" r="2.2" fill="currentColor" stroke="none"/><circle cx="79" cy="77" r="1.8" fill="currentColor" stroke="none"/><path d="M52 52q12 14 27 25" stroke-dasharray="2 4"/><path d="M8 78c18 26 78 32 104 -6" opacity=".3" stroke-dasharray="1 5"/></svg>';
  const ARTE_BIVI = '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 60h26"/><circle cx="40" cy="60" r="4.5" fill="currentColor" fill-opacity=".2"/><path d="M44 58C62 50 62 26 84 24"/><path d="M45 60h39"/><path d="M44 62c18 8 18 32 40 34"/><circle cx="96" cy="24" r="11"/><circle cx="96" cy="60" r="11" fill="currentColor" fill-opacity=".16"/><circle cx="96" cy="96" r="11"/><g fill="currentColor" stroke="none" font-family="Georgia, serif" font-size="13" text-anchor="middle"><text x="96" y="28.6">A</text><text x="96" y="64.6">B</text><text x="96" y="100.6">C</text></g><path d="M14 44h14M14 76h10" opacity=".4"/></svg>';

  async function statoSim() {
    if (S.sim !== null) return S.sim;
    if (location.protocol === 'file:') { S.sim = { ok: true, url: '../Simulatore%20Planetario/simulatore-planetario.html', incornicia: false }; return S.sim; }
    try { const r = await fetch('__lab/stato', { cache: 'no-store' }); const j = await r.json(); S.sim = { ok: !!j.simulatore, url: 'simulatore/', incornicia: true }; }
    catch { S.sim = { ok: false, url: null, incornicia: false }; }
    return S.sim;
  }

  async function paginaHub() {
    const [prog, sim] = await Promise.all([elenca(), statoSim()]);
    const ult = prog[0];
    const main = h('main.hub',
      h('div.marchio', h('span.eti', 'Hub Suite'), h('span.eti', { style: 'color:var(--testo-3)' }, 'v' + Lab.VERSIONE)),
      h('h1', "Rokolam's ", h('em', 'Lab')),
      h('p.sotto', 'Mondi da costruire, storie da raccontare. Tutto resta su questo dispositivo.'),
      h('div.filo'),
      h('div.moduli',
        h('a.modulo', { href: '#/simulatore' }, h('span.n', '01'), h('span.arte', { html: ARTE_GLOBO }), h('h2', 'Simulatore di Mappe'), h('p', 'Pianeti, regni, fiumi e guerre generati da un seme. Esporta il mondo in JSON.'),
          h('span.stato', sim.ok ? (/^(localhost|127\.|192\.168\.|10\.|\[::1\])/.test(location.host) || location.protocol === 'file:' ? 'Pronto su questo computer' : 'Pronto, anche sul telefono') : 'Si apre dal computer dove è installato', h('span.apri', 'Apri', icona('freccia')))),
        h('a.modulo', { href: ult ? '#/p/' + ult.id + '/scene' : '#/story' }, h('span.n', '02'), h('span.arte', { html: ARTE_BIVI }), h('h2', 'Story & Sceneggiatura'), h('p', 'Lore, scene a tre strade e continuità, agganciate alla mappa vera.'),
          h('span.stato', ult ? 'Riprendi: ' + ult.titolo : 'Nessun progetto ancora', h('span.apri', ult ? 'Continua' : 'Comincia', icona('freccia'))))),
      h('div.piede',
        prog.length ? h('a', { href: '#/story' }, icona('documento'), 'Tutti i progetti', h('small', prog.length === 1 ? '1 progetto' : prog.length + ' progetti')) : null,
        h('a', { href: '#/impostazioni' }, icona('ingranaggio'), 'Impostazioni', h('small', Lab.AI.attiva() ? 'AI collegata' : 'Modalità locale, senza AI'))),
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
    await Archivio.salvaProgetto(p); avviso('Backup ripristinato: ' + p.titolo); vai('p/' + p.id + '/scene');
  }
  Lab.importaBackup = importaBackup;

  // L'esempio: le prime due scene hanno gia' le tre strade (una scelta), la terza resta da generare, per provarlo di persona.
  function creaEsempio(tutte) {
    const p = Lab.Demo.crea(Lab.DEMO_MAPPA ? JSON.parse(JSON.stringify(Lab.DEMO_MAPPA)) : null);
    p.pdf = { lore: true, mappa: true, immagini: true, alternative: true };
    for (const s of p.scene) if (s.scelta || tutte) { s.rami = Lab.Motore.genera(p, s, 0, true); s.varianti = { A: 0, B: 0, C: 0 }; }
    return p;
  }
  async function caricaEsempio() {
    const esiste = await Archivio.progetto('p_demo');
    if (esiste && !confirm('L\'esempio esiste già. Vuoi riportarlo allo stato iniziale?')) return vai('p/p_demo/scene');
    const p = creaEsempio(false);
    if (S.p && S.p.id === 'p_demo') S.p = null;
    await Archivio.salvaProgetto(p); vai('p/p_demo/scene');
  }
  Lab.caricaEsempio = caricaEsempio;

  async function paginaStory(errore) {
    const prog = await elenca();
    const nome = h('input', { type: 'text', placeholder: 'Titolo del nuovo progetto', 'aria-label': 'Titolo del nuovo progetto', autocomplete: 'off', onkeydown: e => { if (e.key === 'Enter') crea(); } });
    const crea = async () => { const p = nuovoProgetto(nome.value.trim()); await Archivio.salvaProgetto(p); Archivio.proteggi(); vai('p/' + p.id + (S.cattura ? '/mappa' : '/scene')); };
    const main = h('main',
      h('div.testa', h('h1.titolone', 'Progetti'), h('p.sotto', 'Ogni progetto ha la sua Lore, la sua mappa e le sue scene.')),
      errore ? h('div.avvertenza.err', icona('avviso'), errore) : null,
      S.cattura ? h('div.avvertenza', { style: 'background:var(--accento-fondo);color:var(--accento)' }, icona('mappa'), h('span', 'Dal simulatore è pronta una mappa: ', h('b', S.cattura.nome), prog.length ? '. Apri il progetto che deve riceverla.' : '. Crea un progetto qui sotto: la trovi subito nella sua scheda Mappa.')) : null,
      prog.length ? h('div.lista', prog.map(p => h('a.riga', { href: '#/p/' + p.id + (S.cattura ? '/mappa' : '/scene') },
        h('div.corpo', h('b', p.titolo), h('small', [(p.scene || []).length + ((p.scene || []).length === 1 ? ' scena' : ' scene'), (p.lore || []).length + ' schede', p.mappa ? 'mappa del seme ' + p.mappa.fonte.seme : 'senza mappa', Lab.dataBreve(p.aggiornato)].join(' · '))),
        h('span.fine', icona('freccia')))))
        : h('div.vuoto', h('h2', 'Ancora nessun progetto'), h('p', 'Crea il tuo, oppure apri l\'esempio: una piccola campagna già agganciata a una mappa vera, per vedere come funziona.')),
      Lab.sez('Nuovo progetto', null, h('div.fila', h('div.cresce', nome), h('button.btn.pri', { onclick: crea }, icona('piu'), 'Crea'))),
      Lab.sez('Altro', null, h('div.fila',
        h('button.btn', { onclick: caricaEsempio }, icona('stella'), 'Apri l\'esempio'),
        Lab.tastoFile('.btn', '.json,application/json', false, importaBackup, icona('esporta'), 'Ripristina un backup'))));
    return { barra: barra({ titolo: 'Story & Sceneggiatura', sotto: "Rokolam's Lab", indietro: () => vai('') }), main };
  }

  // ---------- simulatore ----------
  // Il simulatore viene mostrato cosi' com'e'. L'hub ascolta soltanto: se l'utente esporta un JSON, lo tiene pronto per Story.
  function agganciaCattura(frame, mostra) {
    try { const w = frame.contentWindow; if (!w || w.__labAgganciato) return; w.__labAgganciato = true;
      const orig = w.URL.createObjectURL.bind(w.URL);
      w.URL.createObjectURL = function (b) { try { if (b && b.type === 'application/json') b.text().then(t => { try { const j = JSON.parse(t); if (Lab.Mappa.eMappaSimulatore(j)) { S.cattura = { json: j, quando: Date.now(), nome: 'seme ' + j.seme + (j.mondo ? ' (' + (j.mondo.vista || '') + ')' : '') }; mostra(); } } catch { /* non e' una mappa */ } }); } catch { /* lascia fare al simulatore */ } return orig(b); };
    } catch { /* origine diversa: resta il caricamento a mano del file */ }
  }
  function paginaSimulatore() {
    const sim = S.sim || { ok: false };
    const b = barra({ titolo: 'Simulatore di Mappe', sotto: "Rokolam's Lab", indietro: () => vai('') });
    if (!sim.ok) return { barra: b, main: h('main', h('div.vuoto', h('h2', 'Il simulatore qui non c\'è'), h('p', 'Aprilo dal PC con «Avvia Rokolams Lab», esporta il mondo in formato JSON (vista Master) e caricalo qui, nella scheda Mappa di un progetto.'), h('div.fila', h('a.btn.pri', { href: '#/story' }, 'Vai a Story')))) };
    if (!sim.incornicia) { // aperto da file: niente cornice, si apre in una nuova scheda
      return { barra: b, main: h('main', h('div.vuoto', h('h2', 'Apri il simulatore'), h('p', 'Si apre in una nuova scheda. Quando hai il mondo che ti serve, esporta in formato JSON (vista Master) e caricalo nella scheda Mappa del tuo progetto.'), h('div.fila', h('a.btn.pri', { href: sim.url, target: '_blank', rel: 'noopener' }, 'Apri il Simulatore di Mappe', icona('freccia'))))) };
    }
    const striscia = h('div.cattura', { hidden: true });
    const mostra = () => { if (!S.cattura) return; striscia.hidden = false; striscia.replaceChildren(h('span', 'Mappa esportata: ', h('b', S.cattura.nome), '. È pronta per Story.'), h('a.btn.piccolo.pri', { href: S.progetti[0] ? '#/p/' + S.progetti[0].id + '/mappa' : '#/story' }, 'Importa')); };
    const frame = h('iframe.sim-cornice', { src: sim.url, title: 'Simulatore di Mappe', onload: () => agganciaCattura(frame, mostra) });
    return { barra: b, main: h('main', striscia, frame), classe: 'sim', dopo: mostra };
  }

  // ---------- impostazioni ----------
  function paginaImpostazioni() {
    const cfg = Lab.AI.leggi();
    const chiave = h('input', { type: 'password', placeholder: 'sk-ant-…', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Chiave API' }); chiave.value = cfg.chiave;
    const modello = h('select', { 'aria-label': 'Modello' }, Lab.AI.MODELLI.map(([v, n]) => h('option', { value: v, selected: v === cfg.modello }, n)));
    const esito = h('p.nota');
    const collega = async (ev) => { const c = { chiave: chiave.value.trim(), modello: modello.value }; if (!c.chiave) return avviso('Incolla prima la tua chiave API.', 'errore');
      const bt = ev.currentTarget; bt.classList.add('attesa'); esito.textContent = 'Provo la connessione…';
      try { const m = await Lab.AI.prova(c); Lab.AI.salva(c); esito.textContent = 'Collegata. Ha risposto ' + m + '.'; avviso('AI collegata'); Lab.ridisegna(); }
      catch (e) { esito.textContent = 'Non collegata: ' + e.message; avviso(e.message, 'errore'); } finally { bt.classList.remove('attesa'); } };
    const spazio = h('p.nota', ''); Archivio.spazio().then(s => { if (s) spazio.textContent = 'Spazio usato su questo dispositivo: ' + (s.usato / 1048576).toFixed(1) + ' MB.'; });
    const main = h('main',
      h('div.testa', h('h1.titolone', 'Impostazioni')),
      Lab.sez('Connetti AI (facoltativo)', null,
        h('p.sotto', Lab.AI.attiva() ? 'AI collegata. Nelle scene trovi anche «Genera con AI» e, sulle immagini, «Analizza con AI».' : 'L\'app funziona per intero senza AI: le tre strade nascono da un motore locale a regole, gratis e senza rete. Se vuoi anche la generazione libera e la lettura delle immagini, collega una tua chiave API Claude.'),
        Lab.campo('Chiave API Claude', chiave), Lab.campo('Modello', modello),
        h('div.fila', { style: 'margin-top:16px' }, h('button.btn.pri', { onclick: collega }, Lab.AI.attiva() ? 'Aggiorna e prova' : 'Collega e prova'),
          Lab.AI.attiva() ? h('button.btn.peri', { onclick: () => { Lab.AI.scollega(); avviso('AI scollegata: torni alla modalità locale'); Lab.ridisegna(); } }, 'Scollega') : null),
        esito,
        h('p.nota', 'La chiave resta solo su questo dispositivo, non entra nei backup e viene inviata soltanto ad api.anthropic.com. L\'uso dell\'AI si paga a consumo sul tuo account Anthropic (Console, voce API keys). Quando generi con l\'AI, Lore, dati della mappa e testo della scena vengono inviati al servizio.')),
      Lab.sez('Sul telefono', null,
        h('p.sotto', 'Su iPhone apri l\'indirizzo dell\'hub in Safari, tocca Condividi e poi «Aggiungi alla schermata Home»: si apre a tutto schermo come un\'app. I dati restano nel telefono: usa il backup per spostarli.')),
      Lab.sez('Dati', null, spazio,
        h('div.fila', { style: 'margin-top:12px' }, h('a.btn', { href: '#/story' }, 'Progetti e backup'))),
      h('p.versione', { style: 'margin-top:28px;color:var(--testo-3);font-size:12.5px' }, "Rokolam's Lab " + Lab.VERSIONE));
    return { barra: barra({ titolo: 'Impostazioni', sotto: "Rokolam's Lab", indietro: () => Lab.indietro('') }), main };
  }

  // ---------- avvio ----------
  addEventListener('DOMContentLoaded', () => {
    // ?esempio=master|giocatore apre l'anteprima di stampa dell'esempio senza toccare l'archivio (serve a produrre il PDF dimostrativo).
    const es = new URLSearchParams(location.search).get('esempio');
    if (es) { S.p = creaEsempio(true); S.mini = {}; S.ui = {}; S.master = es !== 'giocatore'; history.replaceState(null, '', location.pathname + location.search + '#/p/p_demo/stampa/' + (S.master ? 'master' : 'giocatore')); }
    disegna();
    if ('serviceWorker' in navigator && isSecureContext && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
