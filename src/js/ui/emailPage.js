// Covers the whole game until an account has a confirmed email or a Google account: adding one, waiting for the link to be tapped,
// and signing in again once Google has ended the old sign-in.
import { carryOnAsGuest, continueWithGoogle, finishOpening, forgetNewcomer, signIn } from '../account/account.js';
import {
  addEmail,
  addGoogle,
  checkEmail,
  EMAIL,
  getGoogleReady,
  isEmail,
  isWatchingForChange,
  newEmail,
  sendAgain,
  useAnotherEmail,
} from '../account/email.js';
import { explain, isUsername, sayInstead } from '../account/firebase.js';
import { redraw } from '../state/redraw.js';
import { save, state } from '../state/store.js';
import { $, labelled, make, makeButton } from './dom.js';
import { accountBadge } from './playerColours.js';
import { openReset } from './resetPassword.js';
import { openSignOut } from './screens/profile.js';
import { closeSheet, openSheet } from './sheet.js';

const LOOK_EVERY = 3000; // milliseconds between checks for whether the link's been tapped
const ENVELOPE =
  '<svg viewBox="0 0 30 30" aria-hidden="true"><rect x="3" y="6.500" width="24" height="17" rx="3"/><path d="M4 8.500l11 8 11-8"/></svg>';
const GOOGLE_LOGO = 'https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg'; // Google's own, as it asks for

let shown = ''; // which page is up, or ''
export const isEmailPageOpen = () => !!shown;

/** Which one this account needs, or ''. Nobody's stopped in the middle of a round. */
function needed() {
  if (!state.accountId || (!shown && state.view === 'play')) return '';
  if (state.emailState === EMAIL.SIGN_IN_AGAIN) return 'again';
  if (state.emailState !== EMAIL.NEEDED) return '';
  return state.emailPending ? 'wait' : 'add';
}

/** Shows the right page, or takes it away. */
export function drawEmailPage() {
  const page = needed();
  if (page === shown) return;
  shown = page;
  const cover = $('mailpage');
  cover.hidden = !page;
  for (const behind of [document.querySelector('main'), $('nav')]) behind.inert = !!page;
  cover.replaceChildren(...(page ? PAGES[page]() : []));
  cover.scrollTop = 0;
  if (page) getGoogleReady();
}

export const wrongText = () => {
  const line = make('p', 'wrong');
  line.setAttribute('role', 'alert');
  return line;
};
export function box(label, options) {
  const input = Object.assign(make('input'), { autocapitalize: 'off', spellcheck: false, ...options });
  input.id = `mp-${options.autocomplete}`;
  const text = make('label', '', label);
  text.htmlFor = input.id;
  return [text, input];
}
export function passwordBox(label, autocomplete = 'current-password') {
  const [text, input] = box(label, { type: 'password', autocomplete });
  const show = makeButton('Show', '', () => {
    const isShown = input.type === 'password';
    input.type = isShown ? 'text' : 'password';
    show.textContent = isShown ? 'Hide' : 'Show';
  });
  show.type = 'button';
  return [text, make('div', 'pw', input, show), input];
}
/** Puts Google's logo on a button. */
export function addGoogleLogo(button) {
  const logo = Object.assign(new Image(), { alt: '', src: GOOGLE_LOGO, onerror: () => logo.remove() });
  button.prepend(logo);
}
export function googleButton(action, problem) {
  const button = makeButton('Continue with Google', 'wide google', () => run(button, problem, action));
  button.type = 'button';
  addGoogleLogo(button);
  return button;
}
/** Runs something behind a button, saying what went wrong if it doesn't work. */
async function run(button, problem, action) {
  problem.textContent = '';
  button.disabled = true;
  try {
    await action();
    redraw();
  } catch (wrong) {
    problem.textContent = explain(wrong);
  }
  button.disabled = false;
}
/** A form whose button sends it. */
function form(send, ...parts) {
  const element = make('form', 'card', ...parts);
  element.noValidate = true;
  element.onsubmit = event => {
    event.preventDefault();
    send();
  };
  return element;
}
const linkButton = (text, action) => Object.assign(makeButton(text, 'link', action), { type: 'button' });

