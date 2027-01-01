// The rules for coins. A wallet is a plain object, kept in Cloudflare's storage by wallet.js and in memory by the app's tests.
// Phones say what happened, and this decides what it's worth: each thing counts once, and there's a limit to a day's rounds.
import { ACHIEVEMENTS } from '../src/js/core/achievements.js';
import {
  ANIMATED,
  coinsForWords,
  EARN,
  levelNeeded,
  packPrice,
  PACKS,
  priceOf,
  STREAK_DAYS,
} from '../src/js/core/shopItems.js';

const ROUNDS_A_DAY = 60;
const MOST_LEVELS_AT_ONCE = 3;
const DAYS_REMEMBERED = 14;
const DAY = 864e5;
const MOST_WORDS = 200;
// Rounds and dailies end with how many words were found
const ROUND = /^(round|win):([A-Z]{5}-\d{1,3})(?::(\d{1,4}))?$/;
const DAILY = /^daily:(\d{4}-\d{2}-\d{2})(?::(\d{1,4}))?$/;
const ACHIEVEMENT = /^achievement:([a-z-]+)$/;
const WORDS_BEFORE = 10; // for rounds a phone noted before version 98, which came to the 5 coins it said then

export const newWallet = () => ({
  coins: 0,
  owned: [],
  level: 0,
  claimed: {},
  days: [],
  streakAt: '',
  rounds: ['', 0],
  achievements: [],
  keptBothWays: true,
  paidBack: true,
});

const number = day => Math.round(Date.parse(`${day}T00:00:00Z`) / DAY);

/** Adds whatever these are worth. @param {string[]} events  @param {number} [level]  @param {string} today  '2026-12-29' in UTC */
export function earn(wallet, events, level, today) {
  for (const key in wallet.claimed)
    if (number(today) - number(wallet.claimed[key]) > DAYS_REMEMBERED) delete wallet.claimed[key];
  if (wallet.rounds[0] !== today) wallet.rounds = [today, 0];
  for (const event of events) {
    const isRound = ROUND.exec(event);
    const isDaily = DAILY.exec(event);
    if (isRound) claimRound(wallet, isRound, today);
    else if (isDaily) claimDaily(wallet, isDaily, today);
    else claimAchievement(wallet, ACHIEVEMENT.exec(event)?.[1]);
  }
  if (!Number.isInteger(level) || level < 1 || level > 100) return;
  // The first time only notes the level, so nobody is paid for ones they already had
  if (wallet.level && level > wallet.level)
    wallet.coins += EARN.level * Math.min(MOST_LEVELS_AT_ONCE, level - wallet.level);
  wallet.level = Math.max(wallet.level, level);
}

const forWords = words => coinsForWords(Math.min(MOST_WORDS, words));

function claimRound(wallet, [, what, key, words = WORDS_BEFORE], today) {
  const event = `${what}:${key}`;
  if (wallet.claimed[event]) return;
  if (what === 'win' && !wallet.claimed[`round:${key}`]) return;
  if (what === 'round' && ++wallet.rounds[1] > ROUNDS_A_DAY) return;
  wallet.claimed[event] = today;
  wallet.coins += what === 'win' ? EARN.win : forWords(words);
}

function claimDaily(wallet, [, day, words = 0], today) {
  if (wallet.days.includes(day) || !(Math.abs(number(day) - number(today)) <= 2)) return;
  wallet.days = [...wallet.days, day].sort().slice(-DAYS_REMEMBERED);
  wallet.coins += EARN.daily + forWords(words);
  const played = new Set(wallet.days.map(number));
  let run = 0;
  while (played.has(number(day) - run)) run++;
  const isDue = !wallet.streakAt || number(day) - number(wallet.streakAt) >= STREAK_DAYS;
  if (run < STREAK_DAYS || !isDue) return;
  wallet.streakAt = day;
  wallet.coins += EARN.streak;
}

/** Each one gives its coins once, ever. */
function claimAchievement(wallet, id) {
  const coins = ACHIEVEMENTS.find(achievement => achievement.id === id)?.coins;
  if (!coins || wallet.achievements.includes(id)) return;
  wallet.achievements = [...wallet.achievements, id];
  wallet.coins += coins;
}

