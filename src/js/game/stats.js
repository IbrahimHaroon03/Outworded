// Personal stats: one small record for every round played, and everything the Stats page shows, worked out from them.
import { packLook, readLook } from '../core/looks.js';
import { packSettings, settingsInCode, unpackSettings, MINUTES } from '../core/settings.js';
import { byLength, oneDecimal } from '../core/text.js';
import { countLengths } from '../core/words.js';
import { settingsOfRound } from '../state/roundInfo.js';
import { state } from '../state/store.js';
import { bestDaily, dailyStreak, dateKey, dayNumber } from './daily.js';
import { myLook } from '../state/levels.js';
import { highScoreFor } from './highScores.js';
import { scoreRound, sidesOf } from './scoring.js';

/**
 * @typedef {Object} RoundRecord     saved in state.history, by 'CODE-round'. Names are short as there can be hundreds
 * @property {number} i              packed settings
 * @property {number} s              score
 * @property {number} n              how many words
 * @property {Object} ln             how many of each length
 * @property {string[]} w            the ten longest words
 * @property {number} solo           1 if played alone
 * @property {number} dy             1 if it was a daily challenge
 * @property {number} p              how many players
 * @property {number} won            1 if this phone came first on its own
 * @property {number} pos            place
 * @property {number} tie            1 if first place was shared
 * @property {number} [tw]             Teams only: 1 if this phone's team won
 * @property {number} [lx]           words whose length isn't known (old rounds)
 */

/** Records this phone's part in a round. With `again`, an existing record is worked out afresh, as late results change scores. */
export function recordRound(code, round, again) {
  const key = `${code}-${round}`;
  if (!state.results[code]?.[round]?.[state.playerId] || (state.history[key] && !again)) return;
  const players = scoreRound(round, code);
  const me = players.find(({ id }) => id === state.playerId);
  const [first, second] = players;
  const isThisGame = code === state.code;
  const teams = isThisGame && state.teamRounds[key] ? sidesOf(round) : null;
  state.history[key] = {
    i: packSettings(settingsOfRound(round, code)),
    s: me.score,
    n: me.words.length,
    ln: countLengths(me.words),
    w: [...me.words].sort((a, b) => b.length - a.length).slice(0, 10),
    solo: state.playingAlone && isThisGame ? 1 : 0,
    dy: state.dailyDate && isThisGame ? 1 : 0,
    p: players.length,
    won: second && first.id === state.playerId && first.score > second.score ? 1 : 0,
    pos: 1 + players.filter(({ score }) => score > me.score).length,
    tie: second && me.score === first.score && second.score === first.score ? 1 : 0,
    ...(teams ? { tw: wonInTeams(teams) } : {}),
  };
}
const wonInTeams = ([first, second]) =>
  second && first.score > second.score && first.members.some(({ id }) => id === state.playerId) ? 1 : 0;
/** Fills in anything missing from the records: word lengths on old ones, and any rounds that were never recorded. */
export function completeRecords() {
  fillInLengths();
  for (const code in state.results) for (const round in state.results[code]) recordRound(code, +round);
}

/** Rounds from before word lengths were kept: count them from the results if they're still here, or work them out if not. */
export function fillInLengths() {
  for (const key in state.history) {
    const record = state.history[key];
    if (!record.ln && !recountLengths(key, record)) guessLengths(record);
  }
}

function recountLengths(key, record) {
  const [code, round, isOld] = key.split('-');
  if (isOld || !state.results[code]?.[round]?.[state.playerId]) return false;
  if (record.i !== undefined) state.roundSettings[key] ??= record.i;
  const me = scoreRound(+round, code).find(({ id }) => id === state.playerId);
  if (!me || me.words.length !== record.n) return false;
  record.ln = countLengths(me.words);
  return true;
}

// Only the ten longest words were kept, so the rest are worked out from the score where there's just one way it could have been.
function guessLengths(record) {
  const words = record.w || [];
  const unknown = Math.max(0, record.n - words.length);
  const shortest = words.length ? Math.min(...words.map(word => word.length)) : 0;
  const pointsLeft = record.s - words.reduce((sum, word) => sum + word.length - 2, 0);
  const fours = pointsLeft - unknown;
  const noDoubles = record.solo || record.p === 1;
  record.ln = countLengths(words);
  if (!unknown) return;
  if (shortest === 3 || (noDoubles && pointsLeft === unknown)) {
    // they can only be 3 letters
    record.ln[3] = (record.ln[3] || 0) + unknown;
  } else if (noDoubles && shortest === 4 && fours >= 0 && fours <= unknown) {
    // a mixture of 3s and 4s
    record.ln[4] += fours;
    record.ln[3] = (record.ln[3] || 0) + unknown - fours;
  } else {
    record.lx = unknown;
  }
}

