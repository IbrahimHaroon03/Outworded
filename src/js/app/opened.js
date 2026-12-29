// What happens when a notification is tapped. The app opens with ?open=friends, ?open=daily or an invite's code after a #. If it's
// already open, sw.js sends the same thing as a message instead.
import { MODE } from '../config.js';
import { save, state } from '../state/store.js';
import { closeSheet } from '../ui/sheet.js';
import { followLink, openTab } from './navigation.js';

const PAGES = { '?open=friends': 'friends', '?open=daily': 'home' };

function open(what) {
  const isInGame = state.activeRound || (state.code && !state.playingAlone);
  if (what.startsWith('#')) {
    if (state.activeRound) return;
    history.replaceState(history.state, '', what);
    followLink();
    return;
  }
  if (!PAGES[what] || isInGame || state.activeRound) return;
  closeSheet();
  if (what === '?open=daily') state.settings.mode = MODE.DAILY;
  save();
  openTab(PAGES[what]);
}

/** Call once everything's ready. */
export function setUpOpened() {
  navigator.serviceWorker?.addEventListener?.('message', ({ data }) => {
    if (typeof data?.open === 'string') open(data.open);
  });
  const { search } = location;
  if (!PAGES[search]) return;
  history.replaceState(history.state, '', location.pathname + location.hash);
  open(search);
}
