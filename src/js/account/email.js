// The email or Google account that gets someone back in if they forget their password. Every account needs one. An email only counts
// once they've tapped the link that was sent to it. ui/emailPage.js covers the game until then.
import { HOME_URL } from '../config.js';
import { redraw } from '../state/redraw.js';
import { save, state } from '../state/store.js';
import { askScript } from './emailScript.js';
import { firebase, sayInstead, USERNAME_DOMAIN } from './firebase.js';

/** What `state.emailState` can be. */
export const EMAIL = { UNKNOWN: 0, CONFIRMED: 1, NEEDED: 2, SIGN_IN_AGAIN: 3 };

export const isEmail = text => /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(text) && !text.endsWith(USERNAME_DOMAIN);
const usesGoogle = user => user.providerData.some(({ providerId }) => providerId === 'google.com');
const isConfirmed = user => usesGoogle(user) || (user.emailVerified && !user.email.endsWith(USERNAME_DOMAIN));

/** Google ends everyone's sign-in when an email or a password is changed. */
const hasEnded = problem => /user-token-expired|invalid-user-token|user-not-found|user-disabled/.test(problem?.code);

let typed = null; // { email, password, at } while waiting for the link, as they have to be signed in again after it. Never saved
export const rememberTyped = (email, password) => {
  typed = { email, password, at: Date.now() };
};

const LINK_LASTS = 3 * 24 * 3600000;
const WATCHED_FOR = 15 * 60000;
/** The email they've asked to change to, while its link still works, or ''. */
export const newEmail = () =>
  state.emailChange && Date.now() - state.emailChange.at < LINK_LASTS ? state.emailChange.to : '';
/** True for a while after asking, on the page where they typed their password. */
export const isWatchingForChange = () => !!newEmail() && !!typed && Date.now() - typed.at < WATCHED_FOR;
let whenChanged = () => {};
export const onEmailChanged = then => {
  whenChanged = then;
};

/** Notes where someone stands just after they've signed in. */
export function noteEmail(user) {
  state.email = user.email || '';
  state.emailState = isConfirmed(user) ? EMAIL.CONFIRMED : EMAIL.NEEDED;
  state.emailPending = state.emailState === EMAIL.NEEDED && isEmail(state.email) ? state.email : '';
  state.emailChange = null;
  if (state.emailState === EMAIL.CONFIRMED) typed = null;
}
function change(emailState) {
  if (state.emailState === emailState) return;
  state.emailState = emailState;
  save();
  redraw();
}
/** Google has ended the sign-in. */
export async function signInEnded() {
  if (!(await signInTyped())) change(EMAIL.SIGN_IN_AGAIN);
}

/** Finds out whether the account has a confirmed email. If it can't be checked, nothing changes, so nobody is shut out by mistake. */
export async function checkEmail() {
  const account = state.accountId;
  if (!account || (state.emailState === EMAIL.CONFIRMED && !newEmail())) return;
  try {
    const { F, auth } = await firebase();
    const user = auth.currentUser;
    if (user?.uid !== account) return; // sync.js deals with that
    await F.reload(user);
    if (state.accountId !== account) return;
    if (newEmail() && user.email !== newEmail()) return; // not tapped yet
    if (isConfirmed(user)) finish(user);
    else if (state.emailState !== EMAIL.NEEDED) {
      noteEmail(user);
      save();
      redraw();
    }
  } catch (problem) {
    if (hasEnded(problem) && state.accountId === account) await signInEnded();
  }
}
function finish(user) {
  const isNew = !!newEmail() && user.email === newEmail();
  noteEmail(user);
  save();
  redraw();
  if (!isNew) return;
  whenChanged(user.email);
  user.getIdToken().then(token => askScript('changed', { token })); // lets the old address know
}
/** Their email has just been changed, which signed them out. If they typed their password on this page, that gets them back in. */
async function signInTyped() {
  if (!typed) return false;
  const { F, auth } = await firebase();
  try {
    const { user } = await F.signInWithEmailAndPassword(auth, typed.email, typed.password);
    if (user.uid !== state.accountId) return false;
    finish(user);
    return true;
  } catch {
    return false;
  }
}

