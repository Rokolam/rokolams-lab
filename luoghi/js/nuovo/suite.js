/* Il luogo dentro la suite (accordo in Rokolams Lab/docs/MAPPA_LUOGO_TRAMA.md).
   La mappa del mondo dice dove sta il luogo, la trama si aggancia agli id dei posti. Qui non c'è testo di storia. */
(function (root) {
  'use strict';
  const L = root.Luoghi, N = L.nuovo;
  // cambia ogni volta che lo stesso seme può dare una mappa diversa: 1 = commit c7a662c
  N.VERSIONE = 13;
  // «cantina 2 e cantina 1»: le numerate si dicono in ordine, una dopo l'altra, dove compare la prima
  N.inFila = v => { const base = n => n.replace(/ \d+$/, ''), num = n => +(n.match(/ (\d+)$/) || [0, 0])[1], fatte = new Set(), w = []; for (const n of v) { const b = base(n); if (!num(n)) { w.push(n); continue; } if (fatte.has(b)) continue; fatte.add(b); w.push(...v.filter(q => num(q) && base(q) === b).sort((x, y) => num(x) - num(y))); } return w; };
 

  const BUSSOLA = { su: 0, destra: 90, giu: 180, sinistra: 270 };
  // da che parte sta il nord sul foglio, in gradi in senso orario: 0 = in alto
  N.nordGradi = m => m && m.sito && m.sito.nord in BUSSOLA ? (BUSSOLA[m.sito.nord] + (m.piani && (m.giro || 0) % 90 === 0 ? m.giro || 0 : 0)) % 360 : 0;

  /* Dove può succedere una scena. Gli id nascono con la mappa e restano nel file: un luogo con scene si salva intero.
     { id, tipo: stanza | aperto | porta, nome, piano, cosa: [{ id, nome }], arriva_da: [id], persone } */
  N.posti = m => {
    const v = [], casa = (h, pre, nome) => h.piani.forEach(P => {
      const vano = z => z.tipo === 'scala' || (h.scala && h.scala.r && ['corridoio', 'grande', 'scala', 'pianerottolo'].includes(z.tipo) && N.sovrappone(z.r, h.scala.r)), altri = z => vano(z) ? h.piani.filter(q => Math.abs(q.liv - P.liv) === 1).flatMap(q => q.stanze.filter(k => vano(k) && N.sovrappone(k.r, z.r))) : [];
      for (const z of P.stanze) if (!z.vuoto) {
        const por = P.porte.filter(q => !q.murata && (q.a === z.id || q.b === z.id)), mob = P.arredi.filter(a => a.in === z.id);
        v.push({ id: pre + z.id, tipo: z.tipo === 'corte' ? 'aperto' : 'stanza', nome: z.nome && z.nome !== nome ? (nome ? nome + ', ' + z.nome.toLowerCase() : z.nome) : nome || z.tipo, piano: P.liv, cosa: mob.map(a => ({ id: pre + z.id + '/' + P.arredi.indexOf(a), nome: (N.MOBILI[a.che] || {}).nome || a.che })), arriva_da: [...new Set([...por.map(q => q.b === null ? 'fuori' : pre + (q.a === z.id ? q.b : q.a)), ...altri(z).map(k => pre + k.id)])], persone: Math.max(1, Math.floor(z.r.w * z.r.h / 2)) });
      }
      P.porte.forEach((q, i) => v.push({ id: pre + 'p' + P.liv + '.' + i, tipo: 'porta', nome: q.b === null ? 'Porta verso fuori' : 'Porta', piano: P.liv, cosa: [], arriva_da: [pre + q.a, q.b === null ? 'fuori' : pre + q.b], persone: 1 }));
    });
    if (m.piani) casa(m, '', '');
    const S = m.sito; if (S) {
      v.push({ id: 'fuori', tipo: 'aperto', nome: 'Fuori', piano: 0, cosa: [], arriva_da: [], persone: 99 });
      for (const e of S.edifici || []) { const c = (S.cose || []).find(k => k.id === e.id); casa(e.h, e.id + '/', (c && c.nome) || ''); }
      for (const c of S.cose || []) if (!(S.edifici || []).some(e => e.id === c.id)) v.push({ id: c.id, tipo: 'aperto', nome: c.nome || c.che, piano: 0, cosa: [], arriva_da: ['fuori'], persone: Math.max(1, Math.floor(c.r.w * c.r.h / 2)) });
    }
    return v;
  };

  /* Dal punto scelto sulla mappa alle scelte già messe a posto nella pagina. Sono consigli: chi usa l'app li cambia.
     La minaccia non si deduce mai: quella è storia. */
  const MONDO = { antica: 'medievale', industriale: 'frontiera', moderna: 'moderno', futura: 'futuro', dopo: 'moderno' };
  N.daSito = s => {
    const o = {}, b = String(((s || {}).terreno || {}).bioma || '').toLowerCase(), c = (s || {}).clima || {}, l = (s || {}).luogo; if (!s) return o;
    if (MONDO[s.epoca]) o.mondo = MONDO[s.epoca];
    o.ambiente = /tundra|ghiacci|neve|polar|taiga/.test(b) || (c.temperatura !== null && c.temperatura !== undefined && c.temperatura < -2) ? 'neve' : l && l.tipo === 'city' && o.mondo === 'moderno' ? 'citta' : /forest|bosc|giungl/.test(b) ? 'bosco' : 'campagna';
    o.punto = s.punto || null; o.mondo_seme = s.mondo ? s.mondo.seme : null; return o;
  };

  if (!L.posti) L.posti = N.posti;
})(typeof window !== 'undefined' ? window : globalThis);
