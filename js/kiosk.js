/* Kiosk: Cosmetics-Shop für Kohle und der zusammengesetzte Charakter. */
const KIOSK_SVG = 'http://www.w3.org/2000/svg';
const KIOSK_FREE = ['char-azubi', 'skin-porcelain', 'eyes-brown', 'hair-black'];
const KIOSK_CATEGORIES = [
  { id: 'all', label: 'Alle' },
  { id: 'character', label: 'Charaktere' },
  { id: 'skin', label: 'Haut' },
  { id: 'eyes', label: 'Augen' },
  { id: 'hair', label: 'Frisuren' }
];

const KIOSK_SKINS = {
  'skin-porcelain': '#f3d2b5',
  'skin-sand': '#e0ac86',
  'skin-honey': '#c68642',
  'skin-amber': '#8d5524',
  'skin-bronze': '#6b3e26',
  'skin-deep': '#3d2314'
};
const KIOSK_EYES = {
  'eyes-brown': '#5c3b2e',
  'eyes-blue': '#3d7ea6',
  'eyes-green': '#2f7d4a',
  'eyes-gray': '#7d8b99',
  'eyes-amber': '#c47b17'
};
const KIOSK_HAIR = {
  'hair-black': { color: '#241c18', style: 'short' },
  'hair-brown': { color: '#6b3a22', style: 'short' },
  'hair-blonde': { color: '#e6c36a', style: 'short' },
  'hair-red': { color: '#b7410e', style: 'short' },
  'hair-bun': { color: '#3a2a24', style: 'bun' },
  'hair-curls': { color: '#4a3428', style: 'curls' }
};
const KIOSK_CHARACTERS = {
  'char-azubi': { accessory: 'none' },
  'char-brille': { accessory: 'glasses' },
  'char-kappe': { accessory: 'cap' },
  'char-krone': { accessory: 'crown' },
  'char-stern': { accessory: 'star' },
  'char-laterne': { accessory: 'lantern' }
};

const KIOSK_DEFAULTS = [
  { id: 'char-azubi', category: 'character', name: 'Azubi', desc: 'Dein Startgesicht.', icon: '🙂', price: 0, visible: true },
  { id: 'char-brille', category: 'character', name: 'Brille', desc: 'Klare Sicht, klarer Kopf.', icon: '🤓', price: 50, visible: true },
  { id: 'char-kappe', category: 'character', name: 'Kappe', desc: 'Locker unterwegs.', icon: '🧢', price: 70, visible: true },
  { id: 'char-krone', category: 'character', name: 'Krone', desc: 'Für den großen Auftritt.', icon: '👑', price: 150, visible: true },
  { id: 'char-stern', category: 'character', name: 'Sternchen', desc: 'Ein kleines Funkeln.', icon: '⭐', price: 90, visible: true },
  { id: 'char-laterne', category: 'character', name: 'Laterne', desc: 'Nur zur dunklen Jahreszeit.', icon: '🏮', price: 80, visible: false },
  { id: 'skin-porcelain', category: 'skin', name: 'Porzellan', desc: 'Helle Haut.', icon: '✋', price: 0, visible: true },
  { id: 'skin-sand', category: 'skin', name: 'Sand', desc: 'Warmer heller Ton.', icon: '✋', price: 20, visible: true },
  { id: 'skin-honey', category: 'skin', name: 'Honig', desc: 'Goldener Mittelton.', icon: '✋', price: 20, visible: true },
  { id: 'skin-amber', category: 'skin', name: 'Bernstein', desc: 'Kräftiger Ton.', icon: '✋', price: 30, visible: true },
  { id: 'skin-bronze', category: 'skin', name: 'Bronze', desc: 'Tiefer warmer Ton.', icon: '✋', price: 30, visible: true },
  { id: 'skin-deep', category: 'skin', name: 'Espresso', desc: 'Dunkle Haut.', icon: '✋', price: 40, visible: true },
  { id: 'eyes-brown', category: 'eyes', name: 'Braun', desc: 'Dunkle Augen.', icon: '👁️', price: 0, visible: true },
  { id: 'eyes-blue', category: 'eyes', name: 'Blau', desc: 'Klare blaue Augen.', icon: '👁️', price: 25, visible: true },
  { id: 'eyes-green', category: 'eyes', name: 'Grün', desc: 'Grüne Augen.', icon: '👁️', price: 25, visible: true },
  { id: 'eyes-gray', category: 'eyes', name: 'Grau', desc: 'Kühle graue Augen.', icon: '👁️', price: 20, visible: true },
  { id: 'eyes-amber', category: 'eyes', name: 'Bernstein', desc: 'Helle goldene Augen.', icon: '👁️', price: 35, visible: true },
  { id: 'hair-black', category: 'hair', name: 'Schwarz', desc: 'Kurze dunkle Haare.', icon: '✂️', price: 0, visible: true },
  { id: 'hair-brown', category: 'hair', name: 'Braun', desc: 'Kurze braune Haare.', icon: '✂️', price: 15, visible: true },
  { id: 'hair-blonde', category: 'hair', name: 'Blond', desc: 'Helle kurze Haare.', icon: '✂️', price: 25, visible: true },
  { id: 'hair-red', category: 'hair', name: 'Rot', desc: 'Rote kurze Haare.', icon: '✂️', price: 40, visible: true },
  { id: 'hair-bun', category: 'hair', name: 'Dutt', desc: 'Hochgesteckt.', icon: '💇', price: 55, visible: true },
  { id: 'hair-curls', category: 'hair', name: 'Locken', desc: 'Volle Locken.', icon: '💇', price: 60, visible: true }
].map(item => ({
  ...item,
  discountPercent: 0,
  discountPermanent: false,
  discountFrom: '',
  discountTo: ''
}));

