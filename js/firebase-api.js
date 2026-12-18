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

window.firebaseStaticNameTaken = async (name) => (await window.firebaseStaticBoardProfile(name)).status !== 'free';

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

function _boardAdminEdits(value) {
  const integer = (entry) => Number.isSafeInteger(entry) ? entry : 0;
  return {
    revision: Math.max(0, integer(value?.revision)),
    xp: integer(value?.xp),
    totalXP: integer(value?.totalXP),
    moduleRevision: Math.max(0, integer(value?.moduleRevision)),
    module: typeof value?.module === 'string' ? value.module : ''
  };
}

function _boardCorrectedXP(value, delta) {
  return Math.min(5000000, Math.max(0, (Number(value) || 0) + delta));
}

function _boardRank(row) {
  const ranks = row.gender === 'male' && typeof RANKS_MALE !== 'undefined' ? RANKS_MALE :
    row.gender === 'divers' && typeof RANKS_DIVERS !== 'undefined' ? RANKS_DIVERS :
      typeof RANKS_FEMALE === 'undefined' ? [] : RANKS_FEMALE;
  return ranks.findLast((rank) => row.xp >= rank.xp)?.name || row.rank || '';
}

function _boardModule(module) {
  return (typeof MODULE_ABBR !== 'undefined' && MODULE_ABBR[module]) ||
    (typeof getModuleAbbr === 'function' ? getModuleAbbr(module) : module);
}

window.firebaseEditBoardUser = async function ({ name, module, xpDelta }) {
  const error = (code) => Object.assign(new Error(code), { code });
  if (!_directLeaderboard() || !_adminOk() || state.adminPreview) throw error('ADMIN');
  if (!name || (module === undefined && xpDelta === undefined)) throw error('NO_CHANGE');
  if (module !== undefined && (typeof module !== 'string' || (module && typeof MODULE_ABBR !== 'undefined' &&
      !Object.hasOwn(MODULE_ABBR, module)))) throw error('MODULE');
  if (xpDelta !== undefined && (!Number.isSafeInteger(xpDelta) || Math.abs(xpDelta) > 5000000)) throw error('XP');
  const ref = _db.ref('leaderboard/' + _fbKey(name));
  // Populate the local Firebase cache first. A transaction can initially pass null before the server replies.
  await _fbDeadline(ref.once('value'));
  const result = await _fbDeadline(ref.transaction((row) => {
    if (!_adminOk() || state.adminPreview || row?.name !== name || row.isArchived || row.isInactive) return;
    const previous = _boardAdminEdits(row.adminEdits);
    const adminEdits = { ...previous, revision: previous.revision + 1 };
    const next = { ...row, adminEdits };
    if (module !== undefined) {
      adminEdits.module = next.moduleFull = module;
      adminEdits.moduleRevision = adminEdits.revision;
      next.module = _boardModule(module);
    }
    if (xpDelta !== undefined) {
      const base = Number(row.xp) || 0;
      const lifetime = Number(row.totalXP ?? row.xp) || 0;
      next.xp = _boardCorrectedXP(base, xpDelta);
      next.totalXP = _boardCorrectedXP(lifetime, xpDelta);
      next.rank = _boardRank(next);
      adminEdits.xp += next.xp - base;
      adminEdits.totalXP += next.totalXP - lifetime;
    }
    return next;
  }, undefined, false));
  if (!result.committed) throw error(!_adminOk() || state.adminPreview ? 'ADMIN' : 'NO_BOARD');
  return result.snapshot.val();
};

