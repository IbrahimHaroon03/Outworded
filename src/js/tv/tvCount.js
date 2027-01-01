// The count, laid out for a big screen. The order and timing come from game/count.js, the same as on a phone.
import { playEffect } from '../audio/effects.js';
import { dictionaryReady } from '../core/dictionary.js';
import { cleanName, joinNames, oneDecimal, plural, waitingFor } from '../core/text.js';
import { celebrationLevel, lengthClass } from '../core/words.js';
import { clearCount, columnHeights, count, countWordsDue, openCount, planCount, popPitch, skipToEnd, startCountTimer, stopCountTimer } from '../game/count.js';
import { knockoutResult } from '../game/knockouts.js';
import { scoreRound, sidesOf } from '../game/scoring.js';
import { hostId } from '../net/host.js';
import { friendsHere, stillPlaying } from '../net/room.js';
import { resultsOf, roundKey } from '../state/roundInfo.js';
import { redraw } from '../state/redraw.js';
import { state } from '../state/store.js';
import { make, replayClass } from '../ui/dom.js';
import { gridPicture } from '../ui/gridPicture.js';
import { BAR, onBar } from '../ui/barShape.js';
import { drawRace, moveRace } from '../ui/race.js';
import { colourOf } from '../ui/playerColours.js';
import { fillRoundMix, roundMix } from '../ui/mixBar.js';
import { addSparks } from '../ui/sparks.js';
import { drawTvPodium } from './tvPodium.js';
import { isNewPicture, letterTiles, onTvPage, showOnTvPage, tvBadge } from './tvParts.js';
import { markStep } from './tvReport.js';

const FADE_OUT = 520; const SHOW_TIMES_UP_FOR = 700; const ONE_PLAYER_AFTER = 1500; const NOBODY_AFTER = 6000;             // milliseconds
const WOW_SIZE = [0, 1.03, 1.07, 1.12]; const SPARK_DISTANCE = 330;
const MOST_COLUMNS = 10; const MOST_IN_RACE = 20;                        // with more than ten it's a list
const MANY = 6;                                                          // more sides than this get thinner columns

export async function drawTvCount() {
  markStep('reveal');
  await dictionaryReady();
  if (state.view !== 'reveal' || (count && count.round === state.round)) return;
  isNewPicture('reveal');
  openCount();
  showOnTvPage(make('div', 'cwrap',
    make('div', 'cnt', make('h1', 'ch1'), make('div', 'wd'), make('div', 'by'), make('div', 'cols')),
    make('div', 'cg', make('div', 'cgrid'), make('div', 'cmix'))));
  drawGrid('');
  startCountTimer(step);
  step();
}

function step() {
  if (state.view !== 'reveal' || !count) { stopCountTimer(); clearCount(); return; }
  if (!count.startedAt && !startCounting()) return;
  const hostSkipped = friendsHere().some(friend => friend.id === hostId() && friend.skipCount === count.round);
  if (hostSkipped && !count.done && !count.leaving) count.startedAt = Math.min(count.startedAt, Date.now() - count.endsAt);
  const elapsed = Date.now() - count.startedAt; const isEnding = elapsed >= count.endsAt;
  if (elapsed >= count.doubleAt && !count.saidDouble) {
    count.saidDouble = true;
    if (!isEnding) sayDoublePoints();
  }
  const word = countWordsDue(elapsed);
  if (word && !isEnding) drawWord(word);
  if (isEnding) finishCounting();
}

/** Once every result is in, works out the scores and draws the columns. Gives false while still waiting. */
function startCounting() {
  const { round } = count; const now = Date.now(); const knockout = state.knockouts[roundKey(round)];
  const wait = text => { drawHeading(text); count.waitingSince = now; return false; };
  const late = stillPlaying(round).map(({ name }) => cleanName(name));
  if (late.length) return wait(waitingFor(late));
  if (knockout && !knockoutResult(round)) {
    const missing = knockout.p.filter(([id]) => !resultsOf(round)[id]).map(([, name]) => name);
    return wait(missing.length ? waitingFor(missing) : 'Time’s up!');
  }
  const sides = sidesOf(round); const waited = now - count.waitingSince;
  if (sides.length < 2) {
    drawHeading('Time’s up!');
    if (waited < (sides.length ? ONE_PLAYER_AFTER : NOBODY_AFTER)) return false;
    if (!sides.length) {                                                 // nobody's result ever came
      stopCountTimer();
      clearCount();
      state.view = 'lobby';
      redraw();
      return false;
    }
  }
  if (waited < SHOW_TIMES_UP_FOR) { drawHeading('Time’s up!'); return false; }
  markStep('plan');
  planCount(sides);
  count.startedAt = now;
  count.players = scoreRound(round);
  if (sides.length < 2) skipToEnd();                                     // nothing to compare, so straight to the score
  drawHeading(count.words.length && count.doubleAt > 900 ? 'Counting the words' : 'Get ready…');
  const isMany = sides.length > MANY;
  onTvPage('.cwrap').classList.toggle('lots', isMany);
  onTvPage('.cols').className = `cols${isMany ? ' many' : ''}`;
  if (sides.length > 1) onTvPage('.cmix').replaceChildren(roundMix());
  if (sides.length > MOST_COLUMNS) {
    onTvPage('.cols').className = 'cols';
    drawRace(onTvPage('.cols'), sides, { badge: ({ id, name }) => tvBadge(id, name, 32), colourOf: ({ id }) => colourOf(id), places: MOST_IN_RACE, across: 2 });
  } else onTvPage('.cols').replaceChildren(...sides.map(side => drawColumn(side, isMany)));
  drawColumns();
  return true;
}