let _kioskRemote = {};
let _kioskFilter = 'all';
let _kioskLoaded = false;
let _kioskAdminOpen = false;

function kioskDefaultsById() {
  const map = {};
  KIOSK_DEFAULTS.forEach(item => { map[item.id] = item; });
  return map;
}

function sanitizeKioskItem(raw) {
  const defaults = kioskDefaultsById();
  if (!raw || typeof raw !== 'object' || !defaults[raw.id]) return null;
  const base = defaults[raw.id];
  const percent = NLSecurity.num(raw.discountPercent, 0, 90, 0);
  return {
    id: base.id,
    category: base.category,
    name: NLSecurity.clip(String(raw.name || base.name), 40) || base.name,
    desc: NLSecurity.clip(String(raw.desc || base.desc), 120) || base.desc,
    icon: NLSecurity.safeEmoji(raw.icon) || base.icon,
    price: NLSecurity.num(raw.price, 0, 100000, base.price),
    visible: raw.visible !== false && raw.visible !== 'false',
    discountPercent: percent,
    discountPermanent: raw.discountPermanent === true || raw.discountPermanent === 'true',
    discountFrom: NLSecurity.clip(String(raw.discountFrom || ''), 40),
    discountTo: NLSecurity.clip(String(raw.discountTo || ''), 40)
  };
}

function kioskCatalog() {
  return KIOSK_DEFAULTS.map(item => _kioskRemote[item.id] ? { ...item, ..._kioskRemote[item.id], id: item.id, category: item.category } : { ...item });
}

function kioskItem(id) {
  return kioskCatalog().find(item => item.id === id) || null;
}

function defaultAvatar() {
  return { character: 'char-azubi', skin: 'skin-porcelain', eyes: 'eyes-brown', hair: 'hair-black' };
}

function normalizeAvatar(avatar) {
  const fallback = defaultAvatar();
  const source = avatar && typeof avatar === 'object' ? avatar : {};
  return {
    character: KIOSK_CHARACTERS[source.character] ? source.character : fallback.character,
    skin: KIOSK_SKINS[source.skin] ? source.skin : fallback.skin,
    eyes: KIOSK_EYES[source.eyes] ? source.eyes : fallback.eyes,
    hair: KIOSK_HAIR[source.hair] ? source.hair : fallback.hair
  };
}

function ensureAvatarState() {
  if (!state.ownedCosmetics || !Array.isArray(state.ownedCosmetics)) state.ownedCosmetics = [];
  KIOSK_FREE.forEach(id => { if (!state.ownedCosmetics.includes(id)) state.ownedCosmetics.push(id); });
  state.ownedCosmetics = state.ownedCosmetics.filter(id => kioskDefaultsById()[id]).slice(0, 80);
  state.avatar = normalizeAvatar(state.avatar);
  ['character', 'skin', 'eyes', 'hair'].forEach(slot => {
    const id = state.avatar[slot];
    if (!state.ownedCosmetics.includes(id)) state.avatar[slot] = defaultAvatar()[slot];
  });
}

