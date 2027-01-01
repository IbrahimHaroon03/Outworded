// Taunting everyone, in the lobby and on the podium: the Taunt button, and sending what's picked in its panel.
import {
  GUEST_LINES,
  HOST_LINES,
  LOBBY_LINES,
  LOSER_LINES,
  readTaunt,
  WINNER_LINES,
  writeEmoji,
  writeLine,
} from '../core/taunts.js';
import { cleanName } from '../core/text.js';
import { IS_TV } from '../device.js';
import { bestFirst, count } from '../game/count.js';
import { amHost } from '../net/host.js';
import { friendsOnline, tell } from '../net/room.js';
import { tvOnPodium, tvShowingScores } from '../net/tvLink.js';
import { state } from '../state/store.js';
import { clearTaunts, setUpTaunts, showTaunt } from './showTaunt.js';
import { openTauntSheet } from './tauntSheet.js';

const WAIT = 2500; // between one phone's taunts, so each can be read before the next takes its place
const TOO_OLD = 6000; // milliseconds

let isResting = false;
let whenRested = null;
const lastSeen = {}; // when each player's latest taunt was sent
let lastPage = '';

/** In the lobby, and once the podium is up. */
function isTauntingTime() {
  if (state.playingAlone || !state.settings.taunts) return false;
  if (state.view === 'lobby' || tvOnPodium()) return true;
  return state.view === 'reveal' && !!count?.done && !tvShowingScores();
}

export function drawTauntButton() {
  if (IS_TV) return;
  if (state.view !== lastPage) clearTaunts();
  lastPage = state.view;
  document.body.classList.toggle('hastaunts', isTauntingTime() && friendsOnline().length > 0);
  document.body.classList.toggle('maytaunt', !state.playingAlone && !!state.settings.taunts); // keeps room on the podium
}

/** @param {[string, string?]} taunt  its ID, and their own words if they typed it */
function send([id, text]) {
  isResting = true;
  setTimeout(() => {
    isResting = false;
    whenRested?.();
    whenRested = null;
  }, WAIT);
  tell({ taunt: [id, Date.now(), text] });
  showTaunt(state.playerId, 'You', readTaunt(id, text));
}
/** One sent too soon after the last waits its turn. */
function sendSoon(taunt) {
  const now = () => {
    if (isTauntingTime()) send(taunt);
  };
  if (isResting) whenRested = now;
  else now();
}

/** The lines that suit this moment. */
function linesForNow() {
  if (state.view === 'lobby') return Object.values({ ...LOBBY_LINES, ...(amHost() ? HOST_LINES : GUEST_LINES) });
  return Object.values(haveWon() ? WINNER_LINES : LOSER_LINES);
}
function haveWon() {
  if (!count) return false;
  const [best] = bestFirst(count.sides);
  const isMine = ({ id, members }) => id === state.playerId || !!members?.some(member => member.id === state.playerId);
  return best.score > 0 && count.sides.some(side => side.score === best.score && isMine(side));
}

/** Shows any new taunts from the others. Every message repeats the latest one, so each is only shown once, and not if it's old. */
export function showNewTaunts(friends) {
  for (const { id, name, taunt } of friends) {
    if (!taunt || taunt.sentAt <= (lastSeen[id] || 0)) continue;
    lastSeen[id] = taunt.sentAt;
    const isOnTv = !IS_TV && !!(tvShowingScores() || tvOnPodium()); // no need for it in both places
    const isFresh = Date.now() - taunt.at < TOO_OLD;
    if (isFresh && isTauntingTime() && !isOnTv) showTaunt(id, cleanName(name), taunt);
  }
}

const PICKED = { line: line => sendSoon(writeLine(line)), emoji: emoji => sendSoon(writeEmoji(emoji)) };
export function setUpTaunting() {
  setUpTaunts();
  for (const button of document.querySelectorAll('.tbtn')) button.onclick = () => openTauntSheet(linesForNow(), PICKED);
}
