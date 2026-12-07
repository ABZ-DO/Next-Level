/**
 * Kiosk am eindeutigen Namen.
 * Anprobieren bleibt lokal. Speichern und Kaufen warten auf die Kontoschnittstelle.
 */
let kioskAccount = null;
let kioskDraft = null;
let kioskName = '';
let kioskCategory = 'skin';
let kioskSlot = 'skinColor';
let kioskOwnedOnly = false;
let kioskBusy = false;
let kioskBuyId = '';
let kioskOpening = null;
let kioskNeedsPin = false;

function kioskHeaders() {
  return { 'content-type': 'application/json', 'x-nl-request': '1' };
}

async function kioskApi(path, method, body) {
  const response = await fetch(path, {
    method,
    headers: kioskHeaders(),
    credentials: 'same-origin',
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.code || 'ERROR');
    error.code = data.code || 'ERROR';
    error.offer = data.offer || null;
    throw error;
  }
  return data;
}

function cloneAvatar(avatar) {
  return JSON.parse(JSON.stringify(avatar || defaultAvatar()));
}

function applyKioskAccount(data) {
  const catalog = data.catalog || (kioskAccount && kioskAccount.catalog);
  kioskAccount = { ...data, catalog };
  kioskName = state.name || '';
  kioskDraft = cloneAvatar(data.avatar);
  state.avatar = cloneAvatar(data.avatar);
  state.kohle = data.kohle;
  state.kioskUnlocked = !!data.kioskUnlockedAt;
  if ((data.adminRevision || 0) > (state.adminRevision || 0)) {
    state.xp = data.xp || 0;
    state.totalXP = Math.max(state.totalXP || 0, state.xp);
    if (data.module) state.module = data.module;
    state.adminRevision = data.adminRevision;
  }
  if (typeof saveState === 'function') saveState();
  if (data.showUnlockPopup) {
    const modal = document.getElementById('kioskUnlockModal');
    if (modal) modal.classList.remove('hidden');
  }
  const edit = document.getElementById('settingsAvatarEdit');
  if (edit) edit.hidden = !data.kioskUnlockedAt;
  if (typeof render === 'function') render();
  renderKiosk();
}

async function openAccountSession(pin, nameOverride) {
  const name = nameOverride || (state && state.name) || '';
  if (!name) {
    kioskAccount = null;
    kioskName = '';
    renderKiosk();
    return 'offline';
  }
  if (kioskName && kioskName !== name) {
    kioskAccount = null;
    kioskDraft = null;
    state.avatar = defaultAvatar();
    await kioskApi('/api/session/end', 'POST').catch(() => {});
  }
  if (kioskOpening) return kioskOpening;
  kioskOpening = kioskApi('/api/session', 'POST', {
    name,
    pin: pin || '',
    seedKohle: state.kohle || 0,
    xp: state.xp || 0,
    prestige: state.prestige || 0,
    adminRevision: state.adminRevision || 0
  })
    .then((data) => {
      state.name = name;
      state._lastKnownName = name;
      window._kioskJustCreated = !!data.created;
      window._kioskPinSet = !!data.pinSet;
      kioskNeedsPin = false;
      applyKioskAccount(data);
      const error = document.getElementById('kioskError');
      if (error) error.hidden = true;
      const gate = document.getElementById('pinGate');
      if (gate) gate.classList.add('hidden');
      const pinInput = document.getElementById('pinInput');
      const gateInput = document.getElementById('pinGateInput');
      if (pinInput) pinInput.value = '';
      if (gateInput) gateInput.value = '';
      return 'ok';
    })
    .catch((error) => {
      if (error.code === 'PIN_REQUIRED' || error.code === 'PIN_WRONG' || error.code === 'PIN_FORMAT') {
        kioskNeedsPin = true;
        showPinMessage(error.code);
        renderKiosk();
        return 'pin';
      }
      // Fehlerbox nur zeigen, wenn der Kiosk schon freigeschaltet ist.
      // Vorher wäre der Nutzer sowieso im "verschlossen"-Zustand – kein Server-Fehler nötig.
      if (typeof isKioskUnlocked === 'function' && isKioskUnlocked()) {
        const box = document.getElementById('kioskError');
        const text = document.getElementById('kioskErrorText');
        if (box) box.hidden = false;
        if (text) {
          text.textContent =
            error.code === 'RTDB'
              ? 'Die Datenbank hat das Konto nicht gespeichert.'
              : 'Die Kontoschnittstelle ist nicht erreichbar. Seite über den Kontoserver öffnen.';
        }
      }
      return 'offline';
    })
    .finally(() => {
      kioskOpening = null;
    });
  return kioskOpening;
}

