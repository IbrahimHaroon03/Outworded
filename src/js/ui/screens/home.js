// The home page: choosing a game mode and its settings, and joining with a code.
import { hasUsername } from '../../account/firebase.js';
import { MODE, MODE_NAMES } from '../../config.js';
import { lettersLabel } from '../../core/settings.js';
import { plural } from '../../core/text.js';
import { wantsLessMovement } from '../../device.js';
import { dateKey } from '../../game/daily.js';
import { highScoreFor } from '../../game/highScores.js';
import { redraw } from '../../state/redraw.js';
import { settingName } from '../../state/savedNames.js';
import { state } from '../../state/store.js';
import { showCountSpeed } from '../countSpeed.js';
import { $, replayClass } from '../dom.js';
import { isIPhoneBrowser } from '../install.js';
import { showVibration } from '../mySettings.js';
import { showChoices } from '../segments.js';
import { inPage } from '../fitScreen.js';

const COLOUR_NAMES = {
  [MODE.CLASSIC]: '',
  [MODE.TIME]: 'solo',
  [MODE.KNOCKOUTS]: 'ko',
  [MODE.TEAMS]: 'tm',
  [MODE.DAILY]: 'dy',
}; // data-mode in the CSS
const FOLD_TIME = 380;
const KEEP_SCROLL = 24;

let modeShown = null;
let holdTimer = 0;
/** Slides a part of the settings open or shut. */
const fold = (id, isShut) => $(id).classList.toggle('shut', isShut);
/** Signed in with a username, which is then also their name. */
const isKnown = () => !!state.accountId && hasUsername();

export function drawHome() {
  const { settings } = state;
  const { mode } = settings;
  const isDaily = mode === MODE.DAILY;
  const isTime = mode === MODE.TIME;
  const today = state.days[dateKey()];
  $('mdesc').textContent = describeMode(mode, today);
  $('home').classList.toggle('guest', !isKnown());
  $('home').dataset.mode = COLOUR_NAMES[mode];
  $('mname').textContent = MODE_NAMES[mode];
  $('toplay').lastChild.textContent = isTime ? 'Go up and tap Play' : 'Go up and tap Create lobby';
  if (modeShown !== null && modeShown !== mode) {
    holdHeight();
    replayClass($('mrow'), 'swap');
  }
  modeShown = mode;
  $('osum').textContent = summariseSettings(settings);

  fold('optf', isDaily);
  fold('namebox', isKnown());
  fold('nbox', isTime || isDaily || mode === MODE.KNOCKOUTS);
  fold('tbox', mode !== MODE.TEAMS);
  fold('cbox', isTime || isDaily);
  $('joinnow').hidden = !$('make').hidden;
  $('useapp2').hidden = !isIPhoneBrowser || $('joinnow').hidden;

  const needsLobby = !isDaily && !isTime;
  const hasResult = isDaily && !!today;
  $('create').textContent = hasResult ? 'See result' : needsLobby ? 'Create lobby' : 'Play';
  $('create').classList.toggle('res', needsLobby || hasResult); // smaller text for the longer labels
  showVibration();
  showCountSpeed();
  showChoices('#home', ({ k }) => settings[settingName(k)]);
}

function describeMode(mode, today) {
  if (mode === MODE.DAILY) {
    return today
      ? `You scored ${plural(today.s, 'point')} from ${plural(today.n, 'word')}.`
      : 'One 2 minute grid a day. You get one try.';
  }
  if (mode === MODE.TIME) {
    if (!state.accountId) return 'Beat the clock on your own.';
    const best = highScoreFor(state.settings);
    return best ? `Your high score is ${plural(best.s, 'point')}.` : 'Set your first high score.';
  }
  if (mode === MODE.KNOCKOUTS) return 'Lowest score each round is out.';
  if (mode === MODE.TEAMS) {
    return state.settings.average ? 'The team with the best average wins.' : 'The team with the most points wins.';
  }
  return 'Highest score wins.';
}

function summariseSettings(settings) {
  const { size, minutes, mode, teamCount, rounds } = settings;
  const hasRounds = mode !== MODE.TIME && mode !== MODE.KNOCKOUTS;
  return [
    `${size} × ${size}`,
    `${minutes} min`,
    ...(mode === MODE.TEAMS ? [`${teamCount} teams`] : []),
    ...lettersLabel(settings),
    ...(hasRounds ? [rounds ? plural(rounds, 'round') : 'No limit'] : []),
  ].join(', ');
}

/** If the page got shorter as you changed game mode, the browser would jump, and could hide the bar and flash its scroll line.
 * So it keeps its height while things fold, then gives back only what's below where you've scrolled to. */
function holdHeight() {
  const home = $('home');
  const height = home.offsetHeight;
  if (!height) return;
  home.style.minHeight = `${height}px`;
  clearTimeout(holdTimer);
  holdTimer = setTimeout(() => {
    if (state.view !== 'home') return;
    const canScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const spare = Math.max(0, canScroll - Math.max(scrollY, Math.min(canScroll, KEEP_SCROLL)));
    home.style.minHeight = `${home.offsetHeight - inPage(spare)}px`;
  }, FOLD_TIME);
}
export function releaseHeight() {
  clearTimeout(holdTimer);
  $('home').style.minHeight = '';
}

/** Keeps the daily result on the home page up to date, such as when a new day begins. */
export function refreshDaily() {
  if (state.view === 'home' && state.settings.mode === MODE.DAILY) redraw();
}

export function setUpHome({ play, join, handOver }) {
  $('toplay').onclick = () => scrollTo({ top: 0, behavior: wantsLessMovement() ? 'auto' : 'smooth' });
  $('create').onclick = play;
  $('joinnow').onclick = () => $('joinf').requestSubmit();
  $('joinf').onsubmit = event => {
    event.preventDefault();
    join($('code').value);
  };
  $('useapp').onclick = $('useapp2').onclick = handOver;
}
