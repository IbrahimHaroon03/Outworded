// Small helpers for putting words and numbers into sentences.
import { hasBadName } from './badWords.js';

export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const wordsAndPoints = best => `${plural(best.n, 'word')}, ${plural(best.s, 'point')}`;
export const withCommas = n => n.toLocaleString('en-GB');
export const oneDecimal = n => Math.round(n * 10) / 10;
export const twoDigits = n => String(n).padStart(2, '0');

/** How long ago a time was: "just now", "5 mins ago", "2 days ago". */
export function timeAgo(time) {
  const minutes = Math.floor((Date.now() - time) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${plural(minutes, 'min')} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${plural(hours, 'hour')} ago`;
  const days = Math.floor(hours / 24);
  return days < 14 ? `${plural(days, 'day')} ago` : `${plural(Math.floor(days / 7), 'week')} ago`;
}

// 1st, 2nd, 3rd, 4th, 11th, 21st…
export const ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

// "Sam", "Sam and Zoe", "Sam, Zoe and Olly"
export const joinNames = names =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

const allowed = new Map(); // names already checked
function isRude(name) {
  if (!allowed.has(name)) allowed.set(name, hasBadName(name));
  return allowed.get(name);
}
/** Names come from other phones, so hidden characters go, they're kept short, and a rude one is just "Player". */
export const cleanName = name => {
  const short = shortName(name);
  return !short || isRude(short) ? 'Player' : short;
};
const shortName = name =>
  String(name || '')
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, '')
    .trim()
    .slice(0, 16);

// Longest first, then A to Z.
export const byLength = (a, b) => b.length - a.length || (a < b ? -1 : 1);

/** With lots of names it's just how many. */
export const waitingFor = names => `Waiting for ${names.length > 3 ? `${names.length} players` : joinNames(names)}…`;
