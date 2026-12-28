// Picks the tune for the moment and keeps it playing.
import { count } from '../game/count.js';
import { tvHasSound } from '../net/tvLink.js';
import { state } from '../state/store.js';
import { audio, isAudioRunning, musicVolume, onAudioChange } from './player.js';
import { playStep, TUNES } from './tunes.js';

const CHECK_EVERY = 120, WRITE_AHEAD = 0.35;                             // milliseconds, seconds
const VOLUME = 0.28, FADE_IN = 0.04, FADE_OUT = 0.08;
const LAST_TEN_SECONDS = 1.18, UNIQUE_WORDS = 1.07;                      // how much faster it gets

let playing = '', step = 0, nextStepAt = 0, isHurrying = () => false;

function tuneForNow() {
  if (!state.settings.music || document.hidden || tvHasSound()) return '';
  if (state.view === 'play') return 'play';
  return state.view === 'reveal' && count?.startedAt && !count.done ? 'count' : 'calm';
}
function speed(tune) {
  if (tune === 'play' && isHurrying()) return LAST_TEN_SECONDS;
  return tune === 'count' && count?.saidDouble ? UNIQUE_WORDS : 1;
}

/** Changes tune if it should, and writes the next few notes. Call it whenever something changes, for a quicker switch. */
export function updateMusic() {
  if (!audio) return;
  const tune = tuneForNow(), now = audio.currentTime;
  if (tune !== playing) {
    playing = tune;
    step = 0;
    nextStepAt = now + 0.03;
    musicVolume.gain.cancelScheduledValues(now);
    musicVolume.gain.setTargetAtTime(tune ? VOLUME : 0, now, tune ? FADE_IN : FADE_OUT);
  }
  if (!tune || !isAudioRunning()) return;
  if (nextStepAt < now) nextStepAt = now + 0.05;
  const stepLength = 60 / (TUNES[tune].bpm * speed(tune)) / 4;
  while (nextStepAt < now + WRITE_AHEAD) {
    playStep(tune, step++, nextStepAt, stepLength, !!count?.saidDouble);
    nextStepAt += stepLength;
  }
}

/** @param {() => boolean} isLastTenSeconds */
export function setUpMusic(isLastTenSeconds) {
  isHurrying = isLastTenSeconds;
  onAudioChange(updateMusic);
  setInterval(updateMusic, CHECK_EVERY);
}
