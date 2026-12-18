/**
 * Zusätze zu Next Level: Abzeichen-Verwaltung, Social und News, Boost, Bonus-Codes,
 * Endspurt, Statistik, Adminansicht.
 * Lädt nach app.js, kiosk.js und challenges.js. Die Oberfläche ruft per onclick, daher globale Namen.
 */

/* ============================== Grundlagen ============================== */

window.NL_EYE_OFF =
  '<svg class="eye-off" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

const NL_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function nlDb() {
  return typeof firebase !== 'undefined' && firebase.database ? firebase.database() : null;
}
function nlKey(name) {
  return typeof _fbKey === 'function' ? _fbKey(name) : String(name || '').replace(/[.#$[\]/]/g, '_');
}
function nlAdmin() {
  return !!(window.NLSecurity && NLSecurity.isAdmin());
}
/** Adminrechte aktiv und nicht auf Azubi-Ansicht umgeschaltet. */
function nlAdminView() {
  return nlAdmin() && !state.adminPreview;
}
/** Sammelstelle für die neuen Spielstandsfelder. */
function nlX() {
  if (!state.x || typeof state.x !== 'object' || Array.isArray(state.x)) state.x = {};
  return state.x;
}
function nlEsc(value) {
  return NLSecurity.esc(value === undefined || value === null ? '' : String(value));
}
function nlClip(value, max) {
  return String(value === undefined || value === null ? '' : value).replace(/[<>]/g, '').trim().slice(0, max);
}
function nlDateKey(date) {
  const d = date || new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function nlWhen(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
}
function nlNum(value) {
  return (Number(value) || 0).toLocaleString('de-DE');
}
function nlRandom(length, alphabet) {
  const chars = alphabet || NL_CODE_ALPHABET;
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) out += chars[bytes[i] % chars.length];
  return out;
}
function nlFeedback(fb, type, msg) {
  if (fb && typeof _showCodeFeedback === 'function') _showCodeFeedback(fb, type, msg);
  else showToast(msg);
}

/* ============================== Abzeichen ============================== */

/** Neue Abzeichen. Der Code kommt aus den Einstellungen, nicht aus dieser Datei. */
const NL_NEW_BADGES = [
  { bid: 'b_freiwillig', xp: 75, emoji: '🙋', name: 'Freiwillig vor!', desc: 'Melde dich freiwillig für eine Zusatzaufgabe.', secret: false, countTo: { bid: 'b_freiwillig5', n: 5 } },
  { bid: 'b_freiwillig5', xp: 200, emoji: '🐝', name: 'Fleißiges Bienchen', desc: 'Melde dich freiwillig für fünf Zusatzaufgaben.', secret: true },
  { bid: 'b_homeoffice', xp: 50, emoji: '🏡', name: 'Heimvorteil', desc: 'Erstes Mal Home Office gemacht.', secret: false },
  { bid: 'b_hochecker', xp: 50, emoji: '📋', name: 'Check, Check!', desc: 'Home Office Checker genutzt.', secret: false },
  { bid: 'b_selfie', xp: 75, emoji: '🤳', name: 'Cheese!', desc: "Mach ein Erinnerungsselfie mit jemandem deiner Wahl. Zeig das Bild einem deiner PA's und erhalte den Code.", secret: false },
  { bid: 'b_toilette', xp: 50, emoji: '🚽', name: 'Stilles Örtchen', desc: 'Nimm an der Toilettenumfrage teil.', secret: false },
  { bid: 'b_endspurt', xp: 150, emoji: '🏁', name: 'Endspurt gemeistert', desc: 'Alle Punkte im Endspurt erledigt.', secret: false, noCode: true, completionOnly: true }
];
NL_NEW_BADGES.forEach((entry) => {
  CODES.push({
    hash: 'off:' + entry.bid,
    bid: entry.bid,
    xp: entry.xp,
    msg: entry.emoji + ' ' + entry.name + '!',
    badge: { emoji: entry.emoji, name: entry.name, desc: entry.desc },
    secret: !!entry.secret,
    adminOnly: false,
    countTo: entry.countTo || null,
    noCode: !!entry.noCode,
    completionOnly: !!entry.completionOnly
  });
});

/** Auslieferungsstand aller Codes. Die Einstellungen aus der Datenbank legen sich darüber. */
const NL_BASE_CODES = CODES.map((code) => ({
  ...code,
  badge: code.badge ? { ...code.badge } : null,
  bid: code.bid || 'b_' + String(code.hash).slice(0, 16)
}));

let _nlBadgeSettings = {};
let _nlBadgeAdmin = {};
let _nlBadgeAdminListener = null;
let _nlBadgeAdminLoaded = false;
let _nlBadgeDefaults = {};
let _nlBadgeDefaultHashes = {};
let _nlBadgeDefaultsRequest = null;
let _nlBadgeDefaultsLoaded = false;
let _nlEditId = '';
let _nlEditNew = false;
let _nlShowSingles = false;

function nlBaseBadge(id) {
  return NL_BASE_CODES.find((code) => code.bid === id) || null;
}

/** Alte Einträge der ersten Editor-Fassung (Schlüssel code:<hash>) in die neue Form lesen. */
function nlLegacySettings(raw) {
  const out = {};
  Object.keys(raw || {}).forEach((key) => {
    if (key.indexOf('code:') !== 0) return;
    const old = raw[key];
    if (!old || typeof old !== 'object') return;
    const id = 'b_' + key.slice(5, 21);
    const next = {};
    if (old.name) next.name = old.name;
    if (old.desc) next.desc = old.desc;
    if (typeof old.xp === 'number') next.xp = old.xp;
    if (typeof old.kohle === 'number' && old.kohle >= 0) next.kohle = old.kohle;
    if (old.permacode) next.permaHash = NLSecurity.sha256(String(old.permacode));
    if (old.singleCodes && typeof old.singleCodes === 'object') {
      next.single = {};
      Object.keys(old.singleCodes).forEach((code) => {
        const entry = old.singleCodes[code] || {};
        next.single[NLSecurity.sha256(code.toUpperCase())] = {
          ts: entry.ts || 0,
          used: !!entry.used,
          usedBy: entry.usedBy || '',
          usedAt: entry.usedAt || 0
        };
      });
    }
    out[id] = next;
  });
  return out;
}

function nlMergeBadge(base, set) {
  const code = { ...base, badge: base.badge ? { ...base.badge } : null, baseHash: base.hash };
  if (!code.badge) return code;
  if (set.name) {
    code.badge.name = nlClip(set.name, 80);
    delete code.badge.nameFemale;
    code.msg = '';
  }
  if (typeof set.desc === 'string') code.badge.desc = nlClip(set.desc, 240);
  if (set.emoji) code.badge.emoji = NLSecurity.safeEmoji(set.emoji) || code.badge.emoji;
  if (typeof set.xp === 'number') code.xp = Math.max(0, Math.min(Math.max(5000, base.xp), Math.trunc(set.xp)));
  if (typeof set.kohle === 'number') code.kohle = Math.max(0, Math.min(5000, Math.trunc(set.kohle)));
  if (typeof set.secret === 'boolean') code.secret = set.secret;
  if (code.completionOnly || set.permaOff) code.hash = 'off:' + code.bid;
  else if (/^[a-f0-9]{64}$/.test(set.permaHash || '')) code.hash = set.permaHash;
  else if (String(code.hash).startsWith('off:') && _nlBadgeDefaultHashes[code.bid]) code.hash = _nlBadgeDefaultHashes[code.bid];
  if (!code.msg) code.msg = code.badge.emoji + ' ' + code.badge.name + '!';
  return code;
}

const NL_REWARD_LEGACY = { 'badge:b_d3fd1199ceff2988': { xp: 0, kohle: 0 } };
let _nlRewardSyncTimer = null;
let _nlRewardSyncRunning = null;
let _nlRewardSyncAttempts = 0;

function nlRewardTarget(xp, kohle) {
  const base = Math.max(0, Math.trunc(Number(xp) || 0));
  return { xp: base, kohle: Math.max(0, Math.trunc(kohle == null ? Math.floor(base / 10) : Number(kohle) || 0)) };
}

function nlNoteReward(kind, id, xp, kohle) {
  if (!id) return;
  const seen = ((state.x ||= {}).rewardSeen ||= {});
  seen[kind + ':' + id] = nlRewardTarget(xp, kohle);
}

function nlApplyRewardDelta(dx, dk) {
  const xp = Math.trunc(Number(dx) || 0);
  const kohle = Math.trunc(Number(dk) || 0);
  if (!xp && !kohle) return;
  const clamp = (value) => Math.max(0, Math.min(5000000, Math.trunc(value) || 0));
  state.xp = clamp((state.xp || 0) + xp);
  state.totalXP = clamp((state.totalXP || 0) + xp);
  if (state.totalXP < state.xp) state.totalXP = state.xp;
  state.kohle = clamp((state.kohle || 0) + kohle);
  if (typeof nlTrackGain === 'function' && (xp > 0 || kohle > 0)) nlTrackGain(Math.max(0, xp), Math.max(0, kohle));
}

function nlQueueRewardSync(reset) {
  if (!state?.name || typeof setTimeout !== 'function') return;
  if (reset) _nlRewardSyncAttempts = 0;
  if (typeof clearTimeout === 'function') clearTimeout(_nlRewardSyncTimer);
  _nlRewardSyncTimer = setTimeout(() => { nlSyncCatalogRewards(); }, 500);
}

function nlLocalRewardSync(badges, achievements) {
  const bases = ((state.x ||= {}).rewardBases ||= {});
  const seen = state.x.rewardSeen || {};
  let dx = 0;
  let dk = 0;
  const apply = (key, target, baseline) => {
    const recorded = bases[key];
    let deltaXp = 0;
    let deltaKohle = 0;
    if (recorded && Number.isInteger(recorded.xp) && Number.isInteger(recorded.kohle)) {
      deltaXp = target.xp - recorded.xp;
      deltaKohle = target.kohle - recorded.kohle;
    } else {
      const paid = seen[key] || NL_REWARD_LEGACY[key] || baseline;
      deltaXp = Math.max(0, target.xp - (paid.xp || 0));
      deltaKohle = Math.max(0, target.kohle - (paid.kohle || 0));
    }
    bases[key] = target;
    dx += deltaXp;
    dk += deltaKohle;
  };
  for (const id of badges) {
    const code = CODES.find((entry) => entry.bid === id);
    if (!code) continue;
    const target = nlRewardTarget(code.xp, code.kohle);
    const base = nlBaseBadge(id);
    apply('badge:' + id, target, nlRewardTarget(base?.xp ?? target.xp, base?.kohle));
  }
  for (const id of achievements) {
    const ach = typeof getAchById === 'function' ? getAchById(id) : null;
    if (!ach || !(ach.xp > 0)) continue;
    const target = nlRewardTarget(ach.xp);
    apply('achievement:' + id, target, target);
  }
  if (!dx && !dk) return;
  nlApplyRewardDelta(dx, dk);
  addLogbuchEntry({
    type: 'misc', icon: '✨', typeLabel: 'Belohnung', title: 'Aktualisierte Belohnungen',
    reward: (dx ? (dx > 0 ? '+' : '') + dx + ' XP' : '') + (dx && dk ? ' · ' : '') + (dk ? (dk > 0 ? '+' : '') + dk + ' Kohle' : ''),
    xp: Math.max(0, dx), kohle: dk > 0 ? dk : 0, desc: 'Geänderte XP und Kohle für bereits freigeschaltete Abzeichen oder Achievements.',
    ts: Date.now()
  });
  saveState({ syncKiosk: false });
  if (typeof render === 'function') render();
}

async function nlSyncCatalogRewards() {
  if (!state.name) return;
  if (_nlRewardSyncRunning) return _nlRewardSyncRunning;
  const name = state.name;
  const badges = [];
  const known = new Set();
  for (const owned of state.unlockedBadges || []) {
    const code = CODES.find((entry) => entry.bid && (entry.bid === owned?.bid || entry.badge?.name === owned?.name));
    if (!code?.bid || known.has(code.bid)) continue;
    known.add(code.bid);
    badges.push(code.bid);
  }
  const achievements = [...new Set((state.unlockedAchievements || []).map((entry) => entry?.id).filter(Boolean))];
  const direct = typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase();
  const run = (async () => {
    if (direct || typeof kioskApi !== 'function') {
      nlLocalRewardSync(badges, achievements);
      return;
    }
    if (kioskNeedsPin || kioskName !== name) {
      if (_nlRewardSyncAttempts < 8) {
        _nlRewardSyncAttempts += 1;
        nlQueueRewardSync();
      }
      return;
    }
    _nlRewardSyncAttempts = 0;
    const data = await kioskApi('/api/me/reward-sync', 'POST', {
      badges, achievements, seen: state.x?.rewardSeen || {}
    });
    if (state.name !== name) return;
    const adjust = data?.rewardAdjust || {};
    const dx = Math.trunc(Number(adjust.xp) || 0);
    const dk = Math.trunc(Number(adjust.kohle) || 0);
    if (!dx && !dk) return;
    nlApplyRewardDelta(dx, dk);
    addLogbuchEntry({
      type: 'misc', icon: '✨', typeLabel: 'Belohnung', title: 'Aktualisierte Belohnungen',
      reward: (dx ? (dx > 0 ? '+' : '') + dx + ' XP' : '') + (dx && dk ? ' · ' : '') + (dk ? (dk > 0 ? '+' : '') + dk + ' Kohle' : ''),
      xp: Math.max(0, dx), ...(dk > 0 ? { kohle: dk } : {}),
      desc: 'Geänderte XP und Kohle für bereits freigeschaltete Abzeichen oder Achievements.',
      ts: Date.now()
    });
    saveState({ syncKiosk: false });
    if (typeof render === 'function') render();
    showToast('Belohnungen angepasst.');
  })().catch(() => {});
  _nlRewardSyncRunning = run.finally(() => { if (_nlRewardSyncRunning === run) _nlRewardSyncRunning = null; });
  return _nlRewardSyncRunning;
}

/** CODES aus Auslieferungsstand und Einstellungen neu aufbauen. Die Galerie liest danach wie bisher. */
function nlApplyBadgeSettings() {
  const settings = _nlBadgeSettings || {};
  const next = [];
  NL_BASE_CODES.forEach((base) => {
    const set = settings[base.bid] || {};
    if (set.deleted && !base.completionOnly) return;
    next.push(nlMergeBadge(base, set));
  });
  Object.keys(settings).forEach((id) => {
    const set = settings[id];
    if (!/^c_[a-z0-9]{4,20}$/.test(id) || !set || !set.custom || !set.name) return;
    next.push(
      nlMergeBadge(
        { hash: 'off:' + id, bid: id, xp: 50, msg: '', badge: { emoji: '🏅', name: 'Abzeichen', desc: '' }, secret: false, adminOnly: false, custom: true },
        set
      )
    );
  });
  CODES.splice(0, CODES.length, ...next);
  nlSyncOwnedBadges();
  nlQueueRewardSync();
}

/** Eigene Abzeichen an umbenannte Einträge anpassen. Der Besitz hängt an der Kennung, nicht am Namen. */
function nlSyncOwnedBadges() {
  if (!Array.isArray(state.unlockedBadges) || !state.unlockedBadges.length) return;
  let changed = false;
  CODES.forEach((code) => {
    if (!code.badge || !code.bid) return;
    const base = nlBaseBadge(code.bid);
    const known = new Set([code.badge.name]);
    if (base && base.badge) {
      known.add(base.badge.name);
      if (base.badge.nameFemale) known.add(base.badge.nameFemale);
    }
    const untouched = base && base.badge && base.badge.name === code.badge.name;
    state.unlockedBadges.forEach((owned) => {
      if (!owned) return;
      const mine = owned.bid ? owned.bid === code.bid : known.has(owned.name);
      if (!mine) return;
      if (owned.bid !== code.bid) {
        owned.bid = code.bid;
        changed = true;
      }
      const keep = untouched && base.badge.nameFemale && owned.name === base.badge.nameFemale;
      if (!keep && owned.name !== code.badge.name) {
        owned.name = code.badge.name;
        changed = true;
      }
      if (!untouched && owned.emoji !== code.badge.emoji) {
        owned.emoji = code.badge.emoji;
        changed = true;
      }
    });
  });
  if (changed && state.name) saveState();
}

function nlBadgeOwned(code) {
  if (!code || !code.badge) return false;
  return (state.unlockedBadges || []).some(
    (owned) =>
      owned &&
      (owned.bid && code.bid
        ? owned.bid === code.bid
        : owned.name === code.badge.name || (code.badge.nameFemale && owned.name === code.badge.nameFemale))
  );
}

/** Abzeichen ohne Codeeingabe vergeben, etwa nach fünf Zusatzaufgaben oder am Ende des Endspurts. */
function nlGrantBadge(bid, options = {}) {
  const code = CODES.find((entry) => entry.bid === bid);
  if (!code || !code.badge || nlBadgeOwned(code)) return false;
  const ts = Date.now();
  state.unlockedBadges.push({ emoji: code.badge.emoji, name: code.badge.name, desc: code.badge.desc, bid: code.bid, ts });
  const gained = awardXp(code.xp, { kohle: code.kohle ?? undefined, kind: options.kind || 'badge',
    badgeId: options.kind ? undefined : bid, grantId: options.grantId || bid });
  if (typeof nlNoteReward === 'function') {
    const coal = code.kohle ?? (typeof kohleFromXp === 'function' ? kohleFromXp(code.xp) : Math.floor((code.xp || 0) / 10));
    nlNoteReward('badge', bid, code.xp, coal);
  }
  addLogbuchEntry({
    type: 'badge',
    icon: code.badge.emoji,
    typeLabel: 'Abzeichen',
    title: code.badge.name,
    reward: rewardLabel(gained.xp, gained.kohle),
    desc: code.badge.desc,
    ts
  });
  saveState();
  _modalQueue.push({
    type: 'badge',
    badge: { emoji: code.badge.emoji, name: code.badge.name, desc: code.badge.desc, xp: gained.xp, kohle: gained.kohle }
  });
  return true;
}

/** Zählt Einlösungen eines Abzeichens. Erreicht die Zahl das Ziel, gibt es das Folge-Abzeichen. */
function nlCountBadge(code) {
  if (!code || !code.countTo) return;
  const x = nlX();
  if (!x.counts) x.counts = {};
  x.counts[code.bid] = (x.counts[code.bid] || 0) + 1;
  if (x.counts[code.bid] >= code.countTo.n) nlGrantBadge(code.countTo.bid);
  saveState();
}

function nlAfterBadge(found, confirmedCount) {
  if (!found?.countTo || !found.badge) return;
  if (confirmedCount === undefined) return nlCountBadge(found);
  const x = nlX();
  const counts = (x.counts ||= {});
  const confirmed = (x.singleBadgeCounts ||= {});
  const bid = found.bid;
  // Keep the existing local count (including old and permanent codes) and
  // merge, rather than replay, the number of account-backed redemptions.
  const previous = confirmed[bid] || 0;
  const next = Math.max(previous, confirmedCount);
  counts[bid] = Math.max(0, (counts[bid] || 0) - previous) + next;
  confirmed[bid] = next;
  if (counts[bid] >= found.countTo.n) nlGrantBadge(found.countTo.bid);
}

/** Einmalcode für ein Abzeichen, das man schon hat: zählt weiter und gibt die Belohnung erneut. */
function nlRepeatBadge(code, fb, input, redemption) {
  state.usedCodes.push({ hash: redemption.hash, ts: redemption.ts });
  addLogbuchEntry({
    type: 'badge',
    icon: code.badge.emoji,
    typeLabel: 'Abzeichen (erneut)',
    title: code.badge.name,
    reward: rewardLabel(redemption.xp, redemption.kohle),
    desc: code.badge.desc,
    ts: redemption.ts
  });
  nlAfterBadge(code, redemption.count);
  const count = (nlX().counts || {})[code.bid] || 0;
  nlFeedback(fb, 'success', code.badge.emoji + ' ' + code.badge.name + ' zum ' + count + '. Mal: ' + rewardLabel(redemption.xp, redemption.kohle));
  if (input) input.value = '';
  if (redemption.xp || redemption.kohle) spawnXPFloat(redemption.xp, redemption.kohle);
  const newAchs = checkAchievements();
  const ranks = checkRankUp();
  saveState({ syncKiosk: false });
  render();
  scheduleModals(ranks, newAchs);
  if (!_modalBusy) processModalQueue();
}

const _nlSinglesRedeeming = new Set();
async function nlRedeemSingle(raw, id, fb, input) {
  const who = state.name;
  if (!who) return nlFeedback(fb, 'error', '❌ Melde dich an, um den Code einzulösen.');
  const request = who + '\0' + raw.toUpperCase();
  if (_nlSinglesRedeeming.has(request)) return;
  _nlSinglesRedeeming.add(request);
  let result;
  try {
    await Promise.all([...kioskPendingGrants]);
    if (state.name !== who || kioskSigningOut) return;
    const body = { code: raw, ...(id ? { badgeId: id } : {}) };
    if (nlAdmin() && typeof nlCloudAdminHeaders === 'function') {
      const response = await fetch('/api/me/badge-code', {
        method: 'POST', headers: await nlCloudAdminHeaders(), credentials: 'same-origin', body: JSON.stringify(body)
      });
      result = await response.json();
      if (!response.ok) throw Object.assign(new Error(result.code), { code: result.code });
    } else {
      result = await kioskApi('/api/me/badge-code', 'POST', body);
    }
  } catch (error) {
    if (state.name !== who || kioskSigningOut) return;
    const feedback = {
      BADGE_CODE: '❌ Ungültiger Code. Bitte überprüfe die Eingabe.',
      BADGE_UNKNOWN: '❌ Unbekannter Code. Bitte überprüfe die Eingabe.',
      BADGE_USED: '⚠️ Dieser Einmalcode wurde schon eingelöst.',
      BADGE_OWNED: '⚠️ Dieses Abzeichen hast du schon.',
      SESSION: '❌ Bitte melde dich erneut an und versuch es noch einmal.'
    };
    return nlFeedback(fb, 'error', feedback[error.code] || '❌ Der Code ließ sich gerade nicht einlösen. Versuch es gleich noch einmal.');
  } finally {
    _nlSinglesRedeeming.delete(request);
  }
  const { account, redemption } = result;
  if (state.name !== who || account.name !== who || kioskSigningOut) return;
  applyKioskAccount(account, { syncProgress: true });
  const field = input?.value.trim() === raw ? input : null;
  if (state.usedCodes.some(({ hash }) => hash === redemption.hash)) {
    if (field) field.value = '';
    return nlFeedback(fb, 'success', '✅ Dieser Einmalcode wurde bereits für dein Konto eingelöst.');
  }
  const idFromServer = redemption.badgeId;
  const code = CODES.find((item) => item.bid === idFromServer) || nlBaseBadge(idFromServer) ||
    (redemption.badge && { bid: idFromServer, badge: {
      ...redemption.badge, emoji: NLSecurity.safeEmoji(redemption.badge.emoji) || '🏅'
    } });
  if (!code?.badge) return;
  if (code.countTo && nlBadgeOwned(code)) return nlRepeatBadge(code, fb, field, redemption);
  processCode({ ...code, hash: redemption.hash }, field, fb, redemption);
}

/** Wird beim Einlösen vor den festen Codes gefragt. true heißt: erledigt. */
function nlRedeemHook(raw, upper, fb, input) {
  if (upper === 'ENDSPURT') {
    nlUnlockEndspurt(fb, input);
    return true;
  }
  if (/^BONUS-[A-Z2-9]{8}$/.test(upper)) {
    nlRedeemReward(upper, fb, input);
    return true;
  }
  const hashes = [NLSecurity.sha256(upper), NLSecurity.sha256(raw)];
  const ids = Object.keys(_nlBadgeSettings || {});
  for (let i = 0; i < ids.length; i++) {
    const single = _nlBadgeSettings[ids[i]] && _nlBadgeSettings[ids[i]].single;
    if (!single) continue;
    const hash = single[hashes[0]] ? hashes[0] : single[hashes[1]] ? hashes[1] : '';
    if (!hash) continue;
    const badge = CODES.find((item) => item.bid === ids[i]);
    // Older, locally unlocked badges may have no account receipt (e.g. zero
    // reward). Keep the existing guard without blocking a confirmed replay.
    if (!single[hash].used && !badge?.countTo && nlBadgeOwned(badge) &&
        !state.usedCodes.some((entry) => entry.hash === hash)) {
      nlFeedback(fb, 'error', '⚠️ Dieses Abzeichen hast du schon.');
      return true;
    }
    nlRedeemSingle(raw, ids[i], fb, input);
    return true;
  }
  // A reserved generated code can still be retried if an admin removed the
  // public row. Existing permanent and personal-code paths keep precedence.
  if (/^[A-Z0-9]{1,4}-[A-Z2-9]{10}$/.test(upper) && !nlPermaReserved(upper) &&
      !CODES.some((code) => code.hash === hashes[1])) {
    nlRedeemSingle(raw, undefined, fb, input);
    return true;
  }
  return false;
}

/* ---------- Abzeichen-Editor ---------- */

function nlEditorBadges() {
  const settings = _nlBadgeSettings || {};
  const list = NL_BASE_CODES.filter((code) => code.badge).map((base) => {
    const set = settings[base.bid] || {};
    const merged = nlMergeBadge(base, set);
    return { id: base.bid, code: merged, deleted: !!set.deleted && !base.completionOnly, custom: false, adminOnly: !!base.adminOnly };
  });
  Object.keys(settings).forEach((id) => {
    const set = settings[id];
    if (!/^c_[a-z0-9]{4,20}$/.test(id) || !set || !set.custom || !set.name) return;
    list.push({
      id,
      code: nlMergeBadge({ hash: 'off:' + id, bid: id, xp: 50, msg: '', badge: { emoji: '🏅', name: 'Abzeichen', desc: '' }, secret: false, adminOnly: false, custom: true }, set),
      deleted: false,
      custom: true,
      adminOnly: false
    });
  });
  return list.sort((a, b) => a.code.badge.name.localeCompare(b.code.badge.name, 'de'));
}

/** Die Klartext-Codes liegen getrennt unter badgeAdmin. Geladen werden sie erst, wenn ein Admin sie braucht. */
async function nlBindBadgeAdmin() {
  if (!nlAdminView()) return;
  if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) return;
  if (!nlAdminView()) return;
  const db = nlDb();
  if (db && !_nlBadgeAdminListener) {
    _nlBadgeAdminListener = (snap) => {
      if (!nlAdminView()) return;
      _nlBadgeAdmin = snap.val() || {};
      _nlBadgeAdminLoaded = true;
      nlRefreshBadgeEditor();
    };
    db.ref('badgeAdmin').on('value', _nlBadgeAdminListener, () => {
      _nlBadgeAdminLoaded = true;
      nlRefreshBadgeEditor();
    });
    nlMoveLegacyBadgeNodes();
  }
  if (_nlBadgeDefaultsRequest || typeof fetch !== 'function') return;
  const request = fetch('/api/admin/badge-defaults', {
    credentials: 'same-origin',
    cache: 'no-store',
    headers: typeof nlCloudAdminHeaders === 'function' ? await nlCloudAdminHeaders() : {
      'x-nl-request': '1',
      'x-nl-admin-proof': typeof NLSecurity.adminProof === 'function' ? NLSecurity.adminProof() : ''
    }
  })
    .then((response) => response.ok ? response.json() : null)
    .catch(() => null);
  _nlBadgeDefaultsRequest = request;
  request.then((data) => {
    if (_nlBadgeDefaultsRequest !== request || !nlAdminView()) return;
    _nlBadgeDefaults = data?.permacodes || {};
    _nlBadgeDefaultsLoaded = true;
    nlRefreshBadgeEditor();
  });
}

function nlRefreshBadgeEditor() {
  nlRenderAdminBadges();
  const modal = document.getElementById('badgeEditorModal');
  if (modal && !modal.classList.contains('hidden')) {
    nlRenderBadgeList();
    if (!nlFormDirty()) nlRenderBadgeForm();
    else nlRenderSingles();
  }
}

function nlBadgePermacode(code) {
  if (!nlAdminView() || !/^[a-f0-9]{64}$/.test(code.hash || '')) return '';
  const admin = _nlBadgeAdmin[code.bid] || {};
  const candidates = [admin.permacode, admin.defaultPermacode, _nlBadgeDefaults[code.bid]];
  return candidates.find((value) => typeof value === 'string' && NLSecurity.sha256(value) === code.hash) || '';
}

/** Beim Ende des Adminmodus: Klartext-Codes aus dem Speicher und von der Seite nehmen. */
function nlDropBadgeAdmin() {
  if (_nlBadgeAdminListener) {
    const db = nlDb();
    if (db) db.ref('badgeAdmin').off('value', _nlBadgeAdminListener);
  }
  _nlBadgeAdminListener = null;
  _nlBadgeAdminLoaded = false;
  _nlBadgeAdmin = {};
  _nlBadgeDefaults = {};
  _nlBadgeDefaultsRequest = null;
  _nlBadgeDefaultsLoaded = false;
  const list = document.getElementById('adminCodeList');
  if (list) list.innerHTML = '';
  const form = document.getElementById('beForm');
  if (form) form.innerHTML = '';
  const modal = document.getElementById('badgeEditorModal');
  if (modal && !modal.classList.contains('hidden')) closeModal('badgeEditorModal');
  _nlEditId = '';
}

/** Öffnet die Abzeichen-Einstellungen. Mit Kennung steht das Abzeichen gleich zum Bearbeiten bereit. */
function openBadgeEditor(id) {
  if (!nlAdminView()) return;
  nlBindBadgeAdmin();
  if (typeof id === 'string' && id) {
    _nlEditId = id;
    _nlEditNew = false;
    _nlShowSingles = false;
    const search = document.getElementById('beSearch');
    if (search) search.value = '';
  }
  nlRenderBadgeList();
  nlRenderBadgeForm();
  openModal('badgeEditorModal');
  document.querySelector('#beList .be-item.active')?.scrollIntoView({ block: 'nearest' });
}

/** Neues Abzeichen aus der Admin-Konsole heraus anlegen. */
function nlNewBadgeFromAdmin() {
  if (!nlAdminView()) return;
  openBadgeEditor();
  nlNewBadge();
}

/** Admin › Abzeichen & Codes: alle Abzeichen mit Werten und Klartext-Code. „Bearbeiten“ öffnet die Einstellungen als Fenster. */
function nlRenderAdminBadges() {
  const el = document.getElementById('adminCodeList');
  if (!el || !nlAdminView()) return;
  nlBindBadgeAdmin();
  const settings = _nlBadgeSettings || {};
  const query = (document.getElementById('adminCodeSearch')?.value || '').trim().toLowerCase();
  const items = nlEditorBadges().filter((item) => {
    if (!query) return true;
    const plain = nlBadgePermacode(item.code);
    return (item.code.badge.name + ' ' + (item.code.badge.desc || '') + ' ' + plain).toLowerCase().includes(query);
  });
  const count = document.getElementById('adminCodeCount');
  if (count) count.textContent = 'Gerade in der Liste: ' + items.length + '.';
  if (!items.length) {
    el.innerHTML = '<p class="hint">Kein Abzeichen passt zur Suche.</p>';
    return;
  }
  const row = (item) => {
    const set = settings[item.id] || {};
    const plain = nlBadgePermacode(item.code);
    let codeCell;
    if (item.code.completionOnly) codeCell = '<span class="ab-none">nur über Checkliste</span>';
    else if (set.permaOff) codeCell = '<span class="ab-none">abgeschaltet</span>';
    else if (plain) codeCell = `<button type="button" class="ab-code" onclick="nlCopy(this.textContent)" title="Klicken kopiert den Code">${nlEsc(plain)}</button>`;
    else if (/^[a-f0-9]{64}$/.test(item.code.hash) && (!_nlBadgeAdminLoaded && _nlBadgeAdminListener || !_nlBadgeDefaultsLoaded && _nlBadgeDefaultsRequest)) codeCell = '<span class="ab-none">lädt…</span>';
    else if (/^[a-f0-9]{64}$/.test(item.code.hash)) codeCell = '<span class="ab-none" title="Der Code gilt, aber der passende Klartext ist nicht hinterlegt. Über „Bearbeiten“ kannst du einen neuen setzen.">Klartext fehlt</span>';
    else codeCell = '<span class="ab-none">kein Code</span>';
    const single = Object.values(set.single || {});
    const open = single.filter((entry) => entry && !entry.used).length;
    const kohle = typeof item.code.kohle === 'number' ? item.code.kohle : kohleFromXp(item.code.xp);
    const kind = item.adminOnly ? 'Admin' : item.code.secret ? 'Geheim' : 'Normal';
    return (
      `<tr class="${item.deleted ? 'ab-deleted' : ''}">` +
      `<td><div class="ab-name"><span class="ab-emoji">${nlEsc(item.code.badge.emoji)}</span><span>${nlEsc(item.code.badge.name)}</span>` +
      (item.custom ? '<span class="be-tag">eigenes</span>' : '') +
      (item.deleted ? '<span class="be-tag off">gelöscht</span>' : '') +
      `</div></td>` +
      `<td class="ab-num">${nlNum(item.code.xp)}</td>` +
      `<td class="ab-num">${nlNum(kohle)}</td>` +
      `<td>${kind}</td>` +
      `<td>${codeCell}</td>` +
      `<td class="ab-num">${single.length ? open + ' von ' + single.length + ' offen' : '–'}</td>` +
      `<td class="ab-act"><button type="button" class="btn btn-ghost btn-sm" onclick="openBadgeEditor('${item.id}')">✏️ Bearbeiten</button></td>` +
      `</tr>`
    );
  };
  el.innerHTML =
    '<div class="ab-scroll"><table class="lb-table ab-table"><thead><tr><th>Abzeichen</th><th class="ab-num">XP</th><th class="ab-num">Kohle</th><th>Art</th><th>Code</th><th class="ab-num">Einmalcodes</th><th></th></tr></thead><tbody>' +
    items.map(row).join('') +
    '</tbody></table></div>';
}

/** Alte Knoten mit Klartext aus dem öffentlichen Bereich holen: Hash bleibt öffentlich, Klartext wandert zu badgeAdmin. */
async function nlMoveLegacyBadgeNodes() {
  const db = nlDb();
  if (!db || !nlAdmin()) return;
  try {
    const snap = await db.ref('badgeSettings').once('value');
    const raw = snap.val() || {};
    const updates = {};
    Object.keys(raw).forEach((key) => {
      if (key.indexOf('code:') !== 0) return;
      const old = raw[key] || {};
      const id = 'b_' + key.slice(5, 21);
      const moved = nlLegacySettings({ [key]: old })[id] || {};
      if (!raw[id]) updates['badgeSettings/' + id] = moved;
      if (old.permacode) updates['badgeAdmin/' + id + '/permacode'] = String(old.permacode);
      Object.keys(old.singleCodes || {}).forEach((code) => {
        updates['badgeAdmin/' + id + '/single/' + NLSecurity.sha256(code.toUpperCase())] = code.toUpperCase();
      });
      updates['badgeSettings/' + key] = null;
    });
    if (Object.keys(updates).length) await db.ref().update(updates);
  } catch (error) {
    console.warn('Abzeichen-Altbestand:', error);
  }
}

function nlRenderBadgeList() {
  const list = document.getElementById('beList');
  if (!list) return;
  const query = (document.getElementById('beSearch')?.value || '').trim().toLowerCase();
  const items = nlEditorBadges().filter((item) => !query || (item.code.badge.name + ' ' + item.code.badge.desc).toLowerCase().includes(query));
  const row = (item) =>
    `<button type="button" class="be-item${item.id === _nlEditId ? ' active' : ''}${item.deleted ? ' deleted' : ''}" onclick="nlEditBadge('${item.id}')">` +
    `<span class="be-emoji">${nlEsc(item.code.badge.emoji)}</span><span class="be-name">${nlEsc(item.code.badge.name)}</span>` +
    (item.code.secret ? `<span class="be-eye" title="Geheimes Abzeichen">${window.NL_EYE_OFF}</span>` : '') +
    (item.custom ? '<span class="be-tag">eigenes</span>' : '') +
    (item.adminOnly ? '<span class="be-tag">Admin</span>' : '') +
    (item.deleted ? '<span class="be-tag off">gelöscht</span>' : '') +
    `</button>`;
  const active = items.filter((item) => !item.deleted);
  const gone = items.filter((item) => item.deleted);
  list.innerHTML =
    (active.length ? active.map(row).join('') : '<p class="hint">Kein Abzeichen passt zur Suche.</p>') +
    (gone.length ? '<div class="be-sep">Gelöscht</div>' + gone.map(row).join('') : '');
}

function nlEditBadge(id) {
  if (!nlAdminView()) return;
  _nlEditId = id;
  _nlEditNew = false;
  _nlShowSingles = false;
  nlRenderBadgeList();
  nlRenderBadgeForm();
}

function nlNewBadge() {
  if (!nlAdminView()) return;
  _nlEditId = 'c_' + nlRandom(8, 'abcdefghijklmnopqrstuvwxyz0123456789');
  _nlEditNew = true;
  _nlShowSingles = false;
  nlRenderBadgeList();
  nlRenderBadgeForm();
  document.getElementById('beName')?.focus();
}

function nlCodeSlug(name) {
  return String(name || '')
    .toUpperCase()
    .replace(/Ä/g, 'AE')
    .replace(/Ö/g, 'OE')
    .replace(/Ü/g, 'UE')
    .replace(/ß/g, 'SS')
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 24);
}

