// Looking up which round is which, and what settings it uses.
import { dictionary } from '../core/dictionary.js';
import { makeBoard } from '../core/grid.js';
import { NORMAL_SPEED, settingsInCode, unpackSettings } from '../core/settings.js';
import { byLength } from '../core/text.js';
import { state } from './store.js';

/** The key a round's records are kept under. */
export const roundKey = round => `${state.code}-${round}`;

/** The settings a given round used. Until a round has its own, they come from the game code. */
export const settingsOfRound = (round, code = state.code) =>
  unpackSettings(state.roundSettings[`${code}-${round}`] ?? settingsInCode(code));

/** What the next round will use, with `rounds`, how many rounds make a game, and `countSpeed`. */
export const nextSettings = () => ({
  ...unpackSettings(state.lobbySettings?.i ?? settingsInCode(state.code)),
  rounds: state.lobbySettings?.n ?? 3,
  countSpeed: state.lobbySettings?.c ?? NORMAL_SPEED,
});

/** The settings that matter right now. */
export function currentSettings() {
  if (state.activeRound) return settingsOfRound(state.activeRound.round);
  return state.view === 'lobby' ? nextSettings() : settingsOfRound(state.round);
}

export const resultsOf = (round, code = state.code) => state.results[code]?.[round] || {};
export const myResult = round => state.results[state.code]?.[round]?.[state.playerId];

/** The newest of a set of round records ({ r: round, … }) belonging to this game. */
function newestOf(records) {
  let newest = null;
  for (const key in records) {
    if (key.startsWith(`${state.code}-`) && (!newest || records[key].r > newest.r)) newest = records[key];
  }
  return state.code ? newest : null;
}
export const lastKnockout = () => newestOf(state.knockouts);
export const lastTeamRound = () => newestOf(state.teamRounds);

/** The last round this phone has a result for, or watched as part of a knockout. */
export const lastRound = () =>
  Math.max(
    lastKnockout()?.r || 0,
    ...Object.keys(state.results[state.code] || {})
      .filter(myResult)
      .map(Number),
  );

/** Which game a round belongs to: [its first round, how many rounds]. */
export const gameOfRound = round => state.roundGames[roundKey(round)] || [round, 0];
export function roundName(round, [first, rounds]) {
  if (rounds > 1) return `Round ${round - first + 1} of ${rounds}`;
  return rounds === 1 ? 'One round' : `Round ${round - first + 1}`;
}

/** Knockouts and Teams start with a list of who's playing. Other rounds have none. */
export const playerList = key => state.knockouts[key] || state.teamRounds[key];
export const isListed = (list, playerId) => list.p.some(([id]) => id === playerId);

const boards = {};
/** The board for a round, made once and remembered. */
export function boardFor(code, round) {
  const { size, minLetters } = settingsOfRound(round, code);
  const key = code + round;
  return (boards[`${key}/${size}/${minLetters}`] ||= makeBoard(key, size, minLetters));
}

/** The everyday words on a board, longest first. */
export function everydayWords(board) {
  if (!board.everydayList) {
    board.everydayList = dictionary.words
      .filter((word, i) => dictionary.everyday[i] && board.wordSet.has(word))
      .sort(byLength);
  }
  return board.everydayList;
}

/** The longest word on a board: an everyday one if there's one just as long. */
export function longestWord(board) {
  const longest = [...board.words].sort(byLength)[0];
  const everyday = everydayWords(board)[0];
  return everyday?.length === longest?.length ? everyday : longest;
}
