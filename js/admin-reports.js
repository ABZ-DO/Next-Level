// Admin reports share local dates, status messages and short pages.
const reportEl = (id) => document.getElementById(id);
const reportEsc = (value) => NLSecurity.esc(String(value ?? ''));
const reportValue = (id) => reportEl(id).value;
const reportSearch = (value) => String(value ?? '').trim().toLocaleLowerCase('de');
const reportNumber = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
const reportDateTime = new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'medium' });
const adminUserMinute = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin'
});

function adminUserDates(entry, activity = {}) {
  const timestamp = NLSecurity.leaderTimestamp;
  return {
    registeredAt: entry.isTestUser ? null : timestamp(activity.createdAt) ?? timestamp(entry.createdAt) ?? timestamp(entry.firstLogin),
    lastActiveAt: entry.isTestUser ? null : Math.max(0, ...[entry.updated, entry.lastActiveAt, entry.lastLoginAt, entry.lastCodeTs,
      activity.lastLoginAt, activity.latestActivity].map(timestamp)) || null
  };
}

function adminUserDateLabel(ts) {
  return ts == null ? 'Unbekannt' : adminUserMinute.format(ts);
}

function adminUserRank(xp, gender) {
  const ranks = gender === 'male' ? RANKS_MALE : gender === 'divers' ? RANKS_DIVERS : RANKS_FEMALE;
  return ranks.reduce((name, rank) => xp >= rank.xp ? rank.name : name, ranks[0].name);
}

function adminProfileStats(node) {
  if (!node || typeof node !== 'object') return {};
  const sum = (field) => {
    const values = [node.base?.[field], ...Object.values(node.days || {}).map((day) => day?.[field])]
      .filter((value) => Number.isSafeInteger(value) && value >= 0);
    return values.length ? values.reduce((total, value) => total + value, 0) : undefined;
  };
  return { earnedKohle: sum('kohle'), spentKohle: sum('spent') };
}

function adminProfileData(entry, { row, stats, dates, history } = {}) {
  const raw = row || entry;
  const legacy = raw._admin || {};
  const result = { ...entry, ...NLSecurity.sanitizeLeaderEntry(raw) };
  const fields = ['streakFreezes', 'streakFrozen', 'activityPos', 'dailyDoneToday', 'weeklyDoneThisWeek',
    'weeklyCount', 'modulDailyCount', 'modulWeeklyCount', 'officeMapStreak', 'officeMapTotal',
    'schoolDayCount', 'absenceCount', 'totalOpenCount', 'introCompleted', 'surveyDone', 'firstOpenTs', 'lastCodeTs',
    'allBadges', 'allAchievements', 'allTitles', 'badges', 'achievements', 'streakFactor', 'streakMax', 'streakCount',
    'totalKohleSpent'];
  const legacyKey = { allBadges: 'badges', allAchievements: 'achievements', allTitles: 'titles',
    badges: 'badgeCount', achievements: 'achCount', streakFactor: 'streak', streakCount: 'dailyCount' };
  for (const field of fields) result[field] = raw[field] ?? result[field] ?? legacy[legacyKey[field] || field];
  const balance = dates?.kohle ?? raw.kohle ?? legacy.kohle ?? entry.kohle;
  result.kohle = (typeof balance === 'number' || (typeof balance === 'string' && balance.trim())) &&
    Number.isSafeInteger(Number(balance)) && Number(balance) >= 0 ? Number(balance) : undefined;
  const timestamp = NLSecurity.leaderTimestamp;
  const activity = {
    createdAt: dates?.createdAt, lastLoginAt: dates?.lastLoginAt,
    latestActivity: Math.max(timestamp(stats?.updated) || 0, timestamp(history?.latestActivity) || 0)
  };
  return {
    ...result, ...adminProfileStats(stats), ...adminUserDates({ ...raw, ...result }, activity),
    lastLoginAt: timestamp(activity.lastLoginAt) ?? result.lastLoginAt,
    lastCodeTs: Math.max(timestamp(result.lastCodeTs) || 0, timestamp(history?.lastCodeTs) || 0) || null
  };
}

