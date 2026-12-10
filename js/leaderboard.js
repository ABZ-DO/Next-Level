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
      <span class="lb-podium-place" aria-label="Platz ${rank}">${String(rank).padStart(2, '0')}</span>
      <span class="lb-podium-avatar" data-lb-face aria-hidden="true"></span>
      <strong class="lb-podium-name">${lbEscape(e.name)}</strong>
      ${e.name === state.name ? '<span class="lb-you-label">Du</span>' : ''}
      ${e.isArchived ? '<span class="lb-archive-label">Archiv</span>' : ''}
      ${lbShowcaseIcons(e)}
      <span class="lb-podium-xp">${lbXp(e)} <small>XP</small></span>
      ${lbEye(e.name)}
    </li>`).join('')}</ol></section>`;
}

function lbRowsMarkup(items) {
  if (!items.length) return '';
  return `<table class="lb-table lb-ranking"><caption class="lb-heading">Platzierungen</caption>
    <thead><tr><th scope="col">Platz</th><th scope="col">Name</th><th scope="col" class="lb-column-kohle">Kohle</th>
      <th scope="col" class="lb-column-badges">Abzeichen</th><th scope="col">XP</th><th scope="col"><span class="lb-sr-only">Profil</span></th></tr></thead>
    <tbody>${items.map(({ entry: e, rank }) => `<tr data-lb-entry="${lbEscape(e.name)}"${e.name === state.name ? ' class="lb-self-row"' : ''}>
      <td class="lb-row-rank">${rank}</td>
      <th scope="row"><div class="lb-row-identity"><strong class="lb-row-name">${lbEscape(e.name)}</strong>${e.name === state.name ? '<span class="lb-you-label">Du</span>' : ''}</div>
      <small>${lbEscape([e.activeTitle, e.rank, e.module, e.isArchived && 'Archiv'].filter(Boolean).join(' · '))}</small>${lbShowcaseIcons(e)}</th>
      <td class="lb-column-kohle">${lbNumber(shownKohle(e))}</td>
      <td class="lb-column-badges">${lbNumber(e.badges)}</td>
      <td class="lb-row-xp">${lbXp(e)}</td><td>${lbEye(e.name)}</td>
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
  podium.querySelectorAll('[data-lb-face]').forEach((face) => {
    const entry = lbVisibleProfiles.get(face.closest('[data-lb-entry]')?.dataset.lbEntry);
    if (!entry || !window.showProfileFace) return;
    const sig = JSON.stringify([entry.avatar, entry.profilePic]);
    if (face._lbFace === sig) return;
    showProfileFace(face, entry);
    face._lbFace = sig;
  });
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
  return `<div class="lb-showcase" role="group" aria-label="Vitrine">${items.map(({ name, emoji }, index) =>
    `<button type="button" class="lb-showcase-item" data-lb-showcase="${index}" aria-label="${lbEscape(name)}"><span aria-hidden="true">${lbEscape(emoji || '⭐')}</span></button>`
  ).join('')}</div>`;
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
    ? `<ul class="lb-highlight-list">${items.map(({ emoji, name }) => `<li><span aria-hidden="true">${lbEscape(emoji || '⭐')}</span><strong>${lbEscape(name)}</strong></li>`).join('')}</ul>`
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
  const description = item?.id ? getAchById(item.id)?.desc : '';
  const html = item
    ? `<strong class="lb-highlight-title">Vitrine · ${lbEscape(entry.name)}</strong>${lbHighlightList([item])}${description ? `<p class="lb-highlight-desc">${lbEscape(description)}</p>` : ''}`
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
    ['Streak-Freezes', num(entry.streakFreezes)], ['Streak eingefroren', yesNo(entry.streakFrozen)],
    ['Daily heute', yesNo(entry.dailyDoneToday)], ['Weekly diese Woche', yesNo(entry.weeklyDoneThisWeek)],
    ['Aktivitätsleiste', entry.activityPos == null ? '–' : `${num(entry.activityPos)} / 40`],
    ['Modul-Dailys', num(entry.modulDailyCount)], ['Modul-Weeklys', num(entry.modulWeeklyCount)],
    ['Berufsschultage', num(entry.schoolDayCount)], ['Abwesenheiten', num(entry.absenceCount)],
    ['Öffnungen', num(entry.totalOpenCount)], ['Erster Start', time(entry.firstOpenTs, entry.createdAt, entry.firstLogin)],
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
  content.innerHTML = lbAdminContent({ ...entry, ...own });
  if (own) return;
  let loading = false;
  section.addEventListener('toggle', async () => {
    if (!section.open || loading || !lbCanSeeAdminDetails()) return;
    loading = true;
    const note = section.querySelector('[role="status"]');
    note.textContent = 'Synchronisierte Daten werden geladen …';
    const [activity, unlocks] = await Promise.allSettled([
      typeof kioskAdminApi === 'function' && !entry.isTestUser && !entry.isArchived
        ? kioskAdminApi('/api/admin/account-activity?name=' + encodeURIComponent(entry.name), 'GET') : null,
      typeof window.firebaseGetProfileUnlocks === 'function' && !entry.isTestUser && !entry.isArchived
        && (!lbAwardListComplete(entry.allBadges, entry.badges) || !lbAwardListComplete(entry.allAchievements, entry.achievements))
        ? window.firebaseGetProfileUnlocks(entry.name) : null
    ]);
    if (!section.isConnected || !dialog.open || !lbCanSeeAdminDetails()) { loading = false; return; }
    const dates = activity.status === 'fulfilled' ? activity.value : null;
    const history = unlocks.status === 'fulfilled' ? unlocks.value : null;
    const opened = new Set([...content.querySelectorAll('details[open]')].map((item) => item.dataset.lbAwards));
    content.innerHTML = lbAdminContent({ ...entry, ...(dates?.createdAt && { createdAt: dates.createdAt }),
      ...(dates?.lastLoginAt && { lastLoginAt: dates.lastLoginAt }) }, history);
    content.querySelectorAll('details').forEach((item) => { item.open = opened.has(item.dataset.lbAwards); });
    note.textContent = activity.status === 'rejected' || unlocks.status === 'rejected' ? 'Einige Details sind derzeit nicht verfügbar.' : '';
    loading = activity.status === 'fulfilled' && unlocks.status === 'fulfilled';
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
    <span class="lb-profile-avatar" aria-hidden="true"></span>
    <div><p class="lb-profile-kicker">${lbEscape(entry.activeTitle || 'Spielprofil')}</p>
      <h2 id="lbProfileTitle">${lbEscape(entry.name)}</h2>
      <p class="lb-profile-sub">${lbEscape([entry.rank, lbModuleName(entry), entry.isArchived ? 'Archiv' : ''].filter(Boolean).join(' · '))}</p></div>
    <form method="dialog"><button class="lb-eye-btn lb-profile-close" aria-label="Profil schließen" autofocus>✕</button></form></div>
    ${lbProfileMetrics([['Gesamt-XP', lbXp(entry)], ['Kohle', lbNumber(shownKohle(entry))], ['Abzeichen', count(own?.badges ?? entry.badges)], ['Achievements', count(own?.achievements ?? entry.achievements)]])}
    <section class="lb-profile-section"><h3>Vitrine</h3>${showcase.length ? lbHighlightList(showcase) : '<p class="lb-empty">Noch keine Highlights in der Vitrine ausgewählt.</p>'}</section>
    <section class="lb-profile-section"><h3>Fortschritt</h3>${lbProfileMetrics([
      ['Prestige', entry.prestige > 0 ? `${config.icon || ''} Level ${lbNumber(entry.prestige)}` : 'Standard'],
      ['Aktuelle Streak', `${lbNumber(entry.streakFactor)} Tage`], ['Rekordserie', `${lbNumber(entry.streakMax)} Tage`],
      ['Daily-Challenges', lbNumber(entry.streakCount)], ['Weekly-Challenges', lbNumber(entry.weeklyCount)],
      ['Office-Map-Streak', `${lbNumber(entry.officeMapStreak)} Tage`], ['Office-Map-Check-ins', lbNumber(entry.officeMapTotal)],
      ['Feedback', (own?.surveyDone ?? entry.surveyDone) === true ? 'Abgegeben' : (own?.surveyDone ?? entry.surveyDone) === false ? 'Noch nicht abgegeben' : '–']
    ])}</section>${lbCanSeeAdminDetails() ? '<details class="lb-profile-admin"><summary>Erweiterte Admin-Ansicht</summary><p class="lb-admin-note" role="status"></p><div data-lb-admin-content></div></details>' : ''}`;
  if (window.showProfileFace) showProfileFace(dialog.querySelector('.lb-profile-avatar'), entry);
  else NLSecurity.fillPic(dialog.querySelector('.lb-profile-avatar'), entry.profilePic);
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

initLeaderboardInteractions();
