// Small pieces the TV's pages share. The TV is drawn 1280 × 720 and scaled to fit (see tvPage.js).
import { cleanName } from '../core/text.js';
import { hostId } from '../net/host.js';
import { friendsHere } from '../net/room.js';
import { $, make } from '../ui/dom.js';
import { playerBadge } from '../ui/playerColours.js';

/** What the TV was last drawn from. A page that would come out the same isn't drawn again. */
let drawnFrom = '';
/** Remembers what a page is made from. Gives false if that's already on show. */
export function isNewPicture(picture) {
  if (picture === drawnFrom) return false;
  drawnFrom = picture;
  return true;
}
export const forgetPicture = () => { drawnFrom = ''; };

export const showOnTvPage = (...parts) => $('tvb').replaceChildren(...parts);
export const onTvPage = selector => $('tvb').querySelector(selector);

/** A word in letter tiles, `size` pixels each. */
export function letterTiles(word, size) {
  const row = make('div', 'tl', ...[...word].map(letter => make('b', '', letter)));
  row.style.setProperty('--z', `${size}px`);
  return row;
}
/** A player's badge. Without a size it takes the one set by the CSS around it. */
export function tvBadge(id, name, size) {
  const badge = playerBadge(id, name);
  if (size) badge.style.setProperty('--z', `${size}px`);
  return badge;
}

/** 'Sam starts the next round on their phone' */
export function whoStarts(what) {
  const host = friendsHere().find(({ id }) => id === hostId());
  return host ? `${cleanName(host.name)} starts the ${what} on their phone` : '';
}
