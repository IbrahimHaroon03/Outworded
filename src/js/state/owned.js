// What this person owns: things bought in the shop, and rewards they've claimed.
import { ACHIEVEMENTS, CAN_CLAIM } from '../core/achievements.js';
import { itemById, ITEMS, REWARDS } from '../core/shopItems.js';
import { state } from './store.js';

const INSTEAD = ['e1', 'e7', 'e10'];

export const hasClaimed = ({ id }) => CAN_CLAIM && state.claimedRewards.includes(id);
/** @param {string} id  an item's, or a line's with ANIMATED after it */
export const owns = id =>
  state.ownedItems.includes(id) || ACHIEVEMENTS.some(other => other.reward === id && hasClaimed(other));

/** For someone wearing an avatar they'd have to buy, as some used to be free: one of the everyday people to wear instead, or ''. */
export function avatarInstead() {
  const isForSale = ITEMS.some(({ id, kind }) => kind === 'avatar' && id === state.avatar);
  if (!isForSale || owns(state.avatar)) return '';
  const number = [...state.accountId].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  return INSTEAD[number % INSTEAD.length]; // the same on all of their phones
}

/** Things nobody has looked at in Customise yet. @param {string} [kind]  just the ones of this kind */
export const newItems = kind =>
  state.seenItems
    ? [...ITEMS, ...REWARDS].filter(
        item => (!kind || item.kind === kind) && owns(item.id) && !state.seenItems.includes(item.id),
      )
    : [];
export function markSeen(ids) {
  state.seenItems = [...new Set([...(state.seenItems || []), ...ids])];
}
/** Anything from before the page kept track isn't new. */
export function startSeeing() {
  if (!state.seenItems) markSeen([...ITEMS, ...REWARDS].filter(({ id }) => owns(id)).map(({ id }) => id));
}

const isReward = id => REWARDS.some(reward => reward === itemById(id));
/** Takes off anything from an achievement whose reward they don't have, such as when claiming was paused. */
export function takeOffUnclaimed() {
  for (const slot of ['tiles', 'card', 'winEffect', 'line', 'title', 'avatar']) {
    if (state[slot] && isReward(state[slot]) && !owns(state[slot])) state[slot] = '';
  }
}