/** Das Formular gilt als bearbeitet, sobald ein Feld vom zuletzt gezeichneten Stand abweicht. */
function nlFormDirty() {
  const form = document.getElementById('beForm');
  if (!form) return false;
  return [...form.querySelectorAll('[data-orig]')].some((field) => {
    const now = field.type === 'checkbox' ? String(field.checked) : field.value;
    return now !== field.getAttribute('data-orig');
  });
}

function nlRenderBadgeForm() {
  const form = document.getElementById('beForm');
  if (!form || !nlAdminView()) return;
  if (!_nlEditId) {
    form.innerHTML = '<p class="hint">Wähle links ein Abzeichen oder lege ein neues an.</p>';
    return;
  }
  const id = _nlEditId;
  const base = nlBaseBadge(id);
  const set = (_nlBadgeSettings || {})[id] || {};
  const code = _nlEditNew
    ? { xp: 50, secret: false, badge: { emoji: '🏅', name: '', desc: '' } }
    : nlMergeBadge(base || { hash: 'off:' + id, bid: id, xp: 50, msg: '', badge: { emoji: '🏅', name: 'Abzeichen', desc: '' }, secret: false, custom: true }, set);
  const perma = nlBadgePermacode(code);
  const autoKohle = kohleFromXp(code.xp);
  const hasKohle = typeof code.kohle === 'number';
  let permaHint = 'Mehrfach verwendbar. Groß- und Kleinschreibung zählt.';
  if (set.permaOff) permaHint = 'Der Permacode ist abgeschaltet. Einmalcodes bleiben gültig.';
  else if (!perma && /^[a-f0-9]{64}$/.test(code.hash || '')) permaHint = 'Der bestehende Code gilt weiter. Wenn der passende Klartext nicht geladen werden kann, lässt sich der Code hier trotzdem ersetzen oder abschalten.';
  else if (!perma && base && base.noCode) permaHint = 'Dieses Abzeichen vergibt das Spiel selbst. Ein Permacode ist möglich, aber nicht nötig.';
  else if (_nlEditNew || !perma) permaHint = 'Wenn du das Feld leer lässt, wird beim Speichern ein Permacode erzeugt. „Kein Permacode“ schaltet ihn ab.';
  const orig = (value) => ` data-orig="${nlEsc(value)}"`;
  const overridden = !!base && ['name', 'desc', 'emoji', 'xp', 'kohle', 'secret'].some((key) => set[key] !== undefined && set[key] !== null);
  const deleted = !!set.deleted && !code.completionOnly;
  form.innerHTML =
    `<div class="be-head"><h4>${_nlEditNew ? 'Neues Abzeichen' : nlEsc(code.badge.emoji + ' ' + code.badge.name)}</h4>` +
    (deleted ? '<span class="be-tag off">gelöscht</span>' : '') +
    `</div>` +
    `<div class="be-grid">` +
    `<label class="be-field be-small"><span>Emoji</span><input class="field-input" id="beEmoji" maxlength="8" value="${nlEsc(code.badge.emoji)}"${orig(code.badge.emoji)} /></label>` +
    `<label class="be-field"><span>Name</span><input class="field-input" id="beName" maxlength="80" value="${nlEsc(code.badge.name)}"${orig(code.badge.name)} /></label>` +
    `</div>` +
    `<label class="be-field"><span>Beschreibung</span><textarea class="field-input" id="beDesc" maxlength="240" rows="2"${orig(code.badge.desc || '')}>${nlEsc(code.badge.desc || '')}</textarea></label>` +
    `<div class="be-grid">` +
    `<label class="be-field"><span>XP</span><input class="field-input" id="beXp" type="number" min="0" max="${Math.max(5000, base?.xp || 0)}" value="${code.xp}"${orig(code.xp)} oninput="nlBadgeKohleHint()" /></label>` +
    `<label class="be-field"><span>Kohle</span><input class="field-input" id="beKohle" type="number" min="0" max="5000" placeholder="automatisch: ${autoKohle}" value="${hasKohle ? code.kohle : ''}"${orig(hasKohle ? code.kohle : '')} /></label>` +
    `</div>` +
    `<p class="hint" id="beKohleHint">Feld leer: Kohle rechnet sich aus den XP, 1 Kohle je 10 XP. Eine Zahl legt die Kohle fest, 0 heißt keine Kohle.</p>` +
    `<label class="be-check"><input type="checkbox" id="beSecret" ${code.secret ? 'checked' : ''}${orig(String(!!code.secret))} /> <span class="be-eye">${window.NL_EYE_OFF}</span> Geheimes Abzeichen. In der Galerie steht „???“, bis es freigeschaltet ist.</label>` +
    (code.completionOnly
      ? '<p class="hint">Dieses Abzeichen wird ausschließlich über die Endspurt-Checkliste vergeben.</p>'
      : `<label class="be-field"><span>Permacode</span><input class="field-input be-code" id="bePerma" maxlength="64" autocomplete="off" spellcheck="false" value="${nlEsc(perma)}"${orig(perma)} /></label>` +
        `<p class="hint">${nlEsc(permaHint)}</p>` +
        `<label class="be-check"><input type="checkbox" id="bePermaOff" ${set.permaOff ? 'checked' : ''}${orig(String(!!set.permaOff))} /> Kein Permacode. Einmalcodes bleiben möglich.</label>`) +
    `<div class="be-actions">` +
    `<button type="button" class="btn btn-gold btn-sm" onclick="nlSaveBadge()">Speichern</button>` +
    (overridden && !_nlEditNew ? `<button type="button" class="btn btn-ghost btn-sm" onclick="nlResetBadge()">Auf Auslieferungsstand</button>` : '') +
    (_nlEditNew
      ? `<button type="button" class="btn btn-ghost btn-sm" onclick="nlEditBadge('')">Verwerfen</button>`
      : deleted
        ? `<button type="button" class="btn btn-ghost btn-sm" onclick="nlRestoreBadge()">Wiederherstellen</button>`
        : code.completionOnly ? '' : `<button type="button" class="btn btn-danger btn-sm" onclick="nlDeleteBadge()">Abzeichen löschen</button>`) +
    `</div>` +
    (_nlEditNew || deleted || code.completionOnly ? '' : `<div class="be-singles" id="beSingles"></div>`);
  nlRenderSingles();
}

function nlBadgeKohleHint() {
  const xp = Math.max(0, Math.trunc(Number(document.getElementById('beXp')?.value) || 0));
  const field = document.getElementById('beKohle');
  if (field) field.placeholder = 'automatisch: ' + kohleFromXp(xp);
}

function nlRenderSingles() {
  const box = document.getElementById('beSingles');
  if (!box || !_nlEditId || !nlAdminView()) return;
  const id = _nlEditId;
  const single = ((_nlBadgeSettings || {})[id] || {}).single || {};
  const plain = ((_nlBadgeAdmin || {})[id] || {}).single || {};
  const rows = Object.keys(single)
    .filter((hash) => /^[a-f0-9]{64}$/.test(hash) && single[hash])
    .map((hash) => ({ hash, ...single[hash], code: plain[hash] || '' }))
    .sort((a, b) => (b.ts || 0) - (a.ts || 0));
  const open = rows.filter((row) => !row.used).length;
  box.innerHTML =
    `<h4>Einmalcodes</h4>` +
    `<p class="hint">Jeder Einmalcode gilt für genau eine Person. ${rows.length ? open + ' offen, ' + (rows.length - open) + ' eingelöst.' : 'Noch keiner erzeugt.'}</p>` +
    `<div class="be-actions">` +
    `<input class="field-input be-count" id="beSingleCount" type="number" min="1" max="20" value="1" aria-label="Anzahl" />` +
    `<button type="button" class="btn btn-gold btn-sm" onclick="nlMakeSingles()">Einmalcode erzeugen</button>` +
    `<button type="button" class="btn btn-ghost btn-sm" onclick="nlToggleSingles()" ${rows.length ? '' : 'disabled'}>${_nlShowSingles ? 'Einmalcodes ausblenden' : 'Alle Einmalcodes anzeigen (' + rows.length + ')'}</button>` +
    `</div>` +
    (_nlShowSingles && rows.length
      ? `<div class="single-code-list">` +
        rows
          .map(
            (row) =>
              `<div class="single-code ${row.used ? 'used' : 'open'}">` +
              `<code>${nlEsc(row.code || 'Klartext fehlt')}</code>` +
              `<span class="single-state">${row.used ? 'eingelöst' : 'offen'}</span>` +
              `<span class="single-meta">${row.used ? nlEsc((row.usedBy || '?') + ' · ' + nlWhen(row.usedAt)) : 'erzeugt ' + nlEsc(nlWhen(row.ts))}</span>` +
              `<button type="button" class="btn btn-ghost btn-sm" onclick="nlDeleteSingle('${row.hash}')" title="Code löschen">✕</button>` +
              `</div>`
          )
          .join('') +
        `</div>`
      : '');
}

function nlToggleSingles() {
  _nlShowSingles = !_nlShowSingles;
  nlRenderSingles();
}

function nlReservedHashes(exceptId) {
  const taken = new Set();
  CODES.forEach((code) => {
    if (code.bid !== exceptId) taken.add(code.hash);
  });
  NL_BASE_CODES.forEach((code) => {
    if (code.bid !== exceptId) taken.add(code.hash);
  });
  SPECIAL_BADGES.forEach((entry) => (entry.codes || []).forEach((hash) => taken.add(hash)));
  ABZ_CODE_HASHES.forEach((hash) => taken.add(hash));
  STALKER_CODE_HASHES.forEach((hash) => taken.add(hash));
  return taken;
}

function nlPermaReserved(code) {
  return /^(LVL|PRESTIGE|ENDSPURT)$/i.test(code) || /^(DLY-|WKL-|BONUS-)/i.test(code) || /^NL[A-F0-9]{8}$/i.test(code);
}

function nlExistingSingleHashes() {
  return new Set(Object.values(_nlBadgeSettings).flatMap((set) => Object.keys(set?.single || {})));
}

function nlFreshBadgeCode(prefix, taken) {
  const stem = nlPermaReserved(prefix + '-X') ? 'ABZ' : prefix;
  let code;
  do {
    code = stem + '-' + nlRandom(10);
  } while (taken.has(NLSecurity.sha256(code)));
  return code;
}

