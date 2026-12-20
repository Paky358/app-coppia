// ACCESSO — collegare i due telefoni col codice d'invito (solo quando l'app è collegata a Firebase).
// Uno tocca «Inizio io», sceglie chi è e manda il codice; l'altro apre il link (#invito=CODICE) e tocca «Entra».
(function () {
  if (!Dati.nube) return;
  const $ = App.$, box = $("#benvenuto");
  const pannelli = ["bvAttesa", "bvScelta", "bvCrea", "bvCodice", "bvEntra"];
  let codiceMostrato = null;   // dopo «Crea la coppia» il codice resta a schermo finché non si tocca «Vai all'app»
  let invito = null;
  const m = location.hash.match(/invito=([A-Za-z0-9]{6})/);
  if (m) { invito = m[1].toUpperCase(); history.replaceState(null, "", location.pathname + location.search); }

  function mostra(id) {
    box.hidden = false;
    pannelli.forEach(p => { $("#" + p).hidden = p !== id; });
  }
  function aggiorna() {
    const s = Dati.stato();
    if (codiceMostrato) return mostra("bvCodice");
    if (s === "pronto") {
      box.hidden = true;
      if (invito) { App.avviso("Questo telefono è già collegato"); invito = null; }
      return;
    }
    if (s === "senza-coppia") {
      if (invito) { $("#bvCodiceScritto").value = invito; invito = null; return mostra("bvEntra"); }
      if (box.hidden || $("#bvAttesa").hidden === false) mostra("bvScelta");
      return;
    }
    mostra("bvAttesa");
    const testi = { "accesso": "Un attimo, preparo l'app…", "senza-rete": "Per la prima apertura serve internet: collegati e riprova.", "errore-accesso": "Non riesco a entrare adesso: riprova tra poco." };
    $("#bvAttesaTesto").textContent = testi[s] || testi.accesso;
    $("#bvRiprova").hidden = s === "accesso";
  }
  $("#bvRiprova").addEventListener("click", () => location.reload());
  $("#bvInizio").addEventListener("click", () => { mostra("bvCrea"); setTimeout(() => $("#bvMio").focus(), 50); });
  $("#bvHoCodice").addEventListener("click", () => { mostra("bvEntra"); setTimeout(() => $("#bvCodiceScritto").focus(), 50); });
  box.querySelectorAll(".indietro").forEach(b => b.addEventListener("click", () => mostra("bvScelta")));
  App.pillole($("#bvIo"), () => App.vibra());

  function errore(id, testo) { const e = $(id); e.textContent = testo; e.hidden = !testo; }
  async function occupato(tasto, testo, f) {
    const prima = tasto.textContent; tasto.disabled = true; tasto.textContent = testo;
    try { await f(); } finally { tasto.disabled = false; tasto.textContent = prima; }
  }

  $("#bvCrea").addEventListener("submit", e => {
    e.preventDefault();
    const io = App.pillolaScelta($("#bvIo"), "io"), altro = io === "lui" ? "lei" : "lui";
    const nomi = { [io]: $("#bvMio").value.trim() || (io === "lui" ? "Lui" : "Lei"), [altro]: $("#bvAltro").value.trim() || (altro === "lui" ? "Lui" : "Lei") };
    errore("#bvCreaErrore", "");
    occupato($("#bvCreaTasto"), "Creo…", async () => {
      try {
        codiceMostrato = await Dati.creaCoppia(io, nomi);
        $("#bvCodiceTesto").textContent = codiceMostrato; App.vibra(25); mostra("bvCodice");
      } catch (err) { console.error(err); errore("#bvCreaErrore", "Non ci sono riuscito: controlla la connessione e riprova."); }
    });
  });

  const linkInvito = c => location.origin + location.pathname + "#invito=" + c;
  async function manda(c) {
    const url = linkInvito(c), testo = "Entra nella nostra app di coppia, codice " + c + ": ";
    try { if (navigator.share) { await navigator.share({ title: "Noi due", text: testo, url }); return; } } catch (e) { if (e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(testo + url); App.avviso("Link copiato: incollalo in un messaggio"); }
    catch (e) { App.avviso("Scrivi all'altro il codice " + c); }
  }
  $("#bvManda").addEventListener("click", () => manda(codiceMostrato));
  $("#bvVaiApp").addEventListener("click", () => { codiceMostrato = null; aggiorna(); });

  $("#bvEntra").addEventListener("submit", e => {
    e.preventDefault();
    errore("#bvEntraErrore", "");
    occupato($("#bvEntraTasto"), "Entro…", async () => {
      try {
        await Dati.entra($("#bvCodiceScritto").value);
        App.vibra(30); App.avviso("Collegati! 💞");
      } catch (err) {
        const t = { "codice-corto": "Il codice ha 6 caratteri.", "codice-sbagliato": "Codice non trovato: controlla le lettere.", "coppia-piena": "Questa coppia ha già due telefoni collegati." };
        errore("#bvEntraErrore", t[err.message] || "Non riesco a entrare: controlla la connessione e riprova.");
      }
    });
  });

  // nelle impostazioni: il codice finché l'altro non è entrato
  let collegatiPrima = Dati.collegati();
  function riga() {
    const r = $("#iCollega"), c = Dati.codice();
    r.hidden = Dati.stato() !== "pronto";
    if (c) {
      r.innerHTML = '<span class="etichetta">L\'altro telefono non è ancora collegato. Il codice è</span><div class="riga-link"><b class="collega-codice"></b><button type="button">Manda</button></div>';
      r.querySelector("b").textContent = c; r.querySelector("button").onclick = () => manda(c);
    } else r.innerHTML = '<span class="collega-ok">✔ I vostri due telefoni sono collegati</span>';
    const n = Dati.collegati();
    if (collegatiPrima === 1 && n === 2) { App.vibra(40); App.avviso("È entrato anche l'altro telefono 💞"); }
    collegatiPrima = n;
  }
  Dati.ascolta(cosa => { if (cosa === "coppia") { aggiorna(); riga(); } });
  aggiorna(); riga();
})();
