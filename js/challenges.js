/**
 * Challenge-Pool. Aufgaben und Quiz liegen in Firebase, die Zuteilung am Spielstand.
 * Google Sheets wird nicht mehr gelesen.
 */
let challengePool = [];
let challengePoolReady = false;
let challengePoolLoading = null;
let challengeDailyCompletionPending = false;

const CHALLENGE_SLOTS = [
  { slot: 'daily', category: 'personal-daily', card: 'dailyChallengeCard', title: 'dailyTitle', desc: 'dailyDesc', hint: 'dailyHint', quiz: 'dailyQuiz', xp: 'dailyXpLabel', doneArea: 'dailyDoneArea', doneMap: 'dailyDone', period: 'day' },
  { slot: 'weekly', category: 'personal-weekly', card: 'weeklyChallengeCard', title: 'weeklyTitle', desc: 'weeklyDesc', hint: 'weeklyHint', quiz: 'weeklyQuiz', xp: 'weeklyXpLabel', doneArea: 'weeklyDoneArea', doneMap: 'weeklyDone', period: 'week' },
  { slot: 'modulDaily', category: 'modul-daily', card: 'modulDailyChallengeCard', title: 'modulDailyTitle', desc: 'modulDailyDesc', hint: 'modulDailyHint', quiz: 'modulDailyQuiz', xp: 'modulDailyXpLabel', doneArea: 'modulDailyDoneArea', doneMap: 'modulDailyDone', period: 'day' },
  { slot: 'modulWeekly', category: 'modul-weekly', card: 'modulWeeklyChallengeCard', title: 'modulWeeklyTitle', desc: 'modulWeeklyDesc', hint: 'modulWeeklyHint', quiz: 'modulWeeklyQuiz', xp: 'modulWeeklyXpLabel', doneArea: 'modulWeeklyDoneArea', doneMap: 'modulWeeklyDone', period: 'week' }
];