async function nlSaveBadge() {
  if (!nlAdminView() || !_nlEditId) return;
  const db = nlDb();
  if (!db) return showToast('Firebase ist nicht erreichbar.');
  const id = _nlEditId;
  const base = nlBaseBadge(id);
  const set = _nlBadgeSettings[id] || {};
  const isNew = _nlEditNew;
  const name = nlClip(document.getElementById('beName').value, 80);
  if (!name) return showToast('Das Abzeichen braucht einen Namen.');
  if (nlEditorBadges().some(({ id: otherId, code }) => otherId !== id && [code.badge.name, code.badge.nameFemale].includes(name))) {
    return showToast('Ein anderes Abzeichen hat bereits diesen Namen.');
  }
  const emoji = NLSecurity.safeEmoji(document.getElementById('beEmoji').value) || '🏅';
  const desc = nlClip(document.getElementById('beDesc').value, 240);
  const xp = Math.max(0, Math.min(Math.max(5000, base?.xp || 0), Math.trunc(Number(document.getElementById('beXp').value) || 0)));
  const kohleRaw = document.getElementById('beKohle').value.trim();
  const kohle = kohleRaw === '' ? null : Math.max(0, Math.min(5000, Math.trunc(Number(kohleRaw) || 0)));
  const secret = document.getElementById('beSecret').checked;
  const permaField = document.getElementById('bePerma');
  let perma = permaField?.value.trim().slice(0, 64) || '';
  const previous = permaField?.getAttribute('data-orig') || '';
  const permaOff = !!document.getElementById('bePermaOff')?.checked || (!perma && !!previous);
  const hasHash = /^[a-f0-9]{64}$/.test(set.permaHash || base?.hash || '');
  const wantsCodeUpdate = !base?.completionOnly && (isNew || perma !== previous || permaOff !== !!set.permaOff || (!permaOff && !hasHash));
  const pub = { name, desc, emoji, xp, kohle, secret };
  if (base && base.badge) {
    // Unveränderte Felder nicht festschreiben, damit der Auslieferungsstand weiter gilt.
    if (name === base.badge.name) pub.name = null;
    if (desc === (base.badge.desc || '')) pub.desc = null;
    if (emoji === base.badge.emoji) pub.emoji = null;
    if (xp === base.xp) pub.xp = null;
    if (secret === !!base.secret) pub.secret = null;
  } else {
    pub.custom = true;
  }
  const updates = {};
  if (wantsCodeUpdate) {
    const taken = nlReservedHashes(id);
    const singles = nlExistingSingleHashes();
    pub.permaOff = permaOff ? true : null;
    if (!permaOff && !perma && !hasHash) perma = nlFreshBadgeCode(nlCodeSlug(name) || 'ABZ', new Set([...taken, ...singles]));
    if (!permaOff && perma) {
      if (nlPermaReserved(perma)) return showToast('Dieser Code ist für eine andere Funktion vergeben.');
      const hash = NLSecurity.sha256(perma);
      const upperHash = NLSecurity.sha256(perma.toUpperCase());
      if (taken.has(hash) || singles.has(upperHash) || ABZ_CODE_HASHES.includes(upperHash) || STALKER_CODE_HASHES.includes(upperHash)) {
        return showToast('Diesen Code gibt es schon.');
      }
      pub.permaHash = base?.hash === hash ? null : hash;
      updates['badgeAdmin/' + id + '/permacode'] = perma;
    } else if (permaOff) {
      pub.permaHash = null;
      updates['badgeAdmin/' + id + '/permacode'] = null;
    }
  }
  Object.keys(pub).forEach((key) => {
    updates['badgeSettings/' + id + '/' + key] = pub[key];
  });
  try {
    await db.ref().update(updates);
    if (_nlEditId === id) _nlEditNew = false;
    showToast('Abzeichen gespeichert.');
    // Der Listener zeichnet neu, sobald die Datenbank den Stand meldet.
    setTimeout(() => {
      nlRenderBadgeList();
      nlRenderBadgeForm();
    }, 250);
  } catch (error) {
    showToast('Das Abzeichen wurde nicht gespeichert.');
  }
}

async function nlResetBadge() {
  if (!nlAdmin() || !_nlEditId || !nlBaseBadge(_nlEditId)) return;
  if (!confirm('Name, Beschreibung, Emoji, XP, Kohle und Geheim-Status auf den Auslieferungsstand setzen? Codes bleiben.')) return;
  const updates = {};
  ['name', 'desc', 'emoji', 'xp', 'kohle', 'secret'].forEach((key) => {
    updates['badgeSettings/' + _nlEditId + '/' + key] = null;
  });
  await nlDb().ref().update(updates).catch(() => showToast('Das hat nicht geklappt.'));
  setTimeout(nlRenderBadgeForm, 250);
}

async function nlDeleteBadge() {
  if (!nlAdminView() || !_nlEditId) return;
  const id = _nlEditId;
  const base = nlBaseBadge(id);
  if (base?.completionOnly) return;
  const label = document.getElementById('beName')?.value || 'Abzeichen';
  const text = base
    ? '„' + label + '“ aus der Galerie nehmen? Wer es schon hat, behält es. Du kannst es später wiederherstellen.'
    : '„' + label + '“ endgültig löschen, samt Codes? Wer es schon hat, behält den Eintrag im Logbuch.';
  if (!confirm(text)) return;
  try {
    if (base) await nlDb().ref('badgeSettings/' + id + '/deleted').set(true);
    else {
      await nlDb().ref().update({ ['badgeSettings/' + id]: null, ['badgeAdmin/' + id]: null });
      _nlEditId = '';
    }
    showToast('Abzeichen gelöscht.');
    setTimeout(() => {
      nlRenderBadgeList();
      nlRenderBadgeForm();
    }, 250);
  } catch (error) {
    showToast('Das Abzeichen wurde nicht gelöscht.');
  }
}

async function nlRestoreBadge() {
  if (!nlAdmin() || !_nlEditId) return;
  await nlDb().ref('badgeSettings/' + _nlEditId + '/deleted').remove().catch(() => showToast('Das hat nicht geklappt.'));
  setTimeout(() => {
    nlRenderBadgeList();
    nlRenderBadgeForm();
  }, 250);
}

async function nlMakeSingles() {
  if (!nlAdminView() || !_nlEditId || _nlEditNew) return;
  const id = _nlEditId;
  if (nlBaseBadge(id)?.completionOnly || _nlBadgeSettings[id]?.deleted) return;
  const count = Math.max(1, Math.min(20, Math.trunc(Number(document.getElementById('beSingleCount')?.value) || 1)));
  const label = (document.getElementById('beName')?.value || 'ABZ').trim();
  const prefix = nlCodeSlug(label).slice(0, 4) || 'ABZ';
  const taken = new Set([...nlReservedHashes(), ...nlExistingSingleHashes()]);
  const updates = {};
  for (let i = 0; i < count; i++) {
    const code = nlFreshBadgeCode(prefix, taken);
    const hash = NLSecurity.sha256(code);
    taken.add(hash);
    updates['badgeSettings/' + id + '/single/' + hash] = { ts: Date.now(), used: false };
    updates['badgeAdmin/' + id + '/single/' + hash] = code;
  }
  try {
    await nlDb().ref().update(updates);
    _nlShowSingles = true;
    showToast(count === 1 ? 'Einmalcode erzeugt.' : count + ' Einmalcodes erzeugt.');
    setTimeout(nlRenderSingles, 250);
  } catch (error) {
    showToast('Die Einmalcodes wurden nicht gespeichert.');
  }
}

async function nlDeleteSingle(hash) {
  if (!nlAdmin() || !_nlEditId || !/^[a-f0-9]{64}$/.test(hash)) return;
  const id = _nlEditId;
  await nlDb()
    .ref()
    .update({ ['badgeSettings/' + id + '/single/' + hash]: null, ['badgeAdmin/' + id + '/single/' + hash]: null })
    .catch(() => showToast('Der Code wurde nicht gelöscht.'));
  setTimeout(nlRenderSingles, 250);
}

/* ============================== Kiosk-Zusätze ============================== */

const NL_KIOSK_TITLES = {
  'title-spring': 'Blühende',
  'title-summer': 'Sonnige',
  'title-autumn': 'Herbstliche',
  'title-winter': 'Frostige'
};

/** Gekaufter Titel in der Form, in der die Oberfläche Achievement-Titel erwartet. */
function nlKioskTitle(id) {
  const word = NL_KIOSK_TITLES[id];
  if (!word) return null;
  return { id, emoji: '🏷️', name: 'Kiosk-Titel', title: { male: 'der ' + word, female: 'die ' + word, position: 'suffix' } };
}

function nlOwnedKioskTitles() {
  return Object.keys(NL_KIOSK_TITLES)
    .filter((id) => (typeof kioskOwns === 'function' && kioskOwns(id)) || (state.ownedCosmetics || []).includes(id))
    .map(nlKioskTitle);
}

function nlTitleText(id) {
  return getTitleText(nlKioskTitle(id)?.title);
}

/** Nach dem Speichern im Kiosk: hat sich der Titel-Slot geändert, wird der Titel aktiv oder abgelegt. */
function nlAfterAvatarSave(before, after) {
  if (before === after) return;
  if (after && NL_KIOSK_TITLES[after]) setActiveTitle(after);
  else if (state.activeTitle && NL_KIOSK_TITLES[state.activeTitle]) setActiveTitle('');
}

function nlAfterPurchase(item, paid, sharingAtPurchase) {
  nlTrackSpent(paid);
  if ((sharingAtPurchase ?? nlX().shareKiosk) === false) return;
  shareSocial('🛍️ Neu aus dem Kiosk: ' + item.name, 'kiosk');
}

async function nlSetShareKiosk(on) {
  const control = document.getElementById('shareKioskToggle');
  if (control?.disabled) return;
  if (control) control.disabled = true;
  try {
    await saveKioskSharePreference(on);
  } catch {
    showToast('Die Einstellung konnte nicht gespeichert werden. Bitte versuch es erneut.');
  } finally {
    if (control) {
      control.checked = nlX().shareKiosk !== false;
      control.disabled = false;
    }
  }
}

/** Adminzugriff gilt nur in der Adminansicht, nicht als permanente Freischaltung im Konto. */
function nlAdminUnlockKiosk() {
  if (typeof updateKioskTabLabel === 'function') updateKioskTabLabel();
  if (document.getElementById('tab-kiosk')?.classList.contains('active') && typeof renderKiosk === 'function') renderKiosk();
}

/* ============================== Social und News ============================== */

const NL_REACTIONS = ['♥️', '👍', '🎉', '🔥', '😂', '👏'];
let _nlSocial = {};
let _nlNews = {};
let _nlNewsEditKey = '';
let _nlNewsOriginalPin = 'none';
let _nlNewsBusy = false;
const NL_NEWS_PIN_KEY = '_pinned';
const NL_SOCIAL_KEY = /^[A-Za-z0-9_-]{1,160}$/;
const NL_DAILY_SHARES = ['streak', 'xp', 'prestige'];
const NL_SHARE_DATE = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' });
const _nlSharePending = new Set();
const _nlShareConfirmed = new Map();
const _nlDirectPostRetries = new Map();
let _nlShareClockBound = false;
let _nlShareClockOffset = 0;

function nlPostKey() {
  return Date.now().toString(36) + nlRandom(4, 'abcdefghijklmnopqrstuvwxyz0123456789');
}

function nlSocialUsesDirectFirebase() {
  return typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase();
}

function nlSocialUid() {
  if (typeof kioskAccount !== 'undefined' && kioskAccount && kioskName === state.name && state.name) {
    return 'nl_' + NLSecurity.sha256(state.name);
  }
  return (typeof firebase !== 'undefined' && typeof firebase.auth === 'function' && firebase.auth().currentUser?.uid) || '';
}

function nlSocialError(error) {
  if (error?.code === 'SESSION') return 'Bitte melde dich erneut mit deiner PIN an, um etwas zu teilen.';
  if (error?.code === 'TIMEOUT' || error?.name === 'TimeoutError') return 'Firebase antwortet gerade nicht. Bitte versuch es erneut.';
  if (error?.code === 'ACCOUNT_UNAVAILABLE') return 'Der Kontoserver ist gerade nicht erreichbar. Lade die Seite neu und versuch es erneut.';
  if (['NOT_FOUND', 'API_RESPONSE'].includes(error?.code)) return 'Diese Seite ist nicht mit dem Next-Level-Kontoserver verbunden.';
  return 'Das konnte nicht geteilt werden. Bitte versuch es erneut.';
}

async function nlAccountSocial(method, body) {
  if (typeof kioskOpening !== 'undefined' && kioskOpening) await kioskOpening;
  return kioskApi('/api/social', method, body);
}

function nlDisplayPublishedSocial(result) {
  if (result.post) renderSocialFeed({ ..._nlSocial, [result.key]: result.post });
}

async function shareSocial(text, kind) {
  const db = nlDb();
  const name = state.name;
  if (!name) return false;
  const direct = nlSocialUsesDirectFirebase();
  if (!direct && typeof kioskApi === 'function') {
    try {
      const result = await nlAccountSocial('POST', { text: String(text || '').slice(0, 160), kind: kind || 'share' });
      if (state.name !== name) return false;
      nlDisplayPublishedSocial(result);
      return result.posted === true;
    } catch (error) {
      if (state.name === name && kind !== 'kiosk') showToast(nlSocialError(error));
      return false;
    }
  }
  if (!db) return false;
  if (!direct && typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) {
    showToast(typeof nlFirebaseFailureMessage === 'function' ? nlFirebaseFailureMessage() : 'Das konnte nicht geteilt werden.');
    return false;
  }
  if (state.name !== name) return false;
  const uid = direct ? '' : nlSocialUid();
  const safeText = String(text || '').slice(0, 160);
  const postKind = kind || 'share';
  const retryKey = direct ? JSON.stringify([nlShareDay(), name, postKind, safeText]) : '';
  const previous = _nlDirectPostRetries.get(retryKey);
  const key = previous?.key || nlPostKey();
  const ts = previous?.ts || Date.now();
  try {
    const write = db.ref('social/' + key).set({ name, text: safeText, kind: postKind, ts, ...(uid ? { uid } : {}) });
    await (typeof nlNetworkDeadline === 'function' ? nlNetworkDeadline(write) : write);
    if (retryKey) _nlDirectPostRetries.delete(retryKey);
    return true;
  } catch (error) {
    // A disconnected Firebase SDK may still complete the queued write later.
    // Reuse the same entry if the player clicks again after a timeout.
    if (retryKey && error?.code === 'TIMEOUT') {
      if (_nlDirectPostRetries.size >= 24) _nlDirectPostRetries.delete(_nlDirectPostRetries.keys().next().value);
      _nlDirectPostRetries.set(retryKey, { key, ts });
    } else if (retryKey) _nlDirectPostRetries.delete(retryKey);
    showToast(nlSocialError(error));
    return false;
  }
}

function nlShareDay(ts = Date.now() + _nlShareClockOffset) {
  return Number.isFinite(new Date(ts).getTime()) ? NL_SHARE_DATE.format(ts) : '';
}

function nlDailyShareKey(uid, day, type) {
  return `d_${uid}_${day}_${type}`;
}

function nlSharedToday(uid, name, day) {
  const done = new Set();
  for (const [key, confirmedDay] of _nlShareConfirmed) {
    if (confirmedDay !== day) _nlShareConfirmed.delete(key);
  }
  for (const type of NL_DAILY_SHARES) {
    const key = nlDailyShareKey(uid, day, type);
    if (_nlSocial[key] || _nlShareConfirmed.has(key)) done.add(type);
  }
  // Ältere manuelle Beiträge hatten einen Zufallsschlüssel und noch keine Konto-ID.
  for (const post of Object.values(_nlSocial)) {
    if (post && !post.uid && post.name === name && NL_DAILY_SHARES.includes(post.kind) &&
      typeof post.ts === 'number' && nlShareDay(post.ts) === day) done.add(post.kind);
  }
  return done;
}

/** Ohne Kontoserver bleibt der bisherige Tagesmerker im lokalen Spielstand. */
async function nlShareLocal(type, text, name) {
  if (!name || !nlDb()) return;
  const pending = 'local-' + name + '-' + type;
  if (_nlSharePending.has(pending)) return;
  const day = nlDateKey();
  if (state.x?.shares?.[type] === day) return showToast('Das hast du heute schon geteilt. Morgen geht es wieder.');
  _nlSharePending.add(pending);
  nlRenderShareButtons();
  try {
    if (!(await shareSocial(text, type)) || state.name !== name) return;
    const x = nlX();
    if (!x.shares || typeof x.shares !== 'object' || Array.isArray(x.shares)) x.shares = {};
    x.shares[type] = day;
    saveState({ syncKiosk: false });
    showToast('Geteilt.');
  } finally {
    _nlSharePending.delete(pending);
    nlRenderShareButtons();
  }
}

/** Auf dem Kontoserver gilt der feste Schlüssel pro Tag und Kategorie auf allen Geräten. */
async function nlShareOnce(type, text) {
  const name = state.name;
  if (!NL_DAILY_SHARES.includes(type)) return;
  if (nlSocialUsesDirectFirebase()) return nlShareLocal(type, text, name);
  if (typeof kioskApi === 'function' && name) {
    const pending = 'account-' + name + '-' + type;
    if (_nlSharePending.has(pending)) return;
    _nlSharePending.add(pending);
    nlRenderShareButtons();
    try {
      const result = await nlAccountSocial('POST', { kind: type, text: String(text).slice(0, 160) });
      if (state.name !== name) return;
      if (result.day && result.key) _nlShareConfirmed.set(result.key, result.day);
      nlDisplayPublishedSocial(result);
      showToast(result.posted ? 'Geteilt.' : 'Das hast du heute schon geteilt. Morgen geht es wieder.');
    } catch (error) {
      if (state.name === name) showToast(nlSocialError(error));
    } finally {
      _nlSharePending.delete(pending);
      nlRenderShareButtons();
    }
    return;
  }
  if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) {
    return showToast(typeof nlFirebaseFailureMessage === 'function' ? nlFirebaseFailureMessage() : 'Der Feed ist gerade nicht erreichbar.');
  }
  if (state.name !== name) return;
  const uid = nlSocialUid();
  const db = nlDb();
  const ts = Date.now() + _nlShareClockOffset;
  const day = nlShareDay(ts);
  const key = nlDailyShareKey(uid, day, type);
  if (!name || !uid || !NL_SOCIAL_KEY.test(key)) return showToast('Melde dich an, um etwas zu teilen.');
  if (!db) return showToast('Der Feed ist gerade nicht erreichbar.');
  if (_nlSharePending.has(key)) return;
  const already = 'Das hast du heute schon geteilt. Morgen geht es wieder.';
  if (nlSharedToday(uid, name, day).has(type)) return showToast(already);

  _nlSharePending.add(key);
  nlRenderShareButtons();
  try {
    const post = { name, uid, text: String(text).slice(0, 160), kind: type, day, ts };
    const ref = db.ref('social/' + key);
    // Bei leerem Cache zuerst den aktuellen Stand laden; die Transaktion prüft erneut,
    // falls zwei Geräte denselben noch freien Platz gleichzeitig verwenden.
    const snapshot = await ref.once('value');
    let created = false;
    if (!snapshot.exists()) {
      try {
        const result = await ref.transaction((current) => current === null ? post : undefined, undefined, false);
        created = result.committed;
      } catch (error) {
        // Bei einer serverseitig abgelehnten Konkurrenzschreiboperation ist der Platz bereits belegt.
        if (!(await ref.once('value')).exists()) throw error;
      }
    }
    _nlShareConfirmed.set(key, day);
    if (state.name === name && nlSocialUid() === uid) showToast(created ? 'Geteilt.' : already);
  } catch (error) {
    if (state.name === name && nlSocialUid() === uid) showToast('Das konnte nicht geteilt werden.');
  } finally {
    _nlSharePending.delete(key);
    nlRenderShareButtons();
  }
}

function shareMyStreak() {
  return nlShareOnce('streak', '🔥 Streak: ' + (state.streakFactor || 0) + ' Tage.');
}
function shareMyXp() {
  return nlShareOnce('xp', '⚡ Gesamt-XP: ' + nlNum(state.totalXP ?? state.xp ?? 0));
}
function shareMyPrestige() {
  const rank = getCurrentRank();
  return nlShareOnce('prestige', '✦ Prestige ' + (state.prestige || 0) + ' · Rang: ' + rank.icon + ' ' + rank.name);
}

/** Die drei Teilen-Knöpfe zeigen gleich den Wert, der in den Feed geht. */
function nlRenderShareButtons() {
  const uid = nlSocialUid();
  const direct = nlSocialUsesDirectFirebase();
  const today = direct ? nlDateKey() : nlShareDay();
  const shares = direct ? null : nlSharedToday(uid, state.name, today);
  const rank = getCurrentRank();
  const days = state.streakFactor || 0;
  [
    ['shareStreakBtn', 'streak', '🔥', 'Streak', days + (days === 1 ? ' Tag' : ' Tage')],
    ['shareXpBtn', 'xp', '⚡', 'Gesamt-XP', nlNum(state.totalXP ?? state.xp ?? 0) + ' XP'],
    ['sharePrestigeBtn', 'prestige', rank.icon, 'Prestige & Rang', 'Prestige ' + (state.prestige || 0) + ' · ' + rank.name]
  ].forEach(([id, type, emoji, label, value]) => {
    const button = document.getElementById(id);
    if (!button) return;
    const done = direct ? state.x?.shares?.[type] === today : shares.has(type);
    const pending = direct ? _nlSharePending.has('local-' + state.name + '-' + type) :
      (uid && _nlSharePending.has(nlDailyShareKey(uid, today, type))) ||
        _nlSharePending.has('account-' + state.name + '-' + type);
    button.disabled = !!(done || pending || !state.name);
    button.classList.toggle('done', done);
    nlSetSocialMarkup(button,
      `<span class="share-chip-emoji" aria-hidden="true">${nlEsc(emoji)}</span>` +
      `<span class="share-chip-text"><b>${nlEsc(label)}${done ? ' ✓' : ''}</b><small>${nlEsc(done ? 'Heute geteilt' : pending ? 'Wird geteilt …' : value)}</small></span>`);
    button.title = done ? 'Heute schon geteilt. Morgen wieder.' : label + ' teilen. Geht einmal am Tag.';
  });
  const lead = document.getElementById('socialComposerLead');
  const prompt = state.name ? 'Deinen Fortschritt teilen' : 'Melde dich an, um etwas zu teilen.';
  if (lead && lead.textContent !== prompt) lead.textContent = prompt;
  const face = document.getElementById('socialMeFace');
  if (face) nlFillFace(face, state.name);
}

function shareModalProgress() {
  const icon = document.getElementById('achModalIcon')?.textContent || '⭐';
  const title = document.getElementById('achModalTitle')?.textContent || 'Fortschritt';
  return shareProgressMoment('achievementShareBtn', icon + ' ' + title, 'unlock');
}

function shareLevelUp() {
  const ranks = window._nlLastRanks || [];
  const rank = ranks[ranks.length - 1] || getCurrentRank();
  return shareProgressMoment('levelupShareBtn', '🎉 Neuer Rang: ' + rank.icon + ' ' + rank.name, 'rank');
}

function sharePrestigeUp() {
  const pc = getPrestigeConfig(state.prestige);
  return shareProgressMoment('prestigeShareBtn', '✨ Prestige-Aufstieg: ' + pc.label, 'prestige-up');
}

function resetProgressShare(id) {
  const button = document.getElementById(id);
  if (!button) return;
  button._shareAttempt = null;
  button.hidden = false;
  _setEl(id + 'Status', '');
}

async function shareProgressMoment(id, text, kind) {
  const button = document.getElementById(id);
  if (!button || button.hidden) return;
  const attempt = {};
  button._shareAttempt = attempt;
  const focused = document.activeElement === button;
  button.hidden = true;
  if (focused) button.parentElement.querySelector('.progress-continue-btn')?.focus();
  _setEl(id + 'Status', 'Wird geteilt …');
  let ok = false;
  try { ok = await shareSocial(text, kind); } catch { /* Retry stays available. */ }
  if (button._shareAttempt !== attempt) return;
  _setEl(id + 'Status', ok ? '✓ Im Social-Feed geteilt' : 'Nicht geteilt. Du kannst es erneut versuchen.');
  if (!ok) button.hidden = false;
}

/** Eine Reaktion je Person und Beitrag. Dasselbe Emoji noch einmal nimmt sie zurück. */
async function reactSocial(key, index) {
  const db = nlDb();
  const emoji = Number.isInteger(index) && NL_REACTIONS[index];
  const post = _nlSocial[key];
  if (!db || !state.name || !emoji || !NL_SOCIAL_KEY.test(key) || !post || post.deleted) return;
  const me = nlKey(state.name);
  const hadHeart = Object.hasOwn(post.hearts || {}, me);
  const mine = (post.reactions || {})[me] || (hadHeart ? '♥️' : '');
  const updates = {};
  updates['social/' + key + '/reactions/' + me] = mine === emoji ? null : emoji;
  if (hadHeart) updates['social/' + key + '/hearts/' + me] = null;
  try {
    await db.ref().update(updates);
    nlRememberFeedReaction(post, mine);
  } catch (error) {
    showToast('Die Reaktion wurde nicht gespeichert.');
  }
}

function nlRememberFeedReaction(post, previous) {
  if (!state.name || !post || previous || nlOwnSocialPost(post)) return;
  nlCountFeedReactions(Object.entries(_nlSocial || {}).map(([key, value]) => ({ key, value: value === post ? {
    ...post, reactions: { ...(post.reactions || {}), [nlKey(state.name)]: '✓' }
  } : value })));
}

function nlCountFeedReactions(posts) {
  if (!state.name || !Array.isArray(posts)) return;
  const me = nlKey(state.name);
  let count = 0;
  for (const row of posts) {
    const post = row.value;
    if (!post || post.deleted || nlOwnSocialPost(post)) continue;
    if ((post.reactions || {})[me] || (post.hearts || {})[me]) count += 1;
  }
  const x = state.x ||= {};
  if (count <= (x.feedReactions || 0)) return;
  x.feedReactions = count;
  saveState({ syncKiosk: false });
  if (typeof checkAchievements !== 'function') return;
  const fresh = checkAchievements({ ids: ['kettenreaktion'] });
  if (fresh.length && typeof scheduleModals === 'function') scheduleModals([], fresh);
}

