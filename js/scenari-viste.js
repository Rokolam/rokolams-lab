// Rokolam's Lab, scenari per RTS: le pagine. Si salvano solo le scelte (la mappa si rifa' uguale dal seme) e, a parte, la foto e l'elenco dei luoghi, cosi' uno scenario gia' fatto si riapre subito.
(function (root) {
  'use strict';
  const Lab = root.Lab, { h, icona, avviso, Archivio, S } = Lab, G = Lab.Scenari, CHIAVE = 'scenari', VISTE = 'scenari-viste/';
  const ora = () => new Date().toISOString(), copia = x => JSON.parse(JSON.stringify(x)), semeACaso = () => Math.random().toString(36).slice(2, 8), lato = () => Math.min(innerWidth, innerHeight) < 700 ? 2048 : 2560;
  const DIFFICOLTA = [[1, 'Facile'], [2, 'Normale'], [3, 'Dura']], SEGNO = { casa: 'Basi', campo: 'Basi', rocca: 'Roccaforti', avamposto: 'Avamposti', villaggio: 'Villaggi', miniera: 'Miniere', tana: 'Tane', rovina: 'Rovine', santuario: 'Santuari', locanda: 'Locande', torre: 'Torri', cripta: 'Cripte', mercenari: 'Mercenari', mulino: 'Fattorie' };
  const PARTI = { tu: 'tuo', nemico: 'del nemico', alleato: 'alleato', neutrale: 'di nessuno', ostile: 'ostile a tutti' }, parte = p => PARTI[p] || 'giocatore ' + p.slice(1);

  // ---------- il filo a parte ----------
  // Un lavoro per volta. Se il filo non parte, o non sa disegnare (telefoni vecchi), si fa tutto qui: la pagina si ferma qualche secondo ma la mappa arriva.
  let filo = null, n = 0; const attese = new Map(), stato = { dice: '', da: 0 }, sentono = new Set();
  const dice = t => { stato.dice = t; for (const f of sentono) f(t); };
  const spegni = motivo => { if (filo) filo.terminate(); filo = null; for (const a of attese.values()) a.ko(new Error(motivo)); attese.clear(); };
  const jpeg = t => new Promise((ok, ko) => t.toBlob(b => b ? ok(b) : ko(new Error('Il disegno non è riuscito')), 'image/jpeg', 0.9));
  async function quiDentro(d) { await new Promise(r => setTimeout(r, 60)); const r = G.servi(d, dice); return { m: r.m, testo: r.testo, foto: r.tela && await jpeg(r.tela), piccola: r.piccola && await jpeg(r.piccola) }; }
  function chiedi(d) {
    if (!root.Worker || !root.OffscreenCanvas || chiedi.no) return quiDentro(d);
    if (!filo) { filo = new Worker('js/scenari-lavoro.js'); filo.onmessage = ({ data: r }) => { const a = attese.get(r.n); if (!a) return; if (r.dice) return dice(r.dice); attese.delete(r.n); if (r.errore) a.ko(new Error(r.errore)); else a.ok(r); }; filo.onerror = () => { chiedi.no = true; spegni('filo'); }; }
    return new Promise((ok, ko) => { const i = ++n; attese.set(i, { ok, ko }); filo.postMessage(Object.assign({ n: i }, d)); }).catch(e => { if (e.message === 'smesso') throw e; chiedi.no = true; spegni('filo'); return quiDentro(d); });
  }

  // ---------- archivio ----------
  let cache = null;
  const tutte = async () => cache || (cache = ((await Archivio.leggi(CHIAVE)) || []).filter(x => x && x.id && x.par)), salva = async () => { await Archivio.scrivi(CHIAVE, cache); if (Archivio.proteggi) Archivio.proteggi(); };
  const metti = async (id, v) => { const l = await tutte(), i = l.findIndex(x => x.id === id); if (v) { if (i >= 0) l[i] = v; else l.unshift(v); } else if (i >= 0) l.splice(i, 1); await salva(); };
  const minuti = d => d < 55 ? 'circa ' + d + ' minuti' : 'circa ' + (Math.round(d / 30) / 2).toString().replace('.', ',').replace(',5', ' e mezza').replace(/^1$/, 'un') + (Math.round(d / 30) / 2 < 2 ? ' ora' : ' ore');
  const misura = p => { const m = G.misura(G.normalizza(p)); return m.l + ' × ' + m.a + ' metri'; };
  const sotto = x => { const p = G.normalizza(x.par); return [p.modo === 'schermaglia' ? p.giocatori + ' giocatori' : G.MISSIONI[p.missione].nome, G.AMBIENTI[p.ambiente].nome, misura(p)].join(' · '); };
  const misureFoto = () => ({ pagina: 1440, larga: innerWidth < 960 ? Math.min(innerWidth - 36, 760) : 740 });
  // La mappa di uno scenario: dalla foto tenuta da parte, o costruita adesso. Due che la chiedono insieme aspettano lo stesso lavoro.
  const inCorso = new Map(), rocce = new Map(); let inMano = null;   // l'ultima fatta: se la memoria del telefono e' piena la foto non si salva, e senza questa la pagina la rifarebbe senza fine
  const daParte = async (x, k) => { if (inMano && inMano.k === k) return inMano; const c = await Archivio.leggi(VISTE + x.id).catch(() => null); return c && c.k === k && c.piccola ? c : null; };
  function vista(x) {
    const k = G.chiave(x.par); if (inCorso.has(k)) return inCorso.get(k);
    const p = (async () => {
      const c = await daParte(x, k); if (c) return c;
      stato.da = Date.now(); dice('Comincio'); const r = await chiedi(Object.assign({ fa: 'foto', par: x.par, da: x.tentativo && x.tk === k ? x.tentativo : 0, lato: lato() }, misureFoto())), v = { k, foto: r.foto, piccola: r.piccola, m: r.m }; inMano = v;
      Object.assign(x, { tentativo: r.m.tentativo, tk: k }); if (!x.nome) x.nome = x.titolo = r.m.titolo; if ((await tutte()).includes(x)) { await Archivio.scrivi(VISTE + x.id, v).catch(() => { }); await salva(); } return v;
    })().finally(() => inCorso.delete(k)); inCorso.set(k, p); return p;
  }
  async function crea(nome, par) { const l = await tutte(), x = { id: 'r_' + Lab.uid(), nome, par: G.normalizza(par), creato: ora(), aggiornato: ora() }; l.unshift(x); await salva(); Lab.vai('scenari/' + x.id); return x; }
  async function rinomina(x) { const v = await Lab.chiedi({ titolo: 'Nome dello scenario', valore: x.nome, ph: 'Come si chiama' }); if (v == null || !v.trim()) return; x.nome = v.trim(); x.aggiornato = ora(); await salva(); Lab.ridisegna(); }
  async function duplica(x) { const l = await tutte(), y = copia(x), v = await Archivio.leggi(VISTE + x.id).catch(() => null); y.id = 'r_' + Lab.uid(); y.nome = (x.nome || 'Scenario') + ' (copia)'; y.creato = y.aggiornato = ora(); l.splice(l.indexOf(x) + 1, 0, y); if (v) await Archivio.scrivi(VISTE + y.id, v); await salva(); Lab.ridisegna(); avviso('Duplicato'); }
  async function elimina(x, dopo) { if (!await Lab.conferma({ titolo: 'Eliminare «' + (x.nome || 'lo scenario') + '»?', testo: 'Sparisce dall\'elenco. I file che hai già scaricato restano. Subito dopo puoi ancora annullare.' })) return; const prima = cache.slice(); cache = cache.filter(q => q.id !== x.id); await salva(); await Archivio.togli(VISTE + x.id); if (dopo) dopo(); else Lab.ridisegna(); avviso('Scenario eliminato', '', { eti: 'Annulla', fai: async () => { cache = prima; await salva(); Lab.ridisegna(); } }); }
  // La mappa di prima non si perde: le sue scelte restano nello scenario e un tasto la riporta (e poi torna a questa).
  const tieni = x => ({ par: x.par, nome: x.nome, titolo: x.titolo, tentativo: x.tentativo, tk: x.tk });
  async function cambia(x, par) { const suo = x.nome && x.nome !== x.titolo; x.prima = tieni(x); x.par = G.normalizza(par); delete x.tentativo; if (!suo) x.nome = ''; x.aggiornato = ora(); S.ui.sn2 = null; await salva(); Lab.ridisegna(); }
  async function riprendi(x) { const q = x.prima; x.prima = tieni(x); Object.assign(x, q); x.aggiornato = ora(); S.ui.sn2 = null; await salva(); Lab.ridisegna(); }
  const nomeFile = x => Lab.nomeFile(x.nome || 'scenario');
  async function perIlGioco(x, tasto) { if (tasto) tasto.disabled = true; avviso('Preparo il file per il gioco…'); try { const r = await chiedi({ fa: 'gioco', par: x.par, da: x.tk === G.chiave(x.par) ? x.tentativo : 0, nome: x.nome }); Lab.scarica(nomeFile(x) + '.scenario.json', r.testo); avviso('File scaricato'); } catch (e) { if (e.message !== 'smesso') avviso('Il file non è riuscito: ' + e.message, 'errore'); } if (tasto) tasto.disabled = false; }

  // ---------- scelte ----------
  function form(st) {
    const box = h('div.dg-form.sn-form'), gruppo = (voci, k, aria) => h('div.chips', { role: 'radiogroup', 'aria-label': aria }, voci.map(([id, nome]) => h('button.chip', { type: 'button', role: 'radio', 'aria-pressed': String(st[k] === id), 'aria-checked': String(st[k] === id), dataset: { par: k + '-' + id }, onclick: () => { st[k] = id; rifai(); const b = box.querySelector('[data-par="' + k + '-' + id + '"]'); if (b) b.focus({ preventScroll: true }); } }, nome)));
    const blocco = (eti, el, nota) => h('div.campo', h('span', eti), el, nota ? h('p.nota', nota) : null);
    function rifai() {
      const sk = st.modo === 'schermaglia'; if (!sk && st.missione === 'schermaglia') st.missione = 'rocca';
      const seme = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'vuoto = a caso', 'aria-label': 'Seme', oninput: () => { st.seme = seme.value; } }); seme.value = st.seme || '';
      const missione = h('select', { 'aria-label': 'Missione', onchange: () => { st.missione = missione.value; rifai(); } }, Object.entries(G.MISSIONI).filter(([k]) => k !== 'schermaglia').map(([k, v]) => h('option', { value: k, selected: st.missione === k }, v.nome)));
      box.replaceChildren(...[
        blocco('A che cosa serve', gruppo([['campagna', 'Campagna'], ['schermaglia', 'Schermaglia']], 'modo', 'A che cosa serve'), sk ? 'Tutti contro tutti, partenze alla pari: vince l\'ultima base in piedi.' : 'Una missione della storia, con obiettivi, eventi e nemici già al loro posto.'),
        sk ? blocco('Giocatori', gruppo([2, 3, 4, 5, 6, 7, 8].map(v => [v, String(v)]), 'giocatori', 'Giocatori')) : blocco('Missione', missione, G.MISSIONI[st.missione].frase),
        sk ? blocco('Grandezza', gruppo(Object.entries(G.AMPIEZZE).map(([k, v]) => [k, v.nome]), 'ampiezza', 'Grandezza'), misura(st) + '. ' + { compatta: 'Ci si scontra presto.', normale: 'Spazio per costruire e per girare attorno.', ampia: 'Partite lunghe, molto da conquistare prima di incontrarsi.' }[st.ampiezza])
          : blocco('Grandezza', gruppo(Object.entries(G.TAGLIE).map(([k, v]) => [k, v.nome]), 'taglia', 'Grandezza'), misura(st) + '.'),
        blocco('Ambiente', gruppo(Object.entries(G.AMBIENTI).map(([k, v]) => [k, v.nome]), 'ambiente', 'Ambiente')),
        Lab.altre('scenari', sk ? null : blocco('Difficoltà', gruppo(DIFFICOLTA, 'difficolta', 'Difficoltà')),
          blocco('Risorse', gruppo([[4, 'Quattro'], [1, 'Solo oro']], 'risorse', 'Risorse'), st.risorse === 1 ? 'Tutte le miniere danno oro.' : 'Oro, metallo, pietra e cristallo, ognuna nella roccia dove si trova davvero.'),
          blocco('Seme', h('div.fila', h('div.cresce', seme), h('button.btn', { type: 'button', onclick: () => { seme.value = st.seme = semeACaso(); } }, icona('rigenera'), 'Tira')), 'Stesso seme e stesse scelte, stessa mappa.'))].filter(Boolean));
    }
    rifai(); return box;
  }
  const parDa = st => Object.assign({}, st, { seme: String(st.seme || '').trim() || semeACaso() });
  const quanto = st => st.modo === 'schermaglia' && (st.giocatori > 4 || st.ampiezza === 'ampia') ? 'Una mappa così grande chiede da pochi secondi a un minuto; sul telefono anche di più. Lascia l\'app aperta.' : 'Ci vogliono pochi secondi.';

  async function paginaElenco(errore) {
    const lista = await tutte(), ui = S.ui.sn = S.ui.sn || Object.assign(G.normalizza({ giocatori: 4 }), { seme: '' }), nome = h('input', { type: 'text', placeholder: 'Nome (facoltativo)', 'aria-label': 'Nome del nuovo scenario', autocomplete: 'off' }), tempo = h('p.nota', quanto(ui)), scelte = form(ui); scelte.addEventListener('click', () => { tempo.textContent = quanto(ui); });
    const menu = x => Lab.menu(x.nome || 'Scenario', [{ eti: 'Apri', icona: 'freccia', fai: () => Lab.vai('scenari/' + x.id) }, { eti: 'Modifica il nome', icona: 'penna', fai: () => rinomina(x) }, { eti: 'Duplica', icona: 'copia', fai: () => duplica(x) }, { eti: 'File per il gioco', icona: 'esporta', fai: () => perIlGioco(x) }, { eti: 'Elimina', icona: 'cestino', pericolo: true, fai: () => elimina(x) }], sotto(x));
    return { barra: Lab.barra({ titolo: 'Scenari RTS', sotto: 'Mappe', indietro: () => Lab.vai('') }), main: h('main',
      h('div.testa', h('h1.titolone', 'Scenari RTS'), h('p.sotto', 'Campi di battaglia visti dall\'alto: monti, fiumi, miniere, villaggi, nemici e obiettivi. Ogni cosa sta dove avrebbe un motivo di stare.')),
      errore ? h('div.avvertenza.err', icona('avviso'), errore) : null,
      lista.length ? h('div.lista', lista.map(x => Lab.pressione(h('div.riga', h('a.corpo', { href: '#/scenari/' + x.id, draggable: 'false' }, h('b', x.nome || 'Ancora da costruire'), h('small', sotto(x))), h('span.fine', Lab.tastoAltro(x.nome || 'lo scenario', () => menu(x)))), () => menu(x)))) : null,
      Lab.sez(lista.length ? 'Nuovo scenario' : 'Il primo scenario', null, scelte, h('div.fila', { style: 'margin-top:18px' }, h('div.cresce', nome), h('button.btn.pri', { 'data-crea-scenario': '', onclick: () => { const p = parDa(ui); ui.seme = ''; crea(nome.value.trim(), p); } }, icona('piu'), 'Crea')), tempo)) };
  }

  // ---------- uno scenario ----------
  async function apriLuogo(x, s) {
    const posto = h('div.sn-vicino', h('p.nota', 'Avvicino la mappa…')); let url = '';
    chiedi({ fa: 'luogo', id: s.id, par: x.par, da: x.tk === G.chiave(x.par) ? x.tentativo : 0, lato: 1000 }).then(r => { if (!posto.isConnected) return; url = URL.createObjectURL(r.foto); posto.replaceChildren(h('img', { src: url, alt: 'La mappa attorno a ' + s.nome })); }, () => posto.replaceChildren(h('p.nota', 'Il dettaglio non è riuscito.')));
    await Lab.foglio(chiudi => [h('div.pannello-testa', h('b', s.nome), h('small', G.SITI[s.tipo].nome + ', ' + parte(s.parte))), posto, h('p.sn-serve', s.serve),
      h('dl.visore-info', [['Perché qui', s.perche], ['Risorsa', s.risorsa], ['Chi ci vive', s.creature], ['Forza di chi la difende', s.forza || ''], ['Dove', Math.round(s.x) + ' metri da ovest, ' + Math.round(s.y) + ' da nord']].filter(r => r[1]).flatMap(([a, b]) => [h('dt', a), h('dd', String(b))])),
      h('button.btn.largo', { onclick: () => chiudi(null) }, 'Chiudi')]); if (url) URL.revokeObjectURL(url);
  }
  const indirizzi = new Map(); const indirizzo = (k, b) => { if (!indirizzi.has(k)) { if (indirizzi.size > 5) { const [a, u] = indirizzi.entries().next().value; URL.revokeObjectURL(u); indirizzi.delete(a); } indirizzi.set(k, URL.createObjectURL(b)); } return indirizzi.get(k); };
  function corpo(x, v, ui) {
    const m = v.m, k = G.chiave(x.par), sk = x.par.modo === 'schermaglia', im = h('img', { src: indirizzo(x.id + k + (ui.rocce ? 'r' : 'p'), ui.rocce ? rocce.get(k).piccola : v.piccola), alt: 'Mappa dello scenario', draggable: 'false' });
    const grande = () => Lab.visore({ titolo: x.nome, sotto: sotto(x), elemento: h('img', { src: indirizzo(x.id + k + (ui.rocce ? 'R' : ''), ui.rocce ? rocce.get(k).foto : v.foto), alt: im.alt }), nomeFile: nomeFile(x) + (ui.rocce ? '-rocce' : '') + '.jpg', info: [['Misura', m.l + ' × ' + m.a + ' metri'], ['Luoghi', m.luoghi.length], ['Seme', x.par.seme]] });
    const mostra = async (r, b) => { if (r === !!ui.rocce) return; if (r && !rocce.has(k)) { b.disabled = true; b.textContent = 'Rocce…'; try { const q = await chiedi(Object.assign({ fa: 'foto', par: x.par, da: x.tentativo, lato: lato(), strato: 'rocce' }, misureFoto())); if (rocce.size > 3) rocce.clear(); rocce.set(k, q); } catch (e) { if (e.message !== 'smesso') avviso('Le rocce non si disegnano: ' + e.message, 'errore'); b.disabled = false; b.textContent = 'Rocce'; return; } } ui.rocce = r; if (S.ui.sn2 === ui) Lab.ridisegna(); };
    const gruppi = Object.entries(m.luoghi.reduce((a, s) => { (a[SEGNO[s.tipo]] = a[SEGNO[s.tipo]] || []).push(s); return a; }, {})), obiettivo = o => h('li' + (o.principale ? '.prima' : ''), h('span', o.testo), o.premio ? h('small', 'Premio: ' + o.premio + '.') : null), no = m.prove.filter(p => !p.ok);
    return [h('div.sn-sinistra', h('button.sn-mappa', { 'aria-label': 'Apri la mappa a tutto schermo', onclick: grande }, im),
      h('div.fila.sn-sotto', h('div.chips', { role: 'radiogroup', 'aria-label': 'Che cosa si vede' }, [[false, 'Mappa'], [true, 'Rocce']].map(([r, t]) => h('button.chip', { role: 'radio', 'aria-pressed': String(!!ui.rocce === r), dataset: { strato: r ? 'rocce' : 'mappa' }, onclick: e => mostra(r, e.currentTarget) }, t))), h('button.btn.piccolo', { 'data-grande': '', onclick: grande }, icona('cerca', 'p'), 'A tutto schermo')),
      ui.rocce ? h('div.dg-legenda', m.rocce.map(([t, c]) => h('span', h('i', { style: 'background:' + c }), t))) : null),
    h('div.sn-destra', h('div.chips.dg-dati', h('span.tag.a', m.l + ' × ' + m.a + ' m'), h('span.tag', 'dura ' + minuti(m.durata)), h('span.tag', m.luoghi.length + ' luoghi'), h('button.tag.seme', { 'aria-label': 'Copia il seme ' + x.par.seme, onclick: async () => { try { await navigator.clipboard.writeText(x.par.seme); avviso('Seme copiato: ' + x.par.seme); } catch { avviso('Seme: ' + x.par.seme); } } }, icona('copia'), 'seme ' + x.par.seme)),
      h('p.sn-apertura', m.apertura),
      h('div.fila.dg-azioni', h('button.btn.pri', { 'data-gioco': '', onclick: e => perIlGioco(x, e.currentTarget) }, icona('esporta'), 'File per il gioco'), h('button.btn', { 'data-altra': '', onclick: () => cambia(x, Object.assign({}, x.par, { seme: semeACaso() })) }, icona('rigenera'), 'Un\'altra così'), h('button.btn', { 'data-scelte': '', onclick: () => scelte(x) }, icona('ingranaggio'), 'Cambia le scelte'), x.prima ? h('button.btn', { 'data-prima': '', onclick: () => riprendi(x) }, icona('annulla'), 'Quella di prima') : null),
      Lab.sez('Obiettivi', null, h('ul.sn-obiettivi', m.obiettivi.map(obiettivo))),
      m.eventi.length ? Lab.sez('Che cosa succede', null, h('ul.sn-eventi', m.eventi.map(e => h('li', h('b', e.nome), h('span', e.dice))))) : null,
      Lab.sez('Luoghi', null, h('p.nota', 'Tocca un luogo per vederlo da vicino e sapere perché sta lì.'), gruppi.map(([t, l]) => h('details.sc-elenco', h('summary', t, h('span.sn-quanti', String(l.length))), h('div.lista', l.map(s => h('button.riga', { dataset: { luogo: s.id }, onclick: () => apriLuogo(x, s) }, h('div.corpo', h('b', s.nome), h('small', [s.risorsa, s.creature, parte(s.parte)].filter(Boolean).join(' · '))), h('span.fine', icona('freccia')))))))),
      h('p.dg-verifica' + (m.ok ? '' : '.no'), icona(m.ok ? 'spunta' : 'avviso', 'p'), m.ok ? h('span', h('b', 'Si può giocare.'), ' A ogni luogo si arriva a piedi, i fiumi arrivano in fondo, lungo ogni percorso ci passa un esercito' + (sk ? ' e nessuno parte avvantaggiato.' : '.')) : h('span', h('b', 'Qualcosa non torna.'), ' ' + no.map(p => p.nome + ': ' + p.dice).join('. ') + '. Provane un\'altra.')),
      h('p.nota', 'Nel file ci sono il terreno con le altezze, le rocce, dove si può costruire, i luoghi, gli oggetti, gli alberi, gli obiettivi e gli eventi. Il gioco deve imparare a leggerlo: la grafica la mette lui.'))];
  }
  function scelte(x) { const q = Object.assign({}, x.par, { seme: '' }); Lab.foglio(chiudi => [h('h2', 'Cambia le scelte'), form(q), h('div.pannello-azioni', h('button.btn', { onclick: () => chiudi(null) }, 'Annulla'), h('button.btn.pri', { 'data-primo': '', onclick: () => chiudi(true) }, 'Rifai la mappa'))]).then(ok => { if (ok === true) cambia(x, parDa(q)); }); }
  async function paginaScenario(x) {
    const ui = S.ui.sn2 = S.ui.sn2 && S.ui.sn2.id === x.id ? S.ui.sn2 : { id: x.id, rocce: false }, k = G.chiave(x.par), pronta = !inCorso.has(k) && await daParte(x, k), main = h('main.sn'); if (ui.rocce && !rocce.has(k)) ui.rocce = false;
    const menu = () => Lab.menu(x.nome || 'Scenario', [{ eti: 'Modifica il nome', icona: 'penna', fai: () => rinomina(x) }, { eti: 'Duplica', icona: 'copia', fai: () => duplica(x) }, { eti: 'Elimina', icona: 'cestino', pericolo: true, fai: () => elimina(x, () => Lab.vai('scenari')) }], sotto(x));
    const pagina = { barra: Lab.barra({ titolo: x.nome || 'Scenario nuovo', sotto: sotto(x), indietro: () => Lab.vai('scenari'), azioni: Lab.tastoAltro(x.nome || 'lo scenario', menu) }), main, classe: 'largo sn-largo' };
    if (pronta) { main.append(...corpo(x, pronta, ui)); return pagina; }
    const passo = h('p', stato.dice || 'Comincio'), tempo = h('small', ''), sente = t => { passo.textContent = t; }, orologio = setInterval(() => { if (main.isConnected) tempo.textContent = Math.round((Date.now() - stato.da) / 1000) + ' secondi'; }, 1000), fine = () => { clearInterval(orologio); sentono.delete(sente); };
    sentono.add(sente); main.append(h('div.sn-attesa', { role: 'status' }, h('div.sn-onda', h('i'), h('i'), h('i')), h('h2', 'Costruisco la mappa'), passo, tempo, h('button.btn', { 'data-smetti': '', onclick: () => { spegni('smesso'); Lab.vai('scenari'); } }, 'Lascia stare')));
    vista(x).then(() => { fine(); if (main.isConnected) Lab.ridisegna(); }, e => { fine(); if (e.message !== 'smesso' && main.isConnected) main.replaceChildren(h('div.vuoto', h('h2', 'La mappa non è riuscita'), h('p', e.message), h('div.fila', h('button.btn.pri', { onclick: () => cambia(x, Object.assign({}, x.par, { seme: semeACaso() })) }, 'Provane un\'altra')))); });
    return pagina;
  }
  async function pagina(r) { if (!r.length) return paginaElenco(); const x = (await tutte()).find(q => q.id === r[0]); return x ? paginaScenario(x) : paginaElenco('Quello scenario non c\'è più su questo dispositivo.'); }
  Lab.ScenariViste = { metti, pagina, conta: async () => (await tutte()).length, crea, tutte, chiedi };
})(typeof globalThis !== 'undefined' ? globalThis : this);
