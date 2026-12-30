// The shop: what's for sale, and how coins are earned. The app and the program on Cloudflare both use this, so prices always agree.
// An item's ID is saved on phones, so it can't change. Its name and tier can.

import { TIER_ORDER, TIERS } from './tiers.js';

export const KINDS = {
  tiles: 'Tiles',
  line: 'Line',
  avatar: 'Avatar',
  title: 'Title',
  border: 'Border',
  card: 'Name card',
  effect: 'Win effect',
  music: 'Music pack',
};
export const KIND_NAMES = {
  tiles: 'Tiles',
  line: 'Lines',
  avatar: 'Avatars',
  title: 'Titles',
  border: 'Borders',
  card: 'Name cards',
  effect: 'Win effects',
  music: 'Music',
};

const ASSASSINS =
  'Shadow,Crimson hood,Golden mask,Bone face,Plague doctor,Cracked mask,Scout,One-eyed rogue,Crossed daggers,Poison,Throwing star,Smoke bomb';
const PIRATES =
  'Blackbeard,Red bandana,Ginger pirate,Skeleton captain,Gold tooth,Captain with a feather,Deckhand,Ghost captain,Treasure chest,Skull and crossbones,Compass,Ship’s wheel';
const MAGIC =
  'Wizard,Witch,Fire mage,Dark sorcerer,Apprentice,Elf,Ice queen,Goblin,Crystal ball,Spell book,Potion,Cauldron';
const KNIGHTS =
  'Red plume knight,Black knight,Gold knight,King,Green plume knight,Winged knight,Chain mail knight,Purple plume knight,Spiked knight,Shield and swords';
const NINJAS =
  'Blue ninja,Red ninja,Straw hat ninja,Red samurai,Masked ninja,Black ninja,Green ninja,Black samurai,Swordsman,Shuriken';
const VIKINGS =
  'Red-bearded Viking,Viking with plaits,Viking with an eyepatch,Viking in furs,Viking in chain mail,Red-haired Viking,Viking with a braided beard,Dark-helmeted Viking,Shield and axes,War hammer';
/** @param {number} firstThing  from this one on they're things, which are common. The ones before are characters, which are rare. */
const forSale = (letter, names, firstThing) =>
  names.split(',').map((name, i) => [letter + (i + 1), 'avatar', name, i + 1 < firstThing ? 'rare' : 'common']);
/** The avatars in the shop by theme, as the letter their IDs start with, if any, and the ones that move. */
const THEMED = {
  Assassins: ['a', 'blade'],
  Knights: ['k'],
  'Ninjas and samurai': ['n', 'ninja'],
  Pirates: ['r', 'galleon', 'kraken'],
  Vikings: ['v'],
  Magic: ['m', 'lamp', 'archmage'],
  Creatures: ['', 'ghost', 'bowl', 'drake'],
};
export const AVATAR_THEMES = Object.keys(THEMED);
export const avatarTheme = id =>
  AVATAR_THEMES.find(theme => THEMED[theme].includes(/^[a-z]\d+$/.test(id) ? id[0] : id));

/** By ID: [title, colour of its tag]. Instead of a colour, rare ones have a pattern (still-…) and ones that move have how. They're in
 * 12-looks.css, 17-rewards.css, 20-tiers.css and 21-more-rewards.css. */
