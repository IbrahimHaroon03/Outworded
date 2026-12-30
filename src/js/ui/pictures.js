// Avatars and borders on the round badges. They're separate files (pics/) that arrive as they're needed, so until one's here, or
// if it never comes, the badge keeps its letter.
import { FOLDER_URL } from '../config.js';
import { wantsLessMovement } from '../device.js';
import { canBorderMove, movingBorder } from './movingBorders.js';

const PLAIN = 1;
const arrived = new Set();

function picture(file, className, whenHere) {
  const image = new Image();
  const source = `${FOLDER_URL}pics/${file}.webp`;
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

export const avatarPicture = id => picture(id, 'face', () => {});

/** Puts someone's avatar over a badge's letter, and their border around it. */
export function dressUp(badge, { avatar, border, moving }, showsBorder) {
  if (avatar) badge.append(picture(avatar, 'face', () => badge.classList.add('pic')));
  if (!showsBorder || (border === PLAIN && !avatar)) return;
  const still = picture(`border-${border}`, 'ring', () => {});
  badge.append(still);
  if (border > PLAIN) badge.classList.add('rg');
  if (moving && canBorderMove(border) && !wantsLessMovement()) putMovingBorder(border, still);
}
/** Swaps a border for the one that moves, once all its pictures are here. */
function putMovingBorder(level, still) {
  let waiting = 1; // for the pictures, and one more until they've all been asked for
  let ring = null;
  const whenHere = () => {
    waiting--;
    if (!waiting) still.replaceWith(ring);
  };
  ring = movingBorder(level, file => {
    waiting++;
    return picture(file, '', whenHere);
  });
  whenHere();
}