function markKioskUnlock() {
  if (!state || state.kioskUnlocked) return;
  const rank = typeof getCurrentRank === 'function' ? getCurrentRank() : null;
  if ((rank && rank.level >= 7) || (state.prestige || 0) >= 1) state.kioskUnlocked = true;
}

function isKioskUnlocked() {
  markKioskUnlock();
  return !!state.kioskUnlocked;
}

function svgEl(name, attrs) {
  const el = document.createElementNS(KIOSK_SVG, name);
  Object.keys(attrs || {}).forEach(key => el.setAttribute(key, attrs[key]));
  return el;
}

function renderAvatar(el, avatar) {
  if (!el) return;
  const look = normalizeAvatar(avatar || (typeof state !== 'undefined' ? state.avatar : null));
  const skin = KIOSK_SKINS[look.skin];
  const eye = KIOSK_EYES[look.eyes];
  const hair = KIOSK_HAIR[look.hair];
  const character = KIOSK_CHARACTERS[look.character];
  while (el.firstChild) el.removeChild(el.firstChild);
  const svg = svgEl('svg', { viewBox: '0 0 80 80', width: '100%', height: '100%', 'aria-hidden': 'true' });
  svg.appendChild(svgEl('circle', { cx: '40', cy: '40', r: '40', fill: '#152038' }));
  if (hair.style === 'curls') {
    svg.appendChild(svgEl('circle', { cx: '22', cy: '38', r: '10', fill: hair.color }));
    svg.appendChild(svgEl('circle', { cx: '58', cy: '38', r: '10', fill: hair.color }));
    svg.appendChild(svgEl('circle', { cx: '40', cy: '22', r: '12', fill: hair.color }));
  } else if (hair.style === 'bun') {
    svg.appendChild(svgEl('circle', { cx: '40', cy: '16', r: '8', fill: hair.color }));
    svg.appendChild(svgEl('ellipse', { cx: '40', cy: '30', rx: '24', ry: '14', fill: hair.color }));
  } else {
    svg.appendChild(svgEl('ellipse', { cx: '40', cy: '30', rx: '24', ry: '16', fill: hair.color }));
  }
  svg.appendChild(svgEl('circle', { cx: '40', cy: '46', r: '20', fill: skin }));
  svg.appendChild(svgEl('ellipse', { cx: '32', cy: '46', rx: '5', ry: '4', fill: '#fff' }));
  svg.appendChild(svgEl('ellipse', { cx: '48', cy: '46', rx: '5', ry: '4', fill: '#fff' }));
  svg.appendChild(svgEl('circle', { cx: '33', cy: '46', r: '2.2', fill: eye }));
  svg.appendChild(svgEl('circle', { cx: '49', cy: '46', r: '2.2', fill: eye }));
  svg.appendChild(svgEl('path', { d: 'M32 55 Q40 61 48 55', fill: 'none', stroke: '#8a5a4a', 'stroke-width': '1.6', 'stroke-linecap': 'round' }));
  if (character.accessory === 'glasses') {
    svg.appendChild(svgEl('circle', { cx: '32', cy: '46', r: '6.5', fill: 'none', stroke: '#243044', 'stroke-width': '1.4' }));
    svg.appendChild(svgEl('circle', { cx: '48', cy: '46', r: '6.5', fill: 'none', stroke: '#243044', 'stroke-width': '1.4' }));
    svg.appendChild(svgEl('path', { d: 'M38.5 46 H41.5', stroke: '#243044', 'stroke-width': '1.4' }));
  } else if (character.accessory === 'cap') {
    svg.appendChild(svgEl('path', { d: 'M18 36 Q40 18 66 34 L62 30 Q40 16 20 32 Z', fill: '#2f6f4e' }));
    svg.appendChild(svgEl('path', { d: 'M16 36 H46 Q42 42 34 40 Z', fill: '#24573d' }));
  } else if (character.accessory === 'crown') {
    svg.appendChild(svgEl('path', { d: 'M24 30 L30 20 L40 28 L50 18 L56 30 Z', fill: '#e8c96b', stroke: '#a68534', 'stroke-width': '1' }));
  } else if (character.accessory === 'star') {
    svg.appendChild(svgEl('path', { d: 'M58 54 L59.4 58.2 L64 58.4 L60.4 61.2 L61.6 65.4 L58 62.8 L54.4 65.4 L55.6 61.2 L52 58.4 L56.6 58.2 Z', fill: '#e8c96b' }));
  } else if (character.accessory === 'lantern') {
    svg.appendChild(svgEl('rect', { x: '56', y: '50', width: '10', height: '12', rx: '2', fill: '#e07a3d' }));
    svg.appendChild(svgEl('rect', { x: '59', y: '47', width: '4', height: '3', fill: '#6b3a22' }));
  }
  el.appendChild(svg);
}

