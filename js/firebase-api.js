/**
 * Schreib- und Lesezugriffe auf die Realtime Database.
 * Öffentliche Funktionen hängen an window, weil die Oberfläche sie per onclick ruft.
 * Namen mit Unterstrich sind Hilfen nur für diese Datei.
 */
/** Name zu einem erlaubten Datenbankschlüssel. Punkte und Steuerzeichen werden ersetzt. */
function _fbKey(name) {
  const base = (
    window.NLSecurity ? NLSecurity.clip(String(name || ''), 80) : String(name || '').slice(0, 80)
  ).replace(/[.#$[\]/]/g, '_');
  return base || '_leer';
}

function _adminOk() {
  return !!(window.NLSecurity && NLSecurity.isAdmin());
}

function _directLeaderboard() {
  return typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase();
}

function _fbDeadline(work) {
  return typeof nlNetworkDeadline === 'function' ? nlNetworkDeadline(work) : work;
}

/**
 * Legacy browser access, as on GitHub Pages. Firebase still decides what may
 * be read or written; this does not authenticate a local nickname.
 */
window.firebaseStaticBoardProfile = async function (name) {
  const key = _fbKey(name);
  const [active, archived] = await _fbDeadline(Promise.all([
    _db.ref('leaderboard/' + key).once('value'),
    _db.ref('archiv/' + key).once('value')
  ]));
  const row = active.val();
  const archive = archived.val();
  if (archive?.name === name || (row?.name === name && (row.isInactive || row.isArchived))) return { status: 'archived' };
  if (archive?.name || (row?.name && (row.name !== name || row.isTestUser))) return { status: 'taken' };
  return row?.name === name ? { status: 'board', row } : { status: 'free' };
};

// Kontoschlüssel alter Datenstände anhand des exakten Nicknames auflösen.
window.firebaseStaticPinAccountKey = async function (name) {
  const hashKey = 'nl~' + NLSecurity.sha256(name);
  const canonical = /[.#$[\]/\u0000-\u001f\u007f]/.test(name) || name.startsWith('nl~') ? hashKey : name;
  const legacy = encodeURIComponent(name).replace(/\./g, '%2E');
  const keys = [...new Set([canonical, hashKey, legacy])];
  const snapshots = await _fbDeadline(Promise.all(keys.map((key) => _db.ref('accounts/' + key + '/name').once('value'))));
  return keys.find((_, index) => snapshots[index].val() === name) || '';
};

window.firebaseStaticPinAccountExists = async (name) => !!await window.firebaseStaticPinAccountKey(name);

window.firebaseLeaveLeaderboard = async function (name) {
  const result = await _fbDeadline(_db.ref('leaderboard/' + _fbKey(name)).transaction(
    (current) => current == null || current.name === name ? null : undefined,
    undefined, false
  ));
  if (!result.committed) throw Object.assign(new Error('BOARD_NAME'), { code: 'BOARD_NAME' });
};

function _fbBoardEdits(row) {
  const raw = row?.adminEdits;
  return {
    revision: Number.isSafeInteger(raw?.revision) && raw.revision > 0 ? raw.revision : 0,
    xp: Number.isSafeInteger(raw?.xp) ? raw.xp : 0,
    totalXP: Number.isSafeInteger(raw?.totalXP) ? raw.totalXP : 0,
    moduleRevision: Number.isSafeInteger(raw?.moduleRevision) ? raw.moduleRevision : 0,
    module: typeof raw?.module === 'string' ? raw.module : ''
  };
}

/** Rebase local progress once on the current admin correction; keep new local earnings. */
function applyDirectBoardEdits(profile, row) {
  if (!_directLeaderboard() || !profile?.name || row?.name !== profile.name) return false;
  const next = _fbBoardEdits(row);
  const previous = _fbBoardEdits({ adminEdits: profile.x?.boardAdminEdits });
  if (next.revision <= previous.revision) return false;
  const clamp = (amount) => Math.min(5_000_000, Math.max(0, amount));
  const total = profile.totalXP ?? profile.xp;
  profile.xp = clamp((Number(profile.xp) || 0) + next.xp - previous.xp);
  profile.totalXP = Math.max(profile.xp, clamp((Number(total) || 0) + next.totalXP - previous.totalXP));
  if (next.moduleRevision > previous.moduleRevision && (!next.module || Object.hasOwn(MODULE_ABBR, next.module))) {
    profile.module = next.module;
  }
  (profile.x ||= {}).boardAdminEdits = next;
  return true;
}

/** Öffentliche Bestenlistenfelder – keine Kontodaten oder Admin-Felder. */
function leaderboardScorePayload(st) {
    const rankName = typeof getCurrentRank === 'function' ? getCurrentRank().name : '';
    const modAbbr =
      typeof getModuleAbbr === 'function' ? getModuleAbbr(st.module) : st.module || '–';

    const owned = new Set((st.unlockedAchievements || []).map((item) => item.id));
    const showcaseObjs = (st.showcase || []).filter((id) => owned.has(id)).slice(0, 3)
      .map((id) => {
        const a =
          typeof getAchById === 'function' ? getAchById(id) : null;
        return a ? { id, emoji: a.emoji, name: a.name } : null;
      })
      .filter(Boolean);

    const achObj = typeof getAchById === 'function' ? getAchById(st.activeTitle) : null;
    const activeTitleText = achObj?.title ? getTitleText(achObj.title, st.gender) : '';

    return {
      name: window.NLSecurity ? NLSecurity.clip(st.name, 80) : st.name,
      xp: window.NLSecurity ? NLSecurity.num(st.xp, 0, 5000000, 0) : st.xp || 0,
      totalXP: window.NLSecurity
        ? NLSecurity.num(st.totalXP || st.xp, 0, 5000000, 0)
        : st.totalXP || st.xp || 0,
      kohle: window.NLSecurity ? NLSecurity.num(st.kohle, 0, 5000000, 0) : st.kohle || 0,
      prestige: st.prestige || 0,
      rank: window.NLSecurity ? NLSecurity.clip(rankName, 80) : rankName,
      module: window.NLSecurity ? NLSecurity.clip(modAbbr, 40) : modAbbr,
      moduleFull: window.NLSecurity ? NLSecurity.clip(st.module || '', 80) : st.module || '',
      badges: (st.unlockedBadges || []).length,
      achievements: (st.unlockedAchievements || []).length,
      gender: ['male', 'divers'].includes(st.gender) ? st.gender : 'female',
      profilePic: window.NLSecurity ? NLSecurity.safePicValue(st.profilePic) : st.profilePic || '',
      avatar:
        window.NLSecurity && NLSecurity.sanitizeAvatar
          ? NLSecurity.sanitizeAvatar(st.avatar)
          : null,
      showcase: showcaseObjs,
      activeTitle: window.NLSecurity ? NLSecurity.clip(activeTitleText, 80) : activeTitleText,
      activeTitleId: st.activeTitle || '',
      titlePos: achObj?.title?.position || '',
      updated: Date.now(),
      streakFactor: st.streakFactor || 0,
      streakMax: st.streakMax || 0,
      activityPos: st.activityPos || 20,
      streakCount: st.streakCount || 0,
      weeklyCount: Object.keys(st.weeklyDone || {}).length,
      officeMapStreak: st.officeMapStreak || 0,
      officeMapTotal: st.officeMapTotal || 0
    };
}

window.firebaseUploadScore = async function (st) {
  if (!st.name || !st.lbConsent || st.lbOptOut) return false;
  const owner = st.name;
  const liveProfile = typeof state !== 'undefined' && state === st;
  const stillParticipates = () => st.name === owner && st.lbConsent && !st.lbOptOut &&
    (!liveProfile || state === st) && (typeof leaderboardLeavePending !== 'function' || !leaderboardLeavePending());
  if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) return false;
  if (!stillParticipates()) return false;
  try {
    const ref = _db.ref('leaderboard/' + _fbKey(owner));
    if (_directLeaderboard()) {
      let written = false;
      for (let attempt = 0; attempt < 3 && !written; attempt++) {
        const row = (await _fbDeadline(ref.once('value'))).val();
        if (!stillParticipates() ||
            (row?.name && (row.name !== owner || row.isArchived || row.isInactive))) return false;
        if (applyDirectBoardEdits(st, row) && liveProfile) {
          saveState({ syncLeaderboard: false });
          render();
        }
        const revision = _fbBoardEdits(row).revision;
        let newerEdit = false;
        const result = await _fbDeadline(ref.transaction((current) => {
          if (!stillParticipates() || (current && (current.name !== owner || current.isArchived || current.isInactive))) return;
          newerEdit = _fbBoardEdits(current).revision !== revision;
          if (!newerEdit) {
            const checkpoint = !current && _fbBoardEdits({ adminEdits: st.x?.boardAdminEdits }).revision
              ? { adminEdits: st.x.boardAdminEdits } : {};
            return { ...checkpoint, ...current, ...leaderboardScorePayload(st) };
          }
        }, undefined, false));
        if (!result.committed && !newerEdit) return false;
        written = result.committed;
      }
      if (!written) return false;
    } else await _fbDeadline(ref.update(leaderboardScorePayload(st)));
    connectLeaderboard();
    return true;
  } catch (e) {
    console.warn('Firebase Upload Fehler:', e);
    return false;
  }
};

let boardCallback = null;
let boardListener = null;
function disconnectLeaderboard() {
  if (boardListener) _db.ref('leaderboard').off('value', boardListener);
  boardListener = null;
}

async function fetchLeaderboardSnapshot(callback, archive = false) {
  if (_directLeaderboard()) throw new Error('FIREBASE_RULES');
  if (typeof kioskApi !== 'function') throw new Error('BOARD_UNAVAILABLE');
  const { rows } = await kioskApi('/api/me/leaderboard' + (archive ? '?archive=1' : ''), 'GET');
  if (!Array.isArray(rows)) throw new Error('BOARD_UNAVAILABLE');
  if (!callback) return rows;
  if (boardCallback === callback && !boardListener) callback(rows);
  return rows;
}

function connectLeaderboard() {
  if (!boardCallback || boardListener || (!_directLeaderboard() && !firebase.auth().currentUser)) return;
  if (typeof canViewLeaderboardProfiles === 'function' && !canViewLeaderboardProfiles()) return;
  const ref = _db.ref('leaderboard');
  const listener = (snap) => {
    const entries = [];
    snap.forEach((child) => {
      const v = child.val();
      if (v && v.name) entries.push(v);
    });
    entries.sort((a, b) => (b.totalXP || b.xp || 0) - (a.totalXP || a.xp || 0));
    boardCallback(entries);
  };
  boardListener = listener;
  ref.on('value', listener, (error) => {
    if (boardListener !== listener) return;
    disconnectLeaderboard();
    const callback = boardCallback;
    fetchLeaderboardSnapshot(callback).catch(() => { if (boardCallback === callback) callback([]); });
    console.warn('Firebase Bestenliste:', error);
  });
}

window.firebaseSubscribeLeaderboard = function (callback) {
  boardCallback = callback;
  if (_directLeaderboard()) connectLeaderboard();
  else if (typeof nlSyncFirebaseSession === 'function') {
    nlSyncFirebaseSession().then((connected) => {
      if (boardCallback !== callback) return;
      if (connected) connectLeaderboard();
      else fetchLeaderboardSnapshot(callback).catch(() => { if (boardCallback === callback) callback([]); });
    });
  } else connectLeaderboard();
};
window.firebaseDisconnectLeaderboard = () => {
  boardCallback = null;
  disconnectLeaderboard();
};
window.firebaseReconnectLeaderboard = () => {
  disconnectLeaderboard();
  connectLeaderboard();
};

/** Admin: Alle User aus RTDB */
window.firebaseGetAllUsers = async function () {
  if (!_adminOk()) throw new Error('Keine Berechtigung');
  const snap = await _db.ref('leaderboard').once('value');
  const users = [];
  snap.forEach((child) => {
    const v = child.val();
    if (v && v.name) users.push(v);
  });
  return users;
};

function _fbAdminUserError(code) {
  return Object.assign(new Error(code), { code });
}

/** Edit the existing projection only: never create or re-publish an opted-out profile. */
window.firebaseEditBoardUser = async function ({ name, module, xpDelta }) {
  if (!_directLeaderboard() || !_adminOk() || state.adminPreview) throw _fbAdminUserError('ADMIN');
  if (!name || (module === undefined && xpDelta === undefined) ||
      (module !== undefined && module !== '' && !Object.hasOwn(MODULE_ABBR, module)) ||
      (xpDelta !== undefined && (!Number.isInteger(xpDelta) || !xpDelta || Math.abs(xpDelta) > 5_000_000))) {
    throw _fbAdminUserError('INVALID_EDIT');
  }
  const ref = _db.ref('leaderboard/' + _fbKey(name));
  // Prime the Compat SDK cache; the transaction can otherwise first see null.
  await _fbDeadline(ref.once('value'));
  const result = await _fbDeadline(ref.transaction((row) => {
    if (!row || row.name !== name || row.isArchived || row.isInactive || !NLSecurity.isAdmin() || state.adminPreview) return;
    const edits = _fbBoardEdits(row);
    edits.revision++;
    if (xpDelta === undefined) {
      edits.module = module;
      edits.moduleRevision = edits.revision;
      return { ...row, adminEdits: edits, moduleFull: module, module: module ? getModuleAbbr(module) : '' };
    }
    const clamp = (value) => Math.min(5_000_000, Math.max(0, value));
    const oldXp = NLSecurity.num(row.xp, 0, 5_000_000, 0);
    const oldTotal = NLSecurity.num(row.totalXP ?? row.xp, 0, 5_000_000, 0);
    const xp = clamp(oldXp + xpDelta);
    const totalXP = Math.max(xp, clamp(oldTotal + xpDelta));
    edits.xp += xp - oldXp;
    edits.totalXP += totalXP - oldTotal;
    return { ...row, adminEdits: edits, xp, totalXP, rank: adminUserRank(xp, row.gender) };
  }, undefined, false));
  if (!result.committed) throw _fbAdminUserError('NO_BOARD');
  return result.snapshot.val();
};

/** Anonymized statistics only; credentials and private account snapshots aren't read here. */
window.firebaseGetAdminPlayerStats = async function (name) {
  if (!_adminOk() || state.adminPreview) throw _fbAdminUserError('ADMIN');
  const key = NLSecurity.sha256(name).slice(0, 32);
  return (await _fbDeadline(_db.ref('stats/' + key).once('value'))).val();
};

window.firebaseGetAdminBoardProfile = async function (name, archived = false) {
  if (!_adminOk() || state.adminPreview) throw _fbAdminUserError('ADMIN');
  const row = (await _fbDeadline(_db.ref((archived ? 'archiv/' : 'leaderboard/') + _fbKey(name)).once('value'))).val();
  return row?.name === name ? row : null;
};

window.firebaseGetDirectAdminAccountActivity = async function (name) {
  if (!_directLeaderboard() || !_adminOk() || state.adminPreview) throw _fbAdminUserError('ADMIN');
  const statsKey = NLSecurity.sha256(name).slice(0, 32);
  const browserRegistration = await _fbDeadline(_db.ref('stats/' + statsKey + '/createdAt').once('value'))
    .then((snapshot) => NLSecurity.leaderTimestamp(snapshot.val()), () => null);
  if (!_adminOk() || state.adminPreview) return null;
  if (browserRegistration != null) return { createdAt: browserRegistration };
  const key = await window.firebaseStaticPinAccountKey(name);
  if (!key || !_adminOk() || state.adminPreview) return null;
  const account = _db.ref('accounts/' + key);
  const [createdAt, lastLoginAt] = await _fbDeadline(Promise.all(['createdAt', 'lastLoginAt']
    .map((field) => account.child(field).once('value'))));
  return { createdAt: createdAt.val(), lastLoginAt: lastLoginAt.val() };
};

/** Admin: User aus RTDB löschen */
window.firebaseDeleteUser = async function (name) {
  if (!_adminOk()) throw new Error('Keine Berechtigung');
  await _db.ref('leaderboard/' + _fbKey(name)).remove();
};

/** Admin: User auf Inaktiv setzen (archiviert + aus Bestenliste entfernt) */
window.firebaseSetInactive = async function (name) {
  if (!_adminOk()) throw new Error('Keine Berechtigung');
  const snap = await _db.ref('leaderboard/' + _fbKey(name)).once('value');
  const data = snap.val();
  if (!data) throw new Error('User nicht gefunden');
  // In Archiv speichern
  await _db.ref('archiv/' + _fbKey(name)).set({
    ...data,
    isInactive: true,
    inactiveSince: Date.now()
  });
  // Aus aktiver Bestenliste entfernen
  await _db.ref('leaderboard/' + _fbKey(name)).remove();
};

/** Admin: User aus Archiv reaktivieren */
window.firebaseReactivateUser = async function (name) {
  if (!_adminOk()) throw new Error('Keine Berechtigung');
  const snap = await _db.ref('archiv/' + _fbKey(name)).once('value');
  const data = snap.val();
  if (!data) throw new Error('User nicht im Archiv gefunden');
  // Zurück in Bestenliste
  const { isInactive, inactiveSince, ...rest } = data;
  await _db.ref('leaderboard/' + _fbKey(name)).set(rest);
  // Aus Archiv entfernen
  await _db.ref('archiv/' + _fbKey(name)).remove();
};
/** Admin: Alle Archiv-User laden */
window.firebaseGetArchivUsers = async function () {
  const snap = await _db.ref('archiv').once('value');
  const users = [];
  snap.forEach((child) => {
    const v = child.val();
    if (v && v.name) users.push(v);
  });
  return users;
};

window.firebaseIsArchived = async function (name) {
  if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) return false;
  if (state.name !== name) return false;
  const snap = await _db.ref('archiv/' + _fbKey(name)).once('value');
  return snap.val()?.name === name;
};

/** Ewigkeits-Ranking: Alle User aus leaderboard + archiv laden */
window.firebaseGetAllUsersIncludeArchiv = async function () {
  let snapLb, snapAr;
  try {
    if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) throw new Error('FIREBASE_AUTH');
    [snapLb, snapAr] = await Promise.all([_db.ref('leaderboard').once('value'), _db.ref('archiv').once('value')]);
  } catch (error) {
    if (_directLeaderboard()) throw error;
    return fetchLeaderboardSnapshot(null, true);
  }
  const users = [];
  snapLb.forEach((child) => {
    const v = child.val();
    if (v && v.name) users.push(v);
  });
  snapAr.forEach((child) => {
    const v = child.val();
    if (v && v.name) users.push({ ...v, isArchived: true });
  });
  return users;
};

