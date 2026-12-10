/**
 * Adminnachweis für den Kontoserver.
 * Der Browser schickt den Sitzungsmerker, den js/security.js beim Eingeben des Admin-Codes anlegt.
 * Geprüft wird gegen dieselben Abdrücke wie im Browser. Sie werden aus js/security.js gelesen,
 * damit ein geänderter Admin-Code nur an einer Stelle steht. Klartext liegt hier nirgends.
 */
const fs = require('fs');
const path = require('path');
const { createHash, timingSafeEqual } = require('crypto');

function readKeepHashes(file, { superOnly = false } = {}) {
  const source = file || path.resolve(__dirname, '..', 'js', 'security.js');
  try {
    const text = fs.readFileSync(source, 'utf8');
    return [...text.matchAll(/const (ADMIN|SUPER)_KEEP = '([0-9a-f]{64})'/g)]
      .filter((hit) => !superOnly || hit[1] === 'SUPER').map((hit) => hit[2]);
  } catch (error) {
    // Ohne lesbare Abdrücke gibt es keinen Adminzugang. Das ist die sichere Seite.
    return [];
  }
}

function proofMatches(token, hashes) {
  if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) return false;
  const digest = createHash('sha256').update(token, 'utf8').digest();
  return (hashes || []).some((hash) => {
    if (!/^[0-9a-f]{64}$/.test(hash)) return false;
    return timingSafeEqual(digest, Buffer.from(hash, 'hex'));
  });
}

module.exports = { readKeepHashes, proofMatches };
