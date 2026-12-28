// The bar for taunting everyone, in the lobby and on the podium: five emojis, and a list of lines.
import { EMOJIS, GUEST_LINES, HOST_LINES, LOBBY_LINES, LOSER_LINES, readTaunt, WINNER_LINES } from '../core/taunts.js';
import { cleanName } from '../core/text.js';
import { IS_TV } from '../device.js';
import { bestFirst, count } from '../game/count.js';
import { amHost } from '../net/host.js';
import { friendsOnline, tell } from '../net/room.js';
import { tvOnPodium, tvShowingScores } from '../net/tvLink.js';
import { state } from '../state/store.js';
import { $, labelled, makeButton } from './dom.js';
import { closeSheet, openSheet } from './sheet.js';
import { clearTaunts, showTaunt } from './tauntBubbles.js';

const WAIT = 1500; // between one phone's taunts
const TOO_OLD = 6000; // milliseconds

let isResting = false;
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

function send(id) {
  if (isResting) return;
  isResting = true;
  $('tbar').classList.add('rest');
  setTimeout(() => {
    isResting = false;
    $('tbar').classList.remove('rest');
  }, WAIT);
  tell({ taunt: [id, Date.now()] });
  showTaunt(state.playerId, 'You', readTaunt(id));
}

/** The lines that suit this moment, as [ID, line]. */
function linesForNow() {
  if (state.view === 'lobby') return Object.entries({ ...LOBBY_LINES, ...(amHost() ? HOST_LINES : GUEST_LINES) });
  return Object.entries(haveWon() ? WINNER_LINES : LOSER_LINES);
}
function haveWon() {
  if (!count) return false;
  const [best] = bestFirst(count.sides);
  const isMine = ({ id, members }) => id === state.playerId || !!members?.some(member => member.id === state.playerId);
  return best.score > 0 && count.sides.some(side => side.score === best.score && isMine(side));
}

function openLines() {
  openSheet(
    'Taunt',
    linesForNow().map(([id, line]) =>
      makeButton(line, 'tsay', () => {
        closeSheet();
        send(id);
      }),
    ),
  );
}

/** Shows any new taunts from the others. Every message repeats the latest one, so each is only shown once, and not if it's old. */
export function showNewTaunts(friends) {
  for (const { id, name, taunt } of friends) {
    if (!taunt || taunt.sentAt <= (lastSeen[id] || 0)) continue;
    lastSeen[id] = taunt.sentAt;
    const isOnTv = !IS_TV && !!(tvShowingScores() || tvOnPodium()); // no need for it in both places
    const isFresh = Date.now() - taunt.at < TOO_OLD;
    if (isFresh && isTauntingTime() && !isOnTv) showTaunt(id, cleanName(name), readTaunt(taunt.id));
  }
}

export function setUpTauntBar() {
  $('tbar').replaceChildren(
    ...Object.entries(EMOJIS).map(([id, [emoji, name]]) =>
      labelled(
        makeButton(emoji, '', () => send(id)),
        name,
      ),
    ),
    makeButton('Taunt', 'tmore', openLines),
  );
}
