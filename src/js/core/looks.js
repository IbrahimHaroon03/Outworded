// Avatars, borders and levels: what there is, and what it takes to get it. The pictures are in pics/, by the same IDs.
import { itemOf } from './shopItems.js';

/** Each avatar's ID is its theme's letter and its place in the list, such as w1. New ones can only go on the end. */
export const THEMES = [
  ['w', 'Wild animals', 'Panda,Tiger,Bear,Lion,Fox,Elephant,Wolf,Giraffe,Koala,Stag'],
  ['b', 'Birds', 'Owl,Eagle,Parrot,Flamingo,Toucan,Robin,Blue tit,Swan,Cockatoo,Raven'],
  [
    'p',
    'Plants and flowers',
    'Sunflower,Cactus,Rose,Tulips,Bonsai,Leafy plant,Water lily,Cherry blossom,Lavender,Daisy',
  ],
  [
    'k',
    'Knights',
    'Red plume knight,Black knight,Gold knight,King,Green plume knight,Winged knight,Chain mail knight,Purple plume knight,Spiked knight,Shield and swords',
  ],
  [
    'n',
    'Ninjas and samurai',
    'Blue ninja,Red ninja,Straw hat ninja,Red samurai,Masked ninja,Black ninja,Green ninja,Black samurai,Swordsman,Throwing star',
  ],
  [
    'v',
    'Vikings',
    'Red-bearded Viking,Viking with plaits,Viking with an eyepatch,Viking in furs,Viking in chain mail,Red-haired Viking,Viking with a braided beard,Dark-helmeted Viking,Shield and axes,War hammer',
  ],
  [
    'e',
    'Everyday people',
    'Curly hair,Headscarf,Flat cap and glasses,Hair in a bun,Orange cap,Long red hair,Headphones,Turban,Blonde bob and glasses,Yellow beanie',
  ],
  [
    's',
    'Planets and stars',
    'Ringed planet,Earth,Moon,Sun,Ice planet,Shooting star,Striped planet,Galaxy,Black hole,Constellation',
  ],
  ['l', 'Landscapes', 'Mountains,Beach,Desert,City at night,Lake,Northern lights,Volcano,Waterfall,Autumn,Lighthouse'],
].map(([letter, name, avatars]) => ({
  name,
  avatars: avatars.split(',').map((avatar, i) => ({ id: letter + (i + 1), name: avatar })),
}));
const avatarIds = new Set(THEMES.flatMap(({ avatars }) => avatars.map(({ id }) => id)));
export const isAvatar = id => avatarIds.has(id);

/** Each border goes by the level that unlocks it. */
export const BORDERS = [
  { level: 1, name: 'Plain' },
  { level: 5, name: 'Bronze' },
  { level: 10, name: 'Silver' },
  { level: 20, name: 'Gold' },
  { level: 30, name: 'Ocean' },
  { level: 40, name: 'Ice' },
  { level: 50, name: 'Storm' },
  { level: 65, name: 'Fire' },
  { level: 80, name: 'Void' },
  { level: 100, name: 'Legend' },
];
const isBorder = border => BORDERS.some(({ level }) => level === border);
/** The best border someone at this level can wear. */
export const bestBorder = level => BORDERS.filter(border => border.level <= level).pop().level;

// ---------- levels ----------
// Every point scored is one XP. Each level takes a little more than the one before: at about 60 points a round, that's one round
// for the first level, three at level 10, seven at 30 and twenty near the top. To make levels quicker or slower, change these two
// numbers, and then see `xpToKeepLevel`, or everyone's level will change.
export const TOP_LEVEL = 100;
const FIRST_LEVEL_XP = 60;
const EXTRA_EACH_LEVEL = 12;
const xpToLeave = level => FIRST_LEVEL_XP + EXTRA_EACH_LEVEL * (level - 1);

/** Where some XP gets you: { level, done: XP into this level, needed: XP the whole level takes, or 0 at the top }. */
export function levelFor(xp, xpFor = xpToLeave) {
  let level = 1;
  let done = Math.max(0, xp);
  while (level < TOP_LEVEL && done >= xpFor(level)) {
    done -= xpFor(level);
    level++;
  }
  return { level, done, needed: level < TOP_LEVEL ? xpFor(level) : 0 };
}

/** Levels were much quicker before version 94. Gives the extra XP that keeps someone where they were. */
export function xpToKeepLevel(xp) {
  const before = levelFor(xp, level => Math.round(30 + 1.25 * (level - 1)));
  let same = before.needed ? (before.done / before.needed) * xpToLeave(before.level) : 0;
  for (let level = 1; level < before.level; level++) same += xpToLeave(level);
  return Math.max(0, Math.floor(same) - xp);
}

/** How someone looks to others, as [avatar or '', border, level, name card, win effect, music pack], the last three '' for none. It came from another phone, so gives null if it's not right. */
export function readLook(look) {
  if (!Array.isArray(look)) return null;
  const [avatar, border, level, card, effect, music] = look;
  if (!Number.isInteger(level) || level < 1 || level > TOP_LEVEL) return null;
  return {
    avatar: isAvatar(avatar) ? avatar : '',
    border: isBorder(border) && border <= level ? border : BORDERS[0].level,
    level,
    card: itemOf('card', card),
    effect: itemOf('effect', effect),
    music: itemOf('music', music),
  };
}
export const packLook = look => look && [look.avatar, look.border, look.level, look.card, look.effect, look.music];