async function adminReadProfileField(path) {
  if (!NLSecurity.isAdmin() || state.adminPreview || typeof _db === 'undefined' || !_db) return null;
  const read = _db.ref(path).once('value');
  const snapshot = await (typeof nlNetworkDeadline === 'function' ? nlNetworkDeadline(read) : read);
  return snapshot.val();
}

async function loadAdminProfileData(entry) {
  if (!NLSecurity.isAdmin() || state.adminPreview) return null;
  const direct = typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase();
  if (!direct && typeof kioskAdminApi === 'function') {
    try {
      const request = kioskAdminApi('/api/admin/leaderboard-profile?name=' + encodeURIComponent(entry.name) +
        (entry.isArchived ? '&archive=1' : '') + (entry.isTestUser ? '&test=1' : ''), 'GET');
      const sources = await (typeof nlNetworkDeadline === 'function' ? nlNetworkDeadline(request) : request);
      if (!NLSecurity.isAdmin() || state.adminPreview) return null;
      if (typeof sources?.incomplete === 'boolean') return {
        entry: adminProfileData(entry, sources), history: sources.history, incomplete: sources.incomplete
      };
    } catch { /* Older hosts can still use the Firebase reads and account activity endpoint. */ }
  }
  const board = async () => {
    if (typeof window.firebaseGetAdminBoardProfile === 'function') return window.firebaseGetAdminBoardProfile(entry.name, !!entry.isArchived);
    if (typeof _fbKey !== 'function') return null;
    const row = await adminReadProfileField((entry.isArchived ? 'archiv/' : 'leaderboard/') + _fbKey(entry.name));
    return row?.name === entry.name ? row : null;
  };
  const statsRead = () => typeof window.firebaseGetAdminPlayerStats === 'function'
    ? window.firebaseGetAdminPlayerStats(entry.name) : adminReadProfileField('stats/' + NLSecurity.sha256(entry.name).slice(0, 32));
  const results = await Promise.allSettled([
    board(),
    entry.isTestUser ? null : statsRead(),
    entry.isTestUser || entry.isArchived ? null : loadAdminAccountActivity(entry.name, true),
    entry.isTestUser ? null : window.firebaseGetProfileUnlocks?.(entry.name)
  ]);
  if (!NLSecurity.isAdmin() || state.adminPreview) return null;
  const [row, stats, dates, history] = results.map((item) => item.status === 'fulfilled' ? item.value : null);
  return { entry: adminProfileData(entry, { row, stats, dates, history }), history,
    incomplete: results.some((item) => item.status === 'rejected') };
}

async function loadAdminAccountActivity(name, includeWallet = false) {
  if (!NLSecurity.isAdmin() || state.adminPreview) return null;
  if (typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase()) {
    if (typeof window.firebaseGetDirectAdminAccountActivity === 'function') return window.firebaseGetDirectAdminAccountActivity(name);
    const statsKey = 'stats/' + NLSecurity.sha256(name).slice(0, 32);
    const [createdAt, latestActivity] = await Promise.all([
      adminReadProfileField(statsKey + '/createdAt'), adminReadProfileField(statsKey + '/updated')
    ]);
    return createdAt != null || latestActivity != null ? { createdAt, latestActivity } : null;
  }
  if (typeof kioskAdminApi !== 'function') return null;
  try {
    const request = kioskAdminApi('/api/admin/account-activity?name=' + encodeURIComponent(name) + (includeWallet ? '&include=wallet' : ''), 'GET');
    return await (typeof nlNetworkDeadline === 'function' ? nlNetworkDeadline(request) : request);
  } catch (error) {
    if (error.code === 'NO_ACCOUNT') return null;
    throw error;
  }
}

async function loadAdminRosterActivity(entries, isCurrent) {
  const results = new Map();
  const eligible = entries.filter((entry) => !entry.isTestUser && !entry.isArchived && !entry.isInactive && entry.name);
  let next = 0;
  let denied = false;
  await Promise.all(Array.from({ length: Math.min(eligible.length, 6) }, async () => {
    while (isCurrent() && !denied && next < eligible.length) {
      const { name } = eligible[next++];
      try {
        const activity = await loadAdminAccountActivity(name);
        if (activity) results.set(name, activity);
      } catch (error) {
        denied = ['PERMISSION_DENIED', 'ADMIN', 'TIMEOUT', 'NOT_FOUND'].includes(String(error.code || '').toUpperCase());
      }
    }
  }));
  return results;
}

