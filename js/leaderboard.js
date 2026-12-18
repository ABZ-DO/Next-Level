/* Listenansicht, Kurzprofil und Detailprofil für die öffentliche Bestenliste. */
const LB_PODIUM_SIZE = 3;
let lbVisibleProfiles = new Map();
let lbRenderCache = new WeakMap();
let lbHighlightAnchor = null;
let lbHighlightKind = '';
let lbHighlight = null;

const lbEscape = (value) => NLSecurity.esc(value);
const lbNumber = (value) => NLSecurity.num(value ?? 0, 0, 5000000, 0).toLocaleString('de-DE');
const lbXp = (entry) => lbNumber(entry.totalXP || entry.xp);

function lbPrestige(entry) {
  const level = Math.max(0, Math.min(5, Math.trunc(Number(entry.prestige) || 0)));
  const config = getPrestigeConfig(level);
  return { level, label: level ? `Prestige ${level} · ${config.name}` : 'Standard', icon: level ? config.icon : '–' };
}

function lbFillFace(face, entry) {
  if (!face) return;
  const signature = JSON.stringify([entry.avatar, entry.profilePic]);
  if (face._lbFace === signature) return;
  if (typeof showProfileFace === 'function') showProfileFace(face, entry);
  if (!face.hasChildNodes() || typeof showProfileFace !== 'function') NLSecurity.fillPic(face, entry.profilePic);
  face._lbFace = signature;
}

function lbModuleName(entry) {
  return entry.moduleFull || Object.entries(MODULE_ABBR).find(([, abbr]) => abbr === entry.module)?.[0] || entry.module || '–';
}

function lbEye(name) {
  return `<button type="button" class="lb-eye-btn" data-lb-profile aria-label="Profil von ${lbEscape(name)} öffnen">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/>
    </svg></button>`;
}

function lbPodiumMarkup(items) {
  if (!items.length) return '';
  return `<section aria-labelledby="lbPodiumTitle"><h3 class="lb-heading" id="lbPodiumTitle">Top 3</h3>
    <ol class="lb-podium">${items.map(({ entry: e, rank }) => `<li class="lb-podium-card lb-rank-${rank}${e.name === state.name ? ' lb-self' : ''}" data-lb-entry="${lbEscape(e.name)}">
      <div class="lb-podium-banner"><span class="lb-podium-place" aria-label="Platz ${rank}">${String(rank).padStart(2, '0')}</span>
      ${e.name === state.name ? '<span class="lb-you-label">Du</span>' : e.isArchived ? '<span class="lb-archive-label">Archiv</span>' : ''}</div>
      <span class="lb-podium-avatar lb-face" data-lb-face aria-hidden="true"></span>
      <strong class="lb-podium-name" title="${lbEscape(e.name)}">${lbEscape(e.name)}</strong>
      <div class="lb-podium-showcase">${lbShowcaseIcons(e)}</div>
      <span class="lb-podium-xp">${lbXp(e)} <small>XP</small></span>
      ${lbEye(e.name)}
    </li>`).join('')}</ol></section>`;
}

function lbRowsMarkup(items) {
  if (!items.length) return '';
  return `<table class="lb-table lb-ranking"><caption class="lb-heading">Platzierungen</caption>
    <thead><tr><th scope="col">Platz</th><th scope="col">Bild</th><th scope="col">Name</th><th scope="col">Prestige</th>
      <th scope="col">XP</th><th scope="col">ABZeichen</th><th scope="col"><span class="lb-sr-only">Profil</span></th></tr></thead>
    <tbody>${items.map(({ entry: e, rank }) => {
    const prestige = lbPrestige(e);
    return `<tr data-lb-entry="${lbEscape(e.name)}"${e.name === state.name ? ' class="lb-self-row"' : ''}>
      <td class="lb-row-rank">${rank}</td>
      <td><span class="lb-row-avatar lb-face" data-lb-face aria-hidden="true"></span></td>
      <th scope="row"><div class="lb-row-identity"><strong class="lb-row-name">${lbEscape(e.name)}</strong>${e.name === state.name ? '<span class="lb-you-label">Du</span>' : ''}</div>
      <small>${lbEscape([e.activeTitle, e.rank, e.module, e.isArchived && 'Archiv'].filter(Boolean).join(' · '))}</small>${lbShowcaseIcons(e)}</th>
      <td class="lb-row-prestige" title="${lbEscape(prestige.label)}"><span aria-hidden="true">${lbEscape(prestige.icon)}</span><span class="lb-sr-only">${lbEscape(prestige.label)}</span></td>
      <td class="lb-row-xp">${lbXp(e)}</td><td>${e.badges == null ? '–' : lbNumber(e.badges)}</td><td>${lbEye(e.name)}</td>
    </tr>`;
  }).join('')}</tbody></table>`;
}

