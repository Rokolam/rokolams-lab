// Rokolam's Lab: schermate del progetto (Scene, editor di scena, Lore, Mappa, Esporta).
(function (root) {
  'use strict';
  const Lab = root.Lab, { h, icona, avviso, Archivio, uid, Mappa, Motore } = Lab, S = Lab.S, Viste = Lab.Viste;
  const tocca = () => Lab.tocca(), ridisegna = () => Lab.ridisegna();

  const TIPI = [['mondo', 'Mondo', 'Mondo'], ['fazione', 'Fazione', 'Fazioni'], ['razza', 'Razza', 'Razze'], ['personaggio', 'Personaggio', 'Personaggi'], ['luogo', 'Luogo', 'Luoghi'], ['regola', 'Regola', 'Regole'], ['segreto', 'Segreto del master', 'Segreti']];
  const tipoNome = t => (TIPI.find(x => x[0] === t) || TIPI[0])[1];
  const eSegreta = c => c.soloMaster || c.tipo === 'segreto';
  const nuovaScheda = (tipo, nome, extra) => Object.assign({ id: uid('l'), tipo, nome: nome || '', sommario: '', testo: '', segreto: '', voce: '', ruolo: '', obiettivo: '', collegamenti: [], mappa: null, soloMaster: false }, extra);
  const titoloScena = (p, s) => s.titolo || (s.momento ? Motore.primaFrase(s.momento, 46) : 'Scena ' + (p.scene.indexOf(s) + 1));
  const base = p => 'p/' + p.id + '/';

  function nav(p, att) {
    const voce = (r, n, ic) => h('a', { href: '#/' + base(p) + r, 'aria-current': att === r ? 'page' : null }, icona(ic), n);
    return h('nav.schede', { 'aria-label': 'Sezioni del progetto' }, voce('scene', 'Scene', 'scene'), voce('lore', 'Lore', 'lore'), voce('mappa', 'Mappa', 'mappa'), voce('esporta', 'Esporta', 'esporta'));
  }
  const barraP = (p, sotto, indietro) => Lab.barra({ titolo: p.titolo, sotto, indietro: indietro || (() => Lab.vai('story')), vista: true });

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
    const s = Object.assign({ id: uid('s'), titolo: '', momento: '', personaggi: u ? [...u.personaggi] : [], luogo: u ? Object.assign({}, u.luogo) : { t: 'libero', id: null, nome: '' }, tono: u ? u.tono : 'teso', flagUsati: null,
      immagini: [], rami: null, scelta: null, variante: 0, esito: '', notaMaster: '', flagSet: [], flagClear: [] }, extra);
    p.scene.push(s); tocca(); return s;
  }
  Lab.nuovaScena = nuovaScena;

  function vistaScene(p) {
    const flag = Motore.flagAttivi(p, null), vis = flag.filter(f => S.master || !f.m);
    const sposta = (i, d) => { const j = i + d; if (j < 0 || j >= p.scene.length) return; [p.scene[i], p.scene[j]] = [p.scene[j], p.scene[i]]; tocca(); ridisegna(); };
    const main = h('main',
      h('div.testa', h('h1.titolone', 'Scene'), h('p.sotto', p.scene.length ? 'In ordine di storia. Ogni scena eredita i flag di quelle che la precedono.' : 'La storia si costruisce un pezzo alla volta.')),
      h('button.btn.pri.largo', { onclick: () => { const s = nuovaScena(p); Lab.vai(base(p) + 'scena/' + s.id); } }, icona('piu'), 'Nuova scena'),
      p.scene.length ? h('div.lista', { style: 'margin-top:20px' }, p.scene.map((s, i) => { const n = (s.flagSet || []).filter(f => S.master || !f.m).length;
        const lm = s.luogo && s.luogo.t === 'mappa' && p.mappa ? Mappa.perId(p.mappa, s.luogo.id) : null, dove = s.luogo && (S.master || !(lm && lm.nascosto)) && s.luogo.nome, tono = (Motore.TONI.find(t => t.id === s.tono) || {}).nome;
        return h('div.riga',
          h('span.num', String(i + 1).padStart(2, '0')),
          h('a.corpo', { href: '#/' + base(p) + 'scena/' + s.id, style: 'text-decoration:none;color:inherit' }, h('b', titoloScena(p, s)), h('small', [dove, tono, n ? n + (n === 1 ? ' flag' : ' flag') : null].filter(Boolean).join(' · ') || 'Da scrivere')),
          h('span.fine', s.scelta ? h('span.lettera', { title: 'Strada scelta' }, s.scelta) : null,
            h('span.sposta', h('button', { 'aria-label': 'Sposta su', disabled: i === 0, onclick: () => sposta(i, -1) }, icona('su')), h('button', { 'aria-label': 'Sposta giù', disabled: i === p.scene.length - 1, onclick: () => sposta(i, 1) }, icona('giu'))))); }))
        : h('div.vuoto', h('h2', 'Nessuna scena'), h('p', 'Scrivi cosa sta succedendo, scegli chi c\'è e dove, e fatti proporre tre strade: diretta, tattica, imprevista. Conviene prima mettere due o tre schede nella Lore e caricare una mappa: le proposte si agganciano a quelle.'),
          h('div.fila', h('a.btn', { href: '#/' + base(p) + 'lore' }, 'Apri la Lore'), h('a.btn', { href: '#/' + base(p) + 'mappa' }, 'Apri la Mappa'))),
      vis.length ? Lab.sez('Continuità: flag attivi adesso', null, h('div.chips', vis.map(f => h('span.tag' + (f.m ? '.m' : ''), f.m ? icona('lucchetto') : null, f.t))), h('p.nota', 'Sono le conseguenze ancora aperte alla fine dell\'ultima scena.')) : null);
    return { barra: barraP(p, 'Scene'), main, nav: nav(p, 'scene') };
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
        h('button', { 'aria-label': 'Togli flag', onclick: () => { lista.splice(i, 1); suCambio(); dis(); } }, icona('chiudi', 'p'))); }),
      h('button.btn.nudo.piccolo', { style: 'justify-self:start', onclick: () => { lista.push({ t: '', m: false }); suCambio(); dis(); box.querySelectorAll('input[type=text]')[lista.length - 1].focus(); } }, icona('piu', 'p'), eti || 'Aggiungi un flag')); };
    dis(); return box;
  }

  function vistaScena(p, s) {
    const idx = p.scene.indexOf(s), ui = S.ui;
    if (ui.scena !== s.id) { ui.scena = s.id; ui.ramo = s.scelta || 'A'; ui.luogo = false; ui.foto = null; ui.nuovoPg = false; }
    s.rami = s.rami || null; s.flagSet = s.flagSet || []; s.flagClear = s.flagClear || []; s.immagini = s.immagini || [];
    const ereditati = Motore.flagAttivi(p, s.id), pil = Motore.pilastri(p, s);
    const pgs = p.lore.filter(c => c.tipo === 'personaggio' && (S.master || !eSegreta(c)));

    // --- colonna del modulo ---
    const pilastri = h('div.pilastri');
    const aggPil = () => { const x = Motore.pilastri(p, s); pilastri.replaceChildren(
      h('div' + (x.lore ? '.ok' : ''), h('b', 'Lore'), x.lore ? p.lore.length + ' schede' : 'vuota'),
      h('div' + (x.mappa ? '.ok' : ''), h('b', 'Mappa'), !x.mappa ? 'non caricata' : x.mappaLuogo ? 'luogo agganciato' : 'solo dati generali'),
      h('div' + (x.flag ? '.ok' : ''), h('b', 'Flag'), x.flag ? 'ereditati' : 'nessuno'),
      h('div' + (x.input ? '.ok' : ''), h('b', 'Testo'), x.input ? x.arche.nome.toLowerCase() : 'da scrivere')); };
    aggPil();

    const selPg = h('div.chips', pgs.map(c => h('button.chip', { 'aria-pressed': String(s.personaggi.includes(c.id)), onclick: e => { const i = s.personaggi.indexOf(c.id); if (i >= 0) s.personaggi.splice(i, 1); else s.personaggi.push(c.id); e.currentTarget.setAttribute('aria-pressed', String(i < 0)); tocca(); } }, c.nome)),
      ui.nuovoPg ? null : h('button.chip.tratto', { onclick: () => { ui.nuovoPg = true; ridisegna(); } }, icona('piu'), 'Nuovo'));
    const nuovoPg = ui.nuovoPg ? (() => { const i = h('input', { type: 'text', placeholder: 'Nome del personaggio', autocomplete: 'off', 'aria-label': 'Nome del nuovo personaggio' });
      const ok = () => { const n = i.value.trim(); ui.nuovoPg = false; if (n) { const c = nuovaScheda('personaggio', n); p.lore.push(c); s.personaggi.push(c.id); tocca(); avviso('Personaggio aggiunto alla Lore'); } ridisegna(); };
      i.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); }); setTimeout(() => i.focus(), 30);
      return h('div.fila', { style: 'margin-top:10px' }, h('div.cresce', i), h('button.btn.piccolo.pri', { onclick: ok }, 'Aggiungi')); })() : null;

    const lu = s.luogo || {}, voce = lu.t === 'mappa' && p.mappa ? Mappa.voci(p.mappa, true).find(v => v.id === lu.id) : null;
    const luogoBtn = h('button.luogo-scelto', { 'aria-expanded': String(!!ui.luogo), onclick: () => { ui.luogo = !ui.luogo; ridisegna(); } }, icona('mappa'),
      h('span.corpo', lu.nome ? h('b', lu.nome) : h('b.vuoto-t', 'Scegli dove si svolge'), h('small', !lu.nome ? 'Dalla mappa, dalla Lore o a parole tue' : voce ? voce.sotto : lu.t === 'lore' ? 'Scheda della Lore' : lu.t === 'mappa' ? 'Luogo non più presente sulla mappa' : 'Luogo libero')), icona(ui.luogo ? 'su' : 'giu'));
    const luogoPan = ui.luogo ? pannelloLuogo(p, scelta => { s.luogo = scelta; ui.luogo = false; tocca(); ridisegna(); }) : null;

    const toni = h('div.chips.scorri', { role: 'radiogroup', 'aria-label': 'Tono della scena' }, Motore.TONI.map(t => h('button.chip', { role: 'radio', 'aria-pressed': String(s.tono === t.id), onclick: e => { s.tono = t.id; toni.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); tocca(); } }, t.nome)));

    const flagVis = ereditati.filter(f => S.master || !f.m), usato = f => s.flagUsati == null || s.flagUsati.includes(f.t);
    const flagSez = flagVis.length ? Lab.sez('Flag ereditati', null, h('div.chips', flagVis.map(f => h('button.chip' + (f.m ? '.m' : ''), { 'aria-pressed': String(usato(f)), title: 'Dalla scena: ' + (f.daTitolo || ''), onclick: e => { if (s.flagUsati == null) s.flagUsati = ereditati.map(x => x.t); const i = s.flagUsati.indexOf(f.t); if (i >= 0) s.flagUsati.splice(i, 1); else s.flagUsati.push(f.t); e.currentTarget.setAttribute('aria-pressed', String(i < 0)); tocca(); aggPil(); } }, f.m ? icona('lucchetto') : null, f.t))),
      h('p.nota', 'Conseguenze delle scene precedenti. Spegni quelle che qui non contano.')) : null;

    // immagini
    const aggiungiFoto = async files => { let n = 0;
      for (const f of files) { try { const im = await Lab.preparaImmagine(f); im.progetto = p.id; im.scena = s.id; await Archivio.salvaImmagine(im); S.mini[im.id] = { mini: im.mini, nota: '', spunti: [], nome: im.nome, descr: '' }; s.immagini.push(im.id); n++; } catch { avviso('Una immagine non è leggibile.', 'errore'); } }
      if (n) { tocca(); Archivio.proteggi(); ridisegna(); } };
    const fotoGr = h('div.foto', s.immagini.filter(id => S.mini[id]).map(id => h('button.f', { 'aria-label': 'Apri immagine', onclick: () => { ui.foto = ui.foto === id ? null : id; ridisegna(); } }, h('img', { src: S.mini[id].mini, alt: S.mini[id].nota || 'Riferimento visivo', loading: 'lazy' }), S.mini[id].spunti.length ? h('span.segno', icona('scintilla')) : null)),
      Lab.tastoFile('.f.agg', 'image/*', true, aggiungiFoto, icona('foto'), 'Aggiungi'));
    let fotoDet = null;
    if (ui.foto && S.mini[ui.foto]) { const id = ui.foto, m = S.mini[id], grande = h('img', { alt: m.nota || 'Riferimento visivo', src: m.mini }); Archivio.immagine(id).then(i => { if (i) grande.src = i.data; });
      const agg = async campi => { Object.assign(m, campi); const i = await Archivio.immagine(id); if (i) { Object.assign(i, campi); await Archivio.salvaImmagine(i); } };
      const analizza = async ev => { const bt = ev.currentTarget; bt.classList.add('attesa'); try { const i = await Archivio.immagine(id), r = await Lab.AI.analizzaImmagine(i, p, s); await agg({ descr: r.descrizione, spunti: r.spunti }); avviso('Spunti ricavati dall\'immagine'); ridisegna(); } catch (e) { avviso(e.message, 'errore'); bt.classList.remove('attesa'); } };
      fotoDet = h('div.foto-det', grande, h('div.dentro',
        Lab.area(m.nota, v => { agg({ nota: v }); }, { ph: 'Che cosa mostra? Una riga basta.', aria: 'Nota sull\'immagine' }),
        m.descr ? h('p.nota', m.descr) : null,
        m.spunti.length ? h('div', h('div.eti', { style: 'margin-top:14px' }, 'Spunti ricavati dall\'AI'), h('ul', m.spunti.map(x => h('li', x)))) : null,
        h('div.fila', { style: 'margin-top:14px' },
          Lab.AI.attiva() ? h('button.btn.piccolo', { onclick: analizza }, icona('scintilla', 'p'), m.spunti.length ? 'Analizza di nuovo' : 'Analizza con AI') : null,
          h('button.btn.piccolo.peri', { onclick: async () => { if (!confirm('Togliere questa immagine dalla scena?')) return; s.immagini = s.immagini.filter(x => x !== id); delete S.mini[id]; await Archivio.eliminaImmagine(id); ui.foto = null; tocca(); ridisegna(); } }, 'Togli')),
        Lab.AI.attiva() ? null : h('p.nota', 'Resta allegata alla scena come riferimento visivo. Con l\'AI collegata (Impostazioni) puoi anche ricavarne spunti narrativi.'))); }

    // --- generazione ---
    const haTesto = () => (s.momento || '').trim().length > 0;
    const prima = () => { if (s.rami && (s.scelta || 'ABC'.split('').some(k => s.rami[k] && s.rami[k].modificato)) && !confirm('Le tre strade attuali verranno sostituite, comprese le tue modifiche. Continuo?')) return false; return true; };
    const dopoGen = () => { s.scelta = null; ui.ramo = 'A'; s.flagSet = s.flagSet.filter(f => !f.daRamo); s.flagClear = []; tocca(); ridisegna(); setTimeout(() => { const el = document.getElementById('rami'); if (el && innerWidth < 960) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); };
    const generaLocale = () => { if (!haTesto()) return avviso('Scrivi prima cosa sta succedendo.', 'errore'); if (!prima()) return; s.variante = s.rami ? (s.variante || 0) + 1 : 0; s.rami = Motore.genera(p, s, s.variante, true); s.varianti = { A: s.variante, B: s.variante, C: s.variante }; dopoGen(); };
    const generaAI = async ev => { if (!haTesto()) return avviso('Scrivi prima cosa sta succedendo.', 'errore'); if (!prima()) return; const bt = ev.currentTarget; bt.classList.add('attesa');
      try { const visivi = s.immagini.map(id => S.mini[id]).filter(Boolean).map(m => [m.nota, m.descr, ...(m.spunti || [])].filter(Boolean).join(' · ')).filter(Boolean); s.rami = await Lab.AI.generaRami(p, s, visivi); dopoGen(); avviso('Tre strade scritte dall\'AI'); } catch (e) { avviso(e.message + ' Puoi usare il motore locale.', 'errore'); bt.classList.remove('attesa'); } };

    const colForm = h('div.col-form',
      Lab.campo('Titolo della scena', Lab.testo(s.titolo, v => { s.titolo = v; tocca(); }, { cls: '.grande', ph: 'Scena ' + (idx + 1) })),
      Lab.campo('Cosa sta succedendo in questo momento?', Lab.area(s.momento, v => { s.momento = v; tocca(); aggPil(); }, { cls: '.prosa', righe: 4, ph: 'Due o tre frasi: chi fa cosa, cosa c\'è in gioco. Nomina luoghi, fazioni e personaggi: vengono riconosciuti.' })),
      Lab.sez('Personaggi in scena', null, pgs.length || ui.nuovoPg ? selPg : h('div', selPg, h('p.nota', 'Nessun personaggio nella Lore: aggiungine uno qui, poi completalo nella scheda.')), nuovoPg),
      Lab.sez('Luogo', null, luogoBtn, luogoPan),
      Lab.sez('Tono', null, toni),
      flagSez,
      Lab.sez('Immagini di riferimento', null, fotoGr, fotoDet),
      pilastri,
      h('div.genera',
        h('button.btn.pri.largo', { onclick: generaLocale }, icona('rigenera'), s.rami ? 'Rigenera le 3 strade' : 'Genera le 3 strade'),
        Lab.AI.attiva() ? h('button.btn.largo', { onclick: generaAI }, icona('scintilla'), 'Genera con AI') : null,
        h('p.nota', { style: 'margin-top:2px' }, Lab.AI.attiva() ? 'La prima usa il motore locale, senza rete. La seconda manda Lore, mappa e scena alla tua AI.' : 'Motore locale: nessuna rete, nessun costo. Incrocia Lore, mappa, flag e il tuo testo.')));

    // --- colonna delle strade ---
    const colRami = h('div.col-rami');
    if (s.rami) {
      const scegli = k => { const r = s.rami[k]; s.flagSet = s.flagSet.filter(f => !f.daRamo); s.flagClear = [];
        if (s.scelta === k) { s.scelta = null; avviso('Scelta annullata'); }
        else { s.scelta = k; for (const f of r.set) if (f.t.trim()) s.flagSet.push({ t: f.t.trim(), m: !!f.m, daRamo: true }); s.flagClear = [...(r.clear || [])]; avviso('Strada ' + k + ' scelta: flag salvati'); }
        tocca(); ridisegna(); };
      const rigenera = k => { if (s.rami[k].modificato && !confirm('Questa strada contiene tue modifiche. La sostituisco?')) return; s.varianti = s.varianti || { A: 0, B: 0, C: 0 }; s.varianti[k] = (s.varianti[k] || 0) + 1; s.rami[k] = Motore.rigeneraUno(p, s, k, s.varianti[k], true); if (s.scelta === k) { s.scelta = null; s.flagSet = s.flagSet.filter(f => !f.daRamo); s.flagClear = []; } tocca(); ridisegna(); };
      const tabs = h('div.segmento.rami-nav', { role: 'tablist', id: 'rami' }, 'ABC'.split('').map(k => h('button', { role: 'tab', 'aria-selected': String(ui.ramo === k), onclick: () => { ui.ramo = k; colRami.querySelectorAll('.ramo').forEach(e => e.classList.toggle('attivo', e.dataset.k === k)); tabs.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-selected', String('ABC'[i] === k))); Lab.cresciTutte(colRami); const cima = colRami.querySelector('.rami'); if (cima && innerWidth < 960 && cima.getBoundingClientRect().top < 120) scrollTo(0, cima.getBoundingClientRect().top + scrollY - 128); } },
        k + ' · ' + Motore.APPROCCI[k].nome, s.scelta === k ? h('span.scelta-p', { title: 'Scelta' }) : null)));
      const ramo = k => { const r = s.rami[k], seg = () => { r.modificato = true; tocca(); }, ag = r.agganci || {};
        const riga = (eti, v) => h('div' + (v && v.length ? '' : '.no'), h('b', eti), h('span', v && v.length ? v.join(' · ') : 'nessun aggancio'));
        const chiude = ereditati.filter(f => S.master || !f.m);
        return h('article.ramo' + (ui.ramo === k ? '.attivo' : '') + (s.scelta === k ? '.scelto' : ''), { dataset: { k } },
          h('div.capo', h('span.L', k), h('span.eti', Motore.APPROCCI[k].nome + ' · ' + Motore.APPROCCI[k].sotto), Lab.testo(r.titolo, v => { r.titolo = v; seg(); }, { ph: 'Titolo della strada', aria: 'Titolo della strada ' + k })),
          Lab.area(r.testo, v => { r.testo = v; seg(); }, { cls: '.prosa', righe: 5, ph: 'Scrivi qui questa strada, a parole tue.', aria: 'Testo della strada ' + k }),
          h('div.solo-master', h('div.eti', icona('lucchetto'), 'Solo master'), Lab.area(r.master, v => { r.master = v; seg(); }, { righe: 2, ph: 'Colpi di scena, luoghi segreti, verità dietro le quinte.', aria: 'Note master della strada ' + k })),
          h('div', { style: 'margin-top:18px' }, h('div.eti', 'Conseguenze: flag proposti'), editorFlag(r.set, () => { seg(); if (s.scelta === k) { s.flagSet = s.flagSet.filter(f => !f.daRamo).concat(r.set.filter(f => f.t.trim()).map(f => ({ t: f.t.trim(), m: !!f.m, daRamo: true }))); } })),
          chiude.length ? h('div', { style: 'margin-top:16px' }, h('div.eti', { style: 'margin-bottom:8px' }, 'Flag che questa strada chiude'), h('div.chips', chiude.map(f => h('button.chip' + (f.m ? '.m' : ''), { 'aria-pressed': String((r.clear || []).includes(f.t)), onclick: e => { r.clear = r.clear || []; const i = r.clear.indexOf(f.t); if (i >= 0) r.clear.splice(i, 1); else r.clear.push(f.t); e.currentTarget.setAttribute('aria-pressed', String(i < 0)); if (s.scelta === k) s.flagClear = [...r.clear]; seg(); } }, f.t)))) : null,
          h('div.agganci.se-master', riga('Lore', ag.lore), riga('Mappa', ag.mappa), riga('Flag', ag.flag), riga('Testo', ag.input)),
          h('p.fonte', icona(r.fonte === 'ai' ? 'scintilla' : 'documento'), r.fonte === 'ai' ? 'Scritta dall\'AI' + (r.modello ? ' (' + r.modello + ')' : '') : 'Motore locale', r.modificato ? ' · modificata da te' : ''),
          h('div.azioni', h('button.btn' + (s.scelta === k ? '' : '.pri'), { onclick: () => scegli(k) }, s.scelta === k ? icona('spunta') : null, s.scelta === k ? 'Strada scelta' : 'Scegli la strada ' + k),
            h('button.btn', { 'aria-label': 'Rigenera solo questa strada', title: 'Rigenera solo questa strada (motore locale)', onclick: () => rigenera(k) }, icona('rigenera'))),
          h('button.btn.nudo.piccolo', { style: 'margin-top:6px;padding-left:0', onclick: () => { if (!confirm('Svuoto il testo di questa strada per riscriverla da zero?')) return; r.titolo = ''; r.testo = ''; r.master = ''; r.set = []; r.clear = []; r.agganci = { lore: [], mappa: [], flag: [], input: [] }; r.fonte = 'locale'; r.modificato = true; tocca(); ridisegna(); } }, icona('penna', 'p'), 'Riscrivi da zero'));
      };
      colRami.append(tabs, h('div.rami', ramo('A'), ramo('B'), ramo('C')));
    } else {
      colRami.append(h('div.vuoto', { id: 'rami' }, h('h2', 'Tre strade'), h('p', 'A è la via diretta, B quella tattica, C l\'imprevisto. Ognuna prende qualcosa dalla Lore, dalla mappa, dai flag e dal tuo testo. Puoi sceglierne una, modificarla o riscriverla.')));
    }

    // esito e continuita'
    const altriFlag = s.flagSet;
    colRami.append(Lab.sez('Esito e continuità', null,
      Lab.campo('Com\'è andata davvero', Lab.area(s.esito, v => { s.esito = v; tocca(); }, { cls: '.prosa', righe: 3, ph: 'Facoltativo: quello che è successo al tavolo o nella tua stesura.' }), 'facoltativo'),
      h('div', { style: 'margin-top:18px' }, h('div.eti', 'Flag lasciati da questa scena'), editorFlag(altriFlag, () => tocca()), h('p.nota', 'Le scene successive li ereditano finché una scena non li chiude.')),
      h('div.solo-master', h('div.eti', icona('lucchetto'), 'Nota del master'), Lab.area(s.notaMaster, v => { s.notaMaster = v; tocca(); }, { righe: 2, ph: 'Cosa sai tu e loro no.', aria: 'Nota del master' }))));

    const precedente = p.scene[idx - 1], successiva = p.scene[idx + 1];
    colRami.append(h('div.fila', { style: 'margin-top:30px' },
      precedente ? h('a.btn.piccolo', { href: '#/' + base(p) + 'scena/' + precedente.id }, icona('indietro', 'p'), 'Precedente') : null,
      successiva ? h('a.btn.piccolo', { href: '#/' + base(p) + 'scena/' + successiva.id }, 'Successiva', icona('freccia', 'p')) : h('button.btn.piccolo', { onclick: () => { Lab.salvaSubito(); const n = nuovaScena(p); Lab.vai(base(p) + 'scena/' + n.id); } }, icona('piu', 'p'), 'Scena successiva'),
      h('span.cresce'),
      h('button.btn.piccolo.peri', { onclick: async () => { if (!confirm('Eliminare questa scena? I suoi flag spariscono dalle scene successive.')) return; for (const id of s.immagini) { await Archivio.eliminaImmagine(id); delete S.mini[id]; } p.scene.splice(idx, 1); tocca(); Lab.vai(base(p) + 'scene', true); } }, icona('cestino', 'p'), 'Elimina')));

    return { barra: barraP(p, 'Scena ' + (idx + 1) + ' di ' + p.scene.length, () => Lab.vai(base(p) + 'scene')), main: h('main', h('div.scena-griglia', colForm, colRami)), nav: nav(p, 'scene'), classe: 'largo' };
  }

  // =====================================================================
  //  LORE
  // =====================================================================
  function vistaLore(p) {
    const ui = S.ui; ui.loreTipo = ui.loreTipo || 'tutte'; ui.loreQ = ui.loreQ || '';
    const vis = p.lore.filter(c => S.master || !eSegreta(c));
    const lista = h('div.lista');
    const dis = () => { const t = ui.loreQ.trim().toLowerCase();
      const el = vis.filter(c => (ui.loreTipo === 'tutte' || c.tipo === ui.loreTipo) && (!t || (c.nome + ' ' + c.sommario).toLowerCase().includes(t))).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
      lista.replaceChildren(...(el.length ? el.map(c => h('a.riga', { href: '#/' + base(p) + 'scheda/' + c.id }, h('div.corpo', h('b', c.nome || 'Senza nome'), h('small.due', c.sommario || 'Scheda da completare')), h('span.fine', eSegreta(c) ? h('span.tag.m', icona('lucchetto'), 'master') : h('span.tag', tipoNome(c.tipo))))) : [h('p.nota', { style: 'padding:18px 2px' }, vis.length ? 'Nessuna scheda corrisponde.' : '')])); };
    const filtri = h('div.chips.scorri', [['tutte', '', 'Tutte'], ...TIPI].filter(t => S.master || t[0] !== 'segreto').map(t => { const n = t[0] === 'tutte' ? vis.length : vis.filter(c => c.tipo === t[0]).length;
      return h('button.chip', { 'aria-pressed': String(ui.loreTipo === t[0]), onclick: e => { ui.loreTipo = t[0]; filtri.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); dis(); } }, t[2] + (n ? ' ' + n : '')); }));
    const q = h('input', { type: 'search', placeholder: 'Cerca nella Lore', 'aria-label': 'Cerca nella Lore', autocomplete: 'off', oninput: () => { ui.loreQ = q.value; dis(); } }); q.value = ui.loreQ;
    const crea = () => { const tipo = ui.loreTipo === 'tutte' ? 'personaggio' : ui.loreTipo, c = nuovaScheda(tipo, ''); if (tipo === 'segreto') c.soloMaster = true; p.lore.push(c); tocca(); Lab.vai(base(p) + 'scheda/' + c.id); };
    const daMappa = () => { let n = 0; const ha = nome => p.lore.some(c => c.nome.toLowerCase() === nome.toLowerCase());
      for (const r of p.mappa.regni) if (!ha(r.nome)) { const cap = p.mappa.luoghi.find(l => l.sid === r.capitale); p.lore.push(nuovaScheda('fazione', r.nome, { sommario: r.profilo + (cap ? ', con capitale a ' + cap.nome : '') + '.', mappa: cap ? cap.id : null })); n++; }
      for (const r of p.mappa.razze) if (!ha(r.razza)) { p.lore.push(nuovaScheda('razza', r.razza, { sommario: r.abitati + ' insediamenti e ' + r.regni + (r.regni === 1 ? ' regno' : ' regni') + ' sulla mappa.' })); n++; }
      tocca(); avviso(n ? n + ' schede create dalla mappa' : 'Le schede dei regni e delle razze ci sono già'); ridisegna(); };
    dis();
    const main = h('main',
      h('div.testa', h('h1.titolone', 'Lore'), h('p.sotto', 'Il mondo in schede collegate. Le scene pescano da qui.')),
      h('div.fila', h('button.btn.pri.cresce', { onclick: crea }, icona('piu'), 'Nuova scheda'), p.mappa ? h('button.btn', { onclick: daMappa, title: 'Crea le schede di regni e razze dalla mappa' }, icona('mappa'), 'Dalla mappa') : null),
      vis.length ? h('div', { style: 'margin-top:20px' }, filtri, h('div.cerca', { style: 'margin:10px 0 14px' }, icona('cerca'), q), lista)
        : h('div.vuoto', h('h2', 'La Lore è vuota'), h('p', 'Comincia da poco: un personaggio con il suo modo di parlare, una fazione che vuole qualcosa, una regola del mondo. Bastano tre schede perché le scene abbiano materiale vero.')));
    return { barra: barraP(p, 'Lore'), main, nav: nav(p, 'lore') };
  }

  function vistaScheda(p, c) {
    if (!S.master && eSegreta(c)) return { barra: barraP(p, 'Lore', () => Lab.vai(base(p) + 'lore')), nav: nav(p, 'lore'), main: h('main', h('div.vuoto', h('h2', 'Scheda riservata'), h('p', 'Questa scheda è solo per il master. Torna alla vista Master per aprirla.'))) };
    const ui = S.ui; if (ui.scheda !== c.id) { ui.scheda = c.id; ui.collega = false; ui.luogoM = false; }
    c.collegamenti = c.collegamenti || [];
    const per = c.tipo === 'personaggio';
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
    const tipoSel = h('select', { 'aria-label': 'Tipo di scheda', onchange: () => { c.tipo = tipoSel.value; if (c.tipo === 'segreto') c.soloMaster = true; tocca(); ridisegna(); } }, TIPI.map(t => h('option', { value: t[0], selected: t[0] === c.tipo }, t[1])));
    const main = h('main',
      Lab.campo('Nome', Lab.testo(c.nome, v => { c.nome = v; tocca(); }, { cls: '.grande', ph: per ? 'Nome del personaggio' : 'Nome' })),
      Lab.campo('Tipo', tipoSel),
      Lab.campo('In una frase', Lab.area(c.sommario, v => { c.sommario = v; tocca(); }, { righe: 2, ph: per ? 'Chi è, in una riga.' : 'L\'essenziale, in una riga. È la frase che entra nelle scene.' }), 'entra nelle scene'),
      per ? Lab.campo('Ruolo', Lab.testo(c.ruolo, v => { c.ruolo = v; tocca(); }, { ph: 'Cosa sa fare, che posto occupa' })) : null,
      per ? Lab.campo('Tono di voce', Lab.area(c.voce, v => { c.voce = v; tocca(); }, { righe: 2, ph: 'Come parla: ritmo, parole ricorrenti, cosa non dice mai.' })) : null,
      per ? Lab.campo('Obiettivo', Lab.area(c.obiettivo, v => { c.obiettivo = v; tocca(); }, { righe: 2, ph: 'Cosa vuole adesso.' })) : null,
      Lab.campo('Dettagli', Lab.area(c.testo, v => { c.testo = v; tocca(); }, { cls: '.prosa', righe: 4, ph: 'Tutto il resto: storia, aspetto, rapporti.' })),
      h('div.solo-master', h('div.eti', icona('lucchetto'), 'Segreto, solo master'), Lab.area(c.segreto, v => { c.segreto = v; tocca(); }, { righe: 2, ph: 'Quello che i giocatori non devono sapere.', aria: 'Segreto' }),
        h('label.spunta', (() => { const i = h('input', { type: 'checkbox', checked: !!c.soloMaster, disabled: c.tipo === 'segreto', onchange: () => { c.soloMaster = i.checked; tocca(); } }); return i; })(), h('span', 'Tutta la scheda è solo per il master', h('small', 'Sparisce dalla vista Giocatore e dal PDF dei giocatori.')))),
      Lab.sez('Schede collegate', h('button', { onclick: () => { ui.collega = !ui.collega; ridisegna(); } }, ui.collega ? 'Chiudi' : 'Collega'),
        legate.length ? h('div.chips', legate.map(o => h('span.chip' + (eSegreta(o) ? '.m' : '.on'), h('a', { href: '#/' + base(p) + 'scheda/' + o.id, style: 'color:inherit;text-decoration:none' }, o.nome || 'Senza nome'), h('button.x', { 'aria-label': 'Scollega ' + o.nome, onclick: () => stacca(o) }, icona('chiudi'))))) : h('p.nota', { style: 'margin-top:0' }, 'Nessun collegamento. I collegamenti dicono al motore chi sta con chi.'), pan),
      p.mappa ? Lab.sez('Sulla mappa', c.mappa ? h('button', { onclick: () => { c.mappa = null; tocca(); ridisegna(); } }, 'Stacca') : null,
        h('button.luogo-scelto', { 'aria-expanded': String(!!ui.luogoM), onclick: () => { ui.luogoM = !ui.luogoM; ridisegna(); } }, icona('mappa'), h('span.corpo', voceM ? h('b', voceM.nome) : h('b.vuoto-t', 'Aggancia a un luogo della mappa'), h('small', voceM ? voceM.sotto : 'Le scene con questa scheda useranno i dati di quel luogo')), icona(ui.luogoM ? 'su' : 'giu')),
        ui.luogoM ? pannelloLuogo(p, sc => { c.mappa = sc.id; ui.luogoM = false; tocca(); ridisegna(); }, true) : null) : null,
      compare.length ? Lab.sez('Compare in', null, h('div.lista', compare.map(s => h('a.riga', { href: '#/' + base(p) + 'scena/' + s.id, style: 'min-height:52px' }, h('span.num', String(p.scene.indexOf(s) + 1).padStart(2, '0')), h('div.corpo', h('b', titoloScena(p, s))))))) : null,
      h('div.fila.fine', { style: 'margin-top:30px' }, h('button.btn.piccolo.peri', { onclick: () => { if (!confirm('Eliminare la scheda «' + (c.nome || 'senza nome') + '»?')) return; p.lore = p.lore.filter(x => x !== c); for (const o of p.lore) o.collegamenti = (o.collegamenti || []).filter(x => x !== c.id); for (const s of p.scene) s.personaggi = (s.personaggi || []).filter(x => x !== c.id); tocca(); Lab.vai(base(p) + 'lore', true); } }, icona('cestino', 'p'), 'Elimina scheda')));
    return { barra: barraP(p, tipoNome(c.tipo), () => Lab.vai(base(p) + 'lore')), main, nav: nav(p, 'lore') };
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
    if (p.mappa && !confirm('Sostituire la mappa attuale (seme ' + p.mappa.fonte.seme + ') con questa (seme ' + M.fonte.seme + ')? Scene e schede agganciate a luoghi che non esistono più restano, ma senza aggancio.')) return;
    p.mappa = M; S.ui.mappaSel = null; Lab.tocca(); const c = Mappa.conteggi(M); avviso('Mappa importata: ' + c.regni + ' regni, ' + (c.insediamenti + c.rovine + c.caverne) + ' luoghi'); ridisegna();
  }
  async function scegliMappa(p, files) { const f = files && files[0]; if (!f) return; let j; try { j = JSON.parse(await Lab.leggiTesto(f)); } catch { return avviso('Il file non è un JSON valido.', 'errore'); } await caricaMappa(p, j, f.name); }

  function vistaMappa(p) {
    const M = p.mappa, ui = S.ui;
    const catturata = S.cattura ? h('div.avvertenza', { style: 'background:var(--accento-fondo);color:var(--accento)' }, icona('mappa'), h('span', { style: 'flex:1' }, 'Dal simulatore è appena uscita una mappa: ', h('b', S.cattura.nome), '.'), h('button.btn.piccolo.pri', { onclick: async () => { const c = S.cattura; S.cattura = null; await caricaMappa(p, c.json, 'dal simulatore, ' + c.nome); } }, 'Importa')) : null;
    if (!M) return { barra: barraP(p, 'Mappa'), nav: nav(p, 'mappa'), main: h('main', h('div.testa', h('h1.titolone', 'Mappa')), catturata,
      h('div.vuoto', h('h2', 'Nessuna mappa caricata'), h('p', 'Nel Simulatore di Mappe genera il mondo, scegli il formato «JSON» e la vista «Master», poi esporta. Carica qui quel file: insediamenti, fiumi, rovine, caverne segrete e guerre diventano agganci per le scene.'),
        h('div.fila', Lab.tastoFile('.btn.pri', '.json,application/json', false, f => scegliMappa(p, f), icona('esporta'), 'Carica il JSON'), h('a.btn', { href: '#/simulatore' }, 'Apri il simulatore')))) };

    ui.mappaGr = ui.mappaGr || 'insediamenti'; ui.mappaQ = ui.mappaQ || '';
    const c = Mappa.conteggi(M), voci = Mappa.voci(M, S.master);
    const cv = h('canvas', { width: 1200, height: 600, role: 'img', 'aria-label': 'Mappa del mondo con i luoghi importati' });
    const lista = h('div.lista');
    const selVoce = () => voci.find(v => v.id === ui.mappaSel) || null;
    const ridis = () => disegnaMappa(cv, M, S.master, selVoce());
    const GR = [['insediamenti', 'Insediamenti'], ['rovine', 'Rovine'], ['caverne', 'Caverne segrete'], ['fiumi', 'Fiumi'], ['conflitti', 'Guerre'], ['risorse', 'Risorse'], ['toponimi', 'Toponimi']].filter(g => voci.some(v => v.gruppo === g[0]));
    const dis = () => { const t = ui.mappaQ.trim().toLowerCase(), el = voci.filter(v => (t ? (v.nome + ' ' + v.sotto).toLowerCase().includes(t) : v.gruppo === ui.mappaGr));
      lista.replaceChildren(...(el.length ? el.flatMap(v => { const aperta = ui.mappaSel === v.id, out = [h('button.riga', { 'aria-expanded': String(aperta), dataset: { id: v.id }, onclick: () => { ui.mappaSel = aperta ? null : v.id; dis(); ridis(); } }, h('div.corpo', h('b', v.nome), h('small', v.sotto)), h('span.fine', v.segreto ? h('span.tag.m', icona('lucchetto'), 'segreto') : null, icona(aperta ? 'su' : 'giu')))];
        if (aperta) { const sc = Mappa.scheda(M, v.id, S.master); out.push(h('div.scheda-luogo', sc ? h('dl', sc.righe.flatMap(([k, val]) => [h('dt', k), h('dd' + (k === 'Segreto' ? '.m' : ''), val)])) : h('p.nota', v.sotto),
          v.id[0] === 's' ? h('div.fila', h('button.btn.piccolo.pri', { onclick: () => { const s = Lab.nuovaScena(p, { luogo: { t: 'mappa', id: v.id, nome: v.nome }, personaggi: [] }); Lab.vai(base(p) + 'scena/' + s.id); } }, icona('piu', 'p'), 'Nuova scena qui'),
            h('button.btn.piccolo', { onclick: () => { let k = p.lore.find(x => x.mappa === v.id && x.tipo === 'luogo'); if (!k) { const l = Mappa.perId(M, v.id); k = nuovaScheda('luogo', v.nome, { sommario: l.descr ? l.descr[0].toUpperCase() + l.descr.slice(1) + '.' : '', mappa: v.id, soloMaster: !!l.nascosto }); p.lore.push(k); tocca(); } Lab.vai(base(p) + 'scheda/' + k.id); } }, icona('lore', 'p'), 'Scheda nella Lore')) : null)); }
        return out; }) : [h('p.nota', { style: 'padding:18px 2px' }, 'Niente con questo nome.')])); };
    const filtri = h('div.chips.scorri', GR.map(g => h('button.chip' + (g[0] === 'caverne' ? '.m' : ''), { 'aria-pressed': String(ui.mappaGr === g[0]), onclick: e => { ui.mappaGr = g[0]; ui.mappaQ = ''; q.value = ''; filtri.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); dis(); } }, g[1] + ' ' + voci.filter(v => v.gruppo === g[0]).length)));
    const q = h('input', { type: 'search', placeholder: 'Cerca un luogo, un fiume, una guerra', 'aria-label': 'Cerca sulla mappa', autocomplete: 'off', oninput: () => { ui.mappaQ = q.value; dis(); } }); q.value = ui.mappaQ;
    cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width, my = (e.clientY - r.top) / r.height; let best = null, bd = 0.0016;
      for (const v of voci) { if (v.id[0] !== 's' || v.lat == null) continue; const dx = (v.lon + 180) / 360 - mx, dy = ((90 - v.lat) / 180 - my) * 0.5, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = v; } }
      if (best) { ui.mappaSel = best.id; ui.mappaGr = best.gruppo; ui.mappaQ = ''; q.value = ''; filtri.querySelectorAll('.chip').forEach((x, i) => x.setAttribute('aria-pressed', String(GR[i][0] === best.gruppo))); dis(); ridis(); const el = lista.querySelector('[data-id="' + best.id + '"]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
    dis();
    const main = h('main',
      h('div.testa', h('h1.titolone', 'Mappa'), h('p.sotto', 'Seme ' + M.fonte.seme + (M.fonte.eta != null ? ' · ' + M.fonte.eta + ' milioni di anni' : '') + ' · esportata in vista ' + M.fonte.vista + ' · ' + Lab.dataBreve(M.fonte.importata))),
      catturata,
      M.avvisi.map(a => h('div.avvertenza', icona('avviso'), h('span', a))),
      h('div.mini-mappa', cv),
      h('p.nota', 'Tocca un punto per aprire il luogo. ', S.master ? 'I rombi ocra sono i luoghi segreti.' : 'In vista Giocatore i luoghi segreti non compaiono.'),
      h('div.conta', h('div', h('b', c.regni), h('small', 'regni')), h('div', h('b', c.insediamenti), h('small', 'insediamenti')), h('div', h('b', c.rovine + (S.master ? c.caverne : 0)), h('small', S.master ? 'rovine e segreti' : 'rovine')), h('div', h('b', c.conflitti), h('small', c.conflitti === 1 ? 'guerra' : 'guerre'))),
      h('div', { style: 'margin-top:22px' }, filtri, h('div.cerca', { style: 'margin:10px 0 14px' }, icona('cerca'), q), lista),
      Lab.sez('File della mappa', null, h('p.nota', { style: 'margin-top:0' }, 'Origine: ' + M.fonte.file + '. Del file restano solo i dati narrativi: le griglie del terreno vengono scartate.'),
        h('div.fila', { style: 'margin-top:12px' }, Lab.tastoFile('.btn.piccolo', '.json,application/json', false, f => scegliMappa(p, f), 'Sostituisci'), h('a.btn.piccolo', { href: '#/simulatore' }, 'Apri il simulatore'),
          h('button.btn.piccolo.peri', { onclick: () => { if (!confirm('Togliere la mappa dal progetto?')) return; p.mappa = null; tocca(); ridisegna(); } }, 'Togli la mappa'))));
    return { barra: barraP(p, 'Mappa'), main, nav: nav(p, 'mappa'), dopo: ridis };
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
      Lab.sez('Documento PDF', null, seg,
        h('p.nota', ui.pdfVista === 'master' ? 'Versione completa: segreti, note del master, luoghi nascosti e tutte e tre le strade.' : 'Versione da dare ai giocatori: niente segreti, niente note del master, niente luoghi nascosti. Delle scene chiuse resta solo la strada scelta.'),
        sp('lore', 'Lore'), sp('mappa', 'Luoghi della mappa', 'Regni, insediamenti, rovine e guerre'), sp('immagini', 'Immagini di riferimento'), ui.pdfVista === 'master' ? sp('alternative', 'Strade non scelte', 'Anche le alternative scartate') : null,
        h('a.btn.pri.largo', { href: '#/' + base(p) + 'stampa/' + ui.pdfVista, style: 'margin-top:16px' }, icona('stampa'), 'Apri l\'anteprima di stampa'),
        h('p.nota', 'Nell\'anteprima tocca «Stampa o salva PDF». Su iPhone: nella finestra di stampa allarga l\'anteprima con due dita, poi Condividi e «Salva su File». Su computer: scegli «Salva come PDF» come stampante.')),
      Lab.sez('Backup del progetto', null, h('p.sotto', { style: 'margin-top:0' }, 'Un solo file JSON con Lore, mappa, scene, flag e immagini. Serve per mettere al sicuro il lavoro e per spostarlo tra telefono e computer.'),
        h('div.fila', { style: 'margin-top:14px' }, h('button.btn', { onclick: () => scaricaBackup(p) }, icona('esporta'), 'Scarica il backup'), Lab.tastoFile('.btn', '.json,application/json', false, Lab.importaBackup, 'Ripristina da file'))),
      Lab.sez('Zona delicata', null, h('button.btn.peri', { onclick: async () => { if (!confirm('Eliminare per sempre il progetto «' + p.titolo + '» da questo dispositivo? Se non hai un backup non si recupera.')) return; S.sporco = false; await Archivio.eliminaProgetto(p.id); S.p = null; avviso('Progetto eliminato'); Lab.vai('story', true); } }, icona('cestino'), 'Elimina il progetto')));
    return { barra: barraP(p, 'Esporta'), main, nav: nav(p, 'esporta') };
  }
  Lab.scaricaBackup = scaricaBackup;
})(typeof globalThis !== 'undefined' ? globalThis : this);
