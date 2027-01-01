// Picks the tune for the moment and keeps it playing.
import { count } from '../game/count.js';
import { tvHasSound } from '../net/tvLink.js';
import { state } from '../state/store.js';
import { audio, isAudioRunning, musicVolume, onAudioChange } from './player.js';
import { playStep, TUNE_FOR } from './tunes.js';

const CHECK_EVERY = 120;
const WRITE_AHEAD = 0.35; // milliseconds, seconds
const VOLUME = 0.28;
const FADE_IN = 0.04;
const FADE_OUT = 0.08;
const LAST_TEN_SECONDS = 1.18;
const UNIQUE_WORDS = 1.07; // how much faster it gets

let playing = null; // the tune, or null
let step = 0;
let nextStepAt = 0;
let isHurrying = () => false;

/** 'home', 'play', 'count' or 'podium', or '' for silence. The home tune carries on into the lobby. */
function momentNow() {
  if (!state.settings.music || document.hidden || tvHasSound()) return '';
  const { view } = state;
  if (view === 'play') return view;
  if (view === 'reveal') return count?.startedAt && !count.done ? 'count' : 'podium';
  if (view === 'results') return 'podium';
  return 'home';
}
const speed = moment =>
  moment === 'play' && isHurrying() ? LAST_TEN_SECONDS : moment === 'count' && count?.saidDouble ? UNIQUE_WORDS : 1;

/** Changes tune if it should, and writes the next few notes. Call it whenever something changes, for a quicker switch. */
export function updateMusic() {
  if (!audio) return;
  const moment = momentNow();
  const tune = TUNE_FOR[moment] || null;
  const now = audio.currentTime;
  if (tune !== playing) {
    playing = tune;
    step = 0;
    nextStepAt = now + 0.03;
    musicVolume.gain.cancelScheduledValues(now);
    musicVolume.gain.setTargetAtTime(tune ? VOLUME : 0, now, tune ? FADE_IN : FADE_OUT);
  }
  if (!tune || !isAudioRunning()) return;
  if (nextStepAt < now) nextStepAt = now + 0.05;
  while (nextStepAt < now + WRITE_AHEAD) {
    const stepLength = 60 / (tune.bpm * speed(moment)) / 4;
    playStep(tune, step, nextStepAt, stepLength, !!count?.saidDouble);
    step++;
    nextStepAt += stepLength;
  }
}

/** @param {() => boolean} isLastTenSeconds */
export function setUpMusic(isLastTenSeconds) {
  isHurrying = isLastTenSeconds;
  onAudioChange(updateMusic);
  setInterval(updateMusic, CHECK_EVERY);
}
