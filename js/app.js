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
const RANKS_DIVERS = RANKS_FEMALE.map((rank, index) => ({
  ...rank,
  name: ['Praktikum', 'Kompetenz-Talent', 'Dokumenten-Talent', 'Akten-Profi', 'Sachbearbeitungs-Profi',
    'Verwaltungsfachkraft', 'Stempel-Profi', 'Behörden-Profi', 'Verwaltungs-Ass', 'Rathauslegende'][index]
}));
function getCurrentRanksArr() {
  if (state.gender === 'male') return RANKS_MALE;
  return state.gender === 'divers' ? RANKS_DIVERS : RANKS_FEMALE;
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
    xp: 100,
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
  },
  {
    hash: '95c1d6fbb9bfa46f1577c4e9f8fe06792b9f5248db55ba6d8e37db8c763e6d89',
    xp: 100,
    kohle: 125,
    msg: '⛏️ Gronkh mag dich!',
    badge: {
      emoji: '⛏️',
      name: 'Gronkh mag dich',
      desc: 'Du weißt worauf es in Minecraft ankommt'
    },
    secret: true,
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
    title: { female: 'Geheimagentin', male: 'Geheimagent', divers: 'Geheimagent*in', position: 'prefix' },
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
    title: { female: 'Doppelagentin', male: 'Doppelagent', divers: 'Doppelagent*in', position: 'prefix' },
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
    title: { female: 'die Streak Meisterin', male: 'der Streak Meister', divers: 'Streak-Profi', position: 'suffix' },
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
    title: { female: 'die Hustlerin', male: 'der Hustler', divers: 'Hustler*in', position: 'suffix' },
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
    title: { female: 'die Daily Driverin', male: 'der Daily Driver', divers: 'Daily-Profi', position: 'suffix' },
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
    name: 'Gesicht zeigen',
    xp: 50,
    desc: 'Im Avatar-Shop ein kostenloses Basisteil geändert und deinen Avatar gespeichert.',
    bonus: null,
    title: null,
    check: (s) => s.x?.kioskStandardAvatarSaved === true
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
    title: { female: 'die Magnetmeisterin', male: 'der Magnetmeister', divers: 'Magnet-Profi', position: 'suffix' },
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
    check: (s) => (s.kioskPurchasedIds || []).length >= 1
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
    check: (s) => (s.kioskPurchasedIds || []).length >= 5
  },
  {
    id: 'buy_10',
    group: 'misc',
    emoji: '🛒',
    name: 'Kiosk-Stammkund*in',
    xp: 300,
    desc: 'Zehn Cosmetics im Kiosk gekauft.',
    bonus: null,
    title: { female: 'die Stammkundin', male: 'der Stammkunde', divers: 'Kiosk-Stammgast', position: 'suffix' },
    check: (s) => (s.kioskPurchasedIds || []).length >= 10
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
    check: (s) => (s.kioskPurchasedIds || []).length > 0 && (s.totalKohleSpent || 0) >= 100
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
    check: (s) => (s.kioskPurchasedIds || []).length > 0 && (s.totalKohleSpent || 0) >= 1000
  },
  {
    id: 'spend_10k',
    group: 'misc',
    emoji: '💎',
    name: 'Großzügig',
    xp: 500,
    desc: '2.500 Kohle im Kiosk ausgegeben.',
    bonus: null,
    title: { female: 'die Großzügige', male: 'der Großzügige', position: 'suffix' },
    check: (s) => (s.kioskPurchasedIds || []).length > 0 && (s.totalKohleSpent || 0) >= 2500
  },
  {
    id: 'kettenreaktion',
    group: 'misc',
    emoji: '🔗',
    name: 'Kettenreaktion',
    xp: 150,
    desc: 'Mindestens 100 Reaktionen auf Beiträge anderer Personen gegeben.',
    bonus: null,
    title: null,
    check: (s) => (s.x?.feedReactions || 0) >= 100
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
  if (typeof nlKioskTitle === 'function') {
    const bought = nlKioskTitle(id);
    if (bought) return bought;
  }
  return ACHIEVEMENTS.find((a) => a.id === id) ||
    [PAUSE_ACHIEVEMENT, SECRET_ACHIEVEMENT, COOKIE_ACHIEVEMENT].find((a) => a.id === id) || null;
}

/** Anzahl sichtbarer (nicht-geheimer) freigeschalteter Abzeichen */
function getVisibleBadgeCount() {
  const eb = new Set(EASTER_BADGES.map((b) => b.name));
  return state.unlockedBadges.filter((b) => !eb.has(b.name)).length;
}

function secretBadgeOwned(spec) {
  return (state.unlockedBadges || []).some((owned) => owned && (
    (spec.bid && owned.bid === spec.bid) ||
    owned.name === spec.name ||
    (spec.nameFemale && owned.name === spec.nameFemale)
  ));
}

/** Geheime Code-Abzeichen und Easter Eggs, wie in der geheimen Galerie. */
function getSecretBadgeCount() {
  const seen = new Set();
  let count = 0;
  const add = (key, spec) => {
    if (!key || seen.has(key) || !secretBadgeOwned(spec)) return;
    seen.add(key);
    count += 1;
  };
  for (const code of CODES) {
    if (!code.secret || code.adminOnly || !code.badge) continue;
    add(code.bid || code.badge.name, {
      bid: code.bid, name: code.badge.name, nameFemale: code.badge.nameFemale
    });
  }
  for (const badge of EASTER_BADGES) {
    if (badge.introOnly) continue;
    add('easter:' + badge.id, { name: badge.name });
  }
  return count;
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
  x: {},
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
  activityHistoryThrough: null,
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
  _rarityData: {}, // Stichproben mit bekannten Abzeichen- und Achievement-Listen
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
  for (const field of ['ownedCosmetics', 'kioskPurchasedIds']) {
    p[field] = Array.isArray(p[field])
      ? [...new Set(p[field].filter((id) => typeof id === 'string' && /^[a-z0-9-]{1,48}$/.test(id)))].slice(0, 512)
      : [];
  }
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

function saveState({ syncKiosk = true, syncLeaderboard = true } = {}) {
  if (_resetting) return;
  if (syncKiosk && typeof markKioskUnlock === 'function') markKioskUnlock();
  if (state.name) state._lastKnownName = state.name;
  localStorage.setItem('nlv6', persistableState());
  // Score live in Firebase aktualisieren
  if (typeof lbSyncBootcampAccess === 'function') lbSyncBootcampAccess();
  if (syncLeaderboard && !leaderboardLeavePending() && typeof window.firebaseUploadScore === 'function') {
    window.firebaseUploadScore(state).catch((e) => console.warn('Firebase Upload:', e));
  }
  if (state.name && typeof window.firebasePublishAwards === 'function') window.firebasePublishAwards(state);
}

function loadState(raw = localStorage.getItem('nlv6') || localStorage.getItem('nlv5'), { countOpen = true } = {}) {
  // _lastKnownName für Timeline-Fallback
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
      activityHistoryThrough: p.activityHistoryThrough || null,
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
      totalOpenCount: (p.totalOpenCount || 0) + (countOpen ? 1 : 0),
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
      kioskPurchasedIds: p.kioskPurchasedIds,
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
      totalKohleSpent: p.totalKohleSpent || 0,
      x: p.x && typeof p.x === 'object' && !Array.isArray(p.x) ? p.x : {}
    };
    return true;
  } catch (e) {
    console.warn('State-Ladefehler:', e);
  }
}

/* 9. INIT */

function init() {
  loadState();
  const clearedFalseSpend = reconcileUnspentKohleAchievements();
  applyFontCombo(state.fontCombo, false);
  applyTheme(state.theme);
  applyPrestigeTheme(state.prestige);

  if (!state.name) {
    // Neuer User → Onboarding zeigen
    document.getElementById('onboarding').classList.remove('hidden');
    document.getElementById('nameInput').focus();
  } else {
    document.getElementById('onboarding').classList.add('hidden');
    if (typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase() && signedOutAccount()?.name === state.name) {
      if (clearedFalseSpend) saveState();
      render();
      return;
    }
    // Offene Klick-Statistik aktualisieren
    state.totalOpenCount = state.totalOpenCount || 1;
    saveState();
    processHistory();
    render();
    syncChallengesFromSheets();
    setTimeout(initLiveLeaderboard, 800);
    if (typeof initSocial === 'function') initSocial();
    if (typeof initBadgeSettings === 'function') initBadgeSettings();
    // Adminmodus übersteht das Neuladen im selben Tab. Er endet erst über „Admin-Modus beenden“.
    if (NLSecurity.restoreAdmin()) openAdminPanel(true);
  }
}

async function showArchivedAccount(name) {
  if (typeof window.firebaseIsArchived !== 'function') return false;
  const archived = await window.firebaseIsArchived(name).catch(() => false);
  if (!archived || state.name !== name) return false;
  document.body.innerHTML = `<div class="archived-account"><h2>Deine Zeit im ABZ ist abgelaufen.</h2>
    <p>Wir hoffen, du hattest Spaß mit Next Level! Deine Leistungen bleiben im Archiv erhalten.</p>
    <button type="button" class="btn btn-ghost" onclick="switchLocalNickname()">Mit anderem Nickname anmelden</button></div>`;
  return true;
}

let _obName = '';
let _obClaim = null;
let _obDraft = null;

const OB_AVATAR_SHARED = [
  { slot: 'skinColor', label: 'Hautton', options: [['skin-natural-01', 'Hautton 01'], ['skin-natural-03', 'Hautton 03 (Standard)'], ['skin-natural-05', 'Hautton 05'], ['skin-natural-10', 'Hautton 10']] },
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
  const map = { welcome: 'obStepWelcome', claim: 'obStepClaim', pin: 'obStepPin', alt: 'obStepAlt', module: 'obStepModule', you: 'obStepYou', setpin: 'obStepSetPin', code: 'obStepCode' };
  document.querySelectorAll('.ob-step').forEach((el) => el.classList.toggle('active', el.id === map[step]));
  document.getElementById('onboarding')?.classList.toggle('ob-promise-active', step === 'code');
}

async function obDirectNameStatus(name) {
  if (await nlReadBrowserAccount(name) || await window.firebaseStaticPinAccountExists(name)) return 'pin';
  return (await window.firebaseStaticBoardProfile(name)).status;
}

function obShowBoardClaim(name) {
  _obPin = '';
  _obClaim = { board: true };
  document.getElementById('obClaimText').textContent =
    '„' + name + '“ steht schon in der Bestenliste, hat aber noch keinen PIN. Ist das dein Profil? Dann kannst du deinen PIN festlegen.';
  obShowStep('claim');
}

function obShowNameUnavailable(status) {
  const err = document.getElementById('nameErr');
  err.textContent = status === 'archived' ? 'Dieses Profil ist archiviert und kann hier nicht reaktiviert werden.'
    : 'Dieser Nickname ist schon vergeben. Bitte wähle einen anderen.';
  err.classList.add('visible');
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
  _obClaim = null;
  _obPin = '';
  if (typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase()) {
    try {
      const status = await obDirectNameStatus(name);
      if (_obName !== name) return;
      if (status === 'pin') {
        _obClaim = { pinSet: true };
        obClaimYes();
        return;
      }
      if (status === 'archived' || status === 'taken') {
        obShowNameUnavailable(status);
        return;
      }
      if (localStorage.getItem(accountSaveKey(name))) {
        _obClaim = { pinSet: false };
        obClaimYes();
        return;
      }
      if (status === 'board') {
        obShowBoardClaim(name);
        return;
      }
    } catch {
      if (_obName === name) {
        nameErr.textContent = 'Der Nickname kann gerade nicht geprüft werden.';
        nameErr.classList.add('visible');
      }
      return;
    }
    if (_obName === name) obShowStep('module');
    return;
  }
  let found;
  try {
    found = await lookupAccountName(name);
    if (typeof found?.exists !== 'boolean') throw new Error('ACCOUNT_LOOKUP');
  } catch {
    if (_obName !== name) return;
    nameErr.textContent = '⚠️ Der Name kann gerade nicht geprüft werden.';
    nameErr.classList.add('visible');
    return;
  }
  if (_obName !== name) return;
  if (!found.exists) {
    obShowStep('module');
    return;
  }
  _obClaim = found;
  if (found.pinSet) {
    obClaimYes();
    return;
  }
  document.getElementById('obClaimText').textContent = name + ' gibt es schon. Bist du das?';
  obShowStep('claim');
}

async function obClaimYes() {
  if (_obClaim && _obClaim.pinSet) {
    const lead = document.getElementById('obPinLead');
    if (lead) lead.textContent = 'Für „' + _obName + '“ ist ein PIN hinterlegt.';
    const input = document.getElementById('obPinInput');
    if (input) input.value = '';
    document.getElementById('obPinErr')?.classList.remove('visible');
    obShowStep('pin');
    document.getElementById('obPinInput')?.focus();
    return;
  }
  _obPinPurpose = _obClaim?.board ? 'board' : 'claim';
  obShowStep('setpin');
  document.getElementById('obNewPin')?.focus();
}

async function obSubmitPin() {
  const pin = (document.getElementById('obPinInput')?.value || '').trim();
  const err = document.getElementById('obPinErr');
  if (!/^\d{4,8}$/.test(pin)) {
    err.textContent = 'Der PIN besteht aus 4 bis 8 Ziffern.';
    err.classList.add('visible');
    return;
  }
  const name = _obName;
  const result = await openAccountSession(pin, name);
  if (_obName !== name) return;
  if (result === 'no-pin') {
    _obClaim = { pinSet: false };
    document.getElementById('obClaimText').textContent = 'Für „' + name + '“ gibt es noch keinen PIN. Ist das dein Konto?';
    obShowStep('claim');
    return;
  }
  if (result === 'pin') {
    if (err) {
      err.textContent = 'Der PIN stimmt nicht.';
      err.classList.add('visible');
    }
    return;
  }
  if (result === 'ok') obEnterApp(false);
  else showToast('Dein Konto ist gerade nicht erreichbar. Bitte versuch es erneut.');
}

