// Making a grid of letters and finding words on it.
// A grid is a list of letters, row by row. 'q' stands for the Qu tile.
import { dictionary, letterBits } from './dictionary.js';

const touching = {};
/** For each square of a grid `size` wide, the squares next to it (up to eight). */
export function neighbours(size) {
  return (touching[size] ||= Array.from({ length: size * size }, (_, square) => {
    const list = [], x = square % size, y = Math.trunc(square / size);
    for (let dx = -1; dx < 2; dx++) {
      for (let dy = -1; dy < 2; dy++) {
        const inside = x + dx >= 0 && x + dx < size && y + dy >= 0 && y + dy < size;
        if ((dx || dy) && inside) list.push((y + dy) * size + x + dx);
      }
    }
    return list;
  }));
}

/** The squares that spell `word`, in order, using each square once. Null if it isn't there. */
export function findPath(letters, size, word) {
  const next = neighbours(size), used = [];
  const tryFrom = (square, at) => {
    if (letters[square] !== word[at] || used.includes(square)) return false;
    let after = at + 1;
    if (word[at] === 'q') {                                              // the Qu tile is two letters of the word
      if (word[after] !== 'u') return false;
      after++;
    }
    used.push(square);
    if (after === word.length) return true;
    for (const other of next[square]) if (tryFrom(other, after)) return true;
    used.pop();
    return false;
  };
  for (let square = 0; square < letters.length; square++) if (tryFrom(square, 0)) return used;
  return null;
}

/** Every word on a grid, with how many are everyday words and how many of those are 6 letters or longer. */
function solve(letters, size) {
  let onGrid = letterBits(letters.join(''));
  if (letters.includes('q')) onGrid |= letterBits('u');
  const words = [];
  let everyday = 0, longEveryday = 0;
  for (let i = 0; i < dictionary.words.length; i++) {
    const word = dictionary.words[i];
    if (dictionary.letters[i] & ~onGrid || !findPath(letters, size, word)) continue;
    words.push(word);
    if (dictionary.everyday[i]) { everyday++; if (word.length > 5) longEveryday++; }
  }
  return { words, everyday, longEveryday };
}

/** Numbers that look random but always come out the same for the same text, on every phone. */
function repeatableRandom(text) {
  let hash = 2166136261;
  for (const letter of text) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
  return below => {
    hash = (hash + 0x6D2B79F5) | 0;
    let t = Math.imul(hash ^ (hash >>> 15), 1 | hash);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % below;
  };
}

const VOWELS = 'eeeeeeeaaaaaiiiiioooouu', CONSONANTS = 'tttttnnnnnssssrrrrrllllddddccchhhmmppggbbffwwyyvkkjxqz';
const ENOUGH_WORDS = { 4: 45, 5: 90, 6: 150 };                           // everyday words that make a good board
const MOST_TRIES = 30;

/**
 * Makes the board for a round. The same key gives the same letters everywhere, so the letters never need sending.
 * It keeps trying until there are plenty of everyday words, at least one of them long, or uses the best of 30.
 * Changing anything here changes every board, including today's daily.
 */
export function makeBoard(key, size, minLetters) {
  const random = repeatableRandom(`${key}#`);
  let best = null;
  for (let attempt = 0; attempt < MOST_TRIES; attempt++) {
    const letters = pickLetters(size, random);
    const found = solve(letters, size);
    if (!best || found.everyday > best.everyday) best = { letters, size, words: found.words, everyday: found.everyday };
    if (found.everyday >= ENOUGH_WORDS[size] && found.longEveryday) break;
  }
  if (minLetters > 3) best.words = best.words.filter(word => word.length >= minLetters);
  best.wordSet = new Set(best.words);
  return best;
}

function pickLetters(size, random) {
  const squares = size * size, letters = [], vowels = Math.round(squares * 0.36) + random(2);
  while (letters.length < squares) {
    const bag = letters.length < vowels ? VOWELS : CONSONANTS, letter = bag[random(bag.length)];
    if (letters.filter(x => x === letter).length < size - 1) letters.push(letter);          // not too many the same
  }
  for (let i = letters.length - 1; i > 0; i--) {                         // shuffle
    const j = random(i + 1);
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  return letters;
}

export const tileText = letter => (letter === 'q' ? 'Qu' : letter.toUpperCase());
