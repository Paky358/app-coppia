// BUONI — le promesse tra voi due: regali («vale un massaggio») e patti («io scelgo il film ↔ tu ricevi un massaggio»).
// Un patto vale quando l'altro dice sì; poi ognuno ha la sua metà da usare.
// Un buono «chiesto» (me lo deve: stato "chiesto") vale quando chi deve mantenerlo dice sì; con «In cambio…» diventa un patto.
// Sotto ci sono ancora le missioni coi cuori, SPENTE (decisione del 20 dicembre): per riaccenderle basta mettere true qui.
(function () {
  const MISSIONI_ACCESE = false;
  const $ = App.$;

  // ---- le idee pronte: dette da chi ha il buono. Regola: un buono è una cosa che l'altro FA per te o con te, mai un permesso.
  // per: "lei" = più da ragazze, "lui" = più da ragazzi, "tutti"; "" = solo nel foglio «Nuovo buono» (non nel benvenuto).
  // frase: come si dice nel messaggio «Guarda che mi devi già …»
  const IDEE = [
    ["💆", "Un massaggio", "Senza guardare l'orologio", "un massaggio", "lei", 30],
    ["🍝", "Una cena fuori", "Il posto lo scelgo io", "una cena fuori, e il posto lo scelgo io", "lei", 50],
    ["🎬", "Il film lo scelgo io", "E non si discute", "un film scelto da me", "tutti", 10],
    ["🥐", "Colazione a letto", "Con tutto quello che mi piace", "una colazione a letto", "lei", 40],
    ["⚽", "La partita la guardi con me", "Dal fischio d'inizio alla fine", "una partita guardata insieme", "lui", 20],
    ["🗺️", "Il weekend lo decido io", "Dove e cosa, scelgo io", "un weekend deciso da me", "lui", 60],
    ["🍳", "Mi cucini il mio piatto preferito", "Con le tue mani", "il mio piatto preferito, cucinato da te", "lui", 50],
    ["🎮", "Una serata alla Play insieme", "Senza sbuffare", "una serata alla Play insieme", "lui", 20],
    ["🥰", "I grattini", "Finché non dico basta", "i grattini", "lui", 15],
    ["🍽️", "I piatti li lavi tu", "", "", "", 20], ["🎵", "La musica in macchina la scelgo io", "", "", "", 10],
    ["🤗", "Coccole senza limiti", "", "", "", 15], ["🚗", "Mi accompagni dove voglio", "", "", "", 30],
    ["📵", "Serata senza telefoni", "", "", "", 20], ["🎟️", "Un'uscita a sorpresa", "", "", "", 60],
  ].map(([emoji, titolo, sotto, frase, per, costo]) => ({ emoji, titolo, sotto, frase, per, costo }));
  // le idee del benvenuto: «lei» = per chi arriva dalla pubblicità alle ragazze (?per=lei), «lui» per i ragazzi, se no mischiate
  function ideeBenvenuto(lista) {
    const di = p => IDEE.filter(x => x.per === p || x.per === "tutti");
    if (lista === "lei" || lista === "lui") { const l = di(lista); if (l[0].per === "tutti") l.splice(1, 0, l.shift()); return l; }   // in cima sempre un'idea «sua»
    const a = di("lei"), b = di("lui").filter(x => x.per !== "tutti"), o = [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) o.push(a[i]); if (b[i]) o.push(b[i]); }
    return o;
  }

  // ---- le missioni (spente): ogni settimana tre, uguali sui due telefoni ----
  const MISSIONI = [
    ["m01", "🍝", "Cucinate insieme una ricetta che non avete mai provato", 25],
    ["m02", "🌅", "Guardate insieme un tramonto, coi telefoni in tasca", 15],
    ["m03", "📍", "Andate in un posto della vostra lista «da provare»", 30],
    ["m04", "💌", "Scrivetevi un bigliettino a mano e scambiatevelo", 20],
    ["m05", "🎬", "Serata film: sceglie chi ha meno cuori", 15],
    ["m06", "📵", "Un'ora insieme senza telefono", 20],
    ["m07", "🚶", "Una passeggiata in una zona dove non siete mai stati", 20],
    ["m08", "📸", "Una foto insieme nel posto della vostra prima foto", 25],
    ["m09", "🎲", "Una partita a un gioco da tavolo o a carte", 15],
    ["m10", "🍦", "Assaggiate un gusto di gelato che non avete mai provato", 10],
    ["m11", "🎶", "Fatevi ascoltare a vicenda la canzone del momento", 10],
    ["m12", "🧺", "Un picnic, anche sul divano", 20],
    ["m13", "🌟", "Ditevi tre cose che vi piacciono dell'altro", 15],
    ["m14", "🧁", "Preparate un dolce insieme", 25],
    ["m15", "🗺️", "Organizzate la prossima gita, con la data", 20],
    ["m16", "🛒", "Cena con la spesa da 10 € in tutto", 25],
    ["m17", "💃", "Ballate una canzone insieme, anche in cucina", 10],
    ["m18", "🎁", "Un piccolo regalo a sorpresa sotto i 5 €", 25],
    ["m19", "☕", "Colazione fuori, in un bar dove non siete mai stati", 20],
    ["m20", "📖", "Leggete ad alta voce qualcosa che piace all'altro", 15],
    ["m21", "🧩", "Imparate insieme una cosa nuova", 20],
    ["m22", "🌙", "Guardate le stelle o la luna insieme", 10],
    ["m23", "🏠", "Riordinate insieme un angolo di casa, con la musica", 15],
    ["m24", "🤳", "Rifate una vostra vecchia foto, stessa posa", 20],
  ].map(([id, emoji, testo, cuori]) => ({ id, emoji, testo, cuori }));

  // settimana: lunedì-domenica; chiave tipo "2026-W51"
  function settimana(d) {
    d = new Date(d || Date.now()); d.setHours(0, 0, 0, 0);
    const lun = new Date(d); lun.setDate(d.getDate() - (d.getDay() + 6) % 7);
    const g = new Date(lun); g.setDate(lun.getDate() + 3);   // il giovedì decide l'anno
    const primo = new Date(g.getFullYear(), 0, 4);
    const n = 1 + Math.round(((g - primo) / 864e5 - 3 + (primo.getDay() + 6) % 7) / 7);
    const dom = new Date(lun); dom.setDate(lun.getDate() + 6);
    return { k: g.getFullYear() + "-W" + String(n).padStart(2, "0"), n: g.getFullYear() * 53 + n, dom };
  }
  function missioniDi(s) {
    let x = Math.imul(s.n, 2654435761) >>> 0;
    const caso = () => (x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296;
    const l = MISSIONI.slice();
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return l.slice(0, 3);
  }
  const perId = id => MISSIONI.find(m => m.id === id);
  function cuori() {
    let fatti = 0;
    for (const k of Object.keys(Dati.mappa("fatte"))) { const m = perId(k.split(":")[1]); if (m) fatti += m.cuori; }
    const spesi = { lui: 0, lei: 0 };
    for (const b of Object.values(Dati.mappa("buoni"))) if (b.come === "cuori" && spesi[b.di] != null) spesi[b.di] += b.costo || 0;
    return { lui: fatti - spesi.lui, lei: fatti - spesi.lei, fatti };
  }

  const altro = chi => chi === "lui" ? "lei" : "lui";
  const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
  const quandoBreve = t => { const d = new Date(t); return d.getDate() + " " + MESI[d.getMonth()]; };
  const te = chi => Dati.io() === chi ? "te" : App.nome(chi);   // «per te», «usato da te»

  // ---- com'è fatto un buono ----
  const tipo = b => b.tipo || (b.chi1 ? "patto" : "regalo");
  // le metà: un regalo ne ha una, un patto due (una a testa). chi = chi lo usa, mantiene = chi deve farlo
  function meta(b) {
    if (tipo(b) === "patto") return [
      { n: "1", chi: b.chi1, mantiene: b.chi2, titolo: b.titolo1, emoji: b.emoji1, usato: b.usato1 },
      { n: "2", chi: b.chi2, mantiene: b.chi1, titolo: b.titolo2, emoji: b.emoji2, usato: b.usato2 }];
    return [{ n: "", chi: b.di, mantiene: b.da, titolo: b.titolo, emoji: b.emoji, usato: b.usato, cuori: b.come === "cuori" ? b.costo : 0 }];
  }
  const chiesto = b => tipo(b) === "regalo" && b.stato === "chiesto";
  function gruppo(b) {
    if ((tipo(b) === "patto" && b.stato === "proposto") || chiesto(b)) return "decidere";
    if (tipo(b) === "patto" && b.stato === "no") return "usati";
    return meta(b).some(m => !m.usato) ? "daUsare" : "usati";
  }
  const ultimaOra = b => Math.max(b.quando || 0, b.risposta || 0, ...meta(b).map(m => m.usato || 0));

  // ---- le liste: da decidere, da usare, già usati ----
  const LISTE = { decidere: $("#buoniDecidere"), daUsare: $("#buoniDaUsare"), usati: $("#buoniUsati") };
  const righe = new Map();
  function disegnaBuoni() {
    const buoni = Dati.mappa("buoni"), io = Dati.io(), nomi = JSON.stringify(Dati.nomi());
    for (const [id, li] of righe) if (!buoni[id]) { li.remove(); righe.delete(id); }
    const ordine = Object.entries(buoni).sort(([, a], [, b]) => ultimaOra(b) - ultimaOra(a));
    const quanti = { decidere: 0, daUsare: 0, usati: 0 };
    ordine.forEach(([id, b]) => {
      let li = righe.get(id);
      if (!li) { li = document.createElement("li"); li.dataset.id = id; righe.set(id, li); }
      const firma = JSON.stringify([b, io, nomi]);
      if (li.dataset.firma !== firma) { li.dataset.firma = firma; riempi(li, b, io); }   // si ridisegna solo il buono cambiato
      const g = gruppo(b); quanti[g]++;
      LISTE[g].appendChild(li);   // in ordine: prima i più recenti
    });
    $("#gDecidere").hidden = !quanti.decidere; $("#gDaUsare").hidden = !quanti.daUsare; $("#gUsati").hidden = !quanti.usati;
    $("#vuotoBuoni").hidden = ordine.length > 0;
  }
  function tasto(testo, azione, n, classe) {
    const t = document.createElement("button"); t.type = "button"; t.textContent = testo; t.dataset.azione = azione;
    if (n != null) t.dataset.n = n; if (classe) t.className = classe; return t;
  }
  function riempi(li, b, io) {
    const patto = tipo(b) === "patto";
    li.className = "buono" + (patto ? " patto" : "") + (patto && b.stato === "no" ? " no" : "");
    li.textContent = "";
    if (chiesto(b)) {
      const p = document.createElement("p"); p.className = "patto-testa";
      p.textContent = io === b.da ? App.nome(b.di) + " aspetta da te questo buono" : "Aspetta il sì di " + App.nome(b.da);
      li.appendChild(p);
    }
    if (patto) {
      const p = document.createElement("p"); p.className = "patto-testa";
      p.textContent = b.stato === "proposto" ? (io === b.chi2 ? App.nome(b.chi1) + " ti propone un patto" : "Patto proposto da " + te(b.chi1) + ": aspetta il sì di " + App.nome(b.chi2))
        : b.stato === "no" ? "Patto non accettato: " + (io === b.chi2 ? "hai" : App.nome(b.chi2) + " ha") + " detto no"
        : "Patto tra " + App.nome(b.chi1) + " e " + App.nome(b.chi2) + (b.risposta ? ", d'accordo dal " + quandoBreve(b.risposta) : "");
      li.appendChild(p);
    }
    meta(b).forEach((m, i) => {
      if (i) { const s = document.createElement("div"); s.className = "patto-in-cambio"; s.innerHTML = '<svg class="ic"><use href="#i-patto"/></svg>in cambio'; li.appendChild(s); }
      const d = document.createElement("div"); d.className = "meta " + m.chi + (m.usato ? " usato" : "");
      d.innerHTML = '<span class="b-emoji"></span><span class="b-testo"><b></b><small></small></span>';
      d.querySelector(".b-emoji").textContent = m.emoji || "🎟️";
      d.querySelector("b").textContent = m.titolo;
      const tuo = te(m.chi);
      d.querySelector("small").textContent = m.usato ? "Usato da " + tuo + " il " + quandoBreve(m.usato)
        : "Per " + tuo + " · " + (io === m.mantiene ? "lo mantieni tu" : "lo mantiene " + App.nome(m.mantiene)) + (m.cuori ? " · comprato con " + m.cuori + " ❤" : "");
      // «Usa» solo per chi ha il buono, e in un patto solo dopo il sì
      if (!m.usato && (patto ? b.stato === "si" : !chiesto(b)) && (!io || io === m.chi)) d.appendChild(tasto("Usa", "usa", m.n));
      li.appendChild(d);
    });
    if (patto && b.stato === "proposto") {
      const t = document.createElement("div"); t.className = "patto-tasti";
      if (!io || io === b.chi2) { t.appendChild(tasto("Sì, ci sto", "si", null, "si-tasto")); t.appendChild(tasto("No", "no")); }
      else t.appendChild(tasto("Ritira la proposta", "togli"));
      li.appendChild(t);
    }
    if (chiesto(b)) {
      const t = document.createElement("div"); t.className = "patto-tasti";
      if (!io || io === b.da) { t.appendChild(tasto("Sì, ci sto", "si", null, "si-tasto")); t.appendChild(tasto("In cambio…", "cambio")); }
      else t.appendChild(tasto("Ritira", "togli"));
      li.appendChild(t);
    }
    if (patto && b.stato === "no") { const t = document.createElement("div"); t.className = "patto-tasti"; t.appendChild(tasto("Togli", "togli")); li.appendChild(t); }
  }
  $("#p-buoni").addEventListener("click", e => {
    const t = e.target.closest("button[data-azione]"); if (!t) return;
    const id = t.closest("li").dataset.id, b = Dati.mappa("buoni")[id]; if (!b) return;
    const a = t.dataset.azione;
    if (a === "usa") {
      const m = meta(b).find(x => x.n === t.dataset.n);
      if (!confirm("Usare adesso il buono «" + m.titolo + "»?")) return;
      Dati.cambiaMappa("buoni", id, Object.assign({}, b, { ["usato" + m.n]: true }));
      App.vibra(30); App.avviso("Buono usato! Ora tocca a " + App.nome(m.mantiene) + " 😉");
    } else if (a === "si") rispondiSi(id);
    else if (a === "cambio") inCambio(id);
    else if (a === "no") {
      if (!confirm("Dire di no a questo patto?")) return;
      Dati.cambiaMappa("buoni", id, Object.assign({}, b, { stato: "no", risposta: true })); App.vibra();
    } else if (a === "togli") {
      if (!confirm(b.stato === "proposto" || chiesto(b) ? "Ritirare la proposta?" : "Togliere questo patto?")) return;
      Dati.cambiaMappa("buoni", id, null); App.vibra();
    }
  });

  function rispondiSi(id) {
    const b = Dati.mappa("buoni")[id]; if (!b) return;
    Dati.cambiaMappa("buoni", id, Object.assign({}, b, { stato: "si", risposta: true }));
    App.vibra(30); App.avviso(chiesto(b) ? "Fatto 🤝 ora " + App.nome(b.di) + " può usarlo quando vuole" : "Patto fatto 🤝 ora ognuno ha la sua metà");
  }
  // «In cambio…»: il buono chiesto diventa un patto. L'altro ha il suo buono, tu scegli cosa ottieni; ora è l'altro a dire sì.
  let cambioDi = null;
  function inCambio(id) {
    const b = Dati.mappa("buoni")[id]; if (!b) return;
    $("#nuovoBuono").click();
    App.pillolaSu($("#fBuoCome"), "come", "patto");
    cambioDi = { id, b }; campi[1].value = b.titolo; idea = [null, null];
    aggiornaModulo(); setTimeout(() => campi[0].focus(), 350);
  }

  // ---- nuovo buono: un regalo, o un patto (due metà) ----
  const cat = $("#fBuoCatalogo"), campi = [$("#fBuoTesto"), $("#fBuoTesto2")];
  IDEE.forEach((x, i) => {
    const t = document.createElement("button"); t.type = "button"; t.dataset.i = i;
    t.innerHTML = "<span></span><b></b><small></small>";
    t.firstChild.textContent = x.emoji; t.querySelector("b").textContent = x.titolo; t.querySelector("small").textContent = x.costo.toLocaleString("it-IT") + " ❤";
    cat.appendChild(t);
  });
  let idea = [null, null], dove = null;   // l'idea scelta in ogni campo; il campo toccato per ultimo
  const modo = () => App.pillolaScelta($("#fBuoCome"), "come");
  const scelto = () => App.pillolaScelta($("#fBuoChi"), "chi");
  const nome = chi => Dati.io() === chi ? "te" : App.nome(chi);
  function costoOra() { return idea[0] != null ? IDEE[idea[0]].costo : Math.max(5, Math.round(+$("#fBuoCosto").value || 0)); }
  function aggiornaModulo() {
    const m = modo(), patto = m === "patto", io = Dati.io(), c = scelto();
    const uno = patto ? (io || c) : c, due = altro(uno);
    $("#fBuoChiCampo").hidden = patto && !!io;   // nel patto chi propone sei tu
    $("#fBuoChiTesto").textContent = patto ? "Chi lo propone" : "Per chi è";
    $("#fBuoScambio").hidden = $("#fBuoCampo2").hidden = !patto;
    $("#fBuoEt1").textContent = patto ? "Cosa " + (io === uno ? "ottieni tu" : "ottiene " + App.nome(uno)) : "Il buono per " + nome(c);
    $("#fBuoEt2").textContent = "Cosa ottiene " + App.nome(due) + " in cambio";
    campi[0].placeholder = patto ? "Es. scelgo io il film" : "Es. un massaggio";
    campi[1].placeholder = "Es. un massaggio";
    $("#fBuoSpiega").textContent = patto ? "Uno scambio: una cosa a " + nome(uno) + " e una a " + nome(due) + ". Vale quando " + App.nome(due) + " dice sì."
      : m === "cuori" ? App.nome(c) + " lo compra coi suoi cuori (" + cuori()[c] + " ❤), " + App.nome(due) + " lo mantiene."
      : "Un buono per " + nome(c) + ": lo usa quando vuole, " + (io === due ? "e tu lo mantieni." : App.nome(due) + " lo mantiene.");
    cat.classList.toggle("con-cuori", m === "cuori");
    $("#fBuoCosto").hidden = m !== "cuori";
    cat.querySelectorAll("button").forEach(x => x.classList.toggle("si", idea.includes(+x.dataset.i) && (patto || idea[0] === +x.dataset.i)));
    $("#fBuoCome").hidden = !!cambioDi;   // «in cambio»: è per forza un patto
    campi[1].readOnly = !!cambioDi;
    if (cambioDi) $("#fBuoSpiega").textContent = App.nome(cambioDi.b.di) + " ti chiede «" + cambioDi.b.titolo + "»: scegli cosa vuoi tu in cambio. Vale quando dice sì.";
    const v = $("#fBuoVai"), manca = m === "cuori" ? costoOra() - cuori()[c] : 0;
    v.disabled = manca > 0;
    v.textContent = patto ? "Proponi il patto a " + App.nome(due) : manca > 0 ? "Servono altri " + manca + " ❤"
      : m === "cuori" ? "Compra il buono per " + costoOra() + " ❤" : "Regala il buono a " + nome(c);
  }
  App.pillole($("#fBuoChi"), aggiornaModulo);
  App.pillole($("#fBuoCome"), aggiornaModulo);
  campi.forEach((x, i) => {
    x.addEventListener("focus", () => { dove = i; });
    x.addEventListener("input", () => { if (idea[i] != null && x.value !== IDEE[idea[i]].titolo) idea[i] = null; aggiornaModulo(); });
  });
  cat.addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    // nel patto l'idea va nel campo toccato per ultimo, se no nel primo vuoto
    const i = modo() !== "patto" ? 0 : dove != null ? dove : campi[0].value.trim() ? 1 : 0;
    idea[i] = +t.dataset.i; campi[i].value = IDEE[idea[i]].titolo; dove = null;
    App.vibra(); aggiornaModulo();
  });
  $("#fBuoCosto").addEventListener("input", aggiornaModulo);
  $("#nuovoBuono").addEventListener("click", () => {
    idea = [null, null]; dove = null; cambioDi = null; campi.forEach(x => { x.value = ""; }); $("#fBuoCosto").value = 20;
    const io = Dati.io();
    App.pillolaSu($("#fBuoChi"), "chi", io ? altro(io) : "lei");   // di solito si regala all'altro
    App.pillolaSu($("#fBuoCome"), "come", "regalo");
    aggiornaModulo(); App.apri("#fBuono");
  });
  $("#fBuono").addEventListener("submit", e => {
    e.preventDefault();
    const m = modo(), patto = m === "patto", io = Dati.io(), c = scelto();
    const t = campi.map(x => { const v = x.value.trim(); return v && v[0].toUpperCase() + v.slice(1); });
    const em = i => idea[i] != null ? IDEE[idea[i]].emoji : (i === 1 && cambioDi ? cambioDi.b.emoji || "🎟️" : "🎟️");
    if (!t[0] || (patto && !t[1])) { App.avviso(patto ? "Scrivi le due metà del patto, o scegli tra le idee" : "Scrivi il buono, o scegli un'idea"); return; }
    const id = cambioDi ? cambioDi.id : Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    if (cambioDi && !Dati.mappa("buoni")[id]) { cambioDi = null; App.chiudi(); App.avviso("Questo buono non c'è più"); return; }
    if (patto) {
      const uno = io || c, due = altro(uno);
      Dati.cambiaMappa("buoni", id, { tipo: "patto", chi1: uno, titolo1: t[0], emoji1: em(0), usato1: false, chi2: due, titolo2: t[1], emoji2: em(1), usato2: false, stato: "proposto", quando: true });
      cambioDi = null;
      App.chiudi(); App.vibra(30); App.avviso("Patto proposto: aspetta il sì di " + App.nome(due));
      return;
    }
    if (m === "cuori" && cuori()[c] < costoOra()) return;
    Dati.cambiaMappa("buoni", id, Object.assign({ tipo: "regalo", titolo: t[0], emoji: em(0), di: c, da: altro(c), usato: false, quando: true },
      m === "cuori" ? { come: "cuori", costo: costoOra() } : {}));
    App.chiudi(); App.vibra(30);
    App.avviso(m === "cuori" ? "Buono comprato 🎟️ ora " + App.nome(altro(c)) + " deve mantenerlo" : "Buono regalato a " + App.nome(c) + " 🎁");
  });

  // ---- missioni e cuori: si vedono solo se riaccese ----
  const listaM = $("#listaMissioni");
  function disegnaCuori() {
    const c = cuori(), io = Dati.io(), box = $("#cuoriConto");
    const una = chi => '<span class="' + chi + '"><b></b> <i></i></span>';
    if (!box.firstChild) box.innerHTML = una("lui") + una("lei");
    for (const chi of ["lui", "lei"]) {
      const s = box.querySelector("." + chi); s.classList.toggle("mio", io === chi);
      s.querySelector("b").textContent = "❤ " + c[chi].toLocaleString("it-IT"); s.querySelector("i").textContent = App.nome(chi) + (io === chi ? " (tu)" : "");
    }
  }
  function disegnaMissioni() {
    const s = settimana(), fatte = Dati.mappa("fatte"), ms = missioniDi(s);
    $("#missScade").textContent = "fino a domenica " + s.dom.getDate();
    if (listaM.children.length !== 3 || listaM.dataset.s !== s.k) {
      listaM.dataset.s = s.k; listaM.innerHTML = "";
      ms.forEach(m => {
        const li = document.createElement("li"); li.dataset.k = s.k + ":" + m.id;
        li.innerHTML = '<span class="m-emoji"></span><span class="m-testo"><b></b><small></small></span><button type="button"></button>';
        li.querySelector(".m-emoji").textContent = m.emoji; li.querySelector("b").textContent = m.testo;
        listaM.appendChild(li);
      });
    }
    let n = 0;
    ms.forEach((m, i) => {
      const li = listaM.children[i], f = fatte[li.dataset.k];
      li.classList.toggle("fatta", !!f); if (f) n++;
      li.querySelector("small").textContent = (f ? "✔ Fatta" + (f.chi ? " · segnata da " + App.nome(f.chi) : "") + (f.quando ? " · " + quandoBreve(f.quando) : "") + " · " : "") + "+" + m.cuori + " ❤ a tutti e due";
      li.querySelector("button").textContent = f ? "↩" : "Fatta ✔";
      li.querySelector("button").setAttribute("aria-label", f ? "Annulla: non fatta" : "Segna fatta");
    });
    const tot = Object.keys(fatte).length;
    $("#missNota").textContent = n === 3 ? "Tutte e tre fatte questa settimana 🎉 Lunedì arrivano le nuove." : tot ? "Missioni fatte finora: " + tot + ". Ogni lunedì arrivano tre missioni nuove." : "Ogni lunedì arrivano tre missioni nuove. Quando ne fate una, toccate «Fatta».";
  }
  if (MISSIONI_ACCESE) {
    $("#sceltaGioco").hidden = false; $("#cuoriConto").hidden = false; $("#fBuoCuori").hidden = false;
    App.linguette($("#sceltaGioco"));
    listaM.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      const li = b.closest("li"), k = li.dataset.k, m = perId(k.split(":")[1]);
      if (Dati.mappa("fatte")[k]) {
        if (!confirm("Segnarla di nuovo «da fare»? Tornano indietro " + m.cuori + " ❤ a testa.")) return;
        Dati.cambiaMappa("fatte", k, null); App.vibra(); return;
      }
      Dati.cambiaMappa("fatte", k, { chi: Dati.io() || null, quando: true });
      li.classList.remove("batte"); void li.offsetWidth; li.classList.add("batte");
      App.vibra(30); App.avviso("Missione fatta! +" + m.cuori + " ❤ a tutti e due");
    });
    App.allaVista.push(v => { if (v === "buoni") disegnaMissioni(); });   // magari è cominciata una settimana nuova
  }

  function tutto() { disegnaBuoni(); if (MISSIONI_ACCESE) { disegnaCuori(); disegnaMissioni(); } }
  Dati.ascolta(cosa => {
    if (cosa === "buoni") { disegnaBuoni(); if (MISSIONI_ACCESE) disegnaCuori(); }
    else if (cosa === "fatte" && MISSIONI_ACCESE) { disegnaMissioni(); disegnaCuori(); }
    else if (cosa === "tutto" || cosa === "nomi" || cosa === "coppia") tutto();
  });
  App.gioco = { accese: MISSIONI_ACCESE, settimana, missioniDi, cuori, perId, tipo, meta, gruppo, chiesto, IDEE, ideeBenvenuto, rispondiSi, inCambio };
  tutto();
})();
