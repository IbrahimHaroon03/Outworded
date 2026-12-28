// "Look at the TV!": what a phone shows instead of the count while a TV in the room is showing it. Once the TV gets to the podium,
// the phone moves on to Breakdown.
import { unpackWords } from '../core/bits.js';
import { dictionary } from '../core/dictionary.js';
import { plural } from '../core/text.js';
import { IS_TV } from '../device.js';
import { count, skipToEnd } from '../game/count.js';
import { amHost } from '../net/host.js';
import { tell } from '../net/room.js';
import { tvShowingScores } from '../net/tvLink.js';
import { boardFor, myResult, roundKey } from '../state/roundInfo.js';
import { state } from '../state/store.js';
import { stopConfetti } from './confetti.js';
import { $ } from './dom.js';
import { openBreakdown } from './screens/count.js';

export function drawLookAtTv() {
  if (IS_TV) return;
  const tv = tvShowingScores();
  $('reveal').classList.toggle('tvon', !!tv);
  if (!tv) return;
  stopConfetti();
  const mine = myResult(state.round);
  $('lookn').textContent =
    mine && dictionary
      ? `You found ${plural(unpackWords(boardFor(state.code, state.round), mine.m).length, 'word')}.`
      : '';
  $('lookskip').hidden = !!tv.finished || !amHost() || !count?.startedAt;
  if (tv.finished && count?.done && (mine || state.knockouts[roundKey(state.round)])) {
    openBreakdown(); // the podium is on the TV, so this phone shows the rest
    return;
  }
  if (tv.finished && count?.startedAt && !count.leaving && count.round === state.round) skipToEnd(); // keeps this phone level with the TV
}

export function setUpLookAtTv() {
  $('lookskip').onclick = () => {
    $('lookskip').hidden = true;
    tell({ skipCount: state.round });
  };
}
