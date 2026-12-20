// GIOCO — missioni da fare insieme (fanno guadagnare cuori a tutti e due) e buoni da regalare o comprare coi cuori.
// I cuori non si salvano da nessuna parte: si contano ogni volta dalle missioni fatte e dai buoni comprati.
(function () {
  const $ = App.$;
  // ---- le missioni: ogni settimana tre, uguali sui due telefoni ----
  const MISSIONI = [
    ["m01", "🍝", "Cucinate insieme una ricetta che non avete mai provato", 25],
    ["m02", "🌅", "Guardate insieme un tramonto, coi telefoni in tasca", 15],
    ["m03", "📍", "Andate in un posto della vostra lista «da provare»", 30],
    ["m04", "💌", "Scrivetevi un bigliettino a mano e scambiatevelo", 20],
    ["m05", "🎬", "Serata film: sceglie chi ha meno cuori", 15],
    ["m06", "📵", "Un'ora insieme senza telefono", 20],
    ["m07", "🚶", "Una passeggiata in una zona dove non siete mai stati", 20],
    ["m08", "📸", "Una foto insieme nel posto della vostra prima foto", 25],
    ["m09", "🎲", "Una partita a un gioco da tavolo o a carte", 15],
    ["m10", "🍦", "Assaggiate un gusto di gelato che non avete mai provato", 10],
    ["m11", "🎶", "Fatevi ascoltare a vicenda la canzone del momento", 10],
    ["m12", "🧺", "Un picnic, anche sul divano", 20],
    ["m13", "🌟", "Ditevi tre cose che vi piacciono dell'altro", 15],
    ["m14", "🧁", "Preparate un dolce insieme", 25],
    ["m15", "🗺️", "Organizzate la prossima gita, con la data", 20],
    ["m16", "🛒", "Cena con la spesa da 10 € in tutto", 25],
    ["m17", "💃", "Ballate una canzone insieme, anche in cucina", 10],
    ["m18", "🎁", "Un piccolo regalo a sorpresa sotto i 5 €", 25],
    ["m19", "☕", "Colazione fuori, in un bar dove non siete mai stati", 20],
    ["m20", "📖", "Leggete ad alta voce qualcosa che piace all'altro", 15],
    ["m21", "🧩", "Imparate insieme una cosa nuova", 20],
    ["m22", "🌙", "Guardate le stelle o la luna insieme", 10],
    ["m23", "🏠", "Riordinate insieme un angolo di casa, con la musica", 15],
    ["m24", "🤳", "Rifate una vostra vecchia foto, stessa posa", 20],
  ].map(([id, emoji, testo, cuori]) => ({ id, emoji, testo, cuori }));
  const BUONI = [
    ["💆", "Vale un massaggio", 30], ["🎬", "Scelgo io il film", 10], ["🍳", "Colazione a letto", 40],
    ["🍝", "Cena cucinata da te", 50], ["🍕", "Pizza offerta da te", 35], ["🍽️", "Oggi i piatti li lavi tu", 20],
    ["🏆", "Vinco io la discussione", 25], ["🎵", "Scelgo io la musica in macchina", 10], ["🤗", "Coccole senza limiti", 15],
    ["🚗", "Mi accompagni dove voglio", 30], ["📵", "Serata senza telefoni", 20], ["🎟️", "Uscita a sorpresa organizzata da te", 60],
  ].map(([emoji, titolo, costo]) => ({ emoji, titolo, costo }));

  // settimana: lunedì-domenica; chiave tipo "2026-W51"
  function settimana(d) {
    d = new Date(d || Date.now()); d.setHours(0, 0, 0, 0);
    const lun = new Date(d); lun.setDate(d.getDate() - (d.getDay() + 6) % 7);
    const g = new Date(lun); g.setDate(lun.getDate() + 3);   // il giovedì decide l'anno
    const primo = new Date(g.getFullYear(), 0, 4);
    const n = 1 + Math.round(((g - primo) / 864e5 - 3 + (primo.getDay() + 6) % 7) / 7);
    const dom = new Date(lun); dom.setDate(lun.getDate() + 6);
    return { k: g.getFullYear() + "-W" + String(n).padStart(2, "0"), n: g.getFullYear() * 53 + n, dom };
  }
  // tre missioni della settimana, mescolate sempre allo stesso modo (stesse sui due telefoni)
  function missioniDi(s) {
    let x = Math.imul(s.n, 2654435761) >>> 0;
    const caso = () => (x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296;
    const l = MISSIONI.slice();
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return l.slice(0, 3);
  }
  const perId = id => MISSIONI.find(m => m.id === id);

  // ---- i cuori ----
  function cuori() {
    let fatti = 0;
    for (const k of Object.keys(Dati.mappa("fatte"))) { const m = perId(k.split(":")[1]); if (m) fatti += m.cuori; }
    const spesi = { lui: 0, lei: 0 };
    for (const b of Object.values(Dati.mappa("buoni"))) if (b.come === "cuori" && spesi[b.di] != null) spesi[b.di] += b.costo || 0;
    return { lui: fatti - spesi.lui, lei: fatti - spesi.lei, fatti };
  }
  const altro = chi => chi === "lui" ? "lei" : "lui";
  const quandoBreve = t => { const d = new Date(t); return ["dom", "lun", "mar", "mer", "gio", "ven", "sab"][d.getDay()] + " " + d.getDate(); };

  function disegnaCuori() {
    const c = cuori(), io = Dati.io();
    const box = $("#cuoriConto");
    const una = chi => '<span class="' + chi + (io === chi ? " mio" : "") + '"><b></b> <i></i></span>';
    if (!box.firstChild) box.innerHTML = una("lui") + una("lei");
    for (const chi of ["lui", "lei"]) {
      const s = box.querySelector("." + chi); s.classList.toggle("mio", io === chi);
      s.querySelector("b").textContent = "❤ " + c[chi].toLocaleString("it-IT"); s.querySelector("i").textContent = App.nome(chi) + (io === chi ? " (tu)" : "");
    }
  }

  // ---- missioni ----
  const listaM = $("#listaMissioni");
  function disegnaMissioni() {
    const s = settimana(), fatte = Dati.mappa("fatte");
    $("#missScade").textContent = "fino a domenica " + s.dom.getDate();
    const ms = missioniDi(s);
    if (listaM.children.length !== 3 || listaM.dataset.s !== s.k) {
      listaM.dataset.s = s.k; listaM.innerHTML = "";
      ms.forEach(m => {
        const li = document.createElement("li"); li.dataset.k = s.k + ":" + m.id;
        li.innerHTML = '<span class="m-emoji"></span><span class="m-testo"><b></b><small></small></span><button type="button"></button>';
        li.querySelector(".m-emoji").textContent = m.emoji; li.querySelector("b").textContent = m.testo;
        listaM.appendChild(li);
      });
    }
    let n = 0;
    ms.forEach((m, i) => {
      const li = listaM.children[i], f = fatte[li.dataset.k];
      li.classList.toggle("fatta", !!f); if (f) n++;
      li.querySelector("small").textContent = f ? "✔ Fatta" + (f.chi ? " · segnata da " + App.nome(f.chi) : "") + (f.quando ? " · " + quandoBreve(f.quando) : "") + " · +" + m.cuori + " ❤ a tutti e due" : "+" + m.cuori + " ❤ a tutti e due";
      li.querySelector("button").textContent = f ? "↩" : "Fatta ✔";
      li.querySelector("button").setAttribute("aria-label", f ? "Annulla: non fatta" : "Segna fatta");
    });
    const tot = Object.keys(fatte).length;
    $("#missNota").textContent = n === 3 ? "Tutte e tre fatte questa settimana 🎉 Lunedì arrivano le nuove." : tot ? "Missioni fatte finora: " + tot + ". Ogni lunedì arrivano tre missioni nuove." : "Ogni lunedì arrivano tre missioni nuove. Quando ne fate una, toccate «Fatta».";
  }
  listaM.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const li = b.closest("li"), k = li.dataset.k, m = perId(k.split(":")[1]);
    if (Dati.mappa("fatte")[k]) {
      if (!confirm("Segnarla di nuovo «da fare»? Tornano indietro " + m.cuori + " ❤ a testa.")) return;
      Dati.cambiaMappa("fatte", k, null); App.vibra(); return;
    }
    Dati.cambiaMappa("fatte", k, { chi: Dati.io() || null, quando: true });
    li.classList.remove("batte"); void li.offsetWidth; li.classList.add("batte");
    App.vibra(30); App.avviso("Missione fatta! +" + m.cuori + " ❤ a tutti e due");
  });

  // ---- buoni ----
  const listaB = $("#listaBuoni");
  const righeB = new Map();
  function disegnaBuoni() {
    const buoni = Dati.mappa("buoni"), io = Dati.io();
    const ordine = Object.entries(buoni).sort(([, a], [, b]) => (!!a.usato - !!b.usato) || (b.quando || 0) - (a.quando || 0));
    for (const [id, li] of righeB) if (!buoni[id]) { li.remove(); righeB.delete(id); }
    ordine.forEach(([id, b]) => {
      let li = righeB.get(id);
      if (!li) {
        li = document.createElement("li"); li.dataset.id = id;
        li.innerHTML = '<span class="b-emoji"></span><span class="b-testo"><b></b><small></small></span><button type="button">Usa</button>';
        righeB.set(id, li);
      }
      li.className = "buono " + b.di + (b.usato ? " usato" : "");
      li.querySelector(".b-emoji").textContent = b.emoji || "🎟️";
      li.querySelector("b").textContent = b.titolo;
      li.querySelector("small").textContent = "Di " + App.nome(b.di) + " · " + (b.come === "cuori" ? "comprato con " + b.costo + " ❤" : "regalo di " + App.nome(b.da))
        + (b.usato ? " · usato " + quandoBreve(b.usato) : " · lo mantiene " + App.nome(b.da));
      li.querySelector("button").hidden = !!b.usato || !!(io && io !== b.di);   // lo usa solo chi lo ha
      listaB.appendChild(li);   // in ordine: prima quelli da usare
    });
    $("#vuotoBuoni").hidden = ordine.length > 0;
  }
  listaB.addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    const id = t.closest("li").dataset.id, b = Dati.mappa("buoni")[id];
    if (!b || !confirm("Usare adesso il buono «" + b.titolo + "»?")) return;
    Dati.cambiaMappa("buoni", id, Object.assign({}, b, { usato: true }));
    App.vibra(30); App.avviso("Buono usato! Ora tocca a " + App.nome(b.da) + " 😉");
  });

  // ---- nuovo buono: per chi, come (regalo o cuori), quale ----
  const cat = $("#fBuoCatalogo");
  BUONI.forEach((b, i) => {
    const t = document.createElement("button"); t.type = "button"; t.dataset.i = i;
    t.innerHTML = '<span></span><b></b><small></small>';
    t.firstChild.textContent = b.emoji; t.querySelector("b").textContent = b.titolo; t.querySelector("small").textContent = b.costo + " ❤";
    cat.appendChild(t);
  });
  let scelto = null;
  const perChi = () => App.pillolaScelta($("#fBuoChi"), "chi"), come = () => App.pillolaScelta($("#fBuoCome"), "come");
  function costoOra() { return scelto != null ? BUONI[scelto].costo : Math.max(5, Math.round(+$("#fBuoCosto").value || 0)); }
  function aggiornaModulo() {
    const chi = perChi(), c = cuori()[chi], conCuori = come() === "cuori";
    $("#fBuoCuori").textContent = "❤ Coi cuori di " + App.nome(chi) + " (" + c + ")";
    $("#fBuoCome").querySelector('[data-come="regalo"]').textContent = "🎁 Regalo di " + App.nome(altro(chi));
    cat.classList.toggle("con-cuori", conCuori);
    $("#fBuoCosto").hidden = !conCuori;
    const v = $("#fBuoVai"), manca = conCuori ? costoOra() - c : 0;
    v.disabled = manca > 0;
    v.textContent = manca > 0 ? "Servono altri " + manca + " ❤" : conCuori ? "Compra il buono per " + costoOra() + " ❤" : "Regala il buono a " + App.nome(chi);
  }
  App.pillole($("#fBuoChi"), aggiornaModulo);
  App.pillole($("#fBuoCome"), aggiornaModulo);
  cat.addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    scelto = +t.dataset.i; $("#fBuoTesto").value = "";
    cat.querySelectorAll("button").forEach(x => x.classList.toggle("si", x === t)); App.vibra(); aggiornaModulo();
  });
  $("#fBuoTesto").addEventListener("input", () => { if ($("#fBuoTesto").value) { scelto = null; cat.querySelectorAll(".si").forEach(x => x.classList.remove("si")); } aggiornaModulo(); });
  $("#fBuoCosto").addEventListener("input", aggiornaModulo);
  $("#nuovoBuono").addEventListener("click", () => {
    scelto = null; cat.querySelectorAll(".si").forEach(x => x.classList.remove("si")); $("#fBuoTesto").value = ""; $("#fBuoCosto").value = 20;
    const io = Dati.io();
    App.pillolaSu($("#fBuoChi"), "chi", io ? altro(io) : "lei");   // di solito si regala all'altro
    App.pillolaSu($("#fBuoCome"), "come", "regalo");
    aggiornaModulo(); App.apri("#fBuono");
  });
  $("#fBuono").addEventListener("submit", e => {
    e.preventDefault();
    const testo = $("#fBuoTesto").value.trim();
    if (scelto == null && !testo) { App.avviso("Scegli un buono o scrivilo tu"); return; }
    const b = scelto != null ? BUONI[scelto] : { emoji: "🎟️", titolo: testo[0].toUpperCase() + testo.slice(1), costo: costoOra() };
    const chi = perChi(), conCuori = come() === "cuori";
    if (conCuori && cuori()[chi] < b.costo) return;
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    Dati.cambiaMappa("buoni", id, { titolo: b.titolo, emoji: b.emoji, di: chi, da: altro(chi), come: conCuori ? "cuori" : "regalo", costo: conCuori ? b.costo : 0, usato: false, quando: true });
    App.chiudi(); App.vibra(30);
    App.avviso(conCuori ? "Buono comprato 🎟️ ora " + App.nome(altro(chi)) + " deve mantenerlo" : "Buono regalato a " + App.nome(chi) + " 🎁");
  });

  App.linguette($("#sceltaGioco"));
  function tutto() { disegnaCuori(); disegnaMissioni(); disegnaBuoni(); }
  Dati.ascolta(cosa => {
    if (cosa === "fatte") { disegnaMissioni(); disegnaCuori(); }
    else if (cosa === "buoni") { disegnaBuoni(); disegnaCuori(); }
    else if (cosa === "tutto" || cosa === "nomi" || cosa === "coppia") tutto();
  });
  App.allaVista.push(v => { if (v === "gioco") disegnaMissioni(); });   // magari è cominciata una settimana nuova
  App.gioco = { settimana, missioniDi, cuori, perId };
  tutto();
})();
