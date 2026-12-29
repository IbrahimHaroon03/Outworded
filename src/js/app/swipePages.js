// Swiping left or right between the main pages. The page follows the finger, and the next one slides in once it's let go.
import { state } from '../state/store.js';
import { TABS } from '../ui/bottomBar.js';
import { $ } from '../ui/dom.js';
import { canAnimate } from '../ui/glide.js';
import { isComparingFriend } from '../ui/screens/friends.js';
import { isPicking } from '../ui/screens/picker.js';
import { isShopPageOpen } from '../ui/screens/shop.js';
import { isSheetOpen } from '../ui/sheet.js';
import { openTab } from './navigation.js';

const EDGE = 24; // the phone's own back gesture starts this close to the sides
const DECIDE_AFTER = 10; // pixels before it's clear which way a finger is going
const FAR_ENOUGH = 0.24; // of the page's width
const FAST_ENOUGH = 0.45; // pixels a millisecond
const FAST_MINIMUM = 30;
const STIFF = 0.22; // how much the page gives when there's nothing on that side
const LEAVING = { duration: 110, easing: 'ease-in' };
const RETURNING = { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' };

let swipe = null; // { x, y, page, at: how far it's moved, isSideways, moves: the last two as [x, time] }

const canSwipe = target =>
  TABS.includes(state.view) &&
  !isSheetOpen() &&
  !isPicking() &&
  !isComparingFriend() &&
  !isShopPageOpen() &&
  !target.closest('#nav, .chs, input[type=range], input:focus, textarea') &&
  (window.visualViewport?.scale ?? 1) < 1.01; // not while zoomed in

/** The page on that side: -1 left, 1 right. */
const neighbour = side => TABS[TABS.indexOf(state.view) + side];

function start(event) {
  if (swipe) stop();
  const [touch] = event.touches;
  if (event.touches.length > 1 || !canSwipe(event.target)) return;
  const { clientX: x, clientY: y } = touch;
  if (x < EDGE || x > innerWidth - EDGE) return;
  swipe = { x, y, page: $(state.view), at: 0, isSideways: false, moves: [[x, event.timeStamp]] };
}

function move(event) {
  if (!swipe) return;
  if (event.touches.length > 1 || swipe.page.hidden) {
    stop();
    return;
  }
  const { clientX: x, clientY: y } = event.touches[0];
  const across = x - swipe.x;
  if (!swipe.isSideways) {
    const down = Math.abs(y - swipe.y);
    if (Math.max(Math.abs(across), down) < DECIDE_AFTER) return;
    if (Math.abs(across) < down * 1.3 || !event.cancelable) {
      swipe = null; // scrolling
      return;
    }
    swipe.isSideways = true;
    swipe.x = x; // so the page doesn't jump
    swipe.page.sliding?.cancel();
    swipe.page.parentNode.classList.add('sliding');
  }
  event.preventDefault(); // it isn't a tap or a scroll any more
  const moved = x - swipe.x;
  swipe.at = moved * (neighbour(-Math.sign(moved)) ? 1 : STIFF);
  swipe.moves = [swipe.moves.at(-1), [x, event.timeStamp]];
  swipe.page.style.transform = `translateX(${swipe.at}px)`;
}

function end(event) {
  if (!swipe?.isSideways) {
    swipe = null;
    return;
  }
  const { page, at, moves } = swipe;
  const [[x1, t1], [x2, t2]] = moves;
  const speed = event.timeStamp - t2 > 80 ? 0 : (x2 - x1) / Math.max(1, t2 - t1);
  const isFast = Math.abs(speed) > FAST_ENOUGH && Math.abs(at) > FAST_MINIMUM && Math.sign(speed) === Math.sign(at);
  const next = neighbour(-Math.sign(at));
  if (!next || (Math.abs(at) < page.offsetWidth * FAR_ENOUGH && !isFast)) {
    stop();
    return;
  }
  swipe = null;
  const { view } = state;
  const open = () => {
    page.style.transform = '';
    page.parentNode.classList.remove('sliding');
    if (state.view === view) openTab(next);
  };
  if (!canAnimate(page)) {
    open();
    return;
  }
  const away = [
    { transform: `translateX(${at}px)`, opacity: 1 },
    { transform: `translateX(${Math.sign(at) * page.offsetWidth * 0.7}px)`, opacity: 0 },
  ];
  page.animate(away, LEAVING).onfinish = open;
}

/** Puts the page back where it was. */
function stop() {
  const { page, at, isSideways } = swipe;
  swipe = null;
  page.style.transform = '';
  if (!isSideways) return;
  const settle = () => page.parentNode.classList.remove('sliding');
  if (!canAnimate(page)) {
    settle();
    return;
  }
  page.animate([{ transform: `translateX(${at}px)` }, { transform: 'none' }], RETURNING).onfinish = settle;
}

export function setUpSwipePages() {
  document.addEventListener('touchstart', start, { passive: true });
  document.addEventListener('touchmove', move, { passive: false });
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', () => {
    if (swipe) stop();
  });
}
