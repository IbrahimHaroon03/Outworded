// The daily leaderboard: you and your friends. The database only lets you see a day once you've played it.
import { state } from '../state/store.js';
import { explain, firebase, sayInstead, wasDenied } from './firebase.js';
import { sync, syncFinished, syncProblem } from './sync.js';

const FRESH_FOR = 60000;
let boards = {};
let whenLoaded = () => {};
export const onLeaderboard = then => {
  whenLoaded = then;
};
export const forgetLeaderboards = () => {
  boards = {};
};

/** A day's board: { rows, problem }. Fetches it if there isn't a recent one, and says when it arrives.
 * Each row is { id, name } plus { score, words } if they've played. */
export function leaderboard(day) {
  const board = boards[day];
  if (!board || (!board.isLoading && Date.now() - board.loadedAt > FRESH_FOR)) load(day);
  return boards[day];
}

async function load(day) {
  const board = (boards[day] = { loadedAt: Date.now(), isLoading: true });
  try {
    await syncFinished();
    if (!state.postedDays[day] && !(await sync())) throw sayInstead(syncProblem);
    const { F, db } = await firebase();
    const ids = [state.accountId, ...Object.keys(state.friends)];
    board.rows = await Promise.all(ids.map(id => loadScore(F, db, day, id)));
  } catch (problem) {
    board.problem = problem.say || explain(problem);
  }
  board.isLoading = false;
  whenLoaded();
}

async function loadScore(F, db, day, id) {
  const name = id === state.accountId ? state.name : state.friends[id];
  const online = await F.getDoc(F.doc(db, 'daily', day, 'scores', id)).catch(problem => {
    if (wasDenied(problem)) return null;
    throw problem;
  });
  if (!online?.exists()) return { id, name };
  const { s, w } = online.data();
  return { id, name, score: +s || 0, words: (Array.isArray(w) ? w : []).filter(word => /^[a-z]{3,20}$/.test(word)) };
}
