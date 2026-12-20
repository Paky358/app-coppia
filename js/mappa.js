// MAPPA — fatta in casa con le tessere di OpenStreetMap: niente librerie, niente account, niente chiavi.
// Zoom MORBIDO (anche a metà livello): con due dita ingrandisce proprio dove sono le dita e segue le dita mentre si
// spostano; doppio tocco, rotellina e tasti + / − ingrandiscono verso il punto toccato (i tasti verso il centro).
// I segnaposto hanno sempre la stessa misura sullo schermo, a ogni zoom: restano facili da toccare.
(function () {
  const T = 256, ZMIN = 3, ZMAX = 19;
  // posizione nel «mondo» da 0 a 1 (uguale a ogni zoom)
  const lx = lng => (lng + 180) / 360;
  const ly = lat => { const s = Math.sin(Math.max(-85, Math.min(85, lat)) * Math.PI / 180); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
  const xl = x => x * 360 - 180;
  const yl = y => { const n = Math.PI - 2 * Math.PI * y; return 180 / Math.PI * Math.atan(Math.sinh(n)); };
  const tra = (a, b, c) => Math.max(b, Math.min(c, a));

  window.Mappa = function (box, opz) {
    opz = opz || {};
    let z = opz.zoom || 6, X = lx(opz.lng || 12.5), Y = ly(opz.lat || 42);
    let w = box.clientWidth, h = box.clientHeight;
    const mondo = document.createElement("div"); mondo.className = "mappa-mondo";
    const segni = document.createElement("div"); segni.className = "mappa-segni";
    mondo.appendChild(segni); box.prepend(mondo);
    const strati = new Map();   // livello -> { el, tessere }
    const punti = new Map();    // id -> { el, x, y }
    let livello = null, tCambio = 0, chiesto = 0, anima = null, meta = null, tAttesa = 0;   // meta = zoom dove sta andando un volo
    const S = () => T * 2 ** z;   // pixel del mondo intero a questo zoom

    function strato(k) {
      let s = strati.get(k);
      if (!s) { const el = document.createElement("div"); el.className = "mappa-strato"; s = { el, tessere: new Map() }; strati.set(k, s); }
      mondo.insertBefore(s.el, segni);   // quello attuale sopra gli altri
      return s;
    }
    function disegna() {
      chiesto = 0;
      if (!w || !h) return;
      Y = tra(Y, 0, 1); X = ((X % 1) + 1) % 1;
      const k = tra(Math.round(z), ZMIN, ZMAX);
      if (k !== livello) { livello = k; tCambio = performance.now(); strato(k); }
      // le mappe degli altri zoom restano sotto finché quella nuova non è arrivata tutta (niente buchi grigi; al massimo 4 s)
      const pronta = strati.get(k).pronta || performance.now() - tCambio > 4000;
      for (const [kk, s] of strati) {
        if (kk !== k && (pronta || strati.size > 3)) { ferma(s.el); s.el.remove(); strati.delete(kk); continue; }   // al massimo 3 insieme: via i più vecchi
        const f = 2 ** (z - kk), lato = T * 2 ** kk;
        s.el.style.transform = `translate(${w / 2 - X * lato * f}px,${h / 2 - Y * lato * f}px) scale(${f})`;
      }
      // mentre si vola o si passa velocemente da uno zoom all'altro non si chiedono tessere (arriverebbero tardi e
      // farebbero aspettare quelle giuste): si chiedono quando lo zoom si ferma
      if (anima || performance.now() - tCambio < 140) { posaSegni(); clearTimeout(tAttesa); tAttesa = setTimeout(ridisegna, 150); return; }
      // tessere che servono, al livello attuale
      const s = strati.get(k), f = 2 ** (z - k), lato = T * 2 ** k, n = 2 ** k;
      const sx = X * lato - w / 2 / f, sy = Y * lato - h / 2 / f;
      const x0 = Math.floor(sx / T) - 1, x1 = Math.floor((sx + w / f) / T) + 1;
      const y0 = Math.max(0, Math.floor(sy / T) - 1), y1 = Math.min(n - 1, Math.floor((sy + h / f) / T) + 1);
      // quelle che si vedono davvero (senza il bordo di riserva) dicono se questo zoom è «pronto»
      const vx0 = Math.floor(sx / T), vx1 = Math.floor((sx + w / f) / T), vy0 = Math.max(0, Math.floor(sy / T)), vy1 = Math.min(n - 1, Math.floor((sy + h / f) / T));
      let mancano = 0;
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
        const chiave = x + "/" + y, gia = s.tessere.get(chiave), siVede = x >= vx0 && x <= vx1 && y >= vy0 && y <= vy1;
        if (gia) { if (!gia.fatta && siVede) mancano++; continue; }
        if (siVede) mancano++;
        const img = new Image(); img.alt = ""; img.draggable = false;
        img.style.transform = `translate(${x * T}px,${y * T}px)`;
        img.style.opacity = "0";
        img.onload = img.onerror = () => { img.style.opacity = "1"; img.fatta = true; if (livello === k) ridisegna(); };
        img.src = `https://tile.openstreetmap.org/${k}/${((x % n) + n) % n}/${y}.png`;
        s.el.appendChild(img); s.tessere.set(chiave, img);
      }
      s.pronta = mancano === 0;
      if (!s.pronta && strati.size > 1) setTimeout(ridisegna, 4100);
      if (s.tessere.size > 150) for (const [chiave, img] of s.tessere) {
        const [x, y] = chiave.split("/").map(Number);
        if (x < x0 - 4 || x > x1 + 4 || y < y0 - 4 || y > y1 + 4) { if (!img.fatta) img.src = ""; img.remove(); s.tessere.delete(chiave); }
      }
      posaSegni();
    }
    // una tessera ancora in arrivo che non serve più: si annulla, così non fa aspettare le altre
    function ferma(el) { el.querySelectorAll("img").forEach(i => { if (!i.fatta) i.src = ""; }); }
    function posaSegni() {
      // segnaposto: sempre della stessa misura
      const SS = S();
      for (const p of punti.values()) {
        let dx = p.x - X; if (dx > .5) dx -= 1; if (dx < -.5) dx += 1;
        p.el.style.transform = `translate(${(w / 2 + dx * SS).toFixed(1)}px,${(h / 2 + (p.y - Y) * SS).toFixed(1)}px)`;
      }
    }
    const ridisegna = () => { if (!chiesto) chiesto = requestAnimationFrame(disegna); };

    // ingrandisce tenendo fermo sotto il dito il punto (px, py) della scatola
    function zoomVerso(nz, px, py) {
      nz = tra(nz, ZMIN, ZMAX);
      const wx = X + (px - w / 2) / S(), wy = Y + (py - h / 2) / S();
      z = nz; X = wx - (px - w / 2) / S(); Y = wy - (py - h / 2) / S();
      ridisegna();
    }
    // movimento morbido (tasti, doppio tocco, «tutti», vai a un posto)
    function vola(nz, nX, nY, ms) {
      fermaVolo();
      const z0 = z, X0 = X, Y0 = Y, t0 = performance.now(); ms = ms || 280;
      nz = tra(nz, ZMIN, ZMAX); meta = nz;
      const passo = t => {
        const a = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - a, 3);
        z = z0 + (nz - z0) * e; X = X0 + (nX - X0) * e; Y = Y0 + (nY - Y0) * e;
        if (a >= 1) { anima = null; meta = null; }
        disegna();
        if (a < 1) anima = requestAnimationFrame(passo);
      };
      anima = requestAnimationFrame(passo);
    }
    function fermaVolo() { if (anima) { cancelAnimationFrame(anima); anima = null; } meta = null; }
    function zoomMorbido(nz, px, py) {
      nz = tra(nz, ZMIN, ZMAX);
      const wx = X + (px - w / 2) / S(), wy = Y + (py - h / 2) / S(), S2 = T * 2 ** nz;
      vola(nz, wx - (px - w / 2) / S2, wy - (py - h / 2) / S2);
    }

    // ---- dita ----
    const dita = new Map();
    let inizio = null, mosso = false, ultimoTocco = { t: 0, x: 0, y: 0 };
    const rel = e => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    function fotografa() {
      const d = [...dita.values()];
      if (d.length === 1) return { X, Y, x: d[0].x, y: d[0].y };
      const mx = (d[0].x + d[1].x) / 2, my = (d[0].y + d[1].y) / 2;
      return { z, dist: Math.max(10, Math.hypot(d[0].x - d[1].x, d[0].y - d[1].y)), wx: X + (mx - w / 2) / S(), wy: Y + (my - h / 2) / S() };
    }
    box.addEventListener("pointerdown", e => {
      if (e.target.closest(".mappa-tasti, .mappa-credito")) return;
      fermaVolo();
      try { box.setPointerCapture(e.pointerId); } catch (er) {}
      dita.set(e.pointerId, rel(e));
      if (dita.size === 1) mosso = false;
      inizio = fotografa();
    });
    box.addEventListener("pointermove", e => {
      if (!dita.has(e.pointerId)) return;
      dita.set(e.pointerId, rel(e));
      const d = [...dita.values()];
      if (d.length === 1 && inizio.x !== undefined) {
        const dx = d[0].x - inizio.x, dy = d[0].y - inizio.y;
        if (!mosso && Math.abs(dx) + Math.abs(dy) > 8) mosso = true;
        if (mosso) { X = inizio.X - dx / S(); Y = inizio.Y - dy / S(); ridisegna(); }
      } else if (d.length >= 2 && inizio.dist) {
        mosso = true;
        const dist = Math.max(10, Math.hypot(d[0].x - d[1].x, d[0].y - d[1].y)), mx = (d[0].x + d[1].x) / 2, my = (d[0].y + d[1].y) / 2;
        z = tra(inizio.z + Math.log2(dist / inizio.dist), ZMIN, ZMAX);
        X = inizio.wx - (mx - w / 2) / S(); Y = inizio.wy - (my - h / 2) / S();   // il punto tra le dita resta tra le dita
        ridisegna();
      }
    });
    function fine(e) {
      if (!dita.has(e.pointerId)) return;
      const p = rel(e);
      dita.delete(e.pointerId);
      if (dita.size) { inizio = fotografa(); return; }   // da due dita a una: si continua a trascinare senza salti
      if (mosso || e.type !== "pointerup") return;
      const ora = Date.now();
      const doppio = ora - ultimoTocco.t < 320 && Math.hypot(p.x - ultimoTocco.x, p.y - ultimoTocco.y) < 30;
      const el = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList && x.classList.contains("segnaposto"));
      if (el && opz.tocca) { ultimoTocco.t = 0; opz.tocca(el.dataset.id); return; }
      if (doppio) { ultimoTocco.t = 0; zoomMorbido(Math.round(z) + 1, p.x, p.y); }
      else ultimoTocco = { t: ora, x: p.x, y: p.y };
    }
    box.addEventListener("pointerup", fine); box.addEventListener("pointercancel", fine);
    box.addEventListener("wheel", e => { e.preventDefault(); fermaVolo(); const p = rel(e); zoomVerso(z - Math.sign(e.deltaY) * 0.5, p.x, p.y); }, { passive: false });

    new ResizeObserver(() => { w = box.clientWidth; h = box.clientHeight; ridisegna(); }).observe(box);
    ridisegna();

    function inquadraXY(lista) {
      if (!lista.length) return null;
      if (lista.length === 1) return { z: 15, X: lx(lista[0].lng), Y: ly(lista[0].lat) };
      const xs = lista.map(p => lx(p.lng)), ys = lista.map(p => ly(p.lat));
      const dx = Math.max(...xs) - Math.min(...xs), dy = Math.max(...ys) - Math.min(...ys);
      // margini: i segnaposto sono alti 34 px e a destra ci sono i tasti
      const nz = Math.min(16, Math.log2(Math.min((w - 110) / Math.max(dx * T, 1e-9), (h - 80) / Math.max(dy * T, 1e-9))));
      const S2 = T * 2 ** nz;
      return { z: nz, X: (Math.max(...xs) + Math.min(...xs)) / 2 + 20 / S2, Y: (Math.max(...ys) + Math.min(...ys)) / 2 - 14 / S2 };
    }

    return {
      // toccando più volte di fila ogni tocco vale un livello in più (anche mentre la mappa si muove ancora)
      zoomPiu: () => zoomMorbido(meta != null ? meta + 1 : Math.floor(z + 0.01) + 1, w / 2, h / 2),
      zoomMeno: () => zoomMorbido(meta != null ? meta - 1 : Math.ceil(z - 0.01) - 1, w / 2, h / 2),
      // vai a un punto; con zoom = null resta lo zoom attuale (ma almeno 14, per vederlo bene)
      vai(lat, lng, nz, subito) {
        const q = nz == null ? Math.max(z, 14) : nz;
        if (subito) { fermaVolo(); z = tra(q, ZMIN, ZMAX); X = lx(lng); Y = ly(lat); ridisegna(); }
        else vola(q, lx(lng), ly(lat), 380);
      },
      centro: () => ({ lat: yl(Y), lng: xl(X) }),
      zoom: () => z,
      // mette tutti i punti dentro la scatola
      inquadra(lista, morbido) {
        const q = inquadraXY(lista); if (!q) return;
        if (morbido) vola(q.z, q.X, q.Y, 420); else { fermaVolo(); z = tra(q.z, ZMIN, ZMAX); X = q.X; Y = q.Y; ridisegna(); }
      },
      // dove si vede sullo schermo un punto (per le prove)
      schermo(id) { const p = punti.get(id); if (!p) return null; const SS = S(); return { x: w / 2 + (p.x - X) * SS, y: h / 2 + (p.y - Y) * SS }; },
      punto(id, lat, lng, classe, emoji) {
        let p = punti.get(id);
        if (!p) { const el = document.createElement("div"); el.dataset.id = id; el.innerHTML = "<span><i></i></span>"; segni.appendChild(el); p = { el }; punti.set(id, p); }
        p.x = lx(lng); p.y = ly(lat); p.el.className = "segnaposto " + (classe || ""); p.el.querySelector("i").textContent = emoji || "";
        ridisegna();
      },
      mostraPunto(id, si) { const p = punti.get(id); if (p) p.el.hidden = !si; },
      scegli(id) { punti.forEach((p, k) => p.el.classList.toggle("scelto", k === id)); },
      togliPunto(id) { const p = punti.get(id); if (p) { p.el.remove(); punti.delete(id); } },
      aggiorna() { w = box.clientWidth; h = box.clientHeight; ridisegna(); },
    };
  };
})();
