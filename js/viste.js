// Rokolam's Lab: schermate del progetto (Scene, editor di scena, Lore, Mappa, Esporta).
(function (root) {
  'use strict';
  const Lab = root.Lab, { h, icona, avviso, Archivio, uid, Mappa, Motore } = Lab, S = Lab.S, Viste = Lab.Viste;
  const tocca = () => Lab.tocca(), ridisegna = () => Lab.ridisegna();

  const TIPI = [['mondo', 'Mondo', 'Mondo'], ['fazione', 'Fazione', 'Fazioni'], ['razza', 'Razza', 'Razze'], ['personaggio', 'Personaggio', 'Personaggi'], ['luogo', 'Luogo', 'Luoghi'], ['regola', 'Regola', 'Regole'], ['segreto', 'Segreto del master', 'Segreti'], ['nota', "Nota d'autore", "Note d'autore"]];
  // Segreti e note d'autore sono sempre e solo del master. Una nota, in più, non entra mai in una scena: è un appunto di chi scrive.
  const riservato = tipo => tipo === 'segreto' || tipo === 'nota';
  const tipoNome = t => (TIPI.find(x => x[0] === t) || TIPI[0])[1];
  const eSegreta = c => c.soloMaster || riservato(c.tipo);
  const nuovaScheda = (tipo, nome, extra) => Object.assign({ id: uid('l'), tipo, nome: nome || '', sommario: '', testo: '', segreto: '', voce: '', ruolo: '', eta: '', oggi: '', passato: '', obiettivo: '', collegamenti: [], mappa: null, soloMaster: false, razza: null, madre: null, natura: '', longevita: '', tratti: '' }, extra);
  const titoloScena = (p, s) => s.titolo || (s.momento ? Motore.primaFrase(s.momento, 46) : 'Scena ' + (p.scene.indexOf(s) + 1));
  const base = p => 'p/' + p.id + '/';

  const segna = (el, k) => { if (el) el.dataset.g = k; return el; };   // nome fisso di un pezzo di pagina: lo usa il tutorial (js/guida.js)
  Lab.nuovaScheda = nuovaScheda;
  const copia = o => JSON.parse(JSON.stringify(o));
  const telefono = () => innerWidth < 960;

  // =====================================================================
  //  ELIMINARE, RIPRISTINARE, SELEZIONARE
  // =====================================================================
  // Ogni eliminazione passa di qui: conferma nel foglio, pulizia dei riferimenti, e «Annulla» per qualche secondo.
  const rimetti = (p, foto) => { const v = JSON.parse(foto); for (const k of Object.keys(p)) delete p[k]; Object.assign(p, v); };
  const annullabile = (p, foto, testo, rifai, qui) => avviso(testo, null, { eti: 'Annulla', fai: async () => { rimetti(p, foto); if (rifai) await rifai();
    if (S.p !== p) { await Archivio.salvaProgetto(p); return avviso('Ripristinato'); }
    tocca(); if (qui && location.hash !== qui) location.hash = qui; else ridisegna(); avviso('Ripristinato'); } });
  async function elimina(p, { titolo, testo, ok, fai, fatto, vaiA }) {
    if (!await Lab.conferma({ titolo, testo, ok: ok || 'Elimina' })) return false;
    const foto = JSON.stringify(p), qui = location.hash;
    const rifai = await fai();                                  // restituisce, se serve, come rimettere cio' che sta fuori dal progetto (le immagini)
    const n = Motore.pulisci(p, new Set(Object.keys(S.mini)));
    tocca(); annullabile(p, foto, fatto + (n ? ' · riferimenti aggiornati' : ''), rifai, qui);
    if (vaiA) Lab.vai(vaiA, true); else ridisegna();
    return true;
  }
  // Toglie le immagini dall'archivio e restituisce la funzione che le rimette (serve ad «Annulla»).
  async function togliImmagini(ids) {
    const tenute = [];
    for (const id of ids) { const i = await Archivio.immagine(id); if (i) tenute.push([i, S.mini[id]]); await Archivio.eliminaImmagine(id); delete S.mini[id]; }
    return async () => { for (const [i, m] of tenute) { await Archivio.salvaImmagine(i); S.mini[i.id] = m || { mini: i.mini, nota: i.nota || '', spunti: i.spunti || [], nome: i.nome, descr: i.descr || '' }; } };
  }
  Lab.elimina = elimina; Lab.togliImmagini = togliImmagini;

  const tastoAltro = (nome, apri) => h('button.altro', { 'aria-label': 'Azioni per ' + nome, 'aria-haspopup': 'menu', onclick: e => { e.preventDefault(); e.stopPropagation(); apri(); } }, icona('altro'));
  // Barra della selezione multipla: fissa in basso, sopra la navigazione.
  const barraSel = (n, cosa, azioni, fine) => h('div.barra-sel', { role: 'toolbar', 'aria-label': 'Azioni sugli elementi selezionati' },
    h('b', n ? n + ' ' + (n === 1 ? cosa[0] : cosa[1]) : 'Tocca le righe'), h('span.cresce'), ...azioni, h('button.btn.piccolo', { onclick: fine }, 'Fine'));
  Lab.tastoAltro = tastoAltro; Lab.barraSel = barraSel;

  // Sezione richiudibile: lo stato resta scritto accanto al titolo, cosi' si legge anche da chiusa.
  const PIEGHE = (() => { try { return JSON.parse(localStorage.getItem('lab.pieghe') || '{}'); } catch { return {}; } })();
  function piega(chiave, titolo, stato, aperta, ...figli) {
    const st = h('span.stato', stato || '');
    const d = h('details.sez.piega', { open: chiave in PIEGHE ? PIEGHE[chiave] : (aperta || !telefono()) }, h('summary', h('span.eti', titolo), st, icona('giu', 'p')), h('div.piega-corpo', ...figli));
    d.addEventListener('toggle', () => { if (Lab.Guida.attiva()) { if (d.open) Lab.cresciTutte(d); return; } PIEGHE[chiave] = d.open; try { localStorage.setItem('lab.pieghe', JSON.stringify(PIEGHE)); } catch { /* spazio pieno: pazienza */ } if (d.open) Lab.cresciTutte(d); });
    d.stato = t => { st.textContent = t || ''; };
    return d;
  }

  function duplicaScena(p, s) { const n = copia(s); n.id = uid('s'); n.titolo = titoloScena(p, s) + ' (copia)'; n.immagini = []; p.scene.splice(p.scene.indexOf(s) + 1, 0, n); tocca(); return n; }
  const eliminaScene = (p, scene, vaiA) => { const uno = scene.length === 1;
    return elimina(p, { titolo: uno ? 'Eliminare «' + titoloScena(p, scene[0]) + '»?' : 'Eliminare ' + scene.length + ' scene?',
      testo: 'Spariscono le tre strade, le immagini allegate e i flag che ' + (uno ? 'la scena lasciava' : 'le scene lasciavano') + ' alle successive.',
      fai: async () => { const rifai = await togliImmagini(scene.flatMap(s => s.immagini || [])); const via = new Set(scene.map(s => s.id)); p.scene = p.scene.filter(s => !via.has(s.id)); return rifai; },
      fatto: uno ? 'Scena eliminata' : scene.length + ' scene eliminate', vaiA }); };

  function duplicaScheda(p, c) { const n = copia(c); n.id = uid('l'); n.nome = (c.nome || 'Senza nome') + ' (copia)'; p.lore.push(n);
    for (const id of n.collegamenti || []) { const o = p.lore.find(x => x.id === id); if (o) { o.collegamenti = o.collegamenti || []; if (!o.collegamenti.includes(n.id)) o.collegamenti.push(n.id); } }
    tocca(); return n; }
  const usiScheda = (p, c) => p.scene.filter(s => (s.personaggi || []).includes(c.id) || (s.luogo && s.luogo.t === 'lore' && s.luogo.id === c.id)).length;
  const eliminaSchede = (p, schede, vaiA) => { const uno = schede.length === 1, usi = schede.reduce((a, c) => a + usiScheda(p, c), 0);
    return elimina(p, { titolo: uno ? 'Eliminare la scheda «' + (schede[0].nome || 'senza nome') + '»?' : 'Eliminare ' + schede.length + ' schede?',
      testo: (usi ? (uno ? 'Compare in ' : 'Compaiono in ') + usi + (usi === 1 ? ' scena' : ' scene') + ': lì il riferimento viene tolto, il testo già scritto resta. ' : '') + 'I collegamenti con le altre schede vengono sciolti.',
      fai: () => { const via = new Set(schede.map(c => c.id)); p.lore = p.lore.filter(c => !via.has(c.id)); },
      fatto: uno ? 'Scheda eliminata' : schede.length + ' schede eliminate', vaiA }); };
  const cambiaTipo = (p, schede) => Lab.menu(schede.length === 1 ? 'Sposta «' + (schede[0].nome || 'senza nome') + '» in' : 'Sposta ' + schede.length + ' schede in',
    TIPI.filter(t => S.master || !riservato(t[0])).map(t => ({ eti: t[2], icona: 'lore', fai: () => { for (const c of schede) { c.tipo = t[0]; if (riservato(t[0])) c.soloMaster = true; } tocca(); avviso((schede.length === 1 ? 'Scheda spostata in ' : schede.length + ' schede spostate in ') + t[2]); ridisegna(); } })));

  function nav(p, att) {
    const voce = (r, n, ic) => h('a', { href: '#/' + base(p) + r, 'aria-current': att === r ? 'page' : null, 'data-g': 'nav-' + r }, icona(ic), n);
    return h('nav.schede', { 'aria-label': 'Sezioni del progetto' }, voce('scene', 'Scene', 'scene'), voce('lore', 'Lore', 'lore'), voce('mappa', 'Mappa', 'mappa'), voce('esporta', 'Esporta', 'esporta'));
  }
  const barraP = (p, sotto, indietro, azioni, aiuto) => Lab.barra({ titolo: p.titolo, sotto, indietro: indietro || (() => Lab.vai('story')), vista: true, azioni: [Lab.Guida.tasto(aiuto || sotto.toLowerCase()), azioni] });

  Viste.progetto = (p, r) => {
    const v = r[0] || 'scene';
    if (v === 'scena') { const s = p.scene.find(x => x.id === r[1]); if (s) return vistaScena(p, s); }
    if (v === 'scheda') { const c = p.lore.find(x => x.id === r[1]); if (c) return vistaScheda(p, c); }
    if (v === 'lore') return vistaLore(p);
    if (v === 'mappa') return vistaMappa(p);
    if (v === 'esporta') return vistaEsporta(p);
    if (v === 'stampa') return Lab.Stampa.pagina(p, r[1] === 'giocatore' ? false : true);
    return vistaScene(p);
  };

  // =====================================================================
  //  SCENE
  // =====================================================================
  function nuovaScena(p, extra) {
    const u = p.scene[p.scene.length - 1];
    const s = Object.assign({ id: Lab.Guida.attiva() && p.scene.length === 1 ? 'g_s2' : uid('s'), titolo: '', momento: '', personaggi: u ? [...u.personaggi] : [], luogo: u ? Object.assign({}, u.luogo) : { t: 'libero', id: null, nome: '' }, tono: u ? u.tono : 'teso', flagUsati: null,
      immagini: [], rami: null, scelta: null, variante: 0, esito: '', notaMaster: '', flagSet: [], flagClear: [] }, extra);
    p.scene.push(s); tocca(); return s;
  }
  Lab.nuovaScena = nuovaScena;

  function vistaScene(p) {
    const ui = S.ui, sel = ui.selScene || null;      // sel: insieme degli id scelti quando la selezione multipla e' accesa
    const flag = Motore.flagAttivi(p, null), vis = flag.filter(f => S.master || !f.m);
    const sposta = (i, d) => { const j = i + d; if (j < 0 || j >= p.scene.length) return; [p.scene[i], p.scene[j]] = [p.scene[j], p.scene[i]]; tocca(); ridisegna(); };
    const spostaA = (scene, inizio) => { const via = new Set(scene.map(s => s.id)), resto = p.scene.filter(s => !via.has(s.id)); p.scene = inizio ? [...scene, ...resto] : [...resto, ...scene]; tocca(); ridisegna(); };
    const rinomina = async s => { const v = await Lab.chiedi({ titolo: 'Titolo della scena', valore: s.titolo, ph: titoloScena(p, s) }); if (v == null) return; s.titolo = v.trim(); tocca(); ridisegna(); };
    const menuScena = (s, i) => Lab.menu(titoloScena(p, s), [
      { eti: 'Apri', icona: 'freccia', fai: () => Lab.vai(base(p) + 'scena/' + s.id) },
      { eti: 'Modifica il titolo', icona: 'penna', fai: () => rinomina(s) },
      { eti: 'Duplica', icona: 'copia', fai: () => { duplicaScena(p, s); avviso('Scena duplicata'); ridisegna(); } },
      { eti: "Sposta all'inizio", icona: 'su', spento: i === 0, fai: () => spostaA([s], true) },
      { eti: 'Sposta alla fine', icona: 'giu', spento: i === p.scene.length - 1, fai: () => spostaA([s], false) },
      { eti: 'Seleziona più scene', icona: 'spunta', fai: () => { ui.selScene = new Set([s.id]); ridisegna(); } },
      { eti: 'Elimina', icona: 'cestino', pericolo: true, fai: () => eliminaScene(p, [s]) }], 'Scena ' + (i + 1) + ' di ' + p.scene.length);
    const riga = (s, i) => { const n = (s.flagSet || []).filter(f => S.master || !f.m).length;
      const lm = s.luogo && s.luogo.t === 'mappa' && p.mappa ? Mappa.perId(p.mappa, s.luogo.id) : null, dove = s.luogo && (S.master || !(lm && lm.nascosto)) && s.luogo.nome, tono = (Motore.TONI.find(t => t.id === s.tono) || {}).nome;
      const testi = [h('b', titoloScena(p, s)), h('small', [dove, tono, n ? n + ' flag' : null].filter(Boolean).join(' · ') || 'Da scrivere')];
      if (sel) { const su = sel.has(s.id); return h('button.riga.selez', { role: 'checkbox', 'aria-checked': String(su), onclick: () => { if (su) sel.delete(s.id); else sel.add(s.id); ridisegna(); } }, h('span.casella', su ? icona('spunta', 'p') : null), h('span.corpo', ...testi)); }
      return Lab.pressione(h('div.riga',
        h('span.num', String(i + 1).padStart(2, '0')),
        h('a.corpo', { href: '#/' + base(p) + 'scena/' + s.id, draggable: 'false' }, ...testi),
        h('span.fine', s.scelta ? h('span.lettera', { title: 'Strada scelta' }, s.scelta) : null,
          h('span.sposta', h('button', { 'aria-label': 'Sposta su', disabled: i === 0, onclick: () => sposta(i, -1) }, icona('su')), h('button', { 'aria-label': 'Sposta giù', disabled: i === p.scene.length - 1, onclick: () => sposta(i, 1) }, icona('giu'))),
          tastoAltro(titoloScena(p, s), () => menuScena(s, i)))), () => menuScena(s, i)); };
    const scelte = sel ? p.scene.filter(s => sel.has(s.id)) : [], fine = () => { ui.selScene = null; ridisegna(); };
    const passi = sel ? null : Lab.Guida.primiPassi(p);
    const main = h('main',
      h('div.testa', h('h1.titolone', 'Scene'), h('p.sotto', p.scene.length ? 'In ordine di storia. Ogni scena riceve le conseguenze di quelle prima.' : 'La storia si costruisce un pezzo alla volta.')),
      h('div.fila', h('button.btn.cresce' + (passi ? '' : '.pri'), { onclick: () => { const s = nuovaScena(p); Lab.vai(base(p) + 'scena/' + s.id); } }, icona('piu'), 'Nuova scena'),
        p.scene.length ? h('button.btn', { 'aria-pressed': String(!!sel), onclick: () => { ui.selScene = sel ? null : new Set(); ridisegna(); } }, sel ? 'Fine' : 'Seleziona') : null),
      passi, p.scene.length ? h('div.lista', { style: 'margin-top:20px' }, p.scene.map(riga))
        : passi ? null : h('div.vuoto', h('h2', 'Nessuna scena'), h('p', 'Scrivi cosa sta succedendo, scegli chi c\'è e dove, e fatti proporre tre strade: diretta, tattica, imprevista. Conviene prima mettere due o tre schede nella Lore e caricare una mappa: le proposte si agganciano a quelle.'),
          h('div.fila', h('a.btn', { href: '#/' + base(p) + 'lore' }, 'Apri la Lore'), h('a.btn', { href: '#/' + base(p) + 'mappa' }, 'Apri la Mappa'))),
      p.scene.length && !sel ? h('p.nota', 'Tieni premuta una scena, o tocca i tre puntini, per duplicarla, spostarla o eliminarla.') : null,
      vis.length ? Lab.sez('Continuità: flag attivi adesso', null, h('div.chips', vis.map(f => h('span.tag' + (f.m ? '.m' : ''), f.m ? icona('lucchetto') : null, f.t))), h('p.nota', 'Sono le conseguenze ancora aperte alla fine dell\'ultima scena.')) : null,
      sel ? barraSel(scelte.length, ['scena', 'scene'], [
        h('button.btn.piccolo', { disabled: !scelte.length, onclick: () => Lab.menu('Sposta ' + scelte.length + (scelte.length === 1 ? ' scena' : ' scene'), [{ eti: "All'inizio della storia", icona: 'su', fai: () => spostaA(scelte, true) }, { eti: 'Alla fine della storia', icona: 'giu', fai: () => spostaA(scelte, false) }]) }, 'Sposta'),
        h('button.btn.piccolo.peri', { disabled: !scelte.length, onclick: () => eliminaScene(p, scelte).then(ok => { if (ok) fine(); }) }, icona('cestino', 'p'), 'Elimina')], fine) : null);
    return { barra: barraP(p, 'Scene'), main, nav: nav(p, 'scene'), classe: sel ? 'con-sel' : '' };
  }

  // Elenco dei luoghi tra cui scegliere: mappa, Lore, testo libero.
  function pannelloLuogo(p, suScelta, soloMappa) {
    const q = h('input', { type: 'search', placeholder: soloMappa ? 'Cerca sulla mappa' : 'Cerca o scrivi un luogo', autocomplete: 'off', 'aria-label': 'Cerca un luogo' });
    const esiti = h('div.esiti');
    const riempi = () => { const t = q.value.trim().toLowerCase(), out = [];
      const passa = n => !t || n.toLowerCase().includes(t);
      if (!soloMappa && q.value.trim()) out.push(h('button', { onclick: () => suScelta({ t: 'libero', id: null, nome: q.value.trim() }) }, h('b', 'Usa «' + q.value.trim() + '»'), h('small', 'Luogo libero, non sulla mappa')));
      if (!soloMappa) { const lu = p.lore.filter(c => c.tipo === 'luogo' && (S.master || !eSegreta(c)) && passa(c.nome)); if (lu.length) { out.push(h('div.gruppo.eti', 'Dalla Lore')); for (const c of lu.slice(0, 20)) out.push(h('button', { onclick: () => suScelta({ t: 'lore', id: c.id, nome: c.nome }) }, h('b', c.nome), h('small', c.sommario || 'Scheda luogo'))); } }
      if (p.mappa) { const v = Mappa.voci(p.mappa, S.master).filter(x => x.id[0] === 's' && passa(x.nome)); if (v.length) { out.push(h('div.gruppo.eti', 'Dalla mappa')); for (const x of v.slice(0, 60)) out.push(h('button', { onclick: () => suScelta({ t: 'mappa', id: x.id, nome: x.nome }) }, h('b', x.nome, x.segreto ? ' ' : null, x.segreto ? h('span.tag.m', icona('lucchetto'), 'segreto') : null), h('small', x.sotto))); } }
      if (!out.length) out.push(h('div.gruppo', { style: 'color:var(--testo-3);font-size:14px;padding:14px' }, p.mappa ? 'Nessun luogo con questo nome.' : soloMappa ? 'Nessuna mappa caricata.' : 'Scrivi il nome di un luogo. Con una mappa caricata puoi scegliere tra i suoi insediamenti.'));
      esiti.replaceChildren(...out); };
    q.addEventListener('input', riempi); riempi();
    return h('div.scegli', h('div.cerca', icona('cerca'), q), esiti);
  }
  Lab.pannelloLuogo = pannelloLuogo;

  function editorFlag(lista, suCambio, eti) {
    const box = h('div.flag-edit');
    const dis = () => { box.replaceChildren(...lista.map((f, i) => { const inp = h('input', { type: 'text', 'aria-label': 'Testo del flag', autocomplete: 'off', oninput: () => { f.t = inp.value; suCambio(); } }); inp.value = f.t;
      return h('div.f' + (f.m ? '.m' : ''), inp,
        h('button.se-master', { 'aria-pressed': String(!!f.m), 'aria-label': 'Solo master', title: 'Flag visibile solo al master', onclick: () => { f.m = !f.m; suCambio(); dis(); } }, icona('lucchetto', 'p')),
        h('button', { 'aria-label': 'Togli flag', onclick: () => { const [via] = lista.splice(i, 1); suCambio(); dis(); if ((via.t || '').trim()) avviso('Flag tolto', null, { eti: 'Annulla', fai: () => { lista.splice(Math.min(i, lista.length), 0, via); suCambio(); ridisegna(); } }); } }, icona('chiudi', 'p'))); }),
      h('button.btn.nudo.piccolo', { style: 'justify-self:start', onclick: () => { lista.push({ t: '', m: false }); suCambio(); dis(); box.querySelectorAll('input[type=text]')[lista.length - 1].focus(); } }, icona('piu', 'p'), eti || 'Aggiungi un flag')); };
    dis(); return box;
  }

  function vistaScena(p, s) {
    const idx = p.scene.indexOf(s), ui = S.ui;
    if (ui.scena !== s.id) { ui.scena = s.id; ui.ramo = s.scelta || 'A'; ui.luogo = false; ui.foto = null; ui.nuovoPg = false; }
    s.rami = s.rami || null; s.flagSet = s.flagSet || []; s.flagClear = s.flagClear || []; s.immagini = s.immagini || []; s.personaggi = s.personaggi || [];
    const ereditati = Motore.flagAttivi(p, s.id);
    const pgs = p.lore.filter(c => c.tipo === 'personaggio' && (S.master || !eSegreta(c)));
    // Ogni modifica che sostituisce qualcosa passa di qui: per qualche secondo si puo' annullare.
    const conAnnulla = (testo, fai) => { const foto = JSON.stringify(p), qui = location.hash; fai(); tocca(); annullabile(p, foto, testo, null, qui); ridisegna(); };
    const menuScena = () => Lab.menu(titoloScena(p, s), [
      { eti: 'Duplica', icona: 'copia', fai: () => { Lab.salvaSubito(); const n = duplicaScena(p, s); avviso('Scena duplicata'); Lab.vai(base(p) + 'scena/' + n.id); } },
      s.rami ? { eti: 'Elimina le tre strade', icona: 'chiudi', pericolo: true, fai: () => viaRami() } : null,
      { eti: 'Elimina la scena', icona: 'cestino', pericolo: true, fai: () => eliminaScene(p, [s], base(p) + 'scene') }], 'Scena ' + (idx + 1) + ' di ' + p.scene.length);

    // --- lettura della scena e stato dei quattro pilastri ---
    // Senza una scelta a mano valgono solo le conseguenze che c'entrano con questa scena: stessi personaggi, stesso luogo o stesso argomento.
    const usati = () => s.flagUsati == null ? Motore.flagPertinenti(p, s, ereditati).map(f => f.t) : s.flagUsati, usato = f => usati().includes(f.t);
    const pilastri = h('div.pilastri'), letta = h('div.lettura');
    const selInt = h('select', { 'aria-label': 'Tipo di scena', onchange: () => { s.intento = selInt.value || null; tocca(); aggPil(); } },
      h('option', { value: '' }, 'Automatico: lo legge dal testo'), Motore.INTENTI.map(([id, n]) => h('option', { value: id, selected: s.intento === id }, n)));
    const pLett = piega('lettura', 'Lettura', '', false, letta, Lab.campo('Tipo di scena', selInt, 'di solito basta l\'automatico'));
    let accendiFlag = () => { };
    const aggPil = () => { accendiFlag(); const x = Motore.pilastri(p, s), nf = ereditati.filter(usato).length, ai = Lab.AI.attiva();
      pilastri.replaceChildren(
        h('div' + (x.lore ? '.ok' : ''), h('b', 'Lore'), x.lore ? p.lore.length + ' schede' : 'vuota'),
        h('div' + (x.mappa ? '.ok' : ''), h('b', 'Mappa'), !x.mappa ? 'non caricata' : x.mappaLuogo ? 'luogo agganciato' : 'caricata'),
        h('div' + (nf ? '.ok' : ''), h('b', 'Flag'), nf ? nf + (nf === 1 ? ' attivo' : ' attivi') : 'nessuno'),
        h('div' + (x.input ? '.ok' : ''), h('b', 'Testo'), x.input ? 'scritto' : 'da scrivere'),
        h('div' + (ai ? '.ok' : ''), h('b', 'AI'), ai ? 'attiva' : 'off'));
      if (!x.input) { pLett.stato('scrivi la scena'); letta.replaceChildren(h('p.nota', { style: 'margin-top:0' }, 'Quando scrivi cosa succede, qui vedi come viene letta la scena: che tipo di momento è, se c\'è un conflitto in corso, chi parla con chi.')); return; }
      const L = Motore.lettura(p, s), P = L.protagonista, riga = (k, v) => v ? [h('dt', k), h('dd', v)] : null;
      const stesso = L.intento.nome.toLowerCase() === L.livelloNome.toLowerCase(), daConto = !!(L.conto && L.conto.attivo);
      pLett.stato(stesso ? L.intento.nome : L.intento.nome + ' · ' + L.livelloNome);
      letta.replaceChildren(
        h('div.chips', h('span.tag.a', L.intento.nome + (L.forzato ? ' (scelto da te)' : '')), stesso ? null : h('span.tag' + (L.livello >= 2 ? '.m' : ''), L.livelloNome), h('span.tag', 'epoca ' + L.epoca.nome.toLowerCase())),
        h('dl', riga('Chi', P ? [P.nome, P.eta ? P.eta + ' anni' : null, P.natura || null].filter(Boolean).join(', ') : 'nessun nome riconosciuto'),
          riga('Popolo', P && P.razza ? [P.sottorazza ? P.sottorazza + ' (' + P.razza + ')' : P.razza, P.naturaPopolo ? 'natura ' + P.naturaPopolo : null, P.longevita ? 'longevità ' + P.longevita : null, P.fase ? ({ giovane: 'giovane per i suoi', pieno: 'nel pieno', anziano: 'anziano anche per i suoi' })[P.fase] : null].filter(Boolean).join(' · ') : null),
          riga('Oggi', P && P.oggi), riga('Passato', P && P.passato ? P.passato + ' (memoria, non innesco)' : null),
          riga('Fatto', L.caso ? L.caso.cose.join(', ') : null), riga('Accusato', L.caso && L.caso.accusato ? L.caso.accusato + (L.caso.dice ? ': «' + L.caso.dice + '»' : '') : null),
          riga('Con', L.controparte ? L.controparte.nome + (L.controparte.implicita ? ' (implicita)' : '') : null), riga('Chi è morto', [...L.morti.map(x => x.nome + (x.ora ? '' : ' (tempo fa)')), L.mortoIgnoto ? (L.mortoIgnoto === 'senza nome' ? 'una persona senza nome' : 'la morte ' + L.mortoIgnoto) : null].filter(Boolean).map((x, i, a) => i === a.length - 1 ? x + (L.morti.length ? ' · non parla in scena' : '') : x).join(', ')), riga("C'è anche", L.presenti.length ? L.presenti.join(', ') : null),
          riga('Conto aperto', L.conto ? L.conto.tra.join(' e ') + ': «' + L.conto.fatto + '» (' + L.conto.fonte + ')' + (L.conto.attivo ? '' : ' · resta sullo sfondo') : null), riga('Dove', L.luogo ? L.luogo.nome + (L.luogo.dalTesto ? ' (dal testo)' : '') : null)),
        h('p.nota', L.caso && L.caso.pieno ? 'Nel testo ci sono un fatto, una prova o una spiegazione, e qualcuno a cui chiederne conto: le tre strade usano quegli oggetti, e chi è accusato parla in tutte e tre.' : daConto ? (L.conto.dalleSchede ? 'Tra i due c\'è un conto aperto scritto nelle schede: le tre strade nascono da lì, a parole e senza scontri.' : 'Il testo mette i due davanti a un conto aperto: le tre strade nascono da lì, a parole e senza scontri.')
          : L.livello >= 2 ? 'Nel testo c\'è una minaccia o uno scontro in atto: le strade ne tengono conto.' : 'Nessuna minaccia in atto nel testo: le tre strade restano su parole, cautela e scelte, senza scontri.' + (L.memoria ? ' Il passato citato pesa come sottotesto.' : '')),
        // Parla solo chi ha una scheda Personaggio o è stato scelto: un nome senza scheda viene mostrato qui, con il modo più corto per farlo entrare.
        ...L.senzaScheda.map(n => h('p.nota.senza-scheda', h('span', '«' + n + '» è nel testo ma non ha una scheda Personaggio: in scena non parla.'), ' ',
          h('button.btn.piccolo', { onclick: () => { const c = nuovaScheda('personaggio', n); p.lore.push(c); if (!s.personaggi.includes(c.id)) s.personaggi.push(c.id); tocca(); avviso('Scheda di ' + n + ' creata e messa in scena'); ridisegna(); } }, 'Crea la scheda'))));
    };

    // --- personaggi ---
    const inScena = () => s.personaggi.filter(id => p.lore.some(c => c.id === id)).length;
    const cambiaPg = c => { const i = s.personaggi.indexOf(c.id); if (i >= 0) s.personaggi.splice(i, 1); else s.personaggi.push(c.id); tocca(); accendiFlag(); return i < 0; };
    const menuPg = c => Lab.menu(c.nome || 'Senza nome', [
      { eti: 'Apri la scheda', icona: 'lore', fai: () => Lab.vai(base(p) + 'scheda/' + c.id) },
      { eti: s.personaggi.includes(c.id) ? 'Togli dalla scena' : 'Metti in scena', icona: s.personaggi.includes(c.id) ? 'chiudi' : 'piu', fai: () => { cambiaPg(c); ridisegna(); } },
      { eti: 'Duplica', icona: 'copia', fai: () => { duplicaScheda(p, c); avviso('Scheda duplicata'); ridisegna(); } },
      { eti: 'Elimina dalla Lore', icona: 'cestino', pericolo: true, fai: () => eliminaSchede(p, [c]) }], 'Personaggio');
    const selPg = h('div.chips', pgs.map(c => Lab.pressione(h('button.chip', { 'data-pg': c.id, 'aria-pressed': String(s.personaggi.includes(c.id)), onclick: e => { e.currentTarget.setAttribute('aria-pressed', String(cambiaPg(c))); statoPg(); aggPil(); } }, c.nome || 'Senza nome'), () => menuPg(c))),
      ui.nuovoPg ? null : h('button.chip.tratto', { onclick: () => { ui.nuovoPg = true; ridisegna(); } }, icona('piu'), 'Nuovo'));
    const nuovoPg = ui.nuovoPg ? (() => { const i = h('input', { type: 'text', placeholder: 'Nome del personaggio', autocomplete: 'off', 'aria-label': 'Nome del nuovo personaggio' });
      const ok = () => { const n = i.value.trim(); ui.nuovoPg = false; if (n) { const c = nuovaScheda('personaggio', n); p.lore.push(c); s.personaggi.push(c.id); tocca(); avviso('Personaggio aggiunto alla Lore'); } ridisegna(); };
      i.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); }); setTimeout(() => i.focus(), 30);
      return h('div.fila', { style: 'margin-top:10px' }, h('div.cresce', i), h('button.btn.piccolo.pri', { onclick: ok }, 'Aggiungi')); })() : null;
    const pPg = piega('pg', 'Personaggi in scena', '', false, selPg, nuovoPg, h('p.nota', pgs.length ? 'Tocca per metterlo in scena. Tieni premuto un nome per aprire la scheda, duplicarla o eliminarla.' : 'Nessun personaggio nella Lore: aggiungine uno qui, poi completalo nella scheda.'));
    const statoPg = () => { const n = inScena(); pPg.stato(n ? n + (n === 1 ? ' scelto' : ' scelti') : 'nessuno'); };
    statoPg();

    // --- luogo e tono ---
    const lu = s.luogo || {}, voce = lu.t === 'mappa' && p.mappa ? Mappa.voci(p.mappa, true).find(v => v.id === lu.id) : null;
    const luogoBtn = h('button.luogo-scelto', { 'aria-expanded': String(!!ui.luogo), onclick: () => { ui.luogo = !ui.luogo; ridisegna(); } }, icona('mappa'),
      h('span.corpo', lu.nome ? h('b', lu.nome) : h('b.vuoto-t', 'Scegli dove si svolge'), h('small', !lu.nome ? 'Dalla mappa, dalla Lore o a parole tue' : voce ? voce.sotto : lu.t === 'lore' ? 'Scheda della Lore' : lu.t === 'mappa' ? 'Luogo non più presente sulla mappa' : 'Luogo libero')), icona(ui.luogo ? 'su' : 'giu'));
    const luogoPan = ui.luogo ? pannelloLuogo(p, scelta => { s.luogo = scelta; ui.luogo = false; tocca(); ridisegna(); }) : null;
    const pLuogo = piega('luogo', 'Luogo', lu.nome || 'da scegliere', false, luogoBtn, luogoPan,
      lu.nome ? h('button.btn.nudo.piccolo', { style: 'margin-top:6px;padding-left:0', onclick: () => { s.luogo = { t: 'libero', id: null, nome: '' }; ui.luogo = false; tocca(); ridisegna(); } }, icona('chiudi', 'p'), 'Togli il luogo') : null);

    const nomeTono = () => (Motore.TONI.find(t => t.id === s.tono) || {}).nome || 'da scegliere';
    const toni = h('div.chips', { role: 'radiogroup', 'aria-label': 'Tono della scena' }, Motore.TONI.map(t => h('button.chip', { role: 'radio', 'aria-pressed': String(s.tono === t.id), onclick: e => { s.tono = t.id; toni.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); pTono.stato(nomeTono()); tocca(); } }, t.nome)));
    const pTono = piega('tono', 'Tono', nomeTono(), false, toni);

    // --- flag ereditati ---
    const flagVis = ereditati.filter(f => S.master || !f.m);
    const statoFlag = () => flagVis.filter(usato).length + ' di ' + flagVis.length + (flagVis.length === 1 ? ' attivo' : ' attivi');
    const chipFlag = new Map();
    const pFlag = flagVis.length ? piega('flag', 'Flag ereditati', statoFlag(), false, h('div.chips', flagVis.map(f => { const b = h('button.chip' + (f.m ? '.m' : ''), { 'aria-pressed': String(usato(f)), title: 'Dalla scena: ' + (f.daTitolo || ''), onclick: e => { if (s.flagUsati == null) s.flagUsati = usati(); const i = s.flagUsati.indexOf(f.t); if (i >= 0) s.flagUsati.splice(i, 1); else s.flagUsati.push(f.t); e.currentTarget.setAttribute('aria-pressed', String(i < 0)); tocca(); pFlag.stato(statoFlag()); aggPil(); } }, f.m ? icona('lucchetto') : null, f.t); chipFlag.set(f.t, b); return b; })),
      h('p.nota', 'Conseguenze delle scene precedenti. Si accendono da sole quelle più legate a questa scena per personaggi, luogo o argomento; le altre le accendi o le spegni a mano.')) : null;
    if (pFlag) accendiFlag = () => { const u = new Set(usati()); for (const [t, b] of chipFlag) b.setAttribute('aria-pressed', String(u.has(t))); pFlag.stato(statoFlag()); };

    // --- immagini ---
    const aggiungiFoto = async files => { let n = 0;
      for (const f of files) { try { const im = await Lab.preparaImmagine(f); im.progetto = p.id; im.scena = s.id; await Archivio.salvaImmagine(im); S.mini[im.id] = { mini: im.mini, nota: '', spunti: [], nome: im.nome, descr: '' }; s.immagini.push(im.id); n++; } catch { avviso('Una immagine non è leggibile.', 'errore'); } }
      if (n) { tocca(); Archivio.proteggi(); ridisegna(); } };
    const foto = s.immagini.filter(id => S.mini[id]);
    const togliFoto = id => elimina(p, { titolo: 'Togliere questa immagine?', testo: 'Viene tolta dalla scena e dal dispositivo.', ok: 'Togli',
      fai: async () => { const rifai = await togliImmagini([id]); s.immagini = s.immagini.filter(x => x !== id); if (ui.foto === id) ui.foto = null; return rifai; }, fatto: 'Immagine tolta' });
    const menuFoto = id => Lab.menu(S.mini[id].nota || S.mini[id].nome || 'Immagine', [
      { eti: ui.foto === id ? 'Chiudi' : 'Apri', icona: 'occhio', fai: () => { ui.foto = ui.foto === id ? null : id; ridisegna(); } },
      { eti: 'Modifica la nota', icona: 'penna', fai: () => { ui.foto = id; ridisegna(); setTimeout(() => { const t = document.querySelector('.foto-det textarea'); if (t) t.focus(); }, 80); } },
      { eti: 'Elimina', icona: 'cestino', pericolo: true, fai: () => togliFoto(id) }], 'Immagine di riferimento');
    const fotoGr = h('div.foto', foto.map(id => Lab.pressione(h('button.f', { 'aria-label': 'Apri immagine' + (S.mini[id].nota ? ': ' + S.mini[id].nota : ''), 'aria-expanded': String(ui.foto === id), onclick: () => { ui.foto = ui.foto === id ? null : id; ridisegna(); } }, h('img', { src: S.mini[id].mini, alt: S.mini[id].nota || 'Riferimento visivo', loading: 'lazy', draggable: 'false' }), S.mini[id].spunti.length ? h('span.segno', icona('scintilla')) : null), () => menuFoto(id))),
      Lab.tastoFile('.f.agg', 'image/*', true, aggiungiFoto, icona('foto'), 'Aggiungi'));
    let fotoDet = null;
    if (ui.foto && S.mini[ui.foto]) { const id = ui.foto, m = S.mini[id], grande = h('img', { alt: m.nota || 'Riferimento visivo', src: m.mini, draggable: 'false', role: 'button', tabindex: '0', title: 'Ingrandisci' }); Archivio.immagine(id).then(i => { if (i) grande.src = i.data; });
      const ingrandisci = () => { const im = h('img', { alt: m.nota || 'Riferimento visivo', src: grande.src, draggable: 'false' }); Lab.visore({ titolo: m.nota || m.nome || 'Immagine di riferimento', sotto: (s.titolo || 'Scena') + ' · ' + p.titolo, elemento: im, nomeFile: Lab.nomeFile((m.nome || m.nota || 'immagine').replace(/\.[a-z0-9]+$/i, '')) + '.jpg',
        info: [['Scena', s.titolo || 'Senza titolo'], ['Progetto', p.titolo], m.nome ? ['File', m.nome] : null, m.nota ? ['Nota', m.nota] : null, m.descr ? ['Descrizione', m.descr] : null].filter(Boolean) }); };
      grande.addEventListener('click', ingrandisci); grande.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ingrandisci(); } });
      const agg = async campi => { Object.assign(m, campi); const i = await Archivio.immagine(id); if (i) { Object.assign(i, campi); await Archivio.salvaImmagine(i); } };
      const analizza = async ev => { const bt = ev.currentTarget; bt.classList.add('attesa'); try { const i = await Archivio.immagine(id), r = await Lab.AI.analizzaImmagine(i, p, s); await agg({ descr: r.descrizione, spunti: r.spunti }); avviso('Spunti ricavati dall\'immagine'); ridisegna(); } catch (e) { avviso(e.message, 'errore'); bt.classList.remove('attesa'); } };
      fotoDet = h('div.foto-det', grande, h('div.dentro',
        Lab.area(m.nota, v => { agg({ nota: v }); }, { ph: 'Che cosa mostra? Una riga basta.', aria: 'Nota sull\'immagine' }),
        m.descr ? h('p.nota', m.descr) : null,
        m.spunti.length ? h('div', h('div.eti', { style: 'margin-top:14px' }, 'Spunti ricavati dall\'AI'), h('ul', m.spunti.map(x => h('li', x)))) : null,
        h('div.fila', { style: 'margin-top:14px' },
          h('button.btn.piccolo', { onclick: ingrandisci }, icona('cerca', 'p'), 'Ingrandisci'),
          Lab.AI.attiva() ? h('button.btn.piccolo', { onclick: analizza }, icona('scintilla', 'p'), m.spunti.length ? 'Analizza di nuovo' : 'Analizza con AI') : null,
          h('button.btn.piccolo.peri', { onclick: () => togliFoto(id) }, icona('cestino', 'p'), 'Togli')),
        Lab.AI.attiva() ? null : h('p.nota', 'Resta allegata alla scena come riferimento visivo. Con l\'AI collegata (Impostazioni) puoi anche ricavarne spunti narrativi.'))); }
    const pFoto = piega('foto', 'Immagini di riferimento', foto.length ? foto.length + (foto.length === 1 ? ' allegata' : ' allegate') : 'nessuna', false, fotoGr, fotoDet, foto.length ? h('p.nota', 'Tieni premuta un\'immagine per modificarne la nota o eliminarla.') : null);

    // --- generazione ---
    const haTesto = () => (s.momento || '').trim().length > 0;
    const prima = async () => !(s.rami && (s.scelta || 'ABC'.split('').some(k => s.rami[k] && s.rami[k].modificato)))
      || Lab.conferma({ titolo: 'Sostituire le tre strade?', testo: 'Quelle attuali lasciano il posto alle nuove, comprese le tue modifiche e la scelta fatta. Subito dopo puoi ancora annullare.', ok: 'Sostituisci', pericolo: false });
    const azzera = () => { s.scelta = null; ui.ramo = 'A'; s.flagSet = s.flagSet.filter(f => !f.daRamo); s.flagClear = []; };
    const scorri = () => setTimeout(() => { const cima = document.querySelector('.col-rami .rami'); if (cima && innerWidth < 960) scrollTo({ top: cima.getBoundingClientRect().top + scrollY - 128, behavior: 'smooth' }); }, 60);
    const generaLocale = async () => { if (!haTesto()) return avviso('Scrivi prima cosa sta succedendo.', 'errore'); if (!await prima()) return;
      const fai = () => { s.variante = s.rami ? (s.variante || 0) + 1 : 0; s.rami = Motore.genera(p, s, s.variante, true); s.varianti = { A: s.variante, B: s.variante, C: s.variante }; azzera(); };
      if (s.rami) conAnnulla('Tre strade rigenerate', fai); else { fai(); tocca(); ridisegna(); } scorri(); };
    const generaAI = async ev => { if (!haTesto()) return avviso('Scrivi prima cosa sta succedendo.', 'errore'); if (!await prima()) return; const bt = ev.currentTarget; bt.classList.add('attesa');
      try { const visivi = s.immagini.map(id => S.mini[id]).filter(Boolean).map(m => [m.nota, m.descr, ...(m.spunti || [])].filter(Boolean).join(' · ')).filter(Boolean);
        const nuovi = await Lab.AI.generaRami(p, s, visivi), fotoP = JSON.stringify(p), qui = location.hash, cera = !!s.rami;
        s.rami = nuovi; azzera(); tocca(); if (cera) annullabile(p, fotoP, 'Tre strade scritte dall\'AI', null, qui); else avviso('Tre strade scritte dall\'AI'); ridisegna(); scorri(); }
      catch (e) { avviso(e.message + ' Puoi usare il motore locale.', 'errore'); bt.classList.remove('attesa'); } };
    const viaRami = () => elimina(p, { titolo: 'Eliminare le tre strade?', testo: 'La scena resta, con il suo testo e le immagini. Spariscono le tre proposte, i dialoghi, la scelta fatta e i flag che ne venivano.', fai: () => { s.rami = null; azzera(); }, fatto: 'Strade eliminate' });

    aggPil();
    const colForm = h('div.col-form',
      Lab.campo('Titolo della scena', Lab.testo(s.titolo, v => { s.titolo = v; tocca(); }, { cls: '.grande', ph: 'Scena ' + (idx + 1) })),
      segna(Lab.campo('Cosa sta succedendo in questo momento?', Lab.area(s.momento, v => { s.momento = v; tocca(); aggPil(); }, { cls: '.prosa', righe: 4, ph: 'Due o tre frasi: chi fa cosa, cosa c\'è in gioco. Nomina luoghi, fazioni e personaggi: vengono riconosciuti.' })), 'momento'),
      h('div.pieghe', segna(pLett, 'lettura'), segna(pPg, 'personaggi'), pLuogo, pTono, segna(pFlag, 'ereditati'), pFoto),
      pilastri,
      h('div.genera',
        h('button.btn.pri.largo', { 'data-g': 'genera', onclick: generaLocale }, icona('rigenera'), s.rami ? 'Rigenera le 3 strade' : 'Genera le 3 strade'),
        Lab.AI.attiva() ? h('button.btn.largo', { onclick: generaAI }, icona('scintilla'), 'Genera con AI') : null,
        h('p.nota', { style: 'margin-top:2px' }, Lab.AI.attiva() ? 'La prima usa il motore locale, senza rete. La seconda manda Lore, mappa e scena alla tua AI.' : 'Motore locale: nessuna rete, nessun costo. Incrocia Lore, mappa, flag e il tuo testo. AI facoltativa: spenta.')));

    // --- colonna delle strade ---
    const colRami = h('div.col-rami');
    if (s.rami) {
      const sciogli = k => { if (s.scelta === k) { s.scelta = null; s.flagSet = s.flagSet.filter(f => !f.daRamo); s.flagClear = []; } };
      const scegli = k => { const r = s.rami[k]; s.flagSet = s.flagSet.filter(f => !f.daRamo); s.flagClear = [];
        if (s.scelta === k) { s.scelta = null; avviso('Scelta annullata'); }
        else { s.scelta = k; for (const f of r.set || []) if (f.t.trim()) s.flagSet.push({ t: f.t.trim(), m: !!f.m, daRamo: true }); s.flagClear = [...(r.clear || [])]; avviso('Strada ' + k + ' scelta: flag salvati'); }
        tocca(); ridisegna(); };
      const rigenera = async k => { if (s.rami[k].modificato && !await Lab.conferma({ titolo: 'Sostituire la strada ' + k + '?', testo: 'Contiene tue modifiche. Subito dopo puoi ancora annullare.', ok: 'Sostituisci', pericolo: false })) return;
        conAnnulla('Strada ' + k + ' rigenerata', () => { s.varianti = s.varianti || { A: 0, B: 0, C: 0 }; s.varianti[k] = (s.varianti[k] || 0) + 1; s.rami[k] = Motore.rigeneraUno(p, s, k, s.varianti[k], true); sciogli(k); }); };
      const tabs = h('div.segmento.rami-nav', { role: 'tablist', id: 'rami' }, 'ABC'.split('').map(k => h('button', { role: 'tab', 'aria-selected': String(ui.ramo === k), onclick: () => { ui.ramo = k; colRami.querySelectorAll('.ramo').forEach(e => e.classList.toggle('attivo', e.dataset.k === k)); tabs.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-selected', String('ABC'[i] === k))); Lab.cresciTutte(colRami); const cima = colRami.querySelector('.rami'); if (cima && innerWidth < 960 && cima.getBoundingClientRect().top < 120) scrollTo(0, cima.getBoundingClientRect().top + scrollY - 128); } },
        k + ' · ' + Motore.APPROCCI[k].nome, s.scelta === k ? h('span.scelta-p', { title: 'Scelta' }) : null)));
      const ramo = k => { const r = s.rami[k], seg = () => { r.modificato = true; tocca(); }, ag = r.agganci || {};
        r.set = r.set || []; r.dialoghi = r.dialoghi || [];
        const riga = (eti, v) => h('div' + (v && v.length ? '' : '.no'), h('b', eti), h('span', v && v.length ? v.join(' · ') : 'nessun aggancio'));
        const chiude = ereditati.filter(f => S.master || !f.m);
        // Dialoghi: sempre presenti quando in scena ci sono almeno due voci, e sempre modificabili.
        const dial = h('div.dialoghi'), conta = h('span.stato');
        const disDial = () => { conta.textContent = r.dialoghi.length ? r.dialoghi.length + (r.dialoghi.length === 1 ? ' battuta' : ' battute') : 'nessuna battuta';
          dial.replaceChildren(...r.dialoghi.map((d, i) => h('div.battuta',
            Lab.testo(d.chi, v => { d.chi = v; seg(); }, { cls: '.chi', ph: 'Chi parla', aria: 'Chi parla, battuta ' + (i + 1) + ' della strada ' + k }),
            h('button.x', { 'aria-label': 'Togli la battuta ' + (i + 1) + ' della strada ' + k, onclick: () => { const [via] = r.dialoghi.splice(i, 1); seg(); disDial();
              if ((via.x || '').trim()) avviso('Battuta tolta', null, { eti: 'Annulla', fai: () => { r.dialoghi.splice(Math.min(i, r.dialoghi.length), 0, via); tocca(); ridisegna(); } }); } }, icona('chiudi', 'p')),
            Lab.area(d.x, v => { d.x = v; seg(); }, { cls: '.prosa', righe: 1, ph: 'Che cosa dice', aria: 'Battuta ' + (i + 1) + ' della strada ' + k }))),
            h('div.fila', h('button.btn.nudo.piccolo', { onclick: () => { const n = r.dialoghi.length; r.dialoghi.push({ chi: n >= 2 ? r.dialoghi[n - 2].chi : '', x: '' }); seg(); disDial(); const campi = dial.querySelectorAll('.battuta'), u = campi[campi.length - 1]; if (u) u.querySelector(r.dialoghi[n].chi ? 'textarea' : 'input').focus(); } }, icona('piu', 'p'), 'Aggiungi una battuta'),
              r.dialoghi.length ? null : h('button.btn.nudo.piccolo', { onclick: () => { const d = Motore.rigeneraUno(p, s, k, (s.varianti || {})[k] || s.variante || 0, true).dialoghi || []; if (!d.length) return avviso('Servono almeno due voci in scena: nomina chi parla nel testo.', 'errore'); r.dialoghi = d; seg(); disDial(); Lab.cresciTutte(dial); } }, icona('rigenera', 'p'), 'Proponi i dialoghi')));
          Lab.cresciTutte(dial); };
        disDial();
        return h('article.ramo' + (ui.ramo === k ? '.attivo' : '') + (s.scelta === k ? '.scelto' : ''), { dataset: { k } },
          h('div.capo', h('span.L', k), h('span.eti', Motore.APPROCCI[k].nome + ' · ' + Motore.APPROCCI[k].sotto), Lab.testo(r.titolo, v => { r.titolo = v; seg(); }, { ph: 'Titolo della strada', aria: 'Titolo della strada ' + k })),
          r.postura || r.rischio ? h('dl.postura', r.postura ? [h('dt', 'Postura'), h('dd', r.postura)] : null, r.rischio ? [h('dt', 'Rischio percepito'), h('dd', r.rischio)] : null) : null,
          Lab.area(r.testo, v => { r.testo = v; seg(); }, { cls: '.prosa', righe: 5, ph: 'Scrivi qui questa strada, a parole tue.', aria: 'Testo della strada ' + k }),
          h('section.blocco-dialoghi', { 'aria-label': 'Dialoghi della strada ' + k }, h('div.eti', h('span', icona('dialogo', 'p'), 'Dialoghi'), conta), dial),
          h('div.solo-master', h('div.eti', icona('lucchetto'), 'Solo master'), Lab.area(r.master, v => { r.master = v; seg(); }, { righe: 2, ph: 'Colpi di scena, luoghi segreti, verità dietro le quinte.', aria: 'Note master della strada ' + k })),
          h('div', { style: 'margin-top:18px' }, h('div.eti', 'Conseguenze: flag proposti'), editorFlag(r.set, () => { seg(); if (s.scelta === k) { s.flagSet = s.flagSet.filter(f => !f.daRamo).concat(r.set.filter(f => f.t.trim()).map(f => ({ t: f.t.trim(), m: !!f.m, daRamo: true }))); } })),
          chiude.length ? h('div', { style: 'margin-top:16px' }, h('div.eti', { style: 'margin-bottom:8px' }, 'Flag che questa strada chiude'), h('div.chips', chiude.map(f => h('button.chip' + (f.m ? '.m' : ''), { 'aria-pressed': String((r.clear || []).includes(f.t)), onclick: e => { r.clear = r.clear || []; const i = r.clear.indexOf(f.t); if (i >= 0) r.clear.splice(i, 1); else r.clear.push(f.t); e.currentTarget.setAttribute('aria-pressed', String(i < 0)); if (s.scelta === k) s.flagClear = [...r.clear]; seg(); } }, f.t)))) : null,
          h('div.agganci.se-master', riga('Lore', ag.lore), riga('Mappa', ag.mappa), riga('Flag', ag.flag), riga('Testo', ag.input)),
          h('p.fonte', icona(r.fonte === 'ai' ? 'scintilla' : 'documento'), r.fonte === 'ai' ? 'Scritta dall\'AI' + (r.modello ? ' (' + r.modello + ')' : '') : 'Motore locale', r.modificato ? ' · modificata da te' : ''),
          h('div.azioni', h('button.btn' + (s.scelta === k ? '' : '.pri'), { onclick: () => scegli(k) }, s.scelta === k ? icona('spunta') : null, s.scelta === k ? 'Strada scelta' : 'Scegli la strada ' + k),
            h('button.btn', { 'aria-label': 'Rigenera solo questa strada', title: 'Rigenera solo questa strada (motore locale)', onclick: () => rigenera(k) }, icona('rigenera'))),
          h('button.btn.nudo.piccolo', { style: 'margin-top:6px;padding-left:0', onclick: () => elimina(p, { titolo: 'Svuotare la strada ' + k + '?', testo: 'Titolo, testo, dialoghi, note e flag di questa strada vengono cancellati, per riscriverla da zero.', ok: 'Svuota',
            fai: () => { Object.assign(r, { titolo: '', testo: '', master: '', set: [], clear: [], dialoghi: [], postura: '', rischio: '', agganci: { lore: [], mappa: [], flag: [], input: [] }, fonte: 'locale', modificato: true }); sciogli(k); }, fatto: 'Strada ' + k + ' svuotata' }) }, icona('penna', 'p'), 'Riscrivi da zero'));
      };
      colRami.append(tabs, h('div.rami', ramo('A'), ramo('B'), ramo('C')),
        h('div.fila.fine', { style: 'margin-top:14px' }, h('button.btn.nudo.piccolo.rosso', { onclick: viaRami }, icona('cestino', 'p'), 'Elimina le tre strade')));
    } else {
      colRami.append(h('div.vuoto', { id: 'rami' }, h('h2', 'Tre strade'), h('p', 'A è la via diretta, B quella tattica, C l\'imprevisto. Ognuna nasce dalla scena che hai scritto e cambia postura, rischio e conseguenze; se in scena ci sono almeno due voci, porta con sé i dialoghi. Puoi sceglierne una, modificarla o riscriverla.')));
    }

    // esito e continuita'
    colRami.append(Lab.sez('Esito e continuità', null,
      Lab.campo('Com\'è andata davvero', Lab.area(s.esito, v => { s.esito = v; tocca(); }, { cls: '.prosa', righe: 3, ph: 'Facoltativo: quello che è successo al tavolo o nella tua stesura.' }), 'facoltativo'),
      h('div', { 'data-g': 'lasciati', style: 'margin-top:18px' }, h('div.eti', 'Flag lasciati da questa scena'), editorFlag(s.flagSet, () => tocca()), h('p.nota', 'Le scene successive li ereditano finché una scena non li chiude.')),
      h('div.solo-master', h('div.eti', icona('lucchetto'), 'Nota del master'), Lab.area(s.notaMaster, v => { s.notaMaster = v; tocca(); }, { righe: 2, ph: 'Cosa sai tu e loro no.', aria: 'Nota del master' }))));

    const precedente = p.scene[idx - 1], successiva = p.scene[idx + 1];
    colRami.append(h('div.fila', { style: 'margin-top:30px' },
      precedente ? h('a.btn.piccolo', { href: '#/' + base(p) + 'scena/' + precedente.id }, icona('indietro', 'p'), 'Precedente') : null,
      successiva ? h('a.btn.piccolo', { 'data-g': 'successiva', href: '#/' + base(p) + 'scena/' + successiva.id }, 'Successiva', icona('freccia', 'p')) : h('button.btn.piccolo', { 'data-g': 'successiva', onclick: () => { Lab.salvaSubito(); const n = nuovaScena(p); Lab.vai(base(p) + 'scena/' + n.id); } }, icona('piu', 'p'), 'Scena successiva'),
      h('span.cresce'),
      h('button.btn.piccolo.peri', { onclick: () => eliminaScene(p, [s], base(p) + 'scene') }, icona('cestino', 'p'), 'Elimina')));

    return { barra: barraP(p, 'Scena ' + (idx + 1) + ' di ' + p.scene.length, () => Lab.vai(base(p) + 'scene'), tastoAltro('la scena', menuScena), 'scena'), main: h('main', h('div.scena-griglia', colForm, colRami)), nav: nav(p, 'scene'), classe: 'largo' };
  }

  // =====================================================================
  //  LORE
  // =====================================================================
  function vistaLore(p) {
    const ui = S.ui; ui.loreTipo = ui.loreTipo || 'tutte'; ui.loreQ = ui.loreQ || '';
    const sel = ui.selLore || null;
    const vis = p.lore.filter(c => S.master || !eSegreta(c));
    const lista = h('div.lista');
    const filtrate = () => { const t = ui.loreQ.trim().toLowerCase(); return vis.filter(c => (ui.loreTipo === 'tutte' || c.tipo === ui.loreTipo) && (!t || (c.nome + ' ' + c.sommario).toLowerCase().includes(t))).sort((a, b) => a.nome.localeCompare(b.nome, 'it')); };
    const menuScheda = c => { const usi = usiScheda(p, c);
      return Lab.menu(c.nome || 'Senza nome', [
        { eti: 'Apri', icona: 'freccia', fai: () => Lab.vai(base(p) + 'scheda/' + c.id) },
        { eti: 'Modifica il nome', icona: 'penna', fai: async () => { const v = await Lab.chiedi({ titolo: 'Nome della scheda', valore: c.nome, ph: 'Nome' }); if (v == null) return; c.nome = v.trim(); tocca(); ridisegna(); } },
        { eti: 'Duplica', icona: 'copia', fai: () => { duplicaScheda(p, c); avviso('Scheda duplicata'); ridisegna(); } },
        { eti: 'Sposta in un altro tipo', icona: 'lore', fai: () => cambiaTipo(p, [c]) },
        { eti: 'Seleziona più schede', icona: 'spunta', fai: () => { ui.selLore = new Set([c.id]); ridisegna(); } },
        { eti: 'Elimina', icona: 'cestino', pericolo: true, fai: () => eliminaSchede(p, [c]) }], tipoNome(c.tipo) + (usi ? ' · in ' + usi + (usi === 1 ? ' scena' : ' scene') : '')); };
    const riga = c => { const testi = [h('b', c.nome || 'Senza nome'), h('small.due', c.sommario || 'Scheda da completare')], madreC = c.tipo === 'razza' && c.madre ? p.lore.find(x => x.id === c.madre && x.tipo === 'razza') : null, tag = eSegreta(c) ? h('span.tag.m', icona('lucchetto'), 'master') : h('span.tag', madreC ? 'Sottorazza · ' + madreC.nome : tipoNome(c.tipo));
      if (sel) { const su = sel.has(c.id); return h('button.riga.selez', { role: 'checkbox', 'aria-checked': String(su), onclick: () => { if (su) sel.delete(c.id); else sel.add(c.id); ridisegna(); } }, h('span.casella', su ? icona('spunta', 'p') : null), h('span.corpo', ...testi), h('span.fine', tag)); }
      return Lab.pressione(h('div.riga', { 'data-scheda': c.id }, h('a.corpo', { href: '#/' + base(p) + 'scheda/' + c.id, draggable: 'false' }, ...testi), h('span.fine', tag, tastoAltro(c.nome || 'la scheda', () => menuScheda(c)))), () => menuScheda(c)); };
    const dis = () => { const el = filtrate(); lista.replaceChildren(...(el.length ? el.map(riga) : [h('p.nota', { style: 'padding:18px 2px' }, vis.length ? 'Nessuna scheda corrisponde.' : '')])); };
    const filtri = h('div.chips.scorri', [['tutte', '', 'Tutte'], ...TIPI].filter(t => S.master || !riservato(t[0])).map(t => { const n = t[0] === 'tutte' ? vis.length : vis.filter(c => c.tipo === t[0]).length;
      return h('button.chip', { 'aria-pressed': String(ui.loreTipo === t[0]), onclick: e => { ui.loreTipo = t[0]; filtri.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); dis(); } }, t[2] + (n ? ' ' + n : '')); }));
    const q = h('input', { type: 'search', placeholder: 'Cerca nella Lore', 'aria-label': 'Cerca nella Lore', autocomplete: 'off', oninput: () => { ui.loreQ = q.value; dis(); } }); q.value = ui.loreQ;
    const crea = () => { const tipo = ui.loreTipo === 'tutte' ? 'personaggio' : ui.loreTipo, c = nuovaScheda(tipo, ''); if (riservato(tipo)) c.soloMaster = true; p.lore.push(c); tocca(); Lab.vai(base(p) + 'scheda/' + c.id); };
    const daMappa = () => { let n = 0; const ha = nome => p.lore.some(c => c.nome.toLowerCase() === nome.toLowerCase());
      for (const r of p.mappa.regni) if (!ha(r.nome)) { const cap = p.mappa.luoghi.find(l => l.sid === r.capitale); p.lore.push(nuovaScheda('fazione', r.nome, { sommario: r.profilo + (cap ? ', con capitale a ' + cap.nome : '') + '.', mappa: cap ? cap.id : null })); n++; }
      const conta = (a, r) => a + ' insediamenti e ' + r + (r === 1 ? ' regno' : ' regni') + ' sulla mappa.';
      for (const r of p.mappa.razze) { let madre = p.lore.find(c => c.tipo === 'razza' && c.nome.toLowerCase() === r.razza.toLowerCase());
        if (!madre && !ha(r.razza)) { madre = nuovaScheda('razza', r.razza, { sommario: conta(r.abitati, r.regni) + (r.stile ? ' Vita ' + r.stile.toLowerCase() + '.' : '') + (r.biomaPref ? ' Terra d\'elezione: ' + String(r.biomaPref).toLowerCase() + '.' : ''), longevita: r.longevita ? 'fino a ' + r.longevita + ' anni' : '' }); p.lore.push(madre); n++; }
        for (const s of r.sottorazze || []) if (madre && s.nome.toLowerCase() !== r.razza.toLowerCase() && !ha(s.nome)) { p.lore.push(nuovaScheda('razza', s.nome, { madre: madre.id, natura: Motore.NATURE.some(x => x[0] === s.natura) ? s.natura : '', tratti: s.tratti || '',
          sommario: (s.abitati != null ? conta(s.abitati, s.regni || 0) : '') + (s.culla ? ' Culla: ' + s.culla + '.' : '') })); n++; } }
      tocca(); avviso(n ? n + ' schede create dalla mappa' : 'Le schede dei regni e delle razze ci sono già'); ridisegna(); };
    dis();
    const scelte = sel ? p.lore.filter(c => sel.has(c.id)) : [], fine = () => { ui.selLore = null; ridisegna(); };
    const passi = sel ? null : Lab.Guida.primiPassi(p, true);
    const main = h('main',
      h('div.testa', h('h1.titolone', 'Lore'), h('p.sotto', 'Il mondo in schede collegate. Le scene pescano da qui.')),
      h('div.fila', h('button.btn.cresce' + (passi ? '' : '.pri'), { onclick: crea }, icona('piu'), 'Nuova scheda'), p.mappa ? h('button.btn', { onclick: daMappa, title: 'Crea le schede di regni e razze dalla mappa' }, icona('mappa'), 'Dalla mappa') : null,
        vis.length ? h('button.btn', { 'aria-pressed': String(!!sel), onclick: () => { ui.selLore = sel ? null : new Set(); ridisegna(); } }, sel ? 'Fine' : 'Seleziona') : null), passi,
      vis.length ? h('div', { style: 'margin-top:20px' }, filtri, h('div.cerca', { style: 'margin:10px 0 14px' }, icona('cerca'), q), lista,
        sel ? null : h('p.nota', 'Tieni premuta una scheda, o tocca i tre puntini, per duplicarla, spostarla o eliminarla.'))
        : h('div.vuoto', h('h2', 'La Lore è vuota'), h('p', 'Comincia da poco: un personaggio con il suo modo di parlare, una fazione che vuole qualcosa, una regola del mondo. Bastano tre schede perché le scene abbiano materiale vero.')),
      sel ? barraSel(scelte.length, ['scheda', 'schede'], [
        h('button.btn.piccolo', { onclick: () => { for (const c of filtrate()) sel.add(c.id); ridisegna(); } }, 'Tutte'),
        h('button.btn.piccolo', { disabled: !scelte.length, onclick: () => cambiaTipo(p, scelte) }, 'Sposta'),
        h('button.btn.piccolo.peri', { disabled: !scelte.length, onclick: () => eliminaSchede(p, scelte).then(ok => { if (ok) fine(); }) }, icona('cestino', 'p'), 'Elimina')], fine) : null);
    return { barra: barraP(p, 'Lore'), main, nav: nav(p, 'lore'), classe: sel ? 'con-sel' : '' };
  }

  function vistaScheda(p, c) {
    if (!S.master && eSegreta(c)) return { barra: barraP(p, 'Lore', () => Lab.vai(base(p) + 'lore')), nav: nav(p, 'lore'), main: h('main', h('div.vuoto', h('h2', 'Scheda riservata'), h('p', 'Questa scheda è solo per il master. Torna alla vista Master per aprirla.'))) };
    const ui = S.ui; if (ui.scheda !== c.id) { ui.scheda = c.id; ui.collega = false; ui.luogoM = false; }
    c.collegamenti = c.collegamenti || [];
    const per = c.tipo === 'personaggio', rz = c.tipo === 'razza';
    // razze e sottorazze: una razza che ha già sottorazze non può diventare a sua volta sottorazza
    const razze = p.lore.filter(x => x.tipo === 'razza' && x !== c && (S.master || !eSegreta(x))).sort((a, b) => a.nome.localeCompare(b.nome, 'it')), madri = razze.filter(x => !x.madre), figlie = rz ? p.lore.filter(x => x.tipo === 'razza' && x.madre === c.id) : [];
    const madreDi = x => x.madre ? p.lore.find(y => y.id === x.madre && y.tipo === 'razza') : null;
    const selMadre = rz ? h('select', { 'aria-label': 'Razza madre', disabled: figlie.length > 0, onchange: () => { c.madre = selMadre.value || null; tocca(); ridisegna(); } }, h('option', { value: '', selected: !c.madre }, 'Nessuna: è una razza principale'), madri.map(x => h('option', { value: x.id, selected: x.id === c.madre }, 'Sottorazza di ' + (x.nome || 'Senza nome')))) : null;
    const selRazza = per ? h('select', { 'aria-label': 'Razza o sottorazza', onchange: () => { c.razza = selRazza.value || null; tocca(); ridisegna(); } }, h('option', { value: '', selected: !c.razza }, 'Non indicata'),
      madri.flatMap(m => [m, ...razze.filter(x => x.madre === m.id)]).concat(razze.filter(x => x.madre && !madri.some(m => m.id === x.madre))).map(x => h('option', { value: x.id, selected: x.id === c.razza }, (madreDi(x) ? madreDi(x).nome + ' › ' : '') + (x.nome || 'Senza nome')))) : null;
    const popC = per ? Motore.popolo(p.lore, c) : null;
    const legate = c.collegamenti.map(id => p.lore.find(x => x.id === id)).filter(Boolean);
    const stacca = o => { c.collegamenti = c.collegamenti.filter(x => x !== o.id); o.collegamenti = (o.collegamenti || []).filter(x => x !== c.id); tocca(); ridisegna(); };
    const attacca = o => { if (!c.collegamenti.includes(o.id)) c.collegamenti.push(o.id); o.collegamenti = o.collegamenti || []; if (!o.collegamenti.includes(c.id)) o.collegamenti.push(c.id); ui.collega = false; tocca(); ridisegna(); };
    let pan = null;
    if (ui.collega) { const q = h('input', { type: 'search', placeholder: 'Cerca una scheda da collegare', autocomplete: 'off', 'aria-label': 'Cerca una scheda' }), es = h('div.esiti');
      const f = () => { const t = q.value.trim().toLowerCase(), el = p.lore.filter(o => o !== c && !c.collegamenti.includes(o.id) && (!t || o.nome.toLowerCase().includes(t))).slice(0, 40);
        es.replaceChildren(...(el.length ? el.map(o => h('button', { onclick: () => attacca(o) }, h('b', o.nome || 'Senza nome'), h('small', tipoNome(o.tipo)))) : [h('div.gruppo', { style: 'color:var(--testo-3);font-size:14px;padding:14px' }, 'Nessuna scheda da collegare.')])); };
      q.addEventListener('input', f); f(); pan = h('div.scegli', h('div.cerca', icona('cerca'), q), es); }
    const voceM = c.mappa && p.mappa ? Mappa.voci(p.mappa, true).find(v => v.id === c.mappa) : null;
    const compare = p.scene.filter(s => (s.personaggi || []).includes(c.id) || (s.luogo && s.luogo.t === 'lore' && s.luogo.id === c.id));
    const tipoSel = h('select', { 'aria-label': 'Tipo di scheda', onchange: () => { c.tipo = tipoSel.value; if (riservato(c.tipo)) c.soloMaster = true; tocca(); ridisegna(); } }, TIPI.filter(t => S.master || !riservato(t[0]) || t[0] === c.tipo).map(t => h('option', { value: t[0], selected: t[0] === c.tipo }, t[1])));
    const duplica = () => { Lab.salvaSubito(); const n = duplicaScheda(p, c); avviso('Scheda duplicata'); Lab.vai(base(p) + 'scheda/' + n.id); };
    const menuScheda = () => Lab.menu(c.nome || 'Senza nome', [
      { eti: 'Duplica', icona: 'copia', fai: duplica },
      { eti: 'Sposta in un altro tipo', icona: 'lore', fai: () => cambiaTipo(p, [c]) },
      { eti: 'Elimina', icona: 'cestino', pericolo: true, fai: () => eliminaSchede(p, [c], base(p) + 'lore') }], tipoNome(c.tipo));
    let nNat = null; const maiuscola = t => t ? t[0].toUpperCase() + t.slice(1) : t;
    const main = h('main',
      Lab.campo('Nome', Lab.testo(c.nome, v => { c.nome = v; tocca(); }, { cls: '.grande', ph: per ? 'Nome del personaggio' : 'Nome' })),
      Lab.campo('Tipo', tipoSel),
      c.tipo === 'nota' ? h('p.nota', { style: 'margin-top:0' }, "Appunti per te: una nota d'autore non entra mai nelle scene, nei dialoghi né nel testo passato all'AI, e i giocatori non la vedono. Usala per le cose non ancora decise.") : null,
      Lab.campo('In una frase', Lab.area(c.sommario, v => { c.sommario = v; tocca(); }, { righe: 2, ph: per ? 'Chi è, in una riga.' : c.tipo === 'nota' ? 'La cosa da decidere, in una riga.' : 'L\'essenziale, in una riga. È la frase che entra nelle scene.' }), c.tipo === 'nota' ? 'resta fuori dalle scene' : 'entra nelle scene'),
      per ? Lab.campo('Ruolo', Lab.testo(c.ruolo, v => { c.ruolo = v; tocca(); }, { ph: 'Cosa sa fare, che posto occupa' })) : null,
      per ? Lab.campo('Razza o sottorazza', selRazza, razze.length ? (popC ? [popC.naturaNome ? 'natura ' + popC.naturaNome.toLowerCase() : null, popC.longevita ? 'longevità ' + popC.longevita : null].filter(Boolean).join(' · ') || 'dalle schede Razza' : 'dalle schede Razza') : 'crea prima una scheda di tipo Razza') : null,
      per ? Lab.campo('Età', Lab.testo(c.eta, v => { c.eta = v; tocca(); }, { ph: 'Per esempio: 130 anni' }), popC && popC.vita ? 'si legge sulla vita del suo popolo (' + popC.vita + ' anni)' : 'se conta') : null,
      rz ? Lab.campo('Razza madre', selMadre, figlie.length ? 'ha ' + figlie.length + (figlie.length === 1 ? ' sottorazza' : ' sottorazze') + ': resta razza principale' : 'scegline una per farne una sottorazza') : null,
      rz ? h('div.campo', h('span', 'Natura', h('small', '  dove questo popolo è a casa' + (!c.natura && madreDi(c) && madreDi(c).natura ? ': eredita «' + madreDi(c).natura + '» dalla razza madre' : ''))),
        h('div.chips', Motore.NATURE.map(x => h('button.chip', { 'aria-pressed': String(c.natura === x[0]), title: x[2], onclick: e => { c.natura = c.natura === x[0] ? '' : x[0]; tocca(); e.currentTarget.parentNode.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget && !!c.natura))); nNat.textContent = c.natura ? maiuscola(x[2]) + '.' : ''; } }, x[1]))),
        nNat = h('p.nota', c.natura ? maiuscola((Motore.NATURE.find(x => x[0] === c.natura) || [])[2] || '') + '.' : '')) : null,
      rz ? Lab.campo('Longevità', Lab.testo(c.longevita, v => { c.longevita = v; tocca(); }, { ph: 'Per esempio: fino a 700 anni' }), !c.longevita && madreDi(c) && madreDi(c).longevita ? 'eredita: ' + madreDi(c).longevita : 'dà il peso all\'età dei personaggi') : null,
      rz ? Lab.campo('Tratti', Lab.area(c.tratti, v => { c.tratti = v; tocca(); }, { righe: 2, ph: 'Usi, mestieri, che cosa li distingue.' })) : null,
      rz && figlie.length ? h('div.campo', h('span', 'Sottorazze'), h('div.chips', figlie.map(o => h('a.chip.on', { href: '#/' + base(p) + 'scheda/' + o.id, style: 'text-decoration:none' }, o.nome || 'Senza nome')))) : null,
      per ? Lab.campo('Oggi', Lab.area(c.oggi, v => { c.oggi = v; tocca(); }, { righe: 2, ph: 'Che cosa fa adesso, a che cosa si dedica.' }), 'il presente guida le scene') : null,
      per ? Lab.campo('Passato', Lab.area(c.passato, v => { c.passato = v; tocca(); }, { righe: 2, ph: 'Che cosa è stato: guerre, mestieri, colpe.' }), 'resta memoria e sottotesto, non accende scontri') : null,
      per ? segna(Lab.campo('Tono di voce', Lab.area(c.voce, v => { c.voce = v; tocca(); }, { righe: 2, ph: 'Come parla: ritmo, parole ricorrenti, cosa non dice mai.' })), 'carattere') : null,
      per ? segna(Lab.campo('Obiettivo', Lab.area(c.obiettivo, v => { c.obiettivo = v; tocca(); }, { righe: 2, ph: 'Cosa vuole adesso.' })), 'carattere') : null,
      Lab.campo('Dettagli', Lab.area(c.testo, v => { c.testo = v; tocca(); }, { cls: '.prosa', righe: 4, ph: 'Tutto il resto: storia, aspetto, rapporti.' })),
      h('div.solo-master', { 'data-g': 'segreto' }, h('div.eti', icona('lucchetto'), 'Segreto, solo master'), Lab.area(c.segreto, v => { c.segreto = v; tocca(); }, { righe: 2, ph: 'Quello che i giocatori non devono sapere.', aria: 'Segreto' }),
        h('label.spunta', (() => { const i = h('input', { type: 'checkbox', checked: !!c.soloMaster, disabled: riservato(c.tipo), onchange: () => { c.soloMaster = i.checked; tocca(); } }); return i; })(), h('span', 'Tutta la scheda è solo per il master', h('small', 'Sparisce dalla vista Giocatore e dal PDF dei giocatori.')))),
      Lab.sez('Schede collegate', h('button', { onclick: () => { ui.collega = !ui.collega; ridisegna(); } }, ui.collega ? 'Chiudi' : 'Collega'),
        legate.length ? h('div.chips', legate.map(o => h('span.chip' + (eSegreta(o) ? '.m' : '.on'), h('a', { href: '#/' + base(p) + 'scheda/' + o.id, style: 'color:inherit;text-decoration:none' }, o.nome || 'Senza nome'), h('button.x', { 'aria-label': 'Scollega ' + o.nome, onclick: () => stacca(o) }, icona('chiudi'))))) : h('p.nota', { style: 'margin-top:0' }, 'Nessun collegamento. I collegamenti dicono al motore chi sta con chi.'), pan),
      p.mappa ? Lab.sez('Sulla mappa', c.mappa ? h('button', { onclick: () => { c.mappa = null; tocca(); ridisegna(); } }, 'Stacca') : null,
        h('button.luogo-scelto', { 'aria-expanded': String(!!ui.luogoM), onclick: () => { ui.luogoM = !ui.luogoM; ridisegna(); } }, icona('mappa'), h('span.corpo', voceM ? h('b', voceM.nome) : h('b.vuoto-t', 'Aggancia a un luogo della mappa'), h('small', voceM ? voceM.sotto : 'Le scene con questa scheda useranno i dati di quel luogo')), icona(ui.luogoM ? 'su' : 'giu')),
        ui.luogoM ? pannelloLuogo(p, sc => { c.mappa = sc.id; ui.luogoM = false; tocca(); ridisegna(); }, true) : null) : null,
      compare.length ? Lab.sez('Compare in', null, h('div.lista', compare.map(s => h('a.riga', { href: '#/' + base(p) + 'scena/' + s.id, style: 'min-height:52px' }, h('span.num', String(p.scene.indexOf(s) + 1).padStart(2, '0')), h('div.corpo', h('b', titoloScena(p, s))))))) : null,
      h('div.fila.fine', { style: 'margin-top:30px' }, h('button.btn.piccolo', { onclick: duplica }, icona('copia', 'p'), 'Duplica'), h('button.btn.piccolo.peri', { onclick: () => eliminaSchede(p, [c], base(p) + 'lore') }, icona('cestino', 'p'), 'Elimina scheda')));
    return { barra: barraP(p, tipoNome(c.tipo), () => Lab.vai(base(p) + 'lore'), tastoAltro('la scheda', menuScheda), 'scheda'), main, nav: nav(p, 'lore') };
  }

  // =====================================================================
  //  MAPPA
  // =====================================================================
  const COL = ['#17232f', '#66745a', '#8d8a78', '#cdd5d8', '#ad9a6c', '#46614a'];
  function disegnaMappa(cv, M, master, sel) {
    const W = cv.width, H = cv.height, x = cv.getContext('2d'), mk = M.maschera, u = W / 520;
    x.fillStyle = COL[0]; x.fillRect(0, 0, W, H);
    if (mk) { const sx = W / mk.w, sy = H / mk.h; for (let j = 0; j < mk.h; j++) for (let i = 0; i < mk.w; i++) { const c = mk.d.charCodeAt(j * mk.w + i) - 48; if (c > 0) { x.fillStyle = COL[c] || COL[1]; x.fillRect(Math.floor(i * sx), Math.floor(j * sy), Math.ceil(sx), Math.ceil(sy)); } } }
    const px = (lat, lon) => [(lon + 180) / 360 * W, (90 - lat) / 180 * H];
    x.strokeStyle = '#6fb1d6'; x.lineWidth = 1.5 * u; x.lineJoin = 'round';
    for (const f of M.fiumi) { x.beginPath(); let prec = null; for (const [la, lo] of f.pts) { const [a, b] = px(la, lo); if (prec && Math.abs(a - prec) > W / 2) x.moveTo(a, b); else if (prec == null) x.moveTo(a, b); else x.lineTo(a, b); prec = a; } x.stroke(); }
    x.strokeStyle = '#e0634f'; x.lineWidth = 1.7 * u; const q = 3.6 * u; for (const c of M.conflitti) for (const b of c.battaglie) { const [a, d] = px(b.lat, b.lon); x.beginPath(); x.moveTo(a - q, d - q); x.lineTo(a + q, d + q); x.moveTo(a + q, d - q); x.lineTo(a - q, d + q); x.stroke(); }
    for (const l of M.luoghi) { if (l.nascosto && !master) continue; const [a, b] = px(l.lat, l.lon);
      if (l.tipo === 'cave') { const r = 5 * u; x.fillStyle = '#11161b'; x.beginPath(); x.moveTo(a, b - r - 2 * u); x.lineTo(a + r + 2 * u, b); x.lineTo(a, b + r + 2 * u); x.lineTo(a - r - 2 * u, b); x.closePath(); x.fill(); x.fillStyle = '#e8b85a'; x.beginPath(); x.moveTo(a, b - r); x.lineTo(a + r, b); x.lineTo(a, b + r); x.lineTo(a - r, b); x.closePath(); x.fill(); }
      else if (l.tipo === 'ruin') { const r = 3 * u; x.strokeStyle = '#11161b'; x.lineWidth = 3.6 * u; x.strokeRect(a - r, b - r, 2 * r, 2 * r); x.strokeStyle = '#e9e4d6'; x.lineWidth = 1.5 * u; x.strokeRect(a - r, b - r, 2 * r, 2 * r); }
      else { const r = (l.capitale ? 5 : l.tipo === 'city' ? 3.8 : 2.6) * u; x.fillStyle = '#11161b'; x.beginPath(); x.arc(a, b, r + 1.6 * u, 0, 7); x.fill(); x.fillStyle = '#f3efe4'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); if (l.capitale) { x.fillStyle = '#11161b'; x.beginPath(); x.arc(a, b, 1.9 * u, 0, 7); x.fill(); } } }
    if (sel && sel.lat != null) { const [a, b] = px(sel.lat, sel.lon); x.strokeStyle = '#69d9c0'; x.lineWidth = 2.6 * u; x.beginPath(); x.arc(a, b, 13 * u, 0, 7); x.stroke(); }
  }
  Lab.disegnaMappa = disegnaMappa;

  async function caricaMappa(p, json, nome) {
    let M; try { M = Mappa.importa(json, nome); } catch (e) { return avviso(e.message, 'errore'); }
    const c = Mappa.conteggi(M), detto = 'Mappa importata: ' + c.regni + ' regni, ' + (c.insediamenti + c.rovine + c.caverne) + ' luoghi';
    if (!p.mappa) { p.mappa = M; S.ui.mappaSel = null; tocca(); avviso(detto); return ridisegna(); }
    if (!await Lab.conferma({ titolo: 'Sostituire la mappa?', testo: 'Quella attuale (seme ' + p.mappa.fonte.seme + ') lascia il posto a questa (seme ' + M.fonte.seme + '). Scene e schede agganciate a luoghi che non esistono più restano, ma senza aggancio.', ok: 'Sostituisci', pericolo: false })) return;
    const foto = JSON.stringify(p), qui = location.hash; p.mappa = M; S.ui.mappaSel = null; const n = Motore.pulisci(p, new Set(Object.keys(S.mini)));
    tocca(); annullabile(p, foto, detto + (n ? ' · agganci aggiornati' : ''), null, qui); ridisegna();
  }
  async function scegliMappa(p, files) { const f = files && files[0]; if (!f) return; let j; try { j = JSON.parse(await Lab.leggiTesto(f)); } catch { return avviso('Il file non è un JSON valido.', 'errore'); } await caricaMappa(p, j, f.name); }

  function vistaMappa(p) {
    const M = p.mappa, ui = S.ui;
    const catturata = S.cattura ? h('div.avvertenza', { style: 'background:var(--accento-fondo);color:var(--accento)' }, icona('mappa'), h('span', { style: 'flex:1' }, 'Dal simulatore è appena uscita una mappa: ', h('b', S.cattura.nome), '.'), h('button.btn.piccolo.pri', { onclick: async () => { const c = S.cattura; S.cattura = null; await caricaMappa(p, c.json, 'dal simulatore, ' + c.nome); } }, 'Importa')) : null;
    if (!M) return { barra: barraP(p, 'Mappa'), nav: nav(p, 'mappa'), main: h('main', h('div.testa', h('h1.titolone', 'Mappa')), catturata,
      h('div.vuoto', h('h2', 'Nessuna mappa caricata'), h('p', 'Nel Simulatore di Mappe genera il mondo, scegli il formato «JSON Master» (leggero, con nazioni, regioni e fazioni) oppure «JSON», vista «Master», poi esporta. Carica qui quel file: insediamenti, fiumi, rovine, caverne segrete e guerre diventano agganci per le scene.'),
        h('div.fila', Lab.tastoFile('.btn.pri', '.json,application/json', false, f => scegliMappa(p, f), icona('esporta'), 'Carica il JSON'), h('a.btn', { href: '#/simulatore' }, 'Apri il simulatore')))) };

    ui.mappaGr = ui.mappaGr || 'insediamenti'; ui.mappaQ = ui.mappaQ || '';
    const c = Mappa.conteggi(M), voci = Mappa.voci(M, S.master);
    const cv = h('canvas', { width: 1200, height: 600, role: 'img', 'aria-label': 'Mappa del mondo con i luoghi importati' });
    const lista = h('div.lista');
    const selVoce = () => voci.find(v => v.id === ui.mappaSel) || null;
    const ridis = () => disegnaMappa(cv, M, S.master, selVoce());
    const GR = [['insediamenti', 'Insediamenti'], ['rovine', 'Rovine'], ['caverne', 'Caverne segrete'], ['regioni', 'Regioni'], ['fazioni', 'Fazioni'], ['fiumi', 'Fiumi'], ['conflitti', 'Guerre'], ['risorse', 'Risorse'], ['toponimi', 'Toponimi']].filter(g => voci.some(v => v.gruppo === g[0]));
    const dis = () => { const t = ui.mappaQ.trim().toLowerCase(), el = voci.filter(v => (t ? (v.nome + ' ' + v.sotto).toLowerCase().includes(t) : v.gruppo === ui.mappaGr));
      lista.replaceChildren(...(el.length ? el.flatMap(v => { const aperta = ui.mappaSel === v.id, out = [h('button.riga', { 'aria-expanded': String(aperta), dataset: { id: v.id }, onclick: () => { ui.mappaSel = aperta ? null : v.id; dis(); ridis(); } }, h('div.corpo', h('b', v.nome), h('small', v.sotto)), h('span.fine', v.segreto ? h('span.tag.m', icona('lucchetto'), 'segreto') : null, icona(aperta ? 'su' : 'giu')))];
        if (aperta) { const sc = Mappa.scheda(M, v.id, S.master); out.push(h('div.scheda-luogo', sc ? h('dl', sc.righe.flatMap(([k, val]) => [h('dt', k), h('dd' + (k === 'Segreto' ? '.m' : ''), val)])) : h('p.nota', v.sotto),
          v.id[0] === 's' ? h('div.fila', h('button.btn.piccolo.pri', { onclick: () => { const s = Lab.nuovaScena(p, { luogo: { t: 'mappa', id: v.id, nome: v.nome }, personaggi: [] }); Lab.vai(base(p) + 'scena/' + s.id); } }, icona('piu', 'p'), 'Nuova scena qui'),
            h('button.btn.piccolo', { onclick: () => { let k = p.lore.find(x => x.mappa === v.id && x.tipo === 'luogo'); if (!k) { const l = Mappa.perId(M, v.id); k = nuovaScheda('luogo', v.nome, { sommario: l.descr ? l.descr[0].toUpperCase() + l.descr.slice(1) + '.' : '', mappa: v.id, soloMaster: !!l.nascosto }); p.lore.push(k); tocca(); } Lab.vai(base(p) + 'scheda/' + k.id); } }, icona('lore', 'p'), 'Scheda nella Lore'),
            Lab.DungeonViste ? h('button.btn.piccolo', { onclick: () => Lab.DungeonViste.daLuogo(p, Mappa.perId(M, v.id)) }, icona('mappa', 'p'), 'Dungeon qui') : null) : null)); }
        return out; }) : [h('p.nota', { style: 'padding:18px 2px' }, 'Niente con questo nome.')])); };
    const filtri = h('div.chips.scorri', GR.map(g => h('button.chip' + (g[0] === 'caverne' ? '.m' : ''), { 'aria-pressed': String(ui.mappaGr === g[0]), onclick: e => { ui.mappaGr = g[0]; ui.mappaQ = ''; q.value = ''; filtri.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); dis(); } }, g[1] + ' ' + voci.filter(v => v.gruppo === g[0]).length)));
    const q = h('input', { type: 'search', placeholder: 'Cerca un luogo, un fiume, una guerra', 'aria-label': 'Cerca sulla mappa', autocomplete: 'off', oninput: () => { ui.mappaQ = q.value; dis(); } }); q.value = ui.mappaQ;
    cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width, my = (e.clientY - r.top) / r.height; let best = null, bd = 0.0016;
      for (const v of voci) { if (v.id[0] !== 's' || v.lat == null) continue; const dx = (v.lon + 180) / 360 - mx, dy = ((90 - v.lat) / 180 - my) * 0.5, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = v; } }
      if (best) { ui.mappaSel = best.id; ui.mappaGr = best.gruppo; ui.mappaQ = ''; q.value = ''; filtri.querySelectorAll('.chip').forEach((x, i) => x.setAttribute('aria-pressed', String(GR[i][0] === best.gruppo))); dis(); ridis(); const el = lista.querySelector('[data-id="' + best.id + '"]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
    dis();
    const togli = () => { const usi = p.scene.filter(s => s.luogo && s.luogo.t === 'mappa').length + p.lore.filter(c => c.mappa).length;
      elimina(p, { titolo: 'Togliere la mappa dal progetto?', testo: 'Spariscono i luoghi importati dal JSON del simulatore.' + (usi ? ' ' + usi + (usi === 1 ? ' aggancio di scene e schede resta' : ' agganci di scene e schede restano') + ' come nome, senza più i dati della mappa.' : ''), ok: 'Togli la mappa', fai: () => { p.mappa = null; S.ui.mappaSel = null; }, fatto: 'Mappa tolta' }); };
    const menuMappa = () => Lab.menu('Mappa del progetto', [
      { eti: 'Apri nel simulatore', icona: 'mappa', fai: () => Lab.apriMondo(p) },
      { eti: 'Sostituisci con un altro file', icona: 'esporta', fai: () => { const i = document.querySelector('main label.btn input[type=file]'); if (i) i.click(); } },
      { eti: 'Togli la mappa', icona: 'cestino', pericolo: true, fai: togli }], 'Seme ' + M.fonte.seme + ' · ' + M.fonte.file);
    // Mondo nato con un'altra build del simulatore: lo si dice qui, prima che qualcuno lo riapra e ne trovi uno diverso.
    const motore = h('div', { hidden: true }); Lab.statoSim().then(() => { const d = Lab.motoreDi(M); if (!d) return; motore.hidden = false; motore.replaceChildren(h('div.avvertenza', icona('avviso'), h('span', 'Mondo fatto con il motore ' + d.mia + '. Quello attuale è ' + d.ora + ' e con lo stesso seme (' + M.fonte.seme + ') dà un mondo diverso. Qui la mappa resta com\'è.' + (d.conservato ? '' : ' Quel motore non è fra quelli conservati.'))), ...(d.conservato ? [h('div.fila', { style: 'margin-top:10px' }, h('button.btn.piccolo', { 'data-riapri': '', onclick: () => Lab.apriMondo(p) }, icona('mappa', 'p'), 'Riapri nel simulatore'))] : [])); });
    const main = h('main',
      h('div.testa', h('h1.titolone', 'Mappa'), h('p.sotto', 'Seme ' + M.fonte.seme + (M.fonte.eta != null ? ' · ' + M.fonte.eta + ' milioni di anni' : '') + (M.fonte.anno != null ? ' · anno ' + M.fonte.anno : '') + ' · ' + (M.fonte.formato === 'master' ? 'JSON Master, ' : 'esportata in ') + 'vista ' + M.fonte.vista + ' · ' + Lab.dataBreve(M.fonte.importata))),
      catturata, motore,
      M.avvisi.map(a => h('div.avvertenza', icona('avviso'), h('span', a))),
      h('div.mini-mappa', cv, h('button.apri', { 'aria-label': 'Ingrandisci la mappa', onclick: () => { const g = h('canvas', { width: 2400, height: 1200 }); disegnaMappa(g, M, S.master, selVoce());
        Lab.visore({ titolo: 'Mappa di ' + p.titolo, sotto: 'Vista ' + (S.master ? 'Master' : 'Giocatore') + ' · seme ' + M.fonte.seme, elemento: g, nomeFile: Lab.nomeFile(p.titolo + '-mappa-' + (S.master ? 'master' : 'giocatore')) + '.png',
          info: [['Seme', String(M.fonte.seme)], M.fonte.eta != null ? ['Età', M.fonte.eta + ' milioni di anni'] : null, ['File', M.fonte.file], ['Esportata', 'in vista ' + M.fonte.vista], ['Regni', String(c.regni)], ['Insediamenti', String(c.insediamenti)], ['Vista', S.master ? 'Master: luoghi segreti visibili' : 'Giocatore: luoghi segreti nascosti']].filter(Boolean) }); } }, icona('cerca', 'p'), 'Ingrandisci')),
      Lab.DungeonViste && Lab.Punto ? h('div.fila', { style: 'margin-top:10px' }, h('button.btn.piccolo', { 'data-punto': '', onclick: () => { const v = selVoce(); Lab.DungeonViste.apriPunto(p, v && v.lat != null ? { lat: v.lat, lon: v.lon, km: 500 } : null); } }, icona('mappa', 'p'), 'Dungeon da un punto')) : null,
      h('p.nota', 'Tocca un punto per aprire il luogo. ', S.master ? 'I rombi ocra sono i luoghi segreti.' : 'In vista Giocatore i luoghi segreti non compaiono.'),
      h('div.conta', h('div', h('b', String(c.regni)), h('small', c.regni === 1 ? 'regno' : 'regni')), h('div', h('b', String(c.insediamenti)), h('small', 'insediamenti')), h('div', h('b', String(c.rovine + (S.master ? c.caverne : 0))), h('small', S.master ? 'rovine e segreti' : 'rovine')), h('div', h('b', String(c.conflitti)), h('small', c.conflitti === 1 ? 'guerra' : 'guerre'))),
      h('div', { style: 'margin-top:22px' }, filtri, h('div.cerca', { style: 'margin:10px 0 14px' }, icona('cerca'), q), lista),
      Lab.sez('File della mappa', null, h('p.nota', { style: 'margin-top:0' }, (M.fonte.ricetta ? 'Il file contiene tutte le impostazioni del mondo: «Apri nel simulatore» lo rigenera e controlla che sia identico. ' : '') + 'Origine: ' + M.fonte.file + (M.fonte.formato === 'master' ? ' (JSON Master a ' + M.fonte.passo + '° per cella)' : '') + '. Del file restano i dati narrativi e un rilievo compatto (quota e bioma per cella' + (M.rilievo && M.rilievo.n ? ', nazione e regione' : '') + ')' + (M.rilievo ? '' : ': questa mappa è stata importata prima e non lo ha, reimporta il JSON per averlo') + '.'),
        h('div.fila', { style: 'margin-top:12px' }, Lab.tastoFile('.btn.piccolo', '.json,application/json', false, f => scegliMappa(p, f), 'Sostituisci'), h('button.btn.piccolo', { onclick: () => Lab.apriMondo(p) }, 'Apri nel simulatore'),
          h('button.btn.piccolo.peri', { onclick: togli }, icona('cestino', 'p'), 'Togli la mappa'))));
    return { barra: barraP(p, 'Mappa', null, tastoAltro('la mappa', menuMappa)), main, nav: nav(p, 'mappa'), dopo: ridis };
  }

  // =====================================================================
  //  ESPORTA
  // =====================================================================
  async function scaricaBackup(p) {
    Lab.salvaSubito(); const immagini = await Archivio.immaginiDi(p.id);
    const j = { tipo: 'rokolams-lab-backup', versione: 1, app: Lab.VERSIONE, esportato: new Date().toISOString(), progetto: p, immagini };
    Lab.scarica('rokolams-lab_' + Lab.nomeFile(p.titolo) + '_' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(j));
    avviso('Backup scaricato' + (immagini.length ? ', con ' + immagini.length + ' immagini' : ''));
  }
  function vistaEsporta(p) {
    const ui = S.ui; ui.pdfVista = ui.pdfVista || (S.master ? 'master' : 'giocatore');
    const o = p.pdf, sp = (k, eti, aiuto) => { const i = h('input', { type: 'checkbox', checked: !!o[k], onchange: () => { o[k] = i.checked; tocca(); } }); return h('label.spunta', i, h('span', eti, aiuto ? h('small', aiuto) : null)); };
    const seg = h('div.segmento', ['master', 'giocatore'].map(v => h('button', { 'aria-pressed': String(ui.pdfVista === v), onclick: () => { ui.pdfVista = v; ridisegna(); } }, icona(v === 'master' ? 'lucchetto' : 'occhio', 'p'), v === 'master' ? 'Master' : 'Giocatore')));
    const main = h('main',
      h('div.testa', h('h1.titolone', 'Esporta')),
      Lab.sez('Copertina', null,
        Lab.campo('Titolo del progetto', Lab.testo(p.titolo, v => { p.titolo = v; tocca(); }, { cls: '.grande' })),
        Lab.campo('Sottotitolo', Lab.testo(p.sottotitolo, v => { p.sottotitolo = v; tocca(); }, { ph: 'Campagna, stagione, capitolo' })),
        Lab.campo('Autore', Lab.testo(p.autore, v => { p.autore = v; tocca(); }, { ph: 'Compare in copertina' }))),
      Lab.sez('Ambientazione', null,
        Lab.campo('Epoca del mondo', (() => { const e = h('select', { 'aria-label': 'Epoca del mondo', onchange: () => { p.epoca = e.value || null; tocca(); } }, h('option', { value: '' }, 'Automatica: dal testo e dalla Lore'), Motore.EPOCA_ID.map(([id, n]) => h('option', { value: id, selected: p.epoca === id }, n))); return e; })(), 'facoltativa'),
        h('p.nota', 'Decide oggetti e modi di dire nelle scene: una guardia con la lanterna o con la radio. Se una scena nomina un\'altra epoca, vince la scena.')),
      Lab.sez('Documento PDF', null, seg,
        h('p.nota', ui.pdfVista === 'master' ? 'Versione completa: segreti, note del master, luoghi nascosti e tutte e tre le strade.' : 'Versione da dare ai giocatori: niente segreti, niente note del master, niente luoghi nascosti. Delle scene chiuse resta solo la strada scelta.'),
        sp('lore', 'Lore'), sp('mappa', 'Luoghi della mappa', 'Regni, insediamenti, rovine e guerre'), sp('immagini', 'Immagini di riferimento'), ui.pdfVista === 'master' ? sp('alternative', 'Strade non scelte', 'Anche le alternative scartate') : null,
        h('a.btn.pri.largo', { href: '#/' + base(p) + 'stampa/' + ui.pdfVista, style: 'margin-top:16px' }, icona('stampa'), 'Apri l\'anteprima di stampa'),
        h('p.nota', 'Nell\'anteprima tocca «Stampa o salva PDF». Su iPhone: nella finestra di stampa allarga l\'anteprima con due dita, poi Condividi e «Salva su File». Su computer: scegli «Salva come PDF» come stampante.')),
      Lab.sez('Backup del progetto', null, h('p.sotto', { style: 'margin-top:0' }, 'Un solo file JSON con Lore, mappa, scene, flag e immagini. Serve per mettere al sicuro il lavoro e per spostarlo tra telefono e computer.'),
        h('div.fila', { style: 'margin-top:14px' }, h('button.btn', { onclick: () => scaricaBackup(p) }, icona('esporta'), 'Scarica il backup'), Lab.tastoFile('.btn', '.json,application/json', false, Lab.importaBackup, 'Ripristina da file'))),
      Lab.sez('Zona delicata', null, h('button.btn.peri', { onclick: async () => { if (!await Lab.conferma({ titolo: 'Eliminare il progetto «' + p.titolo + '»?', testo: 'Viene tolto da questo dispositivo con Lore, scene, mappa e immagini. Hai qualche secondo per annullare; dopo, senza un backup, non si recupera.' })) return; await Lab.eliminaProgetti([p]); Lab.vai('story', true); } }, icona('cestino'), 'Elimina il progetto')));
    return { barra: barraP(p, 'Esporta'), main, nav: nav(p, 'esporta') };
  }
  Lab.scaricaBackup = scaricaBackup;
})(typeof globalThis !== 'undefined' ? globalThis : this);
