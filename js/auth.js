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
  if (window.firebase && typeof firebase.auth === 'function') {
    firebase.auth().signOut().then(() => nlSyncFirebaseSession()).catch(() => {});
  }
}

window.updateSessionChrome = () => {
  if (typeof nlAdminChanged === 'function') nlAdminChanged();
};

function nlUsesDirectFirebase() {
  const page = typeof location !== 'undefined' ? location : window.location;
  const hostname = page?.hostname || '';
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
  return page?.protocol === 'file:' || hostname.endsWith('.github.io') ||
    (local && (window.document?.querySelector?.('meta[name="nl-firebase-mode"]')?.content === 'direct' ||
      new URLSearchParams(page.search).get('firebase') === 'direct'));
}

function nlNetworkDeadline(work, ms = 10000) {
  let timer;
  return Promise.race([
    Promise.resolve(work),
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(Object.assign(new Error('TIMEOUT'), { code: 'TIMEOUT' })), ms);
    })
  ]).finally(() => clearTimeout(timer));
}

let nlFirebaseWork = Promise.resolve();
let nlFirebaseIdentity = '';
let nlInitialFirebaseUser;
let nlFirebaseExpiry;
let nlFirebaseUntil = 0;
let nlFirebaseStatus = '';
const nlPlayerUser = (user) => /^nl_[a-f0-9]{64}$/.test(user?.uid || '');

function nlFirebaseInitialUser(auth) {
  if (!nlInitialFirebaseUser) {
    nlInitialFirebaseUser = new Promise((resolve) => {
      const unsubscribe = auth.onAuthStateChanged(() => { unsubscribe(); resolve(); });
    });
  }
  return nlInitialFirebaseUser;
}

async function nlCloudAdminHeaders() {
  const headers = { 'content-type': 'application/json', 'x-nl-request': '1' };
  const proof = window.NLSecurity?.adminProof();
  if (proof) headers['x-nl-admin-proof'] = proof;
  const user = window.firebase?.auth?.().currentUser;
  if (user && !nlPlayerUser(user)) {
    try { headers.authorization = 'Bearer ' + await user.getIdToken(); }
    catch { /* Der Code-Nachweis kann unabhängig funktionieren. */ }
  }
  return headers;
}

/** Mehrspieler-Zugriffe gehören zur PIN-Sitzung, nicht zum Namen aus localStorage. */
function nlSyncFirebaseSession({ end = false } = {}) {
  // The direct SDK calls are governed by the deployed database rules; they do
  // not need to wait for a PIN token or a previous staff Firebase session.
  if (!end && nlUsesDirectFirebase()) {
    nlFirebaseStatus = '';
    return Promise.resolve(true);
  }
  if (!window.firebase?.auth) {
    nlFirebaseStatus = 'FIREBASE_AUTH';
    return Promise.resolve(false);
  }
  const auth = firebase.auth();
  const work = nlFirebaseWork.catch(() => {}).then(async () => {
    await nlFirebaseInitialUser(auth);
    if (!end && typeof kioskOpening !== 'undefined' && !kioskAccount && kioskOpening) await kioskOpening;
    const name = end || typeof kioskAccount === 'undefined' || !kioskAccount ? '' : kioskName;
    const proof = name ? window.NLSecurity?.adminProof() || '' : '';
    const identity = name ? name + '\n' + proof : '';
    if (!end && !name && auth.currentUser && !nlPlayerUser(auth.currentUser)) return true;
    if (name && identity === nlFirebaseIdentity && nlPlayerUser(auth.currentUser) && Date.now() < nlFirebaseUntil) {
      nlFirebaseStatus = '';
      return true;
    }
    if (!name) {
      clearTimeout(nlFirebaseExpiry);
      if (auth.currentUser) await auth.signOut();
      nlFirebaseIdentity = '';
      nlFirebaseUntil = 0;
      nlFirebaseStatus = 'SESSION';
      return false;
    }
    // Ein dienstliches Firebase-Konto hat nicht die Spieler-Claims.
    // Seinen Admin-Nachweis ggf. vor dem Wechsel an den Kontoserver weiterreichen.
    const headers = await nlCloudAdminHeaders();
    const response = await fetch('/api/me/firebase-token', {
      headers,
      credentials: 'same-origin',
      ...(typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? { signal: AbortSignal.timeout(10000) } : {})
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.token) {
      nlFirebaseStatus = data?.code || ((response.ok || response.status === 404) ? 'API_RESPONSE' : 'FIREBASE_AUTH');
      return false;
    }
    const { token, expiresAt } = data;
    if (typeof token !== 'string' || !(expiresAt > Date.now()) || kioskName !== name) {
      nlFirebaseStatus = 'SESSION';
      return false;
    }
    clearTimeout(nlFirebaseExpiry);
    await auth.setPersistence(firebase.auth.Auth.Persistence.NONE);
    const credential = await auth.signInWithCustomToken(token);
    nlFirebaseIdentity = identity;
    nlFirebaseUntil = expiresAt;
    nlFirebaseStatus = '';
    window.firebaseReconnectLeaderboard?.();
    nlFirebaseExpiry = setTimeout(() => {
      if (nlFirebaseIdentity === identity && auth.currentUser?.uid === credential.user.uid) {
        nlSyncFirebaseSession({ end: true });
      }
    }, Math.max(0, expiresAt - Date.now()));
    return true;
  });
  nlFirebaseWork = work;
  return work.catch((error) => {
    nlFirebaseStatus = error.code || 'FIREBASE_AUTH';
    console.warn('Firebase-Sitzung:', error.message);
    return false;
  });
}

function nlFirebaseFailureMessage(fallback = 'Der Live-Feed ist gerade nicht erreichbar.') {
  if (nlFirebaseStatus === 'SESSION' || nlFirebaseStatus === 'PIN_REQUIRED') return 'Bitte melde dich erneut mit deiner PIN an.';
  if (nlFirebaseStatus === 'NOT_FOUND' || nlFirebaseStatus === 'API_RESPONSE') return 'Diese Seite ist nicht mit dem Next-Level-Kontoserver verbunden.';
  return fallback;
}
