// Each player's colour and round badge. Colours are worked out the same way on every phone, so nobody has to be told.
import { TEAM_COLOURS } from '../config.js';
import { readLook } from '../core/looks.js';
import { TITLES } from '../core/shopItems.js';
import { IS_TV } from '../device.js';
import { myLook } from '../state/levels.js';
import { friendsHere } from '../net/room.js';
import { state } from '../state/store.js';
import { make } from './dom.js';
import { dressUp, reachOf } from './pictures.js';
import { titleBolts, titleSparks } from './shopArt.js';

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

const looks = {}; // everyone's from this game, so they stay on the podium after someone leaves
/** A player's look (see state/levels.js), or null if they have no account. */
export function lookOf(id) {
  if (id === state.playerId) return IS_TV ? null : myLook();
  const friend = friendsHere().find(peer => peer.id === id);
  if (friend) looks[id] = friend.look;
  return looks[id] || null;
}
/** The same for an account, outside any game. */
export const accountLook = id => (id === state.accountId ? myLook() : readLook(state.friendLooks[id]));

/** The win effect of whoever came first, or of the first in their team who has one. @param {{ id, members }} side */
export const effectOf = side => (side.members || [side]).map(({ id }) => lookOf(id)?.effect).find(Boolean) || '';

function badge(name, colour, look) {
  const element = make('span', 'av', ([...name][0] || '?').toUpperCase());
  element.style.setProperty('--c', colour);
  if (look) dressUp(element, look, IS_TV || !!state.settings.borders);
  return element;
}
/** A player's avatar and border, or a circle with their first letter. */
export function playerBadge(id, name) {
  const element = badge(name, colourOf(id), lookOf(id));
  element.dataset.who = id;
  return element;
}
/** For the top of a bar: the bar has a gap around the badge, as wide as its border, with the page showing through.
 * @param {HTMLElement} badge  @param {HTMLElement} column  what holds the badge and the bar */
export function onBar(badge, column) {
  badge.classList.add('on-bar');
  column.style.setProperty('--gap', badge.classList.contains('rg') ? reachOf(badge) : 1);
  return badge;
}
/** The same for an account, outside any game. */
export const accountBadge = (id, name) => badge(name, accountColour(id), accountLook(id));
const accountColour = id => COLOURS[numberFrom(id) % COLOURS.length];
/** Your own, with something you may not be wearing. @param {{ border?: number, moving?: boolean, avatar?: string }} look */
export function tryOn(look) {
  const element = badge(state.name, accountColour(state.accountId));
  dressUp(element, { ...myLook(), ...look }, true);
  return element;
}
/** Draws your badges on this page again, after a change. */
export function redrawMyBadges() {
  for (const old of document.querySelectorAll(`.av[data-who="${state.playerId}"]`)) {
    old.replaceWith(playerBadge(state.playerId, state.name));
  }
}

/** A title, as a coloured tag. */
export function titleTag(id) {
  const [name, look] = TITLES[id];
  const isPlain = look[0] === '#';
  const tag = make('span', isPlain ? 'ttag' : `ttag ${look.startsWith('still-') ? '' : 'moves-'}${look}`, name);
  tag.dataset.title = id;
  if (isPlain) tag.style.background = look;
  if (look === 'grand' || look === 'nova') tag.append(...titleSparks());
  if (look === 'thunder') tag.append(...titleBolts());
  return tag;
}
/** A name with the player's level, if they have one. With a title that goes underneath, and the level beside the name. */
export function nameAndLevel(name, look) {
  if (!look) return name;
  const level = make('small', 'lvl', `Lvl ${look.level}`);
  if (!look.title) return make('div', 'nlv', name, level);
  return make('div', 'nlv', make('div', 'nl', name, level), titleTag(look.title));
}
/** Shows a name in red, for someone knocked out. It's still read aloud as out. */
export function markOut(element, name) {
  element.classList.add('outn');
  element.setAttribute('aria-label', `${name}, out`);
}
