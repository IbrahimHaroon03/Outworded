// The music packs from the shop. Each has its own instruments (instruments.js) and a tune for each part of the game, written here
// as patterns: one string for each bar, one letter for each step.
//
// In a melody each digit is a note of that bar's chord, 0 the lowest and going up through the octaves, so it always fits. A letter
// is the note of the scale just above one: a is above 0, b above 1. A dash holds the note, and a dot is a rest.
// In a bass line 1, 3, 5, 6 and 8 are steps up from the chord's lowest note.
// In the rest, x plays. `arp` picks out the chord one note at a time, by number.
//
// Bars are 16 steps, four to a beat. Medieval is 12, three to a beat,
// which makes it gallop.

/** Which tune plays when. The home one carries on over every page and into the lobby. */
export const MOMENTS = { home: 'Home and lobby', play: 'Round', count: 'Counting', podium: 'Podium' };

const arcade = {
  meter: 16,
  perBeat: 4,
  volume: 0.42,
  low: 72,
  play: { melody: ['chipLead', 0.34], bass: ['chipBass', 0.34], arp: ['chipArp', 0.17], chord: ['chipArp', 0.08] },
  kit: { kick: ['chipKick', 0.32], snare: ['chipSnare', 0.16], hat: ['chipHat', 0.09] },
  tunes: {
    home: {
      bpm: 96,
      scale: 'C major',
      chords: 'C G Am Em F C F G',
      melody: [
        '0-1-2-3-2-1-2---',
        '1-2-3---2-1-0---',
        '0-1-2-3-4-3-2---',
        '3-2-1---2-------',
        '1-2-3-4-3-2-1---',
        '2-3-4---3-2-1---',
        '1-2-3-4-5-4-3-2-',
        '3---2---1---....',
      ],
      bass: '1.1.8.1.1.1.8.1.',
      arp: '0120120120120120',
      hat: '..x...x...x...x.',
      kick: 'x.......x.......',
    },
    play: {
      bpm: 112,
      scale: 'A minor',
      chords: 'Am G F E Am G F G',
      melody: [
        '3-323-4-3-2-1-2-',
        '3-323-4-3-2-1---',
        '3-343-5-4-3-2-3-',
        '4-3-2-3-2-1-0---',
        '3-323-4-3-2-1-2-',
        '3-323-4-5-4-3---',
        '5-545-4-3-4-3-2-',
        '3-4-5-4-3-4-5-6-',
      ],
      bass: '1181118111811181',
      arp: '0121012101210121',
      kick: 'x...x...x...x...',
      snare: '....x.......x...',
      hat: 'x.x.x.x.x.x.x.xx',
    },
    count: {
      bpm: 128,
      scale: 'A minor',
      chords: 'Am Am Bb Bb Am Am F E',
      melody: [
        '0.0.0.1.0.0.2.1.',
        '0.0.0.1.2.3.2.1.',
        '0.0.0.1.0.0.2.1.',
        '1.1.1.2.3.4.3.2.',
        '3.3.3.4.3.3.5.4.',
        '3.3.3.4.5.4.3.2.',
        '4.3.2.3.4.3.2.3.',
        '2.3.4.3.4.5.4.5.',
      ],
      bass: '1.1.1.1.1.1.1.8.',
      arp: '0.2.1.2.0.2.1.2.',
      kick: 'x...x...x...x...',
      snare: '....x.......x.xx',
      hat: 'xxxxxxxxxxxxxxxx',
      waits: true,
    },
    podium: {
      bpm: 106,
      scale: 'C major',
      chords: 'C Am F G C Am F C',
      melody: [
        '0-001---2---3---',
        '3-332---3---4---',
        '4-443---4---5---',
        '5-4-3-4-3-2-3---',
        '3-332---3---4---',
        '4-443---4---5---',
        '5-554---5---6---',
        '6---5-4-6-------',
      ],
      bass: '1.1.5.5.8.8.5.5.',
      arp: '0123012301230123',
      kick: 'x...x...x...x.x.',
      snare: '....x.......x...',
      hat: 'x.x.x.x.x.x.x.x.',
    },
  },
};

