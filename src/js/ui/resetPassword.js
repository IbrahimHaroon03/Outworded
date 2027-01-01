// "Forgot your password?": a panel that sends a link for choosing a new one.
import { isEmail, sendReset } from '../account/email.js';
import { explain } from '../account/firebase.js';
import { make, makeButton } from './dom.js';
import { closeSheet, openSheet, setSheetContent } from './sheet.js';

/** @param {string} typed  what's in the sign-in form, in case it's their email */
export function openReset(typed) {
  const box = Object.assign(make('input'), {
    type: 'email',
    autocomplete: 'email',
    value: isEmail(typed) ? typed : '',
  });
  const problem = make('p', 'wrong');
  box.setAttribute('aria-label', 'Email');
  problem.setAttribute('role', 'alert');
  const button = makeButton('Send the link', 'go', async () => {
    const email = box.value.trim().toLowerCase();
    problem.textContent = isEmail(email) ? '' : 'That doesn’t look like an email. Check the spelling.';
    if (problem.textContent) return;
    button.disabled = true;
    try {
      await sendReset(email);
      setSheetContent([
        make(
          'p',
          '',
          'If there’s an account with ',
          make('b', '', email),
          ', we’ve sent it a link to choose a new password.',
        ),
        make('p', 'hint', 'Can’t see it? Look in your spam folder.'),
        makeButton('OK', '', closeSheet),
      ]);
    } catch (wrong) {
      problem.textContent = explain(wrong);
      button.disabled = false;
    }
  });
  box.onkeydown = ({ key }) => {
    if (key === 'Enter') button.click();
  };
  openSheet('Forgot your password?', [
    make('p', '', 'Type your email and we’ll send you a link to choose a new one.'),
    box,
    problem,
    button,
    make('p', 'hint', 'If you never added an email, there’s nowhere to send one.'),
    makeButton('Cancel', '', closeSheet),
  ]);
  box.focus();
}
