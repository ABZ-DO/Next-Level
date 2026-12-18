/**
 * HTTP-Schicht. Der Kontoname kommt aus der Sitzung, nie aus einer mitgeschickten Benutzer-ID.
 */
const { randomBytes, createHash } = require('crypto');
const { cleanAccountName, accountKey } = require('./catalog');
const { createKioskService } = require('./kiosk-service');
const { createAbzBox } = require('./abz-box');
const { createBonusCodes } = require('./bonus-codes');
const { badgeDefaults } = require('./badge-defaults');
const SOCIAL_DAILY = new Set(['streak', 'xp', 'prestige']);
const SOCIAL_KINDS = new Set([...SOCIAL_DAILY, 'kiosk', 'rank', 'prestige-up', 'unlock', 'share']);
const berlinDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' });
const BOARD_PUBLIC = 'name xp totalXP rank prestige module moduleFull badges achievements gender avatar profilePic showcase activeTitle activeTitleId titlePos updated streakFactor streakMax activityPos streakCount weeklyCount officeMapStreak officeMapTotal isArchived isTestUser'.split(' ');
const { createBadgeRedemption } = require('./badge-redemption');
const { readKeepHashes, proofMatches } = require('./admin-proof');
const SESSION_SECONDS = 24 * 60 * 60;
const MAX_BODY_BYTES = 100000;

