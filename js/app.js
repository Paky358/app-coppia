// APP — tasti in basso, fogli che salgono, avvisi, nomi e stile.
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
      document.querySelectorAll(".foglio.su").forEach(f => f.classList.remove("su"));
      $(id).classList.add("su"); $("#velo").classList.add("su");
    },
    chiudi() { document.querySelectorAll(".foglio.su").forEach(f => f.classList.remove("su")); $("#velo").classList.remove("su"); },
    vista: "desideri",
    allaVista: [],   // funzioni chiamate quando si cambia schermata
  };

  $("#velo").addEventListener("click", App.chiudi);
  document.querySelectorAll(".foglio .chiudi").forEach(b => b.addEventListener("click", App.chiudi));
  Dati.ascolta((cosa, testo) => { if (cosa === "errore") App.avviso(testo); });

  // ---- cinque tasti in basso ----
  const TITOLI = { desideri: "Desideri", posti: "Posti", ricordi: "Ricordi", diario: "Diario", missioni: "Missioni" };
  $("#menu").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.dataset.vista === App.vista) return;
    App.vista = b.dataset.vista;
    document.querySelectorAll("#menu button").forEach(x => x.classList.toggle("qui", x === b));
    document.querySelectorAll(".vista").forEach(v => v.classList.toggle("attiva", v.id === "v-" + App.vista));
    $("#titolo").textContent = TITOLI[App.vista];
    App.allaVista.forEach(f => f(App.vista));
  });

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
    const n = Dati.nomi();
    $("#nomeLui").textContent = n.lui; $("#nomeLei").textContent = n.lei;
    document.querySelectorAll('[data-chi="lui"]').forEach(b => { if (b.tagName === "BUTTON") b.textContent = n.lui; });
    document.querySelectorAll('[data-chi="lei"]').forEach(b => { if (b.tagName === "BUTTON") b.textContent = n.lei; });
    document.querySelectorAll(".nLui").forEach(b => b.textContent = n.lui);
    document.querySelectorAll(".nLei").forEach(b => b.textContent = n.lei);
  }
  function mostraStile() {
    const s = Dati.stile();
    document.documentElement.dataset.stile = s;
    document.querySelector('meta[name="theme-color"]').content = s === "tramonto" ? "#fdf1ea" : "#062743";
    App.pillolaSu($("#iStile"), "stile", s);
  }
  App.nome = chi => Dati.nomi()[chi];
  mostraNomi(); mostraStile();

  $("#apriImpostazioni").addEventListener("click", () => {
    const n = Dati.nomi(); $("#iLui").value = n.lui; $("#iLei").value = n.lei;
    App.pillolaSu($("#iStile"), "stile", Dati.stile());
    App.apri("#fImpostazioni");
  });
  App.pillole($("#iStile"), b => { Dati.cambiaStile(b.dataset.stile); mostraStile(); App.vibra(); });
  $("#fImpostazioni").addEventListener("submit", e => {
    e.preventDefault();
    Dati.cambiaNomi({ lui: $("#iLui").value.trim() || "Lui", lei: $("#iLei").value.trim() || "Lei" });
    mostraNomi(); App.chiudi();
  });
  Dati.ascolta(cosa => { if (cosa === "nomi" || cosa === "tutto") mostraNomi(); });

  // icona sul telefono e apertura anche senza rete (solo da un indirizzo sicuro: online o localhost)
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost") && !/[?&]finto=/.test(location.search))
    navigator.serviceWorker.register("sw.js").catch(() => {});
})();