function showPinMessage(code) {
  const text =
    code === 'PIN_WRONG'
      ? 'Der PIN stimmt nicht.'
      : code === 'PIN_FORMAT'
        ? 'Der PIN besteht aus 4 bis 8 Ziffern.'
        : 'Für diesen Nickname ist ein PIN hinterlegt.';
  const pinStep = document.getElementById('obStepPin');
  const obErr = document.getElementById('obPinErr');
  if (pinStep && pinStep.classList.contains('active') && obErr) {
    obErr.textContent = text;
    obErr.classList.add('visible');
    document.getElementById('obPinInput')?.focus();
    return;
  }
  const onboard = document.getElementById('onboarding');
  const onboardingOpen = onboard && !onboard.classList.contains('hidden');
  const err = document.getElementById('pinErr');
  if (onboardingOpen && err) {
    err.textContent = text;
    err.classList.add('visible');
    document.getElementById('pinInput')?.focus();
    return;
  }
  const gate = document.getElementById('pinGate');
  const gateText = document.getElementById('pinGateText');
  if (gateText) gateText.textContent = text;
  if (gate) gate.classList.remove('hidden');
  document.getElementById('pinGateInput')?.focus();
}

async function lookupAccountName(name) {
  return kioskApi('/api/session/lookup', 'POST', { name });
}

async function suggestAccountName(name) {
  return kioskApi('/api/session/suggest', 'POST', { name });
}

async function setAccountPin(pin, oldPin) {
  return kioskApi('/api/me/pin', 'POST', { pin, oldPin: oldPin || '' });
}

async function saveOnboardingAvatar(avatar) {
  if (!kioskAccount) return null;
  const next = { ...kioskAccount.avatar, ...avatar, schemaVersion: 2, style: 'avataaars', assetVersion: 1, seed: kioskAccount.avatar.seed };
  const saved = await kioskApi('/api/me/avatar', 'PUT', {
    expectedVersion: kioskAccount.avatarVersion,
    avatar: next
  });
  applyKioskAccount(saved);
  return saved;
}

async function submitAccountPin() {
  const pin = (document.getElementById('pinGateInput')?.value || '').trim();
  const result = await openAccountSession(pin);
  if (result === 'ok') {
    const gate = document.getElementById('pinGate');
    if (gate) gate.classList.add('hidden');
  }
}

async function renameAccountSession(oldName, nextName) {
  try {
    if (!kioskAccount) {
      state.name = nextName;
      await openAccountSession();
      return;
    }
    const data = await kioskApi('/api/session/rename', 'POST', { name: nextName });
    state.name = nextName;
    applyKioskAccount(data);
  } catch (error) {
    state.name = oldName;
    if (typeof saveState === 'function') saveState();
    showToast(error.code === 'NAME_TAKEN' ? 'Dieser Name ist schon ein Konto.' : 'Umbenennen fehlgeschlagen.');
    if (typeof render === 'function') render();
  }
}

function isKioskUnlocked() {
  return !!(kioskAccount && kioskAccount.kioskUnlockedAt);
}

function rankQualifiesForKiosk() {
  const prestige = state && state.prestige ? state.prestige : 0;
  if (prestige >= 1) return true;
  const rank = typeof getCurrentRank === 'function' ? getCurrentRank() : null;
  return !!(rank && rank.level >= 7);
}

function markKioskUnlock() {
  if (!state || !state.name) return;
  if (!kioskAccount || kioskName !== state.name) {
    if (!kioskNeedsPin) openAccountSession();
    return;
  }
  const xp = state.xp || 0;
  const prestige = state.prestige || 0;
  const behind = xp > (kioskAccount.xp || 0) || prestige > (kioskAccount.prestige || 0);
  const missingUnlock = rankQualifiesForKiosk() && !kioskAccount.kioskUnlockedAt;
  if (!behind && !missingUnlock) return;
  kioskApi('/api/me/progress', 'POST', { xp, prestige })
    .then(applyKioskAccount)
    .catch(() => {});
}

