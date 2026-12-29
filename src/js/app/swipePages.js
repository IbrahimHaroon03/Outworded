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

const IS_IPHONE = /iPhone|iPad|iPod/.test(navigator.userAgent);
const EDGE = IS_IPHONE ? 20 : 0; // an iPhone's own back gesture starts this close to the sides. Android takes its own ones away from us
const DECIDE_AFTER = 8; // pixels before it's clear which way a finger is going
const STEEPEST = 1.2; // thumbs move in a curve, so it can go up or down a little more than across
const FAR_ENOUGH = 0.16; // of the page's width
const FAST_ENOUGH = 0.2; // pixels a millisecond, over the last moments
const FAST_MINIMUM = 18;
const MOMENTS = 110; // milliseconds
const STIFF = 0.22; // how much the page gives when there's nothing on that side
const LEAVING = { duration: 110, easing: 'ease-in' };
const RETURNING = { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' };

let swipe = null; // { from: where it started, x, y, page, at: how far it's moved, isSideways, moves: the latest as [x, time] }
let finishLeaving = null; // opens the next page now, while this one is still on its way out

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
  finishLeaving?.();
  if (swipe) stop();
  const [touch] = event.touches;
  if (event.touches.length > 1 || !canSwipe(event.target)) return;
  const { clientX: x, clientY: y } = touch;
  if (x < EDGE || x > innerWidth - EDGE) return;
  swipe = { from: x, x, y, page: $(state.view), at: 0, isSideways: false, moves: [[x, event.timeStamp]] };
  // If the page is drawn again under the finger, only what was touched still hears about it
  event.target.addEventListener('touchmove', move, { passive: false });
  event.target.addEventListener('touchend', end, { once: true });
}

let lastMove = null; // it's heard twice, by what was touched and by the document
function move(event) {
  if (!swipe || event === lastMove) return;
  lastMove = event;
  if (event.touches.length > 1 || swipe.page.hidden) {
    stop();
    return;
  }
  const { clientX: x, clientY: y } = event.touches[0];
  const across = x - swipe.x;
  if (!swipe.isSideways) {
    const down = Math.abs(y - swipe.y);
    if (Math.max(Math.abs(across), down) < DECIDE_AFTER) return;
    if (Math.abs(across) * STEEPEST < down || !event.cancelable) {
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
  swipe.moves = [...swipe.moves.filter(([, time]) => event.timeStamp - time < MOMENTS), [x, event.timeStamp]];
  swipe.page.style.transform = `translateX(${swipe.at}px)`;
}

function end(event) {
  event.target.removeEventListener('touchmove', move);
  if (!swipe?.isSideways) {
    swipe = null;
    return;
  }
  const { from, page, at, moves } = swipe;
  const far = Math.abs(event.changedTouches[0].clientX - from); // all of it, with the part before the page moved
  const recent = moves.filter(([, time]) => event.timeStamp - time < MOMENTS);
  const speed = recent.length > 1 ? (recent.at(-1)[0] - recent[0][0]) / (event.timeStamp - recent[0][1]) : 0;
  const isFast = Math.abs(speed) > FAST_ENOUGH && Math.abs(at) > FAST_MINIMUM && Math.sign(speed) === Math.sign(at);
  const next = neighbour(-Math.sign(at));
  if (!next || (far < page.offsetWidth * FAR_ENOUGH && !isFast)) {
    stop();
    return;
  }
  swipe = null;
  const { view } = state;
  let isOpen = false;
  const open = () => {
    if (isOpen) return;
    isOpen = true;
    finishLeaving = null;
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
  const leaving = page.animate(away, LEAVING);
  leaving.onfinish = open;
  finishLeaving = () => {
    leaving.cancel();
    open();
  };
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
  document.addEventListener('touchcancel', ({ target }) => {
    target.removeEventListener('touchmove', move);
    target.removeEventListener('touchend', end);
    if (swipe) stop();
  });
}
