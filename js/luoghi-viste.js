// Rokolam's Lab: il modulo «Luoghi». Il generatore sta in luoghi/ (copiato da tools/luoghi.mjs, non si modifica qui) e si carica la prima volta che serve.
// Di un luogo si salvano le scelte E la mappa intera: si riapre uguale anche quando il generatore cambia, e sul telefono senza rifare i conti.
(function (root) {
  'use strict';
  const Lab = root.Lab, { h, icona, avviso, Archivio } = Lab, S = Lab.S, CHIAVE = 'luoghi', ora = () => new Date().toISOString(), copia = x => JSON.parse(JSON.stringify(x));

  // ---------- il generatore, a richiesta ----------
  let pronto = null, versione = '', originale = null;
  const metti = (el) => new Promise((ok, ko) => { el.onload = ok; el.onerror = () => ko(new Error('Il generatore dei luoghi non si è caricato. Riprova con la rete.')); document.head.append(el); });
  function carica() {
    return pronto || (pronto = (async () => {
      const e = await (await fetch('luoghi/elenco.json')).json(); versione = e.versione;
      await Promise.all([...e.css.map(f => metti(h('link', { rel: 'stylesheet', href: 'luoghi/' + f }))), ...e.js.map(f => { const s = h('script', { src: 'luoghi/' + f }); s.async = false; return metti(s); })]);   // async = false: si scaricano insieme ma partono in ordine
      const N = root.Luoghi.nuovo; originale = N.genera; return N;
    })().catch(e => { pronto = null; throw e; }));
  }

  // ---------- archivio ----------
  let cache = null; const tutti = async () => cache || (cache = ((await Archivio.leggi(CHIAVE)) || []).filter(x => x && x.id && x.scelte)), salva = async () => { await Archivio.scrivi(CHIAVE, cache); Archivio.proteggi(); };
  // Una cosa arrivata dall'altro dispositivo (js/cassetto.js): entra nell'elenco gia' aperto, senza riscrivere quello che c'era.
  const mettiDaFuori = async (id, v) => { const l = await tutti(), i = l.findIndex(x => x.id === id); if (v) { if (i >= 0) l[i] = v; else l.unshift(v); } else if (i >= 0) l.splice(i, 1); await salva(); };
  const DI = { casa: 'Casa', accampamento: 'Accampamento', avamposto: 'Avamposto', citta: 'Città' }, sotto = x => x.nome === x.titolo ? DI[x.scelte.tipo] || 'Luogo' : x.titolo || 'Luogo';
  const uguali = (a, b) => { const k = s => JSON.stringify(Object.entries(s).filter(([n]) => n !== 'vista').map(([n, v]) => [n, String(v)]).sort()); return k(a) === k(b); };
  async function rinomina(x) { const n = await Lab.chiedi({ titolo: 'Nome del luogo', ph: x.nome, valore: x.nome }); if (n == null || !n.trim()) return; x.nome = n.trim(); x.aggiornato = ora(); await salva(); Lab.ridisegna(); }
  async function duplica(x) { const l = await tutti(), y = copia(x); Object.assign(y, { id: 'l_' + Lab.uid(), nome: x.nome + ' (copia)', creato: ora(), aggiornato: ora() }); l.unshift(y); await salva(); avviso('Copia creata'); Lab.ridisegna(); }
  async function elimina(x, dopo) { if (!await Lab.conferma({ titolo: 'Eliminare «' + x.nome + '»?', testo: 'Sparisce dall\'elenco. Subito dopo puoi ancora annullare.' })) return; await tutti(); const prima = cache.slice(); cache = cache.filter(q => q.id !== x.id); await salva(); if (dopo) dopo(); else Lab.ridisegna(); avviso('Luogo eliminato', '', { eti: 'Annulla', fai: async () => { cache = prima; await salva(); Lab.ridisegna(); } }); }
  // Il luogo visto di lato: nasce un posto nuovo (js/posti-luogo.js), il luogo resta com'e'.
  async function inPosto(luogo, scelte, nome) {
    try { await carica(); } catch (e) { return avviso(e.message, 'errore'); } let r; try { r = Lab.PostiLuogo.converti(luogo, scelte, nome); } catch { r = { errore: 'Questo luogo non si riesce a vedere di lato. Prova con un altro numero.' }; }
    if (r.errore) return avviso(r.errore, 'errore'); await Lab.PostiViste.daLuogo(r.mappa, nome); avviso('Ecco il luogo visto di lato');
  }
  const menu = (x, dentro) => Lab.menu(x.nome, [dentro ? null : { eti: 'Apri', icona: 'freccia', fai: () => Lab.vai('luoghi/' + x.id) }, x.luogo ? { eti: 'Guardalo di lato', icona: 'mappa', fai: () => inPosto(x.luogo, x.scelte, x.nome) } : null, { eti: 'Modifica il nome', icona: 'penna', fai: () => rinomina(x) }, { eti: 'Duplica', icona: 'copia', fai: () => duplica(x) }, { eti: 'Elimina', icona: 'cestino', pericolo: true, fai: () => elimina(x, dentro ? () => Lab.vai('luoghi') : null) }].filter(Boolean), sotto(x));

  // ---------- pagine ----------
  const riga = x => Lab.pressione(h('div.riga', h('a.corpo', { href: '#/luoghi/' + x.id, draggable: 'false' }, h('b', x.nome), h('small', sotto(x) + ' · ' + Lab.dataBreve(x.aggiornato))), h('span.fine', Lab.tastoAltro(x.nome, () => menu(x)))), () => menu(x));
  // Una casella e un elenco solo. Gli altri modi di fare una mappa stanno sotto, e quello che si e' gia' salvato con loro si ritrova qui.
  const altrove = [['sutura', () => Lab.SuturaViste.tutte(), x => x.livello.nome.it, 'Livello di gioco'], ['dungeon', () => Lab.DungeonViste.tutti(), x => x.nome, 'Dungeon'], ['scorri', () => Lab.ScorriViste.tutte(), x => x.nome, 'Mappa a salti']];
  async function paginaElenco(errore) {
    const quando = x => String(x.aggiornato || x.creato || ''), miei = await tutti(), scritti = await Lab.PostiViste.tutti(), voci = [...miei.map(x => [quando(x), () => riga(x)]), ...scritti.map(x => [quando(x), () => Lab.PostiViste.riga(x)])];
    for (const [via, leggi, nome, che] of altrove) for (const x of await leggi().catch(() => [])) voci.push([quando(x), () => h('div.riga', h('a.corpo', { href: '#/' + via + '/' + x.id, draggable: 'false' }, h('b', nome(x)), h('small', che + (quando(x) ? ' · ' + Lab.dataBreve(quando(x)) : ''))))]);
    voci.sort((a, b) => a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0);
    const altro = (via, nome, cosa) => h('div.riga', h('a.corpo', { href: '#/' + via, draggable: 'false' }, h('b', nome), h('small', cosa)));
    return { barra: Lab.barra({ titolo: 'Luoghi', sotto: "Rokolam's Lab", indietro: () => Lab.vai('') }), main: h('main',
      h('div.testa', h('h1.titolone', 'Che luogo ti serve?'), h('p.sotto', 'Scrivilo a parole tue. Lo vedi dall\'alto coi mobili, di lato a stanze e da fuori, e poi lo cambi come vuoi.')),
      errore ? h('div.avvertenza.err', icona('avviso'), errore) : null,
      Lab.PostiViste.casella(), Lab.PostiViste.elenco(),
      voci.length ? Lab.sez('I tuoi luoghi', null, h('div.lista', voci.map(x => x[1]()))) : null,
      Lab.sez('Se ti serve una cosa precisa', null, h('div.lista.lu-altri',
        altro('luoghi/nuovo', 'Casa, accampamento o rovina su misura', 'Scegli tu mondo, persone, minaccia e indizi'),
        altro('sutura', 'Livello per 18 SECONDS', 'Nemici, nascondigli e uscite, pronto per il gioco'),
        altro('dungeon', 'Dungeon da gioco di ruolo', 'Pianta a quadretti con trappole e bottino, per chi fa il master'),
        altro('scorri', 'Mappa a salti', 'Un mondo a scorrimento con pozzi, cunicoli e stanze segrete')))) };
  }
  async function paginaLuogo(id) {
    const x = id === 'nuovo' ? null : (await tutti()).find(q => q.id === id); if (!x && id !== 'nuovo') return paginaElenco('Luogo non trovato su questo dispositivo.');
    const N = await carica(), scelte = Object.assign({}, x ? x.scelte : S.ui0Luoghi || { seme: String(1 + Math.floor(Math.random() * 99999)) }); let m = null, ora_ = scelte;
    // Con le scelte di un luogo salvato si dà la mappa salvata, non una rifatta.
    N.genera = s => x && x.luogo && uguali(s, x.scelte) ? copia(x.luogo) : originale(s);
    const tasto = h('button.btn.piccolo.pri', { disabled: true, onclick: () => tieni() }, 'Salva'), segna = () => { const uguale = !!x && uguali(ora_, x.scelte); tasto.disabled = !m || uguale; porta.disabled = corto.disabled = !m; tasto.textContent = uguale ? 'Salvato' : 'Salva'; };
    const portalo = () => m && inPosto(m, ora_, x && uguali(ora_, x.scelte) ? x.nome : N.titolo(ora_)), porta = h('button.btn.pri', { disabled: true, 'data-porta-luogo': '', onclick: portalo }, icona('mappa'), 'Guardalo di lato'), corto = h('button.btn.piccolo', { disabled: true, 'aria-label': 'Guardalo di lato', onclick: portalo }, 'Di lato');   // quello in alto si vede senza scorrere tutti i filtri
    async function nuovo() { const t = N.titolo(ora_), n = await Lab.chiedi({ titolo: 'Come si chiama questo luogo?', ph: t }); if (n == null) return; const l = await tutti(), y = { id: 'l_' + Lab.uid(), nome: n.trim() || t, titolo: t, scelte: copia(ora_), luogo: copia(m), versione, creato: ora(), aggiornato: ora() }; l.unshift(y); await salva(); S.ui0Luoghi = null; avviso('Luogo salvato'); Lab.vai('luoghi/' + y.id); }
    async function sopra() { Object.assign(x, { titolo: N.titolo(ora_), scelte: copia(ora_), luogo: copia(m), versione, aggiornato: ora() }); await salva(); segna(); avviso('«' + x.nome + '» aggiornato'); }
    const tieni = () => !m ? null : !x ? nuovo() : Lab.menu('Salvare questa mappa?', [{ eti: 'Come luogo nuovo', icona: 'piu', fai: nuovo }, { eti: 'Al posto di «' + x.nome + '»', icona: 'penna', fai: sopra }], 'Quella di prima resta, se ne fai uno nuovo.');
    const el = N.pagina({ scelte, cambia: s => { ora_ = s; if (!x) S.ui0Luoghi = Object.assign({}, s); segna(); }, pronto: (k, s) => { m = k; ora_ = Object.assign({}, s); segna(); } });
    return { barra: Lab.barra({ titolo: x ? x.nome : 'Luogo nuovo', sotto: 'Luoghi', indietro: () => Lab.vai('luoghi'), azioni: h('div.fila', { style: 'gap:6px;flex:none' }, corto, tasto, x ? Lab.tastoAltro(x.nome, () => menu(x, true)) : null) }), main: h('main.largo.luogo', el, h('div.luogo-porta', h('div.fila', porta), h('p.nota', 'Lo stesso luogo a stanze e piani. Da lì puoi farne un livello di gioco.'))), classe: 'largo', dopo: () => { const q = el.querySelector('h1'); if (q && x) q.textContent = x.nome; } };
  }
  Lab.LuoghiViste = { metti: mettiDaFuori, pagina: async (r, errore) => r[0] ? paginaLuogo(r[0]) : paginaElenco(errore), conta: async () => (await tutti()).length, dimentica: () => { cache = null; }, carica };
})(typeof globalThis !== 'undefined' ? globalThis : this);
