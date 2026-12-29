// Friends and requests. A request is a note in the other person's `inbox`. Saying yes puts each of you in the other's `friends`,
// which is also what lets a friend see your daily scores.
import { cleanName } from '../core/text.js';
import { packLook } from '../core/looks.js';
import { readFriendStats } from '../game/stats.js';
import { save, state } from '../state/store.js';
import { explain, firebase, sayInstead, wasDenied } from './firebase.js';
import { forgetLeaderboards } from './leaderboard.js';
import { syncFinished } from './sync.js';

/** True if the database still has the rules from before friend requests. */
export let hasOldRules = false;
/** The line of text on the Friends page about the last thing you did there. */
let showMessage = () => {};
let whenChanged = () => {};
export function onFriendsChange(message, then) {
  showMessage = message;
  whenChanged = then;
}

const ignoreDenied = problem => {
  if (!wasDenied(problem)) throw problem;
};

/** Reads friends and requests, and accepts any that both sides have asked for. Gives what to keep in the person's own record. */
export async function syncFriends(F, db, account, online) {
  let list;
  try {
    list = await F.getDocs(F.collection(db, 'users', account, 'friends'));
    hasOldRules = false;
  } catch (problem) {
    ignoreDenied(problem);
    hasOldRules = true;
    state.friends = online.fr || state.friends;
    return { fr: state.friends };
  }
  const friends = {};
  for (const friend of list.docs) friends[friend.id] = cleanName(friend.data().name);
  if (Object.keys(state.sentRequests).some(id => friends[id])) showMessage(''); // someone has said yes
  if (!online.fm) await moveOldFriends(F, db, account, online.fr, friends);
  if (sortedIds(friends) !== sortedIds(state.friends)) {
    forgetLeaderboards();
    looksLoadedAt = 0;
  }
  state.friends = friends;
  state.sentRequests = Object.fromEntries(Object.entries(online.sent || {}).filter(([id]) => !friends[id]));
  state.friendRequests = {};
  await readInbox(F, db, account);
  return { sent: state.sentRequests, fm: 1 };
}
const sortedIds = people => JSON.stringify(Object.keys(people).sort());

// Friends from before requests existed were kept in the person's own record.
async function moveOldFriends(F, db, account, old, friends) {
  for (const [id, name] of Object.entries(old || {})) {
    if (friends[id]) continue;
    await F.setDoc(F.doc(db, 'users', account, 'friends', id), { name: cleanName(name) });
    friends[id] = cleanName(name);
  }
}

async function readInbox(F, db, account) {
  for (const request of (await F.getDocs(F.collection(db, 'users', account, 'inbox'))).docs) {
    const { id } = request;
    const name = cleanName(request.data().name);
    if (state.friends[id]) await F.deleteDoc(request.ref);
    else if (state.sentRequests[id]) {
      await becomeFriends(F, db, account, id, name);
    } // you've both asked
    else state.friendRequests[id] = name;
  }
}

async function becomeFriends(F, db, account, id, name) {
  await F.setDoc(F.doc(db, 'users', account, 'friends', id), { name });
  await F.setDoc(F.doc(db, 'users', id, 'friends', account), { name: state.name }).catch(ignoreDenied);
  await F.deleteDoc(F.doc(db, 'users', account, 'inbox', id));
  state.friends[id] = name;
  delete state.friendRequests[id];
  delete state.sentRequests[id];
  forgetLeaderboards();
}

async function saveSentRequests(F, db) {
  const record = F.doc(db, 'users', state.accountId);
  const current = await F.getDoc(record);
  if (current.exists()) await F.setDoc(record, { ...current.data(), sent: state.sentRequests });
}

/** Makes one change to friends, then shows the result. */
async function changeFriends(change) {
  await syncFinished();
  try {
    if (hasOldRules) throw sayInstead('Friend requests aren’t switched on yet. Try again later.');
    const { F, db } = await firebase();
    await change(F, db, state.accountId);
    save();
    showMessage('');
  } catch (problem) {
    showMessage(problem.say || (wasDenied(problem) ? 'That didn’t work. Try again in a moment.' : explain(problem)));
  }
  whenChanged();
}

export const acceptRequest = id =>
  changeFriends((F, db, account) => becomeFriends(F, db, account, id, state.friendRequests[id]));
export const rejectRequest = id =>
  changeFriends(async (F, db, account) => {
    await F.deleteDoc(F.doc(db, 'users', account, 'inbox', id));
    delete state.friendRequests[id];
  });
