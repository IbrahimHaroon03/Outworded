// The shop: what's for sale, and how coins are earned. The app and the program on Cloudflare both use this, so prices always agree.
// An item's ID is saved on phones, so it can't change. `name` and `price` can.

export const KINDS = {
  tiles: 'Tiles',
  line: 'Line',
  card: 'Name card',
  effect: 'Win effect',
  music: 'Music pack',
};
export const KIND_NAMES = {
  tiles: 'Tiles',
  line: 'Lines',
  card: 'Name cards',
  effect: 'Win effects',
  music: 'Music',
};

const ORDER = Object.keys(KINDS);

/** An animated line is owned as its line's ID with this after it. It comes with the still one, and costs this many times as much. */
export const ANIMATED = '+';
const TIMES_AS_MUCH = 2;

/** By kind, the cheapest first. `moves` is for animated ones: a name card always moves, and a line comes both ways. */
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
  ['dotted', 'line', 'Dots', 200, true],
  ['rope', 'line', 'Rope', 250],
  ['road', 'line', 'Road', 300],
  ['ripple', 'line', 'Ripple', 300, true],
  ['goldline', 'line', 'Gold', 400, true],
  ['frost', 'line', 'Frost', 400, true],
  ['cane', 'line', 'Candy cane', 400, true],
  ['laser', 'line', 'Laser', 450, true],
  ['flame', 'line', 'Flame', 500, true],
  ['zigzag', 'line', 'Lightning', 500, true],
  ['rainbow', 'line', 'Rainbow', 600, true],
  ['sparks', 'line', 'Sparks', 600, true],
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
  ['tide', 'card', 'Rolling sea', 700, true],
  ['rain', 'card', 'Rainstorm', 700, true],
  ['snowy', 'card', 'Snowy hills', 700, true],
  ['embers', 'card', 'Embers', 800, true],
  ['sky', 'card', 'Hot air balloons', 800, true],
  ['tank', 'card', 'Fish tank', 900, true],
  ['warp', 'card', 'Space flight', 900, true],
  ['drive', 'card', 'Night drive', 1000, true],
  ['shine', 'card', 'Liquid gold', 1200, true],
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
  ['arcade', 'music', 'Arcade', 800],
  ['jazz', 'music', 'Jazz café', 800],
  ['medieval', 'music', 'Medieval', 800],
  ['island', 'music', 'Island', 800],
  ['synth', 'music', 'Night synth', 900],
]
  .map(([id, kind, name, price, moves = false]) => ({ id, kind, name, price, moves }))
  .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.price - b.price);

export const comesBothWays = item => item.kind === 'line' && item.moves;
/** What someone pays for this ID, or null if it isn't for sale. If they have the still one, the animated one is just the rest. */
export function priceOf(id, owned = []) {
  const isAnimated = id.endsWith(ANIMATED);
  const item = itemById(isAnimated ? id.slice(0, -1) : id);
  if (!item || (isAnimated && !comesBothWays(item))) return null;
  if (!isAnimated) return item.price;
  return item.price * TIMES_AS_MUCH - (owned.includes(item.id) ? item.price : 0);
}

export const itemById = id => ITEMS.find(item => item.id === id);
/** The ID if it's a real item of this kind, or ''. */
export const itemOf = (kind, id) => (itemById(id)?.kind === kind ? id : '');

/** Coins for each thing. */
export const EARN = { round: 5, win: 5, daily: 15, streak: 50, level: 10 };
export const STREAK_DAYS = 7;
/** Rounds on your own need this many words, or finishing straight away over and over would be the quickest way to earn. */
export const WORDS_ALONE = 3;
