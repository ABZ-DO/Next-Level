// Browsermodus: ein gemeinsamer Firebase-Zähler, Belohnung im jeweiligen Spielstand.
const NL_CUSTOM_REWARD_ROOT = 'customRewardCodes';
const NL_CUSTOM_REWARD_LABEL_KEY = 'nlCustomRewardLabel:';
let nlCustomRewardSaving = false;
let nlCustomRewardRedeeming = false;
let nlCustomRewardReturn = null;

function nlCustomRewardError(code) {
  return Object.assign(new Error(code), { code });
}

function nlCustomRewardKey(raw) {
  const text = String(raw ?? '').trim();
  return /^[a-z0-9][a-z0-9_-]{3,31}$/i.test(text) ? text.toUpperCase() : '';
}

function nlCustomRewardRange(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function nlValidRewardBoost(boost) {
  return boost && ['xp', 'kohle'].every((key) => Number.isInteger(boost[key]) && boost[key] >= 10 && boost[key] <= 50) &&
    (boost.xp > 10 || boost.kohle > 10) && nlCustomRewardRange(boost.minutes, 1, 1440);
}

function nlRewardBoostLabel(boost) {
  return [['XP', boost.xp], ['Kohle', boost.kohle]].filter(([, value]) => value > 10)
    .map(([unit, value]) => `${unit} ×${String(value / 10).replace('.', ',')}`).join(' · ');
}

function nlCustomRewardLabel({ xp, kohle, boost }) {
  if (boost) return `${nlRewardBoostLabel(boost)} · ${boost.minutes} Min.`;
  return [xp ? `+${xp.toLocaleString('de-DE')} XP` : '', kohle ? `+${kohle.toLocaleString('de-DE')} Kohle` : ''].filter(Boolean).join(' · ');
}

function nlCustomRewardReserved(raw, code) {
  const hashes = [NLSecurity.sha256(raw), NLSecurity.sha256(code)];
  const reserved = nlReservedHashes();
  return nlPermaReserved(code) || /^[A-Z0-9]{1,4}-[A-Z2-9]{10}$/.test(code) ||
    NLSecurity.isAdminCode(raw) || NLSecurity.isAdminCode(code) ||
    [CODES, NL_BASE_CODES].some((entries) => entries.some((entry) => hashes.includes(entry.hash))) ||
    hashes.some((hash) => reserved.has(hash));
}

async function nlHasCustomRewardCode(db, raw) {
  const code = nlCustomRewardKey(raw);
  if (!code || !db || !nlUsesDirectFirebase()) return false;
  const snapshot = await nlNetworkDeadline(db.ref(`${NL_CUSTOM_REWARD_ROOT}/${NLSecurity.sha256(code)}`).once('value'));
  return snapshot.exists();
}

async function nlCreateCustomReward(db, raw, { xp = 0, kohle = 0, target, total, perUser, boost = null }) {
  if (!nlAdminView() || !nlUsesDirectFirebase()) throw nlCustomRewardError('ADMIN');
  if (!db) throw nlCustomRewardError('OFFLINE');
  raw = String(raw ?? '').trim();
  const code = nlCustomRewardKey(raw);
  if (!code) throw nlCustomRewardError('FORMAT');
  if (boost !== null && (!nlValidRewardBoost(boost) || xp || kohle)) throw nlCustomRewardError('BOOST');
  if (!nlCustomRewardRange(xp, 0, 5000) || !nlCustomRewardRange(kohle, 0, 5000) || (!xp && !kohle && !boost)) {
    throw nlCustomRewardError('AMOUNT');
  }
  if (!nlCustomRewardRange(total, 1, 1000) || !nlCustomRewardRange(perUser, 1, total)) {
    throw nlCustomRewardError('LIMIT');
  }
  if (target && NLSecurity.cleanName(target) !== target) throw nlCustomRewardError('TARGET');
  if (target && perUser !== total) throw nlCustomRewardError('LIMIT');
  if (nlCustomRewardReserved(raw, code)) throw nlCustomRewardError('DUPLICATE');
  const hash = NLSecurity.sha256(code);
  const hashes = new Set([hash, NLSecurity.sha256(raw)]);
  const [settings, challenges, legacy] = await nlNetworkDeadline(Promise.all([
    db.ref('badgeSettings').once('value'),
    db.ref('challengePool').once('value'),
    db.ref('rewardCodes/' + hash).once('value').catch((error) => {
      // The hosted legacy store can be private. Its redeemable BONUS- namespace is already reserved.
      if (String(error.code).toUpperCase() !== 'PERMISSION_DENIED') throw error;
      return null;
    })
  ]));
  const badges = settings.val() || {};
  if (legacy?.val() || [...Object.values(badges), ...Object.values(nlLegacySettings(badges))].some((entry) =>
    nlCustomRewardKey(entry?.permacode) === code || hashes.has(entry?.hash) ||
    hashes.has(entry?.permaHash) || Object.keys(entry?.single || {}).some((key) => hashes.has(key))) ||
    Object.values(challenges.val() || {}).some((entry) => nlCustomRewardKey(entry?.code) === code)) {
    throw nlCustomRewardError('DUPLICATE');
  }
  if (!nlAdminView()) throw nlCustomRewardError('ADMIN');
  const row = { code, xp, kohle, target: target ? NLSecurity.sha256(target) : '', total, perUser, used: 0, createdAt: Date.now() };
  if (boost) row.boost = { xp: boost.xp, kohle: boost.kohle, minutes: boost.minutes };
  const result = await db.ref(`${NL_CUSTOM_REWARD_ROOT}/${hash}`).transaction(
    (current) => current == null ? row : undefined, undefined, false
  );
  if (!result.committed) throw nlCustomRewardError('DUPLICATE');
  return code;
}

async function nlCreatePresetReward(db, { xp, kohle }) {
  for (let attempt = 0; attempt < 5; attempt++) {
    // Keep browser presets distinct from hosted BONUS- codes and generated badge codes.
    const raw = 'BONUS_' + nlRandom(12);
    try {
      const code = await nlCreateCustomReward(db, raw, { xp, kohle, target: '', total: 1, perUser: 1 });
      return { code, xp, kohle, remembered: nlRememberCustomRewardCode(code, '') };
    } catch (error) {
      if (error.code !== 'DUPLICATE' || attempt === 4) throw error;
    }
  }
}

function nlParseCustomReward(row) {
  return row && nlCustomRewardRange(row.xp, 0, 5000) && nlCustomRewardRange(row.kohle, 0, 5000) &&
    (row.boost == null ? row.xp || row.kohle : !row.xp && !row.kohle && nlValidRewardBoost(row.boost)) &&
    nlCustomRewardRange(row.total, 1, 1000) &&
    nlCustomRewardRange(row.perUser, 1, row.total) && nlCustomRewardRange(row.used, 0, row.total) ? row : null;
}

async function nlRetargetCustomReward(db, hash, previousTarget, name) {
  if (!nlAdminView() || !nlUsesDirectFirebase()) throw nlCustomRewardError('ADMIN');
  if (!name || NLSecurity.cleanName(name) !== name) throw nlCustomRewardError('TARGET');
  if (!/^[a-f0-9]{64}$/.test(hash) || !/^[a-f0-9]{64}$/.test(previousTarget)) throw nlCustomRewardError('CHANGED');
  const target = NLSecurity.sha256(name);
  let failure;
  const result = await nlNetworkDeadline(db.ref(`${NL_CUSTOM_REWARD_ROOT}/${hash}`).transaction((current) => {
    const row = nlParseCustomReward(current);
    failure = !row || row.target !== previousTarget ? 'CHANGED' : row.used !== 0 ? 'USED' : '';
    // Bei leerem Cache muss Firebase den aktuellen Stand prüfen, bevor die Änderung scheitert.
    if (failure || !nlAdminView()) return current;
    return { ...row, target };
  }, undefined, false));
  if (failure) throw nlCustomRewardError(failure);
  if (result.snapshot.val()?.target !== target) throw nlCustomRewardError('CHANGED');
}

async function nlClaimCustomReward(ref, player, claim) {
  let failure;
  const result = await ref.transaction((current) => {
    failure = '';
    // Eine Transaktion kann zuerst mit leerem lokalem Cache aufgerufen werden.
    // In dem Fall lässt Firebase diesen Wert mit dem Serverstand vergleichen.
    const row = nlParseCustomReward(current);
    if (!row) { failure = 'UNKNOWN'; return current; }
    if (row.claims?.[claim] === player) return current;
    if (row.target && row.target !== player) { failure = 'TARGET'; return current; }
    if (row.used >= row.total || (row.players?.[player] || 0) >= row.perUser) {
      failure = 'USED'; return current;
    }
    return {
      ...row, used: row.used + 1,
      players: { ...row.players, [player]: (row.players?.[player] || 0) + 1 },
      claims: { ...row.claims, [claim]: player }
    };
  }, undefined, false);
  if (failure) throw nlCustomRewardError(failure);
  const row = nlParseCustomReward(result.snapshot.val());
  if (!row || row.claims?.[claim] !== player) throw nlCustomRewardError('OFFLINE');
  return row.boost ? { xp: 0, kohle: 0, boost: row.boost } : { xp: row.xp, kohle: row.kohle };
}

// Faktoren werden als Zehntel gespeichert. Je Faktor zählt nur das späteste
// Ende; beim Überlappen fällt die Wirkung danach auf den nächsten Faktor zurück.
function nlPersonalRewardBoost(now = Date.now()) {
  const active = { xp: 10, kohle: 10, until: 0 };
  if (!state.name || !nlUsesDirectFirebase()) return active;
  for (const key of ['xp', 'kohle']) {
    const grants = state.x?.personalRewardBoosts?.[key];
    for (const [factor, until] of Object.entries(grants || {})) {
      const n = Number(factor);
      if (!nlCustomRewardRange(n, 11, 50) || !Number.isSafeInteger(until) || until <= now) continue;
      active[key] = Math.max(active[key], n);
      active.until = active.until ? Math.min(active.until, until) : until;
    }
  }
  return active;
}

function nlApplyPersonalRewardBoost(boost, now = Date.now()) {
  const record = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const progress = nlX();
  const grants = (progress.personalRewardBoosts = record(progress.personalRewardBoosts));
  const until = now + boost.minutes * 60_000;
  for (const key of ['xp', 'kohle']) {
    if (boost[key] === 10) continue;
    const entries = (grants[key] = record(grants[key]));
    for (const [factor, end] of Object.entries(entries)) {
      if (end <= now || (Number(factor) <= boost[key] && end <= until)) delete entries[factor];
    }
    const previous = entries[boost[key]];
    entries[boost[key]] = Number.isSafeInteger(previous) ? Math.max(previous, until) : until;
  }
}

function tryCustomRewardCode(raw, fb, input) {
  const code = nlCustomRewardKey(raw);
  if (!code || !nlUsesDirectFirebase()) return false;
  if (!nlCustomRewardRedeeming) nlRedeemCustomReward(code, fb, input);
  return true;
}

async function nlRedeemCustomReward(code, fb, input) {
  const db = nlDb();
  const playerState = state;
  const name = state.name;
  if (!db || !name) return nlFeedback(fb, 'error', 'Bitte melde dich an und versuche es erneut.');
  const hash = NLSecurity.sha256(code);
  const player = NLSecurity.sha256(name);
  const pending = (nlX().customRewardPending ||= {});
  const ref = db.ref(`${NL_CUSTOM_REWARD_ROOT}/${hash}`);
  nlCustomRewardRedeeming = true;
  try {
    if (!pending[hash]) {
      const known = nlParseCustomReward((await nlNetworkDeadline(ref.once('value'))).val());
      if (!known) throw nlCustomRewardError('UNKNOWN');
      if (known.target && known.target !== player) throw nlCustomRewardError('TARGET');
      if (known.used >= known.total || (known.players?.[player] || 0) >= known.perUser) throw nlCustomRewardError('USED');
      if (state !== playerState || state.name !== name) return;
      pending[hash] = nlRandom(24);
      try { saveState({ syncKiosk: false }); }
      catch (error) { delete pending[hash]; throw error; }
    }
    const savedClaim = pending[hash];
    const claim = typeof savedClaim === 'string' ? savedClaim : savedClaim.id;
    const reward = await nlClaimCustomReward(ref, player, claim);
    if (state !== playerState || state.name !== name) return;
    const label = nlCustomRewardLabel(reward);
    let achievements = [];
    let ranks = [];
    if (!savedClaim.applied) {
      if (reward.boost) nlApplyPersonalRewardBoost(reward.boost);
      else awardXp(reward.xp, { kohle: reward.kohle, noBoost: true });
      pending[hash] = { id: claim, applied: true };
      addLogbuchEntry({ type: 'misc', icon: '🎁', typeLabel: 'Belohnungscode', title: 'Belohnung eingelöst', reward: label, ts: Date.now() });
      achievements = checkAchievements();
      ranks = checkRankUp();
    }
    const appliedClaim = pending[hash];
    delete pending[hash];
    try { saveState(); }
    catch (error) { pending[hash] = appliedClaim; throw error; }
    render();
    if (nlCustomRewardKey(input?.value) === code) input.value = '';
    nlFeedback(fb, 'success', '🎁 Eingelöst: ' + label);
    scheduleModals(ranks, achievements);
    if (!_modalBusy) processModalQueue();
  } catch (error) {
    if (state !== playerState || state.name !== name) return;
    if (['UNKNOWN', 'TARGET', 'USED'].includes(error.code) && pending[hash]) {
      delete pending[hash];
      try { saveState({ syncKiosk: false }); } catch { /* Kein Schreibvorgang in Firebase offen. */ }
    }
    nlFeedback(fb, 'error', {
      UNKNOWN: '❌ Unbekannter Code. Bitte überprüfe die Eingabe.',
      TARGET: `Dieser Code ist nicht für „${name}“ freigegeben. Prüfe deinen Nickname einschließlich Groß- und Kleinschreibung.`,
      USED: 'Das Einlöselimit für diesen Code ist erreicht.'
    }[error.code] || 'Der Code konnte gerade nicht eingelöst werden. Bitte versuche es erneut.');
  } finally {
    nlCustomRewardRedeeming = false;
  }
}

function openCustomRewardCode(forUser) {
  if (!nlAdminView() || nlCustomRewardSaving) return;
  const by = (id) => document.getElementById(id);
  const direct = nlUsesDirectFirebase();
  const legacy = !direct && forUser;
  const form = by('adminCustomRewardForm');
  form.hidden = legacy;
  by('adminLegacyRewardForm').hidden = !legacy;
  by('adminCustomRewardTitle').textContent = legacy ? 'Einmalcode erstellen' : 'Eigenen Bonus-Code erstellen';
  form.reset();
  by('adminUserCodeXp').value = 50;
  by('adminLegacyRewardResult').textContent = '';
  by('customRewardResult').textContent = '';
  by('customRewardCopy').hidden = true;
  by('customRewardCopy').onclick = null;
  by('customRewardAudience').value = forUser ? 'user' : 'all';
  by('customRewardTarget').value = forUser ? _adminEditName : '';
  by('customRewardMessageField').hidden = direct;
  by('customRewardMessage').disabled = direct;
  if (!direct && !legacy) {
    by('customRewardKohle').value = 10;
    by('customRewardMessage').value = by('rewardMsg')?.value || '';
  }
  form.querySelectorAll('[data-custom-reward-direct]').forEach((group) => {
    group.hidden = !direct;
    group.querySelectorAll('input, select').forEach((field) => { field.disabled = !direct; });
  });
  updateCustomRewardAudience();
  updateCustomRewardEffect();
  nlCustomRewardReturn = { editor: !by('adminUserEditorModal').classList.contains('hidden'), focus: document.activeElement };
  if (nlCustomRewardReturn.editor) closeModal('adminUserEditorModal');
  openModal('adminCustomRewardModal');
  by(direct ? 'customRewardCode' : legacy ? 'adminUserCodeXp' : 'customRewardXp').focus();
}

function closeCustomRewardCode({ returnToOrigin = true } = {}) {
  const origin = nlCustomRewardReturn;
  nlCustomRewardReturn = null;
  closeModal('adminCustomRewardModal');
  if (!returnToOrigin || !origin || !nlAdminView()) return;
  if (origin.editor) {
    openModal('adminUserEditorModal');
    nlLoadCustomRewardHistory(_adminEditName);
  }
  origin.focus?.focus();
}

function nlRememberCustomRewardCode(raw, target) {
  const code = String(raw ?? '').trim();
  const canonical = nlCustomRewardKey(code);
  if (!canonical) return false;
  try {
    localStorage.setItem(NL_CUSTOM_REWARD_LABEL_KEY + NLSecurity.sha256(canonical), JSON.stringify({ code, target }));
    return true;
  } catch {
    return false;
  }
}

function nlKnownCustomRewardCode(hash) {
  try {
    const saved = JSON.parse(localStorage.getItem(NL_CUSTOM_REWARD_LABEL_KEY + hash));
    const code = nlCustomRewardKey(saved?.code);
    if (code && NLSecurity.sha256(code) === hash) return saved;
  } catch { /* Kein Klartext auf diesem Gerät verfügbar. */ }
  return null;
}

/** Klartext aus dem Datensatz, sonst aus diesem Browser. Nur wenn der Hash dazu passt. */
function nlStoredRewardCode(hash, row) {
  const known = nlKnownCustomRewardCode(hash);
  if (known?.code) return String(known.code).trim();
  const canonical = nlCustomRewardKey(row?.code);
  return canonical && NLSecurity.sha256(canonical) === hash ? canonical : '';
}

function nlPublishRewardCode(hash, code) {
  const canonical = nlCustomRewardKey(code);
  const db = typeof nlDb === 'function' ? nlDb() : null;
  if (!canonical || !db || NLSecurity.sha256(canonical) !== hash || !nlAdminView()) return;
  db.ref(`${NL_CUSTOM_REWARD_ROOT}/${hash}/code`).transaction(
    (current) => current ? undefined : canonical, undefined, false
  ).catch(() => {});
}

function nlCustomRewardHistoryRows(value, filterTarget = null) {
  return Object.entries(value || {})
    .filter(([hash, row]) => /^[a-f0-9]{64}$/.test(hash) && nlParseCustomReward(row) &&
      (filterTarget === null || row.target === filterTarget))
    .map(([hash, row]) => ({ hash, row, active: row.used < row.total }))
    .sort((a, b) => Number(b.active) - Number(a.active) || (Number(b.row.createdAt) || 0) - (Number(a.row.createdAt) || 0) ||
      a.hash.localeCompare(b.hash));
}

const nlCustomRewardHistoryLoads = new WeakMap();
function nlClearCustomRewardHistories() {
  const named = document.getElementById('adminUserRewardHistory');
  if (named) {
    nlCustomRewardHistoryLoads.delete(named);
    nlRewardHistoryPages.delete(named);
    named.replaceChildren();
  }
  const list = document.getElementById('rewardHistory');
  if (list) nlCustomRewardHistoryLoads.delete(list);
  nlClearRewardAdmin();
}

function nlRewardRetargetForm(hash, row, recipient, knownCode, refresh) {
  const host = document.createElement('div');
  host.className = 'au-reward-reassign';
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.className = 'btn btn-ghost btn-sm';
  edit.textContent = 'Empfänger ändern …';
  const form = document.createElement('form');
  form.hidden = true;
  const label = document.createElement('label');
  label.textContent = 'Neuer Nickname (exakte Schreibweise)';
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'field-input';
  input.required = true;
  input.maxLength = 40;
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('autocapitalize', 'none');
  label.append(input);
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'btn btn-gold btn-sm';
  submit.textContent = 'Empfänger speichern';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  form.append(label, submit, status);
  edit.onclick = () => {
    if (!nlAdminView()) return;
    form.hidden = !form.hidden;
    if (!form.hidden) {
      input.value = recipient;
      input.focus();
    }
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (!nlAdminView() || submit.disabled) return;
    const name = input.value.trim();
    submit.disabled = true;
    status.textContent = 'Wird gespeichert …';
    try {
      await nlRetargetCustomReward(nlDb(), hash, row.target, name);
      if (knownCode) nlRememberCustomRewardCode(knownCode, name);
      if (nlAdminView()) {
        showToast(`Empfänger geändert: „${name}“. Der Code bleibt gleich.`);
        refresh();
      }
    } catch (error) {
      if (!nlAdminView()) return;
      status.textContent = {
        TARGET: 'Gib den Nickname exakt wie im Profil ein.',
        USED: 'Der Code wurde inzwischen eingelöst und kann nicht mehr umgestellt werden.',
        CHANGED: 'Der Code wurde inzwischen geändert. Bitte aktualisieren.'
      }[error.code] || 'Der Empfänger konnte nicht geändert werden.';
    } finally {
      submit.disabled = false;
    }
  };
  host.append(edit, form);
  return host;
}

async function nlLoadCustomRewardHistory(name = '') {
  const list = document.getElementById(name ? 'adminUserRewardHistory' : 'rewardHistory');
  if (!list || !nlAdminView() || !nlUsesDirectFirebase()) return;
  if (nlCustomRewardHistoryLoads.get(list)?.name !== name) nlRewardHistoryPages.delete(list);
  const request = { name };
  nlCustomRewardHistoryLoads.set(list, request);
  const current = () => nlCustomRewardHistoryLoads.get(list) === request && nlAdminView() &&
    (!name || (_adminEditName === name && !document.getElementById('adminUserEditorModal').classList.contains('hidden')));
  const count = name ? list : document.getElementById('rewardCount');
  count.textContent = 'Wird geladen …';
  const target = name ? NLSecurity.sha256(name) : null;
  try {
    const root = nlDb().ref(NL_CUSTOM_REWARD_ROOT);
    const snapshot = await nlNetworkDeadline(root.once('value'));
    if (!current()) return;
    const available = nlCustomRewardHistoryRows(snapshot.val(), target);
    const rows = name ? available : available.sort((a, b) => (Number(b.row.createdAt) || 0) - (Number(a.row.createdAt) || 0) ||
      a.hash.localeCompare(b.hash)).slice(0, NL_REWARD_HISTORY_LIMIT);
    if (!rows.length) {
      nlRewardHistoryPages.delete(list);
      list.replaceChildren();
      count.textContent = name ? 'Noch keine Codes für diesen Nickname.' : 'Noch keine Bonus-Codes.';
      return;
    }
    const active = rows.filter((entry) => entry.active).length;
    const summary = document.createElement('div');
    summary.className = 'au-reward-line';
    const counts = `${rows.length} Codes · ${active} offen · ${rows.length - active} aufgebraucht`;
    if (name) summary.append(counts);
    else count.textContent = counts;
    const knownCodes = new Map(rows.map(({ hash, row }) => {
      const saved = nlKnownCustomRewardCode(hash);
      const visible = nlStoredRewardCode(hash, row);
      if (visible && !nlCustomRewardKey(row.code)) nlPublishRewardCode(hash, visible);
      return [hash, saved || (visible ? { code: visible, target: '' } : null)];
    }));
    if ([...knownCodes.values()].some((saved) => !saved)) {
      if (!name) summary.append('Klartext bleibt in diesem Browser.');
      summary.append(nlRewardButton('Bekannten Code zuordnen …', () => {
        if (!nlAdminView()) return;
        const plain = window.prompt('Welchen bereits erstellten Code möchtest du in diesem Browser merken?');
        if (plain === null) return;
        const canonical = nlCustomRewardKey(plain);
        const hash = canonical ? NLSecurity.sha256(canonical) : '';
        if (!knownCodes.has(hash)) return showToast('Dieser Code gehört nicht zu dieser Liste.');
        if (!nlRememberCustomRewardCode(plain, name)) return showToast('Der Browser konnte den Code nicht merken.');
        nlLoadCustomRewardHistory(name);
      }));
    }
    nlPaginateRewardHistory(list, rows, (pageRows) => {
      const entries = document.createElement('ul');
      entries.className = 'au-reward-list';
      entries.append(...pageRows.map(({ hash, row, active }) => {
        const saved = knownCodes.get(hash);
        const recipient = saved?.target && NLSecurity.sha256(saved.target) === row.target ? saved.target : name;
        const audience = !row.target ? 'Für alle' : recipient ? `Für „${recipient}“` : 'Persönlicher Code';
        const detail = [audience, nlCustomRewardLabel(row), `${row.total - row.used}/${row.total} frei`,
          !row.target && row.perUser < row.total ? `max. ${row.perUser} je Nickname` : '',
          Number.isSafeInteger(row.createdAt) ? nlWhen(row.createdAt) : ''].filter(Boolean).join(' · ');
        const { item, actions } = nlRewardHistoryItem(saved?.code, 'Code hier nicht gespeichert',
          active ? 'Offen' : 'Aufgebraucht', active, detail);
        if (saved) actions.append(nlRewardButton('Kopieren', () => { if (nlAdminView()) nlCopy(saved.code); }));
        if (row.target && row.used === 0) item.append(nlRewardRetargetForm(hash, row, recipient, saved?.code, () => {
          nlLoadCustomRewardHistory(name);
          if (name && !document.getElementById('adminPaneRewards').hidden) nlLoadRewards();
        }));
        return item;
      }));
      const content = document.createDocumentFragment();
      if (summary.childNodes.length) content.append(summary);
      content.append(entries);
      return content;
    });
  } catch {
    if (current()) count.textContent = 'Die Firebase-Historie ließ sich nicht laden.';
  }
}

function updateCustomRewardAudience() {
  const by = (id) => document.getElementById(id);
  const direct = nlUsesDirectFirebase();
  const single = direct && by('customRewardAudience').value === 'user';
  by('customRewardTargetField').hidden = !single;
  by('customRewardTarget').required = single;
  by('customRewardTarget').disabled = !single;
  by('customRewardPerUser').closest('label').hidden = single;
  by('customRewardPerUser').disabled = !direct || single;
}

function updateCustomRewardEffect() {
  const boost = document.getElementById('customRewardEffect').value === 'boost';
  for (const [id, visible] of [['customRewardAmounts', !boost], ['customRewardBoostFields', boost]]) {
    const group = document.getElementById(id);
    group.hidden = !visible;
    group.querySelectorAll('input').forEach((input) => { input.disabled = !visible; });
  }
}

async function saveCustomRewardCode() {
  if (!nlAdminView() || nlCustomRewardSaving) return;
  const by = (id) => document.getElementById(id);
  if (by('adminCustomRewardForm').hidden) return;
  const value = (id) => by(id).value;
  const direct = nlUsesDirectFirebase();
  const single = direct && value('customRewardAudience') === 'user';
  const result = by('customRewardResult');
  const button = by('customRewardSave');
  const copy = by('customRewardCopy');
  const total = Number(value('customRewardTotal'));
  const raw = value('customRewardCode').trim();
  const target = single ? value('customRewardTarget').trim() : '';
  const boost = direct && value('customRewardEffect') === 'boost' ? {
    xp: Number(value('customRewardBoostXp')) * 10,
    kohle: Number(value('customRewardBoostKohle')) * 10,
    minutes: Number(value('customRewardBoostMinutes'))
  } : null;
  copy.hidden = true;
  copy.onclick = null;
  if (single && !target) {
    result.textContent = 'Gib den Nickname ein, für den der Code gelten soll.';
    return;
  }
  nlCustomRewardSaving = button.disabled = true;
  result.textContent = 'Wird gespeichert …';
  try {
    const xp = boost ? 0 : Number(value('customRewardXp'));
    const kohle = boost ? 0 : Number(value('customRewardKohle'));
    let code = raw;
    let remembered = true;
    if (direct) {
      await nlCreateCustomReward(nlDb(), raw, { xp, kohle, boost, target, total, perUser: single ? total : Number(value('customRewardPerUser')) });
      remembered = nlRememberCustomRewardCode(raw, target);
    } else {
      ({ code } = await kioskAdminApi(NL_REWARDS_API, 'POST', { xp, kohle, msg: value('customRewardMessage') }));
    }
    if (!by('adminPaneRewards').hidden) nlLoadRewards(true);
    if (target && _adminEditName === target && !by('adminUserEditorModal').classList.contains('hidden')) {
      nlLoadCustomRewardHistory(target);
    }
    if (!nlAdminView() || by('adminCustomRewardModal').classList.contains('hidden')) return;
    const uses = direct ? total : 1;
    result.textContent = `Gespeichert: ${code} · ${target ? `für „${target}“` : 'für alle'} · ${uses} ${uses === 1 ? 'Einlösung' : 'Einlösungen'}` +
      (remembered ? '' : '. Bitte kopieren: Der Browser konnte den Klartext nicht merken.');
    copy.onclick = () => { if (nlAdminView()) nlCopy(code); };
    copy.hidden = false;
  } catch (error) {
    if (!nlAdminView()) return;
    result.textContent = direct ? ({
      FORMAT: 'Verwende 4–32 Buchstaben, Ziffern, Bindestriche oder Unterstriche.',
      TARGET: 'Der Nickname ist ungültig.',
      AMOUNT: 'XP und Kohle müssen ganze Zahlen von 0 bis 5.000 sein; mindestens ein Wert muss größer als 0 sein.',
      BOOST: 'Wähle 1 bis 1.440 Minuten und mindestens einen Faktor über 1 (bis 5, in 0,1er-Schritten).',
      LIMIT: 'Wähle 1 bis 1.000 Einlösungen. Je Nickname darf das Gesamtlimit nicht überschreiten.',
      DUPLICATE: 'Dieser Code ist schon vorhanden oder für eine andere Funktion reserviert.'
    }[error.code] || 'Der Code konnte nicht in Firebase gespeichert werden.') : nlHostedRewardError(error);
  } finally {
    nlCustomRewardSaving = button.disabled = false;
  }
}
