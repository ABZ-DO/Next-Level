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

/** Öffentliche Bestenlistenfelder des eigenen Spielstands schreiben. */
window.firebaseUploadScore = async function (st) {
  if (!st.name || st.lbOptOut) return;
  try {
    const rankName = typeof getCurrentRank === 'function' ? getCurrentRank().name : '';
    const modAbbr =
      typeof getModuleAbbr === 'function' ? getModuleAbbr(st.module) : st.module || '–';

    const showcaseObjs = (st.showcase || [])
      .map((id) => {
        const a =
          typeof ACHIEVEMENTS !== 'undefined' ? ACHIEVEMENTS.find((x) => x.id === id) : null;
        return a ? { id, emoji: a.emoji, name: a.name } : null;
      })
      .filter(Boolean);

    const achObj = typeof getAchById === 'function' ? getAchById(st.activeTitle) : null;
    const activeTitleText = achObj?.title
      ? st.gender === 'male'
        ? achObj.title.male
        : achObj.title.female
      : '';

    const safeName = window.NLSecurity ? NLSecurity.clip(st.name, 80) : st.name;
    if (!safeName) return;
    await _db.ref('leaderboard/' + _fbKey(safeName)).update({
      name: safeName,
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
      gender: st.gender === 'male' ? 'male' : 'female',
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
    });
  } catch (e) {
    console.warn('Firebase Upload Fehler:', e);
  }
};

/** Live-Listener — Null-Filterung, alle User inkl. Test-User */
window.firebaseSubscribeLeaderboard = function (callback) {
  _db.ref('leaderboard').on(
    'value',
    (snap) => {
      const entries = [];
      snap.forEach((child) => {
        const v = child.val();
        if (v && v.name) entries.push(v);
      });
      entries.sort((a, b) => (b.totalXP || b.xp || 0) - (a.totalXP || a.xp || 0));
      callback(entries);
    },
    (err) => console.warn('Firebase Listener Fehler:', err)
  );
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

/** Ewigkeits-Ranking: Alle User aus leaderboard + archiv laden */
window.firebaseGetAllUsersIncludeArchiv = async function () {
  const [snapLb, snapAr] = await Promise.all([
    _db.ref('leaderboard').once('value'),
    _db.ref('archiv').once('value')
  ]);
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
    const safeName = window.NLSecurity
      ? NLSecurity.clip(name, 80)
      : String(name || '').slice(0, 80);
    if (!safeName) return;
    const safeAnswers = window.NLSecurity ? NLSecurity.sanitizeAnswers(answers) : answers || {};
    await _db.ref('umfrage/' + _fbKey(safeName)).set({
      name: safeName,
      answers: safeAnswers,
      ts: Date.now()
    });
  } catch (e) {
    console.warn('Umfrage speichern:', e);
  }
};

/** Umfrage: Einzelne Antwort löschen */
window.firebaseDeleteUmfrage = async function (name) {
  if (!_adminOk()) return;
  try {
    await _db.ref('umfrage/' + _fbKey(name)).remove();
  } catch (e) {
    console.warn('Umfrage löschen:', e);
  }
};

/** Umfrage: Alle Antworten laden (für Admin-Tab) */
window.firebaseGetUmfrage = async function () {
  if (!_adminOk()) return [];
  try {
    const snap = await _db.ref('umfrage').once('value');
    const results = [];
    snap.forEach((child) => {
      const v = child.val();
      if (v) results.push(v);
    });
    return results.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  } catch (e) {
    return [];
  }
};

/** Timeline: XP-Ereignis global loggen */
window.firebaseLogTimeline = async function (entry) {
  if (!entry || !entry.name) return;
  try {
    const safe = window.NLSecurity ? NLSecurity.sanitizeTimelineItem(entry) : null;
    if (!safe) return;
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
window.firebaseGetTimeline = async function (limit = 300) {
  try {
    const cap = Math.min(200, Math.max(1, Number(limit) || 50));
    const snap = await _db.ref('timeline').orderByChild('ts').limitToLast(cap).once('value');
    const data = snap.val();
    if (!data) return [];
    const items = Object.values(data)
      .map((v) => (window.NLSecurity ? NLSecurity.sanitizeTimelineItem(v) : v))
      .filter((v) => v && v.ts);
    items.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    return items.slice(0, limit);
  } catch (e) {
    console.error('[Timeline] REST-Fehler:', e.message);
    return [];
  }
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

/** ABZ-Box: Datum als yyyy-mm-dd im lokalen Kalender. */
function _abzBoxDateKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

/** ABZ-Box: Verschenken an alle heute aktiven Teilnehmer. */
window.firebaseSendAbzBox = async function (senderName) {
  const safeName = window.NLSecurity ? NLSecurity.clip(senderName, 80) : String(senderName || '').slice(0, 80);
  if (!safeName) throw new Error('Kein Name');
  const dateKey = _abzBoxDateKey();
  const senderKey = _fbKey(safeName);
  // Doppelte Sendung am selben Tag blockieren
  const sentSnap = await _db.ref('abzbox/' + dateKey + '/senders/' + senderKey).once('value');
  if (sentSnap.exists()) throw new Error('Heute bereits verschenkt');
  // Empfänger bestimmen: alle Leaderboard-Einträge, die heute aktualisiert wurden
  const lbSnap = await _db.ref('leaderboard').once('value');
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const cutoff = todayStart.getTime();
  const recipients = [];
  lbSnap.forEach((child) => {
    const v = child.val();
    if (!v || !v.name) return;
    if (v.name === safeName) return;
    if (!v.updated || v.updated < cutoff) return;
    recipients.push(v.name);
  });
  const updates = {};
  updates['abzbox/' + dateKey + '/senders/' + senderKey] = {
    name: safeName,
    ts: Date.now(),
    recipients: recipients.length
  };
  // Zähler je Empfänger inkrementieren (Transaktionen in parallel)
  await _db.ref().update(updates);
  const incs = recipients.map((r) =>
    _db.ref('abzbox/' + dateKey + '/gifts/' + _fbKey(r)).transaction((v) => (v || 0) + 1)
  );
  await Promise.all(incs);
  return { count: recipients.length };
};

/** ABZ-Box: Status (Anzahl Geschenke heute, ob Sender bereits verschenkt hat). */
window.firebaseAbzBoxStatus = async function (name) {
  const safeName = window.NLSecurity ? NLSecurity.clip(name, 80) : String(name || '').slice(0, 80);
  if (!safeName) return { date: '', gifts: 0, sentToday: false };
  const dateKey = _abzBoxDateKey();
  const key = _fbKey(safeName);
  const [giftsSnap, sentSnap] = await Promise.all([
    _db.ref('abzbox/' + dateKey + '/gifts/' + key).once('value'),
    _db.ref('abzbox/' + dateKey + '/senders/' + key).once('value')
  ]);
  return { date: dateKey, gifts: Number(giftsSnap.val() || 0), sentToday: sentSnap.exists() };
};

/** ABZ-Box: Live-Listener auf eigene Geschenke-Anzahl heute. */
window.firebaseSubscribeAbzBoxGifts = function (name, callback) {
  const safeName = window.NLSecurity ? NLSecurity.clip(name, 80) : String(name || '').slice(0, 80);
  if (!safeName) return () => {};
  const dateKey = _abzBoxDateKey();
  const ref = _db.ref('abzbox/' + dateKey + '/gifts/' + _fbKey(safeName));
  const handler = (snap) => callback(dateKey, Number(snap.val() || 0));
  ref.on('value', handler);
  return () => ref.off('value', handler);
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
