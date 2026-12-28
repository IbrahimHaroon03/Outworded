// Keeps everyone on the same version. Phones look at version.txt now and then, and reload if there's a newer one.
import { HOME_URL, VERSION } from '../config.js';
import { IS_CAST, IS_TV } from '../device.js';
import { save, state } from '../state/store.js';
import { removeSpares } from './backGesture.js';

const CHECK_EVERY = 60000;
const AT_MOST_EVERY = 15000;
let checkedAt = 0;

/** Never in the middle of a round. It tries each new version once, in case the new page hasn't reached everywhere yet. */
export async function checkVersion() {
  if (state.activeRound || Date.now() - checkedAt < AT_MOST_EVERY) return;
  checkedAt = Date.now();
  try {
    const reply = await fetch(`version.txt?t=${Date.now()}`, { cache: 'no-store' });
    if (!reply.ok) return;
    const latest = parseInt(await reply.text(), 10);
    const isNewer = latest > VERSION && latest < 1e5;
    if (!isNewer || state.activeRound || sessionStorage.getItem('rattle-v') === String(latest)) return;
    await removeSpares();
    if (state.activeRound) return; // one began while we waited
    sessionStorage.setItem('rattle-v', latest);
    save();
    location.replace(addressFor(latest));
  } catch {}
}

function addressFor(version) {
  if (IS_TV) return `${HOME_URL}${IS_CAST ? '?cast' : '?tv'}&v=${version}`;
  return `${HOME_URL}?v=${version}${state.code && !state.playingAlone ? `#${state.code}` : ''}`;
}

export function setUpVersionCheck() {
  setInterval(() => {
    if (!document.hidden && state.view !== 'reveal') checkVersion();
  }, CHECK_EVERY);
}
