// A round on a TV: the clock, and how many words everyone has.
import { TEAM_COLOURS } from '../config.js';
import { unpackWords } from '../core/bits.js';
import { dictionary } from '../core/dictionary.js';
import { cleanName } from '../core/text.js';
import { teamOf } from '../game/scoring.js';
import { friendsHere, isGoneForGood, isPlaying } from '../net/room.js';
import { boardFor, currentSettings, gameOfRound, isListed, playerList, resultsOf, roundKey, roundName } from '../state/roundInfo.js';
import { state } from '../state/store.js';
import { $, make, replayClass } from '../ui/dom.js';
import { colourOf, lookOf } from '../ui/playerColours.js';
import { isNewPicture, onTvPage, showOnTvPage, tvBadge } from './tvParts.js';
import { markStep } from './tvReport.js';

const MOST_PLAYERS = 21;
let wordsShown = {};                                                     // by player, to spot when a number goes up

export function drawTvPlay() {
  const playing = state.activeRound;
  if (!playing) return;
  const everyone = listPlayers(playing.round); const players = everyone.slice(0, MOST_PLAYERS);
  if (isNewPicture(JSON.stringify(['play', playing.round, players.map(({ id, name, team }) => [id, name, team, lookOf(id)]), everyone.length]))) {
    wordsShown = {};
    drawPage(playing.round, players);
    drawTvClock();
  }
  players.forEach(updateCard);
}

/** Everyone in the round, teammates together. */
function listPlayers(round) {
  const list = playerList(roundKey(round)); const results = resultsOf(round); const players = new Map();
  for (const friend of friendsHere()) {
    if (!(list ? isListed(list, friend.id) : isPlaying(friend, round))) continue;
    const isTheirs = friend.round?.round === round || friend.results?.[round];               // their word count is for this round
    players.set(friend.id, { id: friend.id, name: cleanName(friend.name), words: isTheirs ? Math.max(0, Math.min(999, +friend.wordCount || 0)) : 0 });
  }
  if (list) for (const [id, name] of list.p) if (!players.has(id) && !isGoneForGood(id)) players.set(id, { id, name, words: 0 });
  for (const player of players.values()) {
    const result = results[player.id];
    if (result && dictionary) player.words = unpackWords(boardFor(state.code, round), result.m).length;
    player.team = teamOf(round, player.id);
  }
  return [...players.values()].sort((a, b) => (a.team ?? 0) - (b.team ?? 0) || (a.id < b.id ? -1 : 1));
}

function drawPage(round, players) {
  const knockout = state.knockouts[roundKey(round)]; const { minLetters } = currentSettings();
  const label = knockout ? `Round ${round - knockout.s + 1}, ${knockout.p.length} left` : roundName(round, gameOfRound(round));
  const task = minLetters > 3 ? `Find words with ${minLetters} letters or more` : 'Find as many words as you can';
  const top = make('div', 'top', make('div', '', make('span', '', label), make('h2', '', task)), make('div', 'clk'));
  showOnTvPage(make('div', 'play', top, make('div', 'tbar', make('i')), drawCards(players)), make('div', 'cd'));
}

/** Up to six in a row, then two rows, then smaller ones. */
function drawCards(players) {
  const total = players.length; const perRow = total < 7 ? total : total < 13 ? Math.ceil(total / 2) : total < 19 ? 6 : 7;
  const cards = make('div', `cards${total > 18 ? ' c3 c4' : total > 12 ? ' c3' : total > 6 ? ' c2' : ''}`, ...players.map(drawCard));
  cards.style.gridTemplateColumns = `repeat(${Math.max(1, perRow)},minmax(0,${total < 4 ? 300 : total < 7 ? 230 : 400}px))`;
  return cards;
}
function drawCard({ id, name, words, team }) {
  const card = make('div', 'pc', tvBadge(id, name), make('b', '', name), make('strong', '', words), make('small', '', 'words'));
  card.style.setProperty('--c', team === undefined ? colourOf(id) : TEAM_COLOURS[team]);
  card.dataset.id = id;
  return card;
}
/** Puts a player's number right, with a glow if it's gone up. */
function updateCard({ id, words }) {
  const card = onTvPage(`[data-id="${id}"]`); const before = wordsShown[id];
  if (!card || before === words) return;
  if (before !== undefined && words > before) replayClass(card, 'glow');
  wordsShown[id] = words;
  card.querySelector('strong').textContent = words;
  card.querySelector('small').textContent = words === 1 ? 'word' : 'words';
}

/** Copies the clock, its bar and the countdown from the phone's round page, which is there but hidden. */
export function drawTvClock() {
  const clock = onTvPage('.clk');
  if (!state.activeRound || !clock) return;
  const time = $('clock').textContent; const urgency = $('low').className; const bar = onTvPage('.tbar'); const countdown = onTvPage('.cd'); const isWaiting = !$('count').hidden;
  if (clock.textContent !== time) markStep(`t${time}`);
  clock.textContent = time;
  clock.classList.toggle('low', urgency === 'low');
  bar.firstChild.style.width = $('fill').style.width;
  bar.className = `tbar ${urgency}`;
  countdown.hidden = !isWaiting;
  onTvPage('.play').classList.toggle('wait', isWaiting);
  if (isWaiting && countdown.textContent !== $('count').textContent) countdown.textContent = $('count').textContent;
}