function nlNewsAuthUid() {
  const user = typeof firebase !== 'undefined' && firebase.auth?.()?.currentUser;
  return !user?.isAnonymous && typeof user?.uid === 'string' &&
    /^[A-Za-z0-9_-]{1,128}$/.test(user.uid) ? user.uid : '';
}

function nlNewsViewerUid() {
  if (!state.name) {
    if (nlSocialUsesDirectFirebase()) return '';
    const uid = nlNewsAuthUid();
    return /^nl_[a-f0-9]{64}$/.test(uid) ? '' : uid;
  }
  // Ein Next-Level-Profil nutzt in beiden Modi denselben Reaktionsschlüssel.
  return typeof NLSecurity.sha256 === 'function' ? 'nl_' + NLSecurity.sha256(state.name) : '';
}

const _nlNewsReactionPending = new Set();
async function reactNews(key, index) {
  const emoji = Number.isInteger(index) && NL_REACTIONS[index];
  const exists = () => typeof key === 'string' && NL_FEED_KEY.test(key) &&
    Object.hasOwn(_nlNews, key) && nlIsNews(_nlNews[key], key);
  const db = nlDb();
  if (!db || !emoji || !exists()) return;
  const uid = nlNewsViewerUid();
  const direct = nlSocialUsesDirectFirebase();
  if (!uid) return showToast('Melde dich mit deiner Next-Level-PIN an, um auf diese News zu reagieren.');
  const name = state.name;
  const sameViewer = () => nlSocialUsesDirectFirebase() === direct &&
    state.name === name && nlNewsViewerUid() === uid;
  const path = `news/${key}/reactions/${uid}`;
  if (_nlNewsReactionPending.has(path)) return;
  _nlNewsReactionPending.add(path);
  try {
    if (!direct && name && typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) {
      if (sameViewer()) showToast('Bitte melde dich erneut mit deiner PIN an, um zu reagieren.');
      return;
    }
    if (!sameViewer() || !exists()) return;
    if (!direct && nlNewsAuthUid() !== uid) {
      return showToast('Bitte melde dich erneut mit deiner Next-Level-PIN an.');
    }
    const write = db.ref(path).transaction((current) =>
      sameViewer() && exists() ? (current === emoji ? null : emoji) : undefined, undefined, false);
    await (typeof nlNetworkDeadline === 'function' ? nlNetworkDeadline(write) : write);
  } catch (error) {
    if (sameViewer()) {
      const denied = /permission[-_]denied/i.test(error?.code || '');
      showToast(direct && denied ? 'Firebase erlaubt hier noch keine News-Reaktionen im Browsermodus.' :
        'Die Reaktion wurde nicht gespeichert. Bitte versuch es erneut.');
    }
  } finally {
    _nlNewsReactionPending.delete(path);
  }
}

function nlOwnSocialPost(post) {
  return post.uid ? post.uid === nlSocialUid() : !!state.name && post.name === state.name;
}

async function deleteSocialPost(key) {
  const post = _nlSocial[key];
  const db = nlDb();
  if (!db || !post || post.deleted || !NL_SOCIAL_KEY.test(key)) return;
  if (!nlOwnSocialPost(post) && !nlAdminView()) return;
  if (!confirm('Diesen Beitrag löschen?')) return;
  const ref = db.ref('social/' + key);
  try {
    if (post.uid && post.day && key === nlDailyShareKey(post.uid, post.day, post.kind)) {
      // Für heute verbraucht bleiben, ohne den gelöschten Inhalt oder Reaktionen zu behalten.
      await ref.update({ deleted: true, text: null, reactions: null, hearts: null });
    } else {
      await ref.remove();
    }
  } catch (error) {
    showToast('Der Beitrag wurde nicht gelöscht.');
  }
}

/* Der Feed: Gesichter, Ränge und Zeiten kommen dazu, damit man sieht, wer hier gerade etwas feiert. */

let _nlFeedFilter = 'all';
let _nlFeedKind = 'all';
let _nlFeedPage = 1;
let _nlFeedIdentity;
const NL_FEED_PAGE_SIZE = 12;
const _nlFeedKnown = { social: null, news: null };
const _nlFeedNodes = new WeakMap();
const _nlSocialMarkup = new WeakMap();
const _nlSocialFaces = new WeakMap();
let _nlFeedBound = false;
let _nlSocialLive = false;
let _nlSocialLoading = null;
let _nlSubscribeDirectSocial = null;
const NL_FEED_KEY = /^[A-Za-z0-9_-]{1,40}$/;
const NL_FEED_KINDS = new Set(['streak', 'xp', 'prestige', 'kiosk', 'unlock', 'rank', 'prestige-up']);
const NL_REACTION_LABELS = ['Herz', 'Daumen hoch', 'Jubel', 'Feuer', 'Lachen', 'Applaus'];

function nlSetSocialMarkup(el, html) {
  if (_nlSocialMarkup.get(el) === html) return;
  _nlSocialMarkup.set(el, html);
  el.innerHTML = html;
}

function nlRefreshAccountSocial() {
  nlRenderTimeline();
  if (nlSocialUsesDirectFirebase()) return _nlSubscribeDirectSocial?.();
  const name = state.name;
  if (!name || _nlSocialLive || _nlSocialLoading || typeof kioskApi !== 'function') return;
  _nlSocialLoading = nlAccountSocial('GET').then(({ items }) => {
    if (!nlSocialUsesDirectFirebase() && state.name === name && !_nlSocialLive) renderSocialFeed(items);
  }).catch(() => {}).finally(() => {
    _nlSocialLoading = null;
    if (nlSocialUsesDirectFirebase()) _nlSubscribeDirectSocial?.();
  });
  return _nlSocialLoading;
}

/** Die öffentlichen News bleiben unabhängig von der Anmeldung erreichbar. */
function nlBindSocialFeeds() {
  if (_nlFeedBound) {
    if (nlSocialUsesDirectFirebase()) _nlSubscribeDirectSocial?.();
    return;
  }
  const db = nlDb();
  if (!db) return;
  _nlFeedBound = true;
  db.ref('news').on('value', (snapshot) => renderNewsFeed(snapshot.val()));
  const social = db.ref('social');
  const auth = typeof firebase.auth === 'function' ? firebase.auth() : null;
  let listen = null;
  let authUid = auth?.currentUser?.uid;
  const clear = () => {
    const previous = listen;
    listen = null;
    if (previous) social.off('value', previous);
    _nlSocialLive = false;
    _nlFeedPage = 1;
    renderSocialFeed(null);
    _nlFeedKnown.social = null;
  };
  const subscribe = (direct) => {
    if (listen) return;
    const receive = (snapshot) => {
      if (listen !== receive) return;
      _nlSocialLive = true;
      renderSocialFeed(snapshot.val());
    };
    listen = receive;
    social.on('value', receive, () => {
      if (listen !== receive) return;
      listen = null;
      _nlSocialLive = false;
      if (direct) clear();
      else nlRefreshAccountSocial();
    });
  };
  _nlSubscribeDirectSocial = () => subscribe(true);
  if (nlSocialUsesDirectFirebase()) _nlSubscribeDirectSocial();
  auth?.onAuthStateChanged?.((user) => {
    const nextUid = user?.uid;
    if (nlSocialUsesDirectFirebase()) {
      if (authUid !== nextUid) clear();
      authUid = nextUid;
      _nlSubscribeDirectSocial();
    } else {
      authUid = nextUid;
      clear();
      if (user) subscribe(false);
    }
    nlRenderTimeline({ social: false });
  });
}

function renderSocialFeed(items) {
  _nlSocial = items || {};
  nlRenderTimeline({ news: false });
  _nlFeedKnown.social = new Set(Object.keys(_nlSocial));
  nlRenderShareButtons();
  if (!_nlShareClockBound && !nlSocialUsesDirectFirebase()) {
    const offset = nlDb()?.ref('.info/serverTimeOffset');
    if (offset) {
      _nlShareClockBound = true;
      offset.on('value', (snapshot) => {
        _nlShareClockOffset = Number(snapshot.val()) || 0;
        nlRenderShareButtons();
      });
    }
  }
}

/** Wer in der Bestenliste steht, bringt Avatar und Rang mit. Alle anderen bekommen ihren Anfangsbuchstaben. */
function nlPeople() {
  const map = new Map();
  const list = typeof _lbLiveData !== 'undefined' && Array.isArray(_lbLiveData) ? _lbLiveData : [];
  (typeof scoredAccounts === 'function' ? scoredAccounts(list) : list).forEach((entry) => map.set(entry.name, entry));
  return map;
}

let _nlRankIcons = null;
function nlRankOf(name, people) {
  if (name && name === state.name) {
    const rank = getCurrentRank();
    return { label: rank.icon + ' ' + rank.name, prestige: state.prestige || 0 };
  }
  const entry = people.get(name);
  if (!entry || !entry.rank) return null;
  if (!_nlRankIcons) {
    _nlRankIcons = {};
    RANKS_MALE.concat(RANKS_FEMALE, typeof RANKS_DIVERS !== 'undefined' ? RANKS_DIVERS : [])
      .forEach((rank) => (_nlRankIcons[rank.name] = rank.icon));
  }
  const icon = _nlRankIcons[entry.rank];
  return { label: (icon ? icon + ' ' : '') + entry.rank, prestige: Number(entry.prestige) || 0 };
}

function nlFaceHtml(name, people) {
  const rank = nlRankOf(name, people);
  const color = rank && rank.prestige > 0 ? getPrestigeConfig(rank.prestige).color : '';
  const ring = /^#[0-9a-f]{3,8}$/i.test(color || '') ? ` style="--pc:${color}"` : '';
  return `<div class="social-face" data-face="${nlEsc(name)}"${ring} aria-hidden="true"></div>`;
}

function nlFillFace(el, name, people) {
  if (!el) return;
  const entry = name && name === state.name ? state : (people || nlPeople()).get(name);
  const signature = JSON.stringify([name, entry?.avatar, entry?.profilePic]);
  if (_nlSocialFaces.get(el) === signature) return;
  _nlSocialFaces.set(el, signature);
  el.classList.remove('social-face-initial');
  if (entry && typeof showProfileFace === 'function' && ((entry.avatar && typeof entry.avatar === 'object') || entry.profilePic)) {
    showProfileFace(el, entry);
    // Ein Bild oder ein gewähltes Emoji bleibt stehen. Der Platzhalter 👤 weicht dem Anfangsbuchstaben.
    if (el.querySelector('svg, img') || (el.textContent.trim() && el.textContent.trim() !== '👤')) return;
  }
  delete el.dataset.frame;
  el.classList.add('social-face-initial');
  el.textContent = (String(name || '?').trim().charAt(0) || '?').toUpperCase();
}

/** Wer die Bestenliste sehen darf, kommt über den Namen zum Profil. */
function nlNameHtml(name, people) {
  const entry = people.get(name);
  const allowed = nlAdmin() || (state.lbConsent && !state.lbOptOut);
  if (!entry || !allowed || typeof openUserDetailAny !== 'function') return `<strong class="feed-name">${nlEsc(name)}</strong>`;
  return `<button type="button" class="feed-name feed-name-link" data-feed-action="profile" data-entry="${NLSecurity.packEntry(entry)}" onclick="openUserDetailAny(this)" title="Profil ansehen">${nlEsc(name)}</button>`;
}

function nlDayLabel(ts) {
  if (!ts) return 'Früher';
  const date = new Date(ts);
  const now = new Date();
  const key = nlDateKey(date);
  if (key === nlDateKey(now)) return 'Heute';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (key === nlDateKey(yesterday)) return 'Gestern';
  const format = { weekday: 'long', day: 'numeric', month: 'long' };
  if (date.getFullYear() !== now.getFullYear()) format.year = 'numeric';
  return date.toLocaleDateString('de-DE', format);
}