const west = {
  meter: 16,
  perBeat: 4,
  volume: 0.5,
  low: 69,
  chordFrom: 57,
  play: { melody: ['whistle', 0.3], bass: ['twoStep', 0.8], arp: ['banjo', 0.26], chord: ['twang', 0.26] },
  kit: { kick: ['hoofLow', 0.34], snare: ['trainBrush', 0.24], hat: ['hoof', 0.24], pedal: ['spur', 0.12] },
  tunes: {
    home: {
      bpm: 66,
      scale: 'A minor',
      chords: 'Am Am F C Dm Am E Am',
      melody: [
        '0-----2---3-2---',
        '1-----0---------',
        '2-----3---4-3---',
        '2---------------',
        '3-----2---3-4---',
        '3-----2---1-----',
        '1---2---3---2---',
        '3---------------',
      ],
      bass: '1-------5-------',
      comp: 'x-------....x---',
      hat: 'x..xx..xx..xx..x',
      kick: '....x.......x...',
      pedal: '........x.......',
    },
    play: {
      bpm: 104,
      scale: 'G major',
      chords: 'G G C G Em C D G',
      melody: [
        '0-1-2---3-2-1---',
        '2-1-0---1-------',
        '1-2-3---2-3-4---',
        '3-------2-------',
        '3-4-5---4-3-2---',
        '3-2-1---2-3-4---',
        '4-3-2---3-2-1---',
        '2-------........',
      ],
      bass: '1...5...1...5...',
      arp: '0121301201213012',
      kick: 'x...x...x...x...',
      snare: '..xx..xx..xx..xx',
      hat: '....x.......x...',
    },
    count: {
      lead: ['twang', 0.75],
      bpm: 112,
      scale: 'E minor',
      chords: 'Em Em C C Em Em B B',
      melody: [
        '0-------2-1-0---',
        '0-------....2-3-',
        '1-------3-2-1---',
        '1-------....2-3-',
        '3-------5-4-3---',
        '3-------....4-5-',
        '4---5---4---3---',
        '4---5---6---5---',
      ],
      bass: '1...1...1...1.5.',
      arp: '0..0..0.0..0..0.',
      kick: 'x.xxx.xxx.xxx.xx',
      hat: '..x...x...x...x.',
      snare: '....x.......x.xx',
      waits: true,
    },
    podium: {
      lead: ['harmonica', 0.3],
      bpm: 100,
      scale: 'D major',
      chords: 'D G D A D G A D',
      melody: [
        '2-2-3-2-1-0-1---',
        '2-2-3-4-3---2---',
        '3-3-4-3-2-1-2---',
        '3---2---1-------',
        '2-2-3-2-3-4-5---',
        '4-4-5-4-3---4---',
        '5-4-3-4-5---4---',
        '5-------........',
      ],
      bass: '1...5...1...5...',
      arp: '0123012301230123',
      kick: 'x...x...x...x...',
      snare: '..xx..xx..xx..xx',
      pedal: '....x.......x...',
    },
  },
};

