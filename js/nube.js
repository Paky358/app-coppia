// NUBE — i dati condivisi della coppia su Firebase (progetto nuovo e separato, mai quello di Revel House).
// Accesso: con ACCESSO_GOOGLE (js/config.js) si entra con Google e la coppia resta legata all'account, non al telefono;
// chi era già dentro in modo «anonimo» (accesso fatto da solo dal telefono) collega Google allo STESSO accesso e non perde niente.
// Con ACCESSO_GOOGLE spento: accesso anonimo come all'inizio (niente email né password).
// La coppia si collega col CODICE D'INVITO (mai scegliendo da un elenco). Ora delle cose condivise = ora del server.
//
// Come stanno i dati (niente liste dentro le liste):
//   utenti/{uid}               { coppia }                         solo il proprio
//   inviti/{CODICE}            { coppia, da, per, creato }        si legge solo sapendo il codice (niente elenco)
//                              + sostituisce:uid per i codici «per rientrare»: chi lo usa prende il posto di quel telefono
//                              (stesso «lui»/«lei»; il vecchio uid resta in «chi», così le cose che aveva aggiunto restano sue)
//   coppie/{id}                { membri:[uid], chi:{uid:"lui"|"lei"}, nomi:{lui,lei}, case:{lui:{lat,lng,indirizzo}|null, lei:…},
//                              giorni:{"2026-12-20":true, …} (i giorni in cui vi siete visti; false = tolto),
//                              fatte:{"2026-W51:m07":{chi,quando}} (missioni fatte, per ora spente),
//                              buoni:{id: regalo {tipo:"regalo",titolo,emoji,di,da,usato,quando, stato:"chiesto"|"si" (solo «me lo deve»), risposta}
//                                       | patto {tipo:"patto",chi1,titolo1,emoji1,usato1,chi2,titolo2,emoji2,usato2,stato:"proposto"|"si"|"no",risposta,quando}},
//                              schede:{lui:{colore,pizza,scarpe,…, x<id>:{n,v} (voci aggiunte), quando}, lei:{…}} (la scheda di ognuno),
//                              foto:{lui:{src (foto piccola, 192 px), quando}, lei:…} (la foto del profilo),
//                              noi:{dal:{giorno:"2025-11-03"}} (da quando state insieme),
//                              colori:{lui:"blu",lei:"giallo"} (i due colori scelti in «Noi»), codice, creata,
//                              rientro, rientroDa (il codice per rientrare in attesa e chi l'ha fatto), invito (l'ultimo codice usato) }
//   (giorni, missioni e buoni stanno nel foglio della coppia: così non servono regole nuove)
//   coppie/{id}/desideri/{id}  { di, nome, link, cuori, preso, foto, da, creato }
//   coppie/{id}/posti/{id}     { nome, indirizzo, lat, lng, stato, votoLui, votoLei, nota, da, creato }
// Le regole di sicurezza da incollare in Firebase sono in strumenti/regole-firestore.txt.
window.MotoreNube = function (config, emetti) {
  const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
  const COPIA = "coppia.nube.copia" + (window.FINTO_FIREBASE ? "." + window.FINTO_FIREBASE.uid : "");   // copia sul telefono: all'apertura si vede subito tutto, senza attese
  const GOOGLE = !!window.ACCESSO_GOOGLE;
  let stato = "accesso", uid = null, coppia = null, fb = null, db = null, auth = null;
  const liste = { desideri: [], posti: [] };
  let staccaCoppia = [], staccaUtente = null;
  let nomi = { lui: "Lui", lei: "Lei" };

  try {
    const c = JSON.parse(localStorage.getItem(COPIA) || "null");
    if (c && c.coppia) { coppia = c.coppia; nomi = c.coppia.nomi || nomi; liste.desideri = c.desideri || []; liste.posti = c.posti || []; uid = c.uid; stato = "pronto"; }
  } catch (e) {}
  let tCopia = 0;
  function salvaCopia() {
    clearTimeout(tCopia);
    tCopia = setTimeout(() => {
      try { localStorage.setItem(COPIA, JSON.stringify(coppia ? { uid, coppia, desideri: liste.desideri, posti: liste.posti } : null)); } catch (e) {}
    }, 300);
  }
  function cambiaStato(s) { if (s !== stato) { stato = s; emetti("coppia"); } }

  // ---- carica Firebase (dal sito di Google, come fa Revel House; niente da scaricare sul PC) ----
  function caricaSDK() {
    if (window.firebase && firebase.firestore) return Promise.resolve();
    return ["firebase-app-compat.js", "firebase-auth-compat.js", "firebase-firestore-compat.js"].reduce((p, f) => p.then(() => new Promise((ok, no) => {
      const s = document.createElement("script"); s.src = SDK + f; s.onload = ok; s.onerror = () => no(new Error("rete")); document.head.appendChild(s);
    })), Promise.resolve());
  }
  caricaSDK().then(avvia, () => { if (stato !== "pronto") cambiaStato("senza-rete"); });

  function avvia() {
    fb = firebase.apps && firebase.apps.length ? firebase.app() : firebase.initializeApp(config);
    auth = firebase.auth(); db = firebase.firestore();
    if (db.enablePersistence) db.enablePersistence({ synchronizeTabs: true }).catch(() => {});
    if (GOOGLE && auth.getRedirectResult) auth.getRedirectResult().catch(e => { console.error(e); emetti("errore", testoGoogle(e)); });   // se la finestra di Google non si era aperta e si è passati dalla pagina intera
    auth.onAuthStateChanged(u => {
      emetti("account");
      if (!u) {
        // con Google acceso nessun accesso fatto da solo: si entra col tasto «Entra con Google»
        if (GOOGLE) { if (staccaUtente) { staccaUtente(); staccaUtente = null; } lascia(); uid = null; cambiaStato("da-entrare"); return; }
        auth.signInAnonymously().catch(e => { console.error(e); if (stato !== "pronto") cambiaStato("errore-accesso"); }); return;
      }
      if (uid && uid !== u.uid) { coppia = null; liste.desideri = []; liste.posti = []; emetti("tutto"); }
      uid = u.uid;
      if (staccaUtente) staccaUtente();
      staccaUtente = db.doc("utenti/" + uid).onSnapshot(s => {
        const c = s.exists ? s.data().coppia : null;
        if (!c) { lascia(); cambiaStato("senza-coppia"); }
        else if (!staccaCoppia.length || c !== (coppia && coppia.id)) apri(c);
      }, e => { console.error(e); if (stato !== "pronto") cambiaStato("errore-accesso"); });
    });
  }
  const ts = () => firebase.firestore.FieldValue.serverTimestamp();
  const millis = t => (t && t.toMillis) ? t.toMillis() : (typeof t === "number" ? t : Date.now());
  // missioni fatte e buoni: mappe nel foglio della coppia; le ore del server diventano numeri
  const MAPPE = ["fatte", "buoni", "schede", "foto", "noi"];
  const ORE = ["quando", "usato", "usato1", "usato2", "risposta"];
  function normaMappa(m) {
    const o = {};
    for (const [k, v] of Object.entries(m || {})) {
      if (!v) continue;
      o[k] = Object.assign({}, v);
      for (const c of ORE) if (v[c] && typeof v[c] === "object") o[k][c] = millis(v[c]);
    }
    return o;
  }
  function daDoc(d) { const x = d.data({ serverTimestamps: "estimate" }); x.id = d.id; x.creato = millis(x.creato); return x; }

  function lascia() {
    staccaCoppia.forEach(f => f()); staccaCoppia = [];
    if (coppia) { coppia = null; liste.desideri = []; liste.posti = []; salvaCopia(); emetti("tutto"); }
  }
  function apri(id) {
    staccaCoppia.forEach(f => f()); staccaCoppia = [];
    if (!coppia || coppia.id !== id) { liste.desideri = []; liste.posti = []; }
    staccaCoppia.push(db.doc("coppie/" + id).onSnapshot(s => {
      if (!s.exists) return;
      const d = s.data({ serverTimestamps: "estimate" });
      const primaMappe = MAPPE.map(m => JSON.stringify(coppia && coppia[m] || {}));
      const prima = JSON.stringify(nomi), primaCase = JSON.stringify(coppia && coppia.case || null), primaGiorni = JSON.stringify(coppia && coppia.giorni || {}), primaColori = JSON.stringify(coppia && coppia.colori || {});
      coppia = { id, membri: d.membri || [], chi: d.chi || {}, nomi: d.nomi || nomi, codice: d.codice || null, rientro: d.rientro || null, rientroDa: d.rientroDa || null, case: Object.assign({ lui: null, lei: null }, d.case), giorni: Object.assign({}, d.giorni), colori: Object.assign({}, d.colori) };
      MAPPE.forEach(m => { coppia[m] = normaMappa(d[m]); });
      nomi = Object.assign({ lui: "Lui", lei: "Lei" }, coppia.nomi);
      // chi ha creato la coppia toglie l'invito quando entra l'altro (il codice non serve più)
      if (coppia.membri.length >= 2 && coppia.codice && coppia.chi[uid] && d.creatore === uid) {
        db.doc("inviti/" + coppia.codice).delete().catch(() => {});
        db.doc("coppie/" + id).update({ codice: null }).catch(() => {});
      }
      // chi ha fatto il codice per rientrare lo toglie quando l'altro è rientrato (il codice non serve più)
      if (d.rientro && d.rientroDa === uid && d.invito === d.rientro) {
        db.doc("inviti/" + d.rientro).delete().catch(() => {});
        db.doc("coppie/" + id).update({ rientro: null, rientroDa: null }).catch(() => {});
        coppia.rientro = coppia.rientroDa = null;
      }
      salvaCopia();
      if (JSON.stringify(nomi) !== prima) emetti("nomi");
      if (JSON.stringify(coppia.case) !== primaCase) emetti("case");
      if (JSON.stringify(coppia.giorni) !== primaGiorni) emetti("giorni");
      if (JSON.stringify(coppia.colori) !== primaColori) emetti("colori");
      MAPPE.forEach((m, i) => { if (JSON.stringify(coppia[m]) !== primaMappe[i]) emetti(m); });
      emetti("coppia");
      cambiaStato("pronto");
    }, e => { console.error(e); lascia(); cambiaStato("senza-coppia"); }));
    for (const nome of ["desideri", "posti"]) {
      let primo = true;
      staccaCoppia.push(db.collection("coppie/" + id + "/" + nome).onSnapshot(snap => {
        if (primo) {
          primo = false;
          liste[nome] = snap.docs.map(daDoc).sort((a, b) => b.creato - a.creato);
          salvaCopia(); emetti("tutto"); return;
        }
        snap.docChanges().forEach(ch => {
          const x = daDoc(ch.doc), i = liste[nome].findIndex(y => y.id === x.id);
          if (ch.type === "removed") { if (i >= 0) liste[nome].splice(i, 1); }
          else if (i >= 0) liste[nome][i] = x;
          else liste[nome].unshift(x);
          emetti(nome, x.id);
        });
        salvaCopia();
      }, e => console.error(e)));
    }
  }

  function errore(e) { console.error(e); emetti("errore", "Non salvato: controlla la connessione e riprova"); }
  function lista(nome) {
    const col = () => db.collection("coppie/" + coppia.id + "/" + nome);
    const pronta = () => { if (!db || !coppia) { emetti("errore", "Un attimo: l'app si sta collegando"); return false; } return true; };
    return {
      tutti: () => liste[nome].slice(),
      uno: id => liste[nome].find(x => x.id === id),
      aggiungi(campi) {
        if (!pronta()) return null;
        const ref = col().doc();
        ref.set(Object.assign({}, campi, { da: uid, creato: ts() })).catch(errore);   // il telefono lo mostra subito, anche senza rete
        return Object.assign({ id: ref.id, creato: Date.now() }, campi);
      },
      cambia(id, campi) { if (!pronta()) return; col().doc(id).update(campi).catch(errore); return this.uno(id); },
      togli(id) { if (!pronta()) return; col().doc(id).delete().catch(errore); },
    };
  }

  // lasciando una coppia dove c'era solo questo telefono, il suo codice d'invito non serve più
  async function abbandona() {
    if (coppia && coppia.membri.length === 1 && coppia.codice) await db.doc("inviti/" + coppia.codice).delete().catch(() => {});
  }
  // ---- Google ----
  function fornitore() { const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" }); return p; }
  const PAGINA_INTERA = ["auth/popup-blocked", "auth/operation-not-supported-in-this-environment"];
  const ANNULLATO = ["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"];
  function testoGoogle(e) {
    const c = e && e.code;
    if (c === "auth/network-request-failed") return "Manca la connessione: collegati e riprova";
    if (c === "auth/unauthorized-domain") return "Il sito non è ancora tra quelli permessi in Firebase";
    if (c === "auth/operation-not-allowed") return "L'accesso con Google non è ancora acceso in Firebase";
    return "Non sono riuscito a entrare con Google: riprova";
  }
  function sbaglioGoogle(e) {
    if (e && ANNULLATO.includes(e.code)) return Object.assign(new Error("annullato"), { code: e.code });
    if (e && (e.code === "auth/credential-already-in-use" || e.code === "auth/email-already-in-use")) {
      const P = firebase.auth.GoogleAuthProvider;
      return Object.assign(new Error("gia-usato"), { credential: e.credential || (P.credentialFromError && P.credentialFromError(e)) || null });
    }
    console.error(e);
    return Object.assign(new Error("google"), { code: e && e.code, testo: testoGoogle(e) });
  }
  const LETTERE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // senza 0/O e 1/I, che si confondono
  const nuovoCodice = () => { const a = new Uint32Array(6); crypto.getRandomValues(a); return [...a].map(n => LETTERE[n % LETTERE.length]).join(""); };
  const pulisci = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

  return {
    nube: true,
    google: GOOGLE,
    // chi è entrato: { anonimo, email } (la mail la sa solo questo telefono, non si salva nella coppia)
    account() {
      const u = auth && auth.currentUser; if (!u) return null;
      const g = (u.providerData || []).find(p => p && p.providerId === "google.com");
      return { anonimo: !g, email: g ? g.email : null, nome: g && g.displayName ? String(g.displayName).split(" ")[0] : "" };
    },
    async entraConGoogle() {
      try { await auth.signInWithPopup(fornitore()); }
      catch (e) {
        if (e && PAGINA_INTERA.includes(e.code)) return auth.signInWithRedirect(fornitore());
        throw sbaglioGoogle(e);
      }
    },
    // collega Google all'accesso di adesso: stesso accesso, stessa coppia, niente si perde
    async collegaGoogle() {
      const u = auth && auth.currentUser; if (!u) throw new Error("rete");
      try { await u.linkWithPopup(fornitore()); }
      catch (e) {
        if (e && e.code === "auth/provider-already-linked") { emetti("account"); return; }
        if (e && PAGINA_INTERA.includes(e.code)) return u.linkWithRedirect(fornitore());
        throw sbaglioGoogle(e);
      }
      emetti("account");
    },
    // l'account Google era già usato altrove: si entra con quello (questo telefono passa alla sua coppia)
    async passaAGoogle(credenziale) {
      try { if (credenziale) await auth.signInWithCredential(credenziale); else await auth.signInWithPopup(fornitore()); }
      catch (e) { throw sbaglioGoogle(e); }
    },
    // esce dall'account su questo telefono (solo se è un account Google: un accesso anonimo non si ritroverebbe più)
    async esciAccount() {
      const a = this.account(); if (!a || a.anonimo) throw new Error("anonimo");
      await auth.signOut();
    },
    stato: () => stato,                     // "accesso" | "da-entrare" (Google, nessuno dentro) | "senza-coppia" | "pronto" | "senza-rete" | "errore-accesso"
    io: () => (coppia && coppia.chi[uid]) || null,
    chiDi: u => (coppia && coppia.chi[u]) || null,   // "lui"/"lei" di chi ha aggiunto una cosa
    collegati: () => coppia ? coppia.membri.length : 0,
    membri: () => coppia ? coppia.membri.slice() : [],
    rientro: () => coppia && coppia.rientro && coppia.membri.length >= 2 ? coppia.rientro : null,
    codice: () => coppia && coppia.membri.length < 2 ? coppia.codice : null,
    desideri: lista("desideri"), posti: lista("posti"),
    nomi: () => Object.assign({}, nomi),
    cambiaNomi(n) {
      nomi = Object.assign({}, nomi, n); emetti("nomi");
      if (db && coppia) db.doc("coppie/" + coppia.id).update({ nomi }).catch(errore);
    },
    case: () => Object.assign({ lui: null, lei: null }, coppia && coppia.case),
    colori: () => Object.assign({ lui: "blu", lei: "giallo" }, coppia && coppia.colori),
    cambiaColore(chi, c) {
      if (!db || !coppia) return emetti("errore", "Un attimo: l'app si sta collegando");
      coppia.colori = Object.assign({}, coppia.colori, { [chi]: c }); emetti("colori");   // si vede subito
      db.doc("coppie/" + coppia.id).update({ ["colori." + chi]: c }).catch(errore);
    },
    giorni: () => Object.assign({}, coppia && coppia.giorni),
    cambiaGiorno(giorno, si) {
      if (!db || !coppia) return emetti("errore", "Un attimo: l'app si sta collegando");
      coppia.giorni = Object.assign({}, coppia.giorni, { [giorno]: !!si }); emetti("giorni");   // si vede subito
      db.doc("coppie/" + coppia.id).update({ ["giorni." + giorno]: !!si }).catch(errore);
    },
    // valori con quando:true / usato:true → l'ora del server
    mappa: nome => Object.assign({}, coppia && coppia[nome]),
    cambiaMappa(nome, chiave, v) {
      if (!db || !coppia) return emetti("errore", "Un attimo: l'app si sta collegando");
      const qui = v && Object.assign({}, v), su = v && Object.assign({}, v);
      for (const c of ORE) if (v && v[c] === true) { qui[c] = Date.now(); su[c] = ts(); }
      coppia[nome] = Object.assign({}, coppia[nome]); if (qui) coppia[nome][chiave] = qui; else delete coppia[nome][chiave];
      emetti(nome);
      db.doc("coppie/" + coppia.id).update({ [nome + "." + chiave]: su || null }).catch(errore);
    },
    cambiaCasa(chi, casa) {
      if (!db || !coppia) return emetti("errore", "Un attimo: l'app si sta collegando");
      coppia.case = Object.assign({ lui: null, lei: null }, coppia.case, { [chi]: casa }); emetti("case");   // si vede subito
      db.doc("coppie/" + coppia.id).update({ ["case." + chi]: casa }).catch(errore);
    },
    // «Inizio io»: crea la coppia e il codice da mandare all'altro. iniziali: altre mappe già pronte (per esempio il primo buono)
    async creaCoppia(io, n, iniziali) {
      const ref = db.collection("coppie").doc();
      const extra = {};
      for (const [m, voci] of Object.entries(iniziali || {})) {
        extra[m] = {};
        for (const [k, v] of Object.entries(voci)) {
          if (!v || typeof v !== "object") { extra[m][k] = v; continue; }
          const x = Object.assign({}, v); for (const c of ORE) if (x[c] === true) x[c] = ts(); extra[m][k] = x;
        }
      }
      await ref.set(Object.assign(extra, { membri: [uid], chi: { [uid]: io }, nomi: n, creatore: uid, codice: null, creata: ts() }));
      let codice;
      for (let i = 0; i < 5; i++) {
        codice = nuovoCodice();
        try { await db.doc("inviti/" + codice).set({ coppia: ref.id, da: uid, per: io === "lui" ? "lei" : "lui", creato: ts() }); break; }
        catch (e) { if (i === 4) throw e; }   // codice già usato da un'altra coppia: se ne prova un altro
      }
      await ref.update({ codice });
      await db.doc("utenti/" + uid).set({ coppia: ref.id });
      return codice;
    },
    // «Ho un codice»: entra nella coppia dell'altro
    async entra(codiceScritto) {
      const codice = pulisci(codiceScritto);
      if (codice.length !== 6) throw new Error("codice-corto");
      const inv = await db.doc("inviti/" + codice).get();
      if (!inv.exists) throw new Error("codice-sbagliato");
      const { coppia: id, per, da, sostituisce } = inv.data();
      if (coppia && coppia.id === id && coppia.membri.includes(uid)) throw new Error("gia-dentro");
      if (sostituisce && sostituisce !== uid) {
        // codice per rientrare: questo telefono prende il posto di chi era rimasto fuori (stesso «lui» o «lei», con tutte le sue cose).
        // La coppia non si può leggere prima di esserci dentro: i membri nuovi sono chi ha fatto il codice e questo telefono.
        try { await db.doc("coppie/" + id).update({ membri: [da, uid], invito: codice, ["chi." + uid]: per }); }
        catch (e) { throw new Error("codice-usato"); }
      } else if (!sostituisce) {
        try {
          await db.doc("coppie/" + id).update({ membri: firebase.firestore.FieldValue.arrayUnion(uid), invito: codice, ["chi." + uid]: per });
        } catch (e) { throw new Error("coppia-piena"); }
      } else {
        // era uscito da solo ed è ancora nella coppia: basta riaprirla (e segnare il codice come usato, così l'altro lo toglie)
        await db.doc("coppie/" + id).update({ invito: codice }).catch(() => {});
      }
      await abbandona();
      await db.doc("utenti/" + uid).set({ coppia: id });
    },
    // «Opzioni della coppia»: il codice per far rientrare l'altro (se ha cambiato telefono o è finito fuori)
    async creaRientro() {
      if (!db || !coppia) throw new Error("rete");
      const altro = coppia.membri.find(u => u !== uid);
      if (!altro) throw new Error("solo");
      if (coppia.rientro && coppia.rientroDa === uid) return coppia.rientro;
      let codice;
      for (let i = 0; i < 5; i++) {
        codice = nuovoCodice();
        try { await db.doc("inviti/" + codice).set({ coppia: coppia.id, da: uid, per: coppia.chi[altro] || (coppia.chi[uid] === "lui" ? "lei" : "lui"), sostituisce: altro, creato: ts() }); break; }
        catch (e) { if (i === 4) throw e; }
      }
      await db.doc("coppie/" + coppia.id).update({ rientro: codice, rientroDa: uid });
      return codice;
    },
    // esce dalla coppia SU QUESTO TELEFONO: non si cancella niente, l'altro continua a vedere tutto
    async esci() {
      if (!db) throw new Error("rete");
      await abbandona();
      await db.doc("utenti/" + uid).set({ coppia: null });
    },
  };
};