/** Umfrage: Antwort eines Nutzers speichern */
window.firebaseSaveUmfrage = async function (name, answers) {
  try {
    if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) return false;
    const safeName = window.NLSecurity
      ? NLSecurity.clip(name, 80)
      : String(name || '').slice(0, 80);
    if (!safeName) return false;
    const safeAnswers = window.NLSecurity ? NLSecurity.sanitizeAnswers(answers) : answers || {};
    await _db.ref('umfrage/' + _fbKey(safeName)).set({
      name: safeName,
      answers: safeAnswers,
      ts: Date.now()
    });
    return true;
  } catch (e) {
    console.warn('Umfrage speichern:', e);
    return false;
  }
};

/** Umfrage: Einzelne Antwort löschen */
window.firebaseDeleteUmfrage = async function (name) {
  if (!_adminOk()) throw new Error('Keine Berechtigung');
  await _db.ref('umfrage/' + _fbKey(name)).remove();
};

/** Umfrage: Alle Antworten laden (für Admin-Tab) */
window.firebaseGetUmfrage = async function () {
  if (!_adminOk()) throw new Error('Keine Berechtigung');
  const snap = await _db.ref('umfrage').once('value');
  const results = [];
  snap.forEach((child) => {
    const v = child.val();
    if (v && typeof v === 'object') results.push(v);
  });
  return results.sort((a, b) => (b.ts || 0) - (a.ts || 0));
};

