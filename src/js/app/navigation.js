// Moving between pages and in and out of games.
import { hasUsername } from '../account/firebase.js';
import { sync, syncSoon } from '../account/sync.js';
import { MODE } from '../config.js';
import { randomId } from '../core/random.js';
import { isRoundLimit, makeGameCode, packSettings, readGameCode } from '../core/settings.js';
import { hasBadName, NAME_NOT_ALLOWED } from '../core/badWords.js';
import { cleanName } from '../core/text.js';
import { IS_TV } from '../device.js';
import { clearCount } from '../game/count.js';
import { amHost } from '../net/host.js';
import { connect, disconnect, friendsOnline, listening, nextRound, tell } from '../net/room.js';
import { lastRound } from '../state/roundInfo.js';
import { redraw } from '../state/redraw.js';
import { save, state } from '../state/store.js';
import { $, make, makeButton, scrollToTop } from '../ui/dom.js';
import { TABS } from '../ui/bottomBar.js';
import { slideIn } from '../ui/glide.js';
import { playerBadge } from '../ui/playerColours.js';
import { forgetLeaderboardDay } from '../ui/screens/leaderboard.js';
import { closeFriendStats } from '../ui/screens/friends.js';
import { forgetShopPage, refreshShop } from '../ui/screens/shop.js';
import { forgetAchievements } from '../ui/screens/achievements.js';
import { forgetCustomise } from '../ui/screens/customise.js';
import { closeLobbySettings, closeOptions, giveHostTo } from '../ui/screens/lobby.js';
import { chooseForm, showFormMessage } from '../ui/screens/profile.js';
import { closeSheet, openSheet } from '../ui/sheet.js';
import { openDaily, startTimeChallenge } from './alone.js';
import { codeInAddress, updateAddress } from './address.js';
import { stopClock } from './round.js';
import { checkVersion } from './version.js';

// ---------- the main pages ----------
let tabsBefore = []; // the ones to go back through, not counting Home

/** @param {boolean} [isSwiped]  it's already on its way in, so it doesn't need to slide */
export function openTab(tab, isSwiped) {
  const isTab = TABS.includes(state.view) && state.view !== 'home' && state.view !== tab;
  tabsBefore = tab === 'home' ? [] : tabsBefore.filter(other => other !== tab && other !== state.view);
  if (isTab && tab !== 'home') tabsBefore.push(state.view);
  showTab(tab, isSwiped);
}
/** For the back gesture. */
export const openPreviousTab = () => showTab(tabsBefore.pop() || 'home');

function showTab(tab, isSwiped) {
  const from = TABS.indexOf(state.view);
  closeFriendStats();
  forgetCustomise();
  forgetAchievements();
  forgetShopPage();
  if (tab === 'home') $('name').value = state.name;
  state.view = tab;
  forgetLeaderboardDay();
  showFormMessage('');
  save();
  redraw();
  scrollToTop();
  if (!isSwiped && from >= 0 && from !== TABS.indexOf(tab)) slideIn($(tab), Math.sign(TABS.indexOf(tab) - from));
  if (state.accountId && (tab === 'account' || tab === 'friends')) sync();
  if (tab === 'shop') refreshShop();
}
/** Opens Profile on the form for a new account, or for signing in. */
export function openAccountForm(isNew) {
  chooseForm(isNew);
  openTab('account');
}

// ---------- into a game ----------
/** Checks there's a name to play under, and keeps it. */
function hasName() {
  if (state.accountId && hasUsername() && state.name) return true;
  const typed = $('name').value.trim();
  $('namemsg').textContent = '';
  if (!typed) {
    if (state.settings.mode === MODE.TIME) {
      state.settings.mode = MODE.CLASSIC;
      redraw();
    } // you're joining others, so show that
    $('namemsg').textContent = 'Add your name first.';
    $('name').focus();
    return false;
  }
  if (hasBadName(typed)) {
    $('namemsg').textContent = NAME_NOT_ALLOWED;
    $('name').focus();
    return false;
  }
  if (state.name !== cleanName(typed)) {
    state.name = cleanName(typed);
    syncSoon();
  }
  return true;
}

/** The big button on the home page. */
export function playChosenMode() {
  const { settings } = state;
  if (settings.mode === MODE.DAILY) openDaily();
  else if (settings.mode === MODE.TIME) startTimeChallenge();
  else if (hasName()) enterLobby(makeGameCode(settings, settings.mode === MODE.KNOCKOUTS), true);
}
export function joinWithCode(typed) {
  const code = readGameCode(typed);
  $('homemsg').textContent = '';
  if (!code) $('homemsg').textContent = 'That code doesn’t look right. It’s five letters with no vowels.';
  else if (hasName()) enterLobby(code);
}

/** Goes into the lobby a friend has invited this phone to. */
export function joinInvite(code) {
  state.activeRound = null;
  clearCount();
  enterLobby(code);
}