function challengeSeed() {
  const task = (id, category, title, desc, xp, extra) =>
    Object.assign(
      {
        id,
        title,
        desc,
        hint: '',
        kind: 'task',
        category,
        module: '',
        mobile: false,
        active: true,
        weekdays: 'all',
        xp,
        code: '',
        quizType: 'single',
        quizOptions: [],
        quizCorrect: []
      },
      extra || {}
    );
  return [
    task('pd-1', 'personal-daily', 'Hi!', 'Verbringe die Pause mit jemandem, mit dem du sie noch nie verbracht hast.', 50),
    task('pd-2', 'personal-daily', 'Ordnung muss sein', 'Räume heute vor dem Feierabend deinen Schreibtisch komplett auf.', 30),
    task('pd-3', 'personal-daily', 'GuMo', 'Sage allen Leuten, die du bis 8:00 Uhr noch nicht gesehen hast, guten Morgen.', 40),
    task('pd-4', 'personal-daily', 'Spül-Ma', 'Räume vor Feierabend alles Geschirr von der Ablage in die Spülmaschine.', 20),
    task('pd-5', 'personal-daily', 'Kaffee-Runde', 'Koche heute eine Kanne Kaffee für dein Team.', 10, { active: false }),
    task('pd-mobil-plan', 'personal-daily', 'Drei Prioritäten', 'Schreibe drei Prioritäten für deinen Arbeitstag auf. Prüfe am Ende des Tages, was du davon geschafft hast.', 30, { mobile: true }),
    task('pd-mobil-lernnotiz', 'personal-daily', 'Lernnotiz', 'Halte in drei Sätzen fest, was du heute gelernt hast und wie du es beim nächsten Mal nutzen kannst.', 30, { mobile: true }),
    task('pw-1', 'personal-weekly', 'Socialize', 'Schieße mind. 10 Tore beim Kickern in der Pause.', 50, {
      badge: { emoji: '⚽', name: 'Socialize', desc: 'Zehn Tore beim Kickern.' }
    }),
    task('pw-2', 'personal-weekly', 'ZDF', 'Übernimm in dieser Woche die Statistikbeauftragten-Rolle.', 30),
    task('pw-3', 'personal-weekly', 'Routine', 'Sage jeden Nachmittag allen noch anwesenden Personen auf Wiedersehen.', 40),
    task('pw-4', 'personal-weekly', 'Post-Profi', 'Übernimm diese Woche jeden Tag die Verteilung Post.', 30),
    task('pw-5', 'personal-weekly', 'Telefon-Ass', 'Beantworte diese Woche mindestens 20 externe Anrufe.', 20, { mobile: true }),
    task('md-1', 'modul-daily', 'Ready2Go', 'Bereitet den heutigen Jour Fixe vor.', 50, { module: 'Personal & Organisation', code: 'JourFlix' }),
    task('md-2', 'modul-daily', 'Daily', 'Führt euer Daily durch und berichtet eurem PA kurz davon.', 30, { module: 'Finanzen', code: 'Dayli' }),
    task('md-3', 'modul-daily', 'Plätzchen', 'Organisiert den Sitzplan für die nächste Woche im OneNote.', 40, { module: 'Recht & Ordnung', code: 'Ordnung' }),
    task('md-4', 'modul-daily', 'Feedback', 'Sprecht Markus an, ob er mit der aktuellen Bearbeitung zufrieden ist.', 20, { module: 'Leistungsverwaltung', code: 'FeedBACK' }),
    task('md-5', 'modul-daily', 'Digital-Workout', 'Geht durch die Module und fragt, ob es aktuell technische Probleme gibt.', 10, { module: 'Digital', code: 'Service', mobile: true }),
    task('mw-1', 'modul-weekly', 'Bürger-Held', 'Beratet diese Woche mind. 5 Personen in der Bewerberhotline.', 60, { module: 'Personal & Organisation', code: 'Bürger' }),
    task('mw-2', 'modul-weekly', 'Wuff', 'Sprecht mind. 30 Personen an, ob ihr Hund angemeldet ist.', 45, { module: 'Finanzen', code: 'Steuer1' }),
    task('mw-3', 'modul-weekly', 'Willkommen', 'Meldet mind. 50 Unionsbürger*innen in ADVIS an.', 35, { module: 'Recht & Ordnung', code: 'ADV1S' }),
    task('mw-4', 'modul-weekly', 'Erstanträge', 'Bearbeitet in dieser Woche 20 Erstanträge auf Schwerbehinderung für das Versorgungsamt.', 40, { module: 'Leistungsverwaltung', code: 'An-Trag' }),
    task('mw-5', 'modul-weekly', 'Checkste?', 'Führt diese Woche mind. fünf Technik-Checkups durch.', 55, { module: 'Digital', code: 'Checke' }),
    // Übernommen aus der alten Seite (js/app.js) und data/challenges.csv, damit der Pool die echte Liste kennt.
    task('pd-hallo', 'personal-daily', 'Hallo Tschüüüüüüüss!', 'Sage deinen Ausbilder*innen guten Morgen und verabschiede dich am Feierabend persönlich bei ihnen.', 30, { active: false }),
    task('pd-stifte', 'personal-daily', 'Stiftehalter', 'Räume deinen Stiftehalter auf und sortiere Stifte aus, die nicht mehr schreiben.', 20, { active: false }),
    task('pd-fenster', 'personal-daily', 'Fensterplatz', 'Öffne für 10 Minuten das Fenster, egal wie kalt es draußen ist.', 20),
    task('pw-putzi', 'personal-weekly', 'Putzi Putzi', 'Wische mit einem feuchten Tuch über deinen Schreibtisch, Maus und Tastatur.', 250, {
      badge: { emoji: '🧹', name: 'Putzi Putzi', desc: 'Schreibtisch, Maus und Tastatur gereinigt.' }
    }),
    task('pw-chaos', 'personal-weekly', 'Chaos-Killer', 'Räume deinen aktuellen Arbeitsplatz auf. Entferne Müll und sortiere deine Unterlagen.', 250, {
      badge: { emoji: '🗑️', name: 'Chaos-Killer', desc: 'Arbeitsplatz aufgeräumt und sortiert.' }
    }),
    task('pw-herz', 'personal-weekly', 'Herzensmensch', 'Schreibe einer Person, die du magst, aber zu der du lange keinen Kontakt hattest, eine nette Nachricht.', 250, {
      badge: { emoji: '💌', name: 'Herzensmensch', desc: 'Einer vermissten Person eine Nachricht geschrieben.' }
    }),
    task('pw-buddy', 'personal-weekly', 'Pausenbuddy', 'Verbringe die Mittagspause mit der Nachwuchskraft, mit der du bisher am wenigsten Kontakt hattest.', 250, {
      badge: { emoji: '🤝', name: 'Pausenbuddy', desc: 'Mittagspause mit neuer Bekanntschaft verbracht.' }
    }),
    task('pw-kicker', 'personal-weekly', 'Toooooor!!', 'Spiele in der Pause eine Kickerrunde gegen eine Nachwuchskraft deiner Wahl.', 250, {
      badge: { emoji: '⚽', name: 'Toooooor!!', desc: 'Eine Kickerrunde in der Pause gespielt.' }
    }),
    task('POD-001', 'modul-daily', 'Fachbegriff des Tages', 'Schlage heute einen Fachbegriff aus dem Bereich P&O nach und erkläre ihn deiner Sitznachbar*in.', 75, { module: 'Personal & Organisation', code: 'POD-001' }),
    task('POD-002', 'modul-daily', 'Formular-Check', 'Prüfe ein Formular aus deinem aktuellen Arbeitsbereich auf Vollständigkeit.', 75, { module: 'Personal & Organisation', code: 'POD-002' }),
    task('POW-001', 'modul-weekly', 'Organigramm zeichnen', 'Zeichne das Organigramm deiner Abteilung aus dem Gedächtnis und vergleiche es mit dem Original.', 250, { module: 'Personal & Organisation', code: 'POW-001' }),
    task('FD-001', 'modul-daily', 'Kontenrahmen', 'Benenne heute 5 Konten aus dem Kontenrahmen und erkläre ihre Funktion.', 75, { module: 'Finanzen', code: 'FD-001' }),
    task('FD-002', 'modul-daily', 'Buchungssatz', 'Erstelle einen vollständigen Buchungssatz zu einem echten Vorgang aus deinem Arbeitsalltag.', 75, { module: 'Finanzen', code: 'FD-002' }),
    task('FW-001', 'modul-weekly', 'Haushaltsplan', 'Erkläre jemandem den Unterschied zwischen Verwaltungs- und Vermögenshaushalt.', 250, { module: 'Finanzen', code: 'FW-001' }),
    task('ROD-001', 'modul-daily', 'Paragrafen-Jagd', 'Finde heute den passenden Paragrafen zu einer Frage, die dir in der Praxis begegnet ist.', 75, { module: 'Recht & Ordnung', code: 'ROD-001' }),
    task('ROD-002', 'modul-daily', 'Bescheid lesen', 'Lies einen Verwaltungsbescheid und benenne die drei Pflichtbestandteile.', 75, { module: 'Recht & Ordnung', code: 'ROD-002' }),
    task('ROW-001', 'modul-weekly', 'Widerspruch', 'Erkläre den Ablauf eines Widerspruchsverfahrens in eigenen Worten.', 250, { module: 'Recht & Ordnung', code: 'ROW-001' }),
    task('LVD-001', 'modul-daily', 'Antrag prüfen', 'Prüfe heute einen Antrag auf Vollständigkeit und Anspruchsvoraussetzungen.', 75, { module: 'Leistungsverwaltung', code: 'LVD-001' }),
    task('LVD-002', 'modul-daily', 'Bescheidkunde', 'Benenne alle Pflichtbestandteile eines Leistungsbescheids.', 75, { module: 'Leistungsverwaltung', code: 'LVD-002' }),
    task('LVW-001', 'modul-weekly', 'Fallakte', 'Bearbeite einen vollständigen Leistungsfall von Antrag bis Bescheid.', 250, { module: 'Leistungsverwaltung', code: 'LVW-001' }),
    task('DD-001', 'modul-daily', 'Prompt des Tages', 'Schreibe heute einen nützlichen Prompt für eine KI zu einer Aufgabe aus deinem Alltag.', 75, { module: 'Digital', code: 'DD-001', mobile: true }),
    task('DD-002', 'modul-daily', 'Tastenkürzel', 'Lerne heute 3 neue Tastenkürzel in einer Anwendung, die du täglich nutzt.', 75, { module: 'Digital', code: 'DD-002', mobile: true }),
    task('DW-001', 'modul-weekly', 'Prozess digitalisieren', 'Beschreibe einen manuellen Arbeitsschritt aus deinem Alltag und skizziere, wie er digital abgebildet werden könnte.', 250, { module: 'Digital', code: 'DW-001', mobile: true }),
    task('pq-1', 'personal-daily', 'Wochentag', 'Welcher Tag liegt in einer Arbeitswoche zuerst?', 20, {
      kind: 'quiz',
      mobile: true,
      active: false,
      quizType: 'single',
      quizOptions: ['Freitag', 'Montag', 'Mittwoch'],
      quizCorrect: [1],
      hint: 'Der Anfang der Woche.'
    })
  ];
}

