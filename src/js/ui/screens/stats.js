// The Stats page.
import { dictionaryReady } from '../../core/dictionary.js';
import { lettersLabel } from '../../core/settings.js';
import { plural, withCommas, wordsAndPoints } from '../../core/text.js';
import { averageWords, completeRecords, summariseStats } from '../../game/stats.js';
import { save, state } from '../../state/store.js';
import { $, make } from '../dom.js';
import { showLengthBars, tappable } from '../wordParts.js';

const ICONS = {
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H3c0 4 2 6 4 6M17 5h4c0 4-2 6-4 6M12 14v4M8 20h8"/>',
  list: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  average: '<path d="M4 20V11M10 20V5M16 20v-6M22 20H2"/>',
  pen: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>',
  book: '<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',
  ruler: '<path d="M2 8h20v9H2zM7 8v4M12 8v5M17 8v4"/>',
  calendar: '<path d="M4 6h16v14H4zM4 11h16M8 3v5M16 3v5"/>',
  fire: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 1 1 1 2 2 3 1-2 2-4 1-8z"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  crown: '<path d="M3 18L2 7l6 4 4-7 4 7 6-4-1 11z"/>',
};

export async function drawStats() {
  const isSignedIn = !!state.accountId;
  $('stout').hidden = isSignedIn;
  if (!isSignedIn) {
    $('nostats').hidden = $('statbody').hidden = true;
    $('tiles').replaceChildren();
    return;
  }
  await dictionaryReady();
  if (!state.accountId) return;
  completeRecords();
  save();
  const stats = summariseStats();
  $('nostats').hidden = stats.n > 0;
  $('statbody').hidden = !stats.n;
  if (!stats.n) return;
  $('tiles').replaceChildren(...tilesFor(stats).map(drawTile));
  showLengthBars('alens', stats.ln, noteAboutMissing(stats.lx));
  drawHighScores(stats.tc);
  $('lw').replaceChildren(
    ...stats.lw.map(word =>
      make('div', '', tappable(make('b', '', word), word), make('span', '', `${word.length} letters`)),
    ),
  );
}

/** [icon, colour, label, value, note]. The two with a note are bigger. */
const tilesFor = stats => [
  [
    'trophy',
    '#ffd84a',
    'Highest score',
    withCommas(stats.hs),
    `${stats.hm}, ${stats.hz}\u00a0×\u00a0${stats.hz}, ${stats.hi}\u00a0min`,
  ],
  ['list', '#4be3a4', 'Most words', withCommas(stats.mw), 'In one round'],
  ['average', '#5cc8ff', 'Average score', withCommas(stats.av)],
  ['pen', '#c08cff', 'Average words', withCommas(averageWords(stats))],
  ['book', '#4be3a4', 'Words found', withCommas(stats.w)],
  ['ruler', '#ff8fa8', 'Longest word', stats.lw[0] || 'None yet'],
  ['calendar', '#ff9d42', 'Best daily challenge', withCommas(stats.db)],
  ['fire', '#ff6f61', 'Daily streak', plural(stats.st, 'day')],
  ['play', '#5cc8ff', 'Rounds played', withCommas(stats.n)],
  ['crown', '#ffd84a', 'Knockouts won', withCommas(stats.ko)],
];

function drawTile([icon, colour, label, value, note]) {
  const picture = make('i');
  const number = make('div', 'big', value);
  const text = make('div', '', make('div', 'l', label), number);
  picture.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[icon]}</svg>`;
  if (note) text.append(make('small', '', note));
  else number.style.fontSize = `min(25px,calc((50vw - 88px)/${(value.length * 0.56).toFixed(2)}))`; // so long ones still fit
  const tile = make('div', note ? 'h' : 't', picture, text);
  tile.style.setProperty('--c', colour);
  return tile;
}

const noteAboutMissing = missing =>
  missing
    ? `${plural(missing, 'word')} from older rounds ${missing === 1 ? 'isn’t' : 'aren’t'} shown, because ${missing === 1 ? 'its length wasn’t' : 'their lengths weren’t'} saved.`
    : '';

/** '4 × 4, 2 min, 5+ letters' */
export const boardLabel = ([size, minutes, minLetters]) =>
  [`${size} × ${size}`, `${minutes} min`, ...lettersLabel({ minLetters })].join(', ');

function drawHighScores(scores) {
  const rows = scores.map(([size, minutes, minLetters, s, n]) =>
    make('div', '', make('b', '', boardLabel([size, minutes, minLetters])), make('span', '', wordsAndPoints({ s, n }))),
  );
  $('hs').replaceChildren(
    ...(rows.length ? rows : [make('p', '', 'None yet. Pick Time challenge on the home screen to set one.')]),
  );
}
