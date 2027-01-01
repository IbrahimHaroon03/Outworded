// Leaving the page. Off it for two minutes means you've left the game. A round in progress is always finished first.
// The host is dropped from everyone's lobby too, but goes straight back in as host when they return, so the game isn't lost.
import { syncSoon } from '../account/sync.js';
import { AWAY_LIMIT } from '../config.js';
import { dictionary } from '../core/dictionary.js';
import { IS_TV } from '../device.js';
import { closeRoom, connect, listening, room } from '../net/room.js';
import { wakeInvites } from '../net/inviteLink.js';
import { settingsOfRound } from '../state/roundInfo.js';
import { save, state } from '../state/store.js';
import { $ } from '../ui/dom.js';
import { forgetOldName } from './guestName.js';
import { sendHome } from './navigation.js';
import { finishRound } from './round.js';
import { checkVersion } from './version.js';

const CHECK_EVERY = 5000;
const SYNC_AFTER = 3e5;

export function checkAway() {
  if (IS_TV || !state.awaySince || !state.code || state.playingAlone) return;
  const now = Date.now();
  const playing = state.activeRound;
  if (now - state.awaySince < AWAY_LIMIT) return;
  if (playing) {
    if (now - playing.startsAt - settingsOfRound(playing.round).minutes * 60000 < AWAY_LIMIT) return;
    if (dictionary) finishRound();
  }
  if (state.hostId === state.playerId) {
    if (document.hidden) closeRoom();
    return;
  }
  const { code } = state;
  sendHome('You were away for more than 2 minutes, so you left the game. Tap Join to go back in.');
  state.awaySince = 0;
  save();
  $('code').value = code;
}

function markAway() {
  if (state.awaySince) return;
  state.awaySince = Date.now();
  if (state.code) state.nameUsedAt = state.awaySince; // still in a game
  save();
}
function comeBack() {
  checkAway();
  state.awaySince = 0;
  forgetOldName();
  save();
}

export function setUpAway() {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      markAway();
      return;
    }
    comeBack();
    listening.since = listening.hostAt = Date.now();
    if (!room && state.code && !state.playingAlone) connect();
    else room?.wake();
    wakeInvites();
    checkVersion();
    if (Date.now() - state.syncedAt > SYNC_AFTER) syncSoon();
  });
  addEventListener('pagehide', markAway);
  addEventListener('pageshow', event => {
    // an iPhone going back to a page it kept
    if (!event.persisted || document.hidden) return;
    comeBack();
    wakeInvites();
    room?.wake();
  });
  setInterval(() => {
    if (document.hidden) checkAway();
  }, CHECK_EVERY);
}
