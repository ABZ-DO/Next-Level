/**
 * Kiosk am eindeutigen Namen.
 * Im Browsermodus sind Käufe Teil des lokalen Spielstands; PIN-Konten nutzen die API.
 */
let kioskAccount = null;
let kioskDraft = null;
let kioskName = '';
let kioskCategory = 'all';
let kioskSlot = '';
let kioskPage = 1;
const KIOSK_PAGE_SIZE = 12;
let kioskOwnedOnly = false;
let kioskOffersOnly = false;
let kioskBudgetOnly = false;
let kioskBusy = false;
let kioskBuyId = '';
let kioskBuyOffer = null;
let kioskOpening = null;
let kioskProgressPending = '';
let kioskNeedsPin = false;
let kioskSigningOut = false;
let kioskSeasonTimer = null;
let kioskCatalogRefresh = null;
let kioskShareSaving = null;
const KIOSK_SIGNED_OUT = 'nlAccountSignedOut';
const kioskPendingGrants = new Set();
const accountSaveKey = (name) => 'nlAccountSave:' + encodeURIComponent(name);
let kioskBrowserDraftName = '';
let kioskBrowserDraftBase;
const kioskStandardTryOns = new Map();
const KIOSK_AVATAR_META = new Set(['schemaVersion', 'assetVersion', 'style', 'styleVersion', 'seed', 'version', 'updatedAt']);

function kioskInBrowser() {
  return typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase();
}

function kioskShopAccount() {
  if (!kioskInBrowser()) return kioskAccount;
  if (!state.name || kioskNeedsPin || kioskSigningOut || signedOutAccount()?.name === state.name) return null;
  return {
    name: state.name,
    avatar: normalizeKioskAvatar(state.avatar),
    kohle: kioskSpent(state.kohle),
    ownedIds: state.ownedCosmetics || [],
    catalog: kioskBrowserCatalog()
  };
}

function kioskHeaders() {
  return { 'content-type': 'application/json', 'x-nl-request': '1' };
}