/** Where the button on the page the link opens goes. */
const comeBack = { url: HOME_URL };
/** Has Firebase send its own plain email, without the way back if Firebase hasn't been told about this website. */
async function send(how) {
  try {
    await how(comeBack);
  } catch (problem) {
    if (!/continue-uri/.test(problem?.code)) throw problem;
    await how();
  }
}
// Each of these asks the script for the nice email first, and has Firebase send its own if that doesn't work.
export async function sendLink(F, user) {
  if (await askScript('verify', { token: await user.getIdToken() })) return;
  await send(back => F.sendEmailVerification(user, back));
}
async function sendAddLink(F, user, email) {
  if (await askScript('add', { token: await user.getIdToken(), email })) return;
  await send(back => F.verifyBeforeUpdateEmail(user, email, back));
}

/** Signs in again with the password they've just typed, to make sure it's them. */
async function signInWith(password) {
  const { F, auth } = await firebase();
  const { user } = await F.signInWithEmailAndPassword(auth, state.email, password).catch(problem => {
    if (/invalid-credential|wrong-password/.test(problem?.code)) throw sayInstead('That password isn’t right.');
    throw problem;
  });
  return { F, user };
}
/** Sends a link to an email. It's only added to the account once that's been tapped. */
export async function addEmail(email, password) {
  const { F, user } = await signInWith(password);
  if (email === user.email) await sendLink(F, user);
  else await sendAddLink(F, user, email);
  rememberTyped(email, password);
  state.emailPending = email;
  save();
}
/** Sends a link to a new email. The account keeps the one it has until that's been tapped. */
export async function changeEmail(email, password) {
  const { F, user } = await signInWith(password);
  await sendAddLink(F, user, email);
  rememberTyped(email, password);
  state.emailChange = { to: email, at: Date.now() };
  save();
}
export function keepOldEmail() {
  state.emailChange = null;
  typed = null;
  save();
}
export async function sendAgain() {
  const { F, auth } = await firebase();
  const user = auth.currentUser;
  const email = state.emailPending;
  try {
    if (email === user.email) await sendLink(F, user);
    else await sendAddLink(F, user, email);
  } catch (problem) {
    if (!/requires-recent-login/.test(problem?.code)) throw problem;
    useAnotherEmail();
    throw sayInstead('It’s been a while, so type them again.');
  }
}
export function useAnotherEmail() {
  state.emailPending = '';
  save();
}

/** Adds a Google account to the one they're in. Call it straight from a tap. */
export async function addGoogle() {
  const { F, auth } = await firebase();
  const { user } = await F.linkWithPopup(auth.currentUser, googleChoice(F), F.googleWindow);
  finish(user);
}
export function googleChoice(F) {
  const google = new F.GoogleAuthProvider();
  google.setCustomParameters({ prompt: 'select_account' }); // or it would use whichever they're in, without asking
  return google;
}
/** Loads what Google's page needs, so it can open as soon as the button's tapped. */
export async function getGoogleReady() {
  try {
    const { F, auth } = await firebase();
    await F.getGoogleReady(auth);
  } catch {} // it tries again when the button's tapped
}

/** Sends a link for choosing a new password. It doesn't say whether there's an account with that email. */
export async function sendReset(email) {
  if (await askScript('reset', { email })) return;
  const { F, auth } = await firebase();
  await send(back => F.sendPasswordResetEmail(auth, email, back)).catch(problem => {
    if (!/user-not-found/.test(problem?.code)) throw problem;
  });
}

/** How they can prove it's them: { hasPassword, hasGoogle, googleEmail }. */
export async function waysIn() {
  const { auth } = await firebase();
  const ways = auth.currentUser?.providerData || [];
  const google = ways.find(({ providerId }) => providerId === 'google.com');
  return {
    hasPassword: ways.some(({ providerId }) => providerId === 'password'),
    hasGoogle: !!google,
    googleEmail: google?.email || '',
  };
}
