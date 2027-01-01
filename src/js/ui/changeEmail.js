// Changing an account's email, from Profile. A link goes to the new one, and the old one stays until it's been tapped.
import {
  changeEmail,
  changeFromGoogle,
  checkWithGoogle,
  getGoogleReady,
  isEmail,
  keepOldEmail,
  newEmail,
  onEmailChanged,
  swapGoogle,
  waysIn,
} from '../account/email.js';
import { explain, SHORTEST_PASSWORD, signsInWithName } from '../account/firebase.js';
import { state } from '../state/store.js';
import { make, makeButton } from './dom.js';
import { box, googleButton, passwordBox, wrongText } from './emailPage.js';
import { closeSheet, isSheetOpen, openSheet, setSheetContent } from './sheet.js';

const TITLE = 'Change email';
const bold = text => make('b', '', text);
const close = text => makeButton(text, '', closeSheet);
let waiting = null; // the panel that says to look for the link, while it's up

export async function openChangeEmail() {
  const { hasGoogle, googleEmail } = await waysIn().catch(() => ({ hasGoogle: false }));
  openSheet(TITLE, []);
  if (newEmail()) showWaiting(hasGoogle);
  else if (hasGoogle) showGoogleChoices(googleEmail);
  else setSheetContent(form());
}

// ---------- someone who uses Google ----------

function showGoogleChoices(now) {
  getGoogleReady(true);
  setSheetContent([
    make('p', '', 'You sign in with Google as ', bold(now), '.'),
    makeButton('Use a different Google account', '', () => showOldGoogle(now)),
    makeButton('Use another email', '', () => setSheetContent(form(true))),
    close('Cancel'),
  ]);
}
function showOldGoogle(now) {
  showGoogleStep(['First, let’s check it’s you. Pick ', bold(now), '.'], async () => {
    await checkWithGoogle();
    showNewGoogle();
  });
}
const showNewGoogle = () =>
  showGoogleStep(['Now pick the Google account you want to use instead.'], async () => {
    const email = await swapGoogle();
    if (!isSheetOpen()) return;
    setSheetContent([make('p', '', 'You now sign in with Google as ', bold(email), '.'), close('OK')]);
  });
function showGoogleStep(words, action) {
  const problem = wrongText();
  setSheetContent([make('p', '', ...words), googleButton(action, problem), problem, close('Cancel')]);
}

// ---------- typing a new one ----------

/** `isFromGoogle`: they don't have a password yet, so they choose one. */
function form(isFromGoogle = false) {
  const [mailLabel, mail] = box('New email', { type: 'email', autocomplete: 'email', maxLength: 120 });
  const [passwordLabel, passwordRow, password] = isFromGoogle
    ? passwordBox('Choose a password', 'new-password')
    : passwordBox('Your password');
  const problem = wrongText();
  const button = make('button', 'go', 'Send me a link');
  const element = make(
    'form',
    'chmail',
    make(
      'p',
      '',
      ...(isFromGoogle
        ? ['You’ll sign in with this instead of Google. Google will check it’s you first.']
        : signsInWithName()
          ? ['You haven’t added an email yet.']
          : ['Your email now is ', bold(state.email)]),
    ),
    mailLabel,
    mail,
    passwordLabel,
    passwordRow,
    problem,
    button,
  );
  element.noValidate = true;
  element.onsubmit = async event => {
    event.preventDefault();
    const email = mail.value.trim().toLowerCase();
    const wrong = !isEmail(email)
      ? ['That doesn’t look like an email. Check the spelling.', mail]
      : email === state.email.toLowerCase()
        ? ['That’s already your email.', mail]
        : !password.value
          ? [isFromGoogle ? 'Choose a password too.' : 'Type your password too, so we know it’s you.', password]
          : isFromGoogle && password.value.length < SHORTEST_PASSWORD
            ? [`Your password needs at least ${SHORTEST_PASSWORD} characters.`, password]
            : null;
    problem.textContent = wrong ? wrong[0] : '';
    if (wrong) {
      wrong[1].focus();
      return;
    }
    button.disabled = true;
    button.textContent = 'One moment…';
    try {
      await (isFromGoogle ? changeFromGoogle : changeEmail)(email, password.value);
      if (element.isConnected) showWaiting(isFromGoogle);
    } catch (reason) {
      problem.textContent = explain(reason);
    }
    button.disabled = false;
    button.textContent = 'Send me a link';
  };
  return [element, close('Cancel')];
}

function showWaiting(isFromGoogle) {
  waiting = make(
    'div',
    '',
    make('p', '', 'We’ve sent a link to ', bold(newEmail()), '. Tap it to finish changing your email.'),
    make(
      'p',
      '',
      isFromGoogle ? 'Until then, you still sign in with Google.' : 'Until then, you still sign in with the old one.',
    ),
    make(
      'p',
      'hint',
      'Can’t see it? Look in your spam folder. Nothing’s sent if that email already has another account.',
    ),
  );
  const startOver = makeButton('Send it again, or use a different email', '', () => {
    keepOldEmail();
    openChangeEmail();
  });
  setSheetContent([waiting, startOver, close('Close')]);
}

/** @param {() => void} drawProfile */
export function setUpChangeEmail(drawProfile) {
  onEmailChanged(email => {
    drawProfile();
    const isWatching = isSheetOpen() && waiting?.isConnected;
    waiting = null;
    if (isWatching) {
      setSheetContent([
        make('p', '', 'Your email is now ', bold(email), '. Sign in with it and your password from now on.'),
        close('OK'),
      ]);
    }
  });
}