function clipChallenge(value, max) {
  const text = String(value || '').replace(/[<>]/g, '').trim();
  return text.slice(0, max);
}

function normalizeChallenge(raw) {
  const kind = raw && raw.kind === 'quiz' ? 'quiz' : 'task';
  const categories = ['personal-daily', 'personal-weekly', 'modul-daily', 'modul-weekly'];
  const category = categories.includes(raw && raw.category) ? raw.category : 'personal-daily';
  const days = raw && raw.weekdays;
  const weekdays =
    days === 'all' || !Array.isArray(days)
      ? 'all'
      : days.map((day) => Number(day)).filter((day) => day >= 0 && day <= 6);
  const options = Array.isArray(raw && raw.quizOptions)
    ? raw.quizOptions.map((line) => clipChallenge(line, 160)).filter(Boolean).slice(0, 8)
    : [];
  const correct = Array.isArray(raw && raw.quizCorrect)
    ? raw.quizCorrect.map((index) => Number(index)).filter((index) => index >= 0 && index < options.length)
    : [];
  return {
    id: clipChallenge(raw && raw.id, 40) || 'c' + Date.now().toString(36),
    title: clipChallenge(raw && raw.title, 160) || 'Challenge',
    desc: clipChallenge(raw && raw.desc, 800) || '–',
    hint: clipChallenge(raw && raw.hint, 400),
    kind,
    category,
    module: clipChallenge(raw && raw.module, 80),
    mobile: !!(raw && raw.mobile),
    active: raw ? raw.active !== false : true,
    weekdays: Array.isArray(weekdays) ? weekdays : 'all',
    xp: Math.max(0, Math.min(5000, Math.trunc(Number(raw && raw.xp) || 0))),
    code: clipChallenge(raw && raw.code, 80),
    quizType: raw && raw.quizType === 'multiple' ? 'multiple' : raw && raw.quizType === 'order' ? 'order' : 'single',
    quizOptions: options,
    quizCorrect: correct,
    badge: raw && raw.badge && raw.badge.name ? raw.badge : null
  };
}

function challengeById(id) {
  return challengePool.find((entry) => entry.id === id) || null;
}

function eligibleChallenges(category, place, day = getTodayStr()) {
  const weekday = new Date(day + 'T00:00:00Z').getUTCDay();
  return challengePool.filter((entry) => {
    if (!entry.active || entry.category !== category) return false;
    // Wer mobil ist, bekommt nur, was ausdrücklich als „auch mobil möglich“ markiert ist.
    if (place === 'mobil' && !entry.mobile) return false;
    if (entry.weekdays !== 'all' && !entry.weekdays.includes(weekday)) return false;
    if (category.indexOf('modul') === 0 && entry.module && entry.module !== (state.module || '')) return false;
    return true;
  });
}

function pickChallenge(list) {
  if (!list.length) return null;
  return list[Math.floor(Math.random() * list.length)];
}

function shuffleIndexes(count) {
  const order = Array.from({ length: count }, (_, index) => index);
  for (let i = order.length - 1; i > 0; i--) {
    const swap = Math.floor(Math.random() * (i + 1));
    const hold = order[i];
    order[i] = order[swap];
    order[swap] = hold;
  }
  return order;
}

function challengeSlotOrder(entry) {
  return entry?.kind === 'quiz' && entry.quizType === 'order' ? shuffleIndexes(entry.quizOptions.length) : [];
}

function challengeDailyContexts(assign, day) {
  const contexts = assign.dailyContexts?.day === day ? assign.dailyContexts : { day };
  for (const meta of CHALLENGE_SLOTS) {
    if (meta.period !== 'day' || contexts[meta.slot]) continue;
    const slot = meta.slot;
    contexts[slot] = {};
    if (assign[slot + 'Stamp'] === day && assign[slot + 'Id']) {
      const id = assign[slot + 'Id'];
      const entry = challengeById(id);
      // Older saves can have an on-site-only assignment under today's mobile choice.
      const originalPlace = entry && !entry.mobile ? 'zak' : assign.place;
      contexts[slot][originalPlace] = { id, order: assign[slot + 'Order'] || [] };
    }
  }
  return (assign.dailyContexts = contexts);
}

