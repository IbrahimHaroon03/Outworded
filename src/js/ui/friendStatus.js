// The coloured dot and word beside a friend: whether they're online.
import { statusOfFriend } from '../net/presence.js';
import { make } from './dom.js';

export const STATUS_WORDS = {
  online: 'Online',
  playing: 'In a game',
  dnd: 'Do not disturb',
  offline: 'Offline',
  '': 'Checking…',
};

/** A line that showStatuses() keeps up to date. */
export function statusLine(friend) {
  const line = make('small', 'isn');
  line.dataset.friend = friend;
  fill(line);
  return line;
}
function fill(line) {
  const status = statusOfFriend(line.dataset.friend);
  const className = `isn ${status || 'checking'}`;
  if (line.className === className && line.textContent === STATUS_WORDS[status]) return;
  line.className = className;
  line.textContent = STATUS_WORDS[status];
}
export function showStatuses() {
  for (const line of document.querySelectorAll('#friends .isn')) fill(line);
}
