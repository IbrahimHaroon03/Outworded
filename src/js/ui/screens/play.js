// The round page: swiping words on the grid, the clock, and everyone's word counts.
import { playEffect } from '../../audio/effects.js';
import { updateMusic } from '../../audio/music.js';
import { unlockAudio } from '../../audio/player.js';
import { buzz, toggleVibration } from '../../audio/vibration.js';
import { TEAM_COLOURS } from '../../config.js';
import { unpackWords } from '../../core/bits.js';
import { dictionary } from '../../core/dictionary.js';
import { findPath, neighbours, tileText } from '../../core/grid.js';
import { itemOf } from '../../core/shopItems.js';
import { cleanName, twoDigits, wordsAndPoints } from '../../core/text.js';
import { lengthClass, totalPoints } from '../../core/words.js';
import { canVibrate } from '../../device.js';
import { highScoreFor } from '../../game/highScores.js';
import { teamOf } from '../../game/scoring.js';
import { amHost } from '../../net/host.js';
import { friendsHere, isPlaying, tell } from '../../net/room.js';
import { boardFor, currentSettings, gameOfRound, resultsOf, roundKey, roundName } from '../../state/roundInfo.js';
import { save, state } from '../../state/store.js';
import { inOrder } from '../tileOrder.js';
import { $, labelled, make } from '../dom.js';
import { isMyLineStill, middleOf, moveLine, setUpLine } from '../lines.js';
import { playerBadge } from '../playerColours.js';
import { boxOnScreen } from '../fitScreen.js';

const FLASH_FOR = 180;
const TURN_FOR = 260; // milliseconds
const MIN_WORD = 3;
const LONGEST_TYPED = 15;

let board = null;
let trail = []; // squares in the word being swiped
let typed = ''; // letters typed on a keyboard instead
let isSwiping = false;
let finger = 0; // the one that's swiping, as another may be holding the tablet
let hasMoved = false;
let lastPoint = null;
let flashTimer = 0;
let turningUntil = 0;

// ---------- drawing ----------
export function drawPlay() {
  const playing = state.activeRound;
  const settings = currentSettings();
  if (!state.playingAlone) $('pround').textContent = roundLabel(playing.round, settings);
  $('tip').textContent = tipFor(playing, settings);
  if (dictionary) drawGrid(playing.round, settings.size);
  $('wbtns').hidden = !playing.watching;
  $('turn').hidden = !state.settings.rotateButton;
  $('vbtn').hidden = !canVibrate();
  $('vbtn').setAttribute('aria-pressed', state.settings.vibration > 0);
  $('mbtn').setAttribute('aria-pressed', !!state.settings.music);
  $('tray').classList.remove('spin');
  drawTurn();
  clearWord();
  drawFound();
}

function roundLabel(round, { minLetters }) {
  const knockout = state.knockouts[roundKey(round)];
  const label = knockout
    ? `Round ${round - knockout.s + 1}, ${knockout.p.length} left`
    : roundName(round, gameOfRound(round));
  return minLetters > 3 ? `${label}, ${minLetters}+ letters` : label;
}

function tipFor({ round, watching }, { minLetters }) {
  if (watching && state.knockouts[roundKey(round)]) {
    return 'You’re not in this round, so you’re watching. See who gets knocked out next.';
  }
  if (watching) return 'This round has already started, so you’re watching. You can play in the next one.';
  return `Swipe across touching letters to make a word${minLetters > 3 ? ` of ${minLetters} letters or more` : ''}.`;
}

function drawGrid(round, size) {
  board = boardFor(state.code, round);
  const grid = $('grid');
  const skin = itemOf('tiles', state.tiles);
  grid.className = `grid s${size}${skin ? ` skin-${skin}` : ''}`;
  grid.style.gridTemplateColumns = `repeat(${size},1fr)`;
  grid.replaceChildren(...board.letters.map((letter, i) => inOrder(make('b', '', tileText(letter)), i)));
  $('line').setAttribute('viewBox', `0 0 ${size} ${size}`);
  setUpLine($('line'), itemOf('line', state.line), isMyLineStill());
}
const tiles = () => [...$('grid').children];

/** Your words so far, newest first. */
function drawFound() {
  const { found, watching } = state.activeRound;
  $('found').replaceChildren(...[...found].reverse().map(word => make('span', lengthClass(word), word)));
  $('pscore').textContent = watching ? '–' : found.length;
  $('pn').textContent = watching ? 'Watching' : 'Your words';
  $('tip').hidden = found.length > 0;
  drawCounters();
  if (state.playingAlone) $('pround').textContent = aloneLabel(found);
}
function aloneLabel(found) {
  if (state.dailyDate) return 'Daily challenge';
  const best = highScoreFor(currentSettings());
  if (!best) return 'No high score yet';
  return totalPoints(found) > best.s ? 'New high score!' : `High score: ${wordsAndPoints(best)}`;
}