function lbUpdateMarkup(node, html) {
  if (lbRenderCache.get(node) === html) return;
  const active = document.activeElement;
  const focusedName = node.contains(active) && active.closest('[data-lb-entry]')?.dataset.lbEntry;
  const focusedAward = active?.dataset?.lbShowcase;
  const burst = html ? node.querySelector(':scope > .lb-podium-confetti') : null;
  if (lbHighlightAnchor && node.contains(lbHighlightAnchor)) hideLeaderboardHighlight();
  if (burst) {
    [...node.children].filter((child) => child !== burst).forEach((child) => child.remove());
    node.insertAdjacentHTML('afterbegin', html);
  } else node.innerHTML = html;
  lbRenderCache.set(node, html);
  if (focusedName) {
    const same = [...node.querySelectorAll('[data-lb-entry]')].find((item) => item.dataset.lbEntry === focusedName);
    const award = same && [...same.querySelectorAll('[data-lb-showcase]')].find((button) => button.dataset.lbShowcase === focusedAward);
    (award || same?.querySelector('[data-lb-profile]'))?.focus({ preventScroll: true });
  }
}

function clearLeaderboardPodium() {
  const podium = document.getElementById('lbPodium');
  if (podium) lbUpdateMarkup(podium, '');
  const wrap = document.getElementById('lbTableWrap');
  if (wrap) lbRenderCache.delete(wrap);
  hideLeaderboardHighlight();
}

function renderLeaderboardResults(wrap, podium, roster, rows, isSearch) {
  lbVisibleProfiles = new Map([...roster, ...rows].map(({ entry }) => [entry.name, entry]));
  lbUpdateMarkup(podium, lbPodiumMarkup(roster));
  lbUpdateMarkup(wrap, lbRowsMarkup(rows) || (roster.length ? '' :
    `<p class="lb-empty">${isSearch ? 'Keine passenden Nicknames gefunden.' : 'Noch keine Platzierungen vorhanden.'}</p>`));
  for (const container of [podium, wrap]) {
    container.querySelectorAll('[data-lb-face]').forEach((face) => {
      const entry = lbVisibleProfiles.get(face.closest('[data-lb-entry]')?.dataset.lbEntry);
      if (entry) lbFillFace(face, entry);
    });
  }
  if (lbHighlightAnchor?.isConnected) showLeaderboardHighlight(lbHighlightAnchor, lbHighlightKind);
}

function celebrateLeaderboardPodium(podium) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!podium.querySelector('.lb-rank-1')) return;
  podium.querySelector('.lb-podium-confetti')?.remove();
  const burst = document.createElement('div');
  burst.className = 'lb-podium-confetti';
  burst.setAttribute('aria-hidden', 'true');
  const colors = ['#ffd568', '#fff1be', '#eba75c', '#a8d1ff', '#e3b2fb', '#8ae1bf'];
  for (let wave = 0; wave < 3; wave++) {
    for (let index = 0; index < 17; index++) {
      const piece = document.createElement('i');
      const distance = (index / 8 - 1) * (31 + ((index + wave * 7) % 5) * 4);
      piece.style.setProperty('--dx', `${distance}cqw`);
      piece.style.setProperty('--lift', `${-78 - ((index * 7 + wave * 9) % 55)}px`);
      piece.style.setProperty('--spin', `${(index % 2 ? 1 : -1) * (280 + index * 36)}deg`);
      piece.style.setProperty('--fall-time', `${3.2 + ((index + wave) % 6) * .16}s`);
      piece.style.setProperty('--delay', `${wave * .58 + (index % 4) * .065}s`);
      piece.style.setProperty('--confetti-color', colors[(index * 5 + wave) % colors.length]);
      burst.append(piece);
    }
  }
  podium.append(burst);
  setTimeout(() => burst.remove(), 5500);
}

function lbShowcase(entry, limit = 3) {
  return (Array.isArray(entry.showcase) ? entry.showcase : []).filter((item) => item && item.name).slice(0, limit);
}

function lbShowcaseIcons(entry) {
  const items = lbShowcase(entry);
  if (!items.length) return '';
  return `<div class="lb-showcase" role="group" aria-label="Vitrine">${items.map(({ id, name, emoji }, index) =>
    `<button type="button" class="lb-showcase-item award-rarity ${lbShowcaseRarity(id).className}" data-lb-showcase="${index}" aria-label="${lbEscape(name)}"><span aria-hidden="true">${lbEscape(emoji || '⭐')}</span></button>`
  ).join('')}</div>`;
}

function lbShowcaseRarity(id) {
  return id && typeof showcaseRarity === 'function' ? showcaseRarity(id) : { className: 'rarity-unknown', tooltip: '' };
}

function lbShowcaseDescription(item) {
  const achievement = item?.id && typeof getAchById === 'function' ? getAchById(item.id) : null;
  return item?.secret || achievement?.isSpecialSecret ? '' : achievement?.desc || '';
}

function lbPublicHighlights(entry) {
  const list = lbShowcase(entry);
  const extras = [];
  if (entry.prestige > 0) extras.push({ emoji: '✨', name: `Prestige ${lbNumber(entry.prestige)}` });
  if (entry.streakMax > 0) extras.push({ emoji: '🔥', name: `${lbNumber(entry.streakMax)} Tage Rekordserie` });
  if (entry.badges > 0) extras.push({ emoji: '🏅', name: `${lbNumber(entry.badges)} Abzeichen gesammelt` });
  if (entry.achievements > 0) extras.push({ emoji: '🏆', name: `${lbNumber(entry.achievements)} Achievements` });
  if (entry.rank) extras.push({ emoji: '⚡', name: `Rang: ${entry.rank}` });
  return [...list, ...extras].slice(0, 4);
}

