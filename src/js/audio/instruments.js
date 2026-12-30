// The instruments in the music packs. Each one works out the sound of a whole note as a list of numbers, the way a recording would
// be stored, so they can sound like real things: a plucked string, a steel drum, a trumpet. notes.js keeps each one.

export const RATE = 24000; // numbers a second
const TURN = Math.PI * 2;

/** Makes a sound `seconds` long. `at` gives its height at each moment. */
function sound(seconds, at) {
  const samples = new Float32Array(Math.ceil(seconds * RATE));
  for (let i = 0; i < samples.length; i++) samples[i] = at(i / RATE, i);
  return samples;
}
/** Makes the loudest point 1, and fades the very end so it never clicks. */
function finish(samples) {
  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  const tail = Math.min(samples.length, 240);
  for (let i = 0; i < samples.length; i++) {
    samples[i] *= Math.min(1, (samples.length - 1 - i) / tail) / (peak || 1);
  }
  return samples;
}
const rise = (time, over) => Math.min(1, time / over);
/** Up, held, then let go over the last part. */
const held = (time, seconds, attack, release) =>
  Math.min(rise(time, attack), Math.max(0, (seconds - time) / release), 1);

/** The same hiss every time, so a drum always sounds the same. */
function hisser(seed) {
  let n = seed;
  return () => {
    n = (n * 1103515245 + 12345) & 0x7fffffff;
    return n / 0x3fffffff - 1;
  };
}
/** Keeps what's below a pitch. The high parts are what it takes away. */
function lowPass(pitch) {
  const share = 1 - Math.exp((-TURN * pitch) / RATE);
  let level = 0;
  return sample => (level += share * (sample - level));
}

const WAVE = Float32Array.from({ length: 4097 }, (_, i) => Math.sin((i / 4096) * TURN));
const BLOCK = 48; // how many samples go by between working out how loud each overtone is
/** Adds up overtones: `strength(n, time)` is how loud the nth is. `bend` moves the pitch, by a share of itself. */
function overtones(frequency, seconds, most, strength, bend = () => 0) {
  const count = Math.min(most, Math.floor((RATE * 0.46) / frequency));
  const samples = new Float32Array(Math.ceil(seconds * RATE));
  const loud = new Float64Array(count + 1);
  const change = new Float64Array(count + 1);
  for (let n = 1; n <= count; n++) loud[n] = strength(n, 0);
  let turn = 0;
  for (let start = 0; start < samples.length; start += BLOCK) {
    const end = Math.min(samples.length, start + BLOCK);
    const step = (frequency * (1 + bend(start / RATE))) / RATE;
    for (let n = 1; n <= count; n++) change[n] = (strength(n, (start + BLOCK) / RATE) - loud[n]) / BLOCK;
    for (let i = start; i < end; i++) {
      turn += step;
      let total = 0;
      for (let n = 1; n <= count; n++) {
        const place = turn * n;
        total += loud[n] * WAVE[((place - Math.floor(place)) * 4096) | 0];
        loud[n] += change[n];
      }
      samples[i] = total;
    }
  }
  return samples;
}
const vibrato = (speed, depth, after) => time =>
  Math.sin(time * TURN * speed) * depth * rise(Math.max(0, time - after), 0.25);

/** A string that's been plucked: a burst of hiss going round and round, getting duller each time. */
function string(frequency, seconds, { brightness, ring, body = 0 }) {
  const exact = RATE / frequency - 0.5; // the softening below adds half a step
  const length = Math.floor(exact - 0.1);
  const share = exact - length;
  const nudge = (1 - share) / (1 + share); // makes up the part of a step that's left, so it's in tune
  const loop = new Float32Array(length);
  const hiss = hisser(7);
  const soften = lowPass(brightness);
  for (let i = 0; i < length; i++) loop[i] = soften(hiss());
  const wood = lowPass(260);
  let place = 0;
  let before = 0;
  let softBefore = 0;
  let last = 0;
  return sound(seconds, () => {
    const now = loop[place];
    const soft = (now + before) * 0.5 * ring;
    before = now;
    last = nudge * soft + softBefore - nudge * last;
    softBefore = soft;
    loop[place] = last;
    place = (place + 1) % length;
    return now + wood(now) * body;
  });
}

