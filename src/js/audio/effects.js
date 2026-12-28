// Sound effects. Notes are piano keys (see pitch()), and `at` is when to start.
import { tvHasSound, tvShowingScores } from '../net/tvLink.js';
import { state } from '../state/store.js';
import { audio, effectsVolume, isAudioRunning, pitch, playTone } from './player.js';

const play = (key, at, length, shape, volume, slideTo) =>
  playTone(pitch(key), at, length, shape, volume, effectsVolume, slideTo);
const RISING = [72, 76, 79, 84, 88, 91];
const SPARKLE = [91, 96, 100, 103, 108];
const POPS = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];

const EFFECTS = {
  /** A good word: more notes for longer ones. */
  ok(at, letters) {
    for (let i = 0; i < Math.min(6, Math.max(2, letters - 1)); i++) {
      play(RISING[i], at + i * 0.055, 0.16, 'triangle', 0.32);
    }
  },
  /** Already found. */
  dup(at) {
    for (const i of [0, 1]) play(67, at + i * 0.09, 0.08, 'triangle', 0.22);
  },
  /** Not a word. */
  no(at) {
    play(50, at, 0.16, 'square', 0.1, pitch(43));
  },
  /** Each of the last ten seconds. */
  tick(at) {
    play(84, at, 0.05, 'square', 0.09);
  },
  /** Each number of the countdown, then the start. */
  beep(at) {
    play(67, at, 0.14, 'triangle', 0.3);
  },
  go(at) {
    play(79, at, 0.35, 'triangle', 0.34);
  },
  /** Time's up. */
  end(at) {
    [79, 76, 72].forEach((key, i) => play(key, at + i * 0.14, 0.3, 'triangle', 0.3));
  },
  /** A word in the count. `height` goes from 0 to 10 as the count goes on. */
  pop(at, height) {
    play(POPS[Math.min(10, height)], at, 0.11, 'sine', 0.28);
  },
  /** A long word in the count, at celebration level 1, 2 or 3. */
  big(at, level) {
    const rise = RISING.slice(0, [0, 3, 4, 6][level]);
    const sparkle = SPARKLE.slice(0, [0, 0, 3, 5][level]);
    rise.forEach((key, i) =>
      play(key, at + i * 0.075, i === rise.length - 1 ? 0.3 + level * 0.16 : 0.16, 'triangle', 0.3),
    );
    sparkle.forEach((key, i) => play(key, at + rise.length * 0.075 + 0.05 + i * 0.09, 0.22, 'sine', 0.12));
    if (level === 3) for (const key of [72, 76, 79]) play(key, at + 0.5, 1.1, 'triangle', 0.14);
  },
  /** The crown lands, or a new high score. */
  win(at) {
    [67, 72, 76, 79, 84].forEach((key, i) => play(key, at + i * 0.11, i === 4 ? 0.8 : 0.2, 'triangle', 0.3));
    play(76, at + 0.44, 0.8, 'triangle', 0.16);
  },
};

// With a TV making the sound, phones leave these to it, and everything while the TV shows the scores.
const TV_PLAYS = ['beep', 'go', 'tick', 'end'];
const leftToTv = name => tvHasSound() && (tvShowingScores() || TV_PLAYS.includes(name));

/** @param {keyof EFFECTS} name */
export function playEffect(name, detail) {
  if (state.settings.sound && isAudioRunning() && !document.hidden && !leftToTv(name)) {
    EFFECTS[name](audio.currentTime + 0.005, detail);
  }
}