const medieval = {
  meter: 12,
  perBeat: 3,
  volume: 0.46,
  low: 62,
  chordFrom: 50,
  play: {
    melody: ['fiddle', 0.34],
    bass: ['lowStrings', 0.3],
    arp: ['lute', 0.34],
    pad: ['choir', 0.25],
    chord: ['lowStrings', 0.1],
    bell: ['churchBell', 0.42],
  },
  kit: { kick: ['warDrum', 0.62], snare: ['fieldSnare', 0.24], hat: ['swords', 0.12] },
  tunes: {
    home: {
      bpm: 58,
      scale: 'D dorian',
      chords: 'Dm C Dm Am F C Am Dm',
      melody: [
        '2-----3--2--',
        '1-----2-----',
        '2-----3--4--',
        '3-----------',
        '4-----3--2--',
        '3-----2--1--',
        '2--1--0--1--',
        '1-----------',
      ],
      bass: '1-----5-----',
      arp: '012321012321',
      pads: true,
      bells: true,
      kick: 'x...........',
    },
    play: {
      bpm: 92,
      scale: 'D minor',
      chords: 'Dm Dm Bb C Dm F C Dm',
      melody: [
        '3--3-23--4--',
        '3--2--1-----',
        '3--3-23--4--',
        '4--3--2-----',
        '4--4-34--5--',
        '4--3--4-----',
        '4--3--2--1--',
        '2-----......',
      ],
      bass: '1.11.11.11.1',
      pads: true,
      kick: 'x....xx..x..',
      snare: 'x.xx.xx.xx.x',
      hat: 'x...........',
    },
    count: {
      lead: ['warHorn', 0.52],
      bpm: 104,
      scale: 'D minor',
      chords: 'Dm Dm Bb Bb Gm Gm A A',
      melody: [
        '0-----0--1--',
        '2-----------',
        '1-----1--2--',
        '3-----------',
        '2-----2--3--',
        '4-----3--2--',
        '3-----4-----',
        '5-----6-----',
      ],
      bass: '111111111111',
      pads: true,
      kick: 'x..x..x..x.x',
      snare: 'x.xx.xx.xxxx',
      hat: '......x.....',
      waits: true,
    },
    podium: {
      lead: ['warHorn', 0.54],
      bpm: 80,
      scale: 'D major',
      chords: 'D A Bm G D G A D',
      melody: [
        '2--2-23-----',
        '2-----3--4--',
        '4--4-45-----',
        '4-----3--2--',
        '3--3-34-----',
        '4-----5--4--',
        '4--5--6-----',
        '6-----------',
      ],
      bass: '1.11.11.11.1',
      arp: '012321012321',
      pads: true,
      bells: true,
      kick: 'x.....x..x..',
      snare: 'x.xx.xx.xx.x',
      hat: 'x...........',
    },
  },
};

const synth = {
  meter: 16,
  perBeat: 4,
  volume: 0.5,
  low: 69,
  chordFrom: 55,
  play: {
    melody: ['sawLead', 0.27],
    bass: ['sawBass', 0.3],
    arp: ['sawPluck', 0.17],
    pad: ['sawPad', 0.085],
    chord: ['sawPluck', 0.14],
  },
  kit: { kick: ['bigKick', 0.5], snare: ['bigSnare', 0.24], hat: ['clearHat', 0.16] },
  tunes: {
    home: {
      bpm: 64,
      scale: 'A minor',
      chords: 'Am F C G Am F Dm E',
      melody: [
        '2-------3---2---',
        '1-----------....',
        '3-------4---3---',
        '2-----------....',
        '4-------3---2---',
        '3-------1---....',
        '2-------3-------',
        '2---------------',
      ],
      bass: '1-----1---1-----',
      arp: '0123212301232123',
      pads: true,
      kick: 'x.........x.....',
      snare: '........x.......',
      hat: '....x.......x...',
    },
    play: {
      bpm: 92,
      scale: 'E minor',
      chords: 'Em C G D Em C Am B',
      melody: [
        '3-----2-3---4---',
        '3---------------',
        '3-----2-3---5---',
        '4-------3-------',
        '5-----4-5---6---',
        '5-------4---3---',
        '3-----4-5-------',
        '4---3---2---....',
      ],
      bass: '..11..11..11..11',
      comp: 'x-----x-----x---',
      pads: true,
      kick: 'x...x...x...x...',
      snare: '....x.......x...',
      hat: '..x...x...x...x.',
    },
    count: {
      bpm: 108,
      scale: 'C minor',
      chords: 'Cm Cm Ab Ab Fm Fm G G',
      melody: [
        '0-----1-0-------',
        '0-----1-2-------',
        '1-----2-1-------',
        '1-----2-3-------',
        '2-----3-2-------',
        '2-----3-4-------',
        '3---4---5---4---',
        '5---6---5---6---',
      ],
      bass: '1111111111111118',
      arp: '0.2.1.2.0.2.1.2.',
      kick: 'x...x...x...x...',
      snare: '....x.......x...',
      hat: '..x...x...x...xx',
      waits: true,
    },
    podium: {
      bpm: 88,
      scale: 'G major',
      chords: 'G D Em C G D C D',
      melody: [
        '2---3---4-----5-',
        '4-------3-------',
        '4---5---6-----5-',
        '4---------------',
        '5---4---5-----6-',
        '6-------5-------',
        '5---6---7---6---',
        '6---------------',
      ],
      bass: '1.1.8.1.1.1.8.1.',
      arp: '0123210101232101',
      pads: true,
      kick: 'x...x...x...x...',
      snare: '....x.......x...',
      hat: 'x.x.x.x.x.x.x.x.',
    },
  },
};

