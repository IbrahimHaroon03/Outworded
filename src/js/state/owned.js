// What this person owns: things bought in the shop, and rewards they've claimed.
import { ACHIEVEMENTS, CAN_CLAIM } from '../core/achievements.js';
import { itemById, REWARDS } from '../core/shopItems.js';
import { state } from './store.js';

export const hasClaimed = ({ id }) => CAN_CLAIM && state.claimedRewards.includes(id);
/** @param {string} id  an item's, or a line's with ANIMATED after it */
export const owns = id =>
  state.ownedItems.includes(id) || ACHIEVEMENTS.some(other => other.reward === id && hasClaimed(other));

const isReward = id => REWARDS.some(reward => reward === itemById(id));
/** Takes off anything from an achievement whose reward they don't have, such as when claiming was paused. */
export function takeOffUnclaimed() {
  for (const slot of ['tiles', 'card', 'winEffect', 'line', 'title', 'avatar']) {
    if (state[slot] && isReward(state[slot]) && !owns(state[slot])) state[slot] = '';
  }
}
