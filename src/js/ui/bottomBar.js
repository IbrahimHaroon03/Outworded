// The bar at the bottom: Home, Stats, Friends, Shop and Profile.
import { plural } from '../core/text.js';
import { state } from '../state/store.js';
import { $ } from './dom.js';

export const TABS = ['home', 'stats', 'friends', 'shop', 'account'];
const TEXT_BOXES = 'input:not([type=range]),textarea';

/** @param {(tab: string) => void} openTab */
export function setUpBottomBar(openTab) {
  $('nav').onclick = event => {
    const button = event.target.closest('button');
    if (button) openTab(button.dataset.t);
  };
  // The bar would sit on top of the keyboard, so it steps aside while someone is typing. It comes back just after the tap that
  // ended the typing, or it would catch that tap.
  const isTyping = element => element?.matches?.(TEXT_BOXES);
  addEventListener('focusin', event => {
    if (isTyping(event.target)) document.body.classList.add('typing');
  });
  addEventListener('focusout', () =>
    setTimeout(() => {
      if (!isTyping(document.activeElement)) document.body.classList.remove('typing');
    }, 350),
  );
}
export const isTyping = () => document.body.classList.contains('typing');

/** Shows the bar on the main pages, with the open one lit. */
export function drawBottomBar() {
  const isTab = TABS.includes(state.view);
  $('nav').hidden = !isTab;
  document.body.classList.toggle('hasnav', isTab);
  lightTab(state.view);
}
export function lightTab(tab) {
  for (const button of $('nav').children) {
    if (button.dataset.t === tab) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
}

/** The red number on Friends: requests waiting for an answer. */
export function drawRequestBadge() {
  const waiting = state.accountId ? Object.keys(state.friendRequests).length : 0;
  const badge = $('fbadge');
  badge.hidden = !waiting;
  badge.textContent = waiting;
  badge.closest('button').setAttribute('aria-label', waiting ? `Friends, ${plural(waiting, 'request')}` : 'Friends');
}
