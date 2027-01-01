// A guest's name is forgotten a day after they last played, so they type it again next time. Their stats stay, and so does the name
// of anyone with an account.
import { save, state } from '../state/store.js';
import { $ } from '../ui/dom.js';
import { sendHome } from './navigation.js';

const KEPT_FOR = 24 * 3600000;

/** Call it when the page is opened or come back to. */
export function forgetOldName() {
  if (state.accountId || !state.name) return;
  const now = Date.now();
  if (!state.nameUsedAt) state.nameUsedAt = now; // from before this was noted
  if (now - state.nameUsedAt < KEPT_FOR) return;
  if (state.code && !state.playingAlone) sendHome(''); // a host's old lobby waits for them, but not this long
  Object.assign(state, { name: '', nameUsedAt: 0 });
  $('name').value = '';
  save();
}
