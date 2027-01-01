// The buttons after a round (each element with class `ends`): start another, back to the lobby, Breakdown or Podium, and Home.
import { sitOut, startGame } from '../app/round.js';
import { leaveGame, returnToLobby } from '../app/navigation.js';
import { count } from '../game/count.js';
import { sidesOf } from '../game/scoring.js';
import { startRules } from '../game/startRules.js';
import { amHost } from '../net/host.js';
import { tvOnPodium, tvShowingScores } from '../net/tvLink.js';
import { state } from '../state/store.js';
import { $, make, makeButton } from './dom.js';
import { drawLookAtTv } from './lookAtTv.js';
import { openBreakdown, openPodium } from './screens/count.js';
import { canShareRound, prepareRoundPicture, shareRound } from './shareResult.js';
import { drawTauntButton } from './taunting.js';

export function drawRoundButtons() {
  prepareRoundPicture(); // before the page moves on and forgets the count
  drawLookAtTv();
  const tv = tvShowingScores();
  for (const box of document.querySelectorAll('.ends')) {
    const isBesideTv = !!box.closest('#look');
    const isBreakdown = !!box.closest('#results');
    const isTime =
      state.view === 'results'
        ? isBreakdown && (box.id === 'tvends') === !!tvOnPodium() // beside a TV they're at the top, where they're seen
        : state.view === 'reveal' && (isBesideTv ? tv?.finished : count?.done);
    box.hidden = state.playingAlone || !isTime;
    if (box.hidden) continue;
    if (!box.children.length) fillBox(box, isBreakdown);
    updateBox(box, isBreakdown);
  }
  const isPodium = state.view === 'reveal' && !!count?.done && !tv;
  $('sharepod').hidden = !isPodium;
  $('reveal').classList.toggle('onpodium', isPodium);
  drawTauntButton();
}

function fillBox(box, isBreakdown) {
  box.append(
    makeButton('', 'go', startGame),
    make('p'),
    make(
      'div',
      'row',
      makeButton('Lobby', 'tolobby', () => (amHost() ? returnToLobby() : sitOut())),
      ...(isBreakdown ? [makeButton('Share', 'sharetv', shareRound)] : []),
      isBreakdown ? makeButton('Podium', 'topodium', openPodium) : makeButton('Breakdown', 'allwords', openBreakdown),
      makeButton('Home', 'gohome', () => leaveGame()),
    ),
  );
}

function updateBox(box, isBreakdown) {
  const { label, hint, blocked, isHost, result, goesOn } = startRules();
  const [start, note, row] = box.children;
  const toLobby = row.querySelector('.tolobby');
  const other = row.querySelector('.topodium, .allwords');
  const canSeePodium = sidesOf(state.round).length > 1 && !tvOnPodium();
  const isOut = goesOn && !result.left.some(([id]) => id === state.playerId);
  start.textContent = label;
  start.disabled = blocked;
  start.hidden = !isHost;
  toLobby.hidden = !isHost && !isOut;
  if (isBreakdown) {
    other.hidden = !canSeePodium;
    row.querySelector('.sharetv').hidden = !tvOnPodium() || !canShareRound(); // the podium, with its own button, is on the TV
  }
  note.hidden = isHost || (isBreakdown && canSeePodium);
  note.textContent = / to start$/.test(label) ? `${label} the next round or go back to the lobby.` : hint;
}

export function setUpRoundButtons() {
  $('sharepod').onclick = shareRound;
}
