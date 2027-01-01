// Keeps this phone's stats and the saved copy online the same.
import { dictionaryReady } from '../core/dictionary.js';
import { randomCode } from '../core/random.js';
import { dateKey, dayNumber } from '../game/daily.js';
import { giveFirstBorder, keepOldLevel } from '../state/levels.js';
import { summariseStats } from '../game/stats.js';
import { takeOffUnclaimed } from '../state/owned.js';
import { save, state } from '../state/store.js';
import { signInEnded } from './email.js';
import { explain, firebase, hasUsername, loginName, USERNAME_DOMAIN, wasDenied } from './firebase.js';
import { notifyFinished } from './notifications.js';
import { syncFriends } from './friends.js';
import { resetMark, resetTestStats } from './testStatsReset.js';

const SOON = 2500;
const BIGGEST_RECORD = 9e5;
const FULL_ROUNDS_KEPT = 500;
const DAYS_TO_POST = 4;

let running = null;
let runAgain = false;
let timer = 0;
let whenDone = () => {};
/** What went wrong last time, or ''. */
export let syncProblem = '';
export const onSynced = then => {
  whenDone = then;
};
export const isSyncing = () => !!running;
/** Waits for any saving to finish, so two changes don't trip over each other. */
export async function syncFinished() {
  while (running) await running;
}

export function syncSoon() {
  if (!state.accountId) return;
  clearTimeout(timer);
  timer = setTimeout(sync, SOON);
}
export const cancelSync = () => clearTimeout(timer);

/** Saves now. Gives true if it worked. If one is already running, another follows it. */
export function sync() {
  if (!state.accountId) return Promise.resolve(false);
  if (running) {
    runAgain = true;
    return running;
  }
  running = syncEverything()
    .then(
      () => {
        syncProblem = '';
        state.syncedAt = Date.now();
        save();
        return true;
      },
      problem => {
        syncProblem = explain(problem);
        return false;
      },
    )
    .finally(() => {
      running = null;
      whenDone();
      if (runAgain) {
        runAgain = false;
        syncSoon();
      }
    });
  return running;
}

async function syncEverything() {
  const { F, auth, db } = await firebase();
  const account = state.accountId;
  if (auth.currentUser?.uid !== account) {
    // Google has ended it, which it does when a password or an email is changed on another phone
    await signInEnded();
    return;
  }
  const record = F.doc(db, 'users', account);
  const snapshot = await F.getDoc(record);
  const online = snapshot.exists() ? snapshot.data() : {};
  if (state.accountId !== account) return;
  let theirs = {};
  try {
    theirs = JSON.parse(online.d || '{}');
  } catch {}
  if (!(await resetTestStats(F, db, account, online))) mergeStats(theirs);
  keepOldLevel(!snapshot.exists());
  giveFirstBorder();
  if (state.accountId !== account) return;
  if (online.code) state.friendCode = online.code;
  if (online.name && (hasUsername() || !state.name)) state.name = online.name;
  await claimFriendCode(F, db, account);
  const friends = await syncFriends(F, db, account, online);
  if (state.accountId !== account) return;
  save();
  await saveRecord(F, record, online, friends);
  await postDailyScores(F, db, account);
  await publishStats(F, db, account);
  save();
}

/** Everything about this person's play, as it's saved online. */
export const statsText = () =>
  JSON.stringify({
    hist: state.history,
    best: state.bestScores,
    kwon: state.knockoutsWon,
    days: state.days,
    xp: state.extraXp,
    rwd: state.claimedRewards,
    sen: state.seenItems,
    rwn: state.toldAchievements,
    look: {
      a: state.avatar,
      b: state.border,
      t: state.lookChangedAt,
      s: state.tiles,
      c: state.card,
      e: state.winEffect,
      l: state.line,
      i: state.lineStill,
      n: state.title,
      q: state.borderStill,
      m: state.musicPack,
    },
  });

