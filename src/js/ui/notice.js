// A short message that drops in at the top of the page for a few seconds, such as one about a friend.
import { state } from '../state/store.js';
import { $, make, replayClass } from './dom.js';
import { accountBadge } from './playerColours.js';

const LASTS = 4000;
let timer = 0;

export const showNotice = (friend, text, lasts) =>
  showMessage([accountBadge(friend, state.friends[friend]), make('span', '', text)], () => {}, lasts);

/** @param {HTMLElement[]} content  @param {() => void} whenTapped */
export function showMessage(content, whenTapped, lasts = LASTS) {
  const notice = $('notice');
  notice.replaceChildren(...content);
  notice.hidden = false;
  notice.onclick = () => {
    hide();
    whenTapped();
  };
  replayClass(notice, 'in');
  clearTimeout(timer);
  timer = setTimeout(hide, lasts);
}
const hide = () => {
  $('notice').hidden = true;
};
