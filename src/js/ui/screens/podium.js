// The podium on a phone: bars rise from 3rd to 1st, the crown lands, then the confetti. Everyone else is listed underneath.
import { playEffect } from '../../audio/effects.js';
import { syncSoon } from '../../account/sync.js';
import { TEAM_COLOURS } from '../../config.js';
import { ordinal, plural } from '../../core/text.js';
import { wantsLessMovement } from '../../device.js';
import { bestFirst, count, CROWN_AT, placeOf, PODIUM_SETTLED, podiumRise } from '../../game/count.js';
import { knockoutHeadline, knockoutResult } from '../../game/knockouts.js';
import { overallScores, teamOf } from '../../game/scoring.js';
import { recordRound } from '../../game/stats.js';
import { roundKey } from '../../state/roundInfo.js';
import { save, state } from '../../state/store.js';
import { BAR, onBar } from '../barShape.js';
import { throwConfetti } from '../confetti.js';
import { $, make, scrollToTop } from '../dom.js';
import { drawLevelCard } from '../levelCard.js';
import { mixKey, sideMix } from '../mixBar.js';
import { colourOf, effectOf, markOut, playerBadge } from '../playerColours.js';
import { rowsChanged, scrollWhen } from '../scrollBox.js';

export const CROWN =
  '<svg width="44" height="34" viewBox="0 0 30 24" fill="#ffd84a"><path d="M3 22L1 7l8 6 6-11 6 11 8-6-2 15z"/></svg>';
const TALL_BARS = [250, 184, 128];
const SHORT_BARS = [164, 128, 104];
const MOST_NAMED = 5; // in the line of overall scores
const MOST_ROWS = 6; // a longer list only shows some until it's opened
const ROWS_KEPT = 5;
const MOST_MIXES = 6;
const SMALLEST_BAR = 40; // short ones leave room for a list
const shownName = ({ id, name }) => (id === state.playerId ? 'You' : name);

/** The heading, and the game's scores so far underneath. */
export function showWinner(round, sides) {
  if (state.knockouts[roundKey(round)]) {
    $('rhead').textContent = knockoutHeadline(round, knockoutResult(round));
    return;
  }
  const best = Math.max(...sides.map(({ score }) => score));
  const winners = sides.filter(({ score }) => score === best);
  $('rhead').textContent = winners.length > 1 ? 'The round is a tie!' : `${wins(winners[0])} the round!`;
  const { scores, roundInGame, isFinal } = overallScores(round);
  if (roundInGame < 2 || scores.length < 2) return;
  const [first, second] = scores;
  const named = scores.filter(({ id }, i) => i < MOST_NAMED || id === state.playerId);
  const extra = scores.length - named.length;
  const list = [...named.map(side => `${shownName(side)} ${side.score}`), ...(extra ? [`and ${extra} more`] : [])].join(
    ', ',
  );
  const result = first.score === second.score ? 'The game is a tie! ' : `${wins(first)} the game! `;
  $('rtot').textContent = `${isFinal ? `${result}Final scores: ` : 'Overall: '}${list}`;
}
const wins = side => (side.id === state.playerId ? 'You win' : `${side.name} wins`);

/** @param {Side[]} sides  @param {Object} knockout  the result, in Knockouts */
export function drawPodium(sides, knockout) {
  recordRound(state.code, count.round, true);
  save();
  syncSoon();
  const ranked = bestFirst(sides);
  const isTeams = !!sides[0]?.members;
  const hasList = isTeams || ranked.length > 3;
  const isOut = ({ id }) => knockout?.out.includes(id);
  $('counting').hidden = true;
  $('podium').hidden = false;
  $('stand').className = hasList ? 'six' : '';
  scrollToTop();

  const heights = hasList ? SHORT_BARS : TALL_BARS;
  const bars = ranked.slice(0, 3).map((side, place) => {
    const rank = placeOf(side, sides);
    return { ...drawBar(side, rank, isOut(side)), side, place, height: heights[Math.min(rank, 3) - 1] };
  });
  const order = bars.length > 2 ? [1, 0, 2] : bars.length > 1 ? [1, 0] : [0]; // second, first, third
  $('stand').replaceChildren(...order.map(place => bars[place].element));
  drawList(ranked.slice(3), sides, isTeams, isOut);
  drawMixes(ranked);
  $('stand').classList.toggle('dressed', !!$('stand').querySelector('.rg'));
  drawLevelCard($('plvl'), count.round, wantsLessMovement() ? 0 : PODIUM_SETTLED * 1000);
  raiseBars(bars, ranked[0].score);
}

