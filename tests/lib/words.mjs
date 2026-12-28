// Reads the word list out of a built index.html. Each word is stored as "how many letters it shares with the one before" plus the rest.
import fs from 'node:fs';
export function readWords(file) {
  const text = fs.readFileSync(file, 'utf8').match(/<script type="text\/plain" id="words">([^<]*)/)[1],
    out = [];
  let last = '';
  for (const [, shared, rest] of text.matchAll(/([0-9A-F])([a-z]*)(\.?)/g))
    out.push((last = last.slice(0, parseInt(shared, 16)) + rest));
  return out;
}
