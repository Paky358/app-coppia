// DESIDERI — la lista di lui e di lei, coi cuoricini e il link del negozio.
(function () {
  const $ = App.$;
  const lista = $("#listaDesideri");
  const righe = new Map();   // id -> <li>
  let chi = "tutti", aperto = null, inModifica = null, ultimoChi = "lei", fotoNuova;

  const negozio = link => { try { return new URL(link).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };
  // i cuoricini (quanto lo desidera): 3 icone, le prime n piene
  const CU = '<svg class="cu"><use href="#i-cuore"/></svg>';
  const cuori = (box, n) => { box.innerHTML = '<span class="cuoricini">' + CU.repeat(3) + "</span>"; box.firstChild.querySelectorAll(".cu").forEach((s, i) => s.classList.toggle("pieno", i < n)); };
  // prende il primo indirizzo web da un testo (quando si condivide arriva spesso «Guarda questo! https://…»)
  const trovaLink = t => { const m = String(t || "").match(/https?:\/\/[^\s<>"']+/i); return m ? m[0] : ""; };
  // prova a capire il nome dal link (es. amazon.it/Borsa-Tracolla-Donna/dp/… → «Borsa tracolla donna»)
  function nomeDalLink(link) {
    let u; try { u = new URL(link); } catch (e) { return ""; }
    const pezzi = u.pathname.split("/").map(p => { try { return decodeURIComponent(p); } catch (e) { return p; } })
      .map(p => p.replace(/\.(html?|php|aspx?)$/i, ""))
      .filter(p => /[a-zà-ù]{3}/i.test(p) && /[-_ ]/.test(p) && !/^[A-Z0-9]{8,}$/.test(p));
    if (!pezzi.length) return "";
    let n = pezzi.sort((a, b) => b.length - a.length)[0].replace(/[-_+]+/g, " ").replace(/\b\d{5,}\b/g, "").replace(/\s+/g, " ").trim();
    if (n.length > 60) n = n.slice(0, 60).replace(/\s\S*$/, "");
    return n ? n[0].toUpperCase() + n.slice(1).toLowerCase() : "";
  }

  // «preso di nascosto»: chi compra il desiderio dell'altro lo segna preso, ma chi lo desidera non lo vede
  // finché non si tocca «Regalato». (Senza collegamento non si sa chi tiene il telefono: si vede tutto, col 🤫.)
  const segreto = d => !!(d.preso && d.presoDa && d.presoDa !== d.di && !d.svelato);
  const presoQui = d => !!d.preso && !(segreto(d) && Dati.io() === d.di);

  // ---- una riga della lista: si crea una volta e poi si aggiorna solo lei ----
  function disegna(d) {
    let li = righe.get(d.id);
    if (!li) {
      li = document.createElement("li"); li.className = "des"; li.tabIndex = 0; li.dataset.id = d.id;
      li.innerHTML = '<div class="des-foto"></div><div class="des-testo"><div class="des-chi"></div><div class="des-nome"></div><div class="des-riga"></div></div><span class="des-preso-etichetta">Preso</span>';
      righe.set(d.id, li);
    }
    const foto = li.querySelector(".des-foto");
    if (d.foto) { if (!foto.firstChild || foto.firstChild.src !== d.foto) foto.innerHTML = '<img alt="">', foto.firstChild.src = d.foto; }
    else if (!foto.querySelector("svg")) foto.innerHTML = '<svg class="ic"><use href="#i-desideri"/></svg>';
    li.dataset.di = d.di;
    const c = li.querySelector(".des-chi"); c.className = "des-chi " + d.di; c.innerHTML = "Desiderio di <b></b>"; c.lastChild.textContent = App.nome(d.di);
    li.querySelector(".des-nome").textContent = d.nome;
    const riga = li.querySelector(".des-riga"); cuori(riga, d.cuori); if (d.link) riga.append("  ·  " + negozio(d.link));
    const preso = presoQui(d), et = li.querySelector(".des-preso-etichetta");
    li.classList.toggle("preso", preso);
    et.hidden = !preso; et.textContent = segreto(d) ? "🤫 Sorpresa" : "Preso";
    li.hidden = !(chi === "tutti" || chi === d.di);
    return li;
  }
  function tutto() {
    righe.forEach(li => li.remove()); righe.clear();
    lista.append(...Dati.desideri.tutti().map(disegna));
    vuoti();
  }
  function vuoti() { $("#vuotoDesideri").hidden = [...righe.values()].some(li => !li.hidden); lista.hidden = !$("#vuotoDesideri").hidden; }

  Dati.ascolta((cosa, id) => {
    if (cosa === "tutto" || cosa === "nomi") return tutto();
    if (cosa !== "desideri") return;
    const d = Dati.desideri.uno(id);
    if (!d) { const li = righe.get(id); if (li) li.remove(); righe.delete(id); }
    else if (righe.has(id)) disegna(d);
    else lista.prepend(disegna(d));
    vuoti();
    if (aperto === id) d ? riempiDettaglio(d) : App.chiudi();
  });

  App.pillole($("#sceltaChi"), b => {
    chi = b.dataset.chi;
    righe.forEach((li, id) => { const d = Dati.desideri.uno(id); li.hidden = !(chi === "tutti" || chi === d.di); });
    vuoti(); lista.scrollTop = 0;
  });

  // ---- dettaglio ----
  function riempiDettaglio(d) {
    $("#dTitolo").textContent = d.nome;
    const preso = presoQui(d);
    $("#dChi").textContent = "Desiderio di " + App.nome(d.di) + (!preso ? "" : segreto(d)
      ? " · preso di nascosto 🤫 " + App.nome(d.di) + " non lo vede" : " · preso ✔");
    cuori($("#dCuori"), d.cuori);
    $("#dNegozio").textContent = d.link ? negozio(d.link) : "Nessun link salvato";
    $("#dFoto").hidden = !d.foto; if (d.foto) $("#dFoto").src = d.foto;
    $("#dApri").hidden = !d.link; if (d.link) $("#dApri").href = d.link;
    $("#dPreso").textContent = preso ? "↩ Annulla" : "✔ Preso";
    $("#dSvela").hidden = !(preso && segreto(d));
  }
  lista.addEventListener("click", e => {
    const li = e.target.closest(".des"); if (!li) return;
    aperto = li.dataset.id; riempiDettaglio(Dati.desideri.uno(aperto)); App.apri("#fDettaglio");
  });
  lista.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.classList.contains("des")) e.target.click(); });
  $("#dPreso").addEventListener("click", () => {
    const d = Dati.desideri.uno(aperto);
    if (presoQui(d)) { Dati.desideri.cambia(aperto, { preso: false, presoDa: null, svelato: false }); App.vibra(); App.avviso("Di nuovo da prendere"); return; }
    const da = Dati.io() || (d.di === "lui" ? "lei" : "lui");   // senza collegamento: lo prende l'altro
    Dati.desideri.cambia(aperto, { preso: true, presoDa: da, svelato: false });
    App.vibra(25);
    App.avviso(da !== d.di ? "Preso di nascosto 🤫 " + App.nome(d.di) + " non lo vede" : "Segnato come preso 🎉");
  });
  // dopo averlo regalato: adesso lo vedono tutti e due
  $("#dSvela").addEventListener("click", () => {
    const d = Dati.desideri.uno(aperto);
    Dati.desideri.cambia(aperto, { svelato: true }); App.vibra(25); App.avviso("Regalato 🎁 ora lo vede anche " + App.nome(d.di));
  });
  $("#dTogli").addEventListener("click", () => {
    if (!confirm("Togliere questo desiderio?")) return;
    const id = aperto; aperto = null; Dati.desideri.togli(id); App.chiudi(); App.avviso("Desiderio tolto");
  });
  $("#dModifica").addEventListener("click", () => apriModulo(Dati.desideri.uno(aperto)));

  // ---- aggiungere / modificare ----
  const fCuori = $("#fDesCuori");
  function mettiCuori(n) { fCuori.dataset.n = n; fCuori.querySelectorAll("button").forEach((b, i) => b.classList.toggle("on", i < n)); }
  fCuori.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    mettiCuori(+b.dataset.c); App.vibra();
    b.classList.add("batte"); setTimeout(() => b.classList.remove("batte"), 160);
  });
  App.pillole($("#fDesChi"));

  function apriModulo(d) {
    inModifica = d ? d.id : null; fotoNuova = undefined;
    $("#fDesTitolo").textContent = d ? "Modifica desiderio" : "Nuovo desiderio";
    $("#fDesSalva").textContent = d ? "Salva modifiche" : "Salva desiderio";
    App.pillolaSu($("#fDesChi"), "chi", d ? d.di : (chi !== "tutti" ? chi : (Dati.io() || ultimoChi)));
    $("#fDesLink").value = d ? d.link : ""; $("#fDesNome").value = d ? d.nome : "";
    mettiCuori(d ? d.cuori : 2);
    $("#fDesFotoAnteprima").hidden = !(d && d.foto); if (d && d.foto) $("#fDesFotoAnteprima").src = d.foto;
    $("#fDesFotoTesto").textContent = d && d.foto ? "📷 Cambia foto" : "📷 Aggiungi foto";
    $("#aiutoIncolla").hidden = true;
    App.apri("#fDesiderio");
  }
  $("#nuovoDesiderio").addEventListener("click", () => apriModulo(null));

  function mettiLink(testo) {
    const link = trovaLink(testo); if (!link) return false;
    $("#fDesLink").value = link;
    if (!$("#fDesNome").value.trim()) $("#fDesNome").value = nomeDalLink(link);
    $("#aiutoIncolla").hidden = true;
    return true;
  }
  // un link arrivato con «Condividi» da un negozio: si apre «Nuovo desiderio» già col link e, se c'è, il nome
  App.desiderioDaCondiviso = function (info) {
    App.vai("desideri");
    apriModulo(null);
    mettiLink(info.link);
    if (info.nome && !/^https?:/i.test(info.nome)) $("#fDesNome").value = info.nome;
  };
  $("#fDesLink").addEventListener("paste", e => { const t = e.clipboardData && e.clipboardData.getData("text"); if (t && mettiLink(t)) e.preventDefault(); });
  $("#fDesLink").addEventListener("change", e => mettiLink(e.target.value));
  $("#incolla").addEventListener("click", async () => {
    const aiuto = $("#aiutoIncolla");
    try {
      const t = await navigator.clipboard.readText();
      if (mettiLink(t)) { App.vibra(); return; }
      aiuto.textContent = "Negli appunti non c'è un link: copialo dal negozio e riprova.";
    } catch (e) {
      aiuto.textContent = "Tieni premuto nella casella del link e scegli «Incolla».";
      $("#fDesLink").focus();
    }
    aiuto.hidden = false;
  });

  // foto: rimpicciolita sul telefono (circa 30-60 kB) prima di salvarla
  $("#fDesFoto").addEventListener("change", e => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      const lato = 480, s = Math.min(1, lato / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      fotoNuova = c.toDataURL("image/jpeg", 0.75); URL.revokeObjectURL(url);
      $("#fDesFotoAnteprima").src = fotoNuova; $("#fDesFotoAnteprima").hidden = false; $("#fDesFotoTesto").textContent = "📷 Cambia foto";
    };
    img.onerror = () => App.avviso("Questa foto non si apre");
    img.src = url; e.target.value = "";
  });

  $("#fDesiderio").addEventListener("submit", e => {
    e.preventDefault();
    const link = trovaLink($("#fDesLink").value) || "";
    const nome = $("#fDesNome").value.trim() || nomeDalLink(link) || negozio(link);
    if (!nome) { App.avviso("Scrivi cos'è o incolla il link"); $("#fDesNome").focus(); return; }
    const campi = { di: App.pillolaScelta($("#fDesChi"), "chi"), nome, link, cuori: +fCuori.dataset.n || 1 };
    if (fotoNuova !== undefined) campi.foto = fotoNuova;
    ultimoChi = campi.di;
    if (inModifica) { Dati.desideri.cambia(inModifica, campi); App.avviso("Modifiche salvate"); }
    else {
      const d = Dati.desideri.aggiungi(Object.assign({ preso: false, foto: null }, campi));
      if (!d) return;
      if (chi !== "tutti" && chi !== d.di) $("#sceltaChi").querySelector('[data-chi="tutti"]').click();   // che si veda
      lista.scrollTop = 0; App.avviso("Desiderio salvato");
    }
    App.vibra(20); App.chiudi();
  });

  tutto();
})();
