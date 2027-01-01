// The panel that slides up from the bottom, for questions and extra details.
import { $ } from './dom.js';
import { canAnimate, easeHeight } from './glide.js';
import { inPage } from './fitScreen.js';

const OPENING = { duration: 340, easing: 'cubic-bezier(.2,.85,.25,1)' };
const CLOSING = { duration: 240, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' };

let isOpen = false; // false as soon as it starts to close
let moving = []; // animations under way
let openedFrom = null;
const whenClosed = [];
const whenChanged = [];
export const onSheetClosed = then => whenClosed.push(then);
/** Once it's opened, closed, or shows something else. */
export const onSheetChanged = then => whenChanged.push(then);
export const isSheetOpen = () => isOpen;

export function openSheet(title, content) {
  const isShowing = !$('sheet').hidden; // one panel leading straight to another just changes what's in it
  if (!isOpen) openedFrom = document.activeElement;
  isOpen = true;
  stopMoving();
  const oldHeight = $('shbox').offsetHeight;
  $('shh').textContent = title;
  $('shb').replaceChildren(...content);
  $('sheet').hidden = false;
  $('shbox').scrollTop = 0;
  if (isShowing) easeHeight($('shbox'), oldHeight);
  else move(true);
  $('shbox').focus({ preventScroll: true });
  for (const then of whenChanged) then();
}
/** Changes what's in the panel, easing it to its new height. */
export function setSheetContent(content) {
  const oldHeight = $('shbox').offsetHeight;
  $('shb').replaceChildren(...content);
  easeHeight($('shbox'), oldHeight);
}

/** Slides the panel up or down while the page behind it dims or brightens. */
function move(isOpening) {
  const timing = isOpening ? OPENING : CLOSING;
  const order = frames => (isOpening ? frames : frames.reverse());
  if (!canAnimate($('shbox'))) return null;
  moving = [
    $('shbg').animate(order([{ opacity: 0 }, { opacity: 1 }]), timing),
    $('shbox').animate(order([{ transform: 'translateY(100%)' }, { transform: 'none' }]), timing),
  ];
  return moving[1];
}
function stopMoving() {
  for (const animation of moving) animation.cancel();
  moving = [];
  $('sheet').classList.remove('closing');
}

export function closeSheet() {
  if (!isOpen) return;
  isOpen = false;
  stopMoving();
  const hide = () => {
    if (isOpen) return; // opened again meanwhile
    $('sheet').hidden = true;
    stopMoving();
  };
  const sliding = move(false);
  if (sliding) {
    $('sheet').classList.add('closing'); // taps go to the page behind straight away
    sliding.onfinish = hide;
  } else {
    hide();
  }
  for (const then of [...whenClosed, ...whenChanged]) then();
  openedFrom?.focus?.({ preventScroll: true }); // back to whatever was tapped
}

/** Keeps the panel above the keyboard, which phones draw over the bottom of the page. */
function stayAboveKeyboard() {
  const view = window.visualViewport;
  if (!view) return;
  const update = () => {
    const covered = Math.max(0, innerHeight - view.height - view.offsetTop);
    $('sheet').style.setProperty('--keyboard', `${view.scale > 1.05 ? 0 : Math.round(inPage(covered))}px`); // not when zoomed in
  };
  view.addEventListener('resize', update);
  view.addEventListener('scroll', update);
}

export function setUpSheet() {
  stayAboveKeyboard();
  $('shbg').onclick = closeSheet;
  addEventListener('keydown', event => {
    if (!isSheetOpen()) return;
    if (event.key === 'Escape') closeSheet();
    else if (event.key === 'Tab') keepTabInside(event);
  });
}

// Tab goes round and round the panel's own buttons, not the page behind it.
function keepTabInside(event) {
  const stops = [...$('shbox').querySelectorAll('button:not(:disabled),a,input,textarea')];
  const now = document.activeElement;
  if (!stops.length) return;
  if (event.shiftKey && (now === stops[0] || now === $('shbox'))) {
    event.preventDefault();
    stops.at(-1).focus();
  } else if (!event.shiftKey && now === stops.at(-1)) {
    event.preventDefault();
    stops[0].focus();
  }
}