function updateKioskTabLabel() {
  const open = isKioskUnlocked();
  const lock = document.getElementById('kioskTabLock');
  if (lock) lock.textContent = open ? '' : ' 🔒';
  const link = document.getElementById('kohleKioskLink');
  if (link) link.hidden = !open;
}

function openKioskFromHeader() {
  const btn = document.getElementById('kioskTabBtn');
  if (typeof switchTab === 'function') switchTab('kiosk', btn);
}

function kioskRankReached() {
  const rank = typeof getCurrentRank === 'function' ? getCurrentRank() : null;
  return !!((rank && rank.level >= 7) || (state && state.prestige >= 1) || isKioskUnlocked());
}

function openKioskFromSettings() {
  if (!kioskRankReached()) return;
  if (typeof closeModal === 'function') closeModal('settingsModal');
  openKioskFromHeader();
}

function resetDisplayedAvatar() {
  if (typeof defaultAvatar !== 'function') return;
  state.avatar = defaultAvatar();
  if (typeof saveState === 'function') saveState();
  renderSettingsAvatarCorner();
  if (typeof render === 'function') render();
  if (kioskAccount && typeof saveOnboardingAvatar === 'function') {
    saveOnboardingAvatar(state.avatar).catch(() => showToast('Der Avatar wurde lokal zurückgesetzt.'));
  }
}

function renderSettingsAvatarCorner() {
  const pic = document.getElementById('settingsProfilePic');
  if (pic && typeof renderAvatar === 'function') renderAvatar(pic, state.avatar || defaultAvatar());
}

function closeKioskUnlock() {
  if (typeof closeModal === 'function') closeModal('kioskUnlockModal');
  if (kioskAccount && kioskAccount.showUnlockPopup) {
    kioskApi('/api/me/kiosk-unlock/acknowledge', 'POST')
      .then(applyKioskAccount)
      .catch(() => showToast('Die Bestätigung konnte nicht gespeichert werden.'));
  }
}

function goToKioskFromUnlock() {
  closeKioskUnlock();
  openKioskFromHeader();
}

function showProfileFace(el, entry) {
  if (!el) return;
  const avatar = entry && entry.avatar;
  if (avatar && (avatar.style === 'avataaars' || avatar.schemaVersion === 2 || avatar.schemaVersion === 1)) {
    renderAvatar(el, avatar);
    return;
  }
  if (entry === state && state.avatar && state.name === kioskName) {
    renderAvatar(el, state.avatar);
    return;
  }
  if (window.NLSecurity) NLSecurity.fillPic(el, entry && entry.profilePic);
}

function kioskItem(id) {
  return (kioskAccount && kioskAccount.catalog ? kioskAccount.catalog.items : []).find((entry) => entry.id === id) || null;
}

function kioskOwns(id) {
  if (!kioskAccount) return false;
  return kioskAccount.coreIds.includes(id) || kioskAccount.ownedIds.includes(id);
}

function draftDirty() {
  if (!kioskAccount || !kioskDraft) return false;
  return JSON.stringify(kioskDraft) !== JSON.stringify(kioskAccount.avatar);
}

function draftUnowned() {
  if (!kioskDraft) return [];
  return Object.keys(defaultAvatar()).filter((slot) => {
    if (slot === 'schemaVersion' || slot === 'assetVersion') return false;
    return !kioskOwns(kioskDraft[slot]);
  });
}

