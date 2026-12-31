// The count after a round: every word in turn, with everyone's points climbing. This works out the order and the timing, so phones
// and TVs show the same thing. Drawing it is up to ui/screens/count.js and tv/tvCount.js.
import { celebrationLevel } from '../core/words.js';
import { boardFor, nextSettings } from '../state/roundInfo.js';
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
const LAST_FEW = 5;
/** For each counting speed, slowest first, in milliseconds:
 *  quickest, slowest  the least and most time an ordinary word gets
 *  all                shared out between the ordinary words, within those limits
 *  lastFew            the last words are never rushed
 *  celebrating        how long celebrations last, compared with normal */
const SPEEDS = [
  { quickest: 1100, slowest: 1600, all: 90000, lastFew: 1700, celebrating: 1.25 },
  { quickest: 750, slowest: 1300, all: 60000, lastFew: 1400, celebrating: 1.1 },
  { quickest: 400, slowest: 1100, all: 40000, lastFew: 1200, celebrating: 1 },
  { quickest: 135, slowest: 1100, all: 27000, lastFew: 1200, celebrating: 1 },
  { quickest: 90, slowest: 500, all: 12000, lastFew: 600, celebrating: 0.6 },
];
const CELEBRATION_TIME = [0, 1250, 1750, 2500];
const MOST_CELEBRATING = 30000;

/**
 * Plans the count: shared words first, then unique ones, and short words before long ones in each. Adds to `count`:
 *   sides, words, shared (how many of them were), times (when each word shows), doubleAt (when "Double points" shows), endsAt, totals (so far), highest (final score)
 * Gives the place of the first unique word.
 */
export function planCount(sides) {
  sides.sort((a, b) => (a.id < b.id ? -1 : 1));
  const unique = new Set(sides.flatMap(side => [...side.unique]));
  const words = [...new Set(sides.flatMap(side => side.words))].sort(
    (a, b) => unique.has(a) - unique.has(b) || a.length - b.length || (a < b ? -1 : 1),
  );
  const firstUnique = words.findIndex(word => unique.has(word));

  const speed = SPEEDS[nextSettings().countSpeed - 1];
  const ordinary = Math.max(speed.quickest, Math.min(speed.slowest, speed.all / Math.max(words.length, 1)));
  const celebrations = words.map(word => CELEBRATION_TIME[celebrationLevel(word)] * speed.celebrating);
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
    at += Math.max(isNearEnd ? Math.max(ordinary, speed.lastFew) : ordinary, celebrations[i] * squeeze);
    return showAt;
  });
  Object.assign(count, {
    sides,
    words,
    shared: firstUnique < 0 ? words.length : firstUnique,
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

/** How tall each column is, from 0 to 1. The gap to the leader is stretched a little, so it's plain to see from the first few
 * words, and the leader still has room to climb. */
export function columnHeights() {
  const { totals, highest } = count;
  const best = Math.max(...totals);
  if (!best) return totals.map(() => 0);
  const leader = LEADER_STARTS + ((1 - LEADER_STARTS) * best) / highest;
  return totals.map(total => leader * (total / best) ** STRETCH);
}
const LEADER_STARTS = 0.4;
const STRETCH = 1.25;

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