function reportDate(value, followingDay = false) {
  if (!value) return undefined;
  const date = new Date(value + 'T00:00:00');
  if (followingDay) date.setDate(date.getDate() + 1);
  return date.getTime();
}

function reportDateRange(fromId, toId) {
  return { from: reportDate(reportValue(fromId)), until: reportDate(reportValue(toId), true) };
}

function reportTime(ts) {
  const number = Number(ts);
  return number > 0 && number <= 8.64e15 ? reportDateTime.format(number) : '–';
}

function reportPager(id, page, total, handler) {
  const nav = reportEl(id);
  nav.hidden = total < 2;
  const key = `${page}/${total}`;
  if (nav._key === key) return;
  nav._key = key;
  nav.innerHTML = `
    <button type="button" class="btn btn-ghost btn-sm" onclick="${handler}(-1)" ${page <= 1 ? 'disabled' : ''}>Zurück</button>
    <span role="status">Seite ${page} von ${total}</span>
    <button type="button" class="btn btn-ghost btn-sm" onclick="${handler}(1)" ${page >= total ? 'disabled' : ''}>Weiter</button>`;
}

function reportJump(id) {
  const target = reportEl(id);
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'start' });
}

const TL_PAGE_SIZE = 25;
const TL_TYPES = {
  badge: 'Abzeichen', achievement: 'Achievement', rank: 'Rangaufstieg', prestige: 'Prestige',
  challenge: 'Challenge', modul_challenge: 'Modul-Challenge', office_map: 'Office Map',
  rename: 'Umbenennung', umfrage: 'Umfrage', admin_login: 'Admin-Anmeldung', gift: 'Geschenk',
  code: 'Code', test: 'Diagnose', misc: 'Sonstiges'
};
const tlReport = { items: [], cursor: null, request: 0, page: 1, busy: false, error: '' };
const tlTypeLabel = (type) => Object.hasOwn(TL_TYPES, type) ? TL_TYPES[type] : type || 'Sonstiges';

