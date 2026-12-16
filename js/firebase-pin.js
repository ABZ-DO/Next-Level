// PIN-Konten für den direkten Firebase-Browsermodus.
function nlPinError(code) {
  return Object.assign(new Error(code), { code });
}

function nlPinFormat(pin) {
  return /^\d{4,8}$/.test(pin);
}

function nlBrowserAccountRef(name) {
  return _db.ref('browserAccounts/' + NLSecurity.sha256(name));
}

async function nlReadBrowserAccount(name) {
  return (await _fbDeadline(nlBrowserAccountRef(name).once('value'))).val();
}

function nlPinBase64(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

function nlPinBytes(value) {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}

async function nlBrowserPinKey(pin, salt) {
  const encoder = new TextEncoder();
  const secret = await crypto.subtle.importKey('raw', encoder.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 210000 },
    secret, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function nlSealBrowserAccount(profile, pin) {
  if (!nlPinFormat(pin)) throw nlPinError('PIN_FORMAT');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await nlBrowserPinKey(pin, salt);
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(profile)));
  return { version: 1, salt: nlPinBase64(salt), iv: nlPinBase64(iv), data: nlPinBase64(data) };
}

async function nlUnsealBrowserAccount(row, name, pin) {
  if (!pin) throw nlPinError('PIN_REQUIRED');
  if (!nlPinFormat(pin)) throw nlPinError('PIN_FORMAT');
  if (row?.version !== 1 || typeof row.salt !== 'string' || typeof row.iv !== 'string' || typeof row.data !== 'string' ||
      row.salt.length !== 24 || row.iv.length !== 16 || row.data.length > 10_000) throw nlPinError('ACCOUNT_DATA');
  const key = await nlBrowserPinKey(pin, nlPinBytes(row.salt));
  let bytes;
  try { bytes = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nlPinBytes(row.iv) }, key, nlPinBytes(row.data)); }
  catch { throw nlPinError('PIN_WRONG'); }
  const profile = JSON.parse(new TextDecoder().decode(bytes));
  if (profile?.name !== name) throw nlPinError('ACCOUNT_DATA');
  return profile;
}

async function nlWriteBrowserAccount(profile, pin, previous = null) {
  const record = await nlSealBrowserAccount(profile, pin);
  const result = await _fbDeadline(nlBrowserAccountRef(profile.name).transaction(
    (current) => (previous ? current?.data === previous.data : current == null) ? record : current,
    undefined, false
  ));
  if (result.snapshot.val()?.data !== record.data) throw nlPinError(previous ? 'ACCOUNT_CHANGED' : 'NAME_TAKEN');
}

async function nlLegacyPinDigest(pin, salt) {
  const { scryptAsync } = await import('./vendor/scrypt.js');
  const actual = await scryptAsync(pin, salt, { N: 16384, r: 8, p: 1, dkLen: 32, asyncTick: 10 });
  return Array.from(actual, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function nlLegacyPinProfile(name, key, pin, allowUnset = false) {
  if (!allowUnset && !pin) throw nlPinError('PIN_REQUIRED');
  if (pin && !nlPinFormat(pin)) throw nlPinError('PIN_FORMAT');
  const ref = _db.ref('accounts/' + key);
  const read = async (field) => (await _fbDeadline(ref.child(field).once('value'))).val();
  const stored = await read('pinHash');
  if (stored) {
    if (!pin) throw nlPinError('PIN_REQUIRED');
    if (!/^[a-f0-9]{32}:[a-f0-9]{64}$/.test(stored)) throw nlPinError('ACCOUNT_DATA');
    const [salt, expected] = stored.split(':');
    if (await nlLegacyPinDigest(pin, salt) !== expected) throw nlPinError('PIN_WRONG');
  } else if (!allowUnset) {
    throw nlPinError('NO_LEGACY_PIN');
  }
  const fields = ['module', 'gender', 'avatarGender', 'avatar', 'xp', 'totalXP', 'kohle', 'prestige', 'owned',
    'kioskUnlockedAt', 'leaderboardConsent'];
  const values = await Promise.all(fields.map(read));
  return { name, ...Object.fromEntries(fields.map((field, index) => [field, values[index]])) };
}

async function nlReadDirectPinProfile(name, pin) {
  const account = await nlReadBrowserAccount(name);
  if (account) return nlUnsealBrowserAccount(account, name, pin);
  const key = await window.firebaseStaticPinAccountKey(name);
  if (key) return nlLegacyPinProfile(name, key, pin);
  throw nlPinError('NO_ACCOUNT');
}

function nlDirectPinProfile(name, details) {
  return { name, module: details.module || '', gender: details.gender || 'divers',
    avatar: details.avatar ? { ...defaultAvatar(), ...details.avatar } : defaultAvatar() };
}

async function nlClaimBoardProfile(name, pin) {
  const { status, row } = await window.firebaseStaticBoardProfile(name);
  if (status !== 'board') throw nlPinError('BOARD_NOT_ACTIVE');
  if (await nlReadBrowserAccount(name) || await window.firebaseStaticPinAccountExists(name)) throw nlPinError('PIN_REQUIRED');
  const moduleName = [row.moduleFull, row.module].map((value) =>
    Object.hasOwn(MODULE_ABBR, value) ? value : Object.keys(MODULE_ABBR).find((key) => MODULE_ABBR[key] === value)
  ).find(Boolean);
  const profile = nlDirectPinProfile(name, {
    module: moduleName,
    gender: ['male', 'female', 'divers'].includes(row.gender) ? row.gender : undefined,
    avatar: NLSecurity.sanitizeAvatar(row.avatar)
  });
  const xp = NLSecurity.num(row.xp, 0, 5_000_000, 0);
  await nlWriteBrowserAccount({
    ...profile,
    xp,
    totalXP: Math.max(xp, NLSecurity.num(row.totalXP, 0, 5_000_000, xp)),
    kohle: NLSecurity.num(row.kohle, 0, 5_000_000, 0),
    prestige: NLSecurity.num(row.prestige, 0, PRESTIGE_CONFIG.length - 1, 0)
  }, pin);
}

async function nlSetDirectAccountPin(name, pin, oldPin, localDetails = state) {
  const account = await nlReadBrowserAccount(name);
  let profile;
  if (account) {
    profile = await nlUnsealBrowserAccount(account, name, oldPin);
  } else {
    const key = await window.firebaseStaticPinAccountKey(name);
    profile = key ? await nlLegacyPinProfile(name, key, oldPin, true) : nlDirectPinProfile(name, localDetails);
  }
  await nlWriteBrowserAccount(profile, pin, account);
}

window.firebaseReplaceDirectUserPin = async function (name, oldPin, newPin) {
  if (!_directLeaderboard() || !NLSecurity.isAdmin() || state.adminPreview) throw nlPinError('ADMIN');
  if (!nlPinFormat(oldPin) || !nlPinFormat(newPin) || oldPin === newPin) throw nlPinError('PIN_FORMAT');
  const account = await nlReadBrowserAccount(name);
  if (!account) throw nlPinError('NO_ACCOUNT');
  const profile = await nlUnsealBrowserAccount(account, name, oldPin);
  if (!NLSecurity.isAdmin() || state.adminPreview) throw nlPinError('ADMIN');
  await nlWriteBrowserAccount(profile, newPin, account);
  return { name };
};
