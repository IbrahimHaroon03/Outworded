// Creating an account, signing in and out, changing a username and deleting an account.
import { confirmByEmail } from './confirmations.js';
import { googleChoice, noteEmail, rememberTyped, sendLink } from './email.js';
import { settleCoins } from './coins.js';
import { forgetEveryPhone, forgetThisPhone } from './notifications.js';
import { hasBadName, NAME_NOT_ALLOWED } from '../core/badWords.js';
import { save, state } from '../state/store.js';
import { firebase, isUsername, loginName, sayInstead, USERNAME_DOMAIN, wasDenied } from './firebase.js';
import { hasOldRules } from './friends.js';
import { forgetLeaderboards } from './leaderboard.js';
import { cancelSync, statsText, sync, syncFinished } from './sync.js';

const NAME_TAKEN = 'That username is taken. Try another one.';
const EMAIL_TAKEN = 'There’s already an account with that email. Sign in instead.';

/** Signed in, but without a username yet: someone new from Google, or a new account that was interrupted. Nothing's saved until
 * they've picked one. */
let newcomer = null;
export const newcomerEmail = () => newcomer?.email || '';

const findName = (F, db, name) => F.getDoc(F.doc(db, 'codes', name.toLowerCase()));
async function checkNameIsFree(F, db, name) {
  if ((await findName(F, db, name)).exists()) throw sayInstead(NAME_TAKEN);
}
async function takeName(F, db, user, name) {
  try {
    await F.setDoc(F.doc(db, 'codes', name.toLowerCase()), { uid: user.uid, name });
  } catch (problem) {
    throw wasDenied(problem) ? sayInstead(NAME_TAKEN) : problem; // someone else has just taken it
  }
}
/** An account is only finished once it has a username. The ones from before emails have one in their address. */
async function hasName(F, db, user) {
  if (user.email?.endsWith(USERNAME_DOMAIN)) return true;
  const record = await F.getDoc(F.doc(db, 'users', user.uid));
  return record.exists() && !!record.data().code;
}

/** Puts an account on this phone. */
function begin(user) {
  if (state.accountId && state.accountId !== user.uid) clearPhone();
  newcomer = null;
  state.recentPlayers = state.recentPlayers.filter(({ id }) => id !== user.uid);
  state.accountId = user.uid;
  state.postedDays = {};
  noteEmail(user);
}
function beginNew(user, name) {
  begin(user);
  state.name = name;
  state.friendCode = name.toLowerCase();
}

/** Makes an account, and sends the link that confirms its email. Throws if it can't. */
export async function createAccount({ email, name, password }) {
  const { F, auth, db } = await firebase();
  await checkNameIsFree(F, db, name);
  const { user } = await F.createUserWithEmailAndPassword(auth, email, password).catch(problem => {
    if (/email-already/.test(problem?.code)) return carryOnMaking(F, auth, db, email, password);
    throw problem;
  });
  newcomer = user;
  rememberTyped(email, password);
  await takeName(F, db, user, name);
  beginNew(user, name);
  if (state.emailPending) await sendLink(F, user).catch(() => {}); // the next page can send another
}
/** If making an account was interrupted before it had a username, it's picked up from there. */
async function carryOnMaking(F, auth, db, email, password) {
  const taken = () => sayInstead(EMAIL_TAKEN);
  const result = await F.signInWithEmailAndPassword(auth, email, password).catch(() => {
    throw taken();
  });
  if (!(await hasName(F, db, result.user))) return result;
  await F.signOut(auth);
  throw taken();
}

/** Signs in. `login` is an email, or a username for an account that hasn't added one. Gives false if they need to pick a username. */
export async function signIn({ login, password }) {
  const { F, auth, db } = await firebase();
  let address = login;
  if (!login.includes('@')) {
    const claim = await findName(F, db, login);
    const madeWith =
      claim.exists() && typeof claim.data().login === 'string' ? claim.data().login : login.toLowerCase();
    address = madeWith + USERNAME_DOMAIN;
  }
  const { user } = await F.signInWithEmailAndPassword(auth, address, password).catch(problem => {
    const isWrong = /invalid-credential|wrong-password|user-not-found/.test(problem?.code);
    if (isWrong && !login.includes('@')) {
      throw sayInstead('That username or password isn’t right. If you’ve added an email, sign in with that.');
    }
    throw problem;
  });
  return arrive(F, db, user, password);
}
/** Signs in with Google, or starts a new account. Gives false if they need to pick a username. Call it straight from a tap. */
export async function continueWithGoogle() {
  const { F, auth, db } = await firebase();
  const { user } = await F.signInWithPopup(auth, googleChoice(F), F.googleWindow);
  return arrive(F, db, user);
}
/** If they've signed in with a new password, they're sent an email to say it was changed, in case it wasn't them. */
async function checkForNewPassword(user) {
  try {
    await confirmByEmail('changed', await user.getIdToken());
  } catch {} // it's not worth stopping them for
}
async function arrive(F, db, user, password) {
  if (!(await hasName(F, db, user))) {
    newcomer = user;
    return false;
  }
  if (!state.accountId) state.name = ''; // the one that was saved comes back
  begin(user);
  if (state.emailPending && password) rememberTyped(user.email, password);
  // if it's a new password, they're told it was changed, in case it wasn't them
  if (password) checkForNewPassword(user);
  return true;
}
export async function nameNewcomer(name) {
  const { F, db } = await firebase();
  const user = newcomer;
  await checkNameIsFree(F, db, name);
  await takeName(F, db, user, name);
  beginNew(user, name);
  if (state.emailPending) await sendLink(F, user).catch(() => {});
}
/** They've changed their mind, so the unfinished account goes. */
export async function forgetNewcomer() {
  const user = newcomer;
  newcomer = null;
  const { F, auth } = await firebase();
  await F.deleteUser(user).catch(() => F.signOut(auth));
}

/** Fetches the account's stats after signing in. */
export async function finishOpening() {
  save();
  await sync();
  if (!state.name) state.name = 'Player';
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
    emailState: 0,
    emailPending: '',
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
  clearPhone();
  return true;
}
/** Takes the account and everything in it off this phone. */
function clearPhone() {
  forgetAccount();
  Object.assign(state, { history: {}, bestScores: {}, knockoutsWon: {}, days: {}, results: {}, lastAlone: null });
  Object.assign(state, { avatar: '', border: 0, lookChangedAt: 0 });
  forgetLeaderboards();
}
/** For someone who's been signed out by Google and doesn't want to sign in again. Their stats stay on this phone. */
export async function carryOnAsGuest() {
  cancelSync();
  await signOutOnline();
  forgetAccount();
  forgetLeaderboards();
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

/** Deletes the account and everything online. The stats stay on this phone. Without a password, Google checks it's them. */
export async function deleteAccount(password) {
  const { F, auth, db } = await firebase();
  const account = state.accountId;
  const at = (...path) => F.doc(db, ...path);
  const tidyUp = (...path) => F.deleteDoc(at(...path)).catch(() => {});
  // either way makes sure it's them
  if (password) await F.signInWithEmailAndPassword(auth, state.email, password);
  else await F.reauthenticateWithPopup(auth.currentUser, googleChoice(F), F.googleWindow);
  const token = await auth.currentUser.getIdToken();
  const isNoted = confirmByEmail('leaving', token); // it has to know the address before the account goes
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
  await isNoted;
  await F.deleteUser(auth.currentUser);
  confirmByEmail('left', token);
  forgetAccount();
  forgetLeaderboards();
}
