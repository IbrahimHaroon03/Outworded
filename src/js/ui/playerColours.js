// Each player's colour and round badge. Worked out the same way on every phone, so nobody has to be told.
import { TEAM_COLOURS } from '../config.js';
import { friendsHere } from '../net/room.js';
import { state } from '../state/store.js';
import { make } from './dom.js';

const COLOURS = [
  '#c08cff',
  '#4be3a4',
  '#ff9d42',
  '#ff6f91',
  '#ffd84a',
  '#5cc8ff',
  '#f58cf0',
  '#a8e05f',
  '#ff8a70',
  '#93a9ff',
];
const UNKNOWN = '#7f93b8';

/** A number from an ID, always the same for the same ID. */
function numberFrom(id) {
  let n = 0;
  for (const letter of id) n = (n * 31 + letter.charCodeAt(0)) % 997;
  return n;
}

/** A player's or team's colour in this game. No two players share one until all ten are used. */
export function colourOf(id) {
  if (/^team\d$/.test(id)) return TEAM_COLOURS[+id[4]];
  const everyone = new Set([state.playerId, ...friendsHere().map(friend => friend.id)]);
  const results = state.results[state.code] || {};
  for (const round in results) for (const player in results[round]) everyone.add(player);
  const used = new Set();
  for (const player of [...everyone].sort()) {
    let choice = numberFrom(player) % COLOURS.length;
    for (let i = 0; used.has(choice) && i < COLOURS.length; i++) choice = (choice + 1) % COLOURS.length;
    used.add(choice);
    if (player === id) return COLOURS[choice];
  }
  return UNKNOWN;
}

const initial = name => ([...name][0] || '?').toUpperCase();
function badge(name, colour) {
  const element = make('span', 'av', initial(name));
  element.style.setProperty('--c', colour);
  return element;
}
/** The circle with a player's first letter, or the emoji they've just sent. */
export function playerBadge(id, name) {
  const element = badge(name, colourOf(id));
  element.dataset.p = id; // so taunts can find it
  element.dataset.l = initial(name);
  showEmojiOn(element);
  return element;
}
const emojis = {}; // the emoji each player's circle is showing, by player
function showEmojiOn(element) {
  const emoji = emojis[element.dataset.p];
  element.textContent = emoji || element.dataset.l;
  element.classList.toggle('emo', !!emoji);
}
/** Turns a player's circles into an emoji, or back into their letter if it's ''. */
export function setBadgeEmoji(id, emoji) {
  emojis[id] = emoji;
  document.querySelectorAll(`[data-p="${id}"]`).forEach(showEmojiOn);
}
/** A player's circle for somewhere that isn't their place on the page. */
export const spareBadge = (id, name) => badge(name, colourOf(id));
/** The same for an account, outside any game. */
export const accountBadge = (id, name) => badge(name, COLOURS[numberFrom(id) % COLOURS.length]);

/** Shows a name in red, for someone knocked out. It's still read aloud as out. */
export function markOut(element, name) {
  element.classList.add('outn');
  element.setAttribute('aria-label', `${name}, out`);
}
