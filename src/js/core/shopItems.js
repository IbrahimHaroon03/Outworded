// The shop: what's for sale, and how coins are earned. The app and the program on Cloudflare both use this, so prices always agree.
// An item's ID is saved on phones, so it can't change. `name` and `price` can.

export const KINDS = { tiles: 'Tiles', card: 'Name card', effect: 'Win effect' };
export const KIND_NAMES = { tiles: 'Tiles', card: 'Name cards', effect: 'Win effects' };

export const ITEMS = [
  ['wood', 'tiles', 'Wood', 300],
  ['stone', 'tiles', 'Stone', 300],
  ['chalk', 'tiles', 'Chalkboard', 350],
  ['candy', 'tiles', 'Candy', 450],
  ['ice', 'tiles', 'Ice', 450],
  ['neon', 'tiles', 'Neon', 600],
  ['sunset', 'card', 'Sunset', 250],
  ['waves', 'card', 'Waves', 250],
  ['forest', 'card', 'Forest', 250],
  ['night', 'card', 'Night sky', 350],
  ['honey', 'card', 'Honeycomb', 350],
  ['lava', 'card', 'Lava', 400],
  ['snow', 'effect', 'Snowfall', 500],
  ['leaves', 'effect', 'Autumn leaves', 500],
  ['balloons', 'effect', 'Balloons', 600],
  ['gold', 'effect', 'Gold rain', 700],
  ['fireworks', 'effect', 'Fireworks', 800],
].map(([id, kind, name, price]) => ({ id, kind, name, price }));

export const itemById = id => ITEMS.find(item => item.id === id);
/** The ID if it's a real item of this kind, or ''. */
export const itemOf = (kind, id) => (itemById(id)?.kind === kind ? id : '');

/** Coins for each thing. */
export const EARN = { round: 5, win: 5, daily: 15, streak: 50, level: 50 };
export const STREAK_DAYS = 7;
/** Rounds on your own need this many words, or finishing straight away over and over would be the quickest way to earn. */
export const WORDS_ALONE = 3;
