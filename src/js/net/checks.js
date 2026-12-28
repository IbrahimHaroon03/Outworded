// Anything from another phone could be wrong, so it's checked here before it's used.
import { areSettings, isRoundLimit } from '../core/settings.js';
import { cleanName } from '../core/text.js';
import { readTaunt } from '../core/taunts.js';

export const isPlayerId = id => /^[a-z0-9]{6}$/.test(id);
const isWhole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;

/** [first round of the game, rounds in it] */
export const isGame = game =>
  Array.isArray(game) && game.length === 2 && isWhole(game[0], 1, 999) && isRoundLimit(game[1]);

/** [ID, when it was sent, their own words if they typed it] */
export const isTaunt = taunt => Array.isArray(taunt) && Number.isFinite(taunt[1]) && !!readTaunt(taunt[0], taunt[2]);

/** [[player, their visit], …] */
export const isRemovedList = list =>
  Array.isArray(list) &&
  list.length <= 30 &&
  list.every(entry => Array.isArray(entry) && isPlayerId(entry[0]) && /^[a-z0-9]{0,6}$/.test(entry[1]));

/** { player: team } */
export const areTeamChoices = choices =>
  choices &&
  typeof choices === 'object' &&
  !Array.isArray(choices) &&
  Object.entries(choices).length <= 60 &&
  Object.entries(choices).every(([id, team]) => isPlayerId(id) && isWhole(team, 0, 4));

/** { v: version, i: packed settings, n: rounds } that are newer than ours */
export const areNewerSettings = (theirs, ours) =>
  theirs &&
  areSettings(theirs.i) &&
  isRoundLimit(theirs.n) &&
  Number.isInteger(theirs.v) &&
  theirs.v > (ours?.v || 0) &&
  theirs.v < 1e6;

/** A knockout round's list of players, tidied up, or null. */
export function readKnockout(k) {
  if (
    !k ||
    !isWhole(k.r, 1, 999) ||
    !isWhole(k.s, 1, k.r) ||
    !Array.isArray(k.p) ||
    k.p.length > 40 ||
    !areSettings(k.i)
  ) {
    return null;
  }
  const players = k.p.filter(p => Array.isArray(p) && isPlayerId(p[0])).map(p => [p[0], cleanName(p[1])]);
  return players.length ? { r: k.r, s: k.s, i: k.i, p: players } : null;
}

/** A Teams round's list of players and their teams, tidied up, or null. */
export function readTeamRound(k) {
  if (!k || !isWhole(k.r, 1, 999) || !Array.isArray(k.p) || k.p.length > 40) return null;
  const players = k.p
    .filter(p => Array.isArray(p) && isPlayerId(p[0]) && isWhole(p[2], 0, 4))
    .map(p => [p[0], cleanName(p[1]), p[2]]);
  return players.length ? { r: k.r, p: players } : null;
}
