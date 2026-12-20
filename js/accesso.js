// ACCESSO — collegare i due telefoni col codice d'invito (solo quando l'app è collegata a Firebase).
// Uno tocca «Inizio io», sceglie chi è e manda il codice; l'altro apre il link (#invito=CODICE) e tocca «Entra».
(function () {
  if (!Dati.nube) return;
  const $ = App.$, box = $("#benvenuto");
  const pannelli = ["bvAttesa", "bvGoogle", "bvScelta", "bvCrea", "bvCodice", "bvEntra"];
  let codiceMostrato = null;   // dopo «Crea la coppia» il codice resta a schermo finché non si tocca «Vai all'app»
  let invito = null;
  function leggiInvito() {
    const m = location.hash.match(/invito=([A-Za-z0-9]{6})/);
    if (m) { invito = m[1].toUpperCase(); history.replaceState(null, "", location.pathname + location.search); }
    return !!m;
  }
  leggiInvito();
  window.addEventListener("hashchange", () => { if (leggiInvito()) aggiorna(); });   // link aperto con l'app già aperta

  function mostra(id) {
    box.hidden = false;
    pannelli.forEach(p => { $("#" + p).hidden = p !== id; });
  }
  function aggiorna() {
    const s = Dati.stato();
    if (codiceMostrato) return mostra("bvCodice");
    if (s === "pronto") {
      box.hidden = true;
      // già in una coppia e arriva un link con un codice (per esempio per rientrare): si apre «Opzioni della coppia» col codice già scritto
      if (invito) { const c = invito; invito = null; setTimeout(() => { $("#apriOpzioni").click(); $("#oCodice").value = c; App.avviso("Per entrare con questo codice tocca «Entra»"); }, 300); }
      return;
    }
    if (s === "da-entrare") return mostra("bvGoogle");   // con Google: prima si entra, poi coppia o codice
    if (s === "senza-coppia") {
      if (invito) { $("#bvCodiceScritto").value = invito; invito = null; return mostra("bvEntra"); }
      if (box.hidden || !$("#bvAttesa").hidden || !$("#bvGoogle").hidden) mostra("bvScelta");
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

  function testoErrore(err) {
    const t = { "codice-corto": "Il codice ha 6 caratteri.", "codice-sbagliato": "Codice non trovato: controlla le lettere.",
      "coppia-piena": "Questa coppia ha già due telefoni collegati: chiedi all'altro un «codice per rientrare».",
      "codice-usato": "Con questo codice non riesco a farti rientrare: forse è già stato usato (chiedine uno nuovo), o le regole di Firebase non sono ancora aggiornate.",
      "gia-dentro": "Sei già in questa coppia." };
    return t[err && err.message] || "Non riesco a entrare: controlla la connessione e riprova.";
  }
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
  async function manda(c, prima) {
    const url = linkInvito(c), testo = (prima || "Entra nella nostra app di coppia, codice ") + c + ": ";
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
      } catch (err) { errore("#bvEntraErrore", testoErrore(err)); }
    });
  });

  // ---- Google: entrare, collegare l'account (chi era già dentro non perde niente), uscire dall'account ----
  $("#bvGoogleTasto").addEventListener("click", () => {
    errore("#bvGoogleErrore", "");
    occupato($("#bvGoogleTasto"), "Apro Google…", async () => {
      try { await Dati.entraConGoogle(); App.vibra(25); }
      catch (err) { if (err.message !== "annullato") errore("#bvGoogleErrore", err.testo || "Non sono riuscito a entrare con Google: riprova."); }
    });
  });
  function collega(tasto) {
    occupato(tasto, "…", async () => {
      try { await Dati.collegaGoogle(); App.vibra(30); App.avviso("Fatto: la coppia è legata al tuo account Google"); }
      catch (err) {
        if (err.message === "annullato") return;
        if (err.message === "gia-usato") {
          if (!confirm("Questo account Google è già usato in «Noi due», forse su un altro telefono.\n\nVuoi entrare con quell'account? Questo telefono passa alla sua coppia. Quella di adesso resta salvata, ma per tornarci servirà un codice per rientrare.")) return;
          try { await Dati.passaAGoogle(err.credential); App.chiudi(); }
          catch (e2) { if (e2.message !== "annullato") App.avviso(e2.testo || "Non sono riuscito a entrare con Google: riprova"); }
          return;
        }
        App.avviso(err.testo || "Non sono riuscito a collegare Google: riprova");
      }
    });
  }
  const DOPO = "coppia.google.dopo";
  function mostraAccount() {
    const a = Dati.google && Dati.stato() === "pronto" ? Dati.account() : null;
    const r = $("#iAccount"); r.hidden = !a;
    if (a && a.anonimo) {
      r.innerHTML = '<span><b>Collega il tuo account Google</b><small>Così ritrovi la coppia anche se cambi telefono o cancelli i dati.</small></span><button type="button">Collega</button>';
      r.querySelector("button").addEventListener("click", e => collega(e.currentTarget));
    } else if (a) { r.innerHTML = "<span><b>✔ Entrato con Google</b><small></small></span>"; r.querySelector("small").textContent = a.email || ""; }
    let dopo = 0; try { dopo = +localStorage.getItem(DOPO) || 0; } catch (e) {}
    $("#oggiGoogle").hidden = !(a && a.anonimo && Date.now() > dopo);
    $("#oAccount").hidden = !(a && !a.anonimo);
    if (a && !a.anonimo) $("#oAccountTesto").textContent = "Sei entrato con Google" + (a.email ? " (" + a.email + ")" : "") + ". Uscendo, la coppia resta tua: per tornare basta «Entra con Google».";
  }
  $("#oggiGoogleSi").addEventListener("click", e => collega(e.currentTarget));
  $("#oggiGoogleDopo").addEventListener("click", () => { try { localStorage.setItem(DOPO, Date.now() + 3 * 864e5); } catch (e) {} mostraAccount(); });
  $("#oEsciAccount").addEventListener("click", async () => {
    if (!confirm("Uscire dall'account Google su questo telefono?\n\nLa coppia resta tua e non si cancella niente: per tornare basta «Entra con Google».")) return;
    try { await Dati.esciAccount(); App.chiudi(); }
    catch (err) { console.error(err); App.avviso("Non ci sono riuscito: riprova"); }
  });

  // ---- opzioni della coppia (in «Noi»): uscire, entrare con un codice, far rientrare l'altro ----
  const altroNome = () => App.nome(Dati.io() === "lui" ? "lei" : "lui");
  function opzioni() {
    const n = Dati.collegati(), c = Dati.codice(), rc = Dati.rientro();
    $("#apriOpzioni").hidden = Dati.stato() !== "pronto";
    $("#oInvito").hidden = !c; if (c) $("#oInvitoCodice").textContent = c;
    $("#oRientro").hidden = n < 2;
    document.querySelectorAll(".oAltro").forEach(x => { x.textContent = altroNome(); });
    $("#oRientroCrea").hidden = !!rc; $("#oRientroRiga").hidden = !rc;
    if (rc) $("#oRientroCodice").textContent = rc;
    $("#oEsciTesto").textContent = n >= 2
      ? "Solo su questo telefono. Non si cancella niente: " + altroNome() + " continua a vedere tutto, e per tornare basta un codice per rientrare fatto da " + altroNome() + "."
      : "Sei solo tu in questa coppia: le cose restano salvate, ma dopo nessuno potrà più aprirla.";
  }
  $("#apriOpzioni").addEventListener("click", () => { errore("#oEntraErrore", ""); $("#oCodice").value = ""; opzioni(); App.apri("#fOpzioni"); });
  $("#oInvitoManda").addEventListener("click", () => manda(Dati.codice()));
  $("#oRientroCrea").addEventListener("click", () => occupato($("#oRientroCrea"), "Creo…", async () => {
    try { await Dati.creaRientro(); opzioni(); App.vibra(25); }
    catch (err) { console.error(err); App.avviso("Non ci sono riuscito: controlla la connessione e riprova"); }
  }));
  $("#oRientroManda").addEventListener("click", () => manda(Dati.rientro(), "Per rientrare nella nostra app di coppia, codice "));
  $("#oEntra").addEventListener("submit", e => {
    e.preventDefault(); errore("#oEntraErrore", "");
    if (!confirm("Entri nella coppia di questo codice e lasci quella di adesso, su questo telefono.\n\nNon si cancella niente."
      + (Dati.collegati() < 2 ? " Le cose aggiunte in questa coppia restano qui e non vengono con te." : ""))) return;
    occupato($("#oEntraTasto"), "…", async () => {
      try { await Dati.entra($("#oCodice").value); App.chiudi(); App.vibra(30); App.avviso("Collegati! 💞"); }
      catch (err) { console.error(err); errore("#oEntraErrore", testoErrore(err)); }
    });
  });
  $("#oEsci").addEventListener("click", async () => {
    const solo = Dati.collegati() < 2;
    if (!confirm(solo ? "Uscire dalla coppia?\n\nSei solo tu: le cose restano salvate, ma dopo nessuno potrà più aprire questa coppia."
      : "Uscire dalla coppia su questo telefono?\n\nNon si cancella niente: desideri, posti, buoni e schede restano, e " + altroNome() + " continua a vederli. Per tornare servirà un codice per rientrare, fatto da " + altroNome() + ".")) return;
    try { await Dati.esci(); App.chiudi(); App.vibra(30); }
    catch (err) { console.error(err); App.avviso("Non ci sono riuscito: controlla la connessione e riprova"); }
  });

  // nelle impostazioni: il codice finché l'altro non è entrato
  let collegatiPrima = Dati.collegati(), membriPrima = Dati.membri().join();
  function riga() {
    const r = $("#iCollega"), c = Dati.codice();
    r.hidden = Dati.stato() !== "pronto";
    if (c) {
      r.innerHTML = '<span class="etichetta">L\'altro telefono non è ancora collegato. Il codice è</span><div class="riga-link"><b class="collega-codice"></b><button type="button">Manda</button></div>';
      r.querySelector("b").textContent = c; r.querySelector("button").onclick = () => manda(c);
    } else r.innerHTML = '<span class="collega-ok">✔ I vostri due telefoni sono collegati</span>';
    const n = Dati.collegati();
    if (collegatiPrima === 1 && n === 2) { App.vibra(40); App.avviso("È entrato anche l'altro telefono 💞"); }
    else if (n === 2 && collegatiPrima === 2 && membriPrima && Dati.membri().join() !== membriPrima) { App.vibra(40); App.avviso("Di nuovo collegati con " + altroNome() + " 💞"); }
    collegatiPrima = n; membriPrima = Dati.membri().join();
  }
  Dati.ascolta(cosa => {
    if (cosa === "coppia" || cosa === "nomi") { aggiorna(); riga(); opzioni(); mostraAccount(); }
    else if (cosa === "account") mostraAccount();
  });
  aggiorna(); riga(); opzioni(); mostraAccount();
})();
