// The phone's back gesture or button. It goes to the page before, and never does something only the host can do.
//
// A web page can't catch "back" directly. The browser just steps to the previous entry in its history, so we add some spare
// entries that all show this same page. Each back uses one up, which tells us it happened. On the home page there are none, so
// back closes the app as usual. If entries are added after a back with no tap in between, Chrome stops counting any of them,
// so they're only topped up on a tap.
import { IS_TV } from '../device.js';
import { tvOnPodium } from '../net/tvLink.js';
import { sidesOf } from '../game/scoring.js';
import { dictionary } from '../core/dictionary.js';
import { state } from '../state/store.js';
import { scrollToTop } from '../ui/dom.js';
import { isEmailPageOpen } from '../ui/emailPage.js';
import { TABS } from '../ui/bottomBar.js';
import { hideBreakdownAlone, isBreakdownAloneOpen } from '../ui/screens/breakdown.js';
import { openPodium } from '../ui/screens/count.js';
import { goBackToFriends, isComparingFriend } from '../ui/screens/friends.js';
import { areOptionsOpen, closeLobbySettings, closeOptions, drawLobby, isEditingLobby } from '../ui/screens/lobby.js';
import { areAchievementsOpen, closeAchievements } from '../ui/screens/achievements.js';
import { closeCustomise, isCustomising } from '../ui/screens/customise.js';
import { closeShopPage, isShopPageOpen } from '../ui/screens/shop.js';
import { closeSheet, isSheetOpen } from '../ui/sheet.js';
import { redraw } from '../state/redraw.js';
import { updateAddress } from './address.js';
import { quitAlone } from './alone.js';
import { leaveGame, openPreviousTab } from './navigation.js';

const SPARES = 20;
const GIVE_UP_AFTER = 1000; // milliseconds
let spares = 0;
let hasTapped = false; // since the last back
let whenRemoved = null; // set while the spares are being taken away

const isBackUseful = () => state.view !== 'home' || isSheetOpen();
const mayAdd = () => hasTapped && (navigator.userActivation?.isActive ?? true);

/** Adds or removes spare entries to suit the page that's open. */
export function prepareBack() {
  if (IS_TV || whenRemoved) return;
  if (!isBackUseful()) removeSpares();
  else if (mayAdd()) addSpares();
}
function addSpares() {
  try {
    while (spares < SPARES) {
      history.pushState({ spare: spares + 1 }, '');
      spares++;
    }
  } catch {
    // Safari only allows so many in half a minute. The next tap tries again.
  }
}

/** Steps back to the first entry. Also done before the page reloads itself, or old copies would be left in the history. */
export function removeSpares() {
  if (!spares || whenRemoved) return Promise.resolve();
  return new Promise(resolve => {
    const timer = setTimeout(() => whenRemoved?.(), GIVE_UP_AFTER);
    whenRemoved = () => {
      clearTimeout(timer);
      whenRemoved = null;
      resolve();
    };
    history.go(-spares);
  });
}

function steppedTo({ state: entry }) {
  const before = spares;
  hasTapped = false;
  if (!Number.isInteger(entry?.spare)) {
    // a new address, such as another invite link, which followLink() deals with
    spares = 0;
    history.replaceState({ spare: 0 }, '');
    return;
  }
  spares = entry.spare;
  updateAddress(); // that entry may have an older game code
  if (whenRemoved) whenRemoved();
  else if (spares < before) goBack();
  prepareBack();
}

/** What back does on each page. In a round, the count and the podium it does nothing: moving on from there is up to the host. */
function goBack() {
  const { view } = state;
  if (isSheetOpen()) closeSheet();
  else if (isEmailPageOpen()) return;
  else if (view === 'friends' && isComparingFriend()) goBackToFriends();
  else if (view === 'shop' && isShopPageOpen()) closeShopPage();
  else if (view === 'account' && isCustomising()) closeCustomise();
  else if (view === 'account' && areAchievementsOpen()) closeAchievements();
  else if (TABS.includes(view) && view !== 'home') openPreviousTab();
  else if (view === 'results') backFromBreakdown();
  else if (view === 'lobby') backFromLobby();
}

function backFromBreakdown() {
  if (!state.playingAlone) {
    if (dictionary && sidesOf(state.round).length > 1 && !tvOnPodium()) openPodium();
  } else if (isBreakdownAloneOpen()) {
    hideBreakdownAlone();
    redraw();
    scrollToTop();
  } else {
    quitAlone();
  }
}

function backFromLobby() {
  if (isEditingLobby() || areOptionsOpen()) {
    closeLobbySettings();
    closeOptions();
    drawLobby();
  } else {
    leaveGame({ alwaysAsk: true });
  }
}

function tapped(event) {
  if (!event.isTrusted) return;
  hasTapped = true;
  setTimeout(prepareBack); // once the tap has done its job
}

export function setUpBackGesture() {
  if (IS_TV) return;
  // After a refresh the spares from before are still there.
  spares = Number.isInteger(history.state?.spare) ? history.state.spare : 0;
  history.replaceState({ spare: spares }, '');
  history.scrollRestoration = 'manual'; // stepping back mustn't move the page
  addEventListener('popstate', steppedTo);
  for (const event of ['click', 'touchend']) addEventListener(event, tapped);
  addEventListener('keydown', () => setTimeout(prepareBack)); // Escape may have closed a panel
}
