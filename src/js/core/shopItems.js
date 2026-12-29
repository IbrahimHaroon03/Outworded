// The shop: what's for sale, and how coins are earned. The app and the program on Cloudflare both use this, so prices always agree.
// An item's ID is saved on phones, so it can't change. `name` and `price` can.

export const KINDS = { tiles: 'Tiles', card: 'Name card', effect: 'Win effect' };
export const KIND_NAMES = { tiles: 'Tiles', card: 'Name cards', effect: 'Win effects' };

const ORDER = Object.keys(KINDS);

/** By kind, the cheapest first. */
export const ITEMS = [
  ['wood', 'tiles', 'Wood', 300],
  ['stone', 'tiles', 'Stone', 300],
  ['chalk', 'tiles', 'Chalkboard', 350],
  ['candy', 'tiles', 'Candy', 450],
  ['ice', 'tiles', 'Ice', 450],
  ['news', 'tiles', 'Newspaper', 300],
  ['brick', 'tiles', 'Brick', 300],
  ['denim', 'tiles', 'Denim', 350],
  ['grass', 'tiles', 'Grass', 350],
  ['marble', 'tiles', 'Marble', 450],
  ['royal', 'tiles', 'Royal', 600],
  ['galaxy', 'tiles', 'Galaxy', 600],
  ['magma', 'tiles', 'Magma', 600],
  ['neon', 'tiles', 'Neon', 600],
  ['sunset', 'card', 'Sunset', 250],
  ['waves', 'card', 'Waves', 250],
  ['forest', 'card', 'Forest', 250],
  ['night', 'card', 'Night sky', 350],
  ['honey', 'card', 'Honeycomb', 350],
  ['lava', 'card', 'Lava', 400],
  ['beach', 'card', 'Beach', 250],
  ['peaks', 'card', 'Mountains', 250],
  ['race', 'card', 'Finish line', 300],
  ['blossom', 'card', 'Cherry blossom', 350],
  ['city', 'card', 'City at night', 350],
  ['reef', 'card', 'Under the sea', 400],
  ['aurora', 'card', 'Northern lights', 400],
  ['crown', 'card', 'Crowns', 600],
  ['snow', 'effect', 'Snowfall', 500],
  ['leaves', 'effect', 'Autumn leaves', 500],
  ['balloons', 'effect', 'Balloons', 600],
  ['gold', 'effect', 'Gold rain', 700],
  ['fireworks', 'effect', 'Fireworks', 800],
  ['petals', 'effect', 'Rose petals', 500],
  ['bubbles', 'effect', 'Bubbles', 500],
  ['stars', 'effect', 'Falling stars', 600],
  ['planes', 'effect', 'Paper planes', 600],
  ['butterflies', 'effect', 'Butterflies', 700],
  ['lanterns', 'effect', 'Lanterns', 700],
]
  .map(([id, kind, name, price]) => ({ id, kind, name, price }))
  .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.price - b.price);

export const itemById = id => ITEMS.find(item => item.id === id);
/** The ID if it's a real item of this kind, or ''. */
export const itemOf = (kind, id) => (itemById(id)?.kind === kind ? id : '');

/** Coins for each thing. */
export const EARN = { round: 5, win: 5, daily: 15, streak: 50, level: 50 };
export const STREAK_DAYS = 7;
/** Rounds on your own need this many words, or finishing straight away over and over would be the quickest way to earn. */
export const WORDS_ALONE = 3;
