// The sound engine. Every sound is made in code, so there is nothing to download.
import { IS_TV } from '../device.js';
import { state } from '../state/store.js';

/** The browser's sound engine, or null until sound is allowed. Effects and music each have their own volume. */
export let audio = null;
export let effectsVolume = null;
export let musicVolume = null;

let whenChanged = () => {};
export const onAudioChange = then => {
  whenChanged = then;
};
export const isAudioRunning = () => audio?.state === 'running';

/** We try as soon as the page opens. Where a phone won't allow sound before a touch, the very first touch starts it. */
export function unlockAudio() {
  if (!state.settings.sound && !state.settings.music) return;
  if (!audio) {
    const Engine = window.AudioContext || window.webkitAudioContext;
    if (!Engine) return;
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    } catch {} // iPhones: don't stop other music
    // A TV's slow, so its sound is made further ahead to keep it from breaking up
    audio = new Engine(IS_TV ? { latencyHint: 'playback' } : undefined);
    connectVolumes();
    const mine = audio;
    audio.onstatechange = () => {
      if (audio === mine) whenChanged();
    };
  }
  if (audio.state !== 'running') audio.resume().then(whenChanged, () => {});
  else whenChanged();
}

let lastTime = -1;
let silentFor = 0; // checks in a row
/** Chromecasts sometimes stop the sound by themselves. Call this every second: it starts it again, with a new engine if that doesn't
 * work. Gives true if it needed one. */
export function keepSoundGoing() {
  const isGoing = isAudioRunning() && audio.currentTime !== lastTime;
  lastTime = audio?.currentTime ?? -1;
  silentFor = isGoing ? 0 : silentFor + 1;
  if (!isGoing) unlockAudio();
  if (!audio || silentFor < 4) return false;
  silentFor = -6; // give it longer next time
  const old = audio;
  audio = null;
  old.close().catch(() => {});
  unlockAudio();
  return true;
}

function connectVolumes() {
  const limiter = audio.createDynamicsCompressor(); // stops lots of notes at once from crackling
  limiter.connect(audio.destination);
  effectsVolume = audio.createGain();
  effectsVolume.gain.value = 0.5;
  effectsVolume.connect(limiter);
  musicVolume = audio.createGain();
  musicVolume.gain.value = 0;
  musicVolume.connect(limiter);
}

export function setUpAudio() {
  for (const event of ['pointerdown', 'touchend', 'pointerup', 'click', 'keydown']) {
    addEventListener(event, unlockAudio, true);
  }
  document.addEventListener('visibilitychange', () => {
    if (!audio) return;
    (document.hidden ? audio.suspend() : audio.resume()).catch(() => {});
  });
}

/** Piano keys by number: 60 is middle C, 72 the C above. */
export const pitch = key => 440 * 2 ** ((key - 69) / 12);

/** One note that fades away. `slideTo` glides its pitch, which also makes a good drum. */
export function playTone(frequency, at, length, shape, volume, output, slideTo) {
  const note = audio.createOscillator();
  const fade = audio.createGain();
  note.type = shape;
  note.frequency.setValueAtTime(frequency, at);
  if (slideTo) note.frequency.exponentialRampToValueAtTime(slideTo, at + length);
  fade.gain.setValueAtTime(0.0001, at);
  fade.gain.linearRampToValueAtTime(volume, at + 0.008);
  fade.gain.exponentialRampToValueAtTime(0.0001, at + length);
  note.connect(fade).connect(output);
  note.start(at);
  note.stop(at + length + 0.02);
}

let noise = null;
/** A short hiss, for cymbals and snares. `above` cuts out anything lower than that pitch. */
export function playHiss(at, length, volume, output, above = 7000) {
  if (!noise) {
    noise = audio.createBuffer(1, Math.trunc(audio.sampleRate * 0.25), audio.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const hiss = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const fade = audio.createGain();
  hiss.buffer = noise;
  filter.type = 'highpass';
  filter.frequency.value = above;
  fade.gain.setValueAtTime(volume, at);
  fade.gain.exponentialRampToValueAtTime(0.0001, at + length);
  hiss.connect(filter).connect(fade).connect(output);
  hiss.start(at);
  hiss.stop(at + length);
}