/** Everyone's number of words, most first, and the button to finish. */
export function drawCounters() {
  const playing = state.activeRound;
  if (!playing) return;
  const { round, found, watching } = playing;
  const friends = friendsHere();
  const results = resultsOf(round);
  const counters = friends
    .filter(friend => isPlaying(friend, round))
    .map(({ id, name, wordCount }) => {
      const result = dictionary && results[id]; // once their result is in, that's the true number
      return {
        id,
        name: cleanName(name),
        words: result ? unpackWords(boardFor(state.code, round), result.m).length : Math.max(0, +wordCount || 0),
      };
    });
  if (!watching && counters.length) {
    counters.push({ id: state.playerId, name: state.name, words: found.length, isMe: true });
  }
  counters.sort((a, b) => b.words - a.words);
  $('riv').replaceChildren(...counters.map(drawCounter));
  drawFinishButton(friends.length > 0 && !state.playingAlone);
}
function drawCounter({ id, name, words, isMe }) {
  const box = labelled(make('div', isMe ? 'me' : ''), `${name}: ${words} words`);
  const team = teamOf(state.activeRound.round, id);
  box.title = name;
  if (team !== undefined) box.style.borderColor = TEAM_COLOURS[team];
  box.append(playerBadge(id, name), make('span', 'rn', name), make('b', '', words));
  return box;
}

/** With others in the game, only the host can finish, and it ends the round for everyone. Takes two taps. */
function drawFinishButton(withOthers) {
  const button = $('finish');
  button.hidden = withOthers && !amHost();
  if (button.dataset.sure !== '1') button.textContent = withOthers ? 'End round for everyone' : 'Finish early';
}

/** The clock, its bar, and the countdown over the grid. */
export function showClock({ left, length, untilStart, seconds }) {
  const countdown = $('count');
  countdown.hidden = untilStart <= 0 && !!dictionary;
  countdown.textContent = dictionary ? Math.max(1, Math.ceil(untilStart / 1000)) : '…';
  $('turn').disabled = !countdown.hidden;
  $('clock').textContent = `${Math.trunc(seconds / 60)}:${twoDigits(seconds % 60)}`;
  $('fill').style.width = `${Math.min(100, (left / length) * 100)}%`;
  $('low').className = seconds <= 10 ? 'low' : left <= length / 2 ? 'half' : '';
}
export const isLastTenSeconds = () => $('low').className === 'low';

// ---------- making a word ----------
const isLive = () => {
  const playing = state.activeRound;
  return (
    playing && !playing.watching && dictionary && board && Date.now() >= playing.startsAt && Date.now() >= turningUntil
  );
};
const spelled = () => trail.map(square => (board.letters[square] === 'q' ? 'qu' : board.letters[square])).join('');

/** Shows the letters picked so far, unless a finished word is still flashing. */
function drawWord() {
  tiles().forEach((tile, square) => {
    tile.classList.toggle('on', trail.includes(square));
    tile.classList.remove('fok', 'fdup', 'fno');
  });
  const size = board?.size || 4;
  const text = typed || spelled();
  moveLine(
    $('line'),
    trail.map(square => middleOf(square, size)),
  );
  if (text || !flashTimer) $('word').replaceChildren(...(text ? [make('span', '', text)] : []));
}
function clearWord() {
  trail = [];
  typed = '';
  drawWord();
}
function stopFlash() {
  clearTimeout(flashTimer);
  flashTimer = 0;
}

const ANSWERS = { ok: ', found', dup: ', already found', no: ', not accepted' };
const BUZZES = { ok: 50, dup: [45, 70, 45], no: 110 };
/** Checks a finished word: green and kept if it's good, yellow if it's been found, red if not. */
function submitWord(word) {
  const squares = trail.length ? trail : findPath(board.letters, board.size, word) || [];
  const { found } = state.activeRound;
  trail = [];
  typed = '';
  let answer = 'no';
  if (found.includes(word)) answer = 'dup';
  else if (word.length >= MIN_WORD && board.wordSet.has(word)) {
    answer = 'ok';
    found.push(word);
    save();
    drawFound();
    tell({});
  }
  playEffect(answer, word.length);
  buzz(BUZZES[answer]);
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => {
    flashTimer = 0;
    drawWord();
  }, FLASH_FOR);
  drawWord();
  $('word').replaceChildren(labelled(make('span', answer, word), word + ANSWERS[answer]));
  tiles().forEach((tile, square) => {
    if (squares.includes(square)) tile.classList.add(`f${answer}`);
  });
}

/** The square at a point on the screen, allowing for how the grid is turned, or -1. When sliding, only the middle of a square
 * counts, so passing a corner on the way to a diagonal one doesn't pick it. */