function lbHighlightList(items) {
  return items.length
    ? `<ul class="lb-highlight-list">${items.map(({ id, emoji, name }) => {
      const { className, tooltip } = lbShowcaseRarity(id);
      return `<li${tooltip ? ` title="${lbEscape(tooltip)}"` : ''}><span${id ? ` class="award-rarity ${className}"` : ''} aria-hidden="true">${lbEscape(emoji || '⭐')}</span><strong>${lbEscape(name)}</strong></li>`;
    }).join('')}</ul>`
    : '<p class="lb-empty">Noch keine Highlights vorhanden.</p>';
}

function showLeaderboardHighlight(anchor, kind) {
  if (!anchor || document.getElementById('lbProfile')?.open) return;
  const row = anchor.closest('[data-lb-entry]');
  const entry = lbVisibleProfiles.get(row?.dataset.lbEntry);
  if (!entry) return;
  if (!lbHighlight) {
    lbHighlight = document.createElement('aside');
    lbHighlight.id = 'lbHighlight';
    lbHighlight.className = 'lb-highlight';
    lbHighlight.setAttribute('role', 'tooltip');
    document.body.append(lbHighlight);
  }
  const sameAnchor = lbHighlightAnchor === anchor;
  if (lbHighlightAnchor && !sameAnchor) hideLeaderboardHighlight();
  lbHighlightAnchor = anchor;
  lbHighlightKind = kind;
  const item = lbShowcase(entry)[anchor.dataset.lbShowcase];
  const description = lbShowcaseDescription(item);
  const rarity = lbShowcaseRarity(item?.id).tooltip;
  const html = item
    ? `<strong class="lb-highlight-title">Vitrine · ${lbEscape(entry.name)}</strong>${lbHighlightList([item])}${description ? `<p class="lb-highlight-desc">${lbEscape(description)}</p>` : ''}${rarity ? `<p class="lb-highlight-desc">${lbEscape(rarity)}</p>` : ''}`
    : `<strong class="lb-highlight-title">Highlights · ${lbEscape(entry.name)}</strong>${lbHighlightList(lbPublicHighlights(entry))}`;
  if (sameAnchor && !lbHighlight.hidden && lbHighlight._lbMarkup === html) return;
  if (lbHighlight._lbMarkup !== html) {
    lbHighlight.innerHTML = html;
    lbHighlight._lbMarkup = html;
  }
  lbHighlight.hidden = false;
  const rect = anchor.getBoundingClientRect();
  const w = document.documentElement.clientWidth;
  const h = document.documentElement.clientHeight;
  const gap = 7;
  const left = Math.max(gap, Math.min(rect.left + Math.min(rect.width / 2, 118) - lbHighlight.offsetWidth / 2, w - lbHighlight.offsetWidth - gap));
  const above = rect.top - lbHighlight.offsetHeight - gap;
  const top = above >= gap ? above : Math.min(rect.bottom + gap, h - lbHighlight.offsetHeight - gap);
  lbHighlight.style.left = `${left}px`;
  lbHighlight.style.top = `${Math.max(gap, top)}px`;
  lbHighlightControl(anchor)?.setAttribute('aria-describedby', lbHighlight.id);
}

function lbHighlightControl(anchor) {
  return anchor?.matches('[data-lb-showcase]') ? anchor : anchor?.querySelector('[data-lb-profile]');
}

function hideLeaderboardHighlight() {
  lbHighlightControl(lbHighlightAnchor)?.removeAttribute('aria-describedby');
  lbHighlightAnchor = null;
  lbHighlightKind = '';
  if (lbHighlight) lbHighlight.hidden = true;
}

function lbProfileMetrics(items) {
  return `<dl class="lb-profile-metrics">${items.map(([label, value]) => `<div><dt>${lbEscape(label)}</dt><dd>${lbEscape(value)}</dd></div>`).join('')}</dl>`;
}

function lbCanSeeAdminDetails() {
  return NLSecurity.isAdmin() && !state.adminPreview;
}

function syncLeaderboardProfileView() {
  const dialog = document.getElementById('lbProfile');
  if (!dialog?.querySelector('.lb-profile-admin') || lbCanSeeAdminDetails()) return;
  if (dialog.open) dialog.close();
  dialog.replaceChildren();
}

