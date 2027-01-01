// Where the app starts. Everything that listens for taps, timers or other phones is switched on here, in this order.
import './device.js';
import { onFriendsChange, hasNewRequests } from './account/friends.js';
import { onLeaderboard } from './account/leaderboard.js';
import { onCoinsHeard, settleCoins } from './account/coins.js';
import { keepPhoneListed } from './account/notifications.js';
import { isSyncing, onSynced, sync } from './account/sync.js';
import { openDaily, quitAlone, setUpAloneButtons } from './app/alone.js';
import { codeInAddress } from './app/address.js';
import { checkAway, setUpAway } from './app/away.js';
import { setUpBackGesture } from './app/backGesture.js';
import { draw } from './app/draw.js';
import { setUpFinishButton } from './app/finishButton.js';
import { forgetOldName } from './app/guestName.js';
import { setUpInvites } from './app/invites.js';
import { roomEvents } from './app/heard.js';
import {
  followLink,
  handOverToApp,
  joinWithCode,
  leaveGame,
  openAccountForm,
  openTab,
  playChosenMode,
  setUpNavigation,
} from './app/navigation.js';
import { setUpOpened } from './app/opened.js';
import { sitOut, startGame, watchAgain } from './app/round.js';
import { setUpSwipePages } from './app/swipePages.js';
import { checkVersion, setUpVersionCheck } from './app/version.js';
import { setUpMusic } from './audio/music.js';
import { setUpAudio, unlockAudio } from './audio/player.js';
import { VERSION } from './config.js';
import { dictionaryReady, loadDictionary } from './core/dictionary.js';
import { randomId } from './core/random.js';
import { readGameCode } from './core/settings.js';
import { IS_CAST, IS_TV } from './device.js';
import { isPlayerId } from './net/checks.js';
import { connect, room, setUpRoom } from './net/room.js';
import { setUpTvLink } from './net/tvLink.js';
import { onRedraw, redraw } from './state/redraw.js';
import { avatarInstead, takeOffUnclaimed } from './state/owned.js';
import { changeLook } from './ui/levelCard.js';
import { redrawMyBadges } from './ui/playerColours.js';
import { dropOldResults, load, save, state } from './state/store.js';
import { setUpShowOnTv } from './tv/showOnTv.js';
import { startTv } from './tv/tvPage.js';
import { reportToPhones, setUpTvReport } from './tv/tvReport.js';
import { drawRequestBadge, isTyping, setUpBottomBar, TABS } from './ui/bottomBar.js';
import { setUpDefinitions } from './ui/definitions.js';
import { $ } from './ui/dom.js';
import { setUpItemPanel } from './ui/itemPanel.js';
import { setUpInstall } from './ui/install.js';
import { setUpTurning } from './ui/turning.js';
import { setUpLookAtTv } from './ui/lookAtTv.js';
import { setUpCountSpeed } from './ui/countSpeed.js';
import { setUpChoices, setUpMySettings } from './ui/mySettings.js';
import { setUpScoringGuide } from './ui/scoringGuide.js';
import { setUpSheet } from './ui/sheet.js';
import { setUpCount } from './ui/screens/count.js';
import { drawFriends, setUpFriends, showFriendsMessage } from './ui/screens/friends.js';
import { refreshDaily, setUpHome } from './ui/screens/home.js';
import { drawLeaderboard, setUpLeaderboard } from './ui/screens/leaderboard.js';
import { setUpLobby } from './ui/screens/lobby.js';
import { isLastTenSeconds, setUpPlay } from './ui/screens/play.js';
import { setUpAchievements, tellCompleted } from './ui/screens/achievements.js';
import { drawShop, setUpShop, showInShop } from './ui/screens/shop.js';
import { drawProfile, setUpProfile } from './ui/screens/profile.js';
import { setUpRoundButtons } from './ui/roundButtons.js';
import { setUpQrPanel } from './ui/qrPanel.js';
import { setUpTaunting } from './ui/taunting.js';
import { setUpTitleSource } from './ui/titleSource.js';
import { setUpEmailPage } from './ui/emailPage.js';
import { checkEmail } from './account/email.js';
import { setUpFitScreen } from './ui/fitScreen.js';

const DAILY_REFRESH = 30000;
const REQUEST_CHECK = 45000;
const FIRST_SYNC = 1500;

