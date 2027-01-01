// The podium on a TV: the top three, everyone else beside them, and the longest word there was.
import { playEffect } from '../audio/effects.js';
import { TEAM_COLOURS } from '../config.js';
import { ordinal, plural } from '../core/text.js';
import { bestFirst, count, CROWN_AT, placeOf, PODIUM_SETTLED, podiumRise } from '../game/count.js';
import { knockoutHeadline, knockoutResult } from '../game/knockouts.js';
import { overallScores, teamOf } from '../game/scoring.js';
import { gameOfRound, longestWord, roundKey, roundName } from '../state/roundInfo.js';
import { state } from '../state/store.js';
import { throwConfetti } from '../ui/confetti.js';
import { make } from '../ui/dom.js';
import { mixKey, sideMix } from '../ui/mixBar.js';
import { BAR, onBar } from '../ui/barShape.js';
import { colourOf, effectOf, markOut } from '../ui/playerColours.js';
import { letterTiles, onTvPage, showOnTvPage, tvBadge, whoStarts } from './tvParts.js';
import { reportToPhones } from './tvReport.js';

const CROWN = '<svg width="84" height="50" viewBox="0 0 30 18"><path d="M3 16L1 4l8 5 6-8 6 8 8-5-2 12z" fill="#ffd84a"/></svg>';
const BAR_HEIGHTS = [330, 248, 196]; const SMALLEST_BAR = 60; const BIGGEST_HEADING = 62; const SMALLEST_HEADING = 34;

export function drawTvPodium() {
  reportToPhones();
  const { round, sides } = count; const knockout = state.knockouts[roundKey(round)]; const result = knockout && knockoutResult(round);
  const ranked = bestFirst(sides); const overall = knockout ? null : overallScores(round); const isOut = ({ id }) => result?.out.includes(id);
  const bars = ranked.slice(0, 3).map((side, place) => {
    const rank = placeOf(side, sides);
    return { ...drawBar(side, rank, isOut(side)), side, place, height: BAR_HEIGHTS[Math.min(rank, 3) - 1] };
  });
  const order = bars.length > 2 ? [1, 0, 2] : bars.length > 1 ? [1, 0] : [0];                // second, first, third
  const { rows, total } = drawList(ranked.slice(3), sides, isOut); const size = `${total > 4 ? ' sm' : ''}${total > 7 ? ' xs' : ''}${total > 8 ? ' xxs' : ''}`;
  const heading = make('div', 'h',
    make('span', '', knockout ? `Knockouts, round ${round - knockout.s + 1}` : roundName(round, gameOfRound(round))),
    make('h1', '', knockout ? knockoutHeadline(round, result) : headline(ranked, overall)),
    make('p', '', scoresSoFar(overall)));
  const nextUp = overall?.isFinal || result?.winner ? 'next game' : 'next round';
  showOnTvPage(make('div', `pod${size}`,
    make('div', 'l', heading, make('div', 'st', ...order.map(place => bars[place].element))),
    make('div', 'rt', ...rows, ...longestWordBox(sides), make('p', 'foot', whoStarts(nextUp)))));
  shrinkHeading();
  fitBars(bars);
  raiseBars(bars, ranked[0].score);
}

function headline(ranked, { isFinal, scores }) {
  const [best] = ranked; const winners = ranked.filter(({ score }) => score === best.score);
  if (isFinal) return scores[0].score === scores[1].score ? 'The game is a tie!' : `${scores[0].name} wins the game!`;
  if (ranked.length < 2) return `${best.name} scored ${best.score}`;
  return winners.length > 1 ? 'The round is a tie!' : `${best.name} wins the round!`;
}
function scoresSoFar(overall) {
  if (!overall || overall.roundInGame < 2 || overall.scores.length < 2) return '';
  return `${overall.isFinal ? 'Final scores: ' : 'Overall: '}${overall.scores.slice(0, 5).map(({ name, score }) => `${name} ${score}`).join(', ')}`;
}
/** Long names make the heading smaller rather than cut off. */
function shrinkHeading() {
  const heading = onTvPage('.pod h1');
  for (let size = BIGGEST_HEADING; size > SMALLEST_HEADING && heading.scrollWidth > heading.clientWidth; size -= 3) heading.style.fontSize = `${size}px`;
}

