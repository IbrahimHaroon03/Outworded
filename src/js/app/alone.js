// Playing on your own: Time challenge and the daily challenge.
import { sync } from '../account/sync.js';
import { COUNTDOWN, HOME_URL } from '../config.js';
import { packWords } from '../core/bits.js';
import { dictionaryReady } from '../core/dictionary.js';
import { makeGameCode, packSettings } from '../core/settings.js';
import { plural } from '../core/text.js';
import { bestDaily, dailyCode, DAILY_ROUND, DAILY_SETTINGS, dateKey, dayName } from '../game/daily.js';
import { storeResult } from '../game/scoring.js';
import { closeRoom } from '../net/room.js';
import { boardFor, roundKey } from '../state/roundInfo.js';
import { redraw } from '../state/redraw.js';
import { save, state } from '../state/store.js';
import { $, scrollToTop } from '../ui/dom.js';
import { hideBreakdownAlone, showBreakdownAlone } from '../ui/screens/breakdown.js';
import { shareText } from '../ui/share.js';
import { beginRound } from './round.js';
import { updateAddress } from './address.js';
import { checkVersion } from './version.js';

/** Clears away the last game, ready for one alone. */
function setUpAlone(code, round, dailyDate) {
  if (state.playingAlone) delete state.results[state.code];
  closeRoom();
  Object.assign(state, {
    playingAlone: true,
    dailyDate,
    lobbySettings: null,
    hostId: '',
    roundSettings: {},
    roundGames: {},
    code,
    round,
  });
  updateAddress();
  scrollToTop();
}

export function startTimeChallenge() {
  const { size, minutes, minLetters } = state.settings;
  setUpAlone(makeGameCode({ size, minutes }, false), 1, '');
  beginRound({ round: 1, startsAt: Date.now() + COUNTDOWN, settings: packSettings({ size, minutes, minLetters }) });
}

/** Starts today's challenge, or shows the result if it's been played. */
export async function openDaily() {
  const today = dateKey();
  if (!state.days[today]) {
    openDailyGrid(today);
    state.days[today] = { s: 0, n: 0, w: [] }; // it counts as played from now, so there's only one try
    beginRound({ round: DAILY_ROUND, startsAt: Date.now() + COUNTDOWN, settings: DAILY_SETTINGS });
    sync();
    return;
  }
  await dictionaryReady();
  const { s, n, w: words } = state.days[today];
  const old = bestDaily(today);
  openDailyGrid(today);
  state.roundSettings[roundKey(DAILY_ROUND)] = DAILY_SETTINGS;
  storeResult(
    state.code,
    DAILY_ROUND,
    state.playerId,
    state.name || 'You',
    packWords(boardFor(state.code, DAILY_ROUND), words),
  );
  state.lastAlone = { s, n, old, top: s > old };
  state.view = 'results';
  save();
  redraw();
}
function openDailyGrid(day) {
  hideBreakdownAlone();
  setUpAlone(dailyCode(day), DAILY_ROUND, day);
}

/** Back to the home page after playing alone. */
export function quitAlone() {
  delete state.results[state.code];
  Object.assign(state, { playingAlone: false, dailyDate: '', code: '', view: 'home' });
  save();
  redraw();
  scrollToTop();
  checkVersion();
}

function shareDaily(button) {
  const { s, w: words, n } = state.days[state.dailyDate];
  const longest = Math.max(0, ...words.map(word => word.length));
  shareText(
    button,
    `Outworded daily, ${dayName(state.dailyDate)}\n${plural(s, 'point')} from ${plural(n, 'word')}${longest ? `\nLongest: ${longest} letters` : ''}\n${HOME_URL}`,
  );
}

/** The buttons on the result page. */
export function setUpAloneButtons() {
  const showBreakdown = isOpen => {
    if (isOpen) showBreakdownAlone();
    else hideBreakdownAlone();
    redraw();
    scrollToTop();
  };
  const goHome = () => {
    hideBreakdownAlone();
    quitAlone();
  };
  $('next').onclick = ({ target }) => {
    // Play again, or Share result for a daily
    if (state.dailyDate) {
      shareDaily(target);
      return;
    }
    hideBreakdownAlone();
    startTimeChallenge();
  };
  $('back').onclick = goHome;
  $('shome').onclick = goHome;
  $('sall').onclick = () => showBreakdown(true);
  $('sclose').onclick = () => showBreakdown(false);
}
