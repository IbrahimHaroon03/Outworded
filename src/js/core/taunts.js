// The emojis and lines players can send each other. Phones send a taunt as its ID, so nothing else can ever be shown.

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

/** What a taunt's ID stands for: { emoji } or { line }, or null if there's no such taunt. */
export function readTaunt(id) {
  if (Object.keys(EMOJIS).includes(id)) return { emoji: EMOJIS[id][0] };
  return Object.keys(ALL_LINES).includes(id) ? { line: ALL_LINES[id] } : null;
}