function renderKiosk() {
  updateKioskTabLabel();
  const wallet = document.getElementById('kioskKohle');
  if (wallet) wallet.textContent = (kioskAccount ? kioskAccount.kohle : state.kohle || 0).toLocaleString('de-DE');
  // Gear ausgeblendet lassen: Preisänderungen gehen nur über den Server-Token KIOSK_ADMIN_TOKEN.
  // Es gibt aktuell keine In-App-Verwaltung, die ohne Token sinnvoll funktioniert.
  const gear = document.getElementById('kioskGearBtn');
  if (gear) gear.hidden = true;
  const signedOut = document.getElementById('kioskSignedOut');
  const lock = document.getElementById('kioskLock');
  const open = document.getElementById('kioskOpen');
  const errBox = document.getElementById('kioskError');
  const hasName = !!(state && state.name);
  if (signedOut) signedOut.hidden = hasName;
  const unlocked = isKioskUnlocked();
  // Fehlerbox nur sichtbar, wenn der Kiosk freigeschaltet ist und keine Lock-Ansicht aktiv ist.
  if (errBox && (!unlocked || !hasName)) errBox.hidden = true;
  if (lock) {
    lock.hidden = !hasName || unlocked;
    const text = document.getElementById('kioskLockText');
    if (text && state) {
      const rank = typeof getCurrentRank === 'function' ? getCurrentRank() : null;
      text.textContent = kioskNeedsPin
        ? 'Dein Rang reicht. Gib den PIN ein, damit der Kiosk am Konto aufgeht.'
        : 'Ab Rang 7: Stempel-Profi. Aktuell: ' + ((rank && rank.name) || 'Start') + ', ' + (state.xp || 0) + ' XP.';
    }
  }
  if (open) open.hidden = !unlocked;
  if (!unlocked || !kioskAccount || !kioskAccount.catalog) return;
  renderAvatar(document.getElementById('kioskStagePreview'), kioskDraft);
  const status = document.getElementById('kioskPreviewStatus');
  if (status) {
    status.textContent = draftDirty() ? 'Anprobe' : 'Gespeichert';
    status.classList.toggle('dirty', draftDirty());
  }
  const pending = document.getElementById('kioskPending');
  const missing = draftUnowned().map((slot) => kioskItem(kioskDraft[slot])).filter(Boolean);
  if (pending) {
    pending.className = 'kiosk-pending';
    pending.textContent = missing.length
      ? 'Noch nicht gekauft: ' + missing.map((entry) => entry.name).join(', ')
      : '';
  }
  const save = document.getElementById('kioskSaveBtn');
  if (save) save.disabled = kioskBusy || !draftDirty() || missing.length > 0;
  renderKioskFilters();
  renderKioskCards();
}

function renderKioskFilters() {
  const filters = document.getElementById('kioskFilters');
  const subs = document.getElementById('kioskSubfilters');
  if (!filters || !kioskAccount) return;
  filters.textContent = '';
  kioskAccount.catalog.categories.forEach((category) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'kiosk-filter' + (kioskCategory === category.id ? ' active' : '');
    button.textContent = category.label;
    button.addEventListener('click', () => {
      kioskCategory = category.id;
      kioskSlot = category.groups[0].slot;
      renderKiosk();
    });
    filters.appendChild(button);
  });
  const current = kioskAccount.catalog.categories.find((category) => category.id === kioskCategory);
  const title = document.getElementById('kioskCategoryTitle');
  const hint = document.getElementById('kioskCategoryHint');
  if (title && current) title.textContent = current.label;
  if (hint && current) hint.textContent = current.hint;
  if (!subs || !current) return;
  subs.textContent = '';
  current.groups.forEach((group) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'kiosk-filter' + (kioskSlot === group.slot ? ' active' : '');
    button.textContent = group.label;
    button.addEventListener('click', () => {
      kioskSlot = group.slot;
      renderKiosk();
    });
    subs.appendChild(button);
  });
}

function setKioskOwnedOnly(checked) {
  kioskOwnedOnly = !!checked;
  renderKioskCards();
}

