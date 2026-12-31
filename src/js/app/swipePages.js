// Swiping left or right between the main pages. The page follows the finger with the next one beside it, fading as they go.
import { IS_IPHONE } from '../device.js';
import { state } from '../state/store.js';
import { lightTab, TABS } from '../ui/bottomBar.js';
import { $ } from '../ui/dom.js';
import { beside, canAnimate } from '../ui/glide.js';
import { isComparingFriend } from '../ui/screens/friends.js';
import { areAchievementsOpen } from '../ui/screens/achievements.js';
import { isCustomising } from '../ui/screens/customise.js';
import { isShopPageOpen } from '../ui/screens/shop.js';
import { isSheetOpen } from '../ui/sheet.js';
import { drawBeside } from './draw.js';
import { openTab } from './navigation.js';
import { inPage } from '../ui/fitScreen.js';

const EDGE = IS_IPHONE ? 20 : 0; // an iPhone's own back gesture starts this close to the sides. Android takes its own ones away from us
const DECIDE_AFTER = 8; // pixels before it's clear which way a finger is going
const STEEPEST = 1.2; // thumbs move in a curve, so it can go up or down a little more than across
const FAR_ENOUGH = 0.16; // of the page's width
const FARTHEST = 110; // pixels, as tablets are much wider than a thumb can move
const FAST_ENOUGH = 0.2; // pixels a millisecond, over the last moments
const FAST_MINIMUM = 18;
const MOMENTS = 110; // milliseconds
const STIFF = 0.22; // how much the page gives when there's nothing on that side
const EASE = 'cubic-bezier(.25,.7,.25,1)';
const SLOWEST = 460; // milliseconds to finish, less when there's less to go
const QUICKEST = 260;

let swipe = null; // { from: where it started, x, y, page, at: how far it's moved, isSideways, moves: the latest as [x, time] }
let finishMoving = null; // puts both pages where they're going straight away, while they're still on their way

const canSwipe = target =>
  TABS.includes(state.view) &&
  !isSheetOpen() &&
  !isCustomising() &&
  !areAchievementsOpen() &&
  !isComparingFriend() &&
  !isShopPageOpen() &&
  !target.closest('#nav, .chs, .side, .packs, input[type=range], input:focus, textarea') &&
  (window.visualViewport?.scale ?? 1) < 1.01; // not while zoomed in

/** The page on that side: -1 left, 1 right. */
const neighbour = side => TABS[TABS.indexOf(state.view) + side];

const pointOf = touch => [inPage(touch.clientX), inPage(touch.clientY)];

function start(event) {
  finishMoving?.();
  if (swipe) stop();
  const [touch] = event.touches;
  if (event.touches.length > 1 || !canSwipe(event.target)) return;
  if (touch.clientX < EDGE || touch.clientX > innerWidth - EDGE) return;
  const [x, y] = pointOf(touch);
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
  const [x, y] = pointOf(event.touches[0]);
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
    swipe.scrolled = inPage(scrollY);
    swipe.page.parentNode.classList.add('sliding');
  }
  event.preventDefault(); // it isn't a tap or a scroll any more
  const moved = x - swipe.x;
  swipe.at = moved * (neighbour(-Math.sign(moved)) ? 1 : STIFF);
  swipe.moves = [...swipe.moves.filter(([, time]) => event.timeStamp - time < MOMENTS), [x, event.timeStamp]];
  showNext(neighbour(-Math.sign(moved)) || '');
  place(swipe.page, swipe.at);
  if (beside.page) place($(beside.page), swipe.at - Math.sign(swipe.at) * width());
}

const width = () => $(state.view).parentNode.offsetWidth;
/** Where a page is and how faded, when it's this far from the middle. */
const at = far => ({
  transform: `translate3d(${far.toFixed(1)}px,0,0)`,
  opacity: (1 - Math.min(1, Math.abs(far) / width())).toFixed(3),
});
const place = (page, far) => Object.assign(page.style, at(far));

/** Puts the page on that side beside this one, as it'll look when it opens: from the top. */
function showNext(next) {
  if (beside.page === next) return;
  hideNext();
  if (!next) return;
  beside.page = next;
  const page = $(next);
  drawBeside(next);
  page.hidden = false;
  float(page, swipe.scrolled);
}
/** Lifts a page out of the way of the open one. @param {number} top  pixels down from where a page usually starts */
function float(page, top) {
  const main = page.parentNode;
  const { paddingTop, paddingLeft, paddingRight } = getComputedStyle(main);
  page.classList.add('beside');
  Object.assign(page.style, { top: `calc(${paddingTop} + ${top}px)`, left: paddingLeft, right: paddingRight });
}
function settle(page) {
  page.classList.remove('beside');
  Object.assign(page.style, { transform: '', opacity: '', top: '', left: '', right: '' });
}
function hideNext() {
  if (!beside.page) return;
  const page = $(beside.page);
  settle(page);
  page.hidden = beside.page !== state.view;
  beside.page = '';
}

function end(event) {
  event.target.removeEventListener('touchmove', move);
  if (!swipe?.isSideways) {
    swipe = null;
    return;
  }
  const { from, page, moves } = swipe;
  const old = state.view;
  const far = Math.abs(pointOf(event.changedTouches[0])[0] - from); // all of it, with the part before the page moved
  const recent = moves.filter(([, time]) => event.timeStamp - time < MOMENTS);
  const speed = recent.length > 1 ? (recent.at(-1)[0] - recent[0][0]) / (event.timeStamp - recent[0][1]) : 0;
  const isFast = Math.abs(speed) > FAST_ENOUGH && far > FAST_MINIMUM && Math.sign(speed) === Math.sign(swipe.at);
  const next = beside.page;
  if (!next || (far < Math.min(FARTHEST, page.offsetWidth * FAR_ENOUGH) && !isFast)) {
    stop();
    return;
  }
  const moved = swipe.at;
  swipe = null;
  const whole = Math.sign(moved) * width();
  // It isn't opened until both pages have stopped, so nothing else is going on while they move
  lightTab(next);
  bringTo($(next), moved - whole, 0, page, moved, whole, () => {
    settle(page);
    beside.page = '';
    if (next !== 'shop') beside.drawn = next; // only the top of the shop has been drawn
    if (state.view === old) openTab(next, true);
  });
}

/** Moves both pages the rest of the way, then leaves only the open one. */
function bringTo(open, openFrom, openTo, other, otherFrom, otherTo, then = hideNext) {
  const main = open.parentNode;
  const share = Math.abs(openFrom - openTo) / width();
  const timing = { duration: Math.max(QUICKEST, SLOWEST * share), easing: EASE, fill: 'forwards' };
  const moving = [];
  finishMoving = () => {
    finishMoving = null;
    for (const animation of moving) animation.cancel();
    settle(open);
    then();
    main.classList.remove('sliding');
  };
  if (!canAnimate(open)) {
    finishMoving();
    return;
  }
  moving.push(open.animate([at(openFrom), at(openTo)], timing));
  if (other) moving.push(other.animate([at(otherFrom), at(otherTo)], timing));
  moving[0].onfinish = () => finishMoving?.();
}

/** Puts the page back where it was. */
function stop() {
  const { page, at: moved, isSideways } = swipe;
  swipe = null;
  if (!isSideways) return;
  const other = beside.page && $(beside.page);
  bringTo(page, moved, 0, other, moved - Math.sign(moved) * width(), -Math.sign(moved) * width());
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
