// Breakdown: everything about a finished round. After a round on your own it starts with just the score (aloneResult.js).
import { dictionaryReady } from '../../core/dictionary.js';
import { byLength, cleanName, plural } from '../../core/text.js';
import { knockoutHeadline, knockoutResult } from '../../game/knockouts.js';
import { overallScores, scoreRound, sidesOf, teamOf } from '../../game/scoring.js';
import { recordRound } from '../../game/stats.js';
import { countLengths, lengthClass } from '../../core/words.js';
import { tvOnPodium } from '../../net/tvLink.js';
import { stillPlaying } from '../../net/room.js';
import { boardFor, currentSettings, everydayWords, roundKey, roundName } from '../../state/roundInfo.js';
import { redraw } from '../../state/redraw.js';
import { save, state } from '../../state/store.js';
import { $, make } from '../dom.js';
import { drawLevelCard } from '../levelCard.js';
import { drawRoundButtons } from '../roundButtons.js';
import { showLengthBars, showLongestWord, tappable, wordChip } from '../wordParts.js';
import { aloneTitle, drawAloneResult } from './aloneResult.js';

const MISSED_SHOWN = 16;
let isOpenAlone = false;
/** After playing alone: show the whole breakdown, or just the score. */
export const showBreakdownAlone = () => {
  isOpenAlone = true;
};
export const hideBreakdownAlone = () => {
  isOpenAlone = false;
};
export const isBreakdownAloneOpen = () => isOpenAlone;

/** @param {() => void} goBack  for when there's nothing to show, on your own */
export async function drawBreakdown(goBack) {
  await dictionaryReady();
  if (state.view !== 'results') return;
  const { round, playingAlone } = state;
  const players = scoreRound(round);
  const me = players.find(({ id }) => id === state.playerId);
  const knockout = state.knockouts[roundKey(round)];
  const board = boardFor(state.code, round);
  if (!me && !knockout) {
    // this phone wasn't playing
    if (playingAlone) goBack();
    else {
      state.view = 'lobby';
      redraw();
    }
    return;
  }
  recordRound(state.code, round, true);
  save();
  const { game } = drawTotals(round, knockout);
  drawHeading(round, knockout, me, game, board);
  showLongestWord('long', board);
  $('wait').textContent = whoIsStillPlaying(round);

  const showsScoreOnly = playingAlone && !isOpenAlone;
  $('solo').hidden = !showsScoreOnly;
  for (const id of ['rtitle', 'rsub', 'rtap', 'det']) $(id).hidden = showsScoreOnly;
  $('sends').hidden = !playingAlone;
  $('mlens').hidden = playingAlone || !me;
  if (me && !playingAlone) showLengthBars('mlens', countLengths(me.words), '', currentSettings().minLetters);
  drawRoundButtons();
  // The podium has this too, so here it's for when there isn't one on this phone.
  $('blvl').hidden = true;
  if (!playingAlone && (tvOnPodium() || sidesOf(round).length < 2)) drawLevelCard($('blvl'), round);
  drawMyWords(me, players.length > 1, round);
  drawOthersWords(players.filter(player => player !== me));
  if (playingAlone) {
    $('wait').textContent = '';
    $('mt').textContent = 'Your words';
    drawAloneResult(me, board.words.length);
  }
  drawMissedWords(players, board);
}

function whoIsStillPlaying(round) {
  const names = stillPlaying(round).map(({ name }) => cleanName(name));
  return names.length ? `Still playing: ${names.join(', ')}` : '';
}

/** The game's scores so far. Not for one-round games or Knockouts. */
function drawTotals(round, knockout) {
  const overall = overallScores(round);
  const { game, scores, roundInGame, isFinal } = overall;
  const [, rounds] = game;
  $('totbox').hidden = !!knockout || state.playingAlone || rounds === 1 || roundInGame < 2 || scores.length < 2;
  $('toth').textContent = isFinal
    ? `Final scores after ${roundInGame} rounds`
    : rounds
      ? `Overall after ${roundInGame} of ${rounds} rounds`
      : `Overall after ${roundInGame} rounds`;
  $('tot').replaceChildren(
    ...scores.map(({ id, name, score }) => {
      const whose =
        id === state.playerId ? ' (you)' : id === `team${teamOf(round, state.playerId)}` ? ' (your team)' : '';
      return make('div', '', make('span', '', name + whose), make('small'), make('span', 'big', score));
    }),
  );
  return overall;
}

function drawHeading(round, knockout, me, game, board) {
  const hasPodium = sidesOf(round).length > 1; // without one, this page has to give the result itself
  $('rtitle').textContent =
    state.playingAlone || hasPodium
      ? 'Round breakdown'
      : knockout
        ? knockoutHeadline(round, knockoutResult(round))
        : `You scored ${me.score}`;
  if (state.playingAlone) {
    $('rsub').textContent = aloneTitle();
    return;
  }
  const name = knockout ? `Knockouts, round ${round - knockout.s + 1}` : roundName(round, game);
  $('rsub').textContent =
    name +
    (hasPodium || !me ? '' : `. You found ${plural(me.words.length, 'word')} out of ${board.words.length} possible.`);
}

/** Your unique words, then the ones you shared. With nobody else in the round, just your words. */
function drawMyWords(me, withOthers, round) {
  $('uqbox').hidden = !withOthers || !me;
  $('mt').hidden = $('mine').hidden = !me;
  if (!me) return;
  const shared = me.words.filter(word => !me.unique.has(word));
  const earned = [...me.unique].reduce((sum, word) => sum + me.points[word], 0);
  $('ut').textContent = `Your unique words (${me.unique.size})`;
  $('un').textContent = me.unique.size
    ? `Only you found these. They earned you ${plural(earned, 'point')}${me.doubles ? ', with every word counting double' : ''}.`
    : 'None this round. Someone else found every word you did.';
  $('uq').replaceChildren(...wordChips(me, me.unique));
  $('mt').textContent = withOthers ? `Words you shared (${shared.length})` : `Your words (round ${round})`;
  const list = withOthers ? shared : me.words;
  $('mine').replaceChildren(...(list.length ? wordChips(me, list) : [make('p', '', 'None this time.')]));
}
/** Coloured by length on your own. With others, unique ones are in bright blue. */
const wordChips = (player, words = player.words) =>
  [...words]
    .sort(byLength)
    .map(word =>
      wordChip(word, player.points[word], state.playingAlone ? lengthClass(word) : player.unique.has(word) ? 'me' : ''),
    );

function drawOthersWords(others) {
  $('others').replaceChildren(
    ...others.flatMap(player => [
      make('h2', '', `${player.name}’s words`),
      ...(player.unique.size ? [make('p', '', `${player.unique.size} unique, shown in bright blue`)] : []),
      make('div', 'chips', ...wordChips(player)),
    ]),
  );
}

function drawMissedWords(players, board) {
  const found = new Set(players.flatMap(({ words }) => words));
  const missed = everydayWords(board).filter(word => !found.has(word));
  $('missed').replaceChildren(...missed.slice(0, MISSED_SHOWN).map(word => tappable(make('span', '', word), word)));
}