function showProfileFace(el, entry) {
  if (!el) return;
  if (entry && entry.avatar) {
    renderAvatar(el, entry.avatar);
    return;
  }
  if (entry === state && state.avatar) {
    renderAvatar(el, state.avatar);
    return;
  }
  NLSecurity.fillPic(el, entry && entry.profilePic);
}

function activeDiscount(item, now) {
  const percent = NLSecurity.num(item && item.discountPercent, 0, 90, 0);
  if (!percent) return 0;
  if (item.discountPermanent) return percent;
  const from = Date.parse(item.discountFrom);
  const to = Date.parse(item.discountTo);
  if (!Number.isFinite(from) || !Number.isFinite(to) || to < from) return 0;
  const moment = now instanceof Date ? now.getTime() : Date.now();
  return moment >= from && moment <= to ? percent : 0;
}

function kioskPrice(item, now) {
  const base = NLSecurity.num(item.price, 0, 100000, 0);
  const percent = activeDiscount(item, now);
  if (!percent || base === 0) return { base, now: base, percent: percent && base ? percent : 0 };
  const reduced = Math.max(1, Math.floor(base * (100 - percent) / 100));
  return { base, now: reduced, percent };
}

function ownsCosmetic(id) {
  return (state.ownedCosmetics || []).includes(id) || KIOSK_FREE.includes(id);
}

function equippedId(category) {
  const avatar = normalizeAvatar(state.avatar);
  return avatar[category] || '';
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

function renderKiosk() {
  ensureAvatarState();
  updateKioskTabLabel();
  const wallet = document.getElementById('kioskKohle');
  if (wallet) wallet.textContent = (state.kohle || 0).toLocaleString('de-DE');
  const gear = document.getElementById('kioskGearBtn');
  const admin = !!(window.NLSecurity && NLSecurity.isAdmin());
  if (gear) gear.hidden = !admin;
  const unlocked = isKioskUnlocked();
  const lock = document.getElementById('kioskLock');
  const open = document.getElementById('kioskOpen');
  if (lock) lock.hidden = unlocked || admin;
  if (open) open.hidden = !unlocked && !admin;
  if (unlocked || admin) {
    renderAvatar(document.getElementById('kioskStagePreview'), state.avatar);
    const current = kioskItem(state.avatar.character);
    const nameEl = document.getElementById('kioskStageName');
    if (nameEl) nameEl.textContent = current ? current.name : 'Charakter';
    const note = document.getElementById('kioskStageNote');
    if (note && !unlocked) note.textContent = 'Vorschau für Admins. Kaufen geht erst ab Rang 7.';
    renderKioskFilters();
    renderKioskCards();
  }
  const adminBox = document.getElementById('kioskAdmin');
  if (adminBox) {
    adminBox.hidden = !admin || !_kioskAdminOpen;
    if (!adminBox.hidden) renderKioskAdmin();
  }
  if (!_kioskLoaded) {
    _kioskLoaded = true;
    loadKioskCatalog();
  }
}

function renderKioskFilters() {
  const wrap = document.getElementById('kioskFilters');
  if (!wrap) return;
  wrap.textContent = '';
  KIOSK_CATEGORIES.forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'kiosk-filter' + (_kioskFilter === cat.id ? ' active' : '');
    btn.textContent = cat.label;
    btn.addEventListener('click', () => { _kioskFilter = cat.id; renderKioskFilters(); renderKioskCards(); });
    wrap.appendChild(btn);
  });
}

