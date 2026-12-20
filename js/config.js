// COLLEGAMENTO A FIREBASE — i dati del progetto Firebase della coppia «app coppia» (NON sono password: servono a trovare
// il progetto, la sicurezza la fanno l'accesso e le regole). Con null l'app resta su un telefono solo, coi dati salvati lì.
// Progetto NUOVO e separato, creato dal proprietario il 20 dic 2026: mai quello di Revel House.
window.CONFIG_NUBE = {
  apiKey: "AIzaSyAPHlXbC6ZkD5kwBXehm__WxUKWQtVfntQ",
  authDomain: "app-coppia-62565.firebaseapp.com",
  projectId: "app-coppia-62565",
  storageBucket: "app-coppia-62565.firebasestorage.app",
  messagingSenderId: "978866620119",
  appId: "1:978866620119:web:9b301be7037dcb458a1292",
};

// ENTRA CON GOOGLE — ACCESO il 20 dic 2026 (il proprietario ha acceso «Google» in Firebase (Authentication → Metodo di accesso)
// e messo paky358.github.io tra i domini autorizzati). Con false tutto resta come prima (accesso anonimo, nessun tasto Google).
// Con true: chi apre l'app la prima volta entra con Google; chi è già dentro può collegare il suo account senza perdere niente.
window.ACCESSO_GOOGLE = true;
