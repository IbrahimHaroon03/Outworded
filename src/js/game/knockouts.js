// Knockouts: the lowest score goes out each round until one player is left.
// Whoever taps Start sends the list of players still in. Every phone then works out who's out from the same results.
import { packSettings } from '../core/settings.js';
import { dictionary } from '../core/dictionary.js';
import { cleanName, joinNames } from '../core/text.js';
import { IS_TV } from '../device.js';
import { friendsHere, isGoneForGood, listening, nextRound, room, stillPlaying } from '../net/room.js';
import { isListed, lastKnockout, lastRound, nextSettings, resultsOf, roundKey } from '../state/roundInfo.js';
import { state } from '../state/store.js';
import { scoreRound } from './scoring.js';

const WAIT_FOR_RESULTS = 11000;

/** How a knockout round ended, or null if it isn't known yet.
 * Gives { out: [ids], left: [[id, name]], winner: [id, name] or null }. */
export function knockoutResult(round) {
  const key = roundKey(round);
  const knockout = state.knockouts[key];
  if (!knockout || !dictionary || state.activeRound?.round === round) return null;
  const results = resultsOf(round);
  const missing = knockout.p.filter(([id]) => !results[id]);
  const mayStillCome = stillPlaying(round).length || !room?.isOn() || Date.now() - listening.since < WAIT_FOR_RESULTS;
  if (missing.length && mayStillCome) return null;
  if (missing.length && state.watchedRound === key && Date.now() < state.watchedUntil) return null; // still being played

  let out = missing.map(([id]) => id); // anyone who disappeared is out
  if (!out.length) out = lowestScorer(round);
  if (out.length === knockout.p.length) out = [];
  const left = knockout.p.filter(([id]) => !out.includes(id));
  const winner = left.length === 1 ? left[0] : null;
  if (winner?.[0] === state.playerId && knockout.p.length > 1) state.knockoutsWon[key] = 1;
  else delete state.knockoutsWon[key];
  return { out, left, winner };
}

// Nobody goes out if there's a tie for last.
function lowestScorer(round) {
  const players = scoreRound(round);
  const lowest = Math.min(...players.map(({ score }) => score));
  const last = players.filter(({ score }) => score === lowest).map(({ id }) => id);
  return last.length > 1 ? [] : last;
}

/** Knocked out, and waiting in the lobby instead of watching the rest? */
export const isSittingOut = knockout =>
  !!knockout && state.sittingOut === roundKey(knockout.s) && !isListed(knockout, state.playerId);

/** Players still in, leaving out anyone the host has removed. */
export const stillIn = result => result.left.filter(([id]) => !isGoneForGood(id));

/** @param {string} [you]  who to call You. '' for nobody, if it's for someone else to read */
export function knockoutHeadline(round, result, you = state.playerId) {
  if (!result) return 'Waiting for everyone’s results…';
  const { out, winner } = result;
  if (winner) return winner[0] === you ? 'You win the knockout!' : `${winner[1]} wins the knockout!`;
  if (!out.length) return 'Tie for last. Nobody goes out!';
  const nameOf = id =>
    id === you ? 'You' : state.knockouts[roundKey(round)].p.find(([player]) => player === id)?.[1] || 'Player';
  const names = out.map(nameOf);
  if (names.length > 1) return `${joinNames(names)} are knocked out!`;
  return names[0] === 'You' ? 'You’re knocked out!' : `${names[0]} is knocked out!`;
}

/** The last round, if it was part of a knockout. */
export function knockoutInProgress() {
  const knockout = lastKnockout();
  return knockout && knockout.r === (IS_TV ? nextRound() - 1 : lastRound()) ? knockout : null;
}

/** The record for the next knockout round: carries on with whoever's left, or starts again with everyone. Null while waiting. */
export function nextKnockout() {
  const current = knockoutInProgress();
  const result = current && knockoutResult(current.r);
  if (current && !result) return null;
  const round = nextRound();
  const settings = packSettings(nextSettings());
  if (current && !result.winner && stillIn(result).length > 1) {
    return { r: round, s: current.s, i: settings, p: stillIn(result) };
  }
  const everyone = [[state.playerId, state.name], ...friendsHere().map(({ id, name }) => [id, cleanName(name)])];
  return { r: round, s: round, i: settings, p: everyone };
}

/** 'Winner', 'Out' or '' beside a player's name in the lobby. */
export function knockoutLabel(playerId) {
  const current = nextSettings().knockout && knockoutInProgress();
  const result = current && knockoutResult(current.r);
  if (!result) return '';
  if (result.winner) return result.winner[0] === playerId ? 'Winner' : '';
  return result.left.some(([id]) => id === playerId) ? '' : 'Out';
}
