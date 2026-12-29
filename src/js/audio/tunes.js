// The usual music: three short loops of our own (packs.js has the ones from the shop). A quick one for rounds, a tense one for counting the words, and a calm one for
// everywhere else. Each is four bars of 16 steps. `chords` has one chord for each bar, bass first. In `melody`, 0 is a rest.
import { isOn } from './packs.js';
import { musicVolume, pitch, playHiss, playTone } from './player.js';

const TUNES = {
  count: {
    bpm: 132,
    chords: [
      [38, 62, 65, 69],
      [34, 58, 62, 65],
      [36, 60, 64, 67],
      [33, 57, 61, 64],
    ],
    melody: [
      74, 0, 74, 0, 77, 0, 74, 0, 81, 0, 0, 79, 77, 0, 76, 0, 74, 0, 74, 0, 77, 0, 74, 0, 82, 0, 0, 81, 77, 0, 74, 0,
      76, 0, 76, 0, 79, 0, 76, 0, 84, 0, 0, 82, 79, 0, 76, 0, 73, 0, 76, 0, 81, 0, 76, 0, 85, 0, 81, 0, 88, 0, 85, 0,
    ],
  },
  calm: {
    bpm: 82,
    chords: [
      [48, 64, 67, 71],
      [45, 60, 64, 67],
      [50, 65, 69, 72],
      [43, 62, 65, 71],
    ],
    melody: [
      79, 0, 0, 76, 0, 0, 74, 0, 72, 0, 0, 0, 74, 0, 0, 0, 76, 0, 0, 72, 0, 0, 69, 0, 72, 0, 0, 0, 0, 0, 0, 0, 77, 0, 0,
      74, 0, 0, 72, 0, 69, 0, 0, 0, 72, 0, 0, 0, 74, 0, 0, 71, 0, 0, 67, 0, 71, 0, 0, 0, 0, 0, 0, 0,
    ],
  },
  play: {
    bpm: 112,
    chords: [
      [45, 60, 64, 69],
      [41, 60, 65, 69],
      [48, 60, 64, 67],
      [43, 59, 62, 67],
    ],
    melody: [
      81, 0, 0, 76, 0, 0, 79, 0, 76, 0, 72, 0, 74, 0, 0, 0, 77, 0, 0, 72, 0, 0, 76, 0, 72, 0, 69, 0, 72, 0, 0, 0, 79, 0,
      0, 76, 0, 0, 81, 0, 79, 0, 76, 0, 72, 0, 0, 0, 74, 0, 79, 0, 0, 0, 78, 0, 74, 0, 71, 0, 74, 0, 0, 0,
    ],
  },
};

/** What plays at each moment without a pack. */
export const USUAL = {
  home: TUNES.calm,
  lobby: TUNES.calm,
  play: TUNES.play,
  count: TUNES.count,
  podium: TUNES.calm,
};
const nameOf = tune => Object.keys(TUNES).find(name => TUNES[name] === tune);

const tone = (frequency, at, length, shape, volume, slideTo) =>
  playTone(frequency, at, length, shape, volume, musicVolume, slideTo);
const note = (key, ...rest) => tone(pitch(key), ...rest);
const hiss = (at, length, volume, above) => playHiss(at, length, volume, musicVolume, above);

/** Plays one step of a tune. `stepLength` is in seconds. `isTense` is true once the count gets to the unique words. */
export function playStep(tune, step, at, stepLength, isTense) {
  if (tune.pack) {
    playPack(tune, step, at, stepLength, isTense);
    return;
  }
  const { chords, melody } = tune;
  const bar = (step >> 4) % 4;
  const [bass, ...chord] = chords[bar];
  const beat = {
    step,
    bar,
    inBar: step & 15,
    timesRound: (step >> 6) % 4,
    at,
    length: stepLength,
    bass,
    chord,
    melody: melody[step & 63],
    isTense,
  };
  PLAYERS[nameOf(tune)](beat);
}

