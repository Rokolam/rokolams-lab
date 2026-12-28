class_name RokolamRegia
extends RefCounted
## Fa andare avanti una storia esportata dal Regista (formato "rokolam-regia", versione 1).
## Stesse regole dell'app: conseguenze a catena, chi non c'è più, scontri, storie secondarie. Solo testo già scritto, non genera niente.
##
##   var storia := RokolamRegia.new()
##   if not storia.apri("res://storia.json"): push_error(storia.errore)
##   storia.comincia()            # storia.ora: la scena da mostrare
##   storia.scegli(storia.ora.uscite[0].k)
##   storia.combattuto("vinci", 2)  # dopo uno scontro: com'è andata, e in quanti giri

signal scena_entrata(ora: Dictionary)
signal cambiato(evento: Dictionary)   ## qualcuno muore, una missione si compie, una cosa passa di mano…
signal finita(scena: Dictionary)

const VERSIONE := 1
const ESITI := ["tempo", "vinci", "perdi", "scappi"]

var dati: Dictionary = {}
var errore := ""
var stato: Dictionary = {}
var ora: Dictionary = {}       ## scena, righe, assenti, eventi, uscite, scontro, finale
var _scene: Dictionary = {}
var _schede: Dictionary = {}
var _linee: Dictionary = {}
var _prima: Dictionary = {}    ## stato all'ingresso della scena: è quello che si salva


func apri(percorso: String) -> bool:
	if not FileAccess.file_exists(percorso):
		errore = "File non trovato: " + percorso
		return false
	return leggi(FileAccess.get_file_as_string(percorso))


func leggi(testo: String) -> bool:
	var d: Variant = JSON.parse_string(testo)
	if typeof(d) != TYPE_DICTIONARY or d.get("formato") != "rokolam-regia":
		errore = "Non è una storia esportata dal Regista"
		return false
	if int(d.get("versione", 0)) != VERSIONE:
		errore = "Versione del formato non prevista: %s" % d.get("versione")
		return false
	dati = d
	errore = ""
	_scene.clear()
	_schede.clear()
	_linee.clear()
	for s: Dictionary in dati.scene:
		_scene[s.id] = s
	for c: Dictionary in dati.schede:
		_schede[c.id] = c
	for l: Dictionary in dati.linee:
		_linee[l.id] = l
	return true


func comincia() -> Dictionary:
	stato = {"via": {}, "aperte": {}, "fatte": {}, "nuova": {}, "mano": {}, "fatti": {}, "linee": {}, "da": [], "rientro": ""}
	return _entra(dati.inizio)


## Prende un'uscita della scena di adesso: k è la chiave che sta in ora.uscite.
func scegli(k: String) -> bool:
	for u: Dictionary in ora.get("uscite", []):
		if u.k == k and _scene.has(u.verso):
			_esci(u)
			return true
	return false


## Com'è andato lo scontro. Falso se la storia non ha un seguito per quell'esito: chi perde, di solito, riprova.
func combattuto(esito: String, giri := 0) -> bool:
	if ora.get("scontro") == null:
		return false
	var entro := int(ora.scontro.get("giri", 0))
	if esito == "vinci" and entro > 0 and giri > 0 and giri <= entro and _prendi_esito("tempo"):
		return true
	return _prendi_esito(esito)


func nome(id: String) -> String:
	return _schede.get(id, {}).get("nome", "")


func ce(id: String) -> bool:
	return not stato.via.has(id)


## Chi ha in mano adesso una missione o un oggetto. Vuoto se non è mai passato di mano.
func in_mano_a(id: String) -> String:
	return stato.mano.get(id, "")


## Da mettere nel salvataggio del gioco: si riparte dall'inizio della scena di adesso.
func salva() -> Dictionary:
	return {"storia": dati.id, "scena": ora.id, "stato": _prima.duplicate(true)}


func riprendi(salvato: Dictionary) -> bool:
	if salvato.get("storia") != dati.get("id") or not _scene.has(salvato.get("scena", "")):
		errore = "Il salvataggio non è di questa storia"
		return false
	stato = salvato.stato.duplicate(true)
	_entra(salvato.scena)
	return true


## Vero se valgono tutte.
func vale(condizioni: Array) -> bool:
	return _vale(stato, condizioni)


# ---------- le regole ----------

func _vale(st: Dictionary, se: Array) -> bool:
	for c: Dictionary in se:
		var id: String = c.id
		var ok := true
		match c.t:
			"ce": ok = not st.via.has(id)
			"via": ok = st.via.has(id)
			"compiuta": ok = st.fatte.has(id)
			"aperta": ok = st.aperte.has(id)
			"cambiata": ok = st.nuova.has(id) or st.mano.has(id)
			"si": ok = int(st.fatti.get(id, 0)) != 0
			"no": ok = int(st.fatti.get(id, 0)) == 0
			"almeno": ok = int(st.fatti.get(id, 0)) >= int(c.get("n", 0))
			"almassimo": ok = int(st.fatti.get(id, 0)) <= int(c.get("n", 0))
		if not ok:
			return false
	return true


## Una cosa viene a mancare, e con lei cade a catena quello che ne dipendeva.
func _leva(id: String, modo: String, ev: Array, da := "") -> void:
	if stato.via.has(id):
		return
	stato.via[id] = modo
	stato.aperte.erase(id)
	ev.append({"t": "via", "id": id, "modo": modo, "da": da})
	for c: Dictionary in dati.schede:
		if stato.via.has(c.id) or stato.fatte.has(c.id):
			continue
		for d: Dictionary in c.dipende:
			if d.id != id:
				continue
			match d.come:
				"fallisce", "svanisce":
					_leva(c.id, d.come, ev, id)
				"cambia":
					stato.nuova[c.id] = id
					ev.append({"t": "cambia", "id": c.id, "testo": d.testo, "da": id})
				"passa":
					if d.a != "" and _schede.has(d.a) and not stato.via.has(d.a):
						stato.mano[c.id] = d.a
						ev.append({"t": "passa", "id": c.id, "a": d.a, "testo": d.testo, "da": id})
			break


