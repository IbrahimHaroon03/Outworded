// Draws whichever page is open. Anything that changes `state` calls redraw(), which ends up here.
import { keepPhoneListed } from '../account/notifications.js';
import { updateMusic } from '../audio/music.js';
import { IS_TV } from '../device.js';
import { state } from '../state/store.js';
import { drawTv } from '../tv/tvPage.js';
import { drawTvPlay } from '../tv/tvPlay.js';
import { drawShowOnTv } from '../tv/showOnTv.js';
import { drawBottomBar, drawRequestBadge } from '../ui/bottomBar.js';
import { drawNotificationSettings } from '../ui/notificationSettings.js';
import { beside } from '../ui/glide.js';
import { stopConfetti } from '../ui/confetti.js';
import { $ } from '../ui/dom.js';
import { tellCompleted } from '../ui/screens/achievements.js';
import { drawBreakdown } from '../ui/screens/breakdown.js';
import { drawCount } from '../ui/screens/count.js';
import { forgetCustomise } from '../ui/screens/customise.js';
import { drawFriends } from '../ui/screens/friends.js';
import { drawHome, releaseHeight } from '../ui/screens/home.js';
import { drawLobby } from '../ui/screens/lobby.js';
import { drawPlay } from '../ui/screens/play.js';
import { drawProfile } from '../ui/screens/profile.js';
import { drawShop, forgetShopPage, peekAtShop } from '../ui/screens/shop.js';
import { drawStats } from '../ui/screens/stats.js';
import { closeSheet } from '../ui/sheet.js';
import { drawEmailPage } from '../ui/emailPage.js';
import { drawTauntButton } from '../ui/taunting.js';
import { runClock } from './round.js';
import { quitAlone } from './alone.js';
import { updateInvites } from './invites.js';
import { prepareBack } from './backGesture.js';

/** One for each `state.view`, which is also the page's id. */
const PAGES = {
  home: drawHome,
  lobby() {
    drawShowOnTv();
    drawLobby();
  },
  play() {
    drawPlay();
    runClock();
  },
  reveal: drawCount,
  results: () => drawBreakdown(quitAlone),
  stats: drawStats,
  account: drawProfile,
  friends: drawFriends,
  shop: () => drawShop(),
};

/** Draws one of the main pages while another is open, for sliding in beside it. */
export const drawBeside = page => (page === 'shop' ? peekAtShop() : PAGES[page]());

export function draw() {
  if (IS_TV) {
    drawOnTv();
    return;
  }
  const { view } = state;
  document.body.classList.toggle('noacc', !state.accountId);
  if (view !== 'reveal' && view !== 'results') stopConfetti();
  if (view === 'play') closeSheet();
  updateMusic();
  for (const page in PAGES) $(page).hidden = page !== view && page !== beside.page;
  if (view !== 'home') releaseHeight();
  if (view !== 'shop') forgetShopPage();
  if (view !== 'account') forgetCustomise();
  if (beside.drawn !== view) PAGES[view]?.();
  beside.drawn = '';
  drawRequestBadge();
  drawTauntButton();
  drawBottomBar(); // after the page, as it makes the page a little longer
  drawEmailPage();
  prepareBack();
  updateInvites();
  drawNotificationSettings();
  if (view !== 'play' && view !== 'reveal') tellCompleted();
  keepPhoneListed();
}

function drawOnTv() {
  if (state.view !== 'play') {
    drawTv();
    return;
  }
  drawTvPlay();
  runClock();
}