function ensureDailyChallenge(assign, meta, day, contexts) {
  const slot = meta.slot;
  const stampKey = slot + 'Stamp';
  const idKey = slot + 'Id';
  const orderKey = slot + 'Order';
  if (state[meta.doneMap]?.[day] && assign[stampKey] === day) return;

  const candidates = eligibleChallenges(meta.category, assign.place, day);
  const eligible = (choice) => choice?.id && candidates.some((entry) => entry.id === choice.id);
  const byPlace = contexts[slot];
  const savedMobile = challengeById(byPlace.mobil?.id);
  if (!byPlace.zak && savedMobile && !savedMobile.mobile) byPlace.zak = byPlace.mobil;
  const opposite = assign.place === 'mobil' ? 'zak' : 'mobil';
  let choice = byPlace[assign.place];
  if (!eligible(choice)) {
    if (eligible(byPlace[opposite])) {
      choice = { ...byPlace[opposite] };
    } else {
      const sorted = candidates.sort((a, b) => (a.id < b.id ? -1 : Number(a.id > b.id)));
      const seed = stringSeed(`${state.name || ''}:${day}:${slot}:${assign.place}`);
      const entry = sorted.length ? sorted[seed % sorted.length] : null;
      choice = { id: entry?.id || '', order: challengeSlotOrder(entry) };
    }
    byPlace[assign.place] = choice;
  }
  assign[idKey] = choice.id;
  assign[orderKey] = choice.order || [];
  assign[stampKey] = day;
}

function ensureChallengeAssign() {
  if (!state.challengeAssign) state.challengeAssign = {};
  const assign = state.challengeAssign;
  const today = getTodayStr();
  const week = getWeekKey();
  if (assign.day !== today || !['zak', 'mobil'].includes(assign.place)) return false;
  const contexts = challengeDailyContexts(assign, today);
  CHALLENGE_SLOTS.forEach((meta) => {
    if (meta.period === 'day') {
      ensureDailyChallenge(assign, meta, today, contexts);
      return;
    }
    const stampKey = meta.slot + 'Stamp';
    if (assign[stampKey] === week && challengeById(assign[meta.slot + 'Id'])) return;
    const chosen = pickChallenge(eligibleChallenges(meta.category, assign.place));
    assign[meta.slot + 'Id'] = chosen ? chosen.id : '';
    assign[stampKey] = week;
    assign[meta.slot + 'Order'] = challengeSlotOrder(chosen);
  });
  return true;
}

/* Kennungen des allerersten Startbestands. Steht im Browser genau diese Liste ohne eigene
   Einträge, wird sie durch die gewachsene Liste ersetzt. Eigene Einträge bleiben immer erhalten. */
const CHALLENGE_FIRST_SEED_IDS = [
  'pd-1', 'pd-2', 'pd-3', 'pd-4', 'pd-5',
  'pw-1', 'pw-2', 'pw-3', 'pw-4', 'pw-5',
  'md-1', 'md-2', 'md-3', 'md-4', 'md-5',
  'mw-1', 'mw-2', 'mw-3', 'mw-4', 'mw-5',
  'pq-1'
];

async function loadChallengePool() {
  let remote = null;
  let confirmedEmpty = false;
  try {
    if (typeof firebase !== 'undefined' && firebase.database) {
      const read = firebase.database().ref('challengePool').once('value');
      const snap = await (typeof nlNetworkDeadline === 'function' ? nlNetworkDeadline(read) : read);
      remote = snap.val();
      confirmedEmpty = remote == null;
    }
  } catch (error) {
    console.warn('Challenge-Pool:', error);
  }
  if (remote && typeof remote === 'object') {
    challengePool = Object.entries(remote)
      .filter(([, entry]) => entry && typeof entry === 'object')
      .map(([id, entry]) => normalizeChallenge({ ...entry, id }));
  } else {
    let parsed = null;
    try {
      const stored = JSON.parse(localStorage.getItem('nlChallengePool'));
      if (Array.isArray(stored)) parsed = stored.map(normalizeChallenge);
    } catch (error) {
      console.warn('Lokaler Challenge-Pool:', error);
    }
    if (parsed && parsed.length && parsed.every((entry) => CHALLENGE_FIRST_SEED_IDS.includes(entry.id))) parsed = null;
    challengePool = parsed || challengeSeed().map(normalizeChallenge);
    if (confirmedEmpty && window.NLSecurity && NLSecurity.isAdmin()) {
      saveChallengePool();
    }
  }
  challengePoolReady = true;
  localStorage.setItem('nlChallengePool', JSON.stringify(challengePool));
  renderChallenges();
}

async function saveChallengePool() {
  const packed = {};
  challengePool.forEach((entry) => {
    packed[entry.id] = entry;
  });
  localStorage.setItem('nlChallengePool', JSON.stringify(challengePool));
  if (typeof firebase === 'undefined' || !firebase.database) return;
  if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) throw new Error('FIREBASE_AUTH');
  await firebase.database().ref('challengePool').set(packed);
}

function renderChallengePlace() {
  const assign = state.challengeAssign;
  const selected = assign?.day === getTodayStr() ? assign.place : '';
  const picker = document.getElementById('challengePlace');
  if (picker) picker.hidden = false;
  for (const place of ['zak', 'mobil']) {
    const button = document.getElementById('challengePlace-' + place);
    if (!button) continue;
    button.setAttribute('aria-pressed', String(selected === place));
    button.disabled = challengeDailyCompletionPending;
  }
  return !!selected;
}