const PLAYERS = {
  // Long soft chords with a slow tune on top. Every fourth time round the tune rests.
  calm({ inBar, timesRound, at, length, bass, chord, melody }) {
    if (inBar === 0) {
      note(bass - 12 + 12 * (bass < 40), at, length * 15, 'sine', 0.5);
      for (const key of chord) note(key, at, length * 15, 'sine', 0.13);
    }
    if (inBar === 8) note(bass, at, length * 6, 'sine', 0.2);
    if (melody && timesRound !== 3) note(melody, at, length * 5, 'triangle', 0.13);
    if (inBar % 4 === 2) note(chord[(inBar >> 2) % 3] + 12, at, length * 2, 'sine', 0.07);
  },
  // A galloping bass, drums that march, stabs on the off beats, and a tune that only joins in once it warms up.
  count({ step, bar, inBar, at, length, bass, chord, melody, isTense }) {
    if (inBar % 4 !== 1) note(bass + (inBar % 4 === 3 ? 12 : 0), at, length * 1.1, 'sawtooth', 0.13);
    if (inBar % 4 === 0) tone(120, at, 0.12, 'sine', 0.65, 42);
    if (inBar % 8 === 4) hiss(at, 0.12, 0.2, 1800);
    if (bar === 3 && inBar > 11) hiss(at, 0.06, 0.12 + 0.03 * (inBar - 12), 1800);
    if (inBar % 2 === 0 || isTense) hiss(at, 0.03, inBar % 4 === 2 ? 0.09 : 0.05);
    if (inBar === 0 || inBar === 6 || inBar === 12) {
      for (const key of chord) note(key, at, length * 1.6, 'triangle', 0.1);
    }
    if (melody && (step > 63 || isTense)) {
      note(melody, at, length * 1.7, 'square', 0.055);
      if (isTense) note(melody + 12, at, length * 1.4, 'triangle', 0.07);
    }
  },
  // A steady beat to swipe to. Every second time round in four the tune rests.
  play({ inBar, timesRound, at, length, bass, chord, melody }) {
    if (inBar % 4 === 0) note(bass, at, length * 2.6, 'triangle', 0.42);
    if (inBar % 4 === 2) note(bass + 12, at, length * 1.2, 'triangle', 0.2);
    if (inBar % 8 === 0) tone(110, at, 0.13, 'sine', 0.6, 45);
    if (inBar % 8 === 4) hiss(at, 0.09, 0.12, 2500);
    if (inBar % 2 === 0) hiss(at, 0.03, 0.05);
    if (inBar % 4 === 2) for (const key of chord) note(key, at, length * 1.4, 'triangle', 0.06);
    if (melody && timesRound !== 1) note(melody, at, length * 2.4, 'triangle', 0.15);
  },
};

/** The band that plays every pack. Every fourth time round, the tune rests for a while. */
function playPack(tune, step, evenly, length, isTense) {
  const { pack, bars, waits } = tune;
  const inBar = step & 15;
  const { chord, bass, melody } = bars[(step >> 4) % 4];
  const timesRound = step >> 6;
  const loud = pack.volume * (tune.loud || 1);
  const at = evenly + (inBar % 4 === 2 ? length * (pack.swing || 0) : 0); // swing holds back every second eighth
  const [leadShape, leadVolume, leadLength] = pack.lead;
  const [bassShape, bassVolume, bassLength] = pack.bass;
  const [chordShape, chordVolume, chordLength] = pack.chord;

  if (bass[inBar]) note(bass[inBar], at, length * bassLength, bassShape, bassVolume * loud);
  if (tune.comp && isOn(tune.comp, inBar)) {
    for (const key of chord) note(key, at, length * chordLength, chordShape, chordVolume * loud);
  }
  if (tune.arp && isOn(tune.arp, inBar)) {
    const place = +tune.arp[inBar];
    note(
      chord[place % chord.length] + (place < chord.length ? 12 : 24),
      at,
      length * 1.5,
      chordShape,
      chordVolume * 1.3 * loud,
    );
  }
  if (inBar === 0 && tune.pad) for (const key of chord) note(key, at, length * 15, 'triangle', tune.pad * loud);
  if (inBar === 0 && tune.drone) {
    for (const key of [chord[0] - 12, chord[0] - 5]) note(key, at, length * 15, 'triangle', tune.drone * loud);
  }

  if (tune.kick && isOn(tune.kick, inBar)) tone(115, at, 0.13, 'sine', 0.55 * loud, 44);
  if (tune.snare && isOn(tune.snare, inBar)) hiss(at, 0.1, 0.13 * loud, 2200);
  if (tune.hat && isOn(tune.hat, inBar)) hiss(at, 0.03, 0.055 * loud);
  if (isTense && inBar % 2 === 0) hiss(at, 0.03, 0.05 * loud);

  const isResting = waits ? timesRound < 1 && !isTense : timesRound % 4 === 3;
  if (!melody[inBar] || isResting) return;
  note(melody[inBar], at, length * leadLength, leadShape, leadVolume * loud);
  if (pack.sparkle) note(melody[inBar] + 24, at, length, 'sine', pack.sparkle * loud); // the ring of a steel drum
  if (isTense) note(melody[inBar] + 12, at, length * 1.4, 'triangle', leadVolume * 0.5 * loud);
}
