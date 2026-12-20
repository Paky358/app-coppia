// VICINI — cercare i locali per tipo («pizzeria», «sushi», «bar»…) vicino a un punto, coi dati liberi di OpenStreetMap,
// e capire cosa arriva quando si condivide un posto da Google Maps (nome, indirizzo, link, a volte la posizione).
// Servizi usati, tutti gratis e senza account: Overpass (locali per tipo), Photon (riserva e nomi), Nominatim (indirizzi).
(function () {
  const R = '["amenity"~"^(restaurant|fast_food)$"]';
  // l'ordine conta: una parola che sta in due tipi va al primo
  const TIPI = [
    { nome: "pizzerie", uno: "pizzeria", emoji: "🍕", parole: "pizzeria pizzerie pizza pizze", f: [R + '["cuisine"~"pizza",i]', R + '["name"~"pizz",i]'] },
    { nome: "trattorie", uno: "trattoria", emoji: "🍝", parole: "trattoria trattorie osteria osterie", f: ['["amenity"="restaurant"]["name"~"trattoria|osteria",i]', '["amenity"="restaurant"]["cuisine"~"regional|italian",i]["name"~"tratt|oster",i]'] },
    { nome: "ristoranti", uno: "ristorante", emoji: "🍽️", parole: "ristorante ristoranti mangiare cena pranzo", f: ['["amenity"="restaurant"]'] },
    { nome: "posti di sushi", uno: "sushi", emoji: "🍣", parole: "sushi giapponese giapponesi ramen", f: [R + '["cuisine"~"sushi|japanese|ramen",i]', R + '["name"~"sushi",i]'] },
    { nome: "ristoranti cinesi", uno: "cinese", emoji: "🥢", parole: "cinese cinesi", f: [R + '["cuisine"~"chinese",i]'] },
    { nome: "hamburgerie e paninoteche", uno: "hamburger", emoji: "🍔", parole: "hamburger hamburgeria hamburgerie burger panino panini paninoteca", f: [R + '["cuisine"~"burger|sandwich",i]'] },
    { nome: "kebab", uno: "kebab", emoji: "🥙", parole: "kebab", f: [R + '["cuisine"~"kebab",i]'] },
    { nome: "spiagge e lidi", uno: "spiaggia", emoji: "🏖️", parole: "spiaggia spiagge lido lidi mare", f: ['["natural"="beach"]', '["leisure"="beach_resort"]'] },
    { nome: "ristoranti di pesce", uno: "pesce", emoji: "🐟", parole: "pesce frutti mare crudo", f: [R + '["cuisine"~"seafood|fish",i]'] },
    { nome: "ristoranti messicani", uno: "messicano", emoji: "🌮", parole: "messicano messicani", f: [R + '["cuisine"~"mexican",i]'] },
    { nome: "ristoranti indiani", uno: "indiano", emoji: "🍛", parole: "indiano indiani", f: [R + '["cuisine"~"indian",i]'] },
    { nome: "posti di carne", uno: "braceria", emoji: "🥩", parole: "carne braceria bracerie steakhouse grigliata", f: [R + '["cuisine"~"steak|bbq|grill|meat",i]', R + '["name"~"brace",i]'] },
    { nome: "posti vegani e vegetariani", uno: "vegano", emoji: "🥗", parole: "vegano vegani vegana vegetariano vegetariani", f: [R + '["diet:vegan"~"yes|only"]', R + '["diet:vegetarian"~"yes|only"]'] },
    { nome: "friggitorie", uno: "friggitoria", emoji: "🍟", parole: "friggitoria friggitorie fritto frittatina", f: [R + '["name"~"frigg",i]', R + '["cuisine"~"fried|friggitoria",i]'] },
    { nome: "gelaterie", uno: "gelateria", emoji: "🍨", parole: "gelateria gelaterie gelato gelati", f: ['["amenity"="ice_cream"]', '["shop"="ice_cream"]', '["amenity"~"^(cafe|restaurant|fast_food)$"]["cuisine"~"ice_cream|gelato",i]'] },
    { nome: "pasticcerie", uno: "pasticceria", emoji: "🧁", parole: "pasticceria pasticcerie dolci dolce torte", f: ['["shop"~"^(pastry|confectionery)$"]', '["amenity"="cafe"]["name"~"pasticc",i]'] },
    { nome: "forni e panetterie", uno: "forno", emoji: "🥐", parole: "panetteria panetterie forno forni panificio cornetteria cornetti", f: ['["shop"="bakery"]'] },
    { nome: "bar", uno: "bar", emoji: "☕", parole: "bar caffe caffetteria colazione cornetto", f: ['["amenity"~"^(cafe|bar)$"]'] },
    { nome: "pub e birrerie", uno: "pub", emoji: "🍺", parole: "pub birreria birrerie birra birre", f: ['["amenity"~"^(pub|biergarten)$"]', '["amenity"="bar"]["name"~"birr|pub|beer",i]'] },
    { nome: "cocktail bar", uno: "cocktail", emoji: "🍸", parole: "cocktail aperitivo aperitivi drink", f: ['["amenity"="bar"]'] },
    { nome: "enoteche", uno: "enoteca", emoji: "🍷", parole: "enoteca enoteche vino vini wine", f: ['["shop"="wine"]', '["amenity"~"^(bar|restaurant)$"]["name"~"enotec|wine|vineria",i]'] },
    { nome: "cinema", uno: "cinema", emoji: "🎬", parole: "cinema cine film", f: ['["amenity"="cinema"]'] },
    { nome: "teatri", uno: "teatro", emoji: "🎭", parole: "teatro teatri", f: ['["amenity"="theatre"]'] },
    { nome: "musei e mostre", uno: "museo", emoji: "🏛️", parole: "museo musei mostra mostre galleria", f: ['["tourism"~"^(museum|gallery)$"]'] },
    { nome: "parchi e giardini", uno: "parco", emoji: "🌳", parole: "parco parchi giardino giardini villa", f: ['["leisure"~"^(park|garden)$"]'] },
    { nome: "belvedere", uno: "belvedere", emoji: "🌅", parole: "panorama panoramico belvedere vista tramonto", f: ['["tourism"="viewpoint"]'] },
    { nome: "discoteche", uno: "discoteca", emoji: "🪩", parole: "discoteca discoteche ballare", f: ['["amenity"="nightclub"]'] },
    { nome: "hotel e b&b", uno: "hotel", emoji: "🛏️", parole: "hotel albergo alberghi bnb", f: ['["tourism"~"^(hotel|guest_house)$"]'] },
    { nome: "bowling e sale giochi", uno: "bowling", emoji: "🎳", parole: "bowling giochi escape", f: ['["leisure"~"^(bowling_alley|escape_game|amusement_arcade)$"]'] },
  ];
  TIPI.forEach(t => { t.parole = t.parole.split(" "); });
  const VUOTE = new Set("vicino vicini vicina vicine qui qua zona buono buona buone buoni migliore migliori un una uno dei delle degli di a da per il la lo le gli i dove posti posto locali locale sala".split(" "));
  const pulisci = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/b&b/g, "bnb").replace(/[^a-z0-9 ]+/g, " ").trim();

  // «pizzeria», «pizzerie vicine», «sushi», «frutti di mare» → il tipo; «pizzeria da michele» → null (è un nome)
  function tipo(q) {
    const parole = pulisci(q).split(/\s+/).filter(p => p && !VUOTE.has(p));
    if (!parole.length || parole.length > 2) return null;
    return TIPI.find(t => parole.every(p => t.parole.includes(p))) || null;
  }

  // distanza in metri tra due punti, e come si scrive
  function distanza(a, b) {
    const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
    return 2 * 6371000 * Math.asin(Math.sqrt(h));
  }
  const scriviDistanza = m => m < 1000 ? Math.max(10, Math.round(m / 10) * 10) + " m" : (m / 1000).toFixed(m < 10000 ? 1 : 0).replace(".", ",") + " km";

  function conTempo(url, opz, ms) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
    return fetch(url, Object.assign({ signal: c.signal }, opz)).finally(() => clearTimeout(t));
  }
  const attendi = ms => new Promise(r => setTimeout(r, ms));

  async function overpass(t, p, raggio) {
    const q = "[out:json][timeout:10];(" + t.f.map(f => "nwr" + f + '["name"](around:' + raggio + "," + p.lat.toFixed(5) + "," + p.lng.toFixed(5) + ");").join("") + ");out center tags 400;";
    // al massimo circa 8 secondi in tutto, poi si passa alla riserva: niente lunghe attese
    for (let prova = 0; prova < 2; prova++) {
      try {
        const r = await conTempo("https://overpass-api.de/api/interpreter", { method: "POST", body: new URLSearchParams({ data: q }) }, prova ? 5000 : 6000);
        if (r.ok) return (await r.json()).elements.map(e => {
          const g = e.tags || {}, lat = e.lat != null ? e.lat : e.center && e.center.lat, lng = e.lon != null ? e.lon : e.center && e.center.lon;
          const via = g["addr:street"] ? g["addr:street"] + (g["addr:housenumber"] ? " " + g["addr:housenumber"] : "") : "";
          return { nome: g.name, lat, lng, indirizzo: [via, g["addr:city"]].filter(Boolean).join(", ") };
        }).filter(x => x.nome && x.lat != null);
        if (r.status !== 429 && r.status < 500) return null;
      } catch (e) { return null; }   // troppo lento: subito la riserva
      await attendi(1000);   // servizio pieno: si riprova una volta
    }
    return null;
  }
  // riserva quando Overpass è troppo pieno: Photon cerca per parola (meno preciso, possono mancarne)
  async function photon(q, p, raggio, quanti) {
    const d = raggio / 111000, e = d / Math.cos(p.lat * Math.PI / 180);
    const url = "https://photon.komoot.io/api/?limit=" + (quanti || 40) + "&lang=default&lat=" + p.lat.toFixed(5) + "&lon=" + p.lng.toFixed(5)
      + (raggio ? "&bbox=" + [p.lng - e, p.lat - d, p.lng + e, p.lat + d].map(n => n.toFixed(5)).join(",") : "") + "&q=" + encodeURIComponent(q);
    try {
      const r = await conTempo(url, {}, 12000); if (!r.ok) return null;
      return (await r.json()).features.map(f => {
        const g = f.properties, [lng, lat] = f.geometry.coordinates;
        const via = g.street ? g.street + (g.housenumber ? " " + g.housenumber : "") : "";
        return { nome: g.name, lat, lng, indirizzo: [via, g.city || g.district].filter(Boolean).join(", ") };
      }).filter(x => x.nome);
    } catch (e) { return null; }
  }

  // i locali di quel tipo più vicini al punto: { lista, riserva } (null = nessun servizio ha risposto)
  async function cercaTipo(t, p) {
    const t0 = Date.now();
    let riserva = false, lista = await overpass(t, p, 1500);
    if (lista && lista.length < 6 && Date.now() - t0 < 5000) lista = (await overpass(t, p, 5000)) || lista;   // pochi: si allarga, se il servizio è svelto
    if (!lista) { riserva = true; lista = await photon(t.uno, p, 5000); }
    if (!lista) return null;
    const visti = new Set();
    lista = lista.map(x => Object.assign(x, { dist: distanza(p, x) }))
      .sort((a, b) => a.dist - b.dist)
      .filter(x => { const k = pulisci(x.nome) + "|" + Math.round(x.lat * 2000) + "|" + Math.round(x.lng * 2000); if (visti.has(k)) return false; visti.add(k); return true; })
      .slice(0, 30);
    return { lista, riserva };
  }

  // ---- cosa arriva da «Condividi» ----
  const RE_LINK = /https?:\/\/[^\s<>"']+/g;
  const RE_MAPS = /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|g\.co\/kgs)/i;
  const RE_VIA = /\d{5}|\b(via|viale|piazza|piazzetta|corso|largo|vico|vicolo|strada|lungomare|contrada|salita|calata|rampa|discesa|traversa|localit[aà])\b/i;
  function posizioneDalLink(link) {
    const m = link.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || link.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)
      || link.match(/[?&](?:q|ll|query|center|destination|daddr)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i);
    return m ? { lat: +m[1], lng: +m[2] } : null;
  }
  // { maps, link, nome, indirizzo, lat?, lng? }
  function leggiCondiviso(d) {
    d = d || {};
    const tutto = [d.titolo, d.testo, d.link].filter(Boolean).join("\n");
    const links = tutto.match(RE_LINK) || [];
    const link = links.find(l => RE_MAPS.test(l)) || links[0] || "";
    const maps = RE_MAPS.test(link);
    const senzaLink = s => (s || "").replace(RE_LINK, " ").replace(/[ \t]+/g, " ");
    let righe = senzaLink([d.titolo, d.testo].filter(Boolean).join("\n")).split(/\n+/).map(s => s.trim().replace(/^[-–·:,\s]+|[-–·:,\s]+$/g, "")).filter(Boolean);
    righe = righe.filter((r, i) => righe.indexOf(r) === i);
    if (maps) righe = righe.map(r => r.replace(/\+?\d[\d \t]{6,}\d/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);   // via i numeri di telefono
    let nome = righe[0] || "", indirizzo = righe.slice(1).find(r => RE_VIA.test(r)) || "";
    if (!indirizzo && maps) {   // «Nome, Via Tale 3, 80100 Città» tutto su una riga
      const i = nome.indexOf(", ");
      if (i > 0 && RE_VIA.test(nome.slice(i))) { indirizzo = nome.slice(i + 2); nome = nome.slice(0, i); }
    }
    if (maps && !nome) { const m = link.match(/\/maps\/place\/([^/@?]+)/); if (m) nome = decodeURIComponent(m[1].replace(/\+/g, " ")); }
    return Object.assign({ maps, link, nome: nome.slice(0, 80), indirizzo: indirizzo.slice(0, 120) }, maps ? posizioneDalLink(link) : null);
  }
  // la posizione di un posto arrivato da Maps senza coordinate: dall'indirizzo, se no dal nome vicino a dove si guarda
  async function trovaPosizione(info, vicino) {
    if (info.indirizzo) {
      const pulito = info.indirizzo.replace(/\s[A-Z]{2}(?=,|$)/g, "").replace(/,?\s*Italia$/i, "");
      try {
        const r = await conTempo("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=it&q=" + encodeURIComponent(pulito), { headers: { Accept: "application/json" } }, 10000);
        const x = r.ok && (await r.json())[0];
        if (x) return { lat: +x.lat, lng: +x.lon };
      } catch (e) {}
    }
    if (info.nome && vicino) {
      const l = await photon(info.nome, vicino, 0, 5);
      const x = l && l.map(y => Object.assign(y, { dist: distanza(vicino, y) })).sort((a, b) => a.dist - b.dist)[0];
      if (x && x.dist < 40000) return { lat: x.lat, lng: x.lng, indirizzo: x.indirizzo };
    }
    return null;
  }

  window.Vicini = { tipo, cercaTipo, distanza, scriviDistanza, leggiCondiviso, trovaPosizione, pulisci };
})();
