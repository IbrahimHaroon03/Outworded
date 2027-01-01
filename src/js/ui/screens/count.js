// The count on a phone: every word in turn on a small grid, with columns climbing, then the podium.
import { playEffect } from '../../audio/effects.js';
import { findPath, tileText } from '../../core/grid.js';
import { dictionaryReady } from '../../core/dictionary.js';
import { cleanName, oneDecimal, ordinal, plural, waitingFor } from '../../core/text.js';
import { celebrationLevel, lengthClass } from '../../core/words.js';
import { TEAM_SHORT_NAMES } from '../../config.js';
import { wantsLessMovement } from '../../device.js';
import {
  clearCount,
  columnHeights,
  count,
  countWordsDue,
  openCount,
  planCount,
  popPitch,
  skipToEnd,
  startCountTimer,
  stopCountTimer,
} from '../../game/count.js';
import { knockoutResult } from '../../game/knockouts.js';
import { sidesOf } from '../../game/scoring.js';
import { stillPlaying } from '../../net/room.js';
import { gameOfRound, resultsOf, roundKey, roundName } from '../../state/roundInfo.js';
import { redraw } from '../../state/redraw.js';
import { save, state } from '../../state/store.js';
import { stopConfetti } from '../confetti.js';
import { $, make, replayClass, scrollToTop } from '../dom.js';
import { drawLookAtTv } from '../lookAtTv.js';
import { fillRoundMix, roundMix } from '../mixBar.js';
import { playerBadge } from '../playerColours.js';
import { drawRace, moveRace } from '../race.js';
import { drawRoundButtons } from '../roundButtons.js';
import { addSparks } from '../sparks.js';
import { drawPodium, showWinner } from './podium.js';

const FADE_OUT = 270;
const GIVE_UP_AFTER = 5000; // milliseconds
const WOW_SIZE = [0, 1.1, 1.2, 1.34];
const SPARK_DISTANCE = 120;
const MOST_COLUMNS = 6; // with more than this it's a list
const PLACES = 6; // on the list: the first five and you
const COLUMN_BASE = 58; // pixels, enough for the place and the points

/** Opens the page and starts counting. Does nothing if a count is already on show. */
export async function drawCount() {
  drawLookAtTv();
  await dictionaryReady();
  if (state.view !== 'reveal' || count) return;
  openCount();
  drawEmptyPage();
  drawRoundButtons();
  startCountTimer(step);
  step();
}

const SMALLEST_HEADING = 19; // pixels
/** The heading, always on one line while the words are counted, or the grid under it would move. */
function say(text) {
  const heading = $('rhead');
  if (heading.textContent === text && heading.classList.contains('oneline')) return;
  heading.textContent = text;
  heading.classList.add('oneline');
  heading.style.fontSize = '';
  let size = parseFloat(getComputedStyle(heading).fontSize);
  while (heading.scrollWidth > heading.clientWidth && size > SMALLEST_HEADING) {
    size -= 1;
    heading.style.fontSize = `${size}px`;
  }
}
/** For the podium, where a long name can take two lines. */
function letHeadingWrap() {
  $('rhead').classList.remove('oneline');
  $('rhead').style.fontSize = '';
}

function drawEmptyPage() {
  const { board, round } = count;
  const grid = $('rgrid');
  const knockout = state.knockouts[roundKey(round)];
  grid.className = `grid s${board.size}`;
  grid.style.gridTemplateColumns = `repeat(${board.size},1fr)`;
  grid.replaceChildren(...board.letters.map(letter => make('b', '', tileText(letter))));
  for (const id of ['rword', 'cols', 'rmix']) $(id).replaceChildren();
  $('cols').classList.remove('race', 'cut');
  $('rtot').textContent = '';
  $('counting').hidden = false;
  $('podium').hidden = true;
  $('counting').classList.remove('leave');
  $('rhead').classList.remove('leave', 'arrive');
  stopConfetti();
  $('rlabel').textContent = knockout
    ? `Round ${round - knockout.s + 1}, ${knockout.p.length} players`
    : roundName(round, gameOfRound(round));
}

/** Runs about 12 times a second: waits for everyone's results, counts any words that are due, then shows the podium. */
export function step() {
  if (state.view !== 'reveal' || !count) {
    stopCountTimer();
    clearCount();
    return;
  }
  drawLookAtTv();
  if (!count.startedAt && !startCounting()) return;
  const elapsed = Date.now() - count.startedAt;
  const isEnding = elapsed >= count.endsAt;
  if (elapsed >= count.doubleAt && !count.saidDouble) {
    count.saidDouble = true;
    if (!isEnding) sayDoublePoints();
  }
  const word = countWordsDue(elapsed);
  if (word) drawWord(word, isEnding ? 0 : celebrationLevel(word));
  if (isEnding) finishCounting();
}

/** Once every result is in, works out the scores and draws the columns. Gives false while still waiting. */
function startCounting() {
  const { round } = count;
  const now = Date.now();
  const knockout = state.knockouts[roundKey(round)];
  const wait = text => {
    say(text);
    count.waitingSince = now;
    return false;
  };
  const late = stillPlaying(round).map(({ name }) => cleanName(name));
  if (late.length) return wait(waitingFor(late));
  if (knockout && !knockoutResult(round)) {
    const missing = knockout.p.filter(([id]) => !resultsOf(round)[id]).map(([, name]) => name);
    return wait(missing.length ? waitingFor(missing) : 'Time’s up!');
  }
  const sides = sidesOf(round);
  if (sides.length < 2) {
    // nobody to compare with
    say('Time’s up!');
    if (knockout || now - count.waitingSince > GIVE_UP_AFTER) {
      state.view = 'results';
      save();
      redraw();
    }
    return false;
  }
  const firstUnique = planCount(sides);
  count.startedAt = now;
  if (straightToPodium) {
    straightToPodium = false;
    skipToEnd();
    count.leaving = true;
  }
  say(firstUnique ? 'Counting the words' : 'Get ready…');
  if (sides.length > MOST_COLUMNS) {
    drawRace($('cols'), sides, {
      badge: ({ id, name }) => playerBadge(id, name),
      nameOf: ({ id, name }) => (id === state.playerId ? 'You' : name),
      mine: state.playerId,
      places: PLACES,
    });
  } else $('cols').replaceChildren(...sides.map(side => drawColumn(side, sides.length)));
  $('rmix').replaceChildren(roundMix());
  drawColumns();
  return true;
}