function renderKioskCards() {
  const grid = document.getElementById('kioskGrid');
  if (!grid || !kioskAccount) return;
  grid.textContent = '';
  kioskAccount.catalog.items
    .filter((entry) => entry.slot === kioskSlot && (!kioskOwnedOnly || kioskOwns(entry.id)))
    .forEach((entry) => {
      const card = document.createElement('article');
      const selected = kioskDraft && kioskDraft[entry.slot] === entry.id;
      const owned = kioskOwns(entry.id);
      card.className = 'kiosk-card' + (owned ? ' owned' : '') + (selected ? ' equipped' : '');
      const preview = document.createElement('div');
      preview.className = 'kiosk-card-preview';
      renderAvatar(preview, { ...kioskDraft, [entry.slot]: entry.id });
      card.appendChild(preview);
      const name = document.createElement('div');
      name.className = 'kiosk-card-name';
      name.textContent = entry.name;
      const desc = document.createElement('div');
      desc.className = 'kiosk-card-desc';
      desc.textContent = entry.description;
      const price = document.createElement('div');
      price.className = 'kiosk-price';
      price.textContent = entry.isCore ? 'Kostenlose Basis' : entry.price === 0 ? 'Frei' : entry.price + ' Kohle';
      if (entry.percent) price.textContent = '−' + entry.percent + ' % · ' + entry.price + ' Kohle';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn-sm ' + (selected ? 'btn-gold' : 'btn-ghost');
      button.textContent = selected ? 'In der Anprobe' : 'Anprobieren';
      button.addEventListener('click', () => {
        kioskDraft[entry.slot] = entry.id;
        renderKiosk();
      });
      if (!owned && entry.price > 0) {
        const buy = document.createElement('button');
        buy.type = 'button';
        buy.className = 'btn btn-gold btn-sm';
        buy.textContent = 'Kaufen';
        buy.addEventListener('click', () => openKioskBuy(entry.id));
        card.append(preview, name, desc, price, button, buy);
      } else {
        card.append(preview, name, desc, price, button);
      }
      grid.appendChild(card);
    });
}

function resetKioskDraft() {
  if (kioskAccount) kioskDraft = cloneAvatar(kioskAccount.avatar);
  renderKiosk();
}

async function saveKioskAvatar() {
  if (kioskBusy || !kioskAccount || draftUnowned().length) return;
  kioskBusy = true;
  renderKiosk();
  try {
    const data = await kioskApi('/api/me/avatar', 'PUT', {
      expectedVersion: kioskAccount.avatarVersion,
      avatar: kioskDraft
    });
    applyKioskAccount(data);
    showToast('Avatar gespeichert.');
  } catch (error) {
    showToast(
      error.code === 'VERSION'
        ? 'Der Avatar wurde auf einem anderen Gerät geändert. Bitte neu laden.'
        : 'Der Avatar wurde nicht gespeichert.'
    );
  } finally {
    kioskBusy = false;
    renderKiosk();
  }
}

function openKioskBuy(id) {
  const item = kioskItem(id);
  if (!item || !kioskAccount) return;
  kioskBuyId = id;
  const title = document.getElementById('kioskBuyTitle');
  const text = document.getElementById('kioskBuyText');
  const preview = document.getElementById('kioskBuyPreview');
  const confirm = document.getElementById('kioskBuyConfirm');
  if (title) title.textContent = item.name;
  if (text) {
    text.textContent =
      'Preis ' + item.price + ' Kohle. Kontostand ' + kioskAccount.kohle + ' Kohle, danach ' +
      Math.max(0, kioskAccount.kohle - item.price) + ' Kohle.';
  }
  if (preview) renderAvatar(preview, { ...kioskDraft, [item.slot]: item.id });
  if (confirm) {
    confirm.disabled = kioskAccount.kohle < item.price;
    confirm.textContent = 'Für ' + item.price + ' Kohle kaufen';
  }
  const modal = document.getElementById('kioskBuyModal');
  if (modal) modal.classList.remove('hidden');
  if (confirm && !confirm.disabled) confirm.focus();
}

function closeKioskBuy() {
  kioskBuyId = '';
  if (typeof closeModal === 'function') closeModal('kioskBuyModal');
}