const island = {
  meter: 16,
  perBeat: 4,
  volume: 0.45,
  low: 72,
  chordFrom: 60,
  play: { melody: ['steelDrum', 0.46], bass: ['roundBass', 0.32], arp: ['marimba', 0.26], chord: ['chop', 0.24] },
  kit: { kick: ['congaLow', 0.32], snare: ['congaHigh', 0.2], hat: ['shaker', 0.13] },
  tunes: {
    home: {
      bpm: 72,
      scale: 'F major',
      chords: 'F Bb C F Dm Bb C F',
      melody: [
        '0..1..2...1.2...',
        '3..2..1...2.....',
        '0..1..2...3.2...',
        '1..a..0.........',
        '2..3..4...3.2...',
        '3..2..1...3.....',
        '2..1..2...1.a...',
        '0...............',
      ],
      bass: '1--..5--1-......',
      comp: '....x.x.....x.x.',
      arp: '0..1..2..1..2...',
      hat: 'x.xxx.xxx.xxx.xx',
      kick: '..........x..x..',
      snare: '......x.......x.',
    },
    play: {
      bpm: 94,
      scale: 'D major',
      chords: 'D G A D Bm G A A',
      melody: [
        '3..3..2.3..4..3.',
        '3..2..1.2.......',
        '3..3..4.5..4..3.',
        '4..3..2.3.......',
        '5..5..4.5..4..3.',
        '4..3..2.4.......',
        '3..4..5.4..3..4.',
        '5..4..3.2.......',
      ],
      bass: '1--1--5---5-8-..',
      comp: '..x...x...x...x.',
      arp: '0.12.0.10.12.0.1',
      hat: 'x.xxx.xxx.xxx.xx',
      kick: 'x..x....x..x....',
      snare: '....x.x.....x.xx',
    },
    count: {
      bpm: 110,
      scale: 'A minor',
      chords: 'Am G F E Am G F E',
      melody: [
        '0.1.0..2..0.1...',
        '0.1.0..2..3.2...',
        '1.2.1..3..1.2...',
        '1.2.1..3..4.3...',
        '3.4.3..5..3.4...',
        '3.4.3..5..6.5...',
        '4.5.4..3..4.5...',
        '5.4.5.6.5.4.5.6.',
      ],
      bass: '1--1--1-1--1--8-',
      comp: '..x...x...x...x.',
      kick: 'x..x..x.x..x..x.',
      snare: '.x..xx.x.x..xx.x',
      hat: 'xxxxxxxxxxxxxxxx',
      waits: true,
    },
    podium: {
      bpm: 86,
      scale: 'G major',
      chords: 'G C D G Em C D G',
      melody: [
        '0.1.2..3..2.3...',
        '4..3..2...3.....',
        '1.2.3..4..3.4...',
        '5..4..3.........',
        '3.4.5..6..5.4...',
        '5..4..3...4.....',
        '4.5.6..5..4.3...',
        '4..5..6.........',
      ],
      bass: '1--1--5---5-8-..',
      comp: '..x...x...x...x.',
      arp: '0.12.0.10.12.0.1',
      hat: 'x.xxx.xxx.xxx.xx',
      kick: 'x..x....x..x....',
      snare: '......x.....x.x.',
    },
  },
};

// ---------- reading them ----------
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
};
const CHORDS = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] };
const LOWEST_BASS = 36;
const DRUMS = ['kick', 'snare', 'hat', 'pedal'];

const noteOf = name => (NAMES[name[0]] + (name[1] === 'b' ? 11 : 0)) % 12;
/** The first of these notes at or above a piano key. */
const from = (lowest, note) => lowest + ((((note - lowest) % 12) + 12) % 12);
/** How many steps a note lasts: itself, and the dashes after it. */
const lengthAt = (pattern, step) => {
  let end = step + 1;
  while (pattern[end] === '-') end++;
  return end - step;
};

