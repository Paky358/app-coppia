// POSTI — la mappa coi posti segnati, «da provare» / «visitato», il voto di lui e quello di lei.
(function () {
  const $ = App.$;
  const striscia = $("#striscia");
  const pezzi = new Map();   // id -> <li> della striscia
  let filtro = "tutti", aperto = null, nuovo = null, mappa = null;

  const media = p => (p.votoLui && p.votoLei) ? Math.round((p.votoLui + p.votoLei) / 2 * 10) / 10 : (p.votoLui || p.votoLei || null);
  const riga = p => p.stato === "visto"
    ? [p.votoLui ? App.nome("lui") + " " + p.votoLui : "", p.votoLei ? App.nome("lei") + " " + p.votoLei : ""].filter(Boolean).join(" · ") || "Visitato"
    : "Da provare";
  const visibile = p => filtro === "tutti" || filtro === p.stato;

  // la mappa nasce la prima volta che si apre «Posti» (prima la scatola non ha misure)
  function preparaMappa() {
    if (mappa) return mappa.aggiorna();
    mappa = Mappa($("#mappa"), { lat: 42, lng: 12.5, zoom: 6, tocca: id => apriPosto(id) });
    Dati.posti.tutti().forEach(disegna);
    mappa.inquadra(Dati.posti.tutti());
  }
  App.allaVista.push(v => { if (v === "posti") preparaMappa(); });

  function disegna(p) {
    if (mappa) { mappa.punto(p.id, p.lat, p.lng, p.stato === "visto" ? "visto" : "", p.stato === "visto" ? "❤" : "★"); mappa.mostraPunto(p.id, visibile(p)); }
    let li = pezzi.get(p.id);
    if (!li) { li = document.createElement("li"); li.innerHTML = '<button type="button"><span class="s-nome"></span><span class="s-riga"></span></button>'; li.firstChild.dataset.id = p.id; pezzi.set(p.id, li); }
    li.firstChild.className = p.stato === "visto" ? "visto" : "";
    li.querySelector(".s-nome").textContent = p.nome;
    li.querySelector(".s-riga").textContent = riga(p);
    li.hidden = !visibile(p);
    return li;
  }
  function tutto() {
    pezzi.forEach((li, id) => { li.remove(); if (mappa) mappa.togliPunto(id); }); pezzi.clear();
    striscia.append(...Dati.posti.tutti().map(disegna));
    if (mappa) mappa.inquadra(Dati.posti.tutti());
  }
  Dati.ascolta((cosa, id) => {
    if (cosa === "tutto" || cosa === "nomi") return tutto();
    if (cosa !== "posti") return;
    const p = Dati.posti.uno(id);
    if (!p) { const li = pezzi.get(id); if (li) li.remove(); pezzi.delete(id); if (mappa) mappa.togliPunto(id); }
    else if (pezzi.has(id)) disegna(p);
    else striscia.prepend(disegna(p));
  });

  App.pillole($("#sceltaStato"), b => {
    filtro = b.dataset.stato;
    Dati.posti.tutti().forEach(p => { pezzi.get(p.id).hidden = !visibile(p); if (mappa) mappa.mostraPunto(p.id, visibile(p)); });
  });
  striscia.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const p = Dati.posti.uno(b.dataset.id); mappa.vai(p.lat, p.lng); apriPosto(p.id);
  });
  $("#zoomPiu").addEventListener("click", () => mappa.zoomPiu());
  $("#zoomMeno").addEventListener("click", () => mappa.zoomMeno());
  $("#vicinoAMe").addEventListener("click", () => {
    if (!navigator.geolocation) return App.avviso("Questo telefono non dice dove sei");
    App.avviso("Cerco dove sei…");
    navigator.geolocation.getCurrentPosition(
      pos => mappa.vai(pos.coords.latitude, pos.coords.longitude, 15),
      () => App.avviso("Posizione non concessa"), { timeout: 10000, maximumAge: 60000 });
  });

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
    aperto = id; nuovo = null; mappa && mappa.scegli(id);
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

  // ---- aggiungere un posto: si cerca per nome (OpenStreetMap) o si mette al centro della mappa ----
  $("#nuovoPosto").addEventListener("click", () => {
    aperto = null; nuovo = null; mappa && mappa.scegli(null);
    $("#fPosTitolo").textContent = "Nuovo posto";
    $("#fPosCerca").hidden = false; $("#fPosDati").hidden = true;
    $("#fPosQ").value = ""; $("#fPosRisultati").innerHTML = "";
    App.apri("#fPosto");
    setTimeout(() => $("#fPosQ").focus(), 250);
  });
  let cercando = false;
  async function cerca() {
    const q = $("#fPosQ").value.trim(), box = $("#fPosRisultati");
    if (q.length < 2 || cercando) return;
    cercando = true; box.innerHTML = '<li class="nota">Cerco…</li>';
    try {
      // vicino a dove guarda la mappa, ma anche fuori
      const c = mappa.centro(), d = 1.5;
      const url = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=it&countrycodes=it,sm,va,ch,fr,es,at,de,gb,gr,pt,hr"
        + "&viewbox=" + [c.lng - d, c.lat + d, c.lng + d, c.lat - d].map(n => n.toFixed(4)).join(",") + "&q=" + encodeURIComponent(q);
      const r = await fetch(url, { headers: { "Accept": "application/json" } });
      if (!r.ok) throw new Error(r.status);
      const ris = await r.json();
      box.innerHTML = "";
      if (!ris.length) box.innerHTML = '<li class="nota">Non trovato. Prova con nome e città, oppure mettilo al centro della mappa.</li>';
      ris.forEach(x => {
        const li = document.createElement("li"), b = document.createElement("button"); b.type = "button";
        const nome = x.name || x.display_name.split(",")[0];
        const dove = x.display_name.split(",").slice(1, 4).join(",").trim();
        b.innerHTML = "<b></b><small></small>"; b.firstChild.textContent = nome; b.lastChild.textContent = dove;
        b.addEventListener("click", () => scegliNuovo({ nome, indirizzo: dove, lat: +x.lat, lng: +x.lon }));
        li.appendChild(b); box.appendChild(li);
      });
    } catch (e) {
      box.innerHTML = '<li class="nota">Ricerca non riuscita: controlla la connessione, oppure mettilo al centro della mappa.</li>';
    }
    cercando = false;
  }
  $("#fPosVai").addEventListener("click", cerca);
  $("#fPosQ").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); cerca(); } });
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
      striscia.scrollLeft = 0; App.avviso("Posto aggiunto 📍");
    }
    App.vibra(20); App.chiudi(); mappa.scegli(null);
  });
  $("#fPosTogli").addEventListener("click", () => {
    if (!aperto || !confirm("Togliere questo posto?")) return;
    const id = aperto; aperto = null; Dati.posti.togli(id); App.chiudi(); App.avviso("Posto tolto");
  });

  striscia.append(...Dati.posti.tutti().map(disegna));
})();
