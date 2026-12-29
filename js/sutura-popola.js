// Rokolam's Lab: «Popola». Mette da solo nemici, indizi e nascondigli in un livello gia' costruito, con la stessa curva della paura del generatore (js/sutura.js).
// Regola: quello che c'e' gia' non si tocca. Le cose messe dall'app portano auto: true; appena le sposti o le cambi il segno cade e diventano tue. Una stanza con mia: true l'app non la guarda nemmeno.
// I segni (auto, era, mia, popola) servono solo al Lab: U.pulito li toglie prima di esportare.
(function (root) {
  'use strict';
  const Lab = root.Lab, U = Lab.Sutura, { POSTI, CENTRO, TEMI, K, kDi, daK, kS } = U, CHE = ['nemici', 'indizi', 'nascondigli'];
  const E_INDIZIO = ['sagoma', 'buio', 'caduta_corpo', 'dietro'], ha = (s, t) => (s.oggetti || []).some(o => o.tipo === t);
  // Il mondo da cui vengono i nemici: il suo, oppure quello scelto quando il suo e' tranquillo (casa, nave).
  const mondoDi = (l, o) => { const T = TEMI[l.tema] || TEMI.lazzaro; return T.quieto ? TEMI[(o || l.popola || {}).da] || null : T; };
  const MONDI = Object.keys(TEMI).filter(k => Object.keys(TEMI[k].nemici).length);

  // Toglie quello che ha messo l'app. che: una delle tre cose, oppure niente per tutte. Il mobile che aveva lasciato il posto a un nascondiglio torna dov'era.
  function togli(l, che, k) {
    let n = 0; const via = (s, g, si) => { if (!s[g]) return; const v = []; for (const o of s[g]) { if (!o.auto || !si) { v.push(o); continue; } n++; if (o.era) v.push(Object.assign({}, o.era, { x: o.x })); } s[g] = v; };
    for (const s of l.stanze) if (!k || kS(s) === k) { via(s, 'nemici', !che || che === 'nemici'); via(s, 'eventi', !che || che === 'indizi'); via(s, 'oggetti', !che || che === 'nascondigli'); } return n;
  }
  const conta = l => { const o = { app: { nemici: 0, indizi: 0, nascondigli: 0 }, tuoi: { nemici: 0, indizi: 0, nascondigli: 0 }, mie: 0 }, piu = (q, g) => { o[q.auto ? 'app' : 'tuoi'][g]++; }; for (const s of l.stanze) { if (s.mia) o.mie++; for (const q of s.nemici || []) piu(q, 'nemici'); for (const q of s.eventi || []) if (E_INDIZIO.includes(q.tipo)) piu(q, 'indizi'); for (const q of s.oggetti || []) if (q.tipo === 'armadio') piu(q, 'nascondigli'); } return o; };
  // Il livello per il gioco, senza i segni del Lab.
  const pulito = l => { const q = U.copia(l); delete q.popola; for (const s of q.stanze) { delete s.mia; for (const g of ['nemici', 'eventi', 'oggetti']) for (const o of s[g] || []) { delete o.auto; delete o.era; } } return q; };
  // Un livello appena uscito dal generatore: nemici, indizi e nascondigli sono dell'app, cosi' si possono togliere o rifare.
  const segna = l => { if (l.approdo || (TEMI[l.tema] || {}).quieto) return l; for (const s of l.stanze) { for (const o of s.nemici || []) o.auto = true; for (const o of s.oggetti || []) if (o.tipo === 'armadio') o.auto = true; for (const o of s.eventi || []) if (o.quando === 'passa' && E_INDIZIO.includes(o.tipo)) o.auto = true; } l.popola = { nemici: true, indizi: true, nascondigli: true, giro: 0 }; return l; };
  // Da «li mette l'app» a «continuo io»: resta tutto dov'e' e diventa tuo.
  const tieni = l => { for (const s of l.stanze) for (const g of ['nemici', 'eventi', 'oggetti']) for (const o of s[g] || []) { delete o.auto; delete o.era; } delete l.popola; return true; };

  function motivo(l, o) {
    if (l.approdo) return 'È un luogo sicuro: niente nemici. Le persone le metti tu.'; if (!mondoDi(l, o)) return 'In questo mondo non ci sono nemici. Se li vuoi, scegli da quale mondo vengono.';
    if (U.strada(l).stanze.length < 3) return 'La strada dall\'inizio alla fine è troppo corta o interrotta: serve qualche stanza in più.'; return '';
  }

  // Una prova sola, col suo dado. l e' una copia gia' ripulita. Torna quante cose voleva mettere e non ci sono state.
  function prova(l, o, r) {
    const T = mondoDi(l, o), per = l.pericolo || 2, R = U.rete(l), st = R.st, S = U.strada(l, R), W = S.stanze, via = new Set(W), F = [...via], ini = kDi(l.inizio), fine = kDi(l.fine), qua = l.quadro ? kDi(l.quadro) : '', dist = U.visita(R, ini), T0 = TEMI[l.tema] || T;
    const dopo = new Map(); W.forEach((k, i) => { if (i + 1 < W.length) dopo.set(k, (dopo.get(k) || []).concat(W[i + 1])); }); const w0 = new Map(F.map(k => [k, Math.max(U.peso(st.get(k), null), ...(dopo.get(k) || []).map(q => U.peso(st.get(k), st.get(q))))]));
    const liberi = s => POSTI.filter(x => !(s.nemici || []).concat(s.persone || []).some(q => U.vicinoA(q.x) === x)), suoi = s => (s.nemici || []).length > 0;
    // Dove un nemico non va: vicino alla partenza, dove c'e' qualcuno da salvare o un pezzo di storia, dove i nemici li hai messi tu, dove hai detto «la riempio io».
    const niente = k => { const s = st.get(k); return s.mia || suoi(s) || !dist.has(k) || dist.get(k) < 2 || ha(s, 'storia') || ha(s, 'superstite') || (s.persone || []).length > 0; }, lotta = o.nemici && !T.soloAperti;
    const V = (T.varianti || []).find(v => v[0] === l.variante), grande = Math.max(0.6, Math.min(2.6, l.stanze.length / 18)), attesi = lotta ? Math.max(1, Math.round((1.2 + per * 0.75) * (V ? V[3] : 1) * T.quanti * grande)) : 0, forza = F.length > 4 && lotta ? 2 + r.int(F.length - 4) : -1;
    const limiti = (k, i, n) => { const s = st.get(k), a = w0.get(k); if (s.mia || suoi(s)) return [a, a]; const alto = lotta && !niente(k) ? (liberi(s).length > 1 ? 3 : 2) : 1, no = o.indizi || a === 1 ? -1 : 1; if (i === n - 1 && alto > 1) return [alto, alto, no]; const b = Math.max(a, alto === 1 && !o.indizi ? 0 : alto), giu = i === forza ? 2 : k === qua && o.indizi ? 1 : 0; return [Math.max(a, Math.min(giu, b)), b, no]; };
    let curva = null; for (let conto = 0; conto < 16 && !curva; conto++) curva = U.curva(r, W, !lotta, Math.max(0.12, Math.min(0.6, attesi / F.length)), limiti, conto); if (!curva) return 99;
    let quanti = attesi, persi = 0, unico = l.stanze.some(s => (s.nemici || []).some(n => n.tipo === 'ritardo')), ultimo = ''; const tot = Object.values(T.nemici).reduce((a, b) => a + b, 0), pesca = () => { let x = r() * tot; for (const [t, w] of Object.entries(T.nemici)) { x -= w; if (x <= 0) return per < (U.TIPI_PERICOLOSI[t] || 0) ? T.piccolo : t; } return T.piccolo; };
    const nemico = (k, t) => { const s = st.get(k), v = liberi(s); if (!v.length) { persi++; return; } if (t === 'ritardo') { if (unico) t = T.piccolo; unico = true; } const n = { tipo: t, auto: true }; if ((t === 'rimasto' || t === 'inquilino') && r.prob(0.3)) n.a_terra = true; n.x = r.scegli(v); (s.nemici = s.nemici || []).push(n); quanti--; };
    // Che indizio: all'aperto non c'e' un soffitto da cui cadere, al buio non si spegne la luce, dietro i vetri si passa solo dove c'e' una finestra a pianterreno. Mai due uguali di seguito.
    const indizio = k => { const s = st.get(k), v = ['sagoma']; if (!s.esterno) { if ((s.luce == null ? 1 : s.luce) > 0) v.push('buio'); if (!T0.soloAperti && !T0.quieto) v.push('caduta_corpo'); if (!s.p && !T0.soloAperti && /finestra|vetrata/.test(s.muro || '')) v.push('dietro'); } const buoni = v.filter(t => t !== ultimo), t = ultimo = r.scegli(buoni.length ? buoni : v); (s.eventi = s.eventi || []).push({ tipo: t, x: t === 'dietro' ? CENTRO : r.scegli([0.9, 1.75, CENTRO, 4.25, 5.1]), quando: 'passa', auto: true }); };
    for (const [k, x] of curva) { if (x <= w0.get(k)) continue; if (x === 1) indizio(k); else if (x === 2) nemico(k, pesca()); else { const s = st.get(k), muro = ['muro', 'muro_tubi', 'muro_pietra'].includes(s.muro) && !R.passaggi.has(k) && !U.haScala(R, k) && !s.esterno; if (k === fine && T.quanti >= 1.7 && per >= 2 && ha(s, 'pezzo')) s.eventi = (s.eventi || []).concat({ tipo: 'assalto', x: CENTRO, quando: 'pezzo', auto: true }); else if (k !== fine && T.quanti >= 1.7 && muro && r.prob(0.45)) s.eventi = (s.eventi || []).concat({ tipo: 'sfonda_muro', x: CENTRO, quando: 'passa', auto: true }); else { nemico(k, pesca()); nemico(k, r.prob(0.4) && T === TEMI.lazzaro ? 'corridore' : T.piccolo); } } }
    // fuori strada: qualche nemico che avanza e qualche indizio, per chi va a cercare
    const fuori = [...st.keys()].filter(k => !via.has(k) && dist.has(k)), mesc = v => v.map(k => [r(), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
    if (lotta) { if (per >= 4 && T.boss && !niente(fine) && liberi(st.get(fine)).length) nemico(fine, T.boss); const zona = mesc(fuori.filter(k => !niente(k))).slice(0, Math.ceil(fuori.length * 0.45)); for (let g = 0; g < 2; g++) for (const k of zona) if (quanti > 0 && r.prob(0.8) && liberi(st.get(k)).length) nemico(k, pesca()); }
    if (o.indizi) for (const k of fuori) { const s = st.get(k); if (!s.mia && !suoi(s) && !(s.eventi || []).length && dist.get(k) > 1 && r.prob(0.22)) indizio(k); }
    return persi + (o.nascondigli && T.ogni && T.ogni < 9 ? nascondi(l, T, R, W, via, curva, dist, ini, r) : 0);
  }
  // Nascondigli sparsi: ogni volta la stanza piu' lontana da quelli che ci sono gia'. Mai all'aperto ne' alla partenza, e mai dove un armadio cambierebbe la curva (la stanza prima di un nemico e' gia' pericolo).
  const passaggio = s => /^(corridoio|scale|ballatoio|pianerottolo|cunicolo|ingresso|atrio)/.test(s.ruolo || '') || !!((Lab.PostiDati || { stanze: {} }).stanze[s.ruolo] || {}).passa; // un armadio sta in una stanza, nei passaggi solo se non c'e' altro posto
  function nascondi(l, T, R, W, via, curva, dist, ini, r) {
    const st = R.st, liscia = k => !via.has(k) || curva.get(k) > 1 || !W.some((x, i) => x === k && i + 1 < W.length && (st.get(W[i + 1]).nemici || []).length), pieni = s => (s.oggetti || []).map(q => U.ingombro(q)).filter(Boolean), dentro = (s, x) => pieni(s).some(([a, b]) => x > a - 0.35 && x < b + 0.35), primo = s => (U.ruoliDi(l.tema)[s.ruolo] || [0, []])[1][0];
    const posto = s => { const v = POSTI.filter(x => !(s.oggetti || []).some(q => U.vicinoA(q.x) === x)), largo = v.filter(x => !dentro(s, x)); if (largo.length) return { x: r.scegli(largo), voto: 0 }; const mobili = (s.oggetti || []).filter(q => q.tipo === 'arredo' && !q.su), via_ = mobili.find(q => q.id === 'scaffale' && mobili.length > 1) || (mobili.length > 1 ? mobili.slice().reverse().find(q => q.id !== primo(s)) : null); return via_ ? { x: via_.x, era: via_, voto: 1 } : v.length ? { x: r.scegli(v), voto: 2 } : null; };
    const gia = [...st].filter(([, s]) => ha(s, 'armadio')).map(q => q[0]), servono = Math.floor(l.stanze.length / T.ogni), vicino = new Map([...st.keys()].map(k => [k, 99])), segna_ = k => { for (const [q, d] of U.visita(R, k)) if (d < vicino.get(q)) vicino.set(q, d); }; gia.forEach(segna_); let n = gia.length;
    const cand = new Map([...st].filter(([k, s]) => k !== ini && !s.mia && !s.esterno && !ha(s, 'armadio') && dist.has(k) && liscia(k)).map(([k, s]) => [k, posto(s)]).filter(q => q[1]).map(([k, p]) => [k, Object.assign(p, { d: r() })]));
    while (n < servono && cand.size) { let m = null, v = -1; for (const [k, p] of cand) { const q = Math.min(vicino.get(k), T.ogni + 2) - p.voto * 1.2 - (U.haScala(R, k) || passaggio(st.get(k)) ? 2.2 : 0) + p.d; if (q > v || m === null) { m = k; v = q; } } const p = cand.get(m), s = st.get(m); cand.delete(m); const a = { tipo: 'armadio', x: p.x, auto: true }; if (p.era) { a.era = Object.assign({}, p.era); delete a.era.x; s.oggetti = s.oggetti.filter(q => q !== p.era); } (s.oggetti = s.oggetti || []).push(a); segna_(m); n++; }
    return servono - n > 0 ? 1 : 0;
  }

  // Popola l sul posto. o: { nemici, indizi, nascondigli, da, giro }. Prova qualche dado e tiene il migliore: prima nessun errore nuovo, poi il ritmo, poi i consigli.
  function popola(l, o) {
    o = Object.assign({ nemici: true, indizi: true, nascondigli: true, giro: 1 }, l.popola, o); const segno = {}; for (const k of CHE) segno[k] = !!o[k]; if (o.da && TEMI[o.da] && (TEMI[l.tema] || {}).quieto) segno.da = o.da; segno.giro = o.giro; const no = motivo(l, o); togli(l); if (no) { delete l.popola; return { no }; } l.popola = segno;
    const base = U.copia(l), errori = U.controlla(base), rossi = errori.filter(e => e.grav === 'errore').length, gialli = new Set(errori.map(e => e.testo)); let meglio = null;
    for (let t = 0; t < 24; t++) { const q = U.copia(base), r = Lab.Dungeon.prng('popola|' + kDi(l.inizio) + '|' + l.stanze.length + '|' + (l.nome || {}).it + '|' + o.giro + '|' + t), persi = prova(q, o, r), c = U.controlla(q), guai = U.tensione(q).guai, nuovi = c.filter(e => e.grav !== 'errore' && !gialli.has(e.testo)).length, voto = Math.max(0, c.filter(e => e.grav === 'errore').length - rossi) * 1000 + guai.length * 10 + nuovi * 4 + persi; if (!meglio || voto < meglio.voto) meglio = { voto, q, guai }; if (!voto) break; }
    l.stanze = meglio.q.stanze; return { guai: meglio.guai, conta: conta(l) };
  }
  // Stesso livello, altro dado: resta tutto quello che e' tuo.
  const rifai = l => popola(l, { giro: ((l.popola || {}).giro || 0) + 1 }), spegni = l => { togli(l); delete l.popola; return true; };
  Object.assign(U, { popola, rifai, spegni, tieni, segna, pulito, contaPaura: conta, togliAuto: togli, perchePopolaNo: motivo, MONDI_NEMICI: MONDI });
})(typeof globalThis !== 'undefined' ? globalThis : this);
