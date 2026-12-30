// Avatars, borders and levels: what there is, and what it takes to get it. The pictures are in pics/, by the same IDs.
import { borderItem, itemOf, levelNeeded } from './shopItems.js';

/** The first part of an avatar's ID is its theme's letter, and the number its place in the list, such as w1. */
const inOrder = (letter, names) => names.split(',').map((name, i) => ({ id: letter + (i + 1), name }));
/** The themes everyone has. */
export const THEMES = [
  ['Wild animals', inOrder('w', 'Panda,Tiger,Bear,Lion,Fox,Elephant,Wolf,Giraffe,Koala,Stag')],
  ['Birds', inOrder('b', 'Owl,Eagle,Parrot,Flamingo,Toucan,Robin,Blue tit,Swan,Cockatoo,Raven')],
  [
    'Plants and flowers',
    inOrder('p', 'Sunflower,Cactus,Rose,Tulips,Bonsai,Leafy plant,Water lily,Cherry blossom,Lavender,Daisy'),
  ],
  [
    'Knights',
    inOrder(
      'k',
      'Red plume knight,Black knight,Gold knight,King,Green plume knight,Winged knight,Chain mail knight,Purple plume knight,Spiked knight,Shield and swords',
    ),
  ],
  [
    'Ninjas and samurai',
    inOrder(
      'n',
      'Blue ninja,Red ninja,Straw hat ninja,Red samurai,Masked ninja,Black ninja,Green ninja,Black samurai,Swordsman,Throwing star',
    ),
  ],
  [
    'Vikings',
    inOrder(
      'v',
      'Red-bearded Viking,Viking with plaits,Viking with an eyepatch,Viking in furs,Viking in chain mail,Red-haired Viking,Viking with a braided beard,Dark-helmeted Viking,Shield and axes,War hammer',
    ),
  ],
  [
    'Everyday people',
    [
      { id: 'e1', name: 'Curly hair' },
      { id: 'g1', name: 'White cap and beard' },
      { id: 'e3', name: 'Flat cap and glasses' },
      { id: 'g2', name: 'Pink headscarf' },
      { id: 'g3', name: 'Checked scarf' },
      { id: 'e6', name: 'Long red hair' },
      { id: 'e7', name: 'Headphones' },
      { id: 'g4', name: 'Face veil' },
      { id: 'g6', name: 'Starry headscarf and glasses' },
      { id: 'e10', name: 'Yellow beanie' },
    ],
  ],
  [
    'Planets and stars',
    inOrder(
      's',
      'Ringed planet,Earth,Moon,Sun,Ice planet,Shooting star,Striped planet,Galaxy,Black hole,Constellation',
    ),
  ],
  [
    'Landscapes',
    inOrder('l', 'Mountains,Beach,Desert,City at night,Lake,Northern lights,Volcano,Waterfall,Autumn,Lighthouse'),
  ],
].map(([name, avatars]) => ({ name, avatars }));
/** Not offered any more, but anyone wearing one keeps it. */
const RETIRED = ['e2', 'e4', 'e5', 'e8', 'e9'];
const avatarIds = new Set([...THEMES.flatMap(({ avatars }) => avatars.map(({ id }) => id)), ...RETIRED]);
export const isAvatar = id => avatarIds.has(id) || !!itemOf('avatar', id);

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
/** From an achievement, such as 'angel'. These go by a name instead of a level. */
export const isRewardBorder = border =>
  typeof border === 'string' && !!itemOf('border', borderItem(border)) && !levelNeeded(borderItem(border));
const isBorder = (border, level) =>
  isRewardBorder(border) || (BORDERS.some(other => other.level === border) && border <= level);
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

/** How someone looks to others, as [avatar or '', border, level, name card, win effect, music pack, title, whether the border moves], with '' for none. It came from another phone, so gives null if it's not right. */
export function readLook(look) {
  if (!Array.isArray(look)) return null;
  const [avatar, border, level, card, effect, music, title, moving] = look;
  if (!Number.isInteger(level) || level < 1 || level > TOP_LEVEL) return null;
  return {
    avatar: isAvatar(avatar) ? avatar : '',
    border: isBorder(border, level) ? border : BORDERS[0].level,
    level,
    card: itemOf('card', card),
    effect: itemOf('effect', effect),
    music: itemOf('music', music),
    title: itemOf('title', title),
    moving: !!moving,
  };
}
export const packLook = look =>
  look && [look.avatar, look.border, look.level, look.card, look.effect, look.music, look.title, look.moving ? 1 : 0];
