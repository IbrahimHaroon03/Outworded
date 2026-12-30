// The emojis and lines players can send each other. Ready-made ones are sent as an ID. Ones people type or pick themselves are sent
// as they are, so every phone and TV checks them again before showing them.
import { hasBadWord } from './badWords.js';

/** On the bar. Each has a name to be read aloud. */
export const EMOJIS = {
  laugh: ['😂', 'Laughing'],
  brain: ['🧠', 'Big brain'],
  crown: ['👑', 'Crown'],
  book: ['📖', 'Read a dictionary'],
  snail: ['🐌', 'Too slow'],
};

export const LOBBY_LINES = {
  prepare: 'Prepare to be outworded.',
  tea: 'Loser makes the tea.',
  dictionary: 'Bring a dictionary. You’ll need it.',
  practising: 'I’ve been practising. Be afraid.',
};
export const GUEST_LINES = { hurry: 'Hurry up, host!' };
export const HOST_LINES = { ready: 'Ready to lose?' };
export const WINNER_LINES = {
  hail: 'All hail the word king!',
  easy: 'Too easy.',
  shoe: 'Was that your score or your shoe size?',
  close: 'You nearly had me. Nearly.',
  again: 'Who’s next?',
};
export const LOSER_LINES = {
  let: 'I let you win.',
  slipped: 'My finger slipped.',
  word: 'That wasn’t even a word!',
  warmup: 'That was just a warm-up.',
  rematch: 'Rematch. Now.',
};
const ALL_LINES = { ...LOBBY_LINES, ...GUEST_LINES, ...HOST_LINES, ...WINNER_LINES, ...LOSER_LINES };

/** Someone's own line, and someone's own emoji. The words go beside the ID. */
const OWN_LINE = 'say';
const OWN_EMOJI = 'emo';
export const LONGEST_LINE = 40;

const PICTURE =
  '[\\u00a9\\u00ae\\u203c\\u2049\\u2122\\u2139\\u2190-\\u21ff\\u2300-\\u23ff\\u24c2\\u25a0-\\u27bf\\u2934\\u2935\\u2b00-\\u2bff\\u3030\\u303d\\u3297\\u3299\\u{1f000}-\\u{1f1e5}\\u{1f200}-\\u{1f3fa}\\u{1f400}-\\u{1faff}]';
const EXTRAS = '\\ufe0f?[\\u{1f3fb}-\\u{1f3ff}]?[\\u{e0020}-\\u{e007f}]*';
/** One emoji, however many parts it's made of: a flag, a number in a box, or pictures joined together. */
const EMOJI = `(?:[\\u{1f1e6}-\\u{1f1ff}]{2}|[0-9#*]\\ufe0f?\\u20e3|${PICTURE}${EXTRAS}(?:\\u200d${PICTURE}${EXTRAS})*)`;
const ONE_EMOJI = new RegExp(`^${EMOJI}$`, 'u');
const ANY_EMOJI = new RegExp(EMOJI, 'gu');

const isEmoji = text => text.length < 40 && ONE_EMOJI.test(text);
/** The last emoji in what was typed, or undefined. */
export const lastEmoji = text => (text.match(ANY_EMOJI) || []).at(-1);

/** Takes out hidden characters, piled-up accents and extra spaces. */
export const cleanLine = text =>
  text
    .replace(/[\u00ad\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '')
    .replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ')
    .replace(/([\u0300-\u036f]{2})[\u0300-\u036f]+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
/** Counts an emoji as one or two, not the many parts it can be made of. */
export const lineLength = text => [...text.replace(/[\ufe0f\u200d]/g, '')].length;
export const isLineAllowed = text => lineLength(text) <= LONGEST_LINE && !hasBadWord(text);

const idOf = (taunts, text) => Object.keys(taunts).find(id => [].concat(taunts[id])[0] === text);
/** How to send a line or emoji: [ID] if it's ready-made, or [ID, text] if it's their own. */
export function writeLine(text) {
  const id = idOf(ALL_LINES, text);
  return id ? [id] : [OWN_LINE, text];
}
export function writeEmoji(emoji) {
  const id = idOf(EMOJIS, emoji);
  return id ? [id] : [OWN_EMOJI, emoji];
}
export const emojiName = emoji => EMOJIS[idOf(EMOJIS, emoji)]?.[1] || emoji;

/** What a taunt says: { emoji } or { line }, or null if it isn't a real one or isn't allowed. */
export function readTaunt(id, text) {
  if (Object.keys(EMOJIS).includes(id)) return { emoji: EMOJIS[id][0] };
  if (Object.keys(ALL_LINES).includes(id)) return { line: ALL_LINES[id] };
  if (typeof text !== 'string' || text.length > 200) return null;
  if (id === OWN_EMOJI) return isEmoji(text) && !hasBadWord(text) ? { emoji: text } : null;
  const line = cleanLine(text);
  return id === OWN_LINE && line && isLineAllowed(line) ? { line } : null;
}
