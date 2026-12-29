// Avatars and borders on the round badges. They're separate files (pics/) that arrive as they're needed, so until one's here, or
// if it never comes, the badge keeps its letter.
import { FOLDER_URL } from '../config.js';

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
export function dressUp(badge, { avatar, border }, showsBorder) {
  if (avatar) badge.append(picture(avatar, 'face', () => badge.classList.add('pic')));
  if (!showsBorder || (border === PLAIN && !avatar)) return;
  badge.append(picture(`border-${border}`, 'ring', () => {}));
  if (border > PLAIN) badge.classList.add('rg');
}
