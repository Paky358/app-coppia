// POSTI — la mappa coi posti segnati, «da provare» / «visitato», il voto di lui e quello di lei, e le vostre due case.
// Sotto la mappa l'elenco: toccando un posto la mappa ci va e si apre la sua scheda.
(function () {
  const $ = App.$;
  const elenco = $("#listaPosti");
  const pezzi = new Map();   // id -> <li> dell'elenco (posti e case: "casa-lui", "casa-lei")
  let filtro = "tutti", aperto = null, nuovo = null, mappa = null;

  const riga = p => p.stato === "visto"
    ? [p.votoLui ? App.nome("lui") + " " + p.votoLui : "", p.votoLei ? App.nome("lei") + " " + p.votoLei : ""].filter(Boolean).join(" · ") || "Visitato"
    : "Da provare" + (p.nota ? " · " + p.nota : "");
  const visibile = p => filtro === "tutti" || filtro === p.stato;
  const visibili = () => Dati.posti.tutti().filter(visibile).concat(Object.values(Dati.case()).filter(Boolean));

  // la mappa nasce la prima volta che si apre «Posti» (prima la scatola non ha misure)
  function preparaMappa() {
    if (mappa) return mappa.aggiorna();
    mappa = Mappa($("#mappa"), { lat: 42, lng: 12.5, zoom: 6, tocca: id => id.startsWith("casa-") ? apriCase(id.slice(5)) : apriPosto(id) });
    App.mappa = mappa;   // per le prove
    Dati.posti.tutti().forEach(disegna); disegnaCase();
    mappa.inquadra(visibili());
  }
  App.allaVista.push(v => { if (v === "posti") preparaMappa(); });

  function riga_li(id) {
    let li = pezzi.get(id);
    if (!li) { li = document.createElement("li"); li.innerHTML = '<button type="button"><span class="lp-segno"></span><span class="lp-testo"><span class="lp-nome"></span><span class="lp-riga"></span></span></button>'; li.firstChild.dataset.id = id; pezzi.set(id, li); }
    return li;
  }
  function disegna(p) {
    if (mappa) { mappa.punto(p.id, p.lat, p.lng, p.stato === "visto" ? "visto" : "", p.stato === "visto" ? "❤" : "★"); mappa.mostraPunto(p.id, visibile(p)); }
    const li = riga_li(p.id);
    li.firstChild.className = p.stato === "visto" ? "visto" : "";
    li.querySelector(".lp-segno").textContent = p.stato === "visto" ? "❤" : "★";
    li.querySelector(".lp-nome").textContent = p.nome;
    li.querySelector(".lp-riga").textContent = riga(p);
    li.hidden = !visibile(p);
    return li;
  }
  // le due case: un segno diverso (🏠), niente voti, in cima all'elenco
  function disegnaCase() {
    const c = Dati.case();
    for (const chi of ["lui", "lei"]) {
      const id = "casa-" + chi, casa = c[chi];
      if (mappa) { if (casa) mappa.punto(id, casa.lat, casa.lng, "casa " + chi, "🏠"); else mappa.togliPunto(id); }
      const li = riga_li(id);
      li.firstChild.className = "casa";
      li.querySelector(".lp-segno").textContent = "🏠";
      li.querySelector(".lp-nome").textContent = "Casa di " + App.nome(chi);
      li.querySelector(".lp-riga").textContent = casa ? (casa.indirizzo || "Segnata sulla mappa") : "Non ancora segnata: tocca per metterla";
      li.hidden = !casa && !!(c.lui || c.lei);   // se ne manca una sola la riga resta, per ricordarlo
    }
    elenco.prepend(pezzi.get("casa-lui"), pezzi.get("casa-lei"));
    if (!c.lui && !c.lei) { pezzi.get("casa-lei").hidden = true; pezzi.get("casa-lui").querySelector(".lp-nome").textContent = "Le vostre case"; }
  }
  function tutto() {
    pezzi.forEach((li, id) => { li.remove(); if (mappa) mappa.togliPunto(id); }); pezzi.clear();
    elenco.append(...Dati.posti.tutti().map(disegna));
    disegnaCase();
    if (mappa) mappa.inquadra(visibili());
  }
  Dati.ascolta((cosa, id) => {
    if (cosa === "tutto" || cosa === "nomi") return tutto();
    if (cosa === "case") return disegnaCase();
    if (cosa !== "posti") return;
    const p = Dati.posti.uno(id);
    if (!p) { const li = pezzi.get(id); if (li) li.remove(); pezzi.delete(id); if (mappa) mappa.togliPunto(id); }
    else if (pezzi.has(id)) disegna(p);
    else pezzi.get("casa-lei").after(disegna(p));
  });

  App.pillole($("#sceltaStato"), b => {
    filtro = b.dataset.stato;
    Dati.posti.tutti().forEach(p => { pezzi.get(p.id).hidden = !visibile(p); if (mappa) mappa.mostraPunto(p.id, visibile(p)); });
    if (mappa) mappa.inquadra(visibili(), true);
  });
  function segna(id) { pezzi.forEach((li, k) => li.classList.toggle("scelto", k === id)); mappa && mappa.scegli(id); }
  elenco.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const id = b.dataset.id;
    if (id.startsWith("casa-")) {
      const chi = id.slice(5), casa = Dati.case()[chi];
      if (casa) { mappa.vai(casa.lat, casa.lng); segna(id); }
      return apriCase(casa ? chi : (Dati.io() || chi));
    }
    const p = Dati.posti.uno(id); mappa.vai(p.lat, p.lng); apriPosto(id);
  });
  $("#zoomPiu").addEventListener("click", () => mappa.zoomPiu());
  $("#zoomMeno").addEventListener("click", () => mappa.zoomMeno());
  $("#vediTutti").addEventListener("click", () => { segna(null); mappa.inquadra(visibili(), true); });
  $("#apriCase").addEventListener("click", () => apriCase(Dati.io() || "lui"));
  $("#vicinoAMe").addEventListener("click", () => {
    if (!navigator.geolocation) return App.avviso("Questo telefono non dice dove sei");
    App.avviso("Cerco dove sei…");
    navigator.geolocation.getCurrentPosition(
      pos => mappa.vai(pos.coords.latitude, pos.coords.longitude, 15),
      () => App.avviso("Posizione non concessa"), { timeout: 10000, maximumAge: 60000 });
  });
  // chiudendo una scheda si toglie il segno dal posto scelto
  $("#velo").addEventListener("click", () => segna(null));
  document.querySelectorAll("#fPosto .chiudi, #fCase .chiudi").forEach(b => b.addEventListener("click", () => segna(null)));

  // ---- voti da 1 a 10 ----
  document.querySelectorAll("#fPosVoti .voto").forEach(box => {
    for (let i = 1; i <= 10; i++) { const b = document.createElement("button"); b.type = "button"; b.textContent = i; b.dataset.v = i; box.appendChild(b); }
    box.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      const v = box.dataset.v === b.dataset.v ? "" : b.dataset.v;   // ritoccare lo stesso numero lo toglie
      mettiVoto(box, v); App.vibra();
      if (v) App.pillolaSu($("#fPosStato"), "stato", "visto");   // se c'è un voto ci siete stati
    });
  });
  function mettiVoto(box, v) { box.dataset.v = v || ""; box.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === String(v))); }
  App.pillole($("#fPosStato"));

  // ---- aprire un posto ----
  function apriPosto(id) {
    const p = Dati.posti.uno(id); if (!p) return;
    aperto = id; nuovo = null; segna(id);
    $("#fPosTitolo").textContent = p.nome;
    $("#fPosCerca").hidden = true; $("#fPosDati").hidden = false; $("#fPosTogli").hidden = false;
    riempi(p); App.apri("#fPosto");
  }
  function riempi(p) {
    $("#fPosNome").value = p.nome; $("#fPosIndirizzo").textContent = p.indirizzo || "";
    App.pillolaSu($("#fPosStato"), "stato", p.stato || "da");
    mettiVoto($('#fPosVoti .voto[data-chi="lui"]'), p.votoLui); mettiVoto($('#fPosVoti .voto[data-chi="lei"]'), p.votoLei);
    $("#fPosNota").value = p.nota || "";
  }

  // ---- cercare un indirizzo o un posto per nome (OpenStreetMap), vicino a dove guarda la mappa ----
  let cercando = false;
  async function cerca(q, box, scegli, vuoto) {
    q = q.trim();
    if (q.length < 2 || cercando) return;
    cercando = true; box.innerHTML = '<li class="nota">Cerco…</li>';
    try {
      const c = mappa.centro(), d = 1.5;
      const url = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=it&countrycodes=it,sm,va,ch,fr,es,at,de,gb,gr,pt,hr"
        + "&viewbox=" + [c.lng - d, c.lat + d, c.lng + d, c.lat - d].map(n => n.toFixed(4)).join(",") + "&q=" + encodeURIComponent(q);
      const r = await fetch(url, { headers: { "Accept": "application/json" } });
      if (!r.ok) throw new Error(r.status);
      const ris = await r.json();
      box.innerHTML = "";
      if (!ris.length) box.innerHTML = '<li class="nota"></li>', box.firstChild.textContent = vuoto;
      ris.forEach(x => {
        const li = document.createElement("li"), b = document.createElement("button"); b.type = "button";
        const nome = x.name || x.display_name.split(",")[0];
        const dove = x.display_name.split(",").slice(1, 4).join(",").trim();
        b.innerHTML = "<b></b><small></small>"; b.firstChild.textContent = nome; b.lastChild.textContent = dove;
        b.addEventListener("click", () => scegli({ nome, indirizzo: dove, tutto: x.display_name.split(",").slice(0, 3).join(",").trim(), lat: +x.lat, lng: +x.lon }));
        li.appendChild(b); box.appendChild(li);
      });
    } catch (e) {
      box.innerHTML = '<li class="nota">Ricerca non riuscita: controlla la connessione, oppure usa il centro della mappa.</li>';
    }
    cercando = false;
  }

  // ---- aggiungere un posto ----
  $("#nuovoPosto").addEventListener("click", () => {
    aperto = null; nuovo = null; segna(null);
    $("#fPosTitolo").textContent = "Nuovo posto";
    $("#fPosCerca").hidden = false; $("#fPosDati").hidden = true;
    $("#fPosQ").value = ""; $("#fPosRisultati").innerHTML = "";
    App.apri("#fPosto");
    setTimeout(() => $("#fPosQ").focus(), 250);
  });
  const cercaPosto = () => cerca($("#fPosQ").value, $("#fPosRisultati"), scegliNuovo, "Non trovato. Prova con nome e città, oppure mettilo al centro della mappa.");
  $("#fPosVai").addEventListener("click", cercaPosto);
  $("#fPosQ").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); cercaPosto(); } });
  $("#fPosCentro").addEventListener("click", () => {
    const c = mappa.centro();
    scegliNuovo({ nome: $("#fPosQ").value.trim(), indirizzo: "Al centro della mappa", lat: c.lat, lng: c.lng });
    setTimeout(() => { if (!$("#fPosNome").value) $("#fPosNome").focus(); }, 50);
  });
  function scegliNuovo(p) {
    nuovo = p; App.vibra();
    $("#fPosTitolo").textContent = p.nome || "Nuovo posto";
    $("#fPosCerca").hidden = true; $("#fPosDati").hidden = false; $("#fPosTogli").hidden = true;
    riempi({ nome: p.nome, indirizzo: p.indirizzo, stato: "da", votoLui: null, votoLei: null, nota: "" });
    mappa.vai(p.lat, p.lng);
  }

  $("#fPosto").addEventListener("submit", e => {
    e.preventDefault();
    const nome = $("#fPosNome").value.trim();
    if (!nome) { App.avviso("Scrivi il nome del posto"); $("#fPosNome").focus(); return; }
    const v = chi => +$('#fPosVoti .voto[data-chi="' + chi + '"]').dataset.v || null;
    const campi = { nome, stato: App.pillolaScelta($("#fPosStato"), "stato"), votoLui: v("lui"), votoLei: v("lei"), nota: $("#fPosNota").value.trim() };
    if (aperto) { Dati.posti.cambia(aperto, campi); App.avviso("Posto salvato"); }
    else if (nuovo) {
      const p = Dati.posti.aggiungi(Object.assign({ indirizzo: nuovo.indirizzo, lat: nuovo.lat, lng: nuovo.lng }, campi));
      if (!p) return;
      if (!visibile(p)) $("#sceltaStato").querySelector('[data-stato="tutti"]').click();
      elenco.scrollTop = 0; App.avviso("Posto aggiunto 📍");
    }
    App.vibra(20); App.chiudi(); segna(null);
  });
  $("#fPosTogli").addEventListener("click", () => {
    if (!aperto || !confirm("Togliere questo posto?")) return;
    const id = aperto; aperto = null; Dati.posti.togli(id); App.chiudi(); App.avviso("Posto tolto");
  });

  // ---- le vostre case ----
  let casaDi = "lui";
  function mostraCasa() {
    const casa = Dati.case()[casaDi];
    $("#fCaseOra").textContent = casa ? "Ora: " + (casa.indirizzo || "segnata sulla mappa") + ". Per spostarla cercala di nuovo o usa il centro della mappa." : "Non ancora segnata. Cerca l'indirizzo, oppure sposta la mappa sulla casa e usa il centro.";
    $("#fCaseTogli").hidden = !casa;
    $("#fCaseRisultati").innerHTML = ""; $("#fCaseQ").value = "";
  }
  function apriCase(chi) {
    casaDi = chi; App.pillolaSu($("#fCaseChi"), "chi", chi);
    mostraCasa(); App.apri("#fCase");
  }
  App.pillole($("#fCaseChi"), b => { casaDi = b.dataset.chi; mostraCasa(); App.vibra(); });
  function salvaCasa(casa) {
    Dati.cambiaCasa(casaDi, casa); App.vibra(20);
    App.avviso("Casa di " + App.nome(casaDi) + (casa ? " segnata 🏠" : " tolta"));
    App.chiudi();
    if (casa) { mappa.vai(casa.lat, casa.lng); segna("casa-" + casaDi); setTimeout(() => segna(null), 1500); }
  }
  const cercaCasa = () => cerca($("#fCaseQ").value, $("#fCaseRisultati"), x => salvaCasa({ lat: x.lat, lng: x.lng, indirizzo: x.tutto }), "Non trovata. Prova con via, numero e città, oppure usa il centro della mappa.");
  $("#fCaseVai").addEventListener("click", cercaCasa);
  $("#fCaseQ").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); cercaCasa(); } });
  $("#fCaseCentro").addEventListener("click", () => { const c = mappa.centro(); salvaCasa({ lat: c.lat, lng: c.lng, indirizzo: "" }); });
  $("#fCaseTogli").addEventListener("click", () => { if (confirm("Togliere la casa di " + App.nome(casaDi) + "?")) salvaCasa(null); });

  elenco.append(...Dati.posti.tutti().map(disegna));
  disegnaCase();
})();
