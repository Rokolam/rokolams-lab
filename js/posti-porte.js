// Rokolam's Lab: le porte sullo sfondo. Una porta puo' dare su una stanza nuova, o su un altro scenario.
// La regola e' una sola: l'edificio e' una scatola gia' decisa, profonda due stanze (davanti e dietro) e larga quanto le stanze davanti, piano per piano. Si riempie cio' che dentro la scatola e' libero; la scatola non cresce mai.
(function (root) {
  'use strict';
  const Lab = root.Lab, P = Lab.Posti, { cose, stanze: S, tipi: TIPI } = Lab.PostiDati, copia = x => JSON.parse(JSON.stringify(x)), quale = (m, z) => z.corpo >= 0 ? m.corpi[z.corpo] : null;
  const dentro = (z, c) => c >= z.c && c < z.c + z.w, aperta = (m, z) => P.APERTE.test(z.id) && !z.dietro && z.p >= 0 && !m.stanze.some(q => q.corpo === z.corpo && !q.dietro && q.p === z.p + 1 && q.c < z.c + z.w && q.c + q.w > z.c);
  const dietroA = (m, z, c) => m.stanze.find(q => q.dietro && q.corpo === z.corpo && q.p === z.p && dentro(q, c)), scalaQui = (m, z, c) => m.scale.some(s => s.corpo === z.corpo && s.c === c && (s.p === z.p || s.p === z.p - 1)), uscitaQui = (m, z, c) => (m.uscite || []).find(u => { const q = m.stanze[u.k]; return u.c === c && q.p === z.p && q.corpo === z.corpo && !!q.dietro === !!z.dietro && !!q.fuori === !!z.fuori; });
  // Lo spazio dietro il muro, alla colonna c: libero solo se davanti c'e' una stanza chiusa dello stesso edificio e nessuno lo occupa gia'.
  const libero = (m, z, c) => { const f = m.stanze.find(q => !q.dietro && q.corpo === z.corpo && q.p === z.p && dentro(q, c)); return !!f && !aperta(m, f) && !dietroA(m, z, c) && !uscitaQui(m, f, c); };
  const colonne = z => Array.from({ length: z.w }, (_, i) => z.c + i), entrata = (m, z) => { const C = quale(m, z); return C && C.strada && C.entra === z.k && z.w === 1; };

  // Una stanza privata non si attraversa: dietro ci sta solo un locale al suo servizio (camera col bagno, cucina con la dispensa).
  const ANNESSI = /^(bagno|latrina|spogliatoio|ripostiglio|dispensa|cella_frigo|archivio|caveau|passaggio_segreto|sterilizzazione|cantina|legnaia|stanza_mia)$/, privata = z => !(S[z.id] || {}).passa && !z.messo;
  // Dove si puo' aprire una stanza dietro a questa: [{c, da, w}] oppure {no: perche'}
  function posti(m, k) {
    const z = m.stanze[k], C = quale(m, z); if (z.fuori || !C) return { no: z.id === 'davanti' ? 'Dietro questo tratto di strada c\'è già un edificio.' : 'Qui sei all\'aperto: non c\'è un muro con una stanza dietro. Puoi mettere una strada verso un altro scenario.' };
    if (C.forma === 'treno') return { no: 'Un vagone è largo una stanza sola: dietro quella parete c\'è fuori.' }; if (z.dietro) return { no: 'Questa stanza è già in fondo: dietro c\'è il muro esterno, e una stanza in più uscirebbe dalla sagoma dell\'edificio.' }; if (z.scala) return { no: 'Nel blocco delle scale la porta non ci sta: ci passano i gradini.' }; if (aperta(m, z)) return { no: 'È all\'aperto: non c\'è un muro dove mettere la porta.' }; if (entrata(m, z)) return { no: 'Qui c\'è già la porta da cui si entra, e il blocco è largo una stanza sola.' };
    if (privata(z) && ANNESSI.test(z.id) && z.id !== 'stanza_mia') return { no: 'Da qui non si passa per andare in un\'altra stanza: apri la porta da un corridoio, da una sala o da una camera.' };
    const v = []; for (const c of colonne(z)) { if (scalaQui(m, z, c) || !libero(m, z, c)) continue; let a = c, b = c; while (libero(m, z, a - 1)) a--; while (libero(m, z, b + 1)) b++; v.push({ c, da: a, w: b - a + 1 }); } return v.length ? v : { no: 'Dietro è già tutto occupato: un\'altra stanza uscirebbe dalla sagoma dell\'edificio.' };
  }
  const larga = (id, v) => Math.min(S[id].w, Math.max(...v.map(q => q.w)));
  const sta = (id, p) => { const q = S[id].piano; return q === '-' ? p < 0 : q === '0' ? p === 0 : q === '+' || q === '^' ? p > 0 : q === '='; };
  // Dove entra un mezzo o un carico serve la strada davanti: non puo' stare dietro una porta.
  const COI_MEZZI = P.MEZZI;
  let comuni = null; const comune = id => { if (!comuni) { comuni = new Map(); for (const t of Object.values(TIPI)) for (const x of new Set(t.stanze.map(v => v.id))) comuni.set(x, (comuni.get(x) || 0) + 1); } return (comuni.get(id) || 0) > 12; };
  // Le stanze che dietro a questa hanno senso, le piu' sensate prima.
  function consigli(m, k, quante) {
    const v = posti(m, k); if (v.no) return []; const z = m.stanze[k], C = quale(m, z), T = TIPI[C.tipo] || TIPI[m.tipo], delTipo = new Set((T ? T.stanze : []).map(x => x.id)), ci = new Map(); for (const q of m.stanze) ci.set(q.id, (ci.get(q.id) || 0) + 1);
    return Object.keys(S).filter(id => id !== 'davanti' && !/^stanza_mia|vano/.test(id) && !P.APERTE.test(id) && !COI_MEZZI.test(id) && (delTipo.has(id) || comune(id)) && sta(id, z.p) && m.epoca >= S[id].ep[0] && m.epoca <= S[id].ep[1] && !/corridoio|pianerottolo|scale/.test(id) && (!privata(z) || ANNESSI.test(id))).map(id => [((S[id].vicino || []).includes(z.id) || (S[z.id] && S[z.id].vicino.includes(id)) ? 4 : 0) + (delTipo.has(id) ? 3 : 0) - (ci.get(id) || 0) * 1.5 - Math.abs(S[id].z - (S[z.id] ? S[z.id].z : 1)) * 0.3, id]).filter(x => x[0] > 1).sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1)).slice(0, quante || 8).map(x => x[1]);
  }
  // Mette una cosa in una stanza gia' arredata, senza coprire porte, scale o altre cose.
  function posa(m, z, id, r) {
    const buchi = m.porte.filter(p => ((p.tipo === 'fondo' || p.tipo === 'ingresso_fondo') && p.a === z.k) || (p.tipo === 'scala' && (p.a === z.k || p.b === z.k))).map(p => (p.c - z.c) * 6 + 3).concat((m.uscite || []).filter(u => u.k === z.k).map(u => (u.c - z.c) * 6 + 3)), C = cose[id], q = P.strato(C), occ = z.cose.filter(o => P.strato(cose[o.id]) === q).map(o => [o.x - P.quanto(o, z) / 2, o.x + P.quanto(o, z) / 2]); if (q === 'a' || q === 'm') for (const x of buchi) occ.push([x - 0.75, x + 0.75]);
    for (const f of C.w > 1.6 ? [1, 0.74] : [1]) { const w = Math.min(C.w * f, z.w * 6 - 0.8), v = []; for (let x = 0.45 + w / 2; x <= z.w * 6 - 0.45 - w / 2 + 1e-9; x += 0.15) if (!occ.some(([a, b]) => x + w / 2 + 0.12 > a && x - w / 2 - 0.12 < b)) v.push([Math.min(x, z.w * 6 - x, ...occ.map(([a, b]) => x < a ? a - x : x - b)) + r(), x]); if (!v.length) continue; const o = { id, x: +v.sort((a, b) => b[0] - a[0])[0][1].toFixed(2) }; if (w < C.w) o.w = +w.toFixed(2); z.cose.push(o); z.cose.sort((a, b) => a.x - b.x); return true; } return false;
  }
  // Le cose che stavano dove adesso c'e' la porta si spostano, e se non c'e' posto se ne vanno.
  function sgombera(m, z, x, r) { const via = z.cose.filter(o => { const q = P.strato(cose[o.id]); return (q === 'a' || q === 'm') && Math.abs(o.x - x) < P.quanto(o, z) / 2 + (q === 'm' ? 0.6 : 0.7); }); z.cose = z.cose.filter(o => !via.includes(o)); const perse = []; for (const o of via) if (!posa(m, z, o.id, r)) perse.push(cose[o.id].nome); return perse; }
  function riempi(m, z, n, r) { for (const id of ['quadro', 'tappeto', 'torcia', 'giara', 'sedia', 'casse', 'cesto', 'lampada']) if (z.cose.length < n && cose[id] && m.epoca >= cose[id].ep[0] && m.epoca <= cose[id].ep[1]) posa(m, z, id, r); }
  // Una frase che la stanza nuova rende falsa si corregge: non e' un motivo per rifiutare la porta.
  const aggiorna = m => { if (m.origine == null) return; const o = P.passi(m, m.origine), max = Math.max(...m.stanze.filter(z => !z.fuori).map(z => o.get(z.k) || 0)); for (const z of m.stanze) for (const s of z.segni || []) if (/più lontana dai malati/.test(s.testo) && (o.get(z.k) || 0) < max) s.testo = 'Chi stava bene si è chiuso qui, lontano dai malati'; };
  const prova = (m, prima) => { aggiorna(m); const g = P.controlla(m), v = P.controlla(prima); return g.length > v.length ? g.find(x => !v.includes(x)) || g[0] : ''; };

  // Apre una porta sul fondo della stanza k e ci mette dietro una stanza. st = {id, nome?}; c = colonna, se si vuole scegliere.
  function apri(m0, k, st, c) {
    const v = posti(m0, k); if (v.no) return v; if (!S[st.id]) return { no: 'Non conosco questa stanza.' }; const z0 = m0.stanze[k]; if (!sta(st.id, z0.p) && st.id !== 'stanza_mia') return { no: { '-': 'Questa stanza ha senso solo sotto terra.', '0': 'Questa stanza ha senso solo al piano terra.', '+': 'Questa stanza ha senso solo ai piani alti.', '^': 'Questa stanza ha senso solo in alto.', t: 'Questa sta sul tetto, a cielo aperto: non dietro una porta.', f: 'Questa sta all\'aperto: non dietro una porta.' }[S[st.id].piano] || 'Questa stanza qui non ha senso.' }; if (privata(z0) && !ANNESSI.test(st.id)) return { no: 'Per arrivarci si dovrebbe attraversare «' + z0.nome + '», che è privata: qui dietro va bene solo un locale al suo servizio, come un bagno o un ripostiglio.' }; if (COI_MEZZI.test(st.id)) return { no: 'Qui ci entrano mezzi e carichi: serve la strada davanti, dietro una porta non ci arrivano.' }; if (P.APERTE.test(st.id)) return { no: 'È uno spazio a cielo aperto: chiuso fra i muri non può stare.' };
    const m = copia(m0), z = m.stanze[k], r = Lab.Dungeon.prng(m.seme + '|porta|' + m.stanze.length), q = (c != null && v.find(x => x.c === c)) || v.slice().sort((a, b) => b.w - a.w)[0], w = Math.min(S[st.id].w, q.w), da = Math.max(q.da, Math.min(q.c, q.da + q.w - w)), n = { k: m.stanze.length, id: st.id, nome: st.nome || S[st.id].nome, c: da, p: z.p, w, corpo: z.corpo, dietro: true, mia: true, cose: [] }; if (privata(z0)) n.annessa = true;
    if (!st.nome) { const u = m.stanze.filter(x => x.id === st.id); if (u.length) { let i = u.length + 1; while (m.stanze.some(x => x.nome === S[st.id].nome + ' ' + i)) i++; n.nome = S[st.id].nome + ' ' + i; } }
    m.stanze.push(n); m.porte.push({ a: k, b: n.k, tipo: 'fondo', c: q.c }); const perse = sgombera(m, z, (q.c - z.c) * 6 + 3, r); for (const id of S[st.id].cose) if (cose[id] && m.epoca >= cose[id].ep[0] && m.epoca <= cose[id].ep[1]) posa(m, n, id, r); riempi(m, n, 2, r); riempi(m, z, 1, r);
    const g = prova(m, m0); return g ? { no: g } : { mappa: m, k: n.k, perse };
  }
  // Toglie una stanza sul retro che ha una porta sola. Il resto dell'edificio non si muove: la scatola resta la stessa.
  function togli(m0, k) {
    const z = m0.stanze[k]; if (!z.dietro) return { no: 'Si tolgono solo le stanze sul retro: una davanti lascerebbe un buco nell\'edificio.' }; if (m0.porte.filter(p => p.a === k || p.b === k).length > 1) return { no: 'Da questa stanza si passa per andare altrove.' };
    const m = copia(m0), su = x => x > k ? x - 1 : x; m.stanze.splice(k, 1); for (const q of m.stanze) q.k = su(q.k); m.porte = m.porte.filter(p => p.a !== k && p.b !== k); for (const p of m.porte) { p.a = su(p.a); p.b = su(p.b); } for (const C of m.corpi) if (C.entra != null) C.entra = su(C.entra); m.inizio = su(m.inizio); for (const n of ['origine']) if (m[n] != null) m[n] = m[n] === k ? m.inizio : su(m[n]); if (m.servizi) m.servizi = m.servizi.filter(s => s.k !== k).map(s => Object.assign(s, { k: su(s.k) })); if (m.uscite) m.uscite = m.uscite.filter(u => u.k !== k).map(u => Object.assign(u, { k: su(u.k) }));
    const g = prova(m, m0); return g ? { no: 'Non si può togliere. ' + g } : { mappa: m };
  }

  // Dove puo' stare una porta verso un altro scenario: colonne, oppure {no}.
  function varchi(m, k) {
    const z = m.stanze[k], C = quale(m, z); if (z.id === 'davanti') return { no: 'Dietro questo tratto di strada c\'è già un edificio.' }; if (z.scala) return { no: 'Nel blocco delle scale la porta non ci sta: ci passano i gradini.' };
    if (C && P.SOSPESO(C.forma) && C.forma !== 'treno' && !/camera_stagna|hangar_navette|^ponte/.test(z.id)) return { no: 'Dietro questa parete non c\'è terra. Da qui si esce solo dal ponte, dalla camera stagna o dall\'attracco.' }; if (z.p > 0 && !(C && P.SOSPESO(C.forma))) return { no: 'Qui sei in alto e dietro il muro c\'è il vuoto. Una porta verso un altro scenario sta al piano terra, sotto terra o all\'aperto.' }; if (entrata(m, z)) return { no: 'Qui c\'è già la porta da cui si entra, e il blocco è largo una stanza sola.' };
    const v = colonne(z).filter(c => { if (scalaQui(m, z, c) || uscitaQui(m, z, c) || m.porte.some(p => /fondo/.test(p.tipo) && p.c === c && (p.a === k || p.b === k))) return false; return z.dietro || z.fuori || !C || !dietroA(m, z, c); }); return v.length ? v : { no: z.dietro ? 'Questa stanza è larga un blocco solo e la sua porta c\'è già.' : 'Dietro ogni blocco di questa stanza c\'è già un\'altra stanza: per uscire si passa da lì.' };
  }
  const comeUscita = (m, k) => { const z = m.stanze[k]; return z.p < 0 ? 'galleria' : z.fuori || z.corpo < 0 ? 'strada' : 'porta'; };
  function altrove(m0, k, posto, c) { const v = varchi(m0, k); if (v.no) return v; const m = copia(m0), z = m.stanze[k], x = c != null && v.includes(c) ? c : v[v.length - 1], r = Lab.Dungeon.prng(m.seme + '|uscita|' + k); m.uscite = (m.uscite || []).concat({ k, c: x, posto: posto.id, nome: posto.nome, come: comeUscita(m, k) }); sgombera(m, z, (x - z.c) * 6 + 3, r); if (S[z.id] && S[z.id].cose.length) riempi(m, z, 1, r); const g = prova(m, m0); return g ? { no: g } : { mappa: m }; }
  // La stessa porta vista dall'altra parte: sta il piu' vicino possibile a dove quel posto comincia.
  function ritorno(m, posto) { const d = P.passi(m, m.inizio), v = m.stanze.filter(z => !varchi(m, z.k).no).sort((a, b) => (b.fuori ? 1 : 0) - (a.fuori ? 1 : 0) || d.get(a.k) - d.get(b.k))[0]; if (!v) return { no: 'Da quel posto non si può tornare: non ha una parete libera a terra.' }; return altrove(m, v.k, posto, varchi(m, v.k)[0]); }
  const chiudi = (m0, i) => { const m = copia(m0); m.uscite.splice(i, 1); return { mappa: m }; };
  Lab.PostiPorte = { posti, consigli, apri, togli, varchi, altrove, ritorno, chiudi, libero, aperta, larga };
})(typeof globalThis !== 'undefined' ? globalThis : this);