export const TITLES = {
  'beginners-luck': ['Beginner’s Luck', '#a8e05f'],
  'vowel-thief': ['Vowel Thief', '#ff9ad8'],
  'sore-loser': ['Sore Loser', '#ff8a70'],
  'speed-swiper': ['Speed Swiper', '#5cc8ff'],
  'couch-champion': ['Couch Champion', '#ffb45c'],
  'quiet-genius': ['Quiet Genius', '#b8c4ff'],
  wordsmith: ['Wordsmith', '#e8c79a'],
  'night-owl': ['Night Owl', 'still-night'],
  professor: ['Professor', 'still-chalk'],
  'human-dictionary': ['Human Dictionary', 'still-page'],
  'sugar-rush': ['Sugar Rush', 'still-candy'],
  'wild-card': ['Wild Card', 'still-dots'],
  checkmate: ['Checkmate', 'still-checks'],
  'sunset-chaser': ['Sunset Chaser', 'still-sunset'],
  'ice-cold': ['Ice Cold', 'ice'],
  'golden-touch': ['Golden Touch', 'gold'],
  'on-fire': ['On Fire', 'fire'],
  electric: ['Electric', 'electric'],
  'cosmic-mind': ['Cosmic Mind', 'cosmic'],
  'true-colours': ['True Colours', 'rainbow'],
  thunderstruck: ['Thunderstruck', 'thunder'],
  wildfire: ['Wildfire', 'wildfire'],
  supernova: ['Supernova', 'nova'],
  'deep-freeze': ['Deep Freeze', 'freeze'],
  // From achievements
  'rising-star': ['Rising Star', '#a8e05f'],
  'word-finder': ['Word Finder', '#5cc8ff'],
  'big-talker': ['Big Talker', '#ffb45c'],
  'party-starter': ['Party Starter', '#ff9ad8'],
  'team-player': ['Team Player', '#b8c4ff'],
  'last-standing': ['Last One Standing', 'ice'],
  'word-addict': ['Word Addict', 'ruby'],
  master: ['Master', 'silver'],
  'grand-master': ['Grandmaster', 'grand'],
  'daily-player': ['Daily Player', '#7fe9ff'],
  'so-close': ['So Close', '#c8d6ee'],
  popular: ['Popular', '#ffe07a'],
  'crowd-pleaser': ['Crowd Pleaser', 'still-confetti'],
  'dream-team': ['Dream Team', 'dream'],
  'living-legend': ['Living Legend', 'living'],
  untouchable: ['Untouchable', 'untouch'],
  'word-titan': ['Word Titan', 'titan'],
};
const titles = (tier, ids) => ids.split(' ').map(id => [id, 'title', TITLES[id][0], tier]);

export const borderItem = border => `border-${border}`;
/** The level someone needs before they can buy this, or 0. */
export const levelNeeded = id => (/^border-\d+$/.test(id) ? +id.slice(7) : 0);

/** An animated line is owned as its line's ID with this after it. It comes with the still one. */
export const ANIMATED = '+';

const asItem = ([id, kind, name, tier, movingTier = '']) => ({ id, kind, name, tier, movingTier });
const KIND_ORDER = Object.keys(KINDS);

