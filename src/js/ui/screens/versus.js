// Your stats beside a friend's, with whoever's ahead in their colour. Yours are on the left.
import { friendStats } from '../../account/friends.js';
import { plural, withCommas } from '../../core/text.js';
import { averageWords, summariseStats } from '../../game/stats.js';
import { state } from '../../state/store.js';
import { $, labelled, make, makeButton } from '../dom.js';
import { accountBadge } from '../playerColours.js';
import { tappable } from '../wordParts.js';
import { boardLabel } from './stats.js';

const BACK_ARROW =
  '<svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2L2 10l8 8"/></svg>';

/** @param {() => void} goBack */
export function drawVersus(friendId, goBack) {
  const name = state.friends[friendId];
  const { stats: theirs, problem } = friendStats(friendId);
  const mine = summariseStats();
  const back = labelled(makeButton('Friends', 'fback', goBack), 'Back to friends');
  back.insertAdjacentHTML('afterbegin', BACK_ARROW);
  const person = (className, id, badgeName, shown) =>
    make('div', className, accountBadge(id, badgeName), make('b', '', shown));
  const top = [
    back,
    make('div', 'vh', person('a', state.accountId, state.name, 'You'), person('b', friendId, name, name)),
    make('p', 'vkey', make('b', '', 'Blue'), ' means you’re ahead. ', make('b', '', 'Orange'), ` means ${name} is.`),
  ];
  const rest = theirs
    ? [
        card(...mainRows(mine, theirs)),
        make('h2', '', 'Words by length'),
        card(...lengthRows(mine.ln, theirs.ln)),
        ...highScoreCard(mine.tc, theirs.tc),
        ...longestWordsCard(mine.lw, theirs.lw),
      ]
    : [make('p', '', problem || 'Loading…')];
  $('fone').replaceChildren(...top, ...rest);
}
const card = (...rows) => make('div', 'card vs', ...rows);

/**
 * One line of the comparison.
 * @param {string} label
 * @param {Array} mine    [what's shown, the number that decides who's ahead, a small note]
 * @param {Array} theirs  the same
 */
function row(label, [myValue, myNumber, myNote], [theirValue, theirNumber, theirNote], isBig) {
  const side = (className, value, note, isAhead) =>
    make(
      'div',
      className + (isAhead ? ' win' : ''),
      value instanceof Node ? value : make('b', '', value),
      ...(note ? [make('small', '', note)] : []),
    );
  return make(
    'div',
    `vr${isBig ? ' big1' : ''}`,
    side('a', myValue, myNote, myNumber > theirNumber),
    make('span', '', label),
    side('b', theirValue, theirNote, theirNumber > myNumber),
  );
}

const number = n => [withCommas(n), n];
const days = n => [plural(n, 'day'), n];
const wordOrDash = word => (word ? tappable(make('b', '', word), word) : '–');
const byWord = word => [wordOrDash(word), word?.length || 0];
const whereFrom = stats => (stats.hs ? `${stats.hm}, ${stats.hz} × ${stats.hz}, ${stats.hi} min` : '');

function mainRows(mine, theirs) {
  const compare = (label, pick) => row(label, pick(mine), pick(theirs));
  return [
    row('Highest score', [...number(mine.hs), whereFrom(mine)], [...number(theirs.hs), whereFrom(theirs)], true),
    compare('Most words in a round', ({ mw }) => number(mw)),
    compare('Average score', ({ av }) => number(av)),
    compare('Average words', stats => number(averageWords(stats))),
    compare('Rounds played', ({ n }) => number(n)),
    compare('Words found', ({ w }) => number(w)),
    compare('Longest word', ({ lw }) => byWord(lw[0])),
    compare('Best daily challenge score', ({ db }) => number(db)),
    compare('Daily streak', ({ st }) => days(st)),
    compare('Knockouts won', ({ ko }) => number(ko)),
  ];
}

/** Bars growing out from the middle, for each word length. */
function lengthRows(mine, theirs) {
  const longest = Math.max(6, ...[mine, theirs].flatMap(counts => Object.keys(counts).map(Number)));
  const most = Math.max(1, ...Object.values(mine), ...Object.values(theirs));
  const rows = [];
  const side = (className, amount) => {
    const bar = make('i');
    bar.style.width = amount ? `max(6px,calc((100% - 36px)*${amount / most}))` : '0';
    return make('div', className, make('b', '', withCommas(amount)), bar);
  };
  for (let length = 3; length <= longest; length++) {
    rows.push(
      make(
        'div',
        'vb',
        side('a', mine[length] || 0),
        make('span', '', `${length} letters`),
        side('b', theirs[length] || 0),
      ),
    );
  }
  return rows;
}

/** Every board either of you has a Time challenge high score on, smallest and shortest first. */
function highScoreCard(mine, theirs) {
  const boards = {};
  const collect = (scores, who) => {
    for (const score of scores) (boards[score.slice(0, 3)] ||= { board: score })[who] = score;
  };
  collect(mine, 'mine');
  collect(theirs, 'theirs');
  const list = Object.values(boards).sort(({ board: a }, { board: b }) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  const side = score => (score ? [withCommas(score[3]), score[3], plural(score[4], 'word')] : ['–', 0, '']);
  return list.length
    ? [
        make('h2', '', 'Time challenge high scores'),
        card(...list.map(entry => row(boardLabel(entry.board), side(entry.mine), side(entry.theirs)))),
      ]
    : [];
}

function longestWordsCard(mine, theirs) {
  const rows = Math.max(mine.length, theirs.length);
  const list = Array.from({ length: rows }, (_, i) => row('', [wordOrDash(mine[i]), 0], [wordOrDash(theirs[i]), 0]));
  return rows ? [make('h2', '', 'Longest words'), card(...list)] : [];
}