export const cancelRequest = id =>
  changeFriends(async (F, db, account) => {
    await F.deleteDoc(F.doc(db, 'users', id, 'inbox', account));
    delete state.sentRequests[id];
    await saveSentRequests(F, db);
  });
export const removeFriend = id =>
  changeFriends(async (F, db, account) => {
    await F.deleteDoc(F.doc(db, 'users', account, 'friends', id));
    await F.deleteDoc(F.doc(db, 'users', id, 'friends', account));
    delete state.friends[id];
    forgetLeaderboards();
  });

/** Asks someone to be friends. Gives what to tell the person who asked, or '' if it didn't work. */
export async function askToBeFriends(id, name) {
  let answer = '';
  await changeFriends(async (F, db, account) => {
    answer = await sendRequest(F, db, account, id, name);
  });
  return answer;
}
async function sendRequest(F, db, account, id, name) {
  if (state.friends[id]) return `${name} is already your friend.`;
  if (state.friendRequests[id]) {
    await becomeFriends(F, db, account, id, name);
    return `You and ${name} are now friends.`;
  }
  if (!state.sentRequests[id]) {
    await F.setDoc(F.doc(db, 'users', id, 'inbox', account), { name: state.name });
    state.sentRequests[id] = name;
    await saveSentRequests(F, db);
  }
  return `Request sent to ${name}. You’ll be friends once they accept.`;
}

/** Finds an account by username, or by the six-letter code the first accounts had. Gives { uid, name } or null. */
export async function findAccount(username) {
  const { F, db } = await firebase();
  const look = code => F.getDoc(F.doc(db, 'codes', code));
  const code = username.toLowerCase();
  let found = await look(code);
  if (!found.exists() && code.length === 6) found = await look(code.toUpperCase());
  return found.exists() ? found.data() : null;
}

/** Are there requests this phone doesn't know about yet, or some that have gone? */
export async function hasNewRequests() {
  const { F, db } = await firebase();
  const inbox = await F.getDocs(F.collection(db, 'users', state.accountId, 'inbox'));
  return (
    inbox.docs
      .map(({ id }) => id)
      .sort()
      .join() !== Object.keys(state.friendRequests).sort().join()
  );
}

const RECENT_KEPT = 12;
/** Remembers the last people you played with who have accounts, so you can add them afterwards. */
export function rememberPlayer({ accountId, name: theirName }) {
  const isAccount = typeof accountId === 'string' && /^[A-Za-z0-9]{20,40}$/.test(accountId);
  if (!state.accountId || !isAccount || accountId === state.accountId) return;
  const name = cleanName(theirName);
  if (state.recentPlayers.some(player => player.id === accountId && player.n === name)) return;
  state.recentPlayers = [{ id: accountId, n: name }, ...state.recentPlayers.filter(({ id }) => id !== accountId)].slice(
    0,
    RECENT_KEPT,
  );
  save();
}

const LOOKS_LAST = 60000;
let looksLoadedAt = 0;
/** Fetches every friend's avatar, border and level now and then, and redraws if any have changed. */
export async function loadFriendLooks() {
  if (!state.accountId || Date.now() - looksLoadedAt < LOOKS_LAST) return;
  looksLoadedAt = Date.now();
  const before = JSON.stringify(state.friendLooks);
  await Promise.all(Object.keys(state.friends).map(loadFriendStats));
  if (JSON.stringify(state.friendLooks) === before) return;
  save();
  whenChanged();
}

const statsOfFriends = {};
/** What's known about a friend's stats so far: { stats, problem } */
export const friendStats = id => statsOfFriends[id] || {};
export async function loadFriendStats(id) {
  const known = (statsOfFriends[id] ||= {});
  try {
    const { F, db } = await firebase();
    const online = await F.getDoc(F.doc(db, 'users', id, 'stats', 'all'));
    known.stats = online.exists() ? readFriendStats(JSON.parse(online.data().d)) : null;
    if (known.stats?.look) state.friendLooks[id] = packLook(known.stats.look);
    known.problem = online.exists()
      ? ''
      : `${state.friends[id]}’s stats will show here after they next open Outworded.`;
  } catch (problem) {
    if (!known.stats) {
      known.problem = wasDenied(problem) ? 'Friends’ stats aren’t switched on yet. Try again later.' : explain(problem);
    }
  }
}
