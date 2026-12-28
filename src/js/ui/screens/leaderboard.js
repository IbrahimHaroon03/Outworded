// The daily leaderboard, on the daily's result page and on Friends.
import { leaderboard } from '../../account/leaderboard.js';
import { byLength, ordinal, plural } from '../../core/text.js';
import { pointsFor } from '../../core/words.js';
import { dateKey, dayBefore } from '../../game/daily.js';
import { state } from '../../state/store.js';
import { $, make, makeButton } from '../dom.js';
import { glide } from '../glide.js';
import { accountBadge } from '../playerColours.js';
import { fitHighlight, watchHighlight } from '../segments.js';
import { closeSheet, openSheet } from '../sheet.js';
import { tappable } from '../wordParts.js';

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
  for (const [day, text] of [
    [yesterday, 'Yesterday'],
    [today, 'Today'],
  ]) {
    const tab = makeButton(text, '', () => {
      if (dayShown === day) return;
      const oldHeight = frame.offsetHeight;
      dayShown = day;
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
  if (!rows) {
    show(parts, [make('p', '', problem || 'Loading…')], !problem);
    return;
  }
  const played = rows
    .filter(({ score }) => score !== undefined)
    .sort((a, b) => b.score - a.score || b.words.length - a.words.length);
  const missing = rows.filter(({ id, score }) => score === undefined && id !== state.accountId).map(({ name }) => name);
  show(parts, [
    ...played.map(row => drawRow(row, 1 + played.filter(({ score }) => score > row.score).length)),
    ...(missing.length
      ? [make('p', '', `${isToday ? 'Not played yet: ' : 'Didn’t play: '}${missing.join(', ')}`)]
      : []),
  ]);
}

/** Swaps the list. When scores take the place of "Loading…" the box eases to its new height. */
function show(parts, content, isLoading = false) {
  const { frame, list } = parts;
  const oldHeight = frame.offsetHeight;
  const wasLoading = parts.isLoading;
  list.replaceChildren(...content);
  parts.isLoading = isLoading;
  if (wasLoading && !isLoading && oldHeight) glide(frame, oldHeight, 0);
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
