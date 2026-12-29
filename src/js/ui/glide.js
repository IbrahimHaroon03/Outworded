import { wantsLessMovement } from '../device.js';

const TIMING = { duration: 300, easing: 'cubic-bezier(.3,.8,.3,1)' };
export const canAnimate = element => !wantsLessMovement() && !!element.animate;

/** Eases a box from its old height to the one it has now. */
export function easeHeight(box, oldHeight) {
  if (!canAnimate(box)) return;
  box.resizing?.cancel();
  box.style.overflow = 'hidden';
  const newHeight = box.offsetHeight;
  if (newHeight === oldHeight) {
    box.style.overflow = '';
    return;
  }
  box.resizing = box.animate([{ height: `${oldHeight}px` }, { height: `${newHeight}px` }], TIMING);
  box.resizing.onfinish = () => {
    box.style.overflow = '';
  };
}

/** The same, while what's inside slides in from one side: -1 left, 1 right. */
export function glide(box, oldHeight, direction) {
  if (!canAnimate(box)) return;
  easeHeight(box, oldHeight);
  box.firstChild.animate(
    [
      { opacity: 0, transform: `translateX(${direction * 40}px)` },
      { opacity: 1, transform: 'none' },
    ],
    TIMING,
  );
}

const PAGE_TIMING = { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' };
/** Slides a page in from the side its button is on: -1 left, 1 right. */
export function slideIn(page, direction) {
  if (!canAnimate(page)) return;
  page.sliding?.cancel();
  page.parentNode.classList.add('sliding');
  page.sliding = page.animate(
    [
      { opacity: 0, transform: `translateX(${direction * 28}%)` },
      { opacity: 1, transform: 'none' },
    ],
    PAGE_TIMING,
  );
  page.sliding.onfinish = () => page.parentNode.classList.remove('sliding');
}

// ---------- two pages side by side, while someone swipes between them ----------
/** `page` is on show as well as the open one, or ''. `drawn` has just been drawn, so opening it doesn't need to again. */
export const beside = { page: '', drawn: '' };
