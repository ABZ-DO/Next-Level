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
  { bid: 'b_toilette', xp: 50, emoji: '🚽', name: 'Stilles Örtchen', desc: 'Nimm an der Toilettenumfrage teil.', secret: false }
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
    noCode: !!entry.noCode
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
let _nlBadgeAdminBound = false;
let _nlBadgeAdminLoaded = false;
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
  if (typeof set.xp === 'number') code.xp = Math.max(0, Math.min(5000, Math.trunc(set.xp)));
  if (typeof set.kohle === 'number') code.kohle = Math.max(0, Math.min(5000, Math.trunc(set.kohle)));
  if (typeof set.secret === 'boolean') code.secret = set.secret;
  if (set.permaOff) code.hash = 'off:' + code.bid;
  else if (/^[a-f0-9]{64}$/.test(set.permaHash || '')) code.hash = set.permaHash;
  if (!code.msg) code.msg = code.badge.emoji + ' ' + code.badge.name + '!';
  return code;
}

/** CODES aus Auslieferungsstand und Einstellungen neu aufbauen. Die Galerie liest danach wie bisher. */
function nlApplyBadgeSettings() {
  const settings = _nlBadgeSettings || {};
  const next = [];
  NL_BASE_CODES.forEach((base) => {
    const set = settings[base.bid] || {};
    if (set.deleted) return;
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
      ((code.bid && owned.bid === code.bid) ||
        owned.name === code.badge.name ||
        (code.badge.nameFemale && owned.name === code.badge.nameFemale))
  );
}

/** Abzeichen ohne Codeeingabe vergeben, etwa nach fünf Zusatzaufgaben oder am Ende des Endspurts. */
function nlGrantBadge(bid) {
  const code = CODES.find((entry) => entry.bid === bid);
  if (!code || !code.badge || nlBadgeOwned(code)) return false;
  const gained = awardXp(code.xp, code.kohle === undefined || code.kohle === null ? undefined : { kohle: code.kohle });
  const ts = Date.now();
  state.unlockedBadges.push({ emoji: code.badge.emoji, name: code.badge.name, desc: code.badge.desc, bid: code.bid, ts });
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

function nlAfterBadge(found) {
  if (found && found.countTo && found.badge) nlCountBadge(found);
}

/** Einmalcode für ein Abzeichen, das man schon hat: zählt weiter und gibt die Belohnung erneut. */
function nlRepeatBadge(code, fb, input) {
  const gained = awardXp(code.xp, code.kohle === undefined || code.kohle === null ? undefined : { kohle: code.kohle });
  addLogbuchEntry({
    type: 'badge',
    icon: code.badge.emoji,
    typeLabel: 'Abzeichen (erneut)',
    title: code.badge.name,
    reward: rewardLabel(gained.xp, gained.kohle),
    desc: code.badge.desc,
    ts: Date.now()
  });
  nlCountBadge(code);
  const count = (nlX().counts || {})[code.bid] || 0;
  nlFeedback(fb, 'success', code.badge.emoji + ' ' + code.badge.name + ' zum ' + count + '. Mal: ' + rewardLabel(gained.xp, gained.kohle));
  if (input) input.value = '';
  const newAchs = checkAchievements();
  const ranks = checkRankUp();
  saveState();
  render();
  scheduleModals(ranks, newAchs);
  if (!_modalBusy) processModalQueue();
}

async function nlRedeemSingle(id, hash, entry, fb, input) {
  const code = CODES.find((item) => item.bid === id);
  if (!code || !code.badge) return nlFeedback(fb, 'error', '❌ Dieses Abzeichen gibt es nicht mehr.');
  if (entry.used) return nlFeedback(fb, 'error', '⚠️ Dieser Einmalcode wurde schon eingelöst.');
  const owned = nlBadgeOwned(code);
  if (owned && !code.countTo) return nlFeedback(fb, 'error', '⚠️ Dieses Abzeichen hast du schon.');
  const who = state.name || '';
  let ok = false;
  try {
    const result = await nlDb()
      .ref('badgeSettings/' + id + '/single/' + hash)
      .transaction((current) => {
        if (current === null) return current;
        if (current.used) return undefined;
        return Object.assign({}, current, { used: true, usedBy: who, usedAt: Date.now() });
      });
    const value = result.snapshot && result.snapshot.val();
    ok = !!(result.committed && value && value.used && value.usedBy === who);
  } catch (error) {
    return nlFeedback(fb, 'error', '❌ Der Code ließ sich gerade nicht prüfen. Versuch es gleich noch einmal.');
  }
  if (!ok) return nlFeedback(fb, 'error', '⚠️ Dieser Einmalcode wurde schon eingelöst.');
  if (owned) return nlRepeatBadge(code, fb, input);
  processCode({ ...code, hash }, input, fb);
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
    nlRedeemSingle(ids[i], hash, single[hash], fb, input);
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
    return { id: base.bid, code: merged, deleted: !!set.deleted, custom: false, adminOnly: !!base.adminOnly };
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
function nlBindBadgeAdmin() {
  const db = nlDb();
  if (!db || _nlBadgeAdminBound || !nlAdmin()) return;
  _nlBadgeAdminBound = true;
  db.ref('badgeAdmin').on('value', (snap) => {
    if (!nlAdmin()) return;
    _nlBadgeAdmin = snap.val() || {};
    _nlBadgeAdminLoaded = true;
    nlRenderAdminBadges();
    if (!document.getElementById('badgeEditorModal')?.classList.contains('hidden')) {
      nlRenderBadgeList();
      if (!nlFormDirty()) nlRenderBadgeForm();
      else nlRenderSingles();
    }
  });
  nlMoveLegacyBadgeNodes();
}

/** Beim Ende des Adminmodus: Klartext-Codes aus dem Speicher und von der Seite nehmen. */
function nlDropBadgeAdmin() {
  if (_nlBadgeAdminBound) {
    const db = nlDb();
    if (db) db.ref('badgeAdmin').off();
  }
  _nlBadgeAdminBound = false;
  _nlBadgeAdminLoaded = false;
  _nlBadgeAdmin = {};
  const list = document.getElementById('adminCodeList');
  if (list) list.innerHTML = '';
  const form = document.getElementById('beForm');
  if (form) form.innerHTML = '';
  _nlEditId = '';
}

/** Öffnet die Abzeichen-Einstellungen. Mit Kennung steht das Abzeichen gleich zum Bearbeiten bereit. */
function openBadgeEditor(id) {
  if (!nlAdmin()) return;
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
  if (!nlAdmin()) return;
  openBadgeEditor();
  nlNewBadge();
}

/** Admin › Abzeichen & Codes: alle Abzeichen mit Werten und Klartext-Code. „Bearbeiten“ öffnet die Einstellungen als Fenster. */
function nlRenderAdminBadges() {
  const el = document.getElementById('adminCodeList');
  if (!el || !nlAdmin()) return;
  nlBindBadgeAdmin();
  const settings = _nlBadgeSettings || {};
  const admin = _nlBadgeAdmin || {};
  const query = (document.getElementById('adminCodeSearch')?.value || '').trim().toLowerCase();
  const items = nlEditorBadges().filter((item) => {
    if (!query) return true;
    const plain = (admin[item.id] || {}).permacode || '';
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
    const base = nlBaseBadge(item.id);
    const plain = (admin[item.id] || {}).permacode || '';
    const builtIn = !!(base && !/^off:/.test(base.hash));
    let codeCell;
    if (set.permaOff) codeCell = '<span class="ab-none">abgeschaltet</span>';
    else if (plain) codeCell = `<button type="button" class="ab-code" onclick="nlCopy(this.textContent)" title="Klicken kopiert den Code">${nlEsc(plain)}</button>`;
    else if (!_nlBadgeAdminLoaded) codeCell = '<span class="ab-none">lädt…</span>';
    else if (builtIn && !set.permaHash) codeCell = '<span class="ab-none" title="Der eingebaute Code gilt. Sein Klartext ist nicht hinterlegt. Über „Bearbeiten“ kannst du einen neuen setzen.">Klartext fehlt</span>';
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
  _nlEditId = id;
  _nlEditNew = false;
  _nlShowSingles = false;
  nlRenderBadgeList();
  nlRenderBadgeForm();
}

function nlNewBadge() {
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
  if (!form) return;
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
  const admin = (_nlBadgeAdmin || {})[id] || {};
  const perma = admin.permacode || '';
  const builtIn = !!(base && !/^off:/.test(base.hash));
  const autoKohle = kohleFromXp(code.xp);
  const hasKohle = typeof code.kohle === 'number';
  let permaHint = 'Mehrfach verwendbar. Groß- und Kleinschreibung zählt.';
  if (set.permaOff) permaHint = 'Der Permacode ist abgeschaltet. Dieses Abzeichen gibt es nur über Einmalcodes.';
  else if (!perma && builtIn && !set.permaHash) permaHint = 'Der eingebaute Code gilt weiter. Sein Klartext ist hier nicht hinterlegt. Ein neuer Eintrag ersetzt ihn.';
  else if (!perma && base && base.noCode) permaHint = 'Dieses Abzeichen vergibt das Spiel selbst. Ein Permacode ist möglich, aber nicht nötig.';
  else if (!perma) permaHint = 'Noch kein Permacode gesetzt. Ohne Code lässt sich das Abzeichen nur über Einmalcodes freischalten.';
  const orig = (value) => ` data-orig="${nlEsc(value)}"`;
  const overridden = !!base && ['name', 'desc', 'emoji', 'xp', 'kohle', 'secret'].some((key) => set[key] !== undefined && set[key] !== null);
  form.innerHTML =
    `<div class="be-head"><h4>${_nlEditNew ? 'Neues Abzeichen' : nlEsc(code.badge.emoji + ' ' + code.badge.name)}</h4>` +
    (set.deleted ? '<span class="be-tag off">gelöscht</span>' : '') +
    `</div>` +
    `<div class="be-grid">` +
    `<label class="be-field be-small"><span>Emoji</span><input class="field-input" id="beEmoji" maxlength="8" value="${nlEsc(code.badge.emoji)}"${orig(code.badge.emoji)} /></label>` +
    `<label class="be-field"><span>Name</span><input class="field-input" id="beName" maxlength="80" value="${nlEsc(code.badge.name)}"${orig(code.badge.name)} /></label>` +
    `</div>` +
    `<label class="be-field"><span>Beschreibung</span><textarea class="field-input" id="beDesc" maxlength="240" rows="2"${orig(code.badge.desc || '')}>${nlEsc(code.badge.desc || '')}</textarea></label>` +
    `<div class="be-grid">` +
    `<label class="be-field"><span>XP</span><input class="field-input" id="beXp" type="number" min="0" max="5000" value="${code.xp}"${orig(code.xp)} oninput="nlBadgeKohleHint()" /></label>` +
    `<label class="be-field"><span>Kohle</span><input class="field-input" id="beKohle" type="number" min="0" max="5000" placeholder="automatisch: ${autoKohle}" value="${hasKohle ? code.kohle : ''}"${orig(hasKohle ? code.kohle : '')} /></label>` +
    `</div>` +
    `<p class="hint" id="beKohleHint">Feld leer: Kohle rechnet sich aus den XP, 1 Kohle je 10 XP. Eine Zahl legt die Kohle fest, 0 heißt keine Kohle.</p>` +
    `<label class="be-check"><input type="checkbox" id="beSecret" ${code.secret ? 'checked' : ''}${orig(String(!!code.secret))} /> <span class="be-eye">${window.NL_EYE_OFF}</span> Geheimes Abzeichen. In der Galerie steht „???“, bis es freigeschaltet ist.</label>` +
    `<label class="be-field"><span>Permacode</span><input class="field-input be-code" id="bePerma" maxlength="64" autocomplete="off" spellcheck="false" value="${nlEsc(set.permaOff ? '' : perma)}"${orig(set.permaOff ? '' : perma)} placeholder="${_nlEditNew ? 'leer = wird aus dem Namen gebildet' : ''}" /></label>` +
    `<p class="hint">${nlEsc(permaHint)}</p>` +
    `<label class="be-check"><input type="checkbox" id="bePermaOff" ${set.permaOff ? 'checked' : ''}${orig(String(!!set.permaOff))} /> Kein Permacode. Nur Einmalcodes schalten dieses Abzeichen frei.</label>` +
    `<div class="be-actions">` +
    `<button type="button" class="btn btn-gold btn-sm" onclick="nlSaveBadge()">Speichern</button>` +
    (overridden && !_nlEditNew ? `<button type="button" class="btn btn-ghost btn-sm" onclick="nlResetBadge()">Auf Auslieferungsstand</button>` : '') +
    (_nlEditNew
      ? `<button type="button" class="btn btn-ghost btn-sm" onclick="nlEditBadge('')">Verwerfen</button>`
      : set.deleted
        ? `<button type="button" class="btn btn-ghost btn-sm" onclick="nlRestoreBadge()">Wiederherstellen</button>`
        : `<button type="button" class="btn btn-danger btn-sm" onclick="nlDeleteBadge()">Abzeichen löschen</button>`) +
    `</div>` +
    (_nlEditNew ? '' : `<div class="be-singles" id="beSingles"></div>`);
  nlRenderSingles();
}

function nlBadgeKohleHint() {
  const xp = Math.max(0, Math.trunc(Number(document.getElementById('beXp')?.value) || 0));
  const field = document.getElementById('beKohle');
  if (field) field.placeholder = 'automatisch: ' + kohleFromXp(xp);
}

function nlRenderSingles() {
  const box = document.getElementById('beSingles');
  if (!box || !_nlEditId) return;
  const id = _nlEditId;
  const single = ((_nlBadgeSettings || {})[id] || {}).single || {};
  const plain = ((_nlBadgeAdmin || {})[id] || {}).single || {};
  const rows = Object.keys(single)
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

async function nlSaveBadge() {
  if (!nlAdmin() || !_nlEditId) return;
  const db = nlDb();
  if (!db) return showToast('Firebase ist nicht erreichbar.');
  const id = _nlEditId;
  const base = nlBaseBadge(id);
  const name = nlClip(document.getElementById('beName').value, 80);
  if (!name) return showToast('Das Abzeichen braucht einen Namen.');
  const emoji = NLSecurity.safeEmoji(document.getElementById('beEmoji').value) || '🏅';
  const desc = nlClip(document.getElementById('beDesc').value, 240);
  const xp = Math.max(0, Math.min(5000, Math.trunc(Number(document.getElementById('beXp').value) || 0)));
  const kohleRaw = document.getElementById('beKohle').value.trim();
  const kohle = kohleRaw === '' ? null : Math.max(0, Math.min(5000, Math.trunc(Number(kohleRaw) || 0)));
  const secret = document.getElementById('beSecret').checked;
  let permaOff = document.getElementById('bePermaOff').checked;
  let perma = document.getElementById('bePerma').value.trim().slice(0, 64);
  const previous = ((_nlBadgeAdmin || {})[id] || {}).permacode || '';
  if (_nlEditNew && !perma && !permaOff) perma = nlCodeSlug(name);
  if (!permaOff && !perma && previous) permaOff = true;
  const reservedWord = /^(LVL|PRESTIGE|ENDSPURT)$/i.test(perma) || /^(DLY-|WKL-|BONUS-)/i.test(perma) || /^NL[A-F0-9]{8}$/i.test(perma);
  if (perma && reservedWord) return showToast('Dieser Code ist für eine andere Funktion vergeben.');
  const pub = { name, desc, emoji, xp, kohle, secret, permaOff: permaOff ? true : null };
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
  let adminCode = null;
  if (permaOff) {
    pub.permaHash = null;
  } else if (perma) {
    const hash = NLSecurity.sha256(perma);
    if (nlReservedHashes(id).has(hash)) return showToast('Diesen Code nutzt schon ein anderes Abzeichen.');
    pub.permaHash = base && hash === base.hash ? null : hash;
    adminCode = perma;
  }
  const updates = {};
  Object.keys(pub).forEach((key) => {
    updates['badgeSettings/' + id + '/' + key] = pub[key];
  });
  updates['badgeAdmin/' + id + '/permacode'] = adminCode;
  try {
    await db.ref().update(updates);
    _nlEditNew = false;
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
  if (!nlAdmin() || !_nlEditId) return;
  const id = _nlEditId;
  const base = nlBaseBadge(id);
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
  if (!nlAdmin() || !_nlEditId) return;
  const id = _nlEditId;
  const count = Math.max(1, Math.min(20, Math.trunc(Number(document.getElementById('beSingleCount')?.value) || 1)));
  const label = (document.getElementById('beName')?.value || 'ABZ').trim();
  const prefix = (nlCodeSlug(label).slice(0, 4) || 'ABZ') + '-';
  const updates = {};
  for (let i = 0; i < count; i++) {
    const code = prefix + nlRandom(8);
    const hash = NLSecurity.sha256(code);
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
  const entry = nlKioskTitle(id);
  if (!entry) return '';
  return state.gender === 'male' ? entry.title.male : entry.title.female;
}

/** Nach dem Speichern im Kiosk: hat sich der Titel-Slot geändert, wird der Titel aktiv oder abgelegt. */
function nlAfterAvatarSave(before, after) {
  if (before === after) return;
  if (after && NL_KIOSK_TITLES[after]) setActiveTitle(after);
  else if (state.activeTitle && NL_KIOSK_TITLES[state.activeTitle]) setActiveTitle('');
}

function nlAfterPurchase(item, paid) {
  nlTrackSpent(paid);
  if (nlX().shareKiosk === false) return;
  shareSocial('🛍️ Neu aus dem Kiosk: ' + item.name, 'kiosk');
}

function nlSetShareKiosk(on) {
  nlX().shareKiosk = !!on;
  saveState();
}

/** Admins haben alle Bereiche offen. Der Kiosk hängt am Konto, daher schaltet der Kontoserver frei. */
let _nlKioskUnlockAsked = false;
async function nlAdminUnlockKiosk() {
  if (!nlAdminView() || !state.name || _nlKioskUnlockAsked) return;
  if (typeof isKioskUnlocked !== 'function' || isKioskUnlocked()) return;
  if (typeof kioskAccount === 'undefined' || !kioskAccount) return;
  _nlKioskUnlockAsked = true;
  try {
    const response = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-nl-request': '1', 'x-nl-admin': '1' },
      credentials: 'same-origin',
      body: JSON.stringify({ name: state.name, unlockKiosk: true })
    });
    if (!response.ok) throw new Error('ADMIN');
    applyKioskAccount(await kioskApi('/api/me/kiosk', 'GET'));
  } catch (error) {
    _nlKioskUnlockAsked = false;
  }
}

/* ============================== Social und News ============================== */

const NL_REACTIONS = ['♥️', '👍', '🎉', '🔥', '😂', '👏'];
let _nlSocial = {};
let _nlNews = {};
let _nlNewsEditKey = '';

function nlPostKey() {
  return Date.now().toString(36) + nlRandom(4, 'abcdefghijklmnopqrstuvwxyz0123456789');
}

function shareSocial(text, kind) {
  const db = nlDb();
  if (!state.name || !db) return Promise.resolve(false);
  return db
    .ref('social/' + nlPostKey())
    .set({ name: state.name, text: String(text || '').slice(0, 160), kind: kind || 'share', ts: Date.now() })
    .then(() => true)
    .catch(() => {
      showToast('Das konnte nicht geteilt werden.');
      return false;
    });
}

/** Streak, XP und Prestige gehen je einmal am Tag in den Feed. */
function nlShareOnce(type, text) {
  const x = nlX();
  if (!x.shares) x.shares = {};
  const today = nlDateKey();
  if (x.shares[type] === today) {
    showToast('Das hast du heute schon geteilt. Morgen geht es wieder.');
    return;
  }
  x.shares[type] = today;
  saveState();
  nlRenderShareButtons();
  shareSocial(text, type).then((ok) => {
    if (ok) return showToast('Geteilt.');
    delete x.shares[type];
    saveState();
    nlRenderShareButtons();
  });
}

function shareMyStreak() {
  nlShareOnce('streak', '🔥 Streak: ' + (state.streakFactor || 0) + ' Tage.');
}
function shareMyXp() {
  nlShareOnce('xp', '⚡ Gesamt-XP: ' + nlNum(state.totalXP || state.xp || 0));
}
function shareMyPrestige() {
  const rank = getCurrentRank();
  nlShareOnce('prestige', '✦ Prestige ' + (state.prestige || 0) + ' · Rang: ' + rank.icon + ' ' + rank.name);
}

/** Die drei Teilen-Knöpfe zeigen gleich den Wert, der in den Feed geht. */
function nlRenderShareButtons() {
  const shares = nlX().shares || {};
  const today = nlDateKey();
  const rank = getCurrentRank();
  const days = state.streakFactor || 0;
  [
    ['shareStreakBtn', 'streak', '🔥', 'Streak', days + (days === 1 ? ' Tag' : ' Tage')],
    ['shareXpBtn', 'xp', '⚡', 'Gesamt-XP', nlNum(state.totalXP || state.xp || 0) + ' XP'],
    ['sharePrestigeBtn', 'prestige', rank.icon, 'Rang', rank.name + (state.prestige ? ' · Prestige ' + state.prestige : '')]
  ].forEach(([id, type, emoji, label, value]) => {
    const button = document.getElementById(id);
    if (!button) return;
    const done = shares[type] === today;
    button.disabled = done || !state.name;
    button.classList.toggle('done', done);
    button.innerHTML =
      `<span class="share-chip-emoji" aria-hidden="true">${nlEsc(emoji)}</span>` +
      `<span class="share-chip-text"><b>${nlEsc(label)}${done ? ' ✓' : ''}</b><small>${nlEsc(done ? 'heute geteilt' : value)}</small></span>`;
    button.title = done ? 'Heute schon geteilt. Morgen wieder.' : label + ' teilen. Geht einmal am Tag.';
  });
  const lead = document.getElementById('socialComposerLead');
  if (lead) lead.textContent = state.name ? 'Was gibt’s Neues bei dir, ' + state.name + '?' : 'Melde dich an, dann kannst du teilen.';
  const face = document.getElementById('socialMeFace');
  if (face && state.name) nlFillFace(face, state.name);
}

function shareModalProgress() {
  const icon = document.getElementById('achModalIcon')?.textContent || '⭐';
  const title = document.getElementById('achModalTitle')?.textContent || 'Fortschritt';
  shareSocial(icon + ' ' + title, 'unlock').then((ok) => ok && showToast('Geteilt.'));
  closeAchievementModal();
}

function shareLevelUp() {
  const ranks = window._nlLastRanks || [];
  const rank = ranks[ranks.length - 1] || getCurrentRank();
  const button = document.getElementById('levelupShareBtn');
  if (button) button.disabled = true;
  shareSocial('🎉 Neuer Rang: ' + rank.icon + ' ' + rank.name, 'rank').then((ok) => {
    if (ok) showToast('Rang-Aufstieg geteilt.');
    else if (button) button.disabled = false;
  });
}

function sharePrestigeUp() {
  const pc = getPrestigeConfig(state.prestige);
  const button = document.getElementById('prestigeShareBtn');
  if (button) button.disabled = true;
  shareSocial('✨ Prestige-Aufstieg: ' + pc.label, 'prestige-up').then((ok) => {
    if (ok) showToast('Prestige-Aufstieg geteilt.');
    else if (button) button.disabled = false;
  });
}

/** Eine Reaktion je Person und Beitrag. Dasselbe Emoji noch einmal nimmt sie zurück. */
async function reactSocial(key, index) {
  const db = nlDb();
  const emoji = NL_REACTIONS[index];
  if (!db || !state.name || !emoji || !/^[A-Za-z0-9_-]{1,40}$/.test(key)) return;
  const me = nlKey(state.name);
  const post = (_nlSocial || {})[key] || {};
  const mine = (post.reactions || {})[me] || ((post.hearts || {})[state.name] ? '♥️' : '');
  const updates = {};
  updates['social/' + key + '/reactions/' + me] = mine === emoji ? null : emoji;
  if ((post.hearts || {})[state.name]) updates['social/' + key + '/hearts/' + nlKey(state.name)] = null;
  try {
    await db.ref().update(updates);
  } catch (error) {
    showToast('Die Reaktion wurde nicht gespeichert.');
  }
}

async function deleteSocialPost(key) {
  const post = (_nlSocial || {})[key];
  if (!post || !/^[A-Za-z0-9_-]{1,40}$/.test(key)) return;
  if (post.name !== state.name && !nlAdminView()) return;
  if (!confirm('Diesen Beitrag löschen?')) return;
  await nlDb().ref('social/' + key).remove().catch(() => showToast('Der Beitrag wurde nicht gelöscht.'));
}

/* Der Feed: Gesichter, Ränge und Zeiten kommen dazu, damit man sieht, wer hier gerade etwas feiert. */

let _nlFeedFilter = 'all';
let _nlFeedKnown = null;
const _nlFeedLoaded = { social: false, news: false };
const NL_FEED_KEY = /^[A-Za-z0-9_-]{1,40}$/;
const NL_FEED_VERBS = {
  streak: 'teilt den Streak',
  xp: 'teilt die Gesamt-XP',
  prestige: 'zeigt Prestige und Rang',
  kiosk: 'war im Kiosk',
  unlock: 'hat etwas freigeschaltet',
  rank: 'ist aufgestiegen',
  'prestige-up': 'hat ein neues Prestige erreicht'
};

function renderSocialFeed(items) {
  _nlSocial = items || {};
  _nlFeedLoaded.social = true;
  nlRenderTimeline();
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
    RANKS_MALE.concat(RANKS_FEMALE).forEach((rank) => (_nlRankIcons[rank.name] = rank.icon));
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
  return `<button type="button" class="feed-name feed-name-link" data-entry="${NLSecurity.packEntry(entry)}" onclick="openUserDetailAny(this)" title="Profil ansehen">${nlEsc(name)}</button>`;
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
function nlReactions(post) {
  const me = state.name ? nlKey(state.name) : '';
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
  if (post.hearts && typeof post.hearts === 'object') {
    Object.keys(post.hearts).forEach((person) => {
      if (!seen.has(nlKey(person))) add('♥️', nlKey(person));
    });
  }
  return { who, mine, total };
}

/** Das Emoji am Anfang eines Beitrags steht groß daneben, der Rest ist der Text. */
function nlSplitLead(text) {
  const match = /^(\S{1,8})\s+([\s\S]+)$/.exec(text);
  if (match && !/[\p{L}\p{N}]/u.test(match[1])) return { emoji: match[1], rest: match[2] };
  return { emoji: '', rest: text };
}

function nlPostHtml(key, post, people, fresh) {
  const own = post.name === state.name;
  const info = nlReactions(post);
  const lead = nlSplitLead(String(post.text));
  const kind = NL_FEED_VERBS[post.kind] ? post.kind : 'share';
  const rank = nlRankOf(post.name, people);
  const names = (list) => list.slice(0, 8).join(', ') + (list.length > 8 ? ' und ' + (list.length - 8) + ' weitere' : '');
  const pills = NL_REACTIONS.map((emoji, index) =>
    info.who[emoji]
      ? `<button type="button" class="react-btn${info.mine === emoji ? ' mine' : ''}" onclick="reactSocial('${key}',${index})" aria-pressed="${info.mine === emoji}" title="${nlEsc(names(info.who[emoji]))}">${emoji}<span>${info.who[emoji].length}</span></button>`
      : ''
  ).join('');
  const picker =
    `<span class="react-add"><button type="button" class="react-btn react-more" onclick="nlTogglePicker(this)" aria-expanded="false" aria-label="Reagieren" title="Reagieren">` +
    (info.total ? '＋' : '🙂 Reagieren') +
    `</button><span class="react-picker">` +
    NL_REACTIONS.map(
      (emoji, index) =>
        `<button type="button" class="react-pick${info.mine === emoji ? ' mine' : ''}" onclick="reactSocial('${key}',${index})" title="${info.mine === emoji ? 'Reaktion zurücknehmen' : 'Reagieren'}">${emoji}</button>`
    ).join('') +
    `</span></span>`;
  const tools =
    own || nlAdminView() ? `<button type="button" class="social-tool" onclick="deleteSocialPost('${key}')" title="Beitrag löschen">🗑️</button>` : '';
  return (
    `<article class="feed-post${own ? ' is-mine' : ''}${fresh ? ' fresh' : ''}" data-kind="${kind}">` +
    nlFaceHtml(post.name, people) +
    `<div class="feed-body"><div class="feed-head">${nlNameHtml(post.name, people)}` +
    (rank ? `<span class="feed-chip">${nlEsc(rank.label)}</span>` : '') +
    (own ? '<span class="feed-chip feed-chip-me">Du</span>' : '') +
    `<span class="feed-time" title="${nlEsc(nlWhen(post.ts))}">${nlEsc(nlAgo(Number(post.ts) || 0))}</span>${tools}</div>` +
    `<div class="feed-verb">${NL_FEED_VERBS[kind] || 'hat etwas geteilt'}</div>` +
    `<div class="feed-quote">${lead.emoji ? `<span class="feed-quote-emoji" aria-hidden="true">${nlEsc(lead.emoji)}</span>` : ''}` +
    `<span class="feed-quote-text">${nlEsc(lead.rest)}</span></div>` +
    `<div class="feed-react">${pills}${picker}</div></div></article>`
  );
}

function renderNewsFeed(items) {
  _nlNews = items || {};
  _nlFeedLoaded.news = true;
  nlRenderTimeline();
}

function nlNewsHtml(key, value, fresh) {
  const tools = nlAdminView()
    ? `<button type="button" class="social-tool" onclick="openNewsEditor('${key}')" title="News bearbeiten">✏️</button>` +
      `<button type="button" class="social-tool" onclick="deleteNews('${key}')" title="News löschen">🗑️</button>`
    : '';
  return (
    `<article class="feed-post feed-news${fresh ? ' fresh' : ''}">` +
    `<div class="social-face social-face-news" aria-hidden="true">📣</div>` +
    `<div class="feed-body"><div class="feed-head"><strong class="feed-name">ABZ-Team</strong>` +
    `<span class="feed-chip feed-chip-news">News</span>` +
    `<span class="feed-time" title="${nlEsc(nlWhen(value.ts))}">${nlEsc(nlAgo(Number(value.ts) || 0))}${value.edited ? ' · bearbeitet' : ''}</span>${tools}</div>` +
    `<p class="news-text">${nlEsc(value.text)}</p></div></article>`
  );
}

/** News und Beiträge in einer Zeitleiste, nach Tagen getrennt. */
function nlRenderTimeline() {
  const feed = document.getElementById('socialFeed');
  if (!feed) return;
  const people = nlPeople();
  const usable = (items, need) =>
    Object.entries(items || {})
      .filter(([key, value]) => NL_FEED_KEY.test(key) && value && typeof value === 'object' && need(value))
      .map(([key, value]) => ({ key, value, ts: Number(value.ts) || 0 }));
  const posts = usable(_nlSocial, (value) => value.name && value.text).map((row) => ({ ...row, type: 'post' }));
  const news = usable(_nlNews, (value) => value.text).map((row) => ({ ...row, type: 'news' }));
  const pick = {
    news,
    posts,
    mine: posts.filter((row) => row.value.name === state.name),
    all: posts.concat(news)
  };
  const rows = (pick[_nlFeedFilter] || pick.all)
    .slice()
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 60);
  const known = _nlFeedKnown;
  let day = null;
  const html = [];
  rows.forEach((row) => {
    const label = nlDayLabel(row.ts);
    if (label !== day) {
      day = label;
      html.push(`<div class="feed-day"><span>${nlEsc(label)}</span></div>`);
    }
    // Neu ist nur, was seit dem letzten Stand dazugekommen ist. Beim ersten Laden blinkt nichts.
    const fresh = !!(known && !known.has(row.type + ':' + row.key));
    html.push(row.type === 'news' ? nlNewsHtml(row.key, row.value, fresh) : nlPostHtml(row.key, row.value, people, fresh));
  });
  const empty = {
    all: 'Noch ist es still hier. Teile oben deinen Streak und mach den Anfang.',
    news: 'Noch keine News.',
    posts: 'Noch hat niemand etwas geteilt. Mach den Anfang.',
    mine: 'Du hast noch nichts geteilt. Oben geht das mit einem Klick.'
  };
  feed.innerHTML = html.length ? html.join('') : `<div class="feed-empty"><span aria-hidden="true">👋</span><p>${empty[_nlFeedFilter] || empty.all}</p></div>`;
  feed.querySelectorAll('[data-face]').forEach((el) => nlFillFace(el, el.getAttribute('data-face'), people));
  if (_nlFeedLoaded.social && _nlFeedLoaded.news) {
    _nlFeedKnown = new Set(posts.concat(news).map((row) => row.type + ':' + row.key));
  }
  document.querySelectorAll('.social-filter').forEach((button) => {
    const on = button.getAttribute('data-feed') === _nlFeedFilter;
    button.classList.toggle('active', on);
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  nlRenderRail(posts, news, people);
}

/** Leiste rechts: was heute los war, der meistgefeierte Beitrag der Woche, wer zuletzt geteilt hat. */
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
    pulse.innerHTML =
      today.length || newsToday
        ? stat(today.length, 'Beitrag', 'Beiträge') +
          stat(reactions, 'Reaktion', 'Reaktionen') +
          stat(active, 'Person dabei', 'Leute dabei') +
          (newsToday ? stat(newsToday, 'News', 'News') : '')
        : '<p class="hint">Heute war hier noch nichts los. Mach den Anfang.</p>';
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
      top.innerHTML =
        `<div class="rail-person">${nlFaceHtml(best.row.value.name, people)}<div class="rail-person-text"><strong>${nlEsc(best.row.value.name)}</strong>` +
        `<span>${nlEsc(best.row.value.text)}</span></div></div>` +
        `<div class="rail-top-count">${nlEsc(used)} · ${best.info.total} ${best.info.total === 1 ? 'Reaktion' : 'Reaktionen'} diese Woche</div>`;
    } else {
      top.textContent = '';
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
    list.innerHTML = recent.length
      ? recent
          .map((row) => {
            const rank = nlRankOf(row.value.name, people);
            return (
              `<div class="rail-person">${nlFaceHtml(row.value.name, people)}<div class="rail-person-text">` +
              `<strong>${nlEsc(row.value.name)}</strong><span>${nlEsc(rank ? rank.label : 'hat geteilt')}</span></div>` +
              `<span class="rail-person-time">${nlEsc(nlAgoShort(row.ts))}</span></div>`
            );
          })
          .join('')
      : '<p class="hint">Wer etwas teilt, taucht hier auf.</p>';
  }
  document.querySelectorAll('.social-rail [data-face]').forEach((el) => nlFillFace(el, el.getAttribute('data-face'), people));
}

function nlSetFeedFilter(filter) {
  _nlFeedFilter = ['all', 'news', 'posts', 'mine'].includes(filter) ? filter : 'all';
  nlRenderTimeline();
}

/** Auswahl der Reaktionen auf- und zuklappen. Mit der Maus geht sie auch beim Überfahren auf. */
function nlTogglePicker(button) {
  const wrap = button.closest('.react-add');
  if (!wrap) return;
  const open = !wrap.classList.contains('open');
  document.querySelectorAll('.react-add.open').forEach((el) => el.classList.remove('open'));
  wrap.classList.toggle('open', open);
  button.setAttribute('aria-expanded', open ? 'true' : 'false');
}
document.addEventListener('click', (event) => {
  if (event.target.closest && event.target.closest('.react-add')) return;
  document.querySelectorAll('.react-add.open').forEach((el) => el.classList.remove('open'));
});
// „vor 5 Min.“ soll stimmen, auch wenn niemand etwas Neues teilt.
setInterval(() => {
  if (document.getElementById('tab-social')?.classList.contains('active') && !document.querySelector('.react-add.open')) nlRenderTimeline();
}, 60000);

function openNewsEditor(key) {
  if (!nlAdmin()) return;
  _nlNewsEditKey = key && (_nlNews || {})[key] ? key : '';
  const field = document.getElementById('newsText');
  const title = document.getElementById('newsEditorTitle');
  if (field) field.value = _nlNewsEditKey ? _nlNews[_nlNewsEditKey].text || '' : '';
  if (title) title.textContent = _nlNewsEditKey ? 'News bearbeiten' : 'Neue News';
  const remove = document.getElementById('newsDeleteBtn');
  if (remove) remove.hidden = !_nlNewsEditKey;
  openModal('newsEditorModal');
  setTimeout(() => field && field.focus(), 60);
}

async function saveNews() {
  if (!nlAdmin()) return;
  const text = (document.getElementById('newsText')?.value || '').trim().slice(0, 500);
  if (!text) return showToast('Die News braucht einen Text.');
  try {
    if (_nlNewsEditKey) await nlDb().ref('news/' + _nlNewsEditKey).update({ text, edited: Date.now() });
    else await nlDb().ref('news/' + nlPostKey()).set({ text, ts: Date.now() });
    closeModal('newsEditorModal');
    showToast(_nlNewsEditKey ? 'News geändert.' : 'News veröffentlicht.');
  } catch (error) {
    showToast('Die News wurde nicht gespeichert.');
  }
}

async function deleteNews(key) {
  if (!nlAdmin()) return;
  const target = key || _nlNewsEditKey;
  if (!target || !/^[A-Za-z0-9_-]{1,40}$/.test(target)) return;
  if (!confirm('Diese News löschen?')) return;
  try {
    await nlDb().ref('news/' + target).remove();
    closeModal('newsEditorModal');
    showToast('News gelöscht.');
  } catch (error) {
    showToast('Die News wurde nicht gelöscht.');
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
  return { xp: _nlBoost.xp, kohle: _nlBoost.kohle };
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
      banner.innerHTML = `<span class="boost-icon">🚀</span><div><strong>${nlEsc(_nlBoost.label || 'Boost aktiv')}</strong><span>${nlEsc(parts.join(' · '))} auf alles, was du jetzt verdienst.</span></div>`;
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
  if (!nlAdmin()) return;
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
    await db.ref('config/boost').set({ ...next, ts: Date.now() });
    const active = next.xp !== 1 || next.kohle !== 1;
    if (announce && active) {
      const parts = [];
      if (next.xp !== 1) parts.push('XP ' + nlFactorText(next.xp));
      if (next.kohle !== 1) parts.push('Kohle ' + nlFactorText(next.kohle));
      await db.ref('news/' + nlPostKey()).set({ text: '🚀 ' + (next.label || 'Boost') + ': ' + parts.join(' und ') + ' auf alles, solange der Boost läuft.', ts: Date.now() });
    }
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
let _nlRewards = [];

function nlRenderRewardSets() {
  const box = document.getElementById('rewardSets');
  if (!box) return;
  box.innerHTML = NL_REWARD_SETS.map(
    (set) =>
      `<button type="button" class="reward-set" onclick="nlMakeReward('${set.id}')"><strong>${set.id}</strong><span>${set.xp} XP</span><span>${set.kohle} Kohle</span></button>`
  ).join('');
}

async function nlMakeReward(setId) {
  if (!nlAdmin()) return;
  const db = nlDb();
  if (!db) return showToast('Firebase ist nicht erreichbar.');
  const set = NL_REWARD_SETS.find((entry) => entry.id === setId);
  const xp = set ? set.xp : Math.max(0, Math.min(5000, Math.trunc(Number(document.getElementById('rewardXp').value) || 0)));
  const kohle = set ? set.kohle : Math.max(0, Math.min(5000, Math.trunc(Number(document.getElementById('rewardKohle').value) || 0)));
  const msg = nlClip(document.getElementById('rewardMsg')?.value, 240);
  if (xp <= 0 && kohle <= 0) return showToast('Der Code braucht XP oder Kohle.');
  const code = 'BONUS-' + nlRandom(8);
  const hash = NLSecurity.sha256(code);
  try {
    await db.ref().update({
      ['rewardCodes/' + hash]: { xp, kohle, msg, set: set ? set.id : '', ts: Date.now(), used: false },
      ['rewardAdmin/' + hash]: code
    });
    const out = document.getElementById('rewardResult');
    if (out) {
      out.hidden = false;
      out.innerHTML = `Neuer Code: <code>${nlEsc(code)}</code> · ${xp} XP · ${kohle} Kohle <button type="button" class="btn btn-ghost btn-sm" onclick="nlCopy('${code}')">Kopieren</button>`;
    }
    await nlLoadRewards();
    nlTrimRewards();
  } catch (error) {
    showToast('Der Code wurde nicht gespeichert.');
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

async function nlLoadRewards() {
  const db = nlDb();
  const list = document.getElementById('rewardHistory');
  if (!db || !nlAdmin()) return;
  try {
    const [codes, plain] = await Promise.all([db.ref('rewardCodes').once('value'), db.ref('rewardAdmin').once('value')]);
    const pub = codes.val() || {};
    const names = plain.val() || {};
    _nlRewards = Object.keys(pub)
      .map((hash) => ({ hash, ...pub[hash], code: names[hash] || '' }))
      .sort((a, b) => (b.ts || 0) - (a.ts || 0));
  } catch (error) {
    if (list) list.innerHTML = '<p class="hint">Die Historie ließ sich nicht laden.</p>';
    return;
  }
  if (!list) return;
  const rows = _nlRewards.slice(0, 100);
  const open = rows.filter((row) => !row.used).length;
  const count = document.getElementById('rewardCount');
  if (count) count.textContent = rows.length ? rows.length + ' Codes · ' + open + ' offen · ' + (rows.length - open) + ' eingelöst' : '';
  list.innerHTML = rows.length
    ? `<table class="reward-table"><thead><tr><th>Code</th><th>XP</th><th>Kohle</th><th>Nachricht</th><th>Erzeugt</th><th>Status</th><th></th></tr></thead><tbody>` +
      rows
        .map(
          (row) =>
            `<tr class="${row.used ? 'used' : 'open'}"><td><code>${nlEsc(row.code || '–')}</code>${row.set ? ' <span class="be-tag">' + nlEsc(row.set) + '</span>' : ''}</td>` +
            `<td>${nlNum(row.xp)}</td><td>${nlNum(row.kohle)}</td><td>${nlEsc(row.msg || '')}</td><td>${nlEsc(nlWhen(row.ts))}</td>` +
            `<td>${row.used ? 'eingelöst: ' + nlEsc((row.usedBy || '?') + ', ' + nlWhen(row.usedAt)) : 'offen'}</td>` +
            `<td>${row.used ? '' : `<button type="button" class="btn btn-ghost btn-sm" onclick="nlDeleteReward('${row.hash}')" title="Code löschen">✕</button>`}</td></tr>`
        )
        .join('') +
      `</tbody></table>`
    : '<p class="hint">Noch kein Bonus-Code erzeugt.</p>';
}

/** Die Historie hält die letzten 100 Codes. Ältere Einträge fallen weg. */
async function nlTrimRewards() {
  const old = _nlRewards.slice(100);
  if (!old.length) return;
  const updates = {};
  old.forEach((row) => {
    updates['rewardCodes/' + row.hash] = null;
    updates['rewardAdmin/' + row.hash] = null;
  });
  await nlDb().ref().update(updates).catch(() => {});
}

async function nlDeleteReward(hash) {
  if (!nlAdmin() || !/^[a-f0-9]{64}$/.test(hash)) return;
  if (!confirm('Diesen offenen Code löschen? Er lässt sich danach nicht mehr einlösen.')) return;
  await nlDb()
    .ref()
    .update({ ['rewardCodes/' + hash]: null, ['rewardAdmin/' + hash]: null })
    .catch(() => showToast('Der Code wurde nicht gelöscht.'));
  nlLoadRewards();
}

async function nlRedeemReward(code, fb, input) {
  const db = nlDb();
  if (!db) return nlFeedback(fb, 'error', '❌ Der Code ließ sich gerade nicht prüfen.');
  const hash = NLSecurity.sha256(code);
  const who = state.name || '';
  let entry = null;
  try {
    const ref = db.ref('rewardCodes/' + hash);
    const snap = await ref.once('value');
    if (!snap.exists()) return nlFeedback(fb, 'error', '❌ Unbekannter Code. Bitte überprüfe die Eingabe.');
    if (snap.val().used) return nlFeedback(fb, 'error', '⚠️ Dieser Code wurde schon eingelöst.');
    const result = await ref.transaction((current) => {
      if (current === null) return current;
      if (current.used) return undefined;
      return Object.assign({}, current, { used: true, usedBy: who, usedAt: Date.now() });
    });
    const value = result.snapshot && result.snapshot.val();
    if (!(result.committed && value && value.used && value.usedBy === who)) {
      return nlFeedback(fb, 'error', '⚠️ Dieser Code wurde schon eingelöst.');
    }
    entry = value;
  } catch (error) {
    return nlFeedback(fb, 'error', '❌ Der Code ließ sich gerade nicht prüfen. Versuch es gleich noch einmal.');
  }
  const xp = Math.max(0, Math.min(5000, Math.trunc(Number(entry.xp) || 0)));
  const kohle = Math.max(0, Math.min(5000, Math.trunc(Number(entry.kohle) || 0)));
  const gained = awardXp(xp, { kohle, noBoost: true });
  const reward = (gained.xp ? '+' + gained.xp + ' XP' : '') + (gained.xp && gained.kohle ? ' · ' : '') + (gained.kohle ? '+' + gained.kohle + ' Kohle' : '');
  addLogbuchEntry({ type: 'misc', icon: '🎁', typeLabel: 'Bonus-Code', title: 'Bonus eingelöst', reward, desc: entry.msg || '', ts: Date.now() });
  if (input) input.value = '';
  nlFeedback(fb, 'success', '🎁 Bonus eingelöst: ' + reward);
  const newAchs = checkAchievements();
  const ranks = checkRankUp();
  saveState();
  render();
  _modalQueue.push({
    type: 'badge',
    badge: { emoji: '🎁', name: 'Bonus für dich', desc: (entry.msg ? entry.msg + ' ' : '') + '(' + reward + ')', xp: 0, kohle: 0 }
  });
  scheduleModals(ranks, newAchs);
  if (!_modalBusy) processModalQueue();
}

/* ============================== Endspurt ============================== */

/** Platzhalter, bis die Punkte aus der Abschiedsmail eingetragen sind. Admins ändern sie über das Zahnrad. */
const NL_ENDSPURT_DEFAULT = {
  e1: { title: 'Platzhalter 1', desc: 'Hier steht ein Punkt aus der Abschiedsmail. Über den Stift ändern.', xp: 50, order: 1 },
  e2: { title: 'Platzhalter 2', desc: 'Hier steht ein Punkt aus der Abschiedsmail. Über den Stift ändern.', xp: 50, order: 2 },
  e3: { title: 'Platzhalter 3', desc: 'Hier steht ein Punkt aus der Abschiedsmail. Über den Stift ändern.', xp: 50, order: 3 }
};
let _nlEndspurtRemote = null;
let _nlEndspurtEdit = '';
const NL_ENDSPURT_ACH = 'endspurt';

/**
 * „Endspurt gemeistert“ war zuerst ein ABZeichen. Wer es schon hat, bekommt dafür das Achievement.
 * Die XP gab es damals schon, deshalb hier keine zweite Gutschrift.
 */
function nlMigrateEndspurt() {
  if (!Array.isArray(state.unlockedBadges) || !Array.isArray(state.unlockedAchievements)) return;
  const old = state.unlockedBadges.filter((owned) => owned && (owned.bid === 'b_endspurt' || (!owned.bid && owned.name === 'Endspurt gemeistert')));
  if (!old.length) return;
  const ts = Number(old[0].ts) || Date.now();
  state.unlockedBadges = state.unlockedBadges.filter((owned) => !old.includes(owned));
  if (!state.unlockedAchievements.some((entry) => entry.id === NL_ENDSPURT_ACH)) state.unlockedAchievements.push({ id: NL_ENDSPURT_ACH, ts });
  const es = nlEndspurtState();
  if (!es.allDone) es.allDone = ts;
  (state.logbuch || []).forEach((entry) => {
    if (entry && entry.type === 'badge' && entry.title === 'Endspurt gemeistert') {
      entry.type = 'achievement';
      entry.typeLabel = 'Achievement';
    }
  });
  if (state.name) saveState();
}

function nlEndspurtState() {
  const x = nlX();
  if (!x.endspurt || typeof x.endspurt !== 'object') x.endspurt = { open: false, done: {} };
  if (!x.endspurt.done || typeof x.endspurt.done !== 'object' || Array.isArray(x.endspurt.done)) x.endspurt.done = {};
  return x.endspurt;
}
function nlEndspurtStarted(es) {
  // Alte Spielstände haben kein startedAt. Bereits begonnene Läufe kommen direkt zurück zur Aufgabenliste.
  return !!(es.startedAt || es.allDone || Object.values(es.done).some(Boolean));
}
function nlEndspurtDoneAt(es, id) {
  return Object.prototype.hasOwnProperty.call(es.done, id) ? es.done[id] : 0;
}
function nlEndspurtItems() {
  const source = _nlEndspurtRemote && Object.keys(_nlEndspurtRemote).length ? _nlEndspurtRemote : NL_ENDSPURT_DEFAULT;
  return Object.keys(source)
    .filter((id) => /^[a-z0-9]{1,20}$/.test(id) && source[id] && source[id].title)
    .map((id) => ({
      id,
      title: nlClip(source[id].title, 80),
      desc: nlClip(source[id].desc, 300),
      xp: Math.max(0, Math.min(1000, Math.trunc(Number(source[id].xp) || 0))),
      order: Number(source[id].order) || 0
    }))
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
  }
  nlRenderExtras();
  switchTab('endspurt', document.getElementById('endspurtTabBtn'));
}

function nlStartEndspurt() {
  const es = nlEndspurtState();
  if (!es.open || nlEndspurtStarted(es) || !nlEndspurtItems().length) return;
  es.startedAt = Date.now();
  saveState();
  nlRenderEndspurt();
  document.getElementById('endspurtTasks')?.focus({ preventScroll: true });
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) fireBigConfetti();
}

function nlRenderEndspurt() {
  const grid = document.getElementById('endspurtGrid');
  if (!grid) return;
  const es = nlEndspurtState();
  const items = nlEndspurtItems();
  const adminView = nlAdminView();
  const started = es.open && nlEndspurtStarted(es);
  const done = items.filter((item) => nlEndspurtDoneAt(es, item.id)).length;
  const finished = started && items.length > 0 && done === items.length;
  const percent = items.length ? Math.round((done / items.length) * 100) : 0;

  const hero = document.getElementById('endspurtHero');
  hero.dataset.phase = finished ? 'finished' : started ? 'started' : 'intro';
  document.getElementById('endspurtGear').hidden = !adminView;
  document.getElementById('endspurtKicker').textContent = finished ? 'Ziellinie erreicht' : 'Das Finale';
  document.getElementById('endspurtTitle').textContent = finished ? 'Endspurt gemeistert!' : 'Dein Endspurt';
  document.getElementById('endspurtLead').textContent = finished
    ? 'Du hast alle Aufgaben abgehakt.'
    : started
      ? 'Hake jede Aufgabe ab, sobald sie erledigt ist. Die Reihenfolge ist egal.'
      : 'Die letzten Aufgaben vor dem Abschied. Du entscheidest, womit du anfängst.';
  document.getElementById('endspurtLaunch').hidden = !es.open || started || !items.length;
  document.getElementById('endspurtIntroCount').textContent = items.length === 1 ? '1 Aufgabe wartet' : items.length + ' Aufgaben warten';

  const note = document.getElementById('endspurtNote');
  note.hidden = !(adminView && !es.open) && items.length > 0;
  note.textContent = adminView && !es.open
    ? 'Admin-Vorschau · Azubis schalten den Endspurt mit dem Code „Endspurt“ frei.'
    : 'Es sind noch keine Aufgaben verfügbar.';

  const showBoard = started || adminView;
  document.getElementById('endspurtBoard').hidden = !showBoard;
  document.getElementById('endspurtTasks').textContent = started ? 'Alle Aufgaben' : 'Aufgaben-Vorschau';
  document.getElementById('endspurtProgress').textContent = showBoard && items.length ? `${done} von ${items.length} erledigt` : '';
  document.getElementById('endspurtMeter').hidden = !started || !items.length;
  document.getElementById('endspurtMeter').setAttribute('aria-valuenow', percent);
  document.getElementById('endspurtFill').style.width = `${percent}%`;

  const ach = ACHIEVEMENTS.find((entry) => entry.id === NL_ENDSPURT_ACH);
  document.getElementById('endspurtGoal').hidden = !ach || !showBoard;
  if (ach) {
    document.getElementById('endspurtGoalText').textContent = state.unlockedAchievements.some((entry) => entry.id === ach.id)
      ? `Achievement freigeschaltet: „${ach.name}“`
      : `Alle Aufgaben abgehakt? Dann gibt’s das Achievement „${ach.name}“.`;
  }
  if (!showBoard) {
    grid.replaceChildren();
    return;
  }
  grid.innerHTML = items.length ? items.map((item) => {
    const ts = nlEndspurtDoneAt(es, item.id);
    const card = `endspurt-card-${item.id}`;
    const action = !ts && started
      ? `<button type="button" class="endspurt-check" id="${card}-check" data-endspurt-check="${item.id}" aria-labelledby="${card}-check ${card}-title" onclick="nlEndspurtDone('${item.id}')"><span aria-hidden="true">✓</span> Abhaken</button>`
      : '';
    return (
      `<article class="endspurt-tile${ts ? ' done' : ''}" id="${card}" tabindex="-1" aria-labelledby="${card}-title" aria-describedby="${card}-status">` +
      `<div class="endspurt-card-top"><span class="endspurt-status" id="${card}-status"><span aria-hidden="true">${ts ? '✓' : '○'}</span> ${ts ? 'Erledigt' : 'Offen'}</span>` +
      (adminView ? `<button type="button" class="social-tool endspurt-edit" onclick="openEndspurtEditor('${item.id}')" aria-label="Kachel bearbeiten: ${nlEsc(item.title)}" title="Kachel bearbeiten">✏️</button>` : '') +
      `</div><h4 id="${card}-title">${nlEsc(item.title)}</h4>` +
      (item.desc ? `<p>${nlEsc(item.desc)}</p>` : '') +
      `<div class="endspurt-foot"><span class="endspurt-xp">${item.xp ? nlEsc(rewardLabel(item.xp)) : 'Keine XP'}</span>` +
      (ts ? `<span class="endspurt-date">${nlEsc(new Date(ts).toLocaleDateString('de-DE'))}</span>` : action) +
      `</div></article>`
    );
  }).join('') : '<p class="hint">Noch keine Kacheln angelegt.</p>';
}

function nlEndspurtDone(id) {
  const es = nlEndspurtState();
  if (!es.open || !nlEndspurtStarted(es)) return;
  const items = nlEndspurtItems();
  const item = items.find((entry) => entry.id === id);
  if (!item || nlEndspurtDoneAt(es, id)) return;
  if (!confirm('„' + item.title + '“ wirklich erledigt?')) return;
  const restoreFocus = document.activeElement?.dataset.endspurtCheck === id;
  es.done[id] = Date.now();
  const gained = awardXp(item.xp);
  addLogbuchEntry({ type: 'misc', icon: '🏁', typeLabel: 'Endspurt', title: item.title, reward: rewardLabel(gained.xp, gained.kohle), desc: item.desc, ts: Date.now() });
  // Alles abgehakt: Der Zeitstempel löst in checkAchievements das Achievement „Endspurt gemeistert“ aus.
  if (!es.allDone && items.every((entry) => nlEndspurtDoneAt(es, entry.id))) es.allDone = Date.now();
  const newAchs = checkAchievements();
  const ranks = checkRankUp();
  saveState();
  render();
  nlRenderEndspurt();
  if (restoreFocus) document.getElementById(`endspurt-card-${id}`)?.focus({ preventScroll: true });
  scheduleModals(ranks, newAchs);
  if (!_modalBusy) processModalQueue();
}

function openEndspurtEditor(id) {
  if (!nlAdmin()) return;
  const item = nlEndspurtItems().find((entry) => entry.id === id) || null;
  _nlEndspurtEdit = item ? item.id : '';
  document.getElementById('endspurtEditorTitle').textContent = item ? 'Kachel bearbeiten' : 'Neue Kachel';
  document.getElementById('esTitle').value = item ? item.title : '';
  document.getElementById('esDesc').value = item ? item.desc : '';
  document.getElementById('esXp').value = item ? item.xp : 50;
  document.getElementById('esOrder').value = item ? item.order : nlEndspurtItems().length + 1;
  document.getElementById('esDeleteBtn').hidden = !item;
  openModal('endspurtEditorModal');
  setTimeout(() => document.getElementById('esTitle').focus(), 60);
}

/** Erste Änderung schreibt die ganze Liste, damit die Platzhalter nicht neben den echten Kacheln stehen bleiben. */
async function nlEndspurtWrite(change) {
  const db = nlDb();
  if (!db) throw new Error('offline');
  if (!_nlEndspurtRemote || !Object.keys(_nlEndspurtRemote).length) {
    const all = {};
    nlEndspurtItems().forEach((item) => {
      all[item.id] = { title: item.title, desc: item.desc, xp: item.xp, order: item.order };
    });
    change(all);
    await db.ref('endspurt/items').set(all);
  } else {
    const all = { ..._nlEndspurtRemote };
    change(all);
    await db.ref('endspurt/items').set(all);
  }
}

async function saveEndspurtItem() {
  if (!nlAdmin()) return;
  const title = nlClip(document.getElementById('esTitle').value, 80);
  if (!title) return showToast('Die Kachel braucht einen Titel.');
  const entry = {
    title,
    desc: nlClip(document.getElementById('esDesc').value, 300),
    xp: Math.max(0, Math.min(1000, Math.trunc(Number(document.getElementById('esXp').value) || 0))),
    order: Math.max(0, Math.min(999, Math.trunc(Number(document.getElementById('esOrder').value) || 0)))
  };
  const id = _nlEndspurtEdit || 'e' + nlRandom(7, 'abcdefghijklmnopqrstuvwxyz0123456789');
  try {
    await nlEndspurtWrite((all) => {
      all[id] = entry;
    });
    closeModal('endspurtEditorModal');
    showToast('Kachel gespeichert.');
  } catch (error) {
    showToast('Die Kachel wurde nicht gespeichert.');
  }
}

async function deleteEndspurtItem() {
  if (!nlAdmin() || !_nlEndspurtEdit) return;
  if (!confirm('Diese Kachel löschen?')) return;
  const id = _nlEndspurtEdit;
  try {
    await nlEndspurtWrite((all) => {
      delete all[id];
    });
    closeModal('endspurtEditorModal');
    showToast('Kachel gelöscht.');
  } catch (error) {
    showToast('Die Kachel wurde nicht gelöscht.');
  }
}

/* ============================== Statistik ============================== */

let _nlStatsFilter = 'all';
let _nlStatsNodes = null;
let _nlStatsPlayers = 0;
let _nlStatsTimer = null;

function nlStatsOpen() {
  const rank = getCurrentRank();
  return nlAdminView() || (rank && rank.level >= 5) || (state.prestige || 0) >= 1;
}

/** Startwert: was vor der Tageszählung schon da war. Zählt nur im Filter „Alle“. */
function nlStatsBase() {
  const x = nlX();
  if (!x.base) {
    x.base = {
      xp: state.totalXP || state.xp || 0,
      kohle: (state.kohle || 0) + (state.totalKohleSpent || 0),
      spent: state.totalKohleSpent || 0,
      ts: Date.now()
    };
  }
  if (!x.days) x.days = {};
  return x;
}
function nlStatsDay() {
  const x = nlStatsBase();
  const key = nlDateKey();
  if (!x.days[key]) x.days[key] = { xp: 0, kohle: 0, spent: 0 };
  return x.days[key];
}
/** Ruft awardXp vor der Gutschrift. */
function nlTrackGain(xp, kohle) {
  const day = nlStatsDay();
  day.xp += xp || 0;
  day.kohle += kohle || 0;
  nlQueueStats();
}
function nlTrackSpent(kohle) {
  const day = nlStatsDay();
  day.spent += kohle || 0;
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

/** Eigene Zahlen ohne Namen ablegen. Der Schlüssel ist zufällig und steht nur im eigenen Spielstand. */
function nlUploadStats() {
  _nlStatsTimer = null;
  const db = nlDb();
  if (!db || !state.name) return;
  const x = nlStatsBase();
  if (!/^[a-z0-9]{16}$/.test(x.statsKey || '')) x.statsKey = nlRandom(16, 'abcdefghijklmnopqrstuvwxyz0123456789');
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
  db.ref('stats/' + x.statsKey)
    .set({ base: { xp: x.base.xp || 0, kohle: x.base.kohle || 0, spent: x.base.spent || 0 }, days: x.days, b: badges, a: achs, updated: Date.now() })
    .catch(() => {});
}

function nlStatsRange(filter) {
  const now = new Date();
  const y = now.getFullYear();
  const pad = (n) => String(n).padStart(2, '0');
  const today = nlDateKey(now);
  if (filter === 'today') return { from: today, to: today, label: 'Heute, ' + now.toLocaleDateString('de-DE') };
  if (filter === 'week') {
    const start = new Date(y, now.getMonth(), now.getDate() - ((now.getDay() || 7) - 1));
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    return { from: nlDateKey(start), to: nlDateKey(end), label: 'Diese Woche, ' + start.toLocaleDateString('de-DE') + ' bis ' + end.toLocaleDateString('de-DE') };
  }
  if (filter === 'month') {
    const last = new Date(y, now.getMonth() + 1, 0).getDate();
    return { from: y + '-' + pad(now.getMonth() + 1) + '-01', to: y + '-' + pad(now.getMonth() + 1) + '-' + pad(last), label: now.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }) };
  }
  if (filter === 'year') return { from: y + '-01-01', to: y + '-12-31', label: 'Jahr ' + y };
  if (filter === 'lastYear') return { from: y - 1 + '-01-01', to: y - 1 + '-12-31', label: 'Jahr ' + (y - 1) };
  return { from: '', to: today, label: 'Gesamter Zeitraum', all: true };
}

function nlStatsBuckets(filter, range, nodes) {
  const pad = (n) => String(n).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const out = [];
  if (filter === 'today') return [{ label: 'Heute', from: range.from, to: range.to }];
  if (filter === 'week') {
    const start = new Date(range.from + 'T00:00:00');
    ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].forEach((label, index) => {
      const key = nlDateKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));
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
    months.forEach((label, index) => out.push({ label, from: year + '-' + pad(index + 1) + '-01', to: year + '-' + pad(index + 1) + '-31' }));
    return out;
  }
  // Alle: Monate vom ersten gezählten Tag bis heute, höchstens die letzten 18.
  let first = range.to.slice(0, 7);
  nodes.forEach((node) => {
    Object.keys(node.days || {}).forEach((key) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key) && key.slice(0, 7) < first) first = key.slice(0, 7);
    });
  });
  let year = Number(first.slice(0, 4));
  let month = Number(first.slice(5, 7));
  const endYear = Number(range.to.slice(0, 4));
  const endMonth = Number(range.to.slice(5, 7));
  while (year < endYear || (year === endYear && month <= endMonth)) {
    out.push({ label: months[month - 1] + ' ' + String(year).slice(2), from: year + '-' + pad(month) + '-01', to: year + '-' + pad(month) + '-31' });
    month++;
    if (month > 12) {
      month = 1;
      year++;
    }
  }
  return out.slice(-18);
}

function nlAggregate(filter) {
  const nodes = _nlStatsNodes || [];
  const range = nlStatsRange(filter);
  const fromTs = range.all ? -1 : new Date(range.from + 'T00:00:00').getTime();
  const toTs = new Date(range.to + 'T23:59:59.999').getTime();
  const inTs = (ts) => (range.all ? true : ts > 0 && ts >= fromTs && ts <= toTs);
  const inDay = (key) => (range.all || key >= range.from) && key <= range.to;
  const buckets = nlStatsBuckets(filter, range, nodes).map((bucket) => ({ ...bucket, xp: 0, kohle: 0, spent: 0 }));
  const total = { xp: 0, kohle: 0, spent: 0, bN: 0, bS: 0, aN: 0, aS: 0, active: 0, baseXp: 0, baseKohle: 0, baseSpent: 0 };
  nodes.forEach((node) => {
    let active = false;
    Object.keys(node.days || {}).forEach((key) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !inDay(key)) return;
      const day = node.days[key] || {};
      const xp = Number(day.xp) || 0;
      const kohle = Number(day.kohle) || 0;
      const spent = Number(day.spent) || 0;
      total.xp += xp;
      total.kohle += kohle;
      total.spent += spent;
      if (xp || kohle || spent) active = true;
      const bucket = buckets.find((entry) => key >= entry.from && key <= entry.to);
      if (bucket) {
        bucket.xp += xp;
        bucket.kohle += kohle;
        bucket.spent += spent;
      }
    });
    if (range.all && node.base) {
      total.baseXp += Number(node.base.xp) || 0;
      total.baseKohle += Number(node.base.kohle) || 0;
      total.baseSpent += Number(node.base.spent) || 0;
    }
    const count = (list) => (Array.isArray(list) ? list : Object.values(list || {})).filter((ts) => inTs(Number(ts) || 0)).length;
    const b = node.b || {};
    const a = node.a || {};
    const got = [count(b.n), count(b.s), count(a.n), count(a.s)];
    total.bN += got[0];
    total.bS += got[1];
    total.aN += got[2];
    total.aS += got[3];
    if (!range.all && got.some(Boolean)) active = true;
    if (range.all || active) total.active++;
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

function nlRenderStats() {
  const lock = document.getElementById('statsLock');
  const open = document.getElementById('statsOpen');
  const allowed = nlStatsOpen();
  if (lock) {
    lock.hidden = allowed;
    const rank = getCurrentRank();
    const text = document.getElementById('statsLockText');
    if (text) text.textContent = 'Ab Rang 5 siehst du hier die Zahlen zu Next Level. Aktuell: Rang ' + rank.level + ', ' + rank.name + '.';
  }
  if (open) open.hidden = !allowed;
  if (!allowed) return;
  document.querySelectorAll('#statsFilters button').forEach((button) => {
    button.classList.toggle('active', button.getAttribute('data-filter') === _nlStatsFilter);
  });
  if (!_nlStatsNodes) {
    const cards = document.getElementById('statsCards');
    if (cards) cards.innerHTML = '<p class="hint">Zahlen werden geladen…</p>';
    return;
  }
  const { range, buckets, total } = nlAggregate(_nlStatsFilter);
  const label = document.getElementById('statsRange');
  if (label && label.textContent !== range.label) {
    label.textContent = range.label;
    nlReplay(label, 'swap');
  }
  const players = Math.max(_nlStatsPlayers, (_nlStatsNodes || []).length);
  const cards = [
    ['👥', 'Spieler*innen', players, range.all ? 'Konten gesamt' : nlNum(total.active) + ' davon im Zeitraum aktiv'],
    ['⚡', 'Verdiente XP', total.xp, ''],
    [KOHLE_ICON, 'Verdiente Kohle', total.kohle, ''],
    ['🏪', 'Kohle im Kiosk ausgegeben', total.spent, ''],
    ['🏅', 'ABZeichen freigeschaltet', total.bN + total.bS, nlNum(total.bN) + ' normal · ' + nlNum(total.bS) + ' geheim'],
    ['🏆', 'Achievements freigeschaltet', total.aN + total.aS, nlNum(total.aN) + ' normal · ' + nlNum(total.aS) + ' geheim']
  ];
  const cardBox = document.getElementById('statsCards');
  if (cardBox) {
    // Karten nur einmal bauen. Beim Filterwechsel zählen die Zahlen vom alten zum neuen Wert.
    if (cardBox.querySelectorAll('.stats-card').length !== cards.length) {
      cardBox.innerHTML = cards
        .map(([icon, name], index) => `<div class="stats-card" style="--i:${index}"><span class="stats-card-icon">${icon}</span><div class="stats-card-value">0</div><div class="stats-card-name">${nlEsc(name)}</div><div class="stats-card-sub"></div></div>`)
        .join('');
    }
    cards.forEach(([, , value, sub], index) => {
      const card = cardBox.children[index];
      nlCountTo(card.querySelector('.stats-card-value'), value);
      const subEl = card.querySelector('.stats-card-sub');
      subEl.textContent = sub;
      subEl.hidden = !sub;
    });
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
  _nlStatsFilter = filter;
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

async function nlLoadStats() {
  nlRenderStats();
  if (!nlStatsOpen()) return;
  const db = nlDb();
  if (!db) return;
  try {
    const [stats, board] = await Promise.all([db.ref('stats').once('value'), db.ref('leaderboard').once('value')]);
    const raw = stats.val() || {};
    _nlStatsNodes = Object.keys(raw)
      .map((key) => raw[key])
      .filter((node) => node && typeof node === 'object');
    let players = 0;
    board.forEach((child) => {
      const value = child.val();
      if (value && value.name && !value.isTestUser) players++;
    });
    _nlStatsPlayers = players;
  } catch (error) {
    _nlStatsNodes = _nlStatsNodes || [];
  }
  nlRenderStats();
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
  const toggle = document.getElementById('adminViewToggle');
  if (toggle) {
    // Das Auge steht in der Kopfzeile. Gedrückt heißt: Azubi-Ansicht ist an.
    toggle.hidden = !admin;
    toggle.title = state.adminPreview ? 'Azubi-Ansicht ist an. Klicken wechselt zurück zur Adminansicht.' : 'Adminansicht ist an. Klicken zeigt die Seite, wie Azubis sie sehen.';
    toggle.setAttribute('aria-label', state.adminPreview ? 'Zurück zur Adminansicht' : 'Azubi-Ansicht einschalten');
    toggle.setAttribute('aria-pressed', state.adminPreview ? 'true' : 'false');
  }
  const adminGroup = document.getElementById('userMenuAdmin');
  if (adminGroup) adminGroup.hidden = !admin;
  if (!admin) nlDropBadgeAdmin();
  document.body.classList.toggle('admin-on', admin);
  const pill = document.getElementById('adminModePill');
  if (pill && admin) pill.textContent = state.adminPreview ? 'Admin · Azubi-Ansicht' : 'Admin-Modus';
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
    else switchTab('code', document.querySelector('.app-nav .tab-btn'));
  }
  if (document.getElementById('tab-stats')?.classList.contains('active')) nlLoadStats();
  nlRenderExtras();
  nlAdminUnlockKiosk();
}

/** Zahnrad auf einer Seite ohne eigenen Editor: springt zum passenden Bereich der Admin-Konsole. */
function nlAdminJump(pane) {
  if (!nlAdmin()) return;
  if (state.adminPreview) toggleAdminPreview();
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
  if (statsLock) statsLock.textContent = nlStatsOpen() ? '' : ' 🔒';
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
  if (id === 'social') nlRenderShareButtons();
  if (id === 'kiosk') nlAdminUnlockKiosk();
};

const _nlShowAdminPaneBase = showAdminPane;
showAdminPane = function (id, button) {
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
  const button = document.getElementById('levelupShareBtn');
  if (button) button.disabled = false;
  _nlLevelUpBase(ranks);
};

const _nlDoPrestigeBase = doPrestige;
doPrestige = function () {
  const button = document.getElementById('prestigeShareBtn');
  if (button) button.disabled = false;
  _nlDoPrestigeBase();
};

const _nlOpenSettingsBase = openSettings;
openSettings = function () {
  _nlOpenSettingsBase.apply(this, arguments);
  const toggle = document.getElementById('shareKioskToggle');
  if (toggle) toggle.checked = nlX().shareKiosk !== false;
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
  if (_nlStarted) return;
  const db = nlDb();
  if (!db) return;
  _nlStarted = true;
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
  nlStatsBase();
  nlQueueStats();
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
  document.addEventListener('click', (event) => {
    const inMenu = event.target.closest && event.target.closest('#userMenu');
    if (!inMenu || event.target.closest('.user-menu-item')) closeUserMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && closeUserMenu()) document.getElementById('userMenuBtn')?.focus();
  });
  nlApplyBadgeSettings();
});
