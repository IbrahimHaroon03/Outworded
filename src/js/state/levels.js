// This phone's level, avatar and border. Only people with an account have them. XP isn't stored: it's every point in the stats.
import { bestBorder, isAvatar, levelFor } from '../core/looks.js';
import { state } from './store.js';

export const myXp = () => Object.values(state.history).reduce((sum, { s }) => sum + (s || 0), 0);

/** { avatar, border, level }, or null without an account. */
export function myLook() {
  if (!state.accountId) return null;
  const { level } = levelFor(myXp());
  const { avatar, border } = state;
  return {
    avatar: isAvatar(avatar) ? avatar : '',
    border: border && border <= level ? border : bestBorder(level),
    level,
  };
}

/** Someone who already has a level starts in their best border. From then on they choose. */
export function giveFirstBorder() {
  if (!state.border) state.border = bestBorder(levelFor(myXp()).level);
}