function lbOwnProgress(entry) {
  if (entry.isArchived || typeof kioskAccount === 'undefined' || !kioskAccount || kioskNeedsPin || kioskName !== state.name || entry.name !== state.name) return null;
  const achievements = state.unlockedAchievements.map(({ id }) => id);
  const titles = achievements.map(getAchById).concat(typeof nlOwnedKioskTitles === 'function' ? nlOwnedKioskTitles() : []);
  return {
    kohle: kioskAccount.kohle ?? state.kohle,
    badges: state.unlockedBadges.length,
    achievements: achievements.length,
    allBadges: state.unlockedBadges.map(({ name }) => name).filter(Boolean),
    allAchievements: achievements,
    allTitles: [...new Set(titles.map((item) => getTitleText(item?.title)).filter(Boolean))],
    firstOpenTs: state.firstOpenTs,
    createdAt: kioskAccount.createdAt,
    lastLoginAt: kioskAccount.lastLoginAt,
    lastCodeTs: state.usedCodes.reduce((latest, code) => Math.max(latest, NLSecurity.leaderTimestamp(code.ts) || 0), 0),
    streakFreezes: Math.max(0, (state.streakTotalFreezes ?? 3) - (state.streakFreezesUsed ?? 0)),
    streakFrozen: state.streakFrozen,
    dailyDoneToday: !!state.dailyDone?.[getTodayStr()],
    weeklyDoneThisWeek: !!state.weeklyDone?.[getWeekKey()],
    streakCount: state.streakCount,
    weeklyCount: state.weeklyDone ? Object.keys(state.weeklyDone).length : undefined,
    activityPos: state.activityPos,
    modulDailyCount: state.modulDailyCount,
    modulWeeklyCount: state.modulWeeklyCount,
    schoolDayCount: Object.values(state.schoolDays || {}).filter(Boolean).length,
    absenceCount: (state.absences || []).length,
    totalOpenCount: state.totalOpenCount,
    introCompleted: state.introCompleted,
    surveyDone: state.surveyDone
  };
}

function lbAwardListComplete(values, total) {
  return Array.isArray(values) && (total == null || values.length === total);
}

function lbAdminAwards(key, label, values, total, history = [], featured = []) {
  const current = Array.isArray(values) ? values.filter(Boolean) : [];
  const complete = lbAwardListComplete(values, total);
  const items = complete ? current : [...new Set([...current, ...featured, ...history])];
  const count = complete ? current.length : featured.length ? Math.max(total || 0, featured.length) : total;
  const source = !complete && items.length ? '<p>Bekannte Einträge aus dem Profil oder dem Log. Die Namensliste kann unvollständig sein.</p>' : '';
  const content = items.length
    ? `${source}<ul>${items.map((item) => `<li>${lbEscape(item)}</li>`).join('')}</ul>`
    : `<p>${count === 0 ? 'Keine Einträge.' : 'Keine Namensliste verfügbar.'}</p>`;
  const summary = !complete && history.length > (count ?? 0) ? 'Stand unklar' :
    count == null ? 'unbekannt' :
    !complete && featured.length > (total ?? 0) ? `mind. ${lbNumber(count)}` : lbNumber(count);
  return `<details class="lb-profile-admin-list" data-lb-awards="${key}"><summary>${label} · ${summary}</summary>${content}</details>`;
}

function lbAdminContent(entry, history) {
  const time = (...values) => {
    const ts = values.map(NLSecurity.leaderTimestamp).find((value) => value !== null);
    return ts ? new Date(ts).toLocaleString('de-DE') : '–';
  };
  const num = (value) => value == null ? '–' : lbNumber(value);
  const yesNo = (value) => typeof value === 'boolean' ? value ? 'Ja' : 'Nein' : '–';
  return `${lbProfileMetrics([
    ['Kohle', num(entry.kohle)], ['Kohle verdient', num(entry.earnedKohle)], ['Kohle ausgegeben', num(entry.spentKohle ?? entry.totalKohleSpent)],
    ['Streak-Freezes', num(entry.streakFreezes)], ['Streak eingefroren', yesNo(entry.streakFrozen)],
    ['Daily heute', yesNo(entry.dailyDoneToday)], ['Weekly diese Woche', yesNo(entry.weeklyDoneThisWeek)],
    ['Daily gesamt', num(entry.streakCount)], ['Weekly gesamt', num(entry.weeklyCount)],
    ['Aktivitätsleiste', entry.activityPos == null ? '–' : `${num(entry.activityPos)} / 40`],
    ['Modul-Dailys', num(entry.modulDailyCount)], ['Modul-Weeklys', num(entry.modulWeeklyCount)],
    ['Berufsschultage', num(entry.schoolDayCount)], ['Abwesenheiten', num(entry.absenceCount)],
    ['Öffnungen', num(entry.totalOpenCount)], ['Erster Start', time(entry.firstOpenTs)],
    ['Erstanmeldung', time(entry.registeredAt, entry.createdAt, entry.firstLogin)], ['Zuletzt aktiv', time(entry.lastActiveAt)],
    ['Letzter Login', time(entry.lastLoginAt)], ['Stand aktualisiert', time(entry.updated)], ['Letzter Code', time(entry.lastCodeTs)],
    ['Intro abgeschlossen', yesNo(entry.introCompleted)], ['Test-Eintrag', yesNo(entry.isTestUser)]
  ])}
  ${lbAdminAwards('titles', 'Titel', entry.allTitles, null, [], entry.activeTitle ? [entry.activeTitle] : [])}
  ${lbAdminAwards('badges', 'Abzeichen', entry.allBadges, entry.badges, history?.badges)}
  ${lbAdminAwards('achievements', 'Achievements', Array.isArray(entry.allAchievements)
    ? entry.allAchievements.map((id) => getAchById(id)?.name || id) : null,
    entry.achievements, history?.achievements, lbShowcase(entry).map((item) => item.name))}`;
}

