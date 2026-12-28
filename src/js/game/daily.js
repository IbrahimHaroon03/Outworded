// The daily challenge: one 4 × 4 grid a day for 2 minutes, the same for everyone, one try each.
import { CODE_LETTERS } from '../core/random.js';
import { twoDigits } from '../core/text.js';
import { state } from '../state/store.js';

export const DAILY_ROUND = 900;
export const DAILY_SETTINGS = 2; // settings number 2 is 4 × 4 for 2 minutes
const DAY = 864e5;

/** '2026-12-28', by this phone's clock */
export const dateKey = (date = new Date()) =>
  `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
export const dayNumber = key => Math.round(Date.parse(`${key}T00:00:00Z`) / DAY);
/** '28 December' */
export const dayName = key =>
  new Date(`${key}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
export function dayBefore(key) {
  const date = new Date(`${key}T12:00:00`);
  date.setDate(date.getDate() - 1);
  return dateKey(date);
}

/** The game code for a day's grid. The day's number is written in the code's letters. */
export function dailyCode(key) {
  let n = dayNumber(key);
  let code = '';
  for (let i = 0; i < 4; i++) {
    code = CODE_LETTERS[n % 20] + code;
    n = Math.trunc(n / 20);
  }
  return `G${code}`;
}

/** The best daily score, leaving out one day if asked. */
export const bestDaily = (except = '') =>
  Math.max(
    0,
    ...Object.entries(state.days)
      .filter(([key]) => key !== except)
      .map(([, day]) => day.s),
  );

/** Days played in a row, up to today or yesterday. */
export function dailyStreak() {
  const played = new Set(Object.keys(state.days).map(dayNumber));
  let day = dayNumber(dateKey());
  let streak = 0;
  if (!played.has(day)) day--;
  while (played.has(day--)) streak++;
  return streak;
}
