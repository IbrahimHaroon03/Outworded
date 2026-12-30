// Words that came from someone's phone, with hidden characters taken out and kept short.
import { hasBadName } from '../src/js/core/badWords.js';

export const clean = (text, longest) =>
  String(text || '')
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, '')
    .trim()
    .slice(0, longest);
/** A rude one is just "Someone". */
export const cleanName = name => {
  const short = clean(name, 16);
  return !short || hasBadName(short) ? 'Someone' : short;
};
