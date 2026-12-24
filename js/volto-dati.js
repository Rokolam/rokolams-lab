// Misura Volto: i dati. Viste, curve già pronte, specchio, volumi, JSON e ZIP. Nessuna schermata: si usa anche da Node.
// Coordinate: pixel dell'immagine ritagliata, origine nell'angolo in alto a sinistra, x verso destra, y verso il basso.
// Sinistra e destra sono sempre quelle del volto: nella foto di fronte il lato sinistro sta a destra.
(function (root) {
  'use strict';
  const FORMATO = 'misura-volto', FORMATO_V = 1;

  // ---------- viste ----------
  // yaw: quanto la camera gira verso il lato sinistro del volto; pitch: quanto sta sopra (+) o sotto (-).
  const VISTE = [
    { id: 'fronte', nome: 'Fronte', yaw: 0, pitch: 0 },
    { id: 'tre_quarti_sinistro', nome: 'Tre quarti sinistro', yaw: 40, pitch: 0, opposta: 'tre_quarti_destro' },
    { id: 'tre_quarti_destro', nome: 'Tre quarti destro', yaw: -40, pitch: 0, opposta: 'tre_quarti_sinistro' },
    { id: 'profilo_sinistro', nome: 'Profilo sinistro', yaw: 90, pitch: 0, opposta: 'profilo_destro' },
    { id: 'profilo_destro', nome: 'Profilo destro', yaw: -90, pitch: 0, opposta: 'profilo_sinistro' },
    { id: 'dal_basso', nome: 'Dal basso', yaw: 0, pitch: -60 },
    { id: 'dall_alto', nome: "Dall'alto", yaw: 0, pitch: 60 },
    { id: 'nuca', nome: 'Nuca', yaw: 180, pitch: 0 }];
  const vistaDi = id => VISTE.find(v => v.id === id) || null;

  // ---------- un volto medio in tre dimensioni ----------
  // Una sola serie di punti vale per tutte le viste: si gira e si proietta. Unità: distanza fra le pupille. x verso il lato sinistro del volto, y in basso, z in avanti.
  // Serve solo da punto di partenza: la misura vera la fa chi sposta i punti.
  const GRUPPI = [['labbra', 'Labbra'], ['occhio', 'Occhio'], ['sopracciglio', 'Sopracciglio'], ['naso', 'Naso'], ['viso', 'Viso'], ['orecchio', 'Orecchio'], ['collo_cranio', 'Collo e cranio'], ['profilo', 'Profilo']];
  // [gruppo, id, nome, tipo, punti]; tipo: '' curva aperta, 'c' chiusa, 'o' cerchio, 'k' cranio, 'l' collo di lato. '2' in testa: una per lato, i punti sono del lato sinistro.
  // Orecchio: si disegna di lato, [quanto sta indietro, altezza], e si apre verso l'esterno. dentro = quanto la linea sta più in fondo del bordo.
  const orecchio = (dentro, pp) => pp.map(([u, y]) => [Math.round((1.1 + (u - 1.32) * .5 - dentro - Math.max(0, y - .25) * .2) * 1e4) / 1e4, y, -u]);
  const BASE = [
    ['labbra', 'bordo_superiore', 'Bordo superiore', '', [[-.4, 1.13, .12], [-.2, 1.01, .38], [-.07, .96, .46], [0, .985, .47], [.07, .96, .46], [.2, 1.01, .38], [.4, 1.13, .12]]],
    ['labbra', 'linea_bocca', 'Linea della bocca', '', [[-.4, 1.13, .12], [-.2, 1.115, .32], [0, 1.13, .38], [.2, 1.115, .32], [.4, 1.13, .12]]],
    ['labbra', 'bordo_inferiore', 'Bordo inferiore', '', [[-.4, 1.13, .12], [-.22, 1.27, .33], [0, 1.33, .41], [.22, 1.27, .33], [.4, 1.13, .12]]],
    ['occhio', 'palpebra_superiore', 'Palpebra superiore', '2', [[.26, .05, -.02], [.36, -.07, .03], [.5, -.1, .05], [.65, -.05, -.02], [.75, .03, -.17]]],
    ['occhio', 'palpebra_inferiore', 'Palpebra inferiore', '2', [[.26, .05, -.02], [.38, .1, 0], [.52, .11, 0], [.66, .09, -.06], [.75, .03, -.17]]],
    ['occhio', 'piega', 'Piega', '2', [[.27, -.06, .04], [.4, -.17, .09], [.55, -.18, .07], [.7, -.11, -.05], [.79, -.02, -.2]]],
    ['occhio', 'iride', "Cerchio dell'iride", '2o', [[.5, 0, 0], .093]],
    ['occhio', 'pupilla', 'Pupilla', '2o', [[.5, 0, 0], .036]],
    ['occhio', 'bordo_umido', 'Bordo umido della palpebra', '2', [[.3, .058, 0], [.39, .08, .01], [.52, .09, .01], [.65, .07, -.05], [.73, .033, -.15]]],
    ['occhio', 'angolo_interno', 'Angolo interno', '2', [[.3, .012, .01], [.26, .036, -.01], [.243, .056, -.02], [.262, .07, -.01], [.3, .076, 0]]],
    ['sopracciglio', 'bordo_superiore', 'Bordo superiore', '2', [[.2, -.33, .25], [.4, -.43, .22], [.65, -.45, .08], [.9, -.3, -.22]]],
    ['sopracciglio', 'bordo_inferiore', 'Bordo inferiore', '2', [[.2, -.23, .22], [.42, -.32, .2], [.65, -.36, .06], [.9, -.3, -.22]]],
    ['naso', 'dorso', 'Dorso', '2', [[.1, .02, .16], [.09, .3, .36], [.1, .55, .52]]],
    ['naso', 'ala', 'Ala', '2', [[.16, .55, .36], [.27, .65, .26], [.28, .76, .22], [.18, .84, .3]]],
    ['naso', 'narice', 'Narice', '2c', [[.07, .79, .46], [.14, .76, .4], [.19, .8, .32], [.1, .84, .38]]],
    ['naso', 'punta', 'Punta', '', [[-.12, .6, .55], [-.06, .7, .64], [0, .73, .66], [.06, .7, .64], [.12, .6, .55]]],
    ['naso', 'base', 'Base', '', [[-.26, .79, .24], [-.12, .83, .42], [0, .86, .44], [.12, .83, .42], [.26, .79, .24]]],
    ['viso', 'mascella', 'Mascella', '2', [[1.04, .6, -1.15], [1, 1.1, -1.05], [.8, 1.45, -.7], [.5, 1.72, -.2]]],
    ['viso', 'mento', 'Mento', '', [[-.42, 1.74, -.08], [-.22, 1.85, .17], [0, 1.87, .24], [.22, 1.85, .17], [.42, 1.74, -.08]]],
    ['viso', 'zigomo', 'Zigomo', '2', [[1.06, .3, -.95], [.95, .42, -.5], [.75, .55, -.15], [.5, .65, .1]]],
    ['viso', 'guancia_scavata', 'Bordo della guancia scavata', '2', [[.92, .65, -.75], [.8, .9, -.5], [.66, 1.1, -.25], [.55, 1.35, -.1]]],
    ['orecchio', 'bordo_esterno', 'Bordo esterno', '2', [[1.1, 0, -1.32], [1.17, -.22, -1.42], [1.28, -.28, -1.62], [1.34, -.1, -1.8], [1.3, .25, -1.76], [1.2, .52, -1.6]]],
    ['orecchio', 'conca', 'Conca', '2c', [[1.13, .08, -1.42], [1.17, .08, -1.56], [1.17, .3, -1.58], [1.13, .42, -1.46], [1.11, .28, -1.38]]],
    ['orecchio', 'lobo', 'Lobo', '2', [[1.2, .5, -1.6], [1.17, .69, -1.52], [1.12, .67, -1.38], [1.1, .48, -1.34]]],
    ['orecchio', 'punta', 'Punta', '2', [[1.2, -.26, -1.5], [1.3, -.3, -1.65], [1.34, -.19, -1.77]]],
    ['orecchio', 'elice_interna', 'Elice interna', '2', orecchio(.02, [[1.4, -.02], [1.47, -.15], [1.61, -.205], [1.725, -.08], [1.69, .22], [1.6, .4]])],
    ['orecchio', 'radice_elice', "Radice dell'elice", '2', orecchio(.04, [[1.5, .17], [1.42, .145], [1.35, .09], [1.32, 0]])],
    ['orecchio', 'antelice', 'Antelice', '2', orecchio(.03, [[1.51, .44], [1.6, .34], [1.645, .19], [1.62, .05]])],
    ['orecchio', 'antelice_ramo_superiore', "Antelice, ramo superiore", '2', orecchio(.03, [[1.62, .05], [1.625, -.05], [1.6, -.15]])],
    ['orecchio', 'antelice_ramo_inferiore', "Antelice, ramo inferiore", '2', orecchio(.04, [[1.62, .05], [1.54, .01], [1.44, .02]])],
    ['orecchio', 'fossetta_triangolare', 'Fossetta triangolare', '2c', orecchio(.05, [[1.46, -.03], [1.5, -.12], [1.57, -.14], [1.59, -.05], [1.575, .005]])],
    ['orecchio', 'trago', 'Trago', '2', orecchio(.01, [[1.33, .14], [1.385, .21], [1.39, .3], [1.345, .37]])],
    ['orecchio', 'antitrago', 'Antitrago', '2', orecchio(.02, [[1.41, .45], [1.455, .41], [1.52, .42], [1.555, .475]])],
    ['orecchio', 'attaccatura', 'Attaccatura alla testa', '2', orecchio(.02, [[1.32, 0], [1.295, .14], [1.295, .32], [1.32, .5], [1.36, .64]])],
    ['collo_cranio', 'collo', 'Collo', '2l', [[.88, 1.3], [.86, 1.8], [.92, 2.5]]],
    ['collo_cranio', 'collo_dietro', 'Collo, linea dietro', '', [[0, .9, -1.8], [0, 1.4, -1.68], [0, 2.4, -1.8]]],
    ['collo_cranio', 'cranio', 'Cranio', 'k', [[-1.15, -.2], [-1.1, -.9], [-.7, -1.55], [0, -1.82], [.7, -1.55], [1.1, -.9], [1.15, -.2]]],
    ['profilo', 'linea', 'Linea dalla fronte al collo', '', [[0, -1.2, -.05], [0, -.75, .2], [0, -.35, .28], [0, 0, .2], [0, .35, .42], [0, .66, .65], [0, .83, .38], [0, 1, .47], [0, 1.13, .36], [0, 1.26, .42], [0, 1.42, .26], [0, 1.66, .3], [0, 1.87, .12], [0, 2, -.5], [0, 2.6, -.62]]]];
  // L'orecchio a punta: solo le curve che cambiano. Il bordo sale fino alla punta e torna giù; lobo, conca, trago e attaccatura restano quelli umani.
  const A_PUNTA = {
    'orecchio.bordo_esterno': orecchio(0, [[1.32, 0], [1.37, -.24], [1.56, -.54], [1.83, -.83], [2.1, -1.05], [2.06, -.7], [1.95, -.3], [1.81, .08], [1.72, .33], [1.6, .52]]),
    'orecchio.punta': orecchio(0, [[1.93, -.92], [2.1, -1.05], [2.08, -.84]]),
    'orecchio.elice_interna': orecchio(.02, [[1.4, -.02], [1.46, -.22], [1.63, -.47], [1.85, -.71], [1.99, -.85], [1.95, -.6], [1.855, -.26], [1.735, .07], [1.67, .26], [1.59, .41]]),
    'orecchio.antelice': orecchio(.03, [[1.51, .44], [1.6, .34], [1.655, .17], [1.655, -.02]]),
    'orecchio.antelice_ramo_superiore': orecchio(.03, [[1.655, -.02], [1.72, -.25], [1.79, -.48]]),
    'orecchio.antelice_ramo_inferiore': orecchio(.04, [[1.655, -.02], [1.56, -.05], [1.445, -.01]]),
    'orecchio.fossetta_triangolare': orecchio(.05, [[1.475, -.09], [1.58, -.29], [1.73, -.49], [1.7, -.27], [1.63, -.09]]) };
  const LATI = ['sinistro', 'destro'], FEMM = { palpebra_superiore: 1, palpebra_inferiore: 1, piega: 1, ala: 1, narice: 1, mascella: 1, guancia_scavata: 1, conca: 1, punta: 1 };
  // Elenco completo delle curve. id: «occhio_sinistro.piega», «labbra.linea_bocca», «naso.ala_destro».
  const CURVE = [];
  for (const [g, gn] of GRUPPI) {
    const mie = BASE.filter(b => b[0] === g), perLato = g === 'occhio' || g === 'sopracciglio' || g === 'orecchio';
    const metti = (b, lato) => { const due = b[3][0] === '2', t = b[3].replace('2', ''), segno = lato === 'destro' ? -1 : 1, f = FEMM[b[1]];
      const punta = A_PUNTA[g + '.' + b[1]];
      CURVE.push({ id: perLato ? `${g}_${lato}.${b[1]}` : due ? `${g}.${b[1]}_${lato}` : `${g}.${b[1]}`, gruppo: perLato ? g + '_' + lato : g, gruppoNome: perLato ? gn + ' ' + lato : gn, base: g + '.' + b[1], famiglia: g,
        nome: perLato || !due ? b[2] : b[2] === 'Bordo della guancia scavata' ? `Guancia scavata ${lato === 'destro' ? 'destra' : 'sinistra'}` : `${b[2]} ${f ? lato.replace(/o$/, 'a') : lato}`, lato: due ? lato : null, chiusa: t === 'c', cerchio: t === 'o', forma: t,
        modello: t === 'o' ? { c: [b[4][0][0] * segno, b[4][0][1], b[4][0][2]], r: b[4][1] } : b[4].map(p => [p[0] * segno, p[1], p[2]]), aPunta: punta ? punta.map(p => [p[0] * segno, p[1], p[2]]) : null }); };
    if (perLato) for (const l of LATI) mie.forEach(b => metti(b, l)); else for (const b of mie) if (b[3][0] === '2') LATI.forEach(l => metti(b, l)); else metti(b, null);
  }
  const PER_ID = Object.fromEntries(CURVE.map(c => [c.id, c]));
  const altroLato = l => l === 'sinistro' ? 'destro' : l === 'destro' ? 'sinistro' : null;
  const gemella = id => { const c = PER_ID[id]; return c && c.lato ? CURVE.find(x => x.base === c.base && x.lato === altroLato(c.lato)).id : null; };

  // Quali curve, di solito, una vista non mostra. È solo la partenza: chi misura le può riaccendere.
  function nascosta(vista, c) {
    const b = c.base, lontano = vista.endsWith('_sinistro') ? 'destro' : vista.endsWith('_destro') ? 'sinistro' : '';
    if (vista === 'fronte') return b === 'collo_cranio.collo_dietro' || c.famiglia === 'profilo' || /^orecchio\.(radice_elice|antelice_ramo_|fossetta|antitrago)/.test(b);
    if (vista.startsWith('tre_quarti')) return b === 'collo_cranio.collo_dietro' || c.famiglia === 'profilo' || (c.famiglia === 'orecchio' && c.lato === lontano);
    if (vista.startsWith('profilo')) return c.lato === lontano || b === 'collo_cranio.collo' || b === 'occhio.angolo_interno';
    if (vista === 'dal_basso') return /^(sopracciglio|profilo)\.|\.(collo_dietro|cranio|piega)$|^occhio\.(bordo_umido|angolo_interno)$|^orecchio\.(punta|elice_interna|radice_elice|antelice|antelice_ramo_.*|fossetta_triangolare|trago|antitrago)$/.test(b);
    if (vista === 'dall_alto') return !/^sopracciglio\.|^occhio\.palpebra_superiore$|^naso\.(dorso|punta|ala)$|^viso\.zigomo$|^orecchio\.(bordo_esterno|punta)$|\.cranio$/.test(b);
    return !/^orecchio\.(bordo_esterno|lobo|punta|attaccatura)$|\.(collo|cranio)$/.test(b);
  }

  // ---------- proiezione e tre punti di riferimento ----------
  const RAD = Math.PI / 180;
  function proietta(vista, p) { const v = vistaDi(vista), a = v.yaw * RAD, f = v.pitch * RAD, x = p[0] * Math.cos(a) - p[2] * Math.sin(a), z = p[0] * Math.sin(a) + p[2] * Math.cos(a); return [x, p[1] * Math.cos(f) + z * Math.sin(f)]; }
  // Cranio e collo sono contorni: dipendono da dove si guarda. Si prende il giro largo della testa nel piano di fronte alla camera.
  function modello3D(vista, c, tipoOrecchio) {
    const a = vistaDi(vista).yaw * RAD, giro = (s, y, zc) => [s * Math.cos(a), y, zc - s * Math.sin(a)];
    if (c.forma === 'k') { if (vista === 'dall_alto' || vista === 'dal_basso') return Array.from({ length: 10 }, (_, i) => [1.15 * Math.sin(i * .628318), -.5, -1.1 + 1.15 * Math.cos(i * .628318)]); return c.modello.map(p => giro(p[0], p[1], -1.1)); }
    if (c.forma === 'l') return c.modello.map(p => giro(p[0] * (Math.cos(a) < -.5 ? -1 : 1), p[1], -1.25));
    // Da dietro l'orecchio si attacca alla testa più indietro che di lato.
    if (c.base === 'orecchio.attaccatura' && vista === 'nuca') return c.modello.map((p, i) => [Math.sign(p[0]) * (1.1 - i * .01), -.08 + i * .15, -1.55]);
    return tipoOrecchio === 'punta' && c.aPunta || c.modello;
  }
  const chiusaIn = (vista, c) => c.chiusa || (c.forma === 'k' && (vista === 'dall_alto' || vista === 'dal_basso'));
  // I tre punti che chi misura tocca sulla foto: bastano a mettere tutte le curve al loro posto, con la giusta misura e inclinazione.
  const R = { ps: ['pupilla_sinistra', 'la pupilla sinistra', [.5, 0, 0]], pd: ['pupilla_destra', 'la pupilla destra', [-.5, 0, 0]], me: ['mento', 'il punto più basso del mento', [0, 1.87, .24]], na: ['punta_naso', 'la punta del naso', [0, .7, .66]],
    ls: ['lobo_sinistro', 'il lobo sinistro', [1.17, .69, -1.52]], ld: ['lobo_destro', 'il lobo destro', [-1.17, .69, -1.52]], os: ['orecchio_sinistro', "il bordo dell'orecchio sinistro", [1.32, 0, -1.65]], od: ['orecchio_destro', "il bordo dell'orecchio destro", [-1.32, 0, -1.65]],
    ts: ['trago_sinistro', "il trago dell'orecchio (la sporgenza davanti al foro)", [1.1, .25, -1.3]], td: ['trago_destro', "il trago dell'orecchio (la sporgenza davanti al foro)", [-1.1, .25, -1.3]], mp: ['mento_sporgente', 'il punto più sporgente del mento', [0, 1.66, .3]], ci: ['cima_testa', 'la cima della testa', [0, -1.82, -1.1]] };
  const RIF = { fronte: ['ps', 'pd', 'me'], tre_quarti_sinistro: ['ps', 'pd', 'me'], tre_quarti_destro: ['pd', 'ps', 'me'], profilo_sinistro: ['ps', 'ts', 'mp'], profilo_destro: ['pd', 'td', 'mp'], dal_basso: ['ls', 'ld', 'na'], dall_alto: ['os', 'od', 'na'], nuca: ['ls', 'ld', 'ci'] };
  // Dall'alto, di un orecchio a punta si tocca la punta: il bordo a metà altezza non si vede.
  Object.assign(R, { os_p: ['punta_orecchio_sinistro', "la punta dell'orecchio sinistro", [1.49, -1.05, -2.1]], od_p: ['punta_orecchio_destro', "la punta dell'orecchio destro", [-1.49, -1.05, -2.1]] });
  const riferimenti = (vista, tipoOrecchio) => RIF[vista].map(x => { const k = tipoOrecchio === 'punta' && R[x + '_p'] ? x + '_p' : x; return { id: R[k][0], testo: (/^profilo/.test(vista) && k[0] === 'p') ? 'la pupilla' : R[k][1], m: proietta(vista, R[k][2]) }; });

  // Trasformazione affine che porta tre punti su altri tre: [a, b, c, d, e, f] con x' = a x + c y + e, y' = b x + d y + f.
  function affine(da, a) {
    const [p, q, r] = da, D = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]); if (Math.abs(D) < 1e-9) return null;
    const riga = i => { const u = a[1][i] - a[0][i], v = a[2][i] - a[0][i], m = (u * (r[1] - p[1]) - v * (q[1] - p[1])) / D, n = (v * (q[0] - p[0]) - u * (r[0] - p[0])) / D; return [m, n, a[0][i] - m * p[0] - n * p[1]]; };
    const X = riga(0), Y = riga(1); return [X[0], Y[0], X[1], Y[1], X[2], Y[2]];
  }
  const applica = (m, p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
  const scalaDi = m => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
  // I tre punti vanno bene se non stanno quasi in fila e non sono appiccicati.
  function riferimentiValidi(vista, punti, w, h, tipoOrecchio) { if (!Array.isArray(punti) || punti.length !== 3) return false; const [p, q, r] = punti, area = Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])), l = Math.max(Math.hypot(q[0] - p[0], q[1] - p[1]), Math.hypot(r[0] - p[0], r[1] - p[1]), Math.hypot(r[0] - q[0], r[1] - q[1])); return l > Math.max(w, h) * .03 && area > l * l * .06 && !!affine(riferimenti(vista, tipoOrecchio).map(x => x.m), punti); }
  // Senza i tre punti: si suppone che il volto riempia il ritaglio.
  function riferimentiSupposti(vista, w, h, tipoOrecchio) {
    const tutti = CURVE.filter(c => !nascosta(vista, c) && !c.cerchio).flatMap(c => modello3D(vista, c, tipoOrecchio).map(p => proietta(vista, p))), xs = tutti.map(p => p[0]), ys = tutti.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = Math.min(w * .84 / (x1 - x0), h * .9 / (y1 - y0));
    return riferimenti(vista, tipoOrecchio).map(r => [arr(w / 2 + (r.m[0] - (x0 + x1) / 2) * k), arr(h / 2 + (r.m[1] - (y0 + y1) / 2) * k)]);
  }
  const arr = n => Math.round(n * 100) / 100;
  const matrice = v => affine(riferimenti(v.vista, v.orecchio).map(x => x.m), v.riferimenti || riferimentiSupposti(v.vista, v.w, v.h, v.orecchio));
  // ---------- orecchio a punta: la punta e il lobo toccati sulla foto ----------
  // v.orPunti = { sinistro: { punta, lobo }, destro: … }. Dall'alto la punta è già fra i tre punti, dal basso non si vede.
  const PUNTA3 = l => [l === 'destro' ? -1.49 : 1.49, -1.05, -2.1], LOBO3 = l => R[l === 'destro' ? 'ld' : 'ls'][2], TRAGO3 = l => R[l === 'destro' ? 'td' : 'ts'][2];
  const lobiNoti = v => v.vista === 'nuca' && !!v.riferimenti;
  // Che cosa resta da toccare in questa vista, orecchio per orecchio. Da dietro i lobi sono già due dei tre punti.
  function puntiOrecchio(v) {
    if (v.orecchio !== 'punta' || v.vista === 'dall_alto' || v.vista === 'dal_basso') return [];
    return LATI.filter(l => v.curve['orecchio_' + l + '.bordo_esterno'].stato !== 'non_visibile').flatMap(l => (lobiNoti(v) ? ['punta'] : ['punta', 'lobo']).map(che => ({ id: che + '_orecchio_' + l, lato: l, che, testo: che === 'punta' ? "la punta dell'orecchio " + l : 'il lobo ' + l + ', nel punto più basso', m: proietta(v.vista, (che === 'punta' ? PUNTA3 : LOBO3)(l)) })));
  }
  // Salva punta e lobo di un orecchio. false = i due punti non possono andare insieme.
  function segnaOrecchio(v, lato, punta, lobo) {
    const l = lobo || (lobiNoti(v) ? v.riferimenti[lato === 'destro' ? 1 : 0] : null); if (!punta || !l) return false;
    const m = matrice(v), a = applica(m, proietta(v.vista, PUNTA3(lato))), b = applica(m, proietta(v.vista, LOBO3(lato))), r = Math.hypot(punta[0] - l[0], punta[1] - l[1]) / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1); if (!(r > .15 && r < 6)) return false;
    // Più di 150 gradi dalla posizione attesa: punta e lobo toccati al contrario.
    if (((a[0] - b[0]) * (punta[0] - l[0]) + (a[1] - b[1]) * (punta[1] - l[1])) / (Math.hypot(a[0] - b[0], a[1] - b[1]) * Math.hypot(punta[0] - l[0], punta[1] - l[1])) < -.866) return false;
    v.orPunti = Object.assign({}, v.orPunti, { [lato]: { punta: punta.map(arr), lobo: l.map(arr) } }); return true;
  }
  // Gira e allunga tutto l'orecchio sulla linea dal lobo alla punta. La larghezza cresce molto meno della lunghezza.
  // Il trago resta fermo (di profilo è uno dei tre punti già toccati, altrove si sposta solo con il lobo): così la base rimane attaccata alla testa e la parte alta si piega all'indietro.
  function suOrecchio(v, lato, m) {
    const e = v.orecchio === 'punta' && v.orPunti && v.orPunti[lato]; if (!e || v.vista === 'dall_alto' || v.vista === 'dal_basso') return null;
    const su = p => applica(m, proietta(v.vista, p)), l0 = su(LOBO3(lato)), p0 = su(PUNTA3(lato)), a0 = [p0[0] - l0[0], p0[1] - l0[1]], a1 = [e.punta[0] - e.lobo[0], e.punta[1] - e.lobo[1]], L0 = Math.hypot(a0[0], a0[1]), L1 = Math.hypot(a1[0], a1[1]); if (L0 < 1e-6 || L1 < 1e-6) return null;
    const largo = Math.cbrt(L1 / L0) * L0 / L1, lungo = q => ((q[0] - l0[0]) * a0[0] + (q[1] - l0[1]) * a0[1]) / (L0 * L0);
    const gira = q => { const s = lungo(q), n = ((q[1] - l0[1]) * a0[0] - (q[0] - l0[0]) * a0[1]) / (L0 * L0) * largo; return [e.lobo[0] + s * a1[0] - n * a1[1], e.lobo[1] + s * a1[1] + n * a1[0]]; };
    const noto = v.vista.startsWith('profilo') && v.riferimenti, t = su(TRAGO3(lato)), st = Math.max(.05, Math.min(.6, lungo(t))), g = gira(t), d = noto ? [t[0] - g[0], t[1] - g[1]] : [t[0] + e.lobo[0] - l0[0] - g[0], t[1] + e.lobo[1] - l0[1] - g[1]], z = (1 - st) / st, peso = s => s <= 0 || s >= 1 ? 0 : s / st * Math.pow((1 - s) / (1 - st), z);
    return q => { const o = gira(q), w = peso(lungo(q)); return [o[0] + d[0] * w, o[1] + d[1] * w]; };
  }
  // Dove cadrebbe una curva pronta in questa vista.
  function modelloSu(v, id) { const c = PER_ID[id], m = matrice(v); if (c.cerchio) { const p = applica(m, proietta(v.vista, c.modello.c)); return { centro: p.map(arr), raggio: arr(c.modello.r * scalaDi(m)) }; } const f = c.famiglia === 'orecchio' && suOrecchio(v, c.lato, m); return { punti: modello3D(v.vista, c, v.orecchio).map(p => { const q = applica(m, proietta(v.vista, p)); return (f ? f(q) : q).map(arr); }) }; }

  // ---------- la vista e le sue curve ----------
  // stato: 'da_posizionare' (proposta, mai toccata), 'posizionata', 'non_visibile'
  function nuovaVista(vista, foglio, r, tipoOrecchio) { const v = { id: 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), vista, foglio: foglio || null, ritaglio: r ? { x: r.x, y: r.y } : null, w: r ? r.w : 0, h: r ? r.h : 0, orecchio: tipoOrecchio === 'punta' ? 'punta' : 'umano', riferimenti: null, orPunti: null, asse: null, curve: {}, rughe: [], segni: [], volumi: [], note: [], render: null }; ricomincia(v); return v; }
  function ricomincia(v) { v.curve = {}; for (const c of CURVE) v.curve[c.id] = Object.assign({ stato: nascosta(v.vista, c) ? 'non_visibile' : 'da_posizionare' }, modelloSu(v, c.id)); }
  // Rimette al loro posto le proposte non ancora toccate, dopo i tre punti di riferimento.
  function riposiziona(v) { for (const c of CURVE) { const k = v.curve[c.id]; if (k.stato !== 'posizionata' && !k.toccata) Object.assign(k, modelloSu(v, c.id)); } }
  // Un volto salvato con una versione precedente non ha le curve e i gruppi arrivati dopo: si aggiungono come proposte, il resto non si tocca.
  function completa(v) { v.orecchio = v.orecchio === 'punta' ? 'punta' : 'umano'; if (!Array.isArray(v.rughe)) v.rughe = []; if (!Array.isArray(v.segni)) v.segni = []; let n = 0; for (const c of CURVE) if (!v.curve[c.id]) { v.curve[c.id] = Object.assign({ stato: nascosta(v.vista, c) ? 'non_visibile' : 'da_posizionare' }, modelloSu(v, c.id)); n++; } return n; }
  // Orecchio umano o a punta. Le proposte cambiano forma; le curve già sistemate restano. Restituisce quante sono rimaste com'erano.
  const orecchie = v => CURVE.filter(c => c.famiglia === 'orecchio' && c.aPunta && (v.curve[c.id].toccata || v.curve[c.id].stato === 'posizionata'));
  // Dall'alto i punti da toccare cambiano con l'orecchio: quelli dell'altro tipo si tengono da parte, così si torna indietro senza rifarli.
  function cambiaOrecchio(v, tipo) { if (v.orecchio !== tipo) { if (v.vista === 'dall_alto') { const altri = v.rifAltri || null; v.rifAltri = v.riferimenti; v.riferimenti = altri; } v.orecchio = tipo; riposiziona(v); } return orecchie(v).length; }
  function rifaiOrecchie(v) { for (const c of orecchie(v)) v.curve[c.id] = Object.assign({ stato: v.curve[c.id].stato === 'non_visibile' ? 'non_visibile' : 'da_posizionare' }, modelloSu(v, c.id)); }
  // Il ritaglio si è spostato: quello che è già disegnato resta fermo sulla foto.
  function trasla(v, dx, dy) {
    const s = p => [arr(p[0] + dx), arr(p[1] + dy)];
    for (const k of Object.values(v.curve)) { if (k.punti) k.punti = k.punti.map(s); if (k.centro) k.centro = s(k.centro); }
    if (v.riferimenti) v.riferimenti = v.riferimenti.map(s); if (v.rifAltri) v.rifAltri = v.rifAltri.map(s); if (v.orPunti) for (const e of Object.values(v.orPunti)) { e.punta = s(e.punta); e.lobo = s(e.lobo); } if (v.asse) v.asse = v.asse.map(s);
    for (const r of v.rughe) r.punti = r.punti.map(s); for (const g of v.segni) g.centro = s(g.centro);
    for (const z of v.volumi) z.punti = z.punti.map(s); for (const n of v.note) n.contorno = n.contorno.map(s);
    if (v.render) { v.render.x = arr(v.render.x + dx); v.render.y = arr(v.render.y + dy); }
  }
  const avanzamento = v => { let fatte = 0, nascoste = 0; for (const c of CURVE) { const s = v.curve[c.id].stato; if (s === 'posizionata') fatte++; else if (s === 'non_visibile') nascoste++; } return { fatte, nascoste, restano: CURVE.length - fatte - nascoste, visibili: CURVE.length - nascoste }; };

  // Curva morbida che passa per i punti (Catmull-Rom centripeta). Restituisce una spezzata fitta; seg[i] = tratto di origine.
  function traccia(punti, chiusa, passi) {
    const n = punti.length, out = [], seg = []; if (n < 2) return { punti: punti.map(p => p.slice()), seg: punti.map(() => 0) };
    if (n === 2 && !chiusa) return { punti: punti.map(p => p.slice()), seg: [0, 0] };
    const N = passi || 10, P = i => chiusa ? punti[(i + n) % n] : i < 0 ? [2 * punti[0][0] - punti[1][0], 2 * punti[0][1] - punti[1][1]] : i >= n ? [2 * punti[n - 1][0] - punti[n - 2][0], 2 * punti[n - 1][1] - punti[n - 2][1]] : punti[i];
    const d = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1]))), mix = (a, b, ta, tb, t) => { const u = (tb - t) / (tb - ta), w = (t - ta) / (tb - ta); return [u * a[0] + w * b[0], u * a[1] + w * b[1]]; };
    for (let i = 0; i < (chiusa ? n : n - 1); i++) { const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), t0 = 0, t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
      for (let j = 0; j < N; j++) { const t = t1 + (t2 - t1) * j / N; if (!j) { out.push(p1.slice()); seg.push(i); continue; } const a1 = mix(p0, p1, t0, t1, t), a2 = mix(p1, p2, t1, t2, t), a3 = mix(p2, p3, t2, t3, t), b1 = mix(a1, a2, t0, t2, t), b2 = mix(a2, a3, t1, t3, t); out.push(mix(b1, b2, t1, t2, t)); seg.push(i); } }
    out.push((chiusa ? punti[0] : punti[n - 1]).slice()); seg.push(chiusa ? n - 1 : n - 2); return { punti: out, seg };
  }
  const suTratto = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0, q = [a[0] + t * dx, a[1] + t * dy]; return { d: Math.hypot(p[0] - q[0], p[1] - q[1]), q }; };
  // Il punto della curva più vicino a p: { d, q, seg }
  function vicino(k, chiusa, p) { if (k.centro) { const d = Math.hypot(p[0] - k.centro[0], p[1] - k.centro[1]); return { d: Math.abs(d - k.raggio), q: k.centro, seg: 0 }; } const t = traccia(k.punti, chiusa, 10); let m = { d: Infinity, q: null, seg: 0 }; for (let i = 0; i + 1 < t.punti.length; i++) { const s = suTratto(p, t.punti[i], t.punti[i + 1]); if (s.d < m.d) m = { d: s.d, q: s.q, seg: t.seg[i] }; } return m; }
  const limiti = pp => { const xs = pp.map(p => p[0]), ys = pp.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }; };
  const limitiCurva = k => k.centro ? { x: k.centro[0] - k.raggio, y: k.centro[1] - k.raggio, w: 2 * k.raggio, h: 2 * k.raggio } : limiti(k.punti);

  // ---------- specchio ----------
  // L'asse del volto in questa vista: due punti, dall'alto al basso. Se nessuno l'ha spostato si ricava dal modello.
  function asseDi(v) { if (v.asse) return v.asse; const m = matrice(v), [su, giu] = { dal_basso: [[0, .7, .66], [0, 1.87, .24]], dall_alto: [[0, -.5, -2.2], [0, .7, .66]], nuca: [[0, -1.3, -1.1], [0, 1.87, -1.6]] }[v.vista] || [[0, -1.3, 0], [0, 1.87, .24]]; return [su, giu].map(p => applica(m, proietta(v.vista, p)).map(arr)); }
  function riflesso(asse, p) { const [a, b] = asse, dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l; return [arr(2 * (a[0] + t * dx) - p[0]), arr(2 * (a[1] + t * dy) - p[1])]; }
  const copiaCurva = (k, f, scala) => k.centro ? { centro: f(k.centro).map(arr), raggio: arr(k.raggio * (scala || 1)) } : { punti: k.punti.map(p => f(p).map(arr)) };
  // Una copia allo specchio vale come la curva di partenza: se quella era solo una proposta, resta una proposta. Finché nessuno la ritocca si ricorda che è specchiata.
  const copiata = (k, dati) => Object.assign({ stato: k.stato === 'posizionata' ? 'posizionata' : 'da_posizionare', toccata: true, specchiata: true }, dati);
  // Specchia una curva sull'altro lato della stessa vista.
  function specchia(v, id) { const g = gemella(id); if (!g) return null; const a = asseDi(v); v.curve[g] = copiata(v.curve[id], copiaCurva(v.curve[id], p => riflesso(a, p))); return g; }
  // Porta una curva nella vista opposta (profilo sinistro -> destro), usando i tre punti di riferimento delle due viste.
  function specchiaIn(v, id, w) { const m = matrice(v), n = affine(v.riferimenti || riferimentiSupposti(v.vista, v.w, v.h, v.orecchio), riferimenti(v.vista, v.orecchio).map(x => x.m)), q = matrice(w), g = gemella(id) || id; if (!n || !q) return null; w.curve[g] = copiata(v.curve[id], copiaCurva(v.curve[id], p => { const t = applica(n, p); return applica(q, [-t[0], t[1]]); }, scalaDi(q) / scalaDi(m))); return g; }
  // Curva centrale (bocca, mento, base del naso): tiene una metà e ne fa lo specchio. lato = quale metà del volto si tiene.
  function simmetrica(v, id, lato) {
    const k = v.curve[id], a = asseDi(v); if (!k || !k.punti || PER_ID[id].lato) return false;
    const sx = (v.vista === 'nuca' ? -1 : 1) * (lato === 'sinistro' ? 1 : -1), segno = p => ((b, c) => (c[0] - b[0]) * (p[1] - b[1]) - (c[1] - b[1]) * (p[0] - b[0]))(a[0], a[1]) * -sx, eps = limitiCurva(k).w * .02 * Math.hypot(a[1][0] - a[0][0], a[1][1] - a[0][1]);
    const chiusa = chiusaIn(v.vista, PER_ID[id]), pp = k.punti; if (chiusa) return false;
    const dentro = pp.filter(p => segno(p) > eps); if (!dentro.length || dentro.length === pp.length) return false;
    const primo = segno(pp[0]) > 0, t = traccia(pp, false, 20).punti; let cen = null; for (let i = 0; i + 1 < t.length; i++) { const s0 = segno(t[i]), s1 = segno(t[i + 1]); if ((s0 > 0) !== (s1 > 0)) { const u = s0 / (s0 - s1); cen = [arr(t[i][0] + u * (t[i + 1][0] - t[i][0])), arr(t[i][1] + u * (t[i + 1][1] - t[i][1]))]; } }
    if (!cen) return false; const altri = dentro.map(p => riflesso(a, p)).reverse(); k.punti = primo ? [...dentro, cen, ...altri] : [...altri, cen, ...dentro]; k.stato = 'posizionata'; k.toccata = true; return true;
  }

  // ---------- rughe e segni ----------
  // Ruga: { tipo, larghezza 1-5, profondita 1-5, punti }. Segno: { tipo, centro, diametro in pixel }. Quante ne servono, senza nome fisso.
  const TIPI_RUGA = [['solco', 'Solco'], ['cresta', 'Cresta'], ['bordo_carta', 'Bordo di uno strato di carta']], TIPI_SEGNO = [['neo', 'Neo'], ['lentiggine', 'Lentiggine'], ['macchia', 'Macchia']];
  // Da un tratto a mano libera ai pochi punti che bastano a rifarlo (Douglas-Peucker). tol = scarto ammesso, in pixel.
  function semplifica(pp, tol, massimo) {
    const una = t => { const tieni = new Set([0, pp.length - 1]), fila = [[0, pp.length - 1]]; while (fila.length) { const [a, b] = fila.pop(); let m = t, j = -1; for (let i = a + 1; i < b; i++) { const d = suTratto(pp[i], pp[a], pp[b]).d; if (d > m) { m = d; j = i; } } if (j > 0) { tieni.add(j); fila.push([a, j], [j, b]); } } return [...tieni].sort((a, b) => a - b).map(i => pp[i].map(arr)); };
    let t = Math.max(.05, tol), o = una(t); while (o.length > (massimo || 12)) { t *= 1.4; o = una(t); } return o;
  }

  // La stessa ruga dall'altra parte del volto, per esempio le due pieghe accanto alla bocca.
  function specchiaRuga(v, i) { const a = asseDi(v), r = v.rughe[i]; v.rughe.push(Object.assign({}, r, { punti: r.punti.map(p => riflesso(a, p)) })); return v.rughe.length - 1; }

  // ---------- volumi ----------
  // Una pennellata: { tipo: 'sporge' | 'rientra', intensita: 1-5, raggio, punti }. Dove due si sovrappongono vale l'ultima.
  function sfoltisci(punti, passo) { const o = [punti[0]]; for (let i = 1; i < punti.length; i++) { const u = o[o.length - 1]; if (Math.hypot(punti[i][0] - u[0], punti[i][1] - u[1]) >= passo || i === punti.length - 1) o.push(punti[i]); } return o.map(p => p.map(arr)).filter((p, i, t) => !i || p[0] !== t[i - 1][0] || p[1] !== t[i - 1][1]); }
  // Gomma: toglie la parte toccata e, se serve, divide la pennellata in due. Il risultato non dipende dall'ordine in cui si cancella.
  function cancella(volumi, scia, raggio) {
    const out = []; let tolto = false;
    for (const z of volumi) { const lim = raggio + z.raggio * .5; if (z.punti.length === 1) { if (scia.some(q => Math.hypot(z.punti[0][0] - q[0], z.punti[0][1] - q[1]) < lim)) tolto = true; else out.push(z); continue; }
      const fitti = []; const passo = Math.max(1, z.raggio / 2); for (let i = 0; i + 1 < z.punti.length; i++) { const a = z.punti[i], b = z.punti[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / passo)); for (let j = 0; j < n; j++) fitti.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } fitti.push(z.punti[z.punti.length - 1]);
      const vivi = fitti.map(p => !scia.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < lim)); if (vivi.every(Boolean)) { out.push(z); continue; }
      tolto = true; let pezzo = []; const chiudi = () => { if (pezzo.length) out.push(Object.assign({}, z, { punti: sfoltisci(pezzo, passo) })); pezzo = []; }; fitti.forEach((p, i) => { if (vivi[i]) pezzo.push(p); else chiudi(); }); chiudi(); }
    return { volumi: out, tolto };
  }

  // ---------- nomi dai file ----------
  function indovinaVista(nome) {
    const s = ' ' + String(nome || '').replace(/\.[a-z0-9]+$/i, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ') + ' ', ha = r => new RegExp(' (?:' + r + ') ').test(s);
    const sx = ha('sinistr[oa]|sx|left|l|sin'), dx = ha('destr[oa]|dx|right|r|des');
    if (/ (?:3 4|tre quarti|three quarters?|threequarter|quarter) /.test(s)) return sx ? 'tre_quarti_sinistro' : dx ? 'tre_quarti_destro' : null;
    if (ha('basso|below|bottom|under|sotto')) return 'dal_basso'; if (ha('alto|above|top|sopra')) return 'dall_alto'; if (ha('nuca|back|retro|dietro|rear')) return 'nuca'; if (ha('fronte|front|frontale')) return 'fronte';
    return sx ? 'profilo_sinistro' : dx ? 'profilo_destro' : null;
  }

  // ---------- JSON ----------
  const px = p => [arr(p[0]), arr(p[1])];
  // Un nome di file per vista; se la stessa vista c'è due volte, la seconda diventa fronte-2.png.
  function nomiFile(viste) { const n = {}; return viste.map(v => { n[v.vista] = (n[v.vista] || 0) + 1; return v.vista + (n[v.vista] > 1 ? '-' + n[v.vista] : '') + '.png'; }); }
  function esporta(p, app) {
    const file = nomiFile(p.viste);
    return { formato: FORMATO, versione: FORMATO_V, app: app || '', id: p.id, titolo: p.titolo, orecchio: p.orecchio === 'punta' ? 'punta' : 'umano', creato: p.creato, aggiornato: p.aggiornato,
      convenzioni: { unita: "pixel dell'immagine ritagliata", origine: 'angolo in alto a sinistra', assi: 'x verso destra, y verso il basso', lati: 'sinistro e destro sono quelli del volto, non della foto', curve: 'punti = punti di controllo; la curva passa per ognuno (Catmull-Rom centripeta); tracciato = la stessa curva come spezzata fitta',
        stati: 'posizionata = misurata sulla foto (specchiata: true = copiata dall\'altro lato e non ritoccata); da_posizionare = proposta non ancora controllata, senza coordinate; non_visibile = in questa vista non si vede', rughe: 'curve libere; tipo solco, cresta o bordo_carta (il bordo di uno strato di carta); larghezza e profondita sono livelli da 1 a 5, non pixel', segni: 'tipo neo, lentiggine o macchia; diametro in pixel', volumi: 'pennellate larghe due volte il raggio; intensita da 1 a 5; dove si sovrappongono vale quella che viene dopo' },
      fogli: p.fogli.map(f => ({ id: f.id, nome: f.nome, larghezza: f.w, altezza: f.h })),
      viste: p.viste.map((v, i) => { const f = p.fogli.find(x => x.id === v.foglio); return { id: v.id, nome: v.vista, etichetta: vistaDi(v.vista).nome, file: file[i], larghezza: v.w, altezza: v.h,
        ritaglio: v.ritaglio ? { foglio: f ? f.nome : v.foglioNome || null, foglio_id: v.foglio || null, x: v.ritaglio.x, y: v.ritaglio.y, larghezza: v.w, altezza: v.h } : null,
        riferimenti: v.riferimenti ? riferimenti(v.vista, v.orecchio).map((r, j) => ({ id: r.id, punto: px(v.riferimenti[j]) })) : null, orecchio_punti: v.orPunti && Object.keys(v.orPunti).length ? LATI.filter(l => v.orPunti[l]).map(l => ({ lato: l, punta: px(v.orPunti[l].punta), lobo: px(v.orPunti[l].lobo) })) : null, asse: v.asse ? v.asse.map(px) : null,
        curve: CURVE.map(c => { const k = v.curve[c.id], o = { id: c.id, gruppo: c.gruppo, nome: c.nome, lato: c.lato, stato: k.stato, visibile: k.stato !== 'non_visibile' }; if (k.stato !== 'posizionata' && !(k.stato === 'non_visibile' && k.toccata)) return o; if (k.specchiata) o.specchiata = true;
          if (c.cerchio) return Object.assign(o, { tipo: 'cerchio', centro: px(k.centro), raggio: arr(k.raggio) }); const ch = chiusaIn(v.vista, c); return Object.assign(o, { tipo: 'curva', chiusa: ch, punti: k.punti.map(px), tracciato: traccia(k.punti, ch, 8).punti.map(px) }); }),
        rughe: v.rughe.map((r, j) => ({ numero: j + 1, tipo: r.tipo, larghezza: r.larghezza, profondita: r.profondita, punti: r.punti.map(px), tracciato: traccia(r.punti, false, 8).punti.map(px) })),
        segni: v.segni.map((g, j) => ({ numero: j + 1, tipo: g.tipo, centro: px(g.centro), diametro: arr(g.diametro) })),
        volumi: v.volumi.map(z => ({ tipo: z.tipo, intensita: z.intensita, raggio: arr(z.raggio), punti: z.punti.map(px) })),
        note: v.note.map((n, j) => { const b = limiti(n.contorno); return { numero: j + 1, testo: n.testo, contorno: n.contorno.map(px), riquadro: { x: arr(b.x), y: arr(b.y), larghezza: arr(b.w), altezza: arr(b.h) } }; }),
        render: v.render ? { nome: v.render.nome, larghezza: v.render.w, altezza: v.render.h, x: arr(v.render.x), y: arr(v.render.y), scala: Math.round(v.render.k * 1e5) / 1e5 } : null }; }) };
  }
  const num = x => typeof x === 'number' && isFinite(x), punto = p => Array.isArray(p) && num(p[0]) && num(p[1]) ? px(p) : null, punti = (a, min) => { const o = Array.isArray(a) ? a.map(punto) : []; return o.length >= min && o.every(Boolean) ? o : null; };
  // Riapre un JSON, anche modificato a mano. Quello che non si legge si salta e finisce in «avvisi».
  function importa(j) {
    if (!j || j.formato !== FORMATO || !Array.isArray(j.viste)) throw new Error('Questo file non è un JSON di Misura Volto.');
    if (num(j.versione) && j.versione > FORMATO_V) throw new Error("Questo JSON viene da una versione più nuova dell'app: aggiornala e riprova.");
    const avvisi = [], ora = new Date().toISOString(), p = { id: typeof j.id === 'string' && /^[\w-]{3,40}$/.test(j.id) ? j.id : null, titolo: String(j.titolo || 'Volto').slice(0, 120), orecchio: j.orecchio === 'punta' ? 'punta' : 'umano', creato: j.creato || ora, aggiornato: j.aggiornato || ora, fogli: [], viste: [] }, file = [];
    // I fogli originali non viaggiano con il JSON: si ricordano nome e misure.
    for (const f of Array.isArray(j.fogli) ? j.fogli : []) if (f && typeof f.id === 'string' && /^[\w-]{2,40}$/.test(f.id) && num(f.larghezza) && num(f.altezza)) p.fogli.push({ id: f.id, nome: String(f.nome || 'foglio').slice(0, 160), w: f.larghezza, h: f.altezza, assente: true });
    j.viste.forEach((q, i) => { const dove = 'Vista ' + (i + 1); if (!q || !vistaDi(q.nome)) { avvisi.push(dove + ': nome «' + (q && q.nome) + '» non riconosciuto, saltata.'); return; } if (!(num(q.larghezza) && num(q.altezza) && q.larghezza >= 1 && q.altezza >= 1 && q.larghezza <= 30000 && q.altezza <= 30000)) { avvisi.push(dove + ': dimensioni mancanti, saltata.'); return; }
      const v = nuovaVista(q.nome, null, { x: 0, y: 0, w: Math.round(q.larghezza), h: Math.round(q.altezza) }, p.orecchio), nm = vistaDi(q.nome).nome; if (typeof q.id === 'string' && /^[\w-]{2,40}$/.test(q.id) && !p.viste.some(x => x.id === q.id)) v.id = q.id;
      v.ritaglio = q.ritaglio && num(q.ritaglio.x) && num(q.ritaglio.y) ? { x: q.ritaglio.x, y: q.ritaglio.y } : null; v.foglioNome = q.ritaglio && q.ritaglio.foglio ? String(q.ritaglio.foglio) : null; v.foglio = q.ritaglio && p.fogli.some(f => f.id === q.ritaglio.foglio_id) ? q.ritaglio.foglio_id : null;
      const rif = Array.isArray(q.riferimenti) ? punti(q.riferimenti.map(r => r && r.punto), 3) : null; if (rif && riferimentiValidi(q.nome, rif, v.w, v.h, v.orecchio)) v.riferimenti = rif; for (const e of Array.isArray(q.orecchio_punti) ? q.orecchio_punti : []) { const a = e && punto(e.punta), b = e && punto(e.lobo); if (a && b && LATI.includes(e.lato) && Math.hypot(a[0] - b[0], a[1] - b[1]) > 1) v.orPunti = Object.assign({}, v.orPunti, { [e.lato]: { punta: a, lobo: b } }); else avvisi.push(nm + ": punta e lobo di un orecchio non si leggono, saltati."); } const as = punti(q.asse, 2); if (as && as.length === 2) v.asse = as; ricomincia(v);
      for (const k of Array.isArray(q.curve) ? q.curve : []) { const c = k && PER_ID[k.id]; if (!c) { avvisi.push(`${nm}: curva «${k && k.id}» sconosciuta, saltata.`); continue; }
        const dati = c.cerchio ? (punto(k.centro) && num(k.raggio) && k.raggio > 0 ? { centro: punto(k.centro), raggio: arr(k.raggio) } : null) : (x => x ? { punti: x } : null)(punti(k.punti, chiusaIn(q.nome, c) ? 3 : 2)), via = k.stato === 'non_visibile' || k.visibile === false;
        if (via) v.curve[c.id] = Object.assign({ stato: 'non_visibile' }, dati ? Object.assign(dati, { toccata: true }) : modelloSu(v, c.id)); else if (dati) v.curve[c.id] = Object.assign({ stato: 'posizionata', toccata: true }, k.specchiata === true ? { specchiata: true } : null, dati); else { if (k.stato === 'posizionata') avvisi.push(`${nm}: «${c.nome}» non ha punti leggibili, resta da posizionare.`); v.curve[c.id] = Object.assign({ stato: 'da_posizionare' }, modelloSu(v, c.id)); } }
      const liv = x => Math.max(1, Math.min(5, Math.round(x) || 3));
      for (const r of Array.isArray(q.rughe) ? q.rughe : []) { const pp = r && punti(r.punti, 2); if (pp && TIPI_RUGA.some(t => t[0] === r.tipo)) v.rughe.push({ tipo: r.tipo, larghezza: liv(r.larghezza), profondita: liv(r.profondita), punti: pp }); else avvisi.push(nm + ': una ruga non si legge, saltata.'); }
      for (const g of Array.isArray(q.segni) ? q.segni : []) { const c = g && punto(g.centro); if (c && TIPI_SEGNO.some(t => t[0] === g.tipo) && num(g.diametro) && g.diametro > 0) v.segni.push({ tipo: g.tipo, centro: c, diametro: arr(g.diametro) }); else avvisi.push(nm + ': un segno non si legge, saltato.'); }
      for (const z of Array.isArray(q.volumi) ? q.volumi : []) { const pp = z && punti(z.punti, 1); if (pp && (z.tipo === 'sporge' || z.tipo === 'rientra') && num(z.raggio) && z.raggio > 0) v.volumi.push({ tipo: z.tipo, intensita: Math.max(1, Math.min(5, Math.round(z.intensita) || 3)), raggio: z.raggio, punti: pp }); else avvisi.push(nm + ': una zona di volume non si legge, saltata.'); }
      for (const n of Array.isArray(q.note) ? q.note : []) { const pp = n && punti(n.contorno, 3); if (pp) v.note.push({ testo: String(n.testo || ''), contorno: pp }); else avvisi.push(nm + ': una nota non ha il contorno, saltata.'); }
      if (q.render && num(q.render.scala) && num(q.render.x) && num(q.render.y)) v.renderAtteso = { nome: String(q.render.nome || ''), w: q.render.larghezza, h: q.render.altezza, x: q.render.x, y: q.render.y, k: q.render.scala };
      p.viste.push(v); file.push(typeof q.file === 'string' ? q.file : q.nome + '.png'); });
    return { progetto: p, file, avvisi };
  }

  // ---------- ZIP ----------
  const TAB = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = TAB[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  // file: [{ nome, dati: Uint8Array }]. Senza compressione: i PNG sono già compressi. Restituisce i pezzi, pronti per un Blob.
  function zip(file, quando) {
    const d = quando || new Date(), ora = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dt = ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), te = new TextEncoder(), pezzi = [], cen = []; let pos = 0, lc = 0;
    for (const f of file) { const n = te.encode(f.nome), c = crc32(f.dati), l = f.dati.length, t = new DataView(new ArrayBuffer(30)), q = new DataView(new ArrayBuffer(46));
      t.setUint32(0, 0x04034b50, true); t.setUint16(4, 20, true); t.setUint16(6, 0x800, true); t.setUint16(10, ora, true); t.setUint16(12, dt, true); t.setUint32(14, c, true); t.setUint32(18, l, true); t.setUint32(22, l, true); t.setUint16(26, n.length, true);
      q.setUint32(0, 0x02014b50, true); q.setUint16(4, 20, true); q.setUint16(6, 20, true); q.setUint16(8, 0x800, true); q.setUint16(12, ora, true); q.setUint16(14, dt, true); q.setUint32(16, c, true); q.setUint32(20, l, true); q.setUint32(24, l, true); q.setUint16(28, n.length, true); q.setUint32(42, pos, true);
      pezzi.push(new Uint8Array(t.buffer), n, f.dati); cen.push(new Uint8Array(q.buffer), n); pos += 30 + n.length + l; lc += 46 + n.length; }
    const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, file.length, true); e.setUint16(10, file.length, true); e.setUint32(12, lc, true); e.setUint32(16, pos, true); return [...pezzi, ...cen, new Uint8Array(e.buffer)];
  }
  // PNG scritto a strisce: serve ai ritagli che non stanno in una tela sola. leggi(y, righe) restituisce i pixel RGBA di quelle righe. I colori restano identici.
  async function pngStrisce(w, h, leggi, righe) {
    const cs = new CompressionStream('deflate'), wr = cs.writable.getWriter(), idat = [], pezzo = (tipo, dati) => { const b = new Uint8Array(12 + dati.length), v = new DataView(b.buffer); v.setUint32(0, dati.length); for (let i = 0; i < 4; i++) b[4 + i] = tipo.charCodeAt(i); b.set(dati, 8); v.setUint32(8 + dati.length, crc32(b.subarray(4, 8 + dati.length))); return b; };
    const letti = (async () => { const r = cs.readable.getReader(); for (;;) { const { value, done } = await r.read(); if (done) return; idat.push(pezzo('IDAT', value)); } })(); letti.catch(() => { });
    for (let y = 0; y < h; y += righe) { const n = Math.min(righe, h - y), q = leggi(y, n), l = w * 4, b = new Uint8Array((l + 1) * n); for (let j = 0; j < n; j++) { const s = j * l, d = j * (l + 1) + 1; b[d - 1] = 1; for (let i = 0; i < l; i++) b[d + i] = i < 4 ? q[s + i] : q[s + i] - q[s + i - 4]; } await wr.write(b); }
    await wr.close(); await letti; const t = new Uint8Array(13), v = new DataView(t.buffer); v.setUint32(0, w); v.setUint32(4, h); t[8] = 8; t[9] = 6; return [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), pezzo('IHDR', t), ...idat, pezzo('IEND', new Uint8Array(0))];
  }
  // Legge uno ZIP, anche rifatto da un altro programma (con compressione).
  async function leggiZip(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength), rotto = () => new Error('Questo ZIP non si legge: forse è incompleto.'); let e = -1; for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; } if (e < 0) throw rotto();
    const n = v.getUint16(e + 10, true), out = []; let p = v.getUint32(e + 16, true);
    for (let i = 0; i < n; i++) { if (p + 46 > b.length || v.getUint32(p, true) !== 0x02014b50) throw rotto(); const met = v.getUint16(p + 10, true), c = v.getUint32(p + 16, true), l = v.getUint32(p + 20, true), intera = v.getUint32(p + 24, true), ln = v.getUint16(p + 28, true), lx = v.getUint16(p + 30, true), lk = v.getUint16(p + 32, true), o = v.getUint32(p + 42, true), nome = new TextDecoder().decode(b.subarray(p + 46, p + 46 + ln)); p += 46 + ln + lx + lk;
      if (nome.endsWith('/') || /(^|\/)(__MACOSX|\.)/.test(nome)) continue; if (o + 30 > b.length) throw rotto(); const da = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true); if (da + l > b.length || intera > 1e9) throw rotto(); let dati = b.subarray(da, da + l);
      if (met === 8) dati = new Uint8Array(await new Response(new Blob([dati]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); else if (met) throw new Error('Questo ZIP usa una compressione che non conosco. Rifallo con quella normale.');
      if (crc32(dati) !== c) throw rotto(); out.push({ nome, dati }); }
    return out;
  }

  const V = { FORMATO, FORMATO_V, VISTE, vistaDi, GRUPPI, CURVE, PER_ID, gemella, nascosta, riferimenti, riferimentiValidi, riferimentiSupposti, puntiOrecchio, segnaOrecchio, affine, applica, matrice, scalaDi, modelloSu, chiusaIn, nuovaVista, ricomincia, riposiziona, completa, orecchie, cambiaOrecchio, rifaiOrecchie, TIPI_RUGA, TIPI_SEGNO, semplifica, specchiaRuga, pngStrisce, trasla, avanzamento, traccia, vicino, limiti, limitiCurva, asseDi, riflesso, specchia, specchiaIn, simmetrica, sfoltisci, cancella, indovinaVista, nomiFile, esporta, importa, crc32, zip, leggiZip, arr };
  if (typeof module === 'object' && module.exports) module.exports = V; else (root.Lab = root.Lab || {}).Volto = V;
})(typeof globalThis !== 'undefined' ? globalThis : this);