function lbBindAdminDetails(dialog, entry, own) {
  const section = dialog.querySelector('.lb-profile-admin');
  if (!section || !lbCanSeeAdminDetails()) return;
  const content = section.querySelector('[data-lb-admin-content]');
  const known = typeof adminProfileData === 'function' ? adminProfileData(entry) : entry;
  const overlay = own ? Object.fromEntries(Object.entries(own).filter(([, value]) => value != null)) : {};
  content.innerHTML = lbAdminContent({ ...known, ...overlay });
  if (typeof loadAdminProfileData !== 'function') return;
  const viewer = state.name;
  let loading = false;
  let loaded = false;
  section.addEventListener('toggle', async () => {
    if (!section.open || loading || loaded || state.name !== viewer || !lbCanSeeAdminDetails()) return;
    loading = true;
    const note = section.querySelector('[role="status"]');
    const active = () => section.isConnected && dialog.open && state.name === viewer && lbCanSeeAdminDetails();
    note.textContent = 'Ergänzende Daten werden geladen …';
    try {
      const data = await loadAdminProfileData(entry);
      if (!data || !active()) return;
      const opened = new Set([...content.querySelectorAll('details[open]')].map((item) => item.dataset.lbAwards));
      content.innerHTML = lbAdminContent({ ...data.entry, ...overlay }, data.history);
      content.querySelectorAll('details').forEach((item) => { item.open = opened.has(item.dataset.lbAwards); });
      loaded = !data.incomplete;
      note.textContent = loaded ? '' : 'Mindestens eine Datenquelle war nicht erreichbar. Erneut aufklappen, um es noch einmal zu versuchen.';
    } catch {
      if (active()) note.textContent = 'Ergänzende Daten konnten nicht geladen werden. Erneut aufklappen, um es noch einmal zu versuchen.';
    } finally {
      loading = false;
    }
  });
}

function openLeaderboardProfile(entry) {
  const dialog = document.getElementById('lbProfile');
  if (!entry || !dialog || !canViewLeaderboardProfiles()) return;
  hideLeaderboardHighlight();
  const prestige = lbPrestige(entry);
  const showcase = lbShowcase(entry);
  const own = lbOwnProgress(entry);
  const count = (value) => value == null ? '–' : lbNumber(value);
  dialog.innerHTML = `<div class="lb-profile-hero" data-prestige="${prestige.level}">
    <span class="lb-profile-avatar lb-face" aria-hidden="true"></span>
    <div><p class="lb-profile-kicker">${lbEscape(entry.activeTitle || 'Spielprofil')}</p>
      <h2 id="lbProfileTitle">${lbEscape(entry.name)}</h2>
      <p class="lb-profile-sub">${lbEscape([entry.rank, lbModuleName(entry), entry.isArchived ? 'Archiv' : ''].filter(Boolean).join(' · '))}</p>
      <p class="lb-profile-tier">${lbEscape(prestige.level ? `${prestige.icon} ${prestige.label}` : prestige.label)}</p></div>
    <form method="dialog"><button class="lb-eye-btn lb-profile-close" aria-label="Profil schließen" autofocus>✕</button></form></div>
    ${lbProfileMetrics([['Gesamt-XP', lbXp(entry)], ['ABZeichen', count(own?.badges ?? entry.badges)], ['Achievements', count(own?.achievements ?? entry.achievements)]])}
    <section class="lb-profile-section"><h3>Vitrine</h3>${showcase.length ? lbHighlightList(showcase) : '<p class="lb-empty">Noch keine Highlights in der Vitrine ausgewählt.</p>'}</section>
    <section class="lb-profile-section"><h3>Fortschritt</h3>${lbProfileMetrics([
      ['Aktuelle Streak', entry.streakFactor == null ? '–' : `${lbNumber(entry.streakFactor)} Tage`],
      ['Rekordserie', entry.streakMax == null ? '–' : `${lbNumber(entry.streakMax)} Tage`],
      ['Daily-Challenges', count(entry.streakCount)], ['Weekly-Challenges', count(entry.weeklyCount)],
      ['Office-Map-Streak', entry.officeMapStreak == null ? '–' : `${lbNumber(entry.officeMapStreak)} Tage`],
      ['Office-Map-Check-ins', count(entry.officeMapTotal)],
      ['Feedback', (own?.surveyDone ?? entry.surveyDone) === true ? 'Abgegeben' : (own?.surveyDone ?? entry.surveyDone) === false ? 'Noch nicht abgegeben' : '–']
    ])}</section>${lbCanSeeAdminDetails() ? '<details class="lb-profile-admin"><summary>Erweiterte Admin-Ansicht</summary><p class="lb-admin-note" role="status"></p><div data-lb-admin-content></div></details>' : ''}`;
  lbFillFace(dialog.querySelector('.lb-profile-avatar'), entry);
  dialog.scrollTop = 0;
  if (!dialog.open) dialog.showModal();
  lbBindAdminDetails(dialog, entry, own);
}

