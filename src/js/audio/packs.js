// The music packs from the shop. Each has its own tune for every part of the game, written here as patterns of 16 steps a bar, four
// bars long, and played by the same small band. Nothing is downloaded.
//
// In a melody each digit is a note of that bar's chord, 0 the lowest and going up through the octaves, so it always fits. A letter
// is the note of the scale just above one: a is above 0, b above 1. A dot is a rest.
// In a bass line 1, 3, 5, 6 and 8 are steps of the scale from the chord's lowest note.
// The rest are drums and chords, where x plays. `loud` evens out the quieter tunes.

const REST = '................';
const FOUR = 'x...x...x...x...';
const BACKBEAT = '....x.......x...';
const EIGHTHS = 'x.x.x.x.x.x.x.x.';
const OFFBEATS = '..x...x...x...x.';

/** Which tune plays when. Home music carries on over Stats, Friends, Shop and Profile. */
export const MOMENTS = { home: 'Home', lobby: 'Lobby', play: 'Round', count: 'Counting', podium: 'Podium' };

const arcade = {
  volume: 1,
  lead: ['square', 0.055, 1.7],
  bass: ['triangle', 0.36, 1.7],
  chord: ['square', 0.02, 1],
  tunes: {
    home: {
      loud: 1.35,
      bpm: 108,
      scale: 'C major',
      chords: 'C Am F G',
      melody: ['0.1.2.3.2.1.2...', '0.1.2.3.4.3.2...', '2.3.4.3.2.1.0...', '1.2.3.b.2...1...'],
      bass: '1...5...1...5.8.',
      arp: '0121012101210121',
      hat: OFFBEATS,
      kick: 'x.......x.......',
    },
    lobby: {
      loud: 1.15,
      bpm: 120,
      scale: 'G major',
      chords: 'G C Em D',
      melody: ['0..1..2..1..2.3.', '2..1..0..1..2...', '0..1..2..3..4.3.', '2..1..2.b.1.0...'],
      bass: '1..1..5.1..1..8.',
      arp: '0.1.2.1.0.1.2.1.',
      kick: FOUR,
      hat: OFFBEATS,
    },
    play: {
      bpm: 126,
      scale: 'A minor',
      chords: 'Am F G Em',
      melody: ['3...2.3.4...3.2.', '3...2.1.2.......', '3...2.3.4...5.4.', '3.2.1.2.0.......'],
      bass: '1.8.1.8.1.8.1.8.',
      arp: '....0121....0121',
      kick: FOUR,
      snare: BACKBEAT,
      hat: EIGHTHS,
    },
    count: {
      bpm: 144,
      scale: 'E minor',
      chords: 'Em C Am B',
      melody: ['0.0.1.0.2.0.1.0.', '0.0.1.0.2.0.3.0.', '1.1.2.1.3.1.2.1.', '0.1.2.3.2.3.4.5.'],
      bass: '1.111.111.111.11',
      kick: FOUR,
      snare: BACKBEAT,
      hat: 'x.xxx.xxx.xxx.xx',
      waits: true,
    },
    podium: {
      bpm: 112,
      scale: 'C major',
      chords: 'C F G C',
      melody: ['0.001...2...3...', '2.223...4...3...', '1.112...3...4...', '5...4.3.2.3.....'],
      bass: '1...1.5.8...5...',
      arp: '0121012101210121',
      kick: 'x...x...x...x.x.',
      snare: BACKBEAT,
      hat: EIGHTHS,
    },
  },
};

const jazz = {
  volume: 1,
  swing: 0.62,
  lead: ['triangle', 0.13, 2.4],
  bass: ['sine', 0.5, 3.2],
  chord: ['triangle', 0.045, 2.2],
  tunes: {
    home: {
      bpm: 88,
      scale: 'C major',
      chords: 'Dm7 G7 Cmaj7 Am7',
      melody: ['2...3.2.1.....0.', '..1.2.3.2.......', '3...2.b.1.....2.', '1...0...........'],
      bass: '1...3...5...6...',
      comp: '..x.......x.....',
      hat: 'x...x.x.x...x.x.',
    },
    lobby: {
      bpm: 108,
      scale: 'F major',
      chords: 'Fmaj7 Dm7 Gm7 C7',
      melody: ['0.1.2...3.2.....', '..3.2.1.2.......', '0.1.2.3.4...3.2.', '1...2...0.......'],
      bass: '1...3...5...3...',
      comp: '......x.......x.',
      hat: 'x...x.x.x...x.x.',
      snare: '....x.......x...',
    },
    play: {
      bpm: 126,
      scale: 'D dorian',
      chords: 'Dm7 Em7 Dm7 G7',
      melody: ['3.....2.3.2.1...', '3.....2.1.2.....', '3.....2.3.4.5...', '4.3.2.b.1.......'],
      bass: '1...5...8...5...',
      comp: '..x...x.....x...',
      hat: 'x...x.x.x...x.x.',
      snare: BACKBEAT,
      kick: 'x.......x.......',
    },
    count: {
      bpm: 144,
      scale: 'A minor',
      chords: 'Am7 Dm7 F7 E7',
      melody: ['0.1.2.1.3.2.1.2.', '0.1.2.1.3.2.4.3.', '4.3.2.3.1.2.0.1.', '0.1.2.3.4.3.4.5.'],
      bass: '1...3...5...6...',
      comp: '..x...x...x...x.',
      kick: FOUR,
      snare: BACKBEAT,
      hat: 'x.x.x.x.x.x.x.x.',
      waits: true,
    },
    podium: {
      bpm: 116,
      scale: 'Bb major',
      chords: 'Bbmaj7 Gm7 Cm7 F7',
      melody: ['2.3.4.....3.4.5.', '4.....3.2.......', '2.3.4.....3.4.3.', '2...b...1...2...'],
      bass: '1...3...5...6...',
      comp: '..x...x...x...x.',
      kick: 'x.......x.......',
      snare: BACKBEAT,
      hat: 'x...x.x.x...x.x.',
    },
  },
};