/** Öffentliche Bestenlistenfelder – keine Kontodaten oder Admin-Felder. */
function leaderboardScorePayload(st) {
    const rankName = typeof getCurrentRank === 'function' ? getCurrentRank().name : '';
    const modAbbr =
      typeof getModuleAbbr === 'function' ? getModuleAbbr(st.module) : st.module || '–';

    const showcaseObjs = (st.showcase || []).slice(0, 3)
      .map((id) => {
        const a =
          typeof getAchById === 'function' ? getAchById(id) :
          typeof ACHIEVEMENTS !== 'undefined' ? ACHIEVEMENTS.find((x) => x.id === id) : null;
        return a && (st.unlockedAchievements || []).some((entry) => entry.id === id)
          ? { id, emoji: a.emoji, name: a.name, ...(a.isSpecialSecret ? { secret: true } : {}) } : null;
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
      activityPos: st.activityPos ?? 20,
      streakCount: st.streakCount || 0,
      weeklyCount: Object.keys(st.weeklyDone || {}).length,
      officeMapStreak: st.officeMapStreak || 0,
      officeMapTotal: st.officeMapTotal || 0
    };
}

const directBoardUploads = new WeakMap();
function _enqueueDirectBoardUpload(st, name) {
  const isCurrent = () => st.name === name && st.lbConsent && !st.lbOptOut &&
    !(typeof leaderboardLeavePending === 'function' && leaderboardLeavePending());
  const pending = (directBoardUploads.get(st) || Promise.resolve()).catch(() => {}).then(async () => {
    if (!isCurrent()) return false;
    const ref = _db.ref('leaderboard/' + _fbKey(name));
    const current = await _fbDeadline(ref.once('value'));
    if (!isCurrent() || (current.val()?.name && current.val().name !== name)) return false;
    const known = _boardAdminEdits(st.x?.boardAdminEdits);
    const result = await _fbDeadline(ref.transaction((row) => {
      if (!isCurrent() || (row && row.name !== name)) return;
      const observed = _boardAdminEdits(row?.adminEdits);
      const edits = observed.revision > known.revision ? observed : known;
      const profile = leaderboardScorePayload(st);
      if (edits.revision > known.revision) {
        profile.xp = _boardCorrectedXP(profile.xp, edits.xp - known.xp);
        profile.totalXP = _boardCorrectedXP(profile.totalXP, edits.totalXP - known.totalXP);
        profile.rank = _boardRank(profile);
      }
      if (edits.moduleRevision > known.moduleRevision) {
        profile.moduleFull = edits.module;
        profile.module = _boardModule(edits.module);
      }
      return { ...row, ...profile, ...(edits.revision ? { adminEdits: edits } : {}) };
    }, undefined, false));
    if (!result.committed || !isCurrent()) return false;
    const edits = _boardAdminEdits(result.snapshot.val()?.adminEdits);
    if (edits.revision > known.revision) {
      const base = st.xp;
      st.xp = _boardCorrectedXP(base, edits.xp - known.xp);
      st.totalXP = _boardCorrectedXP(st.totalXP ?? base, edits.totalXP - known.totalXP);
      if (edits.moduleRevision > known.moduleRevision) st.module = edits.module;
      (st.x ||= {}).boardAdminEdits = edits;
      if (typeof state !== 'undefined' && st === state) {
        if (typeof saveState === 'function') saveState({ syncLeaderboard: false });
        if (typeof render === 'function') render();
      }
    }
    return true;
  });
  directBoardUploads.set(st, pending);
  return pending.finally(() => {
    if (directBoardUploads.get(st) === pending) directBoardUploads.delete(st);
  });
}

window.firebaseUploadScore = async function (st) {
  if (!st.name || !st.lbConsent || st.lbOptOut) return false;
  const owner = st.name;
  if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) return false;
  if (st.name !== owner || !st.lbConsent || st.lbOptOut ||
      (typeof leaderboardLeavePending === 'function' && leaderboardLeavePending())) return false;
  try {
    if (_directLeaderboard()) {
      if (!(await _enqueueDirectBoardUpload(st, owner))) return false;
    } else {
      const profile = leaderboardScorePayload(st);
      if (!profile.name) return false;
      await _fbDeadline(_db.ref('leaderboard/' + _fbKey(profile.name)).update(profile));
    }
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
let _awardPublishTimer = null;
let _awardPublishState = null;
window.firebasePublishAwards = function (st) {
  if (!st?.name || typeof setTimeout !== 'function') return;
  _awardPublishState = st;
  if (typeof clearTimeout === 'function') clearTimeout(_awardPublishTimer);
  _awardPublishTimer = setTimeout(async () => {
    const current = _awardPublishState;
    _awardPublishTimer = null;
    if (!current?.name || typeof _db === 'undefined' || !_db) return;
    const badges = [...new Set((current.unlockedBadges || []).map((badge) => badge?.name).filter(Boolean))].slice(0, 80);
    const achievements = [...new Set((current.unlockedAchievements || []).map((entry) => entry?.id).filter(Boolean))].slice(0, 80);
    try {
      if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) return;
      if (current.name !== _awardPublishState?.name) return;
      await _db.ref('awardIndex/' + _fbKey(current.name)).set({
        name: NLSecurity.clip(current.name, 80),
        badges: badges.join('\n'),
        achievements: achievements.join('\n'),
        updated: Date.now()
      });
    } catch { /* Die Liste füllt sich beim nächsten Speichern. */ }
  }, 800);
};

window.firebaseListAwards = async function () {
  if (!_adminOk() || (typeof state !== 'undefined' && state.adminPreview)) throw new Error('ADMIN');
  const snap = await _fbDeadline(_db.ref('awardIndex').once('value'));
  const rows = [];
  snap.forEach((child) => {
    const value = child.val() || {};
    const name = NLSecurity.clip(value.name, 80);
    if (!name) return;
    const list = (text) => String(text || '').split('\n').map((item) => NLSecurity.clip(item, 80)).filter(Boolean).slice(0, 80);
    rows.push({ name, badges: list(value.badges), achievements: list(value.achievements) });
  });
  return rows;
};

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
  if (!_adminOk() || (typeof state !== 'undefined' && state.adminPreview)) throw new Error('Keine Berechtigung');
  const nick = NLSecurity.clip(name, 40);
  if (!nick) return { badges: [], achievements: [] };
  const snap = await _fbDeadline(_db.ref('timeline').orderByChild('name').equalTo(nick).limitToLast(300).once('value'));
  const badges = new Set();
  const achievements = new Set();
  let latestActivity = 0;
  let lastCodeTs = 0;
  snap.forEach((child) => {
    const item = NLSecurity.sanitizeTimelineItem(child.val());
    if (item?.name !== nick) return;
    const ts = NLSecurity.leaderTimestamp(item.ts) || 0;
    latestActivity = Math.max(latestActivity, ts);
    if (item.type === 'code') lastCodeTs = Math.max(lastCodeTs, ts);
    if (!item.title) return;
    if (item.type === 'badge') badges.add(item.title);
    if (item.type === 'achievement') achievements.add(item.title);
  });
  return { badges: [...badges], achievements: [...achievements], latestActivity: latestActivity || null, lastCodeTs: lastCodeTs || null };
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
