// CALENDARIO — i giorni in cui vi siete visti: un cuoricino attorno al giorno e il conto del mese.
// Si tocca un giorno per segnarlo o toglierlo; il tasto grande segna oggi. Condiviso fra i due telefoni.
(function () {
  const $ = App.$;
  const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
  const griglia = $("#calGriglia");
  const chiave = (a, m, g) => a + "-" + String(m + 1).padStart(2, "0") + "-" + String(g).padStart(2, "0");
  const oggi = () => { const d = new Date(); return { a: d.getFullYear(), m: d.getMonth(), g: d.getDate(), k: chiave(d.getFullYear(), d.getMonth(), d.getDate()) }; };
  let anno = oggi().a, mese = oggi().m;
  const celle = new Map();   // "2026-12-20" -> <button>
  const CUORE = '<svg viewBox="0 0 32 29" aria-hidden="true"><path d="M16 28.5C7 21.6 1 16.3 1 9.6 1 5 4.6 1.5 9 1.5c2.9 0 5.4 1.5 7 3.8 1.6-2.3 4.1-3.8 7-3.8 4.4 0 8 3.5 8 8.1 0 6.7-6 12-15 18.9z"/></svg>';

  const visti = (a, m) => { const g = Dati.giorni(), pre = chiave(a, m, 1).slice(0, 8); return Object.keys(g).filter(k => g[k] && k.startsWith(pre)).length; };
  const prima = (a, m) => m === 0 ? [a - 1, 11] : [a, m - 1];

  // la griglia del mese: si rifà solo quando si cambia mese
  function disegnaMese() {
    const o = oggi();
    griglia.innerHTML = ""; celle.clear();
    $("#calMese").textContent = MESI[mese][0].toUpperCase() + MESI[mese].slice(1) + " " + anno;
    $("#calDopo").disabled = anno === o.a && mese === o.m;
    const vuote = (new Date(anno, mese, 1).getDay() + 6) % 7, quanti = new Date(anno, mese + 1, 0).getDate();
    for (let i = 0; i < vuote; i++) griglia.appendChild(document.createElement("span"));
    for (let g = 1; g <= quanti; g++) {
      const k = chiave(anno, mese, g), b = document.createElement("button");
      b.type = "button"; b.dataset.k = k; b.innerHTML = CUORE + "<b>" + g + "</b>";
      b.disabled = k > o.k; b.classList.toggle("oggi", k === o.k);
      griglia.appendChild(b); celle.set(k, b);
    }
    aggiorna();
  }
  // solo cuori, conto e tasto: niente ridisegno della griglia
  function aggiorna() {
    const g = Dati.giorni(), o = oggi();
    celle.forEach((b, k) => b.classList.toggle("visto", !!g[k]));
    const n = visti(anno, mese), qui = anno === o.a && mese === o.m;
    $("#calNumero").textContent = n;
    $("#calTesto").textContent = n === 0 ? (qui ? "giorni insieme a " + MESI[mese] + ": segnate il primo!" : "giorni insieme a " + MESI[mese])
      : (n === 1 ? "volta insieme a " : "volte insieme a ") + MESI[mese] + (qui ? ", finora" : "");
    // confronto col mese prima, per i mesi finiti
    const [pa, pm] = prima(anno, mese), np = visti(pa, pm), dif = n - np;
    $("#calConfronto").textContent = qui || (!n && !np) ? "" : dif === 0 ? "come a " + MESI[pm] : Math.abs(dif) + (dif > 0 ? " in più di " : " in meno di ") + MESI[pm];
    // a inizio mese: il riepilogo del mese appena finito
    const r = $("#calRiepilogo"), nf = visti(pa, pm);
    r.hidden = !(qui && o.g <= 7 && nf > 0);
    if (!r.hidden) r.textContent = MESI[pm][0].toUpperCase() + MESI[pm].slice(1) + " è finito: vi siete visti " + nf + (nf === 1 ? " volta" : " volte") + " ❤";
    // gli ultimi sei mesi a colpo d'occhio
    const box = $("#calMesi"), ms = [];
    let [a, m] = [o.a, o.m];
    for (let i = 0; i < 6; i++) { ms.unshift([a, m, visti(a, m)]); [a, m] = prima(a, m); }
    const max = Math.max(1, ...ms.map(x => x[2]));
    if (box.children.length !== 6) box.innerHTML = '<button type="button"><div><b></b><i></i></div><span></span></button>'.repeat(6);
    ms.forEach(([a, m, n], i) => {
      const b = box.children[i];
      b.dataset.a = a; b.dataset.m = m; b.classList.toggle("qui", a === anno && m === mese);
      b.querySelector("b").textContent = n;
      b.querySelector("i").style.height = Math.round(n / max * 100) + "%";
      b.querySelector("span").textContent = MESI[m].slice(0, 3);
      b.setAttribute("aria-label", MESI[m] + ": " + n + (n === 1 ? " volta" : " volte"));
    });
    const t = $("#calOggi"), segnato = !!g[o.k];
    t.textContent = segnato ? "❤ Oggi è segnato" : "❤ Oggi ci siamo visti";
    t.classList.toggle("fatto", segnato);
  }

  function segna(k, si) {
    Dati.cambiaGiorno(k, si);
    const b = celle.get(k);
    if (b && si) { b.classList.remove("batte"); void b.offsetWidth; b.classList.add("batte"); }
    App.vibra(si ? 25 : 12);
  }
  griglia.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.disabled) return;
    segna(b.dataset.k, !Dati.giorni()[b.dataset.k]);
  });
  $("#calOggi").addEventListener("click", () => {
    const o = oggi();
    if (Dati.giorni()[o.k]) return App.avviso("Oggi è già segnato: per toglierlo tocca il giorno");
    if (anno !== o.a || mese !== o.m) { anno = o.a; mese = o.m; disegnaMese(); }
    segna(o.k, true);
  });
  $("#calMesi").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; anno = +b.dataset.a; mese = +b.dataset.m; disegnaMese(); });
  $("#calPrima").addEventListener("click", () => { [anno, mese] = prima(anno, mese); disegnaMese(); });
  $("#calDopo").addEventListener("click", () => { if (mese === 11) { anno++; mese = 0; } else mese++; disegnaMese(); });

  Dati.ascolta(cosa => { if (cosa === "giorni" || cosa === "tutto" || cosa === "coppia") aggiorna(); });
  // tornando sulla pagina (magari è cambiato il giorno) si riparte da questo mese
  App.allaVista.push(v => { if (v === "insieme") { const o = oggi(); const cella = celle.get(o.k); if (anno !== o.a || mese !== o.m || !cella || !cella.classList.contains("oggi")) { anno = o.a; mese = o.m; disegnaMese(); } else aggiorna(); } });
  App.linguette($("#sceltaInsieme"));
  // per la schermata «Oggi»
  App.calendario = { visti, segnaOggi() { const o = oggi(); if (!Dati.giorni()[o.k]) { if (anno !== o.a || mese !== o.m) { anno = o.a; mese = o.m; disegnaMese(); } segna(o.k, true); } }, MESI };
  disegnaMese();
})();
