// The buttons after a round (each element with class `ends`): start another, back to the lobby, Breakdown or Podium, and Home.
import { startGame } from '../app/round.js';
import { leaveGame, returnToLobby } from '../app/navigation.js';
import { count } from '../game/count.js';
import { sidesOf } from '../game/scoring.js';
import { startRules } from '../game/startRules.js';
import { tvShowingScores } from '../net/tvLink.js';
import { state } from '../state/store.js';
import { make, makeButton, scrollToTop } from './dom.js';
import { drawLookAtTv } from './lookAtTv.js';
import { openBreakdown, openPodium } from './screens/count.js';
import { drawTauntBar } from './tauntBar.js';

export function drawRoundButtons() {
  drawLookAtTv();
  const tv = tvShowingScores();
  for (const box of document.querySelectorAll('.ends')) {
    const isBesideTv = !!box.closest('#look');
    const isBreakdown = !!box.closest('#results');
    const isTime = state.view === 'results' || (state.view === 'reveal' && (isBesideTv ? tv?.finished : count?.done));
    box.hidden = state.playingAlone || !isTime;
    if (box.hidden) continue;
    if (!box.children.length) fillBox(box, isBreakdown);
    updateBox(box, isBreakdown);
  }
  drawTauntBar();
}

function fillBox(box, isBreakdown) {
  box.append(
    makeButton('', 'go', startGame),
    make('p'),
    make(
      'div',
      'row',
      makeButton('Lobby', 'tolobby', returnToLobby),
      isBreakdown ? makeButton('Podium', 'topodium', openPodium) : makeButton('Breakdown', 'allwords', openBreakdown),
      makeButton('Home', 'gohome', () => {
        leaveGame();
        scrollToTop();
      }),
    ),
  );
}

function updateBox(box, isBreakdown) {
  const { label, hint, blocked, isHost } = startRules();
  const [start, note, row] = box.children;
  const [toLobby, other] = row.children;
  const hasPodium = sidesOf(state.round).length > 1;
  start.textContent = label;
  start.disabled = blocked;
  start.hidden = toLobby.hidden = !isHost;
  if (isBreakdown) other.hidden = !hasPodium;
  note.hidden = isHost || (isBreakdown && hasPodium);
  note.textContent = / to start$/.test(label) ? `${label} the next round or go back to the lobby.` : hint;
}