/** Each takes a frequency and how many seconds to last. Ones that die away by themselves can ignore the length. */
const NOTES = {
  // ----- an old games machine: hard-edged waves with only a few steps -----
  chipLead: (f, s) =>
    overtones(f, Math.max(0.09, s), 28, n => Math.sin(n * Math.PI * 0.125) / n, vibrato(6, 0.006, 0.18)),
  chipArp: (f, s) =>
    overtones(f, Math.max(0.05, s), 24, (n, t) => (Math.sin(n * Math.PI * 0.25) / n) * Math.exp(-t * 9)),
  chipBass(f, s) {
    let phase = 0;
    return sound(Math.max(0.08, s), () => {
      phase = (phase + f / RATE) % 1;
      return Math.round((Math.abs(phase * 2 - 1) * 2 - 1) * 7.5) / 7.5;
    });
  },

  // ----- a guitar and a banjo in the desert, someone whistling, and a harmonica -----
  twang(f) {
    const plucked = string(f, 1.9, { brightness: 7600, ring: 0.9975 });
    return plucked.map((sample, i) => Math.tanh(sample * 2.6) * (0.72 + 0.28 * Math.sin((TURN * 6.5 * i) / RATE)));
  },
  whistle(f, s) {
    const seconds = Math.max(0.18, s);
    const hiss = hisser(21);
    const [low, high] = [lowPass(f * 0.9), lowPass(f * 1.5)];
    const bend = time => vibrato(5.6, 0.012, 0.16)(time) - 0.07 * Math.exp(-time * 26);
    const tone = overtones(f, seconds, 2, (n, t) => [0, 1, 0.05][n] * held(t, seconds, 0.05, 0.08), bend);
    return tone.map((sample, i) => {
      const breath = high(hiss());
      return sample + (breath - low(breath)) * 0.3 * held(i / RATE, seconds, 0.02, 0.08);
    });
  },
  banjo: f => string(f, 0.55, { brightness: 10500, ring: 0.982, body: -0.35 }),
  harmonica(f, s) {
    const seconds = Math.max(0.14, s);
    const wobble = time => 1 + 0.22 * Math.sin(TURN * 6 * time) * rise(time, 0.3);
    return overtones(
      f,
      seconds,
      20,
      (n, t) =>
        ((n % 2 ? 1 : 0.55) / n ** 0.75) *
        Math.exp(-(((n * f - 1500) / 1900) ** 2)) *
        held(t, seconds, 0.035, 0.07) *
        wobble(t),
      t => -0.025 * Math.exp(-t * 22),
    );
  },
  twoStep: f => string(f, 0.6, { brightness: 1500, ring: 0.985, body: 1.4 }),

  // ----- a fiddle, a lute, war horns, a choir, a church bell and low strings -----
  fiddle(f, s) {
    const seconds = Math.max(0.13, s);
    const wood = pitch =>
      0.35 +
      Math.exp(-(((pitch - 520) / 260) ** 2)) +
      0.9 * Math.exp(-(((pitch - 1250) / 420) ** 2)) +
      0.75 * Math.exp(-(((pitch - 2900) / 900) ** 2));
    const bow = hisser(23);
    const scrape = lowPass(4200);
    const tone = overtones(
      f,
      seconds,
      26,
      (n, t) => (wood(n * f) / n) * held(t, seconds, 0.04, 0.06),
      vibrato(5.8, 0.008, 0.14),
    );
    return tone.map((sample, i) => sample + scrape(bow()) * 0.16 * Math.exp((-i / RATE) * 18));
  },
  lute: f => string(f, 1.6, { brightness: 5200, ring: 0.9965, body: 0.9 }),
  warHorn(f, s) {
    const seconds = Math.max(0.2, s) + 0.06;
    const [a, b] = [1.004, 0.996].map(off =>
      overtones(
        f * off,
        seconds,
        22,
        (n, t) => Math.exp(-n * (0.75 - 0.52 * rise(t, 0.11))) * held(t, seconds, 0.035, 0.12),
        t => -0.03 * Math.exp(-t * 26),
      ),
    );
    return a.map((sample, i) => sample + b[i]);
  },
  choir(f, s) {
    const throat = pitch =>
      Math.exp(-(((pitch - 620) / 170) ** 2)) +
      0.65 * Math.exp(-(((pitch - 1080) / 190) ** 2)) +
      0.22 * Math.exp(-(((pitch - 2550) / 380) ** 2)) +
      0.05;
    const voices = [1.007, 0.994].map((off, i) =>
      overtones(
        f * off,
        s,
        18,
        (n, t) => throat(n * f) * held(t, s, Math.min(0.22, s / 3), Math.min(0.4, s / 3)),
        vibrato(4.6 + i, 0.007, 0.1),
      ),
    );
    return voices[0].map((sample, i) => sample + voices[1][i]);
  },
  churchBell: f =>
    sound(3.2, time => {
      const ring = (times, loud, fades) => loud * Math.sin(TURN * f * times * time) * Math.exp(-time * fades);
      return (
        (ring(0.5, 0.5, 0.9) +
          ring(1, 1, 1.4) +
          ring(1.19, 0.7, 1.9) +
          ring(1.5, 0.45, 2.4) +
          ring(2, 0.75, 2.6) +
          ring(2.74, 0.35, 4) +
          ring(3.76, 0.25, 6) +
          ring(5.4, 0.18, 10)) *
        rise(time, 0.002)
      );
    }),
  lowStrings(f, s) {
    const seconds = Math.max(0.12, s);
    const [a, b] = [1.005, 0.995].map(off =>
      overtones(
        f * off,
        seconds,
        30,
        (n, t) => (1 / n) * Math.exp(-n * 0.06) * (0.6 + 0.7 * Math.exp(-t * 22)) * held(t, seconds, 0.012, 0.05),
      ),
    );
    return a.map((sample, i) => sample + b[i]);
  },

  // ----- big electronic keyboards -----
  sawLead(f, s) {
    const seconds = Math.max(0.12, s) + 0.12;
    const [a, b] = [1.006, 0.994].map(off =>
      overtones(
        f * off,
        seconds,
        22,
        (n, t) => (1 / n) * Math.exp(-n * 0.05) * held(t, seconds, 0.012, 0.16),
        vibrato(5.5, 0.005, 0.3),
      ),
    );
    return a.map((sample, i) => sample + b[i]);
  },
  sawBass: (f, s) =>
    overtones(
      f,
      Math.max(0.1, s),
      34,
      (n, t) => (1 / n) * Math.exp(-n * (0.03 + t * 1.5)) * held(t, Math.max(0.1, s), 0.004, 0.03),
    ),
  sawPad(f, s) {
    const layers = [1.008, 1, 0.992].map(off =>
      overtones(f * off, s, 12, (n, t) => (1 / n) * Math.exp(-n * 0.28) * held(t, s, 0.35, 0.5)),
    );
    return layers[0].map((sample, i) => sample + layers[1][i] + layers[2][i]);
  },
  sawPluck: f => overtones(f, 0.4, 20, (n, t) => (1 / n) * Math.exp(-n * t * 2.4) * Math.exp(-t * 7)),

  // ----- a beach band -----
  steelDrum: f =>
    sound(1.1, time => {
      const ring = (times, loud, fades, wobble = 0) =>
        loud * Math.sin(TURN * f * times * time + wobble) * Math.exp(-time * fades);
      const shimmer = 0.5 * Math.sin(TURN * 7 * time);
      return (
        (ring(1, 1, 3.6) +
          ring(2, 0.85, 4.2, shimmer) +
          ring(3.01, 0.4, 7) +
          ring(4.16, 0.32, 9) +
          ring(5.4, 0.2, 15) +
          ring(8.2, 0.14, 30)) *
        rise(time, 0.002)
      );
    }),
  marimba: f =>
    sound(
      0.5,
      time =>
        (Math.sin(TURN * f * time) * Math.exp(-time * 9) +
          0.45 * Math.sin(TURN * f * 3.93 * time) * Math.exp(-time * 32) +
          0.14 * Math.sin(TURN * f * 9.2 * time) * Math.exp(-time * 70)) *
        rise(time, 0.001),
    ),
  chop: f => string(f, 0.17, { brightness: 7000, ring: 0.965 }),
  roundBass: (f, s) =>
    sound(
      Math.max(0.12, s),
      time =>
        (Math.sin(TURN * f * time) + 0.28 * Math.sin(TURN * f * 2 * time) * Math.exp(-time * 8)) *
        held(time, Math.max(0.12, s), 0.006, 0.05),
    ),
};

