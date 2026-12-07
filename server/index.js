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

const root = path.resolve(__dirname, '..');
const port = Number(process.env.PORT || 8780);
const databaseUrl =
  process.env.KIOSK_DATABASE_URL ||
  'https://next-level-abz-default-rtdb.europe-west1.firebasedatabase.app';
const app = createApp({ store: rtdbStore(databaseUrl), adminToken: process.env.KIOSK_ADMIN_TOKEN || '' });

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname.startsWith('/api/')) return app.handle(req, res);
  const relative = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
  const file = path.resolve(root, relative);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404);
    res.end('Nicht gefunden');
    return;
  }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

if (require.main === module) {
  server.listen(port, '127.0.0.1', () => {
    console.log('Next Level mit Kontoschnittstelle: http://127.0.0.1:' + port);
  });
}

module.exports = { server, app };
