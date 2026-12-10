/**
 * Liefert die Seite und die Kontoschnittstelle zusammen aus.
 * Start: node server/index.js
 * Der Avatar hängt am eindeutigen Namen, nicht an einer E-Mail-Anmeldung.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { createApp } = require('./http');
const { rtdbStore } = require('./rtdb-store');
const { firebaseSessionStore } = require('./session-store');
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getDatabase } = require('firebase-admin/database');

const root = path.resolve(__dirname, '..');
const port = Number(process.env.PORT || 8780);
const host = process.env.HOST || (process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1');
const local = !process.env.K_SERVICE && ['localhost', '127.0.0.1', '::1'].includes(host);
const databaseUrl =
  process.env.KIOSK_DATABASE_URL ||
  'https://next-level-abz-default-rtdb.europe-west1.firebasedatabase.app';
const firebaseApp = initializeApp({
  databaseURL: databaseUrl,
  projectId: process.env.GCLOUD_PROJECT || 'next-level-abz',
  ...(process.env.FIREBASE_DATABASE_EMULATOR_HOST ? {} : { credential: applicationDefault() })
});
const auth = getAuth(firebaseApp);
const database = getDatabase(firebaseApp);
const usesDatabaseEmulator = !!process.env.FIREBASE_DATABASE_EMULATOR_HOST;
let localAccountCheck;
function localAccountAvailable() {
  if (!local || usesDatabaseEmulator) return Promise.resolve(true);
  if (!localAccountCheck) {
    let timer;
    localAccountCheck = Promise.race([
      Promise.resolve().then(() => firebaseApp.options.credential.getAccessToken()).then((result) => !!result.access_token, () => false),
      new Promise((resolve) => { timer = setTimeout(() => resolve(false), 2500); })
    ]).finally(() => clearTimeout(timer));
  }
  return localAccountCheck;
}

function createFirebaseAccountApp({ hosted = false } = {}) {
  return createApp({
    hosted,
    sessionStore: firebaseSessionStore(database),
    store: rtdbStore(database),
    adminToken: process.env.KIOSK_ADMIN_TOKEN || '',
    createFirebaseToken: (uid, claims) => auth.createCustomToken(uid, claims),
    verifyFirebaseToken: (token) => auth.verifyIdToken(token)
  });
}
const app = createFirebaseAccountApp();

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname.startsWith('/api/')) {
    const publicDefaults = req.method === 'GET' && url.pathname === '/api/badge-defaults';
    if (!publicDefaults && !(await localAccountAvailable())) {
      res.writeHead(503, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      return res.end(JSON.stringify({ code: 'ACCOUNT_UNAVAILABLE' }));
    }
    return app.handle(req, res);
  }
  let relative;
  try {
    relative = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
  } catch {
    res.writeHead(400).end();
    return;
  }
  const file = path.resolve(root, relative);
  const publicPath = path.relative(root, file).split(path.sep).join('/');
  if (!/^(?:index\.html$|(?:assets|css|data|js)\/)/.test(publicPath) ||
      !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404);
    res.end('Nicht gefunden');
    return;
  }
  if (publicPath === 'index.html' && local) {
    try {
      const markup = await fs.promises.readFile(file, 'utf8');
      const hasAccount = await localAccountAvailable();
      res.writeHead(200, { 'content-type': types['.html'], 'cache-control': 'no-store' });
      return res.end(hasAccount ? markup : markup.replace('<head>', '<head>\n<meta name="nl-firebase-mode" content="direct">'));
    } catch {
      res.writeHead(500).end('Die Startseite ist gerade nicht erreichbar.');
      return;
    }
  }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

if (require.main === module) {
  server.listen(port, host, () => {
    console.log('Next Level mit Kontoschnittstelle: http://' + host + ':' + port);
  });
}

module.exports = { server, app, createFirebaseAccountApp };
