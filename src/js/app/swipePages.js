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

// Fingers and thumbs are the same size on every screen, so all of these are in the screen's own pixels, even where a tablet's page has
// grown to fit (ui/fitScreen.js)
const EDGE = IS_IPHONE ? 20 : 0; // an iPhone's own back gesture starts this close to the sides. Android takes its own ones away from us
const DECIDE_AFTER = 8; // pixels before it's clear which way a finger is going
const STEEPEST = 1.2; // thumbs move in a curve, so it can go up or down a little more than across
const FAR_ENOUGH = 0.16; // of the screen's width
const FARTHEST = 60; // pixels, as tablets are much wider than a thumb can move
const FAST_ENOUGH = 0.2; // pixels a millisecond, over the last moments
const FAST_MINIMUM = 18;
const MOMENTS = 110; // milliseconds
const HELD_BY = 90; // a finger that's this close to the side of the screen may just be holding the tablet
const STIFF = 0.22; // how much the page gives when there's nothing on that side
const EASE = 'cubic-bezier(.25,.7,.25,1)';
const SLOWEST = 460; // milliseconds to finish, less when there's less to go
const QUICKEST = 260;

/** { id: which finger, target: what it touched, x, y: where it started, from: where it was when the page began to move, page,
 *   at: how far the page has moved, isSideways, moves: everywhere it's been as [x, time], holding: other fingers, where they were } */
let swipe = null;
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

const fingerIn = touches => [...touches].find(({ identifier }) => identifier === swipe?.id);
const isHolding = ({ clientX: x, clientY: y }) => Math.min(x, innerWidth - x, y, innerHeight - y) < HELD_BY;
const hasMoved = ({ identifier, clientX, clientY }) => {
  const [x, y] = swipe.holding[identifier] || [clientX, clientY];
  return Math.hypot(clientX - x, clientY - y) > DECIDE_AFTER;
};
const canScroll = () => document.documentElement.scrollHeight > document.documentElement.clientHeight + 1;

function start(event) {
  if (swipe?.isSideways) return; // another finger touching the screen doesn't matter now
  finishMoving?.();
  forget();
  const [touch] = event.changedTouches;
  const others = [...event.touches].filter(({ identifier }) => identifier !== touch.identifier);
  if (!others.every(isHolding) || !canSwipe(event.target)) return;
  if (touch.clientX < EDGE || touch.clientX > innerWidth - EDGE) return;
  const { identifier: id, clientX: x, clientY: y } = touch;
  const holding = Object.fromEntries(others.map(other => [other.identifier, [other.clientX, other.clientY]]));
  const { target } = event;
  swipe = {
    id,
    target,
    from: x,
    x,
    y,
    page: $(state.view),
    at: 0,
    isSideways: false,
    moves: [[x, event.timeStamp]],
    holding,
  };
  // If the page is drawn again under the finger, only what was touched still hears about it
  target.addEventListener('touchmove', move, { passive: false });
  target.addEventListener('touchend', end);
}
/** Stops following the finger. */
function forget() {
  swipe?.target.removeEventListener('touchmove', move);
  swipe?.target.removeEventListener('touchend', end);
  swipe = null;
}

let lastMove = null; // it's heard twice, by what was touched and by the document
function move(event) {
  const touch = swipe && event !== lastMove && fingerIn(event.touches);
  if (!touch) return;
  lastMove = event;
  if (swipe.page.hidden) {
    stop();
    return;
  }
  const { clientX: x, clientY: y } = touch;
  const across = x - swipe.x;
  if (!swipe.isSideways) {
    const down = Math.abs(y - swipe.y);
    if ([...event.touches].some(hasMoved)) {
      forget(); // zooming in
      return;
    }
    if (Math.max(Math.abs(across), down) < DECIDE_AFTER) {
      // With two fingers on the screen, browsers start zooming straight away unless they're told not to
      if (event.touches.length > 1 && Math.abs(across) > down && event.cancelable) event.preventDefault();
      return;
    }
    const isSteep = Math.abs(across) * STEEPEST < down;
    if (isSteep || !event.cancelable) {
      if (canScroll()) {
        forget(); // scrolling
        return;
      }
      if (isSteep) return; // there's nowhere to scroll to, so it may still turn sideways
    }
    swipe.isSideways = true;
    swipe.from = x; // so the page doesn't jump
    swipe.page.sliding?.cancel();
    swipe.scrolled = inPage(scrollY);
    swipe.page.parentNode.classList.add('sliding');
  }
  if (event.cancelable) event.preventDefault(); // it isn't a tap or a scroll any more
  swipe.moves.push([x, event.timeStamp]);
  const moved = inPage(x - swipe.from);
  swipe.at = moved * (neighbour(-Math.sign(moved)) ? 1 : STIFF);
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

/** How fast the finger was going when it let go, in pixels a millisecond. 0 if it had stopped. */
function speedAt(time) {
  const { moves } = swipe;
  let first = moves.findIndex(([, then]) => time - then < MOMENTS);
  if (first < 0) return 0;
  first = Math.min(first, Math.max(0, moves.length - 2)); // a quick one on a busy tablet may only have been noticed once or twice
  const [[from, began], [to, ended]] = [moves[first], moves.at(-1)];
  return ended > began ? (to - from) / (ended - began) : 0;
}

function end(event) {
  const touch = swipe && fingerIn(event.changedTouches);
  if (!touch) return;
  if (!swipe.isSideways) {
    forget();
    return;
  }
  const { x, page } = swipe;
  const old = state.view;
  const far = Math.abs(touch.clientX - x); // all of it, with the part before the page moved
  const speed = speedAt(event.timeStamp);
  if (!swipe.at) {
    swipe.at = Math.sign(touch.clientX - x); // so quick that it was only noticed once
    showNext(neighbour(-swipe.at) || '');
  }
  const isFast = Math.abs(speed) > FAST_ENOUGH && far > FAST_MINIMUM && Math.sign(speed) === Math.sign(swipe.at);
  const next = beside.page;
  if (!next || (far < Math.min(FARTHEST, innerWidth * FAR_ENOUGH) && !isFast)) {
    stop();
    return;
  }
  const moved = swipe.at;
  forget();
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
  forget();
  if (!isSideways) return;
  const other = beside.page && $(beside.page);
  bringTo(page, moved, 0, other, moved - Math.sign(moved) * width(), -Math.sign(moved) * width());
}

export function setUpSwipePages() {
  document.addEventListener('touchstart', start, { passive: true });
  document.addEventListener('touchmove', move, { passive: false });
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', () => {
    if (swipe) stop();
  });
}