const PAGES = {
  add() {
    const problem = wrongText();
    const [mailLabel, mail] = box('Email', { type: 'email', autocomplete: 'email', maxLength: 120 });
    const [passwordLabel, passwordRow, password] = passwordBox('Your password now');
    if (isEmail(state.email)) mail.value = state.email;
    const button = make('button', 'go', 'Send me a link');
    const send = () => {
      const email = mail.value.trim().toLowerCase();
      const wrong = !isEmail(email)
        ? ['That doesn’t look like an email. Check the spelling.', mail]
        : !password.value
          ? ['Type your password too, so we know it’s you.', password]
          : null;
      problem.textContent = wrong ? wrong[0] : '';
      if (wrong) wrong[1].focus();
      else run(button, problem, () => addEmail(email, password.value));
    };
    return [
      make('div', 'mpface', accountBadge(state.accountId, state.name)),
      make('h1', '', 'Add your email'),
      make('p', '', 'So you can always get back into your account, even if you forget your password.'),
      make('p', 'same', 'Your stats, coins, friends and titles all stay the same.'),
      form(
        send,
        googleButton(addGoogle, problem),
        make('div', 'orline', 'or'),
        mailLabel,
        mail,
        passwordLabel,
        passwordRow,
        problem,
        button,
        linkButton('Forgot your password?', openForgottenNow),
      ),
      linkButton('Sign out', openSignOut),
    ];
  },

  wait() {
    const problem = wrongText();
    const again = makeButton('Send it again', 'wide', () =>
      run(again, problem, async () => {
        await sendAgain();
        again.textContent = 'Sent again';
      }),
    );
    const card = make(
      'div',
      'card mid',
      make('div', 'envelope'),
      make('h2', '', 'Check your email'),
      make('p', '', 'We’ve sent a link to', make('br'), make('b', '', state.emailPending)),
      make('p', '', 'Tap it and you’re in. This page will move on by itself.'),
      make(
        'p',
        'hint',
        'Can’t see it? Look in your spam folder. Nothing’s sent if that email already has another account.',
      ),
      problem,
      again,
      makeButton('Use a different email', 'wide', () => {
        useAnotherEmail();
        redraw();
      }),
    );
    card.firstChild.innerHTML = ENVELOPE;
    return [card, linkButton('Sign out', openSignOut)];
  },

  again() {
    const problem = wrongText();
    const isJustConfirmed = !!state.emailPending;
    const [mailLabel, mail] = box('Email', { type: 'text', autocomplete: 'username', maxLength: 120 });
    const [passwordLabel, passwordRow, password] = passwordBox('Password');
    mail.value = state.emailPending || newEmail() || (isEmail(state.email) ? state.email : '');
    const button = make('button', 'go', 'Sign in');
    const arrive = async action => {
      if ((await action()) === false) {
        await forgetNewcomer().catch(() => {});
        throw sayInstead('That isn’t an Outworded account yet. Sign in with the one you’ve been using.');
      }
      await finishOpening();
      save();
    };
    const send = () => {
      const typed = mail.value.trim();
      const isRight = isEmail(typed) || isUsername(typed);
      problem.textContent = isRight ? '' : 'That doesn’t look like an email. Check the spelling.';
      if (isRight) {
        const login = typed.includes('@') ? typed.toLowerCase() : typed;
        run(button, problem, () => arrive(() => signIn({ login, password: password.value })));
      }
    };
    return [
      make('div', 'mpface', accountBadge(state.accountId, state.name)),
      make('h1', '', isJustConfirmed ? 'Email confirmed' : 'Sign in again'),
      make(
        'p',
        '',
        isJustConfirmed
          ? 'Sign in with it to carry on. Your password is the same.'
          : newEmail()
            ? 'If you’ve tapped the link to change your email, sign in with the new one. Your password is the same.'
            : 'Your email or password was changed. Sign in with your email, or with Google if you added it.',
      ),
      form(
        send,
        googleButton(() => arrive(continueWithGoogle), problem),
        make('div', 'orline', 'or'),
        mailLabel,
        mail,
        passwordLabel,
        passwordRow,
        problem,
        button,
        linkButton('Forgot your password?', () => openReset(mail.value.trim())),
      ),
      linkButton('Play without an account', async () => {
        await carryOnAsGuest();
        $('name').value = state.name;
        save();
        redraw();
      }),
    ];
  },
};

/** They're still signed in, so Google can save an account whose password has been forgotten. */
const openForgottenNow = () =>
  openSheet('Forgot your password?', [
    make('p', '', 'Tap “Continue with Google” instead. It doesn’t need your password, and you’ll keep everything.'),
    make('p', '', 'If you don’t use Google, tap Sign out, then “New account, keep my stats”.'),
    makeButton('OK', '', closeSheet),
  ]);

export function setUpEmailPage() {
  const look = () => {
    if (document.hidden) return;
    if (shown === 'wait' || (isWatchingForChange() && state.view !== 'play')) checkEmail();
  };
  setInterval(look, LOOK_EVERY);
  document.addEventListener('visibilitychange', () => {
    if (newEmail() && !document.hidden && state.view !== 'play') {
      checkEmail(); // back from the email
    } else {
      look();
    }
  });
  addGoogleLogo($('acgoogle'));
  labelled($('mailpage'), 'Your account').setAttribute('role', 'dialog');
}