export const averageWords = stats => (stats.n ? oneDecimal(stats.w / stats.n) : 0);

function modeOf(record, settings) {
  if (record.dy) return 'Daily challenge';
  if (record.solo) return 'Time challenge';
  return settings.knockout ? 'Knockouts' : settings.teams ? 'Teams' : 'Classic';
}

/**
 * Everything the Stats page shows. The names are short as friends' phones read this same summary online.
 *   n rounds, hs highest score, hn its words, hz hi hm its board size, minutes and mode, mw most words, av average score,
 *   w words found, db best daily, st streak, sd last daily's date, ko knockouts won, ln words of each length, lx length unknown,
 *   lk avatar, border and level,
 *   tc Time challenge high scores as [size, minutes, shortest word, points, words], lw longest words
 * With `forFriends`, words from today's daily are left out, or they'd give it away.
 */
export function summariseStats(forFriends) {
  fillInLengths();
  const records = Object.entries(state.history).map(([key, record]) => ({
    ...record,
    settings: unpackSettings(record.i ?? settingsInCode(key)),
  }));
  const secret = new Set(forFriends ? state.days[dateKey()]?.w : []);
  const add = pick => records.reduce((sum, record) => sum + pick(record), 0);
  const highest = records.length ? records.reduce((best, record) => (record.s > best.s ? record : best)) : null;
  const lengths = {};
  for (const { ln } of records) for (const length in ln) lengths[length] = (lengths[length] || 0) + ln[length];
  return {
    n: records.length,
    hs: highest?.s || 0,
    hn: highest?.n || 0,
    hz: highest?.settings.size || 4,
    hi: highest?.settings.minutes || 0,
    hm: highest ? modeOf(highest, highest.settings) : '',
    mw: Math.max(0, ...records.map(({ n }) => n)),
    av: records.length ? oneDecimal(add(({ s }) => s) / records.length) : 0,
    w: add(({ n }) => n),
    db: bestDaily(),
    st: dailyStreak(),
    sd: Object.keys(state.days).sort().pop() || '',
    ko: Object.keys(state.knockoutsWon).length,
    ln: lengths,
    lx: add(({ lx }) => lx || 0),
    lk: packLook(myLook()),
    tc: allHighScores(),
    lw: [...new Set(records.flatMap(({ w }) => w))]
      .filter(word => !secret.has(word))
      .sort(byLength)
      .slice(0, 5),
  };
}

function allHighScores() {
  const list = [];
  for (const size of [4, 5, 6]) {
    for (const minutes of MINUTES) {
      for (const minLetters of [3, 4, 5]) {
        const best = highScoreFor({ size, minutes, minLetters });
        if (best) list.push([size, minutes, minLetters, best.s, best.n]);
      }
    }
  }
  return list;
}

const FRIEND_NUMBERS = ['n', 'hs', 'hn', 'hz', 'hi', 'mw', 'av', 'w', 'db', 'st', 'ko'];
const FRIEND_MODES = ['Daily challenge', 'Time challenge', 'Knockouts', 'Teams', 'Classic'];
/** A friend's summary. Another phone wrote it, so only numbers and plain words get through. */
export function readFriendStats(theirs) {
  const number = x => (Number.isFinite(+x) && +x > 0 ? Math.min(+x, 1e7) : 0);
  const list = x => (Array.isArray(x) ? x : []);
  const stats = { ln: {} };
  for (const key of FRIEND_NUMBERS) stats[key] = number(theirs[key]);
  const mode = theirs.hm === 'Default' ? 'Classic' : theirs.hm; // it was called Default before version 66
  stats.hm = FRIEND_MODES.includes(mode) ? mode : '';
  for (let length = 3; length < 21; length++) {
    if (number(theirs.ln?.[length])) stats.ln[length] = number(theirs.ln[length]);
  }
  stats.tc = list(theirs.tc)
    .filter(row => Array.isArray(row) && row.length === 5 && row.every(Number.isFinite))
    .slice(0, 60);
  stats.lw = list(theirs.lw)
    .filter(word => /^[a-z]{3,20}$/.test(word))
    .slice(0, 5);
  stats.look = readLook(theirs.lk);
  const isDate = /^\d{4}-\d\d-\d\d$/.test(theirs.sd);
  if (!isDate || dayNumber(dateKey()) - dayNumber(theirs.sd) > 1) stats.st = 0; // they've missed a day since
  return stats;
}
