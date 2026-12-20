// SERVICE WORKER — serve per mettere l'app come icona sul telefono e per aprirla subito anche con poca rete.
// I file dell'app: prima la rete (così si vede sempre l'ultima versione), se manca la rete quelli salvati.
// Firebase (dal sito di Google, versione fissa): salvato la prima volta e poi preso dal telefono, senza attese.
const CASSETTO = "noi-due-v1";
const APP = ["./", "index.html", "css/app.css", "js/config.js", "js/nube.js", "js/dati.js", "js/mappa.js", "js/app.js",
  "js/desideri.js", "js/posti.js", "js/accesso.js", "manifest.webmanifest", "img/icona-192.png", "img/icona-512.png"];

self.addEventListener("install", e => { e.waitUntil(caches.open(CASSETTO).then(c => c.addAll(APP)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CASSETTO).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.hostname === "www.gstatic.com" && u.pathname.startsWith("/firebasejs/")) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(f => { const c = f.clone(); caches.open(CASSETTO).then(k => k.put(e.request, c)); return f; })));
    return;
  }
  if (u.origin !== location.origin) return;   // mappa, ricerca, Firebase: sempre dalla rete
  e.respondWith(fetch(e.request).then(f => {
    if (f.ok) { const c = f.clone(); caches.open(CASSETTO).then(k => k.put(e.request, c)); }
    return f;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
});
