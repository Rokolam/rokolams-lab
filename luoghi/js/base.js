// Luoghi: fondamenta comuni. Caso con seme, piani a quadretti da 2 metri con i muri sui bordi, aperture, geometria.
(function (root) {
  'use strict';
  const L = root.Luoghi = root.Luoghi || {};
  L.VERSIONE = 3;
  L.M = 2;                       // lato di un quadretto, in metri: due quadretti fanno un modulo del gioco (4 x 4 m)

  // ---------- caso: la sequenza e' nostra, uguale su ogni dispositivo ----------
  const hash = s => { let h = 2166136261 >>> 0; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  function caso(seme) {
    const base = hash(seme); let a = base;
    const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.int = n => Math.floor(f() * n);
    f.tra = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
    f.reale = (lo, hi) => lo + f() * (hi - lo);
    f.prob = p => f() < p;
    f.uno = v => v[f.int(v.length)];
    f.mescola = v => { const o = v.slice(); for (let i = o.length - 1; i > 0; i--) { const j = f.int(i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; };
    f.figlio = nome => caso(base + ':' + nome);
    return f;
  }

  // ---------- un piano: z dice di chi e' ogni quadretto, fuori dice che terreno c'e' dove non e' costruito ----------
  const TERRA = 0, ROCCIA = 1, ACQUA = 2, STRADA = 3, VERDE = 4, PIAZZALE = 5, ORTO = 6, CIMITERO = 7;
  function piano(W, H, nome, terreno) {
    return { W, H, nome, z: new Int16Array(W * H).fill(-1), fuori: new Uint8Array(W * H).fill(terreno || TERRA), porte: [], finestre: [], arredi: [], macerie: new Uint8Array(W * H), segni: [] };
  }
  const dentro = (p, x, y) => x >= 0 && y >= 0 && x < p.W && y < p.H;
  const di = (p, x, y) => dentro(p, x, y) ? p.z[y * p.W + x] : -2;
  function riempi(p, id, x, y, w, h) { const celle = []; for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (dentro(p, a, b)) { p.z[b * p.W + a] = id; celle.push(b * p.W + a); } return celle; }
  function terreno(p, t, x, y, w, h) { for (let b = Math.max(0, y); b < Math.min(p.H, y + h); b++) for (let a = Math.max(0, x); a < Math.min(p.W, x + w); a++) p.fuori[b * p.W + a] = t; }

  // Bordi fra due zone (o fra una zona e l'esterno, b = -1). dir 'v': muro verticale a sinistra della casella (x, y); 'o': orizzontale sopra (x, y).
  function bordi(p, a, b) {
    const out = [], giusto = (u, v) => (u === a && (v === b || (b === -1 && v < 0))) || (v === a && (u === b || (b === -1 && u < 0)));
    for (let y = 0; y <= p.H; y++) for (let x = 0; x <= p.W; x++) {
      if (y < p.H && giusto(di(p, x - 1, y), di(p, x, y))) out.push({ x, y, dir: 'v' });
      if (x < p.W && giusto(di(p, x, y - 1), di(p, x, y))) out.push({ x, y, dir: 'o' });
    }
    return out;
  }
  const lati = b => b.dir === 'v' ? [[b.x - 1, b.y], [b.x, b.y]] : [[b.x, b.y - 1], [b.x, b.y]];
  const chiaveBordo = b => b.dir + b.x + ',' + b.y;
  // Bordi contigui, per le aperture larghe piu' di un quadretto
  function tratti(lista) {
    const per = {}; for (const b of lista) { const k = b.dir + (b.dir === 'v' ? b.x : b.y); (per[k] = per[k] || []).push(b); }
    const out = []; for (const k in per) { const v = per[k].sort((p, q) => p.dir === 'v' ? p.y - q.y : p.x - q.x); let t = [v[0]]; for (let i = 1; i < v.length; i++) { const u = t[t.length - 1], c = v[i]; if ((c.dir === 'v' ? c.y - u.y : c.x - u.x) === 1) t.push(c); else { out.push(t); t = [c]; } } out.push(t); }
    return out.sort((p, q) => q.length - p.length);
  }
  // Apertura: posizione in metri del centro, cosi' chi disegna e chi esporta non rifanno i conti
  function apri(p, a, b, o) {
    o = o || {}; const n = o.n || 1, tutti = o.bordi || tratti(bordi(p, a, b)); if (!tutti.length) return null;
    const t = o.scegli ? o.scegli(tutti) : tutti[0]; if (!t || !t.length) return null;
    const m = Math.min(n, t.length), i0 = o.dove === 'inizio' ? 0 : o.dove === 'fine' ? t.length - m : Math.floor((t.length - m) / 2), b0 = t[i0];
    const porta = { a, b, x: b0.x, y: b0.y, dir: b0.dir, n: m, tipo: o.tipo || 'porta', largh: o.largh || 1 };
    if (o.nota) porta.nota = o.nota; p.porte.push(porta); return porta;
  }
  const bordiPorta = q => { const v = []; for (let k = 0; k < q.n; k++) v.push({ dir: q.dir, x: q.x + (q.dir === 'o' ? k : 0), y: q.y + (q.dir === 'v' ? k : 0) }); return v; };
  const centroPorta = q => q.dir === 'v' ? [q.x * L.M, (q.y + q.n / 2) * L.M] : [(q.x + q.n / 2) * L.M, q.y * L.M];

  // ---------- rettangoli (in quadretti) ----------
  const contatto = (r, s) => {    // lunghezza del muro in comune
    const vx = Math.min(r.x + r.w, s.x + s.w) - Math.max(r.x, s.x), vy = Math.min(r.y + r.h, s.y + s.h) - Math.max(r.y, s.y);
    if (vx > 0 && (r.y + r.h === s.y || s.y + s.h === r.y)) return vx; if (vy > 0 && (r.x + r.w === s.x || s.x + s.w === r.x)) return vy; return 0; };
  const centro = r => [r.x + r.w / 2, r.y + r.h / 2];
  const distanza = (r, s) => { const a = centro(r), b = centro(s); return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); };

  // Il nome dentro una frase, con l'articolo o la preposizione giusta: art('Cellario', 'di') = «del cellario»
  const FEM = /^(camera|cella|cima|prima|seconda|terza|quarta|quinta|camerata|armeria|cucina|dispensa|infermeria|centrale|autorimessa|mensa|sala|navata|portineria|foresteria|biblioteca|spezieria|scala|sagrestia|lampisteria|fucina|stazione|galleria|coltivazione|polveriera|lavanderia|fossa)$/;
  function genere(nome) { const p = nome.toLowerCase().split(' ')[0]; return p === 'latrine' ? 'fp' : ['bagni', 'primi', 'secondi'].includes(p) ? 'mp' : FEM.test(p) ? 'f' : 'm'; }
  const SENZA = /^(cucina|corridoio|infermeria|biblioteca|armeria|lavanderia|portineria|foresteria|sagrestia|dispensa|magazzino|dormitorio|refettorio|mensa|galleria)$/i;   // in cucina, non nella cucina
  function art(nome, prep) { if (prep === 'in' && /^Cima della /.test(nome)) return 'in cima alla ' + nome.slice(11).toLowerCase(); if (prep === 'in' && SENZA.test(nome)) return 'in ' + nome.toLowerCase(); const n = nome[0].toLowerCase() + nome.slice(1), g = genere(nome), voc = /^[aeiou]/.test(n), lo = /^(s[^aeiou]|z|ps|gn)/.test(n), a = g === 'fp' ? 'le ' : g === 'mp' ? (voc || lo ? 'gli ' : 'i ') : voc ? 'l\'' : g === 'f' ? 'la ' : lo ? 'lo ' : 'il '; if (!prep) return a + n; const T = { di: { 'il ': 'del ', 'lo ': 'dello ', 'la ': 'della ', 'l\'': 'dell\'', 'i ': 'dei ', 'gli ': 'degli ', 'le ': 'delle ' }, a: { 'il ': 'al ', 'lo ': 'allo ', 'la ': 'alla ', 'l\'': 'all\'', 'i ': 'ai ', 'gli ': 'agli ', 'le ': 'alle ' }, da: { 'il ': 'dal ', 'lo ': 'dallo ', 'la ': 'dalla ', 'l\'': 'dall\'', 'i ': 'dai ', 'gli ': 'dagli ', 'le ': 'dalle ' }, in: { 'il ': 'nel ', 'lo ': 'nello ', 'la ': 'nella ', 'l\'': 'nell\'', 'i ': 'nei ', 'gli ': 'negli ', 'le ': 'nelle ' } }; return T[prep][a] + n; }
  const elenco = (v, e) => v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + ' ' + (e || 'e') + ' ' + v[v.length - 1];

  Object.assign(L, { genere, art, elenco, hash, caso, piano, dentro, di, riempi, terreno, bordi, lati, chiaveBordo, tratti, apri, bordiPorta, centroPorta, contatto, centro, distanza,
    T: { TERRA, ROCCIA, ACQUA, STRADA, VERDE, PIAZZALE, ORTO, CIMITERO }, ricette: L.ricette || {}, schemi: L.schemi || {} });
  if (typeof module !== 'undefined') module.exports = L;
})(typeof globalThis !== 'undefined' ? globalThis : this);
