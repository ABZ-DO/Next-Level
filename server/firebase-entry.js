const { onRequest } = require('firebase-functions/v2/https');
const { createFirebaseAccountApp } = require('./index');

const app = createFirebaseAccountApp({ hosted: true });

exports.nextLevelApi = onRequest({ region: 'europe-west1' }, app.handle);
