// The celebration when a round is won, over the whole page: the winner's own effect from the shop, or confetti.
import { IS_TV, wantsLessMovement } from '../device.js';
import { tvShowingScores } from '../net/tvLink.js';
import { $ } from './dom.js';
import { playOn } from './winEffects.js';

let stop = () => {};

export function stopConfetti() {
  stop();
  $('conf').hidden = true;
}

/** Starts it. Not for anyone who's asked for less movement, or on a phone whose TV is showing it. */
export function throwConfetti(effect) {
  stopConfetti();
  if (tvShowingScores() || wantsLessMovement()) return;
  const canvas = $('conf');
  canvas.hidden = false;
  stop = playOn(canvas, effect, {
    width: innerWidth,
    height: innerHeight,
    sharpness: IS_TV ? 1 : Math.min(2, devicePixelRatio || 1),
    whenDone: () => {
      canvas.hidden = true;
    },
  });
}
