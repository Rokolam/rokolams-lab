// Rokolam's Lab: documento da stampare o salvare in PDF.
// E' una pagina HTML impaginata con le regole @media print di css/stampa.css: niente coordinate fisse, il testo scorre e non viene mai tagliato.
(function (root) {
  'use strict';
  const Lab = root.Lab, { h, icona, Mappa, Motore, Archivio } = Lab;
  const TIPI = [['mondo', 'Il mondo'], ['fazione', 'Fazioni'], ['razza', 'Razze'], ['personaggio', 'Personaggi'], ['luogo', 'Luoghi'], ['missione', 'Missioni'], ['evento', 'Eventi'], ['oggetto', 'Oggetti'], ['regola', 'Regole'], ['segreto', 'Segreti del master'], ['nota', "Note d'autore"]];
  const eSegreta = c => c.soloMaster || c.tipo === 'segreto' || c.tipo === 'nota';
  const par = t => String(t || '').split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => h('p', x));
  const riservato = (eti, ...figli) => h('aside.riservato', h('div.eti-r', eti), ...figli);

  function costruisci(p, master) {
    const o = Object.assign({ lore: true, mappa: true, immagini: true, alternative: true }, p.pdf), M = p.mappa, S = Lab.S;
    const lore = p.lore.filter(c => master || !eSegreta(c)), nomeDi = id => (p.lore.find(c => c.id === id) || {}).nome;
    const titoloScena = (s, i) => s.titolo || (s.momento ? Motore.primaFrase(s.momento, 60) : 'Scena ' + (i + 1));
    const sezioni = [], indice = [];
    let n = 0; const capitolo = (id, titolo, sotto, ...corpo) => { n++; indice.push({ id, titolo, n, sotto }); sezioni.push(h('section.cap', { id }, h('header.cap-testa', h('span.cap-n', String(n).padStart(2, '0')), h('h2', titolo)), ...corpo)); };

    // --- Lore ---
    if (o.lore && lore.length) {
      const gruppi = TIPI.map(([t, nome]) => [nome, lore.filter(c => c.tipo === t).sort((a, b) => a.nome.localeCompare(b.nome, 'it'))]).filter(g => g[1].length);
      capitolo('lore', 'Persone e mondo', gruppi.map(g => g[0] + ' (' + g[1].length + ')'), gruppi.map(([nome, el]) => h('div.gruppo', h('h3', nome), el.map(c => { const leg = (c.collegamenti || []).map(id => p.lore.find(x => x.id === id)).filter(x => x && (master || !eSegreta(x))).map(x => x.nome);
        const luogo = c.mappa && M ? Mappa.perId(M, c.mappa) : null;
        return h('article.voce', h('h4', c.nome || 'Senza nome', master && eSegreta(c) ? h('span.marca', 'solo master') : null),
          c.sommario ? h('p.sommario', c.sommario) : null,
          c.tipo === 'personaggio' && (c.ruolo || c.voce || c.obiettivo || c.eta || c.oggi || c.passato) ? h('dl.dati', c.ruolo ? [h('dt', 'Ruolo'), h('dd', c.ruolo)] : null, c.eta ? [h('dt', 'Età'), h('dd', c.eta)] : null, c.oggi ? [h('dt', 'Oggi'), h('dd', c.oggi)] : null, c.passato ? [h('dt', 'Passato'), h('dd', c.passato)] : null, c.voce ? [h('dt', 'Voce'), h('dd', c.voce)] : null, c.obiettivo ? [h('dt', 'Obiettivo'), h('dd', c.obiettivo)] : null) : null,
          (() => { const rzD = id => id ? p.lore.find(x => x.id === id && x.tipo === 'razza' && (master || !eSegreta(x))) : null, md = c.tipo === 'razza' ? rzD(c.madre) : null, rp = c.tipo === 'personaggio' ? rzD(c.razza) : null, nat = id => (Lab.Motore.NATURE.find(x => x[0] === id) || [])[1];
            const figlie = c.tipo === 'razza' ? lore.filter(x => x.tipo === 'razza' && x.madre === c.id).map(x => x.nome) : [];
            const righe = [md ? ['Sottorazza di', md.nome] : null, c.tipo === 'razza' && c.natura && nat(c.natura) ? ['Natura', nat(c.natura)] : null, c.tipo === 'razza' && c.longevita ? ['Longevità', c.longevita] : null, c.tipo === 'razza' && c.tratti ? ['Tratti', c.tratti] : null, figlie.length ? ['Sottorazze', figlie.join(', ')] : null,
              rp ? ['Popolo', rp.nome + (rzD(rp.madre) ? ' (' + rzD(rp.madre).nome + ')' : '')] : null].filter(Boolean);
            return righe.length ? h('dl.dati', righe.map(([k, v]) => [h('dt', k), h('dd', v)])) : null; })(),
          par(c.testo),
          master && c.segreto ? riservato('Segreto', par(c.segreto)) : null,
          leg.length || (luogo && (master || !luogo.nascosto)) ? h('p.legami', leg.length ? 'Collegata a: ' + leg.join(', ') + '. ' : '', luogo && (master || !luogo.nascosto) ? 'Sulla mappa: ' + luogo.nome + '.' : '') : null); }))));
    }

    // --- Mappa ---
    if (o.mappa && M) {
      const c = Mappa.conteggi(M), vis = l => master || !l.nascosto, R = id => Mappa.regno(M, id);
      const ins = M.luoghi.filter(l => l.tipo !== 'ruin' && l.tipo !== 'cave' && vis(l)), rov = M.luoghi.filter(l => l.tipo === 'ruin' && vis(l)), cav = M.luoghi.filter(l => l.tipo === 'cave');
      const riga = l => h('tr', h('td.nome', l.nome), h('td.stretta', Mappa.tipoLuogo(l)), h('td', R(l.regno) ? R(l.regno).nome : ''), h('td', [l.descr, l.stato !== 'active' && l.stato !== 'hidden' ? Mappa.STATO_IT[l.stato] : null, l.terra].filter(Boolean).join(' · ')));
      capitolo('mondo', 'Il mondo sulla mappa', ['Regni', 'Guerre', 'Insediamenti', 'Rovine'].concat(master && cav.length ? ['Luoghi segreti'] : []),
        h('p.sommario', `Mondo generato dal seme ${M.fonte.seme}: ${c.regni} regni, ${c.insediamenti} insediamenti, ${c.rovine} rovine, ${c.fiumi} fiumi, ${c.conflitti} ${c.conflitti === 1 ? 'guerra' : 'guerre'}` + (c.interrotte ? `, ${c.interrotte} strade interrotte` : '') + '.'),
        h('div.gruppo', h('h3', 'Regni'), h('table.tab', h('thead', h('tr', h('th', 'Regno'), h('th', 'Gente'), h('th', 'Capitale'), h('th', 'Luoghi'))), h('tbody', M.regni.map(r => { const cap = M.luoghi.find(l => l.sid === r.capitale); return h('tr', h('td.nome', r.nome), h('td', r.profilo), h('td', cap ? cap.nome + (cap.tipo === 'ruin' ? ' (in rovina)' : '') : ''), h('td', String(M.luoghi.filter(l => l.regno === r.id && vis(l)).length))); })))),
        M.conflitti.length ? h('div.gruppo', h('h3', 'Guerre'), M.conflitti.map(g => { const s = Mappa.scheda(M, g.id, master); return h('article.voce', h('h4', g.nome), h('dl.dati', s.righe.filter(r => !/^Anno \d/.test(r[0])).map(([k, v]) => [h('dt', k), h('dd', v)])), h('ul.cronaca', s.righe.filter(r => /^Anno \d/.test(r[0])).map(([k, v]) => h('li', h('b', k + '. '), v)))); })) : null,
        ins.length ? h('div.gruppo', h('h3', 'Insediamenti'), h('table.tab', h('thead', h('tr', h('th', 'Nome'), h('th', 'Tipo'), h('th', 'Regno'), h('th', 'Note'))), h('tbody', ins.map(riga)))) : null,
        rov.length ? h('div.gruppo', h('h3', 'Rovine'), h('table.tab', h('thead', h('tr', h('th', 'Nome'), h('th', 'Regno'), h('th', 'Note'))), h('tbody', rov.map(l => h('tr', h('td.nome', l.nome), h('td', R(l.regno) ? R(l.regno).nome : ''), h('td', [l.descr, l.cronaca[l.cronaca.length - 1], l.terra].filter(Boolean).join(' · '))))))) : null,
        master && cav.length ? h('div.gruppo', riservato('Luoghi segreti', h('table.tab', h('thead', h('tr', h('th', 'Nome'), h('th', 'Dove'), h('th', 'Note'))), h('tbody', cav.map(l => { const a = Mappa.attorno(M, l.id, true), v = a.vicini[0]; return h('tr', h('td.nome', l.nome), h('td', [l.terra, v ? Mappa.kmTesto(v.km) + ' da ' + v.l.nome : null].filter(Boolean).join(', ')), h('td', l.descr)); }))))) : null);
    }

    // --- Scene ---
    if (p.scene.length) {
      const blocchi = p.scene.map((s, i) => { const att = Motore.flagAttivi(p, s.id), ered = (s.flagUsati == null ? Motore.flagPertinenti(p, s, att) : att.filter(f => s.flagUsati.includes(f.t))).filter(f => master || !f.m);
        const pg = (s.personaggi || []).map(nomeDi).filter(Boolean), tono = (Motore.TONI.find(t => t.id === s.tono) || {}).nome;
        const luogoM = s.luogo && s.luogo.t === 'mappa' && M ? Mappa.perId(M, s.luogo.id) : null, luogoSegreto = luogoM && luogoM.nascosto;
        const lascia = (s.flagSet || []).filter(f => f.t && (master || !f.m)), chiude = (s.flagClear || []).filter(t => master || !(Motore.flagAttivi(p, s.id).find(f => f.t === t) || {}).m);
        const bivio = (k, solo) => { const r = s.rami[k]; if (!r || !(r.titolo || r.testo)) return null; const scelto = s.scelta === k, fl = (r.set || []).filter(f => f.t && (master || !f.m)), battute = (r.dialoghi || []).filter(d => d && (d.x || '').trim());
          return h('article.bivio' + (scelto ? '.scelto' : ''), h('div.bivio-testa', h('span.lettera', k), h('div', h('div.eti', Motore.APPROCCI[k].nome + ' · ' + Motore.APPROCCI[k].sotto + (scelto ? ' · strada scelta' : '')), h('h5', r.titolo || 'Strada ' + k))),
                        r.postura || r.rischio ? h('p.assetto', r.postura ? [h('span.eti', 'Postura '), r.postura] : null, r.postura && r.rischio ? ' · ' : null, r.rischio ? [h('span.eti', 'Rischio '), r.rischio] : null) : null,
            par(r.testo),
            battute.length ? h('div.scambio', h('div.eti', 'Dialoghi'), battute.map(d => h('p.detto', h('b', (d.chi || '').trim() || 'Voce'), ' ', d.x.trim()))) : null,
            master && r.master ? riservato('Solo master', par(r.master)) : null,
            fl.length && !(solo && scelto) ? h('p.flag-riga', h('span.eti', 'Conseguenze '), fl.map(f => h('span.flag' + (f.m ? '.m' : ''), f.t))) : null); };
        let bivi = null;
        if (s.rami) { const quali = master ? (o.alternative || !s.scelta ? ['A', 'B', 'C'] : [s.scelta]) : (s.scelta ? [s.scelta] : ['A', 'B', 'C']);
          bivi = h('div.bivi', h('h4.sotto', !s.scelta ? 'Tre strade possibili' : quali.length > 1 ? 'Le tre strade' : 'La strada presa'), quali.map(k => bivio(k, quali.length === 1))); }
        const imm = o.immagini ? (s.immagini || []).filter(id => S.mini[id]) : [];
        return h('article.scena', { id: 'scena-' + s.id },
          h('header.scena-testa', h('span.scena-n', String(i + 1).padStart(2, '0')), h('div', h('h3', titoloScena(s, i)), h('p.meta', [s.luogo && s.luogo.nome && (master || !luogoSegreto) ? s.luogo.nome : null, tono ? 'tono ' + tono.toLowerCase() : null, pg.length ? pg.join(', ') : null].filter(Boolean).join(' · ')))),
          ered.length ? h('p.flag-riga', h('span.eti', 'Flag ereditati '), ered.map(f => h('span.flag' + (f.m ? '.m' : ''), f.t))) : null,
          s.momento ? h('div.momento', par(s.momento)) : null,
          imm.length ? h('div.figure', imm.map(id => h('figure', h('img', { src: S.mini[id].mini, alt: '', dataset: { img: id } }), S.mini[id].nota || S.mini[id].descr ? h('figcaption', S.mini[id].nota || S.mini[id].descr) : null))) : null,
          bivi,
          master && (s.copione || []).some(r => r.x) ? h('div.scambio', h('div.eti', 'Copione'), s.copione.filter(r => r.x).map(r => h('p.detto', r.chi ? h('b', nomeDi(r.chi) || 'Voce') : null, ' ', r.chi ? r.x : h('i', r.x), s.scontro && r.giro ? h('small', '  (mentre si combatte, giro ' + r.giro + ')') : null, (r.se || []).length ? h('small', '  (solo se ' + r.se.map(c => Lab.Trama.condAParole(p, c)).join(' e ') + ')') : null))) : null,
          master && (s.effetti || []).length ? h('p.flag-riga', h('span.eti', 'Qui cambia '), s.effetti.map(e => h('span.flag', Lab.Trama.effettoAParole(p, e)))) : null,
          master && (s.finale || s.poi || (s.scelte || []).length) ? h('div.esito', h('h4.sotto', s.finale ? 'Finale' : 'Come continua'), s.finale ? null : [s.scontro ? h('p', 'Si combatte contro ' + (Lab.Trama.contro(p, s) || 'nemici da decidere') + (s.scontro.gioco ? '. In gioco: ' + s.scontro.gioco : '') + '.') : null, (s.scelte || []).length ? h('ul', s.scelte.map(c => h('li', Lab.Trama.etichetta(s, c) || 'Scelta', (c.se || []).length ? ' (solo se ' + c.se.map(y => Lab.Trama.condAParole(p, y)).join(' e ') + ')' : '', ' → ', c.verso ? Lab.Trama.titolo(p, Lab.Trama.scena(p, c.verso)) : 'da decidere', (c.effetti || []).length ? '. ' + c.effetti.map(e => Lab.Trama.effettoAParole(p, e)).join('; ') : ''))) : h('p', 'Poi: ' + Lab.Trama.titolo(p, Lab.Trama.scena(p, s.poi)))]) : null,
          s.esito ? h('div.esito', h('h4.sotto', 'Com\'è andata'), par(s.esito)) : null,
          lascia.length ? h('p.flag-riga', h('span.eti', 'Flag lasciati '), lascia.map(f => h('span.flag' + (f.m ? '.m' : ''), f.t))) : null,
          chiude.length ? h('p.flag-riga', h('span.eti', 'Flag chiusi '), chiude.map(t => h('span.flag.chiuso', t))) : null,
          master && s.notaMaster ? riservato('Nota del master', par(s.notaMaster)) : null); });
      capitolo('scene', 'Scene', p.scene.map((s, i) => String(i + 1).padStart(2, '0') + '  ' + titoloScena(s, i)), blocchi);
    }

    // --- Continuita' ---
    const storia = []; { const aperti = new Map();
      p.scene.forEach((s, i) => { for (const t of s.flagClear || []) { const k = Motore.chiaveFlag(t), f = aperti.get(k); if (f) { f.chiuso = i + 1; aperti.delete(k); } }
        for (const f of s.flagSet || []) { if (!f.t || !f.t.trim()) continue; const k = Motore.chiaveFlag(f.t); if (aperti.has(k)) continue; const v = { t: f.t.trim(), m: !!f.m, nato: i + 1, chiuso: null }; aperti.set(k, v); storia.push(v); } }); }
    const sv = storia.filter(f => master || !f.m);
    if (sv.length) capitolo('continuita', 'Continuità', [sv.filter(f => !f.chiuso).length + ' flag aperti, ' + sv.filter(f => f.chiuso).length + ' chiusi'],
      h('p.sommario', 'I flag sono le conseguenze che la storia si porta dietro: nascono in una scena e restano validi finché un\'altra non li chiude.'),
      h('table.tab.flag-tab', h('thead', h('tr', h('th', 'Flag'), h('th', 'Nasce'), h('th', 'Si chiude'), h('th', 'Stato'))), h('tbody', sv.map(f => h('tr', h('td.nome', f.t, f.m ? h('span.marca', 'solo master') : null), h('td', 'scena ' + f.nato), h('td', f.chiuso ? 'scena ' + f.chiuso : ''), h('td', f.chiuso ? 'chiuso' : 'aperto'))))));

    const oggi = new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
    return h('div.doc.' + (master ? 'v-master' : 'v-giocatore'),
      h('section.copertina', h('div.cop-marchio', h('span', "Rokolam's Lab"), h('span', 'Regista della storia')),
        h('div.cop-centro', h('p.cop-sopra', master ? 'Copia del master' : 'Copia dei giocatori'), h('h1', p.titolo || 'Senza titolo'), p.sottotitolo ? h('p.cop-sotto', p.sottotitolo) : null),
        h('div.cop-piede', h('div.cop-vista' + (master ? '.m' : ''), master ? 'Versione Master · riservata' : 'Versione Giocatore'),
          h('dl', p.autore ? [h('dt', 'Autore'), h('dd', p.autore)] : null, h('dt', 'Data'), h('dd', oggi), M ? [h('dt', 'Mondo'), h('dd', 'seme ' + M.fonte.seme)] : null, h('dt', 'Contenuto'), h('dd', [p.scene.length + (p.scene.length === 1 ? ' scena' : ' scene'), lore.length + ' schede', sv.length + ' flag'].join(', '))))),
      h('section.indice', h('h2', 'Indice'), h('ol', indice.map(v => h('li', h('a', { href: '#' + v.id, onclick: e => { e.preventDefault(); const el = document.getElementById(v.id); if (el) el.scrollIntoView({ behavior: 'smooth' }); } }, h('span.i-n', String(v.n).padStart(2, '0')), h('span.i-t', v.titolo)), v.sotto && v.sotto.length ? h('ul', v.sotto.map(x => h('li', x))) : null)))),
      sezioni,
      h('footer.colofone', "Composto con Rokolam's Lab · " + oggi + (master ? ' · Copia riservata al master' : '')));
  }

  // Sostituisce le miniature con le immagini piene, poi segnala che il documento e' pronto.
  async function caricaImmagini(doc) { const el = [...doc.querySelectorAll('img[data-img]')];
    await Promise.all(el.map(async im => { try { const i = await Archivio.immagine(im.dataset.img); if (i) { im.src = i.data; if (im.decode) await im.decode().catch(() => { }); } } catch { /* resta la miniatura */ } }));
    document.documentElement.dataset.stampa = 'pronta'; }

  function pagina(p, master) {
    const doc = costruisci(p, master);
    const b = Lab.barra({ titolo: 'Anteprima di stampa', sotto: (master ? 'Versione Master' : 'Versione Giocatore') + ' · ' + p.titolo, indietro: () => Lab.vai('p/' + p.id + '/esporta'),
      azioni: h('button.btn.piccolo.pri', { onclick: () => window.print(), style: 'margin-right:6px' }, icona('stampa', 'p'), 'Stampa o salva PDF') });
    delete document.documentElement.dataset.stampa;
    return { barra: b, main: h('main.foglio-area', h('div.foglio', doc)), classe: 'in-stampa', dopo: () => caricaImmagini(doc) };
  }

  Lab.Stampa = { costruisci, pagina };
})(typeof globalThis !== 'undefined' ? globalThis : this);
