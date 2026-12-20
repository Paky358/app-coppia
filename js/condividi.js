// CONDIVIDI — quando sul telefono si tocca «Condividi» e si sceglie quest'app (va installata come app).
// Il telefono manda un testo con un link; il service worker lo gira qui come #condiviso=…
// Link di Google Maps → nuovo posto sulla mappa. Altri link (negozi) → nuovo desiderio.
(function () {
  const m = location.hash.match(/^#condiviso=(.*)$/);
  if (!m) return;
  history.replaceState(null, "", location.pathname + location.search);
  let dati;
  try { dati = JSON.parse(decodeURIComponent(m[1])); } catch (e) { return; }
  const info = Vicini.leggiCondiviso(dati);

  let fatto = false;
  function vai() {
    if (fatto || Dati.stato() !== "pronto") return;
    fatto = true;
    if (info.maps) App.postoDaCondiviso(info);
    else if (info.link) App.desiderioDaCondiviso(info);
    else App.avviso("In quello che hai condiviso non c'è un link");
  }
  // con Firebase si aspetta che l'app sia collegata (la prima volta può chiedere il codice)
  Dati.ascolta(c => { if (c === "coppia" || c === "tutto") setTimeout(vai, 0); });
  setTimeout(vai, 0);
})();