function readBody(req) {
  const parse = (buffer) => {
    if (buffer.length > MAX_BODY_BYTES) {
      throw Object.assign(new Error('TOO_LARGE'), { status: 413, code: 'TOO_LARGE' });
    }
    if (!buffer.length) return {};
    try {
      return JSON.parse(buffer.toString('utf8'));
    } catch {
      throw Object.assign(new Error('JSON'), { status: 400, code: 'JSON' });
    }
  };
  // Firebase Functions has already read the stream when it hands over the request.
  if (Buffer.isBuffer(req.rawBody)) return Promise.resolve().then(() => parse(req.rawBody));
  return new Promise((resolve, reject) => {
    const chunks = [];
    let bytes = 0;
    req.on('data', (chunk) => {
      bytes += chunk.length;
      chunks.push(chunk);
      if (bytes > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('TOO_LARGE'), { status: 413, code: 'TOO_LARGE' }));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(parse(Buffer.concat(chunks)));
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function send(res, status, body, extra) {
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...(extra || {}) };
  res.writeHead(status, headers);
  res.end(JSON.stringify(body));
}

function createApp(options) {
  const hosted = options.hosted === true;
  const cookieKey = hosted ? '__session' : 'nl_session';
  const cookiePattern = new RegExp('(?:^|;\\s*)' + cookieKey + '=([a-f0-9]{48})(?:;|$)');
  const localSessions = new Map();
  const sessions = options.sessionStore || {
    get: (token) => localSessions.get(token),
    set: (token, session) => localSessions.set(token, session),
    remove: (token) => localSessions.delete(token),
    rename: (token, oldName, nextName) => {
      const session = localSessions.get(token);
      if (session?.name === oldName) session.name = nextName;
    },
    revoke: (name, except) => {
      for (const [token, session] of localSessions) {
        if (token !== except && session.name === name) localSessions.delete(token);
      }
    },
    prune: (cutoff) => {
      for (const [token, session] of localSessions) {
        if (session.expiresAt <= cutoff) localSessions.delete(token);
      }
    }
  };
  const now = options.sessionNow || Date.now;
  const service = createKioskService(options.store, options);
  const gameOptions = { now: options.now, creditActivity: service.creditActivity };
  const abzBox = createAbzBox(options.store, gameOptions);
  const bonusCodes = createBonusCodes(options.store, gameOptions);
  const defaultBadges = badgeDefaults(options.badgePermacodes);
  const badgeRedemption = createBadgeRedemption(options.store, service);
  const adminToken = options.adminToken || '';
  const adminKeep = Array.isArray(options.adminKeep) ? options.adminKeep : readKeepHashes();

  /**
   * Kiosk-Verwaltung: Der Browser weist den eingegebenen Admin-Code über seinen Sitzungsmerker nach.
   * Ein gesetztes KIOSK_ADMIN_TOKEN gilt weiterhin, ist dafür aber nicht mehr nötig.
   */
  async function hasAdmin(req) {
    if (req.headers['x-nl-request'] !== '1') return false;
    const byProof = proofMatches(req.headers['x-nl-admin-proof'], adminKeep);
    const byToken = !!adminToken && req.headers['x-kiosk-admin'] === adminToken;
    if (byProof || byToken) return true;
    const authorization = req.headers.authorization || '';
    if (!options.verifyFirebaseToken || !authorization.startsWith('Bearer ')) return false;
    try {
      const claims = await options.verifyFirebaseToken(authorization.slice(7));
      return claims.admin === true || claims.super === true;
    } catch {
      return false;
    }
  }

  async function requireAdmin(req) {
    if (!(await hasAdmin(req))) {
      throw Object.assign(new Error('ADMIN'), { status: 403, code: 'ADMIN' });
    }
  }

  function cookieName(req) {
    return (req.headers.cookie || '').match(cookiePattern)?.[1] || '';
  }

  function sessionCookie(req, token, maxAge) {
    const secure = hosted || req.socket?.encrypted ? '; Secure' : '';
    return `${cookieKey}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
  }

  async function getSession(req) {
    const token = cookieName(req);
    const session = token && await sessions.get(token);
    return session?.name && session.expiresAt > now() ? session : null;
  }

  async function startSession(req, res, name, data) {
    const startedAt = now();
    const previous = cookieName(req);
    if (previous) await sessions.remove(previous);
    await sessions.prune(startedAt);
    const token = randomBytes(24).toString('hex');
    await sessions.set(token, { name, expiresAt: startedAt + SESSION_SECONDS * 1000 });
    return send(res, 200, data, { 'set-cookie': sessionCookie(req, token, SESSION_SECONDS) });
  }

  async function requireSession(req) {
    const session = await getSession(req);
    if (!session) throw Object.assign(new Error('SESSION'), { status: 401, code: 'SESSION' });
    if (req.headers['x-nl-request'] !== '1') {
      throw Object.assign(new Error('ORIGIN'), { status: 403, code: 'ORIGIN' });
    }
    return session;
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
        if (req.headers['x-nl-request'] !== '1') return send(res, 403, { code: 'ORIGIN' });
        const body = await readBody(req);
        const name = cleanAccountName(body.name);
        if (!name) return send(res, 400, { code: 'NAME' });
        // Reload setzt die ursprüngliche 24-Stunden-Frist nicht zurück.
        if (!String(body.pin || '').trim() && (await getSession(req))?.name === name) {
          return send(res, 200, { ...(await service.read(name)), created: false, resumed: true });
        }
        const opened = await service.open(name, body);
        return await startSession(req, res, name, opened);
      }

      if (req.method === 'POST' && url.pathname === '/api/me/account/delete') {
        const { name } = await requireSession(req);
        await service.deleteAccount(name);
        await sessions.revoke(name);
        return send(res, 200, { ok: true }, {
          'set-cookie': sessionCookie(req, '', 0)
        });
      }

      if (req.method === 'POST' && url.pathname === '/api/session/end') {
        if (req.headers['x-nl-request'] !== '1') return send(res, 403, { code: 'ORIGIN' });
        const token = cookieName(req);
        if (token) await sessions.remove(token);
        return send(res, 200, { ok: true }, {
          'set-cookie': sessionCookie(req, '', 0)
        });
      }

      if (req.method === 'GET' && url.pathname === '/api/me/kiosk') {
        const { name } = await requireSession(req);
        return send(res, 200, await service.read(name));
      }
      if (req.method === 'GET' && url.pathname === '/api/me/firebase-token') {
        const { name, expiresAt } = await requireSession(req);
        if (!options.createFirebaseToken) return send(res, 503, { code: 'FIREBASE_AUTH' });
        const digest = createHash('sha256').update(name).digest('hex');
        const admin = await hasAdmin(req);
        const key = typeof options.store.resolveAccountKey === 'function'
          ? await options.store.resolveAccountKey(name) : accountKey(name);
        const token = await options.createFirebaseToken('nl_' + digest, {
          nlName: name,
          nlAccountKey: key,
          nlBoardKey: name.replace(/[.#$[\]/]/g, '_'),
          nlStatsKey: digest.slice(0, 32),
          ...(admin ? { admin: true } : {})
        });
        return send(res, 200, { token, admin, expiresAt });
      }
      if (req.method === 'GET' && url.pathname === '/api/stats/accounts') {
        if (!(await hasAdmin(req))) await requireSession(req);
        return send(res, 200, await service.accountStats());
      }
      if (req.method === 'POST' && url.pathname === '/api/me/leaderboard-consent') {
        const { name } = await requireSession(req);
        const { participate, legacyToggles, profile } = await readBody(req);
        return send(res, 200, await service.setLeaderboardConsent(name, participate, { legacyToggles, profile }));
      }
      if (req.method === 'GET' && url.pathname === '/api/me/leaderboard') {
        const { name } = await requireSession(req);
        const account = await service.progressSnapshot(name);
        if (account.leaderboardConsent !== true && !(await hasAdmin(req))) return send(res, 403, { code: 'CONSENT' });
        if (typeof options.store.listLeaderboard !== 'function') return send(res, 503, { code: 'BOARD_UNAVAILABLE' });
        const rows = await options.store.listLeaderboard(url.searchParams.get('archive') === '1');
        return send(res, 200, { rows: rows.map((row) => Object.fromEntries(BOARD_PUBLIC.filter((key) => Object.hasOwn(row, key))
          .map((key) => [key, row[key]]))) });
      }
      if (url.pathname === '/api/social' && ['GET', 'POST'].includes(req.method)) {
        const { name } = await requireSession(req);
        if (req.method === 'GET') {
          if (typeof options.store.listSocial !== 'function') return send(res, 503, { code: 'SOCIAL_UNAVAILABLE' });
          return send(res, 200, { items: await options.store.listSocial() || {} });
        }
        if (typeof options.store.publishSocial !== 'function') return send(res, 503, { code: 'SOCIAL_UNAVAILABLE' });
        const { kind, text } = await readBody(req);
        if (!SOCIAL_KINDS.has(kind) || typeof text !== 'string' || !text.trim() || text.length > 160) {
          return send(res, 400, { code: 'SOCIAL_POST' });
        }
        if (kind === 'kiosk' && (await service.progressSnapshot(name)).shareKiosk === false) {
          return send(res, 200, { posted: false, skipped: true });
        }
        const uid = 'nl_' + createHash('sha256').update(name).digest('hex');
        const ts = (options.now || Date.now)();
        const day = SOCIAL_DAILY.has(kind) ? berlinDay.format(ts) : '';
        const key = day ? `d_${uid}_${day}_${kind}` : randomBytes(16).toString('hex');
        const post = { name, uid, kind, text: text.trim(), ts, ...(day && { day }) };
        const posted = await options.store.publishSocial(key, post);
        return send(res, 200, { posted, key, day, ...(posted && { post }) });
      }
      if (req.method === 'GET' && url.pathname === '/api/badge-defaults') {
        return send(res, 200, { hashes: defaultBadges.hashes });
      }
      if (req.method === 'GET' && url.pathname === '/api/admin/badge-defaults') {
        await requireAdmin(req);
        return send(res, 200, { permacodes: defaultBadges.permacodes });
      }
      if (req.method === 'POST' && url.pathname === '/api/me/badge-code') {
        const { name } = await requireSession(req);
        const body = await readBody(req);
        return send(res, 200, await badgeRedemption.redeem(name, body, await hasAdmin(req)));
      }
      if (req.method === 'GET' && url.pathname === '/api/admin/account-names') {
        await requireAdmin(req);
        return send(res, 200, { names: await service.accountNames() });
      }
      if (url.pathname === '/api/me/abz-box' && ['GET', 'POST'].includes(req.method)) {
        const { name } = await requireSession(req);
        const status = await (req.method === 'POST' ? abzBox.send(name) : abzBox.status(name));
        if (!status.account) status.account = await service.progressSnapshot(name);
        return send(res, 200, status);
      }
      if (req.method === 'POST' && url.pathname === '/api/me/bonus-code') {
        const { name } = await requireSession(req);
        const body = await readBody(req);
        return send(res, 200, await bonusCodes.redeem(name, body.code));
      }
      if (url.pathname === '/api/admin/bonus-codes' && ['GET', 'POST'].includes(req.method)) {
        await requireAdmin(req);
        if (req.method === 'POST') return send(res, 200, await bonusCodes.create(await readBody(req)));
        return send(res, 200, { rows: (await bonusCodes.list()).slice(0, 100) });
      }
      const deleteBonus = url.pathname.match(/^\/api\/admin\/bonus-codes\/([a-f0-9]{64})$/);
      if (req.method === 'DELETE' && deleteBonus) {
        await requireAdmin(req);
        return send(res, 200, await bonusCodes.remove(deleteBonus[1]));
      }
      if (req.method === 'POST' && url.pathname === '/api/me/kiosk-unlock/acknowledge') {
        const { name } = await requireSession(req);
        return send(res, 200, await service.acknowledgeUnlock(name));
      }
      if (req.method === 'POST' && url.pathname === '/api/kiosk/purchases') {
        const { name } = await requireSession(req);
        return send(res, 200, await service.purchase(name, await readBody(req), await hasAdmin(req)));
      }
      if (req.method === 'PUT' && url.pathname === '/api/me/avatar') {
        const { name } = await requireSession(req);
        return send(res, 200, await service.saveAvatar(name, await readBody(req), await hasAdmin(req)));
      }
      if (req.method === 'POST' && url.pathname === '/api/me/pin') {
        const body = await readBody(req);
        const { name } = await requireSession(req);
        const updated = await service.setPin(name, body.pin, body.oldPin);
        await sessions.revoke(name);
        return await startSession(req, res, name, updated);
      }
      if (req.method === 'POST' && url.pathname === '/api/admin/users') {
        await requireAdmin(req);
        const body = await readBody(req);
        const updated = await service.adminManage(body);
        if (body.resetPin || body.delete || body.nextName) await sessions.revoke(cleanAccountName(body.name));
        return send(res, 200, updated);
      }
      if (req.method === 'GET' && url.pathname === '/api/admin/account-activity') {
        await requireAdmin(req);
        const name = cleanAccountName(url.searchParams.get('name'));
        if (!name) return send(res, 400, { code: 'NAME' });
        return send(res, 200, await service.adminAccountActivity(name, url.searchParams.get('include') === 'wallet'));
      }
      if (req.method === 'GET' && url.pathname === '/api/admin/leaderboard-profile') {
        await requireAdmin(req);
        const name = cleanAccountName(url.searchParams.get('name'));
        if (!name) return send(res, 400, { code: 'NAME' });
        if (typeof options.store.adminLeaderboardProfile !== 'function') return send(res, 503, { code: 'PROFILE_UNAVAILABLE' });
        const archive = url.searchParams.get('archive') === '1';
        const test = url.searchParams.get('test') === '1';
        const [profile, activity] = await Promise.allSettled([
          options.store.adminLeaderboardProfile(name, { archive, test }),
          archive || test ? null : service.adminAccountActivity(name, true)
        ]);
        if (profile.status === 'rejected' && activity.status === 'rejected' && activity.reason?.code !== 'NO_ACCOUNT') {
          throw profile.reason;
        }
        return send(res, 200, {
          ...(profile.status === 'fulfilled' && profile.value),
          dates: activity.status === 'fulfilled' ? activity.value : null,
          incomplete: profile.status === 'rejected' || !!profile.value?.incomplete ||
            (activity.status === 'rejected' && activity.reason?.code !== 'NO_ACCOUNT')
        });
      }
      if (req.method === 'POST' && url.pathname === '/api/me/personal-code') {
        const body = await readBody(req);
        const { name } = await requireSession(req);
        return send(res, 200, await service.redeemPersonalCode(name, body.code));
      }
      if (req.method === 'POST' && url.pathname === '/api/me/kohle') {
        const { name } = await requireSession(req);
        return send(res, 200, await service.credit(name, await readBody(req)));
      }
      if (req.method === 'POST' && url.pathname === '/api/me/reward-sync') {
        const { name } = await requireSession(req);
        return send(res, 200, await service.syncCatalogRewards(name, await readBody(req)));
      }
      if (req.method === 'POST' && url.pathname === '/api/me/progress') {
        const { name } = await requireSession(req);
        return send(res, 200, await service.reportProgress(name, await readBody(req)));
      }
      if (req.method === 'POST' && url.pathname === '/api/session/rename') {
        const { name } = await requireSession(req);
        const body = await readBody(req);
        const nextName = cleanAccountName(body.name);
        if (!nextName) return send(res, 400, { code: 'NAME' });
        const renamed = await service.rename(name, nextName);
        const token = cookieName(req);
        await sessions.revoke(name, token);
        await sessions.rename(token, name, nextName);
        return send(res, 200, renamed);
      }
      if (req.method === 'PUT' && url.pathname.startsWith('/api/admin/cosmetics/') && url.pathname.endsWith('/discount')) {
        if (!adminToken || req.headers['x-kiosk-admin'] !== adminToken) {
          return send(res, 403, { code: 'ADMIN' });
        }
        const cosmeticId = decodeURIComponent(url.pathname.split('/')[4]);
        const { name } = await requireSession(req);
        return send(res, 200, await service.setDiscount(name, cosmeticId, await readBody(req), true));
      }
      if (url.pathname === '/api/admin/kiosk' && req.method === 'GET') {
        await requireAdmin(req);
        return send(res, 200, await service.adminCatalog());
      }
      if (url.pathname === '/api/admin/kiosk/seasons' && req.method === 'POST') {
        await requireAdmin(req);
        return send(res, 200, await service.adminSaveSeason(null, await readBody(req)));
      }
      const seasonPath = url.pathname.match(/^\/api\/admin\/kiosk\/seasons\/(season-[a-f0-9]{16})$/);
      if (seasonPath && req.method === 'PUT') {
        await requireAdmin(req);
        return send(res, 200, await service.adminSaveSeason(seasonPath[1], await readBody(req)));
      }
      if (url.pathname.startsWith('/api/admin/kiosk/') && (req.method === 'PUT' || req.method === 'DELETE')) {
        await requireAdmin(req);
        const cosmeticId = decodeURIComponent(url.pathname.slice('/api/admin/kiosk/'.length));
        if (req.method === 'DELETE') return send(res, 200, await service.adminResetItem(cosmeticId));
        return send(res, 200, await service.adminSaveItem(cosmeticId, await readBody(req)));
      }
      send(res, 404, { code: 'NOT_FOUND' });
    } catch (error) {
      send(res, error.status || 500, { code: error.code || 'ERROR', offer: error.offer || null });
    }
  }

  return { handle, service };
}

module.exports = { createApp };