/** Heute als Abstand, an älteren Tagen als Uhrzeit. Der Tag steht dann in der Trennzeile. */
function nlAgo(ts) {
  if (!ts) return '';
  if (nlDateKey(new Date(ts)) !== nlDateKey()) {
    return new Date(ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  }
  const diff = Date.now() - ts;
  if (diff < 60000) return 'gerade eben';
  if (diff < 3600000) return 'vor ' + Math.floor(diff / 60000) + ' Min.';
  return 'vor ' + Math.floor(diff / 3600000) + ' Std.';
}

function nlAgoShort(ts) {
  if (!ts) return '';
  const label = nlDayLabel(ts);
  if (label === 'Heute') return nlAgo(ts);
  if (label === 'Gestern') return 'gestern';
  return new Date(ts).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
}

/** Wer wie reagiert hat. Alte Herzen aus der ersten Fassung zählen als ♥️. */
function nlReactions(post, me = state.name ? nlKey(state.name) : '', includeHearts = true) {
  const who = {};
  const seen = new Set();
  let mine = '';
  let total = 0;
  const add = (emoji, person) => {
    (who[emoji] = who[emoji] || []).push(person);
    seen.add(person);
    total += 1;
    if (person === me) mine = emoji;
  };
  if (post.reactions && typeof post.reactions === 'object') {
    Object.entries(post.reactions).forEach(([person, emoji]) => {
      if (NL_REACTIONS.includes(emoji)) add(emoji, person);
    });
  }
  if (includeHearts && post.hearts && typeof post.hearts === 'object') {
    Object.keys(post.hearts).forEach((person) => {
      if (!seen.has(nlKey(person))) add('♥️', nlKey(person));
    });
  }
  return { who, mine, total };
}

function nlSocialIcon(path) {
  return `<svg class="social-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
}

const NL_FEED_DELETE_ICON = nlSocialIcon('M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5');
const NL_FEED_EDIT_ICON = nlSocialIcon('m13 7 4 4M5 19l4-1L20 7l-4-4L5 14l-1 5z');
const NL_FEED_REACT_ICON = nlSocialIcon('M20.5 13a8.6 8.6 0 1 1-9.5-9.5M18 3v6m-3-3h6M8 13.5a4.5 4.5 0 0 0 7 0M8.5 9.5h.01m5.99 0h.01');

function nlFeedTime(ts, short = false) {
  const date = new Date(Number(ts));
  if (!ts || !Number.isFinite(date.getTime())) return '';
  return `<time class="feed-time" datetime="${date.toISOString()}" title="${nlEsc(nlWhen(date))}" data-feed-time="${short ? 'short' : 'day'}"></time>`;
}

function nlRefreshFeedTimes(el) {
  el?.querySelectorAll?.('[data-feed-time]').forEach((time) => {
    const ts = Date.parse(time.dateTime);
    const label = time.dataset.feedTime === 'short' ? nlAgoShort(ts) : nlAgo(ts);
    if (time.textContent !== label) time.textContent = label;
  });
}

function nlReactionHtml(key, post, { news = false, uid = '' } = {}) {
  const info = news ? nlReactions(post, uid, false) : nlReactions(post);
  const action = news ? 'reactNews' : 'reactSocial';
  const pickerId = news ? `news-reactions-${key}` : `reactions-${key}`;
  const canReact = !news || !!uid;
  const names = (list) => list.slice(0, 8).join(', ') + (list.length > 8 ? ' und ' + (list.length - 8) + ' weitere' : '');
  const pills = NL_REACTIONS.map((emoji, index) => {
    const list = info.who[emoji];
    if (!list) return '';
    const mine = info.mine === emoji;
    const label = `${NL_REACTION_LABELS[index]}: ${list.length}`;
    if (!canReact) return `<span class="react-count" role="img" aria-label="${label}">${emoji} ${list.length}</span>`;
    return `<button type="button" class="react-btn${mine ? ' mine' : ''}" data-feed-action="react-${index}" onclick="${action}('${key}',${index})" aria-pressed="${mine}" aria-label="${label}" title="${news ? label : nlEsc(names(list))}"><span aria-hidden="true">${emoji}</span>${list.length}</button>`;
  }).join('');
  const picker = canReact ?
    `<span class="react-add"><button type="button" class="react-btn react-more" data-feed-action="picker" onclick="nlTogglePicker(this)" aria-expanded="false" aria-controls="${pickerId}">${NL_FEED_REACT_ICON} Reagieren</button>` +
    `<span class="react-picker" id="${pickerId}" role="group" aria-label="Emoji auswählen" hidden>` +
    NL_REACTIONS.map(
      (emoji, index) =>
        `<button type="button" class="react-pick${info.mine === emoji ? ' mine' : ''}" data-feed-action="pick-${index}" onclick="nlChooseReaction(this); ${action}('${key}',${index})" aria-label="${NL_REACTION_LABELS[index]}" aria-pressed="${info.mine === emoji}" title="${NL_REACTION_LABELS[index]}">${emoji}</button>`
    ).join('') +
    `</span></span>` : '';
  return picker || pills ? `<div class="feed-react">${picker}${pills}</div>` : '';
}

function nlPostHtml(key, post, people) {
  const own = nlOwnSocialPost(post);
  const kind = NL_FEED_KINDS.has(post.kind) ? post.kind : 'share';
  const rank = nlRankOf(post.name, people);
  const tools =
    own || nlAdminView() ? `<div class="feed-tools"><button type="button" class="social-tool social-delete" data-feed-action="delete" onclick="deleteSocialPost('${key}')" title="Beitrag löschen" aria-label="Beitrag löschen">${NL_FEED_DELETE_ICON}</button></div>` : '';
  return (
    `<article class="feed-post${own ? ' is-mine' : ''}" data-kind="${kind}">` +
    nlFaceHtml(post.name, people) +
    `<div class="feed-body"><div class="feed-head"><div class="feed-meta">${nlNameHtml(post.name, people)}` +
    (own ? '<span class="feed-chip-me">Du</span>' : '') +
    `${nlFeedTime(post.ts, true)}</div>${tools}</div>` +
    (rank ? `<p class="feed-author-rank">${nlEsc(rank.label)}</p>` : '') +
    `<p class="feed-copy">${nlEsc(post.text)}</p>${nlReactionHtml(key, post)}</div></article>`
  );
}

function renderNewsFeed(items) {
  _nlNews = items || {};
  nlRenderGlobalNews();
  nlRenderTimeline({ social: false });
  _nlFeedKnown.news = new Set(Object.keys(_nlNews));
}

function nlIsNews(value, key) {
  return key !== NL_NEWS_PIN_KEY && typeof value?.text === 'string' && !!value.text.trim();
}

function nlPinnedNews(items) {
  const key = items?.[NL_NEWS_PIN_KEY]?.key;
  return typeof key === 'string' && NL_FEED_KEY.test(key) && Object.hasOwn(items, key) &&
    nlIsNews(items[key], key) ? key : '';
}

function nlNewsPinScope(items) {
  if (!nlPinnedNews(items)) return 'none';
  return items[NL_NEWS_PIN_KEY].global === true ? 'global' : 'feed';
}

function nlRenderGlobalNews() {
  const banner = document.getElementById('globalNews');
  const text = document.getElementById('globalNewsText');
  if (!banner || !text) return;
  const key = nlNewsPinScope(_nlNews) === 'global' ? nlPinnedNews(_nlNews) : '';
  const message = key ? _nlNews[key].text : '';
  banner.hidden = !message;
  if (text.textContent !== message) text.textContent = message;
}

function nlOpenGlobalNews() {
  switchTab('social', document.getElementById('navSocialBtn'));
  const news = document.getElementById('socialNews');
  news?.focus({ preventScroll: true });
  news?.scrollIntoView({ block: 'nearest' });
}

function nlNewsHtml(key, value, pinned, uid) {
  const tools = nlAdminView()
    ? `<div class="feed-tools"><button type="button" class="social-tool" data-feed-action="edit" onclick="openNewsEditor('${key}')" title="News bearbeiten" aria-label="News bearbeiten">${NL_FEED_EDIT_ICON}</button>` +
      `<button type="button" class="social-tool social-delete" data-feed-action="delete" onclick="deleteNews('${key}')" title="News löschen" aria-label="News löschen">${NL_FEED_DELETE_ICON}</button></div>`
    : '';
  return (
    `<article class="feed-post feed-news${pinned ? ' feed-news-pinned' : ''}">` +
    (pinned ? `<div class="feed-pin">📌 ${nlNewsPinScope(_nlNews) === 'global' ? 'Überall angepinnt' : 'Angepinnt'}</div>` : '') +
    `<div class="feed-head"><div class="feed-meta"><strong class="feed-name">ABZ-Team</strong>${nlFeedTime(value.ts, true)}` +
    (value.edited ? '<span class="feed-time">bearbeitet</span>' : '') +
    `</div>${tools}</div><p class="news-text">${nlEsc(value.text)}</p>${nlReactionHtml(key, value, { news: true, uid })}</article>`
  );
}

function nlFeedRows(items, validKey, include) {
  return Object.entries(items)
    .filter(([key, value]) => validKey.test(key) && value && typeof value === 'object' && include(value, key))
    .map(([key, value]) => {
      const ts = Number(value.ts);
      return { key, value, ts: Number.isFinite(ts) ? ts : 0 };
    })
    .sort((a, b) => b.ts - a.ts || (a.key < b.key ? 1 : -1));
}

function nlTimelineRows(rows, known, renderRow, empty) {
  return rows.length ? rows.map((row) => ({
    id: 'post:' + row.key, html: renderRow(row), fresh: !!known && !known.has(row.key)
  })) : [{ id: 'empty', html: `<p class="feed-empty">${nlEsc(empty)}</p>` }];
}

/** Unveränderte Zeilen behalten Fokus, Avatar und Picker, auch bei Live-Updates. */
function nlPatchTimeline(feed, rows) {
  if (!feed.ownerDocument) {
    nlSetSocialMarkup(feed, rows.map((row) => row.html).join(''));
    return;
  }
  const previous = _nlFeedNodes.get(feed) || new Map();
  const next = new Map();
  const template = feed.ownerDocument.createElement('template');
  let restore = null;
  for (const { id, html, fresh } of rows) {
    const old = previous.get(id);
    if (old?.html === html) {
      next.set(id, old);
      continue;
    }
    template.innerHTML = html;
    const node = template.content.firstElementChild;
    if (old) {
      const active = feed.ownerDocument.activeElement;
      const action = old.node.contains(active) && active.getAttribute('data-feed-action');
      if (old.node.querySelector('.react-add.open')) nlSetPickerOpen(node.querySelector('.react-add'), true);
      if (action) {
        restore = Array.from(node.querySelectorAll('[data-feed-action]')).find((button) => button.dataset.feedAction === action)
          || node.querySelector('.react-more');
      }
      old.node.replaceWith(node);
    } else if (fresh) {
      node.classList.add('fresh');
    }
    next.set(id, { node, html });
  }
  for (const [id, { node }] of previous) {
    if (!next.has(id)) node.remove();
  }
  let cursor = feed.firstElementChild;
  for (const { node } of next.values()) {
    if (node !== cursor) feed.insertBefore(node, cursor);
    else cursor = cursor.nextElementSibling;
  }
  _nlFeedNodes.set(feed, next);
  nlRefreshFeedTimes(feed);
  restore?.focus({ preventScroll: true });
}

function nlRenderFeedPager(feed, pages) {
  let pager = document.getElementById('socialFeedPager');
  if (!pager) {
    // Auch mit einer älteren gebündelten Ansicht erreichbar.
    if (pages <= 1 || !feed.ownerDocument) return;
    pager = feed.ownerDocument.createElement('nav');
    pager.id = 'socialFeedPager';
    pager.className = 'social-pager';
    pager.setAttribute('aria-label', 'Community-Seiten');
    feed.before(pager);
  }
  const active = document.activeElement;
  pager.hidden = pages <= 1;
  if (pager.hidden) {
    if (pager.contains(active)) document.querySelector('#tab-social .social-filter.active')?.focus({ preventScroll: true });
    return;
  }
  nlSetSocialMarkup(pager,
    `<button type="button" class="social-page-btn" data-page-step="-1" onclick="nlMoveFeedPage(-1)" aria-label="Vorherige Seite" aria-controls="socialFeed"><span aria-hidden="true">←</span><span class="social-page-label">Zurück</span></button>` +
    `<span class="social-page-status" role="status" aria-atomic="true"></span>` +
    `<button type="button" class="social-page-btn" data-page-step="1" onclick="nlMoveFeedPage(1)" aria-label="Nächste Seite" aria-controls="socialFeed"><span class="social-page-label">Weiter</span><span aria-hidden="true">→</span></button>`);
  const previous = pager.querySelector('[data-page-step="-1"]');
  const next = pager.querySelector('[data-page-step="1"]');
  const status = pager.querySelector('.social-page-status');
  const label = `Seite ${_nlFeedPage} von ${pages}`;
  if (status.textContent !== label) status.textContent = label;
  previous.disabled = _nlFeedPage === 1;
  next.disabled = _nlFeedPage === pages;
  if (active === previous && previous.disabled) next.focus({ preventScroll: true });
  if (active === next && next.disabled) previous.focus({ preventScroll: true });
}

/** Unabhängige Spalten: eine News-Aktualisierung schließt keinen offenen Reaktionspicker. */
function nlRenderTimeline({ social = true, news = true } = {}) {
  const socialFeed = document.getElementById('socialFeed');
  const newsFeed = document.getElementById('newsFeed');
  if (!socialFeed && !newsFeed) return;
  const gear = document.getElementById('newsGear');
  if (gear) gear.hidden = !nlAdminView();
  const people = nlPeople();
  const posts = nlFeedRows(_nlSocial, NL_SOCIAL_KEY, (value) => value.name && value.text && !value.deleted);
  const notices = nlFeedRows(_nlNews, NL_FEED_KEY, nlIsNews);
  if (news && newsFeed) {
    const pinnedKey = nlPinnedNews(_nlNews);
    const pinned = notices.find((row) => row.key === pinnedKey);
    const shown = pinned ? [pinned, ...notices.filter((row) => row !== pinned).slice(0, 59)] : notices.slice(0, 60);
    const uid = nlNewsViewerUid();
    nlPatchTimeline(newsFeed, nlTimelineRows(shown, _nlFeedKnown.news,
      (row) => nlNewsHtml(row.key, row.value, row === pinned, uid), 'Noch keine News.'));
  }
  if (social && socialFeed) {
    const identity = JSON.stringify([state.name, nlSocialUid(), nlSocialUsesDirectFirebase()]);
    if (identity !== _nlFeedIdentity) {
      _nlFeedPage = 1;
      _nlFeedIdentity = identity;
    }
    const mine = _nlFeedFilter === 'mine';
    const kind = ['streak', 'xp', 'prestige'].includes(_nlFeedKind) ? _nlFeedKind : '';
    const matching = posts.filter((row) =>
      (!mine || nlOwnSocialPost(row.value)) && (!kind || row.value.kind === kind));
    const pages = Math.max(1, Math.ceil(matching.length / NL_FEED_PAGE_SIZE));
    _nlFeedPage = Math.max(1, Math.min(_nlFeedPage, pages));
    const start = (_nlFeedPage - 1) * NL_FEED_PAGE_SIZE;
    nlPatchTimeline(socialFeed, nlTimelineRows(matching.slice(start, start + NL_FEED_PAGE_SIZE), _nlFeedKnown.social,
      (row) => nlPostHtml(row.key, row.value, people),
      mine && kind ? 'Du hast in dieser Kategorie noch nichts geteilt.'
        : mine ? 'Du hast noch nichts geteilt. Teile oben deinen ersten Fortschritt.'
          : kind ? 'Keine Beiträge in dieser Kategorie.'
            : 'Hier erscheinen geteilte Fortschritte und Momente aus dem ABZ.'));
    socialFeed.querySelectorAll('[data-face]').forEach((el) => nlFillFace(el, el.getAttribute('data-face'), people));
    document.querySelectorAll('.social-filter').forEach((button) => {
      const on = button.getAttribute('data-feed') === _nlFeedFilter;
      button.classList.toggle('active', on);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const kindSelect = document.getElementById('socialKindFilter');
    if (kindSelect && kindSelect.value !== _nlFeedKind) kindSelect.value = _nlFeedKind;
    nlRenderFeedPager(socialFeed, pages);
    nlCountFeedReactions(posts);
  }
  nlRenderRail(posts, notices, people);
}

/** Was heute los war, der meistgefeierte Beitrag der Woche, wer zuletzt geteilt hat. */
function nlRenderRail(posts, news, people) {
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const t0 = midnight.getTime();
  const today = posts.filter((row) => row.ts >= t0);
  const pulse = document.getElementById('socialPulse');
  if (pulse) {
    const reactions = today.reduce((sum, row) => sum + nlReactions(row.value).total, 0);
    const active = new Set(today.map((row) => row.value.name)).size;
    const newsToday = news.filter((row) => row.ts >= t0).length;
    const stat = (count, one, many) => `<div class="pulse-stat"><b>${nlNum(count)}</b><span>${count === 1 ? one : many}</span></div>`;
    nlSetSocialMarkup(pulse,
      today.length || newsToday
        ? stat(today.length, 'Beitrag', 'Beiträge') +
          stat(reactions, 'Reaktion', 'Reaktionen') +
          stat(active, 'Person dabei', 'Leute dabei') +
          (newsToday ? stat(newsToday, 'News', 'News') : '')
        : '<p class="hint">Heute wurde noch nichts geteilt.</p>');
  }

  const panel = document.getElementById('socialTopPanel');
  const top = document.getElementById('socialTop');
  if (panel && top) {
    const week = Date.now() - 7 * 86400000;
    let best = null;
    posts
      .filter((row) => row.ts >= week)
      .forEach((row) => {
        const info = nlReactions(row.value);
        if (info.total > 0 && (!best || info.total > best.info.total)) best = { row, info };
      });
    panel.hidden = !best;
    if (best) {
      const used = NL_REACTIONS.filter((emoji) => best.info.who[emoji]).join(' ');
      nlSetSocialMarkup(top,
        `<div class="rail-person">${nlFaceHtml(best.row.value.name, people)}<div class="rail-person-text"><strong>${nlEsc(best.row.value.name)}</strong>` +
        `<span>${nlEsc(best.row.value.text)}</span></div></div>` +
        `<div class="rail-top-count">${nlEsc(used)} · ${best.info.total} ${best.info.total === 1 ? 'Reaktion' : 'Reaktionen'} diese Woche</div>`);
    } else {
      nlSetSocialMarkup(top, '');
    }
  }

  const list = document.getElementById('socialPeople');
  if (list) {
    const seen = new Set();
    const recent = posts
      .slice()
      .sort((a, b) => b.ts - a.ts)
      .filter((row) => !seen.has(row.value.name) && seen.add(row.value.name))
      .slice(0, 6);
    nlSetSocialMarkup(list, recent.length
      ? recent
          .map((row) => {
            const rank = nlRankOf(row.value.name, people);
            return (
              `<div class="rail-person">${nlFaceHtml(row.value.name, people)}<div class="rail-person-text">` +
              `<strong>${nlEsc(row.value.name)}</strong><span>${nlEsc(rank ? rank.label : 'hat geteilt')}</span></div>` +
              `<span class="rail-person-time">${nlFeedTime(row.ts, true)}</span></div>`
            );
          })
          .join('')
      : '<p class="hint">Wer etwas teilt, taucht hier auf.</p>');
    nlRefreshFeedTimes(list);
  }
  document.querySelectorAll('.social-rail [data-face]').forEach((el) => nlFillFace(el, el.getAttribute('data-face'), people));
}

function nlSetFeedFilter(filter) {
  const next = filter === 'mine' ? 'mine' : 'all';
  if (_nlFeedFilter === next) return;
  _nlFeedFilter = next;
  _nlFeedPage = 1;
  nlRenderTimeline({ news: false });
}

function nlSetFeedKind(kind) {
  const next = ['streak', 'xp', 'prestige'].includes(kind) ? kind : 'all';
  if (_nlFeedKind === next) return;
  _nlFeedKind = next;
  _nlFeedPage = 1;
  nlRenderTimeline({ news: false });
}

function nlMoveFeedPage(step) {
  if (step !== -1 && step !== 1) return;
  _nlFeedPage += step;
  nlRenderTimeline({ news: false });
}

function nlSetPickerOpen(wrap, open) {
  if (!wrap) return;
  wrap.classList.toggle('open', open);
  wrap.querySelector('.react-more').setAttribute('aria-expanded', String(open));
  wrap.querySelector('.react-picker').hidden = !open;
}

const NL_FEED_PICKER = ':is(#socialFeed, #newsFeed) .react-add';
function nlClosePickers(except) {
  document.querySelectorAll(NL_FEED_PICKER + '.open').forEach((wrap) => {
    if (wrap !== except) nlSetPickerOpen(wrap, false);
  });
}

function nlTogglePicker(button) {
  const wrap = button.closest('.react-add');
  if (!wrap) return;
  nlClosePickers(wrap);
  nlSetPickerOpen(wrap, !wrap.classList.contains('open'));
}

function nlChooseReaction(button) {
  const wrap = button.closest('.react-add');
  if (!wrap) return;
  nlSetPickerOpen(wrap, false);
  wrap.querySelector('.react-more').focus({ preventScroll: true });
}

function nlCloseOutsidePicker(event) {
  nlClosePickers(event.target.closest?.(NL_FEED_PICKER));
}
document.addEventListener('click', nlCloseOutsidePicker);
document.addEventListener('focusin', nlCloseOutsidePicker);
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const wrap = event.target.closest?.(NL_FEED_PICKER + '.open');
  if (!wrap) return;
  event.preventDefault();
  nlSetPickerOpen(wrap, false);
  wrap.querySelector('.react-more').focus({ preventScroll: true });
});
// „vor 5 Min.“ soll stimmen, auch wenn niemand etwas Neues teilt.
setInterval(() => {
  if (!document.getElementById('tab-social')?.classList.contains('active')) return;
  nlRenderShareButtons();
  nlRenderTimeline();
}, 60000);

function openNewsEditor(key) {
  if (!nlAdminView() || _nlNewsBusy) return;
  _nlNewsEditKey = key && NL_FEED_KEY.test(key) && Object.hasOwn(_nlNews, key) && nlIsNews(_nlNews[key], key) ? key : '';
  _nlNewsOriginalPin = nlPinnedNews(_nlNews) === _nlNewsEditKey ? nlNewsPinScope(_nlNews) : 'none';
  const field = document.getElementById('newsText');
  const title = document.getElementById('newsEditorTitle');
  if (field) field.value = _nlNewsEditKey ? _nlNews[_nlNewsEditKey].text || '' : '';
  if (title) title.textContent = _nlNewsEditKey ? 'News bearbeiten' : 'Neue News';
  document.getElementById('newsPinScope').value = _nlNewsOriginalPin;
  document.getElementById('newsSaveBtn').textContent = _nlNewsEditKey ? 'Speichern' : 'Veröffentlichen';
  const remove = document.getElementById('newsDeleteBtn');
  if (remove) remove.hidden = !_nlNewsEditKey;
  openModal('newsEditorModal');
  setTimeout(() => field && field.focus(), 60);
}

async function saveNews() {
  if (!nlAdminView() || _nlNewsBusy) return;
  const text = (document.getElementById('newsText')?.value || '').trim().slice(0, 500);
  if (!text) return showToast('Die News braucht einen Text.');
  const news = nlDb()?.ref('news');
  if (!news) return showToast('Der Feed ist gerade nicht erreichbar.');
  const existing = _nlNewsEditKey;
  if (existing && (!Object.hasOwn(_nlNews, existing) || !nlIsNews(_nlNews[existing], existing))) {
    return showToast('Diese News ist nicht mehr verfügbar.');
  }
  const key = existing || nlPostKey();
  const selection = document.getElementById('newsPinScope').value;
  const pinScope = ['feed', 'global'].includes(selection) ? selection : 'none';
  const originalPin = _nlNewsOriginalPin;
  const pin = pinScope === 'none' ? null : { key, ...(pinScope === 'global' ? { global: true } : {}) };
  const ts = Date.now();
  // Nur Text und Änderungszeit schreiben: vorhandene und gleichzeitig eingehende Reaktionen bleiben erhalten.
  const changes = existing ? { [`${key}/text`]: text, [`${key}/edited`]: ts } : { [key]: { text, ts } };
  // Genau ein Verweis. Speichern und Anpinnen laufen in demselben Datenbank-Update.
  if (pin && originalPin === 'none') changes[NL_NEWS_PIN_KEY] = pin;
  const button = document.getElementById('newsSaveBtn');
  _nlNewsBusy = true;
  button.disabled = true;
  try {
    await news.update(changes);
    if (originalPin !== 'none' && pinScope !== originalPin) {
      try {
        const result = await nlChangeNewsPin(news, key, pin, originalPin);
        if (result?.committed === false) {
          closeModal('newsEditorModal');
          return showToast('Text gespeichert. Der Pin wurde inzwischen geändert.');
        }
      } catch {
        return showToast('Text gespeichert, aber die Änderung am Pin wurde nicht gespeichert.');
      }
    }
    closeModal('newsEditorModal');
    showToast(changes[NL_NEWS_PIN_KEY] || (pin && pinScope !== originalPin)
      ? pinScope === 'global' ? 'News auf allen Seiten angepinnt.' : 'News im Feed angepinnt.'
      : existing ? 'News geändert.' : 'News veröffentlicht.');
  } catch (error) {
    showToast('Die News wurde nicht gespeichert.');
  } finally {
    _nlNewsBusy = false;
    button.disabled = false;
  }
}

function nlChangeNewsPin(news, key, replacement = null, expectedScope) {
  // Einen inzwischen neu gesetzten oder umgestellten Pin nicht überschreiben.
  return news.child(NL_NEWS_PIN_KEY).transaction((current) => {
    if (current?.key !== key || (expectedScope && expectedScope !== (current.global === true ? 'global' : 'feed'))) return;
    return replacement;
  }, undefined, false);
}

async function deleteNews(key) {
  if (!nlAdminView() || _nlNewsBusy) return;
  const target = key || _nlNewsEditKey;
  if (!target || target === NL_NEWS_PIN_KEY || !NL_FEED_KEY.test(target)) return;
  if (!confirm('Diese News löschen?')) return;
  const news = nlDb()?.ref('news');
  if (!news) return showToast('Der Feed ist gerade nicht erreichbar.');
  const wasPinned = nlPinnedNews(_nlNews) === target;
  _nlNewsBusy = true;
  try {
    await news.child(target).remove();
    closeModal('newsEditorModal');
    showToast('News gelöscht.');
    if (wasPinned) await nlChangeNewsPin(news, target).catch(() => {});
  } catch (error) {
    showToast('Die News wurde nicht gelöscht.');
  } finally {
    _nlNewsBusy = false;
  }
}

/** Alter Name aus der ersten Fassung, falls noch etwas darauf zeigt. */
function postNews() {
  return saveNews();
}

/* ============================== Boost ============================== */

let _nlBoost = { xp: 1, kohle: 1, label: '' };

function nlFactor(value) {
  const n = Number(String(value).replace(',', '.'));
  if (!isFinite(n) || n <= 0) return 1;
  return Math.max(0.1, Math.min(10, Math.round(n * 100) / 100));
}
function nlBoost() {
  const personal = typeof nlPersonalRewardBoost === 'function' ? nlPersonalRewardBoost() : null;
  return {
    xp: personal?.xp > 10 ? Math.max(_nlBoost.xp, personal.xp / 10) : _nlBoost.xp,
    kohle: personal?.kohle > 10 ? Math.max(_nlBoost.kohle, personal.kohle / 10) : _nlBoost.kohle
  };
}
function nlFactorText(n) {
  return '×' + String(n).replace('.', ',');
}

function nlRenderBoost() {
  const banner = document.getElementById('boostBanner');
  const active = _nlBoost.xp !== 1 || _nlBoost.kohle !== 1;
  if (banner) {
    banner.hidden = !active;
    if (active) {
      const parts = [];
      if (_nlBoost.xp !== 1) parts.push('XP ' + nlFactorText(_nlBoost.xp));
      if (_nlBoost.kohle !== 1) parts.push('Kohle ' + nlFactorText(_nlBoost.kohle));
      const label = _nlBoost.label ? ` · ${nlEsc(_nlBoost.label)}` : '';
      banner.innerHTML = `<span class="boost-icon" aria-hidden="true">🚀</span><div><strong>Boost aktiv${label}</strong><span>${nlEsc(parts.join(' · '))} auf Spielbelohnungen. Bonuscodes und ABZ-Boxen bleiben unverändert.</span></div>`;
    }
  }
  const state1 = document.getElementById('boostState');
  if (state1) {
    state1.textContent = active
      ? 'Aktiv: XP ' + nlFactorText(_nlBoost.xp) + ', Kohle ' + nlFactorText(_nlBoost.kohle) + (_nlBoost.label ? ' („' + _nlBoost.label + '“)' : '')
      : 'Kein Boost aktiv. Beide Faktoren stehen auf 1.';
  }
}

function nlRenderBoostAdmin() {
  const xp = document.getElementById('boostXp');
  const kohle = document.getElementById('boostKohle');
  const label = document.getElementById('boostLabel');
  if (xp && document.activeElement !== xp) xp.value = _nlBoost.xp;
  if (kohle && document.activeElement !== kohle) kohle.value = _nlBoost.kohle;
  if (label && document.activeElement !== label) label.value = _nlBoost.label || '';
  nlRenderBoost();
}

async function saveBoost(reset) {
  if (!nlAdminView()) return;
  if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) {
    return showToast('Die Firebase-Anmeldung ist gerade nicht verfügbar.');
  }
  const db = nlDb();
  if (!db) return showToast('Firebase ist nicht erreichbar.');
  const next = reset
    ? { xp: 1, kohle: 1, label: '' }
    : {
        xp: nlFactor(document.getElementById('boostXp').value),
        kohle: nlFactor(document.getElementById('boostKohle').value),
        label: nlClip(document.getElementById('boostLabel').value, 60)
      };
  const announce = !reset && document.getElementById('boostNews')?.checked;
  try {
    const ts = Date.now();
    const changes = { 'config/boost': { ...next, ts } };
    const active = next.xp !== 1 || next.kohle !== 1;
    if (announce && active) {
      const parts = [];
      if (next.xp !== 1) parts.push('XP ' + nlFactorText(next.xp));
      if (next.kohle !== 1) parts.push('Kohle ' + nlFactorText(next.kohle));
      changes['news/' + nlPostKey()] = { text: '🚀 ' + (next.label || 'Boost') + ': ' + parts.join(' und ') + ' auf Spielbelohnungen, solange der Boost läuft.', ts };
    }
    await db.ref().update(changes);
    showToast(active ? 'Boost gespeichert.' : 'Boost beendet.');
  } catch (error) {
    showToast('Der Boost wurde nicht gespeichert.');
  }
}

/* ============================== Bonus-Codes ============================== */

const NL_REWARD_SETS = [
  { id: 'S', xp: 25, kohle: 5 },
  { id: 'M', xp: 50, kohle: 10 },
  { id: 'L', xp: 100, kohle: 25 },
  { id: 'XL', xp: 250, kohle: 50 },
  { id: 'XXL', xp: 500, kohle: 100 }
];
const NL_REWARDS_API = '/api/admin/bonus-codes';
const NL_REWARD_HISTORY_LIMIT = 100;
const NL_REWARD_PAGE_SIZE = 10;
const nlRewardHistoryPages = new WeakMap();
let _nlRewardCreating = false;
let _nlRewardRedeeming = false;
let _nlRewardLoad = 0;
let _nlRewardAdminRevision = 0;

function nlRewardsDirect() {
  return typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase();
}

function nlRewardAdminView() {
  return nlAdmin() && (typeof state === 'undefined' || !state.adminPreview);
}

function nlRenderRewardSets() {
  const box = document.getElementById('rewardSets');
  if (!box) return;
  const message = document.getElementById('rewardMessageField');
  if (message) message.hidden = nlRewardsDirect();
  box.innerHTML = NL_REWARD_SETS.map(
    (set) =>
      `<button type="button" class="reward-set" onclick="nlMakeReward('${set.id}')" ${_nlRewardCreating ? 'disabled' : ''}><strong>${set.id}</strong><span>${set.xp} XP · ${set.kohle} Kohle</span></button>`
  ).join('');
}

function nlHostedRewardError(error) {
  return ({
    BONUS_AMOUNT: 'Trage ganze Zahlen von 0 bis 5.000 ein. Der Code braucht XP oder Kohle.',
    ADMIN: 'Bitte gib den Admin-Code erneut ein.'
  })[error.code] || 'Der Code wurde nicht gespeichert.';
}

async function nlMakeReward(setId) {
  const preset = NL_REWARD_SETS.find(({ id }) => id === setId);
  if (!preset || !nlRewardAdminView() || _nlRewardCreating) return;
  const direct = nlRewardsDirect();
  const msg = document.getElementById('rewardMsg')?.value || '';
  const out = document.getElementById('rewardResult');
  const revision = _nlRewardAdminRevision;
  _nlRewardCreating = true;
  nlRenderRewardSets();
  if (out) {
    out.hidden = false;
    out.textContent = 'Wird gespeichert …';
  }
  try {
    const { code, xp, kohle, remembered } = direct
      ? await nlCreatePresetReward(nlDb(), preset)
      : await kioskAdminApi(NL_REWARDS_API, 'POST', { set: preset.id, msg });
    if (!nlRewardAdminView() || revision !== _nlRewardAdminRevision) return;
    if (typeof code !== 'string' || !code) throw new Error('REWARD_RESPONSE');
    if (out) {
      out.innerHTML = `Neuer Code: <code>${nlEsc(code)}</code> · ${nlNum(xp)} XP · ${nlNum(kohle)} Kohle <button type="button" class="btn btn-ghost btn-sm">Kopieren</button>`;
      out.querySelector('button').onclick = () => { if (nlRewardAdminView()) nlCopy(code); };
      if (remembered === false) out.append(' Bitte kopieren: Der Browser konnte den Code nicht merken.');
    }
    await nlLoadRewards(true);
  } catch (error) {
    if (!nlRewardAdminView() || revision !== _nlRewardAdminRevision) return;
    const feedback = direct ? 'Der Code konnte nicht in Firebase gespeichert werden.' : nlHostedRewardError(error);
    if (out) out.textContent = feedback;
    else showToast(feedback);
  } finally {
    _nlRewardCreating = false;
    document.getElementById('rewardSets')?.querySelectorAll('button').forEach((button) => { button.disabled = false; });
  }
}

function nlCopy(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(
      () => showToast('Kopiert.'),
      () => showToast(text)
    );
  } else showToast(text);
}

function nlRewardButton(label, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn btn-ghost btn-sm';
  button.textContent = label;
  button.onclick = action;
  return button;
}

function nlPaginateRewardHistory(list, rows, renderRows) {
  const pages = Math.max(1, Math.ceil(rows.length / NL_REWARD_PAGE_SIZE));
  const draw = (requested, direction = 0) => {
    const page = Math.max(0, Math.min(requested, pages - 1));
    nlRewardHistoryPages.set(list, page);
    const start = page * NL_REWARD_PAGE_SIZE;
    const content = renderRows(rows.slice(start, start + NL_REWARD_PAGE_SIZE));
    if (pages === 1) return list.replaceChildren(content);
    const pager = document.createElement('nav');
    pager.className = 'reward-pages';
    pager.setAttribute('aria-label', 'Seiten der Code-Historie');
    const go = (step) => {
      if (nlRewardAdminView() && list.contains(pager)) draw(page + step, step);
    };
    const prev = nlRewardButton('Zurück', () => go(-1));
    prev.disabled = page === 0;
    const next = nlRewardButton('Weiter', () => go(1));
    next.disabled = page === pages - 1;
    const status = document.createElement('span');
    status.setAttribute('role', 'status');
    status.textContent = `Seite ${page + 1} von ${pages} · ${start + 1}–${Math.min(start + NL_REWARD_PAGE_SIZE, rows.length)} von ${rows.length}`;
    pager.append(prev, status, next);
    list.replaceChildren(pager, content);
    if (direction) (direction < 0 ? (prev.disabled ? next : prev) : (next.disabled ? prev : next)).focus();
  };
  draw(nlRewardHistoryPages.get(list) || 0);
}

function nlRewardHistoryItem(code, placeholder, status, active, detail) {
  const item = document.createElement('li');
  const line = document.createElement('div');
  line.className = 'au-reward-line';
  const title = document.createElement(code ? 'code' : 'strong');
  title.textContent = code || placeholder;
  const progress = document.createElement('span');
  progress.className = 'au-reward-status' + (active ? ' is-active' : '');
  progress.textContent = status;
  line.append(title, progress);
  const meta = document.createElement('p');
  meta.textContent = detail;
  const actions = document.createElement('div');
  actions.className = 'reward-actions';
  item.append(line, meta, actions);
  return { item, actions };
}

function nlClearRewardAdmin() {
  _nlRewardLoad++;
  _nlRewardAdminRevision++;
  const list = document.getElementById('rewardHistory');
  if (list) {
    nlRewardHistoryPages.delete(list);
    list.replaceChildren();
  }
  const count = document.getElementById('rewardCount');
  if (count) count.textContent = '';
  const msg = document.getElementById('rewardMsg');
  if (msg) msg.value = '';
  const out = document.getElementById('rewardResult');
  if (out) {
    out.hidden = true;
    out.replaceChildren();
  }
}

async function nlLoadRewards(resetPage = false) {
  const list = document.getElementById('rewardHistory');
  if (!list || !nlRewardAdminView()) return;
  if (resetPage) nlRewardHistoryPages.delete(list);
  const load = ++_nlRewardLoad;
  const count = document.getElementById('rewardCount');
  if (count) count.textContent = 'Wird geladen …';
  if (nlRewardsDirect()) {
    if (typeof nlLoadCustomRewardHistory === 'function') return nlLoadCustomRewardHistory();
    if (count) count.textContent = 'Die Firebase-Historie ist nicht verfügbar.';
    return;
  }
  let rows;
  try {
    const data = await kioskAdminApi(NL_REWARDS_API, 'GET');
    const result = Array.isArray(data) ? data : data?.rows;
    if (!Array.isArray(result)) throw new Error('REWARD_RESPONSE');
    rows = result.slice(0, NL_REWARD_HISTORY_LIMIT).filter((row) => row && typeof row === 'object');
  } catch (error) {
    if (load === _nlRewardLoad && nlRewardAdminView() && count) count.textContent = 'Die Historie ließ sich nicht laden.';
    return;
  }
  if (load !== _nlRewardLoad || !nlRewardAdminView()) return;
  const open = rows.filter((row) => !row.used && !row.pending).length;
  const pending = rows.filter((row) => !row.used && row.pending).length;
  if (count) count.textContent = rows.length
    ? `${rows.length} Codes · ${open} offen · ${rows.length - open - pending} eingelöst${pending ? ` · ${pending} in Bearbeitung` : ''}`
    : 'Noch keine Bonus-Codes.';
  if (!rows.length) {
    nlRewardHistoryPages.delete(list);
    return list.replaceChildren();
  }
  nlPaginateRewardHistory(list, rows, (pageRows) => {
    const entries = document.createElement('ul');
    entries.className = 'au-reward-list';
    entries.append(...pageRows.map((row) => {
      const active = !row.used && !row.pending;
      const status = row.used ? `Eingelöst: ${row.usedBy || '?'} · ${nlWhen(row.usedAt)}` : row.pending ? 'In Bearbeitung' : 'Offen';
      const detail = [row.set, `${nlNum(row.xp)} XP · ${nlNum(row.kohle)} Kohle`, nlWhen(row.ts), row.msg].filter(Boolean).join(' · ');
      const { item, actions } = nlRewardHistoryItem(row.code, 'Code nicht verfügbar', status, active, detail);
      if (row.code) actions.append(nlRewardButton('Kopieren', () => { if (nlRewardAdminView()) nlCopy(row.code); }));
      if (active && /^[a-f0-9]{64}$/.test(row.hash)) actions.append(nlRewardButton('Löschen', () => nlDeleteReward(row.hash)));
      return item;
    }));
    return entries;
  });
}

async function nlDeleteReward(hash) {
  if (!nlRewardAdminView() || nlRewardsDirect() || !/^[a-f0-9]{64}$/.test(hash)) return;
  if (!confirm('Diesen offenen Code löschen? Er lässt sich danach nicht mehr einlösen.')) return;
  try {
    await kioskAdminApi(`${NL_REWARDS_API}/${hash}`, 'DELETE');
  } catch (error) {
    showToast(error.code === 'BONUS_PENDING' || error.code === 'BONUS_USED'
      ? 'Dieser Code wird gerade eingelöst oder wurde schon eingelöst.'
      : 'Der Code wurde nicht gelöscht.');
  }
  await nlLoadRewards();
}

async function nlRedeemReward(code, fb, input) {
  if (_nlRewardRedeeming) return;
  const who = state.name;
  let result;
  _nlRewardRedeeming = true;
  try {
    await Promise.all([...kioskPendingGrants]);
    if (state.name !== who || kioskSigningOut) return;
    result = await kioskApi('/api/me/bonus-code', 'POST', { code });
  } catch (error) {
    const feedback = {
      BONUS_CODE: '❌ Ungültiger Code. Bitte überprüfe die Eingabe.',
      BONUS_UNKNOWN: '❌ Unbekannter Code. Bitte überprüfe die Eingabe.',
      BONUS_USED: '⚠️ Dieser Code ist bereits vergeben.',
      SESSION: '❌ Bitte melde dich erneut an und versuch es noch einmal.'
    };
    return nlFeedback(fb, 'error', feedback[error.code] || '❌ Der Code ließ sich gerade nicht einlösen. Versuch es gleich noch einmal.');
  } finally {
    _nlRewardRedeeming = false;
  }
  const { account, xp, kohle, msg } = result;
  if (state.name !== who || account.name !== who || kioskSigningOut) return;
  applyKioskAccount(account, { syncProgress: true });
  const reward = [xp && `+${xp} XP`, kohle && `+${kohle} Kohle`].filter(Boolean).join(' · ');
  if (input?.value.trim().toUpperCase() === code) input.value = '';
  nlFeedback(fb, 'success', '🎁 Bonus eingelöst: ' + reward);
  const recorded = (nlX().redeemedBonuses ||= {});
  const hash = NLSecurity.sha256(code);
  if (Object.hasOwn(recorded, hash)) return;
  recorded[hash] = true;
  spawnXPFloat(xp, kohle);
  addLogbuchEntry({ type: 'misc', icon: '🎁', typeLabel: 'Bonus-Code', title: 'Bonus eingelöst', xp, reward, desc: msg, ts: Date.now() });
  const newAchs = checkAchievements();
  const ranks = checkRankUp();
  saveState();
  render();
  _modalQueue.push({
    type: 'badge',
    badge: { emoji: '🎁', name: 'Bonus für dich', desc: (msg ? msg + ' ' : '') + '(' + reward + ')', xp: 0, kohle: 0 }
  });
  scheduleModals(ranks, newAchs);
  if (!_modalBusy) processModalQueue();
}

/* ============================== Endspurt ============================== */

/** Alte, bereits gespeicherte Platzhalter bleiben nur in der Adminliste sichtbar. */
const NL_ENDSPURT_PLACEHOLDER_DESC = 'Hier steht ein Punkt aus der Abschiedsmail. Über den Stift ändern.';
const NL_ENDSPURT_DEFAULT = {
  e1: { title: 'Platzhalter 1', desc: NL_ENDSPURT_PLACEHOLDER_DESC, xp: 50, order: 1 },
  e2: { title: 'Platzhalter 2', desc: NL_ENDSPURT_PLACEHOLDER_DESC, xp: 50, order: 2 },
  e3: { title: 'Platzhalter 3', desc: NL_ENDSPURT_PLACEHOLDER_DESC, xp: 50, order: 3 }
};
const NL_ENDSPURT_FINALE_DEFAULT = {
  feedback: { title: 'Feedback zur Abschlussrunde', desc: 'Du hast die Abschlussrunde verpasst? Wenn du möchtest, gib dein Feedback schriftlich ab. Besonders hilfreich ist dein Freitext: Was lief gut, und was könnte besser werden?', optional: true, xp: 0, order: 1 },
  fussball: { title: 'Beim ZAK-Fußball mitkicken', desc: 'Wenn du Lust hast, tritt der ZAK-WhatsApp-Fußballgruppe aus der Abschiedsmail bei. Freundinnen und Freunde sind willkommen. Wenn genug Leute zusammenkommen, geht’s zum Kicken in die Halle.', optional: true, xp: 0, order: 2 },
  eigentum: { title: 'Persönliche Sachen mitnehmen', desc: 'Nimm deine Deko und alles Eigene aus Sideboards und Garderoben mit, auch eigene Geräte, Kabel und Headset-Dongles. Was schon zum ZAK gehörte, bleibt da. Pfandflaschen kannst du freiwillig im Postzimmer spenden.', xp: 50, order: 3 },
  schluessel: { title: 'Schlüssel und Transponder prüfen', desc: 'Steck beide Schlüssel zurück in die Schlösser deiner benutzten Garderoben, Sideboards und Rollcontainer. Prüfe Büro- und Spindschlüssel sowie deinen Transponder. Gib am letzten Tag zurück, was du gegen Unterschrift bekommen hast.', xp: 50, order: 4 },
  zeiterfassung: { title: 'Zeiterfassung abschließen', desc: 'Prüfe alle eingetragenen Zeiten. Kläre nötige Korrekturen mit deinen Ausbildenden, auch bei DU, Urlaub und Gleitzeit.', xp: 50, order: 5 },
  kueche: { title: 'Kühlschrank und Küche räumen', desc: 'Nimm deine Lebensmittel aus dem Kühlschrank und der Küche mit. Wenn du bewusst etwas für andere da lässt, beschrifte es entsprechend.', xp: 50, order: 6 },
  arbeitsplatz: { title: 'Arbeitsplatz sauber hinterlassen', desc: 'Wisch Schreibtisch, Maus und Tastatur ab. Leere deinen Papierkorb in die blaue Tonne im Postzimmer und wisch die Deckel der gelben und blauen Tonnen ab.', xp: 50, order: 7 },
  uebergabe: { title: 'Offene Fälle und Wissen übergeben', desc: 'Gib offene Fälle und hilfreiches Wissen an die Azubis weiter, die im ZAK bleiben. Halte größere Themen im Modulhandbuch fest.', xp: 50, order: 8 },
  datenzugriff: { title: 'Dateien und Zugriffe aufräumen', desc: 'Verschiebe Arbeitsdokumente vom Desktop in deinen persönlichen Ordner auf T:. Entferne private Dateien (z. B. Gleitzeit oder Beihilfe) von den PCs und räume den Desktop leer. Entziehe anderen die Postfachberechtigungen, die du erteilt hast.', xp: 50, order: 9 }
};
const NL_ENDSPURT_ICONS = {
  feedback: '✍️', fussball: '⚽', eigentum: '📦', schluessel: '🔑', zeiterfassung: '🕓',
  kueche: '🍎', arbeitsplatz: '✨', uebergabe: '🤝', datenzugriff: '🗂️'
};
let _nlEndspurtRemote; // undefined: Serverstand noch nicht gelesen; null: nicht eingerichtet.
let _nlEndspurtEdit = '';
let _nlEndspurtSaving = false;
let _nlEndspurtReview = null;
let _nlEndspurtTransition = null;
const NL_ENDSPURT_ACH = 'endspurt';
const NL_ENDSPURT_BADGE = 'b_endspurt';
const NL_ENDSPURT_EXIT_MS = 320;
const NL_ENDSPURT_FINALE_MS = 720;

/** Frühere Abschlüsse in das Abzeichen überführen. Die damalige Gutschrift bleibt unverändert. */
function nlMigrateEndspurt() {
  if (!Array.isArray(state.unlockedBadges) || !Array.isArray(state.unlockedAchievements)) return;
  const code = CODES.find((entry) => entry.bid === NL_ENDSPURT_BADGE);
  if (!code?.badge) return;
  const oldAch = state.unlockedAchievements.find((owned) => owned?.id === NL_ENDSPURT_ACH);
  const oldBadge = state.unlockedBadges.find((owned) => owned && (owned.bid === NL_ENDSPURT_BADGE || (!owned.bid && owned.name === 'Endspurt gemeistert')));
  if (!oldAch && !oldBadge && !state.x?.endspurt?.allDone) return;
  const es = nlEndspurtState();
  const ts = Number(oldAch?.ts || oldBadge?.ts || es.allDone) || Date.now();
  let changed = false;
  if (!es.allDone) {
    es.allDone = ts;
    changed = true;
  }
  if (oldBadge && !oldBadge.bid) {
    Object.assign(oldBadge, code.badge, { bid: NL_ENDSPURT_BADGE });
    changed = true;
  } else if (!oldBadge) {
    state.unlockedBadges.push({ emoji: code.badge.emoji, name: code.badge.name, desc: code.badge.desc, bid: NL_ENDSPURT_BADGE, ts });
    changed = true;
  }
  if (oldAch) {
    state.unlockedAchievements = state.unlockedAchievements.filter((entry) => entry?.id !== NL_ENDSPURT_ACH);
    if (Array.isArray(state.showcase)) state.showcase = state.showcase.filter((id) => id !== NL_ENDSPURT_ACH);
    const alreadyLogged = (state.logbuch || []).some((entry) => entry?.type === 'badge' && entry.title === 'Endspurt gemeistert');
    if (!alreadyLogged) {
      (state.logbuch || []).forEach((entry) => {
        if (entry?.type === 'achievement' && entry.title === 'Endspurt gemeistert') {
          entry.type = 'badge';
          entry.typeLabel = 'Abzeichen';
        }
      });
    }
    changed = true;
  }
  if (changed && state.name) saveState();
}

function nlEndspurtState() {
  const x = nlX();
  if (!x.endspurt || typeof x.endspurt !== 'object' || Array.isArray(x.endspurt)) x.endspurt = { open: false, done: {} };
  if (!x.endspurt.done || typeof x.endspurt.done !== 'object' || Array.isArray(x.endspurt.done)) x.endspurt.done = {};
  return x.endspurt;
}
function nlEndspurtSource(remote) {
  return remote && typeof remote === 'object' && Object.keys(remote).length ? remote : NL_ENDSPURT_FINALE_DEFAULT;
}
function nlEndspurtLoading() {
  return _nlEndspurtRemote === undefined && !!nlDb();
}
function nlEndspurtItems(includePlaceholders = false) {
  const source = nlEndspurtSource(_nlEndspurtRemote);
  return Object.keys(source)
    .filter((id) => /^[a-z0-9]{1,20}$/.test(id) && nlClip(source[id]?.title, 80))
    .map((id) => ({
      id,
      title: nlClip(source[id].title, 80),
      desc: nlClip(source[id].desc, 300),
      xp: Math.max(0, Math.min(1000, Math.trunc(Number(source[id].xp) || 0))),
      order: Math.max(0, Math.min(999, Math.trunc(Number(source[id].order) || 0))),
      optional: source[id].optional === true,
      placeholder: source[id].title === NL_ENDSPURT_DEFAULT[id]?.title && source[id].desc === NL_ENDSPURT_PLACEHOLDER_DESC
    }))
    .filter((item) => includePlaceholders || !item.placeholder)
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'de'));
}
function nlEndspurtOpen() {
  return !!nlEndspurtState().open || nlAdminView();
}

function nlUnlockEndspurt(fb, input) {
  const es = nlEndspurtState();
  if (input) input.value = '';
  if (es.open) {
    nlFeedback(fb, 'success', '🏁 Der Endspurt ist schon offen.');
  } else {
    es.open = true;
    addLogbuchEntry({ type: 'misc', icon: '🏁', typeLabel: 'Endspurt', title: 'Endspurt freigeschaltet', reward: '', desc: 'Der Tab Endspurt ist offen.', ts: Date.now() });
    saveState();
    nlFeedback(fb, 'success', '🏁 Endspurt freigeschaltet. Der neue Tab ist offen.');
    fireBigConfetti();
  }
  nlRenderExtras();
  switchTab('endspurt', document.getElementById('endspurtTabBtn'));
}

function nlEndspurtScene({ kind = 'step', icon, kicker, title, desc, actions = '' }) {
  return `<article class="endspurt-scene endspurt-scene--${kind}" aria-labelledby="endspurtSceneTitle">` +
    '<div class="endspurt-scenery" aria-hidden="true"></div>' +
    `<span class="endspurt-emblem" aria-hidden="true">${icon}</span>` +
    `<p class="endspurt-kicker">${kicker}</p><h3 id="endspurtSceneTitle" tabindex="-1">${nlEsc(title)}</h3>` +
    `<p class="endspurt-copy">${nlEsc(desc)}</p>${actions}</article>`;
}

function nlEndspurtStage(es, items, completed) {
  const review = _nlEndspurtReview?.es === es
    ? completed.findIndex((item) => item.id === _nlEndspurtReview.id) : -1;
  const item = review >= 0 ? completed[review] : items.find((entry) => !nlEndspurtDoneAt(es, entry.id));
  const reviewLink = completed.length
    ? '<button type="button" class="endspurt-quiet" onclick="nlEndspurtReview(1)">Erledigte Punkte ansehen</button>' : '';
  if (!items.length) return nlEndspurtScene({
    kind: 'quiet', icon: '🏁', kicker: 'Endspurt', title: 'Die Checkliste ist leer',
    desc: 'Für deinen Abschied sind hier gerade keine Punkte hinterlegt.'
  });
  if (!item) return nlEndspurtScene({
    kind: 'finale', icon: '🏁', kicker: 'Ziellinie erreicht', title: 'Endspurt gemeistert!',
    desc: 'Alles abgehakt. Danke für deine Zeit im ZAK – und für alles, was du hier beigetragen hast. Viel Erfolg bei deiner nächsten Etappe!',
    actions: `<div class="endspurt-actions">${reviewLink}</div>`
  });
  const icon = Object.hasOwn(NL_ENDSPURT_ICONS, item.id) ? NL_ENDSPURT_ICONS[item.id] : '🏁';
  if (review >= 0) return nlEndspurtScene({
    kind: 'review', icon, kicker: `Erledigt am ${new Date(nlEndspurtDoneAt(es, item.id)).toLocaleDateString('de-DE')} · ${review + 1} von ${completed.length}`,
    title: item.title, desc: item.desc,
    actions: '<div class="endspurt-actions">' +
      (review > 0 ? '<button type="button" class="endspurt-quiet" onclick="nlEndspurtReview(-1)">Zurückblättern</button>' : '') +
      (review < completed.length - 1 ? '<button type="button" class="endspurt-quiet" onclick="nlEndspurtReview(1)">Weiterblättern</button>' : '') +
      `<button type="button" class="endspurt-quiet" onclick="nlEndspurtReview(0)">${completed.length === items.length ? 'Zum Finale' : 'Zum offenen Punkt'}</button></div>`
  });
  return nlEndspurtScene({
    icon, kicker: `Etappe ${items.indexOf(item) + 1} von ${items.length}${item.optional ? ' · Freiwillig' : ''}`,
    title: item.title,
    desc: item.optional ? `${item.desc}\n\nDu kannst den Hinweis abhaken, ohne mitzumachen.` : item.desc,
    actions: '<span class="endspurt-seal" aria-hidden="true">✓</span><div class="endspurt-actions">' +
      `<button type="button" class="endspurt-advance" data-endspurt-advance onclick="nlEndspurtAsk('${item.id}')">${item.optional ? 'Gelesen – weiter' : 'Abhaken und weiter'}</button>` +
      `${reviewLink}</div>`
  });
}

function nlEndspurtUpdateHtml(node, html) {
  if (node._nlEndspurtHtml === html) return false;
  node.innerHTML = html;
  node._nlEndspurtHtml = html;
  return true;
}

function nlRenderEndspurt(focusStage = false) {
  const grid = document.getElementById('endspurtGrid');
  if (!grid) return;
  const es = nlEndspurtState();
  const loading = nlEndspurtLoading();
  const items = loading ? [] : nlEndspurtItems();
  const leaving = _nlEndspurtTransition?.es === es && _nlEndspurtTransition.grid === grid;
  if (state.name && es.open) {
    nlMigrateEndspurt();
    if (nlCompleteEndspurt(es, items, Date.now())) {
      const newAchs = checkAchievements();
      const ranks = checkRankUp();
      saveState();
      if (ranks.length || newAchs.length) scheduleModals(ranks, newAchs);
      if (!_modalBusy) processModalQueue();
    }
  }
  const adminView = nlAdminView();
  const gear = document.getElementById('endspurtGear');
  if (gear) gear.hidden = !adminView || loading;
  const completed = items.filter((item) => nlEndspurtDoneAt(es, item.id));
  const showProgress = es.open && items.length > 0;
  const info = document.getElementById('endspurtProgress');
  const fill = document.getElementById('endspurtFill');
  const goal = document.getElementById('endspurtGoal');
  if (!leaving) {
    const progressText = showProgress ? `${completed.length} von ${items.length} abgehakt` : '';
    if (info && info.textContent !== progressText) info.textContent = progressText;
    if (fill) {
      fill.hidden = !showProgress;
      fill.max = items.length || 1;
      fill.value = completed.length;
    }
    if (goal) {
      const code = CODES.find((entry) => entry.bid === NL_ENDSPURT_BADGE);
      goal.textContent = showProgress && code?.badge && nlBadgeOwned(code) ? `${code.badge.emoji} ${code.badge.name} freigeschaltet` : '';
    }
  }
  const note = document.getElementById('endspurtNote');
  if (note) {
    note.hidden = !(adminView && !es.open);
    note.textContent = 'Du siehst den Tab als Admin. Azubis schalten ihn mit dem Code „Endspurt“ frei.';
  }
  if (!leaving) {
    grid.hidden = !es.open && !loading;
    const html = loading ? '<p class="hint" role="status">Die Checkliste wird geladen. Beim ersten Öffnen ist eine Verbindung nötig.</p>'
      : es.open ? nlEndspurtStage(es, items, completed) : '';
    const restoreFocus = focusStage || grid.contains?.(document.activeElement);
    if (nlEndspurtUpdateHtml(grid, html) && restoreFocus) document.getElementById('endspurtSceneTitle')?.focus();
  }
  const adminPanel = document.getElementById('endspurtAdmin');
  const adminList = document.getElementById('endspurtAdminList');
  if (adminPanel && adminList) {
    const previouslyHidden = adminPanel.hidden;
    adminPanel.hidden = !adminView || loading;
    if (adminPanel.hidden) {
      nlEndspurtUpdateHtml(adminList, '');
    } else {
      if (previouslyHidden && !es.open) adminPanel.open = true;
      const visible = nlEndspurtItems(true);
      nlEndspurtUpdateHtml(adminList, visible.length ? '<ol class="endspurt-admin-items">' +
        visible.map((item) => `<li><div><h4>${nlEsc(item.title)}</h4><p>${nlEsc(item.desc)}</p>` +
          `<small>${item.placeholder ? 'Alter Platzhalter · nur für Admins' : `Reihenfolge: ${item.order} · ${item.xp} XP konfiguriert${item.optional ? ' · freiwillig' : ''}`}</small></div>` +
          `<button type="button" class="btn btn-ghost btn-sm" onclick="openEndspurtEditor('${item.id}')" aria-label="${nlEsc(item.title + ' bearbeiten')}">Bearbeiten</button></li>`).join('') +
        '</ol>' : '<p class="hint">Die Checkliste ist leer.</p>');
    }
  }
}

function nlEndspurtReview(delta) {
  const es = nlEndspurtState();
  if (!state.name || !es.open || nlEndspurtLoading() || _nlEndspurtTransition?.es === es) return;
  const completed = nlEndspurtItems().filter((item) => nlEndspurtDoneAt(es, item.id));
  const index = _nlEndspurtReview?.es === es ? completed.findIndex((item) => item.id === _nlEndspurtReview.id) : -1;
  const id = delta ? completed[index + delta]?.id : null;
  _nlEndspurtReview = id ? { es, id } : null;
  nlRenderEndspurt(true);
}

function nlEndspurtDoneAt(es, id) {
  return Object.hasOwn(es.done, id) ? es.done[id] : null;
}

function nlCompleteEndspurt(es, items, ts) {
  if (es.allDone || !items.length || !items.every((entry) => nlEndspurtDoneAt(es, entry.id))) return false;
  es.allDone = ts;
  // Gleiche Konto-Gutschriftkennung wie beim früheren Achievement.
  return nlGrantBadge(NL_ENDSPURT_BADGE, { kind: 'achievement', grantId: 'ach-endspurt' });
}

function nlEndspurtAsk(id) {
  const es = nlEndspurtState();
  if (!state.name || !es.open || nlEndspurtLoading() || _nlEndspurtTransition?.es === es) return;
  const item = nlEndspurtItems().find((entry) => !nlEndspurtDoneAt(es, entry.id));
  if (!item || item.id !== id) return;
  if (item.optional) return nlEndspurtDone(id, true);
  const dialog = document.getElementById('endspurtConfirm');
  if (!dialog || dialog.open) return;
  document.getElementById('endspurtConfirmText').textContent = `Hast du „${item.title}“ wirklich abgeschlossen?`;
  dialog.returnValue = 'cancel';
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'done' && nlEndspurtState() === es) nlEndspurtDone(id, true);
  }, { once: true });
  dialog.showModal();
}

async function nlEndspurtDone(id, animate = false) {
  const es = nlEndspurtState();
  if (!state.name || !es.open || nlEndspurtLoading() || _nlEndspurtTransition?.es === es) return;
  nlMigrateEndspurt();
  const items = nlEndspurtItems();
  const item = items.find((entry) => !nlEndspurtDoneAt(es, entry.id));
  if (!item || item.id !== id) return;
  const control = document.getElementById('endspurtGrid')?.querySelector('[data-endspurt-advance]');
  if (control?.disabled) return;
  if (control) control.disabled = true;
  const gained = item.optional && item.xp === 0 ? { xp: 0, kohle: 0 } :
    await claimConfiguredReward('endspurt', id, item.xp);
  if (!gained || nlEndspurtState() !== es) {
    if (control) control.disabled = false;
    return;
  }
  const ts = Date.now();
  es.done[id] = ts;
  addLogbuchEntry({ type: 'misc', icon: '🏁', typeLabel: 'Endspurt', title: item.title, reward: gained.xp || gained.kohle ? rewardLabel(gained.xp, gained.kohle) : '', desc: item.desc, ts });
  nlCompleteEndspurt(es, items, ts);
  const newAchs = checkAchievements();
  const ranks = checkRankUp();
  saveState();
  const grid = document.getElementById('endspurtGrid');
  const scene = animate && !nlCalmMotion() && grid?.firstElementChild;
  const transition = { es, grid };
  if (scene) {
    _nlEndspurtTransition = transition;
    scene.classList.add('endspurt-leaving');
    scene.querySelector('[data-endspurt-advance]')?.setAttribute('aria-disabled', 'true');
  }
  const advance = () => {
    if (_nlEndspurtTransition === transition) _nlEndspurtTransition = null;
    if (nlEndspurtState() !== es) return;
    render();
    const active = document.getElementById('tab-endspurt')?.classList.contains('active');
    nlRenderEndspurt(animate && active && grid?.contains(document.activeElement));
    const showRewards = () => {
      if (nlEndspurtState() !== es) return;
      if (ranks.length || newAchs.length) scheduleModals(ranks, newAchs);
      if (!_modalBusy) processModalQueue();
    };
    if (animate && active && !nlCalmMotion() && grid?.querySelector('.endspurt-scene--finale')) {
      fireBigConfetti();
      // Das Finale soll zu sehen sein, bevor sich das normale Abzeichenfenster darüberlegt.
      setTimeout(showRewards, NL_ENDSPURT_FINALE_MS);
    } else showRewards();
  };
  if (scene) setTimeout(advance, NL_ENDSPURT_EXIT_MS);
  else advance();
}

function openEndspurtEditor(id) {
  if (!nlAdminView() || _nlEndspurtSaving || nlEndspurtLoading()) return;
  const items = nlEndspurtItems(true);
  const item = items.find((entry) => entry.id === id) || null;
  _nlEndspurtEdit = item ? item.id : '';
  document.getElementById('endspurtEditorTitle').textContent = item ? 'Checklistenpunkt bearbeiten' : 'Neuer Checklistenpunkt';
  document.getElementById('esTitle').value = item && !item.placeholder ? item.title : '';
  document.getElementById('esDesc').value = item && !item.placeholder ? item.desc : '';
  document.getElementById('esXp').value = item ? item.xp : 50;
  document.getElementById('esOrder').value = item ? item.order : Math.min(999, Math.max(0, ...items.map((entry) => entry.order)) + 1);
  document.getElementById('esDeleteBtn').hidden = !item;
  openModal('endspurtEditorModal');
  setTimeout(() => document.getElementById('esTitle').focus(), 60);
}

/** Änderung auf den aktuellen Serverstand anwenden. Der Marker unterscheidet „leer“ von „nicht eingerichtet“. */
async function nlEndspurtWrite(change) {
  const db = nlDb();
  if (!db) throw new Error('offline');
  const result = await db.ref('endspurt/items').transaction((current) => {
    const all = { ...nlEndspurtSource(current), _configured: true };
    change(all);
    return all;
  }, undefined, false);
  if (!result.committed) throw new Error('not committed');
  _nlEndspurtRemote = result.snapshot.val();
  nlRenderEndspurt();
}

function nlEndspurtEditorBusy(busy) {
  _nlEndspurtSaving = busy;
  ['esSaveBtn', 'esDeleteBtn'].forEach((id) => {
    const button = document.getElementById(id);
    if (button) button.disabled = busy;
  });
}

async function saveEndspurtItem() {
  if (!nlAdminView() || _nlEndspurtSaving) return;
  const title = nlClip(document.getElementById('esTitle').value, 80);
  if (!title) return showToast('Die Kachel braucht einen Titel.');
  const entry = {
    title,
    desc: nlClip(document.getElementById('esDesc').value, 300),
    xp: Math.max(0, Math.min(1000, Math.trunc(Number(document.getElementById('esXp').value) || 0))),
    order: Math.max(0, Math.min(999, Math.trunc(Number(document.getElementById('esOrder').value) || 0)))
  };
  const existing = nlEndspurtItems(true).find((item) => item.id === _nlEndspurtEdit);
  const id = existing && !existing.placeholder ? existing.id : 'e' + nlRandom(12, 'abcdefghijklmnopqrstuvwxyz0123456789');
  nlEndspurtEditorBusy(true);
  try {
    await nlEndspurtWrite((all) => {
      if (existing?.placeholder && all[existing.id]?.title === existing.title && all[existing.id]?.desc === existing.desc) delete all[existing.id];
      all[id] = { ...all[id], ...entry };
    });
    closeModal('endspurtEditorModal');
    showToast('Kachel gespeichert.');
  } catch (error) {
    showToast('Die Kachel wurde nicht gespeichert.');
  } finally {
    nlEndspurtEditorBusy(false);
  }
}

async function deleteEndspurtItem() {
  if (!nlAdminView() || !_nlEndspurtEdit || _nlEndspurtSaving) return;
  if (!confirm('Diese Kachel löschen?')) return;
  const id = _nlEndspurtEdit;
  nlEndspurtEditorBusy(true);
  try {
    await nlEndspurtWrite((all) => {
      delete all[id];
    });
    closeModal('endspurtEditorModal');
    showToast('Kachel gelöscht.');
  } catch (error) {
    showToast('Die Kachel wurde nicht gelöscht.');
  } finally {
    nlEndspurtEditorBusy(false);
  }
}

/* ============================== Statistik ============================== */

let _nlStatsFilter = 'all';
let _nlStatsNodes; // undefined: lädt; null: nicht verfügbar
let _nlStatsAccounts;
let _nlStatsAccountsLoad = null;
let _nlStatsProgressLoad = null;
let _nlStatsTimer = null;

function nlStatsOpen(rank = getCurrentRank()) {
  // Bei Prestige beginnt die Rangleiste neu, die Freischaltung bleibt aber erhalten.
  return nlAdminView() || (rank?.level || 0) >= 5 || (state.prestige || 0) >= 1;
}

const NL_STATS_CALENDAR = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Berlin', calendar: 'gregory', year: 'numeric', month: '2-digit', day: '2-digit'
});

function nlStatsDateKey(date = new Date()) {
  const parts = NL_STATS_CALENDAR.formatToParts(date);
  const part = (type) => parts.find((entry) => entry.type === type).value;
  return part('year').padStart(4, '0') + '-' + part('month') + '-' + part('day');
}

function nlStatsCalendarDate(key) {
  return new Date(key + 'T00:00:00Z');
}

function nlStatsCalendarKey(date) {
  return date.toISOString().slice(0, 10);
}

function nlStatsDateValid(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  const date = nlStatsCalendarDate(key);
  return Number.isFinite(date.getTime()) && nlStatsCalendarKey(date) === key;
}

function nlStatsAmount(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

/** Startwert: was vor der Tageszählung schon da war. Zählt nur im Filter „Alle“. */
function nlStatsBase(newSpend = 0) {
  const x = nlX();
  if (!x.days || typeof x.days !== 'object') x.days = {};
  if (!x.base || typeof x.base !== 'object') {
    // Falls ein alter Spielstand nur noch Tageswerte hat, nicht dieselben Beträge doppelt zählen.
    let xp = nlStatsAmount(state.totalXP || state.xp);
    let spent = nlStatsAmount(state.totalKohleSpent);
    let kohle = nlStatsAmount(state.kohle) + spent;
    spent -= newSpend; // Ein Kioskkauf aktualisiert den Spielstand vor dem Statistik-Aufruf.
    Object.values(x.days).forEach((day) => {
      xp -= nlStatsAmount(day?.xp);
      kohle -= nlStatsAmount(day?.kohle);
      spent -= nlStatsAmount(day?.spent);
    });
    x.base = {
      xp: Math.max(0, xp),
      kohle: Math.max(0, kohle),
      spent: Math.max(0, spent),
      ts: Date.now()
    };
  }
  return x;
}
function nlStatsDay(newSpend) {
  const x = nlStatsBase(newSpend);
  const key = nlStatsDateKey();
  if (!x.days[key] || typeof x.days[key] !== 'object') x.days[key] = { xp: 0, kohle: 0, spent: 0 };
  return x.days[key];
}
/** Ruft awardXp vor der Gutschrift. */
function nlTrackGain(xp, kohle) {
  const day = nlStatsDay();
  day.xp = nlStatsAmount(day.xp) + nlStatsAmount(xp);
  day.kohle = nlStatsAmount(day.kohle) + nlStatsAmount(kohle);
  nlQueueStats();
}
function nlTrackSpent(kohle) {
  const paid = nlStatsAmount(kohle);
  const day = nlStatsDay(paid);
  day.spent = nlStatsAmount(day.spent) + paid;
  nlQueueStats();
}

function nlSecretBadgeNames() {
  const names = new Set();
  CODES.forEach((code) => {
    if (!code.secret || !code.badge) return;
    names.add(code.badge.name);
    if (code.badge.nameFemale) names.add(code.badge.nameFemale);
  });
  EASTER_BADGES.forEach((badge) => names.add(badge.name));
  return names;
}
function nlSecretAchIds() {
  const ids = new Set([SECRET_ACHIEVEMENT.id, COOKIE_ACHIEVEMENT.id, PAUSE_ACHIEVEMENT.id]);
  ACHIEVEMENTS.forEach((ach) => {
    if (ach.isSpecialSecret) ids.add(ach.id);
  });
  return ids;
}

function nlQueueStats() {
  if (_nlStatsTimer) clearTimeout(_nlStatsTimer);
  _nlStatsTimer = setTimeout(nlUploadStats, 4000);
}

function nlAggregateRarity(records) {
  const known = Object.values(records || {}).filter((row) => row?.rarity?.version === 1 && !row.replacedBy);
  return Object.fromEntries(['badge', 'achievement'].map((type) => [type, raritySample(
    known.map((row) => Object.values(row.rarity[type] || {}).filter((key) => /^[a-f0-9]{64}$/.test(key)))
  )]));
}

let _nlRarityPublisher = null;
function nlSyncRarityPublisher(active) {
  if (!active && !_nlRarityPublisher) return;
  const db = nlDb();
  if (!db) return;
  if (!active) {
    const stop = _nlRarityPublisher;
    _nlRarityPublisher = null;
    stop?.();
    return;
  }
  if (_nlRarityPublisher) return;
  const source = db.ref('stats');
  const target = db.ref('config/rarity');
  const listen = (snapshot) => {
    if (_nlRarityPublisher !== stop || !nlAdminView()) return;
    const next = nlAggregateRarity(snapshot.val());
    const signature = (value) => JSON.stringify(['badge', 'achievement'].map((type) =>
      [value?.[type]?.total, Object.entries(value?.[type]?.counts || {}).sort()]));
    target.transaction((current) => signature(current) === signature(next) ? undefined : next, undefined, false).catch(() => {});
  };
  const stop = () => source.off('value', listen);
  _nlRarityPublisher = stop;
  source.on('value', listen, () => {
    if (_nlRarityPublisher === stop) _nlRarityPublisher = null;
  });
}

function nlMergeStatsRecord(previous, snapshot) {
  const maxAmounts = (a, b, keys) => Object.fromEntries(keys.map((key) =>
    [key, Math.max(Number(a?.[key]) || 0, Number(b?.[key]) || 0)]));
  const mergeTimes = (a, b) => {
    const counts = (values) => (Array.isArray(values) ? values : Object.values(values || {}))
      .reduce((out, ts) => out.set(ts, (out.get(ts) || 0) + 1), new Map());
    const first = counts(a);
    for (const [ts, count] of counts(b)) first.set(ts, Math.max(first.get(ts) || 0, count));
    return [...first].flatMap(([ts, count]) => Array(count).fill(ts));
  };
  const unlocks = (field) => Object.fromEntries(['n', 's'].map((key) =>
    [key, mergeTimes(previous?.[field]?.[key], snapshot[field][key])]));
  const days = { ...previous?.days };
  for (const [day, amounts] of Object.entries(snapshot.days || {})) {
    days[day] = maxAmounts(days[day], amounts, ['xp', 'kohle', 'spent']);
  }
  return {
    ...snapshot,
    previousKey: snapshot.previousKey || previous?.previousKey || null,
    createdAt: previous?.createdAt || snapshot.createdAt || null,
    base: previous?.base || snapshot.base,
    days,
    b: unlocks('b'),
    a: unlocks('a')
  };
}

/** Mehrere Geräte schreiben in denselben anonymen Datensatz und lassen ältere Tage stehen. */
async function nlUploadStats() {
  _nlStatsTimer = null;
  const db = nlDb();
  if (!db || !state.name) return;
  const name = state.name;
  if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) return;
  if (state.name !== name) return;
  const x = nlStatsBase();
  const secretBadges = nlSecretBadgeNames();
  const secretAchs = nlSecretAchIds();
  const badges = { n: [], s: [] };
  (state.unlockedBadges || []).forEach((owned) => {
    if (owned) (secretBadges.has(owned.name) ? badges.s : badges.n).push(Number(owned.ts) || 0);
  });
  const achs = { n: [], s: [] };
  (state.unlockedAchievements || []).forEach((owned) => {
    if (owned) (secretAchs.has(owned.id) ? achs.s : achs.n).push(Number(owned.ts) || 0);
  });
  const key = NLSecurity.sha256(name).slice(0, 32);
  const rarityKeys = (type, entries, field) => [...new Set(entries.map((entry) => entry?.[field])
    .filter(Boolean).map((id) => rarityAwardKey(type, id)))].sort();
  const rarity = typeof rarityAwardKey === 'function' ? { rarity: {
    version: 1, badge: rarityKeys('badge', state.unlockedBadges || [], 'name'),
    achievement: rarityKeys('achievement', state.unlockedAchievements || [], 'id')
  } } : {};
  const snapshot = { base: { xp: x.base.xp || 0, kohle: x.base.kohle || 0, spent: x.base.spent || 0 },
    days: x.days, b: badges, a: achs, updated: Date.now(),
    createdAt: typeof NLSecurity.leaderTimestamp === 'function' ? NLSecurity.leaderTimestamp(state.x?.browserRegistrationAt) : null,
    ...rarity,
    previousKey: /^[a-z0-9]{16}$/.test(x.statsKey || '') ? x.statsKey : null };
  db.ref('stats/' + key).transaction((current) => nlMergeStatsRecord(current, snapshot), undefined, false)
    .catch(() => {});
}

function nlStatsRange(filter, now = new Date()) {
  const today = nlStatsDateKey(now);
  const date = nlStatsCalendarDate(today);
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth();
  const format = (day, options) => day.toLocaleDateString('de-DE', { timeZone: 'UTC', ...options });
  if (filter === 'today') return { from: today, to: today, through: today, label: 'Heute, ' + format(date) };
  if (filter === 'week') {
    const monday = date.getUTCDate() - ((date.getUTCDay() || 7) - 1);
    const start = new Date(Date.UTC(y, m, monday));
    const end = new Date(Date.UTC(y, m, monday + 6));
    return { from: nlStatsCalendarKey(start), to: nlStatsCalendarKey(end), through: today, label: 'Diese Woche, ' + format(start) + ' bis ' + format(end) };
  }
  if (filter === 'month') {
    return { from: today.slice(0, 8) + '01', to: nlStatsCalendarKey(new Date(Date.UTC(y, m + 1, 0))), through: today, label: format(date, { month: 'long', year: 'numeric' }) };
  }
  if (filter === 'year') return { from: y + '-01-01', to: y + '-12-31', through: today, label: 'Jahr ' + y };
  if (filter === 'lastYear') return { from: (y - 1) + '-01-01', to: (y - 1) + '-12-31', through: (y - 1) + '-12-31', label: 'Jahr ' + (y - 1) };
  return { from: '', to: today, through: today, label: 'Gesamter Zeitraum', all: true };
}

function nlStatsInRange(key, range) {
  return key >= range.from && key <= range.through;
}

function nlStatsBuckets(filter, range, nodes) {
  const pad = (n) => String(n).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const out = [];
  if (filter === 'today') return [{ label: 'Heute', from: range.from, to: range.to }];
  if (filter === 'week') {
    const start = nlStatsCalendarDate(range.from);
    ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].forEach((label, index) => {
      const key = nlStatsCalendarKey(new Date(start.getTime() + index * 86400000));
      out.push({ label, from: key, to: key });
    });
    return out;
  }
  if (filter === 'month') {
    const prefix = range.from.slice(0, 8);
    const last = Number(range.to.slice(8));
    for (let day = 1; day <= last; day++) out.push({ label: String(day), from: prefix + pad(day), to: prefix + pad(day) });
    return out;
  }
  if (filter === 'year' || filter === 'lastYear') {
    const year = range.from.slice(0, 4);
    months.forEach((label, index) => out.push({ label, from: year + '-' + pad(index + 1) + '-01', to: nlStatsCalendarKey(new Date(Date.UTC(Number(year), index + 1, 0))) }));
    return out;
  }
  // Alle: höchstens 18 einzelne Monate, plus eine Sammelzeile für ältere Tageswerte.
  let first = range.to.slice(0, 7);
  nodes.forEach((node) => {
    Object.keys(node.days || {}).forEach((key) => {
      if (key.slice(0, 7) < first && nlStatsDateValid(key)) first = key.slice(0, 7);
    });
  });
  const end = nlStatsCalendarDate(range.to);
  const year = end.getUTCFullYear();
  const month = end.getUTCMonth();
  for (let offset = 0; offset < 18; offset++) {
    const start = new Date(Date.UTC(year, month - offset, 1));
    const from = nlStatsCalendarKey(start);
    if (from.slice(0, 7) < first) break;
    out.unshift({ label: months[start.getUTCMonth()] + ' ' + from.slice(2, 4), from, to: nlStatsCalendarKey(new Date(Date.UTC(year, month - offset + 1, 0))) });
  }
  if (first < out[0].from.slice(0, 7)) {
    out.unshift({ label: 'Älter', from: '', to: nlStatsCalendarKey(new Date(Date.UTC(year, month - 17, 0))) });
  }
  return out;
}

function nlAggregate(filter, range = nlStatsRange(filter)) {
  const nodes = _nlStatsNodes || [];
  const inTs = (ts) => {
    const date = new Date(nlStatsAmount(ts));
    if (!Number.isFinite(date.getTime()) || date.getTime() <= 0) return !!range.all;
    return nlStatsInRange(nlStatsDateKey(date), range);
  };
  const buckets = nlStatsBuckets(filter, range, nodes).map((bucket) => ({ ...bucket, xp: 0, kohle: 0, spent: 0 }));
  const total = { xp: 0, kohle: 0, spent: 0, bN: 0, bS: 0, aN: 0, aS: 0, baseXp: 0, baseKohle: 0, baseSpent: 0 };
  nodes.forEach((node) => {
    Object.keys(node.days || {}).forEach((key) => {
      if (!nlStatsInRange(key, range) || !nlStatsDateValid(key)) return;
      const day = node.days[key] || {};
      const xp = nlStatsAmount(day.xp);
      const kohle = nlStatsAmount(day.kohle);
      const spent = nlStatsAmount(day.spent);
      total.xp += xp;
      total.kohle += kohle;
      total.spent += spent;
      const bucket = buckets.find((entry) => key >= entry.from && key <= entry.to);
      if (bucket) {
        bucket.xp += xp;
        bucket.kohle += kohle;
        bucket.spent += spent;
      }
    });
    if (range.all && node.base) {
      total.baseXp += nlStatsAmount(node.base.xp);
      total.baseKohle += nlStatsAmount(node.base.kohle);
      total.baseSpent += nlStatsAmount(node.base.spent);
    }
    const count = (list) => list && typeof list === 'object'
      ? Object.values(list).filter((ts) => ts != null && inTs(ts)).length
      : 0;
    const b = node.b || {};
    const a = node.a || {};
    const got = [count(b.n), count(b.s), count(a.n), count(a.s)];
    total.bN += got[0];
    total.bS += got[1];
    total.aN += got[2];
    total.aS += got[3];
  });
  total.xp += total.baseXp;
  total.kohle += total.baseKohle;
  total.spent += total.baseSpent;
  if (range.all && (total.baseXp || total.baseKohle || total.baseSpent)) {
    buckets.unshift({ label: 'Vorher', from: '', to: '', xp: total.baseXp, kohle: total.baseKohle, spent: total.baseSpent, base: true });
  }
  return { range, buckets, total };
}

/* Die Statistik baut ihre Teile einmal auf und ändert danach nur Werte. So können Zahlen zählen und Balken wachsen. */
const NL_STATS_MS = 650;

function nlCalmMotion() {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/** Zählt die Zahl in einem Element von dem, was gerade dasteht, zum neuen Wert. */
function nlCountTo(el, value) {
  if (!el) return;
  const to = Number(value) || 0;
  const from = typeof el._nlShown === 'number' ? el._nlShown : 0;
  if (el._nlRaf) cancelAnimationFrame(el._nlRaf);
  el._nlRaf = 0;
  if (from === to || nlCalmMotion() || document.hidden) {
    el._nlShown = to;
    el.textContent = nlNum(to);
    return;
  }
  // Die Uhr läuft erst ab dem ersten gezeichneten Bild. So bleiben Zahlen und Balken im Gleichschritt, auch wenn der Browser kurz hängt.
  let start = 0;
  const step = (now) => {
    if (!start) start = now;
    const t = Math.min(1, (now - start) / NL_STATS_MS);
    el._nlShown = t < 1 ? from + (to - from) * (1 - Math.pow(1 - t, 3)) : to;
    el.textContent = nlNum(Math.round(el._nlShown));
    el._nlRaf = t < 1 ? requestAnimationFrame(step) : 0;
  };
  el._nlRaf = requestAnimationFrame(step);
}

function nlBarChart(id, buckets, series) {
  const box = document.getElementById(id);
  if (!box) return;
  const max = Math.max(0, ...buckets.map((bucket) => Math.max(...series.map((entry) => bucket[entry.key] || 0))));
  if (!max) {
    if (box._nlSig !== 'leer') box.innerHTML = '<p class="hint stats-empty">In diesem Zeitraum gibt es noch keine Werte.</p>';
    box._nlSig = 'leer';
    return;
  }
  const dense = buckets.length > 14;
  // Gleich viele Säulen wie vorher: Die Balken bleiben stehen und ändern nur ihre Höhe. Sonst wachsen neue aus der Grundlinie.
  const sig = buckets.length + '|' + series.map((entry) => entry.key).join(',');
  if (box._nlSig !== sig) {
    box._nlSig = sig;
    box.innerHTML =
      `<div class="stats-bars${dense ? ' dense' : ''}">` +
      buckets
        .map(
          (bucket, index) =>
            `<div class="stats-col" style="--i:${index}"><div class="stats-col-bars">` +
            series
              .map((entry) => `<div class="stats-bar ${entry.cls}" style="height:0%">${!dense && series.length === 1 ? '<span></span>' : ''}</div>`)
              .join('') +
            `</div><span class="stats-col-label"></span></div>`
        )
        .join('') +
      `</div><div class="stats-legend">` +
      series.map((entry) => `<span><i class="${entry.cls}"></i>${nlEsc(entry.label)}</span>`).join('') +
      `</div>`;
    // Einmal zeichnen lassen, damit die Höhe 0 als Startwert gilt.
    void box.offsetHeight;
  }
  const cols = box.querySelectorAll('.stats-col');
  buckets.forEach((bucket, index) => {
    const col = cols[index];
    if (!col) return;
    col.title = bucket.label + ': ' + series.map((entry) => nlNum(bucket[entry.key]) + ' ' + entry.label).join(', ');
    col.querySelector('.stats-col-label').textContent = !dense || index % 2 === 0 ? bucket.label : '';
    const bars = col.querySelectorAll('.stats-bar');
    series.forEach((entry, at) => {
      const value = bucket[entry.key] || 0;
      bars[at].style.height = (value ? Math.max(2, Math.round((value / max) * 100)) : 0) + '%';
      const tag = bars[at].querySelector('span');
      if (tag) {
        tag.classList.toggle('off', !value);
        nlCountTo(tag, value);
      }
    });
  });
}

function nlSplitBar(id, normal, secret) {
  const box = document.getElementById(id);
  if (!box) return;
  const sum = normal + secret;
  if (!box.querySelector('.stats-split')) {
    box.innerHTML =
      `<div class="stats-split-total">0</div>` +
      `<div class="stats-split"><div class="seg normal" style="width:0%"></div><div class="seg secret" style="width:0%"></div></div>` +
      `<div class="stats-legend"><span><i class="normal"></i>Normal: <b data-part="normal">0</b></span><span><i class="secret"></i>Geheim: <b data-part="secret">0</b></span></div>`;
    void box.offsetHeight;
  }
  nlCountTo(box.querySelector('.stats-split-total'), sum);
  [
    ['normal', normal, 'Normal'],
    ['secret', secret, 'Geheim']
  ].forEach(([part, value, label]) => {
    const seg = box.querySelector('.seg.' + part);
    // Breite in Prozent statt flex: So wächst der Streifen auch beim ersten Mal sichtbar von links.
    seg.style.width = (sum ? (value / sum) * 100 : 0) + '%';
    seg.title = label + ': ' + nlNum(value);
    nlCountTo(box.querySelector('[data-part="' + part + '"]'), value);
  });
}

function nlRenderStatsGate() {
  const lock = document.getElementById('statsLock');
  const open = document.getElementById('statsOpen');
  const rank = getCurrentRank();
  const allowed = nlStatsOpen(rank);
  if (lock) {
    lock.hidden = allowed;
    const text = document.getElementById('statsLockText');
    if (text && !allowed) {
      text.textContent = 'Ab Rang 5 siehst du hier die Zahlen zu Next Level.' +
        (rank ? ' Aktuell: Rang ' + rank.level + ', ' + rank.name + '.' : '');
    }
  }
  if (open) open.hidden = !allowed;
  return allowed;
}

function nlStatsAccountCard(range) {
  if (typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase()) {
    if (_nlStatsNodes === undefined) return [null, 'Spielerzahl wird geladen…'];
    if (_nlStatsNodes === null) return [null, 'Spielerzahl derzeit nicht verfügbar'];
    if (range.all) return [_nlStatsNodes.length, 'Spielstände mit Statistik'];
    const recordedInRange = (value) => {
      const ts = typeof NLSecurity.leaderTimestamp === 'function' ? NLSecurity.leaderTimestamp(value)
        : Number.isSafeInteger(value) && value > 1e12 ? value : null;
      return ts != null && ts <= Date.now() && nlStatsInRange(nlStatsDateKey(new Date(ts)), range);
    };
    const active = _nlStatsNodes.filter((node) =>
      [node.updated, node.createdAt].some(recordedInRange) ||
      Object.keys(node.days || {}).some((day) => nlStatsDateValid(day) && nlStatsInRange(day, range)) ||
      [node.b?.n, node.b?.s, node.a?.n, node.a?.s]
        .some((awards) => Object.values(awards || {}).some(recordedInRange))).length;
    return [active, 'Spielstände mit erfasster Aktivität im Zeitraum'];
  }
  if (_nlStatsAccounts === undefined) return [null, 'Kontenzahl wird geladen…'];
  if (_nlStatsAccounts === null) return [null, 'Kontenzahl derzeit nicht verfügbar'];
  if (range.all) return [_nlStatsAccounts.total, 'Konten gesamt'];
  const count = Object.entries(_nlStatsAccounts.byDay).reduce((total, [day, number]) =>
    total + (nlStatsInRange(day, range) ? number : 0), 0);
  return [count, 'Neue Konten im Zeitraum'];
}

function nlRenderStats() {
  if (!nlRenderStatsGate()) return;
  const playerCountHint = document.getElementById('statsPlayerCountHint');
  if (playerCountHint) playerCountHint.textContent = typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase()
    ? 'Im Browsermodus zählt die Karte nur Spielstände mit Statistik. Filter zählen darin erfasste Aktivität, keine Erstanmeldungen.'
    : '„Alle“ zählt auch Konten ohne Bestenlisteneintrag. Andere Filter zählen nur neue Konten mit bekanntem Anmeldedatum.';
  document.querySelectorAll('#statsFilters button').forEach((button) => {
    const active = button.getAttribute('data-filter') === _nlStatsFilter;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const range = nlStatsRange(_nlStatsFilter);
  const label = document.getElementById('statsRange');
  if (label && label.textContent !== range.label) {
    label.textContent = range.label;
    nlReplay(label, 'swap');
  }
  const [accounts, accountLabel] = nlStatsAccountCard(range);
  const progressMessage = _nlStatsNodes === null ? 'Spielstatistik derzeit nicht verfügbar.' : 'Spielstatistik wird geladen…';
  const { buckets, total } = _nlStatsNodes ? nlAggregate(_nlStatsFilter, range) : {};
  const cards = [
    ['👥', 'Spieler*innen', accounts, accountLabel],
    ['⚡', 'Verdiente XP', total?.xp ?? null, total ? '' : progressMessage],
    [KOHLE_ICON, 'Verdiente Kohle', total?.kohle ?? null, ''],
    ['🏪', 'Kohle im Kiosk ausgegeben', total?.spent ?? null, ''],
    ['🏅', 'ABZeichen freigeschaltet', total ? total.bN + total.bS : null, total ? nlNum(total.bN) + ' normal · ' + nlNum(total.bS) + ' geheim' : ''],
    ['🏆', 'Achievements freigeschaltet', total ? total.aN + total.aS : null, total ? nlNum(total.aN) + ' normal · ' + nlNum(total.aS) + ' geheim' : '']
  ];
  const cardBox = document.getElementById('statsCards');
  if (cardBox) {
    // Karten nur einmal bauen. Beim Filterwechsel zählen die Zahlen vom alten zum neuen Wert.
    if (cardBox.querySelectorAll('.stats-card').length !== cards.length) {
      cardBox.innerHTML = cards
        .map(([icon, name], index) => `<div class="stats-card" style="--i:${index}"><span class="stats-card-icon">${icon}</span><div class="stats-card-value">—</div><div class="stats-card-name">${nlEsc(name)}</div><div class="stats-card-sub"></div></div>`)
        .join('');
    }
    cards.forEach(([, , value, sub], index) => {
      const card = cardBox.children[index];
      const valueEl = card.querySelector('.stats-card-value');
      if (value === null) {
        if (valueEl._nlRaf) cancelAnimationFrame(valueEl._nlRaf);
        valueEl._nlRaf = 0;
        valueEl._nlShown = 0;
        valueEl.textContent = '—';
      } else {
        nlCountTo(valueEl, value);
      }
      const subEl = card.querySelector('.stats-card-sub');
      subEl.textContent = sub;
      subEl.hidden = !sub;
    });
  }
  if (!total) {
    ['statsChartXp', 'statsChartKohle', 'statsSplitBadges', 'statsSplitAchs', 'statsTable'].forEach((id) => {
      const box = document.getElementById(id);
      if (!box || box._nlSig === progressMessage) return;
      box._nlSig = progressMessage;
      box._nlHtml = '';
      box.innerHTML = id === 'statsTable' ? '' : '<p class="hint">' + progressMessage + '</p>';
    });
    return;
  }
  nlBarChart('statsChartXp', buckets, [{ key: 'xp', label: 'XP', cls: 'gold' }]);
  nlBarChart('statsChartKohle', buckets, [
    { key: 'kohle', label: 'verdient', cls: 'teal' },
    { key: 'spent', label: 'ausgegeben', cls: 'rose' }
  ]);
  nlSplitBar('statsSplitBadges', total.bN, total.bS);
  nlSplitBar('statsSplitAchs', total.aN, total.aS);
  const table = document.getElementById('statsTable');
  if (table) {
    const rows = buckets.filter((bucket) => bucket.xp || bucket.kohle || bucket.spent);
    const html = rows.length
      ? `<thead><tr><th>Zeitraum</th><th>XP</th><th>Kohle verdient</th><th>Kohle ausgegeben</th></tr></thead><tbody>` +
        rows.map((bucket, index) => `<tr style="--i:${index}"><td>${nlEsc(bucket.label)}</td><td>${nlNum(bucket.xp)}</td><td>${nlNum(bucket.kohle)}</td><td>${nlNum(bucket.spent)}</td></tr>`).join('') +
        `</tbody><tfoot><tr style="--i:${rows.length}"><td>Summe</td><td>${nlNum(total.xp)}</td><td>${nlNum(total.kohle)}</td><td>${nlNum(total.spent)}</td></tr></tfoot>`
      : '<tbody><tr><td class="hint">In diesem Zeitraum gibt es noch keine Werte.</td></tr></tbody>';
    // Nur neu setzen, wenn sich etwas geändert hat. Sonst liefen die Zeilen bei jedem Nachladen erneut ein.
    if (table._nlHtml !== html) {
      table._nlHtml = html;
      table.innerHTML = html;
    }
  }
}

/** Startet eine CSS-Animation an einem Element neu. */
function nlReplay(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

function nlSetStatsFilter(filter) {
  _nlStatsFilter = ['all', 'year', 'lastYear', 'month', 'week', 'today'].includes(filter) ? filter : 'all';
  nlRenderStats();
}

/** Beim Öffnen des Tabs alles leeren, damit Karten, Zahlen und Balken wieder von vorn einlaufen. */
function nlStatsRestart() {
  ['statsCards', 'statsChartXp', 'statsChartKohle', 'statsSplitBadges', 'statsSplitAchs', 'statsTable'].forEach((id) => {
    const box = document.getElementById(id);
    if (!box) return;
    box.innerHTML = '';
    box._nlSig = '';
    box._nlHtml = '';
  });
  const label = document.getElementById('statsRange');
  if (label) label.textContent = '';
}

async function nlLoadStatsAccounts() {
  try {
    const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined;
    const headers = nlAdminView() && typeof nlCloudAdminHeaders === 'function'
      ? await nlCloudAdminHeaders() : { 'x-nl-request': '1' };
    const response = await fetch('/api/stats/accounts', {
      cache: 'no-store', credentials: 'same-origin', headers, signal
    });
    if (!response.ok) return null;
    const { total, byDay } = await response.json();
    const validCount = (value) => Number.isSafeInteger(value) && value >= 0;
    if (!validCount(total) || !byDay || typeof byDay !== 'object' || Array.isArray(byDay)) return null;
    const entries = Object.entries(byDay);
    if (entries.some(([day, count]) => !nlStatsDateValid(day) || !validCount(count))) return null;
    if (entries.reduce((sum, [, count]) => sum + count, 0) > total) return null;
    return { total, byDay };
  } catch (error) {
    return null;
  }
}

async function nlLoadStatsProgress() {
  try {
    const db = nlDb();
    if (!db) return null;
    if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) return null;
    const read = db.ref('stats').once('value');
    const stats = await (typeof nlNetworkDeadline === 'function' ? nlNetworkDeadline(read) : read);
    const raw = stats.val() || {};
    const records = Object.entries(raw).filter(([, node]) => node && typeof node === 'object' && !Array.isArray(node));
    const replaced = new Set(records.map(([key, node]) => node.previousKey !== key ? node.previousKey : null).filter(Boolean));
    return records.filter(([key]) => !replaced.has(key))
      .map(([, node]) => node);
  } catch (error) {
    return null;
  }
}

function nlLoadStats() {
  nlRenderStats();
  if (!nlStatsOpen()) return;
  if (!(typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase()) && !_nlStatsAccountsLoad) {
    _nlStatsAccountsLoad = nlLoadStatsAccounts().then((accounts) => {
      _nlStatsAccounts = accounts;
      nlRenderStats();
    }).finally(() => { _nlStatsAccountsLoad = null; });
  }
  if (!_nlStatsProgressLoad) {
    _nlStatsProgressLoad = nlLoadStatsProgress().then((nodes) => {
      _nlStatsNodes = nodes;
      nlRenderStats();
    }).finally(() => { _nlStatsProgressLoad = null; });
  }
  return Promise.all([_nlStatsAccountsLoad, _nlStatsProgressLoad]);
}

/* ============================== Challenges: Zuteilung melden ============================== */

let _nlLiveSig = '';
window.challengeLiveCounts = {};

/** Meldet, welche Challenge heute und diese Woche bei mir liegt. Admins sehen daraus, was gerade läuft. */
function nlReportChallenges() {
  const db = nlDb();
  const assign = state.challengeAssign;
  if (!db || !assign || !state.name) return;
  const day = getTodayStr();
  const week = getWeekKey();
  const slots = [
    ['daily', day],
    ['modulDaily', day],
    ['weekly', week],
    ['modulWeekly', week]
  ];
  const sig = [day, week].concat(slots.map(([slot]) => assign[slot + 'Id'] || '')).join('|');
  if (sig === _nlLiveSig) return;
  _nlLiveSig = sig;
  const me = nlKey(state.name);
  const updates = {};
  slots.forEach(([slot, period]) => {
    const id = assign[slot + 'Id'];
    updates['challengeLive/' + period + '/' + slot + '/' + me] = id && /^[A-Za-z0-9_-]{1,40}$/.test(id) ? id : null;
  });
  db.ref().update(updates).catch(() => {});
}

async function nlLoadChallengeLive() {
  const db = nlDb();
  if (!db || !nlAdmin()) return;
  const day = getTodayStr();
  const week = getWeekKey();
  try {
    const snap = await db.ref('challengeLive').once('value');
    const raw = snap.val() || {};
    const counts = {};
    [
      [day, 'day'],
      [week, 'week']
    ].forEach(([period, kind]) => {
      const slots = raw[period] || {};
      Object.keys(slots).forEach((slot) => {
        Object.values(slots[slot] || {}).forEach((id) => {
          if (!counts[id]) counts[id] = { day: 0, week: 0 };
          counts[id][kind]++;
        });
      });
    });
    window.challengeLiveCounts = counts;
    // Abgelaufene Tage und Wochen wegräumen.
    const stale = {};
    Object.keys(raw).forEach((period) => {
      if (period !== day && period !== week) stale['challengeLive/' + period] = null;
    });
    if (Object.keys(stale).length) db.ref().update(stale).catch(() => {});
  } catch (error) {
    window.challengeLiveCounts = {};
  }
  if (typeof renderChallengeAdminList === 'function') renderChallengeAdminList();
}

/* ============================== Adminansicht, Tabs, Start ============================== */

function nlAdminChanged() {
  const admin = nlAdmin();
  const adminView = nlAdminView();
  nlSyncRarityPublisher(adminView);
  const preview = admin && !!state.adminPreview;
  document.body.classList.toggle('admin-on', adminView);
  document.body.classList.toggle('admin-preview', preview);
  const adminNav = document.getElementById('adminNavRow');
  if (adminNav) adminNav.hidden = !adminView;
  const timelineTab = document.getElementById('timelineTabBtn');
  if (timelineTab) timelineTab.hidden = !adminView;
  if (!adminView && isAdminTabOpen()) {
    switchTab('code', document.getElementById('codesTabBtn'));
  }
  if (document.body.classList.contains('kiosk-open')) placeKioskPreview();
  const toggle = document.getElementById('adminViewToggle');
  if (toggle) {
    // Das Auge steht in der Kopfzeile. Gedrückt heißt: Azubi-Ansicht ist an.
    toggle.hidden = !admin;
    toggle.title = preview ? 'Zurück zur Adminansicht' : 'Azubi-Ansicht einschalten';
    toggle.setAttribute('aria-pressed', String(preview));
  }
  const adminGroup = document.getElementById('userMenuAdmin');
  if (adminGroup) adminGroup.hidden = !adminView;
  if (!adminView) {
    nlDropBadgeAdmin();
    closeModal('adminUserDetailModal');
    document.getElementById('adminDetailContent')?.replaceChildren();
    if (typeof nlClearCustomRewardHistories === 'function') nlClearCustomRewardHistories();
    else nlClearRewardAdmin();
    if (typeof closeCustomRewardCode === 'function') closeCustomRewardCode({ returnToOrigin: false });
    if (typeof clearAdminUserEditor === 'function') clearAdminUserEditor();
  }
  if (typeof syncLeaderboardProfileView === 'function') syncLeaderboardProfileView();
  if (typeof initLiveLeaderboard === 'function') initLiveLeaderboard();
  if (typeof renderLiveLeaderboard === 'function') renderLiveLeaderboard();
  const pill = document.getElementById('adminModePill');
  if (pill) {
    pill.hidden = !admin;
    pill.title = preview ? 'Admin-Modus ist an und die Azubi-Ansicht ist aktiv.' : 'Admin-Modus ist an. Klicken öffnet das Menü.';
  }
  ['badgeGear', 'newsGear', 'endspurtGear', 'codeGear', 'lbGear'].forEach((id) => {
    const gear = document.getElementById(id);
    if (gear) gear.hidden = !adminView;
  });
  if (typeof updateKioskGear === 'function') updateKioskGear();
  if (typeof renderChallenges === 'function') renderChallenges();
  nlRenderTimeline();
  if (document.getElementById('tab-badges')?.classList.contains('active')) renderBadges();
  if (document.getElementById('tab-achievements')?.classList.contains('active')) renderAchievements();
  if (document.getElementById('tab-endspurt')?.classList.contains('active')) {
    if (nlEndspurtOpen()) nlRenderEndspurt();
    else switchTab('code', document.getElementById('codesTabBtn'));
  }
  if (document.getElementById('tab-stats')?.classList.contains('active')) nlLoadStats();
  nlRenderExtras();
  nlAdminUnlockKiosk();
}

/** Zahnrad auf einer Seite ohne eigenen Editor: springt zum passenden Bereich der Admin-Konsole. */
function nlAdminJump(pane) {
  if (!nlAdminView()) return;
  switchTab('admin', document.getElementById('adminTabBtn'));
  const button = Array.from(document.querySelectorAll('.admin-sub')).find((item) =>
    (item.getAttribute('onclick') || '').includes("'" + pane + "'")
  );
  showAdminPane(pane, button || null);
}

/* ============================== Menü in der Kopfzeile ============================== */

function closeUserMenu() {
  const menu = document.getElementById('userMenu');
  if (!menu || menu.hidden) return false;
  menu.hidden = true;
  document.getElementById('userMenuBtn')?.setAttribute('aria-expanded', 'false');
  return true;
}

function toggleUserMenu(event) {
  if (event) event.stopPropagation();
  const menu = document.getElementById('userMenu');
  if (!menu) return;
  if (closeUserMenu()) return;
  menu.hidden = false;
  document.getElementById('userMenuBtn')?.setAttribute('aria-expanded', 'true');
}

/** Läuft bei jedem Hauptrender: Boost-Hinweis, Tab-Schlösser, Teilen-Knöpfe. */
function nlRenderExtras() {
  // Auch hier, falls der Stand erst nach dem Start geladen wurde (Anmeldung, Backup).
  nlMigrateEndspurt();
  nlRenderBoost();
  const statsLock = document.getElementById('statsTabLock');
  const statsAllowed = nlStatsOpen();
  if (statsLock) statsLock.textContent = statsAllowed ? '' : ' 🔒';
  if (document.getElementById('tab-stats')?.classList.contains('active')) {
    const statsOpen = document.getElementById('statsOpen');
    if (statsOpen && statsOpen.hidden === statsAllowed) nlLoadStats();
  }
  const endspurtBtn = document.getElementById('endspurtTabBtn');
  if (endspurtBtn) endspurtBtn.style.display = nlEndspurtOpen() ? '' : 'none';
  nlRenderShareButtons();
}

const _nlSwitchTabBase = window.switchTab;
window.switchTab = function (id, btn) {
  if (id === 'endspurt' && !nlEndspurtOpen()) return;
  _nlSwitchTabBase(id, btn);
  if (id === 'stats') {
    nlStatsRestart();
    nlLoadStats();
  }
  if (id === 'endspurt') nlRenderEndspurt();
  if (id === 'social') {
    nlRenderShareButtons();
    nlRefreshAccountSocial();
  }
  if (id === 'kiosk') nlAdminUnlockKiosk();
};

const _nlShowAdminPaneBase = showAdminPane;
showAdminPane = function (id, button) {
  if (!nlAdminView()) return;
  _nlShowAdminPaneBase(id, button);
  if (id === 'boost') nlRenderBoostAdmin();
  if (id === 'rewards') {
    nlRenderRewardSets();
    nlLoadRewards();
  }
};

const _nlLevelUpBase = _showLevelUpModalNow;
_showLevelUpModalNow = function (ranks) {
  window._nlLastRanks = ranks;
  resetProgressShare('levelupShareBtn');
  _nlLevelUpBase(ranks);
};

const _nlOpenSettingsBase = openSettings;
openSettings = function () {
  _nlOpenSettingsBase.apply(this, arguments);
  const toggle = document.getElementById('shareKioskToggle');
  if (toggle && !toggle.disabled) toggle.checked = nlX().shareKiosk !== false;
};

const _nlOpenChallengeAdminBase = typeof openChallengeAdmin === 'function' ? openChallengeAdmin : null;
if (_nlOpenChallengeAdminBase) {
  openChallengeAdmin = function () {
    _nlOpenChallengeAdminBase();
    nlLoadChallengeLive();
  };
}

/** Beim vollständigen Zurücksetzen auch die eigenen Statistikzahlen entfernen. */
const _nlConfirmResetBase = confirmResetAll;
confirmResetAll = async function () {
  const key = (state.x && state.x.statsKey) || '';
  const db = nlDb();
  if (db && /^[a-z0-9]{16}$/.test(key)) await db.ref('stats/' + key).remove().catch(() => {});
  return _nlConfirmResetBase.apply(this, arguments);
};

let _nlStarted = false;
function nlInitExtras() {
  nlMigrateEndspurt();
  nlAdminChanged();
  if (state.name) nlQueueStats();
  if (_nlStarted) return;
  const db = nlDb();
  if (!db) return;
  _nlStarted = true;
  db.ref('config/rarity').on('value', (snapshot) => {
    liveRarityAggregate = snapshot.val();
    renderVitrine();
    if (document.getElementById('tab-badges')?.classList.contains('active')) renderBadges();
    if (document.getElementById('tab-achievements')?.classList.contains('active')) renderAchievements();
    renderLiveLeaderboard();
  }, () => {});
  fetch('/api/badge-defaults', { cache: 'no-store' }).then(async (response) => {
    if (!response.ok) return;
    const data = await response.json();
    _nlBadgeDefaultHashes = Object.fromEntries(Object.entries(data.hashes || {}).filter(([, hash]) => /^[a-f0-9]{64}$/.test(hash)));
    nlApplyBadgeSettings();
    if (document.getElementById('tab-badges')?.classList.contains('active')) renderBadges();
    if (nlAdminView()) nlRefreshBadgeEditor();
  }).catch(() => {});
  db.ref('badgeSettings').on('value', (snap) => {
    const raw = snap.val() || {};
    _nlBadgeSettings = Object.assign({}, nlLegacySettings(raw), raw);
    Object.keys(_nlBadgeSettings).forEach((key) => {
      if (key.indexOf('code:') === 0) delete _nlBadgeSettings[key];
    });
    nlApplyBadgeSettings();
    if (document.getElementById('tab-badges')?.classList.contains('active')) renderBadges();
    nlRenderAdminBadges();
    if (!document.getElementById('badgeEditorModal')?.classList.contains('hidden')) {
      nlRenderBadgeList();
      if (!nlFormDirty()) nlRenderBadgeForm();
      else nlRenderSingles();
    }
  });
  db.ref('config/boost').on('value', (snap) => {
    const raw = snap.val() || {};
    _nlBoost = { xp: nlFactor(raw.xp === undefined ? 1 : raw.xp), kohle: nlFactor(raw.kohle === undefined ? 1 : raw.kohle), label: nlClip(raw.label, 60) };
    nlRenderBoostAdmin();
  });
  db.ref('endspurt/items').on('value', (snap) => {
    _nlEndspurtRemote = snap.val();
    if (document.getElementById('tab-endspurt')?.classList.contains('active')) nlRenderEndspurt();
  });
}

/** Name aus der ersten Fassung. app.js ruft ihn beim Start und nach dem Onboarding. */
function initBadgeSettings() {
  nlInitExtras();
}

document.addEventListener('DOMContentLoaded', () => {
  // Enter und Leertaste in den Editoren nicht an den globalen Modal-Handler geben, der das Fenster schließt.
  ['badgeEditorModal', 'newsEditorModal', 'endspurtEditorModal'].forEach((id) => {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') event.stopPropagation();
    });
  });
  // Menü in der Kopfzeile: schließt nach einer Auswahl, bei Klick daneben und mit Escape.
  const more = document.getElementById('appNavMore');
  document.addEventListener('click', (event) => {
    const inMenu = event.target.closest && event.target.closest('#userMenu');
    if (!inMenu || event.target.closest('.user-menu-item')) closeUserMenu();
    if (more?.open && !more.contains(event.target)) more.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (more?.open) {
      more.open = false;
      if (more.contains(event.target)) more.querySelector('summary')?.focus();
    }
    if (closeUserMenu()) document.getElementById('userMenuBtn')?.focus();
  });
  nlApplyBadgeSettings();
});