function tlDateKey(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

function tlPeriodBounds(period, now = new Date()) {
  const day = (offset) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  const month = (offset, day = 1) => new Date(now.getFullYear(), now.getMonth() + offset, day);
  const monday = -((now.getDay() + 6) % 7);
  return ({
    today: [day(0), day(0)], yesterday: [day(-1), day(-1)],
    thisweek: [day(monday), day(monday + 6)], lastweek: [day(monday - 7), day(monday - 1)],
    thismonth: [month(0), month(1, 0)], lastmonth: [month(-1), month(0, 0)],
    older: [null, month(-1, 0)]
  })[period] || [null, null];
}

function tlSetPeriod() {
  const period = reportValue('tlPeriod');
  if (period !== 'custom') {
    const [from, to] = tlPeriodBounds(period);
    reportEl('tlFrom').value = from ? tlDateKey(from) : '';
    reportEl('tlTo').value = to ? tlDateKey(to) : '';
  }
  renderTimeline();
}

function tlSetCustomPeriod() {
  reportEl('tlPeriod').value = reportValue('tlFrom') || reportValue('tlTo') ? 'custom' : 'all';
  renderTimeline();
}

function tlResetFilter() {
  reportEl('tlFilterBox').reset();
  renderTimeline();
}

function tlFillTypes() {
  const select = reportEl('tlType');
  const selected = select.value;
  const types = [...new Set([...Object.keys(TL_TYPES), ...tlReport.items.map((row) => row.type || 'misc'), selected].filter(Boolean))]
    .sort((a, b) => tlTypeLabel(a).localeCompare(tlTypeLabel(b), 'de'));
  select.replaceChildren(new Option('Alle Typen', ''), ...types.map((type) => new Option(tlTypeLabel(type), type)));
  select.value = selected;
}

async function renderTimeline({ older = false } = {}) {
  if (!NLSecurity.isSuper() || state.adminPreview) return;
  if (older && (!tlReport.cursor || tlReport.busy)) return;
  const request = ++tlReport.request;
  const { from, until } = reportDateRange('tlFrom', 'tlTo');
  if (!older) {
    tlReport.items = [];
    tlReport.cursor = null;
    tlReport.page = 1;
  }
  tlReport.error = '';
  tlReport.busy = !(from >= until);
  if (!tlReport.busy) tlReport.error = 'Das Von-Datum liegt nach dem Bis-Datum.';
  tlRenderFiltered();
  if (!tlReport.busy) {
    if (!older) tlLoadRoster();
    return;
  }
  try {
    const page = await window.firebaseGetTimeline({
      from, to: until === undefined ? undefined : until - 1, cursor: tlReport.cursor
    });
    if (request !== tlReport.request || !NLSecurity.isSuper() || state.adminPreview) return;
    tlReport.items = tlReport.items.concat(page.items);
    tlReport.cursor = page.cursor;
    tlFillTypes();
  } catch (error) {
    if (request === tlReport.request) tlReport.error = 'Logs konnten nicht geladen werden. Bitte versuche es erneut.';
  } finally {
    if (request === tlReport.request) {
      tlReport.busy = false;
      tlRenderFiltered();
      if (!older) tlLoadRoster();
    }
  }
}

function tlFilterEntries(entries, { text, name, type, xp, order }) {
  const words = reportSearch(text).split(/\s+/).filter(Boolean);
  const actor = reportSearch(name);
  const filtered = entries.filter((row) =>
    (!actor || reportSearch(row.name).includes(actor)) &&
    (!type || (row.type || 'misc') === type) &&
    (xp === 'earned' ? row.xp > 0 : xp === 'none' ? !row.xp : true) &&
    words.every((word) => reportSearch([row.title, row.label, tlTypeLabel(row.type)].join(' ')).includes(word))
  );
  return order === 'oldest' ? filtered.reverse() : filtered;
}

function tlChangeFilter() {
  tlReport.page = 1;
  tlRenderFiltered();
}

function tlChangePage(step) {
  tlReport.page += step;
  tlRenderFiltered();
  reportJump('timelineList');
}

function tlRenderFiltered() {
  if (!NLSecurity.isSuper() || state.adminPreview) return;
  const list = reportEl('timelineList');
  const hits = tlFilterEntries(tlReport.items, {
    text: reportValue('tlSearch'), name: reportValue('tlName'), type: reportValue('tlType'),
    xp: reportValue('tlXp'), order: reportValue('tlOrder')
  });
  const load = reportEl('tlLoadOlder');
  load.hidden = !tlReport.cursor;
  load.disabled = tlReport.busy;
  reportEl('tlStatus').textContent = tlReport.error || (tlReport.busy && !tlReport.items.length
    ? 'Logs werden geladen …'
    : `${hits.length} Treffer · ${tlReport.items.length} geladen${tlReport.cursor ? ' · Weitere Logs verfügbar' : ''}`);
  const pages = Math.max(1, Math.ceil(hits.length / TL_PAGE_SIZE));
  tlReport.page = Math.max(1, Math.min(tlReport.page, pages));
  reportPager('tlPages', tlReport.page, pages, 'tlChangePage');
  const start = (tlReport.page - 1) * TL_PAGE_SIZE;
  if (!hits.length) {
    list.innerHTML = tlReport.busy || tlReport.error ? '' : `<p class="report-empty">${tlReport.cursor
      ? 'Keine Treffer in den geladenen Logs. Lade ältere Einträge oder passe die Filter an.'
      : 'Keine Logs für diese Filter gefunden.'}</p>`;
    return;
  }
  list.innerHTML = `<div class="timeline-log">
    <div class="timeline-log-head" aria-hidden="true"><span>Zeitpunkt</span><span>Nickname</span><span>Typ</span><span>Ereignis</span><span>XP</span><span>Kohle</span></div>
    <ol aria-label="Log-Einträge">${hits.slice(start, start + TL_PAGE_SIZE).map((row) => `
      <li><time>${reportTime(row.ts)}</time>
        <button type="button" class="timeline-user" data-user="${reportEsc(row.name)}" onclick="umOpenUserDetail(this.dataset.user)">${reportEsc(row.name || '–')}</button>
        <span class="timeline-type">${reportEsc(tlTypeLabel(row.type))}</span>
        <div class="timeline-event"><strong>${reportEsc(row.title || row.label || '–')}</strong>
          ${row.label && row.label !== row.title && row.title ? `<small>${reportEsc(row.label)}</small>` : ''}</div>
        <span class="timeline-xp">${row.xp ? `+${reportNumber.format(row.xp)} XP` : '–'}</span>
        <span class="timeline-kohle">${Number.isFinite(row.kohle) ? `+${reportNumber.format(row.kohle)} Kohle` : '–'}</span>
      </li>`).join('')}</ol></div>`;
}

function tlHolderGroups(rows, field) {
  const groups = new Map();
  for (const row of rows) {
    for (const id of row[field] || []) {
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(row.name);
    }
  }
  return [...groups.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0]), 'de'));
}

