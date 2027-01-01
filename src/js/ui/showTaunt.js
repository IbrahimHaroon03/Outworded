// Shows taunts. Each is a speech bubble beside whoever sent it. If that can't be seen, because a panel is open or they're scrolled
// off the page, it goes in a stack of up to three instead. A TV always has the stack. Nobody's taunt covers anyone else's.
import { playEffect } from '../audio/effects.js';
import { IS_TV } from '../device.js';
import { $, make } from './dom.js';
import { boxOnScreen } from './fitScreen.js';
import { playerBadge } from './playerColours.js';
import { isSheetOpen, onSheetChanged } from './sheet.js';

const EMOJI_LASTS = 3000;
const LINE_LASTS = 4500; // milliseconds
const MOST_STACKED = 3;
const MOST_WAITING = 10; // for room in the stack
const POP_HEIGHT = 6;
const POPS_FOR = 400;
const GAP = 10; // above a panel
const OVER_ROW = 8; // how much taller than a row it can be before it reaches the next one's

let taunts = []; // the oldest first: { id, isLine, left: milliseconds, endsAt, timer, bubble, chip, showing: either of those, or null }

/** Someone's new taunt takes the place of their own last one.
 * @param {string} id  the player's  @param {string} name  @param {{emoji?: string, line?: string}} taunt */
export function showTaunt(id, name, { emoji, line }) {
  playEffect('pop', POP_HEIGHT);
  const old = taunts.find(taunt => taunt.id === id);
  if (old) forget(old);
  const words = line ? make('span', '', `${name}: ${line}`) : make('span', '', `${name} `, make('b', '', emoji));
  const bubble = make('span', `tbub${line ? '' : ' emoji'}`, make('span', '', line || emoji));
  words.dir = bubble.firstChild.dir = 'auto';
  taunts.push({
    id,
    isLine: !!line,
    left: line ? LINE_LASTS : EMOJI_LASTS,
    bubble,
    chip: make('div', 'tchip', playerBadge(id, name), words),
    showing: null,
  });
  $('tsaid').textContent = words.textContent;
  if (taunts.length > MOST_STACKED + MOST_WAITING) forget(taunts.find(({ showing }) => !showing) || taunts[0]);
  placeTaunts();
}

/** Puts every taunt where it can be seen. Call it whenever the players are drawn again. */
export function placeTaunts() {
  let stacked = 0;
  for (const taunt of taunts) {
    const row = IS_TV || isSheetOpen() ? null : rowOf(taunt.id);
    if (row) {
      putInRow(taunt, row);
    } else if (stacked < MOST_STACKED) {
      putInStack(taunt);
      stacked++;
    } else {
      hide(taunt);
    }
  }
  const stack = $('tstack');
  stack.hidden = !stacked;
  document.body.classList.toggle('hasstack', stacked > 0);
  if (!stacked) return;
  if (IS_TV) sitOnFooter(stack);
  else sitOnPanel(stack);
}

/** Where someone is on the page: their row in the lobby, or their bar or row on the podium. It's null if it can't be seen. */
function rowOf(id) {
  for (const badge of document.querySelectorAll(
    `:is(#peers .pr, #stand .st, #rest > div) > .av[data-who="${CSS.escape(id)}"]`,
  )) {
    const { left, top, width, height } = boxOnScreen(badge);
    const inFront = width && document.elementFromPoint(left + width / 2, top + height / 2);
    const row = badge.parentNode;
    if (inFront && row.contains(inFront) && !row.querySelector('.acts')) return row;
  }
  return null;
}

function putInRow(taunt, row) {
  const { bubble, isLine } = taunt;
  if (bubble.parentNode !== row) {
    hide(taunt);
    const name = row.querySelector(':scope > .n') || row.querySelector(':scope > .nlv, :scope > b');
    if (row.classList.contains('st')) {
      row.append(bubble);
    } else {
      row.style.minHeight = `${row.offsetHeight}px`; // so the rows below don't move
      name.after(bubble);
    }
    row.classList.add('says');
    row.classList.toggle('sayline', isLine);
    bubble.classList.toggle('tight', bubble.offsetHeight > row.offsetHeight + OVER_ROW);
  }
  start(taunt, bubble);
}

function putInStack(taunt) {
  if (taunt.showing !== taunt.chip) {
    hide(taunt);
    $('tstack').append(taunt.chip);
  }
  start(taunt, taunt.chip);
}

/** Its time only runs while it can be seen. */
function start(taunt, element) {
  if (taunt.showing) return;
  taunt.showing = element;
  taunt.endsAt = Date.now() + taunt.left;
  taunt.timer = setTimeout(() => {
    forget(taunt);
    placeTaunts();
  }, taunt.left);
  element.classList.add('pops');
  setTimeout(() => element.classList.remove('pops'), POPS_FOR); // so it doesn't again when the row is redrawn
}

function hide(taunt) {
  if (taunt.showing) taunt.left = Math.max(0, taunt.endsAt - Date.now());
  clearTimeout(taunt.timer);
  const row = taunt.bubble.parentNode;
  if (row) {
    row.classList.remove('says', 'sayline');
    row.style.minHeight = '';
  }
  taunt.bubble.remove();
  taunt.chip.remove();
  taunt.showing = null;
}
function forget(taunt) {
  hide(taunt);
  taunts = taunts.filter(other => other !== taunt);
}

export function clearTaunts() {
  for (const taunt of taunts) hide(taunt);
  taunts = [];
  $('tsaid').textContent = '';
  placeTaunts();
}

/** Just above the panel that's open, or over the top of a tall one. Otherwise the CSS puts it at the bottom of the page. */
function sitOnPanel(stack) {
  if (!isSheetOpen()) {
    stack.style.bottom = '';
    return;
  }
  const room = $('sheet').offsetHeight;
  const above = room - $('shbox').offsetTop + GAP;
  stack.style.bottom = `${Math.min(above, room - stack.offsetHeight - GAP)}px`;
}

/** On a TV it takes the place of the line that says who starts. The page is scaled to fit, so its measurements are scaled back. */
function sitOnFooter(stack) {
  const footer = document.querySelector('#tv .foot');
  if (!footer) return;
  const page = $('tvs').getBoundingClientRect();
  const scale = page.width / $('tvs').offsetWidth;
  const box = footer.getBoundingClientRect();
  stack.style.left = `${(box.left - page.left) / scale}px`;
  stack.style.width = `${box.width / scale}px`;
}

export function setUpTaunts() {
  let isDue = false;
  const placeSoon = () => {
    if (isDue || !taunts.length) return;
    isDue = true;
    requestAnimationFrame(() => {
      isDue = false;
      placeTaunts();
    });
  };
  onSheetChanged(() => {
    if (taunts.length) placeTaunts();
  });
  addEventListener('scroll', placeSoon, { capture: true, passive: true }); // the page, or a list on it
  const panel = new ResizeObserver(placeSoon); // it changes height, and moves up for the keyboard
  panel.observe($('shbox'));
  panel.observe($('sheet'));
}
