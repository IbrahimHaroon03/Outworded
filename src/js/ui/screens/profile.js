// The Profile page: creating an account, signing in and out, and changing or deleting it.
import {
  changeUsername,
  deleteAccount,
  finishOpening,
  openAccount,
  signOut,
  startAgain,
} from '../../account/account.js';
import { hasBadName, NAME_NOT_ALLOWED } from '../../core/badWords.js';
import { explain, hasUsername, isUsername, USERNAME_DOMAIN } from '../../account/firebase.js';
import { isSyncing, syncProblem } from '../../account/sync.js';
import { settingName } from '../../state/savedNames.js';
import { levelFor } from '../../core/looks.js';
import { myLook, myXp } from '../../state/levels.js';
import { newItems } from '../../state/owned.js';
import { redraw } from '../../state/redraw.js';
import { save, state } from '../../state/store.js';
import { $, make, makeButton, scrollToTop } from '../dom.js';
import { levelProgress } from '../levelCard.js';
import { showVibration } from '../mySettings.js';
import { accountBadge, titleTag } from '../playerColours.js';
import { showChoices } from '../segments.js';
import { closeSheet, openSheet } from '../sheet.js';
import {
  areAchievementsOpen,
  drawAchievements,
  forgetAchievements,
  openAchievements,
  rewardsWaiting,
} from './achievements.js';
import { forgetCustomise, isCustomising, openCustomise, setUpCustomise } from './customise.js';

const SHORTEST_PASSWORD = 8;
const JUST_NOW = 9e4;
let isCreating = true; // the form is for a new account, not signing in

export function drawProfile() {
  const isSignedIn = !!state.accountId;
  showVibration();
  showChoices('#account .mine', ({ k }) => state.settings[settingName(k)]);
  $('acend').hidden = $('acin').hidden = !isSignedIn;
  $('acout').hidden = isSignedIn;
  if (!isSignedIn) {
    forgetCustomise();
    forgetAchievements();
  }
  const isCovered = isCustomising() || areAchievementsOpen(); // another page is over this one
  $('pick').hidden = !isCustomising();
  $('achs').hidden = !areAchievementsOpen();
  if (areAchievementsOpen()) drawAchievements();
  $('ach').hidden = isCovered;
  document.querySelector('#account .mine').hidden = isCovered;
  if (!isSignedIn) {
    drawForm();
    return;
  }
  if (isCovered) $('acend').hidden = $('acin').hidden = true;
  drawMyLevel();
  $('acwho').textContent = state.name;
  $('acmail2').textContent = hasUsername() ? '' : state.email;
  $('acsync').textContent =
    syncProblem ||
    (isSyncing() && !state.syncedAt ? 'Saving your stats…' : state.syncedAt ? `Stats saved ${whenSaved()}` : '');
}
function drawMyLevel() {
  const progress = levelFor(myXp());
  $('meface').replaceChildren(accountBadge(state.accountId, state.name));
  $('melvl').textContent = `Lvl ${progress.level}`;
  const { title } = myLook();
  $('metitle').replaceChildren(...(title ? [titleTag(title)] : []));
  $('mexp').replaceChildren(...levelProgress(progress));
  showNumber('acach', 'Achievements', rewardsWaiting(), 'to claim');
  showNumber('cust', 'Customise', newItems().length, 'new');
}
/** On a button, how many things are waiting behind it. */
function showNumber(id, name, number, what) {
  const badge = $(id).lastChild;
  badge.hidden = !number;
  badge.textContent = number;
  $(id).setAttribute('aria-label', number ? `${name}, ${number} ${what}` : name);
}
const whenSaved = () =>
  Date.now() - state.syncedAt < JUST_NOW
    ? 'just now'
    : new Date(state.syncedAt).toLocaleString('en-GB', {
        day: 'numeric',
        month: 'long',
        hour: 'numeric',
        minute: '2-digit',
      });