/* Eigenständige Bootcamp-Wertung, unabhängig von der öffentlichen Bestenliste. */
const LB_BOOTCAMP_BADGE = 'b_eef19d7062c18c87';
const LB_BOOTCAMP_PATH = 'bootcampLeaderboard';
const LB_BOOTCAMP_ID = /^[A-Za-z0-9_-]{1,80}$/;
const LB_BOOTCAMP_MAX_SECONDS = 359999; // 99:59:59
let lbBootcampState;

function lbOwnsBootcampBadge(badges) {
  return (badges || []).some((badge) => badge?.bid === LB_BOOTCAMP_BADGE ||
    (badge && !badge.bid && badge.name === 'Bootcamp-Überlebende/r'));
}

function lbBootcampAccess() {
  if (lbCanSeeAdminDetails()) return `admin:${state.name}`;
  if (state.name && lbOwnsBootcampBadge(state.unlockedBadges)) return `member:${state.name}`;
  return '';
}

function lbBootcampSeconds(value) {
  const raw = String(value).trim();
  if (!/^(?:\d{1,2}:)?\d{1,2}:[0-5]\d$/.test(raw)) return null;
  const parts = raw.split(':').map(Number);
  if (parts.length === 3 && parts[1] > 59) return null;
  const seconds = parts.reduce((total, part) => total * 60 + part, 0);
  return seconds > 0 && seconds <= LB_BOOTCAMP_MAX_SECONDS ? seconds : null;
}

function lbBootcampDuration(seconds) {
  const pad = (part) => String(part).padStart(2, '0');
  const remainder = pad(seconds % 60);
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? `${pad(minutes)}:${remainder}` :
    `${Math.floor(minutes / 60)}:${pad(minutes % 60)}:${remainder}`;
}

function lbBootcampEntry(value) {
  const teamName = typeof value?.team === 'string' ? value.team.trim() : '';
  const timeSeconds = value?.seconds;
  const tips = value?.tips;
  const date = value?.date;
  if (!teamName || teamName.length > 80 || !Number.isInteger(tips) || tips < 0 || tips > 99999 ||
      !Number.isInteger(timeSeconds) || timeSeconds < 1 || timeSeconds > LB_BOOTCAMP_MAX_SECONDS ||
      typeof date !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date) || date < '1900-01-01') return null;
  const timestamp = Date.parse(date + 'T00:00:00Z');
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== date) return null;
  return { teamName, timeSeconds, date, tips };
}

function lbRankBootcamp(records, search = '') {
  const query = search.trim().toLocaleLowerCase('de');
  const rows = Object.entries(records || {}).flatMap(([id, value]) => {
    const row = LB_BOOTCAMP_ID.test(id) && lbBootcampEntry(value);
    return row ? [{ id, ...row }] : [];
  }).sort((a, b) => a.timeSeconds - b.timeSeconds || a.date.localeCompare(b.date) ||
    a.teamName.localeCompare(b.teamName, 'de') || a.id.localeCompare(b.id));
  let rank = 0;
  return rows.map((row, index) => {
    if (row.timeSeconds !== rows[index - 1]?.timeSeconds) rank = index + 1;
    return { ...row, rank };
  }).filter((row) => row.teamName.toLocaleLowerCase('de').includes(query));
}

function lbBootcampRowsMarkup(rows, admin) {
  return rows.length ? `<table class="lb-table lb-bootcamp-table"><thead><tr>
    <th scope="col">Platz</th><th scope="col">Team</th><th scope="col" aria-sort="ascending">Zeit</th>
    <th scope="col">Datum</th><th scope="col">Anzahl Tipps</th>${admin ? '<th scope="col">Verwaltung</th>' : ''}
    </tr></thead><tbody>${rows.map((entry) => `<tr>
      <td>${entry.rank}</td><th scope="row">${lbEscape(entry.teamName)}</th>
      <td class="lb-bootcamp-time">${lbBootcampDuration(entry.timeSeconds)}</td>
      <td><time datetime="${entry.date}">${entry.date.split('-').reverse().join('.')}</time></td>
      <td class="lb-bootcamp-tips">${lbNumber(entry.tips)}</td>
      ${admin ? `<td><div class="lb-bootcamp-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-bootcamp-action="edit" data-bootcamp-id="${entry.id}">Bearbeiten</button>
        <button type="button" class="btn btn-ghost btn-sm" data-bootcamp-action="delete" data-bootcamp-id="${entry.id}">Löschen</button>
      </div></td>` : ''}</tr>`).join('')}</tbody></table>` : '';
}

function lbPaintBootcamp() {
  const curr = lbBootcampState;
  if (!curr || curr.access !== lbBootcampAccess()) return;
  const search = document.getElementById('lbBootcampSearch');
  const rows = curr.records ? lbRankBootcamp(curr.records, search.value) : [];
  const wrap = document.getElementById('lbBootcampRows');
  const html = lbBootcampRowsMarkup(rows, lbCanSeeAdminDetails());
  if (wrap._lbRows !== html) {
    wrap.innerHTML = html;
    wrap._lbRows = html;
  }
  document.getElementById('lbBootcampReload').hidden = !curr.failed;
  document.getElementById('lbBootcampAdd').hidden = !lbCanSeeAdminDetails();
  document.getElementById('lbBootcampAdd').disabled = !!curr.busy;
  const status = document.getElementById('lbBootcampStatus');
  const text = curr.failed ? 'Das Bootcamp-Ranking konnte nicht geladen werden.' :
    !curr.records ? 'Die Bootcamp-Zeiten werden geladen …' :
      rows.length ? '' : search.value.trim() ? 'Keine passenden Teams gefunden.' : 'Noch keine Bootcamp-Zeiten eingetragen.';
  if (status.textContent !== text) status.textContent = text;
}