/** Adds saved stats to the ones on this phone. If both have the same round or day, the fuller one is kept. */
function mergeStats({ hist, best, days, kwon, look, xp, rwd, rwn, sen }) {
  const merge = (theirs, ours, isBetter) => {
    for (const [key, value] of Object.entries(theirs || {})) if (isBetter(value, ours[key], key)) ours[key] = value;
  };
  merge(hist, state.history, (theirs, mine, key) => !state.history[`${key}-old`] && (!mine || theirs.n > mine.n));
  merge(best, state.bestScores, (theirs, mine) => !mine || theirs.s > mine.s);
  merge(days, state.days, (theirs, mine) => !mine || theirs.s > mine.s || (theirs.s === mine.s && theirs.done));
  Object.assign(state.knockoutsWon, kwon || {});
  const both = (mine, theirs) => [...new Set([...mine, ...(Array.isArray(theirs) ? theirs : [])])];
  state.claimedRewards = both(state.claimedRewards, rwd);
  state.toldAchievements = both(state.toldAchievements, rwn);
  if (Array.isArray(sen)) state.seenItems = both(state.seenItems || [], sen);
  if (Number.isInteger(xp)) state.extraXp = Math.max(xp, state.extraXp || 0);
  if (look && (look.t > state.lookChangedAt || !state.border)) {
    Object.assign(state, {
      avatar: look.a || '',
      border: look.b || 0,
      lookChangedAt: look.t || 0,
      tiles: look.s || '',
      card: look.c || '',
      winEffect: look.e || '',
      line: look.l || '',
      lineStill: look.i || 0,
      title: look.n || '',
      borderStill: look.q ?? 1,
      musicPack: look.m || '',
    });
  }
  takeOffUnclaimed();
}

// `codes/<username>` says whose a username is. If it has been changed, `login` there is the address it was first made with.
async function claimFriendCode(F, db, account) {
  if (!state.friendCode && state.email.endsWith(USERNAME_DOMAIN)) {
    const code = state.name.toLowerCase();
    const login = loginName();
    const record = F.doc(db, 'codes', code);
    const taken = await F.getDoc(record);
    if (!taken.exists()) {
      await F.setDoc(record, { uid: account, name: state.name, ...(login === code ? {} : { login }) });
    }
    if (!taken.exists() || taken.data().uid === account) state.friendCode = code;
  }
  while (!state.friendCode) {
    // the first accounts had a random code instead
    const code = randomCode(6);
    const record = F.doc(db, 'codes', code);
    if ((await F.getDoc(record)).exists()) continue;
    await F.setDoc(record, { uid: account, name: state.name || 'Player' });
    state.friendCode = code;
  }
}

async function saveRecord(F, record, online, friends) {
  const next = {
    name: state.name || 'Player',
    code: state.friendCode,
    ...friends,
    ...resetMark(state.accountId, online),
    d: statsText(),
  };
  if (next.d.length > BIGGEST_RECORD) {
    // one record can hold 1 MB, so old rounds lose their words
    const stats = JSON.parse(next.d);
    for (const key of Object.keys(stats.hist).slice(0, -FULL_ROUNDS_KEPT)) {
      stats.hist[key].w = stats.hist[key].w.slice(0, 1);
    }
    next.d = JSON.stringify(stats);
  }
  const hasChanged = ['name', 'code', 'd', 'fr', 'sent', 'sentAt', 'fm', 'r0'].some(
    key => JSON.stringify(next[key]) !== JSON.stringify(online[key]),
  );
  if (hasChanged) await F.setDoc(record, next);
}

async function postDailyScores(F, db, account) {
  const today = dayNumber(dateKey());
  for (const [key, day] of Object.entries(state.days)) {
    const isFinished = day.done || day.w.length || dayNumber(key) < today;
    if (state.postedDays[key] || today - dayNumber(key) >= DAYS_TO_POST || !isFinished) continue;
    const record = F.doc(db, 'daily', key, 'scores', account);
    if (!(await F.getDoc(record)).exists()) {
      await F.setDoc(record, { name: state.name || 'Player', s: day.s, n: day.w.length, w: day.w });
    }
    state.postedDays[key] = 1;
    if (key === dateKey()) notifyFinished(key);
  }
}

async function publishStats(F, db, account) {
  await dictionaryReady();
  const summary = JSON.stringify(summariseStats(true));
  if (summary === state.publishedStats) return;
  try {
    await F.setDoc(F.doc(db, 'users', account, 'stats', 'all'), { d: summary });
    state.publishedStats = summary;
  } catch (problem) {
    if (!wasDenied(problem)) throw problem;
  }
}
