/**
 * HTTP-Schicht. Der Kontoname kommt aus der Sitzung, nie aus einer mitgeschickten Benutzer-ID.
 */
const { randomBytes } = require('crypto');
const { cleanAccountName } = require('./catalog');
const { createKioskService } = require('./kiosk-service');
const { readKeepHashes, proofMatches } = require('./admin-proof');

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => {
      chunks.push(chunk);
      if (chunks.reduce((sum, part) => sum + part.length, 0) > 100000) {
        reject(Object.assign(new Error('TOO_LARGE'), { status: 413, code: 'TOO_LARGE' }));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (error) {
        reject(Object.assign(new Error('JSON'), { status: 400, code: 'JSON' }));
      }
    });
    req.on('error', reject);
  });
}

function cookieName(req) {
  const header = req.headers.cookie || '';
  const match = header.match(/(?:^|;\s*)nl_session=([a-f0-9]{48})/);
  return match ? match[1] : '';
}

function send(res, status, body, extra) {
  const headers = { 'content-type': 'application/json; charset=utf-8', ...(extra || {}) };
  res.writeHead(status, headers);
  res.end(JSON.stringify(body));
}

function createApp(options) {
  const sessions = new Map();
  const service = createKioskService(options.store, options);
  const adminToken = options.adminToken || '';
  const adminKeep = Array.isArray(options.adminKeep) ? options.adminKeep : readKeepHashes();

  /**
   * Kiosk-Verwaltung: Der Browser weist den eingegebenen Admin-Code über seinen Sitzungsmerker nach.
   * Ein gesetztes KIOSK_ADMIN_TOKEN gilt weiterhin, ist dafür aber nicht mehr nötig.
   */
  function requireAdmin(req) {
    const byProof = proofMatches(req.headers['x-nl-admin-proof'], adminKeep);
    const byToken = !!adminToken && req.headers['x-kiosk-admin'] === adminToken;
    if (req.headers['x-nl-request'] !== '1' || !(byProof || byToken)) {
      throw Object.assign(new Error('ADMIN'), { status: 403, code: 'ADMIN' });
    }
  }

  function sessionName(req) {
    const token = cookieName(req);
    return token ? sessions.get(token) || '' : '';
  }

  function requireSession(req) {
    const name = sessionName(req);
    if (!name) throw Object.assign(new Error('SESSION'), { status: 401, code: 'SESSION' });
    if (req.headers['x-nl-request'] !== '1') {
      throw Object.assign(new Error('ORIGIN'), { status: 403, code: 'ORIGIN' });
    }
    return name;
  }

  async function handle(req, res) {
    const url = new URL(req.url, 'http://127.0.0.1');
    try {
      if (req.method === 'POST' && url.pathname === '/api/session/lookup') {
        if (req.headers['x-nl-request'] !== '1') return send(res, 403, { code: 'ORIGIN' });
        const body = await readBody(req);
        const name = cleanAccountName(body.name);
        if (!name) return send(res, 400, { code: 'NAME' });
        return send(res, 200, await service.lookup(name));
      }
      if (req.method === 'POST' && url.pathname === '/api/session/suggest') {
        const body = await readBody(req);
        const name = cleanAccountName(body.name);
        if (!name) return send(res, 400, { code: 'NAME' });
        return send(res, 200, await service.suggest(name));
      }
      if (req.method === 'POST' && url.pathname === '/api/session') {
        const body = await readBody(req);
        const name = cleanAccountName(body.name);
        if (!name) return send(res, 400, { code: 'NAME' });
        const opened = await service.open(name, body);
        const token = randomBytes(24).toString('hex');
        sessions.set(token, name);
        return send(res, 200, opened, {
          'set-cookie': 'nl_session=' + token + '; HttpOnly; SameSite=Lax; Path=/'
        });
      }

      if (req.method === 'POST' && url.pathname === '/api/me/account/delete') {
        const name = requireSession(req);
        await service.deleteAccount(name);
        const token = cookieName(req);
        if (token) sessions.delete(token);
        return send(res, 200, { ok: true }, {
          'set-cookie': 'nl_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'
        });
      }

      if (req.method === 'POST' && url.pathname === '/api/session/end') {
        const token = cookieName(req);
        if (token) sessions.delete(token);
        return send(res, 200, { ok: true }, {
          'set-cookie': 'nl_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'
        });
      }

      if (req.method === 'GET' && url.pathname === '/api/me/kiosk') {
        return send(res, 200, await service.read(requireSession(req)));
      }
      if (req.method === 'POST' && url.pathname === '/api/me/kiosk-unlock/acknowledge') {
        return send(res, 200, await service.acknowledgeUnlock(requireSession(req)));
      }
      if (req.method === 'POST' && url.pathname === '/api/kiosk/purchases') {
        return send(res, 200, await service.purchase(requireSession(req), await readBody(req)));
      }
      if (req.method === 'PUT' && url.pathname === '/api/me/avatar') {
        return send(res, 200, await service.saveAvatar(requireSession(req), await readBody(req)));
      }
      if (req.method === 'POST' && url.pathname === '/api/me/pin') {
        const body = await readBody(req);
        return send(res, 200, await service.setPin(requireSession(req), body.pin, body.oldPin));
      }
      if (req.method === 'POST' && url.pathname === '/api/admin/users') {
        if (req.headers['x-nl-request'] !== '1' || req.headers['x-nl-admin'] !== '1') {
          return send(res, 403, { code: 'ADMIN' });
        }
        return send(res, 200, await service.adminManage(await readBody(req)));
      }
      if (req.method === 'POST' && url.pathname === '/api/me/personal-code') {
        const body = await readBody(req);
        return send(res, 200, await service.redeemPersonalCode(requireSession(req), body.code));
      }
      if (req.method === 'POST' && url.pathname === '/api/me/kohle') {
        return send(res, 200, await service.credit(requireSession(req), await readBody(req)));
      }
      if (req.method === 'POST' && url.pathname === '/api/me/progress') {
        return send(res, 200, await service.reportProgress(requireSession(req), await readBody(req)));
      }
      if (req.method === 'POST' && url.pathname === '/api/session/rename') {
        const name = requireSession(req);
        const body = await readBody(req);
        const nextName = cleanAccountName(body.name);
        if (!nextName) return send(res, 400, { code: 'NAME' });
        const renamed = await service.rename(name, nextName);
        const token = cookieName(req);
        if (token) sessions.set(token, nextName);
        return send(res, 200, renamed);
      }
      if (req.method === 'PUT' && url.pathname.startsWith('/api/admin/cosmetics/') && url.pathname.endsWith('/discount')) {
        if (!adminToken || req.headers['x-kiosk-admin'] !== adminToken) {
          return send(res, 403, { code: 'ADMIN' });
        }
        const cosmeticId = decodeURIComponent(url.pathname.split('/')[4]);
        const name = requireSession(req);
        return send(res, 200, await service.setDiscount(name, cosmeticId, await readBody(req), true));
      }
      if (url.pathname === '/api/admin/kiosk' && req.method === 'GET') {
        requireAdmin(req);
        return send(res, 200, await service.adminCatalog());
      }
      if (url.pathname.startsWith('/api/admin/kiosk/') && (req.method === 'PUT' || req.method === 'DELETE')) {
        requireAdmin(req);
        const cosmeticId = decodeURIComponent(url.pathname.slice('/api/admin/kiosk/'.length));
        if (req.method === 'DELETE') return send(res, 200, await service.adminResetItem(cosmeticId));
        return send(res, 200, await service.adminSaveItem(cosmeticId, await readBody(req)));
      }
      send(res, 404, { code: 'NOT_FOUND' });
    } catch (error) {
      send(res, error.status || 500, { code: error.code || 'ERROR', offer: error.offer || null });
    }
  }

  return { handle, sessions, service };
}

module.exports = { createApp };
