// The daily leaderboard, on the daily's result page and on Friends.
import { leaderboard } from '../../account/leaderboard.js';
import { byLength, ordinal, plural } from '../../core/text.js';
import { pointsFor } from '../../core/words.js';
import { dateKey, dayBefore } from '../../game/daily.js';
import { state } from '../../state/store.js';
import { $, labelled, make, makeButton } from '../dom.js';
import { easeHeight, glide } from '../glide.js';
import { accountBadge, accountLook } from '../playerColours.js';
import { fitHighlight, watchHighlight } from '../segments.js';
import { letScroll, rowsChanged } from '../scrollBox.js';
import { closeSheet, openSheet } from '../sheet.js';
import { tappable } from '../wordParts.js';

const MOST_EMPTY_ROWS = 6;
const ARRIVING_TAKES = 1500;
let dayShown = '';
let actions = {};
export const forgetLeaderboardDay = () => {
  dayShown = '';
};
/** @param {{ playDaily: () => void, createAccount: () => void }} whatToDo */
export const setUpLeaderboard = whatToDo => {
  actions = whatToDo;
};

/** Draws it in `box`: the result page's by default, which only shows for a daily. */
export function drawLeaderboard(box = $('board')) {
  const isOnFriends = box.id === 'fboard';
  box.hidden = !isOnFriends && !state.dailyDate;
  if (box.hidden) return;
  const today = isOnFriends ? dateKey() : state.dailyDate;
  const yesterday = dayBefore(today);
  if (dayShown !== today && dayShown !== yesterday) dayShown = today;
  if (!state.accountId) {
    box.replaceChildren(
      make('h2', '', 'How did your friends do?'),
      make('p', '', 'Create an account to see everyone’s scores and words each day.'),
      makeButton('Create account', 'wide', actions.createAccount),
    );
    return;
  }
  const parts = keepParts(box, today, yesterday, isOnFriends);
  for (const tab of parts.tabs.children) tab.setAttribute('aria-pressed', tab.dataset.k === dayShown);
  fitHighlight(parts.tabs);
  drawDay(parts, dayShown === today);
}

/** The heading and tabs stay put between redraws, or the highlight couldn't slide. */
function keepParts(box, today, yesterday, isOnFriends) {
  if (box.parts && box.parts.today === today && box.parts.frame.parentNode === box) return box.parts;
  const tabs = make('div', 'tabs');
  const list = make('div');
  const frame = make('div', 'bw', list);
  letScroll(list);
  for (const [day, text] of [
    [yesterday, 'Yesterday'],
    [today, 'Today'],
  ]) {
    const tab = makeButton(text, '', () => {
      if (dayShown === day) return;
      const oldHeight = frame.offsetHeight;
      dayShown = day;
      box.parts.isLoading = false; // the other day's rows slide in from the side instead
      list.className = '';
      drawLeaderboard(box);
      glide(frame, oldHeight, day === today ? 1 : -1);
    });
    tab.dataset.k = day;
    tabs.append(tab);
  }
  watchHighlight(tabs);
  box.replaceChildren(
    make('div', 'bh', make('b', '', isOnFriends ? 'Daily challenge leaderboard' : 'Leaderboard'), tabs),
    frame,
  );
  return (box.parts = { today, tabs, frame, list });
}

function drawDay(parts, isToday) {
  if (!state.days[dayShown]) {
    show(
      parts,
      isToday
        ? [
            make('p', '', 'Play today’s challenge to see how everyone did.'),
            makeButton('Play now', 'wide', actions.playDaily),
          ]
        : [make('p', '', 'You didn’t play yesterday, so you can’t see that one.')],
    );
    return;
  }
  const { rows, problem } = leaderboard(dayShown);
  // The page is drawn again whenever stats finish saving. If the scores and everyone's looks are the same, leave them be.
  const picture =
    rows && JSON.stringify([dayShown, rows.map(row => [row, accountLook(row.id)]), state.settings.borders]);
  if (picture && picture === parts.picture) return;
  if (!rows) {
    if (problem) show(parts, [make('p', '', problem)]);
    else showLoading(parts);
    return;
  }
  const played = rows
    .filter(({ score }) => score !== undefined)
    .sort((a, b) => b.score - a.score || b.words.length - a.words.length);
  const missing = rows.filter(({ id, score }) => score === undefined && id !== state.accountId).map(({ name }) => name);
  show(
    parts,
    [
      ...played.map(row => drawRow(row, 1 + played.filter(({ score }) => score > row.score).length)),
      ...(missing.length
        ? [make('p', '', `${isToday ? 'Not played yet: ' : 'Didn’t play: '}${missing.join(', ')}`)]
        : []),
    ],
    picture,
  );
}

/** Empty rows, about as many as there will be, so the page doesn't jump when the scores arrive. */
function showLoading(parts) {
  if (parts.isLoading) return;
  parts.isLoading = true;
  parts.picture = '';
  const rows = Math.min(MOST_EMPTY_ROWS, 1 + Object.keys(state.friends).length);
  parts.list.className = 'waiting';
  parts.list.replaceChildren(labelled(make('div'), 'Loading'), ...Array.from({ length: rows }, () => make('div', 'r')));
  rowsChanged(parts.list);
}

/** Swaps the list. If it was loading, each row's contents rise into the empty rows, one after another. */
function show(parts, content, picture = '') {
  const { frame, list, isLoading } = parts;
  const oldHeight = frame.offsetHeight;
  list.className = isLoading ? 'arriving' : '';
  content.forEach((row, i) => row.style.setProperty('--row', i));
  list.replaceChildren(...content);
  parts.isLoading = false;
  parts.picture = picture;
  list.scrollTop = 0;
  rowsChanged(list);
  if (!isLoading) return;
  if (oldHeight) easeHeight(frame, oldHeight);
  setTimeout(() => list.classList.remove('arriving'), ARRIVING_TAKES); // or it would play again on coming back to the page
}

function drawRow({ id, name, score, words }, place) {
  const isMe = id === state.accountId;
  const row = makeButton('', `r${isMe ? ' mine' : ''}`, () => openWords({ name, score, words }, isMe));
  row.append(
    make('span', 'k', ordinal(place)),
    accountBadge(id, name),
    make('span', 'n', isMe ? 'You' : name),
    make('small', '', plural(words.length, 'word')),
    make('span', 'p', score),
  );
  return row;
}

/** Someone's words for the day, with the ones you missed in bright blue. */
function openWords({ name, score, words }, isMe) {
  const mine = new Set(state.days[dayShown]?.w || []);
  const isMissed = word => !isMe && !mine.has(word);
  const list = [...words].sort(byLength);
  openSheet(isMe ? 'Your words' : `${name}’s words`, [
    make(
      'p',
      '',
      `${plural(score, 'point')} from ${plural(list.length, 'word')}.${list.some(isMissed) ? ' The bright blue ones are words you missed.' : ''}`,
    ),
    make(
      'div',
      'chips',
      ...list.map(word => tappable(make('span', isMissed(word) ? 'me' : '', `${word} +${pointsFor(word)}`), word)),
    ),
    makeButton('Close', '', closeSheet),
  ]);
}
