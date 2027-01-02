// Rokolam's Lab: generatore di scenari per giochi di strategia in tempo reale. Qui le scelte e gli attrezzi comuni.
// Ordine: le rocce e l'acqua (scenari-terra.js), poi chi ci vive e perche' (scenari-luoghi.js), poi la missione (scenari-missioni.js). Niente strade: si costruiscono nel gioco.
// Misure in metri; la griglia ha caselle da 2 m. X verso est, Y verso sud, come in Unreal.
(function (root) {
  'use strict';
  const Lab = root.Lab = root.Lab || {};
  const VERSIONE = 3, C = 2;

  // ---------- caso e rumore (sequenze nostre: stesso seme, stesso scenario, su ogni macchina) ----------
  function impronta(s) { let a = 2166136261; for (const c of String(s)) { a ^= c.codePointAt(0); a = Math.imul(a, 16777619); } return a >>> 0; }
  function caso(seme, nome) {
    let a = impronta(seme + '|' + nome);
    const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.tra = (x, y) => x + (y - x) * f(); f.int = (x, y) => x + Math.floor(f() * (y - x + 1)); f.uno = l => l[Math.floor(f() * l.length)]; f.si = p => f() < p;
    f.mescola = l => { const r = l.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
    return f;
  }
  function rumore(seme) {
    const s = impronta(seme), v = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + s | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    const u = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1); return (a + (b - a) * f) * (1 - g) + (c + (d - c) * f) * g; };
    return (X, Y, o = 3) => { let t = 0, a = 1, n = 0, x = X * 0.8 - Y * 0.6, y = X * 0.6 + Y * 0.8; for (let k = 0; k < o; k++) { t += a * u(x, y); n += a; a *= 0.5; const q = x * 1.6 - y * 1.2 + 17.3; y = x * 1.2 + y * 1.6 + 9.1; x = q; } return t / n; };
  }
  // Radici e angoli: le funzioni del motore possono differire all'ultima cifra fra un browser e l'altro, e lo stesso seme darebbe due mappe. Queste no.
  const tondo = v => Math.round(v * 1e8) / 1e8, ip = (x, y) => Math.sqrt(x * x + y * y), cs = a => tondo(Math.cos(a)), sn_ = a => tondo(Math.sin(a)), at2 = (y, x) => tondo(Math.atan2(y, x));
  const liscio = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---------- scelte ----------
  const TAGLIE = { media: { nome: 'Media', l: 400, a: 304 }, grande: { nome: 'Grande', l: 640, a: 480 }, enorme: { nome: 'Enorme', l: 960, a: 720 } };
  // schermaglia: il lato della mappa (metri) cresce col numero di giocatori
  const LATI = { 2: 480, 3: 608, 4: 736, 5: 864, 6: 992, 7: 1136, 8: 1280 };
  // e si puo' stringere o allargare: compatta = ci si scontra presto, ampia = partite lunghe anche in due
  const AMPIEZZE = { compatta: { nome: 'Compatta', lati: { 2: 384, 3: 512, 4: 624, 5: 752, 6: 864, 7: 992, 8: 1120 } }, normale: { nome: 'Normale', lati: LATI }, ampia: { nome: 'Ampia', lati: { 2: 960, 3: 1040, 4: 1120, 5: 1216, 6: 1312, 7: 1424, 8: 1536 } } };
  // monti/boschi = parte di mappa coperta; alte = quota delle cime (m); erto = pendenza oltre cui non si passa; limite = quota dove finiscono gli alberi.
  // cresta = distanza fra una catena e l'altra (m); lunga = quanto sono allungate.
  const AMBIENTI = {
    valle: { nome: 'Valle verde', monti: 0.2, alte: 36, cresta: 250, lunga: 2.2, erto: 0.5, boschi: 0.24, palude: 0.25, laghi: 1, limite: 30, alberi: ['quercia', 'quercia', 'pino'] },
    montagna: { nome: 'Montagne', monti: 0.36, alte: 62, cresta: 230, lunga: 2.8, erto: 0.56, boschi: 0.24, palude: 0.1, laghi: 1, limite: 34, alberi: ['pino', 'pino', 'abete'] },
    palude: { nome: 'Palude', monti: 0.07, alte: 20, cresta: 240, lunga: 1.3, erto: 0.44, boschi: 0.26, palude: 1, laghi: 2.2, limite: 99, alberi: ['salice', 'quercia', 'salice'] },
    neve: { nome: 'Terre di neve', monti: 0.28, alte: 54, cresta: 270, lunga: 1.9, erto: 0.54, boschi: 0.24, palude: 0.05, laghi: 1.6, limite: 26, ghiaccio: true, alberi: ['abete', 'abete', 'pino'] },
    costa: { nome: 'Costa', monti: 0.17, alte: 38, cresta: 240, lunga: 1.8, erto: 0.5, boschi: 0.24, palude: 0.25, laghi: 0, limite: 99, mare: true, alberi: ['pino', 'quercia', 'pino'] },
    arido: { nome: 'Terre aride', monti: 0.26, alte: 26, cresta: 230, lunga: 1.3, erto: 0.5, boschi: 0.07, palude: 0, laghi: 0.6, limite: 99, tavole: true, alberi: ['palma', 'arbusto', 'palma'] },
    morte: { nome: 'Terra dei morti', monti: 0.12, alte: 46, cresta: 260, lunga: 1.3, erto: 0.5, boschi: 0.18, palude: 0.5, laghi: 0.6, limite: 30, vulcano: true, alberi: ['morto', 'morto', 'abete'] }
  };
  // Le rocce, dalla piu' giovane alla piu' antica. «tiene»: quanto resiste all'acqua (1 = media).
  const LITO = [{ id: 'alluvioni', nome: 'Ghiaie e limi di fiume', tiene: 0.5 }, { id: 'argille', nome: 'Argille', tiene: 0.6 }, { id: 'arenarie', nome: 'Arenarie', tiene: 1 }, { id: 'calcari', nome: 'Calcari', tiene: 1.5 }, { id: 'scisti', nome: 'Scisti', tiene: 1.3 }, { id: 'graniti', nome: 'Graniti', tiene: 2.2 }, { id: 'basalti', nome: 'Basalti', tiene: 2 }, { id: 'tufi', nome: 'Tufi e ceneri', tiene: 0.8 }];
  const RISORSE = { oro: 'Oro', metallo: 'Metallo', pietra: 'Pietra', cristallo: 'Cristallo' };
  // Che cosa c'e' in un punto della griglia. «blocco»: 0 si passa, 1 roccia, 2 acqua, 3 bosco fitto, 4 costruzione.
  const SUOLO = { prato: 0, bosco: 1, roccia: 2, acqua: 3, guado: 4, strada: 5, ponte: 6, palude: 7, campo: 8, spiazzo: 9, sentiero: 10, ruscello: 11, sabbia: 12 };

  // ---------- attrezzi sulla griglia ----------
  // distanza (in caselle) di ogni punto dalla casella segnata piu' vicina
  function distanza(W, H, si, oltre) {
    const d = new Float32Array(W * H).fill(1e6), D = 1.4142;
    for (let i = 0; i < d.length; i++) if (si(i)) d[i] = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; let v = d[i]; if (x) v = Math.min(v, d[i - 1] + 1); else if (oltre) v = Math.min(v, 1); if (y) { v = Math.min(v, d[i - W] + 1); if (x) v = Math.min(v, d[i - W - 1] + D); if (x < W - 1) v = Math.min(v, d[i - W + 1] + D); } else if (oltre) v = Math.min(v, 1); d[i] = v; }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; let v = d[i]; if (x < W - 1) v = Math.min(v, d[i + 1] + 1); else if (oltre) v = Math.min(v, 1); if (y < H - 1) { v = Math.min(v, d[i + W] + 1); if (x < W - 1) v = Math.min(v, d[i + W + 1] + D); if (x) v = Math.min(v, d[i + W - 1] + D); } else if (oltre) v = Math.min(v, 1); d[i] = v; }
    return d;
  }
  // strada meno cara da una casella a una qualsiasi che soddisfi «arrivo». costo(i) = prezzo della casella (Infinity = mai)
  function cammino(W, H, da, arrivo, costo) {
    const N = W * H, d = new Float64Array(N).fill(Infinity), pr = new Int32Array(N).fill(-1), hk = [], hv = [];
    const su = (k, v) => { let i = hk.length; hk.push(k); hv.push(v); while (i) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
    const giu = () => { const v = hv[0], k = hk.pop(), w = hv.pop(), n = hk.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = w; } return v; };
    const fatto = new Uint8Array(N); for (const s of [].concat(da)) { d[s] = 0; su(0, s); }
    while (hk.length) {
      const i = giu(); if (fatto[i]) continue; fatto[i] = 1;
      if (arrivo(i)) { const r = []; for (let k = i; k >= 0; k = pr[k]) r.push(k); return { via: r.reverse(), costo: d[i] }; }
      const x = i % W, y = (i / W) | 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (fatto[j]) continue; const q = costo(j); if (q === Infinity) continue; const n = d[i] + q * (a && b ? 1.4142 : 1); if (n < d[j]) { d[j] = n; pr[j] = i; su(n, j); } }
    }
    return null;
  }
  // tutto cio' che si raggiunge a piedi da una casella (senza tagliare gli angoli)
  function allaga(W, H, da, libera) {
    const v = new Uint8Array(W * H), q = [da]; if (!libera(da)) return v; v[da] = 1;
    for (let k = 0; k < q.length; k++) { const i = q[k], x = i % W, y = (i / W) | 0; if (x && !v[i - 1] && libera(i - 1)) { v[i - 1] = 1; q.push(i - 1); } if (x < W - 1 && !v[i + 1] && libera(i + 1)) { v[i + 1] = 1; q.push(i + 1); } if (y && !v[i - W] && libera(i - W)) { v[i - W] = 1; q.push(i - W); } if (y < H - 1 && !v[i + W] && libera(i + W)) { v[i + W] = 1; q.push(i + W); } }
    return v;
  }
  function sfuma(W, H, a, r, giri) {
    let p = a; for (let g = 0; g < giri; g++) for (const [n, m, sn, sm] of [[W, H, 1, W], [H, W, W, 1]]) { const q = new Float32Array(p.length); for (let j = 0; j < m; j++) { let s = 0; const at = k => p[Math.max(0, Math.min(n - 1, k)) * sn + j * sm]; for (let k = -r; k <= r; k++) s += at(k); for (let i = 0; i < n; i++) { q[i * sn + j * sm] = s / (2 * r + 1); s += at(i + r + 1) - at(i - r); } } p = q; }
    return p;
  }

  // passi (in decimi di casella) da uno o piu' punti a tutti gli altri, -1 dove non si arriva. costo(i): 0 = non si passa, 1 = piano, fino a 12. Molto piu' veloce di «cammino» su mappe grandi.
  function campo(W, H, da, costo) {
    const N = W * H, K = 256, d = new Int32Array(N).fill(1e9), cd = new Int16Array(N), cx = new Int16Array(N), testa = new Int32Array(K).fill(-1); let chi = new Int32Array(N * 2 + 64), poi = new Int32Array(N * 2 + 64), n = 0, vivi = 0, t = 0;
    for (let i = 0; i < N; i++) { const c = costo(i); cd[i] = Math.round(c * 10); cx[i] = Math.round(c * 14); }
    const su = (j, q) => { if (n === chi.length) { const a = new Int32Array(n * 2), b = new Int32Array(n * 2); a.set(chi); b.set(poi); chi = a; poi = b; } d[j] = q; chi[n] = j; poi[n] = testa[q & 255]; testa[q & 255] = n++; vivi++; };
    for (const i of [].concat(da)) su(i, 0);
    for (; vivi; t++) { let k = testa[t & 255]; testa[t & 255] = -1; for (; k >= 0; k = poi[k]) { vivi--; const i = chi[k]; if (d[i] !== t) continue; const x = i % W, sx = x > 0, dx = x < W - 1, so = i >= W, gi = i < N - W; d[i] = t; let j, q;
      if (dx && cd[j = i + 1] && (q = t + cd[j]) < d[j]) su(j, q); if (sx && cd[j = i - 1] && (q = t + cd[j]) < d[j]) su(j, q); if (gi && cd[j = i + W] && (q = t + cd[j]) < d[j]) su(j, q); if (so && cd[j = i - W] && (q = t + cd[j]) < d[j]) su(j, q);
      if (dx && gi && cd[i + 1] && cd[i + W] && cx[j = i + W + 1] && (q = t + cx[j]) < d[j]) su(j, q); if (sx && gi && cd[i - 1] && cd[i + W] && cx[j = i + W - 1] && (q = t + cx[j]) < d[j]) su(j, q); if (dx && so && cd[i + 1] && cd[i - W] && cx[j = i - W + 1] && (q = t + cx[j]) < d[j]) su(j, q); if (sx && so && cd[i - 1] && cd[i - W] && cx[j = i - W - 1] && (q = t + cx[j]) < d[j]) su(j, q); } }
    for (let i = 0; i < N; i++) if (d[i] === 1e9) d[i] = -1; return d;
  }

  function misura(P) { const T = P.modo === 'schermaglia' ? (l => ({ l, a: l }))((AMPIEZZE[P.ampiezza] || AMPIEZZE.normale).lati[P.giocatori]) : TAGLIE[P.taglia]; return { l: T.l, a: T.a, ettari: T.l * T.a / 10000 }; }
  function normalizza(p) {
    p = p || {}; const M = Lab.Scenari.MISSIONI || {};
    return { seme: String(p.seme == null || p.seme === '' ? 'scenario' : p.seme).slice(0, 40), modo: p.modo === 'schermaglia' ? 'schermaglia' : 'campagna', giocatori: Math.max(2, Math.min(8, Math.round(+p.giocatori) || 8)), ampiezza: AMPIEZZE[p.ampiezza] ? p.ampiezza : 'normale', taglia: TAGLIE[p.taglia] ? p.taglia : 'grande', ambiente: AMBIENTI[p.ambiente] ? p.ambiente : 'valle',
      missione: p.modo === 'schermaglia' ? 'schermaglia' : M[p.missione] && p.missione !== 'schermaglia' ? p.missione : 'rocca', difficolta: Math.max(1, Math.min(3, Math.round(+p.difficolta) || 2)), risorse: +p.risorse === 1 ? 1 : 4,
      tu: String(p.tu || 'Umani').slice(0, 30), nemico: String(p.nemico || 'Non morti').slice(0, 30), corruzione: p.corruzione !== false };
  }

  Lab.Scenari = Object.assign(Lab.Scenari || {}, { ip, cs, sn_, at2, VERSIONE, C, TAGLIE, AMBIENTI, RISORSE, SUOLO, caso, rumore, liscio, distanza, cammino, allaga, sfuma, campo, LATI, AMPIEZZE, LITO, misura, normalizza });
})(typeof globalThis !== 'undefined' ? globalThis : this);
