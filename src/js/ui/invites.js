// The two panels for invites: picking friends to ask, and being asked.
import { askByUsername } from '../account/friends.js';
import { MODE_NAMES } from '../config.js';
import { twoDigits } from '../core/text.js';
import { statusOfFriend } from '../net/presence.js';
import { state } from '../state/store.js';
import { labelled, make, makeButton } from './dom.js';
import { STATUS_WORDS } from './friendStatus.js';
import { accountBadge } from './playerColours.js';
import { lobbyMode, settingChips } from './screens/lobby.js';
import { isSheetOpen, openSheet } from './sheet.js';

const SHARE_ICON =
  '<svg viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 19V4M9 9l6-6 6 6M6 15v10h18V15"/></svg>';

let list = null; // the open list: { element, rows, actions }
export const isListOpen = () => !!list && isSheetOpen() && list.element.isConnected;

/** @param {{ statusOf, invite, cancel, share }} actions  see app/invites.js */
export function openInviteList(actions) {
  const element = make('div');
  const friends = Object.entries(state.friends).sort((a, b) => a[1].localeCompare(b[1]));
  list = {
    element,
    actions,
    rows: friends.map(([id, name]) => ({ id, name, element: make('div', 'iv'), shown: null })),
  };
  element.append(...list.rows.map(row => row.element));
  updateInviteList();
  openSheet('Invite friends', [element, linkButton(actions.share)]);
}

function linkButton(share) {
  const button = makeButton('', 'sharelink', () => share(button));
  button.innerHTML = `${SHARE_ICON}<span>Send a link instead</span>`;
  return make('div', '', button);
}

/** For someone with no friends to pick from: how to change that, and the link. */
export function openNoFriends(share) {
  if (!state.accountId) {
    openSheet('Invite friends', [
      make('p', '', 'Create an account and add friends to invite them straight from here.'),
      linkButton(share),
    ]);
    return;
  }
  const input = Object.assign(make('input'), { maxLength: 16, placeholder: 'Their username', autocomplete: 'off' });
  for (const name of ['autocapitalize', 'autocorrect', 'spellcheck']) {
    input.setAttribute(name, name === 'spellcheck' ? false : 'off');
  }
  labelled(input, 'Their username');
  const add = makeButton('Add', '');
  add.type = 'submit';
  const message = make('p', 'said');
  message.setAttribute('role', 'status');
  const form = make('form', 'addone', input, add);
  form.onsubmit = async event => {
    event.preventDefault();
    add.disabled = true;
    message.textContent = 'Looking…';
    const { worked, say } = await askByUsername(input.value);
    message.textContent = say;
    if (worked) input.value = '';
    add.disabled = false;
  };
  openSheet('Invite friends', [
    make('p', '', 'You haven’t added any friends yet. Add one and you can invite them straight from here.'),
    form,
    message,
    linkButton(share),
  ]);
}

const WORDS = {
  here: 'In the lobby',
  yes: 'Joining…',
  no: 'Can’t play right now',
  dnd: STATUS_WORDS.dnd,
  none: 'No answer',
};
/** Puts every row right. The words change in place, so a button isn't replaced while it's being tapped. */
export function updateInviteList() {
  if (!list) return;
  const { statusOf, invite, cancel } = list.actions;
  for (const row of list.rows) {
    const { id, name } = row;
    const { status, left, wait, canAsk } = statusOf(id);
    const isBusy = status === 'busy';
    const online = isBusy ? 'playing' : status ? '' : statusOfFriend(id);
    const button = status === 'waiting' ? 'Cancel' : !canAsk || online === 'dnd' ? '' : status ? 'Try again' : 'Invite';
    const shown = `${status} ${button}`;
    if (row.shown !== shown) {
      row.shown = shown;
      row.words = make('small', status);
      const note = isBusy ? make('small', 'after', 'They’ll see your invite after') : '';
      const action = button === 'Cancel' ? cancel : invite;
      const element = makeButton(button, button === 'Cancel' ? 'off' : '', () => action(id));
      labelled(element, button === 'Cancel' ? `Cancel ${name}’s invite` : `Invite ${name}`);
      row.element.replaceChildren(
        ...[accountBadge(id, name), make('div', '', make('b', '', name), row.words, note), button && element].filter(
          Boolean,
        ),
      );
    }
    const className = (!isBusy && status) || `isn ${online || 'checking'}`;
    if (row.words.className !== className) row.words.className = className;
    const words =
      status === 'waiting'
        ? `Waiting, ${clock(left)} left`
        : wait
          ? `Can’t play. Ask again in ${Math.ceil(wait / 1000)}s`
          : status && !isBusy
            ? WORDS[status]
            : STATUS_WORDS[online];
    if (row.words.textContent !== words) row.words.textContent = words;
  }
}
function clock(milliseconds) {
  const seconds = Math.ceil(milliseconds / 1000);
  return `${Math.floor(seconds / 60)}:${twoDigits(seconds % 60)}`;
}

/** Asks if they want to join. `timeLeft` is from 1 down to 0. Gives { isOpen, setTimeLeft }. */
export function showInvitation({ from, settings, timeLeft, join, refuse }) {
  const name = state.friends[from];
  const mode = lobbyMode(settings);
  const modeChip = make('span', 'mode', MODE_NAMES[mode]);
  modeChip.style.background = document.querySelector(`.ms [data-v="${mode}"]`).style.getPropertyValue('--k');
  const bar = make('i');
  const setTimeLeft = share => {
    bar.style.width = `${share * 100}%`;
  };
  setTimeLeft(timeLeft);
  const content = make(
    'div',
    'asked',
    accountBadge(from, name),
    make('div', 'chips', modeChip, ...settingChips(settings).map(text => make('span', '', text))),
    make('div', 'timeleft', bar),
    make('div', 'two', makeButton('Not now', 'off', refuse), makeButton('Join', 'yes', join)),
  );
  openSheet(`${name} wants to play`, [content]);
  return {
    isOpen: () => isSheetOpen() && content.isConnected,
    setTimeLeft,
  };
}