function renderChallenges({ persistAssignment = true } = {}) {
  const gear = document.getElementById('challengeGear');
  if (gear) gear.hidden = !(window.NLSecurity && NLSecurity.isAdmin() && !state.adminPreview);
  const placeChosen = renderChallengePlace();
  const before = persistAssignment && placeChosen ? JSON.stringify(state.challengeAssign) : '';
  const ready = challengePoolReady && placeChosen && ensureChallengeAssign();
  const loading = document.getElementById('challengeLoading');
  if (loading) loading.hidden = !placeChosen || challengePoolReady;
  document.querySelectorAll('#tab-challenges .challenge-section-title, #tab-challenges .challenge-deck, #tab-challenges .modul-challenge-counter').forEach((el) => {
    el.hidden = !ready;
  });
  if (!ready) {
    updateChallengeModuleReward('daily', null);
    updateChallengeModuleReward('weekly', null);
    return;
  }
  if (typeof nlReportChallenges === 'function') nlReportChallenges();
  const date = getTodayStr().split('-').reverse().join('.');
  const week = getWeekKey().replace(/^(\d{4})-W(\d+)$/, 'KW $2 · $1');
  ['dailyDateLabel', 'modulDailyDateLabel'].forEach((id) => _setEl(id, date));
  ['weekLabel', 'modulWeekLabel'].forEach((id) => _setEl(id, week));
  CHALLENGE_SLOTS.forEach(renderChallengeSlot);
  if (before && before !== JSON.stringify(state.challengeAssign)) saveState();
  if (typeof _updateModulCounter === 'function') _updateModulCounter();
}

function updateChallengeModuleReward(type, entry) {
  if (!state._pendingChallenges && !entry) return;
  const pending = state._pendingChallenges ||= {};
  pending[type + 'ModulCode'] = entry?.code || '';
  pending[type + 'ModulXP'] = entry?.xp || 0;
  pending[type + 'ModulTitle'] = entry?.title || '';
}

function renderChallengeSlot(meta) {
  const assign = state.challengeAssign || {};
  const entry = challengeById(assign[meta.slot + 'Id']);
  const period = meta.period === 'day' ? getTodayStr() : getWeekKey();
  const done = !!(state[meta.doneMap] && state[meta.doneMap][period]);
  const card = document.getElementById(meta.card);
  if (card) card.classList.toggle('done', done);
  // Leer, weil mobil: Dann gäbe es im ZAK etwas, nur ist nichts davon als „auch mobil möglich“ markiert.
  const mobileGap = !entry && assign.place === 'mobil' && eligibleChallenges(meta.category, 'zak').length > 0;
  _setEl(meta.title, entry ? entry.title : mobileGap ? 'Heute nichts für unterwegs.' : 'Heute gibt es keine passende Challenge.');
  _setEl(
    meta.desc,
    entry
      ? entry.desc
      : mobileGap
        ? 'In dieser Kategorie gibt es gerade nur Aufgaben, die vor Ort im ZAK zu erledigen sind.'
        : 'Für heute ist keine aktive Challenge in dieser Kategorie übrig.'
  );
  // Die Wochenaufgabe bleibt die ganze Woche dieselbe. An einem mobilen Tag steht dabei, wenn sie nur vor Ort geht.
  const descEl = document.getElementById(meta.desc);
  if (descEl) {
    let placeNote = descEl.parentElement.querySelector('.challenge-place-note');
    if (!placeNote) {
      placeNote = document.createElement('div');
      placeNote.className = 'challenge-place-note';
      descEl.after(placeNote);
    }
    const onSiteOnly = !!(entry && meta.period === 'week' && !entry.mobile && assign.place === 'mobil' && !done);
    placeNote.hidden = !onSiteOnly;
    placeNote.textContent = onSiteOnly ? 'Geht nur vor Ort im ZAK. Die Aufgabe bleibt bis zum Ende der Woche stehen.' : '';
  }
  const xp = document.getElementById(meta.xp);
  if (xp) xp.textContent = entry ? String(entry.xp) : '';
  const stats = card?.querySelector('.challenge-card-stats');
  if (stats) stats.hidden = !entry;
  const reward = stats?.querySelector('.challenge-card-reward');
  if (reward) {
    const coal = entry ? kohleFromXp(entry.xp) : 0;
    const extras = [];
    if (coal > 0) extras.push('+' + coal + ' Kohle');
    if (entry?.badge && meta.slot === 'weekly') extras.push('Abzeichen');
    reward.textContent = extras.join(' · ');
    reward.hidden = !extras.length;
  }
  const hint = document.getElementById(meta.hint);
  if (hint) {
    hint.hidden = !(entry && entry.hint);
    if (entry && entry.hint) hint.setAttribute('data-tip', entry.hint);
  }
  const quiz = document.getElementById(meta.quiz);
  const doneArea = document.getElementById(meta.doneArea);
  const showTask = !!(entry && entry.kind === 'task' && !done);
  if (doneArea) doneArea.style.display = showTask ? 'block' : 'none';
  const doneMsg = document.getElementById(meta.doneArea.replace('DoneArea', 'DoneMsg'));
  if (doneMsg) doneMsg.style.display = done ? 'flex' : 'none';
  if (quiz) {
    const markup = entry && entry.kind === 'quiz' && !done ? quizMarkup(meta.slot, entry, assign[meta.slot + 'Order']) : '';
    // Ein unverändertes Quiz behält Fokus und bereits ausgewählte Antworten.
    if (quiz._challengeMarkup !== markup) {
      quiz.innerHTML = markup;
      quiz._challengeMarkup = markup;
    }
  }
  if (meta.slot === 'modulDaily') updateChallengeModuleReward('daily', entry);
  if (meta.slot === 'modulWeekly') updateChallengeModuleReward('weekly', entry);
}

