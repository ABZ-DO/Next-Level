const fs = require('fs');
const file = __dirname + '/../js/firebase-api.js';
const src = fs.readFileSync(file, 'utf8');
const from = src.indexOf('/** ABZ-Box: Datum als yyyy-mm-dd');
const to = src.indexOf('/** Admin: Test-User in RTDB anlegen */');
if (from < 0 || to < 0 || to < from) throw new Error('Marken nicht gefunden');
const cut = src.slice(from, to);
fs.writeFileSync(file, src.slice(0, from) + src.slice(to), 'utf8');
console.log('entfernt:', [...cut.matchAll(/window\.(\w+) =/g)].map((m) => m[1]).join(', '));
