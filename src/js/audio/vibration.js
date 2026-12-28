// Buzzes. A web page can only choose how long a buzz lasts, not how hard, but on a phone a longer one feels stronger.
import { IS_TV } from '../device.js';
import { state } from '../state/store.js';

export const STRENGTH_NAMES = ['Off', 'Very light', 'Light', 'Medium', 'Strong', 'Very strong'];
const LENGTHEN = [0, 0.3, 0.6, 1, 1.6, 2.4];
const DEFAULT_STRENGTH = 3;
const SHORTEST = 8;

/** @param {number|number[]} pattern  milliseconds: a buzz, or [buzz, gap, buzz, …]
 * Never on a TV: a Chromecast can shut the whole page down when it asks for hardware that isn't there. */
export function buzz(pattern) {
  const lengthen = IS_TV ? 0 : LENGTHEN[state.settings.vibration];
  if (!lengthen || document.hidden) return;
  try {
    navigator.vibrate?.([pattern].flat().map((ms, i) => (i % 2 ? ms : Math.max(SHORTEST, Math.round(ms * lengthen)))));
  } catch {}
}

/** Turns vibration off, or back on at the strength it was at. */
export function toggleVibration() {
  const { settings } = state;
  if (settings.vibration) {
    settings.vibrationBefore = settings.vibration;
    settings.vibration = 0;
  } else {
    settings.vibration = LENGTHEN[settings.vibrationBefore] ? settings.vibrationBefore : DEFAULT_STRENGTH;
  }
}
