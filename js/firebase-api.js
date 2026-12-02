// ═══════════════════════════════════════════════════════
// FIREBASE REALTIME DATABASE — BESTENLISTE-FUNKTIONEN
// ═══════════════════════════════════════════════════════

/** Hilfsfunktion: Name → gültiger RTDB-Key (keine . # $ [ ] /) */
function _fbKey(name) {
  const base = (window.NLSecurity ? NLSecurity.clip(String(name || ''), 80) : String(name || '').slice(0, 80))
    .replace(/[.#$[\]/]/g, '_');
  return base || '_leer';
}

function _adminOk() {
  return !!(window.NLSecurity && NLSecurity.isAdmin());
}

/** Bei jedem saveState(): Eigene Daten in RTDB hochladen — erweitert */
window.firebaseUploadScore = async function(st) {
  if (!st.name) return;
  try {
    const rankName = (typeof getCurrentRank === 'function') ? getCurrentRank().name : '';
    const modAbbr  = (typeof getModuleAbbr  === 'function') ? getModuleAbbr(st.module) : (st.module || '–');
    const todayStr = (typeof getTodayStr === 'function') ? getTodayStr() : '';
    const weekKey  = (typeof getWeekKey  === 'function') ? getWeekKey()  : '';

    const showcaseObjs = (st.showcase || []).map(id => {
      const a = (typeof ACHIEVEMENTS !== 'undefined') ? ACHIEVEMENTS.find(x => x.id === id) : null;
      return a ? { id, emoji: a.emoji, name: a.name } : null;
    }).filter(Boolean);

    const achObj = (typeof getAchById === 'function') ? getAchById(st.activeTitle) : null;
    const activeTitleText = achObj?.title
      ? (st.gender === 'male' ? achObj.title.male : achObj.title.female) : '';

    const allTitles = (typeof ACHIEVEMENTS !== 'undefined')
      ? ACHIEVEMENTS.filter(a => a.title && (st.unlockedAchievements||[]).some(u => u.id === a.id))
          .map(a => st.gender === 'male' ? a.title.male : a.title.female)
      : [];

    const freezesRem = Math.max(0, (st.streakTotalFreezes||3) - (st.streakFreezesUsed||0));
    const lastCodeTs = (st.usedCodes||[]).length
      ? Math.max(...st.usedCodes.map(c => c.ts||0)) : null;

    const safeName = window.NLSecurity ? NLSecurity.clip(st.name, 80) : st.name;
    if (!safeName) return;
    await _db.ref('leaderboard/' + _fbKey(safeName)).update({
      name:        safeName,
      xp:          window.NLSecurity ? NLSecurity.num(st.xp, 0, 5000000, 0) : (st.xp || 0),
      totalXP:     window.NLSecurity ? NLSecurity.num(st.totalXP || st.xp, 0, 5000000, 0) : (st.totalXP || st.xp || 0),
      kohle:       window.NLSecurity ? NLSecurity.num(st.kohle, 0, 5000000, 0) : (st.kohle || 0),
      prestige:    st.prestige || 0,
      rank:        window.NLSecurity ? NLSecurity.clip(rankName, 80) : rankName,
      module:      window.NLSecurity ? NLSecurity.clip(modAbbr, 40) : modAbbr,
      moduleFull:  window.NLSecurity ? NLSecurity.clip(st.module || '', 80) : (st.module || ''),
      badges:      (st.unlockedBadges||[]).length,
      achievements:(st.unlockedAchievements||[]).length,
      gender:      st.gender === 'male' ? 'male' : 'female',
      profilePic:  window.NLSecurity ? NLSecurity.safePicValue(st.profilePic) : (st.profilePic || ''),
      avatar:      window.NLSecurity && NLSecurity.sanitizeAvatar ? NLSecurity.sanitizeAvatar(st.avatar) : null,
      showcase:    showcaseObjs,
      activeTitle:   window.NLSecurity ? NLSecurity.clip(activeTitleText, 80) : activeTitleText,
      activeTitleId: st.activeTitle || '',
      titlePos:      achObj?.title?.position || '',
      firstLogin:  st.firstOpenTs || Date.now(),
      updated:     Date.now(),
      // Für Seltenheits-Berechnung
      allBadges:       (st.unlockedBadges||[]).map(b=>b.name).slice(0,60),
      allAchievements: (st.unlockedAchievements||[]).map(a=>a.id).slice(0,60),
      // Für alle sichtbar
      streakFactor:    st.streakFactor    || 0,
      streakMax:       st.streakMax       || 0,
      activityPos:     st.activityPos     || 20,
      streakCount:     st.streakCount     || 0,
      weeklyCount:     Object.keys(st.weeklyDone||{}).length,
      officeMapStreak: st.officeMapStreak || 0,
      officeMapTotal:  st.officeMapTotal  || 0,
      // Admin
      streakFreezes:      freezesRem,
      streakFrozen:       st.streakFrozen || false,
      dailyDoneToday:     !!(st.dailyDone||{})[todayStr],
      weeklyDoneThisWeek: !!(st.weeklyDone||{})[weekKey],
      modulDailyCount:    st.modulDailyCount  || 0,
      modulWeeklyCount:   st.modulWeeklyCount || 0,
      schoolDayCount:     Object.values(st.schoolDays||{}).filter(Boolean).length,
      absenceCount:       (st.absences||[]).length,
totalOpenCount:     st.totalOpenCount || 1,
      surveyDone:         st.surveyDone     || false,
      avgClicksPerDay:    st.totalOpenCount > 0
                          ? Math.round((st.totalClickCount||0)/(st.totalOpenCount||1)) : 0,
      lastCodeTs,
      introCompleted: st.introCompleted || false,
      allTitles,
    });
  } catch(e) { console.warn('Firebase Upload Fehler:', e); }
};

/** Live-Listener — Null-Filterung, alle User inkl. Test-User */
window.firebaseSubscribeLeaderboard = function(callback) {
  _db.ref('leaderboard').on('value', snap => {
    const entries = [];
    snap.forEach(child => { const v = child.val(); if (v && v.name) entries.push(v); });
entries.sort((a, b) => (b.totalXP || b.xp || 0) - (a.totalXP || a.xp || 0));
    callback(entries);
  }, err => console.warn('Firebase Listener Fehler:', err));
};

/** Admin: Alle User aus RTDB */
window.firebaseGetAllUsers = async function() {
  if (!_adminOk()) throw new Error('Keine Berechtigung');
  const snap = await _db.ref('leaderboard').once('value');
  const users = [];
  snap.forEach(child => { const v = child.val(); if (v && v.name) users.push(v); });
  return users;
};

/** Admin: User aus RTDB löschen */
window.firebaseDeleteUser = async function(name) {
  const own = !!(window.NLSecurity && NLSecurity.consumeOwnKeyDelete(name));
  if (!_adminOk() && !own) throw new Error('Keine Berechtigung');
  await _db.ref('leaderboard/' + _fbKey(name)).remove();
};

/** Admin: User auf Inaktiv setzen (archiviert + aus Bestenliste entfernt) */
window.firebaseSetInactive = async function(name) {
  if (!_adminOk()) throw new Error('Keine Berechtigung');
  const snap = await _db.ref('leaderboard/' + _fbKey(name)).once('value');
  const data = snap.val();
  if (!data) throw new Error('User nicht gefunden');
  // In Archiv speichern
  await _db.ref('archiv/' + _fbKey(name)).set({
    ...data,
    isInactive:   true,
    inactiveSince: Date.now(),
  });
  // Aus aktiver Bestenliste entfernen
  await _db.ref('leaderboard/' + _fbKey(name)).remove();
};

/** Admin: User aus Archiv reaktivieren */
window.firebaseReactivateUser = async function(name) {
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
window.firebaseGetArchivUsers = async function() {
  const snap = await _db.ref('archiv').once('value');
  const users = [];
  snap.forEach(child => { const v = child.val(); if (v && v.name) users.push(v); });
  return users;
};

/** Ewigkeits-Ranking: Alle User aus leaderboard + archiv laden */
window.firebaseGetAllUsersIncludeArchiv = async function() {
  const [snapLb, snapAr] = await Promise.all([
    _db.ref('leaderboard').once('value'),
    _db.ref('archiv').once('value')
  ]);
  const users = [];
  snapLb.forEach(child => { const v = child.val(); if (v && v.name) users.push(v); });
  snapAr.forEach(child => { const v = child.val(); if (v && v.name) users.push({ ...v, isArchived: true }); });
  return users;
};

/** Umfrage: Antwort eines Nutzers speichern */
window.firebaseSaveUmfrage = async function(name, answers) {
  try {
    const safeName = window.NLSecurity ? NLSecurity.clip(name, 80) : String(name || '').slice(0, 80);
    if (!safeName) return;
    const safeAnswers = window.NLSecurity ? NLSecurity.sanitizeAnswers(answers) : (answers || {});
    await _db.ref('umfrage/' + _fbKey(safeName)).set({
      name: safeName, answers: safeAnswers, ts: Date.now()
    });
  } catch(e) { console.warn('Umfrage speichern:', e); }
};

/** Umfrage: Einzelne Antwort löschen */
window.firebaseDeleteUmfrage = async function(name) {
  if (!_adminOk()) return;
  try { await _db.ref('umfrage/' + _fbKey(name)).remove(); } catch(e) {}
};

/** Umfrage: Alle Antworten laden (für Admin-Tab) */
window.firebaseGetUmfrage = async function() {
  if (!_adminOk()) return [];
  try {
    const snap = await _db.ref('umfrage').once('value');
    const results = [];
    snap.forEach(child => { const v = child.val(); if (v) results.push(v); });
    return results.sort((a, b) => (b.ts||0) - (a.ts||0));
  } catch(e) { return []; }
};

/** Timeline: XP-Ereignis global loggen */
window.firebaseLogTimeline = async function(entry) {
  if (!entry || !entry.name) return;
  try {
    const safe = window.NLSecurity ? NLSecurity.sanitizeTimelineItem(entry) : null;
    if (!safe) return;
    await _db.ref('timeline').push({ ...safe, ts: Date.now() });
  } catch(e) {
    console.error('[Timeline] Schreibfehler – vermutlich Firebase Rules fehlen für "timeline":', e.message);
  }
};

/** Timeline-Diagnose (für Admin) */
window.firebaseTestTimelineWrite = async function() {
  if (!_adminOk()) return 'FEHLER: keine Berechtigung';
  try {
    await _db.ref('timeline').push({ name:'_test_', xp:0, title:'Diagnose', label:'Test', type:'test', ts:Date.now() });
    return 'OK';
  } catch(e) {
    return 'FEHLER: ' + e.message;
  }
};

/** Timeline: Letzte N Ereignisse laden */
window.firebaseGetTimeline = async function(limit = 300) {
  try {
    const snap = await _db.ref('timeline').once('value');
    const data = snap.val();
    if (!data) return [];
    const items = Object.values(data)
      .map(v => window.NLSecurity ? NLSecurity.sanitizeTimelineItem(v) : v)
      .filter(v => v && v.ts);
    items.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    return items.slice(0, limit);
  } catch(e) {
    console.error('[Timeline] REST-Fehler:', e.message);
    return [];
  }
};

/** Kiosk-Angebot lesen. Eingebaute Einträge bleiben die erlaubte Liste. */
window.firebaseGetKioskItems = async function() {
  const snap = await _db.ref('kiosk/items').once('value');
  const data = snap.val() || {};
  return Object.keys(data).filter(key => /^[a-z0-9-]{1,32}$/.test(key)).map(key => ({ ...data[key], id: key }));
};

/** Admin: einen Shop-Eintrag speichern. Die Prüfung der Felder macht der Kiosk. */
window.firebaseSaveKioskItem = async function(item) {
  if (!_adminOk()) throw new Error('Keine Berechtigung');
  if (!item || !/^[a-z0-9-]{1,32}$/.test(item.id)) throw new Error('Ungültig');
  await _db.ref('kiosk/items/' + item.id).set(item);
};

/** Admin: Test-User in RTDB anlegen */
window.firebaseCreateTestUser = async function(data) {
  if (!_adminOk()) throw new Error('Keine Berechtigung');
  const safeName = window.NLSecurity ? NLSecurity.cleanName(data.name) : '';
  if (!safeName) throw new Error('Ungültiger Name');
  await _db.ref('leaderboard/' + _fbKey(safeName)).set({
    ...data,
    name: safeName,
    profilePic: window.NLSecurity ? NLSecurity.safePicValue(data.profilePic) : '',
    updated:    Date.now(),
    firstLogin: data.firstLogin || Date.now(),
    isTestUser: true,
  });
};
