// OGGI — la prima schermata: quante volte vi siete visti, i buoni (o la missione, se riaccese), le novità tra voi due.
(function () {
  const $ = App.$;
  const C = () => App.calendario, G = () => App.gioco;
  const fa = t => {
    const a = new Date(); a.setHours(0, 0, 0, 0);
    const g = Math.round((a - new Date(new Date(t).setHours(0, 0, 0, 0))) / 864e5);
    return g <= 0 ? "oggi" : g === 1 ? "ieri" : g < 7 ? g + " giorni fa" : new Date(t).getDate() + " " + C().MESI[new Date(t).getMonth()].slice(0, 3);
  };
  const nome = chi => chi ? App.nome(chi) : null;

  function conto() {
    const d = new Date(), n = C().visti(d.getFullYear(), d.getMonth());
    $("#oggiNumero").textContent = n;
    $("#oggiTesto").textContent = (n === 1 ? "volta insieme a " : "volte insieme a ") + C().MESI[d.getMonth()];
    const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const segnato = !!Dati.giorni()[k], t = $("#oggiVisti");
    t.textContent = segnato ? "❤ Oggi è segnato" : "❤ Oggi ci siamo visti"; t.classList.toggle("fatto", segnato);
  }
  // la scheda in mezzo: un patto che aspetta il tuo sì, i buoni da usare, o l'invito a regalarne uno
  function buoni() {
    const b = $("#oggiMissione"), io = Dati.io(), tutti = Object.values(Dati.mappa("buoni"));
    b.innerHTML = '<svg class="ic"><use href="#i-buoni"/></svg><span><b></b><small></small></span>';
    const scrivi = (t, p) => { b.querySelector("b").textContent = t; b.querySelector("small").textContent = p + " ›"; };
    const proposto = tutti.filter(x => G().tipo(x) === "patto" && x.stato === "proposto" && (!io || io === x.chi2))
      .sort((x, y) => (y.quando || 0) - (x.quando || 0))[0];
    if (proposto) return scrivi(io ? App.nome(proposto.chi1) + " ti propone un patto" : "Un patto aspetta il sì di " + App.nome(proposto.chi2), proposto.titolo1 + " ↔ " + proposto.titolo2);
    const mie = [];
    tutti.filter(x => G().gruppo(x) === "daUsare").sort((x, y) => (y.quando || 0) - (x.quando || 0))
      .forEach(x => G().meta(x).forEach(m => { if (!m.usato && (!io || io === m.chi)) mie.push(m.titolo); }));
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
  // le ultime cose successe, da tutte le sezioni
  function novita() {
    const ev = [];
    for (const x of Dati.desideri.tutti()) ev.push({ t: x.creato, e: "🎁", v: "desideri", s: (nome(Dati.chiDi(x.da)) ? nome(Dati.chiDi(x.da)) + " ha aggiunto un desiderio: " : "Nuovo desiderio: ") + x.nome });
    for (const x of Dati.posti.tutti()) ev.push({ t: x.creato, e: "📍", v: "posti", s: (nome(Dati.chiDi(x.da)) ? nome(Dati.chiDi(x.da)) + " ha aggiunto un posto: " : "Nuovo posto: ") + x.nome });
    for (const b of Object.values(Dati.mappa("buoni"))) {
      if (G().tipo(b) === "patto") {
        const due = b.titolo1 + " ↔ " + b.titolo2;
        if (b.quando) ev.push({ t: b.quando, e: "🤝", v: "buoni", s: App.nome(b.chi1) + " ha proposto un patto: " + due });
        if (b.risposta) ev.push({ t: b.risposta, e: b.stato === "no" ? "✋" : "🤝", v: "buoni", s: App.nome(b.chi2) + (b.stato === "no" ? " ha detto no al patto: " : " ha detto sì al patto: ") + due });
      } else if (b.quando) ev.push({ t: b.quando, e: "🎟️", v: "buoni", s: b.come === "cuori" ? App.nome(b.di) + " ha comprato un buono: " + b.titolo : App.nome(b.da) + " ha regalato a " + App.nome(b.di) + ": " + b.titolo });
      G().meta(b).forEach(m => { if (m.usato) ev.push({ t: m.usato, e: "✨", v: "buoni", s: App.nome(m.chi) + " ha usato il buono: " + m.titolo }); });
    }
    for (const [chi, sc] of Object.entries(Dati.mappa("schede"))) if (sc && sc.quando) ev.push({ t: sc.quando, e: "📋", vai: () => App.scheda.apri(chi), s: App.nome(chi) + " ha aggiornato la sua scheda" });
    if (G().accese) for (const [k, f] of Object.entries(Dati.mappa("fatte"))) { const m = G().perId(k.split(":")[1]); if (m && f.quando) ev.push({ t: f.quando, e: "⭐", v: "buoni", p: "missioni", s: "Missione fatta: " + m.testo }); }
    ev.sort((a, b) => (b.t || 0) - (a.t || 0));
    const firma = JSON.stringify(ev.slice(0, 8).map(x => [x.s, fa(x.t)]));
    const box = $("#listaNovita");
    if (box.dataset.firma === firma) return;   // niente di nuovo: la lista resta com'è
    box.dataset.firma = firma; box.innerHTML = "";
    if (!ev.length) { box.innerHTML = '<li class="vuota">Ancora niente di nuovo: aggiungete un desiderio, un posto o regalate un buono.</li>'; return; }
    ev.slice(0, 8).forEach(x => {
      const li = document.createElement("li"), b = document.createElement("button"); b.type = "button";
      b.innerHTML = "<span></span><span><b></b><small></small></span>";
      b.firstChild.textContent = x.e; b.querySelector("b").textContent = x.s; b.querySelector("small").textContent = fa(x.t);
      b.addEventListener("click", () => { if (x.vai) return x.vai(); App.vai(x.v); if (x.p) App.apriLinguetta($("#sceltaGioco"), x.p); });
      li.appendChild(b); box.appendChild(li);
    });
  }
  function tutto() { conto(); missione(); novita(); }

  $("#oggiVisti").addEventListener("click", () => {
    if ($("#oggiVisti").classList.contains("fatto")) return App.avviso("Oggi è già segnato ❤");
    C().segnaOggi(); App.avviso("Segnato: oggi insieme ❤");
  });
  $("#oggiConto").addEventListener("click", () => { App.vai("insieme"); App.apriLinguetta($("#sceltaInsieme"), "calendario"); });
  $("#oggiMissione").addEventListener("click", () => { App.vai("buoni"); if (G().accese) App.apriLinguetta($("#sceltaGioco"), "missioni"); });
  Dati.ascolta(cosa => {
    if (cosa === "giorni") conto();
    else if (cosa === "fatte" || cosa === "buoni") { missione(); novita(); }
    else if (["desideri", "posti", "schede", "tutto", "nomi", "coppia"].includes(cosa)) { if (cosa === "tutto" || cosa === "coppia" || cosa === "nomi") conto(), missione(); novita(); }
  });
  App.allaVista.push(v => { if (v === "oggi") tutto(); });   // il giorno può essere cambiato
  tutto();
})();