/** Gives true if they now own it. */
export function buy(wallet, id) {
  const pack = PACKS.find(other => other.id === id);
  if (pack) return buyPack(wallet, pack);
  const price = priceOf(id, wallet.owned);
  if (price === null) return false;
  if (wallet.owned.includes(id)) return true;
  if (wallet.level < levelNeeded(id) || wallet.coins < price) return false;
  wallet.coins -= price;
  const still = id.replace(ANIMATED, '');
  wallet.owned = [...new Set([...wallet.owned, still, id])];
  return true;
}

function buyPack(wallet, pack) {
  const { missing, price } = packPrice(pack, wallet.owned);
  if (wallet.coins < price) return false;
  wallet.coins -= price;
  wallet.owned = [...wallet.owned, ...missing];
  return true;
}

/** For a day, lines came both ways for one price. Anyone who bought one then keeps both. */
export function keepBothWays(wallet) {
  if (wallet.keptBothWays) return;
  wallet.keptBothWays = true;
  const lines = wallet.owned.filter(id => priceOf(id + ANIMATED) !== null).map(id => id + ANIMATED);
  wallet.owned = [...new Set([...wallet.owned, ...lines])];
}

/** Things that aren't in the shop any more, and what they cost. */
const GONE = {
  jazz: 800,
  grandmaster: 800,
  // Music stopped being something to buy in version 127
  ...Object.fromEntries('fiddle whistle'.split(' ').map(id => [id, 200])),
  ...Object.fromEntries('steelduo synthduo'.split(' ').map(id => [id, 400])),
  ...Object.fromEntries('arcade medieval island west synth'.split(' ').map(id => [id, 800])),
  ...Object.fromEntries('medievalrising islandrising'.split(' ').map(id => [id, 1500])),
};
/** Gives the coins back for anything that's gone. */
export function refundGone(wallet) {
  // whoever hasn't had the difference back yet (see payBack) gets the whole of an older price
  const wasPaid = id => (!wallet.paidBack && USED_TO_COST[id]) || GONE[id];
  for (const id of wallet.owned) if (GONE[id]) wallet.coins += wasPaid(id);
  wallet.owned = wallet.owned.filter(id => !GONE[id]);
}

/** What things cost before version 97, when each tier got one price, for those that are cheaper now. */
const USED_TO_COST = {
  ...Object.fromEntries('wood stone news brick'.split(' ').map(id => [id, 300])),
  ...Object.fromEntries('chalk denim grass honey night blossom city'.split(' ').map(id => [id, 350])),
  ...Object.fromEntries('candy ice marble laser'.split(' ').map(id => [id, 450])),
  ...Object.fromEntries(
    'sunset waves forest beach peaks rope speed-swiper couch-champion'.split(' ').map(id => [id, 250]),
  ),
  ...Object.fromEntries('road ripple race quiet-genius wordsmith'.split(' ').map(id => [id, 300])),
  ...Object.fromEntries('a2 a7 a9 a10 r2 r3 r5 r7 r9 r10 m5 m9 m10'.split(' ').map(id => [id, 250])),
  ...Object.fromEntries('flame zigzag snow leaves petals bubbles human-dictionary'.split(' ').map(id => [id, 500])),
  ...Object.fromEntries('royal galaxy magma neon rainbow sparks crown'.split(' ').map(id => [id, 600])),
  ...Object.fromEntries('tank warp synth laser+ cosmic-mind'.split(' ').map(id => [id, 900])),
  ...Object.fromEntries('drive true-colours'.split(' ').map(id => [id, 1000])),
  ...Object.fromEntries('shine rainbow+ sparks+'.split(' ').map(id => [id, 1200])),
  cane: 400,
};
/** Gives back the difference, once, to anyone who paid more than something costs now. */
export function payBack(wallet) {
  if (wallet.paidBack) return;
  wallet.paidBack = true;
  for (const id of wallet.owned) {
    if (wallet.owned.includes(id + ANIMATED)) continue; // that one's price was for both
    wallet.coins += Math.max(0, (USED_TO_COST[id] || 0) - priceOf(id));
  }
}

/** What the phone is told. */
export const summary = ({ coins, owned, achievements }) => ({ coins, owned, achievements });
