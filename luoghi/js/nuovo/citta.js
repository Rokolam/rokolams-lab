// Il terreno in città: la casa sta fra i palazzi. Niente siepi né pollai: marciapiede davanti, vicoli ai fianchi, un cortile chiuso dietro. Tre isolati diversi: vicolo cieco, angolo, vicolo sul retro.
(function (root) {
  'use strict';
  const L = root.Luoghi, N = L.nuovo = L.nuovo || {}, r2 = v => Math.round(v * 100) / 100, mz = v => Math.round(v * 2) / 2;
  const D2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), VERSO = { dietro: [0, -1], fronte: [0, 1], sinistra: [-1, 0], destra: [1, 0] };
  N.inCitta = (mondo, ambiente) => mondo === 'futuro' || (mondo === 'moderno' && ambiente === 'citta');
  const VICINI = { futuro: ['Torre di uffici', 'Alloggi', 'Locale notturno', 'Magazzino', 'Officina', 'Mercato coperto', 'Palestra', 'Laboratori'], moderno: ['Condominio', 'Uffici', 'Magazzino', 'Officina', 'Negozi', 'Palestra', 'Scuola'] };

  N.VICINI = VICINI;
  N.sitoCitta = function (r, h, o) {
    const ev = h.evento, neon = h.mondo === 'futuro', P0 = h.piani[0], chiusa = ev === 'zombie';
    const fuoriCasa = q => { const z = P0.stanze.find(s => s.id === q.a).r; return q.dir === 'v' ? [Math.abs(q.c - z.x) < 1e-6 ? -1 : 1, 0] : [0, Math.abs(q.c - z.y) < 1e-6 ? -1 : 1]; };
    const porte = P0.porte.filter(q => q.b === null && !q.sbarrata), serveLargo = s => porte.some(q => q.tipo === 'portone' && fuoriCasa(q)[0] === s), porta = s => porte.some(q => fuoriCasa(q)[0] === s);
    // l'isolato
    const isolato = r.uno(chiusa ? ['cieco', 'retro'] : ['cieco', 'angolo', 'retro']), lato = r.prob(0.5) ? 1 : -1, angolo = isolato === 'angolo';
    const vicolo = s => serveLargo(s) ? 5 : mz(porta(s) ? r.reale(3, 4) : r.reale(2, 3.5)), sin = vicolo(-1), des = vicolo(1), muro = 5, trav = 6.5, retro = 4.5 + (isolato === 'retro' ? 3 : 0), cortile = mz(r.reale(7, 9.5)), davanti = 3, strada = 6;
    const xL = angolo && lato < 0 ? trav : muro, ox = xL + sin, xR = ox + h.W + des, W = Math.ceil(xR + (angolo && lato > 0 ? trav : muro)), yb = retro, oy = yb + cortile, facciata = oy + h.D, H = Math.ceil(facciata + davanti + strada + 1.5 + 2.5), C = N.Campo(r, W, H);
    const casa = { x: ox, y: oy, w: h.W, h: h.D }, lotto = { x: xL, y: yb, w: xR - xL, h: (chiusa ? facciata + davanti : facciata) - yb };
    const S = { W, H, ox, oy, casa, lotto, citta: isolato, neon, nord: o.nord || N.versoSole(r, h), terreno: ev === 'deserto' ? 'arido' : o.ambiente === 'neve' || ev === 'gelo' ? 'neve' : 'citta', strada: { x: 0, y: facciata + davanti, w: W, h: strada }, marciapiedi: [], vicoli: [] };
    if (S.terreno === 'citta' && neon) S.tinta = 'neon';
    for (const z of P0.stanze) C.segna({ x: z.r.x + ox, y: z.r.y + oy, w: z.r.w, h: z.r.h }, 1);
    C.segna(S.strada, 3); S.marciapiedi.push({ x: 0, y: facciata, w: W, h: davanti }, { x: 0, y: H - 4, w: W, h: 1.5 });
    if (angolo) { const x = lato > 0 ? xR + 2 : 0; S.traversa = { x, y: 0, w: lato > 0 ? W - x : trav - 2, h: facciata + davanti }; C.segna(S.traversa, 3); S.marciapiedi.push({ x: lato > 0 ? xR : trav - 2, y: 0, w: 2, h: facciata }); }

    // i palazzi attorno: chiudono l'isolato e si vedono solo per il pezzo che entra nella mappa
    const nomi = r.mescola(VICINI[h.mondo] || VICINI.moderno), palazzo = (R, nome, perche) => { const c = C.posa('palazzo', R, { nome, perche }); c.tinta = r.uno([0, 1, 2]); return c; }, vicini = [], y0 = isolato === 'retro' ? yb : 0;
    if (!(angolo && lato < 0)) vicini.push(palazzo({ x: 0, y: y0, w: xL, h: facciata - y0 - r.uno([0, 0, 0.5, 1]) }, nomi[0], 'fra il suo muro e la casa passa il vicolo'));
    if (!(angolo && lato > 0)) vicini.push(palazzo({ x: xR, y: y0, w: W - xR, h: facciata - y0 - r.uno([0, 0, 0.5, 1]) }, nomi[1], 'fra il suo muro e la casa passa il vicolo'));
    const bx0 = isolato === 'retro' ? 0 : xL, bx1 = isolato === 'retro' ? W : xR; vicini.push(palazzo({ x: bx0, y: 0, w: bx1 - bx0, h: 4.5 }, nomi[2], isolato === 'retro' ? 'dall\'altra parte del vicolo sul retro' : 'chiude il cortile alle spalle'));
    palazzo({ x: 0, y: H - 2.5, w: W, h: 2.5 }, nomi[3], 'dall\'altra parte della strada');
    if (isolato === 'retro') S.vicoli.push({ x: 0, y: 4.5, w: W, h: 3, nome: 'Vicolo sul retro' });
    for (const [x, w, s] of [[xL, sin, -1], [xR - des, des, 1]]) S.vicoli.push({ x, y: oy, w, h: h.D, nome: w >= 2.5 && !(angolo && s === lato) ? 'Vicolo' : '' });

    // porte e finestre tengono libero lo spazio davanti
    const U = porte.map(q => { const n = fuoriCasa(q), m = q.da + q.l / 2, p = q.dir === 'v' ? [q.c + ox, m + oy] : [m + ox, q.c + oy]; return { q, n, p, uso: [p[0] + n[0] * 0.75, p[1] + n[1] * 0.75].map(r2) }; }), ing = U.find(u => u.q.tipo === 'ingresso'), ser = U.find(u => u.q.tipo === 'servizio' && !N.altraPorta(u.q)) || ing, por = U.filter(u => u.q.tipo === 'portone');
    if (!ing || por.some(u => u.n[1] < 0)) return null;                                  // un mezzo non entra dal cortile
    for (const u of U) { const l = u.q.tipo === 'portone' ? 5 : 2, a = u.q.l + 0.6; C.segna(u.n[0] ? { x: u.n[0] > 0 ? u.p[0] : u.p[0] - l, y: u.p[1] - a / 2, w: l, h: a } : { x: u.p[0] - a / 2, y: u.n[1] > 0 ? u.p[1] : u.p[1] - l, w: a, h: l }, 2); }
    for (const f of P0.finestre) { const m = f.da + f.l / 2, n = VERSO[f.lato], p = f.dir === 'v' ? [f.c + ox, m + oy] : [m + ox, f.c + oy]; C.segna(n[0] ? { x: n[0] > 0 ? p[0] : p[0] - 1, y: p[1] - f.l / 2, w: 1, h: f.l } : { x: p[0] - f.l / 2, y: n[1] > 0 ? p[1] : p[1] - 1, w: f.l, h: 1 }, 2); }

    // il cortile è chiuso: ci si entra dalla cucina o da un cancello solo, che dà sul vicolo, sulla traversa o sul retro
    let varco = null;
    if (chiusa) {
      const da = mz(Math.max(xL + 1, Math.min(xR - 3, ing.p[0] - 1))), g = { lato: 'giu', da, l: 2 }; C.recinto(lotto, 'lamiera', [g]); S.cancelli = [{ ...g, che: 'cancello', nome: 'Cancello' }]; C.segna({ x: da, y: facciata + davanti - 1.5, w: 2, h: 3 }, 2); varco = [da + 1, S.strada.y + 1.5];
      if (!C.via(ing.uso, varco, { l: 1.2, tipo: 'vialetto', perche: 'dalla barricata alla porta di casa' })) return null;
    } else {
      const R = { x: xL, y: yb, w: xR - xL, h: cortile }, buchi = []; let t = null;
      for (const z of P0.stanze.filter(z => Math.abs(z.r.y) < 1e-6).sort((a, b) => a.r.x - b.r.x)) { if (t && z.r.x <= t.fine + 0.02) t.fine = Math.max(t.fine, z.r.x + z.r.w); else buchi.push(t = { inizio: z.r.x, fine: z.r.x + z.r.w }); }
      const muri = buchi.map(b => ({ lato: 'giu', da: r2(b.inizio + ox), l: r2(b.fine - b.inizio), casa: true })), g = { nome: 'Cancello del cortile', l: 1.5, cortile: true };
      if (isolato === 'angolo') Object.assign(g, { lato: lato > 0 ? 'destra' : 'sinistra', da: mz(yb + r.reale(1.5, cortile - 3)) });
      else if (isolato === 'retro') Object.assign(g, { lato: 'su', da: mz(r.reale(xL + 1, xR - 3)) });
      else { const s = porta(lato) && !porta(-lato) ? -lato : lato; Object.assign(g, { lato: 'giu', da: s < 0 ? xL + (sin - 1.5) / 2 : xR - des + (des - 1.5) / 2 }); g.da = mz(g.da); }
      // chi non ha la porta sul cortile ci arriva dal vicolo: il cancello sta dalla sua parte
      const sulCortile = ser !== ing && ser.n[1] < 0, sv = ser.n[0] || (ser.p[0] < ox + h.W / 2 ? -1 : 1), v2 = { nome: 'Cancello del vicolo', l: 1, lato: 'giu', cortile: true, da: mz(sv < 0 ? ox - 1.5 : ox + h.W + 0.5) }; let g2 = null;
      if (!sulCortile) { if (g.lato === 'giu') Object.assign(g, { da: v2.da, l: 1 }); else g2 = v2; }
      C.recinto(R, neon ? 'pannelli' : 'mattoni', [...muri, g, ...(g2 ? [g2] : [])]); if (g2) C.segna({ x: g2.da, y: oy - 1.25, w: 1, h: 2.5 }, 2); S.arrivo = [r2(Math.max(1, Math.min(W - 1, ing.p[0]))), S.strada.y + 1.5];
      const c = g.lato === 'giu' ? [g.da + g.l / 2, oy] : g.lato === 'su' ? [g.da + 0.75, yb] : [lato > 0 ? xR : xL, g.da + 0.75]; C.segna({ x: c[0] - (g.lato === 'destra' || g.lato === 'sinistra' ? 1.25 : 0.75), y: c[1] - (g.lato === 'su' || g.lato === 'giu' ? 1.25 : 0.75), w: g.lato === 'su' || g.lato === 'giu' ? 1.5 : 2.5, h: g.lato === 'su' || g.lato === 'giu' ? 2.5 : 1.5 }, 2);
      if (!C.via(ing.uso, S.arrivo, { l: 1.2, tipo: 'vialetto', perche: 'dalla strada alla porta di casa' })) return null;
      varco = isolato === 'angolo' ? [lato > 0 ? xR + 3 : trav - 3, c[1]] : isolato === 'retro' ? [lato > 0 ? W - 0.5 : 0.5, 6] : [c[0], S.strada.y + 0.5]; S.cortile = { ...g };
      if (!C.via(ser !== ing && ser.n[1] < 0 ? ser.uso : [c[0], c[1]], varco, { tipo: 'giro', largo: 0.5, perche: isolato === 'angolo' ? 'dalla traversa si entra nel cortile' : isolato === 'retro' ? 'dal vicolo sul retro si entra nel cortile' : 'dal vicolo si entra nel cortile' })) return null;
    }
    for (const u of por) if (!C.via(u.uso, [u.n[0] ? u.uso[0] : u.p[0], S.strada.y + 2], { largo: 2.5, tipo: 'carraia', perche: 'ci passa un mezzo' })) return null;

    // quello che sta nel cortile
    const corte = { x: xL + 0.5, y: yb + 0.5, w: xR - xL - 1, h: cortile - 0.5 }, daCasa = R => N.dista(R, casa), vicino = (p, d) => c => Math.max(0, D2(c, p) - (d || 0)), collega = ser !== ing && ser.n[1] < 0, sole = N.SOLE[S.nord], A = {};
    const metti = (che, w, a, k) => C.metti(che, w, a, Object.assign({ dove: corte, verso: ser.uso, aria: 0.5 }, k, { vieta: R => R.y + R.h > oy - 0.3 || (daCasa(R) > 0.6 && daCasa(R) < 1) || !!(k.vieta && k.vieta(R)) }));
    const muroVicino = R => Math.min(Math.abs(R.x - xL), Math.abs(xR - R.x - R.w), Math.abs(R.y - yb));
    if (ev === 'deserto') { const z = P0.stanze.find(q => q.tipo === 'cisterna'); A.acqua = metti('condensatore', 2, 2, { nome: 'Condensatore', costo: vicino(z ? [z.r.x + z.r.w / 2 + ox, z.r.y + oy - 2.5] : ser.uso, 1), perche: 'tira fuori l\'acqua dall\'aria per la cisterna' }); if (!A.acqua) return null; metti('pannelli', 4, 1.5, { nome: 'Pannelli', chiuso: true, costo: c => -(c[0] * sole[0] + c[1] * sole[1]) * 0.3, perche: 'danno corrente alla casa quando la rete manca' }); }
    else A.acqua = metti('cisterna', 1.5, 1.5, { nome: 'Acqua piovana', aria: 0, dove: { ...corte, h: cortile + 0.5 }, costo: c => Math.abs(c[1] - (oy - 1.2)) + D2(c, ser.uso) * 0.2, vieta: () => false, perche: 'raccolta dal tetto: la rete non basta sempre' });
    metti('clima', 2, 1, { nome: 'Macchine dell\'aria', chiuso: true, costo: c => muroVicino({ x: c[0] - 1, y: c[1] - 0.5, w: 2, h: 1 }) * 2 - daCasa({ x: c[0], y: c[1], w: 0, h: 0 }) * 0.2, perche: 'contro il muro in fondo: il rumore resta lontano dalle camere' });
    if (neon && ev !== 'orrore') { A.droni = metti('droni', 2.5, 2.5, { nome: 'Piattaforma dei droni', costo: c => vicino(ser.uso, 4)(c), vieta: R => daCasa(R) < 1.5, perche: 'qui arriva quello che si compra' }); }
    if (!neon) { A.orto = metti('orto', 2, 4, { nome: 'Orto in cassette', costo: c => vicino(ser.uso, 3)(c) + (c[0] * sole[0] + c[1] * sole[1]) * -0.2, perche: 'terra portata a sacchi, dove batte il sole' }); if (A.orto && ev === 'orrore') { A.orto.che = 'incolto'; A.orto.nome = 'Orto abbandonato'; A.orto.perche = 'nessuno lo cura più, eppure in casa si vive'; } if (A.orto && (ev === 'gelo' || ev === 'aria')) { A.orto.che = 'serra'; A.orto.nome = 'Orto coperto'; A.orto.perche = ev === 'gelo' ? 'sotto un telo: fuori gela tutto l\'anno' : 'chiuso sotto un telo: quello che cresce all\'aria non si mangia'; } }
    if (ev === 'orrore') metti('terra', 1, 2, { nome: 'Lastre smosse', fisso: true, chiuso: true, costo: c => -daCasa({ x: c[0], y: c[1], w: 0, h: 0 }), perche: 'in fondo al cortile, tolte e rimesse da poco' });
    if (ev === 'niente' && r.prob(0.6)) metti('tavolo_fuori', 2, 2, { nome: '', costo: vicino(ser.uso, 2.5), passa: true, chiuso: true });
    for (const c of C.cose) if (c.uso && c.che !== 'palazzo') { if (!C.via(c.uso, ser.uso, collega ? { tipo: 'sentiero' } : { tipo: 'giro', largo: 0.5 })) return null; if (collega) { const v = C.vie[C.vie.length - 1]; c.passi = r2(v.pts.slice(1).reduce((s, p, i) => s + D2(p, v.pts[i]), 0)); } }
    for (const u of U) if (u.q.tipo === 'servizio' && u !== ser) { if (!C.via(u.uso, D2(u.uso, ser.uso) < D2(u.uso, ing.uso) ? ser.uso : ing.uso, { tipo: 'giro', largo: 0.5, perche: /strada$/.test(u.q.perche || '') ? 'chi viene a comprare va dritto in bottega' : /corte$/.test(u.q.perche || '') ? 'dalla corte si gira attorno alla casa' : 'si arriva alla stanza del malato senza entrare in casa' })) return null; }

    // quello che sta nei vicoli e sulla strada
    const suVia = R => C.vie.some(v => v.pts.some((p, i) => { const b = v.pts[i + 1] || p, l = D2(p, b); for (let t = 0; t <= l; t += 0.25) { const k = l ? t / l : 0; if (N.dista(R, { x: p[0] + (b[0] - p[0]) * k, y: p[1] + (b[1] - p[1]) * k, w: 0, h: 0 }) < v.l / 2 + 0.1) return true; } return false; }));
    const posa = (che, R, k) => { R = { x: r2(R.x), y: r2(R.y), w: R.w, h: R.h }; if (R.x < 0 || R.y < 0 || R.x + R.w > W || R.y + R.h > H || C.cose.some(c => N.dista(R, c.r) < 0.15 && !(k.contro && c.che === 'palazzo')) || C.cose.some(c => N.sovrappone(R, c.r)) || suVia(R)) return null; for (const u of U) if (N.dista(R, { x: u.uso[0], y: u.uso[1], w: 0, h: 0 }) < (u.q.tipo === 'portone' ? 3 : 1.2)) return null; if (!k.passa) for (let y = R.y + 0.25; y < R.y + R.h; y += 0.5) for (let x = R.x + 0.25; x < R.x + R.w; x += 0.5) if ([1, 2].includes(C.g[(y / 0.5 | 0) * C.nx + (x / 0.5 | 0)])) return null; return C.posa(che, R, k); };
    // la scala antincendio del vicino: dal tetto si guarda nel cortile, ed è una strada in più
    const scale = r.mescola([[-1, sin, xL], [1, des, xR - 1]].filter(k => k[1] >= 2.5 && !(angolo && k[0] === lato))); if (!chiusa) for (const [s, , x] of scale) { const c = posa('scala_fuoco', { x, y: mz(oy + h.D * r.reale(0.15, 0.5)), w: 1, h: 3 }, { nome: 'Scala antincendio', contro: true, passa: true, perche: 'sale sul tetto del palazzo accanto: da lassù si vede il cortile' }); if (c) { c.muro = s; break; } }
    { const V = S.vicoli.filter(v => v.h > v.w && v.w >= 2), v = V.length ? r.uno(V) : null, s = v && v.x < ox ? 0 : 1; if (v) for (let k = 0; k < 8; k++) if (posa('rifiuti', { x: s ? v.x + v.w - 1 : v.x, y: mz(r.reale(oy + h.D * 0.5, facciata - 2)), w: 1, h: 2 }, { nome: 'Cassonetti', contro: true, perche: 'fuori dalla porta, dove passa chi li svuota' })) break; }
    if (angolo) { const x = lato > 0 ? xR + 2.25 : trav - 4.25; for (let k = 0; k < 6; k++) if (posa('capsula', { x, y: mz(r.reale(1, facciata - 6)), w: 2, h: 4 }, { nome: neon ? 'Capsula' : 'Auto', perche: 'ferma lungo la traversa' })) break; }
    const mezzi = chiusa ? 0 : r.uno([1, 2, 2]); for (let k = 0, f = 0; k < 14 && f < mezzi; k++) { const x = mz(r.reale(1, W - 5)); if (Math.abs(x + 2 - S.arrivo[0]) < 4 || por.some(u => Math.abs(x + 2 - u.uso[0]) < 5)) continue; const c = posa('capsula', { x, y: S.strada.y + 0.25, w: 4, h: 2 }, { nome: f ? '' : h.rimessa_fuori ? (neon ? 'La capsula di casa' : 'L\'auto di casa') : neon ? 'Capsula' : 'Auto', perche: h.rimessa_fuori && !f ? 'non c\'è posto per una rimessa: si lascia davanti casa' : 'ferma lungo il marciapiede' }); if (c) f++; }
    if (chiusa) for (const x of [0.5, W - 2.5]) posa('capsula', { x, y: S.strada.y + 1, w: 2, h: 4 }, { nome: x < 1 ? 'Mezzi di traverso' : '', perche: 'messi apposta: rallentano chi arriva dalla strada' });
    for (const x of [mz(r.reale(1, W * 0.4)), mz(r.reale(W * 0.6, W - 2))]) posa('lampione', { x, y: facciata + davanti - 0.75, w: 0.5, h: 0.5 }, { nome: '', perche: neon ? 'di notte la strada non è mai buia' : 'illumina il marciapiede' });
    if (!chiusa && neon) for (let k = 0; k < 6; k++) if (posa('distributore', { x: mz(r.prob(0.5) ? r.reale(0.5, Math.max(1, xL - 2)) : r.reale(xR, W - 2)), y: facciata + 0.1, w: 1.5, h: 0.8 }, { nome: 'Distributore', contro: true, perche: 'sempre acceso, contro il muro del vicino' })) break;
    if (ev === 'guerra') { const c = r.uno(vicini); c.sventrato = true; c.perche = 'lo ha preso un colpo: per questo in casa c\'è il rifugio'; for (const k of [-1, 1]) posa('sacchi', { x: mz(ing.p[0] + k * 2.5 - 1), y: facciata + 1, w: 2, h: 0.5 }, { nome: '', perche: 'riparano la porta dalle schegge' }); for (let k = 0, f = 0; k < 10 && f < 2; k++) if (posa('cratere', { x: mz(r.reale(1, W - 3)), y: S.strada.y + mz(r.reale(2.5, 3.5)), w: 2, h: 2 }, { nome: f ? '' : 'Cratere', perche: 'un colpo caduto sulla strada' })) f++; }

    // con la guerra o con loro in giro nessuno accende luci in strada; chi era vicino al colpo si vede
    if (ev === 'guerra' || chiusa) { S.buio = true; for (const c of C.cose) if (['lampione', 'distributore'].includes(c.che)) c.perche = c.che === 'lampione' ? 'spento: una luce accesa dice dove sei' : 'vuoto e spento'; } for (const k of C.cose.filter(c => c.che === 'cratere')) for (const c of C.cose) if (c.che === 'capsula' && !c.stato && N.dista(k.r, c.r) < 2.5) Object.assign(c, { stato: 'rovesciato', gradi: r.uno([-14, 12, 17]), danno: 'Spostata dallo scoppio: non parte più.' });
    // l'acqua del condensatore va alla cisterna di casa
    if (ev === 'deserto') { const z = P0.stanze.find(q => q.tipo === 'cisterna'); if (z) { const a = N.centro(A.acqua.r), b = [z.r.x + z.r.w / 2 + ox, z.r.y + z.r.h / 2 + oy]; let t = null; for (const e of N.esterni(h, z).sort((p, q) => (q.a - q.da) - (p.a - p.da))) { const u = (e.da + e.a) / 2, d = VERSO[e.lato], f = e.dir === 'v' ? [e.c + ox, u + oy] : [u + ox, e.c + oy], v = C.via(A.acqua.uso, [f[0] + d[0] * 0.5, f[1] + d[1] * 0.5], { tipo: 'tubo', largo: 0.5 }); if (v) { C.vie.pop(); t = [a, ...v.pts, [f[0] - d[0] * 0.8, f[1] - d[1] * 0.8]].map(k => k.map(r2)); break; } } if (!t || t.reduce((s, k, i) => s + (i ? D2(k, t[i - 1]) : 0), 0) > 14) return null; S.tubi = [t]; } }
    // un segreto in città esce da un tombino, lontano dalla porta
    { const v = []; for (const Z of [{ ...S.strada, y: S.strada.y + 4.25, h: 1.5 }, S.traversa, isolato === 'retro' ? { x: 0, y: 5.25, w: W, h: 1.5 } : null]) if (Z) for (let x = Z.x + 1; x < Z.x + Z.w - 1.5; x += 1) for (let y = Z.y; y <= Z.y + Z.h - 1; y += 1) { const R = { x: r2(x), y: r2(y), w: 1, h: 1 }, d = daCasa(R); if (d < 7 || C.cose.some(c => N.dista(R, c.r) < 0.5)) continue; v.push([d + r() * 4, R]); } v.sort((a, b) => a[0] - b[0]); if (v.length) C.cose.push({ id: 'tana', che: 'tana', aspetto: 'tombino', nome: 'Tombino', r: v[0][1], perche: 'sembra uno dei tanti: sotto però si cammina', gira: 0 }); }
    if (!C.cose.some(c => c.che === 'clima')) return null;
    if (r.prob(0.5) && S.terreno === 'citta') C.albero(r.reale(1.1, 1.6), { vieta: R => R.x < xL || R.x + R.w > xR || R.y < yb || R.y + R.h > oy - 0.5 || C.cose.some(c => N.dista(R, c.r) < 0.2) });
    return Object.assign(S, { cose: C.cose, vie: C.vie, recinti: C.recinti, alberi: C.alberi, usi: U.map(u => ({ tipo: u.q.tipo, uso: u.uso })) });
  };
  N.VICINI_CASA = VICINI;
  if (typeof module !== 'undefined') module.exports = N;
})(typeof globalThis !== 'undefined' ? globalThis : this);
