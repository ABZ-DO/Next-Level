  // ════════════════════════════════════════
  // FIREBASE KONFIGURATION — JETZT AKTUALISIERT
  // ════════════════════════════════════════
  const firebaseConfig = {
    apiKey: "AIzaSyDv5smRHr2v8bESslKkcHD92Ef9P8iXTOI",
    authDomain: "next-level-abz.firebaseapp.com",
    databaseURL: "https://next-level-abz-default-rtdb.europe-west1.firebasedatabase.app", // WICHTIG für Bestenliste
    projectId: "next-level-abz",
    storageBucket: "next-level-abz.firebasestorage.app",
    messagingSenderId: "848071021663",
    appId: "1:848071021663:web:c418ea5269cae7a20fb7ea"
  };

  // Initialisierung
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }

  // Das hier ist das "Gehirn" für deine Bestenliste (Realtime Database)
  const _db = firebase.database(); 
