const { createRequire } = require('module');
const requireCjs = require;
const { BY_ID, DEFAULT_AVATAR } = requireCjs('../server/catalog');

async function main() {
  const { Style, Avatar } = await import('@dicebear/core');
  const definition = (await import('@dicebear/styles/avataaars.json', { with: { type: 'json' } })).default;
  const style = new Style(definition);
  function build(over) {
    const look = { ...DEFAULT_AVATAR, seed: 'nl-aaaaaaaaaaaaaaaa', ...over };
    const options = {
      seed: look.seed,
      size: 160,
      idRandomization: false,
      backgroundColorFill: 'solid',
      clothesGraphicProbability: 0
    };
    for (const slot of [
      'skinColor',
      'hairColor',
      'eyes',
      'eyebrows',
      'mouth',
      'beardStyle',
      'beardColor',
      'clothes',
      'clothesColor',
      'glasses',
      'backgroundColor',
      'headwearColor'
    ]) {
      const spec = BY_ID[look[slot]] && BY_ID[look[slot]].render;
      if (spec) Object.assign(options, spec);
    }
    const hat = BY_ID[look.headwearStyle].render;
    const hair = BY_ID[look.hairStyle].render;
    if (hat.topVariant) Object.assign(options, hat);
    else Object.assign(options, hair);
    return new Avatar(style, options).toJSON().options;
  }
  const bob = build({ hairStyle: 'hair-bob' });
  console.log(Object.keys(bob).join(', '));
  console.log('topVariant', bob.topVariant, 'top', bob.top);
}
main();
