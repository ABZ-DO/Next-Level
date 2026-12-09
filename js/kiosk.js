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

function pinAccountName() {
  if (typeof state !== 'undefined' && state && state.name) return state.name;
  if (typeof _obName !== 'undefined' && _obName) return _obName;
  return '';
}

function showPinMessage(code) {
  const who = pinAccountName();
  const text =
    code === 'PIN_WRONG'
      ? who
        ? 'Der PIN für „' + who + '“ stimmt nicht.'
        : 'Der PIN stimmt nicht.'
      : code === 'PIN_FORMAT'
        ? 'Der PIN besteht aus 4 bis 8 Ziffern.'
        : who
          ? 'Für „' + who + '“ ist ein PIN hinterlegt.'
          : 'Für diesen Nickname ist ein PIN hinterlegt.';
  const title = document.getElementById('pinGateTitle');
  if (title) title.textContent = who ? 'PIN für ' + who : 'PIN';
  const nameLine = document.getElementById('pinGateName');
  if (nameLine) nameLine.textContent = who;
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

async function switchLocalNickname() {
  await kioskApi('/api/session/end', 'POST').catch(() => {});
  localStorage.removeItem('nlv6');
  localStorage.removeItem('nlv5');
  // Anderer Nickname, andere Person: Adminrechte nicht mitgeben.
  if (window.NLSecurity) NLSecurity.lockAdmin();
  location.reload();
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
  delete el.dataset.frame;
  if (window.NLSecurity) NLSecurity.fillPic(el, entry && entry.profilePic);
}

function kioskItem(id) {
  return (kioskAccount && kioskAccount.catalog ? kioskAccount.catalog.items : []).find((entry) => entry.id === id) || null;
}

function kioskOwns(id) {
  if (!kioskAccount) return false;
  if (kioskAccount.coreIds.includes(id) || kioskAccount.ownedIds.includes(id)) return true;
  // Wie der Server: Teile mit Grundpreis 0 gehören jedem. Sonst ließe sich eine kostenlose Frisur nie speichern.
  const item = kioskItem(id);
  return !!(item && Number(item.basePrice) === 0);
}

function draftDirty() {
  if (!kioskAccount || !kioskDraft) return false;
  return JSON.stringify(kioskDraft) !== JSON.stringify(kioskAccount.avatar);
}

function draftUnowned() {
  if (!kioskDraft) return [];
  // Diese Felder beschreiben das Format und sind keine Teile aus dem Katalog. Der Server überspringt dieselben.
  const meta = ['schemaVersion', 'assetVersion', 'style', 'styleVersion', 'seed', 'version', 'updatedAt'];
  return Object.keys(defaultAvatar()).filter((slot) => !meta.includes(slot) && !kioskOwns(kioskDraft[slot]));
}

function renderKiosk() {
  updateKioskTabLabel();
  const wallet = document.getElementById('kioskKohle');
  if (wallet) wallet.textContent = (kioskAccount ? kioskAccount.kohle : state.kohle || 0).toLocaleString('de-DE');
  updateKioskGear();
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
  const stageTitle = document.getElementById('kioskStageTitle');
  if (stageTitle) {
    const titleText = typeof nlTitleText === 'function' ? nlTitleText(kioskDraft.title) : '';
    stageTitle.textContent = titleText ? (state.name || 'Du') + ' ' + titleText : '';
  }
  const pending = document.getElementById('kioskPending');
  const missing = draftUnowned().map((slot) => kioskItem(kioskDraft[slot])).filter(Boolean);
  if (pending) {
    // Was in der Anprobe steckt und noch nicht gekauft ist, lässt sich direkt hier kaufen.
    pending.textContent = '';
    if (missing.length) {
      const lead = document.createElement('div');
      lead.className = 'kiosk-pending-lead';
      lead.textContent = 'Zum Speichern fehlt noch der Kauf:';
      pending.appendChild(lead);
      missing.forEach((entry) => {
        const row = document.createElement('div');
        row.className = 'kiosk-pending-row';
        const label = document.createElement('span');
        label.textContent = entry.name;
        const buy = document.createElement('button');
        buy.type = 'button';
        buy.className = 'btn btn-gold btn-sm';
        buy.textContent = 'Kaufen · ' + entry.price + ' Kohle';
        buy.addEventListener('click', () => openKioskBuy(entry.id));
        row.append(label, buy);
        pending.appendChild(row);
      });
    }
  }
  const save = document.getElementById('kioskSaveBtn');
  if (save) save.disabled = kioskBusy || !draftDirty() || missing.length > 0;
  placeKioskPreview();
  renderKioskFilters();
  renderKioskCards();
}

/** Die Vorschau bleibt beim Scrollen stehen. Der Abstand nach oben richtet sich nach der Kopfzeile. */
function placeKioskPreview() {
  const col = document.getElementById('kioskPreviewCol');
  if (!col) return;
  // Kopfzeile und Tableiste kleben beide oben. Auf schmalen Bildschirmen ragt die Tableiste unter der Kopfzeile hervor.
  let edge = 2;
  [document.querySelector('header'), document.querySelector('.app-nav')].forEach((bar) => {
    if (!bar) return;
    const style = getComputedStyle(bar);
    if (style.position !== 'sticky' && style.position !== 'fixed') return;
    edge = Math.max(edge, bar.getBoundingClientRect().height + (parseFloat(style.top) || 0));
  });
  col.style.setProperty('--kiosk-top', Math.round(edge) + 14 + 'px');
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

/**
 * Look mit einem Teil angezogen. Ein Motiv gibt es nur auf dem „Shirt mit Motiv“, das kommt dann gleich mit.
 * Die Motive von Avataaars sind weiß: Auf einem weißen Shirt wären sie unsichtbar, daher wird es dann marineblau.
 */
function kioskLookWith(entry, base) {
  const look = { ...(base || kioskDraft), [entry.slot]: entry.id };
  if (entry.slot === 'clothesGraphic' && entry.id !== 'graphic-none') {
    look.clothes = 'clothes-graphic';
    if (look.clothesColor === 'top-color-white') look.clothesColor = 'top-color-navy';
  }
  return look;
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
      if (entry.slot === 'title') {
        // Titel sieht man nicht am Avatar, daher steht der Text in der Vorschau.
        preview.classList.add('kiosk-title-preview');
        const text = typeof nlTitleText === 'function' ? nlTitleText(entry.id) : '';
        preview.textContent = text ? (state.name || 'Du') + ' ' + text : 'ohne Kiosk-Titel';
      } else {
        renderAvatar(preview, kioskLookWith(entry));
      }
      card.appendChild(preview);
      const name = document.createElement('div');
      name.className = 'kiosk-card-name';
      name.textContent = (entry.icon ? entry.icon + ' ' : '') + entry.name;
      const desc = document.createElement('div');
      desc.className = 'kiosk-card-desc';
      desc.textContent = entry.description || '';
      desc.hidden = !entry.description;
      const price = document.createElement('div');
      price.className = 'kiosk-price';
      price.textContent = entry.isCore ? 'Kostenlose Basis' : entry.price === 0 ? 'Frei' : entry.price + ' Kohle';
      let until = null;
      if (owned && !entry.isCore && entry.price > 0) {
        price.textContent = '✓ Gehört dir';
        price.classList.add('owned');
      } else if (entry.percent) {
        // Sonderangebot: neuer Preis, alter Preis durchgestrichen, Band mit dem Nachlass.
        price.textContent = '';
        const now = document.createElement('span');
        now.className = 'kiosk-price-now';
        now.textContent = entry.price + ' Kohle';
        const old = document.createElement('span');
        old.className = 'kiosk-price-old';
        old.textContent = entry.basePrice;
        price.append(now, old);
        const ribbon = document.createElement('span');
        ribbon.className = 'kiosk-ribbon';
        ribbon.textContent = '−' + entry.percent + ' %';
        card.appendChild(ribbon);
        if (entry.endsAt) {
          until = document.createElement('div');
          until.className = 'kiosk-until';
          until.textContent = 'Angebot bis ' + kioskWhen(entry.endsAt);
        }
      }
      const actions = document.createElement('div');
      actions.className = 'kiosk-card-actions';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn-sm btn-ghost' + (selected ? ' is-on' : '');
      button.textContent = selected ? 'Angezogen' : 'Anprobieren';
      button.addEventListener('click', () => {
        kioskDraft = kioskLookWith(entry);
        renderKiosk();
      });
      actions.appendChild(button);
      if (!owned && entry.price > 0) {
        const buy = document.createElement('button');
        buy.type = 'button';
        buy.className = 'btn btn-gold btn-sm';
        buy.textContent = 'Kaufen';
        buy.addEventListener('click', () => openKioskBuy(entry.id));
        actions.appendChild(buy);
      }
      card.append(preview, name, desc, price);
      if (until) card.appendChild(until);
      card.appendChild(actions);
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
    const titleBefore = (kioskAccount.avatar && kioskAccount.avatar.title) || '';
    const data = await kioskApi('/api/me/avatar', 'PUT', {
      expectedVersion: kioskAccount.avatarVersion,
      avatar: kioskDraft
    });
    applyKioskAccount(data);
    if (typeof nlAfterAvatarSave === 'function') nlAfterAvatarSave(titleBefore, (data.avatar && data.avatar.title) || '');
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
  const short = item.price - kioskAccount.kohle;
  const fmt = (value) => Number(value).toLocaleString('de-DE') + ' Kohle';
  const set = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };
  if (title) title.textContent = item.name;
  set('kioskBuyPrice', fmt(item.price));
  set('kioskBuyHave', fmt(kioskAccount.kohle));
  set('kioskBuyRestLabel', short > 0 ? 'Es fehlen' : 'Danach');
  set('kioskBuyRest', fmt(short > 0 ? short : kioskAccount.kohle - item.price));
  if (text) {
    text.textContent =
      short > 0
        ? 'Dafür reicht deine Kohle noch nicht. Kohle bekommst du mit jedem Code, jeder Challenge und der ABZ-Box.'
        : 'Nach dem Kauf gehört dir das Teil für immer. Anziehen und speichern kannst du es danach.';
    text.classList.toggle('short', short > 0);
  }
  if (preview) {
    preview.classList.toggle('kiosk-title-preview', item.slot === 'title');
    if (item.slot === 'title') {
      delete preview.dataset.frame;
      const titleText = typeof nlTitleText === 'function' ? nlTitleText(item.id) : '';
      preview.textContent = (state.name || 'Du') + ' ' + titleText;
    } else {
      renderAvatar(preview, kioskLookWith(item));
    }
  }
  if (confirm) {
    confirm.disabled = short > 0;
    confirm.textContent = short > 0 ? 'Zu wenig Kohle' : 'Für ' + item.price + ' Kohle kaufen';
  }
  const modal = document.getElementById('kioskBuyModal');
  if (modal) {
    // Das Fenster muss direkt am Body hängen, sonst sperrt eine Kachel mit Weichzeichner es ein.
    if (modal.parentElement !== document.body) document.body.appendChild(modal);
    modal.classList.remove('hidden');
  }
  const focusOn = confirm && !confirm.disabled ? confirm : document.getElementById('kioskBuyCancel');
  if (focusOn) focusOn.focus();
}

function closeKioskBuy() {
  kioskBuyId = '';
  if (typeof closeModal === 'function') closeModal('kioskBuyModal');
}

async function confirmKioskBuy() {
  const item = kioskItem(kioskBuyId);
  const confirm = document.getElementById('kioskBuyConfirm');
  if (!item || kioskBusy || !kioskAccount) return;
  if (kioskAccount.kohle < item.price) {
    showToast('Dafür reicht die Kohle nicht.');
    return;
  }
  kioskBusy = true;
  if (confirm) confirm.disabled = true;
  const previous = kioskAccount.kohle;
  // Die Anprobe überlebt den Kauf. Ohne das setzt der neue Kontostand sie auf den gespeicherten Avatar zurück.
  const draftBefore = cloneAvatar(kioskDraft);
  try {
    const result = await kioskApi('/api/kiosk/purchases', 'POST', {
      cosmeticId: item.id,
      expectedPrice: item.price,
      catalogVersion: item.version,
      idempotencyKey: 'buy-' + item.id + '-' + Date.now()
    });
    if (result.account) applyKioskAccount({ ...kioskAccount, ...result.account, catalog: kioskAccount.catalog });
    kioskDraft = draftBefore;
    // Erfolgreicher Neukauf: ausgegebene Kohle und ownedCosmetics im lokalen State nachführen
    if (!result.alreadyOwned) {
      const paid = Number(item.price) || 0;
      state.totalKohleSpent = (state.totalKohleSpent || 0) + paid;
      if (!Array.isArray(state.ownedCosmetics)) state.ownedCosmetics = [];
      if (!state.ownedCosmetics.includes(item.id)) state.ownedCosmetics.push(item.id);
      if (typeof nlAfterPurchase === 'function') nlAfterPurchase(item, paid);
      if (typeof saveState === 'function') saveState();
      if (typeof checkAchievements === 'function') {
        const newAchs = checkAchievements();
        if (Array.isArray(newAchs) && newAchs.length && typeof scheduleModals === 'function') {
          if (typeof saveState === 'function') saveState();
          scheduleModals([], newAchs);
        }
      }
      if (typeof window.firebaseUploadScore === 'function') {
        window.firebaseUploadScore(state).catch((e) => console.warn('Firebase Upload:', e));
      }
    }
    closeKioskBuy();
    // Gekauftes gleich in die Anprobe legen: Wer kauft, will das Teil tragen.
    if (kioskDraft && kioskOwns(item.id)) kioskDraft[item.slot] = item.id;
    showToast(result.alreadyOwned ? 'Bereits in deinem Besitz.' : item.name + ' gekauft. Jetzt „Avatar speichern“.');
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

/** Datum und Uhrzeit für Angebote, z. B. „24.12., 18:00“. */
function kioskWhen(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    ...(sameYear ? {} : { year: 'numeric' }),
    hour: '2-digit',
    minute: '2-digit'
  });
}

/* ============================== Kiosk-Verwaltung (Admin) ============================== */
/*
 * Zahnrad im Kiosk. Name, Beschreibung, Icon, Preis, Sichtbarkeit und Sonderangebot je Cosmetic.
 * Gespeichert wird über den Kontoserver. Der prüft den Adminmodus selbst (Sitzungsmerker aus js/security.js)
 * und rechnet Preise allein aus, die Oberfläche zeigt nur an.
 */
let kioskAdminItems = [];
let kioskAdminCategories = [];
let kioskAdminId = '';
let kioskAdminBusy = false;

function kioskAdminAllowed() {
  if (!(window.NLSecurity && NLSecurity.isAdmin())) return false;
  return typeof nlAdminView === 'function' ? nlAdminView() : true;
}

/** Zahnrad nur in der Adminansicht. Wer sie verlässt, sieht auch das offene Verwaltungsfenster nicht weiter. */
function updateKioskGear() {
  const allowed = kioskAdminAllowed();
  const gear = document.getElementById('kioskGearBtn');
  if (gear) gear.hidden = !allowed;
  if (!allowed) {
    const modal = document.getElementById('kioskAdminModal');
    if (modal && !modal.classList.contains('hidden')) modal.classList.add('hidden');
    kioskAdminItems = [];
    kioskAdminId = '';
  }
}

async function kioskAdminApi(path, method, body) {
  const proof = window.NLSecurity && typeof NLSecurity.adminProof === 'function' ? NLSecurity.adminProof() : '';
  const response = await fetch(path, {
    method,
    headers: { ...kioskHeaders(), 'x-nl-admin-proof': proof },
    credentials: 'same-origin',
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.code || 'ERROR');
    error.code = data.code || 'ERROR';
    throw error;
  }
  return data;
}

function kioskAdminError(error) {
  const code = error && error.code;
  if (code === 'ADMIN') return 'Der Kontoserver erkennt den Adminmodus nicht. Bitte den Admin-Code neu eingeben.';
  if (code === 'NAME') return 'Der Name fehlt.';
  if (code === 'PRICE') return 'Der Preis muss zwischen 1 und 100.000 Kohle liegen.';
  if (code === 'DISCOUNT') return 'Der Rabatt braucht 1 bis 99 % und ein Ende nach dem Beginn.';
  if (code === 'ICON') return 'Als Icon geht nur ein Emoji.';
  if (code === 'RTDB') return 'Die Datenbank hat die Änderung nicht angenommen.';
  if (code === 'NOT_FOUND') return 'Der Kontoserver kennt die Kiosk-Verwaltung noch nicht. Bitte den Server neu starten.';
  return 'Der Kontoserver ist nicht erreichbar.';
}

function kioskAdminItem(id) {
  return kioskAdminItems.find((entry) => entry.id === id) || null;
}

async function openKioskAdmin() {
  if (!kioskAdminAllowed()) return;
  const modal = document.getElementById('kioskAdminModal');
  const list = document.getElementById('kioskAdminList');
  const form = document.getElementById('kioskAdminForm');
  if (!modal || !list || !form) return;
  // Das Fenster muss direkt am Body hängen, sonst sperrt eine Kachel mit Weichzeichner es ein.
  if (modal.parentElement !== document.body) document.body.appendChild(modal);
  modal.classList.remove('hidden');
  if (!kioskAdminItems.length) {
    list.innerHTML = '<p class="hint">Lädt …</p>';
    form.innerHTML = '<p class="hint">Wähle links ein Cosmetic.</p>';
  }
  try {
    const data = await kioskAdminApi('/api/admin/kiosk', 'GET');
    kioskAdminItems = Array.isArray(data.items) ? data.items : [];
    kioskAdminCategories = Array.isArray(data.categories) ? data.categories : [];
    const select = document.getElementById('kioskAdminCategory');
    if (select && select.options.length <= 1) {
      kioskAdminCategories.forEach((category) => {
        const option = document.createElement('option');
        option.value = category.id;
        option.textContent = category.label;
        select.appendChild(option);
      });
    }
    renderKioskAdminList();
    renderKioskAdminForm();
  } catch (error) {
    kioskAdminItems = [];
    list.innerHTML = '';
    const count = document.getElementById('kioskAdminCount');
    if (count) count.textContent = '';
    form.textContent = '';
    const note = document.createElement('p');
    note.className = 'hint';
    note.textContent = kioskAdminError(error);
    form.appendChild(note);
  }
}

function closeKioskAdmin() {
  if (kioskAdminDirty() && !window.confirm('Ungespeicherte Änderungen verwerfen?')) return;
  if (typeof closeModal === 'function') closeModal('kioskAdminModal');
}

function kioskAdminFiltered() {
  const query = (document.getElementById('kioskAdminSearch')?.value || '').trim().toLowerCase();
  const category = document.getElementById('kioskAdminCategory')?.value || '';
  const status = document.getElementById('kioskAdminStatus')?.value || '';
  return kioskAdminItems.filter((item) => {
    if (category && item.category !== category) return false;
    if (status === 'priced' && !item.priced) return false;
    if (status === 'sale' && !item.discount) return false;
    if (status === 'hidden' && item.isVisible) return false;
    if (status === 'changed' && !item.changed) return false;
    if (!query) return true;
    return [item.name, item.description, item.id, item.defaults && item.defaults.name].join(' ').toLowerCase().includes(query);
  });
}

function renderKioskAdminList() {
  const list = document.getElementById('kioskAdminList');
  if (!list) return;
  const esc = NLSecurity.esc;
  const items = kioskAdminFiltered();
  const count = document.getElementById('kioskAdminCount');
  if (count) count.textContent = items.length + ' von ' + kioskAdminItems.length + ' Cosmetics';
  const row = (item) => {
    const price = item.isCore ? 'Basis' : item.priced ? item.price + ' K' : 'frei';
    return (
      `<button type="button" class="be-item${item.id === kioskAdminId ? ' active' : ''}${item.isVisible ? '' : ' ka-off'}" data-id="${esc(item.id)}" onclick="editKioskAdminItem(this.dataset.id)">` +
      `<span class="be-name">${esc((item.icon ? item.icon + ' ' : '') + item.name)}</span>` +
      (item.discount ? `<span class="be-tag${item.discountActive ? ' ka-sale' : ''}">${item.discountActive ? '−' + item.discount.percent + ' %' : 'Rabatt ruht'}</span>` : '') +
      (item.isVisible ? '' : '<span class="be-tag off">aus</span>') +
      `<span class="ka-price${item.priced ? '' : ' free'}">${esc(price)}</span>` +
      `</button>`
    );
  };
  const html = kioskAdminCategories
    .map((category) => {
      const rows = items.filter((item) => item.category === category.id);
      return rows.length ? `<div class="be-sep">${esc(category.label)}</div>` + rows.map(row).join('') : '';
    })
    .join('');
  list.innerHTML = html || '<p class="hint">Kein Cosmetic passt zu dieser Auswahl.</p>';
}

/** Das Formular gilt als bearbeitet, sobald ein Feld vom zuletzt gezeichneten Stand abweicht. */
function kioskAdminDirty() {
  const form = document.getElementById('kioskAdminForm');
  if (!form) return false;
  return [...form.querySelectorAll('[data-orig]')].some((field) => {
    const now = field.type === 'checkbox' ? String(field.checked) : field.value;
    return now !== field.getAttribute('data-orig');
  });
}

function editKioskAdminItem(id) {
  if (id !== kioskAdminId && kioskAdminDirty() && !window.confirm('Ungespeicherte Änderungen verwerfen?')) return;
  kioskAdminId = id;
  renderKioskAdminList();
  renderKioskAdminForm();
}

/** ISO-Zeit in das Format, das ein datetime-local-Feld erwartet (Ortszeit). */
function kioskAdminLocal(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (!value || Number.isNaN(date.getTime())) return '';
  const pad = (number) => String(number).padStart(2, '0');
  return (
    date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + 'T' + pad(date.getHours()) + ':' + pad(date.getMinutes())
  );
}

function renderKioskAdminForm() {
  const form = document.getElementById('kioskAdminForm');
  if (!form) return;
  const item = kioskAdminItem(kioskAdminId);
  if (!item) {
    form.innerHTML =
      '<p class="hint">Wähle links ein Cosmetic. Hier änderst du Name, Beschreibung, Icon und Preis, blendest Teile aus und legst Sonderangebote mit Zeitraum fest.</p>';
    return;
  }
  const esc = NLSecurity.esc;
  const orig = (value) => ` data-orig="${esc(value)}"`;
  const category = kioskAdminCategories.find((entry) => entry.id === item.category);
  const group = category ? category.groups.find((entry) => entry.slot === item.slot) : null;
  const groupLabel = category && group && category.groups.length > 1 && group.label !== category.label ? group.label : '';
  const where = [category && category.label, groupLabel, item.isCore ? 'Basisteil' : '']
    .filter(Boolean)
    .join(' · ');
  const sale = item.discount || null;
  const from = sale && !sale.permanent ? kioskAdminLocal(sale.startsAt) : '';
  const to = sale && !sale.permanent ? kioskAdminLocal(sale.endsAt) : '';
  let priceHint = 'Auslieferungsstand: ' + item.defaults.basePrice + ' Kohle.';
  if (item.isCore) priceHint = 'Basisteile gehören allen. Preis, Sonderangebot und Ausblenden gibt es dafür nicht.';
  else if (!item.priced) priceHint = 'Dieses Teil ist kostenlos. Es lässt sich umbenennen und ausblenden, aber nicht bepreisen.';
  form.innerHTML =
    `<div class="ka-head"><div class="ka-preview" id="kioskAdminPreview"></div><div><h4>${esc(item.name)}</h4><p class="hint">${esc(where)}</p></div></div>` +
    `<div class="be-grid">` +
    `<label class="be-field be-small"><span>Icon</span><input class="field-input" id="kaIcon" maxlength="8" placeholder="—" title="Ein Emoji, das vor dem Namen steht. Leer lassen geht auch." value="${esc(item.icon)}"${orig(item.icon)} /></label>` +
    `<label class="be-field"><span>Name</span><input class="field-input" id="kaName" maxlength="60" value="${esc(item.name)}"${orig(item.name)} /></label>` +
    `</div>` +
    `<label class="be-field"><span>Beschreibung</span><textarea class="field-input" id="kaDesc" maxlength="160" rows="2"${orig(item.description)}>${esc(item.description)}</textarea></label>` +
    (item.slot === 'title' ? '<p class="hint">Der Name gilt für das Regal. Der Titel neben dem Nickname bleibt, wie er hinterlegt ist.</p>' : '') +
    `<label class="be-field"><span>Preis in Kohle</span><input class="field-input" id="kaPrice" type="number" min="1" max="100000" step="1" value="${item.priced ? item.basePrice : ''}"${orig(item.priced ? item.basePrice : '')} ${item.priced ? '' : 'disabled placeholder="kostenlos"'} oninput="updateKioskAdminSale()" /></label>` +
    `<p class="hint">${esc(priceHint)}</p>` +
    `<label class="be-check"><input type="checkbox" id="kaVisible" ${item.isVisible ? 'checked' : ''}${orig(String(!!item.isVisible))} ${item.isCore ? 'disabled' : ''} /> Im Kiosk anzeigen. Ausgeblendete Teile sieht nur, wer sie schon besitzt oder trägt.</label>` +
    (item.priced
      ? `<div class="ka-box"><h5>Sonderangebot</h5>` +
        `<div class="be-grid ka-sale-row">` +
        `<label class="be-field ka-percent"><span>Rabatt in %</span><input class="field-input" id="kaPercent" type="number" min="1" max="99" step="1" placeholder="keiner" value="${sale ? sale.percent : ''}"${orig(sale ? sale.percent : '')} oninput="updateKioskAdminSale(true)" /></label>` +
        `<label class="be-field"><span>Von</span><input class="field-input" id="kaFrom" type="datetime-local" value="${from}"${orig(from)} oninput="updateKioskAdminSale()" /></label>` +
        `<label class="be-field"><span>Bis</span><input class="field-input" id="kaTo" type="datetime-local" value="${to}"${orig(to)} oninput="updateKioskAdminSale()" /></label>` +
        `</div>` +
        `<label class="be-check"><input type="checkbox" id="kaPermanent" ${sale && sale.permanent ? 'checked' : ''}${orig(String(!!(sale && sale.permanent)))} onchange="updateKioskAdminSale(true)" /> Dauerhaft, ohne Enddatum</label>` +
        `<p class="ka-state" id="kaSaleState"></p></div>`
      : '') +
    `<div class="be-actions">` +
    `<button type="button" class="btn btn-gold btn-sm" id="kaSave" onclick="saveKioskAdminItem()">Speichern</button>` +
    (item.priced && sale ? `<button type="button" class="btn btn-ghost btn-sm" onclick="removeKioskAdminSale()">Sonderangebot beenden</button>` : '') +
    (item.changed ? `<button type="button" class="btn btn-ghost btn-sm" onclick="resetKioskAdminItem()">Auf Auslieferungsstand</button>` : '') +
    `</div>`;
  const preview = document.getElementById('kioskAdminPreview');
  if (preview) {
    if (item.slot === 'title') {
      preview.classList.add('ka-title');
      const text = typeof nlTitleText === 'function' ? nlTitleText(item.id) : '';
      preview.textContent = text ? ((state && state.name) || 'Du') + ' ' + text : 'ohne Kiosk-Titel';
    } else if (typeof renderAvatar === 'function') {
      const base = kioskDraft || Object.assign(defaultAvatar(), (state && state.avatar) || {});
      renderAvatar(preview, kioskLookWith(item, base));
    }
  }
  updateKioskAdminSale();
}

/**
 * Liest das Sonderangebot aus dem Formular und zeigt, was daraus wird.
 * Rückgabe: { ok, discount, message }. discount ist null, wenn kein Rabatt eingetragen ist.
 */
function updateKioskAdminSale(prefill) {
  const note = document.getElementById('kaSaleState');
  const percentField = document.getElementById('kaPercent');
  if (!percentField) return { ok: true, discount: null, message: '' };
  const permanent = !!document.getElementById('kaPermanent')?.checked;
  const fromField = document.getElementById('kaFrom');
  const toField = document.getElementById('kaTo');
  const raw = percentField.value.trim();
  const percent = Math.trunc(Number(raw));
  const base = Math.trunc(Number(document.getElementById('kaPrice')?.value));
  const show = (ok, message, tone, discount) => {
    if (note) {
      note.textContent = message;
      note.classList.toggle('on', tone === 'on');
      note.classList.toggle('bad', tone === 'bad');
    }
    return { ok, discount: discount || null, message };
  };
  if (fromField) fromField.disabled = permanent || !raw;
  if (toField) toField.disabled = permanent || !raw;
  if (!raw) return show(true, 'Kein Sonderangebot. Es gilt der Preis oben.', '');
  if (!(percent >= 1 && percent <= 99) || String(percent) !== raw) {
    return show(false, 'Der Rabatt muss eine ganze Zahl zwischen 1 und 99 sein.', 'bad');
  }
  const priceOk = base >= 1 && base <= 100000;
  // Gleiche Rechnung wie der Kontoserver: kaufmännisch gerundet, nie unter 1 Kohle.
  const reduced = priceOk ? Math.max(1, Math.floor((base * (100 - percent) + 50) / 100)) : 0;
  const deal = priceOk ? reduced + ' statt ' + base + ' Kohle' : percent + ' % Nachlass';
  if (permanent) return show(true, 'Dauerhaft: ' + deal + '.', 'on', { percent, permanent: true });
  if (prefill && fromField && toField && !fromField.value && !toField.value) {
    // Vorschlag: ab jetzt, eine Woche lang.
    const start = new Date();
    start.setSeconds(0, 0);
    fromField.value = kioskAdminLocal(start);
    toField.value = kioskAdminLocal(new Date(start.getTime() + 7 * 86400000));
  }
  const start = fromField && fromField.value ? new Date(fromField.value) : null;
  const end = toField && toField.value ? new Date(toField.value) : null;
  if (!start || !end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return show(false, 'Bitte Beginn und Ende eintragen oder „Dauerhaft“ anhaken.', 'bad');
  }
  if (end <= start) return show(false, 'Das Ende muss nach dem Beginn liegen.', 'bad');
  const discount = { percent, permanent: false, startsAt: start.toISOString(), endsAt: end.toISOString() };
  const now = Date.now();
  if (now >= end.getTime()) return show(true, 'Dieser Zeitraum ist vorbei. Der Rabatt gilt nicht mehr.', 'bad', discount);
  if (now < start.getTime()) {
    return show(true, 'Geplant: ' + deal + ', von ' + kioskWhen(start) + ' bis ' + kioskWhen(end) + '.', '', discount);
  }
  return show(true, 'Läuft gerade: ' + deal + ', bis ' + kioskWhen(end) + '.', 'on', discount);
}

function kioskAdminApply(saved) {
  const index = kioskAdminItems.findIndex((entry) => entry.id === saved.id);
  if (index >= 0) kioskAdminItems[index] = saved;
  renderKioskAdminList();
  renderKioskAdminForm();
  kioskRefreshCatalog();
}

/** Nach einer Änderung in der Verwaltung: das eigene Regal neu laden, die Anprobe bleibt. */
function kioskRefreshCatalog() {
  if (!kioskAccount) return;
  const draft = kioskDraft ? cloneAvatar(kioskDraft) : null;
  kioskApi('/api/me/kiosk', 'GET')
    .then((data) => {
      applyKioskAccount(data);
      if (draft) {
        kioskDraft = draft;
        renderKiosk();
      }
    })
    .catch(() => {});
}

async function saveKioskAdminItem() {
  const item = kioskAdminItem(kioskAdminId);
  if (!item || kioskAdminBusy || !kioskAdminAllowed()) return;
  const value = (id) => (document.getElementById(id)?.value || '').trim();
  const body = {
    name: value('kaName'),
    description: value('kaDesc'),
    icon: value('kaIcon'),
    isVisible: item.isCore ? true : !!document.getElementById('kaVisible')?.checked
  };
  if (!body.name) {
    showToast('Der Name fehlt.');
    document.getElementById('kaName')?.focus();
    return;
  }
  if (item.priced) {
    const price = Number(value('kaPrice'));
    if (!Number.isInteger(price) || price < 1 || price > 100000) {
      showToast('Der Preis muss eine ganze Zahl zwischen 1 und 100.000 sein.');
      document.getElementById('kaPrice')?.focus();
      return;
    }
    body.basePrice = price;
    const sale = updateKioskAdminSale();
    if (!sale.ok) {
      showToast(sale.message);
      return;
    }
    body.discount = sale.discount;
  }
  kioskAdminBusy = true;
  const button = document.getElementById('kaSave');
  if (button) button.disabled = true;
  try {
    const saved = await kioskAdminApi('/api/admin/kiosk/' + encodeURIComponent(item.id), 'PUT', body);
    kioskAdminApply(saved);
    showToast('Gespeichert. Gilt ab sofort für alle.');
  } catch (error) {
    showToast(kioskAdminError(error));
    if (button) button.disabled = false;
  } finally {
    kioskAdminBusy = false;
  }
}

function removeKioskAdminSale() {
  const percent = document.getElementById('kaPercent');
  if (!percent) return;
  percent.value = '';
  updateKioskAdminSale();
  saveKioskAdminItem();
}

async function resetKioskAdminItem() {
  const item = kioskAdminItem(kioskAdminId);
  if (!item || kioskAdminBusy || !kioskAdminAllowed()) return;
  if (!window.confirm('„' + item.name + '“ auf den Auslieferungsstand zurücksetzen?\n\nName, Beschreibung, Icon, Preis, Sichtbarkeit und Sonderangebot gehen zurück.')) return;
  kioskAdminBusy = true;
  try {
    const saved = await kioskAdminApi('/api/admin/kiosk/' + encodeURIComponent(item.id), 'DELETE');
    kioskAdminApply(saved);
    showToast('Zurückgesetzt.');
  } catch (error) {
    showToast(kioskAdminError(error));
  } finally {
    kioskAdminBusy = false;
  }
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
  window.addEventListener('resize', placeKioskPreview);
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