/** Timeline: XP-Ereignis global loggen */
window.firebaseLogTimeline = async function (entry) {
  if (!entry || !entry.name) return;
  try {
    const safe = window.NLSecurity ? NLSecurity.sanitizeTimelineItem(entry) : null;
    if (!safe) return;
    if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) return;
    await _db.ref('timeline').push({ ...safe, ts: Date.now() });
  } catch (e) {
    console.error(
      '[Timeline] Schreibfehler – vermutlich Firebase Rules fehlen für "timeline":',
      e.message
    );
  }
};

/** Timeline-Diagnose (für Admin) */
window.firebaseTestTimelineWrite = async function () {
  if (!_adminOk()) return 'FEHLER: keine Berechtigung';
  try {
    await _db
      .ref('timeline')
      .push({
        name: '_test_',
        xp: 0,
        title: 'Diagnose',
        label: 'Test',
        type: 'test',
        ts: Date.now()
      });
    return 'OK';
  } catch (e) {
    return 'FEHLER: ' + e.message;
  }
};

/** Timeline: Letzte N Ereignisse laden */
window.firebaseGetTimeline = async function ({ limit = 200, from = 1, to, cursor } = {}) {
  if (!window.NLSecurity?.isSuper()) throw new Error('Keine Berechtigung');
  const cap = Math.min(200, Math.max(1, Math.trunc(Number(limit)) || 50));
  // The key disambiguates events with the same timestamp. endAt includes the anchor.
  let query = _db.ref('timeline').orderByChild('ts').startAt(from);
  if (cursor) query = query.endAt(cursor.ts, cursor.key);
  else if (to !== undefined) query = query.endAt(to);
  else query = query.endAt(Number.MAX_SAFE_INTEGER);
  const snap = await query.limitToLast(cap + 1 + Number(!!cursor)).once('value');
  const rows = [];
  snap.forEach((child) => {
    if (!cursor || child.key !== cursor.key) rows.push({ key: child.key, value: child.val() });
  });
  rows.reverse();
  const page = rows.slice(0, cap);
  const last = page[page.length - 1];
  return {
    items: page.map(({ value }) => NLSecurity.sanitizeTimelineItem(value)).filter((item) => item?.ts),
    cursor: rows.length > cap ? { key: last.key, ts: last.value.ts } : null
  };
};