async function obClaimNo() {
  if (typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase()) {
    obShowStep('welcome');
    document.getElementById('nameInput')?.focus();
    return;
  }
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
  if (_obSelectedGender === 'male') return OB_AVATAR_MALE;
  if (_obSelectedGender === 'female') return OB_AVATAR_FEMALE;
  return OB_AVATAR_MALE.map((group) => group.slot === 'hairStyle'
    ? { ...group, options: [...group.options, ...OB_AVATAR_FEMALE[1].options] } : group);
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
let _obDirectPinSaving = false;

function obGoToPin() {
  const genderErr = document.getElementById('genderErr');
  if (!['male', 'female', 'divers'].includes(_obSelectedGender)) {
    genderErr?.classList.add('visible');
    return;
  }
  genderErr?.classList.remove('visible');
  _obPinPurpose = 'new';
  obShowStep('setpin');
  document.getElementById('obNewPin')?.focus();
}

function obBackFromSetPin() {
  if (_obDirectPinSaving) return;
  _obPin = '';
  for (const id of ['obNewPin', 'obNewPinAgain']) {
    const input = document.getElementById(id);
    if (input) input.value = '';
  }
  document.getElementById('obNewPinErr')?.classList.remove('visible');
  if (_obPinPurpose === 'new') obShowStep('you');
  else {
    _obClaim = null;
    _obName = '';
    obShowStep('welcome');
    document.getElementById('nameInput')?.focus();
  }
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
  if (_obPinPurpose === 'claim' || _obPinPurpose === 'board') {
    if (typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase()) {
      if (_obDirectPinSaving) return;
      const name = _obName;
      _obDirectPinSaving = true;
      try {
        if (_obPinPurpose === 'board') {
          await nlClaimBoardProfile(name, pin);
        } else {
          const saved = localStorage.getItem(accountSaveKey(name));
          const details = saved ? JSON.parse(saved) : {};
          await nlSetDirectAccountPin(name, pin, '', details);
        }
        if (_obName !== name) return;
        if (await openAccountSession(pin, name) !== 'ok') throw new Error('ACCOUNT');
        if (_obName === name) obEnterApp(false);
      } catch (error) {
        if (_obName !== name) return;
        if (error.code === 'PIN_REQUIRED' || error.code === 'NAME_TAKEN') {
          _obClaim = { pinSet: true };
          obClaimYes();
          return;
        }
        if (error.code === 'BOARD_NOT_ACTIVE') {
          err.textContent = 'Der Bestenlisteneintrag ist nicht mehr aktiv. Bitte prüfe den Nickname erneut.';
          err.classList.add('visible');
          return;
        }
        err.textContent = 'Der PIN konnte nicht gespeichert werden. Bitte prüfe den Nickname erneut.';
        err.classList.add('visible');
      } finally {
        _obDirectPinSaving = false;
      }
      return;
    }
    const opened = await openAccountSession('', _obName);
    if (opened === 'pin') return;
    if (opened !== 'ok') {
      showToast('Dein Konto ist gerade nicht erreichbar. Bitte versuch es erneut.');
      return;
    }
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
    _obPin = '';
    obEnterApp(false);
    return;
  }
  _obPin = pin;
  obShowStep('code');
  document.getElementById('obCodeInput')?.focus();
}

let obPromiseCopyStage = 'locked';
let obPromiseCopyTimer;
let obCompletingPromise = false;

function obPromiseStatus(message, kind = '') {
  const status = document.getElementById('obPromiseStatus');
  if (!status) return;
  status.dataset.kind = kind;
  status.textContent = message;
}

function obAllowPromiseCopy() {
  if (obPromiseCopyStage !== 'waiting') return;
  clearTimeout(obPromiseCopyTimer);
  obPromiseCopyStage = 'ready';
  document.getElementById('obPromiseCopyBtn').disabled = false;
  obPromiseStatus('War nur Spaß. Kopier ihn dir ruhig raus 😄', 'ready');
}

function obDelayPromiseCopy() {
  if (obPromiseCopyStage === 'ready') return false;
  if (obPromiseCopyStage === 'locked') {
    obPromiseCopyStage = 'waiting';
    obPromiseStatus('Na, na, na … das Versprechen nicht einfach abschreiben! 👀', 'tease');
    obPromiseCopyTimer = setTimeout(obAllowPromiseCopy, 2400);
  }
  return true;
}

async function obCopyPromise() {
  if (obDelayPromiseCopy()) return;
  try {
    await navigator.clipboard.writeText(INTRO_CODE);
    obPromiseStatus('Code kopiert. Jetzt kannst du ihn einfügen. ✓', 'ready');
  } catch {
    const token = document.getElementById('obPromiseToken');
    const range = document.createRange();
    range.selectNodeContents(token);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    obPromiseStatus('Code markiert. Du kannst ihn jetzt über das Browser-Menü oder mit Strg+C kopieren.', 'ready');
  }
}

function obRevealPromiseCopy() {
  const button = document.getElementById('obPromiseCopyBtn');
  const waiting = obDelayPromiseCopy();
  button.hidden = false;
  button.disabled = waiting;
  return waiting;
}

function obCopyPromiseSelection(event) {
  if (!document.querySelector('#onboarding:not(.hidden) #obStepCode.active') ||
      event.target?.closest?.('input, textarea, [contenteditable]')) return;
  const selection = window.getSelection();
  const token = document.getElementById('obPromiseToken');
  if (!selection || selection.isCollapsed || !selection.containsNode(token, true)) return;
  if (obRevealPromiseCopy()) event.preventDefault();
}

document.addEventListener('copy', obCopyPromiseSelection);

function obPastePromise(event) {
  if (event.clipboardData?.getData('text/plain').trim() === INTRO_CODE && obDelayPromiseCopy()) event.preventDefault();
}

function obPromiseTyped() {
  obAllowPromiseCopy();
  document.getElementById('obCodeErr')?.classList.remove('visible');
}

function obStartPromiseCountdown() {
  const seconds = document.getElementById('obPromiseSeconds');
  const unit = document.getElementById('obPromiseSecondsLabel');
  const result = document.getElementById('obPromiseResult');
  const deadline = performance.now() + 5000;
  document.getElementById('obPromiseSuccess').textContent =
    'Versprechen besiegelt! „Ehrensache!“ freigeschaltet. In fünf Sekunden geht es los.';
  function tick() {
    const remaining = Math.max(0, deadline - performance.now());
    const count = Math.ceil(remaining / 1000);
    seconds.textContent = String(count);
    unit.textContent = count === 1 ? 'Sekunde' : 'Sekunden';
    if (count > 0) {
      setTimeout(tick, Math.ceil(remaining - (count - 1) * 1000));
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      result.closest('.onboard-card')?.classList.add('ob-promise-launch');
      try { navigator.vibrate?.(85); } catch { /* Nicht auf jedem Gerät verfügbar. */ }
    }
    setTimeout(() => {
      obEnterApp(false);
      if (!reduced) fireBigConfetti();
    }, reduced ? 180 : 340);
  }
  tick();
}

async function obRedeemStarter() {
  if (obCompletingPromise) return;
  const input = document.getElementById('obCodeInput');
  const err = document.getElementById('obCodeErr');
  const val = (input?.value || '').trim();
  if (val !== INTRO_CODE) {
    err.textContent = 'Der Code stimmt noch nicht. Achte auf Groß- und Kleinschreibung.';
    err.classList.add('visible');
    input.focus();
    return;
  }
  err.classList.remove('visible');
  const button = document.getElementById('obPromiseSubmit');
  obCompletingPromise = true;
  button.disabled = true;
  let completed = false;
  try {
    if (!await obFinishNew()) return;
    clearTimeout(obPromiseCopyTimer);
    document.getElementById('obPromiseEntry').hidden = true;
    document.getElementById('obPromiseResult').hidden = false;
    document.getElementById('obStepCode').classList.add('is-complete');
    completed = true;
    obStartPromiseCountdown();
  } catch {
    err.textContent = 'Dein Konto konnte gerade nicht gespeichert werden. Bitte versuch es erneut.';
    err.classList.add('visible');
  } finally {
    if (!completed) {
      button.disabled = false;
      obCompletingPromise = false;
    }
  }
}

async function obFinishNew() {
  const genderErr = document.getElementById('genderErr');
  if (!['male', 'female', 'divers'].includes(_obSelectedGender)) {
    genderErr?.classList.add('visible');
    return;
  }
  genderErr?.classList.remove('visible');
  const direct = typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase();
  if (!_obPin) {
    _obPinPurpose = 'new';
    obShowStep('setpin');
    return;
  }
  if (direct) {
    const name = _obName;
    const status = await obDirectNameStatus(name);
    if (_obName !== name) return;
    if (status === 'pin') {
      _obClaim = { pinSet: true };
      _obPin = '';
      obClaimYes();
      return;
    }
    if (status === 'board') {
      obShowBoardClaim(name);
      return;
    }
    if (status === 'taken' || status === 'archived') {
      obShowNameUnavailable(status);
      obShowStep('welcome');
      return;
    }
    const profile = { ...nlDirectPinProfile(name, { module: _obSelectedModule, gender: _obSelectedGender, avatar: _obDraft }),
      createdAt: Date.now() };
    await nlWriteBrowserAccount(profile, _obPin);
    if (_obName !== name) return;
    state.name = name;
    state.avatar = profile.avatar;
    (state.x ||= {}).browserPinAccount = true;
    state.x.browserRegistrationAt = profile.createdAt;
    window._kioskPinSet = true;
    kioskNeedsPin = false;
  }
  const result = direct ? 'ok' : await openAccountSession(_obPin, _obName, false, _obDraft, _obSelectedGender);
  if (result === 'pin') {
    obShowStep('pin');
    document.getElementById('obPinInput')?.focus();
    return;
  }
  if (result !== 'ok') throw new Error('ACCOUNT');
  state.gender = _obSelectedGender;
  state.module = _obSelectedModule;
  state.avatarGender = _obSelectedGender;
  state.introCompleted = true;
  _obPin = '';
  grantStarterRewards();
  return true;
}

function obEnterApp(offerPin) {
  state.name = _obName || state.name;
  state._lastKnownName = state.name;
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

async function openHeaderPin(auto) {
  if (!state.name) {
    showToast('Lege zuerst deinen Nickname an.');
    return;
  }
  const name = state.name;
  let changing = !!window._kioskPinSet;
  if (typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase() && !changing) {
    try { changing = !!await nlReadBrowserAccount(name) || await window.firebaseStaticPinAccountExists(name); }
    catch { return showToast('Das Konto ist gerade nicht erreichbar.'); }
    if (state.name !== name) return;
  }
  _pinOfferAuto = !!auto;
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
    if (typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase()) {
      (state.x ||= {}).browserPinAccount = true;
      saveState();
    }
  } catch (error) {
    if (err) {
      err.textContent = ['PIN_WRONG', 'PIN_REQUIRED', 'PIN_FORMAT'].includes(error.code)
        ? 'Bitte gib den richtigen bisherigen PIN ein.' : 'Der PIN konnte nicht gespeichert werden.';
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
  if (!['male', 'female', 'divers'].includes(val)) return;
  _obSelectedGender = val;
  const id = val === 'female' ? 'obGenderF' : val === 'divers' ? 'obGenderD' : 'obGenderM';
  document.querySelectorAll('.onboard-gender-btn').forEach((button) => {
    const active = button.id === id;
    button.classList.toggle('selected', active);
    button.setAttribute('aria-pressed', String(active));
  });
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
    const gained = awardXp(starterAch.xp, { kind: 'achievement', grantId: 'ach-starter' });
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
  if (document.querySelector('dialog[open]')) return; // Native Dialog-Tastatursteuerung.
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

  // Info-Modal (Auge-Popup), liegt über den übrigen Fenstern
  const infoOv = document.getElementById('infoModalOverlay');
  if (infoOv && infoOv.style.display !== 'none') {
    if (key === 'Escape' || key === ' ' || key === 'Enter') {
      e.preventDefault();
      infoOv.remove();
      return;
    }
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

  // Sonstige Modals: Leertaste & Enter & Escape
  const top = getTopModal();
  if (!top) return;
  const id = top.id;

  const focused = document.activeElement;
  if (['Enter', ' ', 'Spacebar'].includes(key) && focused?.tagName === 'BUTTON' && top.contains(focused)) return;

  // Kauf im Kiosk: Enter und Leertaste gehören dem Knopf, der den Fokus hat. Sonst schließt das Fenster ohne Kauf.
  if (id === 'kioskBuyModal' && (key === 'Enter' || key === ' ' || key === 'Spacebar')) {
    e.preventDefault();
    if (key === 'Enter' && typeof confirmKioskBuy === 'function') confirmKioskBuy();
    return;
  }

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
    else if (id === 'pinGate') {
      // Enter meldet an, schließt die PIN-Abfrage aber nicht einfach weg.
      if (typeof submitAccountPin === 'function') submitAccountPin();
    } else _handleEscForModal(id);
  }
}

/** Schließt ein Fenster so, wie es sein eigener Schließen-Knopf täte. Für Escape und den Klick daneben. */
function _handleEscForModal(id) {
  if (!id) return;
  // Die PIN-Abfrage ist kein Hinweis, sondern die Anmeldung. Wegklicken ließe das Konto halb offen stehen.
  if (id === 'pinGate') return;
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
  else if (id === 'challengeConfirmModal') closeChallengeConfirm();
  else if (id === 'pinOffer') obSkipPin();
  else if (id === 'kioskBuyModal' && typeof closeKioskBuy === 'function') closeKioskBuy();
  else if (id === 'kioskUnlockModal' && typeof closeKioskUnlock === 'function') closeKioskUnlock();
  else if (id === 'kioskAdminModal' && typeof closeKioskAdmin === 'function') closeKioskAdmin();
  else if (id === 'adminCustomRewardModal' && typeof closeCustomRewardCode === 'function') closeCustomRewardCode();
  else if (id === 'adminUserEditorModal') clearAdminUserEditor();
  else closeModal(id);
}

/**
 * Klick neben ein Fenster schließt es. Der Klick muss auch daneben begonnen haben:
 * Wer im Fenster Text markiert und die Maus außerhalb loslässt, verliert so nichts.
 */
let _modalPressTarget = null;
function handleModalPress(e) {
  _modalPressTarget = e.target;
}
function handleModalBackdropClick(e) {
  const overlay = e.target;
  const pressed = _modalPressTarget;
  _modalPressTarget = null;
  if (!overlay || !overlay.classList || !overlay.classList.contains('modal-overlay')) return;
  if (overlay.classList.contains('hidden') || !overlay.id) return;
  // Die Profil-Popups entfernen sich selbst.
  if (overlay.id === 'infoModalOverlay') return;
  if (pressed && pressed !== overlay) return;
  // Klick auf die Bildlaufleiste des abgedunkelten Bereichs zählt nicht.
  if (e.clientX >= overlay.clientWidth || e.clientY >= overlay.clientHeight) return;
  _handleEscForModal(overlay.id);
}

/* 13. MODAL-QUEUE Level-Up erscheint ZUERST, Achievements danach */

let _modalQueue = [],
  _modalBusy = false,
  _pendingPrestigeSurvey = false;

function openModal(id) {
  document.getElementById(id)?.classList.remove('hidden');
}
function closeModal(id) {
  document.getElementById(id)?.classList.add('hidden');
}

function getTopModal() {
  // Oben liegt das Fenster mit der höchsten Ebene, bei Gleichstand das spätere im Dokument.
  let top = null;
  let topLevel = -Infinity;
  document.querySelectorAll('.modal-overlay:not(.hidden)').forEach((overlay) => {
    const level = parseInt(getComputedStyle(overlay).zIndex, 10) || 0;
    if (level >= topLevel) {
      top = overlay;
      topLevel = level;
    }
  });
  return top;
}

function processModalQueue() {
  if (_modalQueue.length === 0) {
    _modalBusy = false;
    if (_pendingPrestigeSurvey) {
      _pendingPrestigeSurvey = false;
      checkSurveyTrigger();
    }
    return;
  }
  _modalBusy = true;
  const next = _modalQueue.shift();
  if (next.type === 'levelup') _showLevelUpModalNow(next.ranks);
  else if (next.type === 'prestige') showPrestigeCelebration(next.level);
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
    ? `${gainedRanks.length} Ränge aufgestiegen!`
    : 'Rang aufgestiegen!';
  _setEl('levelupMedal', gainedRanks.at(-1)?.icon || '🏆');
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
  if (typeof resetProgressShare === 'function') resetProgressShare('achievementShareBtn');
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
    const rewardText = String(entry.reward || '');
    const xpMatch = rewardText.match(/(\d[\d.]*)\s*XP/i);
    const kohleMatch = rewardText.match(/(\d[\d.]*)\s*Kohle/i);
    const rewardNumber = (match) => match ? parseInt(match[1].replace(/\./g, ''), 10) : undefined;
    const xpNum = NLSecurity.num(entry.xp, 0, 1000000, rewardNumber(xpMatch) || 0);
    const kohleNum = Number.isFinite(entry.kohle) ? NLSecurity.num(entry.kohle, 0, 1000000, 0) : rewardNumber(kohleMatch);
    const tlEntry = {
      name: tlName,
      xp: xpNum,
      title: entry.title || '',
      label: entry.typeLabel || '',
      type: entry.type || 'misc',
      ...(kohleNum == null ? {} : { kohle: kohleNum })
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
  el.textContent = `(${count}/${total})`;
}

/** Setzt den textContent eines Elements sicher */
function _setEl(id, val, isHTML = false) {
  const el = document.getElementById(id);
  if (!el) return;
  if (isHTML) el.innerHTML = val;
  else el.textContent = val;
}

/** Aktueller Datumsstring YYYY-MM-DD */
const gameCalendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' });
function getTodayStr(now = new Date()) {
  return gameCalendar.format(now);
}

/** Aktueller ISO-Wochenschlüssel YYYY-Www */
function getWeekKey(now = new Date()) {
  const d = new Date(getTodayStr(now) + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const y = d.getUTCFullYear();
  const w = Math.ceil(((d - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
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
  if (typeof confetti !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  confetti({ particleCount: 70, spread: 105, startVelocity: 34, ticks: 110, origin: { y: 0.59 }, zIndex: 510, disableForReducedMotion: true,
    colors: ['#c9a84c', '#f5d485', '#ffffff', '#9cb7d9'] });
}

/** Das eine Symbol für Kohle. Überall, wo Kohle ein Symbol trägt, steht dieses Bild und kein Emoji. */
const KOHLE_ICON = '<img class="kohle-icon" src="assets/icons/cole_icon-128.png" alt="" aria-hidden="true" />';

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
  const base = NLSecurity.num(xp, 0, 5000000, 0);
  const baseCoal =
    opts.kohle === undefined ? kohleFromXp(base) : NLSecurity.num(opts.kohle, 0, 5000000, 0);
  if (base <= 0 && baseCoal <= 0) return { xp: 0, kohle: 0 };
  // Boost: XP und Kohle haben je einen eigenen Faktor. Bonus-Codes zahlen genau den Nennwert.
  const boost =
    !opts.noBoost && typeof nlBoost === 'function' ? nlBoost() : { xp: 1, kohle: 1 };
  const gain = base > 0 ? Math.max(1, Math.round(base * boost.xp)) : 0;
  const coal = Math.round(baseCoal * boost.kohle);
  if (typeof nlTrackGain === 'function') nlTrackGain(gain, coal);
  state.xp = Math.min(5000000, (state.xp || 0) + gain);
  state.totalXP = Math.min(5000000, (state.totalXP || 0) + gain);
  state.kohle = Math.min(5000000, (state.kohle || 0) + coal);
  if (typeof renderRankProgress === 'function') renderRankProgress();
  if (typeof window.kioskNoteKohle === 'function' && (gain > 0 || coal > 0)) {
    window.kioskNoteKohle({
      kind: opts.kind || 'play',
      id: opts.grantId || 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      badgeId: opts.badgeId,
      xp: opts.badgeId ? base : Math.min(500, base),
      rollback: -coal
    });
  }
  if (opts.float !== false) spawnXPFloat(gain, coal);
  return { xp: gain, kohle: coal };
}

function revokeXp(xp, kohle) {
  const loss = NLSecurity.num(xp, 0, 5000000, 0);
  const coal = kohle === undefined ? kohleFromXp(loss) : NLSecurity.num(kohle, 0, 5000000, 0);
  state.xp = Math.max(0, (state.xp || 0) - loss);
  state.totalXP = Math.max(0, (state.totalXP || 0) - loss);
  state.kohle = Math.max(0, (state.kohle || 0) - coal);
  if (typeof window.kioskNoteKohle === 'function' && loss > 0) {
    window.kioskNoteKohle({
      kind: 'revoke',
      id: 'rv' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      xp: Math.min(500, loss),
      kohle: coal,
      rollback: coal
    });
  }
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

function getTitleText(title, gender = state.gender) {
  if (!title) return '';
  if (gender === 'divers') return title.divers || (title.male || '').replace(/^der /, '');
  return (gender === 'male' ? title.male : title.female) || '';
}

function getActiveTitleText() {
  return state.activeTitle ? getTitleText(getAchById(state.activeTitle)?.title) : '';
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
  document.addEventListener('visibilitychange', refreshDailyHistory);
  window.addEventListener('pageshow', refreshDailyHistory);
  setInterval(refreshDailyHistory, 60_000); // Check the date even in a tab left open overnight.
  // Klick neben ein Fenster schließt es
  document.addEventListener('mousedown', handleModalPress, true);
  document.addEventListener('click', handleModalBackdropClick);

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
  _setEl('prestigeMenuText', `Level ${state.prestige} – ${pc.name}`);
  _setEl('moduleMenuText', state.module || 'Kein Modul ausgewählt');
  const mlb = document.getElementById('moduleBadge');
  if (mlb) {
    const abbr =
      typeof getModuleAbbr === 'function' ? getModuleAbbr(state.module) : state.module || '–';
    mlb.textContent = abbr && abbr !== state.module ? abbr : state.module ? abbr : '–';
    mlb.setAttribute('data-tip', state.module || 'Kein Modul ausgewählt');
  }

  const picCircle = document.getElementById('profilePicCircle');
  if (picCircle) {
    if (typeof renderAvatar === 'function') {
      renderAvatar(picCircle, typeof normalizeSavedKioskAvatar === 'function' ? normalizeSavedKioskAvatar(state.avatar) : state.avatar);
    }
    else NLSecurity.fillPic(picCircle, state.profilePic);
  }
  if (typeof updateKioskTabLabel === 'function') updateKioskTabLabel();

  renderRankProgress(rank, nextRank);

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
  if (document.getElementById('tab-achievements')?.classList.contains('active')) updateTitleSelector();
  applyPrestigeTheme(state.prestige);
  if (typeof nlRenderExtras === 'function') nlRenderExtras();
}

function renderRankProgress(rank = getCurrentRank(), nextRank = getNextRank()) {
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
    const hint = document.getElementById('xpNext');
    if (hint) hint.innerHTML = `Noch <strong>${remain} XP</strong> bis ${nextRank.icon} ${nextRank.name}`;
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
  const pos = Math.max(0, Math.min(40, state.activityPos ?? 20));
  const pct = (pos / 40) * 100;
  const bar = document.getElementById('activityBar');
  const pointer = document.getElementById('actPointer');
  if (bar) {
    bar.style.setProperty('--act', pct + '%');
    bar.classList.toggle('is-cold', pos < 16);
    bar.classList.toggle('is-hot', pos > 24);
    bar.setAttribute('aria-valuenow', String(pos));
    bar.setAttribute('aria-valuetext', pos < 16 ? 'Eher Cold' : pos > 24 ? 'Eher Hot' : 'Mitte');
  }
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

function processHistory({ today = getTodayStr(), persist = true, initializeRank = true } = {}) {
  const visit = state.x?.streakLastVisit;
  const snapshot = {
    streakFactor: state.streakFactor,
    streakMax: state.streakMax,
    streakFrozen: state.streakFrozen,
    streakFreezesUsed: state.streakFreezesUsed,
    streakCount: state.streakCount,
    activityPos: state.activityPos,
    activityConsecutive: state.activityConsecutive,
    activityHistoryThrough: state.activityHistoryThrough,
    activityLastProcessed: state.activityLastProcessed
  };
  try {
    return applyDailyHistory({ today, persist, initializeRank });
  } catch (error) {
    Object.assign(state, snapshot);
    if (state.x) {
      if (visit) state.x.streakLastVisit = visit;
      else delete state.x.streakLastVisit;
    }
    console.warn('Streak, Freeze und Aktivitätsleiste bleiben unverändert.', error);
    return false;
  }
}

function applyDailyHistory({ today = getTodayStr(), persist = true, initializeRank = true } = {}) {
  if (initializeRank) _lastRank = getCurrentRank();
  const end = Date.parse(today + 'T00:00:00Z');
  const through = new Date(end - 86_400_000).toISOString().slice(0, 10);
  const previousVisit = state.x?.streakLastVisit || '';
  const seenToday = state.name && previousVisit < today &&
    (typeof document === 'undefined' || document.visibilityState !== 'hidden');
  if (seenToday) (state.x ||= {}).streakLastVisit = today;

  const todayDone = !!state.dailyDone?.[today];
  if (state.activityHistoryThrough >= through) {
    const thawed = todayDone && state.streakFrozen;
    if (thawed) state.streakFrozen = false;
    if (persist && (seenToday || thawed)) saveState();
    return !!(seenToday || thawed);
  }

  // The legacy cursor included the last visit day. Its counters may already reflect that day.
  const last = Date.parse((state.activityHistoryThrough || state.activityLastProcessed || '') + 'T00:00:00Z');
  const firstUnchecked = Number.isFinite(last) ? last + 86_400_000 : end;
  const firstDay = new Date(firstUnchecked).toISOString().slice(0, 10);
  let pendingDone = Object.keys(state.dailyDone || {}).filter(
    (ds) => ds >= firstDay && ds <= today && state.dailyDone[ds]
  ).length;
  let rebuildStreak = false;
  for (const d = new Date(firstUnchecked); d < end; d.setUTCDate(d.getUTCDate() + 1)) {
    const ds = d.toISOString().slice(0, 10);
    if (state.dailyDone?.[ds]) {
      pendingDone--;
      state.streakFrozen = false;
      if (rebuildStreak) state.streakFactor++;
      continue; // Completion already awarded the activity bonus and cumulative count.
    }

    const dow = d.getUTCDay();
    if (dow === 0 || dow === 6) continue;

    if (isSchoolOrAbsenceDay(ds)) {
      state.activityPos = Math.max(0, (state.activityPos ?? 20) - 1);
      continue;
    }

    if (state.challengeAssign?.dailyStamp === ds && state.challengeAssign.dailyId === '') continue;
    const visited = ds === previousVisit || ds === state.challengeAssign?.day || ds === state.officeMapLastDate;
    // Recorded completions after this day cannot start a streak retroactively.
    const activeStreak = (state.streakFactor || 0) - (rebuildStreak ? 0 : pendingDone);
    if (!visited && activeStreak > 0) {
      const used = state.streakFreezesUsed || 0;
      if (used < (state.streakTotalFreezes ?? 3)) {
        state.streakFreezesUsed = used + 1;
        state.streakFrozen = true;
      } else {
        state.streakFactor = 0;
        state.streakFrozen = false;
        rebuildStreak = true;
      }
    }
    state.activityConsecutive = 0;
    state.activityPos = Math.max(0, (state.activityPos ?? 20) - 2);
  }

  if (todayDone) {
    state.streakFrozen = false;
    if (rebuildStreak) state.streakFactor++;
  }
  state.activityHistoryThrough = through;
  if (persist) saveState();
  return true;
}

function refreshDailyHistory() {
  if (!state.name || document.visibilityState === 'hidden' ||
    (typeof signedOutAccount === 'function' && signedOutAccount()?.name === state.name)) return;
  if (!processHistory({ initializeRank: false })) return;
  renderStreak();
  updateActivityBar();
  if (document.getElementById('tab-challenges')?.classList.contains('active')) renderChallenges();
}

function recordPersonalDailyDone(today) {
  if (state.dailyDone[today]) return false;
  processHistory({ today, persist: false, initializeRank: false });
  state.dailyDone[today] = true;
  state.streakCount = (state.streakCount || 0) + 1;
  state.streakFactor = (state.streakFactor || 0) + 1;
  state.streakMax = Math.max(state.streakMax || 0, state.streakFactor);
  state.streakFrozen = false;
  state.activityConsecutive = (state.activityConsecutive || 0) + 1;
  state.activityPos = Math.min(40, (state.activityPos ?? 20) + (state.activityConsecutive >= 3 ? 2 : 1));
  return true;
}

/* 30. ACHIEVEMENTS PRÜFEN */

function reconcileUnspentKohleAchievements() {
  if (!Array.isArray(state.kioskPurchasedIds) || state.kioskPurchasedIds.length) return false;
  let changed = false;
  if (state.totalKohleSpent) {
    state.totalKohleSpent = 0;
    changed = true;
  }
  if (!Array.isArray(state.unlockedAchievements)) return changed;
  const spendIds = new Set(['spend_100', 'spend_1k', 'spend_10k']);
  const kept = state.unlockedAchievements.filter((entry) => !spendIds.has(entry?.id));
  if (kept.length === state.unlockedAchievements.length) return changed;
  if (spendIds.has(state.activeTitle)) state.activeTitle = null;
  state.unlockedAchievements = kept;
  return true;
}

function checkAchievements({ ids } = {}) {
  reconcileUnspentKohleAchievements();
  const newAchs = [];

  ACHIEVEMENTS.forEach((ach) => {
    if (ids && !ids.includes(ach.id)) return;
    if (ach.id === 'eigenlob') return;
    if (state.unlockedAchievements.some((u) => u.id === ach.id)) return;
    if (!ach.check || !ach.check(state)) return;

    const ts = Date.now();
    state.unlockedAchievements.push({ id: ach.id, ts });

    let rewardText = ach.bonus || 'Freigeschaltet';
    if (ach.xp > 0) {
      const gained = awardXp(ach.xp, { float: false, kind: 'achievement', grantId: 'ach-' + ach.id });
      rewardText = rewardLabel(gained.xp, gained.kohle);
      if (typeof nlNoteReward === 'function') nlNoteReward('achievement', ach.id, ach.xp, kohleFromXp(ach.xp));
    }
    if (ach.bonus?.includes('Streak Freeze')) {
      state.streakTotalFreezes = (state.streakTotalFreezes || 3) + 1;
    }
    if (ach.bonus?.includes('Activity')) {
      state.activityPos = Math.min(40, (state.activityPos ?? 20) + 5);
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
  if ((!ids || ids.includes(SECRET_ACHIEVEMENT.id)) && Object.values(state.schoolDays).every(Boolean)) {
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

function updateCodeCapsWarning(event) {
  const warn = document.getElementById('codeCapsWarn');
  if (!warn) return;
  const on = !!event?.getModifierState?.('CapsLock');
  warn.hidden = !on;
}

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

  const adminUnlock = NLSecurity.tryAdminCode(raw);
  if (adminUnlock) {
    openAdminPanel();
    if (input) input.value = '';
    return;
  }

  // Der Prestige-Dialog blockiert Fortschrittscodes, aber nicht die Admin-Anmeldung.
  if (state.xp >= MAX_XP && state.prestige < PRESTIGE_CONFIG.length - 1 && !adminOk) {
    openModal('prestigePendingModal');
    return;
  }

  // Endspurt, Bonus-Codes und Einmalcodes der Abzeichen
  if (typeof nlRedeemHook === 'function' && nlRedeemHook(raw, upper, fb, input)) return;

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

  // Statische CODES
  const hash = inputHash;
  const found = CODES.find((c) => c.hash === hash && (!c.adminOnly || adminOk));

  if (!found) {
    if (typeof tryCustomRewardCode === 'function' && tryCustomRewardCode(raw, fb, input)) return;
    _showCodeFeedback(fb, 'error', '❌ Unbekannter Code. Bitte überprüfe die Eingabe.');
    return;
  }
  const owned = typeof nlBadgeOwned === 'function' && nlBadgeOwned(found);
  if (state.usedCodes.some((c) => c.hash === hash) || owned) {
    _showCodeFeedback(fb, 'error', '⚠️ Diesen Code hast du bereits eingelöst!');
    return;
  }

  processCode(found, input, fb);
}

function processCode(found, input, fb, redemption) {
  const ts = redemption?.ts ?? Date.now();
  state.usedCodes.push({ hash: found.hash, ts });
  const fixedKohle = found.kohle === undefined || found.kohle === null ? undefined : found.kohle;
  const badgeId = found.badge && found.bid;
  // Single codes are already credited by the account API, including boosts.
  const gained = redemption || awardXp(found.xp, {
    ...(fixedKohle === undefined ? {} : { kohle: fixedKohle }),
    kind: badgeId ? 'badge' : 'code',
    badgeId,
    grantId: badgeId || found.hash
  });
  if (badgeId && typeof nlNoteReward === 'function') {
    const coal = fixedKohle === undefined
      ? (typeof kohleFromXp === 'function' ? kohleFromXp(found.xp) : Math.floor((found.xp || 0) / 10))
      : fixedKohle;
    nlNoteReward('badge', badgeId, found.xp, coal);
  }

  if (found.badge) {
    const badgeName =
      found.badge.nameFemale && state.gender === 'female'
        ? found.badge.nameFemale
        : found.badge.name;
    const alreadyHas = state.unlockedBadges.some(
      (b) =>
        (found.bid && b.bid === found.bid) ||
        b.name === found.badge.name ||
        b.name === (found.badge.nameFemale || '')
    );
    if (!alreadyHas) {
      state.unlockedBadges.push({
        emoji: found.badge.emoji,
        name: badgeName,
        desc: found.badge.desc,
        bid: found.bid || '',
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
  if (!redemption) {
  saveState();
  render();
  }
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
  if (typeof nlAfterBadge === 'function') nlAfterBadge(found, redemption?.count);
  if (redemption) {
    if (gained.xp || gained.kohle) spawnXPFloat(gained.xp, gained.kohle);
    saveState({ syncKiosk: false });
    render();
  }
  scheduleModals(gainedRanks, newAchs);
  if (!_modalBusy) processModalQueue();
}

async function _completeModulChallengeByCode(type, fb, input) {
  const isDaily = type === 'daily';
  const doneKey = isDaily ? getTodayStr() : getWeekKey();
  const slot = isDaily ? 'modulDaily' : 'modulWeekly';
  const assign = state.challengeAssign;
  const entryId = assign?.[slot + 'Id'];
  if (assign && (assign[slot + 'Stamp'] !== doneKey || !entryId || (isDaily && assign.day !== doneKey))) {
    if (fb) _showCodeFeedback(fb, 'error', 'Dieser Code gehört nicht zu einer aktuellen Modul-Challenge.');
    return;
  }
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
  const claim = () => claimConfiguredReward('challenge', entryId || slot, xpGain, slot, (message) => {
    if (fb) _showCodeFeedback(fb, 'error', message);
    else showToast(message);
  });
  const gained = isDaily && typeof withDailyChallengeCompletion === 'function'
    ? await withDailyChallengeCompletion(claim)
    : await claim();
  if (!gained || doneMap[doneKey]) return;

  doneMap[doneKey] = true;
  if (isDaily) state.modulDailyCount = (state.modulDailyCount || 0) + 1;
  else state.modulWeeklyCount = (state.modulWeeklyCount || 0) + 1;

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

  recordPersonalDailyDone(today);
  pulseActivityBar('hot');
  const gained = awardXp(DAILY_XP, { kind: 'daily', grantId: today });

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

  const gained = awardXp(WEEKLY_XP, { kind: 'weekly', grantId: weekKey });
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

async function confirmChallengeDone(assigned) {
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
    const daily = assigned || DAILY_CHALLENGES[dailyIdx];
    const gained = await claimConfiguredReward('challenge', daily?.id || 'daily', daily?.xp ?? DAILY_XP, 'daily');
    if (!gained || !recordPersonalDailyDone(today)) return;
    pulseActivityBar('hot');
    addLogbuchEntry({
      type: 'challenge',
      icon: '🌅',
      typeLabel: 'Persönliche Daily Challenge',
      title: daily?.title || '–',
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
    const weekly = assigned || WEEKLY_CHALLENGES[wIdx];
    const gained = await claimConfiguredReward('challenge', weekly?.id || 'weekly', weekly?.xp ?? WEEKLY_XP, 'weekly');
    if (!gained) return;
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
  const isAdmin = NLSecurity.isAdmin() && !state.adminPreview;
  // Wer das Insider-Abzeichen schon hat, braucht den Instagram-Hinweis nicht mehr.
  const instaCard = document.getElementById('instaBadgeCard');
  if (instaCard) instaCard.style.display = instaBadgeDone() ? 'none' : '';

  const unlocked = state.unlockedBadges || [];
  // Adminansicht: geheime Abzeichen stehen offen da, mit Markierung.
  const adminView = typeof nlAdminView === 'function' ? nlAdminView() : false;
  const secretMark =
    '<span class="badge-secret-mark" title="Geheimes Abzeichen">' + (window.NL_EYE_OFF || '') + '</span>';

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

    if (type === 'easter' && !isUnlocked && !adminView) {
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
${type === 'easter' && adminView ? secretMark : ''}<span class="badge-emoji">${NLSecurity.esc(b.emoji)}</span>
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
    triggerValue: '❓ Etwas anderes'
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
    const gained = awardXp(200, { kind: 'survey', grantId: 'survey' });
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

function clearShowcase() {
  if (!(state.showcase || []).length) return;
  state.showcase = [];
  saveState();
  renderVitrine();
  renderAchievements();
  showToast('Vitrine geleert. Du kannst neue Achievements auswählen.');
}

function toggleShowcase(achId, button) {
  if (!state.unlockedAchievements.some((entry) => entry.id === achId)) return;
  if (!state.showcase) state.showcase = [];
  const idx = state.showcase.indexOf(achId);
  let newAchievement = null;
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
        newAchievement = schEntry;
      }
    }
  }
  saveState();
  if (newAchievement) {
    render();
  renderAchievements();
    document.getElementById('ach-star-' + achId)?.focus({ preventScroll: true });
    setTimeout(() => scheduleModals([], [newAchievement]), 600);
  } else {
    if (button) {
      button.setAttribute('aria-pressed', String(idx < 0));
      button.title = idx < 0 ? 'Aus Vitrine entfernen' : 'Zur Vitrine hinzufügen';
    } else {
      renderAchievements();
    }
  renderVitrine();
  }
}

function renderVitrine() {
  const wrap = document.getElementById('vitrineWrap');
  const row = document.getElementById('vitrineRow');
  if (!wrap || !row) return;
  const owned = new Set((state.unlockedAchievements || []).map(({ id }) => id));
  const sc = (state.showcase || []).filter((id) => owned.has(id) && getAchById(id));
  if (!sc.length) {
    wrap.style.display = 'none';
    return;
  }
  wrap.style.display = '';
  row.innerHTML = sc
    .map((id) => {
      const a = getAchById(id);
      const { className, tooltip } = showcaseRarity(id);
      const label = a.name + (tooltip ? ` · ${tooltip}` : '');
      return `<div class="vitrine-item award-rarity ${className}" title="${NLSecurity.esc(label)}" aria-label="${NLSecurity.esc(label)}">${NLSecurity.esc(a.emoji)}</div>`;
    })
    .join('');
}

function achievementShowcaseButton(ach, unlocked) {
  if (!unlocked) return '';
  const selected = (state.showcase || []).includes(ach.id);
  return `<button type="button" class="ach-star" id="ach-star-${ach.id}" onclick="toggleShowcase('${ach.id}',this)"
    aria-label="${NLSecurity.esc(getGenderedAchName(ach.name, state.gender))} in der Vitrine" aria-pressed="${selected}"
    title="${selected ? 'Aus Vitrine entfernen' : 'Zur Vitrine hinzufügen'}"><span aria-hidden="true">⭐</span></button>`;
}

function renderAchievements() {
  const el = document.getElementById('achGrid');
  if (!el) return;
  const collapsed = new Set(Array.from(el.querySelectorAll('.ach-group-label.ach-collapsed'), (group) => group.dataset.group));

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
    if (ach.isSpecialSecret) {
      if (state.unlockedAchievements.some((u) => u.id === ach.id)) unlocked++;
      return;
    }
    if (ach.group !== lastGroup) {
      if (lastGroup !== null) html += `</div>`; // vorherige Gruppe schließen
      lastGroup = ach.group;
      const closed = collapsed.has(ach.group);
      html += `<div class="ach-group-label${closed ? ' ach-collapsed' : ''}" data-group="${ach.group}" onclick="this.classList.toggle('ach-collapsed');this.nextElementSibling.classList.toggle('ach-hidden')">${groupLabels[ach.group] || ach.group}</div>`;
      html += `<div class="ach-group-body${closed ? ' ach-hidden' : ''}">`;
    }

    const isUnlocked = state.unlockedAchievements.some((u) => u.id === ach.id);
    if (isUnlocked) unlocked++;

    const rarityPill = isUnlocked ? buildRarityPill(ach.id, 'achievement') : '';
    const titleTag = ach.title
      ? `<span class="ach-title-tag">🏷️ ${getTitleText(ach.title)}</span>`
      : '';
    const bonusTag = ach.bonus ? `<div class="ach-bonus">🎁 ${ach.bonus}</div>` : '';
    const xpTag =
      ach.xp > 0
        ? `<span style="color:var(--prestige-color);font-size:0.75rem;font-weight:800">+${ach.xp} XP</span>`
        : '';

    const starBtn = achievementShowcaseButton(ach, isUnlocked);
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
  if (lastGroup !== null) html += `</div>`;

  // Secret Achievement
  const secUnlocked = state.unlockedAchievements.some((u) => u.id === SECRET_ACHIEVEMENT.id);
  const cookieUnlocked = state.unlockedAchievements.some((u) => u.id === COOKIE_ACHIEVEMENT.id);
  const cookieIconHtml = cookieUnlocked
    ? '🍪'
    : '❓<span style="position:absolute;bottom:0;right:0;font-size:0.55rem;line-height:1">🍪</span>';
  const cookieClicks = state.cookieAchClicks || 0;

  const adminView = typeof nlAdminView === 'function' ? nlAdminView() : false;
  const secretMark = adminView
    ? ' <span class="ach-secret-mark" title="Geheimes Achievement">' + (window.NL_EYE_OFF || '') + '</span>'
    : '';
  const secretCard = (ach) => {
    const open = state.unlockedAchievements.some((u) => u.id === ach.id);
    const show = open || adminView;
    return `<div class="ach-card ach-secret-special ${open ? 'unlocked' : 'locked'}">
      <div class="ach-icon-wrap">${show ? ach.emoji : '❓'}</div>
      <div class="ach-body">
        <div class="ach-name">${show ? ach.name : '???'}${secretMark}</div>
        <div class="ach-desc">${show ? ach.desc : 'Noch nicht entdeckt.'}</div>
      </div>
      <div class="ach-status">${open ? '✅' : '🔒'}${achievementShowcaseButton(ach, open)}</div>
    </div>`;
  };
  const showCookie = cookieUnlocked || adminView;
  html += `<div class="ach-separator">🔐 Geheime Achievements</div>` +
    [PAUSE_ACHIEVEMENT, SECRET_ACHIEVEMENT, ...ACHIEVEMENTS.filter((a) => a.isSpecialSecret)]
      .map(secretCard)
      .join('') +
    `<div class="ach-card ach-secret-special ${cookieUnlocked ? 'unlocked' : 'locked'}">
      <div class="ach-icon-wrap" style="position:relative">
        ${cookieUnlocked ? '🍪' : `❓<span onclick="onCookieAchClick()" title="Klicke mich..." style="position:absolute;bottom:0;right:0;font-size:0.8rem;line-height:1;cursor:pointer">🍪</span>`}
      </div>
      <div class="ach-body">
        <div class="ach-name">${showCookie ? COOKIE_ACHIEVEMENT.name : '???'}${secretMark}</div>
        <div class="ach-desc">${showCookie ? COOKIE_ACHIEVEMENT.desc : 'Noch nicht entdeckt.'}</div>
      </div>
      <div class="ach-status">${cookieUnlocked ? '✅' : '🔒'}${achievementShowcaseButton(COOKIE_ACHIEVEMENT, cookieUnlocked)}</div>
    </div>`;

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
  if (pct >= 40) return 'ungewöhnlich';
  if (pct >= 20) return 'selten';
  return 'sehr selten';
}
let liveRarityAggregate = null;
function rarityAwardKey(type, name) {
  return NLSecurity.sha256(`rarity:${type}:${name}`);
}
function rarityStats(name, type) {
  const rd = state._rarityData;
  const aggregate = liveRarityAggregate?.[type];
  if (Number.isSafeInteger(aggregate?.total) && aggregate.total > 0) {
    const raw = aggregate.counts?.[rarityAwardKey(type, name)];
    const count = Number.isSafeInteger(raw) && raw >= 0 && raw <= aggregate.total ? raw : 0;
    return { count, total: aggregate.total, pct: (count / aggregate.total) * 100 };
  }
  const total = type === 'badge' ? rd?.badgeTotal : rd?.achTotal;
  if (!Number.isInteger(total) || total < 1) return null;
  const counts = type === 'badge' ? rd.badgeCounts : rd.achCounts;
  const count = counts && Object.hasOwn(counts, name) ? counts[name] : 0;
  return { count, total, pct: (count / total) * 100 };
}

function rarityTooltip(stats) {
  return stats ? `${stats.count} von ${stats.total} ausgewerteten Profilen haben das freigeschaltet (${Math.round(stats.pct)} %).` : '';
}

function showcaseRarity(id) {
  const stats = id && rarityStats(id, 'achievement');
  return { className: stats ? getRarityClass(stats.pct) : 'rarity-unknown', tooltip: rarityTooltip(stats) };
}

function buildRarityPill(name, type) {
  const stats = rarityStats(name, type);
  if (!stats) return '';
  return `<span class="rarity-pill ${getRarityClass(stats.pct)}" title="${rarityTooltip(stats)}">${getRarityLabel(stats.pct)}</span>`;
}

function raritySample(lists) {
  const counts = Object.create(null);
  const known = lists.filter(Array.isArray);
  known.forEach((list) => {
    for (const id of new Set(list.filter((value) => typeof value === 'string'))) counts[id] = (counts[id] || 0) + 1;
  });
  return { counts, total: known.length };
}

function setRaritySamples(badges, achievements) {
  const { counts: badgeCounts, total: badgeTotal } = raritySample(badges);
  const { counts: achCounts, total: achTotal } = raritySample(achievements);
  state._rarityData = { badgeCounts, badgeTotal, achCounts, achTotal };
}

function computeRarityFromEntries(entries) {
  setRaritySamples(entries.map((e) => e._admin?.badges), entries.map((e) => e._admin?.achievements));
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
        return getTitleText(a.title);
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
let lbLeavingName = '';
let lbJoiningName = '';
let lbLiveOwner = '';

function leaderboardParticipates() {
  return !!(state.name && state.lbConsent && !state.lbOptOut);
}

function leaderboardLeavePending() {
  return !!(lbLeavingName && lbLeavingName === state.name);
}

function syncOwnLeaderboardAvatar() {
  if (!leaderboardParticipates() || leaderboardLeavePending()) return;
  const index = _lbLiveData.findIndex((entry) => entry.name === state.name);
  if (index < 0) return; // Do not publish or create a row for a profile that isn't present.
  _lbLiveData[index] = { ..._lbLiveData[index], avatar: normalizeSavedKioskAvatar(state.avatar) };
  renderLiveLeaderboard();
}

function canViewLeaderboardProfiles() {
  return (NLSecurity.isAdmin() && !state.adminPreview) || leaderboardParticipates();
}

async function accountNameSet() {
  const data = await kioskAdminApi('/api/admin/account-names', 'GET');
  if (!Array.isArray(data?.names)) throw new Error('ACCOUNT_NAMES_RESPONSE');
  return new Set(data.names.filter((name) => typeof name === 'string' && name.trim()));
}

function scoredAccounts(entries) {
  const rows = (entries || []).filter((entry) => entry && entry.name && !entry.isTestUser);
  if (!_accountNameSet) return rows;
  return rows.filter((entry) => _accountNameSet.has(entry.name));
}

async function refreshAccountNames() {
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
  if (typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase()) return;
  try {
    _accountNameSet = await accountNameSet();
    renderLiveLeaderboard();
  } catch (error) {
    console.warn('Konten:', error);
  }
}

function stopLiveLeaderboard() {
  lbLiveOwner = '';
  window.firebaseDisconnectLeaderboard?.();
  _lbLiveData = [];
  _accountNameSet = null;
  lbLiveReady = false;
  lbEternityRows = null;
  lbEternityRequest++;
  _computeRarityFromFirebase([]);
}

function initLiveLeaderboard() {
  const name = state.name;
  if (!name || !canViewLeaderboardProfiles()) {
    if (lbLiveOwner) {
      stopLiveLeaderboard();
      if (typeof nlRenderTimeline === 'function') nlRenderTimeline();
    }
    return;
  }
  if (typeof window.firebaseSubscribeLeaderboard !== 'function') return;
  if (lbLiveOwner && lbLiveOwner !== name) stopLiveLeaderboard();
  lbLiveOwner = name;
  window.firebaseSubscribeLeaderboard((entries) => {
    if (state.name !== name || !canViewLeaderboardProfiles()) return;
    _lbLiveData = entries.map(NLSecurity.sanitizeLeaderEntry).filter(Boolean);
    lbLiveReady = true;
    _computeRarityFromFirebase(scoredAccounts(_lbLiveData));
    renderLiveLeaderboard();
    // Der Social-Feed zeigt Avatare und Ränge aus der Bestenliste.
    if (typeof nlRenderTimeline === 'function') nlRenderTimeline();
  });
}

/** Berechnet Seltenheits-Daten aus Firebase-Einträgen */
function _computeRarityFromFirebase(entries) {
  const real = entries.filter((e) => !e.isTestUser);
  // Öffentliche Summen sagen nicht, welche einzelnen Auszeichnungen ein Profil besitzt.
  setRaritySamples(
    real.map((e) => e.allBadges?.length === e.badges ? e.allBadges : undefined),
    real.map((e) => e.allAchievements?.length === e.achievements ? e.allAchievements : undefined)
  );
  renderVitrine();
  if (document.getElementById('tab-achievements')?.classList.contains('active')) renderAchievements();
  if (document.getElementById('tab-badges')?.classList.contains('active')) renderBadges();
}

let _lbPage = 1;
const LB_PAGE_SIZE = 20;

function setLeaderboardPage(page, button) {
  const pager = button?.closest('.lb-pages');
  _lbPage = Math.max(1, page);
  renderLiveLeaderboard();
  if (pager && !button.isConnected) pager.querySelector('[aria-current="page"]')?.focus({ preventScroll: true });
}

function searchLeaderboard() {
  setLeaderboardPage(1);
}

function leaderboardPager(totalPages) {
  const make = (page, label, attrs = '') => `<button type="button" class="btn btn-ghost btn-sm" onclick="setLeaderboardPage(${page},this)" ${attrs}>${label}</button>`;
  const buttons = [make(_lbPage - 1, 'Zurück', _lbPage <= 1 ? 'disabled' : '')];
  const pages = [...new Set([1, _lbPage - 1, _lbPage, _lbPage + 1, totalPages])]
    .filter((page) => page >= 1 && page <= totalPages).sort((a, b) => a - b);
  pages.forEach((page, index) => {
    if (index && page - pages[index - 1] > 1) buttons.push('<span aria-hidden="true">…</span>');
    buttons.push(make(page, page, page === _lbPage ? 'aria-current="page"' : ''));
  });
  buttons.push(make(_lbPage + 1, 'Weiter', _lbPage >= totalPages ? 'disabled' : ''));
  return buttons.join('');
}

function showLeaderboardPages(html) {
  for (const id of ['lbPageTop', 'lbPageBottom']) {
    const node = document.getElementById(id);
    if (!node || node._lbPages === html) continue;
    node.innerHTML = html;
    node._lbPages = html;
  }
}

function filterLeaderboardLive(mod) {
  _lbLiveFilter = mod;
  _lbPage = 1;
  renderLiveLeaderboard();
}

let lbEternityRows = null;
let lbLiveReady = false;
let lbEternityRequest = 0;
let lbEternityUnavailable = false;
let lbEternityCelebrate = false;

function rankedLeaderboard(entries) {
  return [...entries].sort((a, b) => (b.totalXP || b.xp || 0) - (a.totalXP || a.xp || 0) || a.name.localeCompare(b.name, 'de'));
}

function eternityEntries() {
  const entries = new Map((lbEternityRows || []).filter((entry) => !lbLiveReady || entry.isArchived).map((entry) => [entry.name, entry]));
  scoredAccounts(_lbLiveData).forEach((entry) => entries.set(entry.name, entry));
  return rankedLeaderboard(scoredAccounts([...entries.values()]));
}

function scrollToMeInEwigkeit() {
  const index = eternityEntries().findIndex((entry) => entry.name === state.name);
  if (index < 0) return;
  document.getElementById('lbSearch').value = '';
  setLeaderboardPage(1 + Math.floor(index / LB_PAGE_SIZE));
  const own = [...document.querySelectorAll('#tab-leaderboard [data-lb-entry]')].find((item) => item.dataset.lbEntry === state.name);
  own?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  own?.querySelector('[data-lb-profile]')?.focus({ preventScroll: true });
}

async function showEwigkeitsRankingLive() {
  if (_lbLiveFilter === '__ewigkeit__' || !canViewLeaderboardProfiles()) return;
  const request = ++lbEternityRequest;
  _lbLiveFilter = '__ewigkeit__';
  _lbPage = 1;
  lbEternityRows = null;
  lbEternityUnavailable = false;
  lbEternityCelebrate = true;
  renderLiveLeaderboard();
  try {
    const users = (await window.firebaseGetAllUsersIncludeArchiv()).map(NLSecurity.sanitizeLeaderEntry).filter(Boolean);
    if (request === lbEternityRequest) {
      // Some old records are present in both locations. Prefer the active one.
      lbEternityRows = [...users.filter((entry) => entry.isArchived), ...users.filter((entry) => !entry.isArchived)];
    }
  } catch {
    if (request === lbEternityRequest) {
      lbEternityUnavailable = true;
      lbEternityRows = [];
    }
  }
  if (request === lbEternityRequest && _lbLiveFilter === '__ewigkeit__') renderLiveLeaderboard();
}

function recordLeaderboardChange(result) {
  state.lbToggles = Number.isSafeInteger(result?.lbToggles) ? result.lbToggles : (state.lbToggles || 0) + 1;
  if (typeof syncKioskConsent === 'function') syncKioskConsent(result);
  const achievements = checkAchievements();
  const ranks = checkRankUp();
  saveState();
  renderLiveLeaderboard();
  if (typeof nlRenderTimeline === 'function') nlRenderTimeline();
  return { achievements, ranks };
}

function leaderboardSaveError(error) {
  if (error?.code === 'SESSION' || error?.code === 'PIN_REQUIRED') return 'Deine Anmeldung ist abgelaufen. Melde dich erneut mit deiner PIN an.';
  if (error?.code === 'BOARD_ARCHIVED') return 'Dein Eintrag liegt im Archiv. Bitte wende dich an das ZAK-Team.';
  if (error?.code === 'BOARD_NAME') return 'Der Name ist in der Bestenliste schon belegt. Bitte wende dich an das ZAK-Team.';
  if (['NOT_FOUND', 'API_RESPONSE'].includes(error?.code)) return 'Die Bestenliste ist hier nicht mit dem Kontoserver verbunden.';
  if (error?.code === 'RTDB') return 'Die gemeinsame Datenbank ist gerade nicht erreichbar. Bitte versuch es erneut.';
  return 'Die Bestenliste konnte gerade nicht gespeichert werden. Bitte versuch es erneut.';
}

async function acceptLeaderboard() {
  const name = state.name;
  if (!name || leaderboardParticipates() || leaderboardLeavePending() || lbJoiningName) return;
  const button = document.getElementById('lbAcceptBtn');
  const errorNote = document.getElementById('lbAcceptError');
  lbJoiningName = name;
  if (button) button.disabled = true;
  if (errorNote) errorNote.hidden = true;
  let result;
  try {
    if (typeof kioskApi === 'function' && !(typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase())) {
      if (typeof kioskOpening !== 'undefined' && kioskOpening) await kioskOpening;
      if (state.name !== name) return;
      const profile = typeof leaderboardScorePayload === 'function' ? leaderboardScorePayload(state) : undefined;
      result = await kioskApi('/api/me/leaderboard-consent', 'POST', { participate: true, profile, legacyToggles: state.lbToggles });
      if (result?.leaderboardConsent !== true) throw Object.assign(new Error('API_RESPONSE'), { code: 'API_RESPONSE' });
    }
    if (!result?.published) {
      const published = await window.firebaseUploadScore?.({ ...state, x: { ...state.x }, lbConsent: true, lbOptOut: false });
      if (published !== true) throw Object.assign(new Error('LEADERBOARD_PUBLISH'), { code: 'LEADERBOARD_PUBLISH' });
    }
  } catch (error) {
    if (state.name === name && errorNote) {
      errorNote.textContent = leaderboardSaveError(error);
      errorNote.hidden = false;
    }
    return;
  } finally {
    lbJoiningName = '';
    if (button) button.disabled = false;
  }
  if (state.name !== name) return;
  state.lbConsent = true;
  state.lbOptOut = false;
  const { achievements, ranks } = recordLeaderboardChange(result);
  initLiveLeaderboard();
  document.getElementById('lbParticipationSwitch')?.focus();
  if (achievements.length || ranks.length) scheduleModals(ranks, achievements);
}

function confirmLeaderboardLeave() {
  const dialog = document.getElementById('lbLeaveDialog');
  if (!dialog || dialog.open || !leaderboardParticipates() || leaderboardLeavePending()) return;
  document.getElementById('lbLeaveError').hidden = true;
  dialog.showModal();
}

async function leaveLeaderboard() {
  const dialog = document.getElementById('lbLeaveDialog');
  if (!dialog?.open || !leaderboardParticipates() || lbLeavingName) return;
  const name = state.name;
  const button = document.getElementById('lbLeaveBtn');
  const stay = document.getElementById('lbStayBtn');
  const errorNote = document.getElementById('lbLeaveError');
  lbLeavingName = name;
  button.disabled = true;
  stay.disabled = true;
  errorNote.hidden = true;
  let result;
  try {
    if (typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase()) {
      await window.firebaseLeaveLeaderboard(name);
    } else if (typeof kioskApi === 'function') {
      result = await kioskApi('/api/me/leaderboard-consent', 'POST', { participate: false, legacyToggles: state.lbToggles });
    }
    else {
      if (typeof nlSyncFirebaseSession === 'function' && !(await nlSyncFirebaseSession())) throw new Error('FIREBASE_AUTH');
      if (state.name !== name) return;
      await firebase.database().ref('leaderboard/' + _fbKey(name)).remove();
    }
    } catch (error) {
    if (state.name === name && dialog.open) {
      errorNote.textContent = leaderboardSaveError(error);
      errorNote.hidden = false;
      button.disabled = false;
      button.focus();
    }
    return;
  } finally {
    lbLeavingName = '';
    button.disabled = false;
    stay.disabled = false;
  }
  _lbLiveData = _lbLiveData.filter((entry) => entry.name !== name);
  if (dialog.open) dialog.close();
  if (state.name !== name) return;
  state.lbConsent = false;
  state.lbOptOut = true;
  lbEternityRequest++;
  lbEternityRows = null;
  _lbLiveFilter = 'all';
  _lbPage = 1;
  const search = document.getElementById('lbSearch');
  if (search) search.value = '';
  if (!canViewLeaderboardProfiles()) stopLiveLeaderboard();
  const { achievements, ranks } = recordLeaderboardChange(result);
  document.getElementById('lbAcceptBtn')?.focus();
  if (achievements.length || ranks.length) scheduleModals(ranks, achievements);
}

/** Instagram-Button im ABZeichen-Tab: Link wurde geöffnet → Confirm-Button freischalten. */
function markInstaOpened() {
  state._instaOpened = true;
  const btn = document.getElementById('instaConfirmBtn');
  if (btn) btn.classList.add('highlighted');
}

const INSTA_CODE_HASH = '6ad3c8eb669dfc6cb7f5e726bd0e23cc3679daa4e051cf3afd5469e7e1ba80a2';

/** Die Selbstbestätigung gehört zum Auslieferungscode, nicht zu Admin-Ersatzcodes. */
function instaBadgeCode() {
  return CODES.find((c) => c.hash === INSTA_CODE_HASH && (!c.baseHash || c.baseHash === INSTA_CODE_HASH)) || null;
}

/** true: Der Instagram-Hinweis im ABZeichen-Tab hat nichts mehr zu tun (schon eingelöst oder Abzeichen entfernt). */
function instaBadgeDone() {
  if ((state.usedCodes || []).some((c) => c.hash === INSTA_CODE_HASH)) return true;
  const found = instaBadgeCode();
  if (!found) return true;
  if (typeof nlBadgeOwned === 'function') return nlBadgeOwned(found);
  return (state.unlockedBadges || []).some((b) => found.badge && b.name === found.badge.name);
}

/** Instagram-Folgen bestätigen → Code automatisch einlösen. */
function confirmInstaFollow() {
  const code = instaBadgeCode();
  if (!code) {
    showToast('Die Instagram-Selbstbestätigung ist gerade nicht verfügbar.');
    return;
  }
  if (instaBadgeDone()) {
    showToast('Abzeichen ist bereits freigeschaltet.');
    return;
  }
  processCode(code, null, null);
  if (typeof renderBadges === 'function') renderBadges();
}

function initSocial() {
  initAbzBox();
  if (typeof nlBindSocialFeeds === 'function') nlBindSocialFeeds();
}

const abzBoxCalendar = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Berlin',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});
let abzBoxStarted = false;
let abzBoxStatus = null;
let abzBoxRefresh = null;
let abzBoxSending = false;
let abzBoxUnavailable = false;
const abzBoxDirect = () => typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase();

/** Weckzeit auch an der Zeitumstellung: Ein Berliner Kalendertag kann 25 Stunden haben. */
function scheduleAbzBoxRollover() {
  const start = Date.now();
  const today = abzBoxCalendar.format(start);
  let low = start;
  let high = start + 26 * 60 * 60 * 1000;
  while (high - low > 1000) {
    const middle = Math.floor((low + high) / 2);
    if (abzBoxCalendar.format(middle) === today) low = middle;
    else high = middle;
  }
  setTimeout(() => {
    scheduleAbzBoxRollover();
    pollAbzBox();
  }, high - start);
}

function updateAbzBoxUi() {
  const btn = document.getElementById('abzBoxBtn');
  if (!btn) return;
  const date = abzBoxCalendar.format(Date.now());
  const status = abzBoxStatus?.name === state.name && abzBoxStatus.data.date === date ? abzBoxStatus.data : null;
  const sent = !!status?.sentToday;
  const active = Array.isArray(status?.activeNames) ? status.activeNames : null;
  const empty = active?.length === 0;
  const emptyText = 'Heute ist außer dir noch niemand aktiv. Du kannst später verschenken.';
  const card = document.getElementById('abzBoxCard');
  if (card) card.hidden = sent;
  btn.disabled = abzBoxSending || sent || !status || empty || abzBoxUnavailable;
  btn.textContent = sent ? '📦 Heute verschenkt' : abzBoxSending ? '📦 Wird verschenkt …' : '📦 ABZ-Box verschenken';
  const info = document.getElementById('abzBoxInfo');
  if (info) {
    const received = status?.gifts || 0;
    const inbox = received > 0
      ? '🎁 Heute ' + received + ' ABZ-Box' + (received === 1 ? '' : 'en') + ' erhalten.' : '';
    const activity = abzBoxUnavailable ? 'ABZ-Box gerade nicht erreichbar.' :
      empty ? emptyText : !status ? 'Die Aktivität wird geladen …' : inbox ? '' : 'Noch keine Box heute erhalten.';
    info.textContent = [activity, inbox, status?.pending ? 'Ausstehende Gutschriften werden erneut versucht.' : ''].filter(Boolean).join(' ');
  }
  const activityNote = document.getElementById('socialActivityStatus');
  if (activityNote) {
    const message = abzBoxUnavailable ? 'Die Aktivität konnte gerade nicht geladen werden.' :
      active ? (empty ? 'Heute ist außer dir noch niemand aktiv.' :
        `${active.length} ${active.length === 1 ? 'Person kann' : 'Personen können'} eine Box bekommen.`) : 'Die Aktivität wird geladen …';
    if (activityNote.textContent !== message) activityNote.textContent = message;
  }
  const list = document.getElementById('socialActivityList');
  if (list) {
    const names = abzBoxUnavailable ? [] : active || [];
    const fingerprint = JSON.stringify(names);
    list.hidden = names.length === 0;
    if (list._activityNames !== fingerprint) {
      list._activityNames = fingerprint;
      list.replaceChildren(...names.map((name) => {
        const item = document.createElement('li');
        item.textContent = name;
        return item;
      }));
    }
  }
}

async function requestAbzBox(name, method) {
  if (abzBoxDirect()) {
    const work = window.firebaseDirectAbzBox(name, abzBoxCalendar.format(Date.now()), method);
    return typeof nlNetworkDeadline === 'function' ? nlNetworkDeadline(work) : work;
  }
  if (typeof kioskApi !== 'function') return null;
  // Der Kontostart läuft beim ersten Rendern oft schon, hat aber den Cookie noch nicht gesetzt.
  if (kioskOpening) await kioskOpening;
  if (state.name !== name || kioskSigningOut || kioskNeedsPin) return null;
  if ((!kioskAccount || kioskName !== name) && await openAccountSession() !== 'ok') return null;
  if (state.name !== name || kioskSigningOut) return null;
  try {
    return await kioskApi('/api/me/abz-box', method);
  } catch (error) {
    if (error.code !== 'SESSION' || state.name !== name || kioskSigningOut) throw error;
    if (await openAccountSession() !== 'ok' || state.name !== name || kioskSigningOut) return null;
    return kioskApi('/api/me/abz-box', method);
  }
}

function acceptAbzBoxStatus(name, data, notify) {
  if (!data || state.name !== name || kioskSigningOut || (data.account && data.account.name !== name)) return false;
  const previous = abzBoxStatus?.name === name ? abzBoxStatus.data : null;
  abzBoxStatus = { name, data };
  abzBoxUnavailable = false;
  if (abzBoxDirect() && data.date === abzBoxCalendar.format(Date.now())) {
    const claimed = state.abzBoxClaimDate === data.date ? state.abzBoxClaimedCount || 0 : 0;
    const gifts = Math.max(0, Math.floor(Number(data.gifts) || 0));
    const delta = Math.max(0, gifts - claimed);
    const firstSend = data.sentToday && state.abzBoxSentDate !== data.date;
    if (delta || firstSend) {
      state.abzBoxClaimDate = data.date;
      state.abzBoxClaimedCount = Math.max(claimed, gifts);
      if (firstSend) state.abzBoxSentDate = data.date;
      awardXp(delta * 10 + (firstSend ? 50 : 0), { kohle: delta * 10 + (firstSend ? 10 : 0), noBoost: true });
      saveState({ syncKiosk: false });
  render();
    }
  }
  if (data.account && (!kioskAccount || !Number.isFinite(data.account.accountVersion) ||
      data.account.accountVersion > (kioskAccount.accountVersion || 0))) {
    applyKioskAccount(data.account, { syncProgress: true });
  }
  updateAbzBoxUi();
  if (notify && previous && data.gifts > (previous.date === data.date ? previous.gifts : 0)) {
    showToast('🎁 Neue ABZ-Box erhalten.');
  }
  return true;
}

function pollAbzBox() {
  if (document.hidden || !state.name || abzBoxSending || abzBoxRefresh) return;
  const name = state.name;
  if (abzBoxStatus?.name !== name) {
    abzBoxStatus = null;
    abzBoxUnavailable = false;
  }
  updateAbzBoxUi();
  abzBoxRefresh = requestAbzBox(name, 'GET')
    .then((data) => {
      if (!acceptAbzBoxStatus(name, data, true) && state.name === name && !kioskSigningOut && !kioskNeedsPin) {
        abzBoxUnavailable = true;
        updateAbzBoxUi();
      }
    })
    .catch(() => {
      if (state.name !== name) return;
      abzBoxUnavailable = true;
      updateAbzBoxUi();
    })
    .finally(() => { abzBoxRefresh = null; });
  return abzBoxRefresh;
}

function initAbzBox() {
  if (!abzBoxStarted) {
    abzBoxStarted = true;
    document.addEventListener('visibilitychange', pollAbzBox);
    setInterval(pollAbzBox, 30000);
    scheduleAbzBoxRollover();
  }
  pollAbzBox();
}

async function sendAbzBox() {
  const name = state.name;
  if (!name) { showToast('Erst anmelden.'); return; }
  if (abzBoxSending) return;
  if (abzBoxStatus?.name === name && abzBoxStatus.data.date === abzBoxCalendar.format(Date.now()) &&
      abzBoxStatus.data.activeNames?.length === 0) {
    showToast('Heute ist außer dir noch niemand aktiv.');
    return;
  }
  abzBoxSending = true;
  updateAbzBoxUi();
  try {
    await abzBoxRefresh;
    const data = await requestAbzBox(name, 'POST');
    if (!acceptAbzBoxStatus(name, data, false)) {
      if (state.name === name && !kioskSigningOut) showToast('ABZ-Box gerade nicht verfügbar.');
    return;
  }
    showToast(data.noRecipients || (!data.sent && !data.sentToday && data.activeNames?.length === 0)
      ? 'Heute ist außer dir noch niemand aktiv.'
      : data.sent
      ? '📦 ABZ-Box an ' + data.count + ' TN verschenkt' + (data.rewardPending ? ' · Gutschrift ausstehend' : ' · +50 XP · +10 Kohle')
      : 'Heute bereits eine ABZ-Box verschenkt.');
  } catch {
    if (state.name === name && !kioskSigningOut) showToast('ABZ-Box fehlgeschlagen. Bitte versuch es erneut.');
  } finally {
    abzBoxSending = false;
    updateAbzBoxUi();
  }
}

function showModuleStatsLive() {
  _lbLiveFilter = '__moduleranking__';
  _lbPage = 1;
  renderLiveLeaderboard();
}

function renderModuleRanking(wrap) {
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

  lbUpdateMarkup(wrap, `<table class="lb-table lb-ranking lb-module-ranking">
      <thead><tr>
        <th>#</th><th>Modul</th><th>TN</th><th>Ø Gesamt-XP</th><th>Ø Abzeichen</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>`);
}

function renderLiveLeaderboard() {
  const wrap = document.getElementById('lbTableWrap');
  const podium = document.getElementById('lbPodium');
  if (!wrap || !podium || !document.getElementById('tab-leaderboard')?.classList.contains('active')) return;
  const gate = document.getElementById('lbConsent');
  const tools = document.getElementById('lbConsentTools');
  const participates = leaderboardParticipates();
  const open = canViewLeaderboardProfiles();
  const bootcampAccess = typeof lbBootcampAccess === 'function' && !!lbBootcampAccess();
  if (_lbLiveFilter === '__bootcamp__' && !bootcampAccess) _lbLiveFilter = 'all';
  const bootcamp = _lbLiveFilter === '__bootcamp__';
  for (const id of ['lbBootcampBtn', 'lbBootcampGateBtn']) {
    const button = document.getElementById(id);
    if (button) button.hidden = !bootcampAccess;
  }
  const back = document.getElementById('lbBootcampBack');
  if (back) back.hidden = open;
  if (typeof lbRenderBootcamp === 'function') lbRenderBootcamp();
  if (gate) gate.hidden = open || bootcamp;
  if (tools) tools.hidden = !open;
  const switchButton = document.getElementById('lbParticipationSwitch');
  if (switchButton) {
    switchButton.hidden = !participates;
    switchButton.setAttribute('aria-checked', String(participates));
  }
  wrap.hidden = !open || bootcamp;
  if (!open || bootcamp) {
    clearLeaderboardPodium();
    lbVisibleProfiles.clear();
    wrap.innerHTML = '';
    showLeaderboardPages('');
    if (bootcamp && open) {
      tools?.querySelectorAll('[data-lb-mode]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.lbMode === 'bootcamp')));
      [document.getElementById('lbFilterRow'), document.getElementById('lbViewIntro'), tools?.querySelector('.lb-tools')]
        .forEach((node) => { if (node) node.hidden = true; });
    }
    return;
  }
  const modules = _lbLiveFilter === '__moduleranking__';
  const eternity = _lbLiveFilter === '__ewigkeit__';
  const mode = modules ? 'modules' : eternity ? 'eternity' : 'people';
  tools.querySelectorAll('[data-lb-mode]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.lbMode === mode)));
  tools.querySelectorAll('#lbFilterRow button').forEach((button) => {
    const active = button.dataset.lbModule === _lbLiveFilter;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  document.getElementById('lbFilterRow').hidden = mode !== 'people';
  tools.querySelector('.lb-tools').hidden = modules;
  document.getElementById('lbViewIntro').hidden = mode === 'people';
  document.getElementById('lbFindMe').hidden = !eternity || !lbEternityRows || !eternityEntries().some((entry) => entry.name === state.name);
  if (mode !== 'people') {
    _setEl('lbViewTitle', modules ? 'Die Module im Vergleich' : 'Die Besten aller Zeiten');
    _setEl('lbViewSubtitle', modules ? 'Durchschnittliche Gesamt-XP und Abzeichen pro aktivem Teilnehmer.' :
      lbEternityUnavailable ? 'Das Archiv ist gerade nicht verfügbar. Angezeigt werden die aktiven Platzierungen.' :
        'Gesammelte XP über alle Prestige-Stufen hinweg, inklusive Archiv.');
  }
  if (modules || (eternity && !lbEternityRows)) {
    showLeaderboardPages('');
    lbVisibleProfiles.clear();
    lbUpdateMarkup(podium, '');
    _setEl('lbCount', '');
    if (modules) renderModuleRanking(wrap);
    else lbUpdateMarkup(wrap, '<p class="lb-empty" role="status">Ewigkeits-Ranking wird geladen …</p>');
    return;
  }
  const query = (document.getElementById('lbSearch')?.value || '').trim().toLocaleLowerCase('de');
  let data = eternity ? eternityEntries() : rankedLeaderboard(scoredAccounts(_lbLiveData));
  if (!eternity && _lbLiveFilter !== 'all') data = data.filter((e) => e.module === _lbLiveFilter);
  let ranked = data.map((entry, index) => ({ entry, rank: index + 1 }));
  if (query) ranked = ranked.filter(({ entry }) => entry.name.toLocaleLowerCase('de').includes(query));
  const totalPages = Math.max(1, Math.ceil(ranked.length / LB_PAGE_SIZE));
  if (_lbPage > totalPages) _lbPage = totalPages;
  const start = (_lbPage - 1) * LB_PAGE_SIZE;
  const visible = ranked.slice(start, start + LB_PAGE_SIZE);
  const leaders = !query ? ranked.slice(0, Math.min(LB_PODIUM_SIZE, ranked.length)) : [];
  const page = !query && _lbPage === 1 ? visible.slice(leaders.length) : visible;
  const count = document.getElementById('lbCount');
  if (count) {
    const text = `${ranked.length} ${ranked.length === 1 ? 'Eintrag' : 'Einträge'}${totalPages > 1 ? ` · Seite ${_lbPage} von ${totalPages}` : ''}`;
    if (count.textContent !== text) count.textContent = text;
  }
  showLeaderboardPages(totalPages > 1 ? leaderboardPager(totalPages) : '');
  renderLeaderboardResults(wrap, podium, leaders, page, !!query);
  if (eternity && lbEternityCelebrate && leaders.length) {
    lbEternityCelebrate = false;
    celebrateLeaderboardPodium(podium);
  }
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
  const isAdmin = NLSecurity.isAdmin() && !state.adminPreview;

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
  const isAdmin = NLSecurity.isAdmin() && !state.adminPreview;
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
        ? `<button class="lb-eye-btn" title="Details" onclick="openAdminUserDetail(this)" data-entry="${NLSecurity.packEntry(e)}">👁️</button>`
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


// Social nutzt dieselbe Profilansicht und Zugriffsprüfung wie die Bestenliste.
function openUserDetailAny(btn) {
  if (!canViewLeaderboardProfiles()) return;
  const entry = NLSecurity.sanitizeLeaderEntry(NLSecurity.unpackEntry(btn.getAttribute('data-entry')));
  if (entry?.name) openLeaderboardProfile(entry);
}

function openAdminUserDetail(btnEl) {
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
  const entry = NLSecurity.unpackEntry(btnEl.getAttribute('data-entry'));
  if (!entry) {
    showToast('❌ Fehler beim Laden.');
    return;
  }

  const d = entry._admin || {};
  const balance = entry.kohle ?? d.kohle;
  const coal = (typeof balance === 'number' || (typeof balance === 'string' && balance.trim())) &&
    Number.isSafeInteger(Number(balance)) && Number(balance) >= 0 ? Number(balance).toLocaleString('de-DE') : '–';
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
    ${row('Anrede', d.gender === 'divers' ? 'Divers' : d.gender === 'male' ? 'Männlich' : 'Weiblich')}
    ${row('Rang', entry.rank, 'gold')}
    ${row('Prestige', entry.prestige > 0 ? `${entry.prestIcon} Level ${entry.prestige}` : 'Standard')}
    ${row('Aktiver Titel', d.activeTitle || '–')}
    ${row('Alle Titel', d.titles?.join(', ') || '–')}
    ${sec('⚡ XP & Fortschritt')}
    ${row('Gesamt-XP', `${NLSecurity.num(entry.totalXP, 0, 5000000, 0).toLocaleString('de-DE')} XP`, 'gold')}
    ${row('Kohle', coal, 'gold')}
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

const ADMIN_NAV_TABS = new Set(['admin', 'timeline', 'umfrage', 'usermgmt', 'backup']);

function isAdminTabOpen() {
  return [...ADMIN_NAV_TABS].some((id) => document.getElementById('tab-' + id)?.classList.contains('active'));
}

function switchTab(id, btn) {
  if (ADMIN_NAV_TABS.has(id) && (!NLSecurity.isAdmin() || state.adminPreview)) return;
  const panel = document.getElementById('tab-' + id);
  if (!panel) return;
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
  document.querySelectorAll('.app-nav .tab-btn').forEach((b) => {
    b.classList.remove('active');
    b.removeAttribute('aria-current');
  });
  panel.classList.add('active');
  if (btn) {
    btn.classList.add('active');
    btn.setAttribute('aria-current', 'page');
  }
  const more = document.getElementById('appNavMore');
  if (more) {
    const summary = more.querySelector('summary');
    const nested = !!btn && more.contains(btn);
    summary.classList.toggle('active', nested);
    if (nested && more.contains(document.activeElement)) summary.focus({ preventScroll: true });
    more.open = false;
  }
  document.body.classList.toggle('kiosk-open', id === 'kiosk');
  document.body.classList.toggle('admin-open', ADMIN_NAV_TABS.has(id));
  // Social braucht die Breite für zwei Feeds nebeneinander: Seitenspalten weg.
  document.body.classList.toggle('social-open', id === 'social');
  // Statistik ebenso: nur die Zahlen, über die ganze Breite.
  document.body.classList.toggle('stats-open', id === 'stats');

  if (id === 'badges') renderBadges();
  if (id === 'achievements') {
    renderAchievements();
    updateTitleSelector();
  }
  if (id === 'logbuch') renderLogbuch();
  if (id === 'leaderboard') {
    initLiveLeaderboard();
    renderLiveLeaderboard();
  }
  if (id === 'timeline') renderTimeline();
  if (id === 'umfrage') renderUmfrageResults();
  if (id === 'devlog') renderDevLog();
  if (id === 'kiosk') {
    if (typeof renderKiosk === 'function') renderKiosk();
    if (typeof kioskRefreshCatalog === 'function') kioskRefreshCatalog();
  }
  if (id === 'challenges') {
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
  if (ni) ni.value = state.name || '';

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

  // Avatar
  if (typeof renderSettingsAvatarCorner === 'function') renderSettingsAvatarCorner();

  // Schultage
  renderSchoolDays();

  // Abwesenheiten
  renderAbsences();

}

function saveSettings() {
  const admin = !!(window.NLSecurity && NLSecurity.isAdmin());
  if (admin) {
    const nextModule = document.getElementById('settingsModuleSelect')?.value || '';
    if (Object.prototype.hasOwnProperty.call(MODULE_ABBR, nextModule)) state.module = nextModule;
  }
    saveState();
  closeModal('settingsModal');
  render();
  showToast('✅ Einstellungen gespeichert!');
}

let settingsGenderSaving = false;

function renderGenderSelection(selected) {
  for (const [id, value] of [['genderOptF', 'female'], ['genderOptM', 'male'], ['genderOptD', 'divers']]) {
    const option = document.getElementById(id);
    if (!option) continue;
    option.classList.toggle('selected', value === selected);
    const input = option.querySelector('input');
    if (input) {
      input.checked = value === selected;
      input.disabled = settingsGenderSaving;
    }
  }
}

async function selectGender(val, save = true) {
  if (!['female', 'male', 'divers'].includes(val)) return;
  if (!save || settingsGenderSaving || val === state.gender) {
    renderGenderSelection(state.gender);
    return;
  }
  settingsGenderSaving = true;
  renderGenderSelection(val);
  try {
    const saved = await saveAccountGender(val);
    if (saved?.gender !== val) throw new Error('Anrede konnte nicht gespeichert werden.');
  } catch {
    showToast('Anrede konnte nicht gespeichert werden. Bitte versuch es erneut.');
  } finally {
    settingsGenderSaving = false;
    renderGenderSelection(state.gender);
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
  ).concat(typeof nlOwnedKioskTitles === 'function' ? nlOwnedKioskTitles() : []);
  const section = document.getElementById('titleSelectorSection');
  if (section) section.hidden = unlocked.length === 0;

  const options =
    '<option value="">Kein Titel</option>' +
    unlocked
      .map((a) => {
        const t = getTitleText(a.title);
        return `<option value="${a.id}">${t} (${a.title.position === 'prefix' ? 'Präfix' : 'Suffix'})</option>`;
      })
      .join('');
  if (sel._titleOptions !== options) {
    sel.innerHTML = options;
    sel._titleOptions = options;
  }
  sel.value = unlocked.some((a) => a.id === state.activeTitle) ? state.activeTitle : '';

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

let prestigeSaving = null;
function doPrestige() {
  if (prestigeSaving || !state.name || state.xp < MAX_XP || state.prestige >= PRESTIGE_CONFIG.length - 1) return prestigeSaving;
  const button = document.getElementById('prestigeConfirmBtn');
  if (button) button.disabled = true;
  const name = state.name;
  const level = state.prestige + 1;
  const player = state;
  prestigeSaving = Promise.resolve().then(async () => {
    try {
      if (state !== player || state.name !== name) return;
      if (typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase()) {
        const previous = { xp: state.xp, totalXP: state.totalXP, prestige: state.prestige };
        Object.assign(state, { xp: 0, totalXP: Math.max(state.totalXP || 0, state.xp), prestige: level });
        try {
          saveState({ syncKiosk: false });
        } catch (error) {
          Object.assign(state, previous);
          throw error;
        }
      } else {
        const saved = await saveAccountPrestige(level);
        if (state !== player || state.name !== name) return;
        applyKioskAccount(saved, { syncProgress: true });
      }
      if (state.prestige !== level) return;
      closeModal('prestigeConfirmModal');
      celebratePrestige();
    } catch (error) {
      showToast(error.code === 'PRESTIGE'
        ? 'Der Kontostand reicht noch nicht für Prestige. Deine XP auf diesem Gerät bleiben erhalten.'
        : 'Prestige konnte nicht bestätigt werden. Bitte versuch es erneut.');
    } finally {
      prestigeSaving = null;
      if (button) button.disabled = false;
    }
  });
  return prestigeSaving;
}

function celebratePrestige() {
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
  _modalQueue.push({ type: 'prestige', level: state.prestige }, ...newAchs.map((ach) => ({ type: 'achievement', ach })));
  if (!_modalBusy) processModalQueue();
}

function showPrestigeCelebration(level) {
  const pc = PRESTIGE_CONFIG[level];
  _setEl('prestigeBigIcon', pc.icon);
  _setEl('prestigeHeadline', `${pc.label} erreicht!`);
  _setEl(
    'prestigeDesc',
    `Ein neuer Ranglauf beginnt. Deine ${state.totalXP.toLocaleString('de-DE')} Gesamt-XP und deine Kohle bleiben erhalten.`
  );

  if (typeof resetProgressShare === 'function') resetProgressShare('prestigeShareBtn');
  openModal('prestigeModal');
  document.querySelector('#prestigeModal .progress-continue-btn')?.focus();
  fireBigConfetti();
}

function closePrestigeModal() {
  if (document.getElementById('prestigeModal')?.classList.contains('hidden')) return;
  closeModal('prestigeModal');
  _pendingPrestigeSurvey = true;
  setTimeout(processModalQueue, 350);
}

/* 43. ADMIN-PANEL */

function renderAdminCodeList() {
  if (!NLSecurity.isAdmin()) return;
  // Die Liste mit Klartext-Code und „Bearbeiten“ zeichnet extras.js.
  if (typeof nlRenderAdminBadges === 'function') nlRenderAdminBadges();
  const sd = document.getElementById('adminStreakDisplay');
  const ad = document.getElementById('adminActivityDisplay');
  if (sd) sd.textContent = state.streakFactor;
  if (ad) ad.textContent = state.activityPos;
}

async function umOpenUserDetail(name) {
  if (!name || !NLSecurity.isAdmin() || state.adminPreview) return;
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
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
  openLeaderboardProfile(entry);
}

function toggleAdminPreview() {
  if (!NLSecurity.isAdmin()) return;
  state.adminPreview = !state.adminPreview;
  if (typeof nlAdminChanged === 'function') nlAdminChanged();
  showToast(state.adminPreview ? 'Azubi-Ansicht aktiv. Der Adminmodus bleibt an.' : 'Adminansicht aktiv.');
}

function showAdminPane(id, button) {
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
  document.querySelectorAll('.admin-pane').forEach((pane) => {
    pane.hidden = pane.id !== 'adminPane' + id.charAt(0).toUpperCase() + id.slice(1);
  });
  document.querySelectorAll('.admin-sub').forEach((item) => item.classList.remove('active'));
  if (button) button.classList.add('active');
  if (id === 'users') loadUserMgmtList();
  if (id === 'codes') renderAdminCodeList();
}

/** quiet: Wiederherstellen nach dem Neuladen. Kein Tab-Sprung, kein Hinweis, kein Timeline-Eintrag. */
function openAdminPanel(quiet) {
  if (!NLSecurity.isAdmin()) return;
  quiet = quiet === true;
  state.adminPreview = false;
  document.getElementById('adminPanel')?.classList.add('visible');
  renderAdminCodeList();
  if (typeof nlSyncFirebaseSession === 'function') nlSyncFirebaseSession();
  if (!quiet) showToast('🛡️ Admin-Konsole aktiviert!');
  if (!quiet && typeof window.firebaseLogTimeline === 'function') {
    window.firebaseLogTimeline({
      name: state.name || '?',
      xp: 0,
      title: 'Admin-Panel geöffnet',
      label: 'Admin',
      type: 'admin_login'
    });
  }

  // Streak + Activity Displays
  _setEl('adminStreakDisplay', String(state.streakFactor || 0));
  _setEl('adminActivityDisplay', String(state.activityPos ?? 20));
  if (typeof nlAdminChanged === 'function') nlAdminChanged();
  if (!quiet) switchTab('admin', document.getElementById('adminTabBtn'));
}

function closeAdminPanel() {
  const personalLogin = NLSecurity.isAdmin() && !NLSecurity.adminProof();
  NLSecurity.lockAdmin();
  if (personalLogin && typeof nlSignOut === 'function') nlSignOut();
  else if (typeof nlSyncFirebaseSession === 'function') nlSyncFirebaseSession();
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
  document.getElementById('adminPanel')?.classList.remove('visible');
  state.adminPreview = false;
  if (typeof nlAdminChanged === 'function') nlAdminChanged();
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
  else state.activityPos = Math.max(0, Math.min(40, (state.activityPos ?? 20) + dir));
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

let _umSortKey = 'lastActiveAt';
let _umSortDir = -1; // -1 = absteigend
let _umUsersCache = [];
let _umUsersActivity = new Map();
let _umAccountNames = null;
let _umUsersRequest = 0;

function adminUsersDirect() {
  return typeof nlUsesDirectFirebase === 'function' && nlUsesDirectFirebase();
}

async function loadUserMgmtList() {
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
  const wrap = document.getElementById('userMgmtList');
  const count = document.getElementById('userMgmtCount');
  if (!wrap) return;
  const request = ++_umUsersRequest;
  const isCurrent = () => _umUsersRequest === request && NLSecurity.isAdmin() && !state.adminPreview;
  const direct = adminUsersDirect();
  wrap.innerHTML = '<p style="color:var(--text-muted);font-size:0.84rem">⏳ Lade Nutzer…</p>';
  const deadline = (work) => typeof nlNetworkDeadline === 'function' ? nlNetworkDeadline(work) : work;
  const board = async () => {
    if (!direct && typeof nlSyncFirebaseSession === 'function') await deadline(nlSyncFirebaseSession());
    if (typeof window.firebaseGetAllUsers !== 'function') throw new Error('Bestenliste nicht verbunden');
    return deadline(window.firebaseGetAllUsers());
  };
  const [scores, accounts, archive] = await Promise.allSettled([
    board(),
    direct ? null : deadline(accountNameSet()),
    direct ? null : boardArchive()
  ]);
  if (!isCurrent()) return;
  if (scores.status === 'rejected' && (direct || accounts.status === 'rejected')) {
    _umUsersCache = [];
    _umUsersActivity = new Map();
    _umAccountNames = null;
    if (count) count.textContent = 'Benutzer konnten nicht geladen werden.';
    wrap.textContent = 'Bitte versuche es erneut.';
    return;
  }
  const rows = new Map((scores.value || []).filter((entry) => entry?.name && !entry.isArchived && !entry.isInactive)
    .map((entry) => [entry.name, entry]));
  _umAccountNames = accounts.value || null;
  const archived = new Set((archive.value || []).map((entry) => entry.name));
  if (_umAccountNames) {
    for (const name of _umAccountNames) {
      if (archived.has(name)) continue;
      if (!rows.has(name) || rows.get(name).isTestUser) rows.set(name, { name, accountOnly: true });
    }
  }
  _umUsersCache = [...rows.values()];
  _umUsersActivity = new Map();
  if (count) count.textContent = `${_umUsersCache.length} Nutzer` +
    ([scores, accounts, archive].some((source) => source.status === 'rejected') ? ' · Liste möglicherweise unvollständig' : '');
  _renderUserMgmtTable();
  _fillVitrineDropdowns();
  const activity = await loadAdminRosterActivity(_umUsersCache, isCurrent);
  if (isCurrent() && activity.size) {
    _umUsersActivity = activity;
    _renderUserMgmtTable();
  }

  async function boardArchive() {
    if (typeof nlSyncFirebaseSession === 'function') await deadline(nlSyncFirebaseSession());
    if (typeof window.firebaseGetArchivUsers !== 'function') return [];
    return deadline(window.firebaseGetArchivUsers());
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
  if (!wrap || !NLSecurity.isAdmin() || state.adminPreview) return;

  const query = (document.getElementById('userMgmtSearch')?.value || '').trim().toLowerCase();
  const users = _umUsersCache.filter(
    (entry) => !query || String(entry.name || '').toLowerCase().includes(query)
  ).map((entry) => ({ ...entry, ...adminUserDates(entry, _umUsersActivity.get(entry.name)) }));
  if (!users.length) {
    wrap.textContent = query ? 'Keine passenden Nutzer gefunden.' : 'Keine Nutzer gefunden.';
    return;
  }
  const direct = adminUsersDirect();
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
      if (va == null || vb == null) return Number(va == null) - Number(vb == null);
      va = Number(va) || 0;
      vb = Number(vb) || 0;
    }
    return va < vb ? -dir : va > vb ? dir : 0;
  });

  const arrow = (k) => (k === key ? (dir > 0 ? '▲' : '▼') : '');
  const th = (k, label) =>
    `<th ${k === key ? `aria-sort="${dir > 0 ? 'ascending' : 'descending'}"` : ''}>
      <button type="button" class="admin-user-sort" onclick="_umSetSort('${k}')">${label} <span aria-hidden="true">${arrow(k)}</span></button></th>`;

  let html = `<div class="admin-user-table-wrap">
    <table class="lb-table admin-user-table">
      <thead><tr>
        ${th('name', 'Nickname')}
        ${th('module', 'Modul')}
        ${th('xp', 'XP')}
        <th>Konto</th>
        ${th('lastActiveAt', 'Zuletzt aktiv')}
        ${th('registeredAt', 'Erstanmeldung')}
        <th>Aktionen</th>
      </tr></thead><tbody>`;

  sorted.forEach((e) => {
    const isTest = e.isTestUser
      ? ' <span style="color:var(--warning);font-size:0.72rem">🧪</span>'
      : '';
    const userAttr = NLSecurity.esc(e.name || '');
    const nameCell = NLSecurity.esc(e.name || '?') + isTest;
    const modCell = NLSecurity.esc(e.module || '–');
    const xpCell = e.xp == null ? '–' : NLSecurity.num(e.xp, 0, 5000000, 0).toLocaleString('de-DE');
    const hasAccount = !e.isTestUser && (_umUsersActivity.has(e.name) || _umAccountNames?.has(e.name));
    const listOnly = e.isTestUser || (!direct && _umAccountNames && !hasAccount);
    const action = (fn, title, label, style, extraClass) =>
      '<button type="button" class="btn btn-sm ' +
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
      '<td style="text-align:left"><button type="button" class="timeline-user" data-user="' +
      userAttr +
      '" onclick="umOpenUserDetail(this.dataset.user)"' +
      ' style="font-weight:700;cursor:pointer;color:var(--cream)"' +
      ' title="Profil öffnen">' +
      nameCell +
      '</button></td>' +
      '<td>' +
      modCell +
      '</td>' +
      '<td><strong>' +
      xpCell +
      '</strong></td>' +
      '<td>' +
      (listOnly ? 'nur Liste' : hasAccount ? 'Konto' : 'Unbekannt') +
      '</td>' +
      '<td class="admin-user-date">' + adminUserDateLabel(e.lastActiveAt) + '</td>' +
      '<td class="admin-user-date">' + adminUserDateLabel(e.registeredAt) + '</td>' +
      '<td><div class="admin-user-actions">' +
      (e.accountOnly ? '' : action(
        'exportUserBackup',
        'Bestenlistendaten kopieren',
        '💾',
        'padding:3px 7px;font-size:0.70rem;background:rgba(59,130,246,0.12);border:1.5px solid rgba(59,130,246,0.6);color:#3b82f6'
      )) +
      ((!direct && listOnly) ? '' :
      action(
        'openAdminUser',
        'Verwalten',
        'Verwalten',
        'padding:3px 8px;font-size:0.72rem;background:rgba(201,168,76,0.15);border:1.5px solid var(--prestige-color);color:var(--prestige-color)'
      )) +
      (e.name === state.name || e.accountOnly ? ''
        : action(
        'setInactiveUser',
        'Bestenlisteneintrag archivieren',
        '📦',
        'padding:3px 7px;font-size:0.70rem;background:rgba(245,158,11,0.15);border:1.5px solid var(--warning);color:var(--warning)'
      ) +
      action(
        'deleteFirebaseUser',
        'Bestenlisteneintrag löschen',
        '🗑️',
        'padding:3px 8px;font-size:0.72rem',
        'btn-danger'
      )) +
      '</div></td>' +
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
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
  // Nutzerdaten aus Firebase laden
  let entry = (_umUsersCache || []).find((u) => u.name === name);
  if (!entry && typeof window.firebaseGetAllUsers === 'function') {
    const all = await window.firebaseGetAllUsers();
    entry = all.find((u) => u.name === name);
  }
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
  if (!entry || entry.accountOnly) {
    showToast('⚠️ Nutzerdaten nicht gefunden.');
    return;
  }
  try {
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(entry))));
    await navigator.clipboard.writeText(code);
    showToast(`✅ Bestenlistendaten von „${name}“ kopiert.`);
    // Auch im Export-Feld anzeigen (falls sichtbar)
    const exportEl = document.getElementById('exportCode');
    if (exportEl) exportEl.value = code;
  } catch (e) {
    // Fallback: im Export-Feld anzeigen
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(entry))));
    const exportEl = document.getElementById('exportCode');
    if (exportEl) {
      exportEl.value = code;
      showToast(`💾 Bestenlistendaten von „${name}“ im Exportfeld.`);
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
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
  if (name === state.name) {
    showToast('Den eigenen Bestenlisteneintrag löschst du hier nicht.');
    return;
  }
  if (!confirm(`Bestenlisteneintrag für „${name}“ wirklich löschen? Das Konto und der Spielstand bleiben erhalten.`)) return;
  try {
    const ref = firebase.database().ref('leaderboard/' + _fbKey(name));
    const current = (await ref.once('value')).val();
    if (current?.name !== name) throw new Error('NO_BOARD');
    const result = await ref.transaction((row) => row?.name === name && NLSecurity.isAdmin() && !state.adminPreview
      ? null : undefined, undefined, false);
    if (!result.committed) throw new Error('NO_BOARD');
    showToast(`🗑️ Bestenlisteneintrag für „${name}“ gelöscht.`);
    loadUserMgmtList();
  } catch (e) {
    showToast('⚠️ Löschen fehlgeschlagen');
  }
}

let _adminEditName = '';
let _adminUserBusy = false;
let _adminUserEditorRevision = 0;

function clearAdminUserEditor() {
  _adminUserEditorRevision++;
  _adminEditName = '';
  closeModal('adminUserEditorModal');
  for (const id of ['adminUserCurrentPin', 'adminUserNewPin', 'customRewardCode', 'customRewardTarget']) {
    const field = document.getElementById(id);
    if (field) field.value = '';
  }
  for (const id of ['adminUserResult', 'adminLegacyRewardResult', 'customRewardResult']) {
    const result = document.getElementById(id);
    if (result) result.textContent = '';
  }
  const copy = document.getElementById('customRewardCopy');
  if (copy) {
    copy.hidden = true;
    copy.onclick = null;
  }
}

function adminUserEditorCurrent(name, revision) {
  return _adminEditName === name && _adminUserEditorRevision === revision && NLSecurity.isAdmin() && !state.adminPreview;
}

function openAdminUser(name) {
  if (!NLSecurity.isAdmin() || state.adminPreview || !name) return;
  const entry = (_umUsersCache || []).find((user) => user.name === name);
  const direct = adminUsersDirect();
  _adminUserEditorRevision++;
  _adminEditName = name;
  openModal('adminUserEditorModal');
  const by = (id) => document.getElementById(id);
  const title = document.getElementById('adminUserEditorTitle');
  if (title) title.textContent = name;
  const nameInput = by('adminUserName');
  if (nameInput) {
    nameInput.value = name;
    nameInput.readOnly = direct;
  }
  const moduleInput = by('adminUserModule');
  const moduleName = entry?.moduleFull || entry?.module || '';
  if (moduleInput) {
    moduleInput.value = Object.hasOwn(MODULE_ABBR, moduleName) ? moduleName
      : Object.keys(MODULE_ABBR).find((key) => MODULE_ABBR[key] === moduleName) || '';
    const empty = moduleInput.querySelector('option[value=""]');
    if (empty) empty.textContent = direct ? 'Kein Modul hinterlegt' : 'Modul unverändert lassen';
  }
  const xp = by('adminUserXp');
  if (xp) xp.value = '';
  const now = by('adminUserXpNow');
  if (now) now.textContent = entry?.xp != null ? `${Number(entry.totalXP ?? entry.xp).toLocaleString('de-DE')} Gesamt-XP laut Liste` : 'Kein XP-Stand in der Bestenliste verfügbar.';
  const canEditBoard = typeof window.firebaseEditBoardUser === 'function';
  const canReplacePin = typeof window.firebaseReplaceDirectUserPin === 'function' && !entry?.isTestUser;
  const canCreateReward = typeof openCustomRewardCode === 'function' && !entry?.isTestUser;
  const note = by('adminUserDirectNote');
  if (note) {
    note.hidden = !direct;
    note.textContent = canEditBoard
      ? 'Modul und XP werden über den aktiven Bestenlisteneintrag übertragen. Der Nickname bleibt der Kontoschlüssel.'
      : 'Der Nickname ist der feste Kontoschlüssel. Modul- und XP-Korrekturen sind in diesem Browsermodus derzeit nicht verfügbar.';
  }
  const rewardPanel = by('adminUserRewardPanel');
  if (rewardPanel) rewardPanel.hidden = !direct || !canCreateReward;
  const pinFields = by('adminUserCurrentPinField');
  if (pinFields) pinFields.hidden = !direct || !canReplacePin;
  for (const id of ['adminUserCurrentPin', 'adminUserNewPin']) {
    const field = by(id);
    if (field) {
      field.value = '';
      field.disabled = !direct || !canReplacePin;
    }
  }
  const pinHelp = by('adminUserPinHelp');
  if (pinHelp) pinHelp.textContent = direct
    ? canReplacePin ? 'Für das verschlüsselte Browserkonto ist die bisherige PIN erforderlich.' : 'PIN-Änderung für dieses Profil nicht verfügbar.'
    : 'Ersetzt die bisherige PIN des Kontos und beendet seine bisherigen Sitzungen.';
  const pinButton = by('adminUserPinReset');
  if (pinButton) {
    pinButton.disabled = direct && !canReplacePin;
    pinButton.textContent = direct ? 'PIN ändern' : 'PIN zurücksetzen';
  }
  for (const id of ['adminUserProfileSave', 'adminUserXpSave']) {
    const button = by(id);
    if (button) button.disabled = direct && !canEditBoard;
  }
  const rewardButton = by('adminUserRewardCreate');
  if (rewardButton) rewardButton.disabled = !canCreateReward;
  const rewardHelp = by('adminUserRewardHelp');
  if (rewardHelp) rewardHelp.textContent = direct ? 'XP, Kohle oder einen persönlichen Zeit-Boost vergeben.'
    : 'Erstellt einen XP-Einmalcode für dieses Konto.';
  if (direct && canCreateReward && typeof nlLoadCustomRewardHistory === 'function') nlLoadCustomRewardHistory(name);
  const result = by('adminUserResult');
  if (result) result.textContent = '';
}

async function adminUserRequest(body) {
  if (!NLSecurity.isAdmin() || state.adminPreview) throw Object.assign(new Error('ADMIN'), { code: 'ADMIN' });
  if (adminUsersDirect()) {
    if (body.nextName || body.makeCode) throw Object.assign(new Error('UNSUPPORTED'), { code: 'UNSUPPORTED' });
    const handler = body.resetPin ? window.firebaseReplaceDirectUserPin : window.firebaseEditBoardUser;
    if (typeof handler !== 'function') throw Object.assign(new Error('UNSUPPORTED'), { code: 'UNSUPPORTED' });
    return body.resetPin ? handler(body.name, body.currentPin, body.newPin) : handler(body);
  }
  return kioskAdminApi('/api/admin/users', 'POST', body);
}

async function mirrorLeaderboardUser(previous, data, changes) {
  if (typeof firebase === 'undefined' || !firebase.database) return;
  const db = firebase.database();
  const before = 'leaderboard/' + _fbKey(previous);
  const after = 'leaderboard/' + _fbKey(data.name);
  const ref = db.ref(before);
  const current = (await ref.once('value')).val();
  if (!current || current.name !== previous || current.isTestUser || current.isArchived || current.isInactive) return;
  const update = {};
  if (changes.module && data.module) {
    update.moduleFull = data.module;
    update.module = getModuleAbbr(data.module);
  }
  if (changes.xpDelta !== undefined) {
    update.xp = data.xp;
    update.totalXP = data.totalXP ?? data.xp;
    update.rank = adminUserRank(update.xp, current.gender);
  }
  if (before === after) {
    if (data.name !== previous) update.name = data.name;
    if (!Object.keys(update).length) return;
    // Keep an opted-out/deleted row deleted, even if it vanished during the account request.
    await ref.transaction((row) => row?.name === previous && !row.isArchived && !row.isInactive && !row.isTestUser
      ? { ...row, ...update } : undefined, undefined, false);
  } else {
    await adminCheckRenameDestination(previous, data.name);
    await db.ref().update({ [before]: null, [after]: { ...current, ...update, name: data.name } });
  }
}

async function adminCheckRenameDestination(previous, name) {
  const db = firebase.database();
  const key = _fbKey(name);
  const paths = ['archiv/' + key];
  if (key !== _fbKey(previous)) paths.push('leaderboard/' + key);
  const targets = await Promise.all(paths.map((path) => db.ref(path).once('value')));
  if (targets.some((snapshot) => snapshot.val()?.name)) throw Object.assign(new Error('NAME_TAKEN'), { code: 'NAME_TAKEN' });
}

async function adminSaveUser(section) {
  if (!NLSecurity.isAdmin() || state.adminPreview || !_adminEditName || _adminUserBusy) return;
  const name = _adminEditName;
  const revision = _adminUserEditorRevision;
  const direct = adminUsersDirect();
  const nextName = (document.getElementById('adminUserName')?.value || '').trim();
  const moduleName = document.getElementById('adminUserModule')?.value || '';
  const xp = document.getElementById('adminUserXp');
  const result = document.getElementById('adminUserResult');
  const body = { name };
  if (section === 'xp') {
    const delta = Number(xp?.value);
    if (!Number.isInteger(delta) || !delta || Math.abs(delta) > 5_000_000) {
      result.textContent = 'Trage eine ganze XP-Zahl von −5.000.000 bis 5.000.000 ein, außer null.';
      xp?.focus();
      return;
    }
    body.xpDelta = delta;
  } else {
    if (direct && nextName !== name) {
      result.textContent = 'Der Nickname kann im Browsermodus nicht geändert werden.';
      return;
    }
    if (!nextName || (!direct && nextName !== name && NLSecurity.cleanName(nextName) !== nextName)) {
      result.textContent = 'Gib einen gültigen Nickname ein (höchstens 40 Zeichen).';
      return;
    }
    if (nextName !== name) body.nextName = nextName;
    if (direct || moduleName) body.module = moduleName;
    if (Object.keys(body).length === 1) {
      result.textContent = 'Keine Änderungen ausgewählt.';
      return;
    }
  }
  _adminUserBusy = true;
  result.textContent = 'Wird gespeichert …';
  try {
    if (body.nextName) await adminCheckRenameDestination(name, body.nextName);
    if (!adminUserEditorCurrent(name, revision)) return;
    const data = await adminUserRequest(body);
    let mirrored = true;
    if (!direct) {
      try { await mirrorLeaderboardUser(name, data, body); } catch { mirrored = false; }
    }
    if (adminUserEditorCurrent(name, revision)) {
      _adminEditName = data.name;
      document.getElementById('adminUserEditorTitle').textContent = data.name;
      document.getElementById('adminUserXpNow').textContent = `${Number(data.totalXP ?? data.xp).toLocaleString('de-DE')} Gesamt-XP`;
      if (section === 'xp') xp.value = '';
      result.textContent = (direct ? 'Bestenlisteneintrag gespeichert.' : section === 'xp' ? 'XP-Korrektur gespeichert.' : 'Profil gespeichert.') +
        (mirrored ? '' : ' Der Bestenlisteneintrag konnte nicht aktualisiert werden.');
    }
    if (NLSecurity.isAdmin() && !state.adminPreview) {
      loadUserMgmtList();
      refreshAccountNames();
    }
  } catch (error) {
    if (adminUserEditorCurrent(name, revision)) result.textContent = ({
      NAME_TAKEN: 'Dieser Nickname ist schon vergeben.',
      NO_BOARD: 'Dieser Bestenlisteneintrag ist nicht mehr aktiv.',
      NO_ACCOUNT: 'Für diesen Nickname wurde kein Konto gefunden.',
      UNSUPPORTED: 'Die Änderung ist in diesem Modus nicht verfügbar.',
      PERMISSION_DENIED: 'Firebase hat die Änderung nicht erlaubt.'
    })[String(error.code || '').toUpperCase()] || 'Speichern fehlgeschlagen.';
  } finally {
    _adminUserBusy = false;
  }
}

async function adminResetUserPin() {
  if (!NLSecurity.isAdmin() || state.adminPreview || !_adminEditName || _adminUserBusy) return;
  const name = _adminEditName;
  const revision = _adminUserEditorRevision;
  const direct = adminUsersDirect();
  const field = document.getElementById('adminUserCurrentPin');
  const newField = document.getElementById('adminUserNewPin');
  const currentPin = direct ? field?.value.trim() : '';
  const newPin = direct ? newField?.value.trim() : '';
  const result = document.getElementById('adminUserResult');
  if (direct && !/^\d{4,8}$/.test(currentPin)) {
    result.textContent = 'Gib die bisherige PIN mit 4 bis 8 Ziffern ein.';
    field?.focus();
    return;
  }
  if (direct && (!/^\d{4,8}$/.test(newPin) || newPin === currentPin)) {
    result.textContent = 'Gib eine andere neue PIN mit 4 bis 8 Ziffern ein.';
    newField?.focus();
    return;
  }
  if (!confirm(`PIN für „${name}“ wirklich ersetzen?`)) return;
  if (direct) field.value = newField.value = '';
  _adminUserBusy = true;
  result.textContent = 'Wird gespeichert …';
  try {
    const data = await adminUserRequest({ name, resetPin: true, ...(direct ? { currentPin, newPin } : {}) });
    if (adminUserEditorCurrent(name, revision) && !document.getElementById('adminUserEditorModal')?.classList.contains('hidden')) {
      result.textContent = direct ? 'PIN geändert.' : `Neue PIN für ${data.name}: ${data.pin}`;
    }
  } catch (error) {
    if (adminUserEditorCurrent(name, revision)) result.textContent = ({
      PIN_WRONG: 'Die bisherige PIN stimmt nicht.',
      NO_ACCOUNT: 'Für diesen Nickname wurde kein PIN-Konto gefunden.',
      UNSUPPORTED: 'Die PIN-Änderung ist in diesem Modus nicht verfügbar.',
      PERMISSION_DENIED: 'Firebase hat die Änderung nicht erlaubt.'
    })[String(error.code || '').toUpperCase()] || 'Die PIN konnte nicht geändert werden.';
  } finally {
    _adminUserBusy = false;
  }
}

async function adminMakeUserCode() {
  if (!NLSecurity.isAdmin() || state.adminPreview || !_adminEditName || _adminUserBusy || adminUsersDirect()) return;
  const name = _adminEditName;
  const revision = _adminUserEditorRevision;
  const result = document.getElementById('adminLegacyRewardResult');
  const codeXp = Number(document.getElementById('adminUserCodeXp')?.value);
  if (!Number.isInteger(codeXp) || codeXp < 1 || codeXp > 5000) {
    result.textContent = 'Trage zwischen 1 und 5.000 XP ein.';
    return;
  }
  _adminUserBusy = true;
  result.textContent = 'Wird gespeichert …';
  try {
    const data = await adminUserRequest({ name, makeCode: true, codeXp });
    if (adminUserEditorCurrent(name, revision) && !document.getElementById('adminCustomRewardModal')?.classList.contains('hidden')) {
      result.textContent = `Code für ${data.name}: ${data.code} (${codeXp} XP).`;
    }
  } catch (error) {
    if (adminUserEditorCurrent(name, revision)) result.textContent = error.code === 'NO_ACCOUNT'
      ? 'Für diesen Nickname wurde kein Konto gefunden.' : 'Der Code konnte nicht erzeugt werden.';
  } finally {
    _adminUserBusy = false;
  }
}

async function setInactiveUser(name) {
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
  if (name === state.name) {
    showToast('Das eigene Konto archivierst du hier nicht.');
    return;
  }
  if (
    !confirm(
      `Bestenlisteneintrag für „${name}“ archivieren? Das Konto bleibt erhalten. Du kannst den Eintrag im Archiv reaktivieren.`
    )
  )
    return;
  try {
    await moveAdminBoardEntry(name, true);
    showToast(`📦 ${name} archiviert`);
    loadUserMgmtList();
    if (!document.getElementById('archivSection')?.hidden) loadArchivList();
  } catch (e) {
    showToast('⚠️ Fehler: ' + e.message);
  }
}

async function reactivateUser(name) {
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
  if (
    !confirm(`„${name}" reaktivieren?\n\nDer Account erscheint wieder in der aktiven Bestenliste.`)
  )
    return;
  try {
    await moveAdminBoardEntry(name, false);
    showToast(`✅ ${name} reaktiviert`);
    loadUserMgmtList();
    loadArchivList();
  } catch (e) {
    showToast('⚠️ Fehler: ' + e.message);
  }
}

async function moveAdminBoardEntry(name, archive) {
  const db = firebase.database();
  const key = _fbKey(name);
  const from = (archive ? 'leaderboard/' : 'archiv/') + key;
  const to = (archive ? 'archiv/' : 'leaderboard/') + key;
  const [source, target] = await Promise.all([db.ref(from).once('value'), db.ref(to).once('value')]);
  if (!NLSecurity.isAdmin() || state.adminPreview) throw new Error('Adminansicht nicht aktiv.');
  const row = source.val();
  if (row?.name !== name) throw new Error('Bestenlisteneintrag nicht gefunden.');
  if (target.val()) throw new Error('Am Ziel existiert bereits ein Eintrag.');
  const { isInactive, isArchived, inactiveSince, ...profile } = row;
  await db.ref().update({ [from]: null, [to]: archive ? { ...profile, isInactive: true, inactiveSince: Date.now() } : profile });
}

function toggleArchivSection() {
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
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
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
  const wrap = document.getElementById('archivList');
  if (!wrap || typeof window.firebaseGetArchivUsers !== 'function') return;
  try {
    const users = await window.firebaseGetArchivUsers();
    if (!NLSecurity.isAdmin() || state.adminPreview) return;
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
  if (!NLSecurity.isAdmin() || state.adminPreview) return;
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
    state.usedCodes = state.usedCodes.filter((c) => {
      const used = typeof c === 'string' ? c : c.hash;
      return used !== codeEntry.hash && used !== codeEntry.baseHash;
    });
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
  if (name && typeof accountSaveKey === 'function') localStorage.removeItem(accountSaveKey(name));
  localStorage.removeItem('nlChallengePool');
  // Danach startet der Wizard für jemand Neues: Adminrechte nicht mitgeben.
  NLSecurity.lockAdmin();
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
      activityHistoryThrough: p.activityHistoryThrough || null,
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
      totalKohleSpent: p.totalKohleSpent || 0,
      x: p.x && typeof p.x === 'object' && !Array.isArray(p.x) ? p.x : {}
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
  const alreadyOnCodes = document.getElementById('tab-code')?.classList.contains('active');
  switchTab('code', document.getElementById('codesTabBtn'));
  window.scrollTo(0, 0);
  state.cookieClickCount = (state.cookieClickCount || 0) + 1;
  state.totalClickCount = (state.totalClickCount || 0) + 1;

  const spurnase = EASTER_BADGES.find((b) => b.id === 'spurnase');
  const bereitsFreigeschaltet =
    spurnase && state.unlockedBadges.some((b) => b.name === spurnase.name);

  if (bereitsFreigeschaltet) {
    if (alreadyOnCodes) fireSmallConfetti();
    saveState();
  } else {
    // Erstmalig: Badge + XP + Popup
    _unlockEasterBadge('spurnase', null);
  }
}
