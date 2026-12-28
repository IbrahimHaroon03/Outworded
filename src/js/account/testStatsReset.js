// One-off: two accounts were used for testing before the game was finished, so their stats start again from nothing.
// Once each has opened version 72 or later, this file and what uses it can go.
import { state } from '../state/store.js';

const TEST_ACCOUNTS = ['uOy48gNjRBVNq6nEVEkVK6gxU2p1', 'ooPlgFR6DIa7HBdFoCGNm6Ep9ks2'];

/**
 * Clears a test account's stats: once on each phone, so an old copy can't come back, and once online.
 * A game that's on carries on. `online` is the account's own record, and `r0: 1` in it means it's been done.
 * Gives true if the stats saved online should be ignored.
 */
export async function resetTestStats(F, db, account, online) {
  if (!TEST_ACCOUNTS.includes(account)) return false;
  if (state.statsResetFor !== account) {
    clearStats();
    state.statsResetFor = account;
  }
  if (online.r0) return false;
  for (const day of Object.keys(savedDays(online))) await F.deleteDoc(F.doc(db, 'daily', day, 'scores', account));
  return true;
}

function clearStats() {
  const only = (object, key) => (key && object[key] ? { [key]: object[key] } : {});
  Object.assign(state, {
    history: {},
    bestScores: {},
    knockoutsWon: {},
    days: only(state.days, state.dailyDate), // the page that's open may be using these two
    results: only(state.results, state.code),
    postedDays: {},
  });
  if (!state.playingAlone) state.lastAlone = null;
}
function savedDays(online) {
  try {
    return JSON.parse(online.d || '{}').days || {};
  } catch {
    return {};
  }
}
/** Goes in the account's record to say it's been done. */
export const resetMark = (account, online) =>
  online.r0 || (TEST_ACCOUNTS.includes(account) && state.statsResetFor === account) ? { r0: 1 } : {};
