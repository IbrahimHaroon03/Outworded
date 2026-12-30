// How far along each achievement is, worked out from everything in this person's stats, so rounds from before there were any count too.
import { ACHIEVEMENTS, CAN_CLAIM } from '../core/achievements.js';
import { levelFor } from '../core/looks.js';
import { ANIMATED } from '../core/shopItems.js';
import { settingsInCode, unpackSettings } from '../core/settings.js';
import { myXp } from '../state/levels.js';
import { hasClaimed } from '../state/owned.js';
import { save, state } from '../state/store.js';
import { dayNumber } from './daily.js';
import { fillInLengths } from './stats.js';

/** The most days in a row they've ever played the daily. */
function longestStreak() {
  const days = Object.keys(state.days)
    .map(dayNumber)
    .sort((a, b) => a - b);
  let [longest, run, before] = [0, 0, NaN];
  for (const day of days) {
    run = day === before + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    before = day;
  }
  return longest;
}

function countEverything() {
  fillInLengths();
  const records = Object.entries(state.history);
  const count = test => records.filter(([key, record]) => test(record, key)).length;
  const best = pick => records.reduce((most, [, record]) => Math.max(most, pick(record) || 0), 0);
  const settingsOf = ({ i }, key) => unpackSettings(i ?? settingsInCode(key));
  const isWin = ({ won, tw }) => won || tw;
  const ofLength = shortest =>
    records.reduce((sum, [, { ln = {} }]) => {
      for (const length in ln) if (+length >= shortest) sum += ln[length];
      return sum;
    }, 0);
  return {
    rounds: records.length,
    wins: count(isWin),
    // Before version 97 it wasn't noted which team won, only whether they came first themselves
    teamWins: count((record, key) => (record.tw ?? record.won) && settingsOf(record, key)?.teams),
    knockouts: Object.keys(state.knockoutsWon).length,
    timeChallenges: count(({ solo, dy }) => solo && !dy),
    fullRounds: count(({ p }) => p >= 4),
    fullWins: count(record => isWin(record) && record.p >= 4),
    seconds: count(({ pos, p }) => pos === 2 && p >= 3),
    draws: count(({ tie }) => tie),
    biggerGrids: count((record, key) => settingsOf(record, key)?.size === 5),
    words: records.reduce((sum, [, { n }]) => sum + (n || 0), 0),
    sixes: ofLength(6),
    sevens: ofLength(7),
    eights: ofLength(8),
    nines: ofLength(9),
    bestScore: best(({ s }) => s),
    mostWords: best(({ n }) => n),
    dailies: Object.keys(state.days).length,
    daysInARow: longestStreak(),
    level: levelFor(myXp()).level,
    friends: Object.keys(state.friends).length,
    bought: new Set(state.ownedItems.map(id => id.replace(ANIMATED, ''))).size, // a line's two versions are one thing
  };
}

/**
 * Every achievement with how it's going: { done: how far, up to what it needs, isComplete, isClaimed, isReady: to be claimed }.
 * One that's been claimed stays complete.
 */
export function achievementsNow() {
  const counts = countEverything();
  return ACHIEVEMENTS.map(achievement => {
    const isClaimed = hasClaimed(achievement);
    const done = isClaimed ? achievement.needed : Math.min(achievement.needed, counts[achievement.counts]);
    const isComplete = done >= achievement.needed;
    return { ...achievement, done, isComplete, isClaimed, isReady: isComplete && !isClaimed };
  });
}

/** The ones completed since this was last asked, for telling them. */
export function newlyCompleted() {
  if (!CAN_CLAIM || !state.accountId || !state.syncedAt) return []; // until then this phone may not have all their stats
  const fresh = achievementsNow().filter(({ id, isReady }) => isReady && !state.toldAchievements.includes(id));
  if (!fresh.length) return [];
  state.toldAchievements = [...state.toldAchievements, ...fresh.map(({ id }) => id)];
  save();
  return fresh;
}

export function claimReward({ id }) {
  if (!CAN_CLAIM || state.claimedRewards.includes(id)) return;
  state.claimedRewards = [...state.claimedRewards, id];
  save();
}