const medieval = {
  volume: 1,
  lead: ['triangle', 0.15, 2.6],
  bass: ['triangle', 0.3, 4],
  chord: ['triangle', 0.05, 2.6],
  tunes: {
    home: {
      loud: 1.7,
      bpm: 84,
      scale: 'D dorian',
      chords: 'Dm C Dm Am',
      melody: ['0...1.b.2...1...', '2...b.1.a...0...', '0...1.b.2...3...', '2.b.1.a.0.......'],
      bass: '1.......5.......',
      arp: '0...1...2...1...',
      drone: 0.09,
    },
    lobby: {
      loud: 1.3,
      bpm: 104,
      scale: 'G major',
      chords: 'G D C D',
      melody: ['0..a1.2...1.a.0.', '0..a1.2...3...2.', '3..c2.1...a.0.a.', '1..b2...1.a.0...'],
      bass: '1...5...1...5...',
      comp: '..x...x...x...x.',
      kick: 'x.......x.......',
      hat: '....x.......x...',
    },
    play: {
      bpm: 120,
      scale: 'E minor',
      chords: 'Em D Em Bm',
      melody: ['3.3.c.2.b.1.b.2.', '3.3.c.2.b.1.a...', '3.3.4.3.c.2.b.1.', '2.b.1.a.0...0...'],
      bass: '1...5...1.1.5...',
      comp: '..x...x...x...x.',
      kick: 'x...x.x.x...x.x.',
      snare: '....x.......x.xx',
    },
    count: {
      bpm: 132,
      scale: 'D minor',
      chords: 'Dm Gm Bb A',
      melody: ['0.a.1.a.0.a.1.2.', '0.a.1.a.0.a.1.2.', '1.b.2.b.1.b.2.3.', '2.3.2.3.4.3.4.5.'],
      bass: '1.1.5.1.1.1.5.1.',
      comp: 'x.....x.....x...',
      kick: 'x.x.x...x.x.x...',
      snare: '....x.......xxxx',
      waits: true,
    },
    podium: {
      bpm: 108,
      scale: 'D major',
      chords: 'D G A D',
      melody: ['0..00.1...2.....', '2..22.3...2.....', '1..11.2...3.....', '4..3..2.3.......'],
      bass: '1...5...8...5...',
      comp: 'x...x.x.x...x.x.',
      kick: 'x...x.x.x...x.x.',
      snare: 'x.xxx...x.xxx...',
    },
  },
};

const synth = {
  volume: 1.35,
  lead: ['sawtooth', 0.05, 2.6],
  bass: ['sawtooth', 0.15, 0.9],
  chord: ['sawtooth', 0.02, 1.2],
  tunes: {
    home: {
      loud: 1.6,
      bpm: 84,
      scale: 'A minor',
      chords: 'Am F C G',
      melody: ['2.......3...2...', '1.......2.......', '3.......4...3...', '2...b...1.......'],
      bass: '1.......1.....8.',
      arp: '0.1.2.3.2.1.2.1.',
      pad: 0.09,
    },
    lobby: {
      bpm: 100,
      scale: 'D minor',
      chords: 'Dm Bb F C',
      melody: ['0...1...2..1..2.', '3.......2.......', '0...1...2..3..4.', '3...2...1.......'],
      bass: '1.1.1.1.1.1.1.8.',
      arp: '0.1.2.1.0.1.2.1.',
      pad: 0.07,
      kick: FOUR,
      hat: OFFBEATS,
    },
    play: {
      bpm: 116,
      scale: 'E minor',
      chords: 'Em C G D',
      melody: ['3.....2.3...4...', '3.....2.1.......', '3.....2.3...5...', '4...3...2.......'],
      bass: '1.111.111.111.18',
      comp: 'x.....x.....x...',
      kick: FOUR,
      snare: BACKBEAT,
      hat: OFFBEATS,
      pad: 0.05,
    },
    count: {
      bpm: 136,
      scale: 'C minor',
      chords: 'Cm Ab Fm G',
      melody: ['0..0..1.0..0..2.', '0..0..1.0..0..3.', '1..1..2.1..1..3.', '2..2..3.4.4.5.5.'],
      bass: '1111811118111181',
      kick: FOUR,
      snare: BACKBEAT,
      hat: 'x.xxx.xxx.xxx.xx',
      waits: true,
    },
    podium: {
      bpm: 112,
      scale: 'G major',
      chords: 'G D Em C',
      melody: ['2...3...4.....3.', '4...3...2.......', '2...3...4.....5.', '4...c...3.......'],
      bass: '1.1.8.1.1.1.8.1.',
      arp: '0.1.2.3.2.1.2.1.',
      pad: 0.06,
      kick: FOUR,
      snare: BACKBEAT,
      hat: EIGHTHS,
    },
  },
};