async function kioskApi(path, method, body) {
  const canSendAdminProof = path === '/api/kiosk/purchases' || path === '/api/me/avatar' || path.split('?')[0] === '/api/me/leaderboard';
  const headers = canSendAdminProof && typeof nlAdminView === 'function' && nlAdminView() && typeof nlCloudAdminHeaders === 'function'
    ? await nlCloudAdminHeaders() : kioskHeaders();
  const response = await fetch(path, {
    method,
    headers,
    credentials: 'same-origin',
    body: body === undefined ? undefined : JSON.stringify(body),
    ...(typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? { signal: AbortSignal.timeout(10000) } : {})
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const code = data?.code || (response.status === 404 ? 'NOT_FOUND' : 'ERROR');
    const error = new Error(code);
    error.code = code;
    error.offer = data?.offer || null;
    throw error;
  }
  if (!data) throw Object.assign(new Error('API_RESPONSE'), { code: 'API_RESPONSE' });
  if (path === '/api/session/end' && typeof nlSyncFirebaseSession === 'function') {
    await nlSyncFirebaseSession({ end: true });
  }
  return data;
}

function cloneAvatar(avatar) {
  return JSON.parse(JSON.stringify(avatar || defaultAvatar()));
}

const AVATAR_GENDERS = new Set(['male', 'female', 'divers']);
const KIOSK_HISTORY_ACHIEVEMENTS = ['buy_1', 'buy_5', 'buy_10', 'spend_100', 'spend_1k', 'spend_10k'];
// Older API versions did not distinguish starter gifts from purchases. These items
// could have been gifts; a newer snapshot or a confirmed purchase can disambiguate.
const AMBIGUOUS_STARTER_IDS = new Set([
  'hair-thecaesar', 'hair-shortwaved', 'hair-bob', 'hair-curls',
  'hair-brown', 'hair-blonde', 'mouth-default', 'mouth-serious', 'beard-stubble', 'beard-full'
]);

function kioskSpent(value) {
  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : 0;
}

function mergeKioskHistory(account, purchase) {
  const localIds = Array.isArray(state.ownedCosmetics) ? state.ownedCosmetics : [];
  const coreIds = new Set(account.coreIds || []);
  const purchasedIds = Array.isArray(account.purchasedIds)
    ? account.purchasedIds
    : (account.ownedIds || []).filter((id) => !coreIds.has(id) && !AMBIGUOUS_STARTER_IDS.has(id));
  const owned = Array.from(new Set([...localIds, ...purchasedIds, purchase?.id]
    .filter((id) => typeof id === 'string' && id)));
  const receipts = Array.isArray(account.purchasedIds) ? account.purchasedIds : state.kioskPurchasedIds || [];
  const confirmed = [...new Set([...receipts, purchase?.id].filter((id) => typeof id === 'string' && id))];
  const confirmedChanged = JSON.stringify(state.kioskPurchasedIds || []) !== JSON.stringify(confirmed);
  const previousSpent = kioskSpent(state.totalKohleSpent);
  // Kohle aus Codes und anderen Gutschriften steht nicht in den Kaufbelegen.
  const spent = confirmed.length
    ? Math.max(previousSpent, kioskSpent(account.totalKohleSpent),
      purchase ? purchase.spentBefore + purchase.price : 0)
    : 0;
  const changed = owned.length !== localIds.length || owned.some((id, i) => id !== localIds[i]) || spent !== previousSpent;
  state.ownedCosmetics = owned;
  state.kioskPurchasedIds = confirmed;
  state.totalKohleSpent = spent;
  return changed || confirmedChanged;
}

function restoreKioskAchievements(account) {
  const supported = new Set([...KIOSK_HISTORY_ACHIEVEMENTS, 'avatar_anlegen']);
  const grantedIds = (account.kioskAchievementIds || []).filter((id) => supported.has(id));
  if (account.undercoverUnlocked) grantedIds.push('undercover');
  const unlocked = state.unlockedAchievements ||= [];
  const existing = new Set(unlocked.map((ach) => ach.id));
  let changed = false;
  for (const id of grantedIds) {
    if (existing.has(id)) continue;
    unlocked.push({ id, ts: 0 });
    existing.add(id);
    if (id === 'avatar_anlegen') state.avatarCreated = true;
    changed = true;
  }
  return changed;
}

function recordAvatarCreation(gender) {
  state.avatarCreated = true;
  if (AVATAR_GENDERS.has(gender)) state.avatarGender = gender;
  return [];
}

function kioskAvatarAchievements() {
  if (!state.x?.kioskStandardAvatarSaved || typeof checkAchievements !== 'function' ||
      state.unlockedAchievements?.some((entry) => entry.id === 'avatar_anlegen')) return [];
  return checkAchievements({ ids: ['avatar_anlegen'] });
}

function applyKioskAccount(data, { acceptSavedAvatar = false, syncProgress = false, freshLogin = false, purchase } = {}) {
  const previous = kioskName === (state.name || '') ? kioskAccount : null;
  const catalog = data.catalog || previous?.catalog;
  // A slow progress/credit reply must not apply an older account snapshot.
  const stale = previous?.accountVersion && data.accountVersion && previous.accountVersion !== data.accountVersion
    ? previous.accountVersion > data.accountVersion
    : previous?.serverTime > data.serverTime;
  const latest = stale ? previous : data;
  const edits = previous && kioskDraft && (!acceptSavedAvatar || stale)
    ? Object.entries(kioskDraft).filter(([slot, value]) => previous.avatar?.[slot] !== value)
    : [];
  const avatar = cloneAvatar(latest.avatar);
  const unlocked = !!latest.kioskUnlockedAt;
  const newRevision = (latest.adminRevision || 0) > (state.adminRevision || 0);
  const advanced = Number(latest.prestige) > (state.prestige || 0);
  const missingProgress = !(state.totalXP || state.xp || state.prestige) && latest.xp > 0;
  const syncXp = newRevision || advanced || (syncProgress && (freshLogin || missingProgress));
  const avatarChanged = JSON.stringify(state.avatar) !== JSON.stringify(avatar);
  let changed = !previous || syncXp || state.kohle !== latest.kohle || state.kioskUnlocked !== unlocked || avatarChanged;
  if (!previous || (acceptSavedAvatar && !stale)) kioskStandardTryOns.clear();
  kioskAccount = { ...latest, catalog };
  kioskName = state.name || '';
  kioskDraft = Object.assign(cloneAvatar(avatar), Object.fromEntries(edits));
  state.avatar = avatar;
  state.kohle = latest.kohle;
  state.kioskUnlocked = unlocked;
  for (const field of ['gender', 'avatarGender']) {
    if (AVATAR_GENDERS.has(latest[field]) && state[field] !== latest[field]) {
      state[field] = latest[field];
      changed = true;
    }
  }
  if (latest.avatarCreated === true && !state.avatarCreated) {
    state.avatarCreated = true;
    changed = true;
  }
  const consent = latest.leaderboardConsent;
  if (Number.isSafeInteger(latest.lbToggles) && state.lbToggles !== latest.lbToggles) {
    state.lbToggles = latest.lbToggles;
    changed = true;
  }
  if (typeof latest.shareKiosk === 'boolean' && state.x?.shareKiosk !== latest.shareKiosk) {
    (state.x ||= {}).shareKiosk = latest.shareKiosk;
    changed = true;
  }
  const shareToggle = document.getElementById('shareKioskToggle');
  if (shareToggle && !kioskShareSaving) shareToggle.checked = state.x?.shareKiosk !== false;
  const consentChanged = typeof consent === 'boolean' &&
    (state.lbConsent !== consent || state.lbOptOut === consent) &&
    !(typeof leaderboardLeavePending === 'function' && leaderboardLeavePending()) &&
    !(typeof lbJoiningName === 'string' && lbJoiningName === state.name);
  if (consentChanged) {
    state.lbConsent = consent;
    state.lbOptOut = !consent;
    changed = true;
  }
  const activity = state.x ||= {};
  if (latest.avatarStandardSaved === true && !activity.kioskStandardAvatarSaved) {
    activity.kioskStandardAvatarSaved = true;
    changed = true;
  }
  const activityXp = latest.accountActivityXP || 0;
  const activityKohle = latest.accountActivityKohle || 0;
  const deltaXp = Math.max(0, activityXp - (activity.accountActivityXP || 0));
  const deltaKohle = Math.max(0, activityKohle - (activity.accountActivityKohle || 0));
  if ((deltaXp || deltaKohle) && previous && typeof nlTrackGain === 'function') nlTrackGain(deltaXp, deltaKohle);
  if (syncXp) {
    state.xp = latest.xp || 0;
    state.totalXP = Math.max(state.totalXP || 0, state.xp, latest.totalXP || 0);
    state.prestige = Math.max(state.prestige || 0, latest.prestige || 0);
    if (latest.module) state.module = latest.module;
    state.adminRevision = latest.adminRevision || 0;
    if (advanced && typeof applyPrestigeTheme === 'function') applyPrestigeTheme(state.prestige);
  } else if (deltaXp) {
    state.xp = Math.min(5000000, (state.xp || 0) + deltaXp);
    state.totalXP = Math.min(5000000, (state.totalXP || 0) + deltaXp);
  }
  if (deltaXp || deltaKohle) {
    if (deltaXp) activity.accountActivityXP = activityXp;
    if (deltaKohle) activity.accountActivityKohle = activityKohle;
    changed = true;
  }
  const historyChanged = mergeKioskHistory(latest, purchase);
  const restoredAchievements = restoreKioskAchievements(latest);
  const historyAchievements = kioskAvatarAchievements();
  if ((historyChanged || (!previous && (state.ownedCosmetics.length || state.totalKohleSpent))) &&
      typeof checkAchievements === 'function') {
    historyAchievements.push(...checkAchievements({ ids: KIOSK_HISTORY_ACHIEVEMENTS }));
  }
  if (Number.isSafeInteger(latest.lbToggles) && latest.lbToggles >= 10 && typeof checkAchievements === 'function') {
    historyAchievements.push(...checkAchievements({ ids: ['undercover'] }));
  }
  changed ||= historyChanged || restoredAchievements || historyAchievements.length > 0;
  // Saving an API response must not trigger the same progress request again.
  if (changed && typeof saveState === 'function') saveState({ syncKiosk: false });
  if (latest.showUnlockPopup && !previous?.showUnlockPopup) {
    const modal = document.getElementById('kioskUnlockModal');
    if (modal) modal.classList.remove('hidden');
  }
  renderSettingsAvatarCorner();
  if (avatarChanged && typeof syncOwnLeaderboardAvatar === 'function') syncOwnLeaderboardAvatar();
  if (catalog !== previous?.catalog) scheduleKioskAvailability(catalog);
  if (changed && typeof render === 'function') render();
  if (consentChanged && typeof initLiveLeaderboard === 'function') initLiveLeaderboard();
  if (document.getElementById('tab-achievements')?.classList.contains('active')) updateTitleSelector();
  renderKiosk();
  if (historyAchievements.length && typeof scheduleModals === 'function') scheduleModals([], historyAchievements);
  // Konto kam später als der Adminmodus: dann jetzt freischalten, nicht erst beim nächsten Tab-Wechsel.
  if (!unlocked && typeof nlAdminUnlockKiosk === 'function') nlAdminUnlockKiosk();
}

async function openAccountSession(pin, nameOverride, reauthenticate = false, starterAvatar, gender) {
  const name = nameOverride || (state && state.name) || '';
  if (kioskSigningOut) return 'offline';
  if (!name) {
    kioskAccount = null;
    kioskName = '';
    renderKiosk();
    return 'offline';
  }
  const signedOut = signedOutAccount();
  if (!reauthenticate && signedOut?.name === name) {
    kioskNeedsPin = true;
    showSignedOutGate(signedOut);
    return 'pin';
  }
  if (typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase()) {
    let profile;
    if (nameOverride || (reauthenticate && (signedOut?.pinSet || state.x?.browserPinAccount))) {
      try {
        profile = await nlReadDirectPinProfile(name, pin);
      } catch (error) {
        if (['PIN_WRONG', 'PIN_REQUIRED', 'PIN_FORMAT'].includes(error.code)) {
          kioskNeedsPin = true;
          showPinMessage(error.code);
          return 'pin';
        }
        return error.code === 'NO_LEGACY_PIN' ? 'no-pin' : 'offline';
      }
      if (kioskSigningOut || (nameOverride && typeof _obName !== 'undefined' && _obName !== name)) return 'offline';
    }
    if (state.name !== name) {
      const saved = localStorage.getItem(accountSaveKey(name));
      if (saved && loadState(saved, { countOpen: false }) && state.name === name) {
        applyTheme(state.theme);
        applyFontCombo(state.fontCombo, false);
        applyPrestigeTheme(state.prestige);
      } else if (profile) {
        state.name = name;
        if (typeof profile.module === 'string') state.module = profile.module;
        if (AVATAR_GENDERS.has(profile.gender)) state.gender = profile.gender;
        state.avatarGender = AVATAR_GENDERS.has(profile.avatarGender) ? profile.avatarGender : state.gender;
        state.avatar = { ...defaultAvatar(), ...profile.avatar };
        for (const key of ['xp', 'totalXP', 'kohle', 'prestige']) {
          if (Number.isFinite(profile[key])) state[key] = Math.max(0, Math.min(key === 'prestige' ? PRESTIGE_CONFIG.length - 1 : 5_000_000, Math.trunc(profile[key])));
        }
        if (profile.owned) state.ownedCosmetics = Object.keys(profile.owned);
        if (profile.kioskUnlockedAt) state.kioskUnlocked = true;
        state.introCompleted = true;
      } else return 'offline';
    }
    kioskNeedsPin = false;
    if (profile) {
      (state.x ||= {}).browserPinAccount = true;
      const registeredAt = NLSecurity.leaderTimestamp(profile.createdAt);
      if (registeredAt != null) state.x.browserRegistrationAt = registeredAt;
    }
    window._kioskPinSet = !!state.x?.browserPinAccount;
    if (nameOverride && typeof saveState === 'function') {
      saveState();
      localStorage.removeItem(accountSaveKey(name));
    }
    if (signedOut) localStorage.removeItem(KIOSK_SIGNED_OUT);
    if (reauthenticate) {
      if (typeof initSocial === 'function') initSocial();
      if (typeof initLiveLeaderboard === 'function') initLiveLeaderboard();
    }
    return 'ok';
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
    adminRevision: state.adminRevision || 0,
    starterAvatar,
    gender: AVATAR_GENDERS.has(gender) ? gender : undefined
  })
    .then((data) => {
      const newLocalProfile = state.name !== name;
      const saved = newLocalProfile && !data.created && localStorage.getItem(accountSaveKey(name));
      const restored = !!saved && loadState(saved, { countOpen: false });
      state.name = name;
      state._lastKnownName = name;
      window._kioskJustCreated = !!data.created;
      window._kioskPinSet = !!data.pinSet;
      kioskNeedsPin = false;
      if (signedOut) localStorage.removeItem(KIOSK_SIGNED_OUT);
      applyKioskAccount(data, { syncProgress: !data.created, freshLogin: newLocalProfile && !restored });
      if (typeof nlQueueRewardSync === 'function') nlQueueRewardSync(true);
      if (data.shareKiosk == null && state.x?.shareKiosk === false) {
        saveKioskSharePreference(false, true).catch(() => {});
      }
      if (!data.created && data.lbToggles == null && state.lbToggles > 0) {
        kioskApi('/api/me/progress', 'POST', { migrateLbToggles: state.lbToggles })
          .then((latest) => { if (state.name === name && kioskName === name) applyKioskAccount(latest); })
          .catch(() => {});
      }
      if (typeof nlSyncFirebaseSession === 'function') {
        nlSyncFirebaseSession().then(async (connected) => {
          if (!connected || state.name !== name || kioskSigningOut) return;
          if (typeof showArchivedAccount === 'function' && await showArchivedAccount(name)) return;
          if (typeof initSocial === 'function') initSocial();
          if (typeof initLiveLeaderboard === 'function') initLiveLeaderboard();
          if (typeof nlQueueStats === 'function') nlQueueStats();
          if (state.lbConsent && !state.lbOptOut) window.firebaseUploadScore?.(state);
        });
      }
      if (newLocalProfile) {
        localStorage.removeItem(accountSaveKey(name));
        if (restored) {
          applyTheme(state.theme);
          applyFontCombo(state.fontCombo, false);
          applyPrestigeTheme(state.prestige);
        }
      }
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
  const gateInput = document.getElementById('pinGateInput');
  if (gateInput) gateInput.hidden = false;
  if (gateText) gateText.textContent = code === 'PIN_REQUIRED' ? text + ' Nach der Anmeldung merkt sich dieser Browser dich 24 Stunden.' : text;
  if (gate) gate.classList.remove('hidden');
  gateInput?.focus();
}

function signedOutAccount() {
  try { return JSON.parse(localStorage.getItem(KIOSK_SIGNED_OUT)); }
  catch { return null; }
}

function showSignedOutGate(account) {
  const gate = document.getElementById('pinGate');
  const input = document.getElementById('pinGateInput');
  const alreadyShown = gate && !gate.classList.contains('hidden');
  document.getElementById('pinGateTitle').textContent = 'Wieder anmelden';
  document.getElementById('pinGateName').textContent = account.name;
  document.getElementById('pinGateText').textContent = account.pinSet
    ? 'Gib deinen PIN ein, um weiterzuspielen.'
    : 'Dein Spielstand bleibt gespeichert. Mit „Weiter“ meldest du dich wieder an.';
  if (input) input.hidden = !account.pinSet;
  gate?.classList.remove('hidden');
  if (!alreadyShown) (account.pinSet ? input : gate?.querySelector('.btn-gold'))?.focus();
}

async function signOutAccount() {
  if (!state.name || kioskSigningOut) return;
  kioskSigningOut = true;
  closeUserMenu();
  try {
    await kioskOpening;
    if (typeof prestigeSaving !== 'undefined') await prestigeSaving;
    await Promise.all([...kioskPendingGrants]);
    if (window.firebase?.auth && firebase.auth().currentUser) await firebase.auth().signOut();
    const direct = typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase();
    if (!direct) await kioskApi('/api/session/end', 'POST');
    localStorage.setItem(KIOSK_SIGNED_OUT, JSON.stringify({ name: state.name, pinSet: !!window._kioskPinSet }));
    if (window.NLSecurity) NLSecurity.lockAdmin();
    location.reload();
  } catch (error) {
    kioskSigningOut = false;
    showToast('Abmelden fehlgeschlagen. Bitte versuch es erneut.');
  }
}

window.addEventListener('storage', (event) => {
  if (event.key === KIOSK_SIGNED_OUT && event.newValue && signedOutAccount()?.name === state.name) location.reload();
});

async function lookupAccountName(name) {
  return kioskApi('/api/session/lookup', 'POST', { name });
}

async function suggestAccountName(name) {
  return kioskApi('/api/session/suggest', 'POST', { name });
}

async function setAccountPin(pin, oldPin) {
  if (kioskInBrowser()) return nlSetDirectAccountPin(state.name, pin, oldPin || '');
  return kioskApi('/api/me/pin', 'POST', { pin, oldPin: oldPin || '' });
}

function saveAccountGender(gender) {
  const name = state.name;
  if (!kioskAccount || kioskName !== name || kioskSigningOut || kioskNeedsPin || !AVATAR_GENDERS.has(gender)) return;
  const request = kioskApi('/api/me/progress', 'POST', { gender, adminRevision: state.adminRevision || 0 }).then((data) => {
    if (kioskName === name && state.name === name) applyKioskAccount(data);
    return data;
  });
  const pending = request.catch(() => {}).finally(() => kioskPendingGrants.delete(pending));
  kioskPendingGrants.add(pending);
  return request;
}

function syncKioskConsent(result) {
  if (!result || !kioskAccount || kioskName !== state.name || (result.accountVersion || 0) < (kioskAccount.accountVersion || 0)) return;
  kioskAccount = { ...kioskAccount, ...result };
}

function saveKioskSharePreference(on, migrate = false) {
  if (kioskInBrowser()) {
    if (!kioskShopAccount()) return Promise.reject(Object.assign(new Error('SESSION'), { code: 'SESSION' }));
    try {
      persistBrowserKiosk({ x: { ...state.x, shareKiosk: !!on } });
      return Promise.resolve(!!on);
    } catch (error) {
      return Promise.reject(error);
    }
  }
  if (kioskShareSaving) return kioskShareSaving;
  const name = state.name;
  if (!kioskAccount || kioskName !== name || kioskSigningOut || kioskNeedsPin) {
    return Promise.reject(Object.assign(new Error('SESSION'), { code: 'SESSION' }));
  }
  const request = kioskApi('/api/me/progress', 'POST', { shareKiosk: !!on, migrateShareKiosk: migrate })
    .then((data) => {
      if (typeof data.shareKiosk !== 'boolean') throw Object.assign(new Error('API_RESPONSE'), { code: 'API_RESPONSE' });
      if (kioskName === name && state.name === name) applyKioskAccount(data);
      return data.shareKiosk;
    }).finally(() => { kioskShareSaving = null; });
  kioskShareSaving = request;
  const pending = request.catch(() => {}).finally(() => kioskPendingGrants.delete(pending));
  kioskPendingGrants.add(pending);
  return request;
}

async function saveOnboardingAvatar(avatar) {
  if (!kioskAccount) return null;
  const next = { ...kioskAccount.avatar, ...avatar, schemaVersion: 2, style: 'avataaars', assetVersion: 1, seed: kioskAccount.avatar.seed };
  const saved = await kioskApi('/api/me/avatar', 'PUT', {
    expectedVersion: kioskAccount.avatarVersion,
    avatar: next
  });
  applyKioskAccount(saved, { acceptSavedAvatar: true });
  return saved;
}

async function switchLocalNickname() {
  if (kioskSigningOut) return;
  kioskSigningOut = true;
  try {
    await kioskOpening;
    if (typeof prestigeSaving !== 'undefined') await prestigeSaving;
    await Promise.all([...kioskPendingGrants]);
    if (state.name) localStorage.setItem(accountSaveKey(state.name), persistableState());
    if (typeof nlUsesDirectFirebase !== 'function' || !nlUsesDirectFirebase()) await kioskApi('/api/session/end', 'POST');
    localStorage.removeItem(KIOSK_SIGNED_OUT);
    localStorage.removeItem('nlv6');
    localStorage.removeItem('nlv5');
    if (window.NLSecurity) NLSecurity.lockAdmin();
    location.reload();
  } catch {
    kioskSigningOut = false;
    showToast('Nickname konnte nicht gewechselt werden. Bitte versuch es erneut.');
  }
}

async function submitAccountPin() {
  const pin = (document.getElementById('pinGateInput')?.value || '').trim();
  const result = await openAccountSession(pin, undefined, true);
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
  const admin = typeof nlAdminView === 'function' && nlAdminView();
  if (kioskInBrowser()) {
    return !!(state.name && !kioskNeedsPin && !kioskSigningOut && (admin || state.kioskUnlocked || rankQualifiesForKiosk()));
  }
  return !!(kioskAccount && (kioskAccount.kioskUnlockedAt || admin));
}

function rankQualifiesForKiosk() {
  const prestige = state && state.prestige ? state.prestige : 0;
  if (prestige >= 1) return true;
  const rank = typeof getCurrentRank === 'function' ? getCurrentRank() : null;
  return !!(rank && rank.level >= 7);
}

function markKioskUnlock() {
  if (!state || !state.name) return;
  if (kioskInBrowser()) {
    if (rankQualifiesForKiosk()) state.kioskUnlocked = true;
    return;
  }
  if (!kioskAccount || kioskName !== state.name) {
    if (!kioskNeedsPin) openAccountSession();
    return;
  }
  const name = kioskName;
  if (kioskProgressPending === name || kioskAccount.kioskUnlockedAt || !rankQualifiesForKiosk()) return;
  kioskProgressPending = name;
  kioskApi('/api/me/progress', 'POST', { adminRevision: state.adminRevision || 0 })
    .then((data) => {
      if (kioskName === name && state.name === name) applyKioskAccount(data);
    })
    .catch(() => {})
    .finally(() => {
      if (kioskProgressPending === name) kioskProgressPending = '';
    });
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
  if (pic && typeof renderAvatar === 'function') renderAvatar(pic, normalizeSavedKioskAvatar(state.avatar));
}

function normalizeSavedKioskAvatar(avatar) {
  return typeof normalizeKioskAvatar === 'function' ? normalizeKioskAvatar(avatar) : avatar || defaultAvatar();
}

function paintBasicHair(group, selected) {
  group?.querySelectorAll('[data-basic-hair]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.basicHair === selected));
  });
}

function setSantaBeardTint(value) {
  const hex = String(value || '').replace('#', '').toLowerCase();
  if (!/^[0-9a-f]{6}$/.test(hex) || !kioskDraft) return;
  kioskDraft.beardTint = hex;
  const stage = document.getElementById('kioskStagePreview');
  if (stage) delete stage._look;
  renderKioskDraft();
}

function tryBasicAvatarHair(id) {
  const item = kioskItem(id);
  if (item && ['hair-short', 'hair-long'].includes(id)) tryKioskItem(item);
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
    renderAvatar(el, normalizeSavedKioskAvatar(avatar));
    return;
  }
  if (entry === state && state.avatar && (kioskInBrowser() || state.name === kioskName)) {
    renderAvatar(el, normalizeSavedKioskAvatar(state.avatar));
    return;
  }
  delete el.dataset.frame;
  if (window.NLSecurity) NLSecurity.fillPic(el, entry && entry.profilePic);
}

