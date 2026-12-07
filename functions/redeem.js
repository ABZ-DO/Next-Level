/**
 * Reine Hilfen für eine spätere serverseitige Code-Einlösung.
 * Dieses Modul wird vom Client nicht geladen.
 */
function keyForName(name) {
  return (
    String(name || '')
      .replace(/[.#$[\]/\u0000-\u001F\u007F]/g, '_')
      .slice(0, 80) || '_leer'
  );
}

function collidingNames(names) {
  const groups = new Map();
  for (const name of names) {
    const key = keyForName(name);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(name);
  }
  return [...groups.values()].filter((group) => new Set(group).size > 1);
}

function redeemCode(input) {
  const code = String(input.code || '');
  const hash = input.hash;
  const used = new Set(input.used || []);
  if (!code || typeof hash !== 'string') return { ok: false, reason: 'invalid' };
  if (used.has(hash)) return { ok: false, reason: 'duplicate' };
  const found = (input.catalog || []).find((item) => item.hash === hash);
  if (!found) return { ok: false, reason: 'unknown' };
  const xp = Number(found.xp);
  if (!Number.isInteger(xp) || xp < 0 || xp > 100000) return { ok: false, reason: 'reward' };
  return { ok: true, hash, xp, kohle: Math.floor(xp / 10) };
}

module.exports = { keyForName, collidingNames, redeemCode };
