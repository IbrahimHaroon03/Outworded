// The bar for taunting everyone, in the lobby and on the podium: five emojis, and a panel of lines.
import {
  emojiName,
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
import { $, labelled, makeButton } from './dom.js';
import { clearTaunts, showTaunt } from './showTaunt.js';
import { barEmojis, openTauntSheet } from './tauntSheet.js';

const WAIT = 1500; // between one phone's taunts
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

export function drawTauntBar() {
  if (IS_TV) return;
  if (state.view !== lastPage) clearTaunts();
  lastPage = state.view;
  const isShown = isTauntingTime() && friendsOnline().length > 0;
  $('tbar').hidden = !isShown;
  document.body.classList.toggle('hastaunts', isShown);
}

/** @param {[string, string?]} taunt  its ID, and their own words if they typed it */
function send([id, text]) {
  isResting = true;
  $('tbar').classList.add('rest');
  setTimeout(() => {
    isResting = false;
    $('tbar').classList.remove('rest');
    whenRested?.();
    whenRested = null;
  }, WAIT);
  tell({ taunt: [id, Date.now(), text] });
  showTaunt(state.playerId, 'You', readTaunt(id, text));
}
/** An emoji tapped too soon is ignored. A line waits its turn, as someone may have typed it. */
function sendLine(line) {
  const now = () => {
    if (isTauntingTime()) send(writeLine(line));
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

export function setUpTauntBar() {
  $('tbtns').replaceChildren(
    ...barEmojis().map(emoji =>
      labelled(
        makeButton(emoji, '', () => {
          if (!isResting) send(writeEmoji(emoji));
        }),
        emojiName(emoji),
      ),
    ),
    makeButton('Taunt', 'tmore', () => openTauntSheet(linesForNow(), sendLine, setUpTauntBar)),
  );
}