/** A drum whose pitch falls as it's hit. */
const thump = (seconds, from, to, falls, fades) => {
  let phase = 0;
  return sound(seconds, time => {
    phase += (TURN * (to + (from - to) * Math.exp(-time * falls))) / RATE;
    return Math.sin(phase) * Math.exp(-time * fades);
  });
};
/** Hiss between two pitches. */
const swish = (seconds, seed, above, below, loudness) => {
  const hiss = hisser(seed);
  const [low, high] = [lowPass(above), lowPass(below)];
  return sound(seconds, time => {
    const sample = high(hiss());
    return (sample - low(sample)) * loudness(time);
  });
};
const metal = (seconds, pitches, fades) =>
  sound(
    seconds,
    time =>
      pitches.reduce((total, pitch) => total + Math.sign(Math.sin(TURN * pitch * time)), 0) * Math.exp(-time * fades),
  );
const mix = (a, b, share) => a.map((sample, i) => sample + (b[i] || 0) * share);

const DRUMS = {
  chipKick() {
    let phase = 0;
    return sound(0.13, time => {
      phase += (45 + 190 * Math.exp(-time * 40)) / RATE;
      return (phase % 1 < 0.5 ? 1 : -1) * Math.exp(-time * 14);
    });
  },
  chipSnare() {
    const hiss = hisser(11);
    let level = 0;
    return sound(0.12, (time, i) => {
      if (i % 4 === 0) level = Math.sign(hiss());
      return level * Math.exp(-time * 28);
    });
  },
  chipHat() {
    const hiss = hisser(5);
    return sound(0.035, time => Math.sign(hiss()) * Math.exp(-time * 90));
  },
  hoof: () =>
    mix(
      thump(0.09, 720, 560, 40, 46),
      swish(0.09, 9, 900, 3600, time => Math.exp(-time * 120)),
      0.7,
    ),
  hoofLow: () =>
    mix(
      thump(0.1, 520, 400, 40, 42),
      swish(0.1, 10, 700, 3000, time => Math.exp(-time * 120)),
      0.7,
    ),
  trainBrush: () => swish(0.13, 4, 1800, 7600, time => rise(time, 0.012) * Math.exp(-time * 26)),
  spur: () => metal(0.24, [5230, 6890, 8110, 9470], 17),
  warDrum: () =>
    mix(
      mix(thump(0.9, 128, 46, 20, 4.6), thump(0.9, 210, 120, 40, 16), 0.5),
      swish(0.9, 8, 300, 2200, time => Math.exp(-time * 34)),
      1.2,
    ),
  fieldSnare: () =>
    mix(
      swish(0.17, 12, 1500, 8500, time => Math.exp(-time * 24)),
      thump(0.17, 300, 210, 30, 26),
      0.5,
    ),
  swords: () =>
    mix(
      metal(0.5, [2410, 3170, 4530, 5870, 7390], 8),
      swish(0.5, 2, 5200, 11000, time => Math.exp(-time * 40)),
      3,
    ),
  bigKick: () =>
    mix(
      thump(0.3, 210, 47, 38, 10),
      swish(0.3, 13, 2000, 8000, time => Math.exp(-time * 260)),
      0.5,
    ),
  /** Rings, then is cut off dead: the sound of the eighties. */
  bigSnare: () =>
    mix(
      swish(0.24, 14, 700, 8000, time => (time < 0.19 ? 0.75 + 0.6 * Math.exp(-time * 40) : 0)),
      thump(0.24, 260, 180, 30, 18),
      0.35,
    ),
  clearHat: () => swish(0.05, 15, 6500, 11500, time => Math.exp(-time * 75)),
  shaker: () => swish(0.09, 16, 4200, 10500, time => rise(time, 0.025) * Math.exp(-time * 38)),
  congaLow: () =>
    mix(
      thump(0.3, 235, 185, 45, 13),
      swish(0.3, 17, 700, 3500, time => Math.exp(-time * 130)),
      0.8,
    ),
  congaHigh: () =>
    mix(
      thump(0.18, 400, 330, 45, 22),
      swish(0.18, 18, 1200, 5000, time => Math.exp(-time * 120)),
      0.9,
    ),
};

/** The sound of one note. Drums have no `key`. @param {number} [key] piano key  @param {number} [seconds] */
export const makeNote = (instrument, key, seconds) =>
  finish(key ? NOTES[instrument](440 * 2 ** ((key - 69) / 12), seconds) : DRUMS[instrument]());
