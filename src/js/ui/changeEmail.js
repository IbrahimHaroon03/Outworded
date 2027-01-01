// Changing an account's email, from Profile. A link goes to the new one, and the old one stays until it's been tapped.
import { changeEmail, isEmail, keepOldEmail, newEmail, onEmailChanged, waysIn } from '../account/email.js';
import { explain, signsInWithName } from '../account/firebase.js';
import { state } from '../state/store.js';
import { make, makeButton } from './dom.js';
import { box, passwordBox } from './emailPage.js';
import { closeSheet, isSheetOpen, openSheet, setSheetContent } from './sheet.js';

const TITLE = 'Change email';
const bold = text => make('b', '', text);
const close = text => makeButton(text, '', closeSheet);
let waiting = null; // the panel that says to look for the link, while it's up

export async function openChangeEmail() {
  const { hasPassword, hasGoogle, googleEmail } = await waysIn().catch(() => ({ hasPassword: true }));
  // Accounts from before emails were needed still have a password, but the only email on them is Google's
  if (!hasPassword || (hasGoogle && signsInWithName())) {
    openSheet(TITLE, [
      make('p', '', 'You sign in with Google, so your email is the one on your Google account:'),
      make('p', '', bold(googleEmail || state.email)),
      make('p', '', 'It can’t be changed here.'),
      close('OK'),
    ]);
  } else if (newEmail()) {
    openSheet(TITLE, []);
    showWaiting();
  } else openSheet(TITLE, form());
}

function form() {
  const [mailLabel, mail] = box('New email', { type: 'email', autocomplete: 'email', maxLength: 120 });
  const [passwordLabel, passwordRow, password] = passwordBox('Your password');
  const problem = make('p', 'wrong');
  problem.setAttribute('role', 'alert');
  const button = make('button', 'go', 'Send me a link');
  const element = make(
    'form',
    'chmail',
    make(
      'p',
      '',
      ...(signsInWithName() ? ['You haven’t added an email yet.'] : ['Your email now is ', bold(state.email)]),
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
          ? ['Type your password too, so we know it’s you.', password]
          : null;
    problem.textContent = wrong ? wrong[0] : '';
    if (wrong) {
      wrong[1].focus();
      return;
    }
    button.disabled = true;
    button.textContent = 'One moment…';
    try {
      await changeEmail(email, password.value);
      if (element.isConnected) showWaiting();
    } catch (reason) {
      problem.textContent = explain(reason);
    }
    button.disabled = false;
    button.textContent = 'Send me a link';
  };
  return [element, close('Cancel')];
}

function showWaiting() {
  waiting = make(
    'div',
    '',
    make('p', '', 'We’ve sent a link to ', bold(newEmail()), '. Tap it to finish changing your email.'),
    make('p', '', 'Until then, you still sign in with the old one.'),
    make(
      'p',
      'hint',
      'Can’t see it? Look in your spam folder. Nothing’s sent if that email already has another account.',
    ),
  );
  const startOver = makeButton('Send it again, or use a different email', '', () => {
    keepOldEmail();
    setSheetContent(form());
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
      setSheetContent([make('p', '', 'Your email is now ', bold(email), '. Your password is the same.'), close('OK')]);
    }
  });
}
