const { createHash } = require('node:crypto');

// Diese Werte gehören nicht ins Browser-Bundle. Bestehende, nur als Hash
// bekannte Codes behalten ihren bisherigen Hash, bis ein Admin sie ergänzt.
const BUILT_IN = {
  b_23b51a2c71130c4a: 'WORKSHOP-TOP',
  b_14a98fc275811654: 'SICHER IST SICHER',
  b_e4cc394642e4f715: 'DSGVOHA',
  b_7e472cab1b843e1b: 'ROLLEVORWAERTS',
  b_54971f9f1dbc4342: 'GESCHAFFT',
  b_3ac4bc3cafb2f028: 'livingonaprayer',
  b_44093600f9dd4a16: 'Adios',
  b_ba565a1e75933020: 'IchGebeCodesNiemalsAnAndereWeiter',
  b_a62fb0f43a69ac4d: 'GUTESHERZ',
  b_cf0817b538273a39: 'Die5Ringe',
  b_f3e70d7f1938386f: '0PROBLEM',
  b_c005b972c2ef993c: 'MJAMMJAM',
  b_d3fd1199ceff2988: 'i-B-DAY',
  b_95c1d6fbb9bfa46f: 'KOHLEKOHLEKOHLE',
  b_eea1ccfbdcc515be: 'BUGFIX',
  b_eef19d7062c18c87: 'Rekrut',
  b_dc3db299a1fde345: 'OLYMP1',
  b_4466aadd0339b824: 'GRANDIOS2',
  b_d36eb40e2047e10d: 'MEGA3',
  b_a8b558cf89293672: 'FACKELLAUF',
  // Alte Test-Abzeichen im Admin-Editor, keine Anmeldecodes.
  b_6b86b273ff34fce1: '1',
  b_d4735e3a265e16ee: '2',
  b_4e07408562bedb8b: '3',
  b_4b227777d4dd1fc6: '4',
  b_ef2d127de37b942b: '5',
  b_e7f6c011776e8db7: '6',
  b_7902699be42c8a8e: '7',
  b_2c624232cdd22177: '8',
  b_19581e27de7ced00: '9',
  b_4a44dc15364204a8: '10',
  b_freiwillig: 'ZUSATZAUFGABE',
  b_freiwillig5: 'FUENFZUSATZAUFGABEN',
  b_homeoffice: 'HEIMVORTEIL',
  b_hochecker: 'HOCHECKER',
  b_selfie: 'ERINNERUNGSSELFIE',
  b_toilette: 'STILLESOERTCHEN'
};

function badgeDefaults(extra = process.env.NL_BADGE_PERMACODES) {
  const permacodes = { ...BUILT_IN };
  if (extra) {
    try {
      for (const [id, code] of Object.entries(typeof extra === 'string' ? JSON.parse(extra) : extra)) {
        if (/^b_[a-z0-9_-]{1,60}$/i.test(id) && typeof code === 'string' && code.trim() &&
            code.length <= 64 && !/[\u0000-\u001f<>]/.test(code)) permacodes[id] = code.trim();
      }
    } catch {
      console.warn('NL_BADGE_PERMACODES muss ein JSON-Objekt mit Abzeichen-ID und Code sein.');
    }
  }
  const hashes = Object.fromEntries(Object.entries(permacodes).map(([id, code]) =>
    [id, createHash('sha256').update(code).digest('hex')]));
  return { permacodes, hashes };
}

module.exports = { badgeDefaults };