function kioskItem(id, account = kioskShopAccount()) {
  return account?.catalog?.items.find((entry) => entry.id === id) || null;
}

function kioskOwns(id, account = kioskShopAccount()) {
  if (!account) return false;
  if (account.coreIds?.includes(id) || account.ownedIds?.includes(id)) return true;
  // Wie der Server: Teile mit Grundpreis 0 gehören jedem. Sonst ließe sich eine kostenlose Frisur nie speichern.
  const item = kioskItem(id, account);
  return !!(item && (item.isCore || Number(item.basePrice) === 0 || (kioskInBrowser() && account.avatar[item.slot] === id)));
}

function kioskChangedParts(before, after) {
  return Object.keys(defaultAvatar()).filter((slot) => !KIOSK_AVATAR_META.has(slot) && before?.[slot] !== after?.[slot]);
}

function draftDirty(account = kioskShopAccount()) {
  const tint = (kioskDraft?.beardTint || '') !== (account?.avatar?.beardTint || '');
  return !!(account && kioskDraft && (kioskChangedParts(account.avatar, kioskDraft).length || tint));
}

function draftUnowned(account = kioskShopAccount()) {
  if (!account || !kioskDraft) return [];
  return kioskChangedParts(account.avatar, kioskDraft).filter((slot) => {
    const item = kioskItem(kioskDraft[slot], account);
    return item?.slot !== slot || !kioskOwns(item.id, account);
  });
}

