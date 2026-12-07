/**
 * Setzt die Rollen-Claims für genau eine UID.
 * Aufruf, nachdem ein Dienstkonto als GOOGLE_APPLICATION_CREDENTIALS liegt:
 *   node functions/set-role.js <uid> admin
 *   node functions/set-role.js <uid> super
 * super schließt admin ein. Es wird kein Passwort gelesen oder gespeichert.
 */
const admin = require('firebase-admin');

const uid = process.argv[2];
const role = process.argv[3];
if (!uid || (role !== 'admin' && role !== 'super')) {
  console.error('Aufruf: node functions/set-role.js <uid> admin|super');
  process.exit(1);
}

admin.initializeApp();
const claims = role === 'super' ? { admin: true, super: true } : { admin: true, super: false };

admin
  .auth()
  .setCustomUserClaims(uid, claims)
  .then(() => {
    console.log('Claims gesetzt. Die Person muss sich neu anmelden.');
    process.exit(0);
  })
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