const ABOVE_BAR = 120; // the crown, half a badge and a little space
/** Makes the bars shorter if there isn't room for them under the heading, so the names are never pushed off the bottom. */
function fitBars(bars) {
  const names = Math.max(...bars.map(({ element }) => element.lastChild.offsetHeight));
  const room = onTvPage('.pod').clientHeight - onTvPage('.pod .h').offsetHeight - names - ABOVE_BAR;
  const share = Math.min(1, room / BAR_HEIGHTS[0]);
  for (const bar of bars) bar.height = Math.max(bar.height * share, bar.bar.offsetHeight + 8); // always tall enough for what's in it
}

/** Shared and unique words, if there was anybody to share with, and how many altogether. */
const wordsOf = side => make('div', 'wds', ...(count.sides.length > 1 ? [sideMix(side)] : []), make('small', '', plural(side.words.length, 'word')));
function drawBar(side, rank, isOut) {
  const element = make('div', 'pi'); const points = make('b', '', '0'); const name = make('b', '', side.name);
  const bar = make('div', 'bx', points, make('span', '', side.average ? 'average' : side.score === 1 ? 'point' : 'points'));
  if (isOut) markOut(name, side.name);
  element.style.setProperty('--c', colourOf(side.id));
  if (rank === 1 && side.score > 0) element.innerHTML = CROWN;
  element.append(onBar(tvBadge(side.id, side.name, 92), element, BAR.TV_PODIUM, colourOf(side.id)), bar, make('div', 'nm', name, wordsOf(side)));
  return { element, bar, points };
}

/** 4th place and below. In Teams it's any other teams, then every player. If they won't all fit, the last row says how many more. */
function drawList(others, sides, isOut) {
  const isTeams = !!sides[0].members; const players = isTeams ? bestFirst(sides.flatMap(({ members }) => members)) : [];
  const all = [...others.map(side => [side, sides]), ...players.map(player => [player, players])]; const total = all.length; const most = total > 10 ? 9 : 10;
  const rows = all.slice(0, most).map(([side, rivals], i) => {
    const name = make('b', '', side.name); const row = make('div', 'rr', make('i', '', ordinal(placeOf(side, rivals))), tvBadge(side.id, side.name), name,
      wordsOf(side), make('strong', '', side.score));
    if (isOut(side)) markOut(name, side.name);
    if (isTeams) {
      row.classList.add('tmr');
      row.style.setProperty('--tc', TEAM_COLOURS[side.members ? +side.id[4] : teamOf(count.round, side.id)]);
    }
    row.style.animationDelay = `${1 + i * 0.12}s`;
    return row;
  });
  if (total > most) rows.push(make('div', 'rr', make('b', '', `and ${total - most} more`)));
  return { rows, total };
}

function longestWordBox(sides) {
  const { board } = count; const word = longestWord(board);
  if (!word) return [];
  const found = new Set(sides.flatMap(({ words }) => words)).size; const fact = (label, value) => make('div', '', make('span', '', label), make('b', '', value));
  return [make('div', 'lw', make('span', '', 'Longest possible word'), letterTiles(word.toUpperCase(), word.length > 11 ? 25 : word.length > 9 ? 31 : 36),
    make('div', 'fc', fact('Found', found), fact('Possible', board.words.length)), ...(sides.length > 1 ? [mixKey()] : []))];
}

function raiseBars(bars, bestScore) {
  const mine = count; const startedAt = performance.now();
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
      if (bestScore > 0) { playEffect('win'); throwConfetti(effectOf(bars[0].side)); }
    }
    if (seconds < PODIUM_SETTLED || !isCrowned) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