function renderKioskCards() {
  const grid = document.getElementById('kioskGrid');
  if (!grid) return;
  grid.textContent = '';
  const unlocked = isKioskUnlocked();
  const now = new Date();
  kioskCatalog().filter(item => (item.visible || ownsCosmetic(item.id)) && (_kioskFilter === 'all' || item.category === _kioskFilter)).forEach(item => {
    const price = kioskPrice(item, now);
    const owned = ownsCosmetic(item.id);
    const equipped = equippedId(item.category) === item.id;
    const card = document.createElement('article');
    card.className = 'kiosk-card' + (owned ? ' owned' : '') + (equipped ? ' equipped' : '');
    const preview = document.createElement('div');
    preview.className = 'kiosk-card-preview';
    const look = { ...normalizeAvatar(state.avatar) };
    look[item.category] = item.id;
    renderAvatar(preview, look);
    card.appendChild(preview);
    if (price.percent) {
      const ribbon = document.createElement('div');
      ribbon.className = 'kiosk-ribbon';
      ribbon.textContent = '-' + price.percent + '%';
      card.appendChild(ribbon);
    }
    if (equipped) {
      const flag = document.createElement('div');
      flag.className = 'kiosk-flag';
      flag.textContent = 'Angelegt';
      card.appendChild(flag);
    }
    const title = document.createElement('div');
    title.className = 'kiosk-card-name';
    title.textContent = item.name;
    const desc = document.createElement('div');
    desc.className = 'kiosk-card-desc';
    desc.textContent = item.desc;
    const priceRow = document.createElement('div');
    priceRow.className = 'kiosk-price';
    if (price.base === 0) {
      priceRow.textContent = 'Start';
    } else {
      const nowEl = document.createElement('span');
      nowEl.className = 'kiosk-price-now';
      nowEl.textContent = price.now.toLocaleString('de-DE') + ' Kohle';
      priceRow.appendChild(nowEl);
      if (price.percent) {
        const old = document.createElement('span');
        old.className = 'kiosk-price-old';
        old.textContent = price.base.toLocaleString('de-DE');
        priceRow.appendChild(old);
      }
    }
    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(priceRow);
    if (price.percent && !item.discountPermanent && item.discountTo) {
      const until = document.createElement('div');
      until.className = 'kiosk-until';
      const end = new Date(item.discountTo);
      until.textContent = Number.isFinite(end.getTime()) ? 'bis ' + end.toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : '';
      card.appendChild(until);
    } else if (price.percent && item.discountPermanent) {
      const until = document.createElement('div');
      until.className = 'kiosk-until';
      until.textContent = 'Dauerhaft reduziert';
      card.appendChild(until);
    }
    const actions = document.createElement('div');
    actions.className = 'kiosk-actions';
    if (!owned) {
      const buy = document.createElement('button');
      buy.type = 'button';
      buy.className = 'btn btn-gold btn-sm';
      buy.textContent = unlocked ? 'Kaufen' : 'Gesperrt';
      buy.disabled = !unlocked;
      buy.addEventListener('click', () => buyCosmetic(item.id));
      actions.appendChild(buy);
    } else if (!equipped) {
      const wear = document.createElement('button');
      wear.type = 'button';
      wear.className = 'btn btn-ghost btn-sm';
      wear.textContent = 'Anlegen';
      wear.addEventListener('click', () => equipCosmetic(item.id));
      actions.appendChild(wear);
    }
    if (actions.childElementCount) card.appendChild(actions);
    grid.appendChild(card);
  });
}

function buyCosmetic(id) {
  if (!isKioskUnlocked()) { showToast('🔒 Der Kiosk öffnet ab Rang 7.'); return; }
  const item = kioskItem(id);
  if (!item || !item.visible) return;
  if (ownsCosmetic(id)) { equipCosmetic(id); return; }
  const price = kioskPrice(item).now;
  if ((state.kohle || 0) < price) { showToast('🪨 Dafür reicht die Kohle nicht.'); return; }
  state.kohle = Math.max(0, (state.kohle || 0) - price);
  state.ownedCosmetics.push(id);
  equipCosmetic(id, true);
  saveState();
  render();
  renderKiosk();
  showToast('✅ ' + item.name + ' gekauft.');
}

function equipCosmetic(id, silent) {
  const item = kioskItem(id);
  if (!item || !ownsCosmetic(id)) return;
  ensureAvatarState();
  if (!KIOSK_CATEGORIES.some(cat => cat.id === item.category)) return;
  state.avatar[item.category] = id;
  state.avatar = normalizeAvatar(state.avatar);
  if (!silent) {
    saveState();
    render();
    renderKiosk();
  }
}

function toggleKioskAdmin() {
  if (!(window.NLSecurity && NLSecurity.isAdmin())) return;
  _kioskAdminOpen = !_kioskAdminOpen;
  renderKiosk();
}

