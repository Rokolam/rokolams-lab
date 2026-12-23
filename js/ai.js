// Rokolam's Lab: connettore AI FACOLTATIVO.
// Senza chiave l'app funziona per intero con il motore locale. Con una chiave API Claude dell'utente:
//   - genera le tre strade A/B/C in forma libera;  - legge un'immagine e ne ricava spunti narrativi.
// La chiave resta solo su questo dispositivo (localStorage), non entra nei backup e parte solo verso api.anthropic.com.
(function (root) {
  'use strict';
  const Lab = root.Lab = root.Lab || {};
  const K = 'lab.ai';
  const MODELLI = [['claude-opus-5-5', 'Claude Opus 5.5 (consigliato)'], ['claude-sonnet-5-5', 'Claude Sonnet 5.5 (più rapido ed economico)'], ['claude-haiku-5-5', 'Claude Haiku 5.5 (il più economico)']];

  function leggi() { try { return Object.assign({ chiave: '', modello: MODELLI[0][0] }, JSON.parse(localStorage.getItem(K) || '{}')); } catch { return { chiave: '', modello: MODELLI[0][0] }; } }
  function salva(c) { localStorage.setItem(K, JSON.stringify({ chiave: (c.chiave || '').trim(), modello: c.modello || MODELLI[0][0] })); }
  function scollega() { localStorage.removeItem(K); }
  const attiva = () => !!leggi().chiave;

  class ErroreAI extends Error { }
  async function chiama(corpo, cfg) {
    cfg = cfg || leggi(); if (!cfg.chiave) throw new ErroreAI('AI non collegata.');
    const haiku = /haiku/.test(cfg.modello);
    const richiesta = Object.assign({ model: cfg.modello, max_tokens: 16000 }, corpo);
    const intest = { 'Content-Type': 'application/json', 'x-api-key': cfg.chiave, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' };
    // Se il modello declina per i filtri di sicurezza, l'API riprova da sola su un modello di riserva (Haiku non lo prevede).
    if (!haiku) { intest['anthropic-beta'] = 'server-side-fallback-2026-07-01'; richiesta.fallbacks = 'default'; }
    let r;
    try { r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: intest, body: JSON.stringify(richiesta) }); }
    catch (e) { throw new ErroreAI('Nessuna risposta dal servizio AI: controlla la connessione.'); }
    let j = null; try { j = await r.json(); } catch { /* corpo non JSON */ }
    if (!r.ok) { const m = j && j.error && j.error.message || '';
      if (r.status === 401) throw new ErroreAI('Chiave API non valida o scaduta.');
      if (r.status === 429) throw new ErroreAI('Troppe richieste o credito esaurito: riprova tra poco.');
      if (r.status === 400 && /credit balance/i.test(m)) throw new ErroreAI('Credito API esaurito sul tuo account.');
      if (r.status >= 500) throw new ErroreAI('Il servizio AI è momentaneamente sovraccarico: riprova.');
      throw new ErroreAI('Richiesta rifiutata (' + r.status + ')' + (m ? ': ' + m : '')); }
    if (j.stop_reason === 'refusal') throw new ErroreAI('Il modello ha declinato questa richiesta.');
    if (j.stop_reason === 'max_tokens') throw new ErroreAI('Risposta troppo lunga, tagliata: riprova.');
    const testo = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    return { testo, modello: j.model };
  }

  const str = { type: 'string' }, flagS = { type: 'array', items: { type: 'object', properties: { testo: str, solo_master: { type: 'boolean' } }, required: ['testo', 'solo_master'], additionalProperties: false } };
  const battutaS = { type: 'array', items: { type: 'object', properties: { chi: str, battuta: str }, required: ['chi', 'battuta'], additionalProperties: false } };
  const ramoS = { type: 'object', properties: { titolo: str, postura: str, rischio: str, testo: str, dialoghi: battutaS, master: str, flag_nuovi: flagS, flag_chiusi: { type: 'array', items: str }, agganci_lore: { type: 'array', items: str }, agganci_mappa: { type: 'array', items: str }, agganci_flag: { type: 'array', items: str } },
    required: ['titolo', 'postura', 'rischio', 'testo', 'dialoghi', 'master', 'flag_nuovi', 'flag_chiusi', 'agganci_lore', 'agganci_mappa', 'agganci_flag'], additionalProperties: false };
  const SISTEMA = `Sei il co-sceneggiatore di un master di giochi di ruolo e autore di storie. Scrivi in italiano, con frasi concrete e senza retorica.
Il contesto si apre con la LETTURA DELLA SCENA (blocco 0): tipo di momento, livello di conflitto, epoca, chi parla con chi. È vincolante.
Poi ricevi quattro blocchi: (1) la Lore globale, (2) i dati reali della mappa del mondo, (3) i flag attivi lasciati dalle scene precedenti, (4) la scena di adesso con il tono scelto.
REGOLA SUL CONFLITTO. Se la lettura dice «nessun conflitto in corso» o «cautela, nessuno scontro», nessuna strada può contenere combattimenti, agguati, allarmi, fughe o armi impugnate: al massimo diffidenza, controlli, domande, attese. Uno scontro è ammesso solo se il testo della scena descrive una minaccia in atto adesso.
PASSATO E PRESENTE. La biografia dei personaggi, le guerre passate e i vecchi ruoli sono memoria e sottotesto: possono colorare una battuta o un sospetto, mai innescare da soli un evento. Pesano di più ciò che accade in scena, il ruolo che ciascuno ha adesso, l'età o la longevità, l'epoca e i flag attivi. Oggetti e modi di dire devono essere quelli dell'epoca indicata.
Proponi tre strade che nascono dalla scena così com'è scritta, non da un modello fisso:
- A, diretta: la mossa più esposta e immediata che la scena consente (in una scena calma: presentarsi a viso aperto, chiedere, dichiarare).
- B, tattica: ottenere la stessa cosa offrendo qualcosa o costruendo un accordo, con un prezzo da pagare più avanti.
- C, imprevista: un'altra leva che la scena offre (un nome, un dettaglio, un legame) e che ne cambia il senso.
Le tre strade non sono parafrasi una dell'altra: cambiano la postura di chi agisce, il rischio percepito e i flag che lasciano. Scrivi in "postura" tre o quattro parole (per esempio «A viso aperto») e in "rischio" una riga su che cosa si rischia davvero.
DIALOGHI. Se in scena ci sono almeno due personaggi o ruoli, "dialoghi" contiene da 2 a 5 battute per ogni strada: chi apre e chi risponde, ciascuno con la sua voce, il suo ruolo, la sua diffidenza e la sua epoca. "chi" è il nome o il ruolo di chi parla, "battuta" solo le parole dette, senza virgolette né didascalie. Con una sola voce in scena, "dialoghi" resta vuoto.
Ogni strada deve usare tutti e quattro i blocchi quando contengono qualcosa: almeno un elemento della Lore, almeno un dato vero della mappa (nomi, distanze, guerre, rovine, strade: non inventare geografia che contraddice i dati), almeno un flag attivo, e ciò che l'utente ha scritto.
Rispetta la voce dei personaggi e le regole del mondo. Non contraddire i flag.
Campi: "testo" è ciò che i giocatori possono sapere (da 4 a 7 frasi, senza segreti). "master" contiene solo ciò che è nascosto: segreti, luoghi segreti, verità dietro le quinte (da 1 a 4 frasi). Tutto ciò che nei dati è segnato SOLO MASTER o SEGRETO può comparire soltanto in "master".
"flag_nuovi" sono le conseguenze da ricordare nelle scene successive: etichette brevi (massimo 8 parole), da 1 a 3 per strada; "solo_master" vale true se il flag rivelerebbe un segreto. "flag_chiusi" elenca, copiandoli identici, i flag attivi che questa strada risolve. Gli "agganci_*" elencano in poche parole che cosa hai usato da ogni blocco.`;

  async function generaRami(progetto, scena, visivi) {
    const ctx = Lab.Motore.contestoAI(progetto, scena) + (visivi && visivi.length ? '\n\n## RIFERIMENTI VISIVI ALLEGATI ALLA SCENA\n' + visivi.map(x => '- ' + x).join('\n') : '');
    const { testo, modello } = await chiama({ system: SISTEMA, messages: [{ role: 'user', content: ctx + '\n\nProponi le tre strade A, B e C per questa scena.' }],
      output_config: { format: { type: 'json_schema', schema: { type: 'object', properties: { A: ramoS, B: ramoS, C: ramoS }, required: ['A', 'B', 'C'], additionalProperties: false } } } });
    let j; try { j = JSON.parse(testo); } catch { throw new ErroreAI('Risposta AI non leggibile: riprova.'); }
    const arche = Lab.Motore.archetipo(scena.momento || '').nome, out = {};
    for (const k of 'ABC') { const r = j[k] || {};
      out[k] = { titolo: r.titolo || '', testo: r.testo || '', master: r.master || '', postura: r.postura || '', rischio: r.rischio || '', dialoghi: (r.dialoghi || []).filter(d => d && d.battuta).map(d => ({ chi: d.chi || '', x: d.battuta })), set: (r.flag_nuovi || []).filter(f => f.testo).map(f => ({ t: f.testo, m: !!f.solo_master })), clear: r.flag_chiusi || [],
        agganci: { lore: r.agganci_lore || [], mappa: r.agganci_mappa || [], flag: r.agganci_flag || [], input: [arche] }, fonte: 'ai', modello }; }
    return out;
  }

  async function analizzaImmagine(img, progetto, scena) {
    const m = String(img.data).match(/^data:(image\/[a-z+]+);base64,(.+)$/); if (!m) throw new ErroreAI('Immagine non valida.');
    const ctx = scena ? `Scena in corso: ${scena.momento || scena.titolo || '(senza testo)'}\nProgetto: ${progetto.titolo}` : `Progetto: ${progetto.titolo}`;
    const { testo } = await chiama({ system: 'Sei il co-sceneggiatore di un master di giochi di ruolo. Guardi un riferimento visivo (mappa, schizzo, concept) e ne ricavi materiale narrativo. Scrivi in italiano, concreto, senza elenchi di aggettivi. Descrivi solo ciò che si vede davvero: se un dettaglio è incerto, dillo.',
      messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } }, { type: 'text', text: ctx + '\n\nDescrivi in una frase che cosa mostra l\'immagine, poi proponi da 3 a 5 spunti narrativi che si possono usare in scena.' }] }],
      output_config: { format: { type: 'json_schema', schema: { type: 'object', properties: { descrizione: str, spunti: { type: 'array', items: str } }, required: ['descrizione', 'spunti'], additionalProperties: false } } } });
    try { const j = JSON.parse(testo); return { descrizione: j.descrizione || '', spunti: j.spunti || [] }; } catch { throw new ErroreAI('Risposta AI non leggibile: riprova.'); }
  }

  // Prova minima: una richiesta da pochi gettoni per verificare chiave e modello.
  async function prova(cfg) { const r = await chiama({ max_tokens: 200, messages: [{ role: 'user', content: 'Rispondi solo con la parola: pronto' }] }, cfg); return r.modello; }

  Lab.AI = { MODELLI, leggi, salva, scollega, attiva, generaRami, analizzaImmagine, prova, ErroreAI };
})(typeof globalThis !== 'undefined' ? globalThis : this);