function quizMarkup(slot, entry, order) {
  const esc = window.NLSecurity ? NLSecurity.esc : (value) => String(value);
  if (entry.quizType === 'order') {
    const sequence = order && order.length === entry.quizOptions.length ? order : entry.quizOptions.map((_, index) => index);
    return (
      sequence
        .map(
          (index, position) =>
            `<div class="challenge-order-row" data-idx="${index}"><span>${esc(entry.quizOptions[index])}</span>` +
            `<button type="button" class="btn btn-ghost btn-sm" onclick="moveQuizRow('${slot}',${position},-1)">↑</button>` +
            `<button type="button" class="btn btn-ghost btn-sm" onclick="moveQuizRow('${slot}',${position},1)">↓</button></div>`
        )
        .join('') + `<button type="button" class="btn btn-gold btn-sm" onclick="submitChallengeQuiz('${slot}')">Antwort prüfen</button>`
    );
  }
  const input = entry.quizType === 'multiple' ? 'checkbox' : 'radio';
  return (
    entry.quizOptions
      .map(
        (text, index) =>
          `<label><input type="${input}" name="quiz-${slot}" value="${index}"> ${esc(text)}</label>`
      )
      .join('') + `<button type="button" class="btn btn-gold btn-sm" onclick="submitChallengeQuiz('${slot}')">Antwort prüfen</button>`
  );
}

function chooseChallengePlace(place) {
  if (challengeDailyCompletionPending || !['mobil', 'zak'].includes(place)) return;
  if (!state.challengeAssign) state.challengeAssign = {};
  const assign = state.challengeAssign;
  const today = getTodayStr();
  if (assign.day === today && assign.place === place) return;
  if (assign.day === today && assign.place) challengeDailyContexts(assign, today);
  if (typeof refreshDailyHistory === 'function') refreshDailyHistory();
  closeChallengeConfirm();
  _pendingChallengeType = null;
  assign.place = place;
  assign.day = today;
  renderChallenges({ persistAssignment: false });
  saveState();
}

function moveQuizRow(slot, position, delta) {
  const meta = CHALLENGE_SLOTS.find((item) => item.slot === slot);
  if (!meta) return;
  const assign = state.challengeAssign || {};
  const order = (assign[slot + 'Order'] || []).slice();
  const next = position + delta;
  if (next < 0 || next >= order.length) return;
  const hold = order[position];
  order[position] = order[next];
  order[next] = hold;
  assign[slot + 'Order'] = order;
  const choices = assign.dailyContexts?.[slot];
  if (choices) {
    for (const choice of Object.values(choices)) {
      if (choice.id === assign[slot + 'Id']) choice.order = order;
    }
  }
  renderChallengeSlot(meta);
}

function submitChallengeQuiz(slot) {
  const meta = CHALLENGE_SLOTS.find((entry) => entry.slot === slot);
  const assign = state.challengeAssign || {};
  const entry = challengeById(assign[slot + 'Id']);
  if (!meta || !entry) return;
  const box = document.getElementById(meta.quiz);
  let answer = [];
  if (entry.quizType === 'order') {
    answer = [...box.querySelectorAll('[data-idx]')].map((row) => Number(row.getAttribute('data-idx')));
  } else {
    answer = [...box.querySelectorAll('input:checked')].map((input) => Number(input.value));
  }
  const wanted = entry.quizType === 'order' ? entry.quizOptions.map((_, index) => index) : entry.quizCorrect.slice().sort((a, b) => a - b);
  const given = entry.quizType === 'order' ? answer : answer.slice().sort((a, b) => a - b);
  if (given.join(',') !== wanted.join(',')) {
    showToast('Die Antwort stimmt noch nicht.');
    return;
  }
  showChallengeConfirm(slot);
}

let challengeAdminPage = 1;
const CHALLENGE_PAGE_SIZE = 6;
const CHALLENGE_CATEGORY_LABEL = {
  'personal-daily': 'Persönlich Daily',
  'personal-weekly': 'Persönlich Weekly',
  'modul-daily': 'Modul Daily',
  'modul-weekly': 'Modul Weekly'
};
const CHALLENGE_DAY_LABEL = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

function openChallengeAdmin() {
  if (!(window.NLSecurity && NLSecurity.isAdmin())) return;
  challengeAdminPage = 1;
  // The admin filter lives in the shared footer, including older generated view bundles.
  document.getElementById('chAdminMobile')?.querySelector('option[value="check"]')?.remove();
  showChallengeAdminList();
  openModal('challengeAdminModal');
}

function showChallengeAdminList() {
  const browser = document.getElementById('challengeAdminBrowser');
  const form = document.getElementById('challengeAdminForm');
  if (browser) browser.hidden = false;
  if (form) form.hidden = true;
  renderChallengeAdminList();
}

function showChallengeEditor() {
  const browser = document.getElementById('challengeAdminBrowser');
  const form = document.getElementById('challengeAdminForm');
  if (browser) browser.hidden = true;
  if (form) form.hidden = false;
}

function setChallengeAdminPage(page) {
  challengeAdminPage = Math.max(1, page);
  renderChallengeAdminList();
}