function setUpEverything() {
  setUpFitScreen();
  onRedraw(draw);
  setUpMySettings();
  setUpCountSpeed();
  loadDictionary();
  setUpVersionCheck();
  setUpInstall();
  setUpTurning();
  setUpRoom(roomEvents, reportToPhones);
  setUpTvLink(() => !!room);
  setUpAway();
  setUpPlay({ sitOut, leave: () => leaveGame() });
  setUpMusic(isLastTenSeconds);
  setUpAudio();
  setUpSheet();
  setUpItemPanel();
  setUpScoringGuide();
  setUpTitleSource();
  setUpEmailPage();
  setUpDefinitions();
  setInterval(() => {
    if (!document.hidden) refreshDaily();
  }, DAILY_REFRESH);
  setUpAccounts();
  setUpBottomBar(openTab);
  setUpCount();
  setUpChoices();
  setUpHome({ play: playChosenMode, join: joinWithCode, handOver: handOverToApp });
  setUpLobby({ start: startGame, leave: () => leaveGame(), watch: watchAgain });
  setUpInvites();
  setUpQrPanel();
  setUpRoundButtons();
  setUpFinishButton();
  setUpAloneButtons();
  setUpNavigation();
  setUpBackGesture();
  if (!IS_TV) setUpSwipePages();
  setUpTvReport();
  setUpShowOnTv();
  setUpLookAtTv();
}

function setUpAccounts() {
  const createAccount = () => openAccountForm(true);
  onCoinsHeard(hasChanged => {
    const avatar = avatarInstead();
    if (avatar) {
      changeLook({ avatar });
      redrawMyBadges();
      if (state.view === 'account') drawProfile();
    }
    if (hasChanged && state.view === 'shop') drawShop();
  });
  onSynced(() => {
    keepPhoneListed();
    settleCoins();
    if (state.view !== 'play' && state.view !== 'reveal') tellCompleted();
    if (state.view === 'account') drawProfile();
    else if (state.view === 'friends') drawFriends();
    else if (state.view === 'home') refreshDaily();
    drawRequestBadge();
  });
  onFriendsChange(showFriendsMessage, () => {
    drawFriends();
    drawRequestBadge();
  });
  onLeaderboard(() => {
    if (state.view === 'results') drawLeaderboard();
    else if (state.view === 'friends') drawFriends();
  });
  setUpProfile(openTab, category => {
    openTab('shop');
    showInShop(category);
  });
  setUpAchievements(() => openTab('account'));
  setUpFriends(createAccount);
  setUpShop(createAccount);
  setUpLeaderboard({
    playDaily: openDaily,
    createAccount: () => {
      quitAlone();
      createAccount();
    },
  });
  setInterval(checkRequests, REQUEST_CHECK);
}
/** Looks for friend requests now and then, on the main pages. */
async function checkRequests() {
  if (!state.accountId || document.hidden || isSyncing() || !TABS.includes(state.view) || isTyping()) return;
  if (state.view === 'friends') {
    sync();
    return;
  }
  try {
    if (await hasNewRequests()) sync();
  } catch {}
}

/** Puts right anything in the saved data that no longer makes sense. */
function tidyState() {
  dropOldResults();
  if (!isPlayerId(state.playerId)) state.playerId = randomId(6);
  if (state.code && !readGameCode(state.code)) Object.assign(state, { code: '', view: 'home', activeRound: null });
  if (TABS.includes(state.view)) state.view = 'home';
  if (state.view === 'play' && !state.activeRound) state.view = state.playingAlone ? 'home' : 'lobby';
}

function startPhone() {
  load();
  takeOffUnclaimed();
  setUpTaunting();
  tidyState();
  $('ver').textContent = `Version ${VERSION}`;
  forgetOldName();
  $('name').value = state.name;
  const cameByLink = performance.getEntriesByType('navigation')[0]?.type === 'navigate' && codeInAddress();
  if (!cameByLink) checkAway();
  if (!document.hidden) state.awaySince = 0;
  save();
  followLink();
  redraw();
  setUpOpened();
  if (!state.visitId) state.visitId = randomId(6);
  if (state.code) connect();
  checkVersion();
  checkEmail();
  if (state.accountId) setTimeout(sync, FIRST_SYNC);
  dictionaryReady().then(
    () => {
      if (state.view === 'play') redraw();
    },
    () => {
      $('homemsg').textContent = $('lhint').textContent =
        'The word list didn’t load. Check your connection and reopen the page.';
      $('start').disabled = true;
    },
  );
}

setUpEverything();
if (IS_TV) startTv();
else startPhone();
if (!IS_CAST) unlockAudio(); // a Chromecast starts its sound once Google's side is ready (castReceiver.js)