function drawForm() {
  $('tnew').setAttribute('aria-pressed', isCreating);
  $('tin').setAttribute('aria-pressed', !isCreating);
  $('unhint').hidden = $('achint').hidden = $('ac2b').hidden = !isCreating;
  $('acforgot').hidden = isCreating;
  $('acpass').autocomplete = isCreating ? 'new-password' : 'current-password';
  if (!$('acgo').disabled) $('acgo').textContent = isCreating ? 'Create account' : 'Sign in';
}
export const chooseForm = creating => {
  isCreating = creating;
};
/** Shows what went wrong under the form, or clears it. */
export function showFormMessage(text) {
  $('acerr').textContent = text;
  $('acerr').className = '';
}
function switchForm(creating) {
  chooseForm(creating);
  showFormMessage('');
  drawProfile();
}

function showPasswords(isShown) {
  for (const id of ['acpass', 'acpass2']) $(id).type = isShown ? 'text' : 'password';
  $('acshow').textContent = isShown ? 'Hide' : 'Show';
  $('acshow').setAttribute('aria-pressed', isShown);
}

/** Says whether the two passwords match, once the second is as long as the first, so it doesn't nag while you're still typing. */
function comparePasswords(isFinished) {
  const first = $('acpass').value;
  const second = $('acpass2').value;
  const isSame = first === second;
  const isStillTyping = !isSame && !isFinished && second.length < first.length && first.startsWith(second);
  $('acmatch').textContent = !second || isStillTyping ? '' : isSame ? 'Passwords match' : 'Passwords don’t match';
  $('acmatch').className = isSame ? 'good' : 'bad';
}

/** What's wrong with the form, as [message, the box to fix], or null. */
function problemWith(name, password, usesEmail) {
  if (!usesEmail && !isUsername(name)) {
    return [
      isCreating
        ? 'Pick a username with 3 to 16 letters or numbers, and no spaces.'
        : 'That doesn’t look like a username. Check the spelling.',
      'acname',
    ];
  }
  if (isCreating && hasBadName(name)) return [NAME_NOT_ALLOWED, 'acname'];
  if (isCreating && password.length < SHORTEST_PASSWORD) {
    return ['Your password needs at least 8 characters.', 'acpass'];
  }
  if (isCreating && password !== $('acpass2').value) {
    comparePasswords(true);
    return ['The two passwords don’t match.', 'acpass2'];
  }
  return null;
}

async function submitForm(event) {
  event.preventDefault();
  const name = $('acname').value.trim();
  const password = $('acpass').value;
  const button = $('acgo');
  const problem = problemWith(name, password, !isCreating && name.includes('@'));
  if (problem) {
    showFormMessage(problem[0]);
    $(problem[1]).focus();
    return;
  }
  showFormMessage('');
  button.disabled = true;
  button.textContent = 'One moment…';
  try {
    await openAccount({ name, password, isNew: isCreating });
    $('acpass').value = $('acpass2').value = '';
    comparePasswords();
    showPasswords(false);
    await finishOpening(name);
    $('acname').value = '';
    $('name').value = state.name;
    save();
  } catch (wrong) {
    showFormMessage(explain(wrong));
  }
  button.disabled = false;
  redraw();
  if (state.accountId) scrollToTop();
}

// ---------- the panels ----------
const redText = () => {
  const line = make('p');
  line.style.color = '#ff8fa0';
  return line;
};
const cancel = () => makeButton('Cancel', '', closeSheet);

function openRename() {
  const box = make('input');
  const problem = redText();
  Object.assign(box, {
    maxLength: 16,
    autocapitalize: 'off',
    autocomplete: 'off',
    spellcheck: false,
    value: hasUsername() ? state.name : '',
  });
  box.setAttribute('aria-label', 'New username');
  problem.setAttribute('role', 'alert');
  const button = makeButton('Save', 'go', async () => {
    button.disabled = true;
    button.textContent = 'Checking…';
    problem.textContent = '';
    try {
      await changeUsername(box.value.trim());
      $('name').value = state.name;
      closeSheet();
      drawProfile();
    } catch (wrong) {
      problem.textContent = wrong.say || explain(wrong);
    }
    button.disabled = false;
    button.textContent = 'Save';
  });
  box.onkeydown = ({ key }) => {
    if (key === 'Enter') button.click();
  };
  const signsInWithName = state.email.endsWith(USERNAME_DOMAIN);
  openSheet('Change username', [
    make(
      'p',
      '',
      signsInWithName
        ? 'You’ll use the new one to sign in. Your password stays the same.'
        : 'This is the name your friends will see and use to add you. Keep signing in with your email.',
    ),
    box,
    problem,
    button,
    cancel(),
  ]);
  box.focus();
}

