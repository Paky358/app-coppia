// OGGI — la prima schermata: voi due (foto e da quanto state insieme), «Ciao …», il buono che aspetta una risposta,
// il regalo da fare, quante volte vi siete visti e le cose di recente tra voi.
(function () {
  const $ = App.$;
  const C = () => App.calendario, G = () => App.gioco;
  const altro = chi => chi === "lui" ? "lei" : "lui";
  const fa = t => {
    const a = new Date(); a.setHours(0, 0, 0, 0);
    const g = Math.round((a - new Date(new Date(t).setHours(0, 0, 0, 0))) / 864e5);
    return g <= 0 ? "oggi" : g === 1 ? "ieri" : g < 7 ? g + " giorni fa" : new Date(t).getDate() + " " + C().MESI[new Date(t).getMonth()].slice(0, 3);
  };
  const nome = chi => chi ? App.nome(chi) : null;

  // ---- in alto: le due facce, da quanto state insieme, «Ciao …» ----
  function testa() {
    const f = $("#oggiFacce");
    if (!f.children.length) { f.appendChild(App.faccia("lui")); f.appendChild(App.faccia("lei")); }
    else [...f.children].forEach(x => App.riempiFaccia(x, x.classList.contains("lui") ? "lui" : "lei"));
    const dal = (Dati.mappa("noi").dal || {}).giorno, ins = $("#oggiInsieme");
    if (dal) {
      const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
      const g = Math.round((oggi - new Date(dal + "T00:00:00")) / 864e5);
      ins.textContent = "♥ " + (g <= 0 ? "Insieme da oggi" : "Insieme da " + g.toLocaleString("it-IT") + (g === 1 ? " giorno" : " giorni"));
    } else ins.textContent = "♥ Da quando state insieme? ›";
    const io = Dati.io(), mio = io ? (Dati.nomi()[io] || "").trim() : "";
    $("#oggiCiao").textContent = !io ? "Ciao a voi due." : mio ? "Ciao " + mio + "." : "Ciao!";
    $("#oggiRegala").hidden = !io;
    if (io) { $("#oggiRegalaNome").textContent = App.nome(altro(io)); $("#oggiRegala").style.setProperty("--c", "var(--" + altro(io) + "-scuro)"); $("#oggiRegala").style.setProperty("--cl", "var(--" + altro(io) + "-luce)"); }
    // il profilo da completare: finché non c'è la foto o almeno due cose da sapere
    const sc = io ? Object.assign({}, Dati.mappa("schede")[io]) : {}, voci = Object.keys(sc).filter(k => k !== "quando").length;
    $("#oggiProfilo").hidden = !(io && App.benvenuto && !(Dati.mappa("foto")[io] || {}).src && voci < 2);
  }

  // ---- il biglietto: quello che aspetta il TUO sì, se no il tuo che aspetta quello dell'altro ----
  function biglietto() {
    const io = Dati.io(), T = G(), w = $("#oggiBiglietto"), tutti = Object.entries(Dati.mappa("buoni"));
    const recente = l => l.sort(([, a], [, b]) => (b.quando || 0) - (a.quando || 0))[0];
    const proposto = b => T.tipo(b) === "patto" && b.stato === "proposto";
    let caso = null, voce = null;
    if (io) {
      voce = recente(tutti.filter(([, b]) => (T.chiesto(b) && b.da === io) || (proposto(b) && b.chi2 === io)));
      if (voce) caso = "perMe";
      else if ((voce = recente(tutti.filter(([, b]) => (T.chiesto(b) && b.di === io) || (proposto(b) && b.chi1 === io))))) caso = "mio";
    }
    w.hidden = !voce; $("#oggiMissione").hidden = !!voce;
    $("#oggiVisti").classList.toggle("piano", caso === "perMe");   // il tasto scuro è «Sì, ci sto»: uno solo per schermata
    const sotto = $("#oggiSotto");
    if (!voce) { w.dataset.firma = ""; sotto.textContent = io ? "Ecco cosa c'è di nuovo tra voi." : ""; return; }
    const [id, b] = voce, patto = T.tipo(b) === "patto", lei = App.nome(altro(io));
    sotto.textContent = caso === "perMe" ? lei + " ha una cosa da dirti." : (patto ? "Il tuo patto" : "Il tuo buono") + " aspetta il sì di " + lei + ".";
    const firma = JSON.stringify([id, b, caso, Dati.nomi()]);
    if (w.dataset.firma === firma) return;   // niente di cambiato: il biglietto resta com'è
    const nuovo = w.dataset.id !== id;
    w.dataset.firma = firma; w.dataset.id = id;
    let o;
    if (caso === "perMe") o = patto
      ? { chi: b.chi1, etichetta: lei + " ti propone un patto", titolo: b.titolo1, emoji: b.emoji1, righe: [["In cambio, per te: ", b.titolo2]] }
      : { chi: b.di, etichetta: lei + " aspetta da te", titolo: b.titolo, emoji: b.emoji, righe: [["Per ", lei, " · lo mantieni ", "tu"]] };
    else o = patto
      ? { chi: io, etichetta: "Il tuo patto", titolo: b.titolo1, emoji: b.emoji1, righe: [["In cambio, per ", lei, ": " + b.titolo2]], timbro: "Aspetta il suo sì" }
      : { chi: io, etichetta: "Il tuo buono", titolo: b.titolo, emoji: b.emoji, righe: [["Per ", "te", " · lo mantiene ", lei]], timbro: "Aspetta il suo sì" };
    const carta = App.biglietto(o); if (nuovo) carta.classList.add("arriva");
    $("#oggiCarta").textContent = ""; $("#oggiCarta").appendChild(carta);
    const t = $("#oggiBigTasti"); t.textContent = "";
    const tasto = (testo, a, classe) => { const x = document.createElement("button"); x.type = "button"; x.className = classe; x.textContent = testo; x.dataset.a = a; t.appendChild(x); };
    if (caso === "perMe") { tasto("Sì, ci sto", "si", "principale"); tasto(patto ? "No" : "In cambio…", patto ? "no" : "cambio", "tasto-bianco"); }
    else if (App.benvenuto) tasto("Ricordaglielo", "ricorda", "tasto-bianco");
  }
  $("#oggiBigTasti").addEventListener("click", e => {
    const x = e.target.closest("button"); if (!x) return;
    const id = $("#oggiBiglietto").dataset.id, b = Dati.mappa("buoni")[id]; if (!b) return;
    if (x.dataset.a === "si") G().rispondiSi(id);
    else if (x.dataset.a === "cambio") G().inCambio(id);
    else if (x.dataset.a === "no") { if (confirm("Dire di no a questo patto?")) { Dati.cambiaMappa("buoni", id, Object.assign({}, b, { stato: "no", risposta: true })); App.vibra(); } }
    else if (x.dataset.a === "ricorda") App.benvenuto.ricorda(b);
  });

  function conto() {
    const d = new Date(), n = C().visti(d.getFullYear(), d.getMonth());
    $("#oggiNumero").textContent = n;
    $("#oggiTesto").textContent = (n === 1 ? "volta insieme a " : "volte insieme a ") + C().MESI[d.getMonth()];
    const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const segnato = !!Dati.giorni()[k], t = $("#oggiVisti");
    t.textContent = segnato ? "❤ Oggi è segnato" : "❤ Oggi ci siamo visti"; t.classList.toggle("fatto", segnato);
  }
  // la scheda dei buoni (quando non c'è un biglietto in alto): i buoni da usare, o l'invito a regalarne uno
  function buoni() {
    const b = $("#oggiMissione"), io = Dati.io(), tutti = Object.values(Dati.mappa("buoni")), T = G();
    b.innerHTML = '<svg class="ic"><use href="#i-buoni"/></svg><span><b></b><small></small></span>';
    const scrivi = (t, p) => { b.querySelector("b").textContent = t; b.querySelector("small").textContent = p + " ›"; };
    const proposto = tutti.filter(x => ((T.tipo(x) === "patto" && x.stato === "proposto") || T.chiesto(x)) && !io)
      .sort((x, y) => (y.quando || 0) - (x.quando || 0))[0];
    if (proposto) return scrivi("Un buono aspetta un sì", T.chiesto(proposto) ? proposto.titolo : proposto.titolo1 + " ↔ " + proposto.titolo2);
    const mie = [];
    tutti.filter(x => T.gruppo(x) === "daUsare").sort((x, y) => (y.quando || 0) - (x.quando || 0))
      .forEach(x => T.meta(x).forEach(m => { if (!m.usato && (!io || io === m.chi)) mie.push(m.titolo); }));
    if (mie.length) return scrivi((io ? "Hai " : "") + mie.length + (mie.length === 1 ? " buono da usare" : " buoni da usare"), mie.slice(0, 2).join(", "));
    scrivi("Regalate un buono", "«Vale un massaggio», o un patto: io scelgo il film, tu…");
  }
  function missione() {
    if (!G().accese) return buoni();
    const s = G().settimana(), fatte = Dati.mappa("fatte"), ms = G().missioniDi(s);
    const m = ms.find(x => !fatte[s.k + ":" + x.id]), b = $("#oggiMissione");
    b.innerHTML = "⭐ <span><b></b><small></small></span>";
    if (m) { b.querySelector("b").textContent = m.testo; b.querySelector("small").textContent = "Missione della settimana · +" + m.cuori + " ❤ a tutti e due ›"; }
    else { b.querySelector("b").textContent = "Tutte le missioni della settimana fatte 🎉"; b.querySelector("small").textContent = "Spendete i cuori nei buoni ›"; }
  }
  // ---- tra voi, di recente: le ultime cose successe, da tutte le sezioni (il pallino ha il colore di chi l'ha fatta) ----
  function novita() {
    const ev = [], T = G();
    for (const x of Dati.desideri.tutti()) { const c = Dati.chiDi(x.da); ev.push({ t: x.creato, c: c || x.di, v: "desideri", s: (nome(c) ? nome(c) + " ha aggiunto un desiderio: " : "Nuovo desiderio: ") + x.nome }); }
    for (const x of Dati.posti.tutti()) { const c = Dati.chiDi(x.da); ev.push({ t: x.creato, c, v: "posti", s: (nome(c) ? nome(c) + " ha aggiunto un posto: " : "Nuovo posto: ") + x.nome }); }
    for (const b of Object.values(Dati.mappa("buoni"))) {
      if (T.tipo(b) === "patto") {
        const due = b.titolo1 + " ↔ " + b.titolo2;
        if (b.quando) ev.push({ t: b.quando, c: b.chi1, v: "buoni", s: App.nome(b.chi1) + " ha proposto un patto: " + due });
        if (b.risposta) ev.push({ t: b.risposta, c: b.chi2, v: "buoni", s: App.nome(b.chi2) + (b.stato === "no" ? " ha detto no al patto: " : " ha detto sì al patto: ") + due });
      } else if (b.stato === "chiesto" || b.stato === "si") {
        if (b.quando) ev.push({ t: b.quando, c: b.di, v: "buoni", s: App.nome(b.di) + " ha chiesto un buono: " + b.titolo });
        if (b.risposta) ev.push({ t: b.risposta, c: b.da, v: "buoni", s: App.nome(b.da) + " ha detto sì al buono: " + b.titolo });
      } else if (b.quando) ev.push({ t: b.quando, c: b.come === "cuori" ? b.di : b.da, v: "buoni", s: b.come === "cuori" ? App.nome(b.di) + " ha comprato un buono: " + b.titolo : App.nome(b.da) + " ha regalato a " + App.nome(b.di) + ": " + b.titolo });
      T.meta(b).forEach(m => { if (m.usato) ev.push({ t: m.usato, c: m.chi, v: "buoni", s: App.nome(m.chi) + " ha usato il buono: " + m.titolo }); });
    }
    for (const [chi, sc] of Object.entries(Dati.mappa("schede"))) if (sc && sc.quando) ev.push({ t: sc.quando, c: chi, vai: () => App.scheda.apri(chi), s: App.nome(chi) + " ha aggiornato la sua scheda" });
    if (T.accese) for (const [k, f] of Object.entries(Dati.mappa("fatte"))) { const m = T.perId(k.split(":")[1]); if (m && f.quando) ev.push({ t: f.quando, c: f.chi, v: "buoni", p: "missioni", s: "Missione fatta: " + m.testo }); }
    ev.sort((a, b) => (b.t || 0) - (a.t || 0));
    const firma = JSON.stringify(ev.slice(0, 8).map(x => [x.s, x.c, fa(x.t)]));
    const box = $("#listaNovita");
    if (box.dataset.firma === firma) return;   // niente di nuovo: la lista resta com'è
    box.dataset.firma = firma; box.innerHTML = "";
    if (!ev.length) { box.innerHTML = '<li class="vuota">Ancora niente di nuovo: aggiungete un desiderio, un posto o regalate un buono.</li>'; return; }
    ev.slice(0, 8).forEach(x => {
      const li = document.createElement("li"), b = document.createElement("button"); b.type = "button";
      b.innerHTML = '<span class="pallino"></span><b></b><small></small>';
      if (x.c) b.firstChild.classList.add(x.c);
      b.querySelector("b").textContent = x.s; b.querySelector("small").textContent = fa(x.t);
      b.addEventListener("click", () => { if (x.vai) return x.vai(); App.vai(x.v); if (x.p) App.apriLinguetta($("#sceltaGioco"), x.p); });
      li.appendChild(b); box.appendChild(li);
    });
  }
  function tutto() { testa(); conto(); missione(); biglietto(); novita(); }

  $("#oggiVisti").addEventListener("click", () => {
    if ($("#oggiVisti").classList.contains("fatto")) return App.avviso("Oggi è già segnato ❤");
    C().segnaOggi(); App.avviso("Segnato: oggi insieme ❤");
  });
  $("#oggiTesta").addEventListener("click", () => $("#apriImpostazioni").click());
  $("#oggiRegala").addEventListener("click", () => $("#nuovoBuono").click());
  $("#oggiProfilo").addEventListener("click", () => App.benvenuto && App.benvenuto.profilo());
  $("#oggiConto").addEventListener("click", () => { App.vai("insieme"); App.apriLinguetta($("#sceltaInsieme"), "calendario"); });
  $("#oggiMissione").addEventListener("click", () => { App.vai("buoni"); if (G().accese) App.apriLinguetta($("#sceltaGioco"), "missioni"); });
  Dati.ascolta(cosa => {
    if (cosa === "giorni") conto();
    else if (cosa === "fatte" || cosa === "buoni") { missione(); biglietto(); novita(); }
    else if (cosa === "foto" || cosa === "noi") testa();
    else if (cosa === "schede") { testa(); novita(); }
    else if (["desideri", "posti"].includes(cosa)) novita();
    else if (["tutto", "nomi", "coppia", "colori"].includes(cosa)) tutto();
  });
  App.allaVista.push(v => { if (v === "oggi") tutto(); });   // il giorno può essere cambiato
  tutto();
})();
