// DATI — tutto il salvataggio passa da qui; le schermate non sanno dove stanno i dati.
// Due modi:
//  - «locale»: senza collegamento (js/config.js vuoto) tutto resta su questo telefono (localStorage);
//  - «nube»: con Firebase i due telefoni della coppia vedono gli stessi dati (vedi js/nube.js).
// Le schermate ascoltano con Dati.ascolta((cosa, id) => …): cosa = "desideri" | "posti" (un elemento cambiato),
// "tutto" (ridisegna tutto), "nomi", "coppia" (accesso / codice cambiati), "errore" (id = testo).
(function () {
  const ascolti = [];
  const emetti = (cosa, id) => ascolti.forEach(f => { try { f(cosa, id); } catch (e) { console.error(e); } });
  const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // giorni insieme d'esempio: qualche giorno in questo mese (prima di oggi) e nel mese scorso
  function giorniFinti() {
    const g = {}, oggi = new Date(), k = x => x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
    for (const n of [1, 3, 4, 8, 11, 15, 16, 22, 26, 29, 33, 36, 40]) { const x = new Date(oggi); x.setDate(oggi.getDate() - n); g[k(x)] = true; }
    return g;
  }
  function datiFinti() {
    const ora = Date.now();
    return {
      desideri: [
        { id: "d1", creato: ora - 1, di: "lei", nome: "Borsa a tracolla in pelle", link: "https://www.esempio-negozio.it/borsa-tracolla-pelle", cuori: 3, preso: false, foto: null },
        { id: "d2", creato: ora - 2, di: "lui", nome: "Cuffie senza fili", link: "https://www.amazon.it/dp/B0EXAMPLE1", cuori: 2, preso: false, foto: null },
        { id: "d3", creato: ora - 3, di: "lei", nome: "Corso di ceramica per due", link: "https://www.esempio-esperienze.it/ceramica", cuori: 2, preso: false, foto: null },
        { id: "d4", creato: ora - 4, di: "lui", nome: "Maglia della squadra", link: "https://www.esempio-sport.it/maglia", cuori: 1, preso: true, foto: null },
        { id: "d5", creato: ora - 5, di: "lei", nome: "Candela al fico", link: "https://www.esempio-casa.it/candela-fico", cuori: 1, preso: false, foto: null },
      ],
      posti: [
        { id: "p1", creato: ora - 1, nome: "Trattoria al porto", indirizzo: "Napoli", lat: 40.8359, lng: 14.2488, stato: "visto", votoLui: 8, votoLei: 9, nota: "il tiramisù!" },
        { id: "p2", creato: ora - 2, nome: "Pizzeria del vicolo", indirizzo: "Napoli", lat: 40.8478, lng: 14.2512, stato: "da", votoLui: null, votoLei: null, nota: "ce l'ha consigliata Marco" },
        { id: "p3", creato: ora - 3, nome: "Gelateria sul lungomare", indirizzo: "Napoli", lat: 40.8352, lng: 14.2405, stato: "visto", votoLui: 7, votoLei: 10, nota: "" },
      ],
    };
  }

  // le ore dentro buoni, missioni e schede (true = adesso; con Firebase = l'ora del server)
  const ORE = ["quando", "usato", "usato1", "usato2", "risposta"];

  // ===================== MODO LOCALE (un telefono solo) =====================
  function locale() {
    const CHIAVE = "coppia.v1";
    const vuoto = () => ({ nomi: { lui: "Lui", lei: "Lei" }, colori: { lui: "blu", lei: "giallo" }, case: { lui: null, lei: null }, giorni: {}, fatte: {}, buoni: {}, schede: {}, foto: {}, noi: {}, desideri: [], posti: [] });
    let stato;
    try { stato = Object.assign(vuoto(), JSON.parse(localStorage.getItem(CHIAVE) || "{}")); } catch (e) { stato = vuoto(); }
    function salva(cosa, id) {
      try { localStorage.setItem(CHIAVE, JSON.stringify(stato)); } catch (e) { emetti("errore", "Spazio finito sul telefono: togli qualche foto"); }
      emetti(cosa, id);
    }
    function lista(nome) {
      return {
        tutti: () => stato[nome].slice(),
        uno: id => stato[nome].find(x => x.id === id),
        aggiungi(campi) { const x = Object.assign({ id: nuovoId(), creato: Date.now() }, campi); stato[nome].unshift(x); salva(nome, x.id); return x; },
        cambia(id, campi) { const x = this.uno(id); if (!x) return; Object.assign(x, campi); salva(nome, id); return x; },
        togli(id) { stato[nome] = stato[nome].filter(x => x.id !== id); salva(nome, id); },
      };
    }
    return Object.assign({
      nube: false, stato: () => "pronto", io: () => null, chiDi: () => null,
      desideri: lista("desideri"), posti: lista("posti"),
      nomi: () => Object.assign({}, stato.nomi),
      cambiaNomi(n) { stato.nomi = Object.assign(stato.nomi, n); salva("nomi"); },
      // i due colori della coppia (nomi da css/app.css: "giallo", "blu"…)
      colori: () => Object.assign({ lui: "blu", lei: "giallo" }, stato.colori),
      cambiaColore(chi, c) { stato.colori = Object.assign({ lui: "blu", lei: "giallo" }, stato.colori, { [chi]: c }); salva("colori"); },
      // le due case: { lat, lng, indirizzo } oppure null
      case: () => Object.assign({ lui: null, lei: null }, stato.case),
      cambiaCasa(chi, casa) { stato.case = Object.assign({ lui: null, lei: null }, stato.case, { [chi]: casa }); salva("case"); },
      // i giorni in cui vi siete visti: { "2026-12-20": true, … }
      giorni: () => Object.assign({}, stato.giorni),
      cambiaGiorno(giorno, si) { stato.giorni = Object.assign({}, stato.giorni, { [giorno]: !!si }); salva("giorni"); },
      // missioni fatte, buoni e schede: { chiave: {…} }; un'ora (quando, usato…) messa a true = adesso; null = togli
      mappa: nome => Object.assign({}, stato[nome]),
      cambiaMappa(nome, chiave, v) {
        stato[nome] = Object.assign({}, stato[nome]);
        if (v) { v = Object.assign({}, v); for (const c of ORE) if (v[c] === true) v[c] = Date.now(); stato[nome][chiave] = v; }
        else delete stato[nome][chiave];
        salva(nome);
      },
      finti(soloSeVuoto) {
        if (soloSeVuoto && (stato.desideri.length || stato.posti.length)) return;
        stato = Object.assign(vuoto(), datiFinti(), { colori: stato.colori || vuoto().colori, case: { lui: { lat: 40.8455, lng: 14.2395, indirizzo: "Napoli (esempio)" }, lei: null }, giorni: giorniFinti(), fatte: {
          "prova-W1:m03": { chi: "lui", quando: Date.now() - 3 * 864e5 }, "prova-W1:m09": { chi: "lei", quando: Date.now() - 5 * 864e5 } }, buoni: {
          b1: { tipo: "regalo", titolo: "Un massaggio", emoji: "💆", di: "lei", da: "lui", usato: false, quando: Date.now() - 2 * 864e5 },
          b2: { tipo: "patto", chi1: "lui", titolo1: "Il film lo scelgo io", emoji1: "🎬", usato1: Date.now() - 864e5, chi2: "lei", titolo2: "Colazione a letto", emoji2: "🍳", usato2: false, stato: "si", risposta: Date.now() - 3 * 864e5, quando: Date.now() - 4 * 864e5 } },
          schede: { lei: { colore: "Verde salvia", pizza: "Bufala e basilico", scarpe: "38", anello: "12", fiore: "Peonie", allergie: "Kiwi", quando: Date.now() - 6 * 864e5 } } }); salva("tutto");
      },
    });
  }

  window.Dati = Object.assign(
    // ?locale=1 (solo per le prove): un telefono solo coi dati finti, anche se l'app è collegata a Firebase
    window.FINTO_FIREBASE ? MotoreNube({ finto: true }, emetti) : (window.CONFIG_NUBE && !/[?&]locale=1/.test(location.search) ? MotoreNube(window.CONFIG_NUBE, emetti) : locale()),
    { ascolta(f) { ascolti.push(f); } }
  );
})();
