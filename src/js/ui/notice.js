// A short message that drops in at the top of the page for a few seconds, with the friend it's about.
import { state } from '../state/store.js';
import { $, make, replayClass } from './dom.js';
import { accountBadge } from './playerColours.js';

const LASTS = 4000;
let timer = 0;

export function showNotice(friend, text, lasts = LASTS) {
  const notice = $('notice');
  notice.replaceChildren(accountBadge(friend, state.friends[friend]), make('span', '', text));
  notice.hidden = false;
  notice.onclick = hide;
  replayClass(notice, 'in');
  clearTimeout(timer);
  timer = setTimeout(hide, lasts);
}
const hide = () => {
  $('notice').hidden = true;
};