function challengeAdminFiltered() {
  const query = (document.getElementById('chAdminSearch')?.value || '').trim().toLowerCase();
  const category = document.getElementById('chAdminCategory')?.value || '';
  const kind = document.getElementById('chAdminKind')?.value || '';
  const active = document.getElementById('chAdminActive')?.value || '';
  const mobile = document.getElementById('chAdminMobile')?.value || '';
  const moduleName = document.getElementById('chAdminModule')?.value || '';
  const weekday = document.getElementById('chAdminWeekday')?.value || '';
  const live = document.getElementById('chAdminLive')?.value || '';
  return challengePool
    .filter((entry) => {
      if (category && entry.category !== category) return false;
      if (kind && entry.kind !== kind) return false;
      if (active === 'yes' && !entry.active) return false;
      if (active === 'no' && entry.active) return false;
      if (mobile === 'yes' && !entry.mobile) return false;
      if (mobile === 'no' && entry.mobile) return false;
      if (moduleName && entry.module !== moduleName) return false;
      if (weekday !== '' && entry.weekdays !== 'all' && !(entry.weekdays || []).includes(Number(weekday))) return false;
      if (live === 'yes' && !challengeLiveInfo(entry.id)) return false;
      if (!query) return true;
      const haystack = [entry.title, entry.desc, entry.hint, entry.code, entry.module, ...(entry.quizOptions || [])]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    })
    .sort((a, b) => a.title.localeCompare(b.title, 'de'));
}

/** Bei wie vielen Personen liegt die Challenge gerade? Die Zahlen lädt js/extras.js beim Öffnen. */
function challengeLiveInfo(id) {
  const counts = (window.challengeLiveCounts || {})[id];
  if (!counts) return '';
  const total = (counts.day || 0) + (counts.week || 0);
  if (!total) return '';
  return (counts.day ? 'Heute zugeteilt' : 'Diese Woche zugeteilt') + ' · ' + total + ' TN';
}

function challengeAdminPager(totalPages) {
  const buttons = [];
  buttons.push(`<button type="button" class="btn btn-ghost btn-sm" onclick="setChallengeAdminPage(${challengeAdminPage - 1})" ${challengeAdminPage <= 1 ? 'disabled' : ''}>Zurück</button>`);
  for (let page = 1; page <= totalPages; page += 1) {
    buttons.push(
      `<button type="button" class="btn btn-ghost btn-sm" onclick="setChallengeAdminPage(${page})" ${page === challengeAdminPage ? 'aria-current="page"' : ''}>${page}</button>`
    );
  }
  buttons.push(
    `<button type="button" class="btn btn-ghost btn-sm" onclick="setChallengeAdminPage(${challengeAdminPage + 1})" ${challengeAdminPage >= totalPages ? 'disabled' : ''}>Weiter</button>`
  );
  return buttons.join('');
}

function renderChallengeAdminList() {
  const list = document.getElementById('challengeAdminList');
  if (!list) return;
  const esc = window.NLSecurity ? NLSecurity.esc : (value) => String(value);
  const filtered = challengeAdminFiltered();
  const totalPages = Math.max(1, Math.ceil(filtered.length / CHALLENGE_PAGE_SIZE));
  if (challengeAdminPage > totalPages) challengeAdminPage = totalPages;
  const start = (challengeAdminPage - 1) * CHALLENGE_PAGE_SIZE;
  const pageItems = filtered.slice(start, start + CHALLENGE_PAGE_SIZE);
  const count = document.getElementById('chAdminCount');
  if (count) {
    count.textContent = filtered.length + ' von ' + challengePool.length + ' · Seite ' + challengeAdminPage + ' von ' + totalPages;
  }
  const pager = challengeAdminPager(totalPages);
  const top = document.getElementById('chAdminPageTop');
  const bottom = document.getElementById('chAdminPageBottom');
  if (top) top.innerHTML = pager;
  if (bottom) bottom.innerHTML = pager;
  list.innerHTML = pageItems.length
    ? pageItems
        .map((entry) => {
          const days = entry.weekdays === 'all' ? 'Alle Tage' : (entry.weekdays || []).map((day) => CHALLENGE_DAY_LABEL[day]).join(' ');
          return (
            `<article class="challenge-admin-row">` +
            `<div class="challenge-admin-main"><div class="challenge-admin-titleline"><strong>${esc(entry.title)}</strong>` +
            (challengeLiveInfo(entry.id) ? `<span class="challenge-admin-live">● ${esc(challengeLiveInfo(entry.id))}</span>` : '') +
            `<span class="challenge-admin-state${entry.active ? '' : ' off'}">${entry.active ? 'Aktiv' : 'Inaktiv'}</span></div>` +
            `<p>${esc(entry.desc)}</p>` +
            `<div class="challenge-admin-tags"><span>${esc(CHALLENGE_CATEGORY_LABEL[entry.category] || entry.category)}</span>` +
            `<span>${entry.kind === 'quiz' ? 'Quiz' : 'Aufgabe'}</span>` +
            `<span>${entry.xp} XP</span><span>${entry.mobile ? 'Auch mobil' : 'Nur vor Ort'}</span>` +
            `<span>${esc(days)}</span>` +
            (entry.module ? `<span>${esc(entry.module)}</span>` : '') +
            `</div></div><button type="button" class="btn btn-ghost btn-sm" onclick="editChallengeDraft('${esc(entry.id)}')">Bearbeiten</button></article>`
          );
        })
        .join('')
    : '<div class="challenge-admin-empty">Keine Challenge passt zu dieser Suche.</div>';
}