function tlHolderMarkup(groups, labelFor) {
  if (!groups.length) return '<p class="report-empty">Noch keine Einträge. Die Liste füllt sich, sobald Personen die App öffnen.</p>';
  return `<div class="award-roster">${groups.map(([id, names]) => `
    <details><summary>${reportEsc(labelFor(id))} <span>${names.length}</span></summary>
      <p>${names.map((name) => reportEsc(name)).join(', ')}</p></details>`).join('')}</div>`;
}

async function tlLoadRoster() {
  const badges = reportEl('tlBadgeHolders');
  const achievements = reportEl('tlAchievementHolders');
  if (!badges || !achievements || !window.firebaseListAwards || !NLSecurity.isSuper() || state.adminPreview) return;
  try {
    const rows = await window.firebaseListAwards();
    if (!NLSecurity.isSuper() || state.adminPreview) return;
    badges.innerHTML = tlHolderMarkup(tlHolderGroups(rows, 'badges'), (name) => name);
    achievements.innerHTML = tlHolderMarkup(tlHolderGroups(rows, 'achievements'), (id) =>
      (typeof getAchById === 'function' && getAchById(id)?.name) || id);
  } catch {
    badges.innerHTML = '<p class="report-empty">Inhaber konnten nicht geladen werden.</p>';
    achievements.innerHTML = '';
  }
}

async function tlDeleteOld() {
  if (!NLSecurity.isSuper() || state.adminPreview) return;
  const cutoff = reportDate(reportValue('tlDeleteUntil'), true);
  if (!cutoff) return;
  const button = reportEl('tlDeleteButton');
  button.disabled = true;
  try {
    const timeline = _db.ref('timeline');
    const snap = await timeline.orderByChild('ts').startAt(1).endAt(cutoff - 1).once('value');
    const updates = {};
    snap.forEach((child) => {
      if (/^[A-Za-z0-9_-]{1,128}$/.test(child.key)) updates[child.key] = null;
    });
    const count = Object.keys(updates).length;
    if (!count) return showToast('Keine Einträge bis zu diesem Datum gefunden.');
    if (!NLSecurity.isSuper() || state.adminPreview || !confirm(`${count} Einträge bis zu diesem Datum wirklich löschen?`)) return;
    await timeline.update(updates);
    showToast(`${count} Einträge gelöscht.`);
    renderTimeline();
  } catch (error) {
    showToast('Logs konnten nicht gelöscht werden.');
  } finally {
    button.disabled = false;
  }
}

const SURVEY_PAGE_SIZE = 12;
const surveyReport = { rows: [], mode: 'overview', page: 1, request: 0, busy: false, error: '' };
const surveyTextQuestion = (q) => ['sub_textarea', 'conditional_text', 'textarea'].includes(q.type);
function surveyAnswer(row, id) {
  const value = row.answers?.[id];
  return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
}

function surveyOptions(question) {
  if (question.type === 'stars') return Array.from({ length: question.max }, (_, i) => ({
    value: String(i + 1), label: `${i + 1} ★ · ${question.starLabels[i]}`
  }));
  if (question.type === 'emoji_scale') return question.options.map((o) => ({ value: o.val, label: `${o.emoji} ${o.label}` }));
  if (question.type === 'radio') return question.options.map((label) => ({ value: label, label }));
  return [];
}