function kioskChangedStandardPart(account, avatar) {
  return kioskChangedParts(account.avatar, avatar).map((slot) => kioskItem(avatar[slot], account))
    .find((item) => item?.isCore && item.basePrice === 0 && kioskStandardTryOns.get(item.slot) === item.id);
}

function renderKiosk() {
  updateKioskTabLabel();
  const direct = kioskInBrowser();
  const account = kioskShopAccount();
  const wallet = document.getElementById('kioskKohle');
  if (wallet) wallet.textContent = (account?.kohle ?? state.kohle ?? 0).toLocaleString('de-DE');
  if (account && kioskBuyOffer) paintKioskBuyPrice(account, kioskBuyOffer);
  updateKioskGear();
  const signedOut = document.getElementById('kioskSignedOut');
  const lock = document.getElementById('kioskLock');
  const open = document.getElementById('kioskOpen');
  const errBox = document.getElementById('kioskError');
  const hasName = !!(state && state.name);
  if (signedOut) signedOut.hidden = hasName;
  const unlocked = isKioskUnlocked() && (!direct || !!account);
  // Fehlerbox nur sichtbar, wenn der Kiosk freigeschaltet ist und keine Lock-Ansicht aktiv ist.
  if (errBox && (!unlocked || !hasName)) errBox.hidden = true;
  if (lock) {
    lock.hidden = !hasName || unlocked;
    const text = document.getElementById('kioskLockText');
    if (text && state) {
      const rank = typeof getCurrentRank === 'function' ? getCurrentRank() : null;
      text.textContent = kioskNeedsPin
        ? direct ? 'Melde dich wieder an, um deinen Kiosk zu öffnen.' : 'Dein Rang reicht. Gib den PIN ein, damit der Kiosk am Konto aufgeht.'
        : 'Ab Rang 7: Stempel-Profi. Aktuell: ' + ((rank && rank.name) || 'Start') + ', ' + (state.xp || 0) + ' XP.';
    }
  }
  if (open) open.hidden = !unlocked;
  if (!unlocked || !account?.catalog) return;
  if (direct) {
    if (kioskBrowserDraftName !== account.name || kioskBrowserDraftBase !== state.avatar || !kioskDraft) {
      kioskDraft = cloneAvatar(account.avatar);
      kioskStandardTryOns.clear();
      kioskBrowserDraftName = account.name;
      kioskBrowserDraftBase = state.avatar;
    }
    const note = document.getElementById('kioskStageNote');
    const message = 'Käufe und dein Avatar bleiben in diesem Browser. Anprobieren ändert nur die Vorschau.';
    if (note && note.textContent !== message) note.textContent = message;
  }
  renderKioskDraft();
  placeKioskPreview();
  renderKioskFilters();
  renderKioskCards();
}

function renderKioskDraft(animateSlot) {
  paintBasicHair(document.getElementById('kioskBasicHair'), kioskDraft?.hairStyle);
  const stage = document.getElementById('kioskStagePreview');
  const visual = JSON.stringify({ ...kioskDraft, title: undefined, version: undefined, updatedAt: undefined });
  if (stage && stage._look !== visual) {
    renderAvatar(stage, kioskDraft);
    if (stage.firstElementChild) {
      stage._look = visual;
      if (animateSlot) stage.firstElementChild.classList.add('kiosk-try-pop');
    }
  }
  const dirty = draftDirty();
  const status = document.getElementById('kioskPreviewStatus');
  if (status) {
    const text = dirty ? 'Anprobe' : 'Gespeichert';
    if (status.textContent !== text) status.textContent = text;
    status.classList.toggle('dirty', dirty);
  }
  const tintBox = document.getElementById('kioskBeardTint');
  const santa = kioskDraft && (kioskDraft.costume === 'costume-santa-beard' || kioskDraft.costume === 'costume-santa');
  if (tintBox) tintBox.hidden = !santa;
  const tintInput = document.getElementById('kioskBeardTintInput');
  if (tintInput && document.activeElement !== tintInput) {
    tintInput.value = '#' + (kioskDraft?.beardTint || 'f4f1ea');
  }
  const stageTitle = document.getElementById('kioskStageTitle');
  if (stageTitle) {
    const titleText = typeof nlTitleText === 'function' ? nlTitleText(kioskDraft.title) : '';
    stageTitle.textContent = titleText ? (state.name || 'Du') + ' ' + titleText : '';
  }
  const pending = document.getElementById('kioskPending');
  const unavailable = draftUnowned();
  const missing = unavailable.map((slot) => kioskItem(kioskDraft[slot])).filter((entry) => entry?.isVisible && entry.price > 0);
  const missingKey = JSON.stringify([unavailable.length, missing.map(({ id, name, price }) => [id, name, price])]);
  if (pending && pending._items !== missingKey) {
    pending._items = missingKey;
    // Was in der Anprobe steckt und noch nicht gekauft ist, lässt sich direkt hier kaufen.
    pending.textContent = '';
    if (unavailable.length) {
      const lead = document.createElement('div');
      lead.className = 'kiosk-pending-lead';
      lead.textContent = missing.length === unavailable.length ? 'Zum Speichern fehlt noch der Kauf:'
        : 'Nicht alle Teile deiner Anprobe sind verfügbar. Wähle andere Teile oder setze die Anprobe zurück.';
      pending.appendChild(lead);
      missing.forEach((entry) => {
        const row = document.createElement('div');
        row.className = 'kiosk-pending-row';
        const label = document.createElement('span');
        label.textContent = entry.name;
        const buy = document.createElement('button');
        buy.type = 'button';
        buy.className = 'btn btn-sm kiosk-purchase-btn';
        buy.textContent = 'Kaufen · ' + entry.price + ' Kohle';
        buy.addEventListener('click', () => openKioskBuy(entry.id));
        row.append(label, buy);
        pending.appendChild(row);
      });
    }
  }
  pending?.querySelectorAll('button').forEach((button) => { button.disabled = kioskBusy; });
  const save = document.getElementById('kioskSaveBtn');
  if (save) save.disabled = kioskBusy || !dirty || unavailable.length > 0;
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
  const account = kioskShopAccount();
  if (!filters || !account?.catalog) return;
  const categories = [{ id: 'all', label: 'Alle', groups: [] }, ...account.catalog.categories];
  const current = categories.find((category) => category.id === kioskCategory) || categories[0];
  const key = JSON.stringify([kioskCategory, kioskSlot, categories]);
  if (key === filters._categories) return;
  filters._categories = key;
  filters.textContent = '';
  categories.forEach((category) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'kiosk-filter' + (kioskCategory === category.id ? ' active' : '');
    button.setAttribute('aria-pressed', String(kioskCategory === category.id));
    button.textContent = category.label;
    button.addEventListener('click', () => {
      if (kioskCategory === category.id) return;
      kioskCategory = category.id;
      kioskSlot = category.groups[0]?.slot || '';
      kioskPage = 1;
      renderKiosk();
      filters.querySelector('.active')?.focus({ preventScroll: true });
    });
    filters.appendChild(button);
  });
  if (!subs) return;
  subs.textContent = '';
  subs.hidden = current.groups.length < 2;
  if (subs.hidden) return;
  current.groups.forEach((group) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'kiosk-filter' + (kioskSlot === group.slot ? ' active' : '');
    button.setAttribute('aria-pressed', String(kioskSlot === group.slot));
    button.textContent = group.label;
    button.addEventListener('click', () => {
      if (kioskSlot === group.slot) return;
      kioskSlot = group.slot;
      kioskPage = 1;
      renderKiosk();
      subs.querySelector('.active')?.focus({ preventScroll: true });
    });
    subs.appendChild(button);
  });
}