async function lbConnectBootcamp(curr) {
  const isCurrent = () => lbBootcampState === curr && curr.access === lbBootcampAccess();
  const failed = () => {
    if (!isCurrent()) return;
    curr.failed = true;
    lbPaintBootcamp();
  };
  try {
    if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) { failed(); return; }
    if (!isCurrent()) return;
    const ref = _db.ref(LB_BOOTCAMP_PATH);
    const onValue = (snap) => {
      if (!isCurrent()) return;
      curr.records = snap.val() || {};
      curr.failed = false;
      lbPaintBootcamp();
    };
    curr.disconnect = () => ref.off('value', onValue);
    ref.on('value', onValue, failed);
  } catch {
    failed();
  }
}

function lbRenderBootcamp(reload = false) {
  const section = document.getElementById('lbBootcamp');
  if (!section) return;
  const access = _lbLiveFilter === '__bootcamp__' ? lbBootcampAccess() : '';
  section.hidden = !access;
  if ((lbBootcampState?.access || '') !== access || reload) {
    lbBootcampState?.disconnect?.();
    lbBootcampState = access ? { access } : null;
    const form = document.getElementById('lbBootcampForm');
    form.reset();
    form.hidden = true;
    document.getElementById('lbBootcampSave').disabled = false;
    document.getElementById('lbBootcampSearch').value = '';
    document.getElementById('lbBootcampRows').replaceChildren();
    document.getElementById('lbBootcampRows')._lbRows = '';
    if (lbBootcampState) lbConnectBootcamp(lbBootcampState);
  }
  if (access) lbPaintBootcamp();
}

function lbEditBootcamp(form, row) {
  form.reset();
  form.dataset.bootcampId = row?.id || '';
  delete form.dataset.bootcampNewId;
  document.getElementById('lbBootcampFormTitle').textContent = row ? 'Eintrag bearbeiten' : 'Team eintragen';
  document.getElementById('lbBootcampError').textContent = '';
  if (row) {
    form.elements.teamName.value = row.teamName;
    form.elements.duration.value = lbBootcampDuration(row.timeSeconds);
    form.elements.date.value = row.date;
    form.elements.tips.value = row.tips;
  }
  form.hidden = false;
  form.elements.teamName.focus();
}

async function lbWriteBootcamp(form, action, id) {
  const curr = lbBootcampState;
  if (!curr || curr.busy || curr.access !== lbBootcampAccess() || !lbCanSeeAdminDetails()) return;
  const note = document.getElementById('lbBootcampError');
  const row = id ? lbRankBootcamp(curr.records).find((entry) => entry.id === id) : null;
  if (id && !row) return;
  const data = action === 'save' ? lbBootcampEntry({
    team: form.elements.teamName.value,
    seconds: lbBootcampSeconds(form.elements.duration.value),
    date: form.elements.date.value,
    tips: /^\d+$/.test(form.elements.tips.value) ? Number(form.elements.tips.value) : null
  }) : null;
  if (action === 'save' && !data) {
    note.textContent = 'Bitte Team, eine gültige Zeit (mm:ss oder h:mm:ss), ein Datum und die Anzahl Tipps eingeben.';
    return;
  }
  if (action === 'delete' && (!row || !window.confirm(`Bootcamp-Eintrag für „${row.teamName}“ löschen?`))) return;
  curr.busy = true;
  note.textContent = '';
  const save = document.getElementById('lbBootcampSave');
  save.disabled = true;
  lbPaintBootcamp();
  const isCurrent = () => lbBootcampState === curr && curr.access === lbBootcampAccess() && lbCanSeeAdminDetails();
  try {
    if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) throw new Error('FIREBASE_AUTH');
    if (!isCurrent()) return;
    const root = _db.ref(LB_BOOTCAMP_PATH);
    const record = data && { team: data.teamName, seconds: data.timeSeconds, date: data.date, tips: data.tips };
    let write;
    if (action === 'delete') write = root.child(id).remove();
    else if (id) write = root.child(id).transaction((current) => current == null ? undefined : record, undefined, false);
    else {
      // Reuse the key if a write timed out but may still reach Firebase.
      const ref = form.dataset.bootcampNewId ? root.child(form.dataset.bootcampNewId) : root.push();
      form.dataset.bootcampNewId = ref.key;
      write = ref.set(record);
    }
    const result = await (typeof nlNetworkDeadline === 'function' ? nlNetworkDeadline(write) : write);
    if (result?.committed === false) throw new Error('ENTRY_REMOVED');
    if (isCurrent() && (action === 'save' || form.dataset.bootcampId === id)) {
      form.hidden = true;
      queueMicrotask(() => { if (isCurrent()) document.getElementById('lbBootcampAdd').focus(); });
    }
  } catch {
    if (isCurrent()) {
      if (action === 'delete') document.getElementById('lbBootcampStatus').textContent = 'Der Eintrag konnte nicht gelöscht werden. Bitte versuch es erneut.';
      else note.textContent = 'Der Eintrag konnte nicht gespeichert werden. Prüfe, ob er noch vorhanden ist, und versuch es erneut.';
    }
  } finally {
    curr.busy = false;
    if (lbBootcampState === curr) {
      save.disabled = false;
      document.getElementById('lbBootcampAdd').disabled = false;
    }
  }
}