async function confirmKioskBuy() {
  const item = kioskItem(kioskBuyId);
  const confirm = document.getElementById('kioskBuyConfirm');
  if (!item || kioskBusy) return;
  kioskBusy = true;
  if (confirm) confirm.disabled = true;
  const previous = kioskAccount.kohle;
  try {
    const result = await kioskApi('/api/kiosk/purchases', 'POST', {
      cosmeticId: item.id,
      expectedPrice: item.price,
      catalogVersion: item.version,
      idempotencyKey: 'buy-' + item.id + '-' + Date.now()
    });
    if (result.account) applyKioskAccount({ ...kioskAccount, ...result.account, catalog: kioskAccount.catalog });
    // Erfolgreicher Neukauf: ausgegebene Kohle und ownedCosmetics im lokalen State nachführen
    if (!result.alreadyOwned) {
      const paid = Number(item.price) || 0;
      state.totalKohleSpent = (state.totalKohleSpent || 0) + paid;
      if (!Array.isArray(state.ownedCosmetics)) state.ownedCosmetics = [];
      if (!state.ownedCosmetics.includes(item.id)) state.ownedCosmetics.push(item.id);
      if (typeof saveState === 'function') saveState();
      if (typeof checkAchievements === 'function') {
        const newAchs = checkAchievements();
        if (Array.isArray(newAchs) && newAchs.length && typeof _modalQueue !== 'undefined') {
          newAchs.forEach((ach) => _modalQueue.push({ type: 'achievement', achievement: ach }));
          if (typeof processModalQueue === 'function') processModalQueue();
        }
      }
      if (typeof window.firebaseUploadScore === 'function') {
        window.firebaseUploadScore(state).catch((e) => console.warn('Firebase Upload:', e));
      }
    }
    closeKioskBuy();
    showToast(result.alreadyOwned ? 'Bereits in deinem Besitz.' : item.name + ' gekauft.');
  } catch (error) {
    if (kioskAccount) kioskAccount.kohle = previous;
    if (error.code === 'PRICE_CHANGED' && error.offer) {
      const found = kioskAccount.catalog.items.find((entry) => entry.id === item.id);
      if (found) Object.assign(found, error.offer);
      openKioskBuy(item.id);
      showToast('Der Preis hat sich geändert. Bitte erneut bestätigen.');
    } else if (error.code === 'FUNDS') {
      showToast('Dafür reicht die Kohle nicht.');
    } else {
      showToast('Der Kauf wurde nicht gespeichert.');
    }
  } finally {
    kioskBusy = false;
    renderKiosk();
  }
}

function toggleKioskAdmin() {
  if (!(window.NLSecurity && NLSecurity.isAdmin())) return;
  showToast('Preisänderungen brauchen das Server-Geheimnis KIOSK_ADMIN_TOKEN. Das Oberflächenpasswort ändert das Konto nicht.');
}

window.kioskNoteKohle = function (amount) {
  if (!kioskName || !amount) return;
  const key = 'kohle' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  kioskApi('/api/me/kohle', 'POST', { xp: 10, kohle: amount, idempotencyKey: key })
    .then((data) => {
      state.kohle = data.kohle;
      if (kioskAccount) kioskAccount.kohle = data.kohle;
      if (typeof render === 'function') render();
    })
    .catch(() => {
      state.kohle = Math.max(0, (state.kohle || 0) - amount);
      if (typeof render === 'function') render();
    });
};

document.addEventListener('DOMContentLoaded', () => {
  if (typeof state !== 'undefined' && state.name) {
    kioskApi('/api/me/kiosk', 'GET')
      .then((data) => {
        applyKioskAccount(data);
        markKioskUnlock();
      })
      .catch(() => openAccountSession());
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeKioskBuy();
  });
});

const SETTINGS_HAIR = {
  male: [
    ['hair-short', 'Kurz'],
    ['hair-thecaesar', 'Caesar'],
    ['hair-shortwaved', 'Wellen'],
    ['hair-none', 'Ohne']
  ],
  female: [
    ['hair-bob', 'Bob'],
    ['hair-long', 'Lang'],
    ['hair-curls', 'Locken'],
    ['hair-none', 'Ohne']
  ],
  divers: [
    ['hair-short', 'Kurz'],
    ['hair-bob', 'Bob'],
    ['hair-long', 'Lang'],
    ['hair-curls', 'Locken'],
    ['hair-thecaesar', 'Caesar'],
    ['hair-none', 'Ohne']
  ]
};
const SETTINGS_BEARD = [
  ['beard-none', 'Keiner'],
  ['beard-stubble', 'Stoppeln'],
  ['beard-full', 'Vollbart'],
  ['beard-moustache', 'Schnurrbart']
];
let settingsAvatarGender = 'male';
let settingsAvatarDraft = null;

