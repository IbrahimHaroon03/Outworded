// Coins and what's been bought. The real amounts are kept on Cloudflare, so they can't be changed from a phone. This phone notes
// what earned some, and passes it on when it can: an event stays in the list until Cloudflare has it.
import { ACHIEVEMENTS } from '../core/achievements.js';
import { coinsForWords, EARN, priceOf } from '../core/shopItems.js';
import { levelFor } from '../core/looks.js';
import { myXp } from '../state/levels.js';
import { hasClaimed, startSeeing } from '../state/owned.js';
import { save, state } from '../state/store.js';
import { askCloud } from './cloud.js';

const SOON = 1200;
const MOST_WAITING = 60;
const NOTES_KEPT = 60;

let timer = 0;
let running = null;
let whenChanged = () => {};
/** @param {(hasChanged: boolean) => void} then  each time they're heard from Cloudflare */
export const onCoinsHeard = then => {
  whenChanged = then;
};

/** @param {number} [words]  how many were found, which is passed on with it */
function note(event, words) {
  if (state.coinNotes.includes(event)) return;
  state.coinNotes = [...state.coinNotes, event].slice(-NOTES_KEPT);
  state.waitingCoins = [...state.waitingCoins, words === undefined ? event : `${event}:${words}`].slice(-MOST_WAITING);
  settleSoon();
}

/** This phone has finished a round. @param {string} key  'CODE-round' */
export function noteRound(key) {
  const record = state.history[key];
  if (!state.accountId || !record) return;
  if (record.dy) note(`daily:${state.dailyDate}`, record.n);
  else if (record.n) note(`round:${key}`, record.n);
}
/** The round's scores are in. */
export function noteWin(key) {
  if (state.history[key]?.won && state.coinNotes.includes(`round:${key}`)) note(`win:${key}`);
}

/** What a round earned, to show after it. @param {number} levels  how many it took them up */
export function coinsFrom(key, levels) {
  const event = state.history[key]?.dy ? `daily:${state.dailyDate}` : `round:${key}`;
  if (!state.coinNotes.includes(event)) return 0;
  const isWin = state.coinNotes.includes(`win:${key}`);
  const forRound = coinsForWords(state.history[key].n) + (event[0] === 'd' ? EARN.daily : 0);
  return forRound + (isWin ? EARN.win : 0) + levels * EARN.level;
}

/** Achievements they've claimed coins for that Cloudflare hasn't given yet. */
const unpaidAchievements = () =>
  ACHIEVEMENTS.filter(other => other.coins && hasClaimed(other) && !state.paidAchievements.includes(other.id)).map(
    ({ id }) => `achievement:${id}`,
  );

export function settleSoon() {
  clearTimeout(timer);
  timer = setTimeout(settleCoins, SOON);
}
/** Passes on anything waiting, and hears the real amounts. Gives false if Cloudflare couldn't be reached. */
export function settleCoins() {
  clearTimeout(timer);
  running ||= settle().finally(() => {
    running = null;
  });
  return running;
}
async function settle() {
  const { accountId } = state;
  const events = [...state.waitingCoins, ...unpaidAchievements()];
  // Before the first sync this phone may not have all of someone's stats, so it doesn't know their level
  const level = state.syncedAt ? levelFor(myXp()).level : undefined;
  const reply = await askCloud('coins', { events, level });
  if (!reply || state.accountId !== accountId) return false;
  state.waitingCoins = state.waitingCoins.filter(event => !events.includes(event));
  hear(reply);
  if ([...state.waitingCoins, ...unpaidAchievements()].some(event => !events.includes(event))) settleSoon();
  return true;
}
function hear({ coins, owned, achievements }) {
  if (!Number.isInteger(coins) || !Array.isArray(owned)) return;
  const next = owned.filter(id => priceOf(id) !== null);
  const hasChanged = state.coins !== coins || state.ownedItems.join() !== next.join();
  Object.assign(state, { coins, ownedItems: next });
  startSeeing();
  if (Array.isArray(achievements)) state.paidAchievements = achievements;
  save();
  whenChanged(hasChanged);
}

/** Gives '' once it's theirs, or what went wrong. */
export async function buyItem(id) {
  await settleCoins();
  const reply = await askCloud('buy', { item: id });
  if (!reply) return 'Couldn’t connect. Check your internet and try again.';
  hear(reply);
  return reply.bought ? '' : 'You don’t have enough coins for this yet.';
}
