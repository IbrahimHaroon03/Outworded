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

// Firebase signs people in by email, so a username is turned into an address on the project's own domain. Nothing is ever sent
// to it. Firebase allows each address once, which is what stops two people having the same username.
export const USERNAME_DOMAIN = '@outworded-3f5c5.firebaseapp.com';
export const isUsername = text => /^[A-Za-z0-9_]{3,16}$/.test(text);
/** True if this account goes by a username. The very first accounts used an email address and a friend code. */
export const hasUsername = () =>
  state.email.endsWith(USERNAME_DOMAIN) || (!!state.friendCode && state.friendCode === state.friendCode.toLowerCase());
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

const WRONG_LOGIN = 'That username or password isn’t right.';
const NOT_SWITCHED_ON = 'Signing in isn’t switched on in Firebase yet.';
const EXPLANATIONS = {
  'email-already-in-use': 'That username is taken. Try another one, or sign in if it’s yours.',
  'invalid-credential': WRONG_LOGIN,
  'wrong-password': WRONG_LOGIN,
  'user-not-found': WRONG_LOGIN,
  'invalid-email': 'That username won’t work. Use only letters and numbers.',
  'weak-password': 'Pick a longer password.',
  'password-does-not-meet-requirements': 'Pick a stronger password.',
  'too-many-requests': 'Too many tries. Wait a few minutes, then try again.',
  'user-disabled': 'This account has been switched off.',
  'operation-not-allowed': NOT_SWITCHED_ON,
  'configuration-not-found': NOT_SWITCHED_ON,
  'permission-denied': 'The online database isn’t ready yet, so your stats are only on this phone for now.',
};
/** What went wrong, in plain words. */
export function explain(problem) {
  const code = String(problem?.code || problem?.message || '')
    .replace('firestore/', '')
    .replace('auth/', '');
  return EXPLANATIONS[code] || 'Couldn’t connect. Check your internet and try again.';
}
/** Throw this to show someone an exact message. */
export const sayInstead = say => ({ say });