function paintKioskToggle(id, on) {
  const button = document.getElementById(id);
  if (!button) return;
  button.classList.toggle('active', !!on);
  button.setAttribute('aria-pressed', on ? 'true' : 'false');
}

function setKioskOwnedOnly(checked) {
  kioskOwnedOnly = !!checked;
  kioskPage = 1;
  paintKioskToggle('kioskOwnedOnly', kioskOwnedOnly);
  renderKioskCards();
}

function setKioskOffersOnly(checked) {
  kioskOffersOnly = !!checked;
  kioskPage = 1;
  paintKioskToggle('kioskOffersOnly', kioskOffersOnly);
  renderKioskCards();
}

function setKioskBudgetOnly(checked) {
  kioskBudgetOnly = !!checked;
  kioskPage = 1;
  paintKioskToggle('kioskBudgetOnly', kioskBudgetOnly);
  renderKioskCards();
}

/**
 * Motive kann auch das kostenlose Basisshirt tragen. Der Renderer sorgt bei weißen
 * Shirts für Kontrast, ohne einen zusätzlichen Schnitt oder Farbton zu kaufen.
 */
function kioskLookWith(entry, base) {
  const look = { ...(base || kioskDraft), [entry.slot]: entry.id };
  if (entry.slot === 'clothesGraphic' && entry.id !== 'graphic-none' && look.clothes !== 'clothes-graphic') {
    look.clothes = 'top-tee';
  }
  return look;
}

function paintKioskTryButton(card, button, selected) {
  card.classList.toggle('equipped', selected);
  button.classList.toggle('is-on', selected);
  button.setAttribute('aria-pressed', String(selected));
  // Keep the action name stable for keyboard and screen-reader users.
  button.textContent = selected ? 'Angezogen' : 'Anprobieren';
}

function tryKioskItem(entry) {
  if (!kioskDraft || kioskBusy) return;
  const previous = kioskDraft;
  const next = kioskLookWith(entry);
  if (Object.keys(next).every((slot) => previous[slot] === next[slot])) return;
  // Only an explicit selection qualifies, not a free part applied as a side effect of a paid item.
  if (previous[entry.slot] !== entry.id) kioskStandardTryOns.set(entry.slot, entry.id);
  kioskDraft = next;
  renderKioskDraft(entry.slot);
  refreshKioskTryCards(previous);
}

function refreshKioskTryCards(previous) {
  // A normal choice only changes the selected slot. Other cards in that slot already
  // show the right look. Graphics can also change the shirt cut and color.
  const updateThumbnails = previous && kioskDraft && kioskSlot && kioskSlot !== 'title' && Object.keys(kioskDraft).some(
    (slot) => slot !== kioskSlot && !['title', 'version', 'updatedAt'].includes(slot) && previous[slot] !== kioskDraft[slot]
  );
  const grid = document.getElementById('kioskGrid');
  if (!grid) return;
  grid._draft = kioskDraft;
  grid.querySelectorAll('[data-cosmetic-id]').forEach((card) => {
    const id = card.dataset.cosmeticId;
    const selected = kioskDraft[card.dataset.slot] === id;
    if (selected !== card.classList.contains('equipped')) {
      paintKioskTryButton(card, card.querySelector('.kiosk-try-btn'), selected);
    }
    card.querySelector('.kiosk-try-btn').disabled = kioskBusy;
    const buy = card.querySelector('.kiosk-purchase-btn');
    if (buy) buy.disabled = kioskBusy;
    if (updateThumbnails) {
      const item = kioskItem(id);
      if (item) renderAvatar(card.querySelector('.kiosk-card-preview'), kioskLookWith(item));
    }
  });
}

function changeKioskPage(step) {
  kioskPage += step;
  renderKioskCards();
  const catalog = document.getElementById('kioskCatalog');
  if (!catalog) return;
  const preview = document.getElementById('kioskPreviewCol');
  const top = preview ? parseFloat(getComputedStyle(preview).top) || 0 : 0;
  const overlay = matchMedia('(max-width: 900px)').matches ? preview?.offsetHeight || 0 : 0;
  catalog.style.scrollMarginTop = Math.min(innerHeight * 0.8, top + overlay + 8) + 'px';
  catalog.focus({ preventScroll: true });
  catalog.scrollIntoView({ block: 'start' });
}

function renderKioskPages(total, count) {
  const pager = document.getElementById('kioskPages');
  if (!pager) return;
  pager.hidden = total < 2;
  const key = `${kioskPage}/${total}/${count}`;
  if (pager._key === key) return;
  pager._key = key;
  pager.innerHTML = `<button type="button" class="btn btn-ghost btn-sm" onclick="changeKioskPage(-1)" ${kioskPage <= 1 ? 'disabled' : ''}>Zurück</button>
    <span role="status">Seite ${kioskPage} von ${total} · ${count} Teile</span>
    <button type="button" class="btn btn-ghost btn-sm" onclick="changeKioskPage(1)" ${kioskPage >= total ? 'disabled' : ''}>Weiter</button>`;
}

function kioskMatchingItems(account) {
  return account.catalog.items.filter((entry) => {
    if (kioskCategory !== 'all' && entry.category !== kioskCategory) return false;
    if (kioskSlot && entry.slot !== kioskSlot) return false;
    const owned = (kioskOwnedOnly || kioskBudgetOnly || entry.isVisible === false) && kioskOwns(entry.id, account);
    if (entry.isVisible === false && !(kioskOwnedOnly && owned)) return false;
    if (kioskOwnedOnly && !owned) return false;
    if (kioskOffersOnly && !(entry.percent > 0)) return false;
    if (kioskBudgetOnly && !owned && !(entry.price <= account.kohle)) return false;
    return true;
  });
}