func _applica(effetti: Array, ev: Array) -> void:
	for e: Dictionary in effetti:
		var id: String = e.id
		match e.t:
			"via":
				_leva(id, "fallisce" if _schede.get(id, {}).get("tipo") == "missione" else "via", ev)
			"inizia":
				if not stato.via.has(id) and not stato.fatte.has(id):
					stato.aperte[id] = 1
					ev.append({"t": "inizia", "id": id})
			"compi":
				if not stato.via.has(id):
					stato.aperte.erase(id)
					stato.fatte[id] = 1
					ev.append({"t": "compi", "id": id})
			"segna":
				stato.fatti[id] = 1
				ev.append({"t": "segna", "id": id})
			"togli":
				stato.fatti.erase(id)
				ev.append({"t": "togli", "id": id})
			"conta":
				var v := clampi(int(stato.fatti.get(id, 0)) + int(e.get("n", 0)), -99, 99)
				if v != 0:
					stato.fatti[id] = v
				else:
					stato.fatti.erase(id)
				ev.append({"t": "conta", "id": id, "n": int(e.get("n", 0)), "v": v})


func _linea(id: String) -> String:
	var l: String = _scene.get(id, {}).get("linea", "")
	return l if _linee.has(l) else ""


func _entra(id: String) -> Dictionary:
	# se chi doveva esserci non c'è più, la scena può mandare altrove
	var giri: Array[String] = []
	while giri.size() < 30:
		var verso := ""
		for x: String in _scene[id].personaggi:
			var d: Dictionary = _scene[id].senza.get(x, {})
			if stato.via.has(x) and d.get("come") == "salta":
				verso = d.get("verso", "")
				break
		if verso == "" or not _scene.has(verso) or giri.has(verso):
			break
		giri.append(id)
		id = verso
	var s: Dictionary = _scene[id]
	_prima = stato.duplicate(true)
	# si rientra da una storia secondaria: la scena c'è già stata, restano solo le scelte
	var rientro: bool = stato.rientro == id
	stato.rientro = ""
	var voce := {}
	var assenti: Array = []
	var righe: Array = []
	var ev: Array = []
	if not rientro:
		for x: String in s.personaggi:
			if not stato.via.has(x):
				continue
			var d: Dictionary = s.senza.get(x, {})
			if d.get("come") == "ricordo":
				continue
			var a: String = d.get("a", "")
			voce[x] = a if d.get("come") == "altri" and _schede.has(a) and not stato.via.has(a) else ""
			assenti.append(x)
		var fila: Array = []
		for r: Dictionary in s.copione:
			var chi: String = r.chi
			if not _vale(_prima, r.se) or (voce.has(chi) and voce[chi] == ""):
				continue
			chi = voce.get(chi, chi)
			fila.append({"chi": chi, "nome": nome(chi), "testo": r.x, "giro": int(r.get("giro", 0))})
		# prima le righe della scena, poi quelle che si sentono combattendo, in ordine di giro
		var numeri := {}
		for r: Dictionary in fila:
			numeri[r.giro] = true
		var ordine := numeri.keys()
		ordine.sort()
		for g: int in ordine:
			righe.append_array(fila.filter(func(r: Dictionary) -> bool: return r.giro == g))
		_applica(s.effetti, ev)
	ora = {"id": id, "titolo": s.titolo, "luogo": s.luogo, "momento": s.momento, "righe": righe, "assenti": assenti, "eventi": ev, "uscite": _uscite(s), "scontro": s.get("scontro"), "finale": s.finale, "rientro": rientro}
	for e: Dictionary in ev:
		cambiato.emit(e)
	scena_entrata.emit(ora)
	if s.finale:
		finita.emit(ora)
	return ora


func _uscite(s: Dictionary) -> Array:
	if s.finale:
		return []
	if s.torna:
		return [] if stato.da.is_empty() else [{"k": "torna", "testo": "", "verso": stato.da.back(), "esito": ""}]
	if s.scelte.is_empty():
		return [{"k": "poi", "testo": "", "verso": s.poi, "esito": ""}] if s.poi != "" else []
	var out: Array = []
	var presi := {}
	for c: Dictionary in s.scelte:
		var l := _linea(c.verso)
		if not _vale(stato, c.se) or (l != "" and l != _linea(s.id) and stato.linee.has(l)):
			continue
		# di ogni esito di uno scontro vale il primo possibile
		if c.esito != "":
			if presi.has(c.esito):
				continue
			presi[c.esito] = true
		out.append({"k": c.id, "testo": c.x, "verso": c.verso, "esito": c.esito})
	return out


func _prendi_esito(esito: String) -> bool:
	for u: Dictionary in ora.uscite:
		if u.esito == esito and _scene.has(u.verso):
			_esci(u)
			return true
	return false


func _esci(u: Dictionary) -> void:
	var qui: String = ora.id
	var ev: Array = []
	for c: Dictionary in _scene[qui].scelte:
		if c.id == u.k:
			_applica(c.effetti, ev)
	# entrando in una storia secondaria si ricorda da dove si è partiti; finendola si rientra lì
	var mia := _linea(qui)
	var sua := _linea(u.verso)
	if u.k == "torna":
		if mia != "":
			stato.linee[mia] = 1
		stato.rientro = stato.da.pop_back()
	elif sua != "" and sua != mia:
		stato.da.append(qui)
	for e: Dictionary in ev:
		cambiato.emit(e)
	_entra(u.verso)