function renderKioskAdmin() {
  const list = document.getElementById('kioskAdminList');
  if (!list) return;
  list.textContent = '';
  kioskCatalog().forEach(item => {
    const card = document.createElement('form');
    card.className = 'kiosk-admin-card';
    card.addEventListener('submit', event => { event.preventDefault(); saveKioskItem(item.id, card); });
    const heading = document.createElement('strong');
    heading.textContent = KIOSK_CATEGORIES.find(cat => cat.id === item.category)?.label + ' · ' + item.id;
    card.appendChild(heading);
    const grid = document.createElement('div');
    grid.className = 'kiosk-admin-grid';
    grid.appendChild(adminField('Name', 'name', item.name, 'text'));
    grid.appendChild(adminField('Beschreibung', 'desc', item.desc, 'text'));
    grid.appendChild(adminField('Icon', 'icon', item.icon, 'text'));
    grid.appendChild(adminField('Preis', 'price', String(item.price), 'number'));
    grid.appendChild(adminField('Rabatt %', 'discountPercent', String(item.discountPercent || 0), 'number'));
    grid.appendChild(adminField('Von', 'discountFrom', toLocalInput(item.discountFrom), 'datetime-local'));
    grid.appendChild(adminField('Bis', 'discountTo', toLocalInput(item.discountTo), 'datetime-local'));
    card.appendChild(grid);
    const checks = document.createElement('div');
    checks.className = 'kiosk-admin-checks';
    checks.appendChild(adminCheck('visible', 'Im Kiosk anzeigen', item.visible));
    checks.appendChild(adminCheck('discountPermanent', 'Rabatt dauerhaft', item.discountPermanent));
    const save = document.createElement('button');
    save.type = 'submit';
    save.className = 'btn btn-gold btn-sm';
    save.textContent = 'Speichern';
    checks.appendChild(save);
    card.appendChild(checks);
    list.appendChild(card);
  });
}

function adminField(label, name, value, type) {
  const wrap = document.createElement('label');
  wrap.textContent = label;
  const input = document.createElement('input');
  input.className = 'field-input';
  input.name = name;
  input.type = type;
  if (type === 'number') { input.min = '0'; input.max = name === 'discountPercent' ? '90' : '100000'; }
  input.value = value || '';
  wrap.appendChild(input);
  return wrap;
}

function adminCheck(name, label, checked) {
  const wrap = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.name = name;
  input.checked = !!checked;
  wrap.appendChild(input);
  wrap.appendChild(document.createTextNode(' ' + label));
  return wrap;
}

function isoOrEmpty(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : '';
}

function toLocalInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const pad = n => String(n).padStart(2, '0');
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + 'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
}

async function saveKioskItem(id, form) {
  if (!(window.NLSecurity && NLSecurity.isAdmin())) return;
  const data = Object.fromEntries(new FormData(form).entries());
  const from = isoOrEmpty(data.discountFrom);
  const to = isoOrEmpty(data.discountTo);
  const item = sanitizeKioskItem({
    id,
    name: data.name,
    desc: data.desc,
    icon: data.icon,
    price: data.price,
    visible: form.elements.visible.checked,
    discountPercent: data.discountPercent,
    discountPermanent: form.elements.discountPermanent.checked,
    discountFrom: from,
    discountTo: to
  });
  if (!item) { showToast('⚠️ Eintrag ungültig.'); return; }
  if (item.discountPercent && !item.discountPermanent && Date.parse(item.discountTo) < Date.parse(item.discountFrom)) {
    showToast('⚠️ Das Ende des Rabatts liegt vor dem Start.');
    return;
  }
  try {
    if (typeof window.firebaseSaveKioskItem === 'function') await window.firebaseSaveKioskItem(item);
    _kioskRemote[item.id] = item;
    renderKiosk();
    showToast('✅ ' + item.name + ' gespeichert.');
  } catch (err) {
    showToast('⚠️ Speichern fehlgeschlagen.');
  }
}

async function loadKioskCatalog() {
  if (typeof window.firebaseGetKioskItems !== 'function') return;
  try {
    const items = await window.firebaseGetKioskItems();
    const next = {};
    (items || []).forEach(item => {
      const safe = sanitizeKioskItem(item);
      if (safe) next[safe.id] = safe;
    });
    _kioskRemote = next;
    if (document.getElementById('tab-kiosk')?.classList.contains('active')) renderKiosk();
  } catch (err) { /* Shop bleibt bei den eingebauten Angeboten. */ }
}

document.addEventListener('DOMContentLoaded', () => {
  if (typeof state === 'undefined') return;
  const hadAvatar = !!state.avatar;
  ensureAvatarState();
  if (!hadAvatar) saveState();
  updateKioskTabLabel();
  const pic = document.getElementById('profilePicCircle');
  if (pic) renderAvatar(pic, state.avatar);
});
