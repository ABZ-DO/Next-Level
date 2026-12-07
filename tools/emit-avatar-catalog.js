const fs = require('fs');
const path = require('path');
const { ITEMS } = require('../server/catalog');
const map = {};
ITEMS.forEach((item) => {
  map[item.id] = item.render;
});
const target = path.join(__dirname, '..', 'js', 'avatar-catalog.js');
fs.writeFileSync(
  target,
  '/** Erzeugt von tools/emit-avatar-catalog.js aus server/catalog.js. */\nconst NL_AVATAR_RENDER = ' +
    JSON.stringify(map) +
    ';\n',
  'utf8'
);
console.log('avatar-catalog.js', Object.keys(map).length);
