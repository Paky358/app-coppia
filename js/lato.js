// IL MENU DEI TRE TRATTINI (in alto a sinistra in ogni sezione): le due facce, il proprio profilo, quello dell'altro,
// «Noi due» (nomi, colori, da quando), «Opzioni della coppia» ed «Esci». Si apre da sinistra, si chiude toccando fuori.
// Le voci aprono le cose che c'erano già: il profilo a pagina intera del benvenuto, la scheda dell'altro, i fogli di «Noi».
(function () {
  const $ = App.$;
  const altro = chi => chi === "lui" ? "lei" : "lui";
  const account = () => (Dati.account && Dati.account()) || null;
  const conFirebase = () => !!Dati.nube && Dati.stato() === "pronto";

  // quante cose ci sono nel profilo: le voci della scheda più la foto
  function conto(chi) {
    const S = App.scheda; if (!S) return { fatte: 0, tutte: 0 };
    const foto = (Dati.mappa("foto")[chi] || {}).src ? 1 : 0;
    return { fatte: Math.min(S.quante(chi), S.tutte) + foto, tutte: S.tutte + 1, voci: S.quante(chi) };
  }
  function icona(box, chi) {
    let f = box.querySelector(".faccia");
    if (!f) { box.textContent = ""; f = App.faccia(chi); box.appendChild(f); }
    else { f.className = "faccia " + chi; App.riempiFaccia(f, chi); }
  }

  function riempi() {
    const io = Dati.io();
    // in cima: le due facce e da quanto state insieme (come in «Oggi»)
    const ff = $("#latoFacce");
    if (!ff.children.length) { ff.appendChild(App.faccia("lui")); ff.appendChild(App.faccia("lei")); }
    else [...ff.children].forEach(x => App.riempiFaccia(x, x.classList.contains("lui") ? "lui" : "lei"));
    const ins = $("#oggiInsieme"); $("#latoInsieme").textContent = ins ? ins.textContent : "";
    // i due profili: il mio (si scrive) e quello dell'altro (si legge). Senza «io» (app su un telefono solo) i due profili
    const mio = io || "lui", suo = altro(mio);
    icona($("#latoMioIc"), mio); icona($("#latoAltroIc"), suo);
    const m = conto(mio), a = conto(suo);
    $("#latoMioTitolo").textContent = io ? "Il mio profilo" : "Il profilo di " + App.nome(mio);
    $("#latoMioSotto").textContent = m.fatte >= m.tutte ? "Completo ✓" : m.fatte + " cose su " + m.tutte + " · ne mancano " + (m.tutte - m.fatte);
    $("#latoAltroTitolo").textContent = "Il profilo di " + App.nome(suo);
    $("#latoAltroSotto").textContent = a.voci ? a.voci + (a.voci === 1 ? " cosa da sapere" : " cose da sapere") : "Ancora vuoto";
    // opzioni ed esci: solo coi due telefoni collegati (Firebase)
    const fb = conFirebase();
    $("#latoOpzioni").hidden = !fb; $("#latoEsci").hidden = !fb; $("#latoEsciLin").hidden = !fb;
    const acc = account();
    $("#latoEsciSotto").textContent = acc && !acc.anonimo ? "Dall'account Google" + (acc.email ? " (" + acc.email + ")" : "") : "Da questo telefono";
  }

  function apri() { riempi(); App.chiudi(); $("#lato").classList.add("su"); $("#velo").classList.add("su"); }
  document.querySelectorAll("[data-lato]").forEach(b => b.addEventListener("click", apri));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && $("#lato").classList.contains("su")) App.chiudi(); });

  $("#latoMio").addEventListener("click", () => {
    const io = Dati.io(); App.chiudi();
    if (io && App.benvenuto) App.benvenuto.profilo(true); else App.scheda.apri(io || "lui");
  });
  $("#latoAltro").addEventListener("click", () => { App.scheda.apri(altro(Dati.io() || "lui")); });
  $("#latoOpzioni").addEventListener("click", () => { App.chiudi(); $("#apriOpzioni").click(); });

  // ESCI: con Google si esce dall'account (si rientra con Google e si ritrova tutto);
  // senza account si esce dalla coppia su questo telefono, ma prima si avvisa che così si perde l'accesso
  $("#latoEsci").addEventListener("click", async () => {
    const acc = account();
    if (acc && !acc.anonimo) { App.chiudi(); $("#oEsciAccount").click(); return; }
    const n = App.nome(altro(Dati.io() || "lui")), solo = Dati.collegati() < 2;
    const google = window.ACCESSO_GOOGLE;
    const testo = solo
      ? "Uscire?\n\nNon sei entrato con un account e in questa coppia ci sei solo tu: dopo, nessuno potrà più aprirla."
      : "Uscire da questo telefono?\n\nNon sei entrato con un account: dopo, per tornare servirà un codice per rientrare fatto da " + n + ". Non si cancella niente."
        + (google ? "\n\nPer non perdere l'accesso, prima collega Google (in «Opzioni della coppia»)." : "");
    if (!confirm(testo)) return;
    try { await Dati.esci(); App.chiudi(); App.vibra(30); }
    catch (err) { console.error(err); App.avviso("Non ci sono riuscito: controlla la connessione e riprova"); }
  });

  // se il pannello è aperto e qualcosa cambia (l'altro scrive la sua scheda), si aggiorna da solo
  Dati.ascolta(() => { if ($("#lato").classList.contains("su")) riempi(); });
})();
