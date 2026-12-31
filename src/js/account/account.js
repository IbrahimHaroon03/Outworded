// Creating an account, signing in and out, changing a username and deleting an account.
import { settleCoins } from './coins.js';
import { forgetEveryPhone, forgetThisPhone } from './notifications.js';
import { randomId } from '../core/random.js';
import { hasBadName, NAME_NOT_ALLOWED } from '../core/badWords.js';
import { cleanName } from '../core/text.js';
import { save, state } from '../state/store.js';
import { firebase, isUsername, loginName, sayInstead, USERNAME_DOMAIN, wasDenied } from './firebase.js';
import { hasOldRules } from './friends.js';
import { forgetLeaderboards } from './leaderboard.js';
import { cancelSync, statsText, sync, syncFinished } from './sync.js';

const NAME_TAKEN = 'That username is taken. Try another one.';

/** Creates an account or signs in. `name` is a username, or an email address for the first accounts. Throws if it can't. */
export async function openAccount({ name, password, isNew }) {
  const usesEmail = !isNew && name.includes('@');
  const username = name.toLowerCase();
  const { F, auth, db } = await firebase();
  const claim = usesEmail
    ? null
    : await F.getDoc(F.doc(db, 'codes', username)).catch(problem => {
        if (wasDenied(problem)) return null;
        throw problem;
      });
  if (isNew && claim?.exists()) throw { code: 'auth/email-already-in-use' };

  const ownAddress = usesEmail ? name : username + USERNAME_DOMAIN;
  const login =
    claim?.exists() && typeof claim.data().login === 'string' ? claim.data().login + USERNAME_DOMAIN : ownAddress;
  const create = address => F.createUserWithEmailAndPassword(auth, address, password);
  // If the name is free but its address isn't, someone used to have it and has since changed theirs.
  const createAnother = problem => {
    if (claim && /email-already/.test(problem?.code)) return create(`${username}.${randomId(6)}${USERNAME_DOMAIN}`);
    throw problem;
  };
  const { user } = await (isNew
    ? create(ownAddress).catch(createAnother)
    : F.signInWithEmailAndPassword(auth, login, password));
  state.name = isNew ? cleanName(name) : ''; // signing in brings back the name that was saved
  state.recentPlayers = state.recentPlayers.filter(({ id }) => id !== user.uid);
  state.accountId = user.uid;
  state.email = user.email || ownAddress;
  state.postedDays = {};
}
/** Fetches the account's stats after signing in. */
export async function finishOpening(name) {
  save();
  await sync();
  if (!state.name) state.name = cleanName(name.split('@')[0]);
}

/** Changes the username. Throws { say } with what's wrong if it can't. */
export async function changeUsername(name) {
  const code = name.toLowerCase();
  const oldCode = state.friendCode;
  if (!isUsername(name)) throw sayInstead('Use 3 to 16 letters or numbers, and no spaces.');
  if (hasBadName(name)) throw sayInstead(NAME_NOT_ALLOWED);
  if (name === state.name && code === oldCode) throw sayInstead('That’s already your username.');
  await syncFinished();
  const { F, db } = await firebase();
  const account = state.accountId;
  const claim = F.doc(db, 'codes', code);
  const login = state.email.endsWith(USERNAME_DOMAIN) ? { login: loginName() } : {};
  try {
    const taken = await F.getDoc(claim);
    if (taken.exists() && taken.data().uid !== account) throw sayInstead(NAME_TAKEN);
    await F.setDoc(claim, { uid: account, name, ...login });
  } catch (problem) {
    if (wasDenied(problem)) {
      throw sayInstead(hasOldRules ? 'Changing usernames isn’t switched on yet. Try again later.' : NAME_TAKEN);
    }
    throw problem;
  }
  const record = F.doc(db, 'users', account);
  const online = await F.getDoc(record);
  await F.setDoc(record, { ...(online.exists() ? online.data() : { d: statsText() }), name, code });
  state.name = name;
  state.friendCode = code;
  save();
  if (oldCode && oldCode !== code) await F.deleteDoc(F.doc(db, 'codes', oldCode)).catch(() => {});
  for (const id in state.friends) await F.setDoc(F.doc(db, 'users', id, 'friends', account), { name }).catch(() => {});
  forgetLeaderboards();
  sync();
}

const forgetAccount = () =>
  Object.assign(state, {
    accountId: '',
    email: '',
    friendCode: '',
    friends: {},
    friendLooks: {},
    friendRequests: {},
    sentRequests: {},
    requestTimes: {},
    sentTimes: {},
    recentPlayers: [],
    postedDays: {},
    coins: 0,
    ownedItems: [],
    seenItems: null,
    waitingCoins: [],
    coinNotes: [],
    claimedRewards: [],
    toldAchievements: [],
    paidAchievements: [],
    tiles: '',
    card: '',
    winEffect: '',
    line: '',
    lineStill: 0,
    title: '',
    borderStill: 1,
    musicPack: '',
    extraXp: null,
    syncedAt: 0,
    publishedStats: '',
  });
async function signOutOnline() {
  try {
    const { F, auth } = await firebase();
    await F.signOut(auth);
  } catch {}
}

/** Saves everything, then signs out and clears this phone. Gives false, still signed in, if the stats couldn't be saved. */
export async function signOut() {
  await syncFinished();
  if (!(await sync())) return false;
  await settleCoins();
  await forgetThisPhone();
  await signOutOnline();
  cancelSync();
  forgetAccount();
  Object.assign(state, { history: {}, bestScores: {}, knockoutsWon: {}, days: {}, results: {}, lastAlone: null });
  Object.assign(state, { avatar: '', border: 0, lookChangedAt: 0 });
  forgetLeaderboards();
  return true;
}

/** Signs out but keeps the stats here, for someone starting again with a new account. Their friends are offered to add again. */
export async function startAgain() {
  const { friends } = state;
  cancelSync();
  await syncFinished();
  await forgetThisPhone();
  await signOutOnline();
  forgetAccount();
  state.recentPlayers = Object.entries(friends)
    .map(([id, n]) => ({ id, n }))
    .slice(0, 12);
  forgetLeaderboards();
}

/** Deletes the account and everything online. The stats stay on this phone. */
export async function deleteAccount(password) {
  const { F, auth, db } = await firebase();
  const account = state.accountId;
  const at = (...path) => F.doc(db, ...path);
  const tidyUp = (...path) => F.deleteDoc(at(...path)).catch(() => {});
  await F.signInWithEmailAndPassword(auth, state.email, password); // makes sure it's them
  await syncFinished();
  cancelSync();
  await forgetEveryPhone();
  for (const day in state.days) await F.deleteDoc(at('daily', day, 'scores', account));
  for (const request of (await F.getDocs(F.collection(db, 'users', account, 'inbox'))).docs) {
    await F.deleteDoc(request.ref);
  }
  for (const id in state.friends) {
    await tidyUp('users', id, 'friends', account);
    await tidyUp('users', account, 'friends', id);
  }
  for (const id in state.sentRequests) await tidyUp('users', id, 'inbox', account);
  await tidyUp('users', account, 'stats', 'all');
  if (state.friendCode) await F.deleteDoc(at('codes', state.friendCode));
  await F.deleteDoc(at('users', account));
  await F.deleteUser(auth.currentUser);
  forgetAccount();
  forgetLeaderboards();
}
