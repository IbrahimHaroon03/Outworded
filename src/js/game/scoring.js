// Working out a round's scores. Every phone has every result, so each gets the same answer.
import { TEAM_NAMES } from '../config.js';
import { unpackWords } from '../core/bits.js';
import { readGameCode } from '../core/settings.js';
import { cleanName, oneDecimal } from '../core/text.js';
import { pointsFor } from '../core/words.js';
import { isPlayerId } from '../net/checks.js';
import {
  boardFor,
  gameOfRound,
  isListed,
  playerList,
  resultsOf,
  roundKey,
  settingsOfRound,
} from '../state/roundInfo.js';
import { state } from '../state/store.js';

/**
 * @typedef {Object} Side           a player, or in Teams a whole team
 * @property {string} id            the player's ID, or 'team0' to 'team4'
 * @property {string} name
 * @property {string[]} words
 * @property {Object} points        what each word earned: { word: points }
 * @property {number} score
 * @property {Set<string>} unique   words nobody else found
 * @property {boolean} doubles      whether unique words score double (they don't when playing alone)
 * @property {Side[]} [members]     Teams only
 * @property {number} [average]     Teams only: 1 if the score is the average
 */

/** Stores a player's result for a round. Gives false if it isn't new or isn't right. */
export function storeResult(code, round, playerId, name, packedWords) {
  if (
    !readGameCode(code) ||
    !(round > 0 && round < 1000) ||
    !isPlayerId(playerId) ||
    !/^[a-z2-7]{1,900}$/.test(packedWords)
  ) {
    return false;
  }
  const rounds = (state.results[code] ||= {});
  const results = (rounds[round] ||= {});
  const had = results[playerId];
  if (playerId === state.playerId && had) return false; // nobody else can change ours
  if (had?.m === packedWords && had.n === name) return false;
  results[playerId] = { n: cleanName(name), m: packedWords };
  return true;
}

/** Every player's score for a round, best first. A word nobody else found counts double, teammates included.
 * @returns {Side[]} */
export function scoreRound(round, code = state.code) {
  const list = playerList(`${code}-${round}`);
  const board = boardFor(code, round);
  const finders = {};
  const players = Object.entries(resultsOf(round, code))
    .filter(([id]) => !list || isListed(list, id))
    .map(([id, result]) => {
      const words = unpackWords(board, result.m);
      for (const word of words) finders[word] = (finders[word] || 0) + 1;
      return { id, name: result.n, words };
    });
  const doubles = players.length > 1;
  for (const player of players) {
    const isUnique = word => doubles && finders[word] === 1;
    player.points = {};
    player.score = 0;
    for (const word of player.words) player.score += player.points[word] = pointsFor(word) * (isUnique(word) ? 2 : 1);
    player.doubles = doubles;
    player.unique = new Set(player.words.filter(isUnique));
  }
  return players.sort((a, b) => b.score - a.score);
}

export const teamOf = (round, playerId) => state.teamRounds[roundKey(round)]?.p.find(([id]) => id === playerId)?.[2];

/** Who competes on the podium: the players, or in Teams each team that has any players.
 * @returns {Side[]} */
export function sidesOf(round) {
  const players = scoreRound(round);
  if (!state.teamRounds[roundKey(round)]) return players;
  const { average } = settingsOfRound(round);
  return TEAM_NAMES.map((name, team) =>
    makeTeam(
      name,
      team,
      players.filter(({ id }) => teamOf(round, id) === team),
      average,
    ),
  )
    .filter(({ members }) => members.length)
    .sort((a, b) => b.score - a.score);
}

// With average scoring everything is shared out between the team's players, so the count climbs to the average.
function makeTeam(name, team, members, average) {
  const share = average ? members.length || 1 : 1;
  const points = {};
  for (const member of members) {
    for (const word of member.words) points[word] = (points[word] || 0) + member.points[word] / share;
  }
  return {
    id: `team${team}`,
    name,
    average,
    words: Object.keys(points),
    points,
    score: oneDecimal(members.reduce((sum, member) => sum + member.score, 0) / share),
    unique: new Set(members.flatMap(member => [...member.unique])),
    doubles: true,
    members,
  };
}

/** Scores added up over this game's rounds so far, best first.
 * `roundInGame` counts from 1. `isFinal` is true after the game's last round. */
export function overallScores(round) {
  const [firstRound, rounds] = gameOfRound(round);
  const totals = {};
  for (const other of Object.keys(state.results[state.code] || {})) {
    const inThisGame = +other >= firstRound && +other <= round && state.roundGames[roundKey(other)]?.[0] === firstRound;
    if (!inThisGame) continue;
    for (const side of sidesOf(other)) {
      const total = (totals[side.id] ||= { id: side.id, name: side.name, score: 0 });
      total.score = oneDecimal(total.score + side.score);
      total.name = side.name;
    }
  }
  const scores = Object.values(totals).sort((a, b) => b.score - a.score);
  const roundInGame = round - firstRound + 1;
  const isFinal =
    !state.knockouts[roundKey(round)] &&
    !state.playingAlone &&
    rounds > 1 &&
    roundInGame >= rounds &&
    scores.length > 1;
  return { game: [firstRound, rounds], scores, roundInGame, isFinal };
}
