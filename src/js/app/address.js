// The game code after the # in the page's address, which is what makes invite links work.
// It's changed in place, keeping history.state, which backGesture.js uses.
import { readGameCode } from '../core/settings.js';
import { state } from '../state/store.js';

export const codeInAddress = () => readGameCode(location.hash.slice(1));

/** Makes the address match the game this phone is in, if any. */
export function updateAddress() {
  const code = state.playingAlone ? '' : state.code;
  try {
    history.replaceState(history.state, '', `#${code}`);
  } catch {}
}