function drawColumn({ id, name, words, members }, howMany) {
  const label = members && howMany > 2 ? TEAM_SHORT_NAMES[+id[4]] : id === state.playerId ? 'You' : name; // short names if there are lots
  return make(
    'div',
    'col',
    make('div', 'pop'),
    make('div', 'pillar', make('small'), make('div', 'big', '0')),
    make('div', 'who', label, make('small', '', plural(words.length, 'word'))),
  );
}

/** Moves the columns to the scores so far. `word` is the one just counted, whose points pop up over those who found it. */
function drawColumns(word) {
  const { sides, totals } = count;
  fillRoundMix($('rmix').firstChild);
  if ($('cols').classList.contains('race')) {
    moveRace($('cols'), totals, word);
    return;
  }
  const best = Math.max(...totals);
  const heights = columnHeights();
  const box = $('cols');
  const [popRoom, , nameRoom] = [...box.firstChild.children].map(part => part.offsetHeight);
  const room = box.clientHeight - popRoom - nameRoom - COLUMN_BASE;
  [...box.children].forEach((column, i) => {
    const [pop, pillar] = column.children;
    const [place, points] = pillar.children;
    const total = totals[i];
    column.classList.toggle('lead', best > 0 && total === best);
    pillar.style.height = `${COLUMN_BASE + room * heights[i]}px`;
    place.textContent = best ? ordinal(1 + totals.filter(other => other > total).length) : '';
    points.textContent = oneDecimal(total);
    pop.className = `pop ${word ? lengthClass(word) : ''}`;
    pop.replaceChildren(
      ...(word && sides[i].words.includes(word) ? [make('span', '', `+${oneDecimal(sides[i].points[word])}`)] : []),
    );
  });
}

function sayDoublePoints() {
  say(count.next ? 'Now the unique words!' : 'All unique words!');
  replayClass($('rhead'), 'arrive');
  for (const tile of $('rgrid').children) tile.classList.remove('on');
  $('rword').classList.remove('wow');
  $('rword').replaceChildren(make('b', 'uqb', 'Double points'));
  drawColumns();
  playEffect('go');
}

/** `level` is how big a celebration it gets, from 0 to 3. */
function drawWord(word, level) {
  const { board, sides, words, next } = count;
  const finders = sides.filter(side => side.words.includes(word));
  const box = $('rword');
  if (level) playEffect('big', level);
  else if (next < words.length || !count.leaving) playEffect('pop', popPitch());
  const path = findPath(board.letters, board.size, word) || [];
  const colour = lengthClass(word);
  const isUnique = finders.length === 1 && finders[0].unique.has(word);
  [...$('rgrid').children].forEach((tile, square) => tile.classList.toggle('on', path.includes(square)));
  $('rgrid').className = `grid s${board.size} ${colour}`;
  box.replaceChildren(
    make('b', colour, word),
    make('span', colour, `+${oneDecimal(finders[0].points[word])}`),
    ...(isUnique ? [make('i', '', '×2')] : []),
  );
  if (word.length > 9) box.firstChild.style.fontSize = '24px';
  box.classList.toggle('wow', !!level);
  if (level) {
    box.style.setProperty('--s', WOW_SIZE[level]);
    addSparks(box, SPARK_DISTANCE, level);
  }
  say(level ? `${word.length} letters!` : count.saidDouble ? 'Now the unique words!' : 'Counting the words');
  drawColumns(word);
}

/** Fades the counting out, then comes back here to bring the podium in. */
function finishCounting() {
  stopCountTimer();
  const { sides } = count;
  count.totals = sides.map(({ score }) => score);
  if (!count.leaving) {
    const mine = count;
    count.leaving = true;
    for (const id of ['counting', 'rhead']) $(id).classList.add('leave');
    setTimeout(
      () => {
        if (count === mine && state.view === 'reveal') step();
      },
      wantsLessMovement() ? 0 : FADE_OUT,
    );
    return;
  }
  $('rhead').classList.remove('leave');
  for (const id of ['rhead', 'podium']) replayClass($(id), 'arrive');
  count.done = true;
  letHeadingWrap();
  showWinner(count.round, sides);
  drawPodium(sides, state.knockouts[roundKey(count.round)] ? knockoutResult(count.round) : null);
  drawRoundButtons();
}

// ---------- moving between the count, the podium and Breakdown ----------
let straightToPodium = false;
/** From Breakdown: straight to the podium, without counting again. */
export function openPodium() {
  straightToPodium = true;
  clearCount();
  state.view = 'reveal';
  save();
  redraw();
  scrollToTop();
}
export function openBreakdown() {
  stopConfetti();
  state.view = 'results';
  save();
  redraw();
  scrollToTop();
}

export function setUpCount() {
  $('rnext').onclick = () => {
    if (count?.leaving && !count.done) return; // already on its way
    if (count?.startedAt && !count.done) {
      skipToEnd();
      step();
    } else openBreakdown();
  };
}
