// The phone's side of casting: the Cast to TV button. Only Chrome on Android and computers can cast from a web page. The button
// always shows there, even with no TV found yet, as Chrome looks for TVs again when it's tapped.
import { CAST_APP_ID, CAST_CHANNEL } from '../config.js';
import { IS_TV } from '../device.js';
import { currentTv } from '../net/tvLink.js';
import { state } from '../state/store.js';
import { $ } from '../ui/dom.js';
import { loadScript } from './loadScript.js';

const GOOGLE_SCRIPT = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1';
const SEND_EVERY = 1500; const MOST_TRIES = 20;
const PROBLEMS = {
  receiver_unavailable: 'No TV found that can show Outworded.',
  timeout: 'The TV took too long to answer.',
  session_error: 'The TV couldn’t open Outworded.',
  api_not_initialized: 'Casting isn’t ready yet.',
};

let google = null; let hasFoundTv = false; let isAsked = false; let sendTimer = 0;
/** How the last cast ended, for the message about a TV that stopped by itself. */
export const lastCast = { ending: '' };
export const canCast = () => !!google;
export const setCastMessage = text => { $('castmsg').textContent = text; };

/** The line under the button. */
export function castNote() {
  if (!google) return 'Casting works from the app or Chrome on Android phones, and from Chrome on computers.';
  return hasFoundTv ? 'For Chromecast and TVs with Google Cast. Your phone needs to be on the same Wi-Fi.'
    : 'No Chromecast found yet. Check that it’s on and uses the same Wi-Fi as your phone.';
}

/** Loads Google's script the first time the lobby is opened. @param {() => void} whenChanged */
export function prepareCasting(whenChanged) {
  if (isAsked || IS_TV || !/Chrome\//.test(navigator.userAgent)) return;
  isAsked = true;
  window.__onGCastApiAvailable = isAvailable => {
    if (!isAvailable) return;
    const { CastContext, CastState, CastContextEventType } = cast.framework;
    google = CastContext.getInstance();
    google.setOptions({ receiverApplicationId: CAST_APP_ID, autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED });
    const look = () => { hasFoundTv = google.getCastState() !== CastState.NO_DEVICES_AVAILABLE; whenChanged(); };
    google.addEventListener(CastContextEventType.CAST_STATE_CHANGED, look);
    google.addEventListener(CastContextEventType.SESSION_STATE_CHANGED, ({ sessionState, errorCode }) => {
      if (/END|FAIL/.test(sessionState)) lastCast.ending = sessionState + (errorCode ? ` ${errorCode}` : '');
    });
    look();
  };
  loadScript(GOOGLE_SCRIPT).catch(() => { isAsked = false; });
}

function showProgress(text) {
  $('castb').disabled = !!text;
  $('castb').lastChild.textContent = text || 'Cast to TV';
}

/** Opens Chrome's list of TVs, then sends the game code until the TV has joined. */
async function castToTv() {
  setCastMessage('');
  try {
    if (!google.getCurrentSession()) await google.requestSession();
  } catch (problem) {
    const code = String(problem?.code || problem?.message || problem);
    if (code !== 'cancel') setCastMessage(`${PROBLEMS[code] || 'That TV didn’t connect.'} Try again. (${code.slice(0, 60)})`);
    return;
  }
  if (!google.getCurrentSession()) return;
  showProgress('Connecting…');
  clearInterval(sendTimer);
  let tries = 0;
  const send = () => {
    const isOn = !!currentTv();
    if (isOn || state.view !== 'lobby' || tries++ >= MOST_TRIES) {
      clearInterval(sendTimer);
      showProgress('');
      if (!isOn && state.view === 'lobby') setCastMessage('The TV opened but didn’t join the game. Try again.');
      return;
    }
    try { Promise.resolve(google.getCurrentSession()?.sendMessage(CAST_CHANNEL, { code: state.code })).catch(() => {}); } catch {}
  };
  sendTimer = setInterval(send, SEND_EVERY);
  send();
}
export function stopCasting() { try { if (google?.getCurrentSession()) google.endCurrentSession(true); } catch {} }

export function setUpCastButton() { $('castb').onclick = castToTv; }