const island = {
  volume: 0.9,
  lead: ['sine', 0.2, 2.2],
  sparkle: 0.05,
  bass: ['sine', 0.5, 2],
  chord: ['triangle', 0.055, 0.9],
  tunes: {
    home: {
      bpm: 84,
      scale: 'F major',
      chords: 'F Bb C F',
      melody: ['0..1..2...1.2...', '3..2..1...2.....', '0..1..2...3.2...', '1..a..0.........'],
      bass: '1.....5.1.....5.',
      comp: '....x.......x...',
      hat: OFFBEATS,
    },
    lobby: {
      bpm: 100,
      scale: 'C major',
      chords: 'C F G C',
      melody: ['2..3..2.1..2....', '3..2..1.2.......', '1..2..3.2..1....', '0..1..2.0.......'],
      bass: '1..1..5...5.1...',
      comp: '..x...x...x...x.',
      kick: 'x.......x.......',
      hat: 'x..x..x.x..x..x.',
    },
    play: {
      bpm: 116,
      scale: 'D major',
      chords: 'D G A G',
      melody: ['3..2..3.4...3...', '3..2..1.2.......', '3..4..3.2...3...', '4..3..2.1.......'],
      bass: '1..1..5...5.1.8.',
      comp: '..x...x...x...x.',
      kick: FOUR,
      snare: '......x.......x.',
      hat: 'x..x..x.x..x..x.',
    },
    count: {
      bpm: 132,
      scale: 'A minor',
      chords: 'Am G F E',
      melody: ['0.1.0.2.0.1.0.2.', '0.1.0.2.0.1.0.3.', '1.2.1.3.1.2.1.3.', '0.1.2.3.2.3.4.5.'],
      bass: '1..1..1.1..1..8.',
      comp: '..x...x...x...x.',
      kick: 'x..x..x.x..x..x.',
      snare: '....x.......x.x.',
      hat: EIGHTHS,
      waits: true,
    },
    podium: {
      bpm: 108,
      scale: 'G major',
      chords: 'G C D G',
      melody: ['0.1.2..3..2.3...', '4..3..2...3.....', '1.2.3..4..3.4...', '5..4..3.........'],
      bass: '1..1..5...5.1.8.',
      comp: '..x...x...x...x.',
      kick: FOUR,
      snare: '......x.......x.',
      hat: 'x.xxx.xxx.xxx.xx',
    },
  },
};

// ---------- reading them ----------
const NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
};
const CHORDS = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] };
const LOWEST_BASS = 36;
const LOWEST_CHORD = 55;
const LOWEST_MELODY = 67;

const noteOf = name => (NOTES[name[0]] + (name[1] === 'b' ? 11 : 0)) % 12;
/** The first of these notes at or above a piano key. */
const from = (lowest, note) => lowest + ((((note - lowest) % 12) + 12) % 12);

function readTune({ chords, scale, melody, ...tune }, pack) {
  const [home, mode] = scale.split(' ');
  const inScale = SCALES[mode].map(step => (noteOf(home) + step) % 12);
  const above = key => {
    let next = key + 1;
    while (!inScale.includes(next % 12)) next++;
    return next;
  };
  const bars = chords.split(' ').map((name, bar) => {
    const [, root, kind] = /^([A-G]b?)(.*)$/.exec(name);
    const notes = CHORDS[kind].map(step => (noteOf(root) + step) % 12);
    const ladder = [];
    for (let key = LOWEST_MELODY; ladder.length < 9; key++) if (notes.includes(key % 12)) ladder.push(key);
    const bass = from(LOWEST_BASS, notes[0]);
    const steps = { 1: 0, 3: CHORDS[kind][1], 5: 7, 6: 9, 8: 12 };
    return {
      chord: notes.map(note => from(LOWEST_CHORD, note)).sort((a, b) => a - b),
      bass: [...tune.bass].map(step => (step === '.' ? 0 : bass + steps[step])),
      melody: [...melody[bar]].map(letter => {
        if (letter === '.') return 0;
        return letter < 'a' ? ladder[letter] : above(ladder[letter.charCodeAt(0) - 97]);
      }),
    };
  });
  return { ...tune, bars, pack };
}

const read = pack =>
  Object.fromEntries(Object.entries(pack.tunes).map(([moment, tune]) => [moment, readTune(tune, pack)]));
/** By shop item, then by moment. */
export const PACKS = {
  arcade: read(arcade),
  jazz: read(jazz),
  medieval: read(medieval),
  synth: read(synth),
  island: read(island),
};
export const isOn = (pattern = REST, step) => pattern[step] !== '.';
