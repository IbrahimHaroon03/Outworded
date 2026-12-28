// The count after a round: every word in turn, with everyone's points climbing. This works out the order and the timing, so phones
// and TVs show the same thing. Drawing it is up to ui/screens/count.js and tv/tvCount.js.
import { celebrationLevel } from '../core/words.js';
import { boardFor } from '../state/roundInfo.js';
import { state } from '../state/store.js';

/** The count on show, or null.
 *  round, board
 *  waitingSince  when it last had to wait for someone's result
 *  startedAt     when the counting began, or 0. Moving this back skips ahead
 *  next          how many words have been counted
 *  leaving       true once the counting has faded out
 *  done          true once the podium is up
 *  saidDouble    true once the unique words have started
 *  and everything planCount() adds */
export let count = null;
export const clearCount = () => {
  count = null;
};
export function openCount() {
  count = {
    round: state.round,
    board: boardFor(state.code, state.round),
    waitingSince: Date.now(),
    startedAt: 0,
    next: 0,
  };
}

let timer = 0;
export const stopCountTimer = () => clearInterval(timer);
export function startCountTimer(step) {
  stopCountTimer();
  timer = setInterval(step, 80);
}

const FIRST_WORD_AT = 900;
const DOUBLE_POINTS_PAUSE = 1900;
const PAUSE_AT_END = 300;
const QUICKEST = 135;
const SLOWEST = 1100;
const WHOLE_COUNT = 27000; // time for each ordinary word
const LAST_FEW = 5;
const LAST_FEW_AT_LEAST = 1200; // the last words are never rushed
const CELEBRATION_TIME = [0, 1250, 1750, 2500];
const MOST_CELEBRATING = 30000;

/**
 * Plans the count: shared words first, then unique ones, and short words before long ones in each. Adds to `count`:
 *   sides, words, times (when each word shows), doubleAt (when "Double points" shows), endsAt, totals (so far), highest (final score)
 * Gives the place of the first unique word.
 */
export function planCount(sides) {
  sides.sort((a, b) => (a.id < b.id ? -1 : 1));
  const unique = new Set(sides.flatMap(side => [...side.unique]));
  const words = [...new Set(sides.flatMap(side => side.words))].sort(
    (a, b) => unique.has(a) - unique.has(b) || a.length - b.length || (a < b ? -1 : 1),
  );
  const firstUnique = words.findIndex(word => unique.has(word));

  const ordinary = Math.max(QUICKEST, Math.min(SLOWEST, WHOLE_COUNT / Math.max(words.length, 1)));
  const celebrations = words.map(word => CELEBRATION_TIME[celebrationLevel(word)]);
  const total = celebrations.reduce((sum, time) => sum + time, 0);
  const squeeze = Math.min(1, MOST_CELEBRATING / Math.max(1, total)); // with lots of long words, each gets a little less time

  let at = FIRST_WORD_AT;
  let doubleAt = Infinity;
  const times = words.map((_, i) => {
    if (i === firstUnique) {
      doubleAt = at;
      at += DOUBLE_POINTS_PAUSE;
    }
    const showAt = at;
    const isNearEnd = i >= words.length - LAST_FEW;
    at += Math.max(isNearEnd ? Math.max(ordinary, LAST_FEW_AT_LEAST) : ordinary, celebrations[i] * squeeze);
    return showAt;
  });
  Object.assign(count, {
    sides,
    words,
    times,
    doubleAt,
    endsAt: Math.ceil(at + PAUSE_AT_END), // whole, or skipping to the end could stop just short of it
    totals: sides.map(() => 0),
    highest: Math.max(1, ...sides.map(({ score }) => score)),
  });
  return firstUnique;
}

/** Counts every word that's due by now, adding up the points. Gives the last one, or null if none were due. */
export function countWordsDue(elapsed) {
  let word = null;
  while (count.next < count.words.length && elapsed >= count.times[count.next]) {
    word = count.words[count.next++];
    count.sides.forEach((side, i) => {
      count.totals[i] += side.points[word] || 0;
    });
  }
  return word;
}

export const skipToEnd = () => {
  count.startedAt = Date.now() - count.endsAt;
};
/** 0 to 10: the pop for each word gets higher as the count goes on. */
export const popPitch = () => Math.floor((count.next / count.words.length) * 10);

/** 1 for the best score, and the same number for ties. */
export const placeOf = (side, all) => 1 + all.filter(other => other.score > side.score).length;
export const bestFirst = sides => [...sides].sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));

/** How far up its podium bar is, from 0 to 1. They rise third place first. */
export function podiumRise(seconds, place, bars) {
  const progress = Math.min(1, Math.max(0, (seconds - (bars - 1 - place) * 0.3) / 0.7));
  return 1 - (1 - progress) ** 3;
}
export const CROWN_AT = 1.3;
export const PODIUM_SETTLED = 1.6; // seconds
