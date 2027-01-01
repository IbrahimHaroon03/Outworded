// The page that links in emails open: choosing a new password, confirming an email, and undoing a change of email. It's separate from
// the game, so it's small and works on a phone that's never opened it. Firebase is told its address under Authentication, Templates.
// It talks to Google directly rather than loading fb.js, as it only needs a few requests.
import { askScript } from '../account/emailScript.js';
import { FIREBASE } from '../config.js';
import { $, make, makeButton } from '../ui/dom.js';

const GAME = new URL('../', location.href);
const SHORTEST_PASSWORD = 8;
const asked = new URLSearchParams(location.search);
const code = asked.get('oobCode') || '';

/** One of Google's sign-in requests. Throws its short name for what went wrong. */
async function ask(what, details) {
  const address = `https://identitytoolkit.googleapis.com/v1/accounts:${what}?key=${FIREBASE.apiKey}`;
  let reply;
  try {
    reply = await fetch(address, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
    });
  } catch {
    throw new Error('OFFLINE');
  }
  const answer = await reply.json().catch(() => ({}));
  if (!reply.ok) throw new Error(answer.error?.message || 'UNKNOWN');
  return answer;
}
function explain({ message }) {
  if (message === 'OFFLINE') return 'Couldn’t connect. Check your internet and try again.';
  if (message.startsWith('WEAK_PASSWORD') || message.startsWith('PASSWORD_DOES_NOT')) {
    return 'That password is too easy to guess. Pick another one.';
  }
  if (message.startsWith('TOO_MANY')) return 'Too many tries. Wait a few minutes, then try again.';
  return 'Something went wrong. Try again in a moment.';
}
const hasRunOut = ({ message }) => /OOB_CODE|USER_NOT_FOUND|USER_DISABLED/.test(message);

/** Where the button goes: the page they came from, as long as it's Outworded, or the game. */
function wayBack() {
  try {
    const from = new URL(asked.get('continueUrl'));
    if (from.origin === GAME.origin && from.pathname.startsWith(GAME.pathname)) return from.href;
  } catch {} // there isn't one
  return GAME.href;
}
const openGame = () => {
  const link = make('a', 'go', 'Open Outworded');
  link.href = wayBack();
  return link;
};
function show(title, ...parts) {
  $('box').replaceChildren(make('h1', '', title), ...parts);
}
function showProblem(problem, retry) {
  if (hasRunOut(problem)) {
    show('This link has run out', make('p', '', 'It may be old, or you’ve already used it.'), openGame());
  } else show('That didn’t work', make('p', '', explain(problem)), makeButton('Try again', 'go', retry));
}

async function choosePassword() {
  let email;
  try {
    ({ email } = await ask('resetPassword', { oobCode: code }));
  } catch (problem) {
    showProblem(problem, choosePassword);
    return;
  }
  const passwordBox = (id, text) => {
    const input = Object.assign(make('input'), { id, type: 'password', autocomplete: 'new-password' });
    const label = Object.assign(make('label', '', text), { htmlFor: id });
    return [label, input];
  };
  const [label, password] = passwordBox('password', 'New password');
  const [labelAgain, again] = passwordBox('again', 'New password again');
  const reveal = makeButton('Show', '', () => {
    const isShown = password.type === 'password';
    password.type = again.type = isShown ? 'text' : 'password';
    reveal.textContent = isShown ? 'Hide' : 'Show';
  });
  reveal.type = 'button';
  const wrong = make('p', 'wrong');
  wrong.setAttribute('role', 'alert');
  const button = make('button', 'go', 'Save');
  const account = Object.assign(make('input'), { type: 'email', autocomplete: 'username', value: email, hidden: true }); // for password managers
  const form = make(
    'form',
    'card',
    account,
    label,
    make('div', 'pw', password, reveal),
    make('p', 'hint', 'At least 8 characters.'),
    labelAgain,
    again,
    wrong,
    button,
  );
  form.onsubmit = async event => {
    event.preventDefault();
    const isTooShort = password.value.length < SHORTEST_PASSWORD;
    const isDifferent = password.value !== again.value;
    wrong.textContent = isTooShort
      ? 'Your password needs at least 8 characters.'
      : isDifferent
        ? 'The two passwords don’t match.'
        : '';
    if (isTooShort || isDifferent) {
      (isTooShort ? password : again).focus();
      return;
    }
    button.disabled = true;
    button.textContent = 'One moment…';
    try {
      await ask('resetPassword', { oobCode: code, newPassword: password.value });
    } catch (problem) {
      if (hasRunOut(problem)) showProblem(problem);
      wrong.textContent = explain(problem);
      button.disabled = false;
      button.textContent = 'Save';
      return;
    }
    show('Password changed', make('p', '', 'Sign in with it to carry on playing.'), openGame());
    confirmChange(email, password.value);
  };
  show('Choose a new password', make('p', '', 'For ', make('b', '', email)), form);
}
async function confirmChange(email, password) {
  try {
    const { idToken } = await ask('signInWithPassword', { email, password, returnSecureToken: true });
    await askScript('changed', { token: idToken });
  } catch {} // it's changed either way
}

async function confirmEmail() {
  try {
    await ask('update', { oobCode: code });
    show(
      'Email confirmed',
      make('p', '', 'You’re all set. If Outworded’s still open, just go back to it.'),
      openGame(),
    );
  } catch (problem) {
    showProblem(problem, confirmEmail);
  }
}

/** From the email Google sends to the old address when an account's email is changed. */
async function undoEmailChange() {
  try {
    const { email } = await ask('resetPassword', { oobCode: code });
    await ask('update', { oobCode: code });
    const problem = make('p', 'wrong');
    const button = makeButton('Send me a link', 'go', async () => {
      button.disabled = true;
      try {
        if (!(await askScript('reset', { email }))) {
          await ask('sendOobCode', { requestType: 'PASSWORD_RESET', email, continueUrl: GAME.href });
        }
        show('Check your email', make('p', '', 'Tap the link we’ve just sent you to choose a new password.'));
      } catch (wrong) {
        problem.textContent = explain(wrong);
        button.disabled = false;
      }
    });
    show(
      'Your email’s been put back',
      make('p', '', 'Your account uses ', make('b', '', email), ' again.'),
      make('p', '', 'If you didn’t change it, someone else may know your password, so choose a new one.'),
      problem,
      button,
    );
  } catch (problem) {
    showProblem(problem, undoEmailChange);
  }
}

const PAGES = new Map([
  ['resetPassword', choosePassword],
  ['verifyEmail', confirmEmail],
  ['verifyAndChangeEmail', confirmEmail],
  ['recoverEmail', undoEmailChange],
]);
const open = PAGES.get(asked.get('mode'));
if (open && code) open();
else show('Something’s missing', make('p', '', 'Open the link from your email again.'), openGame());