function lbSyncBootcampAccess() {
  const access = lbBootcampAccess();
  const active = document.getElementById('tab-leaderboard')?.classList.contains('active');
  const button = document.getElementById('lbBootcampBtn');
  if (active && button && button.hidden !== !access) {
    renderLiveLeaderboard();
  } else if (active || (lbBootcampState && lbBootcampState.access !== access)) {
    lbRenderBootcamp();
  }
}

function lbBindBootcamp(section) {
  if (!section) return;
  const form = document.getElementById('lbBootcampForm');
  document.getElementById('lbBootcampSearch').addEventListener('input', lbPaintBootcamp);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    lbWriteBootcamp(form, 'save', form.dataset.bootcampId);
  });
  section.addEventListener('click', (event) => {
    const button = event.target.closest('[data-bootcamp-action]');
    if (!button) return;
    if (button.dataset.bootcampAction === 'reload') { lbRenderBootcamp(true); return; }
    if (!lbCanSeeAdminDetails() || lbBootcampState?.busy) return;
    const id = button.dataset.bootcampId;
    switch (button.dataset.bootcampAction) {
      case 'add': lbEditBootcamp(form); break;
      case 'edit': {
        const row = lbRankBootcamp(lbBootcampState?.records).find((entry) => entry.id === id);
        if (row) lbEditBootcamp(form, row);
        break;
      }
      case 'delete': lbWriteBootcamp(form, 'delete', id); break;
      case 'cancel': form.hidden = true; document.getElementById('lbBootcampAdd').focus(); break;
    }
  });
}

function initLeaderboardInteractions() {
  const root = document.getElementById('tab-leaderboard');
  if (!root) return;
  lbBindBootcamp(document.getElementById('lbBootcamp'));
  const find = (target) => target?.closest?.('[data-lb-showcase], [data-lb-entry]');
  root.addEventListener('pointerover', (event) => {
    const anchor = find(event.target);
    if (event.pointerType === 'touch' || !anchor || anchor === find(event.relatedTarget)) return;
    showLeaderboardHighlight(anchor, 'pointer');
  });
  root.addEventListener('pointerout', (event) => {
    const anchor = find(event.target);
    if (lbHighlightKind === 'pointer' && anchor && anchor === lbHighlightAnchor && anchor !== find(event.relatedTarget)) hideLeaderboardHighlight();
  });
  root.addEventListener('focusin', (event) => {
    if (event.target.matches(':is([data-lb-profile],[data-lb-showcase]):focus-visible')) showLeaderboardHighlight(find(event.target), 'focus');
  });
  root.addEventListener('focusout', (event) => {
    if (lbHighlightKind !== 'pointer' && find(event.target) === lbHighlightAnchor) hideLeaderboardHighlight();
  });
  root.addEventListener('click', (event) => {
    const award = event.target.closest('[data-lb-showcase]');
    if (award) {
      if (event.pointerType === 'touch' && lbHighlightAnchor === award && lbHighlightKind === 'touch') hideLeaderboardHighlight();
      else showLeaderboardHighlight(award, event.pointerType === 'touch' ? 'touch' : event.detail ? 'pointer' : 'focus');
      return;
    }
    const button = event.target.closest('[data-lb-profile]');
    if (button) openLeaderboardProfile(lbVisibleProfiles.get(find(button)?.dataset.lbEntry));
  });
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hideLeaderboardHighlight();
  });
  document.addEventListener('pointerdown', (event) => {
    if (lbHighlightKind === 'touch' && !lbHighlightAnchor?.contains(event.target)) hideLeaderboardHighlight();
  });
  window.addEventListener('scroll', hideLeaderboardHighlight, { capture: true, passive: true });
  window.addEventListener('resize', hideLeaderboardHighlight, { passive: true });
  const dialog = document.getElementById('lbProfile');
  const leaveDialog = document.getElementById('lbLeaveDialog');
  leaveDialog?.addEventListener('cancel', (event) => {
    if (leaderboardLeavePending()) event.preventDefault();
  });
  leaveDialog?.addEventListener('close', () => {
    const control = document.getElementById('lbParticipationSwitch');
    if (leaderboardParticipates() && root.classList.contains('active')) control?.focus();
  });
  let pressedBackdrop = false;
  dialog?.addEventListener('pointerdown', (event) => { pressedBackdrop = event.target === dialog; });
  dialog?.addEventListener('click', (event) => {
    if (pressedBackdrop && event.target === dialog) dialog.close();
    pressedBackdrop = false;
  });
}

initLeaderboardInteractions();
