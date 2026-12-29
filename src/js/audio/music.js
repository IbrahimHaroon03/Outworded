// Picks the tune for the moment and keeps it playing.
import { count } from '../game/count.js';
import { tvHasSound } from '../net/tvLink.js';
import { state } from '../state/store.js';
import { lookOf } from '../ui/playerColours.js';
import { hostId } from '../net/host.js';
import { itemOf } from '../core/shopItems.js';
import { IS_TV } from '../device.js';
import { PACKS } from './packs.js';
import { audio, isAudioRunning, musicVolume, onAudioChange, unlockAudio } from './player.js';
import { areNextReady, playStep, USUAL } from './tunes.js';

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
/** A phone plays its owner's pack. A TV plays the host's. */
const packNow = () => itemOf('music', IS_TV ? lookOf(hostId())?.music : state.musicPack);

let trying = null; // { pack, moment } while one's being listened to in the shop
/** Plays part of a pack in the shop, whatever the settings say. Call it with nothing to go back to normal. */
export function tryMusic(pack, moment) {
  trying = pack ? { pack, moment } : null;
  if (trying) unlockAudio(true);
  updateMusic();
}

function speed(moment) {
  if (moment === 'play' && isHurrying()) return LAST_TEN_SECONDS;
  return moment === 'count' && count?.saidDouble ? UNIQUE_WORDS : 1;
}

/** Changes tune if it should, and writes the next few notes. Call it whenever something changes, for a quicker switch. */
export function updateMusic() {
  if (!audio) return;
  const moment = trying && !document.hidden ? trying.moment : momentNow();
  const tune = moment ? (PACKS[trying ? trying.pack : packNow()] || USUAL)[moment] : null;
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
  const stepLength = 60 / (tune.bpm * (trying ? 1 : speed(moment))) / (tune.perBeat || 4);
  if (step === 0 && !areNextReady(tune, 0, 16)) nextStepAt = now + WRITE_AHEAD;
  areNextReady(tune, step, 40);
  while (nextStepAt < now + WRITE_AHEAD) {
    playStep(tune, step++, nextStepAt, stepLength, !trying && !!count?.saidDouble);
    nextStepAt += stepLength;
  }
}

/** @param {() => boolean} isLastTenSeconds */
export function setUpMusic(isLastTenSeconds) {
  isHurrying = isLastTenSeconds;
  onAudioChange(updateMusic);
  setInterval(updateMusic, CHECK_EVERY);
}
