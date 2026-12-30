// What this person owns: things bought in the shop, and rewards they've claimed.
import { ACHIEVEMENTS } from '../core/achievements.js';
import { state } from './store.js';

export const hasClaimed = ({ id }) => state.claimedRewards.includes(id);
/** @param {string} id  an item's, or a line's with ANIMATED after it */
export const owns = id =>
  state.ownedItems.includes(id) || ACHIEVEMENTS.some(other => other.reward === id && hasClaimed(other));