/** Each is [ID, kind, name, tier], and lines that also come animated have the tier of that one too. */
export const ITEMS = [
  ['wood', 'tiles', 'Wood', 'common'],
  ['stone', 'tiles', 'Stone', 'common'],
  ['metal', 'tiles', 'Metal', 'common'],
  ['plastic', 'tiles', 'Plastic', 'common'],
  ['cardboard', 'tiles', 'Cardboard', 'common'],
  ['news', 'tiles', 'Newspaper', 'rare'],
  ['brick', 'tiles', 'Brick', 'rare'],
  ['chalk', 'tiles', 'Chalkboard', 'common'],
  ['denim', 'tiles', 'Denim', 'common'],
  ['grass', 'tiles', 'Grass', 'rare'],
  ['candy', 'tiles', 'Candy', 'rare'],
  ['ice', 'tiles', 'Ice', 'rare'],
  ['marble', 'tiles', 'Marble', 'rare'],
  ['royal', 'tiles', 'Royal', 'rare'],
  ['galaxy', 'tiles', 'Galaxy', 'rare'],
  ['magma', 'tiles', 'Magma', 'rare'],
  ['neon', 'tiles', 'Neon', 'rare'],
  ['crystal', 'tiles', 'Crystal', 'epic'],
  ['hologram', 'tiles', 'Hologram', 'epic'],
  ['deepsea', 'tiles', 'Deep sea', 'epic'],
  ['disco', 'tiles', 'Disco', 'epic'],
  ['slime', 'tiles', 'Slime', 'legendary'],
  ['frostbite', 'tiles', 'Frostbite', 'legendary'],
  ['inferno', 'tiles', 'Inferno', 'legendary'],
  ['thunder', 'tiles', 'Thunder', 'legendary'],
  ['line-red', 'line', 'Red', 'common'],
  ['line-orange', 'line', 'Orange', 'common'],
  ['line-yellow', 'line', 'Yellow', 'common'],
  ['line-green', 'line', 'Green', 'common'],
  ['line-blue', 'line', 'Blue', 'common'],
  ['line-purple', 'line', 'Purple', 'common'],
  ['line-pink', 'line', 'Pink', 'common'],
  ['dotted', 'line', 'Dots', 'rare', 'epic'],
  ['rope', 'line', 'Rope', 'rare'],
  ['road', 'line', 'Road', 'rare'],
  ['ripple', 'line', 'Ripple', 'rare', 'epic'],
  ['cane', 'line', 'Candy cane', 'rare', 'epic'],
  ['goldline', 'line', 'Gold', 'rare', 'epic'],
  ['frost', 'line', 'Frost', 'rare', 'epic'],
  ['laser', 'line', 'Laser', 'rare', 'epic'],
  ['rainbow', 'line', 'Rainbow', 'rare', 'epic'],
  ['sparks', 'line', 'Sparks', 'rare', 'epic'],
  ['flame', 'line', 'Flame', 'rare', 'legendary'],
  ['zigzag', 'line', 'Lightning', 'rare', 'legendary'],
  ['crimson', 'card', 'Crimson', 'common'],
  ['emerald', 'card', 'Emerald', 'common'],
  ['cobalt', 'card', 'Cobalt', 'common'],
  ['violet', 'card', 'Violet', 'common'],
  ['dawn', 'card', 'Dawn', 'common'],
  ['lagoon', 'card', 'Lagoon', 'common'],
  ['floss', 'card', 'Candyfloss', 'common'],
  ['dusk', 'card', 'Dusk', 'common'],
  ['sunset', 'card', 'Sunset', 'rare'],
  ['waves', 'card', 'Waves', 'rare'],
  ['forest', 'card', 'Forest', 'rare'],
  ['beach', 'card', 'Beach', 'rare'],
  ['peaks', 'card', 'Mountains', 'rare'],
  ['race', 'card', 'Finish line', 'rare'],
  ['honey', 'card', 'Honeycomb', 'rare'],
  ['night', 'card', 'Night sky', 'rare'],
  ['blossom', 'card', 'Cherry blossom', 'rare'],
  ['city', 'card', 'City at night', 'rare'],
  ['lava', 'card', 'Lava', 'rare'],
  ['reef', 'card', 'Under the sea', 'rare'],
  ['aurora', 'card', 'Northern lights', 'rare'],
  ['crown', 'card', 'Crowns', 'rare'],
  ['tide', 'card', 'Rolling sea', 'epic'],
  ['rain', 'card', 'Rainstorm', 'epic'],
  ['snowy', 'card', 'Snowy hills', 'epic'],
  ['embers', 'card', 'Embers', 'epic'],
  ['sky', 'card', 'Hot air balloons', 'epic'],
  ['tank', 'card', 'Fish tank', 'epic'],
  ['warp', 'card', 'Space flight', 'epic'],
  ['drive', 'card', 'Night drive', 'epic'],
  ['shine', 'card', 'Liquid gold', 'epic'],
  ['launch', 'card', 'Rocket launch', 'legendary'],
  ['volcano', 'card', 'Volcano', 'legendary'],
  ['tentacles', 'card', 'Kraken’s lair', 'legendary'],
  ['strike', 'card', 'Lightning strike', 'legendary'],
  ['feathers', 'effect', 'Feathers', 'common'],
  ['hearts', 'effect', 'Hearts', 'common'],
  ['snow', 'effect', 'Snowfall', 'rare'],
  ['leaves', 'effect', 'Autumn leaves', 'rare'],
  ['petals', 'effect', 'Rose petals', 'rare'],
  ['bubbles', 'effect', 'Bubbles', 'rare'],
  ['balloons', 'effect', 'Balloons', 'epic'],
  ['stars', 'effect', 'Falling stars', 'epic'],
  ['planes', 'effect', 'Paper planes', 'epic'],
  ['gold', 'effect', 'Gold rain', 'epic'],
  ['butterflies', 'effect', 'Butterflies', 'epic'],
  ['lanterns', 'effect', 'Lanterns', 'epic'],
  ['fireworks', 'effect', 'Fireworks', 'legendary'],
  ['meteors', 'effect', 'Meteor shower', 'legendary'],
  ['lights', 'effect', 'Disco lights', 'legendary'],
  ['jackpot', 'effect', 'Jackpot', 'legendary'],
  ['fiddle', 'music', 'Fiddle', 'common'],
  ['whistle', 'music', 'Whistle', 'common'],
  ['steelduo', 'music', 'Steel drum and bass', 'rare'],
  ['synthduo', 'music', 'Synth duo', 'rare'],
  ['arcade', 'music', 'Arcade', 'epic'],
  ['medieval', 'music', 'Medieval', 'epic'],
  ['island', 'music', 'Island', 'epic'],
  ['west', 'music', 'Wild West', 'epic'],
  ['synth', 'music', 'Night synth', 'epic'],
  ['medievalrising', 'music', 'Medieval Rising', 'legendary'],
  ['islandrising', 'music', 'Island Rising', 'legendary'],
  ...forSale('a', ASSASSINS, 9),
  ...forSale('k', KNIGHTS, 10),
  ...forSale('n', NINJAS, 10),
  ...forSale('r', PIRATES, 9),
  ...forSale('v', VIKINGS, 9),
  ...forSale('m', MAGIC, 9),
  ['ghost', 'avatar', 'Ghost', 'epic'],
  ['bowl', 'avatar', 'Goldfish bowl', 'epic'],
  ['ninja', 'avatar', 'Ninja', 'epic'],
  ['galleon', 'avatar', 'Pirate ship', 'epic'],
  ['lamp', 'avatar', 'Genie', 'epic'],
  ['blade', 'avatar', 'Blade master', 'legendary'],
  ['kraken', 'avatar', 'Kraken', 'legendary'],
  ['archmage', 'avatar', 'Archmage', 'legendary'],
  ['drake', 'avatar', 'Dragon', 'legendary'],
  ...titles('common', 'beginners-luck vowel-thief sore-loser speed-swiper couch-champion quiet-genius wordsmith'),
  ...titles('rare', 'night-owl professor human-dictionary sugar-rush wild-card checkmate sunset-chaser'),
  ...titles('epic', 'ice-cold golden-touch on-fire electric cosmic-mind true-colours'),
  ...titles('legendary', 'thunderstruck wildfire supernova deep-freeze'),
  // Borders that move, by the level that unlocks the still one
  ['border-30', 'border', 'Ocean', 'epic'],
  ['border-40', 'border', 'Ice', 'epic'],
  ['border-50', 'border', 'Storm', 'epic'],
  ['border-65', 'border', 'Fire', 'legendary'],
  ['border-80', 'border', 'Void', 'legendary'],
  ['border-100', 'border', 'Legend', 'legendary'],
]
  .map(asItem)
  .sort(
    (a, b) =>
      KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
      TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier),
  );

