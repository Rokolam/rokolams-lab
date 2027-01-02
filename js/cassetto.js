// Rokolam's Lab: storie e mappe uguali su tutti i dispositivi. Senza account: un codice, creato qui, che si scrive sull'altro dispositivo.
// Tutto parte gia' cifrato (AES-GCM) con chiavi ricavate dal codice: il servizio non legge ne' i testi ne' i nomi. Il servizio e' servizio/cassetto.js.
// Regola: niente si perde. Se la stessa cosa e' cambiata da due parti, restano tutte e due; se una parte l'ha tolta e l'altra l'ha cambiata, resta quella cambiata.
(function (root) {
  'use strict';
  const Lab = root.Lab, { h, icona, avviso, Archivio } = Lab, S = Lab.S, KV = 'cassetto', LETTERE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', enc = new TextEncoder(), dec = new TextDecoder();
  const SERVIZIO = '', daCasa = /^(localhost|127\.0\.0\.1)$/.test(root.location ? root.location.hostname : '');   // l'indirizzo di prova vale solo aprendo l'app da questo computer
  const Io = { server: (daCasa && root.LAB_SERVIZIO) || SERVIZIO, stato: '', ultima: '', errore: '' };   // server vuoto = funzione spenta: non compare da nessuna parte e non parte nessuna richiesta
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), sha = async t => hex(await crypto.subtle.digest('SHA-256', enc.encode(t))), copia = x => JSON.parse(JSON.stringify(x));

  // ---------- codice e chiavi ----------
  const nuovoCodice = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => LETTERE[x % 32]).join(''), bello = c => c.replace(/(.{4})(?=.)/g, '$1-'), pulito = t => { const c = String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 16 && [...c].every(x => LETTERE.includes(x)) ? c : ''; };
  let chiaviDi = null; async function chiavi(codice) {
    if (chiaviDi && chiaviDi.codice === codice) return chiaviDi; const k = await crypto.subtle.importKey('raw', enc.encode(codice), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('rokolams-lab cassetto 1'), iterations: 200000 }, k, 112 * 8));
    return chiaviDi = { codice, id: hex(b.slice(0, 16)), gettone: hex(b.slice(16, 48)), aes: await crypto.subtle.importKey('raw', b.slice(48, 80), 'AES-GCM', false, ['encrypt', 'decrypt']), mac: await crypto.subtle.importKey('raw', b.slice(80, 112), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']) };
  }
  const nomeCifrato = async (C, nome) => hex(await crypto.subtle.sign('HMAC', C.mac, enc.encode(nome))).slice(0, 40);
  const passa = async (b, T) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(T)).arrayBuffer());
  async function chiudi(C, k, o) { let b = enc.encode(JSON.stringify(o)), z = 0; if (root.CompressionStream) { b = await passa(b, new CompressionStream('gzip')); z = 1; } const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(k) }, C.aes, b)), out = new Uint8Array(13 + c.length); out[0] = z; out.set(iv, 1); out.set(c, 13); return out; }
  async function apri(C, k, buf) { const b = new Uint8Array(buf); let d = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(1, 13), additionalData: enc.encode(k) }, C.aes, b.slice(13))); if (b[0] === 1) { if (!root.DecompressionStream) throw new Error('Questo browser è troppo vecchio per leggere la copia'); d = await passa(d, new DecompressionStream('gzip')); } return JSON.parse(dec.decode(d)); }
  async function chiedi(C, metodo, dove, corpo) { const t = new AbortController(), via = setTimeout(() => t.abort(), 60000); try { return await fetch(Io.server + '/cassetto/' + C.id + dove, { method: metodo, body: corpo, signal: t.signal, cache: 'no-store', headers: { Authorization: 'Bearer ' + C.gettone } }); } finally { clearTimeout(via); } }

  // ---------- che cosa si tiene uguale ----------
  // Restano fuori i mondi del simulatore e i volti: i primi si rifanno dal seme, i secondi sono foto di persone e non escono dal dispositivo.
  const LISTE = { dungeon: () => Lab.DungeonViste, scorri: () => Lab.ScorriViste, scenari: () => Lab.ScenariViste, sutura: () => Lab.SuturaViste, luoghi: () => Lab.LuoghiViste, posti: () => Lab.PostiViste }, PROVA = /^p_(prova|prova_trama|demo)$/;
  // Chi ha appena toccato qualcosa ha forse una modifica che si sta ancora salvando: si aspetta.
  let tocco = 0; for (const e of ['pointerdown', 'keydown', 'input']) root.addEventListener(e, () => { tocco = Date.now(); }, true); const occupato = () => Lab.occupato() || S.sporco || Date.now() - tocco < 2500;
  const impronta = (nome, o) => nome[0] === 'i' && nome[1] === '/' ? sha(JSON.stringify([o.progetto, o.nome, o.nota, o.spunti, o.descr, o.w, o.h, (o.data || '').length, (o.mini || '').length])) : sha(JSON.stringify(o));
  async function uno(nome) { const [m, ...r] = nome.split('/'), id = r.join('/'); if (m === 'p') return Archivio.progetto(id); if (m === 'i') return Archivio.immagine(id); if (m === 'miei') return ((await Archivio.leggi('posti-miei')) || {})[id]; return ((await Archivio.leggi(m)) || []).find(x => x && x.id === id); }
  async function locali() {
    const M = new Map(), metti = async (nome, o) => M.set(nome, await impronta(nome, o)); const prog = (await Archivio.progetti()).filter(p => !PROVA.test(p.id));
    for (const p of prog) { for (const i of await Archivio.immaginiDi(p.id)) await metti('i/' + i.id, i); await metti('p/' + p.id, p); }
    for (const m of Object.keys(LISTE)) for (const x of (await Archivio.leggi(m)) || []) if (x && x.id) await metti(m + '/' + x.id, x); for (const [id, t] of Object.entries((await Archivio.leggi('posti-miei')) || {})) await metti('miei/' + id, t); return M;
  }
  // Una cosa arrivata da fuori entra dalla porta del suo modulo, cosi' l'elenco aperto sullo schermo e quello salvato restano lo stesso.
  async function applica(nome, o) {
    const [m, ...r] = nome.split('/'), id = r.join('/');
    if (m === 'p') { if (o) await Archivio.salvaProgetto(o); else await Archivio.eliminaProgetto(id); if (S.p && S.p.id === id) { S.sporco = false; S.p = null; } }
    else if (m === 'i') { if (o) await Archivio.salvaImmagine(o); else await Archivio.eliminaImmagine(id); if (S.p && o && S.p.id === o.progetto) S.p = null; }
    else if (m === 'miei') await Lab.PostiViste.mettiMio(id, o); else if (LISTE[m]) await LISTE[m]().metti(id, o); else return; if (canale) canale.postMessage({ nome, o });
  }
  const canale = root.BroadcastChannel ? new BroadcastChannel('rokolams-lab-cassetto') : null; if (canale) canale.onmessage = async e => { const { nome, o } = e.data || {}, m = String(nome).split('/')[0]; if (LISTE[m]) await LISTE[m]().metti(nome.slice(m.length + 1), o); else if (m === 'miei') await Lab.PostiViste.mettiMio(nome.slice(5), o); else if (S.p && !S.sporco && (nome === 'p/' + S.p.id || (o && o.progetto === S.p.id))) S.p = null; if (!occupato()) Lab.ridisegna(); };
  // La versione arrivata dall'altro dispositivo diventa una copia col suo nome: quella di qui resta dov'era.
  async function doppia(nome, o) {
    const m = nome.split('/')[0], y = copia(o), sigla = ' (dall\'altro dispositivo)'; if (m === 'i' || m === 'miei') return; y.id = (String(o.id).match(/^[a-z]+_/) || [''])[0] + Lab.uid('c').replace(/^c_?/, 'c');
    if (m === 'p') { y.titolo = (o.titolo || 'Storia') + sigla; const N = {}; for (const i of await Archivio.immaginiDi(o.id)) { const j = copia(i); j.id = Lab.uid('i'); j.progetto = y.id; N[i.id] = j.id; await Archivio.salvaImmagine(j); } for (const s of y.scene || []) s.immagini = (s.immagini || []).map(x => N[x]).filter(Boolean); }
    else if (m === 'sutura') { y.livello.nome.it += sigla; } else y.nome = (o.nome || 'Mappa') + sigla; await applica(m + '/' + y.id, y);
  }

  // ---------- un giro ----------
  let gira = null; const leggi = async () => (await Archivio.leggi(KV)) || null;
  const giro = () => gira || (gira = (async () => {
    const st = await leggi(); if (!Io.server || !st || !st.codice || navigator.onLine === false) return null; Io.stato = 'gira'; segna();
    // una scheda per volta: se un'altra lo sta gia' facendo, qui non serve
    try { const r = navigator.locks ? await navigator.locks.request('rokolams-lab-cassetto', { ifAvailable: true }, async l => { const s = l && await leggi(); return s && s.codice ? unGiro(s) : null; }) : await unGiro(st); Io.errore = ''; if (r) Io.ultima = r.ultima; if (r && r.rimasto) presto(); return r; }
    catch (e) { Io.errore = e.name === 'AbortError' || /fetch|network|load failed/i.test(e.message) ? 'Il servizio non risponde: riprovo da solo.' : e.message; return { errore: Io.errore }; }
    finally { Io.stato = ''; segna(); }
  })().finally(() => { gira = null; }));
  async function unGiro(st) {
    const C = await chiavi(st.codice), V = st.voci = st.voci || {}, tieni = () => Archivio.scrivi(KV, st), conto = { arrivate: 0, partite: 0, doppie: 0, tolte: 0 }; Lab.salvaSubito();
    let r = await chiedi(C, 'GET', '?da=' + (st.da || 0)); if (r.status === 404) { if (!st.unito) { r = await chiedi(C, 'PUT', ''); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).errore || 'Il servizio ha rifiutato'); r = await chiedi(C, 'GET', '?da=0'); } else throw new Error('La copia in rete non c\'è più. Le tue cose qui sono intatte: scollega e riattiva.'); } if (r.status === 403) throw new Error('Codice non valido'); if (!r.ok) throw new Error('Il servizio è occupato: riprovo da solo.');
    const L = await r.json(); st.unito = true; let M = await locali(), rimasto = false, vista = false; const daK = {}; for (const [k, v] of Object.entries(V)) daK[k] = v.nome; const nate = new Map(); for (const nome of M.keys()) { const k = await nomeCifrato(C, nome); nate.set(k, nome); }
    // le immagini prima dei progetti, cosi' una storia non arriva mai senza le sue
    const novita = L.voci.filter(v => !V[v.k] || V[v.k].rev !== v.rev), pronte = [];
    for (const v of novita) { if (v.tolto) { pronte.push([v, daK[v.k] || nate.get(v.k), null]); continue; } const q = await chiedi(C, 'GET', '/' + v.k); if (q.status === 404) { rimasto = true; continue; } if (!q.ok) throw new Error('Il servizio è occupato: riprovo da solo.'); const x = await apri(C, v.k, await q.arrayBuffer()); if (await nomeCifrato(C, x.n) !== v.k) continue; v.rev = Number(q.headers.get('X-Rev')) || v.rev; pronte.push([v, x.n, x.o]); }
    pronte.sort((a, b) => (/^i\//.test(b[1] || '') ? 1 : 0) - (/^i\//.test(a[1] || '') ? 1 : 0));
    for (const [v, nome, o] of pronte) {
      if (!nome) continue; if (occupato()) { rimasto = true; break; }   // chi sta scrivendo non si interrompe: si riprende al giro dopo
      const qui = await uno(nome), mia = qui ? await impronta(nome, qui) : '', base = V[v.k], cambiata = base ? mia !== base.imp : !!qui;
      if (!o) { if (qui && !cambiata) { await applica(nome, null); conto.tolte++; vista = true; } V[v.k] = { nome, rev: v.rev, imp: qui && cambiata ? '?' : '' }; await tieni(); continue; }
      const sua = await impronta(nome, o); if (mia !== sua) { if (qui && cambiata) { if (!/^(i|miei)\//.test(nome)) { await doppia(nome, o); conto.doppie++; vista = true; } V[v.k] = { nome, rev: v.rev, imp: '?' }; await tieni(); continue; } await applica(nome, o); conto.arrivate++; vista = true; }
      V[v.k] = { nome, rev: v.rev, imp: await impronta(nome, await uno(nome)) }; await tieni();
    }
    if (!rimasto) st.da = L.rev; if (vista) M = await locali();
    const fatti = new Set(), ferme = new Set(rimasto ? novita.map(v => v.k) : []);
    for (const [nome, imp] of M) { const k = nate.get(nome) || await nomeCifrato(C, nome); fatti.add(k); const b = V[k]; if ((b && b.imp === imp) || ferme.has(k)) continue; const o = await uno(nome); if (!o) continue; const vera = await impronta(nome, o), q = await chiedi(C, 'PUT', '/' + k + '?base=' + (b ? b.rev : 0), await chiudi(C, k, { n: nome, o })); if (q.status === 409) { rimasto = true; continue; } if (q.status === 507) throw new Error('Lo spazio in rete è finito: elimina qualche immagine o qualche mappa.'); if (q.status === 413) { conto.grandi = (conto.grandi || 0) + 1; continue; } if (!q.ok) throw new Error('Il servizio è occupato: riprovo da solo.'); V[k] = { nome, rev: (await q.json()).rev, imp: vera }; conto.partite++; await tieni(); }
    for (const [k, b] of Object.entries(V)) if (b.imp && !ferme.has(k) && !M.has(b.nome) && !(await uno(b.nome))) { const q = await chiedi(C, 'DELETE', '/' + k + '?base=' + b.rev); if (q.status === 409) { rimasto = true; continue; } if (!q.ok) throw new Error('Il servizio è occupato: riprovo da solo.'); V[k] = { nome: b.nome, rev: (await q.json()).rev, imp: '' }; conto.tolte++; await tieni(); }
    st.ultima = new Date().toISOString(); await tieni(); if (vista && !Lab.occupato()) Lab.ridisegna(); if (conto.doppie) avviso(conto.doppie === 1 ? 'Una cosa era cambiata su tutti e due i dispositivi: le trovi entrambe.' : conto.doppie + ' cose erano cambiate su tutti e due i dispositivi: le trovi entrambe.'); return Object.assign(conto, { ultima: st.ultima, rimasto });
  }

  // ---------- quando ----------
  const presto = Lab.antirimbalzo(() => giro(), 12000); let avviato = false;
  function avvia() { if (avviato || !Io.server) return; avviato = true; leggi().then(st => { if (st) { Io.ultima = st.ultima || ''; setTimeout(giro, 2500); } }); setInterval(() => { if (!document.hidden) giro(); }, 180000); document.addEventListener('visibilitychange', () => { giro(); }); addEventListener('online', () => giro());
    const s = Archivio.scrivi, p = Archivio.salvaProgetto; Archivio.scrivi = (k, v) => { if (LISTE[k] || k === 'posti-miei') presto(); return s(k, v); }; Archivio.salvaProgetto = x => { presto(); return p(x); }; }

  // ---------- Impostazioni ----------
  let riga = null; const segna = () => { if (riga && riga.isConnected) riga.textContent = Io.stato === 'gira' ? 'Sto controllando…' : Io.errore || (Io.ultima ? 'Tutto uguale alle ' + new Date(Io.ultima).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : 'Non ancora fatto'); };
  async function collega(codice, nuovo) { await Archivio.scrivi(KV, { codice, da: 0, voci: {}, unito: !nuovo, ultima: '' }); const r = await giro(); if (r && r.errore && !nuovo) { await Archivio.togli(KV); Lab.ridisegna(); return avviso(/non c'è più/.test(r.errore) ? 'Nessuna copia con questo codice: controlla le lettere.' : r.errore, 'errore'); } Lab.ridisegna(); avviso(nuovo ? 'Attivo. Scrivi il codice sull\'altro dispositivo.' : 'Collegato'); }
  async function sezione() {
    if (!Io.server || !(root.crypto && crypto.subtle)) return null; const st = await leggi(); if (!st) return Lab.sez('Uguale su telefono e computer', null, h('p.sotto', 'Storie e mappe restano le stesse su tutti i tuoi dispositivi. Niente account: qui nasce un codice, lo scrivi sull\'altro. In rete va solo una copia cifrata, che senza codice non si legge.'), h('div.fila', { style: 'margin-top:12px;flex-wrap:wrap' }, h('button.btn.pri', { 'data-cas-nuovo': '', onclick: () => collega(nuovoCodice(), true) }, 'Attiva su questo dispositivo'), h('button.btn', { 'data-cas-ho': '', onclick: async () => { const t = await Lab.chiedi({ titolo: 'Il codice dell\'altro dispositivo', ph: 'ABCD-EFGH-JKLM-NPQR', ok: 'Collega' }); if (t == null) return; const c = pulito(t); if (!c) return avviso('Il codice ha 16 fra lettere e numeri', 'errore'); collega(c, false); } }, 'Ho già un codice')));
    riga = h('p.nota', { role: 'status' }); setTimeout(segna); return Lab.sez('Uguale su telefono e computer', null, riga, h('p', { 'data-cas-codice': '', style: 'font:600 21px/1.4 ui-monospace,Consolas,monospace;letter-spacing:.04em;user-select:all;margin:10px 0' }, bello(st.codice)), h('p.nota', 'Scrivilo sull\'altro dispositivo, in questa stessa pagina. Chi ha il codice legge tutto: non darlo a nessuno, e tienilo da parte. Se lo perdi non si recupera. Volti e mondi del simulatore restano solo qui.'),
      h('div.fila', { style: 'margin-top:12px;flex-wrap:wrap' }, h('button.btn', { 'data-cas-ora': '', onclick: () => giro() }, icona('rigenera'), 'Controlla adesso'), h('button.btn', { onclick: async () => { try { await navigator.clipboard.writeText(bello(st.codice)); avviso('Codice copiato'); } catch { avviso('Tienilo premuto per copiarlo'); } } }, icona('copia'), 'Copia il codice'), h('button.btn', { 'data-cas-via': '', onclick: async () => { if (!await Lab.conferma({ titolo: 'Scollegare questo dispositivo?', testo: 'Storie e mappe restano qui, ma non si aggiornano più con l\'altro.', ok: 'Scollega', pericolo: false })) return; await Archivio.togli(KV); Io.ultima = Io.errore = ''; Lab.ridisegna(); } }, 'Scollega'), h('button.btn.peri', { onclick: async () => { if (!await Lab.conferma({ titolo: 'Cancellare la copia in rete?', testo: 'Le tue cose restano sui dispositivi. La copia in rete sparisce e non si recupera.' })) return; const r = await chiedi(await chiavi(st.codice), 'DELETE', '').catch(() => null); if (!r || !(r.ok || r.status === 404)) return avviso('Il servizio non risponde: riprova', 'errore'); await Archivio.togli(KV); Lab.ridisegna(); avviso('Copia in rete cancellata'); } }, 'Cancella la copia in rete')));
  }
  if (root.addEventListener) root.addEventListener('DOMContentLoaded', () => { if (!new URLSearchParams(location.search).get('esempio')) avvia(); });
  Lab.Cassetto = { Io, giro, avvia, sezione, collega, pulito, nuovoCodice, locali };
})(typeof globalThis !== 'undefined' ? globalThis : this);
