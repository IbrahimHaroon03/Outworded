// "How scoring works", for the game mode you're looking at. Any button with `data-how` opens it.
import { MODE } from '../config.js';
import { pointsFor } from '../core/words.js';
import { currentSettings } from '../state/roundInfo.js';
import { state } from '../state/store.js';
import { make, makeButton } from './dom.js';
import { lobbyMode } from './screens/lobby.js';
import { closeSheet, openSheet } from './sheet.js';

const DOUBLE = [
  'Double points',
  'If nobody else finds your word, it scores double. A 5 letter word would get you 6 points instead of 3.',
];
const TEAM_DOUBLE = [
  'Double points',
  'A word only scores double if nobody else finds it, and that includes your teammates. If two teammates find the same word, they both score.',
];
const IN_THE_COUNT = [
  'In the count',
  '+6 is how many points a word scored. ×2 means it was doubled, and that’s already included in the points.',
];
const GOING_OUT = ['Going out', 'The lowest score goes out each round. If there’s a tie for last, nobody goes out.'];
const TEAM_TOTAL = ['Team score', 'Everyone’s points are added together.'];
const TEAM_AVERAGE = [
  'Team score',
  'Everyone’s points are added together, then divided by the number of players in the team.',
];
const ALONE = ['Double points', 'There are no double points when you play on your own.'];

/** The mode to explain, and whether Teams is using the average: the one chosen on the home page, or the game you're in. */
function modeOnShow() {
  if (state.view === 'home') return { mode: state.settings.mode, average: state.settings.average };
  if (state.playingAlone) return { mode: state.dailyDate ? MODE.DAILY : MODE.TIME };
  const settings = currentSettings();
  return { mode: lobbyMode(settings), average: settings.average };
}

/** The rules for a mode, as [heading, text]. */
function rulesFor({ mode, average }) {
  if (mode === MODE.DAILY || mode === MODE.TIME) return [ALONE];
  if (mode === MODE.KNOCKOUTS) return [DOUBLE, GOING_OUT, IN_THE_COUNT];
  if (mode === MODE.TEAMS) return [TEAM_DOUBLE, average ? TEAM_AVERAGE : TEAM_TOTAL, IN_THE_COUNT];
  return [DOUBLE, IN_THE_COUNT];
}

function showScoringGuide() {
  const table = make(
    'div',
    'how',
    ...[3, 4, 5, 6, 7].map(length => {
      const points = pointsFor('x'.repeat(length));
      return make(
        'div',
        `l${length}`,
        make('b', '', points),
        points === 1 ? 'point' : 'points',
        make('span', '', `${length} letters`),
      );
    }),
  );
  openSheet('How scoring works', [
    make('p', '', 'Longer words are worth more points. Each extra letter adds 1 more.'),
    table,
    ...rulesFor(modeOnShow()).flatMap(([title, text]) => [make('h3', '', title), make('p', '', text)]),
    makeButton('Close', '', closeSheet),
  ]);
}

export function setUpScoringGuide() {
  document.addEventListener('click', event => {
    if (event.target.closest?.('[data-how]')) showScoringGuide();
  });
}
