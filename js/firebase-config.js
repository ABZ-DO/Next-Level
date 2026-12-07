/**
 * Firebase-Projekt next-level-abz.
 * Der API-Schlüssel ist öffentlich; der Zugriff wird über die Datenbankregeln begrenzt.
 * _db wird von firebase-api.js im selben klassischen Skriptkontext genutzt.
 */
const firebaseConfig = {
  apiKey: 'AIzaSyDv5smRHr2v8bESslKkcHD92Ef9P8iXTOI',
  authDomain: 'next-level-abz.firebaseapp.com',
  databaseURL: 'https://next-level-abz-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'next-level-abz',
  storageBucket: 'next-level-abz.firebasestorage.app',
  messagingSenderId: '848071021663',
  appId: '1:848071021663:web:c418ea5269cae7a20fb7ea'
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const _db = firebase.database();
