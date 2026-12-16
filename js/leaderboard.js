/* Listenansicht, Kurzprofil und Detailprofil für die öffentliche Bestenliste. */
const LB_PODIUM_SIZE = 3;
const LB_PAGE_SIZE = 20;
let lbVisibleProfiles = new Map();
let lbRenderCache = new WeakMap();
let lbHighlightAnchor = null;
let lbHighlightKind = '';
let lbHighlight = null;

const lbEscape = (value) => NLSecurity.esc(value);
const lbNumber = (value) => NLSecurity.num(value ?? 0, 0, 5000000, 0).toLocaleString('de-DE');
const lbXp = (entry) => lbNumber(entry.totalXP || entry.xp);

function lbPageOf(entries, wantedPage, isSearch) {
  const totalPages = Math.max(1, Math.ceil(entries.length / LB_PAGE_SIZE));
  const page = Math.min(totalPages, Math.max(1, wantedPage));
  const start = (page - 1) * LB_PAGE_SIZE;
  const items = entries.slice(start, start + LB_PAGE_SIZE);
  const leaders = page === 1 && !isSearch ? items.slice(0, LB_PODIUM_SIZE) : [];
  return { page, totalPages, leaders, rows: items.slice(leaders.length) };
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

function lbPrestige(entry) {
  const level = NLSecurity.num(entry.prestige, 0, 5, 0);
  if (!level) return '<span class="lb-prestige" aria-label="Kein Prestige">–</span>';
  const { icon } = getPrestigeConfig(level);
  return `<span class="lb-prestige" aria-label="Prestige ${level}"><span aria-hidden="true">${lbEscape(icon || '✦')}</span> ${level}</span>`;
}

function lbPlayerCard(entry, rank) {
  const medals = ['', 'Champion', 'Silber', 'Bronze'];
  return `<div class="lb-player-card">
    <div class="lb-card-header">${rank ? `<span class="lb-podium-place" aria-label="Platz ${rank}">${String(rank).padStart(2, '0')}</span>` : '<span aria-hidden="true">✦</span>'}
      <span class="lb-card-edition">${rank ? medals[rank] : 'Spielerkarte'}</span>${lbPrestige(entry)}</div>
    <span class="lb-card-art" data-lb-face aria-hidden="true"></span>
    <div class="lb-card-stats"><span>${lbXp(entry)} <small>XP</small></span><span>${lbNumber(entry.badges)} <small>ABZeichen</small></span></div>
  </div>`;
}

function lbPodiumMarkup(items) {
  if (!items.length) return '';
  return `<section aria-labelledby="lbPodiumTitle"><h3 class="lb-heading" id="lbPodiumTitle">Top 3</h3>
    <ol class="lb-podium">${items.map(({ entry: e, rank }) => `<li class="lb-podium-card lb-rank-${rank}${e.name === state.name ? ' lb-self' : ''}" data-lb-entry="${lbEscape(e.name)}">
      <div class="lb-podium-card-body">
        ${lbPlayerCard(e, rank)}
        <div class="lb-podium-identity"><strong class="lb-podium-name">${lbEscape(e.name)}</strong>
          ${e.name === state.name ? '<span class="lb-you-label">Du</span>' : ''}
          ${e.isArchived ? '<span class="lb-archive-label">Archiv</span>' : ''}</div>
        <div class="lb-card-actions">${lbShowcaseIcons(e)}${lbEye(e.name)}</div>
      </div>
      <span class="lb-podium-step" aria-hidden="true">${rank}</span>
    </li>`).join('')}</ol></section>`;
}

function lbRowsMarkup(items) {
  if (!items.length) return '';
  return `<table class="lb-table lb-ranking lb-player-ranking"><caption class="lb-heading">Platzierungen</caption>
    <thead><tr><th scope="col">Platz</th><th scope="col">Bild</th><th scope="col">Name</th><th scope="col">Prestige</th>
      <th scope="col">XP</th><th scope="col">ABZeichen</th><th scope="col"><span class="lb-sr-only">Profil</span></th></tr></thead>
    <tbody>${items.map(({ entry: e, rank }) => `<tr data-lb-entry="${lbEscape(e.name)}"${e.name === state.name ? ' class="lb-self-row"' : ''}>
      <td class="lb-row-rank">${rank}</td>
      <td><span class="lb-row-avatar" data-lb-face aria-hidden="true"></span></td>
      <th scope="row"><div class="lb-row-identity"><strong class="lb-row-name">${lbEscape(e.name)}</strong>${e.name === state.name ? '<span class="lb-you-label">Du</span>' : ''}</div>
      <small>${lbEscape([e.activeTitle, e.rank, e.module, e.isArchived && 'Archiv'].filter(Boolean).join(' · '))}</small>${lbShowcaseIcons(e)}</th>
      <td>${lbPrestige(e)}</td><td class="lb-row-xp">${lbXp(e)}</td><td class="lb-row-rank">${lbNumber(e.badges)}</td>
      <td>${lbEye(e.name)}</td>
    </tr>`).join('')}</tbody></table>`;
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
  for (const root of [podium, wrap]) {
    root.querySelectorAll('[data-lb-face]').forEach((face) => {
      const entry = lbVisibleProfiles.get(face.closest('[data-lb-entry]')?.dataset.lbEntry);
      if (entry) lbRenderFace(face, entry);
    });
  }
  if (lbHighlightAnchor?.isConnected) showLeaderboardHighlight(lbHighlightAnchor, lbHighlightKind);
}

function lbRenderFace(face, entry) {
  const sig = JSON.stringify([entry.avatar, entry.profilePic]);
  if (face._lbFace === sig) return;
  if (typeof showProfileFace === 'function') showProfileFace(face, entry);
  else NLSecurity.fillPic(face, entry.profilePic);
  face._lbFace = sig;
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
  return `<div class="lb-showcase" role="group" aria-label="Vitrine">${items.map(({ id, name, emoji }, index) => {
    const rarity = lbVitrineRarity(id);
    return `<button type="button" class="lb-showcase-item ${rarity.className}" data-lb-showcase="${index}" aria-label="${lbEscape(rarity.hint ? `${name} · ${rarity.hint}` : name)}"><span aria-hidden="true">${lbEscape(emoji || '⭐')}</span></button>`;
  }).join('')}</div>`;
}

function lbVitrineRarity(id) {
  return typeof vitrineRarity === 'function' ? vitrineRarity(id) : { className: 'rarity-unknown', hint: '' };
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
      const { className, hint } = lbVitrineRarity(id);
      return `<li${id ? ` class="lb-vitrine-highlight ${className}"` : ''}${hint ? ` title="${lbEscape(hint)}"` : ''}><span aria-hidden="true">${lbEscape(emoji || '⭐')}</span><strong>${lbEscape(name)}</strong></li>`;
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
  const achievement = item?.id ? getAchById(item.id) : null;
  const description = achievement && !achievement.isSpecialSecret ? achievement.desc : '';
  const rarity = lbVitrineRarity(item?.id);
  const html = item
    ? `<strong class="lb-highlight-title">Vitrine · ${lbEscape(entry.name)}</strong>${lbHighlightList([item])}${description ? `<p class="lb-highlight-desc">${lbEscape(description)}</p>` : ''}${rarity.hint ? `<p class="lb-highlight-desc">${lbEscape(rarity.hint)}</p>` : ''}`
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
  if (entry.isArchived || entry.name !== state.name || typeof kioskNeedsPin === 'undefined' || kioskNeedsPin ||
      (typeof kioskSigningOut !== 'undefined' && kioskSigningOut)) return null;
  const account = typeof kioskAccount !== 'undefined' && kioskName === state.name ? kioskAccount : null;
  const achievements = state.unlockedAchievements.map(({ id }) => id);
  const titles = achievements.map(getAchById).concat(typeof nlOwnedKioskTitles === 'function' ? nlOwnedKioskTitles() : []);
  return {
    badges: state.unlockedBadges.length,
    achievements: achievements.length,
    allBadges: state.unlockedBadges.map(({ name }) => name).filter(Boolean),
    allAchievements: achievements,
    allTitles: [...new Set(titles.map((item) => getTitleText(item?.title)).filter(Boolean))],
    kohle: state.kohle,
    totalKohleSpent: state.totalKohleSpent,
    firstOpenTs: state.firstOpenTs,
    createdAt: account?.createdAt ?? state.x?.browserRegistrationAt,
    lastLoginAt: account?.lastLoginAt,
    lastCodeTs: state.usedCodes.reduce((latest, code) => Math.max(latest, NLSecurity.leaderTimestamp(code.ts) || 0), 0),
    streakFreezes: Math.max(0, (state.streakTotalFreezes ?? 3) - (state.streakFreezesUsed ?? 0)),
    streakFrozen: state.streakFrozen,
    dailyDoneToday: !!state.dailyDone?.[getTodayStr()],
    weeklyDoneThisWeek: !!state.weeklyDone?.[getWeekKey()],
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
  const num = (value) => value == null || !Number.isFinite(Number(value)) ? '–' : Number(value).toLocaleString('de-DE');
  const yesNo = (value) => typeof value === 'boolean' ? value ? 'Ja' : 'Nein' : '–';
  const minute = (value) => typeof adminUserDateLabel === 'function' ? adminUserDateLabel(value) : time(value);
  return `${lbProfileMetrics([
    ['Kohle', num(entry.kohle)], ['Kohle verdient (Statistik)', num(entry.earnedKohle)],
    ['Kohle ausgegeben', num(entry.totalKohleSpent ?? entry.spentKohle)],
    ['Aktuelle Streak', num(entry.streakFactor)], ['Rekord-Streak', num(entry.streakMax)],
    ['Streak-Freezes', num(entry.streakFreezes)], ['Streak eingefroren', yesNo(entry.streakFrozen)],
    ['Daily gesamt', num(entry.streakCount)], ['Weekly gesamt', num(entry.weeklyCount)],
    ['Daily heute', yesNo(entry.dailyDoneToday)], ['Weekly diese Woche', yesNo(entry.weeklyDoneThisWeek)],
    ['Aktivitätsleiste', entry.activityPos == null ? '–' : `${num(entry.activityPos)} / 40`],
    ['Modul-Dailys', num(entry.modulDailyCount)], ['Modul-Weeklys', num(entry.modulWeeklyCount)],
    ['Office-Map-Streak', num(entry.officeMapStreak)], ['Office-Map-Check-ins', num(entry.officeMapTotal)],
    ['Berufsschultage', num(entry.schoolDayCount)], ['Abwesenheiten', num(entry.absenceCount)],
    ['Öffnungen', num(entry.totalOpenCount)], ['Erster Start', time(entry.firstOpenTs)],
    ['Erstanmeldung', minute(entry.registeredAt)], ['Zuletzt aktiv', minute(entry.lastActiveAt)],
    ['Letzter Login', time(entry.lastLoginAt)], ['Stand aktualisiert', time(entry.updated)], ['Letzter Code', time(entry.lastCodeTs)],
    ['Intro abgeschlossen', yesNo(entry.introCompleted)], ['Feedback abgegeben', yesNo(entry.surveyDone)], ['Test-Eintrag', yesNo(entry.isTestUser)]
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
  const initial = { ...entry, ...own };
  content.innerHTML = lbAdminContent(typeof adminProfileData === 'function' ? adminProfileData(initial) : initial);
  if (typeof loadAdminProfileData !== 'function') return;
  let loading = false;
  section.addEventListener('toggle', async () => {
    if (!section.open || loading || !lbCanSeeAdminDetails()) return;
    loading = true;
    const note = section.querySelector('[role="status"]');
    note.textContent = 'Synchronisierte Daten werden geladen …';
    const data = await loadAdminProfileData(entry);
    if (!data || !section.isConnected || !dialog.open || !lbCanSeeAdminDetails()) { loading = false; return; }
    const opened = new Set([...content.querySelectorAll('details[open]')].map((item) => item.dataset.lbAwards));
    content.innerHTML = lbAdminContent({ ...data.entry, ...Object.fromEntries(Object.entries(own || {}).filter(([, value]) => value != null)) }, data.history);
    content.querySelectorAll('details').forEach((item) => { item.open = opened.has(item.dataset.lbAwards); });
    note.textContent = data.incomplete ? 'Einige synchronisierte Details sind nicht verfügbar.' : 'Nicht gespeicherte Werte sind unbekannt.';
    loading = !data.incomplete;
  });
}

function openLeaderboardProfile(entry) {
  const dialog = document.getElementById('lbProfile');
  if (!entry || !dialog || !canViewLeaderboardProfiles()) return;
  hideLeaderboardHighlight();
  const config = getPrestigeConfig(entry.prestige || 0);
  const showcase = lbShowcase(entry);
  const own = lbOwnProgress(entry);
  const count = (value) => value == null ? '–' : lbNumber(value);
  dialog.innerHTML = `<div class="lb-profile-hero">
    <div><p class="lb-profile-kicker">${lbEscape(entry.activeTitle || 'Spielprofil')}</p>
      <h2 id="lbProfileTitle">${lbEscape(entry.name)}</h2>
      <p class="lb-profile-sub">${lbEscape([entry.rank, lbModuleName(entry), entry.isArchived ? 'Archiv' : ''].filter(Boolean).join(' · '))}</p></div>
    <form method="dialog"><button class="lb-eye-btn lb-profile-close" aria-label="Profil schließen" autofocus>✕</button></form>
    ${lbPlayerCard(entry)}</div>
    ${lbProfileMetrics([['Gesamt-XP', lbXp(entry)], ['ABZeichen', count(own?.badges ?? entry.badges)], ['Achievements', count(own?.achievements ?? entry.achievements)]])}
    <section class="lb-profile-section"><h3>Vitrine</h3>${showcase.length ? lbHighlightList(showcase) : '<p class="lb-empty">Noch keine Highlights in der Vitrine ausgewählt.</p>'}</section>
    <section class="lb-profile-section"><h3>Fortschritt</h3>${lbProfileMetrics([
      ['Prestige', entry.prestige > 0 ? `${config.icon || ''} Level ${lbNumber(entry.prestige)}` : 'Standard'],
      ['Aktuelle Streak', `${lbNumber(entry.streakFactor)} Tage`], ['Rekordserie', `${lbNumber(entry.streakMax)} Tage`],
      ['Daily-Challenges', lbNumber(entry.streakCount)], ['Weekly-Challenges', lbNumber(entry.weeklyCount)],
      ['Office-Map-Streak', `${lbNumber(entry.officeMapStreak)} Tage`], ['Office-Map-Check-ins', lbNumber(entry.officeMapTotal)],
      ['Feedback', (own?.surveyDone ?? entry.surveyDone) === true ? 'Abgegeben' : (own?.surveyDone ?? entry.surveyDone) === false ? 'Noch nicht abgegeben' : '–']
    ])}</section>${lbCanSeeAdminDetails() ? '<details class="lb-profile-admin"><summary>Erweiterte Admin-Ansicht</summary><p class="lb-admin-note" role="status"></p><div data-lb-admin-content></div></details>' : ''}`;
  lbRenderFace(dialog.querySelector('[data-lb-face]'), entry);
  dialog.scrollTop = 0;
  if (!dialog.open) dialog.showModal();
  lbBindAdminDetails(dialog, entry, own);
}

function initLeaderboardInteractions() {
  const root = document.getElementById('tab-leaderboard');
  if (!root) return;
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

const LB_BOOTCAMP_BADGE = 'Bootcamp-Überlebende/r';
const LB_BOOTCAMP_BADGE_ID = 'b_eef19d7062c18c87';
// The earned badge unlocks this tab independently of the player ranking.
const LB_BOOTCAMP_PATH = 'bootcampLeaderboard';
const lbBootcampEl = (id) => document.getElementById('lbBootcamp' + id);
let lbBootcampSelected = false;
let lbBootcampPage = 1;
let lbBootcampRows = [];
let lbBootcampAccess = '';
let lbBootcampConnection = null;
let lbBootcampProblem = '';
let lbBootcampReady = false;
let lbBootcampEditing = null;
let lbBootcampPending = false;

function lbCanViewBootcamp() {
  return lbCanSeeAdminDetails() || !!(state.name && state.unlockedBadges?.some((badge) =>
    badge && (badge.bid ? badge.bid === LB_BOOTCAMP_BADGE_ID : badge.name === LB_BOOTCAMP_BADGE)));
}

function lbBootcampSeconds(value) {
  const parsed = /^(\d{1,4}):([0-5]\d)(?::([0-5]\d))?$/.exec(String(value ?? '').trim());
  if (!parsed) return 0;
  const seconds = Number(parsed[1]) * (parsed[3] === undefined ? 60 : 3600) +
    Number(parsed[2]) * (parsed[3] === undefined ? 1 : 60) + Number(parsed[3] || 0);
  return seconds <= 359999 ? seconds : 0;
}

function lbBootcampTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const mins = String(Math.floor(seconds / 60) % 60).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  return `${hours ? hours + ':' : ''}${mins}:${secs}`;
}

function lbBootcampDate(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return '';
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : '';
}

function lbBootcampResult(id, value) {
  if (!/^[\w-]{1,80}$/.test(id || '') || !value || typeof value !== 'object') return null;
  const team = typeof value.team === 'string' ? value.team.trim() : '';
  const date = lbBootcampDate(value.date);
  if (!team || team.length > 80 || !date || !Number.isInteger(value.seconds) || value.seconds < 1 || value.seconds > 359999) return null;
  const rawTips = value.tips;
  const tips = Number.isSafeInteger(rawTips) && rawTips >= 0 ? rawTips :
    typeof rawTips === 'string' && /^\d{1,5}$/.test(rawTips.trim()) ? Number(rawTips) : null;
  return { id, team, date, seconds: value.seconds, tips };
}

function lbRankBootcamp(rows, query) {
  const needle = query.trim().toLocaleLowerCase('de');
  return [...rows].sort((a, b) => a.seconds - b.seconds || a.date.localeCompare(b.date) ||
    a.team.localeCompare(b.team, 'de') || a.id.localeCompare(b.id))
    .map((entry, index) => ({ entry, rank: index + 1 }))
    .filter(({ entry }) => !needle || entry.team.toLocaleLowerCase('de').includes(needle));
}

function lbBootcampMarkup(rows, admin) {
  return `<table class="lb-table lb-ranking lb-bootcamp-ranking">
    <caption class="lb-sr-only">Bootcamp-Platzierungen</caption>
    <thead><tr><th scope="col">Platz</th><th scope="col">Teamname</th><th scope="col">Zeit</th><th scope="col">Datum</th><th scope="col">Anzahl Tipps</th>${admin ? '<th scope="col">Verwalten</th>' : ''}</tr></thead>
    <tbody>${rows.map(({ entry: e, rank }) => `<tr><td class="lb-row-rank">${rank}</td>
      <th scope="row">${lbEscape(e.team)}</th><td class="lb-row-xp">${lbBootcampTime(e.seconds)}</td>
      <td><time datetime="${e.date}">${e.date.split('-').reverse().join('.')}</time></td><td class="lb-bootcamp-tips">${lbEscape(e.tips ?? '–')}</td>
      ${admin ? `<td><div class="lb-bootcamp-actions">
        <button type="button" class="btn btn-ghost btn-sm" aria-label="${lbEscape(e.team)} bearbeiten" data-lb-bootcamp-edit="${e.id}">Bearbeiten</button>
        <button type="button" class="btn btn-ghost btn-sm" aria-label="${lbEscape(e.team)} löschen" data-lb-bootcamp-delete="${e.id}">Löschen</button>
      </div></td>` : ''}</tr>`).join('')}</tbody></table>`;
}

function lbRenderBootcamp() {
  const admin = lbCanSeeAdminDetails();
  const query = lbBootcampEl('Search').value;
  const ranked = lbRankBootcamp(lbBootcampRows, query);
  const { page, totalPages, rows } = lbPageOf(ranked, lbBootcampPage, true);
  lbBootcampPage = page;
  const count = `${ranked.length} ${ranked.length === 1 ? 'Team' : 'Teams'}${totalPages > 1 ? ` · Seite ${page} von ${totalPages}` : ''}`;
  lbBootcampEl('Status').textContent = lbBootcampProblem || (lbBootcampReady ? count : 'Bootcamp-Ergebnisse werden geladen …');
  lbBootcampEl('Retry').hidden = !lbBootcampProblem;
  lbBootcampEl('Admin').hidden = !admin || !lbBootcampReady;
  lbUpdateMarkup(lbBootcampEl('Table'), rows.length ? lbBootcampMarkup(rows, admin) : lbBootcampReady ?
    `<p class="lb-empty">${query.trim() ? 'Keine passenden Teams gefunden.' : 'Noch keine Bootcamp-Ergebnisse vorhanden.'}</p>` : '');
  const pages = lbBootcampEl('Pages');
  const html = totalPages > 1 ? `<button type="button" class="btn btn-ghost btn-sm" data-lb-bootcamp-page="${page - 1}" ${page === 1 ? 'disabled' : ''}>Zurück</button>
    <span>Seite ${page} von ${totalPages}</span><button type="button" class="btn btn-ghost btn-sm" data-lb-bootcamp-page="${page + 1}" ${page === totalPages ? 'disabled' : ''}>Weiter</button>` : '';
  lbUpdateMarkup(pages, html);
}

function lbStopBootcamp() {
  if (lbBootcampConnection) lbBootcampConnection.ref.off('value', lbBootcampConnection.receive);
  lbBootcampConnection = null;
  lbBootcampRows = [];
  lbBootcampReady = false;
  lbBootcampProblem = '';
  lbBootcampPage = 1;
  lbBootcampPending = false;
  lbResetBootcampForm();
  lbBootcampEl('Admin').hidden = true;
  lbBootcampEl('Admin').open = false;
  lbUpdateMarkup(lbBootcampEl('Table'), '');
  lbUpdateMarkup(lbBootcampEl('Pages'), '');
  lbBootcampEl('Status').textContent = '';
}

function lbStartBootcamp() {
  const unavailable = (error) => {
    lbBootcampRows = [];
    lbBootcampReady = false;
    lbBootcampPending = false;
    lbResetBootcampForm();
    lbBootcampProblem = /permission.denied/i.test(error?.code || '') ?
      'Firebase hat den Zugriff auf die Bootcamp-Ergebnisse verweigert.' :
      'Bootcamp-Ergebnisse sind derzeit nicht verfügbar.';
    lbRenderBootcamp();
  };
  if (typeof _db === 'undefined') { unavailable(); return; }
  const ref = _db.ref(LB_BOOTCAMP_PATH);
  const connection = { ref, receive(snapshot) {
    if (lbBootcampConnection !== connection || !lbCanViewBootcamp()) return;
    lbBootcampRows = [];
    snapshot.forEach((child) => {
      const row = lbBootcampResult(child.key, child.val());
      if (row) lbBootcampRows.push(row);
    });
    lbBootcampProblem = '';
    lbBootcampReady = true;
    lbRenderBootcamp();
  } };
  lbBootcampConnection = connection;
  ref.on('value', connection.receive, (error) => {
    if (lbBootcampConnection !== connection) return;
    lbBootcampConnection = null;
    unavailable(error);
  });
}

function syncBootcampLeaderboard() {
  const panel = lbBootcampEl('Panel');
  if (!panel) return;
  const allowed = lbCanViewBootcamp();
  const tabs = document.getElementById('lbRankingTabs');
  if (tabs) tabs.hidden = !allowed;
  if (!allowed && lbBootcampSelected) {
    lbSelectRankingTab(false);
    return;
  }
  const active = lbBootcampSelected && document.getElementById('tab-leaderboard').classList.contains('active');
  const access = allowed && active ? JSON.stringify([state.name, window.firebase?.auth?.().currentUser?.uid, lbCanSeeAdminDetails()]) : '';
  lbBootcampEl('Gate').hidden = allowed;
  lbBootcampEl('Results').hidden = !allowed;
  if (access === lbBootcampAccess) return;
  const oldAccess = lbBootcampAccess;
  lbBootcampAccess = access;
  lbStopBootcamp();
  if (oldAccess && oldAccess !== access) lbBootcampEl('Search').value = '';
  if (access) {
    lbRenderBootcamp();
    lbStartBootcamp();
  }
}

function lbSelectRankingTab(isBootcamp) {
  if (isBootcamp && !lbCanViewBootcamp()) return;
  lbBootcampSelected = isBootcamp;
  document.getElementById('lbPlayersPanel').hidden = isBootcamp;
  lbBootcampEl('Panel').hidden = !isBootcamp;
  for (const [tab, selected] of [[document.getElementById('lbPlayersTab'), !isBootcamp], [lbBootcampEl('Tab'), isBootcamp]]) {
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  }
  hideLeaderboardHighlight();
  syncBootcampLeaderboard();
  if (!isBootcamp) renderLiveLeaderboard();
}

function lbResetBootcampForm() {
  lbBootcampEditing = null;
  lbBootcampEl('Form').reset();
  lbBootcampEl('Cancel').hidden = true;
  lbBootcampEl('Save').textContent = 'Ergebnis hinzufügen';
  lbBootcampEl('Save').disabled = lbBootcampPending;
  lbBootcampEl('AdminStatus').textContent = '';
}

function lbEditBootcamp(row) {
  const fields = lbBootcampEl('Form').elements;
  lbBootcampEditing = row;
  lbBootcampEl('Admin').open = true;
  fields.team.value = row.team;
  fields.time.value = lbBootcampTime(row.seconds);
  fields.date.value = row.date;
  fields.tips.value = row.tips ?? '';
  lbBootcampEl('Cancel').hidden = false;
  lbBootcampEl('Save').textContent = 'Änderungen speichern';
  lbBootcampEl('AdminStatus').textContent = '';
  fields.team.focus();
}

async function lbWriteBootcamp(previous, value) {
  if (lbBootcampPending || !lbCanSeeAdminDetails() || !lbBootcampReady || !lbBootcampConnection) return;
  const connection = lbBootcampConnection;
  const feedback = lbBootcampEl('AdminStatus');
  lbBootcampPending = true;
  lbBootcampEl('Save').disabled = true;
  feedback.textContent = 'Änderung wird gespeichert …';
  try {
    if (previous) {
      const result = await connection.ref.child(previous.id).transaction(
        (raw) => {
          const current = lbBootcampResult(previous.id, raw);
          return current && Object.keys(previous).every((key) => previous[key] === current[key]) ? value : undefined;
        }, undefined, false);
      if (!result.committed) throw Object.assign(new Error(), { code: 'RESULT_CHANGED' });
    } else await connection.ref.push().set(value);
    if (lbBootcampConnection !== connection || !lbCanSeeAdminDetails()) return;
    lbResetBootcampForm();
    feedback.textContent = value === null ? 'Ergebnis gelöscht.' : 'Ergebnis gespeichert.';
  } catch (error) {
    if (lbBootcampConnection !== connection || !lbCanSeeAdminDetails()) return;
    feedback.textContent = error?.code === 'RESULT_CHANGED' ? 'Dieses Ergebnis hat sich geändert. Bitte wähle es erneut aus.' :
      'Änderung fehlgeschlagen. Bitte versuch es erneut.';
  } finally {
    if (lbBootcampConnection === connection) {
      lbBootcampPending = false;
      lbBootcampEl('Save').disabled = false;
    }
  }
}

function initBootcampLeaderboard() {
  const tabs = document.getElementById('lbRankingTabs');
  if (!tabs) return;
  tabs.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) lbSelectRankingTab(tab.id === 'lbBootcampTab');
  });
  tabs.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const bootcamp = lbCanViewBootcamp() && (event.key === 'End' || (event.key !== 'Home' && !lbBootcampSelected));
    lbSelectRankingTab(bootcamp);
    (bootcamp ? lbBootcampEl('Tab') : document.getElementById('lbPlayersTab')).focus();
  });
  lbBootcampEl('Search').addEventListener('input', () => { lbBootcampPage = 1; lbRenderBootcamp(); });
  lbBootcampEl('Retry').addEventListener('click', () => {
    if (!lbBootcampAccess || !lbCanViewBootcamp() || lbBootcampConnection) return;
    lbBootcampProblem = '';
    lbRenderBootcamp();
    lbStartBootcamp();
  });
  lbBootcampEl('Pages').addEventListener('click', (event) => {
    const button = event.target.closest('[data-lb-bootcamp-page]');
    if (!button) return;
    lbBootcampPage = Number(button.dataset.lbBootcampPage);
    lbRenderBootcamp();
    lbBootcampEl('Pages').querySelector('button:not(:disabled)')?.focus();
  });
  lbBootcampEl('Table').addEventListener('click', (event) => {
    if (lbBootcampPending || !lbCanSeeAdminDetails()) return;
    const button = event.target.closest('[data-lb-bootcamp-edit], [data-lb-bootcamp-delete]');
    if (!button) return;
    const edit = button.dataset.lbBootcampEdit;
    const row = lbBootcampRows.find(({ id }) => id === (edit || button.dataset.lbBootcampDelete));
    if (!row) return;
    if (edit) lbEditBootcamp(row);
    else {
      lbBootcampEl('Admin').open = true;
      if (window.confirm(`Das Bootcamp-Ergebnis von „${row.team}“ löschen?`)) lbWriteBootcamp(row, null);
    }
  });
  lbBootcampEl('Cancel').addEventListener('click', () => { if (!lbBootcampPending) lbResetBootcampForm(); });
  lbBootcampEl('Form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (lbBootcampPending || !lbCanSeeAdminDetails()) return;
    const fields = event.currentTarget.elements;
    const row = lbBootcampResult('draft', {
      team: fields.team.value, seconds: lbBootcampSeconds(fields.time.value), date: fields.date.value,
      tips: /^\d{1,5}$/.test(fields.tips.value) ? Number(fields.tips.value) : null
    });
    if (!row || row.tips === null) {
      lbBootcampEl('AdminStatus').textContent = 'Bitte gib Teamname, Zeit, Datum und die Anzahl der Tipps ein.';
      return;
    }
    const { team, seconds, date, tips } = row;
    lbWriteBootcamp(lbBootcampEditing, { team, seconds, date, tips });
  });
  window.firebase?.auth?.().onAuthStateChanged?.(syncBootcampLeaderboard);
  syncBootcampLeaderboard();
}

initLeaderboardInteractions();
initBootcampLeaderboard();