/** Bereits protokollierte Freischaltungen, nur für die erweiterte Admin-Ansicht. */
window.firebaseGetProfileUnlocks = async function (name) {
  if (!_adminOk() || state.adminPreview) throw _fbAdminUserError('ADMIN');
  const nick = NLSecurity.clip(name, 40);
  if (!nick) return { badges: [], achievements: [] };
  const snap = await _fbDeadline(_db.ref('timeline').orderByChild('name').equalTo(nick).limitToLast(300).once('value'));
  const badges = new Set();
  const achievements = new Set();
  let latestActivity = 0;
  let lastCodeTs = 0;
  snap.forEach((child) => {
    const item = NLSecurity.sanitizeTimelineItem(child.val());
    if (item?.name !== nick || !item.title) return;
    const ts = NLSecurity.leaderTimestamp(item.ts) || 0;
    latestActivity = Math.max(latestActivity, ts);
    if (item.type === 'code') lastCodeTs = Math.max(lastCodeTs, ts);
    if (item.type === 'badge') badges.add(item.title);
    if (item.type === 'achievement') achievements.add(item.title);
  });
  return { badges: [...badges], achievements: [...achievements], latestActivity, lastCodeTs };
};

/** Kiosk-Angebot lesen. Eingebaute Einträge bleiben die erlaubte Liste. */
window.firebaseGetKioskItems = async function () {
  const snap = await _db.ref('kiosk/items').once('value');
  const data = snap.val() || {};
  return Object.keys(data)
    .filter((key) => /^[a-z0-9-]{1,32}$/.test(key))
    .map((key) => ({ ...data[key], id: key }));
};

