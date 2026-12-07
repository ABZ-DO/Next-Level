/**
 * Spiellogik von Next Level.
 * Konstanten in GROSSBUCHSTABEN, Funktionen und Zustandsfelder in camelCase.
 * Globale Funktionsnamen bleiben, weil index.html und die Ansichten sie per onclick aufrufen.
 */

/* 0. KONFIGURATION & KONSTANTEN */

const INTRO_CODE = 'IchWerdeMeineCodesNiemalsWeitergeben';
const DAILY_XP = 75;
const WEEKLY_XP = 250;

/* 1. RÄNGE — genderspezifisch */

const RANKS_FEMALE = [
  { level: 1, name: 'Praktikantin', icon: '🌱', xp: 0 },
  { level: 2, name: 'Kompetenzsammlerin', icon: '📚', xp: 100 },
  { level: 3, name: 'Dokumenten-Jongleurin', icon: '🗂️', xp: 250 },
  { level: 4, name: 'Aktenflüsterin', icon: '📄', xp: 470 },
  { level: 5, name: 'Sachbearbeiterin', icon: '💼', xp: 790 },
  { level: 6, name: 'Verwaltungsfachkraft', icon: '⚖️', xp: 1240 },
  { level: 7, name: 'Stempel-Profi', icon: '📮', xp: 1860 },
  { level: 8, name: 'Behördenveteranin', icon: '🦅', xp: 2710 },
  { level: 9, name: 'Verwaltungsmeisterin', icon: '🏛️', xp: 3860 },
  { level: 10, name: 'Rathauslegende', icon: '👑', xp: 5360 }
];
const RANKS_MALE = [
  { level: 1, name: 'Praktikant', icon: '🌱', xp: 0 },
  { level: 2, name: 'Kompetenzsammler', icon: '📚', xp: 100 },
  { level: 3, name: 'Dokumenten-Jongleur', icon: '🗂️', xp: 250 },
  { level: 4, name: 'Aktenflüsterer', icon: '📄', xp: 470 },
  { level: 5, name: 'Sachbearbeiter', icon: '💼', xp: 790 },
  { level: 6, name: 'Verwaltungsfachkraft', icon: '⚖️', xp: 1240 },
  { level: 7, name: 'Stempel-Profi', icon: '📮', xp: 1860 },
  { level: 8, name: 'Verwaltungsmeister', icon: '🏛️', xp: 2710 },
  { level: 9, name: 'Behördenveteran', icon: '🦅', xp: 3860 },
  { level: 10, name: 'Rathauslegende', icon: '👑', xp: 5360 }
];
function getCurrentRanksArr() {
  return state.gender === 'male' ? RANKS_MALE : RANKS_FEMALE;
}
const MAX_XP = 5360;

/* 2. PRESTIGE & FONTS */

const PRESTIGE_CONFIG = [
  { name: 'Standard', icon: '⭐', label: '', color: '#7a8aac', glow: 'rgba(120,138,172,0.18)' },
  {
    name: 'Bronze',
    icon: '🔶',
    label: 'Bronze – Prestige I',
    color: '#cd7f32',
    glow: 'rgba(205,127,50,0.30)'
  },
  {
    name: 'Silber',
    icon: '🩶',
    label: 'Silber – Prestige II',
    color: '#c0c0c0',
    glow: 'rgba(192,192,192,0.30)'
  },
  {
    name: 'Gold',
    icon: '✨',
    label: 'Gold – Prestige III',
    color: '#ffd700',
    glow: 'rgba(255,215,0,0.35)'
  },
  {
    name: 'Platin',
    icon: '💠',
    label: 'Platin – Prestige IV',
    color: '#00c8ff',
    glow: 'rgba(0,200,255,0.35)'
  },
  {
    name: 'Diamant',
    icon: '💎',
    label: 'Diamant – Prestige V',
    color: '#b9f2ff',
    glow: 'rgba(185,242,255,0.45)'
  }
];
// hier kann man Text oder Icons einfügen zur Beschriftung des Prestige Symbols oben rechts
const PLB_LABELS = ['–', '🔶', '🩶', '✨', '💠', '💎'];
const FONT_COMBOS = {
  1: {
    main: "'Plus Jakarta Sans',sans-serif",
    accent: "'DM Sans',sans-serif",
    label: 'Frisch & Professionell'
  },
  2: { main: "'Inter',sans-serif", accent: "'Rajdhani',sans-serif", label: 'Klar & Modern' },
  3: {
    main: "'Nunito',sans-serif",
    accent: "'Orbitron',monospace",
    label: 'Freundlich & Futuristisch'
  }
};
function getPrestigeConfig(p) {
  return PRESTIGE_CONFIG[Math.min(p, PRESTIGE_CONFIG.length - 1)] || PRESTIGE_CONFIG[0];
}

/* 3. CODES */

const CODES = [
  {
    hash: '23b51a2c71130c4a437e0c75b46f5ed28165b7a0156106ae7b443d386eafb5fa',
    xp: 100,
    msg: '🎓 Workshop gehalten!',
    badge: { emoji: '🎓', name: 'Top-Dozent/in', desc: 'Halte einen Workshop.' },
    secret: false,
    adminOnly: false
  },
  {
    hash: '14a98fc27581165403d0972e664d33ce76bf135bcfb41d627ddae695fe01a00d',
    xp: 50,
    msg: '🛡️ Sicherheitsunterweisung erledigt!',
    badge: { emoji: '🛡️', name: 'Safety first!', desc: 'Sicherheitsunterweisung erledigt.' },
    secret: false,
    adminOnly: false
  },
  {
    hash: 'e4cc394642e4f715fe2e0c10c0bcc33cd149594773c4422796ca989c15afe68a',
    xp: 50,
    msg: '🔒 Datenschutzbelehrung abgeschlossen!',
    badge: { emoji: '🔒', name: 'Datenschützer/in', desc: 'Datenschutzbelehrung abgeschlossen.' },
    secret: false,
    adminOnly: false
  },
  {
    hash: '7e472cab1b843e1b3db5cc044458dca869bc526ab669a2a69cdd344b04a59d6f',
    xp: 75,
    msg: '🎭 Rolle übernommen!',
    badge: { emoji: '🎭', name: 'Rolemodel', desc: 'Rolle mind. 14 Tage übernommen.' },
    secret: false,
    adminOnly: false
  },
  {
    hash: '54971f9f1dbc434270225383ca3bc44d731f3c45f1c82500c490b540f22d4f41',
    xp: 100,
    msg: '🪨 Modulprüfung geschafft!',
    badge: { emoji: '🪨', name: 'Stein vom Herz', desc: 'Modulprüfung abgeschlossen.' },
    secret: false,
    adminOnly: false
  },
  {
    hash: '3ac4bc3cafb2f028293011c9052d0ea7631ce3ba5e2fedb2c17ddb1c4a31f4d1',
    xp: 75,
    msg: '📋 Zwischenbeurteilung erledigt!',
    badge: { emoji: '📋', name: 'Halfway there', desc: 'Zwischenbeurteilung erledigt.' },
    secret: false,
    adminOnly: false
  },
  {
    hash: '44093600f9dd4a16b7b7945d5f4a1ab6846c85c217208b44ef27a8b5d7514b8b',
    xp: 100,
    msg: '👋 Abschlussbeurteilung erledigt!',
    badge: { emoji: '👋', name: 'Ich bin dann mal raus', desc: 'Abschlussbeurteilung erledigt.' },
    secret: false,
    adminOnly: false
  },
  {
    hash: 'ba565a1e75933020f119268de359b1ab764c86d035e561f02dad6a4ab4b7dfd9',
    xp: 0,
    msg: '🤝 Ehrensache!',
    badge: { emoji: '🤝', name: 'Ehrensache!', desc: 'Gib deine Codes niemals weiter!' },
    secret: false,
    adminOnly: false
  },
  {
    hash: 'a62fb0f43a69ac4d224aade7f963db1c91898e4e29a0b593f2ca9775ab88ee1c',
    xp: 50,
    msg: '💛 Pfand gespendet!',
    badge: { emoji: '💛', name: 'Wohltäter/in', desc: 'Spende deinen Pfand.' },
    secret: false,
    adminOnly: false
  },
  {
    hash: 'cf0817b538273a39563e06469d46787ca2e6eaac28038f14e660886d42951f98',
    xp: 50,
    msg: '🏅 Bürolympiade-Teilnahme!',
    badge: {
      emoji: '🏅',
      name: 'Olympionike',
      nameFemale: 'Olympionikin',
      desc: 'Nimm an der Bürolympiade teil.'
    },
    secret: false,
    adminOnly: false
  },
  {
    hash: 'f3e70d7f1938386f3c1adb6cda91d4eba6f2d1f2504cd03936dd76c2352a992d',
    xp: 50,
    msg: "🎉 Let's get this party started!",
    badge: {
      emoji: '🎉',
      name: "Let's get this party started",
      desc: 'Finde den Code in der Begrüßungsmail.'
    },
    secret: true,
    adminOnly: false
  },
  {
    hash: 'c005b972c2ef993ccfee1c06fb8fd6718879b03d7fdf1209a6c3ff96fe81a040',
    xp: 50,
    msg: '🍰 Mjam Mjam!',
    badge: { emoji: '🍰', name: 'Mjam Mjam!', desc: 'Kuchen / Süßigkeiten mitgebracht.' },
    secret: true,
    adminOnly: false
  },
  {
    hash: 'd3fd1199ceff2988c3098415b8023e3b9aacbfcc4e20bf2df5b81751ebbf0058',
    xp: 0,
    msg: '🎂 Herzlichen Glückwunsch!',
    badge: { emoji: '🎂', name: 'Geburtstagskind', desc: 'Herzlichen Glückwunsch zum Geburtstag!' },
    secret: true,
    adminOnly: false
  },
  {
    hash: 'eea1ccfbdcc515bed0584ac8df5338a6303ce3a9cc9f1008bd93a2ad375c8eb8',
    xp: 75,
    msg: '🐛 Bug gemeldet – danke!',
    badge: {
      emoji: '🐛',
      name: 'Whitehacker/in',
      desc: 'Melde einen Bug oder Verbesserungsvorschlag.'
    },
    secret: true,
    adminOnly: false
  },
  {
    hash: 'eef19d7062c18c87dd0fbfd499ccd0d0c0511e17ab898d00a7cd4a57be39471b',
    xp: 100,
    msg: '🏕️ Bootcamp überstanden!',
    badge: {
      emoji: '🏕️',
      name: 'Bootcamp-Überlebende/r',
      desc: 'Bootcamp erfolgreich absolviert.'
    },
    secret: true,
    adminOnly: false
  },
  {
    hash: 'dc3db299a1fde345660e16ad2701d83c4bc6cdee90b27ad9804bc24096dae54e',
    xp: 200,
    msg: '🥇 Bürolympiade gewonnen!',
    badge: { emoji: '🥇', name: 'Bürochampion!', desc: 'Gewinne die Bürolympiade.' },
    secret: true,
    adminOnly: false
  },
  {
    hash: '4466aadd0339b8240f8c80d4733c48a2b5cd7f2d61f7f3739f808b188ed86887',
    xp: 150,
    msg: '🥈 Vizemeister!',
    badge: { emoji: '🥈', name: 'Vizemeister/in', desc: '2. Platz bei der Bürolympiade.' },
    secret: true,
    adminOnly: false
  },
  {
    hash: 'd36eb40e2047e10d0264fff31823a4cc6520bb206e279a20fd444ba57a608e84',
    xp: 100,
    msg: '🥉 Treppchen!',
    badge: { emoji: '🥉', name: 'Treppchen!', desc: '3. Platz bei der Bürolympiade.' },
    secret: true,
    adminOnly: false
  },
  {
    hash: 'a8b558cf892936728936804ef962dffff3e1728f9035e0323711aaac74400674',
    xp: 150,
    msg: '🔥 Team-Spirit!',
    badge: { emoji: '🔥', name: 'Team-Spirit', desc: 'Gewinne die Bürolympiade mit deinem Modul.' },
    secret: true,
    adminOnly: false
  },
  {
    hash: '6b86b273ff34fce19d6b804eff5a3f5747ada4eaa22f1d49c01e52ddb7875b4b',
    xp: 50,
    msg: '✅ [Admin] Testcode 1',
    badge: { emoji: '1️⃣', name: 'Starter-Code', desc: '[Admin].' },
    secret: false,
    adminOnly: true
  },
  {
    hash: 'd4735e3a265e16eee03f59718b9b5d03019c07d8b6c51f90da3a666eec13ab35',
    xp: 100,
    msg: '✅ [Admin] Testcode 2',
    badge: { emoji: '2️⃣', name: 'Zweimal dabei', desc: '[Admin].' },
    secret: false,
    adminOnly: true
  },
  {
    hash: '4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce',
    xp: 200,
    msg: '✅ [Admin] Testcode 3',
    badge: { emoji: '3️⃣', name: 'Dreifach stark', desc: '[Admin].' },
    secret: false,
    adminOnly: true
  },
  {
    hash: '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a',
    xp: 500,
    msg: '✅ [Admin] Testcode 4',
    badge: { emoji: '4️⃣', name: 'Vierfach-Power', desc: '[Admin].' },
    secret: false,
    adminOnly: true
  },
  {
    hash: 'ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d',
    xp: 2000,
    msg: '🔥 [Admin] Testcode 5',
    badge: { emoji: '5️⃣', name: 'High Fünf', desc: '[Admin].' },
    secret: false,
    adminOnly: true
  },
  {
    hash: 'e7f6c011776e8db7cd330b54174fd76f7d0216b612387a5ffcfb81e6f0919683',
    xp: 5000,
    msg: '💥 [Admin] Testcode 6',
    badge: { emoji: '6️⃣', name: 'Sechser im Lotto', desc: '[Admin].' },
    secret: false,
    adminOnly: true
  },
  {
    hash: '7902699be42c8a8e46fbbb4501726517e86b22c56a189f7625a6da49081b2451',
    xp: 10000,
    msg: '🕵️ [Admin] Geheimcode 7',
    badge: { emoji: '🕵️', name: 'Geheimagent-Code', desc: '[Admin].' },
    secret: true,
    adminOnly: true
  },
  {
    hash: '2c624232cdd221771294dfbb310aca000a0df6ac8b66b696d90ef06fdefb64a3',
    xp: 20000,
    msg: '🌌 [Admin] Geheimcode 8',
    badge: { emoji: '🌌', name: 'Universumserkunder', desc: '[Admin].' },
    secret: true,
    adminOnly: true
  },
  {
    hash: '19581e27de7ced00ff1ce50b2047e7a567c76b1cbaebabe5ef03f7c3017bb5b7',
    xp: 30000,
    msg: '🐉 [Admin] Geheimcode 9',
    badge: { emoji: '🐉', name: 'Drachenbezwinger', desc: '[Admin].' },
    secret: true,
    adminOnly: true
  },
  {
    hash: '4a44dc15364204a80fe80e9039455cc1608281820fe2b24f1e5233ade6af1dd5',
    xp: 50000,
    msg: '👑 [Admin] Geheimcode 10',
    badge: { emoji: '👑', name: 'Ultimative Legende', desc: '[Admin].' },
    secret: true,
    adminOnly: true
  },
  // Technik-Check — Zielgruppe Modul Digital. Freigabe per Code.
  {
    hash: 'b7e9dfd85731e0ea5a364cb7e38cc73c337cf90f7874e0b6bfa158a3f06d301d',
    xp: 150,
    msg: '🖥️ Technik-Check bestanden!',
    badge: { emoji: '🖥️', name: 'Technik-Check', desc: 'Technik-Check im Modul Digital bestanden.' },
    secret: false,
    adminOnly: false
  },
  // Instagram-Folgen — Nach Klick auf den Folgen-Button im ABZeichen-Tab wird der Code automatisch eingelöst.
  {
    hash: '6ad3c8eb669dfc6cb7f5e726bd0e23cc3679daa4e051cf3afd5469e7e1ba80a2',
    xp: 50,
    msg: '📸 Danke fürs Folgen!',
    badge: { emoji: '📸', name: 'Insider', desc: '@stadtdortmundkarriere auf Instagram gefolgt.' },
    secret: false,
    adminOnly: false
  }
];

/* SPEZIAL-ABZEICHEN (5-Code-Sammel-Badges) */

const SPECIAL_BADGES = [
  {
    id: 'erkunder',
    nameMale: 'Erkunder',
    nameFemale: 'Erkunderin',
    emoji: '🧭',
    desc: 'Finde die fünf Codes im ABZ',
    codes: [
      '1f26439caf0a55453557dfaec62cd389acff475d31c15dba1a1ce69463bdf022',
      'e73e891232980a73d953e1ef2207af2d608f6921221e8bf54f7e49bcf6b892b7',
      '15e850f38ce78fa984d23061308673fb13141edae3d511c4b71cae4ed57547d4',
      'f115dd8c1824db6da8e826b7d38b9af9df062800895d47defead1296a8f06e9e',
      'e133c374c3c242f1ea10510800ea79db340e097c850a7fdabfeee9f3a1ce35fb'
    ],
    xp: 150
  },
  {
    id: 'gutbelesen',
    nameMale: 'Gut belesen',
    nameFemale: 'Gut belesen',
    emoji: '📚',
    desc: 'Finde die fünf Codes im allgemeinen OneNote',
    codes: [
      '1f82f90a84ee14dbdeb76c054e6e29f868f595617c485ec5ce79bf9eade1db5b',
      'c73e2d5f781dd728da917445472992925aec69318557b5c9734a01fff7a4434d',
      '2016f7bd12f25d2ca61d14e3760be78baa8900d7584a0c95f41336a80ac6f5a4',
      'bfe069c39ed5910c270e3ef0100da909b344250b5f0de7bf833eef7fe4fa3e0d',
      'b589c0ed8f0ec16a78105d0a00f23065f7fd5f39398bfa8f161495dfb07c4eb2'
    ],
    xp: 150
  }
];

/* 4. PERSÖNLICHE CHALLENGES */

const DAILY_CHALLENGES = [
  {
    title: 'Hallo Tschüss!',
    desc: 'Sage deinen Ausbilder*innen guten Morgen und verabschiede dich am Feierabend persönlich bei ihnen.'
  },
  {
    title: 'Challenge 1',
    desc: 'Hier steht gerade nur ein Platzhalter – was deine Aufgabe ist, erfährst du bald.'
  },
  {
    title: 'Challenge 2',
    desc: 'Hier steht gerade nur ein Platzhalter – was deine Aufgabe ist, erfährst du bald.'
  },
  {
    title: 'Challenge 3',
    desc: 'Hier steht gerade nur ein Platzhalter – was deine Aufgabe ist, erfährst du bald.'
  },
  {
    title: 'Challenge 4',
    desc: 'Hier steht gerade nur ein Platzhalter – was deine Aufgabe ist, erfährst du bald.'
  },
  {
    title: 'Challenge 5',
    desc: 'Hier steht gerade nur ein Platzhalter – was deine Aufgabe ist, erfährst du bald.'
  }
];
const WEEKLY_CHALLENGES = [
  {
    title: 'Putzi Putzi',
    desc: 'Wische mit einem feuchten Tuch über deinen Schreibtisch, Maus und Tastatur.',
    badge: { emoji: '🧹', name: 'Putzi Putzi', desc: 'Schreibtisch, Maus und Tastatur gereinigt.' }
  },
  {
    title: 'Chaos-Killer',
    desc: 'Räume deinen aktuellen Arbeitsplatz auf. Entferne Müll und sortiere deine Unterlagen.',
    badge: { emoji: '🗑️', name: 'Chaos-Killer', desc: 'Arbeitsplatz aufgeräumt und sortiert.' }
  },
  {
    title: 'Herzensmensch',
    desc: 'Schreibe einer Person, die du magst, aber zu der du lange keinen Kontakt hattest, eine nette Nachricht.',
    badge: {
      emoji: '💌',
      name: 'Herzensmensch',
      desc: 'Einer vermissten Person eine Nachricht geschrieben.'
    }
  },
  {
    title: 'Pausenbuddy',
    desc: 'Verbringe die Mittagspause mit der Nachwuchskraft, mit der du bisher am wenigsten Kontakt hattest.',
    badge: {
      emoji: '🤝',
      name: 'Pausenbuddy',
      desc: 'Mittagspause mit neuer Bekanntschaft verbracht.'
    }
  },
  {
    title: 'Toooooor!!',
    desc: 'Spiele in der Pause eine Kickerrunde gegen eine Nachwuchskraft deiner Wahl.',
    badge: { emoji: '⚽', name: 'Toooooor!!', desc: 'Eine Kickerrunde in der Pause gespielt.' }
  }
];

/* 5. EASTER BADGES introOnly:true → zählt NICHT für Doppelagent */

const EASTER_BADGES = [
  {
    id: 'cookieclicker',
    emoji: '🍪',
    name: 'Cookie Clicker',
    desc: 'Klicke 10x hintereinander auf dieses Abzeichen.',
    xp: 0,
    cookie: true
  },
  {
    id: 'spurnase',
    emoji: '🔍',
    name: 'Spürnase',
    desc: 'Klicke auf das Next-Level-Logo oben links.',
    xp: 50
  },
  {
    id: 'abzftw',
    emoji: '🏫',
    name: 'ABZ ftw!',
    desc: 'Gib den Code Ausbildungszentrum oder ABZ ein.',
    xp: 50
  },
  { id: 'stalker', emoji: '👀', name: 'Stalker', desc: 'Was guckst du?', xp: 50 },
  {
    id: 'achwiegut',
    emoji: '🧙',
    name: 'Ach wie gut, dass niemand weiß…',
    desc: 'Benenne dich in den Einstellungen um.',
    xp: 0
  },
  {
    id: 'undwiesieht',
    emoji: '🎨',
    name: 'Und wie sieht das so aus?',
    desc: 'Ändere die Schriftart in den Einstellungen.',
    xp: 0
  }
];
const ABZ_CODE_HASHES = [
  '2640f8d1a0d67391c2c84b9ea278b30d1cafc96be11e6b697b0d850da8fde21d',
  '73ef8b7d04d80161b5e2ab953be97ab79e879472ef75e3576795c30bd8979aa9'
];
const STALKER_CODE_HASHES = [
  'b2e2d35428da36c52a3d1ccc3ae469e48f6bddaa8a763df372d561e8acde1374',
  'b88c53d19faaa66a0583c2d90f73e0952028d11767c5367f2b20a3d773844b32',
  'ebd467190f5c1ee6907319c1fa2d76a5f74077b72c232e5b0c9bf5e01677931a',
  'ebf13de02b7406fd14c97ec3d136e6b36a27b53dd327602e7ace6912ccbccfa9',
  '14a119d75014d15a17892093c3b40eee63906e635451611ca2bffbe713ff80dc'
];

/* 6. ACHIEVEMENTS — logische Reihenfolge Modul-Challenge + Office-Map-Achievements */

const ACHIEVEMENTS = [
  // Gruppe: Abzeichen
  {
    id: 'starter',
    group: 'badges',
    emoji: '⭐',
    name: 'Starter',
    xp: 50,
    desc: 'Erstes Abzeichen freigeschaltet.',
    bonus: null,
    title: null,
    check: () => getVisibleBadgeCount() >= 1
  },
  {
    id: 'beginner',
    group: 'badges',
    emoji: '🌟',
    name: 'Beginner',
    xp: 100,
    desc: '10 Abzeichen freigeschaltet.',
    bonus: null,
    title: null,
    check: () => getVisibleBadgeCount() >= 10
  },
  {
    id: 'fortgeschritten',
    group: 'badges',
    emoji: '💫',
    name: 'Fortgeschrittener/e',
    xp: 200,
    desc: '20 Abzeichen freigeschaltet.',
    bonus: '+1 Streak Freeze',
    title: null,
    check: () => getVisibleBadgeCount() >= 20
  },
  {
    id: 'sherlocky',
    group: 'badges',
    emoji: '🔎',
    name: 'Sherlock-y',
    xp: 75,
    desc: 'Erstes geheimes Abzeichen entdeckt.',
    bonus: null,
    title: null,
    check: () => getSecretBadgeCount() >= 1
  },
  {
    id: 'geheimagent',
    group: 'badges',
    emoji: '🕵️',
    name: 'Geheimagent/in',
    xp: 150,
    desc: '5 geheime Abzeichen freigeschaltet.',
    bonus: null,
    title: { female: 'Geheimagentin', male: 'Geheimagent', position: 'prefix' },
    check: () => getSecretBadgeCount() >= 5
  },
  {
    id: 'doppelagent',
    group: 'badges',
    emoji: '🎭',
    name: 'Doppelagent/in',
    xp: 250,
    desc: 'Alle Easter-Egg-Abzeichen freigeschaltet.',
    bonus: null,
    title: { female: 'Doppelagentin', male: 'Doppelagent', position: 'prefix' },
    check: () => getAllEasterBadgesUnlocked()
  },
  // Gruppe: Prestige
  {
    id: 'prestige_bronze',
    group: 'prestige',
    emoji: '🔶',
    name: 'Bronze Prestige',
    xp: 100,
    desc: 'Prestige Level 1 erreicht.',
    bonus: null,
    title: { female: 'die Bronzene', male: 'der Bronzene', position: 'suffix' },
    check: (s) => s.prestige >= 1
  },
  {
    id: 'prestige_silber',
    group: 'prestige',
    emoji: '🩶',
    name: 'Silber Prestige',
    xp: 150,
    desc: 'Prestige Level 2 erreicht.',
    bonus: null,
    title: { female: 'die Silberne', male: 'der Silberne', position: 'suffix' },
    check: (s) => s.prestige >= 2
  },
  {
    id: 'prestige_gold',
    group: 'prestige',
    emoji: '✨',
    name: 'Gold Prestige',
    xp: 200,
    desc: 'Prestige Level 3 erreicht.',
    bonus: null,
    title: { female: 'die Goldene', male: 'der Goldene', position: 'suffix' },
    check: (s) => s.prestige >= 3
  },
  {
    id: 'prestige_platin',
    group: 'prestige',
    emoji: '💠',
    name: 'Platin Prestige',
    xp: 300,
    desc: 'Prestige Level 4 erreicht.',
    bonus: null,
    title: { female: 'die Platinene', male: 'der Platinene', position: 'suffix' },
    check: (s) => s.prestige >= 4
  },
  {
    id: 'prestige_diamant',
    group: 'prestige',
    emoji: '💎',
    name: 'Diamant Prestige',
    xp: 500,
    desc: 'Prestige Level 5 erreicht.',
    bonus: '+5 Activity Punkte',
    title: { female: 'die Diamantene', male: 'der Diamantene', position: 'suffix' },
    check: (s) => s.prestige >= 5
  },
  // Gruppe: Streak & Activity
  {
    id: 'on_fire',
    group: 'streak_activity',
    emoji: '🌋',
    name: 'On Fire!',
    xp: 100,
    desc: 'Streak 10 erreicht – du brennst lichterloh!',
    bonus: null,
    title: { female: 'die Heiße', male: 'der Heiße', position: 'suffix' },
    check: (s) => s.streakFactor >= 10
  },
  {
    id: 'streak_meister',
    group: 'streak_activity',
    emoji: '🔥',
    name: 'Streak Meister/in',
    xp: 250,
    desc: 'Streak 20 am Stück erreicht – Legende!',
    bonus: null,
    title: { female: 'die Streak Meisterin', male: 'der Streak Meister', position: 'suffix' },
    check: (s) => s.streakFactor >= 20
  },
  {
    id: 'hustler',
    group: 'streak_activity',
    emoji: '⚡',
    name: 'Hustler',
    xp: 150,
    desc: 'Maximale Activity Zone erreicht!',
    bonus: null,
    title: { female: 'die Hustlerin', male: 'der Hustler', position: 'suffix' },
    check: (s) => s.activityPos >= 40
  },
  // Gruppe: Modul-Challenges
  {
    id: 'kurzstrecken_sprinter',
    group: 'modul_challenges',
    emoji: '🏃',
    name: 'Kurzstrecken-Sprinter',
    xp: 50,
    desc: 'Erste Modul Daily Challenge gelöst!',
    bonus: null,
    title: null,
    check: (s) => (s.modulDailyCount || 0) >= 1
  },
  {
    id: 'daily_driver',
    group: 'modul_challenges',
    emoji: '🚗',
    name: 'Daily Driver',
    xp: 200,
    desc: '20 Modul Daily Challenges gelöst — Stammgast!',
    bonus: null,
    title: { female: 'die Daily Driverin', male: 'der Daily Driver', position: 'suffix' },
    check: (s) => (s.modulDailyCount || 0) >= 20
  },
  {
    id: 'marathon_finisher',
    group: 'modul_challenges',
    emoji: '🏅',
    name: 'Marathon-Finisher',
    xp: 50,
    desc: 'Erste Modul Weekly Challenge gelöst!',
    bonus: null,
    title: null,
    check: (s) => (s.modulWeeklyCount || 0) >= 1
  },
  {
    id: 'wochen_mvp',
    group: 'modul_challenges',
    emoji: '🏆',
    name: 'Wochen-MVP',
    xp: 200,
    desc: '20 Modul Weekly Challenges gelöst!',
    bonus: null,
    title: { female: 'die Wochen-MVP', male: 'der Wochen-MVP', position: 'suffix' },
    check: (s) => (s.modulWeeklyCount || 0) >= 20
  },
  {
    id: 'avatar_anlegen',
    group: 'misc',
    emoji: '🪞',
    name: 'Gesicht gezeigt',
    xp: 50,
    desc: 'Ersten Avatar im Generator angelegt.',
    bonus: null,
    title: null,
    check: (s) => !!s.avatarCreated
  },
  // Gruppe: Office Map
  {
    id: 'magnetic',
    group: 'office_map',
    emoji: '🧲',
    name: 'Magnetic',
    xp: 100,
    desc: 'Erstes Mal bei der Office Map eingecheckt!',
    bonus: null,
    title: null,
    check: (s) => (s.officeMapTotal || 0) >= 1
  },
  {
    id: 'lodestone_hero',
    group: 'office_map',
    emoji: '⚡',
    name: 'The Lodestone Hero',
    xp: 200,
    desc: '5 Tage in Folge in der Office Map eingecheckt!',
    bonus: null,
    title: null,
    check: (s) => (s.officeMapStreak || 0) >= 5
  },
  {
    id: 'polarity_reversed',
    group: 'office_map',
    emoji: '🔄',
    name: 'Polarity Reversed',
    xp: 500,
    desc: '10 Tage in Folge eingecheckt (Schule & Urlaub zählen nicht)!',
    bonus: null,
    title: { female: 'die Polarisierte', male: 'der Polarisierte', position: 'suffix' },
    check: (s) => (s.officeMapStreak || 0) >= 10
  },
  {
    id: 'master_of_magnetism',
    group: 'office_map',
    emoji: '🌟',
    name: 'Master of Magnetism',
    xp: 1000,
    desc: '20 Tage in Folge bei der Office Map eingecheckt!',
    bonus: null,
    title: { female: 'die Magnetmeisterin', male: 'der Magnetmeister', position: 'suffix' },
    check: (s) => (s.officeMapStreak || 0) >= 20
  },
  // Gruppe: Sonstiges
  {
    id: 'schausteller',
    group: 'misc',
    emoji: '🎪',
    name: 'Schausteller/in',
    xp: 75,
    desc: 'Erstes Achievement in die Vitrine gestellt.',
    bonus: null,
    title: null,
    check: () => false
  },
  {
    id: 'undercover',
    group: 'misc',
    emoji: '🕶️',
    name: 'Undercover',
    xp: 100,
    desc: 'Die Teilnahme an der Bestenliste zehnmal gewechselt.',
    bonus: null,
    title: null,
    isSpecialSecret: true,
    check: (s) => (s.lbToggles || 0) >= 10
  },
  {
    id: 'feedbaecker',
    group: 'misc',
    emoji: '🍞',
    name: 'Feed-Bäcker/in',
    xp: 200,
    desc: 'Die Umfrage ausgefüllt und Feedback gegeben.',
    bonus: null,
    title: null,
    check: () => false
  },
  {
    id: 'eigenlob',
    group: 'misc',
    emoji: '😏',
    name: 'Eigenlob stimmt!',
    xp: 50,
    desc: 'Einen Titel ausgewählt.',
    bonus: null,
    title: null,
    check: () => false
  },
  // Kiosk-Käufe
  {
    id: 'buy_1',
    group: 'misc',
    emoji: '🛍️',
    name: 'Shoppi',
    xp: 50,
    desc: 'Erstes Cosmetic im Kiosk gekauft.',
    bonus: null,
    title: null,
    check: (s) => (s.ownedCosmetics || []).length >= 1
  },
  {
    id: 'buy_5',
    group: 'misc',
    emoji: '🧺',
    name: 'Sammelleidenschaft',
    xp: 150,
    desc: 'Fünf Cosmetics im Kiosk gekauft.',
    bonus: null,
    title: null,
    check: (s) => (s.ownedCosmetics || []).length >= 5
  },
  {
    id: 'buy_10',
    group: 'misc',
    emoji: '🛒',
    name: 'Kiosk-Stammkund*in',
    xp: 300,
    desc: 'Zehn Cosmetics im Kiosk gekauft.',
    bonus: null,
    title: { female: 'die Stammkundin', male: 'der Stammkunde', position: 'suffix' },
    check: (s) => (s.ownedCosmetics || []).length >= 10
  },
  // Kohle-Ausgaben
  {
    id: 'spend_100',
    group: 'misc',
    emoji: '🪙',
    name: 'Erste Investition',
    xp: 25,
    desc: '100 Kohle im Kiosk ausgegeben.',
    bonus: null,
    title: null,
    check: (s) => (s.totalKohleSpent || 0) >= 100
  },
  {
    id: 'spend_1k',
    group: 'misc',
    emoji: '💰',
    name: 'Großausgabe',
    xp: 150,
    desc: '1.000 Kohle im Kiosk ausgegeben.',
    bonus: null,
    title: null,
    check: (s) => (s.totalKohleSpent || 0) >= 1000
  },
  {
    id: 'spend_10k',
    group: 'misc',
    emoji: '💎',
    name: 'Großzügig',
    xp: 500,
    desc: '10.000 Kohle im Kiosk ausgegeben.',
    bonus: null,
    title: { female: 'die Großzügige', male: 'der Großzügige', position: 'suffix' },
    check: (s) => (s.totalKohleSpent || 0) >= 10000
  }
];

// Geheimes Special-Achievement (kein Titel, zählt nicht zur Statistik)
const SECRET_ACHIEVEMENT = {
  id: 'erwischt',
  emoji: '😅',
  name: 'Erwischt!',
  xp: 0,
  desc: 'Mogeln ist out! (Alle Wochentage als Schultag eingestellt)',
  bonus: null,
  title: null,
  isSpecialSecret: true
};
const COOKIE_ACHIEVEMENT = {
  id: 'cookie_clicker',
  emoji: '🍪',
  name: 'Cookie Clicker',
  xp: 100,
  desc: '10x auf das geheime Cookie-Achievement geklickt.',
  bonus: null,
  title: null,
  isSpecialSecret: true
};
const PAUSE_ACHIEVEMENT = {
  id: 'pause',
  emoji: '☕',
  name: 'Hast du nicht Pause?',
  xp: 0,
  desc: 'XP zwischen 12 und 13 Uhr erhalten.',
  bonus: null,
  title: null,
  isSpecialSecret: true
};

/* 6b. ACHIEVEMENT-HILFSFUNKTIONEN */


/** Gibt das Achievement-Objekt anhand seiner ID zurück */
function getAchById(id) {
  if (!id) return null;
  return ACHIEVEMENTS.find((a) => a.id === id) || null;
}

/** Anzahl sichtbarer (nicht-geheimer) freigeschalteter Abzeichen */
function getVisibleBadgeCount() {
  const eb = new Set(EASTER_BADGES.map((b) => b.name));
  return state.unlockedBadges.filter((b) => !eb.has(b.name)).length;
}

/** Anzahl freigeschalteter Easter-Egg-Abzeichen (ohne introOnly) */
function getSecretBadgeCount() {
  const secretNames = new Set(
    CODES.filter((c) => c.secret && !c.adminOnly).map((c) => c.badge.name)
  );
  return state.unlockedBadges.filter((b) => secretNames.has(b.name)).length;
}

/** Prüft ob alle Easter-Egg-Abzeichen (ohne introOnly) freigeschaltet sind */
function getAllEasterBadgesUnlocked() {
  const relevant = EASTER_BADGES.filter((b) => !b.introOnly);
  return relevant.every((eb) => state.unlockedBadges.some((ub) => ub.name === eb.name));
}

/* 7. STATE */

let state = {
  // Basis
  name: '',
  xp: 0,
  totalXP: 0,
  usedCodes: [],
  unlockedBadges: [],
  prestige: 0,
  fontCombo: 1,
  theme: 'dark',
  badgeSort: 'standard',
  profilePic: null,
  avatarCreated: false,
  lbConsent: false,
  lbOptOut: false,
  lbToggles: 0,
  adminRevision: 0,
  abzBoxSentDate: '',
  abzBoxClaimDate: '',
  abzBoxClaimedCount: 0,
  totalKohleSpent: 0,
  avatarGender: '',
  challengeAssign: null,
  // Persönliche Challenges
  dailyDone: {},
  weeklyDone: {},
  // Streak
  streakCount: 0,
  streakFactor: 0,
  streakMax: 0,
  streakFrozen: false,
  streakTotalFreezes: 3,
  streakFreezesUsed: 0,
  // Activity Bar
  activityPos: 20,
  activityLastProcessed: null,
  activityConsecutive: 0,
  // Schule & Abwesenheiten
  schoolDays: { 1: false, 2: false, 3: false, 4: false, 5: false },
  absences: [],
  // Achievements
  unlockedAchievements: [],
  // Easter Eggs / Misc
  cookieClickCount: 0,
  hasRenamed: false,
  hasFontChanged: false,
  // Admin (nicht persistent)
  adminCodeXP: 0,
  adminCodeKohle: 0,
  adminCodeBadges: [],
  // Pending Challenges
  _pendingChallenges: {},
  // Gender & Titel & Modul
  gender: 'female',
  activeTitle: null,
  module: '',
  // Intro
  introCompleted: false,
  // Logbuch
  logbuch: [],
  // Office Map
  officeMapLastDate: null,
  officeMapStreak: 0,
  officeMapStreakMax: 0,
  officeMapTotal: 0,
  // Modul-Challenges
  modulDailyDone: {},
  modulWeeklyDone: {},
  modulDailyCount: 0,
  modulWeeklyCount: 0,
  // Klick-Statistik (für Admin-Detail)
  totalOpenCount: 0, // Wie oft die Datei geöffnet wurde
  firstOpenTs: null, // Timestamp erster Start
  // Seltenheitsgrad aus der Bestenliste
  _rarityData: {}, // { badgeName: { owners, total } }
  cookieAchClicks: 0,
  specialBadgeProgress: {}, // { erkunder: ['HASH1',...], gutbelesen: [...] }
  showcase: [],
  surveyDone: false, // Umfrage bei 1000 XP ausgefüllt
  kohle: 0 // Sekundärwährung, Standard 10 XP = 1 Kohle
};

/* 8. SAVE / LOAD */

function knownCodeHashes() {
  const known = new Set();
  CODES.forEach((c) => known.add(c.hash));
  SPECIAL_BADGES.forEach((sb) => (sb.codes || []).forEach((h) => known.add(h)));
  return known;
}

/** Alte Base64-Codehashes im Spielstand auf SHA-256 heben, Admin-Flags nicht mitnehmen. */
function migrateStoredSecrets(p) {
  if (!p || typeof p !== 'object') return p;
  const known = knownCodeHashes();
  if (Array.isArray(p.usedCodes)) {
    p.usedCodes = p.usedCodes
      .slice(0, 500)
      .map((c) => {
        if (typeof c === 'string') return { hash: NLSecurity.migrateHash(c, known), ts: 0 };
        if (c && typeof c === 'object') {
          return {
            hash: NLSecurity.migrateHash(c.hash, known),
            ts: NLSecurity.num(c.ts, 0, 1e15, 0)
          };
        }
        return null;
      })
      .filter(Boolean);
  }
  if (
    p.specialBadgeProgress &&
    typeof p.specialBadgeProgress === 'object' &&
    !Array.isArray(p.specialBadgeProgress)
  ) {
    const next = {};
    Object.keys(p.specialBadgeProgress).forEach((key) => {
      if (!/^[A-Za-z0-9_-]{1,40}$/.test(key)) return;
      const arr = p.specialBadgeProgress[key];
      if (!Array.isArray(arr)) return;
      next[key] = [
        ...new Set(
          arr
            .slice(0, 20)
            .map((h) => NLSecurity.migrateHash(h, known))
            .filter(Boolean)
        )
      ];
    });
    p.specialBadgeProgress = next;
  }
  if (Array.isArray(p.logbuch)) {
    p.logbuch = p.logbuch.slice(0, 200).map((entry) => ({
      type: NLSecurity.clip(entry?.type, 40) || 'misc',
      icon: NLSecurity.safeEmoji(entry?.icon) || '📌',
      typeLabel: NLSecurity.clip(entry?.typeLabel, 80) || 'Ereignis',
      title: NLSecurity.clip(entry?.title, 120) || '–',
      reward: NLSecurity.clip(entry?.reward, 80),
      desc: NLSecurity.clip(entry?.desc, 240),
      ts: NLSecurity.num(entry?.ts, 0, 1e15, 0)
    }));
  }
  if (!NLSecurity.isSafeImage(p.profilePic))
    p.profilePic = NLSecurity.safeEmoji(p.profilePic) || null;
  p.avatar = NLSecurity.sanitizeAvatar(p.avatar);
  p.ownedCosmetics = Array.isArray(p.ownedCosmetics)
    ? p.ownedCosmetics
        .filter((id) => typeof id === 'string' && /^[a-z0-9-]{1,32}$/.test(id))
        .slice(0, 80)
    : [];
  p.kioskUnlocked = !!p.kioskUnlocked;
  p.xp = NLSecurity.num(p.xp, 0, 5000000, 0);
  p.totalXP = NLSecurity.num(p.totalXP, 0, 5000000, p.xp);
  if (p.kohle === undefined || p.kohle === null) p.kohle = Math.floor(p.totalXP / 10);
  else p.kohle = NLSecurity.num(p.kohle, 0, 5000000, Math.floor(p.totalXP / 10));
  p.prestige = NLSecurity.num(p.prestige, 0, PRESTIGE_CONFIG.length - 1, 0);
  delete p._isAdmin;
  delete p._isSuperAdmin;
  return p;
}

function persistableState() {
  const admin = state._isAdmin;
  const superAdmin = state._isSuperAdmin;
  delete state._isAdmin;
  delete state._isSuperAdmin;
  let raw = '';
  try {
    raw = JSON.stringify(state);
  } finally {
    if (admin) state._isAdmin = true;
    if (superAdmin) state._isSuperAdmin = true;
  }
  return raw;
}

let _resetting = false;

function saveState() {
  if (_resetting) return;
  if (typeof markKioskUnlock === 'function') markKioskUnlock();
  if (state.name) state._lastKnownName = state.name;
  localStorage.setItem('nlv6', persistableState());
  // Score live in Firebase aktualisieren
  if (typeof window.firebaseUploadScore === 'function') {
    window.firebaseUploadScore(state).catch((e) => console.warn('Firebase Upload:', e));
  }
}

function loadState() {
  // _lastKnownName für Timeline-Fallback
  // Kompatibilität: auch alten Key nlv5 prüfen
  const raw = localStorage.getItem('nlv6') || localStorage.getItem('nlv5');
  if (!raw) return;
  try {
    const p = migrateStoredSecrets(JSON.parse(raw));
    state = {
      name: p.name || '',
      xp: p.xp || 0,
      totalXP: p.totalXP || p.xp || 0,
      kohle: p.kohle || 0,
      usedCodes: p.usedCodes || [],
      unlockedBadges: p.unlockedBadges || [],
      prestige: p.prestige || 0,
      fontCombo: p.fontCombo || 1,
      theme: p.theme || 'dark',
      badgeSort: p.badgeSort || 'standard',
      profilePic: p.profilePic || null,
      dailyDone: p.dailyDone || {},
      weeklyDone: p.weeklyDone || {},
      streakCount: p.streakCount || 0,
      streakFactor: p.streakFactor || 0,
      streakMax: p.streakMax !== undefined ? p.streakMax : p.streakFactor || 0,
      streakFrozen: p.streakFrozen || false,
      streakTotalFreezes: p.streakTotalFreezes !== undefined ? p.streakTotalFreezes : 3,
      streakFreezesUsed: p.streakFreezesUsed || 0,
      activityPos: p.activityPos !== undefined ? p.activityPos : 20,
      activityLastProcessed: p.activityLastProcessed || null,
      activityConsecutive: p.activityConsecutive || 0,
      schoolDays: p.schoolDays || { 1: false, 2: false, 3: false, 4: false, 5: false },
      absences: p.absences || [],
      unlockedAchievements: p.unlockedAchievements || [],
      cookieClickCount: p.cookieClickCount || 0,
      hasRenamed: p.hasRenamed || false,
      hasFontChanged: p.hasFontChanged || false,
      adminCodeXP: 0,
      adminCodeKohle: 0,
      adminCodeBadges: [],
      _pendingChallenges: p._pendingChallenges || {},
      gender: p.gender || 'female',
      activeTitle: p.activeTitle || null,
      module: p.module || '',
      introCompleted: p.introCompleted !== undefined ? p.introCompleted : !!p.name,
      logbuch: p.logbuch || [],
      officeMapLastDate: p.officeMapLastDate || null,
      officeMapStreak: p.officeMapStreak || 0,
      officeMapStreakMax: p.officeMapStreakMax || 0,
      officeMapTotal: p.officeMapTotal || 0,
      modulDailyDone: p.modulDailyDone || {},
      modulWeeklyDone: p.modulWeeklyDone || {},
      modulDailyCount: p.modulDailyCount || 0,
      modulWeeklyCount: p.modulWeeklyCount || 0,
      totalOpenCount: (p.totalOpenCount || 0) + 1,
      totalClickCount: p.totalClickCount || 0,
      firstOpenTs: p.firstOpenTs || Date.now(),
      _rarityData: p._rarityData || {},
      cookieAchClicks: p.cookieAchClicks || 0,
      specialBadgeProgress: p.specialBadgeProgress || {},
      showcase: p.showcase || [],
      surveyDone: p.surveyDone || false,
      kioskUnlocked: !!p.kioskUnlocked,
      kioskUnlockNoted: !!p.kioskUnlockNoted,
      ownedCosmetics: Array.isArray(p.ownedCosmetics) ? p.ownedCosmetics : [],
      avatar: p.avatar || null,
      avatarCreated: !!p.avatarCreated,
      adminRevision: p.adminRevision || 0,
      avatarGender: p.avatarGender || '',
      challengeAssign: p.challengeAssign || null,
      lbConsent: !!p.lbConsent,
      lbOptOut: !!p.lbOptOut,
      lbToggles: p.lbToggles || 0,
      abzBoxSentDate: p.abzBoxSentDate || '',
      abzBoxClaimDate: p.abzBoxClaimDate || '',
      abzBoxClaimedCount: p.abzBoxClaimedCount || 0,
      totalKohleSpent: p.totalKohleSpent || 0
    };
  } catch (e) {
    console.warn('State-Ladefehler:', e);
  }
}

/* 9. INIT */

function init() {
  loadState();
  applyFontCombo(state.fontCombo, false);
  applyTheme(state.theme);
  applyPrestigeTheme(state.prestige);

  if (!state.name) {
    // Neuer User → Onboarding zeigen
    document.getElementById('onboarding').classList.remove('hidden');
    document.getElementById('nameInput').focus();
  } else {
    document.getElementById('onboarding').classList.add('hidden');
    // Offene Klick-Statistik aktualisieren
    state.totalOpenCount = state.totalOpenCount || 1;
    saveState();
    processHistory();
    render();
    // Prüfen ob User inaktiv gesetzt wurde
    if (typeof window.firebaseGetArchivUsers === 'function' && state.name) {
      window
        .firebaseGetArchivUsers()
        .then((archiv) => {
          if (archiv.some((u) => u.name === state.name)) {
            document.body.innerHTML = `<div style="position:fixed;inset:0;background:#0f1e3c;display:flex;align-items:center;justify-content:center;font-family:'Plus Jakarta Sans',sans-serif">
            <div style="text-align:center;padding:40px;max-width:400px">
              <div style="font-size:4rem;margin-bottom:20px">😊</div>
              <h2 style="color:#c9a84c;font-size:1.5rem;margin-bottom:16px;font-family:'Playfair Display',serif">Deine Zeit im ABZ ist abgelaufen.</h2>
              <p style="color:#8a9abf;line-height:1.7;font-size:0.95rem">Wir hoffen du hattest Spaß mit deiner Next Level Experience! 😊<br><br>Deine Leistungen sind für immer im Archiv festgehalten.</p>
            </div>
          </div>`;
          }
        })
        .catch(() => {});
    }
    syncChallengesFromSheets();
    setTimeout(initLiveLeaderboard, 800);
    if (typeof initSocial === 'function') initSocial();
    if (typeof initBadgeSettings === 'function') initBadgeSettings();
  }
}

let _obName = '';
let _obClaim = null;
let _obDraft = null;

const OB_AVATAR_SHARED = [
  { slot: 'skinColor', label: 'Hautton', options: [['skin-natural-01', 'Hautton 01'], ['skin-natural-05', 'Hautton 05'], ['skin-natural-10', 'Hautton 10']] },
  { slot: 'hairColor', label: 'Haarfarbe', options: [['hair-black', 'Schwarz'], ['hair-brown', 'Braun'], ['hair-blonde', 'Blond']] },
  { slot: 'mouth', label: 'Ausdruck', options: [['mouth-smile', 'Lächeln'], ['mouth-default', 'Neutral'], ['mouth-serious', 'Ernst']] }
];
const OB_AVATAR_FEMALE = [
  OB_AVATAR_SHARED[0],
  { slot: 'hairStyle', label: 'Frisur', options: [['hair-bob', 'Bob'], ['hair-long', 'Lang'], ['hair-curls', 'Locken']] },
  OB_AVATAR_SHARED[1],
  OB_AVATAR_SHARED[2]
];
const OB_AVATAR_MALE = [
  OB_AVATAR_SHARED[0],
  { slot: 'hairStyle', label: 'Frisur', options: [['hair-short', 'Kurz'], ['hair-thecaesar', 'Caesar'], ['hair-shortwaved', 'Wellen']] },
  OB_AVATAR_SHARED[1],
  { slot: 'beardStyle', label: 'Bart', options: [['beard-none', 'Keiner'], ['beard-stubble', 'Stoppeln'], ['beard-full', 'Vollbart']] },
  OB_AVATAR_SHARED[2]
];

function obShowStep(step) {
  document.querySelectorAll('.ob-step').forEach((el) => el.classList.toggle('active', el.id === 'obStep' + step.charAt(0).toUpperCase() + step.slice(1)));
  const map = { welcome: 'obStepWelcome', claim: 'obStepClaim', pin: 'obStepPin', alt: 'obStepAlt', module: 'obStepModule', you: 'obStepYou', setpin: 'obStepSetPin', code: 'obStepCode' };
  document.querySelectorAll('.ob-step').forEach((el) => el.classList.toggle('active', el.id === map[step]));
}

async function obSubmitName() {
  const rawName = document.getElementById('nameInput').value;
  const name = NLSecurity.cleanName(rawName);
  const nameErr = document.getElementById('nameErr');
  if (!name) {
    nameErr.classList.add('visible');
    nameErr.textContent = rawName.trim() ? '⚠️ Bitte keinen Nickname mit < oder > verwenden.' : '⚠️ Bitte gib einen Nickname ein.';
    return;
  }
  nameErr.classList.remove('visible');
  _obName = name;
  let found;
  try {
    found = await lookupAccountName(name);
  } catch (error) {
    const accountApiMissing = !error || !error.code || error.code === 'ERROR';
    if (accountApiMissing) {
      obShowStep('module');
      return;
    }
    nameErr.textContent = '⚠️ Der Name kann gerade nicht geprüft werden.';
    nameErr.classList.add('visible');
    return;
  }
  if (!found.exists) {
    obShowStep('module');
    return;
  }
  _obClaim = found;
  document.getElementById('obClaimText').textContent = name + ' gibt es schon. Bist du das?';
  obShowStep('claim');
}

async function obClaimYes() {
  if (_obClaim && _obClaim.pinSet) {
    obShowStep('pin');
    document.getElementById('obPinInput')?.focus();
    return;
  }
  _obPinPurpose = 'claim';
  obShowStep('setpin');
  document.getElementById('obNewPin')?.focus();
}

async function obSubmitPin() {
  const pin = (document.getElementById('obPinInput')?.value || '').trim();
  const err = document.getElementById('obPinErr');
  const result = await openAccountSession(pin, _obName);
  if (result === 'pin') {
    if (err) {
      err.textContent = 'Der PIN stimmt nicht.';
      err.classList.add('visible');
    }
    return;
  }
  if (result === 'ok') obEnterApp(false);
}

async function obClaimNo() {
  try {
    const data = await suggestAccountName(_obName);
    _obName = data.suggestion;
    document.getElementById('obSuggestion').textContent = data.suggestion;
    obShowStep('alt');
  } catch (error) {
    showToast('⚠️ Gerade kein anderer Nickname verfügbar.');
  }
}

function obAcceptSuggestion() {
  obShowStep('module');
}

function obSubmitModule() {
  const moduleErr = document.getElementById('moduleErr');
  if (!Object.prototype.hasOwnProperty.call(MODULE_ABBR, _obSelectedModule)) {
    moduleErr?.classList.add('visible');
    return;
  }
  moduleErr?.classList.remove('visible');
  _obDraft = defaultAvatar();
  obSelectGender(_obSelectedGender || 'male');
  obShowStep('you');
}

function obAvatarGroups() {
  return _obSelectedGender === 'male' ? OB_AVATAR_MALE : OB_AVATAR_FEMALE;
}

function obApplyGenderLook() {
  if (!_obDraft) return;
  const femaleHair = ['hair-bob', 'hair-long', 'hair-curls'];
  const maleHair = ['hair-short', 'hair-thecaesar', 'hair-shortwaved'];
  if (_obSelectedGender === 'female') {
    _obDraft.beardStyle = 'beard-none';
    if (!femaleHair.includes(_obDraft.hairStyle)) _obDraft.hairStyle = 'hair-long';
  } else if (_obSelectedGender === 'male') {
    if (!maleHair.includes(_obDraft.hairStyle)) _obDraft.hairStyle = 'hair-short';
  }
  obRenderAvatarStep(true);
}

function obRenderAvatarStep(rebuild) {
  const preview = document.getElementById('obAvatarPreview');
  if (preview && typeof renderAvatar === 'function') renderAvatar(preview, _obDraft);
  const host = document.getElementById('obAvatarPicks');
  if (!host) return;
  if (rebuild) host.textContent = '';
  if (host.childElementCount) {
    host.querySelectorAll('.ob-pick-btn').forEach((btn) => {
      btn.classList.toggle('selected', _obDraft && _obDraft[btn.dataset.slot] === btn.dataset.id);
    });
    return;
  }
  obAvatarGroups().forEach((group) => {
    const block = document.createElement('div');
    block.className = 'ob-pick';
    const label = document.createElement('div');
    label.className = 'ob-pick-label';
    label.textContent = group.label;
    const row = document.createElement('div');
    row.className = 'ob-pick-row';
    group.options.forEach(([id, title]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ob-pick-btn' + (_obDraft[group.slot] === id ? ' selected' : '');
      button.dataset.slot = group.slot;
      button.dataset.id = id;
      button.textContent = title;
      button.addEventListener('click', () => {
        _obDraft[group.slot] = id;
        obRenderAvatarStep();
      });
      row.appendChild(button);
    });
    block.append(label, row);
    host.appendChild(block);
  });
}

let _obPin = '';
let _obPinPurpose = 'new';

function obGoToPin() {
  const genderErr = document.getElementById('genderErr');
  if (_obSelectedGender !== 'female' && _obSelectedGender !== 'male') {
    genderErr?.classList.add('visible');
    return;
  }
  genderErr?.classList.remove('visible');
  _obPinPurpose = 'new';
  obShowStep('setpin');
  document.getElementById('obNewPin')?.focus();
}

async function obSaveWizardPin() {
  const pin = (document.getElementById('obNewPin')?.value || '').trim();
  const again = (document.getElementById('obNewPinAgain')?.value || '').trim();
  const err = document.getElementById('obNewPinErr');
  if (!/^\d{4,8}$/.test(pin) || pin !== again) {
    if (err) err.textContent = 'Der PIN besteht aus 4 bis 8 Ziffern und muss zweimal gleich sein.';
    err?.classList.add('visible');
    return;
  }
  err?.classList.remove('visible');
  if (_obPinPurpose === 'claim') {
    const opened = await openAccountSession('', _obName);
    if (opened === 'pin') return;
    if (opened === 'ok') {
      try {
        await setAccountPin(pin, '');
        window._kioskPinSet = true;
      } catch (error) {
        if (err) {
          err.textContent = 'Der PIN konnte nicht gespeichert werden.';
          err.classList.add('visible');
        }
        return;
      }
    }
    _obPin = '';
    obEnterApp(false);
    return;
  }
  _obPin = pin;
  obShowStep('code');
  document.getElementById('obCodeInput')?.focus();
}

function obRedeemStarter() {
  const input = document.getElementById('obCodeInput');
  const err = document.getElementById('obCodeErr');
  const val = (input?.value || '').trim();
  if (val !== INTRO_CODE) {
    err?.classList.add('visible');
    return;
  }
  err?.classList.remove('visible');
  grantStarterRewards();
  state.introCompleted = true;
  obFinishNew();
}

async function obFinishNew() {
  const genderErr = document.getElementById('genderErr');
  if (_obSelectedGender !== 'female' && _obSelectedGender !== 'male') {
    genderErr?.classList.add('visible');
    return;
  }
  genderErr?.classList.remove('visible');
  if (!_obPin) {
    obShowStep('setpin');
    return;
  }
  const result = await openAccountSession(_obPin, _obName);
  if (result === 'pin') {
    obShowStep('pin');
    document.getElementById('obPinInput')?.focus();
    return;
  }
  state.gender = _obSelectedGender;
  state.module = _obSelectedModule;
  if (result === 'ok') {
    try {
      if (typeof saveOnboardingAvatar === 'function') await saveOnboardingAvatar(_obDraft);
    } catch (error) {
      showToast('⚠️ Der Avatar konnte noch nicht gespeichert werden.');
    }
  } else if (_obDraft && typeof defaultAvatar === 'function') {
    state.avatar = Object.assign(defaultAvatar(), _obDraft);
  }
  obEnterApp(result === 'ok');
}

function obEnterApp(offerPin) {
  state.name = _obName || state.name;
  state._lastKnownName = state.name;
  state.gender = _obSelectedGender || state.gender;
  state.module = _obSelectedModule || state.module;
  state.firstOpenTs = state.firstOpenTs || Date.now();
  saveState();
  document.getElementById('onboarding').classList.add('hidden');
  processHistory();
  render();
  syncChallengesFromSheets();
  setTimeout(initLiveLeaderboard, 800);
  if (typeof initSocial === 'function') initSocial();
  if (typeof initBadgeSettings === 'function') initBadgeSettings();
}

let _pinOfferAuto = false;

function openHeaderPin(auto) {
  if (!state.name) {
    showToast('Lege zuerst deinen Nickname an.');
    return;
  }
  _pinOfferAuto = !!auto;
  const changing = !!window._kioskPinSet;
  const title = document.getElementById('pinOfferTitle');
  const text = document.getElementById('pinOfferText');
  const oldField = document.getElementById('pinOfferOld');
  const input = document.getElementById('pinOfferInput');
  if (title) title.textContent = changing ? 'PIN ändern' : 'PIN hinterlegen?';
  if (text) {
    text.textContent = changing
      ? 'Gib den bisherigen PIN ein und danach den neuen.'
      : 'Damit sich nicht jede Person nur mit deinem Nickname anmelden kann. 4 bis 8 Ziffern.';
  }
  if (oldField) {
    oldField.hidden = !changing;
    oldField.value = '';
  }
  if (input) {
    input.value = '';
    input.placeholder = changing ? 'Neuer PIN' : 'PIN';
  }
  document.getElementById('pinOfferErr')?.classList.remove('visible');
  document.getElementById('pinOffer')?.classList.remove('hidden');
  (changing ? oldField : input)?.focus();
}

async function obSavePin() {
  const pin = (document.getElementById('pinOfferInput')?.value || '').trim();
  const err = document.getElementById('pinOfferErr');
  if (!/^\d{4,8}$/.test(pin)) {
    err?.classList.add('visible');
    return;
  }
  err?.classList.remove('visible');
  const oldField = document.getElementById('pinOfferOld');
  const oldPin = oldField && !oldField.hidden ? oldField.value.trim() : '';
  try {
    await setAccountPin(pin, oldPin);
    window._kioskPinSet = true;
  } catch (error) {
    if (err) {
      err.textContent = error.code === 'PIN_WRONG' ? 'Der bisherige PIN stimmt nicht.' : 'Der PIN konnte nicht gespeichert werden.';
      err.classList.add('visible');
    }
    return;
  }
  document.getElementById('pinOffer')?.classList.add('hidden');
  if (_pinOfferAuto && !state.introCompleted) startIntro();
  _pinOfferAuto = false;
}

function obSkipPin() {
  document.getElementById('pinOffer')?.classList.add('hidden');
  _pinOfferAuto = false;
}

async function startOnboarding() {
  obSubmitName();
}

/* 10. ONBOARDING-HILFSFUNKTIONEN Auswahl-Zustand für Gender & Modul */

let _obSelectedGender = 'male';
let _obSelectedModule = '';

/** Anrede-Button im Onboarding klicken */
function obSelectGender(val) {
  _obSelectedGender = val;
  document
    .querySelectorAll('.onboard-gender-btn')
    .forEach((btn) => btn.classList.remove('selected'));
  const id = val === 'female' ? 'obGenderF' : 'obGenderM';
  document.getElementById(id)?.classList.add('selected');
  document.getElementById('genderErr')?.classList.remove('visible');
  obApplyGenderLook();
}

/** Modul-Button im Onboarding klicken */
function obSelectModule(val) {
  _obSelectedModule = val;
  document.querySelectorAll('.onboard-module-btn').forEach((btn) => {
    btn.classList.toggle(
      'selected',
      btn.textContent.trim().replace(/\s+/g, ' ').includes(val.split(' ')[0])
    );
  });
  // Exakt matchen: alle deselektieren, dann den richtigen selektieren
  document.querySelectorAll('.onboard-module-btn').forEach((btn) => {
    // Hole sauberen Textinhalt (ohne Emoji)
    const rawTxt = btn.textContent
      .trim()
      .replace(/^\S+\s/, '')
      .trim();
    btn.classList.toggle(
      'selected',
      rawTxt === val ||
        btn.getAttribute('onclick')?.includes(val.replace(/&/g, '&amp;').replace(/'/g, "'")) ||
        btn.getAttribute('onclick')?.includes(val)
    );
  });
  document.getElementById('moduleErr')?.classList.remove('visible');
}

/* 11. INTERAKTIVES INTRO — 3 Schritte Tastatursteuerung: Leertaste + Enter */

let _currentIntroStep = 0;

function startIntro() {
  // Begrüßung personalisieren
  document.getElementById('introWelcomeHeadline').textContent = `Willkommen, ${state.name}!`;
  document.getElementById('introModal').classList.remove('hidden');
  document.getElementById('introSkipBtn').style.display = 'block';
  setIntroStep(0);
}

function setIntroStep(step) {
  _currentIntroStep = step;

  // Alle Schritte ausblenden, aktiven zeigen
  document.querySelectorAll('.intro-step').forEach((el) => el.classList.remove('active'));
  document.getElementById(`introStep${step}`)?.classList.add('active');

  // Dot-Indikator aktualisieren
  document.querySelectorAll('.intro-dot').forEach((dot, i) => {
    dot.classList.remove('active', 'done');
    if (i < step) dot.classList.add('done');
    else if (i === step) dot.classList.add('active');
  });

  // Code-Input auf Schritt 1 fokussieren
  if (step === 1) {
    setTimeout(() => {
      const inp = document.getElementById('introCodeInput');
      if (inp) {
        inp.value = '';
        inp.focus();
      }
    }, 120);
  }

  // Fokus auf den Weiter-Button setzen (für Tastatursteuerung)
  if (step === 0) setTimeout(() => document.getElementById('introStep0Btn')?.focus(), 120);
  if (step === 2) setTimeout(() => document.getElementById('introStep2Btn')?.focus(), 120);
}

function introNextStep() {
  setIntroStep(_currentIntroStep + 1);
}

function grantStarterRewards() {
  const ehrenCode = CODES.find((c) => c.badge && c.badge.name === 'Ehrensache!');
  if (ehrenCode && !state.unlockedBadges.some((b) => b.name === ehrenCode.badge.name)) {
    const ts = Date.now();
    state.unlockedBadges.push({
      emoji: ehrenCode.badge.emoji,
      name: ehrenCode.badge.name,
      desc: ehrenCode.badge.desc,
      ts
    });
    addLogbuchEntry({
      type: 'badge',
      icon: '🤝',
      typeLabel: 'Abzeichen',
      title: ehrenCode.badge.name,
      reward: '+0 XP',
      desc: ehrenCode.badge.desc,
      ts
    });
  }
  const starterAch = ACHIEVEMENTS.find((a) => a.id === 'starter');
  if (starterAch && !state.unlockedAchievements.some((u) => u.id === 'starter')) {
    const ts = Date.now();
    state.unlockedAchievements.push({ id: 'starter', ts });
    const gained = awardXp(starterAch.xp);
    addLogbuchEntry({
      type: 'achievement',
      icon: starterAch.emoji,
      typeLabel: 'Achievement',
      title: starterAch.name,
      reward: rewardLabel(gained.xp, gained.kohle),
      desc: starterAch.desc,
      ts
    });
  }
  saveState();
}

/** Intro-Code einlösen */
function redeemIntroCode() {
  const input = document.getElementById('introCodeInput');
  const errEl = document.getElementById('introCodeError');
  const val = (input?.value || '').trim();

  if (val !== INTRO_CODE) {
    input?.classList.add('error');
    if (errEl) errEl.style.display = 'block';
    setTimeout(() => input?.classList.remove('error'), 1600);
    return;
  }

  // Richtig!
  input?.classList.remove('error');
  input?.classList.add('success');
  if (errEl) errEl.style.display = 'none';
  grantStarterRewards();

  setTimeout(() => {
    render();
    setIntroStep(2);
    fireSmallConfetti();
  }, 650);
}

/** Intro erfolgreich abschließen */
function introFinish() {
  document.getElementById('introModal').classList.add('hidden');
  document.getElementById('introSkipBtn').style.display = 'none';
  state.introCompleted = true;
  saveState();
  render();
  showToast(`🎉 Willkommen, ${state.name}! Schön, dass du hier bist!`);
}

/** Intro überspringen */
function introSkip() {
  document.getElementById('introModal').classList.add('hidden');
  document.getElementById('introSkipBtn').style.display = 'none';
  state.introCompleted = true;
  saveState();
  showToast(`👋 Intro übersprungen. Viel Spaß, ${state.name}!`);
}

/* 12. KEYBOARD-HANDLER Leertaste & Enter für Intro-Buttons + Modals schließen */

function handleModalKeys(e) {
  const key = e.key;

  // Intro: Leertaste / Enter
  const introModal = document.getElementById('introModal');
  if (!introModal.classList.contains('hidden')) {
    if (key === ' ' || key === 'Enter') {
      if (document.activeElement?.id === 'introCodeInput') return;
      e.preventDefault();
      if (_currentIntroStep === 0) introNextStep();
      else if (_currentIntroStep === 2) introFinish();
    }
    return;
  }

  // Admin-User-Detail-Modal
  const adminDetail = document.getElementById('adminUserDetailModal');
  if (adminDetail && !adminDetail.classList.contains('hidden')) {
    if (key === 'Escape' || key === 'Enter' || key === ' ') {
      e.preventDefault();
      closeModal('adminUserDetailModal');
      return;
    }
  }

  // Info-Modal (Auge-Popup)
  const infoOv = document.getElementById('infoModalOverlay');
  if (infoOv && infoOv.style.display !== 'none') {
    // Detail-Listen-Overlay hat Vorrang
    const detailOv = document.getElementById('_detailListOverlay');
    if (detailOv) {
      if (key === 'Escape' || key === ' ' || key === 'Enter') {
        e.preventDefault();
        detailOv.remove();
      }
      return;
    }
    if (key === 'Escape' || key === ' ' || key === 'Enter') {
      e.preventDefault();
      infoOv.remove();
      return;
    }
  }

  // Sonstige Modals: Leertaste & Enter & Escape
  const top = getTopModal();
  if (!top) return;
  const id = top.id;

  // Leertaste nicht auslösen wenn Eingabefeld aktiv
  if (key === ' ' || key === 'Spacebar') {
    const f = document.activeElement;
    if (f && ['INPUT', 'TEXTAREA', 'SELECT'].includes(f.tagName)) return;
    e.preventDefault();
    _handleEscForModal(id);
    return;
  }

  if (key === 'Escape') {
    e.preventDefault();
    const top2 = getTopModal();
    if (top2) _handleEscForModal(top2.id);
    return;
  }

  if (key === 'Enter') {
    const f = document.activeElement;
    if (f && ['INPUT', 'TEXTAREA', 'SELECT'].includes(f.tagName)) return;
    e.preventDefault();
    if (id === 'prestigeConfirmModal') doPrestige();
    else if (id === 'challengeConfirmModal') confirmChallengeDone();
    else if (id === 'confirmModal') confirmResetAll();
    else if (id === 'levelUpModal') closeLevelUpModal();
    else if (id === 'prestigeModal') closePrestigeModal();
    else if (id === 'achievementModal') closeAchievementModal();
    else if (id === 'infoModal') closeModal('infoModal');
    else if (id === 'streakInfoModal') closeModal('streakInfoModal');
    else if (id === 'fortschrittInfoModal') closeModal('fortschrittInfoModal');
    else if (id === 'settingsModal') saveSettings();
    else if (id === 'disclaimerModal') closeDisclaimerBackToSettings();
    else closeModal(id);
  }
}

function _handleEscForModal(id) {
  if (id === 'surveyModal') {
    if (!state.surveyDone) {
      showToast('⚠️ Bitte zuerst die Umfrage ausfüllen!');
      return;
    }
    closeModal(id);
  } else if (id === 'levelUpModal') closeLevelUpModal();
  else if (id === 'prestigeModal') closePrestigeModal();
  else if (id === 'achievementModal') closeAchievementModal();
  else if (id === 'disclaimerModal') closeDisclaimerBackToSettings();
  else closeModal(id);
}

/* 13. MODAL-QUEUE Level-Up erscheint ZUERST, Achievements danach */

let _modalQueue = [],
  _modalBusy = false;

function openModal(id) {
  document.getElementById(id)?.classList.remove('hidden');
}
function closeModal(id) {
  document.getElementById(id)?.classList.add('hidden');
}

function getTopModal() {
  const all = [...document.querySelectorAll('.modal-overlay:not(.hidden)')];
  return all.length ? all[all.length - 1] : null;
}

function processModalQueue() {
  if (_modalQueue.length === 0) {
    _modalBusy = false;
    return;
  }
  _modalBusy = true;
  const next = _modalQueue.shift();
  if (next.type === 'levelup') _showLevelUpModalNow(next.ranks);
  else if (next.type === 'achievement') _showAchievementModalNow(next.ach);
  else if (next.type === 'badge') _showAchievementModalNow(next.badge);
}

function scheduleModals(gainedRanks, newAchs) {
  const items = [];
  if (gainedRanks && gainedRanks.length > 0) items.push({ type: 'levelup', ranks: gainedRanks });
  if (newAchs && newAchs.length > 0)
    newAchs.forEach((a) => items.push({ type: 'achievement', ach: a }));
  if (items.length === 0) {
    fireSmallConfetti();
    return;
  }
  _modalQueue = [..._modalQueue, ...items];
  if (!_modalBusy) processModalQueue();
}

/**
 * Level-Up-Modal. Mehrere übersprungene Ränge erscheinen in einem Popup.
 */
function _showLevelUpModalNow(gainedRanks) {
  const isMulti = gainedRanks.length > 1;
  document.getElementById('levelupHeadline').textContent = isMulti
    ? `${gainedRanks.length} RÄNGE AUFGESTIEGEN!`
    : 'RANG AUFGESTIEGEN!';
  document.getElementById('levelupSub').textContent = isMulti
    ? 'Wow — du bist direkt mehrere Stufen aufgestiegen!'
    : 'Du hast einen neuen Rang erreicht!';

  const ranksHTML = gainedRanks
    .map(
      (r, idx) => `
    <div class="levelup-rank-row" style="animation-delay:${idx * 0.12}s">
      <span class="levelup-rank-icon">${r.icon}</span>
      <div class="levelup-rank-info">
        <div class="levelup-rank-name">${r.name}</div>
        <div class="levelup-rank-xp">ab ${r.xp.toLocaleString('de-DE')} XP</div>
      </div>
    </div>`
    )
    .join('');
  document.getElementById('levelupRanks').innerHTML = ranksHTML;

  openModal('levelUpModal');
  // Fokus auf Modal setzen, damit Leertaste/Enter direkt schließt
  setTimeout(() => document.getElementById('levelUpModal')?.focus(), 50);
  fireBigConfetti();
}

function closeLevelUpModal() {
  closeModal('levelUpModal');
  setTimeout(processModalQueue, 350);
}

function _showAchievementModalNow(ach) {
  const xp = Number(ach.xp) || 0;
  const kohle = ach.kohle !== undefined ? ach.kohle : kohleFromXp(xp);
  document.getElementById('achModalIcon').textContent = ach.emoji;
  document.getElementById('achModalTitle').textContent = ach.name;
  document.getElementById('achModalDesc').textContent =
    xp > 0 ? `${ach.desc} (${rewardLabel(xp, kohle)})` : ach.desc;
  openModal('achievementModal');
  setTimeout(() => document.getElementById('achievementModal')?.focus(), 50);
}

function closeAchievementModal() {
  closeModal('achievementModal');
  setTimeout(processModalQueue, 350);
}

/* 14. GOOGLE SHEETS — Modul-Challenges laden */

let _modulSheetData = []; // Alle Zeilen aus Google Sheets
let _adminModuleTest = ''; // Admin: Test-Modul (überschreibt state.module)

/* GITHUB CSV — Alle 4 Challenge-Bereiche aus einer Datei */

/* GOOGLE SHEETS CSV — 4 separate Tabs */

const CSV_PERSONAL_DAILY =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vQaCLC2H_tCLivGdkIvMayo_AHIFr1vMN1_B85zSnhlOl6Dr36my5Zz7A_g1Yr9bKxoyX70BotT8s5F/pub?gid=0&single=true&output=csv';
const CSV_PERSONAL_WEEKLY =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vQaCLC2H_tCLivGdkIvMayo_AHIFr1vMN1_B85zSnhlOl6Dr36my5Zz7A_g1Yr9bKxoyX70BotT8s5F/pub?gid=250630435&single=true&output=csv';
const CSV_MODUL_DAILY =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vQaCLC2H_tCLivGdkIvMayo_AHIFr1vMN1_B85zSnhlOl6Dr36my5Zz7A_g1Yr9bKxoyX70BotT8s5F/pub?gid=472147045&single=true&output=csv';
const CSV_MODUL_WEEKLY =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vQaCLC2H_tCLivGdkIvMayo_AHIFr1vMN1_B85zSnhlOl6Dr36my5Zz7A_g1Yr9bKxoyX70BotT8s5F/pub?gid=249144006&single=true&output=csv';

async function syncChallengesFromSheets() {
  try {
    const [pdText, pwText, mdText, mwText] = await Promise.all([
      fetch(CSV_PERSONAL_DAILY, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')),
      fetch(CSV_PERSONAL_WEEKLY, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')),
      fetch(CSV_MODUL_DAILY, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')),
      fetch(CSV_MODUL_WEEKLY, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : ''))
    ]);

    // Persönliche Daily
    // Kopfzeile: Titel,Beschreibung,XP,Aktiv
    const pdRows = parseCSV(pdText).filter((r) => (r['Aktiv'] || '').trim().toLowerCase() === 'ja');
    if (pdRows.length) {
      DAILY_CHALLENGES.length = 0;
      pdRows.forEach((r) =>
        DAILY_CHALLENGES.push({
          title: (r['Titel'] || '').trim() || '–',
          desc: (r['Beschreibung'] || '').trim() || '–',
          xp: parseInt(r['XP'] || '0', 10) || DAILY_XP
        })
      );
      console.log('[CSV] Personal Daily geladen:', DAILY_CHALLENGES.length);
    }

    // Persönliche Weekly
    // Kopfzeile: Titel,Beschreibung,XP,Badge_Emoji,Aktiv
    const pwRows = parseCSV(pwText).filter((r) => (r['Aktiv'] || '').trim().toLowerCase() === 'ja');
    if (pwRows.length) {
      WEEKLY_CHALLENGES.length = 0;
      pwRows.forEach((r) =>
        WEEKLY_CHALLENGES.push({
          title: (r['Titel'] || '').trim() || '–',
          desc: (r['Beschreibung'] || '').trim() || '–',
          xp: parseInt(r['XP'] || '0', 10) || WEEKLY_XP,
          badge: {
            emoji: (r['Badge_Emoji'] || '⭐').trim(),
            name: (r['Titel'] || '').trim() || '–',
            desc: (r['Beschreibung'] || '').trim() || '–'
          }
        })
      );
      console.log('[CSV] Personal Weekly geladen:', WEEKLY_CHALLENGES.length);
    }

    // Modul Daily & Weekly
    // Kopfzeile: Titel,Beschreibung,XP,Code,Modul,Aktiv
    const mdRows = parseCSV(mdText).filter((r) => (r['Aktiv'] || '').trim().toLowerCase() === 'ja');
    const mwRows = parseCSV(mwText).filter((r) => (r['Aktiv'] || '').trim().toLowerCase() === 'ja');

    _modulSheetData = [
      ...mdRows.map((r) => ({
        Modul: NLSecurity.clip((r['Modul'] || '').trim(), 80),
        Titel: NLSecurity.clip((r['Titel'] || '').trim(), 160),
        Beschreibung: NLSecurity.clip((r['Beschreibung'] || '').trim(), 800),
        XP: NLSecurity.clip((r['XP'] || '0').trim(), 8),
        Code: NLSecurity.clip((r['Code'] || '').trim(), 80),
        ID: 'modul_daily'
      })),
      ...mwRows.map((r) => ({
        Modul: NLSecurity.clip((r['Modul'] || '').trim(), 80),
        Titel: NLSecurity.clip((r['Titel'] || '').trim(), 160),
        Beschreibung: NLSecurity.clip((r['Beschreibung'] || '').trim(), 800),
        XP: NLSecurity.clip((r['XP'] || '0').trim(), 8),
        Code: NLSecurity.clip((r['Code'] || '').trim(), 80),
        ID: 'modul_weekly'
      }))
    ];
    console.log('[CSV] Modul-Daten gesamt:', _modulSheetData.length);

    // Rendern
    renderChallenges();
    const target = (_adminModuleTest || state.module || '').trim();
    if (target) {
      const filtered = _modulSheetData.filter((row) => row.Modul === target);
      console.log('[CSV] Modul-Rows für', target, ':', filtered.length);
      _renderModulChallenge('daily', filtered);
      _renderModulChallenge('weekly', filtered);
    }
  } catch (err) {
    console.warn('[Google Sheets CSV] Laden fehlgeschlagen:', err);
  }
}

/** Lädt die CSV-Daten aus Google Sheets und rendert die Modul-Challenges */
async function loadModuleChallenges() {
  const targetModule = _adminModuleTest || state.module;
  if (!targetModule) {
    _renderNoModulChallenge('daily');
    _renderNoModulChallenge('weekly');
    return;
  }

  try {
    const resp = await fetch(GOOGLE_SHEETS_URL, { cache: 'no-store' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const csv = await resp.text();
    _modulSheetData = parseCSV(csv);

    // Spaltennamen normalisieren (Groß/Klein, Leerzeichen egal)
    const filtered = _modulSheetData.filter((row) => {
      const modulKey = Object.keys(row).find((k) => k.trim().toLowerCase() === 'modul');
      const aktivKey = Object.keys(row).find((k) => k.trim().toLowerCase() === 'aktiv');
      const modulVal = modulKey ? (row[modulKey] || '').trim() : '';
      const aktivVal = aktivKey ? (row[aktivKey] || '').trim().toLowerCase() : 'ja';
      return modulVal === targetModule && (aktivVal === 'ja' || aktivVal === '');
    });

    _renderModulChallenge('daily', filtered);
    _renderModulChallenge('weekly', filtered);
  } catch (err) {
    console.warn('[Modul-Challenges] Laden fehlgeschlagen:', err);
    _renderNoModulChallenge('daily');
    _renderNoModulChallenge('weekly');
  }
}

/**
 * Einfacher CSV-Parser (Komma-getrennt, erste Zeile = Header)
 * Unterstützt gequotete Felder mit Komma.
 */
function parseCSV(text) {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];
  const header = csvSplitLine(lines[0]);
  return lines
    .slice(1)
    .map((line) => {
      const vals = csvSplitLine(line);
      const obj = {};
      header.forEach((h, i) => {
        obj[h.trim()] = (vals[i] || '').trim();
      });
      return obj;
    })
    .filter((row) => Object.values(row).some((v) => v));
}

function csvSplitLine(line) {
  const result = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQ = !inQ;
      continue;
    }
    if (ch === ',' && !inQ) {
      result.push(cur);
      cur = '';
      continue;
    }
    cur += ch;
  }
  result.push(cur);
  return result;
}

/**
 * Rendert eine Modul-Challenge (daily oder weekly).
 * Die Challenge des heutigen Tages / dieser Woche wird durch die ID determiniert.
 */
function _renderModulChallenge(type, rows) {
  const isDaily = type === 'daily';
  const dailyRows = rows.filter(
    (r) =>
      (r.ID || '').toLowerCase().includes('daily') || (r.Typ || '').toLowerCase().includes('daily')
  );
  const weeklyRows = rows.filter(
    (r) =>
      (r.ID || '').toLowerCase().includes('weekly') ||
      (r.Typ || '').toLowerCase().includes('weekly')
  );

  // Fallback: wenn keine Typ-Spalte, alle als daily verwenden (daily) bzw. alternierend (weekly)
  const pool = isDaily
    ? dailyRows.length
      ? dailyRows
      : rows.filter((_, i) => i % 2 === 0)
    : weeklyRows.length
      ? weeklyRows
      : rows.filter((_, i) => i % 2 === 1);

  if (!pool.length) {
    _renderNoModulChallenge(type);
    return;
  }

  // Deterministische Auswahl: Daily per Datum-Seed, Weekly per Woche
  const seed = isDaily ? dateSeed(getTodayStr()) : dateSeed(getWeekKey());
  const row = pool[seed % pool.length];

  // Done-Status prüfen
  const doneKey = isDaily ? getTodayStr() : getWeekKey();
  const doneMap = isDaily ? state.modulDailyDone : state.modulWeeklyDone;
  const isDone = !!doneMap[doneKey];

  const prefix = isDaily ? 'modulDaily' : 'modulWeekly';
  const _todayFmt = (() => {
    const [y, m, d] = getTodayStr().split('-');
    return `${d}.${m}.${y}`;
  })();
  const typeStr = isDaily ? `🌅 Modul Daily — ${_todayFmt}` : `📅 Modul Weekly — ${getWeekKey()}`;

  _setEl(`${prefix}DateLabel`, isDaily ? _todayFmt : getWeekKey(), false);
  _setEl(`${prefix}Title`, row.Titel || row.Title || '–');
  _setEl(`${prefix}Desc`, row.Beschreibung || row.Description || '–');
  _setEl(`${prefix}XpLabel`, row.XP ? rewardLabel(parseInt(row.XP, 10) || 0) : '');

  const card = document.getElementById(`${prefix}ChallengeCard`);
  if (card) card.classList.toggle('done', isDone);

  const doneArea = document.getElementById(`${prefix}DoneArea`);
  const doneMsg = document.getElementById(`${prefix}DoneMsg`);
  if (doneArea) doneArea.style.display = isDone ? 'none' : 'block';
  if (doneMsg) doneMsg.style.display = isDone ? 'flex' : 'none';

  // Code im State cachen (für Bestätigung)
  state._pendingChallenges[`${type}ModulCode`] = row.Code || '';
  state._pendingChallenges[`${type}ModulXP`] = parseInt(row.XP || '0', 10) || 0;
  state._pendingChallenges[`${type}ModulTitle`] = row.Titel || row.Title || '';

  // Zähler aktualisieren
  _updateModulCounter();
}

/** Zeigt "keine Challenge heute/diese Woche" an */
function _renderNoModulChallenge(type) {
  const isDaily = type === 'daily';
  const prefix = isDaily ? 'modulDaily' : 'modulWeekly';
  const msg = isDaily
    ? 'Heute gibt es keine Modul-Daily-Challenge. 🌅'
    : 'Diese Woche gibt es keine Modul-Weekly-Challenge. 📅';

  _setEl(`${prefix}Title`, msg);
  _setEl(`${prefix}Desc`, 'Schau morgen/nächste Woche wieder rein!');
  _setEl(`${prefix}XpLabel`, '');

  const doneArea = document.getElementById(`${prefix}DoneArea`);
  if (doneArea) doneArea.style.display = 'none';
}

/** Aktualisiert die Zähler-Anzeige für Modul-Challenges */
function _updateModulCounter() {
  _setEl('modulDailyCount', String(state.modulDailyCount || 0));
  _setEl('modulWeeklyCount', String(state.modulWeeklyCount || 0));
}

function adminTestModuleChallenges() {
  if (!NLSecurity.isAdmin()) return;
  const sel = document.getElementById('adminModuleTestSelect');
  const newModule = sel ? sel.value : '';
  if (!newModule) {
    showToast('⚠️ Bitte ein Modul auswählen!');
    return;
  }
  if (
    !confirm(
      `Modul dauerhaft zu „${newModule}" wechseln?\n\nDies ändert das Modul des Accounts und die Bestenlisten-Anzeige.`
    )
  )
    return;

  state.module = newModule;
  _adminModuleTest = newModule;
  _adminModuleForScore = newModule;
  saveState();
  render();
  loadModuleChallenges();
  showToast(`✅ Modul dauerhaft geändert: ${newModule}`);
}

function adminResetModuleTest() {
  if (!NLSecurity.isAdmin()) return;
  _adminModuleTest = '';
  const sel = document.getElementById('adminModuleTestSelect');
  if (sel) sel.value = '';
  showToast('↩️ Auswahl zurückgesetzt – Modul des Accounts unverändert');
}

/* 15. PRESTIGE / FONT / THEME */

function applyPrestigeTheme(lvl) {
  const cfg = getPrestigeConfig(lvl);
  document.documentElement.style.setProperty('--prestige-color', cfg.color);
  document.documentElement.style.setProperty('--prestige-glow', cfg.glow);

  // Rainbow-Klasse für Prestige 5+
  document.documentElement.classList.toggle('prestige-rainbow', lvl >= 5);
}

function applyFontCombo(n, save = true) {
  const fc = FONT_COMBOS[n] || FONT_COMBOS[1];
  document.documentElement.style.setProperty('--font-main', fc.main);
  document.documentElement.style.setProperty('--font-accent', fc.accent);
  if (save) {
    state.fontCombo = n;
    saveState();
  }
}

function applyTheme(t) {
  document.documentElement.classList.toggle('light-mode', t === 'light');
}

/* 16. LOGBUCH-EINTRAG HINZUFÜGEN Keine Codes im Logbuch (Spick-Schutz)! */

/**
 * Fügt einen neuen Eintrag ins Logbuch ein.
 * @param {Object} entry - { type, icon, typeLabel, title, reward, desc, ts }
 *   type: 'badge' | 'achievement' | 'rank' | 'prestige' |
 *         'challenge' | 'modul_challenge' | 'office_map'
 */
function addLogbuchEntry(entry) {
  if (!state.logbuch) state.logbuch = [];
  // Global Timeline loggen
  const tlName = state.name || state._lastKnownName || '';
  if (tlName) {
    const xpMatch = String(entry.reward || '').match(/\d+/);
    const xpNum = NLSecurity.num(entry.xp, 0, 1000000, xpMatch ? parseInt(xpMatch[0], 10) : 0);
    const tlEntry = {
      name: tlName,
      xp: xpNum,
      title: entry.title || '',
      label: entry.typeLabel || '',
      type: entry.type || 'misc'
    };
    const doLog = () => {
      if (typeof window.firebaseLogTimeline === 'function') {
        window
          .firebaseLogTimeline(tlEntry)
          .then(() => console.log('[Timeline] ✅ Geloggt:', tlEntry))
          .catch((e) => console.error('[Timeline] ❌ Fehler:', e));
      } else {
        console.warn('[Timeline] firebaseLogTimeline nicht verfügbar');
      }
    };
    if (typeof window.firebaseLogTimeline === 'function') doLog();
    else setTimeout(doLog, 2000);
  } else {
    console.warn(
      '[Timeline] Kein Name — Eintrag nicht geloggt. Entry:',
      entry.typeLabel,
      entry.title
    );
  }
  // Neueste Einträge zuerst
  state.logbuch.unshift({
    type: entry.type || 'misc',
    icon: entry.icon || '📌',
    typeLabel: entry.typeLabel || 'Ereignis',
    title: entry.title || '–',
    reward: entry.reward || '',
    desc: entry.desc || '',
    ts: entry.ts || Date.now()
  });
  // Logbuch auf max. 200 Einträge begrenzen
  if (state.logbuch.length > 200) state.logbuch.length = 200;
}

/* 17. HILFSFUNKTIONEN (benötigt in Part 2A) */


function _setCatStats(id, count, total) {
  const el = document.getElementById(id);
  if (!el) return;
  el.innerHTML = ` <span>${count}</span>/${total}`;
}

/** Setzt den textContent eines Elements sicher */
function _setEl(id, val, isHTML = false) {
  const el = document.getElementById(id);
  if (!el) return;
  if (isHTML) el.innerHTML = val;
  else el.textContent = val;
}

/** Aktueller Datumsstring YYYY-MM-DD */
function getTodayStr() {
  return new Date().toISOString().slice(0, 10);
}

/** Aktueller ISO-Wochenschlüssel YYYY-Www */
function getWeekKey() {
  const d = new Date(),
    day = d.getDay() || 7;
  d.setDate(d.getDate() + 4 - day);
  const y = d.getFullYear();
  const w = Math.ceil(((d - new Date(y, 0, 1)) / 86400000 + 1) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}

/** Deterministischer Hash eines Strings (für Challenge-Auswahl) */
function dateSeed(str) {
  return str.split('').reduce((a, c, i) => a + c.charCodeAt(0) * (i + 1), 0);
}
function stringSeed(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}
function daysBetween(a, b) {
  return Math.round((b - a) / 86400000);
}

/** Prüft ob ein Datum (YYYY-MM-DD) ein Schultag oder Abwesenheitstag ist */
function isSchoolOrAbsenceDay(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  const dow = d.getDay(); // 0 = So, 1 = Mo, …, 6 = Sa
  // Schultagscheck (1=Mo … 5=Fr)
  if (state.schoolDays[dow]) return true;
  // Abwesenheitscheck
  return state.absences.some((abs) => {
    if (!abs.from || !abs.to) return false;
    return dateStr >= abs.from && dateStr <= abs.to;
  });
}

/** Kleines Konfetti nach Code-Einlösung */
function fireSmallConfetti() {
  if (typeof confetti !== 'function') return;
  confetti({
    particleCount: 60,
    spread: 70,
    origin: { y: 0.7 },
    colors: ['#c9a84c', '#e8c96b', '#ffffff', '#7a8aac']
  });
}

/** Großes Konfetti bei Level-Up / Prestige */
function fireBigConfetti() {
  if (typeof confetti !== 'function') return;
  confetti({ particleCount: 140, spread: 100, startVelocity: 40, origin: { y: 0.6 } });
  setTimeout(() => confetti({ particleCount: 80, spread: 120, origin: { y: 0.5 } }), 400);
}

/** 10 XP = 1 Kohle. options.kohle setzt einen beschriebenen Ausnahmesatz. */
function kohleFromXp(xp) {
  const gain = Math.floor(Number(xp) || 0);
  if (gain <= 0) return 0;
  return Math.floor(gain / 10);
}

function rewardLabel(xp, kohle) {
  const coal = kohle === undefined ? kohleFromXp(xp) : kohle;
  const xpText = `+${xp} XP`;
  return coal > 0 ? `${xpText} · +${coal} Kohle` : xpText;
}

function awardXp(xp, options) {
  const opts = options || {};
  const gain = NLSecurity.num(xp, 0, 5000000, 0);
  if (gain <= 0) return { xp: 0, kohle: 0 };
  const coal =
    opts.kohle === undefined ? kohleFromXp(gain) : NLSecurity.num(opts.kohle, 0, 5000000, 0);
  state.xp = Math.min(5000000, (state.xp || 0) + gain);
  state.totalXP = Math.min(5000000, (state.totalXP || 0) + gain);
  state.kohle = Math.min(5000000, (state.kohle || 0) + coal);
  if (typeof window.kioskNoteKohle === 'function') window.kioskNoteKohle(coal);
  if (opts.float !== false) spawnXPFloat(gain, coal);
  return { xp: gain, kohle: coal };
}

function revokeXp(xp, kohle) {
  const loss = NLSecurity.num(xp, 0, 5000000, 0);
  const coal = kohle === undefined ? kohleFromXp(loss) : NLSecurity.num(kohle, 0, 5000000, 0);
  state.xp = Math.max(0, (state.xp || 0) - loss);
  state.totalXP = Math.max(0, (state.totalXP || 0) - loss);
  state.kohle = Math.max(0, (state.kohle || 0) - coal);
  if (typeof window.kioskNoteKohle === 'function') window.kioskNoteKohle(-coal);
}

function shownKohle(entry) {
  if (!entry) return 0;
  if (entry.kohle !== undefined && entry.kohle !== null && entry.kohle !== '') {
    return NLSecurity.num(entry.kohle, 0, 5000000, 0);
  }
  return kohleFromXp(entry.totalXP || entry.xp || 0);
}

/** XP-Float-Animation */
function spawnXPFloat(xp, kohle) {
  const el = document.createElement('div');
  el.className = 'xp-float';
  const coal = kohle === undefined ? kohleFromXp(xp) : kohle;
  el.textContent =
    coal > 0
      ? `+${Number(xp).toLocaleString('de-DE')} XP · +${Number(coal).toLocaleString('de-DE')} Kohle`
      : `+${Number(xp).toLocaleString('de-DE')} XP`;
  el.style.left = window.innerWidth / 2 - 60 + 'px';
  el.style.top = window.innerHeight / 2 - 20 + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1500);
  // Pause-Achievement: erstes Mal XP zwischen 12-13 Uhr
  if (xp > 0 && new Date().getHours() === 12 && state.name) {
    if (!state.unlockedAchievements.some((u) => u.id === 'pause')) {
      state.unlockedAchievements.push({
        id: 'pause',
        name: PAUSE_ACHIEVEMENT.name,
        ts: Date.now()
      });
      addLogbuchEntry({
        type: 'achievement',
        icon: '☕',
        typeLabel: 'Geheimes Achievement',
        title: 'Hast du nicht Pause?',
        reward: '',
        desc: PAUSE_ACHIEVEMENT.desc,
        ts: Date.now()
      });
      saveState();
      setTimeout(() => showAchievementModal(PAUSE_ACHIEVEMENT, PAUSE_ACHIEVEMENT.name), 1200);
    }
  }
}

/** Toast-Nachricht anzeigen */
let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

/* 18. AKTIVEN TITEL BESTIMMEN */

function getActiveTitleText() {
  if (!state.activeTitle) return '';
  const ach = getAchById(state.activeTitle);
  if (!ach?.title) return '';
  return state.gender === 'male' ? ach.title.male : ach.title.female;
}

function formatNameWithTitle(name, titleText, position) {
  const safeName = NLSecurity.esc(name);
  if (!titleText) return safeName;
  const safeTitle = `<span class="lb-title-cell">${NLSecurity.esc(titleText)}</span>`;
  if (position === 'prefix') return `${safeTitle} ${safeName}`;
  if (position === 'suffix') return `${safeName} ${safeTitle}`;
  return safeName;
}

/* 19. AKTUELLEN / NÄCHSTEN RANG BESTIMMEN */

function getCurrentRank() {
  const RANKS = getCurrentRanksArr();
  let c = RANKS[0];
  for (const r of RANKS) {
    if (state.xp >= r.xp) c = r;
  }
  return c;
}
function getNextRank() {
  return getCurrentRanksArr().find((r) => r.xp > state.xp) || null;
}

/* 20. MODUL-ABKÜRZUNG */

const MODULE_ABBR = {
  'Personal & Organisation': 'P&O',
  Finanzen: 'F',
  'Recht & Ordnung': 'R&O',
  Leistungsverwaltung: 'LV',
  Digital: 'D'
};
function getModuleAbbr(moduleName) {
  return MODULE_ABBR[moduleName] || moduleName || '–';
}

/* 21. DOM READY */

document.addEventListener('DOMContentLoaded', () => {
  document.addEventListener('click', (ev) => {
    const card = ev.target.closest('[data-reset-badge]');
    if (!card || !NLSecurity.isAdmin()) return;
    adminResetBadge(
      card.getAttribute('data-reset-badge'),
      Number(card.getAttribute('data-reset-xp')) || 0
    );
  });

  // Enter im Onboarding-Name-Feld
  document.getElementById('nameInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') obSubmitName();
  });

  // Globaler Keyboard-Handler (Modals + Intro)
  document.addEventListener('keydown', handleModalKeys);

  init();
});

/* 22. HAUPTRENDER-FUNKTION */

function render() {
  const rank = getCurrentRank();
  const nextRank = getNextRank();
  const pc = getPrestigeConfig(state.prestige);

  // Header
  _setEl('headerName', state.name || '–');
  _setEl('headerRank', `${rank.icon} ${rank.name}`);

  const titleText = getActiveTitleText();
  const pill = document.getElementById('headerTitlePill');
  if (pill) {
    if (titleText) {
      pill.style.display = '';
      pill.textContent = titleText;
      const ach = getAchById(state.activeTitle);
      const pos = ach?.title?.position || 'suffix';
      // Prefix: Pill vor Name (order:-1), Suffix: Pill nach Name (order:1)
      pill.style.order = pos === 'prefix' ? '-1' : '1';
    } else {
      pill.style.display = 'none';
    }
  }

  const plb = document.getElementById('prestigeLvlBadge');
  if (plb) {
    plb.textContent = state.prestige > 0 ? PLB_LABELS[state.prestige] : '–';
    plb.className = `plb plb-${state.prestige}`;
    plb.setAttribute('data-tip', `Prestige Level: ${state.prestige} – ${pc.name}`);
  }
  const mlb = document.getElementById('moduleBadge');
  if (mlb) {
    const abbr =
      typeof getModuleAbbr === 'function' ? getModuleAbbr(state.module) : state.module || '–';
    mlb.textContent = abbr && abbr !== state.module ? abbr : state.module ? abbr : '–';
    mlb.setAttribute('data-tip', state.module || 'Kein Modul ausgewählt');
  }

  const picCircle = document.getElementById('profilePicCircle');
  if (picCircle) {
    if (typeof renderAvatar === 'function') renderAvatar(picCircle, state.avatar);
    else NLSecurity.fillPic(picCircle, state.profilePic);
  }
  if (typeof updateKioskTabLabel === 'function') updateKioskTabLabel();

  // XP & Fortschritt
  _setEl('xpDisplay', (state.xp || 0).toLocaleString('de-DE'));
  _setEl('kohleDisplay', (state.kohle || 0).toLocaleString('de-DE'));

  const xpTotalSub = document.getElementById('xpTotalSub');
  if (xpTotalSub) {
    xpTotalSub.style.display = state.prestige > 0 ? 'block' : 'none';
    _setEl('xpTotalDisplay', (state.totalXP || state.xp).toLocaleString('de-DE'));
  }

  if (nextRank) {
    const prevXP = rank.xp;
    const needed = nextRank.xp - prevXP;
    const have = state.xp - prevXP;
    const pct = Math.min(100, Math.max(0, Math.round((have / needed) * 100)));
    const remain = (nextRank.xp - state.xp).toLocaleString('de-DE');
    _setEl('xpNext', '', true);
    document.getElementById('xpNext').innerHTML =
      `Noch <strong>${remain} XP</strong> bis ${nextRank.icon} ${nextRank.name}`;
    const pf = document.getElementById('progFill');
    if (pf) pf.style.width = pct + '%';
    _setEl('progPct', pct + '%');
    const pBtnWrap = document.getElementById('prestigeBtnWrap');
    if (pBtnWrap) pBtnWrap.style.display = 'none';
  } else {
    _setEl('xpNext', '🏆 Maximaler Rang erreicht!');
    const pf = document.getElementById('progFill');
    if (pf) pf.style.width = '100%';
    _setEl('progPct', '100%');
    const pBtnWrap = document.getElementById('prestigeBtnWrap');
    if (pBtnWrap) {
      pBtnWrap.style.display = state.prestige < PRESTIGE_CONFIG.length - 1 ? 'block' : 'none';
    }
  }

  const presDisp = document.getElementById('prestigeDisplay');
  if (presDisp) {
    presDisp.style.display = state.prestige > 0 ? 'flex' : 'none';
    _setEl('prestigeIconBig', pc.icon);
    _setEl('prestigeLevelName', pc.label);
  }

  // Alle Teilrender
  renderStreak();
  updateActivityBar();
  renderRankList();
  renderChallenges();
  renderOfficeMap();
  renderLogbuch();
  renderVitrine();
  applyPrestigeTheme(state.prestige);
}

/* 23. STREAK RENDERN */

function renderStreak() {
  const sf = state.streakFactor || 0;

  let sfClass = `sf-${Math.min(sf, 9)}`;
  if (sf >= 20) sfClass = 'sf-ultra';
  else if (sf >= 10) sfClass = 'sf-boss';

  const flame = document.getElementById('streakFlame');
  if (flame) flame.className = `streak-flame ${sfClass}${state.streakFrozen ? ' frozen' : ''}`;

  const countOver = document.getElementById('streakCountOver');
  if (countOver) {
    countOver.textContent = sf;
    countOver.style.fontSize =
      sf >= 20 ? '1.4rem' : sf >= 10 ? '1.2rem' : sf >= 5 ? '1rem' : '0.85rem';
  }

  const total = state.streakCount || 0;
  _setEl('streakDaysLabel', `${total} Challenge${total === 1 ? '' : 's'} erledigt`);

  let factorLabel;
  if (sf === 0) factorLabel = 'Streak: 0 — fang an!';
  else if (sf >= 20) factorLabel = `🔥 Ultra-Streak: ${sf}! Absoluter Wahnsinn!`;
  else if (sf >= 10) factorLabel = `🌋 Boss-Streak: ${sf}! Du bist auf Feuer!`;
  else factorLabel = `Streak: ${sf} — weiter so!`;
  _setEl('streakFactorLabel', factorLabel);
  _setEl('streakRecordLabel', String(state.streakMax || 0));

  const freezesEl = document.getElementById('streakFreezes');
  if (freezesEl) {
    const tot = state.streakTotalFreezes || 3;
    const rem = Math.max(0, tot - (state.streakFreezesUsed || 0));
    let html = '';
    for (let i = 0; i < tot; i++) {
      html += `<span class="freeze-icon${i >= rem ? ' used' : ''}">🧊</span>`;
    }
    html += `<span class="sinfo-freeze-label" style="font-size:0.72rem;color:var(--text-muted);margin-left:4px">${rem}/${tot} Freeze${rem !== 1 ? 's' : ''}</span>`;
    freezesEl.innerHTML = html;
  }
}

/* 24. RANG-LISTE RENDERN — Kompetenzsammler/in zweizeilig */

function renderRankList() {
  const RANKS = getCurrentRanksArr();
  const cur = getCurrentRank();

  const html = RANKS.map((r) => {
    const isActive = r.level === cur.level;
    const isLocked = r.xp > state.xp;

    let displayName = r.name;

    // Zweizeilige Darstellung für Kompetenzsammler/in
    if (r.name === 'Kompetenzsammlerin') displayName = 'Kompetenz-<br>sammlerin';
    if (r.name === 'Kompetenzsammler') displayName = 'Kompetenz-<br>sammler';

    // Zweizeilige Darstellung für Verwaltungsmeister/in
    if (r.name === 'Verwaltungsmeisterin' || r.name === 'Verwaltungsmeiterin')
      displayName = 'Verwaltungs-<br>meisterin';
    if (r.name === 'Verwaltungsmeister' || r.name === 'Verwaltungsmeiter')
      displayName = 'Verwaltungs-<br>meister';
    if (r.name === 'Behördenveteranin') displayName = 'Behörden-<br>veteranin';
    if (r.name === 'Behördenveteran') displayName = 'Behörden-<br>veteran';

    return `<div class="rank-item${isActive ? ' active' : ''}${isLocked ? ' locked' : ''}">
      <div class="rank-icon">${r.icon}</div>
      <div class="rank-info">
        <div class="rank-name">${displayName}</div>
        <div class="rank-xp">${r.xp.toLocaleString('de-DE')} XP</div>
      </div>
      ${isActive ? '<div class="rank-check">✓</div>' : ''}
    </div>`;
  }).join('');

  _setEl('rankList', html, true);
}

/* 25. CHALLENGES RENDERN */

function renderChallenges() {
  const today = getTodayStr();
  const weekKey = getWeekKey();

  // Datumsformatierung

  // Formatiert "2026-04-10" → "10.04.2026"
  function formatDailyLabel(iso) {
    const [y, m, d] = iso.split('-');
    return `${d}.${m}.${y}`;
  }

  // Formatiert "2026-W15" → "KW15 2026"
  function formatWeekLabel(wk) {
    // wk = "2026-W15"
    const match = wk.match(/^(\d{4})-W(\d+)$/);
    if (!match) return wk;
    return `KW${parseInt(match[2], 10)} ${match[1]}`;
  }

  // Persönliche Daily
  const dailyIdx = dateSeed(today) % DAILY_CHALLENGES.length;
  const daily = DAILY_CHALLENGES[dailyIdx];
  const dailyDone = !!state.dailyDone[today];

  _setEl('dailyDateLabel', formatDailyLabel(today));
  _setEl('dailyTitle', daily.title);
  _setEl('dailyDesc', daily.desc);
  _setEl('dailyXpLabel', rewardLabel(DAILY_XP));

  const dCard = document.getElementById('dailyChallengeCard');
  if (dCard) dCard.classList.toggle('done', dailyDone);
  _toggleDoneArea('dailyDoneArea', 'dailyDoneMsg', dailyDone);

  // Persönliche Weekly
  const weeklyIdx = dateSeed(weekKey) % WEEKLY_CHALLENGES.length;
  const weekly = WEEKLY_CHALLENGES[weeklyIdx];
  const weeklyDone = !!state.weeklyDone[weekKey];

  _setEl('weekLabel', formatWeekLabel(weekKey));
  _setEl('weeklyTitle', weekly.title);
  _setEl('weeklyDesc', weekly.desc);
  _setEl('weeklyXpLabel', `${rewardLabel(WEEKLY_XP)} + Abzeichen`);

  const wCard = document.getElementById('weeklyChallengeCard');
  if (wCard) wCard.classList.toggle('done', weeklyDone);
  _toggleDoneArea('weeklyDoneArea', 'weeklyDoneMsg', weeklyDone);

  // Modul-Challenges Labels & Zähler
  _setEl('modulDailyDateLabel', formatDailyLabel(today));
  _setEl('modulWeekLabel', formatWeekLabel(weekKey));
  _updateModulCounter();
}

function _toggleDoneArea(areaId, msgId, isDone) {
  const area = document.getElementById(areaId);
  const msg = document.getElementById(msgId);
  if (area) area.style.display = isDone ? 'none' : 'block';
  if (msg) msg.style.display = isDone ? 'flex' : 'none';
}

/* 26. OFFICE MAP RENDERN */

function renderOfficeMap() {
  const today = getTodayStr();
  const isDone = state.officeMapLastDate === today;

  const doneMsg = document.getElementById('officeMapDoneMsg');
  const btnWrap = document.getElementById('officeMapBtnWrap');
  const streakEl = document.getElementById('officeMapStreak');

  if (doneMsg) doneMsg.style.display = isDone ? 'block' : 'none';
  if (btnWrap) btnWrap.style.display = isDone ? 'none' : 'block';
  if (streakEl) {
    const s = state.officeMapStreak || 0;
    streakEl.style.display = s > 0 ? 'flex' : 'none';
    _setEl('officeMapStreakVal', String(s));
  }
}

/* 27. OFFICE MAP CHECK-IN */

function checkInOfficeMap() {
  const today = getTodayStr();
  if (state.officeMapLastDate === today) {
    showToast('✅ Du hast heute schon eingecheckt!');
    return;
  }

  // Streak berechnen
  if (state.officeMapLastDate) {
    const lastD = new Date(state.officeMapLastDate + 'T12:00:00');
    const todayD = new Date(today + 'T12:00:00');
    const diff = daysBetween(lastD, todayD);
    let gapOk = true;
    for (let i = 1; i < diff; i++) {
      const d = new Date(lastD);
      d.setDate(d.getDate() + i);
      const dow = d.getDay();
      if (dow === 0 || dow === 6) continue; // Wochenende
      if (isSchoolOrAbsenceDay(d.toISOString().slice(0, 10))) continue;
      gapOk = false;
      break;
    }
    state.officeMapStreak = gapOk && diff <= 7 ? (state.officeMapStreak || 0) + 1 : 1;
  } else {
    state.officeMapStreak = 1;
  }

  state.officeMapLastDate = today;
  state.officeMapTotal = (state.officeMapTotal || 0) + 1;
  state.officeMapStreakMax = Math.max(state.officeMapStreakMax || 0, state.officeMapStreak);

  // +50 XP
  const xpGain = 50;
  const gained = awardXp(xpGain);

  addLogbuchEntry({
    type: 'office_map',
    icon: '📍',
    typeLabel: 'Office Map',
    title: 'Office Map Check-in',
    reward: rewardLabel(gained.xp, gained.kohle),
    desc: `Streak: ${state.officeMapStreak} Tag(e) in Folge`,
    ts: Date.now()
  });

  const newAchs = checkAchievements();
  const gainedRanks = checkRankUp();
  saveState();
  renderOfficeMap();
  renderStreak();
  _setEl('xpDisplay', state.xp.toLocaleString('de-DE'));
  _setEl('kohleDisplay', (state.kohle || 0).toLocaleString('de-DE'));
  scheduleModals(gainedRanks, newAchs);
  showToast(
    `📍 Eingecheckt! ${rewardLabel(xpGain, kohleFromXp(xpGain))} (Streak: ${state.officeMapStreak})`
  );
}

/* 28. ACTIVITY BAR */

function updateActivityBar() {
  const pos = Math.max(0, Math.min(40, state.activityPos || 20));
  const pct = (pos / 40) * 100;
  const pointer = document.getElementById('actPointer');
  if (pointer) pointer.style.left = pct + '%';
}

function pulseActivityBar(dir) {
  const bar = document.getElementById('activityBar');
  if (!bar) return;
  bar.classList.remove('pulse-hot', 'pulse-cold');
  void bar.offsetWidth;
  bar.classList.add(dir === 'hot' ? 'pulse-hot' : 'pulse-cold');
}

/* 29. PROCESSHISTORY — Streak & Activity beim Start prüfen */

let _lastRank = null;

function processHistory() {
  _lastRank = getCurrentRank();
  const today = getTodayStr();

  if (!state.activityLastProcessed) {
    state.activityLastProcessed = today;
    saveState();
    return;
  }
  if (state.activityLastProcessed === today) return;

  const lastD = new Date(state.activityLastProcessed + 'T12:00:00');
  const todayD = new Date(today + 'T12:00:00');
  const diff = Math.min(120, Math.max(0, daysBetween(lastD, todayD)));

  for (let i = 1; i <= diff; i++) {
    const d = new Date(lastD);
    d.setDate(d.getDate() + i);
    const ds = d.toISOString().slice(0, 10);
    const dow = d.getDay();
    if (dow === 0 || dow === 6) continue;

    if (isSchoolOrAbsenceDay(ds)) {
      state.activityPos = Math.max(0, (state.activityPos || 20) - 1);
      continue;
    }

    const wasDone = !!state.dailyDone[ds];
    if (wasDone) {
      state.activityConsecutive = (state.activityConsecutive || 0) + 1;
      state.activityPos = Math.min(
        40,
        (state.activityPos || 20) + (state.activityConsecutive >= 3 ? 2 : 1)
      );
    } else {
      // Verpasster Werktag → Streak prüfen
      if (state.streakFactor > 0) {
        const freezeAvail = (state.streakFreezesUsed || 0) < (state.streakTotalFreezes || 3);
        if (freezeAvail && !state.streakFrozen) {
          state.streakFrozen = true;
          state.streakFreezesUsed = (state.streakFreezesUsed || 0) + 1;
        } else {
          state.streakFactor = 0;
          state.streakFrozen = false;
          state.activityConsecutive = 0;
        }
      }
      state.activityConsecutive = 0;
      state.activityPos = Math.max(0, (state.activityPos || 20) - 2);
    }
  }

  // Freeze zurücksetzen wenn heute erledigt
  if (state.dailyDone[today] && state.streakFrozen) state.streakFrozen = false;

  state.activityLastProcessed = today;
  saveState();
}

/* 30. ACHIEVEMENTS PRÜFEN */

function checkAchievements() {
  const newAchs = [];

  ACHIEVEMENTS.forEach((ach) => {
    if (ach.id === 'eigenlob') return;
    if (state.unlockedAchievements.some((u) => u.id === ach.id)) return;
    if (!ach.check || !ach.check(state)) return;

    const ts = Date.now();
    state.unlockedAchievements.push({ id: ach.id, ts });

    let rewardText = ach.bonus || 'Freigeschaltet';
    if (ach.xp > 0) {
      const gained = awardXp(ach.xp, { float: false });
      rewardText = rewardLabel(gained.xp, gained.kohle);
    }
    if (ach.bonus?.includes('Streak Freeze')) {
      state.streakTotalFreezes = (state.streakTotalFreezes || 3) + 1;
    }
    if (ach.bonus?.includes('Activity')) {
      state.activityPos = Math.min(40, (state.activityPos || 20) + 5);
    }

    addLogbuchEntry({
      type: 'achievement',
      icon: ach.emoji,
      typeLabel: 'Achievement',
      title: ach.name,
      reward: rewardText,
      desc: ach.desc,
      ts
    });
    newAchs.push(ach);
  });

  // Secret Achievement: alle Wochentage als Schultag
  if (Object.values(state.schoolDays).every(Boolean)) {
    const secId = SECRET_ACHIEVEMENT.id;
    if (!state.unlockedAchievements.some((u) => u.id === secId)) {
      state.unlockedAchievements.push({ id: secId, ts: Date.now() });
      addLogbuchEntry({
        type: 'achievement',
        icon: '😅',
        typeLabel: 'Geheimes Achievement',
        title: 'Erwischt!',
        reward: '',
        desc: SECRET_ACHIEVEMENT.desc,
        ts: Date.now()
      });
      newAchs.push(SECRET_ACHIEVEMENT);
    }
  }
  return newAchs;
}

/** Prüft ob ein Rang-Aufstieg stattgefunden hat — gibt neue Ränge zurück */
function checkRankUp() {
  const RANKS = getCurrentRanksArr();
  const prevLvl = _lastRank?.level || 1;
  const curRank = getCurrentRank();

  if (curRank.level <= prevLvl) return [];

  const gained = RANKS.filter((r) => r.level > prevLvl && r.level <= curRank.level);
  gained.forEach((r) => {
    addLogbuchEntry({
      type: 'rank',
      icon: r.icon,
      typeLabel: 'Rang-Aufstieg',
      title: r.name,
      reward: `ab ${r.xp.toLocaleString('de-DE')} XP`,
      desc: `Rang ${r.level} erreicht!`,
      ts: Date.now()
    });
  });
  _lastRank = curRank;
  return gained;
}

/* 31. CODE EINLÖSEN */

let _eyeInterval = null;

function redeemCode() {
  const input = document.getElementById('codeInput');
  const raw = (input?.value || '').trim();
  const fb = document.getElementById('codeFeedback');
  if (!raw) {
    showToast('⚠️ Bitte einen Code eingeben.');
    return;
  }
  if (/^NL[A-F0-9]{8}$/i.test(raw)) {
    redeemPersonalCode(raw, fb, input);
    return;
  }

  const upper = raw.toUpperCase();
  const adminOk = NLSecurity.isAdmin();

  // Prestige-Pending prüfen
  if (state.xp >= MAX_XP && state.prestige < PRESTIGE_CONFIG.length - 1 && !adminOk) {
    openModal('prestigePendingModal');
    return;
  }

  const adminUnlock = NLSecurity.tryAdminCode(raw);
  if (adminUnlock) {
    openAdminPanel();
    if (input) input.value = '';
    return;
  }

  // Persönliche Challenge-Codes
  if (raw.startsWith('DLY-')) {
    _handleDailyChallengeCode(raw, fb, input);
    return;
  }
  if (raw.startsWith('WKL-')) {
    _handleWeeklyChallengeCode(raw, fb, input);
    return;
  }

  // Modul-Challenge Codes (aus CSV)
  const _pc = state._pendingChallenges || {};
  if (_pc.dailyModulCode && raw === _pc.dailyModulCode) {
    _completeModulChallengeByCode('daily', fb, input);
    return;
  }
  if (_pc.weeklyModulCode && raw === _pc.weeklyModulCode) {
    _completeModulChallengeByCode('weekly', fb, input);
    return;
  }

  // Easter-Egg Codes
  const upperHash = NLSecurity.sha256(upper);
  if (ABZ_CODE_HASHES.includes(upperHash)) {
    _unlockEasterBadge('abzftw', fb);
    if (input) input.value = '';
    return;
  }
  if (STALKER_CODE_HASHES.includes(upperHash)) {
    _unlockEasterBadge('stalker', fb);
    if (input) input.value = '';
    return;
  }
  // Spezial-Badge-Sammelcodes prüfen
  const inputHash = NLSecurity.sha256(raw);
  for (const sb of SPECIAL_BADGES) {
    if (sb.codes.includes(inputHash)) {
      _handleSpecialBadgeCode(sb, inputHash, fb, input);
      return;
    }
  }

  // Dynamische Codes
  if (upper === 'LVL') {
    _redeemLvlCode(fb, input);
    return;
  }
  if (upper === 'PRESTIGE') {
    _redeemPrestigeCode(fb, input);
    return;
  }

  // Admin-definierte Perma-/Einmalcodes (via ABZeichen-Zahnrad gesetzt)
  const overrideMatch = tryBadgeOverrideCode(raw);
  if (overrideMatch) {
    redeemBadgeOverrideMatch(overrideMatch, fb, input);
    return;
  }

  // Statische CODES
  const hash = inputHash;
  const found = CODES.find((c) => c.hash === hash && (!c.adminOnly || adminOk));

  if (!found) {
    _showCodeFeedback(fb, 'error', '❌ Unbekannter Code. Bitte überprüfe die Eingabe.');
    return;
  }
  if (state.usedCodes.some((c) => c.hash === hash)) {
    _showCodeFeedback(fb, 'error', '⚠️ Diesen Code hast du bereits eingelöst!');
    return;
  }

  processCode(found, input, fb);
}

function processCode(found, input, fb) {
  state.usedCodes.push({ hash: found.hash, ts: Date.now() });
  const gained = awardXp(found.xp);

  if (found.badge) {
    const badgeName =
      found.badge.nameFemale && state.gender === 'female'
        ? found.badge.nameFemale
        : found.badge.name;
    const alreadyHas = state.unlockedBadges.some(
      (b) => b.name === found.badge.name || b.name === (found.badge.nameFemale || '')
    );
    if (!alreadyHas) {
      const ts = Date.now();
      state.unlockedBadges.push({
        emoji: found.badge.emoji,
        name: badgeName,
        desc: found.badge.desc,
        ts
      });
      addLogbuchEntry({
        type: 'badge',
        icon: found.badge.emoji,
        typeLabel: 'Abzeichen',
        title: badgeName,
        reward: rewardLabel(gained.xp, gained.kohle),
        desc: found.badge.desc,
        ts
      });
    }
  }

  if (found.adminOnly) {
    state.adminCodeXP = (state.adminCodeXP || 0) + gained.xp;
    state.adminCodeKohle = (state.adminCodeKohle || 0) + gained.kohle;
    if (found.badge) state.adminCodeBadges.push(found.badge.name);
  }

  if (!(found.badge && !found.adminOnly)) {
    _showCodeFeedback(fb, 'success', `${found.msg} ${rewardLabel(gained.xp, gained.kohle)}`.trim());
  }
  if (input) input.value = '';

  const newAchs = checkAchievements();
  const gainedRanks = checkRankUp();
  saveState();
  render();
  // Badge-Popup vor Achievements und Rang-Aufstieg einreihen
  if (found.badge && !found.adminOnly) {
    _modalQueue.push({
      type: 'badge',
      badge: {
        emoji: found.badge.emoji,
        name: found.badge.name,
        desc: found.badge.desc,
        xp: gained.xp,
        kohle: gained.kohle
      }
    });
  }
  scheduleModals(gainedRanks, newAchs);
  if (!_modalBusy) processModalQueue();
}

function _completeModulChallengeByCode(type, fb, input) {
  const isDaily = type === 'daily';
  const doneKey = isDaily ? getTodayStr() : getWeekKey();
  const doneMap = isDaily ? state.modulDailyDone : state.modulWeeklyDone;
  if (doneMap[doneKey]) {
    _showCodeFeedback(fb, 'error', `⚠️ Modul-${isDaily ? 'Daily' : 'Weekly'} bereits erledigt!`);
    return;
  }
  const xpGain =
    parseInt(
      (state._pendingChallenges || {})[isDaily ? 'dailyModulXP' : 'weeklyModulXP'] || '0',
      10
    ) || 0;
  const title =
    (state._pendingChallenges || {})[isDaily ? 'dailyModulTitle' : 'weeklyModulTitle'] ||
    'Modul-Challenge';

  doneMap[doneKey] = true;
  if (isDaily) state.modulDailyCount = (state.modulDailyCount || 0) + 1;
  else state.modulWeeklyCount = (state.modulWeeklyCount || 0) + 1;

  const gained = awardXp(xpGain);
  if (input) input.value = '';

  addLogbuchEntry({
    type: 'challenge',
    icon: isDaily ? '🌅' : '📅',
    typeLabel: isDaily ? 'Modul Daily Challenge' : 'Modul Weekly Challenge',
    title,
    reward: rewardLabel(gained.xp, gained.kohle),
    desc: 'Modul-Challenge per Code bestätigt.',
    ts: Date.now()
  });

  _showCodeFeedback(
    fb,
    'success',
    `✅ Modul-${isDaily ? 'Daily' : 'Weekly'} erledigt! ${rewardLabel(gained.xp, gained.kohle)}`
  );
  const newAchs = checkAchievements(),
    gainedRanks = checkRankUp();
  saveState();
  render();
  syncChallengesFromSheets();
  scheduleModals(gainedRanks, newAchs);
}

function _handleDailyChallengeCode(raw, fb, input) {
  const today = getTodayStr();
  if (state.dailyDone[today]) {
    _showCodeFeedback(fb, 'error', '⚠️ Daily Challenge heute bereits eingelöst!');
    return;
  }
  if (raw !== generatePersonalChallengeCode('daily')) {
    _showCodeFeedback(fb, 'error', '❌ Ungültiger Challenge-Code.');
    return;
  }

  state.dailyDone[today] = true;
  state.streakCount = (state.streakCount || 0) + 1;
  state.streakFactor = (state.streakFactor || 0) + 1;
  state.streakMax = Math.max(state.streakMax || 0, state.streakFactor);
  state.streakFrozen = false;
  state.activityConsecutive = (state.activityConsecutive || 0) + 1;
  state.activityPos = Math.min(
    40,
    (state.activityPos || 20) + (state.activityConsecutive >= 3 ? 2 : 1)
  );
  pulseActivityBar('hot');
  const gained = awardXp(DAILY_XP);

  addLogbuchEntry({
    type: 'challenge',
    icon: '🌅',
    typeLabel: 'Persönliche Daily Challenge',
    title: DAILY_CHALLENGES[dateSeed(today) % DAILY_CHALLENGES.length].title,
    reward: rewardLabel(gained.xp, gained.kohle),
    desc: 'Daily Challenge erledigt!',
    ts: Date.now()
  });

  if (input) input.value = '';
  _showCodeFeedback(
    fb,
    'success',
    `✅ Daily Challenge erledigt! ${rewardLabel(gained.xp, gained.kohle)} 🔥`
  );
  const newAchs = checkAchievements(),
    gainedRanks = checkRankUp();
  saveState();
  render();
  scheduleModals(gainedRanks, newAchs);
}

function _handleSpecialBadgeCode(sb, hash, fb, input) {
  const progress = state.specialBadgeProgress || {};
  const found = progress[sb.id] || [];

  if (found.includes(hash)) {
    _showCodeFeedback(fb, 'error', '⚠️ Diesen Code hast du bereits eingelöst!');
    return;
  }

  found.push(hash);
  progress[sb.id] = found;
  state.specialBadgeProgress = progress;

  const count = found.length;
  const total = sb.codes.length;

  if (count < total) {
    _showCodeFeedback(fb, 'success', `🔍 Code gefunden! ${count}/${total} – weitersuchen!`);
    saveState();
    render();
    renderBadges();
    if (input) input.value = '';
    return;
  }

  const gender = state.gender;
  const name = gender === 'female' ? sb.nameFemale || sb.nameMale : sb.nameMale;

  if (!state.unlockedBadges.some((b) => b.name === name)) {
    const ts = Date.now();
    state.unlockedBadges.push({ emoji: sb.emoji, name, desc: sb.desc, ts });
    const gained = awardXp(sb.xp);
    addLogbuchEntry({
      type: 'badge',
      icon: sb.emoji,
      typeLabel: 'Abzeichen',
      title: name,
      reward: rewardLabel(gained.xp, gained.kohle),
      desc: sb.desc,
      ts
    });
  }

  _showCodeFeedback(fb, 'success', `🎉 ${sb.emoji} „${name}" freigeschaltet!`);
  const newAchs = checkAchievements();
  const gainedRanks = checkRankUp();
  saveState();
  render();
  _modalQueue.push({ type: 'badge', badge: { emoji: sb.emoji, name, desc: sb.desc, xp: sb.xp } });
  scheduleModals(gainedRanks, newAchs);
  if (!_modalBusy) processModalQueue();
  if (input) input.value = '';
}

function _handleWeeklyChallengeCode(raw, fb, input) {
  const weekKey = getWeekKey();
  if (state.weeklyDone[weekKey]) {
    _showCodeFeedback(fb, 'error', '⚠️ Weekly Challenge diese Woche bereits eingelöst!');
    return;
  }
  if (raw !== generatePersonalChallengeCode('weekly')) {
    _showCodeFeedback(fb, 'error', '❌ Ungültiger Challenge-Code.');
    return;
  }

  const wIdx = dateSeed(weekKey) % WEEKLY_CHALLENGES.length;
  const weekly = WEEKLY_CHALLENGES[wIdx];
  state.weeklyDone[weekKey] = true;

  if (weekly.badge && !state.unlockedBadges.some((b) => b.name === weekly.badge.name)) {
    const ts = Date.now();
    state.unlockedBadges.push({
      emoji: weekly.badge.emoji,
      name: weekly.badge.name,
      desc: weekly.badge.desc,
      ts
    });
    addLogbuchEntry({
      type: 'badge',
      icon: weekly.badge.emoji,
      typeLabel: 'Wöchentliches Abzeichen',
      title: weekly.badge.name,
      reward: '+Badge',
      desc: weekly.badge.desc,
      ts
    });
  }

  const gained = awardXp(WEEKLY_XP);
  pulseActivityBar('hot');

  addLogbuchEntry({
    type: 'challenge',
    icon: '📅',
    typeLabel: 'Persönliche Weekly Challenge',
    title: weekly.title,
    reward: rewardLabel(gained.xp, gained.kohle),
    desc: 'Weekly Challenge erledigt!',
    ts: Date.now()
  });

  if (input) input.value = '';
  _showCodeFeedback(
    fb,
    'success',
    `✅ Weekly erledigt! ${rewardLabel(gained.xp, gained.kohle)} + Abzeichen 🎉`
  );
  const newAchs = checkAchievements(),
    gainedRanks = checkRankUp();
  saveState();
  render();
  scheduleModals(gainedRanks, newAchs);
}

function generatePersonalChallengeCode(type) {
  const nh = stringSeed(state.name).toString(36).toUpperCase().slice(0, 4);
  if (type === 'daily') {
    const t = getTodayStr();
    return `DLY-${t}-${nh}-${dateSeed(t) % DAILY_CHALLENGES.length}`;
  }
  const w = getWeekKey();
  return `WKL-${w}-${nh}-${dateSeed(w) % WEEKLY_CHALLENGES.length}`;
}

function _redeemLvlCode(fb, input) {
  const adminOk = NLSecurity.isAdmin();
  if (!adminOk) {
    _showCodeFeedback(fb, 'error', '❌ Unbekannter Code. Bitte überprüfe die Eingabe.');
    if (input) input.value = '';
    return;
  }
  const next = getNextRank();
  if (!next) {
    _showCodeFeedback(fb, 'error', '⚠️ Du bist bereits auf dem Maximal-Rang!');
    if (input) input.value = '';
    return;
  }
  const xp = Math.max(1, next.xp - state.xp);
  const gained = awardXp(xp);
  if (input) input.value = '';
  _showCodeFeedback(
    fb,
    'success',
    `⚡ ${rewardLabel(gained.xp, gained.kohle)}! Nächster Rang erreicht!`
  );
  const newAchs = checkAchievements(),
    gainedRanks = checkRankUp();
  saveState();
  render();
  scheduleModals(gainedRanks, newAchs);
}

function _redeemPrestigeCode(fb, input) {
  const adminOk = NLSecurity.isAdmin();
  if (!adminOk) {
    _showCodeFeedback(fb, 'error', '❌ Unbekannter Code. Bitte überprüfe die Eingabe.');
    if (input) input.value = '';
    return;
  }
  const needed = Math.max(0, MAX_XP - state.xp);
  if (needed <= 0) {
    _showCodeFeedback(fb, 'error', '⚠️ Du bist bereits auf dem Maximal-XP-Stand!');
    if (input) input.value = '';
    return;
  }
  const gained = awardXp(needed);
  if (input) input.value = '';
  _showCodeFeedback(
    fb,
    'success',
    `✨ ${rewardLabel(gained.xp, gained.kohle)} Prestige-Boost! Jetzt aufsteigen!`
  );
  const newAchs = checkAchievements(),
    gainedRanks = checkRankUp();
  saveState();
  render();
  scheduleModals(gainedRanks, newAchs);
}

function _unlockEasterBadge(id, fb) {
  const eb = EASTER_BADGES.find((b) => b.id === id);
  if (!eb || state.unlockedBadges.some((b) => b.name === eb.name)) return;
  const ts = Date.now();
  state.unlockedBadges.push({ emoji: eb.emoji, name: eb.name, desc: eb.desc, ts });
  const gained = eb.xp > 0 ? awardXp(eb.xp) : { xp: 0, kohle: 0 };
  addLogbuchEntry({
    type: 'badge',
    icon: eb.emoji,
    typeLabel: 'Easter-Egg-Abzeichen',
    title: eb.name,
    reward: gained.xp > 0 ? rewardLabel(gained.xp, gained.kohle) : 'Freigeschaltet',
    desc: eb.desc,
    ts
  });
  if (fb) _showCodeFeedback(fb, 'success', `${eb.emoji} Easter Egg: ${eb.name}!`);
  const newAchs = checkAchievements(),
    gainedRanks = checkRankUp();
  saveState();
  render();
  // Badge-Popup in die Warteschlange
  _modalQueue.push({
    type: 'badge',
    badge: { emoji: eb.emoji, name: eb.name, desc: eb.desc, xp: eb.xp }
  });
  scheduleModals(gainedRanks, newAchs);
  if (!_modalBusy) processModalQueue();
}

function _showCodeFeedback(fb, type, msg) {
  if (!fb) return;
  fb.className = `code-feedback ${type}`;
  fb.textContent = msg;
  fb.style.display = 'block';
  setTimeout(() => {
    if (fb) fb.style.display = 'none';
  }, 4200);
}

function toggleCodeVisibility() {
  const input = document.getElementById('codeInput');
  const countdown = document.getElementById('eyeCountdown');
  const timer = document.getElementById('eyeTimer');
  const eyeBtn = document.getElementById('eyeBtn');
  if (!input) return;

  if (input.type === 'password') {
    input.type = 'text';
    if (eyeBtn) eyeBtn.textContent = '🙈';
    if (countdown) countdown.classList.add('visible');
    let t = 10;
    if (timer) timer.textContent = t;
    clearInterval(_eyeInterval);
    _eyeInterval = setInterval(() => {
      t--;
      if (timer) timer.textContent = t;
      if (t <= 0) {
        clearInterval(_eyeInterval);
        input.type = 'password';
        if (eyeBtn) eyeBtn.textContent = '👁️';
        if (countdown) countdown.classList.remove('visible');
      }
    }, 1000);
  } else {
    clearInterval(_eyeInterval);
    input.type = 'password';
    if (eyeBtn) eyeBtn.textContent = '👁️';
    if (countdown) countdown.classList.remove('visible');
  }
}

/* 32. Challenge-Bestätigung. Der Typ bleibt bis zum Schließen erhalten. */

let _pendingChallengeType = null;

function closeChallengeConfirm() {
  closeModal('challengeConfirmModal');
}

function showChallengeConfirm(type) {
  _pendingChallengeType = type;
  const titles = {
    daily: 'Persönliche Daily Challenge erledigt?',
    weekly: 'Persönliche Weekly Challenge erledigt?',
    modulDaily: 'Modul Daily Challenge erledigt?',
    modulWeekly: 'Modul Weekly Challenge erledigt?'
  };
  const texts = {
    daily: 'Hast du die heutige Daily Challenge wirklich abgeschlossen?',
    weekly: 'Hast du die wöchentliche Challenge wirklich erledigt?',
    modulDaily: 'Super! Gib danach den Code deiner Ausbilder*in im Codes-Tab ein.',
    modulWeekly: 'Super! Gib danach den Code deiner Ausbilder*in im Codes-Tab ein.'
  };
  _setEl('chalConfTitle', titles[type] || 'Challenge erledigt?');
  _setEl('chalConfText', texts[type] || 'Hast du die Challenge auch wirklich erledigt?');
  openModal('challengeConfirmModal');
}

function confirmChallengeDone() {
  closeChallengeConfirm();
  const type = _pendingChallengeType;
  if (!type) return;

  if (type === 'daily') {
    const today = getTodayStr();
    if (state.dailyDone[today]) {
      showToast('⚠️ Daily bereits erledigt!');
      return;
    }
    const dailyIdx = dateSeed(today) % DAILY_CHALLENGES.length;
    const dailyXP = DAILY_CHALLENGES[dailyIdx]?.xp || DAILY_XP;
    state.dailyDone[today] = true;
    state.streakCount = (state.streakCount || 0) + 1;
    state.streakFactor = (state.streakFactor || 0) + 1;
    state.streakMax = Math.max(state.streakMax || 0, state.streakFactor);
    state.streakFrozen = false;
    state.activityLastProcessed = today;
    state.activityConsecutive = (state.activityConsecutive || 0) + 1;
    state.activityPos = Math.min(
      40,
      (state.activityPos || 20) + (state.activityConsecutive >= 3 ? 2 : 1)
    );
    pulseActivityBar('hot');
    const gained = awardXp(dailyXP);
    addLogbuchEntry({
      type: 'challenge',
      icon: '🌅',
      typeLabel: 'Persönliche Daily Challenge',
      title: DAILY_CHALLENGES[dailyIdx]?.title || '–',
      reward: rewardLabel(gained.xp, gained.kohle),
      desc: 'Daily Challenge erledigt!',
      ts: Date.now()
    });
    const newAchs = checkAchievements(),
      gainedRanks = checkRankUp();
    saveState();
    render();
    scheduleModals(gainedRanks, newAchs);
    showToast(`✅ Daily Challenge erledigt! ${rewardLabel(gained.xp, gained.kohle)} 🔥`);
  } else if (type === 'weekly') {
    const weekKey = getWeekKey();
    if (state.weeklyDone[weekKey]) {
      showToast('⚠️ Weekly bereits erledigt!');
      return;
    }
    const wIdx = dateSeed(weekKey) % WEEKLY_CHALLENGES.length;
    const weekly = WEEKLY_CHALLENGES[wIdx];
    const weeklyXP = weekly?.xp || WEEKLY_XP;
    state.weeklyDone[weekKey] = true;
    if (weekly?.badge && !state.unlockedBadges.some((b) => b.name === weekly.badge.name)) {
      const ts = Date.now();
      state.unlockedBadges.push({
        emoji: weekly.badge.emoji,
        name: weekly.badge.name,
        desc: weekly.badge.desc,
        ts
      });
      addLogbuchEntry({
        type: 'badge',
        icon: weekly.badge.emoji,
        typeLabel: 'Wöchentliches Abzeichen',
        title: weekly.badge.name,
        reward: '+Badge',
        desc: weekly.badge.desc,
        ts
      });
    }
    const gained = awardXp(weeklyXP);
    pulseActivityBar('hot');
    addLogbuchEntry({
      type: 'challenge',
      icon: '📅',
      typeLabel: 'Persönliche Weekly Challenge',
      title: weekly?.title || '–',
      reward: rewardLabel(gained.xp, gained.kohle),
      desc: 'Weekly Challenge erledigt!',
      ts: Date.now()
    });
    const newAchs = checkAchievements(),
      gainedRanks = checkRankUp();
    saveState();
    render();
    scheduleModals(gainedRanks, newAchs);
    showToast(`✅ Weekly erledigt! ${rewardLabel(gained.xp, gained.kohle)} + Abzeichen 🎉`);
  } else if (type === 'modulDaily' || type === 'modulWeekly') {
    openModal('modulChallengeCodeInfoModal');
  }
}

/* 33. ABZEICHEN-GALERIE RENDERN */

function renderBadges() {
  const isAdmin = NLSecurity.isAdmin();
  const adminHint = document.getElementById('adminBadgeHint');
  if (adminHint) adminHint.style.display = isAdmin ? 'block' : 'none';

  const unlocked = state.unlockedBadges || [];

  // Sortierfunktion
  function sortBadges(arr) {
    const isUnlocked = (b) => unlocked.some((u) => u.name === b.name);
    const getTs = (b) => unlocked.find((x) => x.name === b.name)?.ts || 0;

    if (state.badgeSort === 'alpha') {
      // Alphabetisch – aber geheime Abzeichen (0 Fortschritt) ans Ende
      const visible = arr.filter((b) => isUnlocked(b) || b.name !== '???');
      const secret = arr.filter((b) => !isUnlocked(b) && b.name === '???');
      return [
        ...visible.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'de')),
        ...secret
      ];
    }

    // Standard: freigeschaltete zuerst (nach Freischalt-Zeitpunkt), dann gesperrte alphabetisch
    const u = arr.filter((b) => isUnlocked(b)).sort((a, b) => getTs(a) - getTs(b));
    const l = arr
      .filter((b) => !isUnlocked(b))
      .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'de'));
    return [...u, ...l];
  }

  function makeBadgeCard(b, type, overrideAdminClick) {
    const isUnlocked = unlocked.some((u) => u.name === b.name);
    const rarityPill = isUnlocked ? buildRarityPill(b.name, 'badge') : '';
    const lockedClass = isUnlocked ? 'unlocked' : 'badge-locked';
    const adminClass = isAdmin && isUnlocked ? ' admin-reset-hover' : '';
    const badgeName =
      state.gender === 'female' && b.nameFemale
        ? b.nameFemale
        : getGenderedBadgeName(b.name, state.gender);
    const adminClick =
      overrideAdminClick ||
      (isAdmin && isUnlocked
        ? `data-reset-badge="${NLSecurity.esc(b.name || '')}" data-reset-xp="${NLSecurity.num(b.xp, 0, 1000000, 0)}"`
        : '');

    if (type === 'easter' && !isUnlocked) {
      return `<div class="badge-wrap">
        <div class="badge-card badge-locked" title="Noch nicht entdeckt">
          <div class="badge-secret-icon">👁️</div>
          <div class="badge-name">???</div>
        </div>
      </div>`;
    }
    if (b.cookie) {
      return `<div class="badge-wrap">
      <div class="badge-card ${lockedClass}${adminClass}" ${adminClick}>
<span class="badge-emoji">${NLSecurity.esc(b.emoji)}</span>
        <div class="badge-name">${NLSecurity.esc(badgeName)}</div>
        ${rarityPill}
      </div>
      <div class="badge-tooltip">
        <div class="badge-tooltip-name">${NLSecurity.esc(b.name)}</div>
        <div class="badge-tooltip-desc">${NLSecurity.esc(b.desc || '')}</div>
      </div>
    </div>`;
    }
    return `<div class="badge-wrap">
      <div class="badge-card ${lockedClass}${adminClass}" ${adminClick}>
<span class="badge-emoji">${NLSecurity.esc(b.emoji)}</span>
        <div class="badge-name">${NLSecurity.esc(badgeName)}</div>
        ${rarityPill}
      </div>
      <div class="badge-tooltip">
        <div class="badge-tooltip-name">${NLSecurity.esc(b.name)}</div>
        <div class="badge-tooltip-desc">${NLSecurity.esc(b.desc || '')}</div>
      </div>
    </div>`;
  }

  // Reguläre Abzeichen
  const regularBadges = CODES.filter((c) => !c.secret && !c.adminOnly).map((c) => c.badge);
  const regEl = document.getElementById('badgeGridRegular');
  if (regEl) {
    let html = sortBadges(regularBadges)
      .map((b) => makeBadgeCard(b, 'regular'))
      .join('');
    // Admin-Codes anhängen
    if (isAdmin) {
      const adminCodes = CODES.filter((c) => c.adminOnly && !c.secret);
      if (adminCodes.length) {
        html += `<div style="grid-column:1/-1;font-size:0.70rem;color:#c9a84c;margin-top:10px;font-weight:700;text-transform:uppercase">🛡️ Admin-Codes:</div>`;
        html += adminCodes
          .map((c) => {
            const isU = unlocked.some((u) => u.name === c.badge.name);
            const ac = isU
              ? `data-reset-badge="${NLSecurity.esc(c.badge.name || '')}" data-reset-xp="${NLSecurity.num(c.xp, 0, 1000000, 0)}"`
              : '';
            return `<div class="badge-wrap">
            <div class="badge-card ${isU ? 'unlocked' : 'badge-locked'}${isU ? ' admin-reset-hover' : ''}" ${ac}>
              <span class="badge-emoji">${NLSecurity.esc(c.badge.emoji)}</span>
              <div class="badge-name">${NLSecurity.esc(c.badge.name)}</div>
            </div>
            <div class="badge-tooltip">
              <div class="badge-tooltip-name">${NLSecurity.esc(c.badge.name)}</div>
              <div class="badge-tooltip-desc">${NLSecurity.esc(c.badge.desc || '')}</div>
            </div>
          </div>`;
          })
          .join('');
      }
    }
    regEl.innerHTML = html;
  }

  // Wöchentliche Abzeichen
  const weeklyBadges = WEEKLY_CHALLENGES.map((w) => w.badge);
  const wklyEl = document.getElementById('badgeGridWeekly');
  if (wklyEl)
    wklyEl.innerHTML = sortBadges(weeklyBadges)
      .map((b) => makeBadgeCard(b, 'weekly'))
      .join('');

  // Geheime Abzeichen (Codes secret + Easter)
  const secretCodeBadges = CODES.filter((c) => c.secret && (isAdmin || !c.adminOnly)).map(
    (c) => c.badge
  );
  const easterBadges = EASTER_BADGES;
  const allSecret = [...secretCodeBadges, ...easterBadges];
  const scrtEl = document.getElementById('badgeGridSecret');
  if (scrtEl) {
    // Freigeschaltete zuerst (nach Zeitstempel), dann gesperrte
    const secretUnlocked = allSecret
      .filter((b) => unlocked.some((u) => u.name === b.name))
      .sort(
        (a, b) =>
          (unlocked.find((x) => x.name === a.name)?.ts || 0) -
          (unlocked.find((x) => x.name === b.name)?.ts || 0)
      );
    const secretLocked = allSecret.filter((b) => !unlocked.some((u) => u.name === b.name));
    scrtEl.innerHTML = [...secretUnlocked, ...secretLocked]
      .map((b) => makeBadgeCard(b, 'easter'))
      .join('');
  }

  // Fortschrittsbalken
  const totalAll =
    regularBadges.length +
    (isAdmin ? CODES.filter((c) => c.adminOnly && !c.secret).length : 0) +
    weeklyBadges.length +
    allSecret.length;
  const totalUnlocked = unlocked.length;
  _setEl('badgeCount', `${totalUnlocked} von ${totalAll} Abzeichen freigeschaltet`);
  const pct = totalAll > 0 ? Math.round((totalUnlocked / totalAll) * 100) : 0;
  const fill = document.getElementById('badgeProgressFill');
  if (fill) fill.style.width = pct + '%';
  _setEl('badgeProgressLabel', `${pct}%`);

  _setCatStats(
    'catStatsReg',
    unlocked.filter((b) => regularBadges.some((r) => r.name === b.name)).length,
    regularBadges.length
  );
  _setCatStats(
    'catStatsWkly',
    unlocked.filter((b) => weeklyBadges.some((r) => r.name === b.name)).length,
    weeklyBadges.length
  );
  _setCatStats(
    'catStatsScrt',
    unlocked.filter((b) => allSecret.some((r) => r.name === b.name)).length,
    allSecret.length
  );
  // Spezial-Abzeichen (5-Code-Sammler)
  const spclEl = document.getElementById('badgeGridSpecial');
  if (spclEl) {
    const gender = state.gender || 'male';
    const progress = state.specialBadgeProgress || {};
    spclEl.innerHTML = SPECIAL_BADGES.map((sb) => {
      const found = (progress[sb.id] || []).length;
      const total = sb.codes.length;
      const name = gender === 'female' ? sb.nameFemale || sb.nameMale : sb.nameMale;
      const isUnlocked = state.unlockedBadges.some(
        (b) => b.name === sb.nameMale || b.name === sb.nameFemale
      );
      const rarityPill = isUnlocked ? buildRarityPill(name, 'badge') : '';
      const pct = isUnlocked ? 100 : Math.round((found / total) * 100);

      return `<div class="badge-wrap">
        <div class="badge-card ${isUnlocked ? 'unlocked' : ''}${!isUnlocked ? ' badge-locked' : ''}" style="${!isUnlocked ? 'filter:grayscale(40%);opacity:0.75' : ''}">
          <span class="badge-emoji">${NLSecurity.esc(sb.emoji)}</span>
          <div class="badge-name">${NLSecurity.esc(name)}</div>
          ${rarityPill}
          ${
            !isUnlocked
              ? `
            <div style="width:100%;margin-top:6px">
              <div style="font-size:0.62rem;color:var(--text-muted);margin-bottom:3px;text-align:center">${found}/${total} Codes</div>
              <div style="height:5px;border-radius:50px;background:rgba(255,255,255,0.08);overflow:hidden">
                <div style="height:100%;border-radius:50px;width:${pct}%;background:linear-gradient(90deg,#27ae60,#2ecc71);transition:width .8s ease"></div>
              </div>
            </div>`
              : ''
          }
        </div>
        <div class="badge-tooltip"><div class="badge-tooltip-name">${NLSecurity.esc(name)}</div><div class="badge-tooltip-desc">${NLSecurity.esc(sb.desc)}</div></div>
      </div>`;
    }).join('');

    document.querySelectorAll('.badge-section-title').forEach((title) => {
      if (title.dataset.accordionReady) return;
      title.dataset.accordionReady = 'true';
      title.style.cursor = 'pointer';
      title.style.userSelect = 'none';
      // ▾ Indikator anhängen (nur einmal)
      if (!title.querySelector('.badge-acc-icon')) {
        const icon = document.createElement('span');
        icon.className = 'badge-acc-icon';
        icon.style.cssText =
          'margin-left:auto;font-size:0.75rem;transition:transform .25s;display:inline-block;opacity:0.6';
        icon.textContent = ' ▾';
        title.style.display = 'flex';
        title.style.alignItems = 'center';
        title.appendChild(icon);
      }
      title.addEventListener('click', () => {
        const body = title.nextElementSibling;
        const icon = title.querySelector('.badge-acc-icon');
        if (!body) return;
        const isOpen = body.style.display !== 'none';
        body.style.display = isOpen ? 'none' : '';
        if (icon) icon.textContent = isOpen ? ' ▸' : ' ▾';
        title.dataset.collapsed = isOpen ? 'true' : '';
      });
    });
  }
}

/* 34. ACHIEVEMENT-GALERIE RENDERN */

/** Gendered Badge-Name aus "Name/Suffix"-Format */
function getGenderedBadgeName(name, gender) {
  if (!name) return name;
  if (!name.includes('/')) return name;
  const slash = name.lastIndexOf('/');
  const base = name.slice(0, slash);
  const femSuffix = name.slice(slash + 1);
  if (gender !== 'female') return base;
  // Sonderfälle: "meister/in" → "meisterin", "Vizemeister/in" → "Vizemeisterin"
  return base + femSuffix;
}
function getGenderedAchName(name, gender) {
  if (!name.includes('/')) return name;
  const slash = name.lastIndexOf('/');
  const base = name.slice(0, slash); // z.B. "Geheimagent"
  const femSuffix = name.slice(slash + 1); // z.B. "in" oder "e"
  if (gender !== 'female') return base;
  if (femSuffix === 'e') return base.slice(0, -1); // "Fortgeschrittener" → "Fortgeschrittene"
  return base + femSuffix; // "Geheimagent" + "in" → "Geheimagentin"
}

/* ACHIEVEMENT-VITRINE TOGGLE & RENDER */

function openVitrineInfo() {
  openModal('vitrineInfoModal');
}

/* UMFRAGE — Native Fragen, Ergebnisse in Firebase */

const UMFRAGE_FRAGEN = [
  {
    id: 'q1',
    type: 'stars',
    label: 'Wie gefällt dir Next Level bisher?',
    max: 5,
    starLabels: ['Überhaupt nicht', 'Nicht so gut', 'Geht so', 'Gut', 'Sehr gut']
  },
  {
    id: 'q1t',
    type: 'sub_textarea',
    label: 'Bitte begründe deine Auswahl kurz.',
    placeholder: 'Deine Begründung…'
  },
  {
    id: 'q2',
    type: 'emoji_scale',
    label: 'Wie intuitiv findest du die Bedienung von Next Level?',
    options: [
      { val: '1', emoji: '😵‍💫', label: 'Total verwirrend' },
      { val: '2', emoji: '🤯', label: 'Anspruchsvoll' },
      { val: '3', emoji: '😐', label: 'OK' },
      { val: '4', emoji: '🫡', label: 'Recht einfach' },
      { val: '5', emoji: '😏', label: 'Kinderleicht' }
    ]
  },
  {
    id: 'q3',
    type: 'radio',
    label: 'Wie häufig interagierst du mit Next Level?',
    options: ['Selten', 'Hin und wieder', 'Regelmäßig', 'Täglich', 'Mehrmals täglich']
  },
  {
    id: 'q4',
    type: 'radio',
    label: 'Welches Element macht dir am meisten Spaß?',
    options: [
      '🏅 Abzeichen & Achievements sammeln',
      '📊 Bestenliste & Vergleich mit anderen',
      '🎯 Challenges',
      '⚡ XP & Ränge',
      '🔥 Streaksystem',
      '❓ Etwas anderes'
    ]
  },
  {
    id: 'q4t',
    type: 'conditional_text',
    label: 'Was genau macht dir Spaß?',
    placeholder: 'Bitte ausführen…',
    triggerId: 'q4',
    triggerValue: '❓ Etwas anderes (bitte ausführen)'
  },
  {
    id: 'q5',
    type: 'radio',
    label:
      'Hast du durch Next Level das Gefühl, dass deine Fortschritte im Ausbildungszentrum sichtbarer werden?',
    options: ['Gar nicht', 'eher nein', 'Teils, teils', 'Eher ja', 'Auf jeden Fall!']
  },
  {
    id: 'q6',
    type: 'emoji_scale',
    label:
      'Motiviert dich das Streak-System dazu, deine täglichen Aufgaben pünktlicher oder zuverlässiger zu erledigen?',
    options: [
      { val: '1', emoji: '🙅', label: 'Nein, gar nicht' },
      { val: '2', emoji: '🤷', label: 'Wenig' },
      { val: '3', emoji: '🧘', label: 'Ein bisschen' },
      { val: '4', emoji: '🙋', label: 'Überwiegend' },
      { val: '5', emoji: '🏋️', label: 'Ja, definitiv!' }
    ]
  },
  {
    id: 'q7',
    type: 'textarea',
    label: 'Was würdest du dir noch wünschen oder verbessern?',
    placeholder: 'Deine Ideen…'
  }
];

window._umfrageAnswers = {};

function _renderSurveyNative() {
  const wrap = document.getElementById('surveyQWrap');
  if (!wrap) return;
  window._umfrageAnswers = {};
  let _qNum = 0;

  wrap.innerHTML = UMFRAGE_FRAGEN.map((q) => {
    const isSub = q.type === 'sub_textarea' || q.type === 'conditional_text';
    if (!isSub) _qNum++;
    const req = `<span style="color:#ef4444">*</span>`;
    const mainLabel = `<div style="font-weight:800;font-size:0.85rem;color:var(--cream);margin-bottom:8px">${_qNum}. ${q.label} ${req}</div>`;

    // Stern-Bewertung (keine Zahlen, Label erscheint beim Klick)
    if (q.type === 'stars') {
      const stars = Array.from({ length: q.max }, (_, i) => i + 1)
        .map(
          (n) =>
            `<span data-star="${q.id}" data-val="${n}" onclick="_setStar('${q.id}',${n})"
          style="font-size:2rem;cursor:pointer;opacity:0.35;transition:opacity .15s,transform .15s;display:inline-block"
          title="${q.starLabels?.[n - 1] || ''}">⭐</span>`
        )
        .join('');
      return `<div style="margin-bottom:8px">${mainLabel}
        <div style="display:flex;gap:6px;margin-bottom:6px;flex-wrap:wrap;align-items:center">${stars}</div>
        <div id="starlabel_${q.id}" style="font-size:0.82rem;color:var(--prestige-color);font-weight:700;min-height:20px"></div>
      </div>`;
    }

    // Unter-Textfeld (kein eigene Nummer, ↳ Prefix)
    if (q.type === 'sub_textarea') {
      return `<div style="margin-bottom:16px;padding-left:14px;border-left:2px solid rgba(120,138,172,0.3)">
        <div style="font-weight:800;font-size:0.82rem;color:var(--text-muted);margin-bottom:6px">↳ ${q.label} ${req}</div>
        <textarea oninput="window._umfrageAnswers['${q.id}']=this.value" placeholder="${q.placeholder || ''}"
          style="width:100%;min-height:65px;padding:9px 12px;background:var(--navy);border:1.5px solid var(--slate);
          border-radius:10px;color:var(--cream);font-family:var(--font-main);font-size:0.83rem;resize:vertical;outline:none"
          onfocus="this.style.borderColor='var(--prestige-color)'" onblur="this.style.borderColor='var(--slate)'"></textarea>
      </div>`;
    }

    // Emoji-Skala
    if (q.type === 'emoji_scale') {
      const btns = q.options
        .map(
          (o) =>
            `<button type="button" data-escale="${q.id}" data-val="${o.val}" onclick="_setEmojiScale('${q.id}','${o.val}')"
          style="display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 10px;min-width:62px;
          border-radius:10px;border:1.5px solid rgba(120,138,172,0.25);background:rgba(255,255,255,0.04);
          cursor:pointer;transition:all .15s;font-family:var(--font-main)">
          <span style="font-size:1.5rem">${o.emoji}</span>
          <span style="font-size:0.65rem;color:var(--text-muted);text-align:center;line-height:1.3">${o.label}</span>
        </button>`
        )
        .join('');
      return `<div style="margin-bottom:16px">${mainLabel}
        <div style="display:flex;gap:6px;flex-wrap:wrap">${btns}</div>
      </div>`;
    }

    // Radio
    if (q.type === 'radio') {
      const opts = q.options
        .map(
          (o) =>
            `<label data-qid="${q.id}" style="display:flex;align-items:center;gap:9px;padding:8px 12px;
          background:rgba(255,255,255,0.04);border:1.5px solid rgba(120,138,172,0.2);
          border-radius:9px;cursor:pointer;font-size:0.83rem;transition:all .15s"
          onclick="document.querySelectorAll('[data-qid=\\'${q.id}\\']').forEach(l=>{
            l.style.borderColor='rgba(120,138,172,0.2)';l.style.background='rgba(255,255,255,0.04)'});
            this.style.borderColor='var(--prestige-color)';this.style.background='rgba(120,138,172,0.10)';
            window._umfrageAnswers['${q.id}']='${o.replace(/'/g, "\\'").replace(/"/g, '\\"')}';
            _checkConditional()">
          <input type="radio" name="${q.id}" value="${o}" style="accent-color:var(--prestige-color)"> ${o}
        </label>`
        )
        .join('');
      return `<div style="margin-bottom:15px">${mainLabel}
        <div style="display:flex;flex-direction:column;gap:5px">${opts}</div>
      </div>`;
    }

    // Bedingtes Textfeld
    if (q.type === 'conditional_text') {
      return `<div id="cond_${q.id}" style="margin-bottom:15px;padding-left:14px;border-left:2px solid rgba(120,138,172,0.3);display:none">
        <div style="font-weight:800;font-size:0.82rem;color:var(--text-muted);margin-bottom:6px">↳ ${q.label} ${req}</div>
        <textarea oninput="window._umfrageAnswers['${q.id}']=this.value" placeholder="${q.placeholder || ''}"
          style="width:100%;min-height:65px;padding:9px 12px;background:var(--navy);border:1.5px solid var(--slate);
          border-radius:10px;color:var(--cream);font-family:var(--font-main);font-size:0.83rem;resize:vertical;outline:none"
          onfocus="this.style.borderColor='var(--prestige-color)'" onblur="this.style.borderColor='var(--slate)'"></textarea>
      </div>`;
    }

    // Normales Textfeld
    if (q.type === 'textarea') {
      return `<div style="margin-bottom:15px">${mainLabel}
        <textarea oninput="window._umfrageAnswers['${q.id}']=this.value" placeholder="${q.placeholder || 'Dein Feedback…'}"
          style="width:100%;min-height:75px;padding:9px 12px;background:var(--navy);border:1.5px solid var(--slate);
          border-radius:10px;color:var(--cream);font-family:var(--font-main);font-size:0.83rem;resize:vertical;outline:none"
          onfocus="this.style.borderColor='var(--prestige-color)'" onblur="this.style.borderColor='var(--slate)'"></textarea>
      </div>`;
    }
    return '';
  }).join('');
}

// Stern-Bewertung setzen
function _setStar(qid, val) {
  window._umfrageAnswers[qid] = String(val);
  const stars = document.querySelectorAll(`[data-star="${qid}"]`);
  stars.forEach((s) => {
    const sv = parseInt(s.dataset.val);
    s.style.opacity = sv <= val ? '1' : '0.3';
    s.style.transform = sv <= val ? 'scale(1.15)' : 'scale(1)';
  });
  const q = UMFRAGE_FRAGEN.find((x) => x.id === qid);
  const lbl = document.getElementById('starlabel_' + qid);
  if (lbl && q?.labels) lbl.textContent = q.labels[val - 1] || '';
}

// Skala-Schaltfläche setzen
function _setScale(qid, val) {
  window._umfrageAnswers[qid] = String(val);
  document.querySelectorAll(`[data-scale="${qid}"]`).forEach((b) => {
    const active = parseInt(b.dataset.val) === val;
    b.style.background = active ? 'var(--prestige-color)' : 'rgba(255,255,255,0.04)';
    b.style.color = active ? 'var(--navy)' : 'var(--cream)';
    b.style.borderColor = active ? 'var(--prestige-color)' : 'rgba(120,138,172,0.35)';
    b.style.transform = active ? 'scale(1.12)' : 'scale(1)';
  });
}

// Emoji-Skala setzen
function _setEmojiScale(qid, val) {
  window._umfrageAnswers[qid] = val;
  document.querySelectorAll(`[data-escale="${qid}"]`).forEach((b) => {
    const active = b.dataset.val === val;
    b.style.borderColor = active ? 'var(--prestige-color)' : 'rgba(120,138,172,0.25)';
    b.style.background = active ? 'rgba(120,138,172,0.18)' : 'rgba(255,255,255,0.04)';
    b.style.transform = active ? 'scale(1.08)' : 'scale(1)';
  });
}

// Bedingte Textfelder ein-/ausblenden
function _checkConditional() {
  UMFRAGE_FRAGEN.filter((q) => q.type === 'conditional_text').forEach((q) => {
    const el = document.getElementById('cond_' + q.id);
    if (!el) return;
    el.style.display = window._umfrageAnswers[q.triggerId] === q.triggerValue ? '' : 'none';
  });
}

async function _submitSurveyNative() {
  const missing = UMFRAGE_FRAGEN.filter((q) => {
    if (q.type === 'conditional_text') {
      if (window._umfrageAnswers[q.triggerId] === q.triggerValue)
        return !(window._umfrageAnswers[q.id] || '').trim();
      return false;
    }
    if (q.type === 'sub_textarea') return !(window._umfrageAnswers[q.id] || '').trim();
    if (q.type === 'radio' || q.type === 'stars' || q.type === 'emoji_scale')
      return !window._umfrageAnswers[q.id];
    if (q.type === 'textarea') return !(window._umfrageAnswers[q.id] || '').trim();
    return false;
  });
  if (missing.length) {
    showToast(
      `⚠️ Bitte noch ${missing.length} Pflichtfeld${missing.length > 1 ? 'er' : ''} ausfüllen!`
    );
    return;
  }
  const btn = document.getElementById('surveySubmitBtn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ Speichere…';
  }

  // Im Admin-Force-Modus: anderen Key nutzen (Timestamp), damit bestehende Antwort nicht überschrieben wird
  const isForce = window._surveyForcePrev !== undefined;
  const saveKey = isForce ? `${state.name || '?'}_${Date.now()}` : state.name || '?';
  if (typeof window.firebaseSaveUmfrage === 'function') {
    await window.firebaseSaveUmfrage(saveKey, { ...window._umfrageAnswers });
  }

  if (isForce) {
    // Admin-Test: surveyDone NICHT dauerhaft setzen, Button wieder aktivieren
    window._surveyForcePrev = undefined;
    const btn2 = document.getElementById('surveySubmitBtn');
    if (btn2) {
      btn2.disabled = false;
      btn2.textContent = '✅ Absenden';
    }
    closeModal('surveyModal');
    showToast('✅ Test-Antwort gespeichert! (Im Umfrage-Tab sichtbar)');
    renderUmfrageResults?.();
    return;
  }

  state.surveyDone = true;

  // Feed-Bäcker Achievement + XP
  const fbAch = ACHIEVEMENTS.find((a) => a.id === 'feedbaecker');
  if (fbAch && !state.unlockedAchievements.some((u) => u.id === 'feedbaecker')) {
    const gName = state.gender === 'female' ? 'Feed-Bäckerin' : 'Feed-Bäcker';
    const fbEntry = {
      id: 'feedbaecker',
      name: gName,
      emoji: '🍞',
      xp: 200,
      desc: fbAch.desc,
      ts: Date.now()
    };
    state.unlockedAchievements.push(fbEntry);
    const gained = awardXp(200);
    addLogbuchEntry({
      type: 'achievement',
      icon: '🍞',
      typeLabel: 'Achievement',
      title: gName,
      reward: rewardLabel(gained.xp, gained.kohle),
      desc: fbAch.desc,
      ts: Date.now()
    });
    // Timeline: Umfrage ausgefüllt
    if (typeof window.firebaseLogTimeline === 'function') {
      window.firebaseLogTimeline({
        name: state.name,
        xp: 200,
        title: 'Umfrage ausgefüllt',
        label: 'Umfrage',
        type: 'umfrage'
      });
    }
    saveState();
    render();
    setTimeout(() => scheduleModals([], [fbEntry]), 800);
  } else {
    saveState();
  }

  closeModal('surveyModal');
  showToast(
    `✅ Danke für dein Feedback! ${rewardLabel(200, kohleFromXp(200))} & Achievement erhalten!`
  );
  fireBigConfetti();
}

function _surveyLater() {
  if (window._surveyForcePrev !== undefined) {
    state.surveyDone = window._surveyForcePrev;
    window._surveyForcePrev = undefined;
  }
  closeModal('surveyModal');
  showToast('⏰ Bis später! Die Umfrage erscheint beim nächsten Prestige-Aufstieg wieder.');
}

function closeSurveyModal() {
  if (!state.surveyDone) {
    _surveyLater();
    return;
  }
  closeModal('surveyModal');
}

function checkSurveyTrigger() {
  if (state.surveyDone) return;
  if ((state.prestige || 0) >= 1) {
    const modal = document.getElementById('surveyModal');
    if (modal && modal.classList.contains('hidden')) {
      _renderSurveyNative();
      openModal('surveyModal');
      setTimeout(() => modal.focus(), 50);
    }
  }
}

function adminForceShowSurvey() {
  if (!NLSecurity.isAdmin()) return;
  window._surveyForcePrev = state.surveyDone;
  state.surveyDone = false;
  _renderSurveyNative();
  openModal('surveyModal');
}

function toggleShowcase(achId) {
  if (!state.showcase) state.showcase = [];
  const idx = state.showcase.indexOf(achId);
  if (idx >= 0) {
    state.showcase.splice(idx, 1);
    showToast('⭐ Aus Vitrine entfernt.');
  } else {
    if (state.showcase.length >= 3) {
      showToast('⚠️ Maximal 3 Achievements in der Vitrine!');
      return;
    }
    state.showcase.push(achId);
    showToast('⭐ Zur Vitrine hinzugefügt!');
    // Schausteller/in – erstes Mal Vitrine benutzt
    if (!state.hasUsedVitrine) {
      state.hasUsedVitrine = true;
      const schAch = ACHIEVEMENTS.find((a) => a.id === 'schausteller');
      if (schAch && !state.unlockedAchievements.some((u) => u.id === 'schausteller')) {
        const gName = state.gender === 'female' ? 'Schaustellerin' : 'Schausteller';
        const schEntry = {
          id: 'schausteller',
          name: gName,
          emoji: '🎪',
          xp: schAch.xp,
          desc: schAch.desc,
          ts: Date.now()
        };
        state.unlockedAchievements.push(schEntry);
        const gained = awardXp(schAch.xp);
        addLogbuchEntry({
          type: 'achievement',
          icon: '🎪',
          typeLabel: 'Achievement',
          title: gName,
          reward: rewardLabel(gained.xp, gained.kohle),
          desc: schAch.desc,
          ts: Date.now()
        });
        saveState();
        render();
        setTimeout(() => scheduleModals([], [schEntry]), 600);
        return; // saveState/renderAchievements/renderVitrine folgen nach render()
      }
    }
  }
  saveState();
  renderAchievements();
  renderVitrine();
}

function renderVitrine() {
  const wrap = document.getElementById('vitrineWrap');
  const row = document.getElementById('vitrineRow');
  if (!wrap || !row) return;
  const sc = state.showcase || [];
  if (!sc.length) {
    wrap.style.display = 'none';
    return;
  }
  wrap.style.display = '';
  row.innerHTML = sc
    .map((id) => {
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      if (!a) return '';
      const rd = state._rarityData;
      let borderCol = 'var(--prestige-color)',
        bgCol = 'rgba(255,255,255,0.05)';
      if (rd?.total >= 2) {
        const count = rd.achCounts?.[id] || 0;
        const pct = Math.round((count / rd.total) * 100);
        if (pct >= 80) {
          borderCol = 'rgba(61,186,122,0.7)';
          bgCol = 'rgba(61,186,122,0.10)';
        } else if (pct >= 60) {
          borderCol = 'rgba(59,130,246,0.7)';
          bgCol = 'rgba(59,130,246,0.10)';
        } else if (pct >= 40) {
          borderCol = 'rgba(120,138,172,0.7)';
          bgCol = 'rgba(120,138,172,0.10)';
        } else if (pct >= 20) {
          borderCol = 'rgba(245,158,11,0.7)';
          bgCol = 'rgba(245,158,11,0.10)';
        } else {
          borderCol = 'rgba(224,85,85,0.7)';
          bgCol = 'rgba(224,85,85,0.10)';
        }
      }
      return `<div title="${a.name}" style="width:42px;height:42px;border-radius:10px;
      background:${bgCol};border:2px solid ${borderCol};
      display:flex;align-items:center;justify-content:center;font-size:1.3rem;cursor:default;
      box-shadow:0 0 8px ${bgCol}">${a.emoji}</div>`;
    })
    .join('');
}

function renderAchievements() {
  const el = document.getElementById('achGrid');
  if (!el) return;

  const groupLabels = {
    badges: '🏅 Standard',
    prestige: '✨ Prestige',
    streak_activity: '🔥 Streak & Activity',
    modul_challenges: '🌐 Modul-Challenges',
    office_map: '🗺️ Office Map',
    misc: '⭐ Sonstige'
  };

  const sorted = ACHIEVEMENTS; // Immer in definierter Kategorien-Reihenfolge

  let lastGroup = null;
  let html = '';
  let unlocked = 0;

  sorted.forEach((ach) => {
    if (ach.group !== lastGroup) {
      if (lastGroup !== null) html += `</div>`; // vorherige Gruppe schließen
      lastGroup = ach.group;
      html += `<div class="ach-group-label" onclick="this.classList.toggle('ach-collapsed');this.nextElementSibling.classList.toggle('ach-hidden')">${groupLabels[ach.group] || ach.group}</div>`;
      html += `<div class="ach-group-body">`;
    }

    const isUnlocked = state.unlockedAchievements.some((u) => u.id === ach.id);
    if (isUnlocked) unlocked++;

    const rarityPill = isUnlocked ? buildRarityPill(ach.id, 'achievement') : '';
    const titleTag = ach.title
      ? `<span class="ach-title-tag">🏷️ ${state.gender === 'male' ? ach.title.male : ach.title.female}</span>`
      : '';
    const bonusTag = ach.bonus ? `<div class="ach-bonus">🎁 ${ach.bonus}</div>` : '';
    const xpTag =
      ach.xp > 0
        ? `<span style="color:var(--prestige-color);font-size:0.75rem;font-weight:800">+${ach.xp} XP</span>`
        : '';

    const inShowcase = isUnlocked && (state.showcase || []).includes(ach.id);
    const starBtn = isUnlocked
      ? `<button onclick="toggleShowcase('${ach.id}')"
           title="${inShowcase ? 'Aus Vitrine entfernen' : 'Zur Vitrine hinzufügen'}"
           style="background:none;border:none;cursor:pointer;font-size:1.05rem;
                  opacity:${inShowcase ? 1 : 0.25};padding:2px 4px;border-radius:6px;
                  transition:opacity .2s;display:block;margin-top:4px">⭐</button>`
      : '';
    html += `<div class="ach-card ${isUnlocked ? 'unlocked' : 'locked'}">
      <div class="ach-icon-wrap">${ach.emoji}</div>
      <div class="ach-body">
<div class="ach-name">${getGenderedAchName(ach.name, state.gender)} ${xpTag} ${titleTag}</div>
        <div class="ach-desc">${ach.desc}</div>
        ${bonusTag}
        ${rarityPill}
      </div>
      <div class="ach-status" style="display:flex;flex-direction:column;align-items:center">${isUnlocked ? '✅' : '🔒'}${starBtn}</div>
    </div>`;
  });

  // Secret Achievement
  const secUnlocked = state.unlockedAchievements.some((u) => u.id === SECRET_ACHIEVEMENT.id);
  const cookieUnlocked = state.unlockedAchievements.some((u) => u.id === COOKIE_ACHIEVEMENT.id);
  const cookieIconHtml = cookieUnlocked
    ? '🍪'
    : '❓<span style="position:absolute;bottom:0;right:0;font-size:0.55rem;line-height:1">🍪</span>';
  const cookieClicks = state.cookieAchClicks || 0;

  const pauseUnlocked = state.unlockedAchievements.some((u) => u.id === PAUSE_ACHIEVEMENT.id);
  html += `<div class="ach-separator">🔐 Geheime Achievements</div>
    <div class="ach-card ach-secret-special ${pauseUnlocked ? 'unlocked' : 'locked'}">
      <div class="ach-icon-wrap">${pauseUnlocked ? PAUSE_ACHIEVEMENT.emoji : '❓'}</div>
      <div class="ach-body">
        <div class="ach-name">${pauseUnlocked ? PAUSE_ACHIEVEMENT.name : '???'}</div>
        <div class="ach-desc">${pauseUnlocked ? PAUSE_ACHIEVEMENT.desc : 'Noch nicht entdeckt.'}</div>
      </div>
      <div class="ach-status">${pauseUnlocked ? '✅' : '🔒'}</div>
    </div>
    <div class="ach-card ach-secret-special ${secUnlocked ? 'unlocked' : 'locked'}">
      <div class="ach-icon-wrap">${secUnlocked ? SECRET_ACHIEVEMENT.emoji : '❓'}</div>
      <div class="ach-body">
        <div class="ach-name">${secUnlocked ? SECRET_ACHIEVEMENT.name : '???'}</div>
        <div class="ach-desc">${secUnlocked ? SECRET_ACHIEVEMENT.desc : 'Noch nicht entdeckt.'}</div>
      </div>
      <div class="ach-status">${secUnlocked ? '✅' : '🔒'}</div>
    </div>
<div class="ach-card ach-secret-special ${cookieUnlocked ? 'unlocked' : 'locked'}">
      <div class="ach-icon-wrap" style="position:relative">
        ${cookieUnlocked ? '🍪' : `❓<span onclick="onCookieAchClick()" title="Klicke mich..." style="position:absolute;bottom:0;right:0;font-size:0.8rem;line-height:1;cursor:pointer">🍪</span>`}
      </div>
      <div class="ach-body">
        <div class="ach-name">${cookieUnlocked ? COOKIE_ACHIEVEMENT.name : '???'}</div>
        <div class="ach-desc">${cookieUnlocked ? COOKIE_ACHIEVEMENT.desc : 'Noch nicht entdeckt.'}</div>
      </div>
      <div class="ach-status">${cookieUnlocked ? '✅' : '🔒'}</div>
    </div>`;

  if (lastGroup !== null) html += `</div>`; // letzte Gruppe schließen
  el.innerHTML = html;

  const total = ACHIEVEMENTS.length;
  _setEl('achCount', `${unlocked} von ${total} Achievements freigeschaltet`);
  const pct = total > 0 ? Math.round((unlocked / total) * 100) : 0;
  const fill = document.getElementById('achProgressFill');
  if (fill) fill.style.width = pct + '%';
  _setEl('achProgressLabel', `${pct}%`);
}

/* 35. LOGBUCH RENDERN */

function renderLogbuch() {
  const el = document.getElementById('logbuchList');
  if (!el) return;
  const entries = state.logbuch || [];

  if (!entries.length) {
    el.innerHTML = `<div class="logbuch-empty">
      📖 Noch keine Einträge.<br>
      <span style="font-size:0.76rem">Schalte Abzeichen, Achievements oder Ränge frei!</span>
    </div>`;
    return;
  }

  const iconClass = {
    badge: 'badge-type',
    achievement: 'ach-type',
    rank: 'rank-type',
    prestige: 'prestige-type',
    challenge: 'challenge-type',
    modul_challenge: 'modul-type',
    office_map: 'office-type'
  };

  el.innerHTML = entries
    .map((e) => {
      const d = new Date(e.ts);
      const day = String(d.getDate()).padStart(2, '0');
      const mon = String(d.getMonth() + 1).padStart(2, '0');
      const ts = `${day}.${mon}.${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} Uhr`;
      const cls = iconClass[e.type] || '';
      return `<div class="logbuch-item ${cls}">
      <div class="logbuch-icon">${NLSecurity.esc(NLSecurity.safeEmoji(e.icon) || '📌')}</div>
      <div class="logbuch-body">
        <div class="logbuch-type-label">${NLSecurity.esc(e.typeLabel)}</div>
        <div class="logbuch-title">${NLSecurity.esc(e.title)}</div>
        ${e.reward ? `<div class="logbuch-reward">${NLSecurity.esc(e.reward)}</div>` : ''}
        <div class="logbuch-ts">🕐 ${ts}</div>
      </div>
    </div>`;
    })
    .join('');
}

/* 36. SELTENHEITS-SYSTEM */

function getRarityClass(pct) {
  if (pct >= 80) return 'rarity-very-common';
  if (pct >= 60) return 'rarity-common';
  if (pct >= 40) return 'rarity-uncommon';
  if (pct >= 20) return 'rarity-rare';
  return 'rarity-very-rare';
}
function getRarityLabel(pct) {
  if (pct >= 80) return 'sehr häufig';
  if (pct >= 60) return 'oft';
  if (pct >= 40) return 'unüblich';
  if (pct >= 20) return 'selten';
  return 'sehr selten';
}
function buildRarityPill(name, type) {
  const rd = state._rarityData;
  if (!rd?.total || rd.total < 2) return '';
  const count = type === 'badge' ? rd.badgeCounts?.[name] || 0 : rd.achCounts?.[name] || 0;
  const pct = Math.round((count / rd.total) * 100);
  return `<span class="rarity-pill ${getRarityClass(pct)}" data-pct="${pct}% (${count}/${rd.total})">${getRarityLabel(pct)}</span>`;
}

function computeRarityFromEntries(entries) {
  const total = entries.length;
  if (total < 2) {
    state._rarityData = {};
    return;
  }

  const badgeCounts = {},
    achCounts = {};
  entries.forEach((e) => {
    if (!e._admin) return;
    (e._admin.badges || []).forEach((n) => {
      badgeCounts[n] = (badgeCounts[n] || 0) + 1;
    });
    (e._admin.achievements || []).forEach((id) => {
      achCounts[id] = (achCounts[id] || 0) + 1;
    });
  });
  state._rarityData = { badgeCounts, achCounts, total };
  saveState();
}

/* 37. BESTENLISTE */

let _lbAllEntries = [];
let _lbCurrentFilter = 'all';
let _adminModuleForScore = '';

function copyScore() {
  const effectiveModule = _adminModuleForScore || state.module || '';
  const pc = getPrestigeConfig(state.prestige);
  const adminData = {
    badges: state.unlockedBadges.map((b) => b.name),
    achievements: state.unlockedAchievements.map((a) => a.id),
    badgeCount: state.unlockedBadges.length,
    achCount: state.unlockedAchievements.length,
    streak: state.streakFactor,
    streakMax: state.streakMax,
    streakFreezes: Math.max(0, (state.streakTotalFreezes || 3) - (state.streakFreezesUsed || 0)),
    activityPos: state.activityPos,
    dailyCount: state.streakCount,
    weeklyCount: Object.keys(state.weeklyDone || {}).length,
    modulDailyCount: state.modulDailyCount || 0,
    modulWeeklyCount: state.modulWeeklyCount || 0,
    officeMapStreak: state.officeMapStreak || 0,
    officeMapTotal: state.officeMapTotal || 0,
    gender: state.gender,
    module: effectiveModule,
    schoolDayCount: Object.values(state.schoolDays || {}).filter(Boolean).length,
    absenceCount: (state.absences || []).length,
    activeTitle: getActiveTitleText() || '',
    titles: state.unlockedAchievements
      .filter((u) => getAchById(u.id)?.title)
      .map((u) => {
        const a = getAchById(u.id);
        return state.gender === 'male' ? a.title.male : a.title.female;
      }),
    dailyDoneToday: !!state.dailyDone[getTodayStr()],
    weeklyDoneThisWeek: !!state.weeklyDone[getWeekKey()],
    introCompleted: state.introCompleted,
    firstOpenTs: state.firstOpenTs,
    totalOpenCount: state.totalOpenCount || 1,
    avgClicksPerDay:
      state.totalOpenCount > 0
        ? Math.round((state.totalClickCount || 0) / (state.totalOpenCount || 1))
        : 0,
    lastCodeTs: state.usedCodes.length ? Math.max(...state.usedCodes.map((c) => c.ts || 0)) : null
  };

  const scoreObj = {
    n: state.name,
    tx: state.totalXP || state.xp,
    x: state.xp,
    p: state.prestige,
    pi: pc.icon,
    rk: getCurrentRank().name,
    ti: getActiveTitleText() || '',
    tp: state.activeTitle ? getAchById(state.activeTitle)?.title?.position || '' : '',
    mo: effectiveModule || '',
    _d: btoa(unescape(encodeURIComponent(JSON.stringify(adminData))))
  };

  const line = btoa(unescape(encodeURIComponent(JSON.stringify(scoreObj))));
  navigator.clipboard
    .writeText(line)
    .then(() => showToast('📋 Score kopiert! Jetzt in punkte.txt eintragen.'))
    .catch(() => {
      const ta = document.createElement('textarea');
      ta.value = line;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('📋 Score kopiert!');
    });
}

// Live-Bestenliste via Firebase

let _lbLiveData = [];
let _lbLiveFilter = 'all';
let _accountNameSet = null;

async function accountNameSet() {
  if (typeof firebase === 'undefined' || !firebase.database) return null;
  const snap = await firebase.database().ref('accounts').once('value');
  const names = new Set();
  snap.forEach((child) => {
    const value = child.val();
    if (!value || typeof value !== 'object') return;
    let keyName = child.key;
    try {
      keyName = decodeURIComponent(child.key);
    } catch (error) {
      keyName = child.key;
    }
    if (value.name) names.add(value.name);
    if (keyName) names.add(keyName);
  });
  return names;
}

function scoredAccounts(entries) {
  const rows = (entries || []).filter((entry) => entry && entry.name && !entry.isTestUser);
  if (!_accountNameSet) return rows;
  return rows.filter((entry) => _accountNameSet.has(entry.name));
}

async function refreshAccountNames() {
  try {
    _accountNameSet = await accountNameSet();
    renderLiveLeaderboard();
  } catch (error) {
    console.warn('Konten:', error);
  }
}

// Wird einmal beim App-Start aufgerufen
function initLiveLeaderboard() {
  if (typeof window.firebaseSubscribeLeaderboard !== 'function') return;
  window.firebaseSubscribeLeaderboard((entries) => {
    _lbLiveData = entries.map(NLSecurity.sanitizeLeaderEntry).filter(Boolean);
    _computeRarityFromFirebase(scoredAccounts(_lbLiveData));
    renderLiveLeaderboard();
    refreshAccountNames();
  });
}

/** Berechnet Seltenheits-Daten aus Firebase-Einträgen */
function _computeRarityFromFirebase(entries) {
  const real = entries.filter((e) => !e.isTestUser);
  const total = real.length;
  if (total < 2) {
    state._rarityData = {};
    return;
  }
  const badgeCounts = {},
    achCounts = {};
  real.forEach((e) => {
    (e.allBadges || []).forEach((n) => {
      badgeCounts[n] = (badgeCounts[n] || 0) + 1;
    });
    (e.allAchievements || []).forEach((id) => {
      achCounts[id] = (achCounts[id] || 0) + 1;
    });
  });
  state._rarityData = { badgeCounts, achCounts, total };
}

let _lbPage = 1;
const LB_PAGE_SIZE = 12;

function setLeaderboardPage(page) {
  _lbPage = Math.max(1, page);
  renderLiveLeaderboard();
}

function leaderboardPager(totalPages) {
  const buttons = [`<button type="button" class="btn btn-ghost btn-sm" onclick="setLeaderboardPage(${_lbPage - 1})" ${_lbPage <= 1 ? 'disabled' : ''}>Zurück</button>`];
  for (let page = 1; page <= totalPages; page += 1) {
    buttons.push(`<button type="button" class="btn btn-ghost btn-sm" onclick="setLeaderboardPage(${page})" ${page === _lbPage ? 'aria-current="page"' : ''}>${page}</button>`);
  }
  buttons.push(`<button type="button" class="btn btn-ghost btn-sm" onclick="setLeaderboardPage(${_lbPage + 1})" ${_lbPage >= totalPages ? 'disabled' : ''}>Weiter</button>`);
  return buttons.join('');
}

function showLeaderboardPages(html) {
  const top = document.getElementById('lbPageTop');
  const bottom = document.getElementById('lbPageBottom');
  if (top) top.innerHTML = html;
  if (bottom) bottom.innerHTML = html;
}

function filterLeaderboardLive(mod, btn) {
  _lbLiveFilter = mod;
  _lbPage = 1;
  document.querySelectorAll('.lb-filter-btn').forEach((b) => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderLiveLeaderboard();
}

/** Titelfarbe je Seltenheit des Achievements */
function _getTitleRarityColor(achId) {
  if (!achId || !state._rarityData?.total) return 'var(--title-color)';
  const count = state._rarityData.achCounts?.[achId] || 0;
  const pct = Math.round((count / state._rarityData.total) * 100);
  if (pct >= 80) return '#3dba7a';
  if (pct >= 60) return '#3b82f6';
  if (pct >= 40) return '#7a8aac';
  if (pct >= 20) return '#f59e0b';
  return '#e05555';
}

/** Ewigkeits-Ranking: Alle User (aktiv + archiviert) */
async function renderUmfrageResults() {
  if (!NLSecurity.isAdmin()) return;
  const wrap = document.getElementById('umfrageResultsWrap');
  if (!wrap) return;
  wrap.innerHTML = '<p style="color:var(--text-muted);font-size:0.84rem">⏳ Lade…</p>';
  const allData =
    typeof window.firebaseGetUmfrage === 'function' ? await window.firebaseGetUmfrage() : [];
  wrap.innerHTML = `
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px;
      padding:10px 14px;background:rgba(255,255,255,0.03);border-radius:10px;border:1px solid var(--card-border)">
<span style="font-size:0.78rem;color:var(--text-muted);font-weight:700">📅 Zeitraum:</span>
      <div class="date-pill" onclick="document.getElementById('umfrageFrom').showPicker()">
        <input type="date" id="umfrageFrom" oninput="updateDatePill(this)" style="color-scheme:dark">
        <span class="date-pill-label" id="umfrageFrom-lbl">📅 Von</span>
      </div>
      <span style="color:var(--text-muted);font-size:0.78rem">–</span>
      <div class="date-pill" onclick="document.getElementById('umfrageTo').showPicker()">
        <input type="date" id="umfrageTo" oninput="updateDatePill(this)" style="color-scheme:dark">
        <span class="date-pill-label" id="umfrageTo-lbl">📅 Bis</span>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="_applyUmfrageFilter()" style="font-size:0.78rem">🔍 Filtern</button>
<button class="btn btn-ghost btn-sm" onclick="_clearUmfrageFilter()" style="font-size:0.78rem">✕</button>
      <span id="umfrageFilterInfo" style="font-size:0.75rem;color:var(--prestige-color)"></span>
    </div>
    <div id="umfrageBody"></div>`;
  window._umfrageAllData = allData;
  _renderUmfrageBody(allData);
}

function _applyUmfrageFilter() {
  const from = document.getElementById('umfrageFrom')?.value;
  const to = document.getElementById('umfrageTo')?.value;
  let data = window._umfrageAllData || [];
  if (from) {
    const f = new Date(from).setHours(0, 0, 0, 0);
    data = data.filter((r) => (r.ts || 0) >= f);
  }
  if (to) {
    const t = new Date(to).setHours(23, 59, 59, 999);
    data = data.filter((r) => (r.ts || 0) <= t);
  }
  const info = document.getElementById('umfrageFilterInfo');
  if (info)
    info.textContent = from || to ? `${data.length} Ergebnis${data.length !== 1 ? 'se' : ''}` : '';
  _renderUmfrageBody(data);
}

function _clearUmfrageFilter() {
  const fi = document.getElementById('umfrageFilterInfo');
  if (fi) fi.textContent = '';
  const f = document.getElementById('umfrageFrom');
  if (f) f.value = '';
  const t = document.getElementById('umfrageTo');
  if (t) t.value = '';
  _renderUmfrageBody(window._umfrageAllData || []);
}

async function _deleteUmfrageEntry(name) {
  if (!NLSecurity.isAdmin()) return;
  if (!confirm(`Antwort von „${name}" wirklich löschen?`)) return;
  if (typeof window.firebaseDeleteUmfrage === 'function') await window.firebaseDeleteUmfrage(name);
  window._umfrageAllData = (window._umfrageAllData || []).filter((r) => r.name !== name);
  _applyUmfrageFilter();
  showToast(`🗑️ Antwort von ${name} gelöscht.`);
}

function _renderUmfrageBody(data) {
  const body = document.getElementById('umfrageBody');
  if (!body) return;
  const fmt = (ts) => {
    if (!ts) return '–';
    const d = new Date(ts);
    return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
  };

  if (!data.length) {
    body.innerHTML =
      '<p style="color:var(--text-muted);font-size:0.84rem">Keine Antworten im gewählten Zeitraum.</p>';
    return;
  }

  let html = `<div style="font-size:0.72rem;font-weight:800;color:var(--text-muted);text-transform:uppercase;
    letter-spacing:0.08em;margin-bottom:12px">📊 ${data.length} Antwort${data.length !== 1 ? 'en' : ''} gesamt</div>`;

  UMFRAGE_FRAGEN.forEach((q) => {
    if (q.type === 'conditional_text' || q.type === 'sub_textarea') return;

    html += `<div style="margin-bottom:18px;padding:14px 16px;background:rgba(255,255,255,0.03);
      border:1px solid var(--card-border);border-radius:12px">
      <div style="font-weight:800;font-size:0.86rem;color:var(--cream);margin-bottom:10px">${q.label}</div>`;

    if (q.type === 'stars') {
      const vals = data.map((r) => parseFloat(r.answers?.[q.id])).filter((n) => !isNaN(n));
      if (!vals.length) {
        html +=
          '<p style="color:var(--text-muted);font-size:0.8rem">Noch keine Antworten.</p></div>';
        return;
      }
      const avg = (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
      html += `<div style="font-size:1.1rem;font-weight:800;color:var(--prestige-color);margin-bottom:8px">Ø ${avg} ⭐ / ${q.max}</div>`;
      Array.from({ length: q.max }, (_, i) => i + 1).forEach((n) => {
        const cnt = vals.filter((v) => Math.round(v) === n).length;
        const pct = vals.length > 0 ? Math.round((cnt / vals.length) * 100) : 0;
        html += `<div style="margin-bottom:5px;display:flex;align-items:center;gap:8px">
<span style="width:20px;text-align:center">⭐</span>
          <div style="flex:1">
            <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:2px">
              <span style="color:var(--text-muted)">${q.starLabels?.[n - 1] || ''}</span>
              <span style="font-weight:800;color:var(--prestige-color)">${cnt} (${pct}%)</span>
            </div>
            <div style="background:rgba(255,255,255,0.07);border-radius:50px;height:7px">
              <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,rgba(90,106,138,0.5),var(--prestige-color));border-radius:50px"></div>
            </div>
          </div></div>`;
      });
    } else if (q.type === 'emoji_scale') {
      const vals = data.map((r) => r.answers?.[q.id]).filter(Boolean);
      if (!vals.length) {
        html +=
          '<p style="color:var(--text-muted);font-size:0.8rem">Noch keine Antworten.</p></div>';
        return;
      }
      const numVals = vals.map(Number).filter((n) => !isNaN(n));
      const avg = numVals.length
        ? (numVals.reduce((a, b) => a + b, 0) / numVals.length).toFixed(1)
        : '–';
      html += `<div style="font-size:1rem;font-weight:800;color:var(--prestige-color);margin-bottom:8px">Ø ${avg}</div>`;
      q.options.forEach((o) => {
        const cnt = vals.filter((v) => v === o.val).length;
        const pct = vals.length > 0 ? Math.round((cnt / vals.length) * 100) : 0;
        html += `<div style="margin-bottom:5px;display:flex;align-items:center;gap:8px">
          <span style="font-size:1.2rem;width:28px;text-align:center">${o.emoji}</span>
          <div style="flex:1">
            <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:2px;gap:8px">
              <span style="color:var(--text-muted);white-space:nowrap;flex-shrink:0">${o.label}</span>
              <span style="font-weight:800;color:var(--prestige-color);white-space:nowrap">${cnt} (${pct}%)</span>
            </div>
            <div style="background:rgba(255,255,255,0.07);border-radius:50px;height:7px">
              <div style="height:100%;width:${vals.length ? Math.round((cnt / vals.length) * 100) : 0}%;
                background:linear-gradient(90deg,rgba(90,106,138,0.5),var(--prestige-color));border-radius:50px"></div>
            </div>
          </div></div>`;
      });
    } else if (q.type === 'radio') {
      const counts = {};
      q.options.forEach((o) => (counts[o] = 0));
      data.forEach((r) => {
        const a = r.answers?.[q.id];
        if (a !== undefined && counts[a] !== undefined) counts[a]++;
      });
      const maxC = Math.max(...Object.values(counts), 1);
      Object.entries(counts).forEach(([opt, cnt]) => {
        const pct = data.length > 0 ? Math.round((cnt / data.length) * 100) : 0;
        html += `<div style="margin-bottom:6px">
          <div style="display:flex;justify-content:space-between;font-size:0.79rem;margin-bottom:2px">
            <span style="color:var(--text-muted)">${opt}</span>
            <span style="font-weight:800;color:var(--prestige-color)">${cnt} (${pct}%)</span>
          </div>
          <div style="background:rgba(255,255,255,0.07);border-radius:50px;height:7px">
            <div style="height:100%;width:${Math.round((cnt / maxC) * 100)}%;
              background:linear-gradient(90deg,rgba(90,106,138,0.5),var(--prestige-color));border-radius:50px"></div>
          </div></div>`;
      });
    } else if (q.type === 'textarea') {
      const answers = data
        .map((r) => ({ txt: (r.answers?.[q.id] || '').trim(), name: r.name, ts: r.ts }))
        .filter((x) => x.txt);
      if (!answers.length) {
        html += '<p style="color:var(--text-muted);font-size:0.81rem">Keine Antworten.</p>';
      } else
        answers.forEach(({ txt, name, ts }) => {
          html += `<div style="padding:7px 10px;background:rgba(255,255,255,0.04);border-radius:8px;
          margin-bottom:5px;font-size:0.81rem">
          <span style="color:var(--text-muted);font-size:0.70rem">${NLSecurity.esc(name || '?')} · ${fmt(ts)} — </span>${NLSecurity.esc(txt)}</div>`;
        });
    }
    html += '</div>';
  });

  // Einzel-Antworten mit Löschen-Button
  html +=
    `<div style="font-size:0.72rem;font-weight:800;color:var(--text-muted);text-transform:uppercase;
    letter-spacing:0.08em;margin:16px 0 8px">📝 Alle Einzel-Antworten</div>
    <div style="display:flex;flex-direction:column;gap:5px">` +
    data
      .map((r) => {
        const chips = UMFRAGE_FRAGEN.filter(
          (q) => !['textarea', 'sub_textarea', 'conditional_text'].includes(q.type)
        )
          .map((q) => {
            const a = r.answers?.[q.id];
            if (!a) return '';
            const disp =
              q.type === 'stars'
                ? `⭐${a}`
                : q.type === 'emoji_scale'
                  ? q.options.find((o) => o.val === a)?.emoji || a
                  : a.length > 20
                    ? a.slice(0, 18) + '…'
                    : a;
            return `<span style="background:rgba(255,255,255,0.07);border-radius:4px;padding:1px 7px;
            font-size:0.72rem;color:var(--text-muted)">${NLSecurity.esc(disp)}</span>`;
          })
          .filter(Boolean)
          .join(' ');
        return `<div style="padding:8px 12px;background:rgba(255,255,255,0.03);border-radius:8px;
        border-left:2px solid var(--prestige-color);display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div style="flex:1;min-width:0;font-size:0.79rem">
          <strong style="color:var(--prestige-color)">${NLSecurity.esc(r.name || '?')}</strong>
          <span style="color:var(--text-muted);margin-left:8px;font-size:0.74rem">${fmt(r.ts)}</span>
          <div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:4px">${chips}</div>
        </div>
        <button onclick="_deleteUmfrageEntry(this.dataset.user)" data-user="${NLSecurity.esc(r.name || '')}"
          style="flex-shrink:0;background:rgba(239,68,68,0.10);border:1px solid rgba(239,68,68,0.3);
          color:#ef4444;border-radius:7px;padding:4px 10px;cursor:pointer;font-size:0.75rem;font-family:var(--font-main)"
          onmouseover="this.style.background='rgba(239,68,68,0.22)'"
          onmouseout="this.style.background='rgba(239,68,68,0.10)'">🗑️</button>
      </div>`;
      })
      .join('') +
    '</div>';

  body.innerHTML = html;
}

/** Datum-Pill: Label nach Auswahl aktualisieren */
function updateDatePill(input) {
  const disp = document.getElementById(input.id + '-lbl');
  if (!disp) return;
  if (input.value) {
    const [y, m, d] = input.value.split('-');
    disp.textContent = `📅 ${d}.${m}.${y}`;
  } else {
    const isTo = input.id.toLowerCase().endsWith('to');
    disp.textContent = isTo ? '📅 Bis' : '📅 Von';
  }
}

function scrollToMeInEwigkeit() {
  const meRow = document.getElementById('ewigkeitMeRow');
  if (!meRow) {
    showToast('⚠️ Du bist nicht im Ewigkeits-Ranking.');
    return;
  }
  meRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
  meRow.style.outline = '2px solid var(--prestige-color)';
  meRow.style.transition = 'outline 1s';
  setTimeout(() => {
    meRow.style.outline = '2px solid transparent';
  }, 1800);
  setTimeout(() => {
    meRow.style.outline = '';
    meRow.style.transition = '';
  }, 2500);
}

async function showEwigkeitsRankingLive(btn) {
  const wrap = document.getElementById('lbTableWrap');
  if (!wrap) return;
  document.querySelectorAll('.lb-filter-btn').forEach((b) => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  _lbLiveFilter = '__ewigkeit__';
  showLeaderboardPages('');
  wrap.innerHTML =
    '<p style="color:var(--text-muted);font-size:0.84rem">⏳ Lade Ewigkeits-Ranking…</p>';

  let users = [];
  try {
    users = (await window.firebaseGetAllUsersIncludeArchiv())
      .map(NLSecurity.sanitizeLeaderEntry)
      .filter(Boolean);
    const accounts = await accountNameSet();
    if (accounts) users = users.filter((entry) => entry.name && accounts.has(entry.name) && !entry.isTestUser);
  } catch (e) {
    wrap.innerHTML = '<p style="color:var(--error)">Fehler beim Laden.</p>';
    return;
  }

  users.sort((a, b) => (b.totalXP || b.xp || 0) - (a.totalXP || a.xp || 0));
  if (!users.length) {
    wrap.innerHTML = '<p style="color:var(--text-muted)">Keine Einträge.</p>';
    return;
  }

  const isSuperAdmin = state._isSuperAdmin;
  let html = `<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap">
    <span style="font-size:0.72rem;font-weight:800;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.08em">
      🌐 Ewigkeits-Ranking — Alle Teilnehmer inkl. Archiv (${users.length})
    </span>
    <button onclick="scrollToMeInEwigkeit()" style="padding:3px 11px;border-radius:50px;border:1.5px solid var(--prestige-color);background:rgba(120,138,172,0.10);color:var(--prestige-color);font-size:0.70rem;font-weight:800;cursor:pointer;white-space:nowrap;font-family:var(--font-main)">👉 Finde mich!</button>
  </div>
  <table class="lb-table">
    <th>#</th><th></th><th>Name</th><th>Modul</th><th>XP</th><th>Kohle</th><th>Abzeichen</th><th>👁️</th>
  </tr></thead><tbody>`;

  users.forEach((e, i) => {
    if (!e || !e.name) return;
    const isMe = e.name === state.name;
    const medal = ['🥇', '🥈', '🥉'][i] || '';
    const prestI =
      e.prestige > 0 ? (window.getPrestigeConfig || (() => ({})))(e.prestige)?.icon || '' : '';
    const archivedBadge = e.isArchived
      ? ' <span style="font-size:0.60rem;color:var(--text-muted);background:rgba(255,255,255,0.05);padding:1px 5px;border-radius:4px">Archiv</span>'
      : '';
    const safeEntry = NLSecurity.packEntry(e);
    const titleColor = _getTitleRarityColor(e.activeTitleId);
    const titleBefore =
      e.activeTitle && e.titlePos !== 'suffix'
        ? `<span style="font-size:0.70rem;color:${titleColor};display:block;line-height:1.2">${NLSecurity.esc(e.activeTitle)}</span>`
        : '';
    const titleAfter =
      e.activeTitle && e.titlePos === 'suffix'
        ? ` <span style="font-size:0.70rem;color:${titleColor}">${NLSecurity.esc(e.activeTitle)}</span>`
        : '';
    const meId = isMe ? ' id="ewigkeitMeRow"' : '';
    html += `<tr${isMe ? ' class="me"' : ''}${meId}>
      <td class="place">${medal || i + 1}</td>
      <td class="prestige-icon-col">${NLSecurity.esc(prestI)}</td>
      <td>${titleBefore}${isMe ? '👉 ' : ''}<strong>${NLSecurity.esc(e.name)}</strong>${archivedBadge}${titleAfter}</td>
      <td style="font-size:0.8rem;color:var(--text-muted)">${NLSecurity.esc(e.module || '–')}</td>
      <td><strong>${NLSecurity.num(e.totalXP || e.xp, 0, 5000000, 0).toLocaleString('de-DE')}</strong></td>
      <td>${shownKohle(e).toLocaleString('de-DE')}</td>
      <td><strong>${NLSecurity.num(e.badges, 0, 10000, 0)}</strong></td>
      <td><button class="lb-eye-btn" onclick="openUserDetailLive(this)" data-entry="${safeEntry}">👁️</button></td>
    </tr>`;
  });
  html += '</tbody></table>';
  wrap.innerHTML = html;
}

function acceptLeaderboard() {
  state.lbConsent = true;
  state.lbOptOut = false;
  state.lbToggles = (state.lbToggles || 0) + 1;
  saveState();
  checkAchievements();
  renderLiveLeaderboard();
}

async function leaveLeaderboard() {
  state.lbOptOut = true;
  state.lbToggles = (state.lbToggles || 0) + 1;
  saveState();
  if (state.name && typeof firebase !== 'undefined' && firebase.database) {
    const key = typeof _fbKey === 'function' ? _fbKey(state.name) : state.name;
    try {
      await firebase.database().ref('leaderboard/' + key).remove();
    } catch (error) {
      console.warn('Bestenliste:', error);
    }
  }
  checkAchievements();
  renderLiveLeaderboard();
}

function shareSocial(text) {
  if (!state.name || typeof firebase === 'undefined' || !firebase.database) return;
  const key = Date.now().toString(36);
  firebase.database().ref('social/' + key).set({
    name: state.name,
    text: String(text || '').slice(0, 160),
    ts: Date.now(),
    hearts: {}
  }).catch(() => showToast('Das konnte nicht geteilt werden.'));
}

function shareMyStreak() {
  shareSocial('🔥 Streak: ' + (state.streakFactor || 0) + ' Tage.');
}

function shareMyXp() {
  shareSocial('⚡ Gesamt-XP: ' + (state.totalXP || state.xp || 0));
}

function shareMyPrestige() {
  const rank = typeof getCurrentRank === 'function' ? getCurrentRank() : { name: 'Start' };
  shareSocial('✦ Prestige ' + (state.prestige || 0) + ' · Rang: ' + rank.name);
}

function shareModalProgress() {
  const icon = document.getElementById('achModalIcon')?.textContent || '⭐';
  const title = document.getElementById('achModalTitle')?.textContent || 'Fortschritt';
  shareSocial(icon + ' ' + title);
  closeAchievementModal();
}

async function reactSocial(key, mine) {
  if (!state.name || mine === state.name) return;
  try {
    await firebase.database().ref('social/' + key + '/hearts/' + state.name).set(true);
  } catch (error) {
    showToast('Die Reaktion wurde nicht gespeichert.');
  }
}

function renderSocialFeed(items) {
  const feed = document.getElementById('socialFeed');
  if (!feed) return;
  const rows = Object.entries(items || {})
    .filter(([, value]) => value && value.name && value.text)
    .sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0))
    .slice(0, 40);
  feed.innerHTML = rows.length
    ? rows.map(([key, value]) => {
        const hearts = Object.keys(value.hearts || {}).length;
        const mine = value.name === state.name;
        return `<div class="social-card"><strong>${NLSecurity.esc(value.name)}</strong><p>${NLSecurity.esc(value.text)}</p>` +
          `<div class="social-react"><button type="button" class="btn btn-ghost btn-sm" onclick="reactSocial('${key}','${NLSecurity.esc(value.name)}')" ${mine ? 'disabled' : ''}>♥️ ${hearts || ''}</button></div></div>`;
      }).join('')
    : '<div class="social-card"><p class="hint">Noch nichts geteilt.</p></div>';
}

function renderNewsFeed(items) {
  const feed = document.getElementById('newsFeed');
  if (!feed) return;
  const rows = Object.entries(items || {})
    .filter(([, value]) => value && value.text)
    .sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0))
    .slice(0, 40);
  feed.innerHTML = rows.length
    ? rows.map(([, value]) => `<div class="social-card"><p>${NLSecurity.esc(value.text)}</p></div>`).join('')
    : '<div class="social-card"><p class="hint">Noch keine News.</p></div>';
}

function openNewsEditor() {
  if (!(window.NLSecurity && NLSecurity.isAdmin())) return;
  const editor = document.getElementById('newsEditor');
  if (editor) editor.hidden = !editor.hidden;
}

async function postNews() {
  if (!(window.NLSecurity && NLSecurity.isAdmin())) return;
  const input = document.getElementById('newsInput');
  const text = (input?.value || '').trim();
  if (!text) return;
  const key = Date.now().toString(36);
  try {
    await firebase.database().ref('news/' + key).set({ text: text.slice(0, 280), ts: Date.now() });
    input.value = '';
  } catch (error) {
    showToast('Die News wurde nicht gespeichert.');
  }
}

/* ===== ABZEICHEN-EDITOR (Admin-Zahnrad im ABZeichen-Tab) ===== */

let _badgeSettings = {};
let _badgeSettingsUnsub = null;
let _badgeEditorCurrent = null;

/** Liefert alle Badges aus CODES[] in einer flachen Liste für den Editor. */
function listEditableBadges() {
  const list = [];
  if (typeof CODES !== 'undefined') {
    CODES.forEach((c) => {
      if (!c.badge || c.adminOnly) return; // Admin-Testcodes auslassen
      list.push({
        id: 'code:' + c.hash,
        kind: 'code',
        hash: c.hash,
        defaultXp: c.xp || 0,
        defaultName: c.badge.name || '',
        defaultDesc: c.badge.desc || '',
        emoji: c.badge.emoji || '🏅'
      });
    });
  }
  return list;
}

/** Override-Werte eines Badges anwenden (fallback auf Defaults). */
function badgeOverride(id) {
  return _badgeSettings[id.replace(/[.#$[\]/]/g, '_')] || {};
}

/** Live-Subscribe auf Overrides. Aufruf aus init(). */
function initBadgeSettings() {
  if (typeof window.firebaseSubscribeBadgeSettings !== 'function') return;
  if (_badgeSettingsUnsub) try { _badgeSettingsUnsub(); } catch (_) {}
  _badgeSettingsUnsub = window.firebaseSubscribeBadgeSettings((data) => {
    _badgeSettings = data || {};
    // Gear-Sichtbarkeit nachführen
    const gear = document.getElementById('badgeGear');
    if (gear) gear.hidden = !(window.NLSecurity && NLSecurity.isAdmin());
    // Wenn Editor offen: neu rendern
    if (!document.getElementById('badgeEditorModal')?.classList.contains('hidden')) {
      renderBadgeEditorList();
      if (_badgeEditorCurrent) renderBadgeEditorBody(_badgeEditorCurrent);
    }
  });
}

/** Prüft, ob der Rohcode zu einem konfigurierten Perma- oder Einmalcode passt.
 *  Gibt { badge, isSingle, singleCode } zurück oder null. */
function tryBadgeOverrideCode(raw) {
  const value = String(raw || '').trim();
  if (!value) return null;
  const badges = listEditableBadges();
  for (const b of badges) {
    const key = b.id.replace(/[.#$[\]/]/g, '_');
    const setting = _badgeSettings[key] || {};
    if (setting.permacode && setting.permacode === value) {
      return { badge: b, isSingle: false, singleCode: null, override: setting };
    }
    const codes = setting.singleCodes || {};
    if (codes[value] && !codes[value].used) {
      return { badge: b, isSingle: true, singleCode: value, override: setting };
    }
  }
  return null;
}

/** Löst einen Treffer aus tryBadgeOverrideCode ein: CODES-Objekt rekonstruieren,
 *  Override-Felder anwenden, processCode nutzen. */
function redeemBadgeOverrideMatch(match, fb, input) {
  const code = (typeof CODES !== 'undefined')
    ? CODES.find((c) => c.hash === match.badge.hash)
    : null;
  if (!code) return;
  // Mehrfach einlösen desselben Badges verhindern
  if (state.usedCodes.some((c) => c.hash === code.hash)) {
    if (fb) _showCodeFeedback(fb, 'error', '⚠️ Dieses Abzeichen ist bereits freigeschaltet.');
    else showToast('Bereits freigeschaltet.');
    return;
  }
  // Override anwenden (nur für diesen Aufruf)
  const originalXp = code.xp;
  const originalBadge = { ...code.badge };
  if (Number.isFinite(match.override.xp) && match.override.xp > 0) code.xp = match.override.xp;
  if (match.override.name) code.badge = { ...code.badge, name: match.override.name };
  if (match.override.desc) code.badge = { ...code.badge, desc: match.override.desc };
  try {
    processCode(code, input, fb);
  } finally {
    code.xp = originalXp;
    code.badge = originalBadge;
  }
  // Einmalcode als genutzt markieren
  if (match.isSingle && typeof window.firebaseMarkSingleCodeUsed === 'function') {
    window.firebaseMarkSingleCodeUsed(match.badge.id, match.singleCode, state.name)
      .catch((e) => console.warn('Einmalcode markieren:', e));
  }
}

/** Editor-Modal öffnen. */
function openBadgeEditor() {
  if (!(window.NLSecurity && NLSecurity.isAdmin())) return;
  openModal('badgeEditorModal');
  renderBadgeEditorList();
}

function renderBadgeEditorList() {
  const nav = document.getElementById('badgeEditorNav');
  if (!nav) return;
  const list = listEditableBadges();
  nav.innerHTML = list.map((b) => {
    const o = badgeOverride(b.id);
    const name = o.name || b.defaultName;
    const active = _badgeEditorCurrent === b.id ? ' active' : '';
    return `<button type="button" class="admin-sub${active}" onclick="selectBadgeInEditor('${b.id}')">${b.emoji} ${NLSecurity.esc(name)}</button>`;
  }).join('');
  if (!_badgeEditorCurrent && list.length) selectBadgeInEditor(list[0].id);
}

function selectBadgeInEditor(id) {
  _badgeEditorCurrent = id;
  renderBadgeEditorList();
  renderBadgeEditorBody(id);
}

function renderBadgeEditorBody(id) {
  const body = document.getElementById('badgeEditorBody');
  if (!body) return;
  const list = listEditableBadges();
  const b = list.find((x) => x.id === id);
  if (!b) { body.innerHTML = '<p class="hint">Unbekanntes Abzeichen.</p>'; return; }
  const o = badgeOverride(b.id);
  const singleEntries = Object.entries(o.singleCodes || {})
    .sort(([, a], [, bb]) => (bb.ts || 0) - (a.ts || 0));
  const singleHtml = singleEntries.length
    ? '<div class="single-code-list">' + singleEntries.map(([code, info]) => {
        const cls = info.used ? 'single-code used' : 'single-code open';
        const meta = info.used
          ? '<span class="single-meta">eingelöst' + (info.usedBy ? ' von ' + NLSecurity.esc(info.usedBy) : '') + '</span>'
          : '<span class="single-meta">offen</span>';
        return `<div class="${cls}"><code>${NLSecurity.esc(code)}</code>${meta}` +
          `<button type="button" class="btn btn-ghost btn-sm" onclick="deleteSingleCode('${b.id}','${NLSecurity.esc(code)}')">✕</button></div>`;
      }).join('') + '</div>'
    : '<p class="hint" style="margin:6px 0">Noch keine Einmalcodes erzeugt.</p>';
  body.innerHTML = `
    <div class="badge-editor-form">
      <div class="field-row"><label>Name</label><input id="beName" class="field-input" maxlength="80" value="${NLSecurity.esc(o.name || b.defaultName)}" /></div>
      <div class="field-row"><label>Beschreibung</label><textarea id="beDesc" class="field-input" maxlength="240" rows="2">${NLSecurity.esc(o.desc || b.defaultDesc)}</textarea></div>
      <div class="field-row two-col">
        <div><label>XP</label><input id="beXp" type="number" min="0" max="100000" class="field-input" value="${Number.isFinite(o.xp) ? o.xp : b.defaultXp}" /></div>
        <div><label>Kohle-Override (−1 = Standard)</label><input id="beKohle" type="number" min="-1" max="100000" class="field-input" value="${Number.isFinite(o.kohle) ? o.kohle : -1}" /></div>
      </div>
      <div class="field-row"><label>Permacode (mehrfach einlösbar, leer = keiner)</label><input id="bePerma" class="field-input" maxlength="64" value="${NLSecurity.esc(o.permacode || '')}" placeholder="z. B. TECHNIK2026" /></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
        <button type="button" class="btn btn-gold btn-sm" onclick="saveBadgeEditor('${b.id}')">💾 Speichern</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="generateSingleCode('${b.id}')">➕ Einmalcode erzeugen</button>
      </div>
      <div style="margin-top:14px">
        <strong>Einmalcodes</strong>
        ${singleHtml}
      </div>
    </div>`;
}

async function saveBadgeEditor(id) {
  const name = document.getElementById('beName')?.value || '';
  const desc = document.getElementById('beDesc')?.value || '';
  const xp = parseInt(document.getElementById('beXp')?.value || '0', 10) || 0;
  const kohle = parseInt(document.getElementById('beKohle')?.value || '-1', 10);
  const perma = (document.getElementById('bePerma')?.value || '').trim();
  try {
    await window.firebaseSaveBadgeSetting(id, { name, desc, xp, kohle, permacode: perma });
    showToast('Gespeichert.');
  } catch (e) {
    showToast(e && e.message ? e.message : 'Speichern fehlgeschlagen.');
  }
}

async function generateSingleCode(id) {
  try {
    const code = await window.firebaseGenerateSingleCode(id);
    showToast('Neuer Einmalcode: ' + code);
  } catch (e) {
    showToast(e && e.message ? e.message : 'Code erzeugen fehlgeschlagen.');
  }
}

async function deleteSingleCode(id, code) {
  if (!confirm('Einmalcode "' + code + '" wirklich löschen?')) return;
  try {
    await window.firebaseDeleteSingleCode(id, code);
    showToast('Gelöscht.');
  } catch (e) {
    showToast(e && e.message ? e.message : 'Löschen fehlgeschlagen.');
  }
}

/** Instagram-Button im ABZeichen-Tab: Link wurde geöffnet → Confirm-Button freischalten. */
function markInstaOpened() {
  state._instaOpened = true;
  const btn = document.getElementById('instaConfirmBtn');
  if (btn) btn.classList.add('highlighted');
}

/** Instagram-Folgen bestätigen → Code automatisch einlösen. */
function confirmInstaFollow() {
  const codeHash = '6ad3c8eb669dfc6cb7f5e726bd0e23cc3679daa4e051cf3afd5469e7e1ba80a2';
  if (state.usedCodes.some((c) => c.hash === codeHash)) {
    showToast('Abzeichen ist bereits freigeschaltet.');
    return;
  }
  const found = CODES.find((c) => c.hash === codeHash);
  if (!found) return;
  processCode(found, null, null);
}

function initSocial() {
  if (typeof firebase === 'undefined' || !firebase.database) return;
  const gear = document.getElementById('newsGear');
  if (gear) gear.hidden = !(window.NLSecurity && NLSecurity.isAdmin());
  firebase.database().ref('social').on('value', (snap) => renderSocialFeed(snap.val()));
  firebase.database().ref('news').on('value', (snap) => renderNewsFeed(snap.val()));
  initAbzBox();
}

/** ABZ-Box: Datum als yyyy-mm-dd im lokalen Kalender. */
function _abzBoxDateKey() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

let _abzBoxUnsub = null;

/** ABZ-Box: Status prüfen, Button-UI aktualisieren, Live-Listener für Geschenke starten. */
async function initAbzBox() {
  if (!state.name) return;
  if (typeof window.firebaseAbzBoxStatus !== 'function') return;
  const today = _abzBoxDateKey();
  // Neuer Tag → Zähler zurücksetzen
  if (state.abzBoxClaimDate !== today) {
    state.abzBoxClaimDate = today;
    state.abzBoxClaimedCount = 0;
    saveState();
  }
  try {
    const status = await window.firebaseAbzBoxStatus(state.name);
    updateAbzBoxUi(status.sentToday, status.gifts);
    // Bereits eingetroffene Geschenke beim Start einlösen (für Nutzer, die später am Tag öffnen)
    claimAbzBoxGifts(status.gifts);
  } catch (e) {
    console.warn('ABZ-Box Status:', e);
  }
  // Live-Listener (einmal aktiv)
  if (_abzBoxUnsub) try { _abzBoxUnsub(); } catch (_) {}
  if (typeof window.firebaseSubscribeAbzBoxGifts === 'function') {
    _abzBoxUnsub = window.firebaseSubscribeAbzBoxGifts(state.name, (dateKey, count) => {
      if (dateKey !== _abzBoxDateKey()) return;
      claimAbzBoxGifts(count);
    });
  }
}

/** Delta der heute eingetroffenen Geschenke einlösen. */
function claimAbzBoxGifts(totalToday) {
  const today = _abzBoxDateKey();
  if (state.abzBoxClaimDate !== today) {
    state.abzBoxClaimDate = today;
    state.abzBoxClaimedCount = 0;
  }
  const already = state.abzBoxClaimedCount || 0;
  const delta = Math.max(0, Math.floor(totalToday || 0) - already);
  if (delta <= 0) return;
  state.abzBoxClaimedCount = already + delta;
  saveState();
  for (let i = 0; i < delta; i++) {
    awardXp(10, { kohle: 10, float: i === 0 });
  }
  showToast('📦 ABZ-Box erhalten: +' + (delta * 10) + ' XP · +' + (delta * 10) + ' Kohle');
  renderAll();
  if (typeof window.firebaseUploadScore === 'function') {
    window.firebaseUploadScore(state).catch((e) => console.warn('Firebase Upload:', e));
  }
}

/** Button-UI synchronisieren. */
function updateAbzBoxUi(sentToday, giftsReceived) {
  const btn = document.getElementById('abzBoxBtn');
  if (!btn) return;
  const info = document.getElementById('abzBoxInfo');
  if (sentToday) {
    btn.disabled = true;
    btn.textContent = '📦 Heute verschenkt';
  } else {
    btn.disabled = false;
    btn.textContent = '📦 ABZ-Box verschenken';
  }
  if (info) {
    const received = Number(giftsReceived || 0);
    info.textContent = received > 0
      ? '🎁 Heute ' + received + ' ABZ-Box' + (received === 1 ? '' : 'en') + ' erhalten.'
      : 'Noch keine Box heute erhalten. Verschenke eine, bekommst du +50 XP und +10 Kohle.';
  }
}

/** Sender-Flow: Verschenken, Belohnung gutschreiben, UI sperren. */
async function sendAbzBox() {
  if (!state.name) { showToast('Erst anmelden.'); return; }
  const today = _abzBoxDateKey();
  if (state.abzBoxSentDate === today) {
    showToast('Heute bereits eine ABZ-Box verschenkt.');
    return;
  }
  if (typeof window.firebaseSendAbzBox !== 'function') {
    showToast('Firebase nicht verfügbar.');
    return;
  }
  const btn = document.getElementById('abzBoxBtn');
  if (btn) btn.disabled = true;
  try {
    const result = await window.firebaseSendAbzBox(state.name);
    state.abzBoxSentDate = today;
    const gained = awardXp(50, { kohle: 10 });
    saveState();
    renderAll();
    if (typeof window.firebaseUploadScore === 'function') {
      window.firebaseUploadScore(state).catch((e) => console.warn('Firebase Upload:', e));
    }
    showToast('📦 ABZ-Box an ' + result.count + ' TN verschenkt · +' + gained.xp + ' XP · +' + gained.kohle + ' Kohle');
    updateAbzBoxUi(true, state.abzBoxClaimedCount || 0);
  } catch (e) {
    showToast(e && e.message ? e.message : 'ABZ-Box fehlgeschlagen');
    if (btn) btn.disabled = false;
  }
}

function showModuleStatsLive(btn) {
  const wrap = document.getElementById('lbTableWrap');
  if (!wrap) return;

  // Filter-Buttons zurücksetzen, Modul-Ranking-Button aktiv
  document.querySelectorAll('.lb-filter-btn').forEach((b) => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  _lbLiveFilter = '__moduleranking__';
  showLeaderboardPages('');

  // Nur echte, aktive User (keine TestUser)
  const allUsers = scoredAccounts(_lbLiveData);

  // Nach Modul-Abkürzung gruppieren (alle 5 Module immer anzeigen)
  const ALL_MODULES = ['P&O', 'F', 'R&O', 'LV', 'D'];
  const byModule = {};
  ALL_MODULES.forEach((m) => (byModule[m] = []));
  allUsers.forEach((e) => {
    const m = e.module || '–';
    if (byModule[m]) byModule[m].push(e);
  });

  const stats = ALL_MODULES.map((mod) => {
    const users = byModule[mod];
    const n = users.length;
    if (n < 3) return { mod, n, insufficient: true };
    const avgXP = Math.round(users.reduce((s, u) => s + (u.totalXP || u.xp || 0), 0) / n);
    const avgBadges = (users.reduce((s, u) => s + (u.badges || 0), 0) / n).toFixed(1);
    return { mod, n, avgXP, avgBadges, insufficient: false };
  }).sort((a, b) => {
    if (a.insufficient && !b.insufficient) return 1;
    if (!a.insufficient && b.insufficient) return -1;
    return (b.avgXP || 0) - (a.avgXP || 0);
  });

  const rows = stats
    .map((s, i) =>
      s.insufficient
        ? `<tr>
        <td style="color:var(--text-muted)">${i + 1}</td>
        <td style="font-weight:700">${s.mod}</td>
        <td>${s.n}</td>
        <td colspan="2" style="color:var(--text-muted);font-size:0.82rem">Mind. 3 TN erforderlich</td>
       </tr>`
        : `<tr>
        <td style="color:var(--prestige-color);font-weight:700">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td>
        <td style="font-weight:800;color:var(--cream)">${s.mod}</td>
        <td style="color:var(--text-muted)">${s.n}</td>
        <td><strong style="color:var(--prestige-color)">${s.avgXP.toLocaleString('de-DE')}</strong></td>
        <td>${s.avgBadges}</td>
       </tr>`
    )
    .join('');

  wrap.innerHTML = `
    <div style="margin-bottom:10px">
      <span style="font-size:0.72rem;font-weight:800;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.08em">📈 Modul-Ranking — Ø-Werte je aktiver Teilnehmer</span>
    </div>
    <table class="lb-table">
      <thead><tr>
        <th>#</th><th>Modul</th><th>TN</th><th>Ø Gesamt-XP</th><th>Ø Abzeichen</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

function renderLiveLeaderboard() {
  const wrap = document.getElementById('lbTableWrap');
  if (!wrap) return;
  const gate = document.getElementById('lbConsent');
  const tools = document.getElementById('lbConsentTools');
  const open = state.lbConsent && !state.lbOptOut;
  if (gate) gate.hidden = open;
  if (tools) tools.hidden = !open;
  wrap.hidden = !open;
  const opt = document.getElementById('lbOptOut');
  if (opt) opt.hidden = !open;
  if (!open) {
    wrap.innerHTML = '';
    showLeaderboardPages('');
    return;
  }
  if (_lbLiveFilter === '__moduleranking__' || _lbLiveFilter === '__ewigkeit__') {
    showLeaderboardPages('');
    return;
  }
  const query = (document.getElementById('lbSearch')?.value || '').trim().toLowerCase();
  let data = scoredAccounts(_lbLiveData).sort((a, b) => (b.totalXP || b.xp || 0) - (a.totalXP || a.xp || 0));
  if (_lbLiveFilter !== 'all') data = data.filter((e) => e.module === _lbLiveFilter);
  if (query) data = data.filter((e) => String(e.name || '').toLowerCase().includes(query));
  const totalPages = Math.max(1, Math.ceil(data.length / LB_PAGE_SIZE));
  if (_lbPage > totalPages) _lbPage = totalPages;
  const start = (_lbPage - 1) * LB_PAGE_SIZE;
  const page = data.slice(start, start + LB_PAGE_SIZE);
  const count = document.getElementById('lbCount');
  if (count) count.textContent = data.length + ' Einträge · Seite ' + _lbPage + ' von ' + totalPages;
  showLeaderboardPages(data.length > LB_PAGE_SIZE ? leaderboardPager(totalPages) : '');
  if (data.length === 0) {
    wrap.innerHTML = '<p style="color:var(--text-muted);font-size:0.84rem">Keine Einträge vorhanden.</p>';
    return;
  }
  let html = `<table class="lb-table"><thead><tr>
    <th>#</th><th></th><th>Name</th><th>Modul</th><th>XP</th><th>Kohle</th><th>Abzeichen</th><th>👁️</th>
  </tr></thead><tbody>`;
  page.forEach((e, index) => {
    if (!e || !e.name) return;
    const rank = start + index;
    const isMe = e.name === state.name;
    const medal = rank === 0 ? '🥇' : rank === 1 ? '🥈' : rank === 2 ? '🥉' : '';
    const prestigeIcon = e.prestige > 0 ? (window.getPrestigeConfig || (() => ({})))(e.prestige)?.icon || '' : '';
    const safeEntry = NLSecurity.packEntry(e);
    const titleColor = _getTitleRarityColor(e.activeTitleId);
    const titleBefore = e.activeTitle && e.titlePos !== 'suffix' ? `<span style="font-size:0.70rem;color:${titleColor};display:block;line-height:1.2">${NLSecurity.esc(e.activeTitle)}</span>` : '';
    const titleAfter = e.activeTitle && e.titlePos === 'suffix' ? ` <span style="font-size:0.70rem;color:${titleColor}">${NLSecurity.esc(e.activeTitle)}</span>` : '';
    html += `<tr${isMe ? ' class="me"' : ''}>
      <td class="place">${medal || rank + 1}</td>
      <td class="prestige-icon-col">${NLSecurity.esc(prestigeIcon)}</td>
      <td>${titleBefore}${isMe ? '👉 ' : ''}<strong>${NLSecurity.esc(e.name)}</strong>${titleAfter}</td>
      <td style="font-size:0.8rem;color:var(--text-muted)">${NLSecurity.esc(e.module || '–')}</td>
      <td><strong>${NLSecurity.num(e.totalXP || e.xp, 0, 5000000, 0).toLocaleString('de-DE')}</strong></td>
      <td>${shownKohle(e).toLocaleString('de-DE')}</td>
      <td><strong>${NLSecurity.num(e.badges, 0, 10000, 0)}</strong></td>
      <td><button class="lb-eye-btn" onclick="openUserDetailLive(this)" data-entry="${safeEntry}">👁️</button></td>
    </tr>`;
  });
  html += '</tbody></table>';
  wrap.innerHTML = html;
}

function parseLeaderboard() {
  const raw = (document.getElementById('lbInput')?.value || '').trim();
  if (!raw) {
    showToast('⚠️ Bitte Inhalt von punkte.txt einfügen.');
    return;
  }

  const lines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const entries = [];
  const isAdmin = NLSecurity.isAdmin();

  for (const line of lines) {
    try {
      const obj = JSON.parse(decodeURIComponent(escape(atob(line))));
      let adminData = null;
      if (obj._d) {
        try {
          adminData = JSON.parse(decodeURIComponent(escape(atob(obj._d))));
        } catch (e) {}
      }
      entries.push({
        name: obj.n || '?',
        totalXP: obj.tx || obj.x || 0,
        xp: obj.x || 0,
        prestige: obj.p || 0,
        prestIcon: obj.pi || '–',
        rank: obj.rk || '–',
        title: obj.ti || '',
        titlePos: obj.tp || '',
        module: obj.mo || '',
        moduleAbbr: getModuleAbbr(obj.mo || ''),
        _admin: adminData
      });
    } catch (e) {
      console.warn('[LB] Ungültige Zeile:', line.slice(0, 30));
    }
  }

  // Eigenen Eintrag hinzufügen falls nicht vorhanden
  const me = entries.find((e) => e.name === state.name);
  if (!me) {
    const pc = getPrestigeConfig(state.prestige);
    entries.push({
      name: state.name,
      totalXP: state.totalXP || state.xp,
      xp: state.xp,
      prestige: state.prestige,
      prestIcon: pc.icon,
      rank: getCurrentRank().name,
      title: getActiveTitleText() || '',
      titlePos: state.activeTitle ? getAchById(state.activeTitle)?.title?.position || '' : '',
      module: effectiveModule || '',
      moduleAbbr: getModuleAbbr(effectiveModule),
      isMe: true,
      _admin: null
    });
  } else {
    me.isMe = true;
  }

  computeRarityFromEntries(entries);
  _lbAllEntries = entries;
  _lbCurrentFilter = 'all';

  // Filter-Leiste einblenden & zurücksetzen
  const fr = document.getElementById('lbFilterRow');
  if (fr) fr.style.display = 'flex';
  document
    .querySelectorAll('.lb-filter-btn')
    .forEach((b, i) => b.classList.toggle('active', i === 0));

  _renderLeaderboardTable(entries, isAdmin);
  showToast(`✅ ${entries.length} Einträge geladen.`);
}

function filterLeaderboard(filter, btn) {
  _lbCurrentFilter = filter;
  document.querySelectorAll('.lb-filter-btn').forEach((b) => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const isAdmin = NLSecurity.isAdmin();
  const filtered =
    filter === 'all'
      ? _lbAllEntries
      : _lbAllEntries.filter((e) => e.moduleAbbr === filter || e.isMe);
  _renderLeaderboardTable(filtered, isAdmin);
}

function _renderLeaderboardTable(entries, isAdmin) {
  const sorted = [...entries].sort((a, b) => b.totalXP - a.totalXP);
  const medals = ['🥇', '🥈', '🥉'];

  const rows = sorted
    .map((e, i) => {
      const nameDisplay = e.title
        ? (e.isMe ? '👉 ' : '') + formatNameWithTitle(e.name, e.title, e.titlePos)
        : (e.isMe ? '👉 ' : '') + NLSecurity.esc(e.name);
      const piCell = e.prestige > 0 ? e.prestIcon : '–';
      const eyeCell = isAdmin
        ? `<button class="lb-eye-btn" title="Details" onclick="openUserDetailAny(this)" data-entry="${NLSecurity.packEntry(e)}">👁️</button>`
        : '';
      return `<tr class="${e.isMe ? 'me' : ''}">
      <td class="place ${i < 3 ? 'place-' + (i + 1) : ''}">${medals[i] || '#' + (i + 1)}</td>
      <td>${nameDisplay}</td>
      <td class="prestige-icon-col">${NLSecurity.esc(piCell)}</td>
      <td>${NLSecurity.esc(e.rank)}</td>
      <td class="modul-col">${NLSecurity.esc(e.moduleAbbr || '–')}</td>
      <td><strong>${NLSecurity.num(e.totalXP, 0, 5000000, 0).toLocaleString('de-DE')} XP</strong></td>
      ${isAdmin ? `<td>${eyeCell}</td>` : ''}
    </tr>`;
    })
    .join('');

  document.getElementById('lbTableWrap').innerHTML = `<table class="lb-table"><thead><tr>
      <th>Platz</th><th>Name</th>
      <th class="prestige-icon-col" title="Prestige">✨</th>
      <th>Rang</th><th class="modul-col">Modul</th>
      <th>Gesamt-XP</th>${isAdmin ? '<th>👁️</th>' : ''}
    </tr></thead><tbody>${rows}</tbody></table>`;
}

function showModuleStats() {
  if (!_lbAllEntries.length) {
    showToast('⚠️ Bitte erst die Bestenliste laden.');
    return;
  }

  const byModule = {};
  _lbAllEntries.forEach((e) => {
    const m = e.module || '–';
    if (!byModule[m]) byModule[m] = [];
    byModule[m].push(e);
  });

  const stats = Object.entries(byModule)
    .map(([mod, users]) => {
      const n = users.length;
      if (n < 3) return { mod, n, insufficient: true };
      const avgXP = Math.round(users.reduce((s, u) => s + (u.totalXP || 0), 0) / n);
      const avgBadges = (users.reduce((s, u) => s + (u._admin?.badgeCount || 0), 0) / n).toFixed(1);
      const avgAch = (users.reduce((s, u) => s + (u._admin?.achCount || 0), 0) / n).toFixed(1);
      return { mod, n, avgXP, avgBadges, avgAch, insufficient: false };
    })
    .sort((a, b) => {
      if (a.insufficient && !b.insufficient) return 1;
      if (!a.insufficient && b.insufficient) return -1;
      return (b.avgXP || 0) - (a.avgXP || 0);
    });

  const rows = stats
    .map((s) =>
      s.insufficient
        ? `<tr><td class="modul-name">${s.mod}</td><td>${s.n}</td>
       <td colspan="3" class="module-stats-insufficient">Nicht genügend TN. (mind. 3)</td></tr>`
        : `<tr><td class="modul-name">${s.mod}</td><td>${s.n}</td>
       <td><strong>${s.avgXP.toLocaleString('de-DE')}</strong></td>
       <td>${s.avgBadges}</td><td>${s.avgAch}</td></tr>`
    )
    .join('');

  document.getElementById('lbTableWrap').innerHTML = `<div class="module-stats-wrap">
      <div class="module-stats-title">📈 Modulstatistik — Ø-Werte pro Teilnehmer</div>
      <table class="module-stats-table"><thead><tr>
        <th>Modul</th><th>TN</th><th>Ø Gesamt-XP</th><th>Ø Abzeichen</th><th>Ø Achievements</th>
      </tr></thead><tbody>${rows}</tbody></table>
      <p class="hint" style="margin-top:8px">Mindestens 3 Teilnehmer erforderlich.</p>
    </div>`;

  const fr = document.getElementById('lbFilterRow');
  if (fr) fr.style.display = 'none';
}

/* 38. ADMIN USER DETAIL MODAL */


/* SPIELER-INFO aus Live-Bestenliste (Firebase-Daten) Alle User sehen Vitrine + Basis-Info; Admins sehen mehr. */

// Temporärer Speicher für Listen-Popups
window._dlStore = [];

function _showDetailList(idx, title) {
  const items = window._dlStore[idx] || [];
  const ex = document.getElementById('_detailListOv');
  if (ex) ex.remove();
  const ov = document.createElement('div');
  ov.id = '_detailListOv';
  ov.style.cssText =
    'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px)';
  ov.innerHTML = `<div style="background:var(--navy-light);border:1px solid var(--card-border);
    border-radius:16px;padding:18px;max-width:340px;width:92%;max-height:72vh;overflow-y:auto;box-shadow:var(--shadow)">
    <div style="font-weight:800;color:var(--prestige-color);margin-bottom:10px">${title} (${items.length})</div>
    <div style="display:flex;flex-direction:column;gap:4px">
      ${
        items.length
          ? items
              .map(
                (it) =>
                  `<div style="padding:5px 9px;background:rgba(255,255,255,0.04);border-radius:7px;font-size:0.81rem">${NLSecurity.esc(it)}</div>`
              )
              .join('')
          : `<div style="color:var(--text-muted);font-size:0.82rem">Keine Einträge.</div>`
      }
    </div>
    <div style="text-align:right;margin-top:12px">
      <button class="btn btn-ghost btn-sm" onclick="document.getElementById('_detailListOv').remove()">← Zurück</button>
    </div></div>`;
  ov.addEventListener('click', (ev) => {
    if (ev.target === ov) ov.remove();
  });
  document.body.appendChild(ov);
}

function openUserDetailLive(btn) {
  const e = NLSecurity.unpackEntry(btn.getAttribute('data-entry'));
  if (!e) return;

  const isAdmin = NLSecurity.isSuper();
  const pc = getPrestigeConfig(e.prestige || 0);

  // Modul: Langversion aus Reverse-Lookup
  const moduleFull =
    e.moduleFull ||
    Object.entries(MODULE_ABBR).find(([, v]) => v === e.module)?.[0] ||
    e.module ||
    '–';

  const totBadges =
    CODES.filter((c) => !c.adminOnly).length + WEEKLY_CHALLENGES.length + EASTER_BADGES.length;
  const totAchs = ACHIEVEMENTS.length;
  const pct = (n, t) => (t > 0 ? `${n}/${t} (${Math.round((n / t) * 100)}%)` : `${n}`);
  const fTs = (ts) =>
    ts ? new Date(ts).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : '–';
  const row = (lbl, val, gold = false) =>
    `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 11px;
      background:rgba(255,255,255,0.04);border-radius:8px;font-size:0.82rem">
      <span style="color:var(--text-muted)">${lbl}</span>
      <strong${gold ? ' style="color:var(--prestige-color)"' : ''}>${NLSecurity.esc(val ?? '–')}</strong></div>`;
  const sec = (icon, lbl) =>
    `<div style="font-size:0.65rem;color:var(--text-muted);text-transform:uppercase;
      letter-spacing:0.08em;margin:13px 0 5px;font-family:var(--font-main)">${icon} ${lbl}</div>`;

  // Vitrine — leere Slots = wirklich leer; farbige Rahmen je Seltenheit
  const showcaseHtml = [0, 1, 2]
    .map((i) => {
      const a = (e.showcase || [])[i];
      if (!a)
        return `<div style="width:50px;height:50px;border-radius:11px;
      background:rgba(255,255,255,0.03);border:1.5px dashed rgba(120,138,172,0.22)"></div>`;
      const rd = state._rarityData;
      let bCol = 'var(--prestige-color)',
        bgC = 'rgba(255,255,255,0.06)';
      if (rd?.total >= 2) {
        const cnt = rd.achCounts?.[a.id] || 0;
        const pct = Math.round((cnt / rd.total) * 100);
        if (pct >= 80) {
          bCol = 'rgba(61,186,122,0.8)';
          bgC = 'rgba(61,186,122,0.12)';
        } else if (pct >= 60) {
          bCol = 'rgba(59,130,246,0.8)';
          bgC = 'rgba(59,130,246,0.12)';
        } else if (pct >= 40) {
          bCol = 'rgba(120,138,172,0.8)';
          bgC = 'rgba(120,138,172,0.12)';
        } else if (pct >= 20) {
          bCol = 'rgba(245,158,11,0.8)';
          bgC = 'rgba(245,158,11,0.12)';
        } else {
          bCol = 'rgba(224,85,85,0.8)';
          bgC = 'rgba(224,85,85,0.12)';
        }
      }
      return `<div title="${NLSecurity.esc(a.name)}" style="width:50px;height:50px;border-radius:11px;
      background:${bgC};border:2px solid ${bCol};
      display:flex;align-items:center;justify-content:center;font-size:1.4rem;
      box-shadow:0 0 8px ${bgC}">${NLSecurity.esc(a.emoji)}</div>`;
    })
    .join('');

  // Profilbild
  const picHtml = `<div id="liveDetailPic" style="width:58px;height:58px;margin:0 auto;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:2.2rem"></div>`;

  // Activity-Bar (nur Admin)
  const actPos = NLSecurity.num(e.activityPos, 0, 40, 20);
  const actPct = Math.round((actPos / 40) * 100);
  const actCol =
    actPct >= 75 ? '#ef4444' : actPct >= 50 ? '#f97316' : actPct >= 25 ? '#3b82f6' : '#60aff5';
  const actBar = `<div style="background:rgba(255,255,255,0.07);border-radius:50px;height:7px;margin:4px 0 2px;overflow:hidden">
    <div style="height:100%;width:${actPct}%;background:${actCol};border-radius:50px"></div></div>
    <span style="font-size:0.70rem;color:var(--text-muted)">${actPos}/40</span>`;

  // Normale Sektionen
  let html = `
    <div style="text-align:center;padding:6px 0 12px">
      ${picHtml}
      <div style="font-weight:800;font-size:1.05rem;color:var(--prestige-color);margin-top:7px">
${e.activeTitle && e.titlePos !== 'suffix' ? `<span style="font-size:0.70rem;opacity:0.7">${NLSecurity.esc(e.activeTitle)} </span>` : ''}${NLSecurity.esc(e.name)}${e.activeTitle && e.titlePos === 'suffix' ? ` <span style="font-size:0.70rem;opacity:0.7">${NLSecurity.esc(e.activeTitle)}</span>` : ''}
      </div>
      <div style="font-size:0.73rem;color:var(--text-muted);margin-top:2px">${pc?.label || ''}</div>
    </div>
    <div style="font-size:0.63rem;color:var(--text-muted);text-transform:uppercase;
      letter-spacing:0.07em;margin-bottom:5px;text-align:center">⭐ Vitrine</div>
    <div style="display:flex;gap:8px;justify-content:center;margin-bottom:4px">${showcaseHtml}</div>

    ${sec('👤', 'Profil')}
    <div style="display:flex;flex-direction:column;gap:4px">
      ${row('Rang', e.rank || '–', true)}
      ${row('Modul', moduleFull)}
      ${row('Prestige', e.prestige > 0 ? `${pc?.icon} Level ${e.prestige}` : 'Standard')}
    </div>

    ${sec('⚡', 'XP & Fortschritt')}
    <div style="display:flex;flex-direction:column;gap:4px">
      ${row('Gesamt-XP', `${NLSecurity.num(e.totalXP || e.xp, 0, 5000000, 0).toLocaleString('de-DE')} XP`, true)}
      ${row('Kohle', shownKohle(e).toLocaleString('de-DE'), true)}
      ${row('Abzeichen', pct(e.badges || 0, totBadges))}
      ${row('Achievements', pct(e.achievements || 0, totAchs))}
    </div>

    ${sec('🔥', 'Streak')}
    <div style="display:flex;flex-direction:column;gap:4px">
      ${row('Aktuelle Streak', `${e.streakFactor || 0} Tag(e)`, (e.streakFactor || 0) >= 10)}
      ${row('Rekord-Streak', `${e.streakMax || 0} Tag(e)`)}
    </div>

    ${sec('🎯', 'Challenges')}
    <div style="display:flex;flex-direction:column;gap:4px">
      ${row('Daily gesamt', e.streakCount || 0)}
      ${row('Weekly gesamt', e.weeklyCount || 0)}
    </div>

${sec('🗺️', 'Office Map')}
    <div style="display:flex;flex-direction:column;gap:4px">
      ${row('Streak', `${e.officeMapStreak || 0} Tag(e)`)}
      ${row('Gesamt Check-ins', e.officeMapTotal || 0)}
    </div>
    ${sec('📋', 'Umfrage')}
    <div style="display:flex;flex-direction:column;gap:4px">
      ${row('Feedback abgegeben', e.surveyDone ? '✅ Ja' : '❌ Noch nicht', !!e.surveyDone)}
    </div>`;

  // Admin-Sektionen
  window._dlStore = []; // Store VOR dem Aufbau der Admin-HTML leeren
  if (isAdmin) {
    // Listen-Button-Hilfsfunktion
    const listBtn = (label, items, emoji) => {
      const idx = window._dlStore.push(items) - 1;
      return `<button onclick="_showDetailList(${idx},'${label}')"
        style="width:100%;background:rgba(255,255,255,0.05);border:1px solid var(--card-border);
        color:var(--cream);cursor:pointer;padding:7px 12px;border-radius:9px;font-size:0.79rem;
        font-family:var(--font-main);text-align:left;transition:background .15s;
        display:flex;justify-content:space-between;align-items:center"
        onmouseover="this.style.background='rgba(255,255,255,0.10)'"
        onmouseout="this.style.background='rgba(255,255,255,0.05)'">
        <span>${emoji} ${label}</span>
        <span style="color:var(--text-muted);font-size:0.72rem">${items.length} →</span></button>`;
    };

    const achNames = (e.allAchievements || []).map((id) => {
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      return a ? `${a.emoji} ${a.name}` : NLSecurity.clip(String(id || ''), 40);
    });

    html += `
    <div style="margin-top:14px;padding-top:13px;border-top:1.5px solid rgba(245,158,11,0.35)">
      <div style="font-size:0.64rem;color:var(--warning);text-transform:uppercase;
        letter-spacing:0.08em;margin-bottom:10px">🛡️ Erweiterte Admin-Ansicht</div>

      ${sec('📋', 'Freigeschaltete Inhalte')}
      <div style="display:flex;flex-direction:column;gap:5px">
        ${listBtn('Alle Titel', e.allTitles || [], '🏷️')}
        ${listBtn('Alle Abzeichen', e.allBadges || [], '🏅')}
        ${listBtn('Alle Achievements', achNames, '🏆')}
      </div>

      ${sec('🔥', 'Streak-Details')}
      <div style="display:flex;flex-direction:column;gap:4px">
        ${row('Streak Freezes', `${e.streakFreezes ?? '–'} verfügbar`)}
        ${row('Streak eingefroren?', e.streakFrozen ? '❄️ Ja' : 'Nein')}
        ${row('Daily heute?', e.dailyDoneToday ? '✅ Ja' : '❌ Nein')}
        ${row('Weekly diese Wo.?', e.weeklyDoneThisWeek ? '✅ Ja' : '❌ Nein')}
      </div>

      ${sec('⚖️', 'Activity Bar')}
      <div style="padding:7px 11px;background:rgba(255,255,255,0.04);border-radius:8px">${actBar}</div>

      ${sec('🎯', 'Modul-Challenges')}
      <div style="display:flex;flex-direction:column;gap:4px">
        ${row('Modul Daily gesamt', e.modulDailyCount || 0)}
        ${row('Modul Weekly gesamt', e.modulWeeklyCount || 0)}
      </div>

      ${sec('⚙️', 'Nutzungsdaten')}
      <div style="display:flex;flex-direction:column;gap:4px">
        ${row('Berufsschultage', e.schoolDayCount != null ? `${e.schoolDayCount} Tag(e)` : '–')}
        ${row('Abwesenheiten', e.absenceCount != null ? `${e.absenceCount} eingetragen` : '–')}
        ${row('Gesamt-Öffnungen', e.totalOpenCount || '–')}
        ${row('Erster Start', fTs(e.firstLogin))}
        ${row('Letzter Login', fTs(e.updated))}
        ${row('Letzter Code', fTs(e.lastCodeTs))}
        ${row('Intro abgeschlossen', e.introCompleted ? '✅ Ja' : '❌ Nein')}
        ${e.isTestUser ? `<div style="padding:5px 10px;background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.3);border-radius:7px;color:var(--warning);font-size:0.76rem;text-align:center;margin-top:2px">🧪 Test-Eintrag</div>` : ''}
      </div>
    </div>`;
  }

  // Modal öffnen
  let overlay = document.getElementById('infoModalOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'infoModalOverlay';
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:9900;background:rgba(0,0,0,0.72);display:flex;align-items:center;justify-content:center;backdrop-filter:blur(6px)';
    overlay.innerHTML = `<div class="info-modal profile-modal" id="infoModalInner"></div>`;
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) overlay.remove();
    });
    document.body.appendChild(overlay);
  }
  overlay.style.display = 'flex';
  const inner = document.getElementById('infoModalInner');
  if (inner) {
    inner.innerHTML =
      html +
      `<div style="text-align:right;margin-top:16px">
      <button class="btn btn-ghost btn-sm"
        onclick="document.getElementById('infoModalOverlay').remove()">Schließen</button></div>`;
    NLSecurity.fillPic(document.getElementById('liveDetailPic'), e.profilePic);
    if (typeof showProfileFace === 'function')
      showProfileFace(document.getElementById('liveDetailPic'), e);
  }
}

// Spieler-Info für alle User (Standard-Ansicht) — VOR openAdminUserDetail einfügen
function openUserDetailAny(btn) {
  const isAdmin = NLSecurity.isAdmin();
  if (isAdmin) {
    // Admin sieht die volle Ansicht
    openAdminUserDetail(btn);
    return;
  }
  // Standard-Ansicht für alle
  const e = NLSecurity.unpackEntry(btn.getAttribute('data-entry'));
  if (!e) return;

  const prestigeCfg = getPrestigeConfig(e.prestige || 0);
  const html = `
    <div style="text-align:center;padding:8px 0 16px">
      <div id="anyDetailPic" style="font-size:3rem;margin-bottom:6px"></div>
      <div style="font-weight:800;font-size:1.1rem;color:var(--prestige-color)">${NLSecurity.esc(e.name)}</div>
      <div style="font-size:0.78rem;color:var(--text-muted);margin-top:2px">${prestigeCfg?.label || ''}</div>
    </div>

    <!-- Vitrine: max. 3 Achievements -->
    <div style="display:flex;gap:10px;justify-content:center;margin-bottom:18px" id="showcaseRow">
      ${[0, 1, 2]
        .map((i) => {
          const ach = (e.showcase || [])[i];
          return `<div style="width:56px;height:56px;border-radius:12px;background:rgba(255,255,255,0.05);
          border:1.5px solid ${ach ? 'var(--prestige-color)' : 'var(--card-border)'};
          display:flex;align-items:center;justify-content:center;font-size:1.6rem" title="${NLSecurity.esc(ach?.name || 'Leer')}">
          ${ach ? NLSecurity.esc(ach.emoji) : '⭐'}
        </div>`;
        })
        .join('')}
    </div>

    <div style="display:flex;flex-direction:column;gap:8px;font-size:0.84rem">
      <div style="display:flex;justify-content:space-between;padding:8px 12px;background:rgba(255,255,255,0.04);border-radius:8px">
        <span style="color:var(--text-muted)">🏆 Rang</span>
        <strong style="color:var(--prestige-color)">${NLSecurity.esc(e.rank || 1)}</strong>
      </div>
      <div style="display:flex;justify-content:space-between;padding:8px 12px;background:rgba(255,255,255,0.04);border-radius:8px">
        <span style="color:var(--text-muted)">⚡ XP</span>
        <strong>${NLSecurity.num(e.xp, 0, 5000000, 0).toLocaleString('de-DE')}</strong>
      </div>
      <div style="display:flex;justify-content:space-between;padding:8px 12px;background:rgba(255,255,255,0.04);border-radius:8px">
        <span style="color:var(--text-muted)">🪨 Kohle</span>
        <strong>${shownKohle(e).toLocaleString('de-DE')}</strong>
      </div>
      <div style="display:flex;justify-content:space-between;padding:8px 12px;background:rgba(255,255,255,0.04);border-radius:8px">
        <span style="color:var(--text-muted)">🏅 Abzeichen</span>
        <strong>${NLSecurity.num(e.badges, 0, 10000, 0)}</strong>
      </div>
      <div style="display:flex;justify-content:space-between;padding:8px 12px;background:rgba(255,255,255,0.04);border-radius:8px">
        <span style="color:var(--text-muted)">🚀 Modul</span>
        <strong>${NLSecurity.esc(e.module || '–')}</strong>
      </div>
    </div>
  `;

  // Einfaches Modal öffnen (nutzt das vorhandene info-modal-overlay)
  const overlay =
    document.getElementById('infoModalOverlay') ||
    (() => {
      const o = document.createElement('div');
      o.id = 'infoModalOverlay';
      o.className = 'modal-overlay';
      o.style.cssText =
        'position:fixed;inset:0;z-index:9900;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;backdrop-filter:blur(6px)';
      o.innerHTML = `<div class="info-modal profile-modal" id="infoModalInner"></div>`;
      o.addEventListener('click', (e) => {
        if (e.target === o) o.remove();
      });
      document.body.appendChild(o);
      return o;
    })();
  const inner = document.getElementById('infoModalInner');
  if (inner) {
    inner.innerHTML =
      html +
      `<div style="text-align:right;margin-top:16px"><button class="btn btn-ghost btn-sm" onclick="document.getElementById('infoModalOverlay').remove()">Schließen</button></div>`;
    NLSecurity.fillPic(document.getElementById('anyDetailPic'), e.profilePic);
    if (typeof showProfileFace === 'function')
      showProfileFace(document.getElementById('anyDetailPic'), e);
  }
  overlay.style.display = 'flex';
}

function openAdminUserDetail(btnEl) {
  const entry = NLSecurity.unpackEntry(btnEl.getAttribute('data-entry'));
  if (!entry) {
    showToast('❌ Fehler beim Laden.');
    return;
  }

  const d = entry._admin || {};
  const fTs = (ts) => (ts ? new Date(ts).toLocaleString('de-DE') : '–');
  const row = (lbl, val, cls = '') =>
    `<div class="admin-detail-row">
      <div class="admin-detail-label">${lbl}</div>
      <div class="admin-detail-value ${cls}">${NLSecurity.esc(val ?? '–')}</div>
    </div>`;
  const sec = (lbl) => `<div class="admin-detail-section">${lbl}</div>`;

  const totalBadges =
    CODES.filter((c) => !c.adminOnly).length + WEEKLY_CHALLENGES.length + EASTER_BADGES.length;
  const badgePct =
    d.badgeCount != null ? ` (${Math.round((d.badgeCount / totalBadges) * 100)}%)` : '';
  const achPct =
    d.achCount != null ? ` (${Math.round((d.achCount / ACHIEVEMENTS.length) * 100)}%)` : '';

  document.getElementById('adminDetailContent').innerHTML = `
    ${sec('👤 Profil')}
    ${row('Name', entry.name)}
    ${row('Modul', entry.module || '–')}
    ${row('Anrede', d.gender === 'male' ? 'Männlich' : 'Weiblich')}
    ${row('Rang', entry.rank, 'gold')}
    ${row('Prestige', entry.prestige > 0 ? `${entry.prestIcon} Level ${entry.prestige}` : 'Standard')}
    ${row('Aktiver Titel', d.activeTitle || '–')}
    ${row('Alle Titel', d.titles?.join(', ') || '–')}
    ${sec('⚡ XP & Fortschritt')}
    ${row('Gesamt-XP', `${NLSecurity.num(entry.totalXP, 0, 5000000, 0).toLocaleString('de-DE')} XP`, 'gold')}
    ${row('Kohle', shownKohle(entry).toLocaleString('de-DE'), 'gold')}
    ${row('Abzeichen', d.badgeCount != null ? `${d.badgeCount}${badgePct}` : '–')}
    ${row('Achievements', d.achCount != null ? `${d.achCount} / ${ACHIEVEMENTS.length}${achPct}` : '–')}
    ${sec('🔥 Streak & Activity')}
    ${row('Aktuelle Streak', d.streak ?? '–', d.streak >= 10 ? 'gold' : '')}
    ${row('Rekord-Streak', d.streakMax ?? '–')}
    ${row('Streak Freezes', d.streakFreezes != null ? `${d.streakFreezes} verfügbar` : '–')}
    ${row('Activity Bar', d.activityPos != null ? `${d.activityPos}/40` : '–')}
    ${sec('🎯 Challenges')}
    ${row('Daily (gesamt)', d.dailyCount ?? '–')}
    ${row('Weekly (gesamt)', d.weeklyCount ?? '–')}
    ${row('Daily heute?', d.dailyDoneToday ? '✅ Ja' : '❌ Nein')}
    ${row('Weekly diese Wo?', d.weeklyDoneThisWeek ? '✅ Ja' : '❌ Nein')}
    ${row('Modul-Daily', d.modulDailyCount != null ? `${d.modulDailyCount} gelöst` : '–')}
    ${row('Modul-Weekly', d.modulWeeklyCount != null ? `${d.modulWeeklyCount} gelöst` : '–')}
    ${sec('🗺️ Office Map')}
    ${row('Streak', d.officeMapStreak != null ? `${d.officeMapStreak} Tag(e)` : '–')}
    ${row('Gesamt Einchecks', d.officeMapTotal ?? '–')}
    ${sec('⚙️ Nutzung & Einstellungen')}
    ${row('Berufsschultage', d.schoolDayCount != null ? `${d.schoolDayCount} Tag(e)` : '–')}
    ${row('Abwesenheiten', d.absenceCount != null ? `${d.absenceCount} eingetragen` : '–')}
    ${row('Öffnungen gesamt', d.totalOpenCount ?? '–')}
    ${row('Erster Start', fTs(d.firstOpenTs))}
    ${row('Letzter Code', fTs(d.lastCodeTs))}
    ${row('Intro abgeschlossen', d.introCompleted ? '✅ Ja' : '❌ Nein')}
  `;
  openModal('adminUserDetailModal');
}

/* 39. TABS */


/* DEV-LOG DATEN */

const DEV_LOG = [
  {
    version: '1.0',
    date: '27.03.2026',
    changes: 'Erstentwurf der initialen Idee, Machbarkeitsprüfung und Funktionstests.'
  },
  {
    version: '2.0',
    date: '28.03.2026',
    changes: 'Erschließung neuer Programmierumgebung. Strukturiertes Prompting und neues Design.'
  },
  {
    version: '3.0',
    date: '30.03.2026',
    changes: 'Implementierung der Ränge, Abzeichen, Bestenliste und Backup-Funktion.'
  },
  { version: '3.1', date: '01.04.2026', changes: 'Bugfixes & Funktionserweiterungen.' },
  { version: '3.2', date: '02.04.2026', changes: 'weitere Bugfixes & Funktionserweiterungen.' },
  {
    version: '3.3',
    date: '03.04.2026',
    changes: 'Implementierung Fortschritts- und Prestige-System.'
  },
  {
    version: '4.0',
    date: '04.04.2026',
    changes: 'Bugfixes, Implementierung Admin-Konsole, weitere Abzeichen.'
  },
  {
    version: '5.0',
    date: '05.04.2026',
    changes: 'Bugfixes, Implementierung Achievements und persönliche Challenges.'
  },
  {
    version: '5.1',
    date: '05.04.2026',
    changes: 'Bugfixes, Implementierung Activity-Bar und Streak-System.'
  },
  {
    version: '6.0',
    date: '06.04.2026',
    changes: 'Bugfixes, Implementierung Modul-Challenges, Dev-Log und Logbuch.'
  },
  {
    version: '7.0',
    date: '18.04.2026',
    changes: 'Bugfixes, Benutzerverwaltung und Verbesserungen in der Bestenliste.'
  },
  {
    version: '7.1',
    date: '19.04.2026',
    changes: 'Bugfixes, Verbesserungen der Benutzerverwaltung, Logik-Fixes an bestimmten Abzeichen.'
  },
  { version: '7.2', date: '20.04.2026', changes: 'Modul-Ranking für die Bestenliste eingefügt.' },
  {
    version: '7.3',
    date: '21.04.2026',
    changes: 'Bugfixes, Verbessertes Verhalten für Titel in der Bestenliste.'
  },
  {
    version: '7.4',
    date: '22.04.2026',
    changes:
      'Bugfixes, Anpassung des Verhaltens mancher Achievements, Kalenderfunktion in den Einstellungen verbessert.'
  },
  {
    version: '7.5',
    date: '23.04.2026',
    changes: 'Bugfixes, Verhaltensverbesserung zur Fokussierung der Abzeichen Popups.'
  },
  {
    version: '8.0',
    date: '29.04.2026',
    changes:
      'Implementierung Ewigkeits-Ranking, Ergänzung Vitrinen-Infobox, neue Administrator-Funktionen, ABZeichen und Achievement-Verbesserungen.'
  }
];

function renderDevLog() {
  const el = document.getElementById('devlogList');
  if (!el) return;
  el.innerHTML = [...DEV_LOG]
    .reverse()
    .map(
      (e) => `
    <div class="devlog-entry">
      <div class="devlog-version">Version ${e.version}</div>
      ${e.date ? `<div class="devlog-date">📅 ${e.date}</div>` : ''}
      <div class="devlog-changes">${e.changes}</div>
    </div>`
    )
    .join('');
}

function switchTab(id, btn) {
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
  document.getElementById('tab-' + id)?.classList.add('active');
  if (btn) btn.classList.add('active');
  document.body.classList.toggle('kiosk-open', id === 'kiosk');
  document.body.classList.toggle('admin-open', id === 'admin');

  if (id === 'badges') renderBadges();
  if (id === 'achievements') {
    renderAchievements();
    updateTitleSelector();
  }
  if (id === 'logbuch') renderLogbuch();
  if (id === 'timeline') renderTimeline();
  if (id === 'umfrage') renderUmfrageResults();
  if (id === 'devlog') renderDevLog();
  if (id === 'kiosk') {
    if (typeof renderKiosk === 'function') renderKiosk();
  }
  if (id === 'challenges') {
    renderChallenges();
    syncChallengesFromSheets();
  }
}

/* 40. EINSTELLUNGEN — openSettings mit Scroll-Fix oben */

function openSettings() {
  // Einstellungen immer von oben starten
  openModal('settingsModal');

  const inner = document.getElementById('settingsModalInner');
  if (inner)
    setTimeout(() => {
      inner.scrollTop = 0;
    }, 10);

  // Version automatisch aus Dev-Log
  const vEl = document.getElementById('settingsVersion');
  if (vEl && DEV_LOG.length) vEl.textContent = 'v' + DEV_LOG[DEV_LOG.length - 1].version;

  const moduleAdmin = !!(window.NLSecurity && NLSecurity.isAdmin());
  const modEl = document.getElementById('settingsModuleDisplay');
  const modSelect = document.getElementById('settingsModuleSelect');
  if (modEl) {
    modEl.hidden = moduleAdmin;
    modEl.textContent = state.module || '–';
  }
  if (modSelect) {
    modSelect.hidden = !moduleAdmin;
    if (Object.prototype.hasOwnProperty.call(MODULE_ABBR, state.module)) modSelect.value = state.module;
  }

  const ni = document.getElementById('settingsNameInput');
  if (ni) {
    ni.value = state.name || '';
    ni.readOnly = !moduleAdmin;
  }

  // Anrede
  selectGender(state.gender, false);

  // Font
  selectFont(state.fontCombo, false);

  // Theme
  const dmToggle = document.getElementById('darkModeToggle');
  if (dmToggle) dmToggle.checked = state.theme === 'light';
  _setEl('themeLabel', state.theme === 'light' ? 'Light Mode' : 'Dark Mode');

  // Badge-Sort
  const sStd = document.getElementById('sortStdBtn');
  const sAlpha = document.getElementById('sortAlphaBtn');
  if (sStd) sStd.classList.toggle('active', state.badgeSort !== 'alpha');
  if (sAlpha) sAlpha.classList.toggle('active', state.badgeSort === 'alpha');

  // Profilbild
  const settPic = document.getElementById('settingsProfilePic');
  if (settPic && typeof renderAvatar === 'function') renderAvatar(settPic, state.avatar);
  else if (settPic) NLSecurity.fillPic(settPic, state.profilePic);
  if (typeof renderSettingsAvatarCorner === 'function') renderSettingsAvatarCorner();

  // Schultage
  renderSchoolDays();

  // Abwesenheiten
  renderAbsences();

  // Benutzerverwaltungs-Tab ein-/ausblenden je nach Admin-Status
  const umBtn = document.getElementById('userMgmtTabBtn');
  if (umBtn) umBtn.style.display = NLSecurity.isAdmin() ? '' : 'none';
}

function saveSettings() {
  const admin = !!(window.NLSecurity && NLSecurity.isAdmin());
  let newName = state.name;
  if (admin) {
    const rawInput = (document.getElementById('settingsNameInput')?.value || '').trim();
    const typed = rawInput ? NLSecurity.cleanName(rawInput) : '';
    if (rawInput && !typed) {
      showToast('⚠️ Bitte keinen Nickname mit < oder > verwenden.');
      return;
    }
    newName = typed || state.name;
    if (!newName) {
      showToast('⚠️ Kein Nickname vorhanden.');
      return;
    }
    const nextModule = document.getElementById('settingsModuleSelect')?.value || '';
    if (Object.prototype.hasOwnProperty.call(MODULE_ABBR, nextModule)) state.module = nextModule;
  }

  // Easter Egg + Zombie-Fix: alten Firebase-Eintrag löschen bei Umbenennung
  if (newName !== state.name) {
    const oldName = state.name;
    state.hasRenamed = true;
    _unlockEasterBadge('achwiegut', null);
    // Umbenennung in Timeline protokollieren
    if (typeof window.firebaseLogTimeline === 'function') {
      window.firebaseLogTimeline({
        name: oldName,
        xp: 0,
        title: `→ ${newName}`,
        label: 'Umbenennung',
        type: 'rename'
      });
    }
    state.name = newName;
    saveState();
    if (typeof window.renameAccountSession === 'function') window.renameAccountSession(oldName, newName);
  } else {
    state.name = newName;
    saveState();
  }

  closeModal('settingsModal');
  render();
  showToast('✅ Einstellungen gespeichert!');
}

function selectGender(val, save = true) {
  if (val !== 'female' && val !== 'male') return;
  state.gender = val;
  const fOpt = document.getElementById('genderOptF');
  const mOpt = document.getElementById('genderOptM');
  if (fOpt) fOpt.classList.toggle('selected', val === 'female');
  if (mOpt) mOpt.classList.toggle('selected', val === 'male');
  if (save) {
    saveState();
    render();
  }
}

function selectFont(n, save = true) {
  n = NLSecurity.num(n, 1, 3, 1);
  state.fontCombo = n;
  applyFontCombo(n, save);
  [1, 2, 3].forEach((i) => {
    document.getElementById(`fontOpt${i}`)?.classList.toggle('selected', i === n);
  });
  if (save) {
    // Easter Egg: Schriftart geändert
    if (!state.hasFontChanged) {
      state.hasFontChanged = true;
      _unlockEasterBadge('undwiesieht', null);
    }
    saveState();
    checkAchievements();
  }
}

function toggleTheme() {
  state.theme = document.getElementById('darkModeToggle')?.checked ? 'light' : 'dark';
  applyTheme(state.theme);
  _setEl('themeLabel', state.theme === 'light' ? 'Light Mode' : 'Dark Mode');
}

function setBadgeSort(val) {
  state.badgeSort = val;
  document.getElementById('sortStdBtn')?.classList.toggle('active', val !== 'alpha');
  document.getElementById('sortAlphaBtn')?.classList.toggle('active', val === 'alpha');
}

function setBadgeSortDirect(val) {
  state.badgeSort = val;
  saveState();
  document.getElementById('badgeSortStdBtn')?.classList.toggle('btn-gold', val === 'standard');
  document.getElementById('badgeSortStdBtn')?.classList.toggle('btn-ghost', val !== 'standard');
  document.getElementById('badgeSortAlphaBtn')?.classList.toggle('btn-gold', val === 'alpha');
  document.getElementById('badgeSortAlphaBtn')?.classList.toggle('btn-ghost', val !== 'alpha');
  renderBadges();
}

/* Schultage */
function renderSchoolDays() {
  [1, 2, 3, 4, 5].forEach((d) => {
    document.getElementById(`sd${d}`)?.classList.toggle('active', !!state.schoolDays[d]);
  });
}

function toggleSchoolDay(d) {
  state.schoolDays[d] = !state.schoolDays[d];
  renderSchoolDays();
  // Secret Achievement prüfen
  const newAchs = checkAchievements();
  if (newAchs.length) scheduleModals([], newAchs);
}

/* Abwesenheiten */
function addAbsence() {
  const f = document.getElementById('absenceFrom')?.value;
  const t = document.getElementById('absenceTo')?.value;
  if (!f || !t || f > t) {
    showToast('⚠️ Bitte gültige Daten eingeben (Von ≤ Bis).');
    return;
  }
  if (!state.absences) state.absences = [];
  state.absences.push({ from: f, to: t });
  state.absences.sort((a, b) => a.from.localeCompare(b.from));
  renderAbsences();
  showToast(`✅ Abwesenheit ${f} – ${t} eingetragen.`);
}

function renderAbsences() {
  const el = document.getElementById('absenceList');
  if (!el) return;
  if (!(state.absences || []).length) {
    el.innerHTML = '';
    return;
  }

  // Gruppiere zusammenhängende Bereiche
  el.innerHTML = state.absences
    .map((a, i) => {
      const fmt = (d) => {
        const [y, m, t] = d.split('-');
        return `${t}.${m}.${y}`;
      };
      const label = a.from === a.to ? fmt(a.from) : `${fmt(a.from)} – ${fmt(a.to)}`;
      return `<div class="absence-item">
      <span>${label}</span>
      <button class="absence-remove" onclick="removeAbsence(${i})" title="Entfernen">✕</button>
    </div>`;
    })
    .join('');
}

function removeAbsence(idx) {
  state.absences.splice(idx, 1);
  renderAbsences();
}

/* Profilbild */
function uploadProfilePic() {
  showToast('🖼️ Den Avatar personalisierst du im Kiosk.');
}

function removeProfilePic() {
  showToast('Der gespeicherte Avatar bleibt an deinem Namen.');
}

/* 41. TITEL-SELEKTOR */

function updateTitleSelector() {
  const sel = document.getElementById('titleSelect');
  if (!sel) return;

  const unlocked = ACHIEVEMENTS.filter(
    (a) => a.title && state.unlockedAchievements.some((u) => u.id === a.id)
  );

  sel.innerHTML =
    '<option value="">Kein Titel</option>' +
    unlocked
      .map((a) => {
        const t = state.gender === 'male' ? a.title.male : a.title.female;
        const sel = state.activeTitle === a.id ? ' selected' : '';
        return `<option value="${a.id}"${sel}>${t} (${a.title.position === 'prefix' ? 'Präfix' : 'Suffix'})</option>`;
      })
      .join('');

  _updateTitlePreview();
}

function setActiveTitle(achId) {
  state.activeTitle = achId || null;

  if (achId) {
    const eigenlob = ACHIEVEMENTS.find((a) => a.id === 'eigenlob');
    if (eigenlob && !state.unlockedAchievements.some((u) => u.id === 'eigenlob')) {
      state.unlockedAchievements.push({ id: 'eigenlob', ts: Date.now() });
      addLogbuchEntry({
        type: 'achievement',
        icon: '😏',
        typeLabel: 'Achievement',
        title: 'Eigenlob stimmt!',
        reward: '',
        desc: eigenlob.desc,
        ts: Date.now()
      });
      saveState();
      render();
      _modalQueue.push({ type: 'achievement', ach: eigenlob });
      if (!_modalBusy) processModalQueue();
      _updateTitlePreview();
      return;
    }
  }

  saveState();
  _updateTitlePreview();
  render();
}

function _updateTitlePreview() {
  const titleText = getActiveTitleText();
  const preview = document.getElementById('titlePreviewName');
  if (!preview) return;
  if (titleText) {
    const ach = getAchById(state.activeTitle);
    const pos = ach?.title?.position;
    preview.textContent =
      pos === 'prefix' ? `${titleText} ${state.name}` : `${state.name} ${titleText}`;
  } else {
    preview.textContent = state.name || '–';
  }
}

/* 42. PRESTIGE */

function offerPrestige() {
  if (state.prestige >= PRESTIGE_CONFIG.length - 1) {
    showToast('🏆 Maximales Prestige erreicht!');
    return;
  }
  const next = PRESTIGE_CONFIG[state.prestige + 1];
  _setEl('prestigeConfTitle', `${next.icon} Prestige-Aufstieg?`);
  document.getElementById('prestigeConfText').innerHTML =
    `Du steigst zu <strong style="color:${next.color}">${next.label}</strong> auf.<br><br>
     Deine XP werden zurückgesetzt — dein <strong>Gesamt-XP</strong> bleibt erhalten.<br>
     Dein Dashboard erstrahlt in neuem Glanz!`;
  openModal('prestigeConfirmModal');
}

function doPrestige() {
  closeModal('prestigeConfirmModal');
  if (state.prestige >= PRESTIGE_CONFIG.length - 1) return;

  state.prestige++;
  state.xp = 0; // aktuelle XP zurücksetzen, Gesamt bleibt
  const pc = PRESTIGE_CONFIG[state.prestige];

  addLogbuchEntry({
    type: 'prestige',
    icon: pc.icon,
    typeLabel: 'Prestige-Aufstieg',
    title: `${pc.label}`,
    reward: `Prestige Level ${state.prestige}`,
    desc: 'Alle Ränge gemeistert und Prestige aufgestiegen!',
    ts: Date.now()
  });

  _lastRank = getCurrentRanksArr()[0]; // Rang zurücksetzen
  const newAchs = checkAchievements();
  saveState();
  applyPrestigeTheme(state.prestige);
  render();
  scheduleModals([], newAchs);

  _setEl('prestigeBigIcon', pc.icon);
  _setEl('prestigeHeadline', `${pc.name} – PRESTIGE ${state.prestige}!`);
  _setEl(
    'prestigeDesc',
    `Du hast ${pc.label} erreicht. Dein Dashboard leuchtet jetzt in ${pc.name}-Farben!`
  );

  const closeBtn = document.getElementById('prestigeCloseBtn');
  if (closeBtn) closeBtn.style.background = `linear-gradient(135deg, ${pc.color}, ${pc.glow})`;

  openModal('prestigeModal');
  fireBigConfetti();
  // Umfrage-Trigger nach Prestige-Aufstieg
  setTimeout(checkSurveyTrigger, 2500);
}

function closePrestigeModal() {
  closeModal('prestigeModal');
}

/* 43. ADMIN-PANEL */

function renderAdminCodeList() {
  if (!NLSecurity.isAdmin()) return;
  const el = document.getElementById('adminCodeList');
  if (!el) return;
  const query = (document.getElementById('adminCodeSearch')?.value || '').trim().toLowerCase();
  const rows = CODES.filter((code) => {
    const name = code.badge && code.badge.name ? code.badge.name : '';
    return !query || name.toLowerCase().includes(query) || String(code.xp).includes(query);
  });
  el.innerHTML =
    '<table class="lb-table"><thead><tr><th>Abzeichen</th><th>XP</th><th>Art</th><th>Hash</th></tr></thead><tbody>' +
    rows
      .map((code) => {
        const kind = code.adminOnly ? 'Admin' : code.secret ? 'Geheim' : 'Normal';
        return (
          '<tr><td>' +
          NLSecurity.esc((code.badge && code.badge.emoji) || '') +
          ' ' +
          NLSecurity.esc((code.badge && code.badge.name) || '') +
          '</td><td>' +
          code.xp +
          '</td><td>' +
          kind +
          '</td><td><code>' +
          NLSecurity.esc(code.hash.slice(0, 16)) +
          '…</code></td></tr>'
        );
      })
      .join('') +
    '</tbody></table>';
  const sd = document.getElementById('adminStreakDisplay');
  const ad = document.getElementById('adminActivityDisplay');
  if (sd) sd.textContent = state.streakFactor;
  if (ad) ad.textContent = state.activityPos;
}

function openSuperAdminPanel() {
  if (!NLSecurity.isSuper()) return;
  openAdminPanel();
  state._isSuperAdmin = true; // ← Erweiterter Admin
  if (typeof window.firebaseLogTimeline === 'function') {
    window.firebaseLogTimeline({
      name: state.name || '?',
      xp: 0,
      title: 'Super-Admin-Panel geöffnet',
      label: 'Super-Admin',
      type: 'admin_login'
    });
  }
  const tlBtn = document.getElementById('timelineTabBtn');
  if (tlBtn) tlBtn.style.display = '';
  // Admin-Pille auf Gold (Super-Admin)
  const star = document.getElementById('adminModePill');
  if (star) {
    star.style.display = 'inline';
    star.style.color = '#f59e0b';
    star.style.borderColor = '#f59e0b';
    star.style.boxShadow = '0 0 8px rgba(245,158,11,0.55), 0 0 18px rgba(245,158,11,0.28)';
    star.style.animation = '';
    star.title = 'Super-Admin-Modus aktiviert';
  }
}

// Timeline: globaler Zustand
let _tlAllItems = [];
let _tlFilterMode = 'all'; // 'today','yesterday','week','custom','all'

// Timezone-sichere Datumsgrenzen (MEZ/MESZ)
function _tlLocalMidnight(date) {
  // Gibt Mitternacht des gegebenen Datums in lokaler Zeit als Timestamp zurück
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
function _tlLocalDayEnd(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}
function _tlDayStart(date) {
  return _tlLocalMidnight(date);
}
function _tlDayEnd(date) {
  return _tlLocalDayEnd(date);
}
function _tlToday() {
  return new Date();
}
function _tlYesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d;
}
function _tlWeekStart() {
  const d = new Date();
  // Montag als Wochenstart
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function tlResetFilter() {
  _tlFilterMode = 'all';
  [
    'today',
    'yesterday',
    'thisweek',
    'lastweek',
    'thismonth',
    'lastmonth',
    'older',
    'admin_login'
  ].forEach((m) => {
    const b = document.getElementById('tlf-' + m);
    if (!b) return;
    b.style.opacity = '';
    b.style.fontWeight = '';
    b.style.background = '';
    b.style.borderColor = '';
    b.style.color = '';
  });
  const fi = document.getElementById('tlFrom');
  if (fi) fi.value = '';
  const ti = document.getElementById('tlTo');
  if (ti) ti.value = '';
  const box = document.getElementById('tlFilterBox');
  if (box) {
    box.style.borderColor = '';
    box.style.boxShadow = '';
    box.style.background = '';
  }
  tlRenderFiltered();
}

function tlSetFilter(mode) {
  _tlFilterMode = mode;
  const isFiltered = mode !== 'all';
  [
    'today',
    'yesterday',
    'thisweek',
    'lastweek',
    'thismonth',
    'lastmonth',
    'older',
    'admin_login'
  ].forEach((m) => {
    const b = document.getElementById('tlf-' + m);
    if (!b) return;
    b.style.opacity = m === mode ? '1' : '0.55';
    b.style.fontWeight = m === mode ? '800' : '';
    b.style.background = m === mode ? 'rgba(120,138,172,0.25)' : '';
    b.style.borderColor = m === mode ? 'var(--prestige-color)' : '';
    b.style.color = m === mode ? 'var(--prestige-color)' : '';
  });
  const box = document.getElementById('tlFilterBox');
  if (box) {
    box.style.borderColor = isFiltered ? 'var(--prestige-color)' : 'var(--card-border)';
    box.style.boxShadow = isFiltered ? '0 0 0 2px rgba(120,138,172,0.35)' : '';
    box.style.background = isFiltered ? 'rgba(120,138,172,0.08)' : 'rgba(255,255,255,0.03)';
  }
  tlRenderFiltered();
}

function tlGetFiltered() {
  const items = _tlAllItems;
  const now = new Date();
  const todayS = _tlDayStart(new Date());
  const yesterdayS = _tlDayStart(_tlYesterday());
  const yesterdayE = _tlDayEnd(_tlYesterday());
  const thisWeekS = _tlWeekStart();
  const lastWeekS = thisWeekS - 7 * 24 * 60 * 60 * 1000;
  const thisMonthS = _tlDayStart(new Date(now.getFullYear(), now.getMonth(), 1));
  const lastMonthS = _tlDayStart(new Date(now.getFullYear(), now.getMonth() - 1, 1));

  if (_tlFilterMode === 'today') return items.filter((i) => i.ts >= todayS);
  if (_tlFilterMode === 'yesterday')
    return items.filter((i) => i.ts >= yesterdayS && i.ts <= yesterdayE);
  if (_tlFilterMode === 'thisweek') return items.filter((i) => i.ts >= thisWeekS);
  if (_tlFilterMode === 'lastweek')
    return items.filter((i) => i.ts >= lastWeekS && i.ts < thisWeekS);
  if (_tlFilterMode === 'thismonth') return items.filter((i) => i.ts >= thisMonthS);
  if (_tlFilterMode === 'lastmonth')
    return items.filter((i) => i.ts >= lastMonthS && i.ts < thisMonthS);
  if (_tlFilterMode === 'older') return items.filter((i) => i.ts < lastMonthS);
  if (_tlFilterMode === 'admin_login') return items.filter((i) => i.type === 'admin_login');
  if (_tlFilterMode === 'custom') {
    const f = document.getElementById('tlFrom')?.value;
    const t = document.getElementById('tlTo')?.value;
    const from = f ? _tlDayStart(new Date(f)) : 0;
    const to = t ? _tlDayEnd(new Date(t)) : Infinity;
    return items.filter((i) => i.ts >= from && i.ts <= to);
  }
  return items; // 'all'
}

async function renderTimeline() {
  if (!NLSecurity.isSuper()) return;
  const el = document.getElementById('timelineList');
  if (!el) return;
  el.innerHTML = '<p style="color:var(--text-muted);font-size:0.84rem">⏳ Lade…</p>';
  _tlAllItems =
    typeof window.firebaseGetTimeline === 'function' ? await window.firebaseGetTimeline(2000) : [];
  console.log('[Timeline] Gesamt geladen:', _tlAllItems.length);
  tlRenderFiltered();
}

function tlRenderFiltered() {
  const el = document.getElementById('timelineList');
  if (!el) return;
  const items = tlGetFiltered();

  if (!items.length) {
    el.innerHTML =
      '<p style="color:var(--text-muted);font-size:0.84rem">Keine Einträge für diesen Zeitraum.</p>';
    return;
  }

  const shortModes = ['today', 'yesterday'];
  const useShort = shortModes.includes(_tlFilterMode);

  const fmt = (ts) => {
    if (!ts) return '–';
    const d = new Date(ts);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };
  const fmtFull = (ts) => {
    if (!ts) return '–';
    const d = new Date(ts);
    return (
      String(d.getDate()).padStart(2, '0') +
      '.' +
      String(d.getMonth() + 1).padStart(2, '0') +
      '.' +
      d.getFullYear() +
      ' ' +
      String(d.getHours()).padStart(2, '0') +
      ':' +
      String(d.getMinutes()).padStart(2, '0')
    );
  };
  const typeIcon = {
    badge: '🏅',
    achievement: '🏆',
    rank: '⬆️',
    prestige: '✨',
    challenge: '📅',
    modul_challenge: '🌐',
    office_map: '📍',
    rename: '✏️',
    umfrage: '📋',
    misc: '📌'
  };

  const makeRow = (it) => {
    const icon = typeIcon[it.type] || '📌';
    const xpNum = NLSecurity.num(it.xp, 0, 1000000, 0);
    const xpStr =
      xpNum > 0
        ? '<span style="color:var(--prestige-color);font-weight:800;flex-shrink:0">+' +
          xpNum.toLocaleString('de-DE') +
          ' XP</span>'
        : '';
    const detail = NLSecurity.esc([it.label, it.title].filter(Boolean).join(' · '));
    const timeStr = useShort ? fmt(it.ts) : fmtFull(it.ts);
    const colW = useShort ? '52px' : '120px';
    return (
      '<div style="display:grid;grid-template-columns:' +
      colW +
      ' 18px 95px 1fr auto;' +
      'gap:6px;align-items:center;padding:4px 10px;' +
      'background:rgba(255,255,255,0.03);border-radius:7px;font-size:0.79rem;' +
      'border-left:2px solid rgba(120,138,172,0.15)">' +
      '<span style="color:var(--text-muted);font-size:0.72rem;white-space:nowrap">' +
      timeStr +
      '</span>' +
      '<span>' +
      icon +
      '</span>' +
      '<span data-user="' +
      NLSecurity.esc(it.name || '') +
      '" onclick="tlOpenUserDetail(this.dataset.user)"' +
      ' style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;' +
      'cursor:pointer;color:var(--prestige-color)"' +
      ' title="Nutzerprofil anzeigen">' +
      NLSecurity.esc(it.name || '?') +
      '</span>' +
      '<span style="color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
      detail +
      '</span>' +
      xpStr +
      '</div>'
    );
  };

  el.innerHTML =
    '<div style="font-size:0.72rem;color:var(--text-muted);margin-bottom:10px">' +
    items.length +
    ' Einträge · ' +
    _tlAllItems.length +
    ' gesamt</div>' +
    '<div style="display:flex;flex-direction:column;gap:3px">' +
    items.map(makeRow).join('') +
    '</div>';
}

async function umOpenUserDetail(name) {
  if (!name) return;
  let entry = (_umUsersCache || []).find((u) => u.name === name);
  if (!entry && typeof window.firebaseGetAllUsers === 'function') {
    try {
      const all = await window.firebaseGetAllUsers();
      entry = all.find((u) => u.name === name);
    } catch (err) {}
  }
  if (!entry && state && state.name === name) {
    entry = { ...state };
  }
  if (!entry) {
    showToast('⚠️ Nutzerdaten nicht gefunden.');
    return;
  }
  const fake = document.createElement('button');
  fake.dataset.entry = JSON.stringify(entry);
  openUserDetailLive(fake);
}

async function tlOpenUserDetail(name) {
  if (!name) return;
  // Nutzer aus Cache oder Firebase laden
  let entry = (_umUsersCache || []).find((u) => u.name === name);
  if (!entry && typeof window.firebaseGetAllUsers === 'function') {
    const all = await window.firebaseGetAllUsers();
    entry = all.find((u) => u.name === name);
  }
  if (!entry && state && state.name === name) {
    entry = { ...state };
  }
  if (!entry) {
    showToast('⚠️ Nutzerdaten nicht gefunden.');
    return;
  }
  // Fake-Button mit data-entry um openUserDetailLive zu nutzen
  const fake = document.createElement('button');
  fake.dataset.entry = JSON.stringify(entry).replace(/&#39;/g, "'");
  openUserDetailLive(fake);
}

function tlToggleGroup(id) {
  const el = document.getElementById(id);
  const arrow = document.getElementById(id + '-arrow');
  if (!el) return;
  const open = el.style.display !== 'none';
  el.style.display = open ? 'none' : 'flex';
  if (arrow) arrow.style.transform = open ? 'rotate(0deg)' : 'rotate(90deg)';
}

async function tlDeleteOld() {
  if (!NLSecurity.isSuper()) {
    showToast('🔒 Dafür brauchst du den erweiterten Admin-Modus.');
    return;
  }
  const val = document.getElementById('tlDeleteUntil')?.value;
  if (!val) {
    showToast('⚠️ Bitte zuerst ein Datum auswählen.');
    return;
  }
  const cutoff = _tlDayEnd(new Date(val));
  const toDelete = _tlAllItems.filter((i) => i.ts <= cutoff);
  if (!toDelete.length) {
    showToast('ℹ️ Keine Einträge bis zu diesem Datum gefunden.');
    return;
  }
  if (!confirm(`${toDelete.length} Einträge bis zum ${val} wirklich löschen?`)) return;

  try {
    const snap = await _db.ref('timeline').once('value');
    const data = snap.val() || {};
    const updates = {};
    Object.entries(data).forEach(([key, value]) => {
      if (value && value.ts && value.ts <= cutoff && /^[A-Za-z0-9_-]{1,128}$/.test(key))
        updates[key] = null;
    });
    await _db.ref('timeline').update(updates);

    showToast(`🗑️ ${Object.keys(updates).length} Einträge gelöscht.`);
    await renderTimeline();
  } catch (e) {
    showToast('❌ Fehler beim Löschen: ' + e.message);
  }
}

function toggleAdminPreview() {
  state.adminPreview = !state.adminPreview;
  document.body.classList.toggle('admin-preview', !!state.adminPreview);
  showToast(state.adminPreview ? 'Normalansicht aktiv. Der Adminmodus bleibt an.' : 'Adminansicht aktiv.');
}

function showAdminPane(id, button) {
  document.querySelectorAll('.admin-pane').forEach((pane) => {
    pane.hidden = pane.id !== 'adminPane' + id.charAt(0).toUpperCase() + id.slice(1);
  });
  document.querySelectorAll('.admin-sub').forEach((item) => item.classList.remove('active'));
  if (button) button.classList.add('active');
  if (id === 'users') loadUserMgmtList();
  if (id === 'codes') renderAdminCodeList();
}

function openAdminPanel() {
  if (!NLSecurity.isAdmin()) return;
  document.getElementById('adminTabBtn').style.display = '';
  document.getElementById('adminPanel')?.classList.add('visible');
  switchTab('admin', document.getElementById('adminTabBtn'));
  state._isAdmin = true; // ← Admin-Modus aktivieren
  state._isSuperAdmin = false; // ← Normaler Admin: Super-Rechte zurücksetzen
  // Timeline nur für Super-Admin sichtbar
  const tlBtnN = document.getElementById('timelineTabBtn');
  if (tlBtnN) tlBtnN.style.display = '';
  renderAdminCodeList();
  // Admin-Pille (blau) anzeigen
  const adminStarEl = document.getElementById('adminModePill');
  if (adminStarEl) {
    adminStarEl.style.display = 'inline';
    adminStarEl.style.color = '#5b8dd9';
    adminStarEl.style.borderColor = '#5b8dd9';
    adminStarEl.style.boxShadow = '0 0 8px rgba(91,141,217,0.5), 0 0 16px rgba(91,141,217,0.25)';
    adminStarEl.style.animation = '';
    adminStarEl.title = 'Admin-Modus aktiviert';
  }
  showToast('🛡️ Admin-Konsole aktiviert!');
  if (typeof window.firebaseLogTimeline === 'function') {
    window.firebaseLogTimeline({
      name: state.name || '?',
      xp: 0,
      title: 'Admin-Panel geöffnet',
      label: 'Admin',
      type: 'admin_login'
    });
  }

  // Admin-Badge-Hint
  const badgeHint = document.getElementById('adminBadgeHint');
  if (badgeHint) badgeHint.style.display = 'block';

  // Streak + Activity Displays
  _setEl('adminStreakDisplay', String(state.streakFactor || 0));
  _setEl('adminActivityDisplay', String(state.activityPos || 20));
  // Benutzer liegen im Admin-Bereich
  const umBtn = document.getElementById('userMgmtTabBtn');
  if (umBtn) umBtn.style.display = 'none';
  // Umfrage-Tab einblenden
  const ufrBtn = document.getElementById('umfrageTabBtn');
  if (ufrBtn) ufrBtn.style.display = '';
}

function closeAdminPanel() {
  NLSecurity.lockAdmin();
  const resetToggle = document.getElementById('adminResetToggle');
  if (resetToggle?.checked) {
    // Admin-Werte zurücksetzen
    revokeXp(state.adminCodeXP || 0, state.adminCodeKohle || 0);
    state.unlockedBadges = state.unlockedBadges.filter(
      (b) => !state.adminCodeBadges.includes(b.name)
    );
    state.adminCodeXP = 0;
    state.adminCodeKohle = 0;
    state.adminCodeBadges = [];
    saveState();
    render();
    showToast('🗑️ Admin-Werte zurückgesetzt.');
  }
  state._isAdmin = false; // ← Admin-Modus deaktivieren
  state._isSuperAdmin = false; // ← Super-Admin zurücksetzen
  const leavingAdmin = document.getElementById('tab-admin')?.classList.contains('active');
  document.getElementById('adminPanel')?.classList.remove('visible');
  const adminTab = document.getElementById('adminTabBtn');
  if (adminTab) adminTab.style.display = 'none';
  if (leavingAdmin) switchTab('code', document.querySelector('.app-nav .tab-btn'));
  const badgeHintOff = document.getElementById('adminBadgeHint');
  if (badgeHintOff) badgeHintOff.style.display = 'none';
  // Admin-Pille verstecken
  const starEl = document.getElementById('adminModePill');
  if (starEl) {
    starEl.style.display = 'none';
    starEl.style.animation = '';
    starEl.style.boxShadow = '';
  }
  // Bestenliste sofort ohne Admin-Augen neu rendern
  if (_lbAllEntries.length > 0) {
    _renderLeaderboardTable(_lbAllEntries, false);
  }
  // Benutzerverwaltungs-Tab ausblenden
  const umBtn = document.getElementById('userMgmtTabBtn');
  if (umBtn) umBtn.style.display = 'none';
  // Timeline-Tab ausblenden
  // Timeline-Tab ausblenden
  const tlBtn = document.getElementById('timelineTabBtn');
  if (tlBtn) tlBtn.style.display = 'none';
  // Umfrage-Tab ausblenden
  const ufrBtn2 = document.getElementById('umfrageTabBtn');
  if (ufrBtn2) ufrBtn2.style.display = 'none';
}

function generateHash() {
  if (!NLSecurity.isAdmin()) return;
  const plain = document.getElementById('adminPlain')?.value.trim();
  const xp = NLSecurity.num(document.getElementById('adminXP')?.value, 0, 1000000, 50);
  const emoji = NLSecurity.safeEmoji(document.getElementById('adminEmoji')?.value) || '🏆';
  const bname = NLSecurity.clip(document.getElementById('adminBadgeName')?.value || 'Badge', 80);
  const secret = document.getElementById('adminSecret')?.value === 'true';
  if (!plain) {
    showToast('⚠️ Klartext eingeben!');
    return;
  }

  const hash = NLSecurity.sha256(plain);
  const result = document.getElementById('adminResult');
  if (result) {
    result.style.display = 'block';
    result.innerHTML = `Hash: <strong>${hash}</strong><br>
       Eintrag: { hash:'${hash}', xp:${xp}, msg:'…', badge:{emoji:'${NLSecurity.esc(emoji)}',name:'${NLSecurity.esc(bname)}',desc:'…'}, secret:${secret}, adminOnly:false }`;
  }
}

function adminAdjustStreak(dir) {
  if (!NLSecurity.isAdmin()) return;
  if (dir === 'simulate') {
    state.streakFactor = (state.streakFactor || 0) + 1;
    state.streakMax = Math.max(state.streakMax || 0, state.streakFactor);
    state.streakCount = (state.streakCount || 0) + 1;
  } else if (dir === 'reset') {
    state.streakFactor = 0;
  } else {
    state.streakFactor = Math.max(0, (state.streakFactor || 0) + dir);
    state.streakMax = Math.max(state.streakMax || 0, state.streakFactor);
  }
  _setEl('adminStreakDisplay', String(state.streakFactor));
  saveState();
  renderStreak();
}

function adminResetStreakCount() {
  if (!NLSecurity.isAdmin()) return;
  state.streakFactor = 0;
  state.streakCount = 0;
  state.streakMax = 0;
  _setEl('adminStreakDisplay', '0');
  saveState();
  renderStreak();
}

function adminAdjustActivity(dir) {
  if (!NLSecurity.isAdmin()) return;
  if (dir === 'reset') state.activityPos = 20;
  else state.activityPos = Math.max(0, Math.min(40, (state.activityPos || 20) + dir));
  _setEl('adminActivityDisplay', String(state.activityPos));
  saveState();
  updateActivityBar();
}

function adminResetDailyChallenge() {
  if (!NLSecurity.isAdmin()) return;
  delete state.dailyDone[getTodayStr()];
  saveState();
  renderChallenges();
  showToast('🌅 Persönliche Daily zurückgesetzt.');
}

// Benutzerverwaltungs-Funktionen

// nutzt Compat-SDK
let _umSortKey = 'updated';
let _umSortDir = -1; // -1 = absteigend
let _umUsersCache = [];

const _fmtDate = (ts) => {
  if (!ts) return '–';
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
};

async function loadUserMgmtList() {
  if (!NLSecurity.isAdmin()) return;
  const wrap = document.getElementById('userMgmtList');
  const count = document.getElementById('userMgmtCount');
  if (!wrap) return;
  if (typeof window.firebaseGetAllUsers !== 'function') {
    wrap.innerHTML =
      '<p style="color:var(--error);font-size:0.84rem">⚠️ Firebase nicht verbunden.</p>';
    return;
  }
  wrap.innerHTML = '<p style="color:var(--text-muted);font-size:0.84rem">⏳ Lade Nutzer…</p>';
  try {
    _umUsersCache = await window.firebaseGetAllUsers();
    if (count) count.textContent = `${_umUsersCache.length} Nutzer`;
    _renderUserMgmtTable();
    _fillVitrineDropdowns();
  } catch (err) {
    wrap.innerHTML = `<p style="color:var(--error);font-size:0.84rem">❌ Fehler: ${NLSecurity.esc(err.message)}</p>`;
  }
}

function _umSetSort(key) {
  if (_umSortKey === key) _umSortDir *= -1;
  else {
    _umSortKey = key;
    _umSortDir = key === 'name' ? 1 : -1;
  }
  _renderUserMgmtTable();
}

function _renderUserMgmtTable() {
  const wrap = document.getElementById('userMgmtList');
  if (!wrap || !_umUsersCache.length) return;

  const query = (document.getElementById('userMgmtSearch')?.value || '').trim().toLowerCase();
  const users = _umUsersCache.filter(
    (entry) => !query || String(entry.name || '').toLowerCase().includes(query)
  );
  const key = _umSortKey,
    dir = _umSortDir;
  const strFields = ['name', 'module', 'rank'];
  const sorted = [...users].sort((a, b) => {
    let va = a[key],
      vb = b[key];
    if (strFields.includes(key)) {
      va = (va || '').toLowerCase();
      vb = (vb || '').toLowerCase();
    } else {
      va = Number(va) || 0;
      vb = Number(vb) || 0;
    }
    return va < vb ? -dir : va > vb ? dir : 0;
  });

  const arrow = (k) => (k === key ? (dir > 0 ? '▲' : '▼') : '');
  const th = (k, label) =>
    `<th onclick="_umSetSort('${k}')" style="cursor:pointer;user-select:none;white-space:nowrap">
      ${label} <span style="font-size:0.65rem;opacity:0.7">${arrow(k)}</span></th>`;

  let html = `<div style="overflow-x:auto">
    <table class="lb-table" style="width:100%;font-size:0.82rem">
      <thead><tr>
        ${th('name', 'Nickname')}
        ${th('module', 'Modul')}
        ${th('xp', 'XP')}
        <th>Konto</th>
        ${th('updated', 'Zuletzt')}
        <th></th>
      </tr></thead><tbody>`;

  sorted.forEach((e) => {
    const isTest = e.isTestUser
      ? ' <span style="color:var(--warning);font-size:0.72rem">🧪</span>'
      : '';
    const userAttr = NLSecurity.esc(e.name || '');
    const nameCell = NLSecurity.esc(e.name || '?') + isTest;
    const modCell = NLSecurity.esc(e.module || '–');
    const xpCell = NLSecurity.num(e.xp, 0, 5000000, 0).toLocaleString('de-DE');
    const action = (fn, title, label, style, extraClass) =>
      '<button class="btn btn-sm ' +
      (extraClass || '') +
      '" style="' +
      style +
      '" data-user="' +
      userAttr +
      '" onclick="' +
      fn +
      '(this.dataset.user)" title="' +
      title +
      '">' +
      label +
      '</button>';
    html +=
      '<tr>' +
      '<td style="text-align:left"><span data-user="' +
      userAttr +
      '" onclick="umOpenUserDetail(this.dataset.user)"' +
      ' style="font-weight:700;cursor:pointer;color:var(--cream)"' +
      ' title="Profil öffnen">' +
      nameCell +
      '</span></td>' +
      '<td>' +
      modCell +
      '</td>' +
      '<td><strong>' +
      xpCell +
      '</strong></td>' +
      '<td>' +
      (_accountNameSet && !_accountNameSet.has(e.name) ? 'nur Liste' : 'Konto') +
      '</td>' +
      '<td style="color:var(--text-muted)">' +
      _fmtDate(e.updated) +
      '</td>' +
      '<td style="display:flex;gap:4px">' +
      action(
        'exportUserBackup',
        'Backup-Code exportieren',
        '💾',
        'padding:3px 7px;font-size:0.70rem;background:rgba(59,130,246,0.12);border:1.5px solid rgba(59,130,246,0.6);color:#3b82f6'
      ) +
      action(
        'openAdminUser',
        'Verwalten',
        'Verwalten',
        'padding:3px 8px;font-size:0.72rem;background:rgba(201,168,76,0.15);border:1.5px solid var(--prestige-color);color:var(--prestige-color)'
      ) +
      (e.name === state.name
        ? ''
        : action(
        'setInactiveUser',
        'Archivieren',
        '📦',
        'padding:3px 7px;font-size:0.70rem;background:rgba(245,158,11,0.15);border:1.5px solid var(--warning);color:var(--warning)'
      ) +
      action(
        'deleteFirebaseUser',
        'Löschen',
        '🗑️',
        'padding:3px 8px;font-size:0.72rem',
        'btn-danger'
      )) +
      '</td>' +
      '</tr>';
  });
  html += '</tbody></table></div>';
  wrap.innerHTML = html;
}

function _fillVitrineDropdowns() {
  const opts = ACHIEVEMENTS.map(
    (a) => `<option value="${a.id}">${a.emoji} ${a.name}</option>`
  ).join('');
  ['tuVitrine1', 'tuVitrine2', 'tuVitrine3'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = `<option value="">— leer —</option>` + opts;
  });
}

async function exportUserBackup(name) {
  if (!NLSecurity.isAdmin()) return;
  // Nutzerdaten aus Firebase laden
  let entry = (_umUsersCache || []).find((u) => u.name === name);
  if (!entry && typeof window.firebaseGetAllUsers === 'function') {
    const all = await window.firebaseGetAllUsers();
    entry = all.find((u) => u.name === name);
  }
  if (!entry) {
    showToast('⚠️ Nutzerdaten nicht gefunden.');
    return;
  }
  try {
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(entry))));
    await navigator.clipboard.writeText(code);
    showToast(`✅ Backup von „${name}" in Zwischenablage kopiert!`);
    // Auch im Export-Feld anzeigen (falls sichtbar)
    const exportEl = document.getElementById('exportCode');
    if (exportEl) exportEl.value = code;
  } catch (e) {
    // Fallback: im Export-Feld anzeigen
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(entry))));
    const exportEl = document.getElementById('exportCode');
    if (exportEl) {
      exportEl.value = code;
      showToast(`💾 Backup von „${name}" im Backup-Feld sichtbar.`);
    } else showToast('❌ Clipboard nicht verfügbar.');
  }
}

async function redeemPersonalCode(raw, fb, input) {
  try {
    const response = await fetch('/api/me/personal-code', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-nl-request': '1' },
      credentials: 'same-origin',
      body: JSON.stringify({ code: raw })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      _showCodeFeedback(fb, 'error', '❌ Dieser Code gilt nicht für dein Konto.');
      return;
    }
    state.xp = data.xp || state.xp;
    state.totalXP = Math.max(state.totalXP || 0, state.xp);
    state.adminRevision = data.adminRevision || state.adminRevision;
    if (input) input.value = '';
    saveState();
    render();
    _showCodeFeedback(fb, 'success', '✅ Persönlicher Code: ' + rewardLabel(data.granted || 0));
  } catch (error) {
    _showCodeFeedback(fb, 'error', '❌ Der Code konnte nicht geprüft werden.');
  }
}

async function deleteFirebaseUser(name) {
  if (!NLSecurity.isAdmin()) return;
  if (name === state.name) {
    showToast('Das eigene Konto löschst du hier nicht.');
    return;
  }
  if (!confirm(`Nutzer "${name}" wirklich löschen?`)) return;
  try {
    await window.firebaseDeleteUser(name);
    showToast(`🗑️ ${name} gelöscht`);
    loadUserMgmtList();
  } catch (e) {
    showToast('⚠️ Löschen fehlgeschlagen');
  }
}

let _adminEditName = '';

function openAdminUser(name) {
  if (!NLSecurity.isAdmin()) return;
  const entry = (_umUsersCache || []).find((user) => user.name === name);
  _adminEditName = name;
  openModal('adminUserEditorModal');
  const title = document.getElementById('adminUserEditorTitle');
  if (title) title.textContent = '👤 ' + name;
  const nameInput = document.getElementById('adminUserName');
  if (nameInput) nameInput.value = name;
  const moduleInput = document.getElementById('adminUserModule');
  if (moduleInput) moduleInput.value = (entry && (entry.moduleFull || entry.module)) || '';
  const xp = document.getElementById('adminUserXp');
  if (xp) xp.value = '';
  const codeXp = document.getElementById('adminUserCodeXp');
  if (codeXp) codeXp.value = 50;
  const now = document.getElementById('adminUserXpNow');
  if (now) now.textContent = 'Aktuell ' + ((entry && (entry.totalXP || entry.xp)) || 0) + ' XP';
  const result = document.getElementById('adminUserResult');
  if (result) result.textContent = '';
}

async function adminUserRequest(body) {
  const response = await fetch('/api/admin/users', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-nl-request': '1', 'x-nl-admin': '1' },
    credentials: 'same-origin',
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.code || 'ERROR');
    error.code = data.code || 'ERROR';
    throw error;
  }
  return data;
}

async function mirrorLeaderboardUser(previous, data) {
  if (typeof firebase === 'undefined' || !firebase.database) return;
  const key = typeof _fbKey === 'function' ? _fbKey : (value) => value;
  const nextKey = key(data.name);
  const previousKey = key(previous);
  const snap = await firebase.database().ref('leaderboard/' + previousKey).once('value');
  const current = snap.val() || { name: data.name };
  current.name = data.name;
  current.xp = data.xp || 0;
  current.totalXP = data.xp || 0;
  if (data.module) {
    current.moduleFull = data.module;
    current.module = typeof getModuleAbbr === 'function' ? getModuleAbbr(data.module) : data.module;
  }
  current.updated = Date.now();
  await firebase.database().ref('leaderboard/' + nextKey).set(current);
  if (nextKey !== previousKey) await firebase.database().ref('leaderboard/' + previousKey).remove();
}

async function adminSaveUser() {
  if (!NLSecurity.isAdmin() || !_adminEditName) return;
  const nextName = (document.getElementById('adminUserName')?.value || '').trim();
  const moduleName = document.getElementById('adminUserModule')?.value || '';
  const xpDelta = document.getElementById('adminUserXp')?.value;
  const result = document.getElementById('adminUserResult');
  try {
    const data = await adminUserRequest({
      name: _adminEditName,
      nextName: nextName && nextName !== _adminEditName ? nextName : '',
      module: moduleName,
      xpDelta: xpDelta === '' ? null : Number(xpDelta)
    });
    await mirrorLeaderboardUser(_adminEditName, data);
    _adminEditName = data.name;
    if (result) result.textContent = 'Gespeichert. ' + data.name + ' hat jetzt ' + data.xp + ' XP.';
    loadUserMgmtList();
    refreshAccountNames();
  } catch (error) {
    if (result) result.textContent = error.code === 'NAME_TAKEN' ? 'Dieser Nickname ist schon ein Konto.' : 'Speichern fehlgeschlagen.';
  }
}

async function adminResetUserPin() {
  if (!NLSecurity.isAdmin() || !_adminEditName) return;
  const result = document.getElementById('adminUserResult');
  try {
    const data = await adminUserRequest({ name: _adminEditName, resetPin: true });
    if (result) result.textContent = 'Neuer PIN für ' + data.name + ': ' + data.pin;
  } catch (error) {
    if (result) result.textContent = 'Der PIN konnte nicht zurückgesetzt werden.';
  }
}

async function adminMakeUserCode() {
  if (!NLSecurity.isAdmin() || !_adminEditName) return;
  const result = document.getElementById('adminUserResult');
  const codeXp = Number(document.getElementById('adminUserCodeXp')?.value || 50);
  try {
    const data = await adminUserRequest({ name: _adminEditName, makeCode: true, codeXp });
    if (result) result.textContent = 'Code für ' + data.name + ': ' + data.code + ' (' + codeXp + ' XP). Nur dieses Konto kann ihn einlösen.';
  } catch (error) {
    if (result) result.textContent = 'Der Code konnte nicht erzeugt werden.';
  }
}

async function setInactiveUser(name) {
  if (!NLSecurity.isAdmin()) return;
  if (name === state.name) {
    showToast('Das eigene Konto archivierst du hier nicht.');
    return;
  }
  if (
    !confirm(
      `„${name}" auf INAKTIV setzen?\n\nDer Account wird dauerhaft archiviert und aus der aktiven Bestenliste entfernt. Diese Aktion kann nicht rückgängig gemacht werden.`
    )
  )
    return;
  try {
    await window.firebaseSetInactive(name);
    showToast(`📦 ${name} archiviert`);
    loadUserMgmtList();
  } catch (e) {
    showToast('⚠️ Fehler: ' + e.message);
  }
}

async function reactivateUser(name) {
  if (!NLSecurity.isAdmin()) return;
  if (
    !confirm(`„${name}" reaktivieren?\n\nDer Account erscheint wieder in der aktiven Bestenliste.`)
  )
    return;
  try {
    await window.firebaseReactivateUser(name);
    showToast(`✅ ${name} reaktiviert`);
    loadUserMgmtList();
  } catch (e) {
    showToast('⚠️ Fehler: ' + e.message);
  }
}

function toggleArchivSection() {
  const sec = document.getElementById('archivSection');
  const btn = document.getElementById('archivToggleBtn');
  if (!sec) return;
  const isHidden = sec.hidden || sec.style.display === 'none';
  sec.hidden = !isHidden;
  sec.style.display = isHidden ? 'block' : 'none';
  if (btn) btn.textContent = isHidden ? 'Archiv schließen' : 'Archiv';
  if (isHidden) loadArchivList();
}

async function loadArchivList() {
  const wrap = document.getElementById('archivList');
  if (!wrap || typeof window.firebaseGetArchivUsers !== 'function') return;
  try {
    const users = await window.firebaseGetArchivUsers();
    if (!users.length) {
      wrap.innerHTML =
        '<p style="color:var(--text-muted);font-size:0.82rem">📦 Kein Archiv vorhanden.</p>';
      return;
    }
    const sorted = [...users].sort((a, b) => (b.xp || 0) - (a.xp || 0));
    let html = `<div style="overflow-x:auto"><table class="lb-table" style="width:100%;font-size:0.80rem">
      <thead><tr>
        <th>#</th>
        <th style="text-align:left">👤 Name</th>
        <th>⚡ XP</th>
        <th>🏅</th>
        <th>📅 Inaktiv seit</th>
        <th></th>
      </tr></thead><tbody>`;
    sorted.forEach((e, i) => {
      const since = e.inactiveSince ? new Date(e.inactiveSince).toLocaleDateString('de-DE') : '–';
      html += `<tr>
        <td>${i + 1}</td>
        <td style="text-align:left">
          <strong>${NLSecurity.esc(e.name)}</strong>
          <div style="font-size:0.70rem;color:var(--text-muted)">${NLSecurity.esc(e.rank || '–')} · ${NLSecurity.esc(e.module || '–')}</div>
        </td>
        <td><strong>${NLSecurity.num(e.xp, 0, 5000000, 0).toLocaleString('de-DE')}</strong></td>
        <td>${NLSecurity.num(e.badges, 0, 10000, 0)}</td>
        <td style="color:var(--text-muted);font-size:0.78rem">${since}</td>
        <td>
          <button class="btn btn-success btn-sm" style="padding:3px 7px;font-size:0.70rem"
            data-user="${NLSecurity.esc(e.name || '')}" onclick="reactivateUser(this.dataset.user)" title="Reaktivieren">♻️</button>
        </td>
      </tr>`;
    });
    html += '</tbody></table></div>';
    wrap.innerHTML = html;
  } catch (err) {
    wrap.innerHTML = `<p style="color:var(--error);font-size:0.82rem">Fehler: ${NLSecurity.esc(err.message)}</p>`;
  }
}

async function createTestUser() {
  if (!NLSecurity.isAdmin()) return;
  if (typeof window.firebaseCreateTestUser !== 'function') {
    showToast('⚠️ Firebase nicht verbunden');
    return;
  }
  const name = (document.getElementById('tuName')?.value || '').trim();
  if (!name) {
    showToast('⚠️ Bitte Name eingeben!');
    return;
  }

  // Vitrine zusammenbauen
  const showcase = ['tuVitrine1', 'tuVitrine2', 'tuVitrine3']
    .map((id) => {
      const val = document.getElementById(id)?.value;
      if (!val) return null;
      const a = ACHIEVEMENTS.find((x) => x.id === val);
      return a ? { id: a.id, emoji: a.emoji, name: a.name } : null;
    })
    .filter(Boolean);

  // Profilbild: Emoji oder leer
  const picRaw = (document.getElementById('tuProfilePic')?.value || '').trim();

  // Rang aus XP berechnen
  const xp = parseInt(document.getElementById('tuXP')?.value) || 0;
  const rankArr = RANKS_FEMALE;
  let rankName = rankArr[0].name;
  for (const r of rankArr) {
    if (xp >= r.xp) rankName = r.name;
  }

  const prestige = Math.min(
    5,
    Math.max(0, parseInt(document.getElementById('tuPrestige')?.value) || 0)
  );
  const prestIcon =
    typeof PRESTIGE_CONFIG !== 'undefined' ? PRESTIGE_CONFIG[prestige]?.icon || '' : '';

  const data = {
    name,
    xp,
    totalXP: xp,
    kohle: kohleFromXp(xp),
    prestige,
    rank: rankName,
    prestIcon,
    module: document.getElementById('tuModule')?.value || 'P&O',
    badges: parseInt(document.getElementById('tuBadges')?.value) || 0,
    achievements: parseInt(document.getElementById('tuAchievements')?.value) || 0,
    profilePic: picRaw,
    showcase,
    gender: 'female',
    firstLogin: Date.now(),
    updated: Date.now(),
    isTestUser: true
  };

  try {
    await window.firebaseCreateTestUser(data);
    showToast(`✅ Test-User „${name}" angelegt!`);
    // Felder leeren
    ['tuName', 'tuXP', 'tuPrestige', 'tuBadges', 'tuAchievements', 'tuProfilePic'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    ['tuVitrine1', 'tuVitrine2', 'tuVitrine3'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    loadUserMgmtList();
  } catch (e) {
    showToast('⚠️ Fehler beim Anlegen: ' + e.message);
  }
}

// Benutzerverwaltung beim Tab-Wechsel laden
const _origSwitchTab = window.switchTab;
window.switchTab = function (tab, btn) {
  if (typeof _origSwitchTab === 'function') _origSwitchTab(tab, btn);
  if (tab === 'usermgmt') loadUserMgmtList();
};

function adminResetWeeklyChallenge() {
  if (!NLSecurity.isAdmin()) return;
  delete state.weeklyDone[getWeekKey()];
  saveState();
  renderChallenges();
  showToast('📅 Persönliche Weekly zurückgesetzt.');
}

function adminResetModuleDailyChallenge() {
  if (!NLSecurity.isAdmin()) return;
  delete state.modulDailyDone[getTodayStr()];
  saveState();
  loadModuleChallenges();
  showToast('🌅 Modul-Daily zurückgesetzt.');
}

function adminResetModuleWeeklyChallenge() {
  if (!NLSecurity.isAdmin()) return;
  delete state.modulWeeklyDone[getWeekKey()];
  saveState();
  loadModuleChallenges();
  showToast('📅 Modul-Weekly zurückgesetzt.');
}

function adminResetBadge(name, xp) {
  if (!NLSecurity.isAdmin()) return;
  const idx = state.unlockedBadges.findIndex((b) => b.name === name);
  if (idx === -1) {
    showToast('ℹ️ Noch nicht freigeschaltet.');
    return;
  }
  if (!confirm(`Admin: „${name}" zurücksetzen?${xp > 0 ? ` (-${xp} XP)` : ''}`)) return;
  state.unlockedBadges.splice(idx, 1);
  const codeEntry = CODES.find((c) => c.badge?.name === name);
  if (codeEntry) {
    state.usedCodes = state.usedCodes.filter(
      (c) => (typeof c === 'string' ? c : c.hash) !== codeEntry.hash
    );
    if (codeEntry.adminOnly) {
      state.adminCodeXP = Math.max(0, (state.adminCodeXP || 0) - codeEntry.xp);
      state.adminCodeKohle = Math.max(0, (state.adminCodeKohle || 0) - kohleFromXp(codeEntry.xp));
      state.adminCodeBadges = (state.adminCodeBadges || []).filter((n) => n !== name);
    }
  }
  if (xp > 0) revokeXp(xp);
  const easterBadge = EASTER_BADGES.find((b) => b.name === name);
  if (easterBadge?.xp > 0) revokeXp(easterBadge.xp);
  saveState();
  render();
  renderBadges();
  showToast(`🗑️ „${name}" zurückgesetzt.`);
}

/* 44. RESET / CONFIRM */

function openConfirmModal() {
  const modal = document.getElementById('confirmModal');
  if (!modal) {
    if (window.confirm('Gesamten Fortschritt auf diesem Gerät löschen?')) confirmResetAll();
    return;
  }
  modal.classList.remove('hidden');
}

function within(work, ms) {
  return Promise.race([Promise.resolve().then(work), new Promise((resolve) => setTimeout(resolve, ms))]);
}

async function confirmResetAll() {
  if (_resetting) return;
  _resetting = true;
  closeModal('confirmModal');
  showToast('Fortschritt wird gelöscht…');
  const name = state && state.name ? state.name : '';
  await within(async () => {
    await fetch('/api/me/account/delete', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-nl-request': '1' },
      credentials: 'same-origin',
      body: '{}'
    });
  }, 4000);
  if (name && typeof firebase !== 'undefined' && firebase.database) {
    const key = typeof _fbKey === 'function' ? _fbKey(name) : name;
    await within(() => firebase.database().ref('leaderboard/' + key).remove(), 4000);
  }
  localStorage.removeItem('nlv6');
  localStorage.removeItem('nlv5');
  localStorage.removeItem('nlChallengePool');
  location.reload();
}

async function adminClearOrphanScores() {
  if (!NLSecurity.isAdmin() || typeof firebase === 'undefined' || !firebase.database) return;
  if (!window.confirm('Einträge ohne Konto aus der Bestenliste entfernen?')) return;
  const accounts = await accountNameSet();
  if (!accounts) {
    showToast('Die Konten konnten nicht gelesen werden.');
    return;
  }
  const board = await firebase.database().ref('leaderboard').once('value');
  const updates = {};
  board.forEach((child) => {
    const entry = child.val();
    if (!entry || !entry.name || !accounts.has(entry.name)) updates[child.key] = null;
  });
  const count = Object.keys(updates).length;
  if (!count) {
    showToast('Keine Einträge ohne Konto.');
    return;
  }
  await firebase.database().ref('leaderboard').update(updates);
  showToast(count + ' Einträge ohne Konto entfernt.');
}

/* 45. DISCLAIMER */

function showDisclaimerModal() {
  closeModal('settingsModal');
  openModal('disclaimerModal');
}

function closeDisclaimerBackToSettings() {
  closeModal('disclaimerModal');
  openModal('settingsModal');
}

/* 46. BACKUP */

function exportSave() {
  document.getElementById('exportCode').value = btoa(
    unescape(encodeURIComponent(persistableState()))
  );
  showToast('✅ Spielstand exportiert!');
}

function exportAndCopy() {
  const code = btoa(unescape(encodeURIComponent(persistableState())));
  document.getElementById('exportCode').value = code;
  navigator.clipboard
    .writeText(code)
    .then(() => showToast('✅ Exportiert & in Zwischenablage kopiert!'))
    .catch(() => showToast('✅ Exportiert! Bitte manuell kopieren.'));
}

function copyExport() {
  const v = document.getElementById('exportCode')?.value;
  if (!v) {
    exportSave();
    return;
  }
  navigator.clipboard
    .writeText(v)
    .then(() => showToast('📋 Kopiert!'))
    .catch(() => showToast('❌ Kopieren fehlgeschlagen.'));
}

function importSave() {
  const raw = (document.getElementById('importCode')?.value || '').trim();
  if (!raw) {
    showToast('⚠️ Bitte einen Backup-Code einfügen.');
    return;
  }
  try {
    const parsed = JSON.parse(decodeURIComponent(escape(atob(raw))));
    const check = NLSecurity.validateImport(parsed);
    if (!check.ok) {
      showToast('❌ ' + check.error);
      return;
    }
    const p = migrateStoredSecrets(parsed);
    if (!p.name) throw new Error('Kein Name');

    state = {
      name: p.name || '',
      xp: p.xp || 0,
      totalXP: p.totalXP || p.xp || 0,
      kohle: p.kohle || 0,
      usedCodes: p.usedCodes || [],
      unlockedBadges: p.unlockedBadges || [],
      prestige: p.prestige || 0,
      fontCombo: p.fontCombo || 1,
      theme: p.theme || 'dark',
      badgeSort: p.badgeSort || 'standard',
      profilePic: p.profilePic || null,
      dailyDone: p.dailyDone || {},
      weeklyDone: p.weeklyDone || {},
      streakCount: p.streakCount || 0,
      streakFactor: p.streakFactor || 0,
      streakMax: p.streakMax !== undefined ? p.streakMax : p.streakFactor || 0,
      streakFrozen: p.streakFrozen || false,
      streakTotalFreezes: p.streakTotalFreezes !== undefined ? p.streakTotalFreezes : 3,
      streakFreezesUsed: p.streakFreezesUsed || 0,
      activityPos: p.activityPos !== undefined ? p.activityPos : 20,
      activityLastProcessed: p.activityLastProcessed || null,
      activityConsecutive: p.activityConsecutive || 0,
      schoolDays: p.schoolDays || { 1: false, 2: false, 3: false, 4: false, 5: false },
      absences: p.absences || [],
      unlockedAchievements: p.unlockedAchievements || [],
      cookieClickCount: p.cookieClickCount || 0,
      hasRenamed: p.hasRenamed || false,
      hasFontChanged: p.hasFontChanged || false,
      adminCodeXP: 0,
      adminCodeKohle: 0,
      adminCodeBadges: [],
      _pendingChallenges: p._pendingChallenges || {},
      gender: p.gender || 'female',
      activeTitle: p.activeTitle || null,
      module: p.module || '',
      introCompleted: p.introCompleted !== undefined ? p.introCompleted : !!p.name,
      logbuch: p.logbuch || [],
      officeMapLastDate: p.officeMapLastDate || null,
      officeMapStreak: p.officeMapStreak || 0,
      officeMapStreakMax: p.officeMapStreakMax || 0,
      officeMapTotal: p.officeMapTotal || 0,
      modulDailyDone: p.modulDailyDone || {},
      modulWeeklyDone: p.modulWeeklyDone || {},
      modulDailyCount: p.modulDailyCount || 0,
      modulWeeklyCount: p.modulWeeklyCount || 0,
      totalOpenCount: (p.totalOpenCount || 0) + 1,
      totalClickCount: p.totalClickCount || 0,
      firstOpenTs: p.firstOpenTs || Date.now(),
      _rarityData: p._rarityData || {},
      cookieAchClicks: p.cookieAchClicks || 0,
      specialBadgeProgress: p.specialBadgeProgress || {},
      showcase: p.showcase || [],
      surveyDone: !!p.surveyDone,
      hasUsedVitrine: !!p.hasUsedVitrine,
      kioskUnlocked: !!p.kioskUnlocked,
      kioskUnlockNoted: !!p.kioskUnlockNoted,
      ownedCosmetics: Array.isArray(p.ownedCosmetics) ? p.ownedCosmetics : [],
      avatar: p.avatar || null,
      avatarCreated: !!p.avatarCreated,
      adminRevision: p.adminRevision || 0,
      avatarGender: p.avatarGender || '',
      challengeAssign: p.challengeAssign || null,
      lbConsent: !!p.lbConsent,
      lbOptOut: !!p.lbOptOut,
      lbToggles: p.lbToggles || 0,
      abzBoxSentDate: p.abzBoxSentDate || '',
      abzBoxClaimDate: p.abzBoxClaimDate || '',
      abzBoxClaimedCount: p.abzBoxClaimedCount || 0,
      totalKohleSpent: p.totalKohleSpent || 0
    };

    saveState();
    applyPrestigeTheme(state.prestige);
    applyFontCombo(state.fontCombo, false);
    applyTheme(state.theme);
    document.getElementById('onboarding')?.classList.add('hidden');
    document.getElementById('importCode').value = '';
    processHistory();
    render();
    syncChallengesFromSheets();
    showToast(`✅ Spielstand von „${state.name}" wiederhergestellt!`);
  } catch (e) {
    showToast('❌ Ungültiger Backup-Code.');
  }
}

/* 47. LOGO-KLICK (Easter Egg: Spürnase) */

function onCookieAchClick() {
  if (state.unlockedAchievements.some((u) => u.id === COOKIE_ACHIEVEMENT.id)) {
    return;
  }
  state.cookieAchClicks = (state.cookieAchClicks || 0) + 1;
  if (state.cookieAchClicks >= 10) {
    state.unlockedAchievements.push({ id: COOKIE_ACHIEVEMENT.id, ts: Date.now() });
    const gained = awardXp(COOKIE_ACHIEVEMENT.xp);
    addLogbuchEntry({
      type: 'achievement',
      icon: COOKIE_ACHIEVEMENT.emoji,
      typeLabel: 'Achievement',
      title: COOKIE_ACHIEVEMENT.name,
      reward: rewardLabel(gained.xp, gained.kohle),
      desc: COOKIE_ACHIEVEMENT.desc,
      ts: Date.now()
    });
    const gainedRanks = checkRankUp();
    saveState();
    render();
    scheduleModals(gainedRanks, [COOKIE_ACHIEVEMENT]);
  } else {
    saveState();
    renderAchievements();
  }
}
function onLogoClick() {
  state.cookieClickCount = (state.cookieClickCount || 0) + 1;
  state.totalClickCount = (state.totalClickCount || 0) + 1;

  const spurnase = EASTER_BADGES.find((b) => b.id === 'spurnase');
  const bereitsFreigeschaltet =
    spurnase && state.unlockedBadges.some((b) => b.name === spurnase.name);

  if (bereitsFreigeschaltet) {
    // Schon freigeschaltet: nur Konfetti, sonst nichts
    fireSmallConfetti();
  } else {
    // Erstmalig: Badge + XP + Popup
    _unlockEasterBadge('spurnase', null);
  }

  saveState();
}
