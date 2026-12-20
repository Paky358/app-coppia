// BENVENUTO — la prima apertura (solo con Firebase). Prima ci si diverte, poi si entra:
//  0. «Come si chiama la tua metà?» (solo il nome; niente «maschio o femmina»)
//  1. il primo buono: «Me lo deve» (vale quando l'altro dice sì) o «Glielo regalo»; le idee in cima dipendono dal link
//     da cui si arriva (?per=lei = pubblicità alle ragazze, ?per=lui = ai ragazzi; senza, mischiate)
//     → con Google acceso qui si entra con Google (per non perdere il buono), poi nasce la coppia col buono dentro
//  2. «Fatto. Ora diglielo»: il biglietto e il messaggio pronto per WhatsApp, col link (#invito=CODICE)
//  3. «Ora tu»: foto, nome, colore e le cose da sapere (si può fare dopo; si riapre anche da «Oggi»)
// Chi arriva dal link salta tutto: entra e trova il biglietto che lo aspetta.
// A che punto si è sta sul telefono (coppia.benvenuto): se Google apre la pagina intera e poi torna, si riprende da lì.
(function () {
  if (!Dati.nube) return;
  const $ = App.$, box = $("#benvenuto"), G = () => App.gioco;
  const SCATOLA = ["bvAttesa", "bvGoogle", "bvInvito", "bvEntra"], PASSI = ["bvNome", "bvBuono", "bvDiglielo", "bvProfilo"];
  const CHIAVE = "coppia.benvenuto";
  let B = {};
  try { B = JSON.parse(localStorage.getItem(CHIAVE) || "{}") || {}; } catch (e) {}
  const per = (location.search.match(/[?&]per=(lei|lui)\b/) || [])[1];
  if (per) B.per = per;
  B = Object.assign({ passo: 0, altro: "", verso: "deve", idea: null, scritto: "" }, B);
  function salva() { try { localStorage.setItem(CHIAVE, JSON.stringify(B)); } catch (e) {} }
  function fine() { B = { passo: 0, altro: "", verso: "deve", idea: null, scritto: "" }; try { localStorage.removeItem(CHIAVE); } catch (e) {} }
  const altroDi = chi => chi === "lui" ? "lei" : "lui";
  const maiuscola = v => v ? v[0].toUpperCase() + v.slice(1) : v;
  let creando = false, profiloDopo = false;

  // ---- quale pannello si vede ----
  function mostra(id) {
    box.hidden = false;
    const passo = PASSI.includes(id);
    box.classList.toggle("a-passi", passo); box.dataset.passo = passo ? id : "";
    $(".bv-scatola").hidden = passo;
    SCATOLA.concat(PASSI).forEach(p => { $("#" + p).hidden = p !== id; });
    const el = $("#" + id); if (el.scrollTo) el.scrollTo(0, 0);
  }
  const visibile = () => box.hidden ? null : SCATOLA.concat(PASSI).find(p => !$("#" + p).hidden);
  function errore(id, testo) { const e = $(id); e.textContent = testo || ""; e.hidden = !testo; }
  async function occupato(tasto, testo, f) {
    const prima = tasto.textContent; tasto.disabled = true; tasto.textContent = testo;
    try { await f(); } finally { tasto.disabled = false; tasto.textContent = prima; }
  }

  // ---- 0. il nome della tua metà ----
  function passo0() {
    $("#bvAltroNome").value = B.altro || "";
    $("#bvGiaAccount").hidden = !(Dati.google && Dati.stato() === "da-entrare");
    mostra("bvNome");
  }
  $("#bvNome").addEventListener("submit", e => {
    e.preventDefault();
    const n = $("#bvAltroNome").value.trim();
    if (!n) { App.avviso("Scrivi il suo nome"); $("#bvAltroNome").focus(); return; }
    $("#bvAltroNome").blur();
    B.altro = maiuscola(n); B.passo = 1; salva(); App.vibra(); passo1();
  });
  $("#bvHoInvito").addEventListener("click", () => { errore("#bvEntraErrore", ""); mostra("bvEntra"); setTimeout(() => $("#bvCodiceScritto").focus(), 50); });
  $("#bvEntraIndietro").addEventListener("click", () => riparti());
  $("#bvEntraAccount").addEventListener("click", () => google(false));

  // ---- 1. il primo buono ----
  let pagina = 0;
  // quali idee prima: «me lo deve» con la lista di chi arriva; «glielo regalo» con quella dell'altro
  const lista = () => !B.per ? "" : B.verso === "deve" ? B.per : altroDi(B.per);
  function passo1() {
    App.pillolaSu($("#bvVerso"), "verso", B.verso);
    const t = $("#bvBuonoTitolo"), em = document.createElement("em");
    t.textContent = "";
    if (B.verso === "deve") { t.append("Scegli il primo buono che "); em.textContent = B.altro + " ti deve"; }
    else { t.append("Scegli il primo buono da "); em.textContent = "regalare a " + B.altro; }
    t.append(em, ".");
    $("#bvBuonoSotto").textContent = B.verso === "deve" ? "Lo trova appena entra. E non può far finta di niente." : "Lo trova appena entra, pronto da usare quando vuole.";
    $("#bvScrivo").value = B.scritto || "";
    idee(); errore("#bvBuonoErrore", ""); mostra("bvBuono");
  }
  function idee() {
    const tutte = G().ideeBenvenuto(lista()), quante = Math.min(4, tutte.length), inizio = (pagina * 4) % tutte.length;
    const qui = []; for (let i = 0; i < quante; i++) qui.push(tutte[(inizio + i) % tutte.length]);
    if (B.idea !== "scrivo" && !qui.some(x => x.titolo === B.idea)) B.idea = qui[0].titolo;
    const c = $("#bvIdee"); c.textContent = "";
    qui.concat([{ emoji: "✍️", titolo: "Lo scrivo io", sotto: "Quello che vuoi tu", scrivo: true }]).forEach(x => {
      const b = document.createElement("button"); b.type = "button"; b.className = "idea"; b.setAttribute("role", "radio");
      b.dataset.v = x.scrivo ? "scrivo" : x.titolo;
      b.innerHTML = '<span class="e"></span><span class="t"><b></b><small></small></span><i class="segno"></i>';
      b.querySelector(".e").textContent = x.emoji; b.querySelector("b").textContent = x.titolo; b.querySelector("small").textContent = x.sotto;
      c.appendChild(b);
    });
    segna();
    $("#bvAltre").hidden = tutte.length <= 4;
  }
  function segna() {
    $("#bvIdee").querySelectorAll(".idea").forEach(b => { const si = b.dataset.v === B.idea; b.classList.toggle("si", si); b.setAttribute("aria-checked", si); });
    $("#bvScrivo").hidden = B.idea !== "scrivo";
  }
  $("#bvIdee").addEventListener("click", e => {
    const b = e.target.closest(".idea"); if (!b || b.dataset.v === B.idea) return;
    B.idea = b.dataset.v; salva(); segna(); App.vibra(); errore("#bvBuonoErrore", "");
    if (B.idea === "scrivo") setTimeout(() => $("#bvScrivo").focus(), 30);
  });
  $("#bvScrivo").addEventListener("input", () => { B.scritto = $("#bvScrivo").value; salva(); });
  $("#bvAltre").addEventListener("click", () => { pagina++; idee(); App.vibra(); });
  App.pillole($("#bvVerso"), b => { if (b.dataset.verso === B.verso) return; B.verso = b.dataset.verso; pagina = 0; if (B.idea !== "scrivo") B.idea = null; salva(); passo1(); App.vibra(); });
  $("#bvBuono").querySelector(".bv-indietro").addEventListener("click", () => { B.passo = 0; salva(); passo0(); });

  $("#bvQuesto").addEventListener("click", () => {
    let titolo, emoji = "🎟️", frase = "";
    if (B.idea === "scrivo") {
      const v = $("#bvScrivo").value.trim();
      if (!v) { errore("#bvBuonoErrore", "Scrivi il tuo buono, o scegline uno"); $("#bvScrivo").focus(); return; }
      titolo = maiuscola(v);
    } else {
      const x = G().IDEE.find(i => i.titolo === B.idea); if (!x) return;
      titolo = x.titolo; emoji = x.emoji; frase = x.frase;
    }
    Object.assign(B, { titolo, emoji, frase, pendente: true }); salva(); App.vibra(25);
    continua();
  });
  function continua() {
    const s = Dati.stato();
    if (s === "da-entrare") return google(true);
    if (s === "senza-coppia") return crea();
    if (s === "senza-rete" || s === "errore-accesso") { B.pendente = false; salva(); return errore("#bvBuonoErrore", "Serve internet per salvare il buono: collegati e riprova."); }
    // «accesso»: quando l'app è pronta si continua da sola
    mostra("bvAttesa"); $("#bvAttesaTesto").textContent = "Preparo il vostro buono…"; $("#bvRiprova").hidden = true;
  }

  // ---- entrare con Google (solo se è acceso): dopo la scelta del buono, o «Hai già un account?» ----
  function google(perBuono) {
    $("#bvGoogleTitolo").textContent = perBuono ? "Salvalo con Google." : "Noi due";
    $("#bvGoogleTesto").textContent = perBuono ? "Così il buono e la vostra coppia restano tuoi, anche se cambi telefono."
      : "Entra con il tuo account Google: la coppia resta legata a te, anche se cambi telefono.";
    errore("#bvGoogleErrore", ""); mostra("bvGoogle");
  }
  $("#bvGoogleIndietro").addEventListener("click", () => { B.pendente = false; B.entraSubito = false; salva(); riparti(); });

  // ---- nasce la coppia, col primo buono già dentro ----
  async function crea() {
    if (creando) return; creando = true;
    mostra("bvAttesa"); $("#bvAttesaTesto").textContent = "Preparo il vostro buono…"; $("#bvRiprova").hidden = true;
    const io = B.per === "lei" ? "lei" : "lui", al = altroDi(io);   // «lui»/«lei» qui sono solo i due posti della coppia: le scritte usano i nomi
    const a = Dati.account && Dati.account();
    const nomi = { [io]: (a && a.nome) || "", [al]: B.altro || "" };
    const buono = B.verso === "deve"
      ? { tipo: "regalo", titolo: B.titolo, emoji: B.emoji, di: io, da: al, usato: false, stato: "chiesto", quando: true }
      : { tipo: "regalo", titolo: B.titolo, emoji: B.emoji, di: al, da: io, usato: false, quando: true };
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    try {
      B.codice = await Dati.creaCoppia(io, nomi, { buoni: { [id]: buono }, colori: { lui: "blu", lei: "viola" } });
      Object.assign(B, { io, passo: 2, pendente: false, mandato: false }); salva();
      creando = false; App.vibra(30); passo2();
    } catch (e) {
      console.error(e); creando = false; B.pendente = false; salva();
      passo1(); errore("#bvBuonoErrore", "Non ci sono riuscito: controlla la connessione e riprova.");
    }
  }

  // ---- il messaggio da mandare (anche da «Oggi», per ricordarglielo) ----
  function messaggio(b, codice) {
    const link = location.origin + location.pathname + (codice ? "#invito=" + codice : "");
    const testo = b.verso === "patto" ? "Ti ho proposto un patto: «" + b.titolo + "» in cambio di «" + b.titolo2 + "» 🤝 Entra qui e dimmi di sì"
      : b.verso === "deve" ? "Guarda che mi devi già " + (b.frase || "un buono: «" + b.titolo + "»") + " 😏 Entra qui e dimmi di sì"
      : "Ti ho regalato un buono: «" + b.titolo + "» 🎁 Entra qui per prenderlo";
    return { testo, link };
  }
  function whatsapp(m) { App.vibra(); window.open("https://wa.me/?text=" + encodeURIComponent(m.testo + ": " + m.link), "_blank", "noopener"); }
  async function copia(m) {
    try { await navigator.clipboard.writeText(m.testo + ": " + m.link); App.avviso("Copiato: incollalo in un messaggio"); return true; }
    catch (e) { App.avviso("Non riesco a copiare: usa «Mandaglielo»"); return false; }
  }
  // da «Oggi»: ricordare all'altro un buono che aspetta il suo sì
  function ricorda(b) {
    const G2 = G(), x = G2.IDEE.find(i => i.titolo === b.titolo);
    const m = G2.tipo(b) === "patto" ? messaggio({ verso: "patto", titolo: b.titolo1, titolo2: b.titolo2 }, Dati.codice())
      : messaggio({ verso: G2.chiesto(b) ? "deve" : "regalo", titolo: b.titolo, frase: x && x.frase }, Dati.codice());
    whatsapp(m);
  }

  // ---- 2. diglielo ----
  function passo2() {
    const io = B.io || Dati.io() || "lui", al = altroDi(io), n = B.altro || App.nome(al), deve = B.verso === "deve";
    $("#bvDigSotto").textContent = deve ? "Vale appena " + n + " entra e dice sì." : n + " lo trova appena entra.";
    const big = App.biglietto({ chi: deve ? io : al, titolo: B.titolo, emoji: B.emoji,
      righe: deve ? [["Per ", "te"], ["Lo mantiene ", n]] : [["Per ", n], ["Lo mantieni ", "tu"]], timbro: deve ? "Aspetta il suo sì" : "" });
    big.classList.add("arriva");
    $("#bvBiglietto").textContent = ""; $("#bvBiglietto").appendChild(big);
    $("#bvFumetto span").textContent = messaggio(B, B.codice).testo;
    tastiManda(); mostra("bvDiglielo");
  }
  function tastiManda() {
    $("#bvWhatsApp").textContent = B.mandato ? "Avanti" : "Mandaglielo su WhatsApp";
    $("#bvCopia").textContent = B.mandato ? "Mandaglielo di nuovo" : "Copia il link";
    $("#bvDopoRiga").hidden = !!B.mandato;
  }
  const mandato = () => { B.mandato = true; salva(); tastiManda(); };
  $("#bvWhatsApp").addEventListener("click", () => {
    if (B.mandato) return passo3();
    whatsapp(messaggio(B, B.codice)); mandato();
  });
  $("#bvCopia").addEventListener("click", async () => {
    if (B.mandato) return whatsapp(messaggio(B, B.codice));
    if (await copia(messaggio(B, B.codice))) mandato();
  });
  $("#bvDopoManda").addEventListener("click", () => passo3());

  // ---- 3. ora tu (e più tardi «il tuo profilo», da «Oggi») ----
  function passo3() { B.passo = 3; salva(); App.vibra(); profilo(false); }
  const COLORI = ["giallo", "arancio", "rosso", "rosa", "viola", "blu", "azzurro", "turchese", "verde", "caramello"];
  COLORI.forEach(x => {
    const b = document.createElement("button"); b.type = "button"; b.dataset.colore = x;
    b.style.setProperty("--c", "var(--" + x + "-luce)"); b.style.setProperty("--c2", "var(--" + x + "-scuro)");
    b.setAttribute("aria-label", x); $("#bvColori").appendChild(b);
  });
  const mio = () => B.io && B.passo >= 2 ? B.io : Dati.io();
  $("#bvColori").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.classList.contains("si") || !mio()) return;
    Dati.cambiaColore(mio(), b.dataset.colore); App.pillolaSu($("#bvColori"), "colore", b.dataset.colore); App.vibra();
  });
  const VOCI = () => App.scheda.GRUPPI.flatMap(g => g[2]);
  const ETI = { colore: "Colore preferito", pizza: "Pizza preferita", nonSopporta: "Non sopporto" };
  const scheda = () => Object.assign({}, Dati.mappa("schede")[mio()]);
  function profilo(dopo) {
    const io = mio(); if (!io) return;
    profiloDopo = !!dopo;
    $("#bvProPassi").hidden = profiloDopo;
    const t = $("#bvProTitolo"), em = document.createElement("em"); t.textContent = "";
    if (dopo) { t.append("Il tuo "); em.textContent = "profilo"; } else { t.append("Ora "); em.textContent = "tu"; }
    t.append(em, ".");
    $("#bvProSotto").textContent = "Così " + (B.altro || App.nome(altroDi(io))) + " sa sempre cosa regalarti.";
    const a = Dati.account && Dati.account();
    $("#bvMioNome").value = (Dati.nomi()[io] || "").trim() || (a && a.nome) || "";
    $("#bvFaccia").className = "faccia " + io; App.riempiFaccia($("#bvFaccia"), io); iniziale();
    App.pillolaSu($("#bvColori"), "colore", Dati.colori()[io]);
    voci(); $("#bvVoceScrivi").hidden = true;
    $("#bvEntraApp").textContent = dopo ? "Salva" : "Entra nell'app";
    $("#bvDopo").textContent = dopo ? "Chiudi" : "Inserisci dopo";
    mostra("bvProfilo");
  }
  // senza foto, la faccia mostra l'iniziale del nome che si sta scrivendo
  function iniziale() {
    const f = $("#bvFaccia"); if (f.dataset.src) return;
    f.textContent = ($("#bvMioNome").value.trim()[0] || "♥").toUpperCase();
  }
  $("#bvMioNome").addEventListener("input", iniziale);
  function voci() {
    const s = scheda(), c = $("#bvVoci"), V = VOCI(); c.textContent = "";
    const chip = (t, v, k) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "voce " + (v ? "si" : "piu"); b.dataset.k = k;
      b.textContent = t; if (v) { const x = document.createElement("b"); x.textContent = v; b.appendChild(x); }
      c.appendChild(b);
    };
    V.forEach(([k, leggi]) => chip(ETI[k] || leggi, s[k], k));
    Object.keys(s).filter(k => /^x/.test(k) && s[k] && s[k].n).sort().forEach(k => chip(s[k].n, s[k].v, k));
    chip("Altro", "", "altro");
    $("#bvQuante").textContent = V.filter(v => s[v[0]]).length + " su " + V.length;
  }
  let voceK = null;
  $("#bvVoci").addEventListener("click", e => {
    const b = e.target.closest(".voce"); if (!b) return;
    voceK = b.dataset.k; const s = scheda(), v = VOCI().find(x => x[0] === voceK);
    const nome = $("#bvVoceNome"), val = $("#bvVoce");
    nome.hidden = voceK !== "altro"; nome.value = "";
    if (voceK === "altro") { $("#bvVoceEt").textContent = "Un'altra cosa da sapere di te"; val.placeholder = "Es. pistacchio"; val.value = ""; }
    else if (/^x/.test(voceK)) { $("#bvVoceEt").textContent = s[voceK].n; val.placeholder = ""; val.value = s[voceK].v || ""; }
    else { $("#bvVoceEt").textContent = v[2]; val.placeholder = "Es. " + v[3]; val.value = s[voceK] || ""; }
    $("#bvVoci").querySelectorAll(".voce").forEach(x => x.classList.toggle("ora", x === b));
    $("#bvVoceScrivi").hidden = false;
    (voceK === "altro" ? nome : val).focus();
    $("#bvVoceScrivi").scrollIntoView({ block: "nearest" });
  });
  $("#bvVoceScrivi").addEventListener("submit", e => {
    e.preventDefault();
    const io = mio(), s = scheda(); delete s.quando;
    const prima = JSON.stringify(s), v = $("#bvVoce").value.trim();
    if (voceK === "altro") { const n = $("#bvVoceNome").value.trim(); if (n && v) s["x" + Date.now().toString(36)] = { n: maiuscola(n), v }; }
    else if (/^x/.test(voceK)) { if (v) s[voceK] = Object.assign({}, s[voceK], { v }); else delete s[voceK]; }
    else if (voceK) { if (v) s[voceK] = v; else delete s[voceK]; }
    if (JSON.stringify(s) !== prima) { s.quando = true; Dati.cambiaMappa("schede", io, s); App.vibra(); }
    $("#bvVoceScrivi").hidden = true; voceK = null; voci();
  });
  // la foto: piccola (192 px, pochi KB) così sta nel foglio della coppia
  function piccola(file) {
    return new Promise((ok, no) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const L = 192, c = document.createElement("canvas"); c.width = c.height = L;
        const m = Math.min(img.naturalWidth, img.naturalHeight);
        c.getContext("2d").drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, L, L);
        URL.revokeObjectURL(url);
        let q = .85, s = c.toDataURL("image/jpeg", q);
        while (s.length > 60000 && q > .4) { q -= .15; s = c.toDataURL("image/jpeg", q); }
        ok(s);
      };
      img.onerror = () => { URL.revokeObjectURL(url); no(new Error("foto")); };
      img.src = url;
    });
  }
  $("#bvFoto").addEventListener("change", async () => {
    const f = $("#bvFoto").files[0]; $("#bvFoto").value = ""; if (!f) return;
    try {
      const src = await piccola(f), io = mio();
      Dati.cambiaMappa("foto", io, { src, quando: true });
      App.riempiFaccia($("#bvFaccia"), io); App.vibra(25);
    } catch (e) { App.avviso("Questa foto non riesco ad aprirla: provane un'altra"); }
  });
  function chiudiProfilo(conNome) {
    if (!$("#bvVoceScrivi").hidden) $("#bvVoceScrivi").requestSubmit();
    const io = mio(), n = maiuscola($("#bvMioNome").value.trim());
    if (!n && conNome) { App.avviso("Scrivi il tuo nome: il resto lo metti quando vuoi"); $("#bvMioNome").focus(); return; }
    if (n && n !== Dati.nomi()[io]) Dati.cambiaNomi({ [io]: n });
    const primaVolta = !profiloDopo;
    if (primaVolta) fine();
    profiloDopo = false; box.hidden = true; App.vibra(25);
    if (primaVolta) App.avviso("Ecco la vostra app 💞");
    aggiornaFuori();
  }
  $("#bvEntraApp").addEventListener("click", () => chiudiProfilo(true));
  $("#bvDopo").addEventListener("click", () => chiudiProfilo(!profiloDopo));

  // ---- chi arriva col link (#invito=CODICE): entra subito ----
  function invitoPannello(s) {
    $("#bvInvitoCodice").textContent = B.invito;
    $("#bvInvitoTasto").textContent = s === "da-entrare" ? "Entra con Google" : "Entra";
    errore("#bvInvitoErrore", ""); mostra("bvInvito");
  }
  async function entraCol(codice, dove) {
    const c = codice; B.invito = null; B.entraSubito = false; salva();
    try { await Dati.entra(c); fine(); App.vibra(30); App.avviso("Collegati! 💞"); }
    catch (err) {
      errore(dove || (visibile() === "bvEntra" ? "#bvEntraErrore" : "#bvInvitoErrore"), App.accesso.testoErrore(err));
      if (err.message !== "codice-sbagliato" && err.message !== "codice-corto" && visibile() !== "bvEntra") { B.invito = c; salva(); }
    }
  }
  $("#bvInvitoTasto").addEventListener("click", () => {
    errore("#bvInvitoErrore", "");
    if (Dati.stato() === "da-entrare") {
      B.entraSubito = true; salva();
      return occupato($("#bvInvitoTasto"), "Apro Google…", async () => {
        try { await Dati.entraConGoogle(); }
        catch (err) { B.entraSubito = false; salva(); if (err.message !== "annullato") errore("#bvInvitoErrore", err.testo || "Non sono riuscito a entrare con Google: riprova."); }
      });
    }
    occupato($("#bvInvitoTasto"), "Entro…", () => entraCol(B.invito, "#bvInvitoErrore"));
  });
  $("#bvInvitoNo").addEventListener("click", () => { B.invito = null; B.entraSubito = false; salva(); riparti(); });
  $("#bvEntra").addEventListener("submit", e => {
    e.preventDefault(); errore("#bvEntraErrore", "");
    const c = $("#bvCodiceScritto").value;
    if (Dati.stato() === "da-entrare") {   // con Google: prima si entra, poi si usa il codice
      B.invito = String(c).toUpperCase().replace(/[^A-Z0-9]/g, ""); B.entraSubito = true; salva();
      return occupato($("#bvEntraTasto"), "Apro Google…", async () => {
        try { await Dati.entraConGoogle(); }
        catch (err) { B.entraSubito = false; B.invito = null; salva(); if (err.message !== "annullato") errore("#bvEntraErrore", err.testo || "Non sono riuscito a entrare con Google: riprova."); }
      });
    }
    occupato($("#bvEntraTasto"), "Entro…", () => entraCol(c, "#bvEntraErrore"));
  });

  // si riparte dal punto giusto (nome o buono)
  function riparti() { if (B.passo >= 1 && B.altro) passo1(); else passo0(); }
  function aggiornaFuori() { if (App.accesso) App.accesso.aggiorna(); }

  App.benvenuto = {
    mostra,
    // nei passi 2-3 la coppia esiste già (stato «pronto»), ma il benvenuto resta aperto
    inCorso: () => creando || profiloDopo || (B.passo >= 2 && Dati.stato() === "pronto"),
    mostraPasso() { if (creando || profiloDopo) return; if (B.passo === 2) { if (visibile() !== "bvDiglielo") passo2(); } else if (visibile() !== "bvProfilo") profilo(false); },
    invito(c) { B.invito = c; B.entraSubito = false; salva(); },
    // senza coppia (o da entrare con Google): da dove si riparte
    apri(s) {
      if (B.invito) {
        if (s === "senza-coppia" && B.entraSubito) { const c = B.invito; invitoPannello(s); return occupato($("#bvInvitoTasto"), "Entro…", () => entraCol(c, "#bvInvitoErrore")); }
        if (visibile() !== "bvInvito" || s === "senza-coppia") invitoPannello(s);
        return;
      }
      if (B.pendente) return s === "senza-coppia" ? crea() : (visibile() !== "bvGoogle" && google(true));
      const v = visibile();
      if (v === "bvEntra" || v === "bvNome" || v === "bvBuono" || (v === "bvGoogle" && s === "da-entrare")) {
        if (v === "bvNome") $("#bvGiaAccount").hidden = !(Dati.google && s === "da-entrare");
        return;
      }
      riparti();
    },
    // la coppia c'è: il benvenuto si chiude (e un eventuale codice dal link passa alle opzioni)
    pronto() { const c = B.invito; if (!creando && B.passo < 2) fine(); return c || null; },
    profilo: () => profilo(true),
    ricorda, messaggio,
  };
})();
