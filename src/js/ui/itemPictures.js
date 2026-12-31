// What each thing looks like: small, for its box in the shop or beside an achievement, and big, for its panel.
import { itemOf, levelNeeded } from '../core/shopItems.js';
import { myLook } from '../state/levels.js';
import { state } from '../state/store.js';
import { make } from './dom.js';
import { isMyLineStill, linePicture } from './lines.js';
import { avatarPicture } from './pictures.js';
import { accountBadge, nameAndLevel, titleTag, tryOn } from './playerColours.js';
import { drawExamplePodium } from './screens/examplePodium.js';
import { effectPicture, recordPicture, wearCard } from './shopArt.js';
import { board, listenTo, tryBoard } from './tryItem.js';

/** What a border goes by in someone's look: its level, or a name for one from an achievement. */
export const borderOf = ({ id }) => levelNeeded(id) || id.slice('border-'.length);

const drawing = svg => {
  const box = make('span', 'efp');
  box.innerHTML = svg;
  return box;
};

/** @param {boolean} [isStill]  for a line that comes both ways */
export function smallPicture(item, isStill) {
  const { id, kind, name } = item;
  if (kind === 'tiles') return board(id, 'WORD', 2);
  if (kind === 'line') return make('span', 'efp', linePicture(id, isStill));
  if (kind === 'avatar') return make('span', 'av', avatarPicture(id));
  if (kind === 'title') return titleTag(id);
  if (kind === 'border') return tryOn({ border: borderOf(item), moving: true });
  if (kind === 'card') return wearCard(make('span', 'pr ncard', make('b', '', name)), id);
  return drawing(kind === 'music' ? recordPicture(id) : effectPicture(id));
}

/** The one everyone starts with. @param {string} kind  @param {string} name */
export function usualPicture(kind, name) {
  if (kind === 'tiles') return board('', 'WORD', 2);
  if (kind === 'line') return make('span', 'efp', linePicture('', true));
  if (kind === 'title') return make('span', '', name);
  if (kind === 'card') return make('span', 'pr ncard', make('b', '', name));
  return drawing(kind === 'music' ? recordPicture('') : effectPicture('confetti'));
}

/** Your row in the lobby, with a name card you may not be wearing. @param {{ title?: string, avatar?: string, border?: number, moving?: boolean }} [change] */
export function myRow(card, change) {
  const name = state.name || 'You';
  const badge = state.accountId
    ? change
      ? tryOn(change)
      : accountBadge(state.accountId, name)
    : make('span', 'av', name[0]);
  const look = { level: 1, ...myLook(), ...change };
  return wearCard(make('span', 'pr ncard', badge, nameAndLevel(make('b', '', name), look)), card);
}

/** Big enough to try. `trail` is squares to join up until it's swiped on. A win effect needs previewEffect() on its canvas once it's on the page. */
export function bigPicture(item, isStill, trail) {
  const { id, kind } = item;
  if (kind === 'tiles') return [tryBoard(id, itemOf('line', state.line), isMyLineStill(), trail)];
  if (kind === 'line') return [tryBoard(itemOf('tiles', state.tiles), id, isStill, trail)];
  if (kind === 'music') return listenTo(id);
  if (kind === 'card') return [myRow(id)];
  if (kind === 'title') return [myRow(itemOf('card', state.card), { title: id })];
  if (kind === 'avatar') return [tryOn({ avatar: id })];
  if (kind === 'border') return [tryOn({ border: borderOf(item), moving: true })];
  return [drawExamplePodium(), make('canvas')];
}
