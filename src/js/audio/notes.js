// Gets the notes of a music pack ready before they're needed, and plays them.
import { makeNote, RATE } from './instruments.js';
import workerCode from './notes.worker.js';
import { audio, musicVolume } from './player.js';

const kept = new Map(); // by name: a note that's ready, or null while it's being worked out
let keptFor = null; // the pack
const nameOf = ([instrument, key, seconds]) => `${instrument} ${key} ${seconds.toFixed(2)}`;

function keep(name, samples) {
  if (!kept.has(name)) return; // the pack has changed since
  const buffer = audio.createBuffer(1, samples.length, RATE);
  buffer.getChannelData(0).set(samples);
  kept.set(name, buffer);
}

const GAP = 30; // milliseconds between notes, where they can't be done in the background
const waiting = [];
function makeNext() {
  const [name, note] = waiting.shift();
  if (kept.has(name)) keep(name, makeNote(...note));
  if (waiting.length) setTimeout(makeNext, GAP);
}
const oneAtATime = {
  postMessage([name, ...note]) {
    if (waiting.push([name, note]) === 1) setTimeout(makeNext, 0);
  },
};

let maker = null;
function startMaker() {
  try {
    const worker = new Worker(URL.createObjectURL(new Blob([workerCode], { type: 'text/javascript' })));
    worker.onmessage = ({ data: [name, samples] }) => keep(name, samples);
    worker.onerror = () => {
      maker = oneAtATime;
      for (const [name, note] of kept) if (!note) kept.delete(name); // they'll be asked for again
    };
    return worker;
  } catch {
    return oneAtATime;
  }
}

/** Asks for any of these notes that aren't ready, and says whether they all are.
 * @param {string} pack  notes are kept until it's a different one  @param {any[][]} notes  [instrument, key, seconds] */
export function getNotesReady(pack, notes) {
  if (pack !== keptFor) kept.clear();
  keptFor = pack;
  maker ||= startMaker();
  let areReady = true;
  for (const note of notes) {
    const name = nameOf(note);
    if (!kept.has(name)) {
      kept.set(name, null);
      maker.postMessage([name, ...note]);
    }
    areReady &&= !!kept.get(name);
  }
  return areReady;
}

/** Plays a note, unless it isn't ready. @param {any[]} note */
export function playNote(note, at, volume) {
  const buffer = kept.get(nameOf(note));
  if (!buffer) return;
  const source = audio.createBufferSource();
  const loudness = audio.createGain();
  source.buffer = buffer;
  loudness.gain.value = volume;
  source.connect(loudness).connect(musicVolume);
  source.start(at);
}
