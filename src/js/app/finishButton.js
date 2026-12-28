// The button that ends a round early. It takes two taps. With others in the game, only the host can, and it ends for everyone.
import { amHost } from '../net/host.js';
import { friendsHere, markRoundEnded } from '../net/room.js';
import { state } from '../state/store.js';
import { $ } from '../ui/dom.js';
import { drawCounters } from '../ui/screens/play.js';
import { finishRound } from './round.js';

const ASK_FOR = 3000;

export function setUpFinishButton() {
  const button = $('finish');
  button.onclick = () => {
    const isAlone = !friendsHere().length || state.playingAlone;
    if (!isAlone && !amHost()) return;
    if (button.dataset.sure !== '1') {
      button.dataset.sure = '1';
      button.textContent = isAlone ? 'Tap again to finish' : 'Tap again to end it for everyone';
      setTimeout(() => {
        button.dataset.sure = '';
        if (state.activeRound) drawCounters();
      }, ASK_FOR);
      return;
    }
    button.dataset.sure = '';
    if (!state.playingAlone) markRoundEnded();
    finishRound();
  };
}
