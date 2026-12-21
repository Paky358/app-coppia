// APP — tasti in basso, fogli che salgono, avvisi, nomi e colori.
(function () {
  const $ = s => document.querySelector(s);
  // #finti riempie liste di esempio, ma solo se sul telefono non c'è ancora niente (così riaprire il link non cancella quello che si è aggiunto)
  if (location.hash === "#finti") {
    if (Dati.finti) Dati.finti(true);   // solo senza collegamento: con Firebase i dati sono quelli veri
    history.replaceState(null, "", location.pathname + location.search);
  }

  const App = window.App = {
    $,
    vibra(ms) { if (navigator.vibrate) navigator.vibrate(ms || 12); },
    avviso(testo) {
      const a = $("#avviso"); a.textContent = testo; a.classList.add("su");
      clearTimeout(App._t); App._t = setTimeout(() => a.classList.remove("su"), 2200);
    },
    // fogli che salgono dal basso: uno alla volta
    apri(id) {
      document.querySelectorAll(".foglio.su, .lato.su").forEach(f => f.classList.remove("su"));
      $(id).classList.add("su"); $("#velo").classList.add("su");
    },
    chiudi() { document.querySelectorAll(".foglio.su, .lato.su").forEach(f => f.classList.remove("su")); $("#velo").classList.remove("su"); },
    vista: "oggi",
    allaVista: [],   // funzioni chiamate quando si cambia schermata
  };

  $("#velo").addEventListener("click", App.chiudi);
  // passare a una schermata da codice (per esempio dopo «Condividi»)
  App.vai = v => { const b = $('#menu [data-vista="' + v + '"]'); if (b && App.vista !== v) b.click(); };
  document.querySelectorAll(".foglio .chiudi").forEach(b => b.addEventListener("click", App.chiudi));
  Dati.ascolta((cosa, testo) => { if (cosa === "errore") App.avviso(testo); });

  // ---- cinque tasti in basso ----
  const TITOLI = { oggi: "Oggi", desideri: "Desideri", posti: "Posti", insieme: "Insieme", buoni: "Buoni" };
  $("#menu").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.dataset.vista === App.vista) return;
    App.vista = b.dataset.vista; $("#app").dataset.vista = App.vista;
    document.querySelectorAll("#menu button").forEach(x => x.classList.toggle("qui", x === b));
    document.querySelectorAll(".vista").forEach(v => v.classList.toggle("attiva", v.id === "v-" + App.vista));
    $("#titolo").textContent = TITOLI[App.vista];
    App.allaVista.forEach(f => f(App.vista));
  });

  // ---- la riga che spiega una sezione la prima volta: «Ho capito» la nasconde (su questo telefono) ----
  const CAPITO = "coppia.capito";
  let capiti = []; try { capiti = JSON.parse(localStorage.getItem(CAPITO) || "[]"); } catch (e) {}
  document.querySelectorAll(".capito").forEach(c => {
    c.hidden = capiti.includes(c.dataset.capito);
    c.querySelector("button").addEventListener("click", () => {
      c.hidden = true; capiti.push(c.dataset.capito);
      try { localStorage.setItem(CAPITO, JSON.stringify(capiti)); } catch (e) {}
      App.allaVista.forEach(f => f(App.vista));   // chi ha misure (la mappa) si sistema
    });
  });

  // ---- linguette dentro una sezione (Calendario · Ricordi · Diario): si mostra un pannello solo ----
  App.linguette = function (box, cb) {
    App.pillole(box, b => {
      box.parentNode.querySelectorAll(":scope > .pannello").forEach(p => { p.hidden = p.id !== "p-" + b.dataset.p; });
      cb && cb(b.dataset.p);
    });
  };
  App.apriLinguetta = (box, p) => { const b = box.querySelector('[data-p="' + p + '"]'); if (b && !b.classList.contains("si")) b.click(); };

  // ---- scelte a pillole: si accende solo il tasto toccato ----
  App.pillole = function (box, cb) {
    box.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      box.querySelectorAll("button").forEach(x => x.classList.toggle("si", x === b));
      cb && cb(b);
    });
  };
  App.pillolaSu = function (box, attr, valore) { box.querySelectorAll("button").forEach(x => x.classList.toggle("si", x.dataset[attr] === valore)); };
  App.pillolaScelta = (box, attr) => (box.querySelector("button.si") || {}).dataset?.[attr];

  // ---- nomi e stile ----
  function mostraNomi() {
    const n = { lui: App.nome("lui"), lei: App.nome("lei") };
    $("#nomeLui").textContent = n.lui; $("#nomeLei").textContent = n.lei;
    document.querySelectorAll('[data-chi="lui"]').forEach(b => { if (b.tagName === "BUTTON") b.textContent = n.lui; });
    document.querySelectorAll('[data-chi="lei"]').forEach(b => { if (b.tagName === "BUTTON") b.textContent = n.lei; });
    document.querySelectorAll(".nLui").forEach(b => b.textContent = n.lui);
    document.querySelectorAll(".nLei").forEach(b => b.textContent = n.lei);
  }
  // i due colori della coppia: le luci dello sfondo e le cose di lui e di lei (i colori veri stanno in css/app.css)
  const COLORI = ["giallo", "arancio", "rosso", "rosa", "viola", "blu", "azzurro", "turchese", "verde", "caramello"];
  function mostraColori() {
    const c = Dati.colori(), s = document.documentElement.style, io = Dati.io() || "lui";
    for (const chi of ["lui", "lei"]) {
      const x = COLORI.includes(c[chi]) ? c[chi] : (chi === "lui" ? "blu" : "giallo");
      s.setProperty("--" + chi + "-luce", "var(--" + x + "-luce)"); s.setProperty("--" + chi + "-scuro", "var(--" + x + "-scuro)");
      App.pillolaSu($(chi === "lui" ? "#iColoreLui" : "#iColoreLei"), "colore", x);
    }
    s.setProperty("--mio", "var(--" + io + "-scuro)"); s.setProperty("--mio-luce", "var(--" + io + "-luce)");
  }
  [["#iColoreLui", "lui"], ["#iColoreLei", "lei"]].forEach(([sel, chi]) => {
    const box = $(sel);
    COLORI.forEach(x => {
      const b = document.createElement("button"); b.type = "button"; b.dataset.colore = x;
      b.style.setProperty("--c", "var(--" + x + "-luce)"); b.style.setProperty("--c2", "var(--" + x + "-scuro)");
      b.setAttribute("aria-label", x); box.appendChild(b);
    });
    box.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b || b.classList.contains("si")) return;
      Dati.cambiaColore(chi, b.dataset.colore); mostraColori(); App.vibra();
    });
  });
  // il nome; se non è ancora scritto (chi ha creato la coppia può farlo dopo): «Tu» per sé, «La tua metà» per l'altro
  App.nome = chi => (Dati.nomi()[chi] || "").trim() || (Dati.io() ? (Dati.io() === chi ? "Tu" : "La tua metà") : chi === "lui" ? "Lui" : "Lei");
  mostraNomi(); mostraColori();

  // ---- la faccia di ognuno: la foto del profilo, o l'iniziale nel suo colore ----
  App.riempiFaccia = (f, chi) => {
    const src = (Dati.mappa("foto")[chi] || {}).src, prima = f.dataset.src || "";
    if (src && src === prima && f.firstChild && f.firstChild.tagName === "IMG") return;   // niente lampeggio
    f.dataset.src = src || ""; f.textContent = "";
    if (src) { const i = new Image(); i.alt = ""; i.src = src; f.appendChild(i); }
    else f.textContent = ((Dati.nomi()[chi] || "").trim()[0] || "♥").toUpperCase();
  };
  App.faccia = chi => { const f = document.createElement("span"); f.className = "faccia " + chi; App.riempiFaccia(f, chi); return f; };

  // ---- il biglietto di un buono, col suo strappo: o = { chi (chi lo usa), etichetta, titolo, emoji, righe, timbro }
  App.biglietto = function (o) {
    const w = document.createElement("div"); w.className = "biglietto " + (o.chi || "");
    w.innerHTML = '<div class="bg-carta"><div class="bg-sx"><div class="bg-k"></div><div class="bg-t"></div><div class="bg-r"></div></div><div class="bg-dx"><span class="bg-e"></span><b>Vale 1</b></div></div>';
    w.querySelector(".bg-k").textContent = o.etichetta || "Buono";
    w.querySelector(".bg-t").textContent = o.titolo || "";
    w.querySelector(".bg-e").textContent = o.emoji || "🎟️";
    const r = w.querySelector(".bg-r");
    // ogni riga: [testo, grassetto, testo, grassetto…]
    (o.righe || []).forEach((parti, i) => {
      if (i) r.appendChild(document.createElement("br"));
      parti.forEach((p, j) => { if (!(j % 2)) return r.appendChild(document.createTextNode(p)); const b = document.createElement("b"); b.textContent = p; r.appendChild(b); });
    });
    if (o.timbro) { const t = document.createElement("div"); t.className = "timbro"; t.textContent = o.timbro; w.querySelector(".bg-sx").appendChild(t); }
    return w;
  };

  $("#apriImpostazioni").addEventListener("click", () => {
    const n = Dati.nomi(), io = Dati.io(); $("#iLui").value = n.lui || ""; $("#iLei").value = n.lei || "";
    // le etichette non danno per scontato chi è lui e chi è lei: «il tuo nome» e «il nome della tua metà»
    $("#iLuiEt").textContent = io ? (io === "lui" ? "Il tuo nome" : "Il nome della tua metà") : "Il primo nome";
    $("#iLeiEt").textContent = io ? (io === "lei" ? "Il tuo nome" : "Il nome della tua metà") : "Il secondo nome";
    $("#iDal").value = ((Dati.mappa("noi").dal || {}).giorno) || "";
    App.apri("#fImpostazioni");
  });
  $("#fImpostazioni").addEventListener("submit", e => {
    e.preventDefault();
    const n = Dati.nomi(), nuovi = { lui: $("#iLui").value.trim() || n.lui || "", lei: $("#iLei").value.trim() || n.lei || "" };
    if (nuovi.lui !== n.lui || nuovi.lei !== n.lei) Dati.cambiaNomi(nuovi);
    const dal = $("#iDal").value, prima = (Dati.mappa("noi").dal || {}).giorno || "";
    if (dal !== prima) Dati.cambiaMappa("noi", "dal", dal ? { giorno: dal, quando: true } : null);
    mostraNomi(); App.chiudi();
  });
  Dati.ascolta(cosa => {
    if (cosa === "nomi" || cosa === "tutto") mostraNomi();
    if (cosa === "colori" || cosa === "coppia" || cosa === "tutto") mostraColori();
  });

  // icona sul telefono e apertura anche senza rete (solo da un indirizzo sicuro: online o localhost)
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost") && !/[?&]finto=/.test(location.search))
    navigator.serviceWorker.register("sw.js").catch(() => {});
})();