function surveyAnswerOption(question, value) {
  // Both versions of the "other" option can appear in older responses.
  return question.id === 'q4' && value === '❓ Etwas anderes (bitte ausführen)' ? '❓ Etwas anderes' : value;
}

function surveyDistribution(rows, question) {
  const options = surveyOptions(question);
  const counts = new Map(options.map(({ value }) => [value, 0]));
  for (const row of rows) {
    const answer = surveyAnswerOption(question, surveyAnswer(row, question.id));
    if (counts.has(answer)) counts.set(answer, counts.get(answer) + 1);
  }
  const count = [...counts.values()].reduce((sum, n) => sum + n, 0);
  const average = count && question.type !== 'radio'
    ? options.reduce((sum, { value }) => sum + Number(value) * counts.get(value), 0) / count : null;
  return { count, average, options: options.map((o) => ({ ...o, count: counts.get(o.value) })) };
}

async function renderUmfrageResults() {
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
  const request = ++surveyReport.request;
  surveyReport.busy = true;
  surveyReport.error = '';
  surveyRender();
  try {
    const rows = await window.firebaseGetUmfrage();
    if (request === surveyReport.request && NLSecurity.isAdmin() && !state.adminPreview) surveyReport.rows = rows;
  } catch (error) {
    if (request === surveyReport.request) surveyReport.error = 'Antworten konnten nicht geladen werden. Bitte versuche es erneut.';
  } finally {
    if (request === surveyReport.request) {
      surveyReport.busy = false;
      surveyRender();
    }
  }
}

