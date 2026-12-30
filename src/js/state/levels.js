// This phone's level, avatar and border. Only people with an account have them. XP is every point in the stats, and for anyone who
// had a level before levels got slower, some extra that keeps them at the level they had.
import { bestBorder, isAvatar, isRewardBorder, levelFor, xpToKeepLevel } from '../core/looks.js';
import { borderItem, itemOf } from '../core/shopItems.js';
import { owns } from './owned.js';
import { state } from './store.js';

const pointsScored = () => Object.values(state.history).reduce((sum, { s }) => sum + (s || 0), 0);
export const myXp = () => pointsScored() + (state.extraXp || 0);

/** Works out that extra, once. @param {boolean} isNew  a new account hasn't had a level */
export function keepOldLevel(isNew) {
  if (state.extraXp === null) state.extraXp = isNew ? 0 : xpToKeepLevel(pointsScored());
}

/** { avatar, border, level, card, effect, music, title, moving: whether the border does }, or null without an account. */
export function myLook() {
  if (!state.accountId) return null;
  const { level } = levelFor(myXp());
  const { avatar, border } = state;
  const canWear = isRewardBorder(border) ? owns(borderItem(border)) : border && border <= level;
  const worn = canWear ? border : bestBorder(level);
  return {
    avatar: isAvatar(avatar) ? avatar : '',
    border: worn,
    level,
    card: itemOf('card', state.card),
    effect: itemOf('effect', state.winEffect),
    music: itemOf('music', state.musicPack),
    title: itemOf('title', state.title),
    moving: !state.borderStill && owns(borderItem(worn)),
  };
}

/** Someone who already has a level starts in their best border. From then on they choose. */
export function giveFirstBorder() {
  if (!state.border) state.border = bestBorder(levelFor(myXp()).level);
}
