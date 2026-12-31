// Putting things on and taking them off, whether they came from the shop or an achievement.
import { ANIMATED, borderItem, comesBothWays, levelNeeded } from '../core/shopItems.js';
import { myLook } from '../state/levels.js';
import { markSeen } from '../state/owned.js';
import { state } from '../state/store.js';
import { borderOf } from './itemPictures.js';
import { changeLook } from './levelCard.js';
import { isMyLineStill } from './lines.js';

/** Where what's being worn is kept. */
export const SLOTS = {
  tiles: 'tiles',
  card: 'card',
  effect: 'winEffect',
  line: 'line',
  music: 'musicPack',
  avatar: 'avatar',
  title: 'title',
};

/** @param {boolean} isAnimated  which one, for a line that comes both ways */
export function isInUse(item, isAnimated) {
  if (item.kind === 'border') {
    const look = myLook();
    return !!look?.moving && borderItem(look.border) === item.id;
  }
  if (state[SLOTS[item.kind]] !== item.id) return false;
  return !comesBothWays(item) || isAnimated !== isMyLineStill();
}
export function putOn(item, isAnimated) {
  markSeen([item.id]);
  if (item.kind === 'border') changeLook({ border: borderOf(item), borderStill: 0 });
  else changeLook({ [SLOTS[item.kind]]: item.id, ...(comesBothWays(item) ? { lineStill: isAnimated ? 0 : 1 } : {}) });
}
/** A border from a level goes back to the still one, and one from an achievement to their best from a level. Anything else goes. */
export function takeOff({ id, kind }) {
  if (kind !== 'border') changeLook({ [SLOTS[kind]]: '' });
  else changeLook({ borderStill: 1, ...(levelNeeded(id) ? {} : { border: 0 }) });
}

/** The ID it's owned by. */
export const wareOf = (item, isAnimated) => (isAnimated && comesBothWays(item) ? item.id + ANIMATED : item.id);