/** Goes into a lobby. `isMine` when this phone has just made it. */
function enterLobby(code, isMine) {
  if (state.playingAlone) {
    delete state.results[state.code];
    state.playingAlone = false;
  }
  Object.assign(state, {
    code,
    dailyDate: '',
    teamChoices: {},
    removedPlayers: [],
    sittingOut: '',
    nameUsedAt: Date.now(),
    visitId: randomId(6),
    hostId: isMine ? state.playerId : '',
    hostVersion: isMine ? 1 : 0,
    lobbySettings: isMine ? myLobbySettings() : null,
  });
  closeOptions();
  listening.since = listening.hostAt = Date.now();
  closeLobbySettings();
  checkVersion();
  for (const records of [state.knockouts, state.roundSettings, state.roundGames, state.teamRounds]) {
    for (const key in records) if (!key.startsWith(`${code}-`)) delete records[key]; // only this game's rounds matter now
  }
  state.round = lastRound() + 1;
  state.view = 'lobby';
  updateAddress();
  save();
  redraw();
  scrollToTop();
  connect();
}
function myLobbySettings() {
  const { settings } = state;
  const { mode, rounds } = settings;
  const packed = packSettings({
    ...settings,
    knockout: mode === MODE.KNOCKOUTS,
    teams: mode === MODE.TEAMS ? settings.teamCount : 0,
  });
  return { v: 1, i: packed, n: isRoundLimit(rounds) ? rounds : 3, c: settings.countSpeed };
}

/** An invite link was opened, or the address changed. Someone without a name yet gets a shorter home page to add one. */
export function followLink() {
  const code = codeInAddress();
  const isBusy = state.activeRound && (!state.playingAlone || state.dailyDate);
  if (!code || code === state.code || isBusy) return;
  state.activeRound = null;
  state.settings.mode = MODE.CLASSIC;
  $('code').value = code;
  if (state.name) {
    enterLobby(code);
    return;
  }
  state.view = 'home';
  redraw();
  $('make').hidden = $('modebox').hidden = true;
  $('homemsg').textContent = 'You’ve been invited. Add your name, then tap Join game.';
}

// ---------- back to the lobby ----------
export function openLobby() {
  state.round = nextRound();
  state.view = 'lobby';
  save();
  redraw();
  scrollToTop();
}
/** The host's Lobby button after a round, which takes everyone back. */
export function returnToLobby() {
  if (!amHost()) return;
  const goBack = () => {
    closeSheet();
    if (!amHost()) return;
    tell({ backToLobby: state.round });
    openLobby();
  };
  if (!friendsOnline().length) goBack();
  else {
    openSheet('Go back to the lobby?', [
      make('p', '', 'Everyone goes back with you. You can start the next round from there.'),
      makeButton('Back to the lobby', 'sure', goBack),
      makeButton('Stay', '', closeSheet),
    ]);
  }
}

// ---------- out of a game ----------
/** Leaves and shows the home page. With `endGame` it ends for everyone. */
export function goHome(endGame) {
  closeSheet();
  state.activeRound = null;
  stopClock();
  clearCount();
  $('make').hidden = $('modebox').hidden = false;
  $('homemsg').textContent = '';
  disconnect(endGame);
  state.code = '';
  state.view = 'home';
  updateAddress();
  save();
  $('code').value = '';
  redraw();
}
/** Leaves with a reason. */
export function sendHome(message) {
  goHome(false);
  $('homemsg').textContent = message;
  scrollToTop();
}

/** The Leave and Home buttons, which ask first if others are here. A host can hand over to someone, or end the game for everyone.
 * With `alwaysAsk`, it asks even when alone. */
export function leaveGame({ alwaysAsk } = {}) {
  const friends = friendsOnline();
  const isHost = amHost();
  const leave = endGame => {
    closeSheet();
    goHome(endGame);
    scrollToTop();
  };
  if (!friends.length && !alwaysAsk) {
    leave(isHost);
    return;
  }
  if (!isHost || !friends.length) {
    openSheet(state.view === 'lobby' ? 'Leave the lobby?' : 'Leave the game?', [
      ...(friends.length
        ? [make('p', '', 'The others carry on without you. To come back, you’ll need the invite link or game code.')]
        : []),
      makeButton('Leave', 'end sure', () => {
        if (amHost() && friendsOnline().length) {
          leaveGame();
        } // they've become the host meanwhile
        else leave(amHost());
      }),
      makeButton('Stay', '', closeSheet),
    ]);
    return;
  }
  const choices = friends.map(({ id, name }) => {
    const choice = makeButton('', 'who2', () => {
      if (giveHostTo(id)) leave(false);
      else leaveGame();
    }); // if they've just gone, ask again
    choice.append(playerBadge(id, cleanName(name)), make('span', '', cleanName(name)));
    return choice;
  });
  openSheet('Who should be host?', [
    make('p', '', 'Pick someone to take over and the game carries on without you.'),
    ...choices,
    makeButton('End the game for everyone', 'end', () => leave(true)),
    makeButton('Stay', '', closeSheet),
  ]);
}

/** iPhones always open links in the browser, so this hands the game code over to the installed app. */
export async function handOverToApp() {
  const code = state.code || $('code').value;
  let isCopied = false;
  try {
    await navigator.clipboard.writeText(code);
    isCopied = true;
  } catch {}
  goHome(false);
  $('code').value = '';
  $('homemsg').textContent =
    `${isCopied ? 'Code copied: ' : 'Your code is '}${code}. Open Outworded from your Home Screen, ${isCopied ? 'paste' : 'type'} it into the code box and tap Join.`;
  scrollToTop();
}

export function setUpNavigation() {
  if (!IS_TV) addEventListener('hashchange', followLink);
  $('stnew').onclick = () => openAccountForm(true);
  $('stin').onclick = () => openAccountForm(false);
}
