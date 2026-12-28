// "How scoring works", for the game mode you're looking at. Any button with `data-how` opens it.
import { MODE } from '../config.js';
import { lengthClass, pointsFor } from '../core/words.js';
import { currentSettings } from '../state/roundInfo.js';
import { state } from '../state/store.js';
import { make, makeButton } from './dom.js';
import { lobbyMode } from './screens/lobby.js';
import { closeSheet, openSheet } from './sheet.js';

const LONGER_WORDS = ['cat', 'cats', 'carts', 'castle', 'castles'];
const EXAMPLE = 'plant';
const MY_COLOUR = '#c08cff';
const FRIEND_COLOUR = '#4be3a4';

/** The mode to explain: the one chosen on the home page, or the game you're in. */
function modeOnShow() {
  if (state.view === 'home') return state.settings.mode;
  if (state.playingAlone) return state.dailyDate ? MODE.DAILY : MODE.TIME;
  return lobbyMode(currentSettings());
}

/** The boxes for a mode. */
function boxesFor(mode) {
  const longerWords = box('Longer words score more', ...LONGER_WORDS.map(word => wordRow(word, pointsFor(word))));
  if (mode === MODE.DAILY || mode === MODE.TIME) {
    return [
      longerWords,
      box('No double points', make('p', '', 'You’re playing on your own, so every word scores the points shown.')),
    ];
  }
  const isTeams = mode === MODE.TEAMS;
  const boxes = [
    longerWords,
    sharedWord(isTeams ? 'Two people found it, even teammates' : 'Two people found it'),
    uniqueWord(),
  ];
  if (mode === MODE.KNOCKOUTS) {
    boxes.push(
      box(
        'Going out',
        make('p', '', 'The lowest score goes out each round. If there’s a tie for last, nobody goes out.'),
      ),
    );
  }
  if (isTeams) {
    boxes.push(
      box(
        'Team score',
        rule('Most points', 'the team’s total score.'),
        rule('Best average', 'average score per player.'),
      ),
    );
  }
  return boxes;
}

const box = (title, ...content) => make('div', 'hbox', make('h3', '', title), ...content);
const rule = (name, text) => make('p', '', make('b', '', `${name}: `), text);

/** A word in letter tiles in its length's colour, and what it scores. `extra` goes between them. */
function wordRow(word, points, unit = points === 1 ? 'point' : 'points', ...extra) {
  const tiles = make('div', 'htl', ...[...word.toUpperCase()].map(letter => make('b', '', letter)));
  return make('div', `hrow ${lengthClass(word)}`, tiles, ...extra, make('strong', '', points), make('small', '', unit));
}

// The same word, found by two people and then only by you, to show how double points work.
function sharedWord(title) {
  const mine = initial(state.name);
  return foundBox(
    'hbox',
    title,
    [badge(mine, MY_COLOUR), badge(mine === 'S' ? 'Z' : 'S', FRIEND_COLOUR)],
    [wordRow(EXAMPLE, pointsFor(EXAMPLE), 'points each')],
  );
}
const uniqueWord = () =>
  foundBox(
    'hbox only',
    'Only you found it',
    [badge(initial(state.name), MY_COLOUR)],
    [wordRow(EXAMPLE, pointsFor(EXAMPLE) * 2, 'points', make('i', '', '×2'))],
  );
const foundBox = (className, title, badges, rows) =>
  make('div', className, make('h3', '', ...badges, make('span', '', title)), ...rows);

const initial = name => ([...(name || 'You')][0] || 'Y').toUpperCase();
function badge(letter, colour) {
  const element = make('span', 'av', letter);
  element.style.setProperty('--c', colour);
  return element;
}

function showScoringGuide() {
  openSheet('How scoring works', [...boxesFor(modeOnShow()), makeButton('Close', 'stay', closeSheet)]);
}

export function setUpScoringGuide() {
  document.addEventListener('click', event => {
    if (event.target.closest?.('[data-how]')) showScoringGuide();
  });
}
