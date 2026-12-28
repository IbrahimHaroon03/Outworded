// A round's settings travel as one whole number, and a game code's first letter carries the basic ones.
import { CODE_LETTERS, randomCode } from './random.js';

export const MINUTES = [1, 2, 3, 5];
const TOTAL = 720; // how many different settings numbers there are
const AVERAGE = TOTAL / 2; // added on top when Teams uses the average

/**
 * @typedef {Object} RoundSettings
 * @property {number} size        4, 5 or 6 letters along each side
 * @property {number} minutes     1, 2, 3 or 5
 * @property {number} knockout    1 if the lowest score goes out
 * @property {number} minLetters  shortest word allowed: 3, 4 or 5
 * @property {number} teams       how many teams, or 0
 * @property {number} average     1 if a team's score is its average
 *
 * How the number is made up: 0-7 is 4 × 4, 8-15 is 5 × 5, 16-23 is 6 × 6 (within those: time, then knockout or not).
 * 24 and up adds the shortest word allowed and, for Teams, how many teams. 360 and up is the same again with average scoring.
 */
export function packSettings(s) {
  const basics = (s.size - 4) * 8 + MINUTES.indexOf(s.minutes) * 2 + (s.knockout ? 1 : 0);
  const extras = (s.minLetters || 3) - 3 + 3 * (s.teams ? s.teams - 1 : 0);
  return basics + 24 * extras + (s.teams && s.average ? AVERAGE : 0);
}

/** @returns {RoundSettings} */
export function unpackSettings(packed) {
  const average = packed >= AVERAGE ? 1 : 0;
  const rest = packed % AVERAGE;
  const basics = rest % 24;
  const extras = Math.trunc(rest / 24);
  return {
    size: 4 + (basics >> 3),
    minutes: MINUTES[(basics & 7) >> 1],
    knockout: basics & 1,
    minLetters: 3 + (extras % 3),
    teams: extras > 2 ? Math.trunc(extras / 3) + 1 : 0,
    average,
  };
}

export const areSettings = n => Number.isInteger(n) && n >= 0 && n < TOTAL;
export const isRoundLimit = n => [0, 1, 3, 5, 10].includes(n); // 0 means no limit
export const isCountSpeed = n => Number.isInteger(n) && n >= 1 && n <= 5;
export const NORMAL_SPEED = 3;
export const lettersLabel = s => (s.minLetters > 3 ? [`${s.minLetters}+ letters`] : []);

export const settingsInCode = code => CODE_LETTERS.indexOf(code[0]);
export function makeGameCode({ size, minutes }, knockout) {
  return CODE_LETTERS[packSettings({ size, minutes, knockout }) % 16] + randomCode(4);
}

/** Tidies up a typed or linked game code. Gives null if it can't be one. */
export function readGameCode(text) {
  const code = String(text || '')
    .trim()
    .toUpperCase();
  return /^[BCDFGHJKLMNPQRSTVWXZ]{5}$/.test(code) && settingsInCode(code) <= 15 ? code : null;
}
