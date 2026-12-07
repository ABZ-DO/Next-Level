/**
 * Anmeldung mit dem persönlichen Firebase-Konto.
 * nlSignIn und nlSignOut werden aus der Kopfzeile aufgerufen.
 */
function nlSignIn() {
  const email = window.prompt('Dienstliche E-Mail des persönlichen Kontos');
  const password = window.prompt('Passwort dieses Kontos');
  if (!email || !password || !window.firebase || typeof firebase.auth !== 'function') {
    if (typeof showToast === 'function')
      showToast('Anmeldung ist in dieser Sitzung nicht verfügbar.');
    return;
  }
  firebase
    .auth()
    .signInWithEmailAndPassword(email.trim(), password)
    .then(() => {
      if (typeof showToast === 'function') showToast('Angemeldet.');
    })
    .catch(() => {
      if (typeof showToast === 'function') showToast('Anmeldung fehlgeschlagen.');
    });
}

function nlSignOut() {
  if (window.firebase && typeof firebase.auth === 'function') firebase.auth().signOut();
}