function resetSettingsAvatar() {
  settingsAvatarDraft = null;
  settingsAvatarGender = state.avatarGender || (state.gender === 'female' ? 'female' : 'male');
  renderSettingsAvatar();
}

function renderSettingsAvatar() {
  if (!settingsAvatarDraft) settingsAvatarDraft = Object.assign(defaultAvatar(), state.avatar || {});
  const avatar = settingsAvatarDraft;
  if (settingsAvatarGender === 'female') avatar.beardStyle = 'beard-none';
  const gender = document.getElementById('settingsAvatarGender');
  const skin = document.getElementById('settingsAvatarSkin');
  const hair = document.getElementById('settingsAvatarHair');
  const beard = document.getElementById('settingsAvatarBeard');
  const beardLabel = document.getElementById('settingsAvatarBeardLabel');
  if (!gender || !skin || !hair || !beard) return;
  gender.innerHTML = [
    ['male', 'Männlich'],
    ['female', 'Weiblich'],
    ['divers', 'Divers']
  ]
    .map(
      ([id, label]) =>
        `<button type="button" class="avatar-chip${settingsAvatarGender === id ? ' selected' : ''}" onclick="pickSettingsAvatar('gender','${id}')">${label}</button>`
    )
    .join('');
  skin.innerHTML = Array.from({ length: 10 }, (_, index) => {
    const id = 'skin-natural-' + String(index + 1).padStart(2, '0');
    const color = (window.NL_AVATAR_RENDER && NL_AVATAR_RENDER[id] && NL_AVATAR_RENDER[id].skinColor) || 'ccc';
    return `<button type="button" class="avatar-swatch${avatar.skinColor === id ? ' selected' : ''}" style="background:#${color}" onclick="pickSettingsAvatar('skin','${id}')" aria-label="${id}"></button>`;
  }).join('');
  hair.innerHTML = SETTINGS_HAIR[settingsAvatarGender]
    .map(
      ([id, label]) =>
        `<button type="button" class="avatar-chip${avatar.hairStyle === id ? ' selected' : ''}" onclick="pickSettingsAvatar('hair','${id}')">${label}</button>`
    )
    .join('');
  const showBeard = settingsAvatarGender !== 'female';
  beard.hidden = !showBeard;
  if (beardLabel) beardLabel.hidden = !showBeard;
  beard.innerHTML = SETTINGS_BEARD.map(
    ([id, label]) =>
      `<button type="button" class="avatar-chip${avatar.beardStyle === id ? ' selected' : ''}" onclick="pickSettingsAvatar('beard','${id}')">${label}</button>`
  ).join('');
  if (typeof renderAvatar === 'function') renderAvatar(document.getElementById('settingsProfilePic'), avatar);
}

function pickSettingsAvatar(field, value) {
  const avatar = Object.assign(defaultAvatar(), settingsAvatarDraft || state.avatar || {});
  if (field === 'gender') {
    settingsAvatarGender = value;
    const styles = SETTINGS_HAIR[value].map((entry) => entry[0]);
    if (!styles.includes(avatar.hairStyle)) avatar.hairStyle = styles[0];
    if (value === 'female') avatar.beardStyle = 'beard-none';
  }
  if (field === 'skin') avatar.skinColor = value;
  if (field === 'hair') avatar.hairStyle = value;
  if (field === 'beard') avatar.beardStyle = value;
  settingsAvatarDraft = avatar;
  renderSettingsAvatar();
}

function saveSettingsAvatar() {
  const first = !state.avatarCreated;
  state.avatar = Object.assign(defaultAvatar(), settingsAvatarDraft || state.avatar || {});
  state.avatarCreated = true;
  state.avatarGender = settingsAvatarGender;
  if (typeof saveState === 'function') saveState();
  if (kioskAccount && typeof saveOnboardingAvatar === 'function') {
    saveOnboardingAvatar(state.avatar).catch(() => {});
  }
  if (typeof render === 'function') render();
  if (first && typeof checkAchievements === 'function') {
    const unlocked = checkAchievements();
    if (unlocked.length && typeof scheduleModals === 'function') scheduleModals([], unlocked);
  }
  showToast(first ? 'Dein erster Avatar ist gespeichert.' : 'Avatar gespeichert.');
}
