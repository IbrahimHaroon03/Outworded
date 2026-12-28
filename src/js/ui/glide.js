import { wantsLessMovement } from '../device.js';

/** Eases a box from its old height to its new one while what's inside slides in from one side: -1 left, 1 right, 0 just fades. */
export function glide(box, oldHeight, direction) {
  if (wantsLessMovement() || !box.animate) return;
  const timing = { duration: 300, easing: 'cubic-bezier(.3,.8,.3,1)' };
  for (const running of box.getAnimations()) running.cancel();
  box.style.overflow = 'hidden';
  const resize = box.animate([{ height: `${oldHeight}px` }, { height: `${box.offsetHeight}px` }], timing);
  resize.onfinish = () => {
    box.style.overflow = '';
  };
  box.firstChild.animate(
    [
      { opacity: 0, transform: `translateX(${direction * 40}px)` },
      { opacity: 1, transform: 'none' },
    ],
    timing,
  );
}
