// Squashes a list of found words into a short text. Every phone knows every word on the board, so only a yes or no is needed for
// each one: one bit per word, written out in base 32.
import { ID_LETTERS } from './random.js';

function toBase32(bytes) {
  let text = '';
  let bits = 0;
  let count = 0;
  for (const byte of bytes) {
    bits = (bits << 8) | byte;
    count += 8;
    while (count >= 5) {
      count -= 5;
      text += ID_LETTERS[(bits >> count) & 31];
    }
    bits &= 255;
  }
  if (count) text += ID_LETTERS[(bits << (5 - count)) & 31];
  return text || 'a';
}

function fromBase32(text) {
  const bytes = [];
  let bits = 0;
  let count = 0;
  for (const letter of text) {
    bits = (bits << 5) | ID_LETTERS.indexOf(letter);
    count += 5;
    if (count >= 8) {
      count -= 8;
      bytes.push((bits >> count) & 255);
    }
    bits &= 255;
  }
  return Uint8Array.from(bytes);
}

export function packWords(board, found) {
  const bytes = new Uint8Array(Math.ceil(board.words.length / 8));
  const wanted = new Set(found);
  board.words.forEach((word, i) => {
    if (wanted.has(word)) bytes[i >> 3] |= 1 << (i & 7);
  });
  return toBase32(bytes);
}

export function unpackWords(board, packed) {
  const bytes = fromBase32(packed);
  return board.words.filter((_, i) => (bytes[i >> 3] >> (i & 7)) & 1);
}