const openForgotten = () =>
  openSheet('Forgotten your password?', [
    make('p', '', 'We don’t have your email, so we can’t send you a new one.'),
    make(
      'p',
      '',
      'If you’re still signed in on another phone, open Profile there, tap Sign out, and choose “New account, keep my stats”.',
    ),
    make('p', '', 'If not, you’ll need to make a new account.'),
    makeButton('OK', '', closeSheet),
  ]);

const openSignOut = () =>
  openSheet('Sign out?', [
    make(
      'p',
      '',
      'You’ll need your username and password to get back in. There’s no way to reset a password, so make sure you know it.',
    ),
    makeButton('Sign out', 'end', () => {
      closeSheet();
      signOutNow();
    }),
    makeButton('New account, keep my stats', '', () => {
      closeSheet();
      openStartAgain();
    }),
    cancel(),
  ]);
async function signOutNow() {
  const button = $('acsignout');
  button.disabled = true;
  button.textContent = 'Saving your stats…';
  const isSignedOut = await signOut();
  button.disabled = false;
  button.textContent = 'Sign out';
  if (isSignedOut) {
    goHome();
    return;
  }
  openSheet('Your stats aren’t saved yet', [
    make('p', '', syncProblem),
    make('p', '', 'Signing out now would lose anything new from this phone, so try again in a moment.'),
    makeButton('OK', '', closeSheet),
  ]);
}
function goHome() {
  state.view = 'home';
  save();
  redraw();
  scrollToTop();
}

let openTab = () => {};
const openStartAgain = () =>
  openSheet('Start a new account?', [
    make(
      'p',
      '',
      'Use this if you’ve forgotten your password. Your stats stay on this phone and move to the new account. You’ll need a new username, as the old one stays taken, and you’ll have to add your friends again.',
    ),
    makeButton('Carry on', 'end', async () => {
      closeSheet();
      await startAgain();
      chooseForm(true);
      openTab('account');
    }),
    cancel(),
  ]);

function openDelete() {
  const box = make('input');
  const problem = redText();
  Object.assign(box, { type: 'password', autocomplete: 'current-password' });
  box.setAttribute('aria-label', 'Password');
  const button = makeButton('Delete my account', 'end', async () => {
    if (!box.value) {
      problem.textContent = 'Type your password first.';
      return;
    }
    button.disabled = true;
    try {
      await deleteAccount(box.value);
      state.view = 'home';
      save();
      closeSheet();
      redraw();
      scrollToTop();
    } catch (wrong) {
      problem.textContent = explain(wrong);
      button.disabled = false;
    }
  });
  openSheet('Delete your account?', [
    make(
      'p',
      '',
      'This removes your account, your friends list and your daily scores for good. Your stats stay on this phone. Your username will be free for someone else. Type your password to confirm.',
    ),
    box,
    problem,
    button,
    cancel(),
  ]);
}

/**
 * @param {(tab: string) => void} go  opens a page from the bottom bar
 * @param {(category: string) => void} openShopAt  opens the shop on one kind of thing
 */
export function setUpProfile(go, openShopAt) {
  openTab = go;
  $('tnew').onclick = () => switchForm(true);
  $('tin').onclick = () => switchForm(false);
  $('acshow').onclick = () => showPasswords($('acpass').type === 'password');
  $('acpass').oninput = $('acpass2').oninput = () => comparePasswords();
  $('acpass2').onblur = () => comparePasswords(true);
  $('acform').onsubmit = submitForm;
  $('acren').onclick = openRename;
  $('acach').onclick = () => openAchievements(drawProfile);
  $('cust').onclick = () => openCustomise(drawProfile);
  setUpCustomise(openShopAt);
  $('acforgot').onclick = openForgotten;
  $('acsignout').onclick = openSignOut;
  $('acdel').onclick = openDelete;
}