/** What achievements give (see core/achievements.js). They're worn like anything else, but can't be bought. */
export const REWARDS = [
  ...titles('common', 'rising-star word-finder big-talker party-starter team-player daily-player so-close popular'),
  ...titles('rare', 'crowd-pleaser'),
  ...titles('epic', 'last-standing word-addict master dream-team'),
  ...titles('legendary', 'grand-master living-legend untouchable word-titan'),
  ['alarm', 'avatar', 'Alarm clock', 'common'],
  ['bulb', 'avatar', 'Bright idea', 'common'],
  ['trophy', 'avatar', 'Trophy', 'common'],
  ['rocket', 'avatar', 'Rocket', 'common'],
  ['chick', 'avatar', 'Hatchling', 'rare'],
  ['bookworm', 'avatar', 'Bookworm', 'rare'],
  ['robot', 'avatar', 'Robot', 'rare'],
  ['phoenix', 'avatar', 'Phoenix', 'legendary'],
  ['brain', 'avatar', 'Big brain', 'legendary'],
  ['bubbleline', 'line', 'Bubbles', 'rare'],
  ['vine', 'line', 'Flowering vine', 'epic'],
  ['camo', 'tiles', 'Camouflage', 'rare'],
  ['solidgold', 'tiles', 'Solid gold', 'epic'],
  ['clay', 'tiles', 'Clay', 'common'],
  ['comic', 'tiles', 'Comic', 'rare'],
  ['stardust', 'tiles', 'Stardust', 'legendary'],
  ['midnight', 'card', 'Midnight', 'common'],
  ['splash', 'card', 'Paint splash', 'rare'],
  ['suits', 'card', 'Card shark', 'rare'],
  ['fireflies', 'card', 'Fireflies', 'epic'],
  ['nova', 'card', 'Supernova', 'legendary'],
  ['cave', 'card', 'Dragon’s cave', 'legendary'],
  ['storm', 'effect', 'Thunderstorm', 'legendary'],
  ['border-blades', 'border', 'Blades', 'legendary'],
  ['border-roses', 'border', 'Roses', 'legendary'],
  ['border-clockwork', 'border', 'Clockwork', 'legendary'],
  ['border-angel', 'border', 'Angel', 'legendary'],
  ['border-dragon', 'border', 'Dragon', 'legendary'],
].map(asItem);