/** Everyone's shared and unique words, and how many were found of all there were. */
function drawMixes(ranked) {
  const { words, board } = count;
  const rows = make(
    'div',
    '',
    ...ranked.map(side => make('div', 'mixrow', playerBadge(side.id, side.name), sideMix(side))),
  );
  rows.id = 'mixrows';
  scrollWhen(rows, ranked.length > MOST_MIXES);
  $('mixes').replaceChildren(
    mixKey(),
    rows,
    make('p', '', 'Found ', make('b', '', words.length), ' of ', make('b', '', board.words.length), ' possible'),
  );
}

function drawBar(side, rank, isOut) {
  const element = make('div', 'st');
  const points = make('b', '', '0');
  const name = make('span', '', shownName(side));
  element.style.setProperty('--c', colourOf(side.id));
  if (rank === 1 && side.score > 0) element.innerHTML = CROWN;
  if (isOut) markOut(name, shownName(side));
  const bar = make('div', 'b', points, side.average ? 'average' : side.score === 1 ? 'point' : 'points');
  element.append(
    onBar(playerBadge(side.id, side.name), element, BAR.PHONE, colourOf(side.id)),
    bar,
    make('div', 'f', name, make('small', '', plural(side.words.length, 'word'))),
  );
  return { element, bar, points };
}

/** 4th place and below. In Teams it's any other teams, then every player. */
function drawList(others, sides, isTeams, isOut) {
  const players = isTeams ? bestFirst(sides.flatMap(({ members }) => members)) : [];
  const rows = [...others.map(side => [side, sides]), ...players.map(player => [player, players])];
  $('rest').replaceChildren(
    ...rows.map(([side, all], i) => {
      const name = make('span', 'n', shownName(side));
      const row = make('div', '', make('b', '', ordinal(placeOf(side, all))), playerBadge(side.id, side.name), name);
      if (isTeams) {
        if (others.length && i === others.length) row.style.marginTop = '16px'; // a gap between teams and players
        row.dataset.t = 1;
        row.style.setProperty('--tc', TEAM_COLOURS[side.members ? +side.id[4] : teamOf(count.round, side.id)]);
      }
      row.style.animationDelay = `${1 + i * 0.12}s`;
      if (isOut(side)) markOut(name, shownName(side));
      row.append(make('small', '', plural(side.words.length, 'word')), make('span', 'p', side.score));
      row.dataset.mine = side.id === state.playerId ? 1 : 0;
      return row;
    }),
  );
  shortenList(rows.length, isTeams ? players.length : sides.length);
}

/** A long list shows its first few rows and yours, with a button for the rest. They then scroll in the same space. */
function shortenList(howMany, howManyPlayers) {
  const box = $('rest');
  const button = $('restall');
  scrollWhen(box, false);
  button.hidden = howMany <= MOST_ROWS;
  if (button.hidden) return;
  const rows = [...box.children];
  const mine = rows.findIndex(({ dataset }) => dataset.mine === '1');
  const isKept = i => i < ROWS_KEPT - 1 || i === (mine >= ROWS_KEPT ? mine : ROWS_KEPT - 1);
  const show = isOpen => {
    if (isOpen) box.style.setProperty('--closed', `${box.offsetHeight}px`);
    rows.forEach((row, i) => {
      row.hidden = !isOpen && !isKept(i);
      if (isOpen) row.style.animation = 'none'; // they've already slid in
    });
    scrollWhen(box, isOpen);
    button.textContent = isOpen ? 'Show less' : `See all ${howManyPlayers}`;
    button.setAttribute('aria-expanded', isOpen);
    button.onclick = () => show(!isOpen);
    if (isOpen && mine >= 0) box.scrollTop = rows[mine].offsetTop - box.offsetTop - box.clientHeight / 2;
    rowsChanged(box);
  };
  show(false);
}

function raiseBars(bars, bestScore) {
  const mine = count;
  const alreadyDone = wantsLessMovement() ? 9999 : 0;
  const startedAt = performance.now() - alreadyDone;
  let isCrowned = false;
  const frame = now => {
    if (count !== mine || state.view !== 'reveal') return;
    const seconds = (now - startedAt) / 1000;
    for (const { bar, points, side, place, height } of bars) {
      const risen = podiumRise(seconds, place, bars.length);
      bar.style.height = `${SMALLEST_BAR + (height - SMALLEST_BAR) * risen}px`;
      points.textContent = risen < 1 ? Math.round(side.score * risen) : side.score;
    }
    if (seconds > CROWN_AT && !isCrowned) {
      isCrowned = true;
      for (const { element } of bars) element.classList.add('crowned');
      if (bestScore > 0) {
        playEffect('win');
        throwConfetti(effectOf(bars[0].side));
      }
    }
    if (seconds < PODIUM_SETTLED || !isCrowned) requestAnimationFrame(frame);
  };
  frame(startedAt + alreadyDone);
}