/** Admin: einen Shop-Eintrag speichern. Die Prüfung der Felder macht der Kiosk. */
window.firebaseSaveKioskItem = async function (item) {
  if (!_adminOk()) throw new Error('Keine Berechtigung');
  if (!item || !/^[a-z0-9-]{1,32}$/.test(item.id)) throw new Error('Ungültig');
  await _db.ref('kiosk/items/' + item.id).set(item);
};

/** Badge-Einstellungen (Overrides + Codes) komplett laden. */
window.firebaseGetBadgeSettings = async function () {
  const snap = await _db.ref('badgeSettings').once('value');
  return snap.val() || {};
};

/** Live-Listener auf Badge-Einstellungen (alle Clients erhalten Updates). */
window.firebaseSubscribeBadgeSettings = function (callback) {
  const ref = _db.ref('badgeSettings');
  const handler = (snap) => callback(snap.val() || {});
  ref.on('value', handler);
  return () => ref.off('value', handler);
};

/** Admin: Badge-Override speichern (Name, Beschreibung, XP, Kohle, Permacode). */
window.firebaseSaveBadgeSetting = async function (id, data) {
  if (!_adminOk()) throw new Error('Keine Berechtigung');
  const safeId = String(id || '').replace(/[.#$[\]/]/g, '_').slice(0, 80);
  if (!safeId) throw new Error('Ungültige ID');
  const payload = {};
  if (data.name !== undefined) payload.name = NLSecurity.clip(String(data.name || ''), 80);
  if (data.desc !== undefined) payload.desc = NLSecurity.clip(String(data.desc || ''), 240);
  if (data.xp !== undefined) payload.xp = NLSecurity.num(data.xp, 0, 1000000, 0);
  if (data.kohle !== undefined) payload.kohle = NLSecurity.num(data.kohle, -1, 1000000, -1); // -1 = kein Override
  if (data.permacode !== undefined) payload.permacode = String(data.permacode || '').trim().slice(0, 64);
  await _db.ref('badgeSettings/' + safeId).update(payload);
};

/** Admin: Neuen Einmalcode für ein Badge erzeugen und speichern. */
window.firebaseGenerateSingleCode = async function (id) {
  if (!_adminOk()) throw new Error('Keine Berechtigung');
  const safeId = String(id || '').replace(/[.#$[\]/]/g, '_').slice(0, 80);
  if (!safeId) throw new Error('Ungültige ID');
  // Codeformat: ID-Präfix (max 6) + 8 Zeichen aus A-Z 2-9 (ohne 0/O/1/I zur Lesbarkeit)
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = safeId.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) + '-';
  for (let i = 0; i < 8; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  await _db.ref('badgeSettings/' + safeId + '/singleCodes/' + code).set({ ts: Date.now(), used: false });
  return code;
};

/** Einmalcode als eingelöst markieren. Öffentlich — RTDB-Regeln lassen Schreiben zu. */
window.firebaseMarkSingleCodeUsed = async function (id, code, byName) {
  const safeId = String(id || '').replace(/[.#$[\]/]/g, '_').slice(0, 80);
  const safeCode = String(code || '').trim().slice(0, 64);
  if (!safeId || !safeCode) return;
  await _db.ref('badgeSettings/' + safeId + '/singleCodes/' + safeCode).update({
    used: true,
    usedBy: NLSecurity.clip(String(byName || ''), 80),
    usedAt: Date.now()
  });
};

/** Admin: Einmalcode wieder löschen (z. B. versehentlich erzeugt). */
window.firebaseDeleteSingleCode = async function (id, code) {
  if (!_adminOk()) throw new Error('Keine Berechtigung');
  const safeId = String(id || '').replace(/[.#$[\]/]/g, '_').slice(0, 80);
  const safeCode = String(code || '').trim().slice(0, 64);
  if (!safeId || !safeCode) return;
  await _db.ref('badgeSettings/' + safeId + '/singleCodes/' + safeCode).remove();
};

/** Admin: Test-User in RTDB anlegen */
window.firebaseCreateTestUser = async function (data) {
  if (!_adminOk()) throw new Error('Keine Berechtigung');
  const safeName = window.NLSecurity ? NLSecurity.cleanName(data.name) : '';
  if (!safeName) throw new Error('Ungültiger Name');
  await _db.ref('leaderboard/' + _fbKey(safeName)).set({
    ...data,
    name: safeName,
    profilePic: window.NLSecurity ? NLSecurity.safePicValue(data.profilePic) : '',
    updated: Date.now(),
    firstLogin: data.firstLogin || Date.now(),
    isTestUser: true
  });
};

const _abzDirectCalendar = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Berlin',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

function _abzDirectName(name) {
  if (typeof name !== 'string') return '';
  const clipped = name.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 80);
  return clipped.trim() ? clipped : '';
}

function _abzDirectEntry(entries, key) {
  return entries && Object.hasOwn(entries, key) ? entries[key] : undefined;
}

function _abzDirectCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function _abzDirectDenied(error) {
  return String(error?.code || '').toUpperCase() === 'PERMISSION_DENIED';
}

function _abzDirectRecipients(board, presence, senderKey) {
  const active = new Map(board);
  for (const [key, value] of Object.entries(presence || {})) {
    const name = _abzDirectName(value);
    if (name && _fbKey(name) === key && !active.has(key)) active.set(key, name);
  }
  // Distinct nicknames can map to the same legacy RTDB key.
  active.delete(senderKey);
  return active;
}

/**
 * Legacy browser transport. Only the day under `abzbox` can be written here;
 * local progression and any account-backed gameplay are handled elsewhere.
 */
window.firebaseDirectAbzBox = async function (name, date, method) {
  if (typeof nlUsesDirectFirebase !== 'function' || !nlUsesDirectFirebase()) throw new Error('ABZ_MODE');
  if (method !== 'GET' && method !== 'POST') throw new Error('ABZ_METHOD');
  const now = Date.now();
  if (date !== _abzDirectCalendar.format(now)) throw new Error('ABZ_DATE');
  const sender = _abzDirectName(name);
  if (!sender) throw new Error('ABZ_NAME');
  const senderKey = _fbKey(sender);
  const path = 'abzbox/' + date;
  const dayRef = _db.ref(path);
  const boardRead = _db.ref('leaderboard').once('value').catch((error) => {
    // Board access may be restricted independently of the legacy ABZ-Box.
    if (!_abzDirectDenied(error)) throw error;
    return null;
  });
  const [boardSnap, daySnap] = await Promise.all([
    boardRead, method === 'GET' ? dayRef.once('value') : null
  ]);
  const board = new Map();
  boardSnap?.forEach((child) => {
    const row = child.val();
    const activeName = _abzDirectName(row?.name);
    // A Berlin calendar day can be 25 hours long at the end of DST.
    if (activeName && Number.isFinite(row.updated) && Math.abs(row.updated - now) <= 25 * 60 * 60 * 1000 &&
        _abzDirectCalendar.format(row.updated) === date) {
      board.set(_fbKey(activeName), activeName);
    }
  });

  const sameDay = () => _abzDirectCalendar.format(Date.now()) === date;
  const visible = () => typeof document !== 'undefined' && document.visibilityState === 'visible';
  if (!sameDay()) throw new Error('ABZ_DATE');

  let day = daySnap?.val();
  let sent = false;
  if (method === 'POST') {
    const result = await dayRef.transaction((current) => {
      sent = false;
      if (!sameDay() || _abzDirectEntry(current?.senders, senderKey) != null) return undefined;
      const recipients = _abzDirectRecipients(board, current?.presence, senderKey);
      // The SDK may initially supply null before it has seen the server value.
      // A no-op lets it check the server and retry without consuming the send.
      if (!recipients.size) return current;
      const gifts = new Map(Object.entries(current?.gifts || {}));
      for (const key of recipients.keys()) {
        gifts.set(key, Math.min(Number.MAX_SAFE_INTEGER, _abzDirectCount(gifts.get(key)) + 1));
      }
      sent = true;
      return {
        ...current,
        senders: { ...current?.senders, [senderKey]: { name: sender, ts: Date.now(), recipients: recipients.size } },
        gifts: Object.fromEntries(gifts)
      };
    }, undefined, false);
    sent = result.committed && sent;
    if (!result.committed && !sameDay()) throw new Error('ABZ_DATE');
    day = result.snapshot.val();
  } else if (visible() && !board.has(senderKey) && _abzDirectEntry(day?.presence, senderKey) == null) {
    // One nickname-only marker per day, for players without a fresh board row.
    // Do not touch the leaderboard or overwrite a colliding nickname's marker.
    await _db.ref(path + '/presence/' + senderKey).transaction(
      (current) => visible() && sameDay() && current == null ? sender : undefined,
      undefined, false
    ).catch((error) => {
      if (!_abzDirectDenied(error)) throw error;
    });
  }

  const send = _abzDirectEntry(day?.senders, senderKey);
  return {
    date,
    sentToday: send != null,
    sent,
    gifts: _abzDirectCount(_abzDirectEntry(day?.gifts, senderKey)),
    activeNames: [..._abzDirectRecipients(board, day?.presence, senderKey).values()].sort((a, b) => a.localeCompare(b, 'de')),
    count: _abzDirectCount(send?.recipients)
  };
};