function fillChallengeDraft(entry) {
  const heading = document.getElementById('chEditHeading');
  if (heading) heading.textContent = entry.id ? 'Challenge bearbeiten' : 'Neue Challenge';
  document.getElementById('chEditId').value = entry.id || '';
  document.getElementById('chEditTitle').value = entry.title || '';
  document.getElementById('chEditDesc').value = entry.desc || '';
  document.getElementById('chEditHint').value = entry.hint || '';
  document.getElementById('chEditKind').value = entry.kind || 'task';
  document.getElementById('chEditCategory').value = entry.category || 'personal-daily';
  document.getElementById('chEditModule').value = entry.module || '';
  document.getElementById('chEditMobile').checked = !!entry.mobile;
  document.getElementById('chEditActive').checked = entry.active !== false;
  document.getElementById('chEditAllDays').checked = entry.weekdays === 'all';
  document.querySelectorAll('.ch-day').forEach((box) => {
    box.checked = entry.weekdays === 'all' || (Array.isArray(entry.weekdays) && entry.weekdays.includes(Number(box.value)));
  });
  document.getElementById('chEditXp').value = entry.xp || 0;
  document.getElementById('chEditCode').value = entry.code || '';
  document.getElementById('chEditQuizType').value = entry.quizType || 'single';
  const lines = (entry.quizOptions || []).map((text, index) => ((entry.quizCorrect || []).includes(index) && entry.quizType !== 'order' ? '*' : '') + text);
  document.getElementById('chEditQuiz').value = lines.join('\n');
  toggleChallengeQuizFields();
  toggleChallengeModuleField();
  toggleChallengeDays();
}

function newChallengeDraft() {
  showChallengeEditor();
  fillChallengeDraft({
    id: '',
    title: '',
    desc: '',
    kind: 'task',
    category: 'personal-daily',
    active: true,
    weekdays: 'all',
    xp: 75,
    quizType: 'single'
  });
}

function editChallengeDraft(id) {
  const entry = challengeById(id);
  if (!entry) return;
  showChallengeEditor();
  fillChallengeDraft(entry);
}

function toggleChallengeQuizFields() {
  const quiz = document.getElementById('chEditKind').value === 'quiz';
  document.getElementById('chEditQuizWrap').hidden = !quiz;
  updateChallengeMobileNote();
}

function toggleChallengeModuleField() {
  const modul = document.getElementById('chEditCategory').value.indexOf('modul') === 0;
  document.getElementById('chEditModuleWrap').hidden = !modul;
  document.getElementById('chEditCodeWrap').hidden = !modul;
}

function toggleChallengeDays() {
  const all = document.getElementById('chEditAllDays').checked;
  document.querySelectorAll('.ch-day').forEach((box) => {
    box.disabled = all;
  });
}

function saveChallengeDraft(event) {
  event.preventDefault();
  if (!(window.NLSecurity && NLSecurity.isAdmin())) return false;
  const kind = document.getElementById('chEditKind').value;
  const quizType = document.getElementById('chEditQuizType').value;
  const rawLines = document.getElementById('chEditQuiz').value.split('\n').map((line) => line.trim()).filter(Boolean);
  const quizOptions = [];
  const quizCorrect = [];
  rawLines.forEach((line) => {
    const marked = line.charAt(0) === '*';
    quizOptions.push(marked ? line.slice(1).trim() : line);
    if (marked || quizType === 'order') quizCorrect.push(quizOptions.length - 1);
  });
  const weekdays = document.getElementById('chEditAllDays').checked
    ? 'all'
    : [...document.querySelectorAll('.ch-day:checked')].map((box) => Number(box.value));
  const draft = normalizeChallenge({
    id: document.getElementById('chEditId').value || 'c' + Date.now().toString(36),
    title: document.getElementById('chEditTitle').value,
    desc: document.getElementById('chEditDesc').value,
    hint: document.getElementById('chEditHint').value,
    kind,
    category: document.getElementById('chEditCategory').value,
    module: document.getElementById('chEditModule').value,
    mobile: document.getElementById('chEditMobile').checked,
    active: document.getElementById('chEditActive').checked,
    weekdays,
    xp: document.getElementById('chEditXp').value,
    code: document.getElementById('chEditCode').value,
    quizType,
    quizOptions,
    quizCorrect: quizType === 'order' ? quizOptions.map((_, index) => index) : quizCorrect
  });
  const index = challengePool.findIndex((entry) => entry.id === draft.id);
  if (index >= 0) challengePool[index] = draft;
  else challengePool.push(draft);
  saveChallengePool()
    .then(() => {
      showToast('Challenge gespeichert.');
      showChallengeAdminList();
      renderChallenges();
    })
    .catch(() => {
      showToast('Die Challenge liegt lokal, Firebase hat sie nicht übernommen.');
      showChallengeAdminList();
    });
  return false;
}

async function withDailyChallengeCompletion(complete) {
  if (challengeDailyCompletionPending) return;
  challengeDailyCompletionPending = true;
  renderChallengePlace();
  try {
    return await complete();
  } finally {
    challengeDailyCompletionPending = false;
    renderChallengePlace();
  }
}

const _confirmChallengeDoneBase = confirmChallengeDone;
confirmChallengeDone = function () {
  const assign = state.challengeAssign || {};
  const type = _pendingChallengeType;
  const meta = CHALLENGE_SLOTS.find((item) => item.slot === type);
  const isDaily = meta?.period === 'day';
  const period = isDaily ? getTodayStr() : getWeekKey();
  const entry = meta && assign[type + 'Stamp'] === period ? challengeById(assign[type + 'Id']) : null;
  if (!entry || (isDaily && challengeDailyCompletionPending)) {
    closeChallengeConfirm();
    return;
  }
  if ((type === 'modulDaily' || type === 'modulWeekly') && !entry.code) {
    closeChallengeConfirm();
    const moduleType = isDaily ? 'daily' : 'weekly';
    updateChallengeModuleReward(moduleType, entry);
    return _completeModulChallengeByCode(moduleType, null, null);
  }
  if (type === 'daily') return withDailyChallengeCompletion(() => _confirmChallengeDoneBase(entry));
  return _confirmChallengeDoneBase(entry);
};

function syncChallengesFromSheets() {
  if (typeof refreshDailyHistory === 'function') refreshDailyHistory();
  if (challengePoolReady) {
    renderChallenges();
  } else if (!challengePoolLoading) {
    renderChallenges();
    challengePoolLoading = loadChallengePool().finally(() => { challengePoolLoading = null; });
  }
}
