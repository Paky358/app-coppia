// MAPPA — fatta in casa con le tessere di OpenStreetMap: niente librerie, niente account, niente chiavi.
// Si trascina col dito, si allarga con due dita, col doppio tocco o coi tasti + e −.
(function () {
  const T = 256, ZMIN = 3, ZMAX = 19;
  const lng2x = (lng, z) => (lng + 180) / 360 * T * 2 ** z;
  const lat2y = (lat, z) => { const s = Math.sin(lat * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * T * 2 ** z; };
  const x2lng = (x, z) => x / (T * 2 ** z) * 360 - 180;
  const y2lat = (y, z) => { const n = Math.PI - 2 * Math.PI * y / (T * 2 ** z); return 180 / Math.PI * Math.atan(Math.sinh(n)); };

  window.Mappa = function (box, opz) {
    opz = opz || {};
    let z = opz.zoom || 6, cx = lng2x(opz.lng || 12.5, z), cy = lat2y(opz.lat || 42, z);
    let w = box.clientWidth, h = box.clientHeight;
    const mondo = document.createElement("div"); mondo.className = "mappa-mondo";
    let strato = document.createElement("div"); strato.className = "mappa-strato";
    const segni = document.createElement("div"); segni.className = "mappa-strato";
    mondo.append(strato, segni); box.prepend(mondo);
    let tessere = new Map();
    const punti = new Map();   // id -> { el, lat, lng }
    let scala = 1, perno = null, ridisegno = 0;

    function posa() {
      mondo.style.transform = perno
        ? `translate(${perno.x}px,${perno.y}px) scale(${scala}) translate(${-perno.x}px,${-perno.y}px) translate(${w / 2 - cx}px,${h / 2 - cy}px)`
        : `translate(${w / 2 - cx}px,${h / 2 - cy}px)`;
      if (!ridisegno) ridisegno = requestAnimationFrame(() => { ridisegno = 0; tessereVisibili(); });
    }
    function tessereVisibili() {
      if (!w || !h) return;
      const n = 2 ** z, m = 1;
      const x0 = Math.floor((cx - w / 2) / T) - m, x1 = Math.floor((cx + w / 2) / T) + m;
      const y0 = Math.max(0, Math.floor((cy - h / 2) / T) - m), y1 = Math.min(n - 1, Math.floor((cy + h / 2) / T) + m);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
        const k = z + "/" + x + "/" + y;
        if (tessere.has(k)) continue;
        const img = new Image(); img.alt = ""; img.draggable = false;
        img.style.transform = `translate(${x * T}px,${y * T}px)`;
        img.style.opacity = "0"; img.onload = () => { img.style.opacity = "1"; };
        img.src = `https://tile.openstreetmap.org/${z}/${((x % n) + n) % n}/${y}.png`;
        strato.appendChild(img); tessere.set(k, img);
      }
      // togli quelle molto lontane, per non accumularle
      if (tessere.size > 120) for (const [k, img] of tessere) {
        const [, x, y] = k.split("/").map(Number);
        if (x < x0 - 3 || x > x1 + 3 || y < y0 - 3 || y > y1 + 3) { img.remove(); tessere.delete(k); }
      }
    }
    function mettiPunto(p) { p.el.style.transform = `translate(${lng2x(p.lng, z)}px,${lat2y(p.lat, z)}px)`; }

    // cambia zoom tenendo fermo il punto (px, py) della scatola
    function zoomA(nz, px, py) {
      nz = Math.max(ZMIN, Math.min(ZMAX, Math.round(nz)));
      if (px === undefined) { px = w / 2; py = h / 2; }
      const wx = cx - w / 2 + px, wy = cy - h / 2 + py, f = 2 ** (nz - z);
      cx = wx * f - px + w / 2; cy = wy * f - py + h / 2;
      if (nz !== z) {
        z = nz;
        const vecchio = strato; strato = document.createElement("div"); strato.className = "mappa-strato";
        mondo.insertBefore(strato, segni); tessere = new Map();
        // il vecchio resta sotto, ingrandito al posto giusto, finché arrivano le tessere nuove (niente buco bianco)
        vecchio.style.transformOrigin = "0 0"; vecchio.style.transform = `scale(${f})`;
        setTimeout(() => vecchio.remove(), 900);
        punti.forEach(mettiPunto);
      }
      scala = 1; perno = null; posa();
    }

    // ---- dita ----
    const dita = new Map(); let inizio = null, mosso = false, ultimoTocco = 0;
    box.addEventListener("pointerdown", e => {
      if (e.target.closest(".mappa-tasti, .mappa-credito")) return;
      box.setPointerCapture(e.pointerId);
      dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
      mosso = false; inizio = sottoFoto();
    });
    function sottoFoto() {
      const d = [...dita.values()], r = box.getBoundingClientRect();
      if (d.length === 1) return { cx, cy, x: d[0].x, y: d[0].y };
      return { cx, cy, dist: Math.hypot(d[0].x - d[1].x, d[0].y - d[1].y), mx: (d[0].x + d[1].x) / 2 - r.left, my: (d[0].y + d[1].y) / 2 - r.top };
    }
    box.addEventListener("pointermove", e => {
      if (!dita.has(e.pointerId)) return;
      dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const d = [...dita.values()];
      if (d.length === 1 && inizio.x !== undefined) {
        const dx = d[0].x - inizio.x, dy = d[0].y - inizio.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) mosso = true;
        if (mosso) { cx = inizio.cx - dx; cy = inizio.cy - dy; posa(); }
      } else if (d.length === 2 && inizio.dist) {
        mosso = true;
        scala = Math.hypot(d[0].x - d[1].x, d[0].y - d[1].y) / inizio.dist;
        perno = { x: inizio.mx, y: inizio.my }; posa();
      }
    });
    function fine(e) {
      if (!dita.has(e.pointerId)) return;
      const eranoDue = dita.size === 2;
      dita.delete(e.pointerId);
      if (eranoDue && perno) { const p = perno; zoomA(z + Math.log2(scala), p.x, p.y); }
      if (dita.size) { inizio = sottoFoto(); mosso = true; return; }
      if (!mosso && e.type === "pointerup") {
        const ora = Date.now(), r = box.getBoundingClientRect();
        if (ora - ultimoTocco < 300) { zoomA(z + 1, e.clientX - r.left, e.clientY - r.top); ultimoTocco = 0; }
        else {
          ultimoTocco = ora;
          const el = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList && x.classList.contains("segnaposto"));
          if (el && opz.tocca) opz.tocca(el.dataset.id);
        }
      }
    }
    box.addEventListener("pointerup", fine); box.addEventListener("pointercancel", fine);
    box.addEventListener("wheel", e => { e.preventDefault(); const r = box.getBoundingClientRect(); zoomA(z + (e.deltaY < 0 ? 1 : -1), e.clientX - r.left, e.clientY - r.top); }, { passive: false });

    new ResizeObserver(() => { w = box.clientWidth; h = box.clientHeight; posa(); }).observe(box);
    posa();

    return {
      zoomPiu: () => zoomA(z + 1), zoomMeno: () => zoomA(z - 1),
      vai(lat, lng, nz) { if (nz) { z = nz; tessere.forEach(i => i.remove()); tessere = new Map(); punti.forEach(mettiPunto); } cx = lng2x(lng, z); cy = lat2y(lat, z); posa(); },
      centro: () => ({ lat: y2lat(cy, z), lng: x2lng(cx, z) }),
      // mette tutti i punti dentro la scatola
      inquadra(lista) {
        if (!lista.length) return;
        if (lista.length === 1) return this.vai(lista[0].lat, lista[0].lng, 15);
        let nz = 16;
        for (; nz > ZMIN; nz--) {
          const xs = lista.map(p => lng2x(p.lng, nz)), ys = lista.map(p => lat2y(p.lat, nz));
          if (Math.max(...xs) - Math.min(...xs) < w - 120 && Math.max(...ys) - Math.min(...ys) < h - 110) break;
        }
        const lat = (Math.max(...lista.map(p => p.lat)) + Math.min(...lista.map(p => p.lat))) / 2;
        const lng = (Math.max(...lista.map(p => p.lng)) + Math.min(...lista.map(p => p.lng))) / 2;
        this.vai(lat, lng, nz); cy -= 12; posa();
      },
      punto(id, lat, lng, classe, emoji) {
        let p = punti.get(id);
        if (!p) { const el = document.createElement("div"); el.dataset.id = id; el.innerHTML = "<span></span>"; segni.appendChild(el); p = { el }; punti.set(id, p); }
        p.lat = lat; p.lng = lng; p.el.className = "segnaposto " + (classe || ""); p.el.firstChild.textContent = emoji || "";
        mettiPunto(p);
      },
      mostraPunto(id, si) { const p = punti.get(id); if (p) p.el.hidden = !si; },
      scegli(id) { punti.forEach((p, k) => p.el.classList.toggle("scelto", k === id)); },
      togliPunto(id) { const p = punti.get(id); if (p) { p.el.remove(); punti.delete(id); } },
      aggiorna() { w = box.clientWidth; h = box.clientHeight; posa(); },
    };
  };
})();
