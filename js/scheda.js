// LA SCHEDA DI OGNUNO (in «Noi»): misure e preferiti, utile soprattutto per i regali.
// Ognuno scrive la sua, l'altro la legge (le voci vuote non si vedono). Sta nel foglio della coppia: schede.lui / schede.lei.
(function () {
  const $ = App.$;
  // [chiave, come la legge l'altro, come la scrive chi la compila, esempio]
  const GRUPPI = [
    ["Le misure", "doppia", [["scarpe", "Scarpe", "Numero di scarpe", "38"], ["maglia", "Maglia", "Taglia maglia", "S"],
      ["pantaloni", "Pantaloni", "Taglia pantaloni", "42"], ["anello", "Anello", "Misura dell'anello", "12"]]],
    ["I preferiti", "", [["colore", "Colore", "Colore preferito", "verde salvia"], ["pizza", "Pizza", "Pizza preferita", "bufala e basilico"],
      ["dolce", "Dolce", "Dolce preferito", "tiramisù"], ["fiore", "Fiore", "Fiore preferito", "peonie"], ["profumo", "Profumo", "Profumo", "il nome o la marca"]]],
    ["Da sapere", "", [["nonSopporta", "Non sopporta", "Cosa non sopporti", "il caffè freddo"], ["allergie", "Allergie", "Allergie", "nessuna"]]],
  ];
  const VOCI = GRUPPI.flatMap(g => g[2]);
  const altro = chi => chi === "lui" ? "lei" : "lui";
  const di = chi => Object.assign({}, Dati.mappa("schede")[chi]);
  const aggiunte = s => Object.keys(s).filter(k => /^x/.test(k) && s[k] && s[k].n).sort().map(k => [k, s[k]]);
  function quante(s) { return VOCI.filter(v => s[v[0]]).length + aggiunte(s).filter(([, x]) => x.v).length; }
  const puoScrivere = chi => !Dati.io() || Dati.io() === chi;

  let aperta = null, scrivo = false, daNoi = false;
  function apri(chi, dallaPaginaNoi) {
    aperta = chi; daNoi = !!dallaPaginaNoi; scrivo = puoScrivere(chi);
    const nome = App.nome(chi), io = Dati.io();
    $("#sTitolo").textContent = (io === chi ? "La tua scheda" : "La scheda di " + nome);
    $("#sAiuto").textContent = scrivo
      ? (io ? "La scrivi tu, " + App.nome(altro(chi)) + " la legge. " : "La scrive " + nome + ", " + App.nome(altro(chi)) + " la legge. ") + "Le voci vuote non si vedono."
      : "Le cose da sapere di " + nome + ", utili per i regali.";
    $("#sScrivi").hidden = !scrivo; $("#sLeggi").hidden = scrivo;
    if (scrivo) disegnaScrivi(chi); else disegnaLeggi(chi);
    $("#sVai").textContent = scrivo ? "Salva la scheda" : "I desideri di " + nome;
    App.apri("#fScheda");
  }

  // ---- chi la scrive ----
  function campo(k, etichetta, esempio, valore) {
    const l = document.createElement("label"); l.className = "campo";
    l.innerHTML = '<span class="etichetta"></span><input type="text" maxlength="60">';
    l.firstChild.textContent = etichetta;
    const i = l.querySelector("input"); i.dataset.k = k; i.placeholder = "Es. " + esempio; i.value = valore || "";
    return l;
  }
  function rigaAggiunta(k, x) {
    const r = document.createElement("div"); r.className = "voce-libera"; r.dataset.k = k;
    r.innerHTML = '<input type="text" class="vn" maxlength="30" placeholder="Cosa (es. gusto di gelato)"><input type="text" class="vv" maxlength="60" placeholder="Es. pistacchio"><button type="button" class="togli-voce" aria-label="Togli questa voce">✕</button>';
    r.querySelector(".vn").value = x.n || ""; r.querySelector(".vv").value = x.v || "";
    return r;
  }
  function disegnaScrivi(chi) {
    const s = di(chi), box = $("#sScrivi"); box.textContent = "";
    GRUPPI.forEach(([titolo, classe, voci]) => {
      const h = document.createElement("h3"); h.className = "scheda-gruppo"; h.textContent = titolo; box.appendChild(h);
      const g = document.createElement("div"); g.className = "scheda-campi " + classe;
      voci.forEach(([k, , scrivi, es]) => g.appendChild(campo(k, scrivi, es, s[k])));
      box.appendChild(g);
    });
    const h = document.createElement("h3"); h.className = "scheda-gruppo"; h.textContent = "Altro"; box.appendChild(h);
    const libere = document.createElement("div"); libere.id = "sLibere";
    aggiunte(s).forEach(([k, x]) => libere.appendChild(rigaAggiunta(k, x)));
    box.appendChild(libere);
    const piu = document.createElement("button"); piu.type = "button"; piu.className = "secondario"; piu.id = "sAggiungi"; piu.textContent = "+ Aggiungi una voce";
    box.appendChild(piu);
  }
  $("#sScrivi").addEventListener("click", e => {
    if (e.target.closest("#sAggiungi")) {
      const r = rigaAggiunta("x" + Date.now().toString(36), {}); $("#sLibere").appendChild(r); r.querySelector(".vn").focus(); return;
    }
    const t = e.target.closest(".togli-voce"); if (t) t.closest(".voce-libera").remove();
  });

  // ---- chi la legge: solo le voci scritte ----
  function disegnaLeggi(chi) {
    const s = di(chi), box = $("#sLeggi"); box.textContent = "";
    const riga = (dt, dd) => { const r = document.createElement("div"); r.innerHTML = "<span></span><b></b>"; r.firstChild.textContent = dt; r.lastChild.textContent = dd; return r; };
    GRUPPI.forEach(([titolo, classe, voci]) => {
      const scritte = voci.filter(v => s[v[0]]); if (!scritte.length) return;
      const h = document.createElement("h3"); h.className = "scheda-gruppo"; h.textContent = titolo; box.appendChild(h);
      const g = document.createElement("div"); g.className = "scheda-righe";
      scritte.forEach(([k, leggi]) => g.appendChild(riga(leggi, s[k])));
      box.appendChild(g);
    });
    const libere = aggiunte(s).filter(([, x]) => x.v);
    if (libere.length) {
      const h = document.createElement("h3"); h.className = "scheda-gruppo"; h.textContent = "Altro"; box.appendChild(h);
      const g = document.createElement("div"); g.className = "scheda-righe";
      libere.forEach(([, x]) => g.appendChild(riga(x.n, x.v))); box.appendChild(g);
    }
    if (!box.firstChild) { const p = document.createElement("p"); p.className = "vuoto"; p.textContent = App.nome(chi) + " non ha ancora scritto niente nella sua scheda."; box.appendChild(p); }
  }

  $("#fScheda").addEventListener("submit", e => {
    e.preventDefault();
    const chi = aperta;
    if (!scrivo) {   // «I desideri di …»
      App.chiudi(); App.vai("desideri");
      const b = $('#sceltaChi [data-chi="' + chi + '"]'); if (b && !b.classList.contains("si")) b.click();
      return;
    }
    const nuova = {};
    $("#sScrivi").querySelectorAll(".scheda-campi input").forEach(i => { const v = i.value.trim(); if (v) nuova[i.dataset.k] = v; });
    $("#sScrivi").querySelectorAll(".voce-libera").forEach(r => {
      const n = r.querySelector(".vn").value.trim(), v = r.querySelector(".vv").value.trim();
      if (n && v) nuova[r.dataset.k] = { n: n[0].toUpperCase() + n.slice(1), v };
    });
    const vecchia = di(chi); delete vecchia.quando;
    if (JSON.stringify(nuova) !== JSON.stringify(vecchia)) {
      nuova.quando = true;
      Dati.cambiaMappa("schede", chi, nuova); App.vibra(30); App.avviso("Scheda salvata");
    }
    if (daNoi) App.apri("#fImpostazioni"); else App.chiudi();
  });

  // ---- in «Noi»: le due schede ----
  function aggiornaNoi() {
    const io = Dati.io();
    document.querySelectorAll(".scheda-tasto").forEach(b => {
      const chi = b.dataset.scheda, n = quante(di(chi));
      b.classList.toggle("mia", io === chi);
      b.querySelector("small").textContent = io === chi ? (n ? "La tua: " + n + (n === 1 ? " cosa scritta" : " cose scritte") : "Scrivi la tua")
        : n ? n + (n === 1 ? " cosa da sapere" : " cose da sapere") : "Ancora vuota";
    });
  }
  document.querySelectorAll(".scheda-tasto").forEach(b => b.addEventListener("click", () => apri(b.dataset.scheda, true)));

  // ---- nei Desideri: guardando quelli di uno, il richiamo alle sue misure ----
  function richiamo() {
    const chi = App.pillolaScelta($("#sceltaChi"), "chi"), r = $("#desScheda");
    const s = chi === "lui" || chi === "lei" ? di(chi) : {};
    const prime = VOCI.filter(v => s[v[0]]).slice(0, 3).map(([k, leggi]) => leggi.toLowerCase() + " " + s[k]);
    r.hidden = !prime.length; if (!prime.length) return;
    r.dataset.chi = chi;
    r.innerHTML = "<b></b><small></small>";
    r.querySelector("b").textContent = "Misure e preferiti di " + App.nome(chi) + " ›";
    r.querySelector("small").textContent = prime.join(", ");
  }
  $("#sceltaChi").addEventListener("click", () => setTimeout(richiamo));
  $("#desScheda").addEventListener("click", () => apri($("#desScheda").dataset.chi, false));

  Dati.ascolta(cosa => {
    if (["schede", "tutto", "coppia", "nomi"].includes(cosa)) {
      aggiornaNoi(); richiamo();
      // se si sta leggendo la scheda dell'altro e lui la cambia, si aggiorna; mentre si scrive, mai
      if (aperta && !scrivo && $("#fScheda").classList.contains("su")) disegnaLeggi(aperta);
    }
  });
  App.scheda = { apri, GRUPPI, quante: chi => quante(di(chi)), tutte: VOCI.length };
  aggiornaNoi(); richiamo();
})();
