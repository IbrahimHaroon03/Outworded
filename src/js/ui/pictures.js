// Avatars and borders on the round badges. They're separate files (pics/) that arrive as they're needed, so until one's here, or
// if it never comes, the badge keeps its letter.
import { FOLDER_URL } from '../config.js';
import { wantsLessMovement } from '../device.js';
import { make } from './dom.js';
import { canBorderMove, movingBorder } from './movingBorders.js';
import { canAvatarMove, movingAvatar } from './movingAvatars.js';

const PLAIN = 1;
// How far out each border goes, as a share of its picture, for the gap around it on a bar. The rest are thin ones
const REACH = {
  20: 0.69,
  30: 0.73,
  40: 0.83,
  50: 0.83,
  65: 0.83,
  80: 0.83,
  100: 0.83,
  angel: 0.83,
  blades: 0.76,
  clockwork: 0.76,
  dragon: 0.83,
  roses: 0.75,
};
const arrived = new Set();

export const sourceOf = file => `${FOLDER_URL}pics/${file}.webp`;
function picture(file, className, whenHere) {
  const image = new Image();
  const source = sourceOf(file);
  Object.assign(image, { alt: '', className, decoding: 'sync', draggable: false });
  if (arrived.has(source)) whenHere();
  else {
    image.style.visibility = 'hidden';
    image.onload = () => {
      arrived.add(source);
      image.style.visibility = '';
      whenHere();
    };
  }
  image.src = source;
  return image;
}

export function avatarPicture(id, whenHere = () => {}) {
  const still = picture(id, 'face', whenHere);
  if (!canAvatarMove(id) || wantsLessMovement()) return still;
  // The one that moves goes in its place once all its pictures are here
  const box = make('span', 'face', still);
  swapWhenHere(still, whenLoaded => movingAvatar(id, file => picture(file, '', whenLoaded())));
  return box;
}

const THIN = 0.62;
const PICTURE_SIZE = 2.2; // times as wide as the badge
/** How far out a badge's border goes, compared with the badge. */
export const reachOf = badge => (+badge.style.getPropertyValue('--reach') || THIN) * PICTURE_SIZE;
export const reachFor = border => (REACH[border] || THIN) * PICTURE_SIZE;
/** The plain border only goes around an avatar. */
export const showsBorder = ({ avatar, border }) => border !== PLAIN || !!avatar;

/** Puts someone's avatar over a badge's letter, and their border around it. */
export function dressUp(badge, { avatar, border, moving }, wantsBorder) {
  if (avatar) badge.append(avatarPicture(avatar, () => badge.classList.add('pic')));
  if (!wantsBorder || !showsBorder({ avatar, border })) return;
  const still = picture(`border-${border}`, 'ring', () => {});
  badge.append(still);
  if (border !== PLAIN) badge.classList.add('rg');
  if (REACH[border]) badge.style.setProperty('--reach', REACH[border]);
  if (moving && canBorderMove(border) && !wantsLessMovement()) putMovingBorder(border, still);
}
/** Swaps a border for the one that moves, once all its pictures are here. */
const putMovingBorder = (border, still) =>
  swapWhenHere(still, whenLoaded => movingBorder(border, file => picture(file, '', whenLoaded())));

/** Puts something in place of a still picture once all of its own have arrived.
 * @param {(whenLoaded: () => () => void) => HTMLElement} build  asks `whenLoaded` for what each picture should call when it's here */
function swapWhenHere(still, build) {
  let waiting = 1; // for the pictures, and one more until they've all been asked for
  let moving = null;
  const whenHere = () => {
    waiting--;
    if (!waiting) still.replaceWith(moving);
  };
  moving = build(() => {
    waiting++;
    return whenHere;
  });
  whenHere();
}