/** Turns a tune into notes: for every step of every bar, [instrument, piano key or 0 for a drum, steps it lasts, volume, part]. */
function readTune(tune, pack, id) {
  const [home, mode] = tune.scale.split(' ');
  const inScale = SCALES[mode].map(step => (noteOf(home) + step) % 12);
  const above = key => {
    let next = key + 1;
    while (!inScale.includes(next % 12)) next++;
    return next;
  };
  const { meter, play, kit, low, chordFrom = 60 } = pack;
  const steps = [];
  tune.chords.split(' ').forEach((name, bar) => {
    const [, root, kind] = /^([A-G]b?)(.*)$/.exec(name);
    const notes = CHORDS[kind].map(step => (noteOf(root) + step) % 12);
    const ladder = [];
    for (let key = low; ladder.length < 9; key++) if (notes.includes(key % 12)) ladder.push(key);
    const chord = notes.map(note => from(chordFrom, note)).sort((a, b) => a - b);
    const bass = from(LOWEST_BASS, notes[0]);
    const up = { 1: 0, 3: CHORDS[kind][1], 5: 7, 6: 9, 8: 12 };
    const pitchOf = letter => (letter < 'a' ? ladder[letter] : above(ladder[letter.charCodeAt(0) - 97]));

    for (let step = 0; step < meter; step++) {
      const now = [];
      const add = (part, key, length, [instrument, volume] = play[part]) =>
        now.push([instrument, key, length, volume, part]);
      const isOn = pattern => pattern && !'.-'.includes(pattern[step]);
      if (isOn(tune.melody[bar])) {
        add('melody', pitchOf(tune.melody[bar][step]), lengthAt(tune.melody[bar], step), tune.lead || play.melody);
      }
      if (isOn(tune.bass)) add('bass', bass + up[tune.bass[step]], lengthAt(tune.bass, step));
      if (isOn(tune.comp)) for (const key of chord) add('chord', key, lengthAt(tune.comp, step));
      if (isOn(tune.arp)) {
        const place = +tune.arp[step];
        add('arp', chord[place % chord.length] + (place < chord.length ? 0 : 12) + (pack === arcade ? 12 : 0), 1);
      }
      if (step === 0 && tune.pads) for (const key of chord) add('pad', key, meter);
      if (step === 0 && tune.bells && bar % 4 === 0) add('bell', from(62, notes[0]), 0);
      for (const drum of DRUMS) if (isOn(tune[drum])) add(drum, 0, 0, kit[drum]);
      steps.push(now);
    }
  });
  const { bpm, waits = false } = tune;
  return { pack: id, bpm, waits, perBeat: pack.perBeat, volume: pack.volume, steps };
}

/** The ones written out above. */
const FULL = Object.fromEntries(
  Object.entries({ arcade, west, medieval, synth, island }).map(([id, pack]) => [
    id,
    Object.fromEntries(Object.entries(pack.tunes).map(([moment, tune]) => [moment, readTune(tune, pack, id)])),
  ]),
);

/** A pack made from another. @param {(tune: object) => object} change  gives what's different about each of its tunes */
const madeFrom = (pack, id, change) =>
  Object.fromEntries(
    Object.entries(FULL[pack]).map(([moment, tune]) => [
      moment,
      { ...tune, pack: id, neverRests: true, ...change(tune) },
    ]),
  );
/** Only some of a pack's instruments, with the tune always on the same one. They're louder, as there are fewer. */
const only = (pack, id, lead, parts, louder) =>
  madeFrom(pack, id, ({ steps, volume }) => ({
    volume: volume * louder,
    steps: steps.map(step =>
      step
        .filter(([, , , , part]) => parts.includes(part))
        .map(note => (note[4] === 'melody' ? [lead[0], ...note.slice(1, 3), lead[1], 'melody'] : note)),
    ),
  }));
const rising = (pack, id) => madeFrom(pack, id, () => ({ rises: true }));

/** By shop item, then by moment. */
export const PACKS = {
  ...FULL,
  fiddle: only('medieval', 'fiddle', medieval.play.melody, ['melody'], 1.25),
  whistle: only('west', 'whistle', west.play.melody, ['melody'], 1.4),
  steelduo: only('island', 'steelduo', island.play.melody, ['melody', 'bass'], 1.2),
  synthduo: only('synth', 'synthduo', synth.play.melody, ['melody', 'bass'], 1.2),
  medievalrising: rising('medieval', 'medievalrising'),
  islandrising: rising('island', 'islandrising'),
};