function squareAt(x, y, isFirst) {
  const box = boxOnScreen($('grid'));
  const { size } = board;
  const cell = box.width / size;
  const across = (x - box.left) / cell;
  const down = (y - box.top) / cell;
  const turned = [
    [across, down],
    [down, size - across],
    [size - across, size - down],
    [size - down, across],
  ];
  const [gridX, gridY] = turned[(state.activeRound.turns || 0) % 4];
  const column = Math.floor(gridX);
  const row = Math.floor(gridY);
  if (column < 0 || row < 0 || column >= size || row >= size) return -1;
  const isInMiddle = Math.hypot(gridX - column - 0.5, gridY - row - 0.5) < 0.4;
  return isFirst || isInMiddle ? row * size + column : -1;
}

/** The finger has reached a square: add it, or let go of the last one if it's gone back. */
function slideTo(square) {
  if (square < 0 || square === trail.at(-1)) return;
  if (square === trail.at(-2) && isSwiping && hasMoved) {
    trail.pop();
    drawWord();
    return;
  }
  if (trail.includes(square) || !neighbours(board.size)[trail.at(-1)].includes(square)) return;
  trail.push(square);
  hasMoved = true;
  drawWord();
}

function setUpSwiping() {
  const tray = $('tray');
  tray.addEventListener('pointerdown', event => {
    if (!isLive() || (isSwiping && !event.isPrimary)) return;
    event.preventDefault();
    const square = squareAt(event.clientX, event.clientY, true);
    if (square < 0) return;
    stopFlash();
    typed = '';
    tray.setPointerCapture(event.pointerId);
    isSwiping = true;
    finger = event.pointerId;
    hasMoved = false;
    lastPoint = [event.clientX, event.clientY];
    trail = [square];
    drawWord();
  });
  // A quick swipe can jump right over a square, so every 6 pixels along the way is checked.
  tray.addEventListener('pointermove', event => {
    if (!isSwiping || event.pointerId !== finger || !isLive()) return;
    const [fromX, fromY] = lastPoint;
    const { clientX: x, clientY: y } = event;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - fromX, y - fromY) / 6));
    for (let i = 1; i <= steps; i++) {
      slideTo(squareAt(fromX + ((x - fromX) * i) / steps, fromY + ((y - fromY) * i) / steps));
    }
    lastPoint = [x, y];
  });
  tray.addEventListener('pointerup', event => {
    if (!isSwiping || event.pointerId !== finger) return;
    isSwiping = false;
    if (trail.length > 1 && isLive()) submitWord(spelled());
    else {
      trail = [];
      drawWord();
    }
  });
  tray.addEventListener('contextmenu', event => event.preventDefault());
  tray.addEventListener('pointercancel', event => {
    if (event.pointerId !== finger) return;
    isSwiping = false;
    trail = [];
    drawWord();
  });
}

function setUpTyping() {
  addEventListener('keydown', event => {
    if (!isLive() || event.ctrlKey || event.metaKey || event.altKey || state.view !== 'play') return;
    if (/^[a-z]$/i.test(event.key)) {
      trail = [];
      typed = (typed + event.key.toLowerCase()).slice(0, LONGEST_TYPED);
      stopFlash();
      drawWord();
    } else if (event.key === 'Backspace') {
      typed = typed.slice(0, -1);
      drawWord();
    } else if (event.key === 'Enter' && typed) {
      event.preventDefault();
      submitWord(typed);
    }
  });
}

// ---------- the buttons under the grid ----------
/** Turns the tray to where it should be. The tiles turn back by the same amount, so the letters stay upright. */
function drawTurn() {
  const turns = state.activeRound?.turns || 0;
  $('tray').style.transform = turns ? `rotate(${turns * 90}deg)` : '';
  $('grid').style.setProperty('--r', `${-turns * 90}deg`);
}
function turnGrid() {
  const playing = state.activeRound;
  if (!playing || !dictionary || Date.now() < playing.startsAt) return;
  isSwiping = false;
  clearWord();
  playing.turns = (playing.turns || 0) + 1;
  turningUntil = Date.now() + TURN_FOR;
  $('tray').classList.add('spin');
  drawTurn();
  save();
}

/** @param {{ sitOut: () => void, leave: () => void }} actions  for someone who's only watching */
export function setUpPlay({ sitOut, leave }) {
  $('wlobby').onclick = sitOut;
  $('whome').onclick = leave;
  $('turn').onclick = turnGrid;
  setUpSwiping();
  setUpTyping();
  $('vbtn').onclick = () => {
    toggleVibration();
    $('vbtn').setAttribute('aria-pressed', state.settings.vibration > 0);
    save();
    buzz(80);
  };
  $('mbtn').onclick = () => {
    state.settings.music = state.settings.music ? 0 : 1;
    $('mbtn').setAttribute('aria-pressed', !!state.settings.music);
    save();
    unlockAudio();
    updateMusic();
  };
}
