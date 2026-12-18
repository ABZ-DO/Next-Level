/* Sicherheitshelfer: Hash, Ausgabe-Escaping, Admin-Sitzung, Bildprüfung.
   Klassisches Skript, absichtlich ohne Modul, damit app.js und firebase-api.js
   dieselben Funktionen nutzen. Geheimnisse stehen hier nur als SHA-256. */
(function (root) {
  'use strict';

  function rotr(n, s) {
    return (n >>> s) | (n << (32 - s));
  }

  /** SHA-256, UTF-8, synchron. Funktioniert auch beim Öffnen per file://. */
  function sha256(message) {
    const K = new Uint32Array([
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4,
      0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe,
      0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f,
      0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
      0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc,
      0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
      0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116,
      0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ]);
    const bytes = new TextEncoder().encode(String(message));
    const bitLen = bytes.length * 8;
    const withPad = new Uint8Array((bytes.length + 9 + 63) & ~63);
    withPad.set(bytes);
    withPad[bytes.length] = 0x80;
    const view = new DataView(withPad.buffer);
    const hi = Math.floor(bitLen / 0x100000000);
    view.setUint32(withPad.length - 8, hi, false);
    view.setUint32(withPad.length - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667,
      h1 = 0xbb67ae85,
      h2 = 0x3c6ef372,
      h3 = 0xa54ff53a;
    let h4 = 0x510e527f,
      h5 = 0x9b05688c,
      h6 = 0x1f83d9ab,
      h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let i = 0; i < withPad.length; i += 64) {
      for (let t = 0; t < 16; t++) w[t] = view.getUint32(i + t * 4, false);
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }
      let a = h0,
        b = h1,
        c = h2,
        d = h3,
        e = h4,
        f = h5,
        g = h6,
        h = h7;
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g;
        g = f;
        f = e;
        e = (d + t1) >>> 0;
        d = c;
        c = b;
        b = a;
        a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0;
      h1 = (h1 + b) >>> 0;
      h2 = (h2 + c) >>> 0;
      h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0;
      h5 = (h5 + f) >>> 0;
      h6 = (h6 + g) >>> 0;
      h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => v.toString(16).padStart(8, '0')).join('');
  }

  function eqHash(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }

  function esc(value) {
    return String(value ?? '').replace(
      /[&<>"']/g,
      (ch) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        })[ch]
    );
  }

  function clip(value, max) {
    if (typeof value !== 'string') return '';
    const limit = max > 0 ? max : 200;
    return value.replace(/[\u0000-\u001F\u007F]/g, '').slice(0, limit);
  }

  function num(value, min, max, fallback) {
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function cleanName(name) {
    const s = clip(String(name || '').trim(), 40);
    if (!s || /[<>]/.test(s)) return '';
    return s;
  }

  function isSafeImage(src) {
    if (typeof src !== 'string' || src.length < 32 || src.length > 200000) return false;
    const match = src.match(/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=\s]+)$/);
    if (!match) return false;
    let head = '';
    try {
      head = atob(match[2].replace(/\s/g, '').slice(0, 24));
    } catch (e) {
      return false;
    }
    if (head.length < 3) return false;
    if (match[1] === 'png')
      return (
        head.charCodeAt(0) === 0x89 && head.charCodeAt(1) === 0x50 && head.charCodeAt(2) === 0x4e
      );
    return (
      head.charCodeAt(0) === 0xff && head.charCodeAt(1) === 0xd8 && head.charCodeAt(2) === 0xff
    );
  }

  function safeEmoji(value) {
    const s = clip(value, 16);
    if (!s || /[<>&"'`]/.test(s)) return '';
    return s;
  }

  /** data-URL bleibt, kurzes Emoji bleibt, alles andere fällt weg. */
  function safePicValue(value) {
    if (isSafeImage(value)) return value;
    return safeEmoji(value);
  }

  function fillPic(el, src) {
    if (!el) return;
    while (el.firstChild) el.removeChild(el.firstChild);
    if (isSafeImage(src)) {
      const img = document.createElement('img');
      img.alt = 'Profilbild';
      img.src = src;
      el.appendChild(img);
      return;
    }
    el.textContent = safeEmoji(src) || '👤';
  }

  function packEntry(obj) {
    try {
      return encodeURIComponent(JSON.stringify(obj));
    } catch (e) {
      return '';
    }
  }

  function unpackEntry(raw) {
    if (!raw || typeof raw !== 'string') return null;
    try {
      const json = raw.charAt(0) === '%' ? JSON.parse(decodeURIComponent(raw)) : JSON.parse(raw);
      if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
      return json;
    } catch (e) {
      return null;
    }
  }

  function migrateHash(stored, known) {
    if (typeof stored !== 'string' || !stored) return stored;
    if (known && known.has(stored)) return stored;
    try {
      const plain = atob(stored);
      if (btoa(plain) !== stored) return stored;
      const next = sha256(plain);
      if (known && known.has(next)) return next;
    } catch (e) {
      /* kein altes Base64 */
    }
    return stored;
  }

  function sanitizeAvatar(avatar) {
    if (!avatar || typeof avatar !== 'object' || Array.isArray(avatar)) return null;
    const id = (value) =>
      typeof value === 'string' && /^[a-z0-9-]{1,32}$/.test(value) ? value : '';
    const slots = [
      'character',
      'skin',
      'eyes',
      'hair',
      'body',
      'expression',
      'hairColor',
      'hairStyle',
      'beardColor',
      'beardStyle',
      'hatColor',
      'hatStyle',
      'top',
      'accessory',
      'background',
      'skinColor',
      'hairStyle',
      'eyes',
      'eyebrows',
      'mouth',
      'headwearStyle',
      'headwearColor',
      'clothes',
      'clothesColor',
      'clothesGraphic',
      'glasses',
      'jewelry',
      'costume',
      'frame',
      'title',
      'backgroundColor'
    ];
    const next = {};
    slots.forEach((key) => {
      next[key] = id(avatar[key]);
    });
    if (avatar.schemaVersion === 2) next.schemaVersion = 2;
    if (avatar.style === 'avataaars') next.style = 'avataaars';
    if (avatar.styleVersion === '11.2.0') next.styleVersion = '11.2.0';
    if (typeof avatar.seed === 'string' && /^nl-[a-z0-9-]{1,40}$/.test(avatar.seed)) next.seed = avatar.seed;
    const tint = String(avatar.beardTint || '').replace('#', '').toLowerCase();
    if (/^[0-9a-f]{6}$/.test(tint)) next.beardTint = tint;
    if (slots.every((key) => !next[key]) && !next.seed) return null;
    return next;
  }

  function validateImport(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw))
      return { ok: false, error: 'Format' };
    if (raw._isAdmin || raw._isSuperAdmin || raw.role || raw.uid || raw.admin) {
      return { ok: false, error: 'Privilegierte Felder sind im Import nicht erlaubt.' };
    }
    const name = cleanName(raw.name || '');
    if (!name) return { ok: false, error: 'Name fehlt oder ist ungültig.' };
    const xp = num(raw.xp, 0, 5000000, -1);
    const totalXP = num(raw.totalXP, 0, 5000000, -1);
    if (xp < 0 || totalXP < 0)
      return { ok: false, error: 'XP liegt außerhalb des erlaubten Bereichs.' };
    const lists = [
      'usedCodes',
      'unlockedBadges',
      'unlockedAchievements',
      'logbuch',
      'absences',
      'ownedCosmetics'
    ];
    for (const key of lists) {
      if (raw[key] !== undefined && !Array.isArray(raw[key]))
        return { ok: false, error: key + ' muss eine Liste sein.' };
      if (Array.isArray(raw[key]) && raw[key].length > 500)
        return { ok: false, error: key + ' ist zu lang.' };
    }
    return {
      ok: true,
      value: {
        name,
        xp,
        totalXP,
        kohle: num(raw.kohle, 0, 5000000, Math.floor(totalXP / 10)),
        prestige: num(raw.prestige, 0, 5, 0),
        gender: ['male', 'divers'].includes(raw.gender) ? raw.gender : 'female',
        module: clip(String(raw.module || ''), 80),
        theme: raw.theme === 'light' ? 'light' : 'dark',
        fontCombo: num(raw.fontCombo, 1, 3, 1)
      }
    };
  }

  const LEADER_TIME_FIELDS = new Set(['firstLogin', 'firstOpenTs', 'lastLoginAt', 'createdAt', 'updated', 'lastCodeTs', 'inactiveSince']);

  function leaderTimestamp(value) {
    if (typeof value !== 'number' && typeof value !== 'string') return null;
    const raw = typeof value === 'string' ? value.trim() : value;
    if (raw === '') return null;
    const numeric = Number(raw);
    const ms = Number.isFinite(numeric)
      ? numeric * (numeric > 0 && numeric < 1e12 ? 1000 : 1)
      : /^\d{4}-\d{2}-\d{2}(?:T|$)/.test(raw) ? Date.parse(raw) : NaN;
    // Older versions replaced timestamps with 1e12 (09.09.2001). That date is not recoverable.
    return Number.isFinite(ms) && ms > 1e12 && ms <= Date.now() + 86400000 ? Math.trunc(ms) : null;
  }

  function sanitizeLeaderEntry(entry) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
    const out = {};
    Object.keys(entry).forEach((key) => {
      if (!/^[A-Za-z0-9_]{1,40}$/.test(key)) return;
      const value = entry[key];
      if (LEADER_TIME_FIELDS.has(key)) {
        const ts = leaderTimestamp(value);
        if (ts !== null) out[key] = ts;
        return;
      }
      if (key === 'profilePic') {
        out[key] = safePicValue(value);
        return;
      }
      if (key === 'avatar') {
        out[key] = sanitizeAvatar(value);
        return;
      }
      if (key === 'showcase' && Array.isArray(value)) {
        out[key] = value
          .slice(0, 3)
          .map((item) => {
            if (!item || typeof item !== 'object') return null;
            const id = clip(item.id, 40);
            if (!/^[A-Za-z0-9_-]{0,40}$/.test(id)) return null;
            return { id, emoji: safeEmoji(item.emoji) || '⭐', name: clip(item.name, 80), ...(item.secret === true ? { secret: true } : {}) };
          })
          .filter(Boolean);
        return;
      }
      if (Array.isArray(value)) {
        out[key] = value
          .slice(0, 80)
          .map((item) => (typeof item === 'string' ? clip(item, 80) : null))
          .filter((item) => item != null);
        return;
      }
      if (typeof value === 'boolean') {
        out[key] = value;
        return;
      }
      if (typeof value === 'number' || NUMERIC_LEADER_FIELDS.has(key)) {
        out[key] = num(value, -1e12, 1e12, 0);
        return;
      }
      if (typeof value === 'string') out[key] = clip(value, 200);
    });
    if (!out.name) return null;
    return out;
  }

  function sanitizeTimelineItem(item) {
    if (!item || typeof item !== 'object') return null;
    const name = clip(item.name, 40);
    if (!name) return null;
    const row = {
      name,
      xp: num(item.xp, 0, 1000000, 0),
      title: clip(item.title, 120),
      label: clip(item.label, 80),
      type: clip(item.type, 40),
      ts: num(item.ts, 0, 1e15, 0)
    };
    if (Number.isFinite(item.kohle)) row.kohle = num(item.kohle, 0, 1000000, 0);
    return row;
  }

  function sanitizeAnswers(answers) {
    const out = {};
    if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return out;
    Object.keys(answers).forEach((key) => {
      if (!/^[A-Za-z0-9_]{1,20}$/.test(key)) return;
      const value = answers[key];
      if (typeof value === 'string') out[key] = clip(value, 2000);
      else if (typeof value === 'number' && Number.isFinite(value))
        out[key] = String(num(value, 0, 100, 0));
    });
    return out;
  }

  const NUMERIC_LEADER_FIELDS = new Set([
    'xp',
    'totalXP',
    'prestige',
    'badges',
    'achievements',
    'streakFactor',
    'streakMax',
    'activityPos',
    'streakCount',
    'weeklyCount',
    'officeMapStreak',
    'officeMapTotal',
    'streakFreezes',
    'modulDailyCount',
    'modulWeeklyCount',
    'schoolDayCount',
    'absenceCount',
    'totalOpenCount',
    'avgClicksPerDay',
    'kohle'
  ]);
  let _claims = { admin: false, super: false, uid: '' };
  let adminLevel = 0;
  const ADMIN_HASH = '246e6785c2fec4674ea04ab63bed77f1b220995d9f878b9a5e9b4bf2eb6aec10';
  const SUPER_HASH = '8f2a9499521df7f545a24172694624e9b872d75d24a148118e23d78c0fc9b5b3';

  // Sitzungsmerker: hält den Adminmodus über ein Neuladen im selben Browser-Tab, bis man ihn beendet.
  // Im Tab liegt nur ein Abdruck des Codes mit Zusatz, hier im Quelltext nur der Abdruck davon.
  // Ohne den Code lässt sich der Merker also nicht aus dem Quelltext nachbauen.
  const KEEP_KEY = 'nlAdminKeep';
  const ADMIN_KEEP = 'b573f908bfe8c4d271337b29f62b66c1d54bef02695c5bba046c3248b3c2b19d';
  const SUPER_KEEP = 'f414bd454408da43522d8c1f82a9d3e8821a741e70ef1b1783b8abeb7db598d7';

  function keepStore() {
    try {
      return root.sessionStorage || null;
    } catch (e) {
      return null;
    }
  }
  function rememberAdmin(raw) {
    try {
      keepStore()?.setItem(KEEP_KEY, sha256('nl-keep:' + String(raw ?? '')));
    } catch (e) {
      /* Ohne Speicher gilt der Adminmodus eben nur bis zum Neuladen. */
    }
  }
  function forgetAdmin() {
    try {
      keepStore()?.removeItem(KEEP_KEY);
    } catch (e) {
      /* nichts zu tun */
    }
  }

  function tryAdminCode(raw) {
    const digest = sha256(String(raw ?? ''));
    if (eqHash(digest, SUPER_HASH)) {
      adminLevel = 1;
      rememberAdmin(raw);
      return 'admin';
    }
    if (eqHash(digest, ADMIN_HASH)) {
      adminLevel = 1;
      rememberAdmin(raw);
      return 'admin';
    }
    return '';
  }
  /** Nach dem Neuladen: Adminmodus aus dem Sitzungsmerker wiederherstellen. */
  function restoreAdmin() {
    let token = '';
    try {
      token = keepStore()?.getItem(KEEP_KEY) || '';
    } catch (e) {
      token = '';
    }
    if (!/^[0-9a-f]{64}$/.test(token)) {
      if (token) forgetAdmin();
      return '';
    }
    const digest = sha256(token);
    if (eqHash(digest, SUPER_KEEP)) {
      adminLevel = 1;
      return 'admin';
    }
    if (eqHash(digest, ADMIN_KEEP)) {
      adminLevel = 1;
      return 'admin';
    }
    forgetAdmin();
    return '';
  }
  function lockAdmin() {
    adminLevel = 0;
    forgetAdmin();
  }
  /**
   * Nachweis für den Kontoserver (Kiosk-Verwaltung): der Sitzungsmerker dieses Tabs.
   * Der Server prüft ihn gegen dieselben Abdrücke wie restoreAdmin. Ohne Adminmodus bleibt er leer.
   */
  function adminProof() {
    if (adminLevel < 1) return '';
    try {
      const token = keepStore()?.getItem(KEEP_KEY) || '';
      return /^[0-9a-f]{64}$/.test(token) ? token : '';
    } catch (e) {
      return '';
    }
  }
  function isAdmin() {
    return adminLevel >= 1 || _claims.admin === true || _claims.super === true;
  }
  function isSuper() {
    return isAdmin();
  }
  function currentUid() {
    return _claims.uid || '';
  }

  function bindAuthClaims() {
    if (!root.firebase || typeof root.firebase.auth !== 'function') return;
    root.firebase.auth().onIdTokenChanged(async (user) => {
      if (!user) {
        _claims = { admin: false, super: false, uid: '' };
      } else {
        try {
          const token = await user.getIdTokenResult();
          _claims = {
            admin: !token.claims.nlName && token.claims.admin === true,
            super: !token.claims.nlName && token.claims.super === true,
            uid: user.uid
          };
        } catch (e) {
          _claims = { admin: false, super: false, uid: user.uid };
        }
      }
      if (typeof root.updateSessionChrome === 'function') root.updateSessionChrome();
    });
  }

  root.NLSecurity = {
    sha256,
    esc,
    clip,
    num,
    cleanName,
    isSafeImage,
    safeEmoji,
    safePicValue,
    fillPic,
    packEntry,
    unpackEntry,
    migrateHash,
    leaderTimestamp,
    sanitizeLeaderEntry,
    sanitizeTimelineItem,
    sanitizeAnswers,
    sanitizeAvatar,
    validateImport,
    tryAdminCode,
    restoreAdmin,
    lockAdmin,
    adminProof,
    isAdmin,
    isSuper,
    currentUid,
    bindAuthClaims
  };
  bindAuthClaims();
})(typeof globalThis !== 'undefined' ? globalThis : this);
