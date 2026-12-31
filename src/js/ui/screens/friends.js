// The Friends page: the leaderboard, your friends, requests, and people you've played with lately.
import { hasUsername } from '../../account/firebase.js';
import {
  acceptRequest,
  askByUsername,
  askToBeFriends,
  cancelRequest,
  loadFriendLooks,
  loadFriendStats,
  rejectRequest,
  removeFriend,
} from '../../account/friends.js';
import { HOME_URL } from '../../config.js';
import { timeAgo } from '../../core/text.js';
import { state } from '../../state/store.js';
import { $, labelled, make, makeButton, scrollToTop } from '../dom.js';
import { showStatuses, statusLine } from '../friendStatus.js';
import { accountBadge, accountLook, titleTag } from '../playerColours.js';
import { letScroll, rowsChanged } from '../scrollBox.js';
import { shareText } from '../share.js';
import { closeSheet, openSheet } from '../sheet.js';
import { drawLeaderboard } from './leaderboard.js';
import { drawVersus } from './versus.js';

const icon = shapes =>
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes}</svg>`;
const COMPARE = icon('<path stroke-width="3" d="M5 20v-7M12 20V4M19 20v-11"/>');
const BIN = icon('<path stroke-width="2.3" d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>');
let openFriend = '';
let scrollBefore = 0; // the friend whose stats are open beside yours

/** The line of text about the last thing you did here. */
export const showFriendsMessage = text => {
  $('fmsg').textContent = text;
};
export const closeFriendStats = () => {
  openFriend = '';
};

export function drawFriends() {
  if (openFriend && !state.friends[openFriend]) openFriend = '';
  const isSignedIn = !!state.accountId;
  const isComparing = isSignedIn && !!openFriend;
  $('fone').hidden = !isComparing;
  $('fh').hidden = isComparing;
  $('fout').hidden = isSignedIn;
  $('fin2').hidden = !isSignedIn || isComparing;
  if (!isSignedIn) return;
  loadFriendLooks();
  if (isComparing) {
    drawVersus(openFriend, goBackToFriends);
    return;
  }

  drawLeaderboard($('fboard'));
  const requests = byName(state.friendRequests);
  const friends = byName(state.friends);
  const sent = byName(state.sentRequests);
  $('freq').hidden = !requests.length;
  fill(
    'freqs',
    ...requests.map(([id, name]) =>
      personRow(
        id,
        withTime(name, state.requestTimes[id]),
        make(
          'div',
          'ways',
          actionButton('Accept', 'yes', () => acceptRequest(id), `Accept ${name}`),
          actionButton('Reject', '', () => rejectRequest(id), `Reject ${name}`),
        ),
      ),
    ),
  );
  fill('frl', ...(friends.length ? friends.map(friendRow) : [make('p', '', 'No friends yet.')]));
  fill(
    'fsent',
    ...sent.map(([id, name]) =>
      personRow(
        id,
        withTime(`${name} hasn’t replied yet`, state.sentTimes[id]),
        actionButton('Cancel', '', () => cancelRequest(id), `Cancel request to ${name}`),
      ),
    ),
  );
  drawRecent();
}
const LISTS = ['frl', 'freqs', 'frecs', 'fsent'];
function fill(id, ...rows) {
  $(id).replaceChildren(...rows);
  rowsChanged($(id));
}
const byName = people => Object.entries(people).sort((a, b) => a[1].localeCompare(b[1]));

/** @param {string | HTMLElement} name  the name, or withTime() */
const personRow = (id, name, ...buttons) =>
  make(
    'div',
    'fr',
    accountBadge(id, name.dataset?.name || name),
    name.dataset ? name : make('b', '', name),
    ...buttons,
  );
/** Words with when the request was sent underneath, if that's known. */
function withTime(words, time) {
  const element = make('div', 'nlv', make('b', '', words));
  element.dataset.name = words;
  if (time) {
    const small = make('small', '', '');
    small.dataset.since = time;
    element.append(small);
    fillTime(small);
  }
  return element;
}
const fillTime = small => {
  small.textContent = `Sent ${timeAgo(+small.dataset.since)}`;
};
/** Keeps who's online and the times right while the page is open, without drawing it all again. */
export function refreshFriends() {
  if (!state.accountId) return;
  showStatuses();
  for (const small of document.querySelectorAll('#friends [data-since]')) fillTime(small);
}
/** A button that can't be tapped twice while it's working. */
function actionButton(text, className, action, label) {
  const button = makeButton(text, className, async () => {
    button.disabled = true;
    await action();
  });
  return labelled(button, label);
}

function friendRow([id, name]) {
  const open = labelled(
    makeButton('', 'open', () => openStats(id)),
    `See ${name}’s stats`,
  );
  const look = accountLook(id);
  const words = make('div', 'nlv', make('b', '', name));
  const under = make('div', 'under', statusLine(id));
  if (look) under.prepend(make('small', 'lvl', `Lvl ${look.level}`));
  if (look?.title) words.append(titleTag(look.title));
  words.append(under);
  open.append(accountBadge(id, name), words);
  return make(
    'div',
    'fr',
    open,
    iconButton(COMPARE, 'cmp', () => openStats(id), `Compare stats with ${name}`),
    iconButton(BIN, 'rm', () => askToRemove(id, name), `Remove ${name}`),
  );
}
function iconButton(picture, className, action, label) {
  const button = labelled(makeButton('', className, action), label);
  button.innerHTML = picture;
  return button;
}
const askToRemove = (id, name) =>
  openSheet(`Remove ${name}?`, [
    make('p', '', 'You won’t see each other’s daily scores any more.'),
    makeButton('Remove friend', 'end', () => {
      closeSheet();
      removeFriend(id);
    }),
    makeButton('Cancel', '', closeSheet),
  ]);

function drawRecent() {
  const people = state.recentPlayers.filter(({ id }) => !state.friends[id] && !state.friendRequests[id]);
  $('frec').hidden = !people.length;
  fill(
    'frecs',
    ...people.map(({ id, n: name }) =>
      personRow(
        id,
        name,
        state.sentRequests[id]
          ? make('small', '', 'Request sent')
          : actionButton('Add', '', () => addFriend(id, name), `Add ${name}`),
      ),
    ),
  );
}

async function addFriend(id, name) {
  showFriendsMessage((await askToBeFriends(id, name)).say);
}

async function addByName(event) {
  event.preventDefault();
  showFriendsMessage('Looking…');
  const { worked, say } = await askByUsername($('fin').value);
  showFriendsMessage(say);
  if (worked) $('fin').value = '';
}

// ---------- one friend's stats beside yours ----------
async function openStats(id) {
  openFriend = id;
  scrollBefore = scrollY;
  drawFriends();
  scrollToTop();
  await loadFriendStats(id);
  if (openFriend === id && state.view === 'friends') drawFriends();
}
export const isComparingFriend = () => !!openFriend;
export function goBackToFriends() {
  openFriend = '';
  drawFriends();
  scrollTo(0, scrollBefore);
}

/** @param {() => void} createAccount  opens Profile, ready to make an account */
export function setUpFriends(createAccount) {
  $('fgo').onclick = createAccount;
  $('addf').onsubmit = addByName;
  for (const id of LISTS) letScroll($(id));
  $('fshare').onclick = ({ target }) =>
    shareText(
      target,
      hasUsername()
        ? `Play Outworded with me! Make an account and add me as a friend. My username is ${state.name}. ${HOME_URL}`
        : `Add me on Outworded! My friend code is ${state.friendCode}. ${HOME_URL}`,
    );
}