function renderKioskCards() {
  const grid = document.getElementById('kioskGrid');
  const account = kioskShopAccount();
  if (!grid || !account?.catalog) return;
  const matching = kioskMatchingItems(account);
  // Keep the 10 natural tones and 6 fantasy colors on the same Haut shelf.
  const pageSize = kioskCategory === 'skin' ? Math.max(KIOSK_PAGE_SIZE, matching.length) : KIOSK_PAGE_SIZE;
  const pages = Math.max(1, Math.ceil(matching.length / pageSize));
  kioskPage = Math.max(1, Math.min(kioskPage, pages));
  const start = (kioskPage - 1) * pageSize;
  const cards = matching.slice(start, start + pageSize);
  const count = document.getElementById('kioskResultCount');
  const countLabel = `${matching.length} Artikel`;
  if (count && count.textContent !== countLabel) count.textContent = countLabel;
  renderKioskPages(pages, matching.length);
  // Mixed categories show thumbnails on the saved look so one try-on never redraws a whole page.
  const thumbnailBase = !kioskSlot ? account.avatar : null;
  // Leaving the same cards in place keeps pointer and keyboard focus through account updates.
  const key = JSON.stringify([kioskCategory, kioskSlot, kioskOffersOnly, kioskOwnedOnly, kioskBudgetOnly, thumbnailBase,
    cards.some((entry) => entry.slot === 'title') ? [state.name, state.gender] : null,
    cards.map((entry) => [entry, kioskOwns(entry.id, account)])]);
  if (key === grid._catalog) {
    refreshKioskTryCards(grid._draft);
    return;
  }
  grid._catalog = key;
  grid._draft = kioskDraft;
  grid.textContent = '';
  if (!cards.length) {
    const empty = document.createElement('p');
    empty.className = 'kiosk-stage-note';
    empty.textContent = kioskBudgetOnly ? 'Keine passenden Teile in deinem Budget.' : kioskOffersOnly ? 'Keine passenden Angebote.'
      : kioskOwnedOnly ? 'Keine passenden Teile in deinem Besitz.' : 'Keine Teile in dieser Auswahl.';
    grid.appendChild(empty);
    return;
  }
  cards.forEach((entry) => {
      const card = document.createElement('article');
      const selected = kioskDraft && kioskDraft[entry.slot] === entry.id;
      const owned = kioskOwns(entry.id, account);
      card.className = 'kiosk-card' + (owned ? ' owned' : '');
      card.dataset.cosmeticId = entry.id;
      card.dataset.slot = entry.slot;
      const preview = document.createElement('div');
      preview.className = 'kiosk-card-preview';
      if (entry.slot === 'title') {
        // Titel sieht man nicht am Avatar, daher steht der Text in der Vorschau.
        preview.classList.add('kiosk-title-preview');
        const text = typeof nlTitleText === 'function' ? nlTitleText(entry.id) : '';
        preview.textContent = text ? (state.name || 'Du') + ' ' + text : 'ohne Kiosk-Titel';
      } else {
        renderAvatar(preview, kioskLookWith(entry, thumbnailBase));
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
      button.className = 'btn btn-sm btn-ghost kiosk-try-btn';
      button.disabled = kioskBusy;
      button.setAttribute('aria-label', entry.name + ' anprobieren');
      paintKioskTryButton(card, button, selected);
      button.addEventListener('click', () => tryKioskItem(entry));
      actions.appendChild(button);
      if (!owned && entry.isVisible !== false && entry.price > 0) {
        const buy = document.createElement('button');
        buy.type = 'button';
        buy.className = 'btn btn-sm kiosk-purchase-btn';
        buy.disabled = kioskBusy;
        buy.textContent = 'Kaufen';
        buy.addEventListener('click', () => openKioskBuy(entry.id));
        actions.appendChild(buy);
      }
      card.append(preview, name, desc, price);
      if (entry.season && entry.isVisible && entry.season.endsAt) {
        const season = document.createElement('span');
        season.className = 'kiosk-season-label';
        season.textContent = `${entry.season.name} · bis ${kioskWhen(entry.season.endsAt)}`;
        card.appendChild(season);
      }
      if (until) card.appendChild(until);
      card.appendChild(actions);
      grid.appendChild(card);
    });
}

function resetKioskDraft() {
  const account = kioskShopAccount();
  if (!account || kioskBusy || !draftDirty()) return;
  const previous = kioskDraft;
  kioskDraft = cloneAvatar(account.avatar);
  kioskStandardTryOns.clear();
  renderKioskDraft();
  refreshKioskTryCards(previous);
}

async function saveKioskAvatar() {
  const account = kioskShopAccount();
  if (kioskBusy || !account || !isKioskUnlocked() || !draftDirty(account) || draftUnowned(account).length) return;
  const direct = kioskInBrowser();
  const name = state.name;
  const avatar = cloneAvatar(kioskDraft);
  const standardPart = kioskChangedStandardPart(account, avatar);
  const titleBefore = account.avatar?.title || '';
  kioskBusy = true;
  try {
    renderKiosk();
    if (direct) {
      persistBrowserKiosk(standardPart ? { avatar, x: { ...state.x, kioskStandardAvatarSaved: true } } : { avatar });
      kioskStandardTryOns.clear();
      renderSettingsAvatarCorner();
      if (typeof syncOwnLeaderboardAvatar === 'function') syncOwnLeaderboardAvatar();
      const unlocked = kioskAvatarAchievements();
      if (unlocked.length) {
        try { saveState({ syncKiosk: false }); }
        catch { /* The saved avatar and eligibility are already persisted. */ }
        if (typeof scheduleModals === 'function') scheduleModals([], unlocked);
      }
      if (typeof render === 'function') render();
    } else {
      const saved = kioskApi('/api/me/avatar', 'PUT', {
        expectedVersion: account.avatarVersion,
        avatar,
        ...(standardPart && { standardPart: standardPart.id })
      });
      const pending = saved.catch(() => {}).finally(() => kioskPendingGrants.delete(pending));
      kioskPendingGrants.add(pending);
      const data = await saved;
      if (name !== state.name || name !== kioskName) return;
      if (!data.avatar) throw Object.assign(new Error('API_RESPONSE'), { code: 'API_RESPONSE' });
      applyKioskAccount(data, { acceptSavedAvatar: true });
    }
    if (typeof nlAfterAvatarSave === 'function') nlAfterAvatarSave(titleBefore, state.avatar?.title || '');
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

function paintKioskBuyPrice(account, item) {
  const text = document.getElementById('kioskBuyText');
  const confirm = document.getElementById('kioskBuyConfirm');
  const short = item.price - account.kohle;
  const fmt = (value) => Number(value).toLocaleString('de-DE') + ' Kohle';
  const set = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };
  set('kioskBuyPrice', fmt(item.price));
  set('kioskBuyHave', fmt(account.kohle));
  set('kioskBuyRestLabel', short > 0 ? 'Es fehlen' : 'Danach');
  set('kioskBuyRest', fmt(short > 0 ? short : account.kohle - item.price));
  if (text) {
    text.textContent =
      short > 0
        ? 'Dafür reicht deine Kohle noch nicht. Kohle bekommst du mit jedem Code, jeder Challenge und der ABZ-Box.'
        : 'Nach dem Kauf gehört dir das Teil für immer. Anziehen und speichern kannst du es danach.';
    text.classList.toggle('short', short > 0);
  }
  if (confirm) {
    confirm.disabled = kioskBusy || short > 0;
    confirm.textContent = short > 0 ? 'Zu wenig Kohle' : 'Für ' + item.price + ' Kohle kaufen';
  }
}

function openKioskBuy(id) {
  const account = kioskShopAccount();
  const item = kioskItem(id, account);
  if (!item || !account || !isKioskUnlocked() || item.isVisible === false || kioskOwns(id, account)) return;
  kioskBuyId = id;
  kioskBuyOffer = item;
  const title = document.getElementById('kioskBuyTitle');
  if (title) title.textContent = item.name;
  paintKioskBuyPrice(account, item);
  const preview = document.getElementById('kioskBuyPreview');
  const confirm = document.getElementById('kioskBuyConfirm');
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
  kioskBuyOffer = null;
  if (typeof closeModal === 'function') closeModal('kioskBuyModal');
}

async function confirmKioskBuy() {
  const account = kioskShopAccount();
  const direct = kioskInBrowser();
  const item = kioskBuyOffer || kioskItem(kioskBuyId, account);
  const confirm = document.getElementById('kioskBuyConfirm');
  if (!item || kioskBusy || !account || !isKioskUnlocked()) return;
  if (account.kohle < item.price) {
    showToast('Dafür reicht die Kohle nicht.');
    return;
  }
  kioskBusy = true;
  if (confirm) confirm.disabled = true;
  const name = direct ? account.name : kioskName;
  const spentBefore = kioskSpent(state.totalKohleSpent);
  try {
    if (direct) {
      if (!kioskBrowserLoaded) await refreshBrowserKioskCatalog();
      const latest = kioskShopAccount();
      if (latest?.name !== name || !isKioskUnlocked()) return;
      const offer = kioskItem(item.id);
      if (!offer?.isVisible || kioskOwns(item.id)) {
        closeKioskBuy();
        return showToast('Dieser Artikel kann gerade nicht gekauft werden.');
      }
      if (offer.price !== item.price || offer.name !== item.name) {
        openKioskBuy(item.id);
        return showToast('Das Angebot wurde aktualisiert. Bitte erneut bestätigen.');
      }
      if (latest.kohle < offer.price) return showToast('Dafür reicht die Kohle nicht.');
      persistBrowserKiosk({
        kohle: latest.kohle - offer.price,
        ownedCosmetics: [...new Set([...latest.ownedIds, item.id])],
        kioskPurchasedIds: [...new Set([...(state.kioskPurchasedIds || []), item.id])],
        totalKohleSpent: kioskSpent(state.totalKohleSpent) + offer.price
      });
      closeKioskBuy();
      kioskDraft = kioskLookWith(item);
      const achievements = typeof checkAchievements === 'function'
        ? checkAchievements({ ids: KIOSK_HISTORY_ACHIEVEMENTS }) : [];
      if (achievements.length && typeof scheduleModals === 'function') scheduleModals([], achievements);
      if (typeof nlAfterPurchase === 'function') nlAfterPurchase(item, offer.price, state.x?.shareKiosk);
      try {
        saveState({ syncKiosk: false });
      } catch {
        // The purchase itself was already stored. Never ask for a second payment.
      }
      if (typeof render === 'function') render();
      if (document.getElementById('tab-achievements')?.classList.contains('active')) updateTitleSelector();
      showToast(item.name + ' gekauft. Jetzt „Avatar speichern“.');
      return;
    }
    await kioskShareSaving?.catch(() => {});
    if (kioskAccount.shareKiosk == null && state.x?.shareKiosk === false) {
      await saveKioskSharePreference(false, true).catch(() => {});
    }
    const result = await kioskApi('/api/kiosk/purchases', 'POST', {
      cosmeticId: item.id,
      expectedPrice: item.price,
      catalogVersion: item.version,
      idempotencyKey: 'buy-' + item.id + '-' + Date.now()
    });
    if (name !== kioskName || name !== state.name) return;
    const purchase = result.alreadyOwned || result.replay ? undefined : {
      id: item.id, price: kioskSpent(result.price ?? item.price), spentBefore
    };
    if (result.account) applyKioskAccount(result.account, { purchase });
    if (purchase && typeof nlAfterPurchase === 'function') nlAfterPurchase(item, purchase.price, result.account?.shareKiosk);
    closeKioskBuy();
    // Gekauftes gleich in die Anprobe legen: Wer kauft, will das Teil tragen.
    if (kioskDraft && kioskOwns(item.id)) kioskDraft = kioskLookWith(item);
    showToast(result.alreadyOwned ? 'Bereits in deinem Besitz.' : item.name + ' gekauft. Jetzt „Avatar speichern“.');
  } catch (error) {
    if ((!direct && name !== kioskName) || name !== state.name) return;
    if (error.code === 'PRICE_CHANGED' && error.offer) {
      const found = kioskAccount.catalog.items.find((entry) => entry.id === item.id);
      if (found) Object.assign(found, error.offer);
      openKioskBuy(item.id);
      showToast('Der Preis hat sich geändert. Bitte erneut bestätigen.');
    } else if (error.code === 'FUNDS') {
      showToast('Dafür reicht die Kohle nicht.');
    } else if (error.code === 'SEASON_CLOSED' || error.code === 'HIDDEN') {
      closeKioskBuy();
      kioskRefreshCatalog();
      showToast('Dieser Artikel ist gerade nicht mehr im Sortiment.');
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
let kioskAdminSeasons = [];
let kioskAdminMode = 'items';
let kioskAdminSeasonId = '';
let kioskAdminId = '';
let kioskAdminBusy = false;

function kioskAdminAllowed() {
  if (kioskInBrowser()) return false;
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
    kioskAdminSeasons = [];
    kioskAdminMode = 'items';
    kioskAdminSeasonId = '';
    kioskAdminId = '';
  }
}

async function kioskAdminApi(path, method, body) {
  const proof = window.NLSecurity && typeof NLSecurity.adminProof === 'function' ? NLSecurity.adminProof() : '';
  const response = await fetch(path, {
    method,
    headers: typeof nlCloudAdminHeaders === 'function'
      ? await nlCloudAdminHeaders() : { ...kioskHeaders(), 'x-nl-admin-proof': proof },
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
  if (code === 'SEASON_WINDOW') return 'Trage einen gültigen Beginn und ein späteres Ende ein.';
  if (code === 'SEASON_EVENT') return 'Dieses Saison-Event ist nicht mehr verfügbar. Öffne die Verwaltung erneut.';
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
    if (!kioskAdminAllowed() || modal.classList.contains('hidden')) return;
    kioskAdminItems = Array.isArray(data.items) ? data.items : [];
    kioskAdminCategories = Array.isArray(data.categories) ? data.categories : [];
    kioskAdminSeasons = Array.isArray(data.seasons) ? data.seasons : [];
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
  if (kioskAdminBusy) return;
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
    if (status === 'season' && !item.season) return false;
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
  const count = document.getElementById('kioskAdminCount');
  const seasons = kioskAdminMode === 'seasons';
  document.getElementById('kioskAdminItemFilters').hidden = seasons;
  document.querySelectorAll('[data-ka-mode]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.kaMode === kioskAdminMode));
  });
  if (seasons) {
    if (count) count.textContent = `${kioskAdminSeasons.length} Saison-Events`;
    list.innerHTML = '<button type="button" class="btn btn-ghost btn-sm" onclick="editKioskAdminSeason(\'\')">+ Neues Event</button>' +
      kioskAdminSeasons.map((event) => `<button type="button" class="be-item${event.id === kioskAdminSeasonId ? ' active' : ''}" data-id="${esc(event.id)}" onclick="editKioskAdminSeason(this.dataset.id)">
        <span class="be-name">${esc(event.name)}</span><span class="be-tag">${kioskSeasonStatus(event)}</span></button>`).join('');
    return;
  }
  const items = kioskAdminFiltered();
  if (count) count.textContent = items.length + ' von ' + kioskAdminItems.length + ' Cosmetics';
  const row = (item) => {
    const price = item.isCore ? 'Basis' : item.priced ? item.price + ' K' : 'frei';
    return (
      `<button type="button" class="be-item${item.id === kioskAdminId ? ' active' : ''}${item.isVisible ? '' : ' ka-off'}" data-id="${esc(item.id)}" onclick="editKioskAdminItem(this.dataset.id)">` +
      `<span class="be-name">${esc((item.icon ? item.icon + ' ' : '') + item.name)}</span>` +
      (item.discount ? `<span class="be-tag${item.discountActive ? ' ka-sale' : ''}">${item.discountActive ? '−' + item.discount.percent + ' %' : 'Rabatt ruht'}</span>` : '') +
      (item.season ? `<span class="be-tag ka-season">${item.seasonActive ? 'Saison läuft' : 'Saison'}</span>` : '') +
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
  if (kioskAdminBusy) return;
  if (id !== kioskAdminId && kioskAdminDirty() && !window.confirm('Ungespeicherte Änderungen verwerfen?')) return;
  kioskAdminId = id;
  renderKioskAdminList();
  renderKioskAdminForm();
}

function switchKioskAdminMode(mode) {
  if (kioskAdminBusy || mode === kioskAdminMode || !['items', 'seasons'].includes(mode)) return;
  if (kioskAdminDirty() && !window.confirm('Ungespeicherte Änderungen verwerfen?')) return;
  kioskAdminMode = mode;
  renderKioskAdminList();
  renderKioskAdminForm();
}

function editKioskAdminSeason(id) {
  if (kioskAdminBusy || id === kioskAdminSeasonId) return;
  if (kioskAdminDirty() && !window.confirm('Ungespeicherte Änderungen verwerfen?')) return;
  kioskAdminSeasonId = id;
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
  if (kioskAdminMode === 'seasons') {
    renderKioskSeasonForm(form);
    return;
  }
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
    (item.priced ? kioskItemSeasonFields(item.season) : '') +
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
  updateKioskSeasonFields();
  updateKioskAdminSale();
}

function kioskSeasonStatus(event) {
  const now = Date.now();
  return now < Date.parse(event.startsAt) ? 'Geplant' : now >= Date.parse(event.endsAt) ? 'Beendet' : 'Aktiv';
}

function kioskSeasonDateFields(window) {
  const from = kioskAdminLocal(window?.startsAt);
  const to = kioskAdminLocal(window?.endsAt);
  return `<label class="be-field"><span>Beginn</span><input class="field-input" type="datetime-local" id="kaSeasonFrom" value="${from}" data-orig="${from}" /></label>
    <label class="be-field"><span>Ende</span><input class="field-input" type="datetime-local" id="kaSeasonTo" value="${to}" data-orig="${to}" /></label>`;
}

function kioskItemSeasonFields(season) {
  const esc = NLSecurity.esc;
  const mode = season?.eventId ? 'event' : season ? 'custom' : 'always';
  const eventId = season?.eventId || '';
  const options = [['always', 'Keine zeitliche Begrenzung'], ['event', 'Saison-Event'], ['custom', 'Eigener Zeitraum']];
  const available = kioskAdminSeasons.some((event) => event.id === eventId);
  return `<div class="ka-box"><h5>Saisonale Verfügbarkeit</h5>
    <label class="be-field"><span>Zeitraum</span><select class="field-input" id="kaSeasonMode" data-orig="${mode}" onchange="updateKioskSeasonFields()">
      ${options.map(([id, label]) => `<option value="${id}"${mode === id ? ' selected' : ''}>${label}</option>`).join('')}</select></label>
    <label class="be-field" id="kaSeasonEventFields" hidden><span>Saison-Event</span><select class="field-input" id="kaSeasonEvent" data-orig="${esc(eventId)}" onchange="updateKioskSeasonFields()">
      <option value="">Event wählen …</option>
      ${eventId && !available ? `<option value="${esc(eventId)}" selected>Event nicht verfügbar</option>` : ''}
      ${kioskAdminSeasons.map((event) => `<option value="${esc(event.id)}"${event.id === eventId ? ' selected' : ''}>${esc(event.name)} · ${kioskSeasonStatus(event)}</option>`).join('')}
    </select></label>
    <div class="be-grid ka-sale-row" id="kaSeasonCustomFields" hidden>${kioskSeasonDateFields(season)}</div>
    <p class="hint" id="kaSeasonHint"></p></div>`;
}

function updateKioskSeasonFields() {
  const mode = document.getElementById('kaSeasonMode')?.value;
  if (!mode) return;
  document.getElementById('kaSeasonCustomFields').hidden = mode !== 'custom';
  document.getElementById('kaSeasonEventFields').hidden = mode !== 'event';
  const event = kioskAdminSeasons.find((item) => item.id === document.getElementById('kaSeasonEvent').value);
  document.getElementById('kaSeasonHint').textContent =
    mode === 'event' ? (event ? `${kioskWhen(event.startsAt)} bis ${kioskWhen(event.endsAt)}. Änderungen am Event gelten für alle zugeordneten Artikel.`
      : 'Lege bei Bedarf zuerst unter „Saison-Events“ ein Event an.')
      : mode === 'custom' ? 'Zeiten gelten in deiner Ortszeit. Ab der eingetragenen Endzeit verschwindet der Artikel aus dem Sortiment.' : '';
}

function readKioskSeasonWindow() {
  const read = (id) => {
    const raw = document.getElementById(id)?.value;
    const date = raw ? new Date(raw) : null;
    return date && kioskAdminLocal(date) === raw ? date : null;
  };
  const from = read('kaSeasonFrom');
  const to = read('kaSeasonTo');
  return from && to && to > from ? { startsAt: from.toISOString(), endsAt: to.toISOString() } : null;
}

function renderKioskSeasonForm(form) {
  const event = kioskAdminSeasons.find((entry) => entry.id === kioskAdminSeasonId);
  const name = NLSecurity.esc(event?.name || '');
  const assigned = event ? kioskAdminItems.filter((item) => item.season?.eventId === event.id).length : 0;
  form.innerHTML = `<div class="ka-head"><div><h4>${event ? 'Saison-Event bearbeiten' : 'Neues Saison-Event'}</h4>
    <p class="hint">${event ? `${assigned} Artikel zugeordnet. ` : ''}
    Gespeicherte Events kannst du mehreren Artikeln zuweisen.</p></div></div>
    <form onsubmit="event.preventDefault(); saveKioskSeason()">
      <label class="be-field"><span>Name</span><input class="field-input" id="kaSeasonName" maxlength="60" placeholder="z. B. Winterfest" required value="${name}" data-orig="${name}" /></label>
      <div class="be-grid ka-sale-row">${kioskSeasonDateFields(event)}</div>
      <p class="hint">Beginn und Ende gelten in deiner Ortszeit. Änderungen wirken auf alle zugeordneten Artikel.</p>
      <div class="be-actions"><button type="submit" class="btn btn-gold btn-sm" id="kaSaveSeason">Event speichern</button></div>
    </form>`;
}

async function saveKioskSeason() {
  if (kioskAdminBusy || !kioskAdminAllowed() || kioskAdminMode !== 'seasons') return;
  const name = (document.getElementById('kaSeasonName')?.value || '').trim();
  const window = readKioskSeasonWindow();
  if (!name) return showToast('Der Name fehlt.');
  if (!window) return showToast(kioskAdminError({ code: 'SEASON_WINDOW' }));
  const id = kioskAdminSeasonId;
  const button = document.getElementById('kaSaveSeason');
  kioskAdminBusy = true;
  button.disabled = true;
  try {
    const data = await kioskAdminApi('/api/admin/kiosk/seasons' + (id ? '/' + encodeURIComponent(id) : ''), id ? 'PUT' : 'POST', { name, ...window });
    if (!kioskAdminAllowed()) return;
    kioskAdminItems = data.items;
    kioskAdminSeasons = data.seasons;
    kioskAdminSeasonId = data.savedSeasonId;
    renderKioskAdminList();
    renderKioskAdminForm();
    kioskRefreshCatalog();
    showToast('Saison-Event gespeichert.');
  } catch (error) {
    showToast(kioskAdminError(error));
  } finally {
    button.disabled = false;
    kioskAdminBusy = false;
  }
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
  if (!kioskAdminAllowed()) return;
  const index = kioskAdminItems.findIndex((entry) => entry.id === saved.id);
  if (index >= 0) kioskAdminItems[index] = saved;
  renderKioskAdminList();
  renderKioskAdminForm();
  kioskRefreshCatalog();
}

/** Nach einer Änderung in der Verwaltung: das eigene Regal neu laden, die Anprobe bleibt. */
function kioskRefreshCatalog() {
  if (kioskInBrowser()) {
    const name = state.name;
    if (!name || kioskSigningOut || kioskNeedsPin) return null;
    return refreshBrowserKioskCatalog().then((connected) => {
      if (state.name !== name || kioskSigningOut || kioskNeedsPin) return false;
      renderKiosk();
      scheduleKioskAvailability(kioskBrowserCatalog());
      if (kioskBuyId && !kioskBusy) {
        const offer = kioskItem(kioskBuyId);
        if (!offer?.isVisible || kioskOwns(kioskBuyId)) closeKioskBuy();
        else if (offer.price !== kioskBuyOffer?.price || offer.name !== kioskBuyOffer?.name) openKioskBuy(offer.id);
      }
      return connected;
    });
  }
  if (!kioskAccount || kioskSigningOut || kioskNeedsPin) return null;
  if (kioskCatalogRefresh?.name === kioskName) return kioskCatalogRefresh.promise;
  const name = kioskName;
  const pending = { name };
  kioskCatalogRefresh = pending;
  pending.promise = kioskApi('/api/me/kiosk', 'GET')
    .then((data) => {
      if (kioskName !== name || state.name !== name || kioskSigningOut || kioskNeedsPin) return false;
      applyKioskAccount(data);
      if (kioskBuyId && !kioskItem(kioskBuyId) && !kioskBusy) closeKioskBuy();
      return true;
    })
    .catch(() => false)
    .finally(() => { if (kioskCatalogRefresh === pending) kioskCatalogRefresh = null; });
  return pending.promise;
}

function scheduleKioskAvailability(catalog) {
  if (kioskSeasonTimer !== null) clearTimeout(kioskSeasonTimer);
  kioskSeasonTimer = null;
  if (!catalog?.nextAvailabilityAt || !catalog.serverTime) return;
  const delay = Math.min(2147480000, Math.max(100, catalog.nextAvailabilityAt - catalog.serverTime + 150));
  const direct = kioskInBrowser();
  const name = direct ? state.name : kioskName;
  const refresh = async () => {
    kioskSeasonTimer = null;
    if (direct) {
      if (state.name === name && document.getElementById('tab-kiosk')?.classList.contains('active')) {
        renderKiosk();
        await kioskRefreshCatalog();
      }
      return;
    }
    if (kioskName !== name || kioskAccount?.catalog !== catalog ||
      !document.getElementById('tab-kiosk')?.classList.contains('active')) return;
    if (!await kioskRefreshCatalog() && kioskAccount?.catalog === catalog && !kioskNeedsPin) {
      kioskSeasonTimer = setTimeout(refresh, 30000);
    }
  };
  kioskSeasonTimer = setTimeout(refresh, delay);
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
    const mode = value('kaSeasonMode');
    body.season = null;
    if (mode === 'event') {
      const eventId = value('kaSeasonEvent');
      if (!kioskAdminSeasons.some((event) => event.id === eventId)) return showToast('Wähle ein Saison-Event aus.');
      body.season = { eventId };
    } else if (mode === 'custom') {
      body.season = readKioskSeasonWindow();
      if (!body.season) return showToast(kioskAdminError({ code: 'SEASON_WINDOW' }));
    }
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
  if (!window.confirm('„' + item.name + '“ auf den Auslieferungsstand zurücksetzen?\n\nName, Beschreibung, Icon, Preis, Sichtbarkeit, Saison und Sonderangebot gehen zurück.')) return;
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

async function saveAccountPrestige(level) {
  if (!kioskAccount || kioskName !== state.name || kioskSigningOut || kioskNeedsPin) throw new Error('ACCOUNT');
  await Promise.all([...kioskPendingGrants]);
  return kioskApi('/api/me/kohle', 'POST', { kind: 'prestige', id: String(level), xp: 0 });
}

const kioskConfiguredClaims = new Set();
async function claimConfiguredReward(kind, id, xp, slot, onError = showToast) {
  const name = state.name;
  const key = `${name}:${kind}:${slot || id}`;
  if (kioskConfiguredClaims.has(key)) return null;
  kioskConfiguredClaims.add(key);
  const request = (async () => {
    if (typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase()) return awardXp(xp, { kind, grantId: id });
    if ((!kioskAccount || kioskName !== name) && kioskOpening) await kioskOpening;
    if (!kioskAccount || kioskName !== name || kioskSigningOut || kioskNeedsPin) throw Object.assign(new Error('SESSION'), { code: 'SESSION' });
    const data = await kioskApi('/api/me/kohle', 'POST', { kind, id, xp, slot });
    if (!data.reward || !Number.isInteger(data.reward.xp) || !Number.isInteger(data.reward.kohle)) {
      throw Object.assign(new Error('API_RESPONSE'), { code: 'API_RESPONSE' });
    }
    if (kioskName !== name || state.name !== name) return null;
    applyKioskAccount(data);
    if (!data.replay && (data.reward.xp || data.reward.kohle)) spawnXPFloat(data.reward.xp, data.reward.kohle);
    return data.reward;
  })();
  const pending = request.catch(() => {}).finally(() => kioskPendingGrants.delete(pending));
  kioskPendingGrants.add(pending);
  try {
    return await request;
  } catch (error) {
    if (state.name === name) onError(error.code === 'SESSION'
      ? 'Bitte melde dich erneut an, um die Belohnung zu speichern.'
      : 'Die Belohnung konnte nicht gespeichert werden. Bitte versuch es erneut.');
    return null;
  } finally {
    kioskConfiguredClaims.delete(key);
  }
}

window.kioskNoteKohle = function (grant) {
  if (!kioskName || !grant || !grant.kind) return;
  const name = kioskName;
  const pending = kioskApi('/api/me/kohle', 'POST', {
    kind: grant.kind,
    id: grant.id || '',
    xp: grant.xp || 0,
    badgeId: grant.badgeId || ''
  })
    .then((data) => {
      if (kioskName !== name || state.name !== name) return;
      if (kioskAccount) applyKioskAccount({ ...kioskAccount, ...data, catalog: kioskAccount.catalog });
    })
    .catch(() => {
      if (kioskName !== name || state.name !== name) return;
      const undo = Number(grant.rollback) || 0;
      if (undo) state.kohle = Math.max(0, Math.min(5000000, (state.kohle || 0) + undo));
      if (typeof render === 'function') render();
    })
    .finally(() => kioskPendingGrants.delete(pending));
  kioskPendingGrants.add(pending);
};

document.addEventListener('DOMContentLoaded', () => {
  if (typeof state !== 'undefined' && state.name) openAccountSession();
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeKioskBuy();
  });
  window.addEventListener('resize', placeKioskPreview);
});