/** Every single thing that can be bought, with a line's two versions apart: the item, and { ware: the ID it's owned by, tier, isAnimated }. */
export const WARES = ITEMS.flatMap(item => [
  { ...item, ware: item.id, isAnimated: false },
  ...(item.movingTier ? [{ ...item, ware: item.id + ANIMATED, tier: item.movingTier, isAnimated: true }] : []),
]);

/** What someone pays for this ID, or null if it isn't for sale. If they have the still one, the animated one is just the rest. */
export function priceOf(id, owned = []) {
  const ware = WARES.find(other => other.ware === id);
  if (!ware) return null;
  const has = ware.isAnimated && owned.includes(ware.id) ? priceOf(ware.id) : 0;
  return TIERS[ware.tier].price - has;
}

/** Every avatar in a theme, bought together: { id, name, ids }. */
export const PACKS = AVATAR_THEMES.map(name => ({
  id: `pack-${name.split(' ')[0].toLowerCase()}`,
  name,
  ids: ITEMS.filter(({ id, kind }) => kind === 'avatar' && avatarTheme(id) === name).map(({ id }) => id),
}));
const OFF_A_PACK = 0.2;
/** What the ones they don't have yet cost, on their own and as a pack: { missing: their IDs, full, price }. */
export function packPrice({ ids }, owned = []) {
  const missing = ids.filter(id => !owned.includes(id));
  const full = missing.reduce((sum, id) => sum + priceOf(id), 0);
  return { missing, full, price: Math.round(full * (1 - OFF_A_PACK)) };
}

const ALL = [...ITEMS, ...REWARDS];
export const itemById = id => ALL.find(item => item.id === id);
/** The ID if it's a real item of this kind, or ''. */
export const itemOf = (kind, id) => (itemById(id)?.kind === kind ? id : '');
export const comesBothWays = item => !!item.movingTier;

/** Coins for each thing. */
export const EARN = { word: 0.5, win: 10, daily: 15, streak: 50, level: 30 };
/** For a round's words. Half a coin left over is made up to a whole one. */
export const coinsForWords = words => Math.ceil(words * EARN.word);
export const STREAK_DAYS = 7;
