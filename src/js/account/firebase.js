// The connection to Firebase (project outworded-3f5c5), which holds accounts, saved stats and the daily leaderboard.
// It's only loaded when it's first needed. Everything is kept on the phone too, so the game works offline and without an account.
import { FIREBASE, FIREBASE_APP, FOLDER_URL, VERSION } from '../config.js';
import { state } from '../state/store.js';

/**
 * Where things are kept online. What each person can read or change is set by firestore.rules.
 *   users/<account>                    name, code, d (their stats as text), sent (requests), sentAt (when), fm (friends have been moved over)
 *   users/<account>/friends/<friend>   { name }
 *   users/<account>/inbox/<account>    { name }: a friend request
 *   users/<account>/stats/all          the summary friends can see
 *   codes/<username>                   whose a username is: { uid, name, login }
 *   daily/<date>/scores/<account>      { name, s: points, n: how many words, w: words }
 */
let connection = null;
/** Gives { F: Google's functions, auth, db }. */
export function firebase() {
  return (connection ||= start().catch(problem => {
    connection = null;
    throw problem;
  }));
}
async function start() {
  const F = await import(`${FOLDER_URL}fb.js?v=${VERSION}`);
  const app = F.initializeApp(FIREBASE, FIREBASE_APP);
  const auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] });
  const db = F.initializeFirestore(app, {});
  await auth.authStateReady();
  return { F, auth, db };
}

// Accounts made before they needed an email were given an address on the project's own domain, made from the username. Nothing is
// ever sent to it. It's swapped for a real one when they add theirs.
export const USERNAME_DOMAIN = '@outworded-3f5c5.firebaseapp.com';
export const SHORTEST_PASSWORD = 8;
export const isUsername = text => /^[A-Za-z0-9_]{3,16}$/.test(text);
/** True if they still sign in with their username, as they haven't added an email. */
export const signsInWithName = () => state.email.endsWith(USERNAME_DOMAIN);
/** True if this account goes by a username. The very first accounts used an email address and a friend code. */
export const hasUsername = () =>
  signsInWithName() || (!!state.friendCode && state.friendCode === state.friendCode.toLowerCase());
export const loginName = () => state.email.slice(0, -USERNAME_DOMAIN.length);

const REST = `https://firestore.googleapis.com/v1/projects/${FIREBASE.projectId}/databases/(default)/documents/`;
/** When each record in a collection was made, as { id: time }. Google's library leaves this out, so it's asked for directly.
 * Gives {} if that doesn't work. */
export async function timesMade(path) {
  try {
    const { auth } = await firebase();
    const reply = await fetch(`${REST}${path}?pageSize=300`, {
      headers: { Authorization: `Bearer ${await auth.currentUser.getIdToken()}` },
    });
    if (!reply.ok) return {};
    const { documents = [] } = await reply.json();
    return Object.fromEntries(
      documents.map(({ name, createTime }) => [name.split('/').at(-1), Date.parse(createTime)]),
    );
  } catch {
    return {};
  }
}

/** The rules said no. */
export const wasDenied = problem => /permission-denied/.test(problem?.code);

const WRONG_LOGIN = 'That email or password isn’t right.';
const NOT_SWITCHED_ON = 'That way of signing in isn’t switched on yet.';
export const GOOGLE_TAKEN =
  'That Google account already has an Outworded account. Pick a different one, or sign out and sign in with it.';
const EXPLANATIONS = {
  'email-already-in-use': 'There’s already an account with that email. Sign in instead.',
  'invalid-credential': WRONG_LOGIN,
  'wrong-password': WRONG_LOGIN,
  'user-not-found': WRONG_LOGIN,
  'invalid-email': 'That doesn’t look like an email. Check the spelling.',
  'weak-password': 'Pick a longer password.',
  'password-does-not-meet-requirements': 'Pick a stronger password.',
  'too-many-requests': 'Too many tries. Wait a few minutes, then try again.',
  'user-disabled': 'This account has been switched off.',
  'popup-closed-by-user': '', // they know
  'cancelled-popup-request': '',
  'user-cancelled': '',
  'popup-blocked': 'Your browser stopped Google’s page from opening. Allow pop-ups, or use an email.',
  'unauthorized-domain': 'Google isn’t switched on for this page yet. Use an email for now.',
  'credential-already-in-use': GOOGLE_TAKEN,
  'user-mismatch': 'That’s a different Google account. Pick the one you use for Outworded now.',
  'provider-already-linked': 'You’ve already added a Google account.',
  'account-exists-with-different-credential': 'There’s already an account with that email. Sign in with your password.',
  'quota-exceeded': 'We’ve sent too many emails today. Try again tomorrow, or use Google.',
  'operation-not-allowed': NOT_SWITCHED_ON,
  'configuration-not-found': NOT_SWITCHED_ON,
  'permission-denied': 'The online database isn’t ready yet, so your stats are only on this phone for now.',
};
/** What went wrong, in plain words. */
export function explain(problem) {
  if (problem?.say) return problem.say;
  const code = String(problem?.code || problem?.message || '')
    .replace('firestore/', '')
    .replace('auth/', '');
  return EXPLANATIONS[code] ?? 'Couldn’t connect. Check your internet and try again.';
}
/** Throw this to show someone an exact message. */
export const sayInstead = say => ({ say });
