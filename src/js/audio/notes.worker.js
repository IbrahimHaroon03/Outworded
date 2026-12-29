// Works out notes in the background, so the game never waits for them. build.mjs turns this and instruments.js into a piece of
// text, which is how it comes when another file imports it.
import { makeNote } from './instruments.js';

self.onmessage = ({ data: [name, ...note] }) => {
  const samples = makeNote(...note);
  self.postMessage([name, samples], [samples.buffer]);
};