function surveySelectMode(mode) {
  surveyReport.mode = mode;
  reportEl('surveySearchField').hidden = mode === 'overview';
  document.querySelectorAll('[data-survey-mode]').forEach((button) => {
    const selected = button.dataset.surveyMode === mode;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  surveyChangeFilter();
}

function surveyChangeFilter() {
  surveyReport.page = 1;
  surveyRender();
}

function surveyResetFilters() {
  reportEl('surveyFilters').reset();
  surveyChangeFilter();
}

function surveyChangePage(step) {
  surveyReport.page += step;
  surveyRender();
  reportJump('umfrageBody');
}

function surveyRender() {
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
  const { from, until } = reportDateRange('umfrageFrom', 'umfrageTo');
  const invalid = from >= until;
  const rows = invalid ? [] : surveyReport.rows.filter((row) =>
    (from === undefined || row.ts >= from) && (until === undefined || row.ts < until));
  const questions = UMFRAGE_FRAGEN;
  const textQuestions = questions.filter(surveyTextQuestion);
  const ratings = surveyDistribution(rows, questions[0]);
  const comments = textQuestions.flatMap((q) => rows.map((row) => ({ q, row, text: surveyAnswer(row, q.id) })).filter((item) => item.text));
  const status = reportEl('surveyStatus');
  status.textContent = invalid ? 'Das Von-Datum liegt nach dem Bis-Datum.' : surveyReport.error || (surveyReport.busy ? 'Antworten werden geladen …' : '');
  const overview = reportEl('surveyOverview');
  const hasData = !!rows.length && !invalid;
  overview.hidden = !hasData;
  if (hasData) overview.innerHTML = `
    <div><small>Antworten im Zeitraum</small><strong>${rows.length}</strong></div>
    <div><small>Ø Gesamtbewertung</small><strong>${ratings.average === null ? '–' : `${reportNumber.format(ratings.average)} / ${questions[0].max}`}</strong></div>
    <div><small>Freitext-Antworten</small><strong>${comments.length}</strong></div>`;

  const body = reportEl('umfrageBody');
  let html = '';
  let pages = 1;
  if (!hasData) {
    if (!status.textContent) html = '<p class="report-empty">Keine Antworten im gewählten Zeitraum.</p>';
  } else if (surveyReport.mode === 'overview') {
    html = `<div class="survey-grid">${questions.filter((q) => !surveyTextQuestion(q)).map((q, index) => {
      const { count, average, options } = surveyDistribution(rows, q);
      return `<section class="survey-question"><small>Frage ${index + 1} · ${count} ${count === 1 ? 'Antwort' : 'Antworten'}</small>
        <h3>${reportEsc(q.label)}</h3>${average === null ? '' : `<p class="survey-average">Ø ${reportNumber.format(average)} / ${options.length}</p>`}
        ${count ? `<ul>${options.map((option) => {
          const pct = Math.round(option.count / count * 100);
          return `<li><div><span>${reportEsc(option.label)}</span><strong>${option.count} · ${pct} %</strong></div>
            <div class="survey-bar" aria-hidden="true"><i style="width:${pct}%"></i></div></li>`;
        }).join('')}</ul>` : '<p class="report-message">Noch keine Antworten.</p>'}
      </section>`;
    }).join('')}</div>`;
  } else {
    const search = reportSearch(reportValue('surveySearch'));
    const matches = (row, texts) => !search || [row.name, ...texts].some((item) => reportSearch(item).includes(search));
    const entries = surveyReport.mode === 'text'
      ? comments.filter(({ row, text }) => matches(row, [text]))
      : rows.filter((row) => matches(row, questions.map((q) => surveyAnswer(row, q.id))));
    pages = Math.max(1, Math.ceil(entries.length / SURVEY_PAGE_SIZE));
    surveyReport.page = Math.max(1, Math.min(surveyReport.page, pages));
    const start = (surveyReport.page - 1) * SURVEY_PAGE_SIZE;
    const page = entries.slice(start, start + SURVEY_PAGE_SIZE);
    if (!page.length) html = '<p class="report-empty">Keine passenden Antworten gefunden.</p>';
    else if (surveyReport.mode === 'text') {
      html = `<p class="report-message">${entries.length} Texte</p>` + textQuestions.map((q) => {
        const group = page.filter((entry) => entry.q.id === q.id);
        return group.length ? `<section class="survey-question survey-text-group"><h3>${reportEsc(surveyTextHeading(q))}</h3>
          ${group.map(({ row, text }) => `<blockquote><p>${reportEsc(text)}</p><footer>${reportEsc(row.name || '–')} · ${reportTime(row.ts)}</footer></blockquote>`).join('')}</section>` : '';
      }).join('');
    } else {
      html = `<p class="report-message">${entries.length} Antworten</p>` + page.map(surveyIndividual).join('');
    }
  }
  body.innerHTML = html;
  reportPager('surveyPages', surveyReport.page, pages, 'surveyChangePage');
}

function surveyTextHeading(q) {
  if (q.id === 'q1t') return 'Begründungen zur Gesamtbewertung';
  if (q.id === 'q4t') return 'Andere Lieblingsfunktionen';
  return q.label;
}

function surveyIndividual(row) {
  return `<details class="survey-response"><summary><strong>${reportEsc(row.name || '–')}</strong> <time>${reportTime(row.ts)}</time></summary>
    <dl>${UMFRAGE_FRAGEN.map((q) => {
      const value = surveyAnswer(row, q.id);
      if (!value) return '';
      const label = surveyOptions(q).find((o) => o.value === surveyAnswerOption(q, value))?.label || value;
      return `<div><dt>${reportEsc(surveyTextHeading(q))}</dt><dd>${reportEsc(label)}</dd></div>`;
    }).join('')}</dl>
    ${row.name ? `<button type="button" class="btn btn-danger btn-sm" data-user="${reportEsc(row.name)}" onclick="surveyDeleteResponse(this)">Antwort löschen</button>` : ''}
  </details>`;
}

async function surveyDeleteResponse(button) {
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
  const name = button.dataset.user;
  if (!name || !confirm(`Antwort von „${name}“ wirklich löschen?`)) return;
  button.disabled = true;
  try {
    await window.firebaseDeleteUmfrage(name);
    ++surveyReport.request;
    surveyReport.busy = false;
    surveyReport.rows = surveyReport.rows.filter((row) => row.name !== name);
    surveyRender();
    showToast('Antwort gelöscht.');
  } catch (error) {
    button.disabled = false;
    showToast('Antwort konnte nicht gelöscht werden.');
  }
}
