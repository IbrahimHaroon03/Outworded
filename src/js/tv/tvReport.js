// What a TV tells the phones about itself, including notes that help work out what went wrong if it stops.
import { music } from '../audio/music.js';
import { audio, isAudioRunning } from '../audio/player.js';
import { VERSION } from '../config.js';
import { randomId } from '../core/random.js';
import { IS_CAST, IS_TV } from '../device.js';
import { count } from '../game/count.js';
import { friendsHere, room } from '../net/room.js';
import { state } from '../state/store.js';

/** Marks this TV's messages, so a phone can tell two TVs apart. */
export const TV_ID = randomId(8);
const LONGEST_NOTES = 200; const LAST_STEP_KEY = 'ow-step';
const secondsOpen = () => Math.round(performance.now() / 1000);

const report = { tvCode: '', reason: '', step: '', stepBefore: '', notes: '', videoTime: () => '-' };
export const setTvCode = code => { report.tvCode = code; };
/** Why it's stopping: 'stop' (asked by a phone), 'host' (left), 'empty' (everyone left) or 'shutdown' (by the Chromecast). */
export const setStopReason = (reason, isKept) => { if (!isKept || !report.reason) report.reason = reason; };
export const addNote = note => { report.notes += ` ${note}`; };
export const setVideoClock = videoTime => { report.videoTime = videoTime; };
export const currentStep = () => report.step;

/** Notes what it's doing. On a Chromecast it's written down as it goes, so if the page dies the next one can say where. */
export function markStep(step) {
  report.step = step;
  if (IS_CAST) try { localStorage.setItem(LAST_STEP_KEY, `${step}@${secondsOpen()}`); } catch {}
}

export function reportToPhones() {
  room?.set({
    tv: report.tvCode || '0000',
    id: TV_ID,
    v: VERSION,
    r: state.view === 'lobby' ? 0 : state.round,
    w: state.view,
    dn: state.view === 'reveal' && count?.done ? 1 : 0,
    snd: isAudioRunning() && !document.hidden ? 1 : 0,
    y: report.reason,
    d: describe().slice(0, LONGEST_NOTES),
  });
}
/** Seconds open, memory in MB, friends, connected, sound (its state, and seconds played), how often the music fell behind, where the silent video has got to, step, last step before it was opened, notes. */
function describe() {
  const memory = Math.round((performance.memory?.usedJSHeapSize || 0) / 1048576);
  return `u${secondsOpen()} m${memory} f${friendsHere().length} r${room.isOn() ? 1 : 0} a${audio ? audio.state.slice(0, 3) + Math.round(audio.currentTime) : '-'} g${music.gaps} v${report.videoTime()} k:${report.step} p:${report.stepBefore} ${report.notes}`;
}

export function setUpTvReport() {
  if (!IS_TV) return;
  if (IS_CAST) try { report.stepBefore = localStorage.getItem(LAST_STEP_KEY) || ''; } catch {}
  const short = text => String(text).slice(0, 60);
  addEventListener('error', event => addNote(`e:${short(event.message)}`));
  addEventListener('unhandledrejection', ({ reason }) => addNote(`p:${short(reason?.message || reason)}`));
}