function drawHeading(text, isYellow) {
  const heading = onTvPage('.ch1');
  if (heading.textContent === text) return;
  heading.textContent = text;
  heading.classList.toggle('u', !!isYellow);
  replayClass(heading, 'arrive');
}
/** The grid beside the count, with a line through the letters of the word being counted. */
function drawGrid(word) {
  const box = onTvPage('.cg');
  box.className = `cg ${word ? lengthClass(word) : ''}`;
  box.firstChild.innerHTML = gridPicture(count.board, word, true);
}

const badgeSize = isMany => (isMany ? 56 : 88);
function drawColumn({ id, name, words }, isMany) {
  const column = make('div', 'col');
  column.append(make('div', 'pop'), onBar(tvBadge(id, name, badgeSize(isMany)), column, isMany ? BAR.TV_THIN : BAR.TV_COUNT, colourOf(id)), make('div', 'pil', make('b', '', '0')),
    make('div', 'nm', make('b', '', name), make('small', '', plural(words.length, 'word'))));
  column.style.setProperty('--c', colourOf(id));
  return column;
}
/** Moves the columns to the scores so far. The tallest gets whatever room is left, so the names never slide off the bottom. */
function drawColumns(word) {
  if (count.sides.length > 1) fillRoundMix(onTvPage('.cmix').firstChild);
  if (onTvPage('.cols').classList.contains('race')) { moveRace(onTvPage('.cols'), count.totals, word); return; }
  const { sides, totals } = count; const heights = columnHeights(); const badge = badgeSize(sides.length > MANY); const box = onTvPage('.cols');
  const lowest = badge * 0.5 + 98; const room = box.clientHeight - 54 - badge * 0.5 - (box.querySelector('.nm')?.offsetHeight || 0); const tallest = Math.max(lowest + 10, room);
  [...box.children].forEach((column, i) => {
    const [pop, , pillar] = column.children; const side = sides[i];
    pillar.style.height = `${lowest + (tallest - lowest) * heights[i]}px`;
    pillar.firstChild.textContent = oneDecimal(totals[i]);
    pop.className = `pop ${word ? lengthClass(word) : ''}`;
    pop.replaceChildren(...(word && side.words.includes(word) ? [make('span', '', `+${oneDecimal(side.points[word])}`)] : []));
  });
}

function sayDoublePoints() {
  drawHeading(count.next ? 'Now the unique words!' : 'All unique words!', true);
  onTvPage('.wd').className = 'wd';
  onTvPage('.wd').replaceChildren(make('b', 'dbl', 'Double points'));
  onTvPage('.by').replaceChildren();
  drawGrid('');
  drawColumns();
  playEffect('go');
}

function drawWord(word) {
  const level = celebrationLevel(word); const finders = count.players.filter(player => player.words.includes(word)); const box = onTvPage('.wd');
  if (level) playEffect('big', level); else playEffect('pop', popPitch());
  const tiles = letterTiles(word.toUpperCase(), Math.min(80, Math.floor(610 / (word.length * 1.12))));
  box.className = `wd ${lengthClass(word)}${level ? ' wow' : ''}`;
  box.replaceChildren(tiles, make('span', '', `+${finders[0].points[word]}`));
  if (level) {
    [...tiles.children].forEach((tile, i) => { tile.style.animationDelay = `${i * 0.05}s`; });
    box.style.setProperty('--s', WOW_SIZE[level]);
    addSparks(box, SPARK_DISTANCE, level);
  }
  drawHeading(level ? `${word.length} letters!` : count.saidDouble ? 'Now the unique words!' : 'Counting the words', level || count.saidDouble);
  onTvPage('.by').replaceChildren(...finders.slice(0, 5).map(({ id, name }) => tvBadge(id, name, 40)), make('span', '', whoFoundIt(word, finders)));
  drawGrid(word);
  drawColumns(word);
}
function whoFoundIt(word, finders) {
  if (finders.length === 1 && finders[0].unique.has(word)) return `Only ${finders[0].name} found it, so it counts double`;
  return finders.length > 3 ? `${finders.length} players found it` : `${joinNames(finders.map(({ name }) => name))} found it`;
}

function finishCounting() {
  stopCountTimer();
  if (!count.leaving) {
    const mine = count;
    count.leaving = true;
    onTvPage('.cwrap').classList.add('leave');
    setTimeout(() => { if (count === mine && state.view === 'reveal') step(); }, FADE_OUT);
    return;
  }
  count.done = true;
  markStep('podium');
  drawTvPodium();
  setTimeout(() => { if (state.view === 'reveal') markStep('podium ok'); }, 4000);
}
