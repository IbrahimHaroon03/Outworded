// This phone's level, avatar and border. Only people with an account have them. XP is every point in the stats, and for anyone who
// had a level before levels got slower, some extra that keeps them at the level they had.
import { bestBorder, isAvatar, levelFor, xpToKeepLevel } from '../core/looks.js';
import { itemOf } from '../core/shopItems.js';
import { state } from './store.js';

const pointsScored = () => Object.values(state.history).reduce((sum, { s }) => sum + (s || 0), 0);
export const myXp = () => pointsScored() + (state.extraXp || 0);

/** Works out that extra, once. @param {boolean} isNew  a new account hasn't had a level */
export function keepOldLevel(isNew) {
  if (state.extraXp === null) state.extraXp = isNew ? 0 : xpToKeepLevel(pointsScored());
}

/** { avatar, border, level, card, effect, music }, or null without an account. */
export function myLook() {
  if (!state.accountId) return null;
  const { level } = levelFor(myXp());
  const { avatar, border } = state;
  return {
    avatar: isAvatar(avatar) ? avatar : '',
    border: border && border <= level ? border : bestBorder(level),
    level,
    card: itemOf('card', state.card),
    effect: itemOf('effect', state.winEffect),
    music: itemOf('music', state.musicPack),
  };
}

/** Someone who already has a level starts in their best border. From then on they choose. */
export function giveFirstBorder() {
  if (!state.border) state.border = bestBorder(levelFor(myXp()).level);
}
