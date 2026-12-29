// The Shop: everything for sale, a page for each item where it can be tried, and a page about coins.
import { tryMusic } from '../../audio/music.js';
import { MOMENTS } from '../../audio/packs.js';
import { buyItem, settleCoins } from '../../account/coins.js';
import {
  ANIMATED,
  comesBothWays,
  EARN,
  itemById,
  itemOf,
  ITEMS,
  KINDS,
  KIND_NAMES,
  priceOf,
  STREAK_DAYS,
} from '../../core/shopItems.js';
import { neighbours } from '../../core/grid.js';
import { withCommas } from '../../core/text.js';
import { myLook } from '../../state/levels.js';
import { state } from '../../state/store.js';
import { $, labelled, make, makeButton, scrollToTop } from '../dom.js';
import { changeLook } from '../levelCard.js';
import { accountBadge, nameAndLevel } from '../playerColours.js';
import { coinIcon, effectPicture, recordPicture, wearCard } from '../shopArt.js';
import { isMyLineStill, linePicture, middleOf, moveLine, setUpLine } from '../lines.js';
import { drawExamplePodium } from './examplePodium.js';
import { previewEffect } from '../winEffects.js';

const BACK_ARROW =
  '<svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2L2 10l8 8"/></svg>';
const SMALL_WORDS = {
  wood: 'OAKTREESB',
  stone: 'ROCKYSETA',
  chalk: 'CLASSROOM',
  candy: 'SWEETIESA',
  ice: 'FROSTYICE',
  neon: 'WORDSAREN',
  news: 'HEADLINES',
  brick: 'BUILDINGS',
  denim: 'STITCHING',
  grass: 'GARDENING',
  marble: 'SCULPTURE',
  royal: 'CROWNJEWE',
  galaxy: 'STARLIGHT',
  magma: 'VOLCANOES',
};
const BIG_WORD = 'PLANSOTERIDGEAMK';

let page = ''; // '', 'coins', or an item's ID
let category = 'all';
let movement = 'all'; // or 'still' or 'moving', within Lines and Name cards
let isAnimated = false; // which one is on show, for a line that comes both ways
let message = '';
let scrollBefore = 0;
let stopPreview = () => {};
let createAccount = () => {};

export const isShopPageOpen = () => !!page;
export function forgetShopPage() {
  page = '';
  stopPreview();
}
function openPage(next) {
  if (!page) scrollBefore = scrollY;
  page = next;
  const item = itemById(next);
  if (item && comesBothWays(item)) {
    isAnimated = isWearing(item) ? !isMyLineStill() : !(hasFilter() && movement === 'still');
  }
  message = '';
  drawShop();
  scrollToTop();
}
export function closeShopPage() {
  forgetShopPage();
  drawShop();
  scrollTo(0, scrollBefore);
}

const owns = id => state.ownedItems.includes(id);
const isWearing = ({ id, kind }) => state[SLOTS[kind]] === id;
/** The ID it's owned by. @param {boolean} animated  which one, if it comes both ways */
const wareOf = (item, animated) => (animated && comesBothWays(item) ? item.id + ANIMATED : item.id);
const isInUse = (item, animated) => isWearing(item) && (!comesBothWays(item) || animated !== isMyLineStill());
/** Where what's being worn is kept. */
const SLOTS = { tiles: 'tiles', card: 'card', effect: 'winEffect', line: 'line', music: 'musicPack' };

export function drawShop() {
  stopPreview();
  const item = itemById(page);
  if (page && !item && page !== 'coins') page = '';
  if (!state.accountId) {
    $('shop').replaceChildren(make('h1', '', 'Shop'), accountCard(), ...shelves());
    return;
  }
  $('shop').replaceChildren(
    ...(item ? itemPage(item) : page === 'coins' ? coinsPage() : [header('Shop'), ...shelves()]),
  );
  if (item?.kind === 'effect') stopPreview = previewEffect($('shop').querySelector('canvas'), item.id);
  if (item?.kind === 'music') stopPreview = () => tryMusic();
}

function accountCard() {
  const button = makeButton('Create account', 'wide', () => createAccount());
  return make(
    'div',
    'card',
    make('h2', '', 'Earn coins as you play'),
    make('p', '', 'Create an account to start earning.'),
    button,
  );
}
function price(coins, size = 17) {
  const element = make('span', 'cost', withCommas(coins));
  element.insertAdjacentHTML('afterbegin', coinIcon(size));
  return element;
}
function header(title) {
  const openCoins = () => openPage('coins');
  const coins = labelled(makeButton('', 'bal', openCoins), `${state.coins} coins`);
  coins.append(price(state.coins, 20));
  if (page === 'coins') {
    coins.disabled = true;
    return make('div', 'hd', make('h1', '', title), coins);
  }
  const help = labelled(makeButton('?', 'qm', openCoins), 'How to earn coins');
  return make('div', 'hd', make('h1', '', title), help, coins);
}
function backButton() {
  const back = labelled(makeButton('Shop', 'fback', closeShopPage), 'Back to the shop');
  back.insertAdjacentHTML('afterbegin', BACK_ARROW);
  return back;
}

// ---------- everything for sale ----------
function shelves() {
  const chips = make('div', 'chs');
  for (const [id, name] of Object.entries({ all: 'All', owned: 'Yours', ...KIND_NAMES })) {
    if (id === 'owned' && !state.ownedItems.length) continue;
    const chip = makeButton(name, '', () => {
      category = id;
      const { scrollLeft } = chips;
      drawShop();
      const now = $('shop').querySelector('.chs');
      now.scrollLeft = scrollLeft;
      now.querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    chip.setAttribute('aria-pressed', category === id);
    chips.append(chip);
  }
  const isShown = item => {
    const { id, kind, moves } = item;
    const isOther = moves !== (movement === 'moving');
    if (hasFilter() && movement !== 'all' && isOther && !comesBothWays(item)) return false;
    return category === 'all' || category === kind || (category === 'owned' && owns(id));
  };
  return [
    chips,
    ...(hasFilter() ? [movementFilter()] : []),
    make('div', 'its', ...ITEMS.filter(isShown).map(itemCard)),
  ];
}
const hasFilter = () => category === 'card' || category === 'line';
/** All of them, or only those that move or don't. */
function movementFilter() {
  const row = make('div', 'pickof');
  for (const [id, name] of Object.entries({ all: 'All', still: 'Not animated', moving: 'Animated' })) {
    const button = makeButton(name, '', () => {
      movement = id;
      drawShop();
    });
    button.setAttribute('aria-pressed', movement === id);
    row.append(button);
  }
  return row;
}
function itemCard(item) {
  const button = makeButton('', 'it', () => openPage(item.id));
  // Under All, a line that comes both ways is one tile for both
  const isEither = comesBothWays(item) && (movement === 'all' || !hasFilter());
  const animated = item.moves && (isEither || !hasFilter() || movement !== 'still');
  button.append(
    make('span', 'ph', picture(item, !animated)),
    make('b', '', item.name),
    make('small', '', animated && !isEither ? 'Animated' : KINDS[item.kind]),
    isEither ? eitherState(item) : itemState(item, animated),
  );
  return button;
}
function itemState(item, animated) {
  const ware = wareOf(item, animated);
  if (owns(ware)) return make('span', 'cost own', isInUse(item, animated) ? 'In use' : 'Yours');
  return price(priceOf(ware, state.ownedItems));
}
function eitherState(item) {
  if (owns(item.id)) return make('span', 'cost own', isWearing(item) ? 'In use' : 'Yours');
  const from = price(item.price);
  from.prepend('From ');
  return from;
}

function picture({ id, kind }, isStill) {
  if (kind === 'tiles') return board(id, SMALL_WORDS[id], 3);
  if (kind === 'card') return nameCard(id);
  if (kind === 'line') return make('span', 'efp', linePicture(id, isStill));
  const box = make('span', 'efp');
  box.innerHTML = kind === 'music' ? recordPicture(id) : effectPicture(id);
  return box;
}
function board(skin, letters, size) {
  const grid = make(
    'span',
    `grid tb${skin ? ` skin-${skin}` : ''}`,
    ...[...letters].map(letter => make('b', '', letter)),
  );
  grid.style.gridTemplateColumns = `repeat(${size},1fr)`;
  return grid;
}
function nameCard(id) {
  const name = state.name || 'You';
  const badge = state.accountId ? accountBadge(state.accountId, name) : make('span', 'av', name[0]);
  return wearCard(make('span', 'pr ncard', badge, nameAndLevel(make('b', '', name), myLook())), id);
}

// ---------- one item ----------
function itemPage(item) {
  const big = make('div', `trial ${item.kind}`);
  if (item.kind === 'tiles') big.append(tryBoard(item.id, itemOf('line', state.line), isMyLineStill()));
  else if (item.kind === 'line') big.append(tryBoard(itemOf('tiles', state.tiles), item.id, !isAnimated));
  else if (item.kind === 'music') big.append(...listenTo(item.id));
  else if (item.kind === 'card') big.append(nameCard(item.id));
  else big.append(drawExamplePodium(), make('canvas'));
  const hint = {
    tiles: 'Swipe the letters to try them',
    line: 'Swipe the letters to try it',
    music: 'Tap one to hear it',
    card: 'Behind your name in the lobby',
    effect: 'Everyone sees it when you win',
  };
  const choice = comesBothWays(item) ? [stillOrAnimated()] : [];
  return [backButton(), header(item.name), big, make('p', 'hint', hint[item.kind]), ...choice, ...actions(item)];
}

/** Picks which one to look at. It's only worn once they use it. */
function stillOrAnimated() {
  const row = make('div', 'pickof');
  for (const [animated, name] of ['Still', 'Animated'].entries()) {
    const button = makeButton(name, '', () => {
      isAnimated = !!animated;
      message = '';
      drawShop();
    });
    button.setAttribute('aria-pressed', isAnimated === !!animated);
    row.append(button);
  }
  return row;
}

function actions(item) {
  const says = make('p', 'says', message);
  says.setAttribute('role', 'status');
  const ware = wareOf(item, isAnimated);
  if (owns(ware)) {
    const isOn = isInUse(item, isAnimated);
    const button = makeButton(isOn ? 'Take it off' : 'Use it', `wide buy${isOn ? ' off' : ''}`, () => {
      const which = comesBothWays(item) ? { lineStill: isAnimated ? 0 : 1 } : {};
      changeLook({ [SLOTS[item.kind]]: isOn ? '' : item.id, ...which });
      message = '';
      drawShop();
    });
    return [button, says];
  }
  const cost = priceOf(ware, state.ownedItems);
  const missing = cost - state.coins;
  const button = makeButton('', 'wide buy', async () => {
    button.disabled = true;
    message = await buyItem(ware);
    if (state.view === 'shop' && page === item.id) drawShop();
  });
  if (missing > 0) {
    button.disabled = true;
    button.append('You need ', price(missing, 20), ' more');
    return [button, make('p', 'says', `It costs ${withCommas(cost)}`), says];
  }
  button.append('Buy for ', price(cost, 22));
  return [button, message ? says : make('p', 'says', `You’ll have ${withCommas(-missing)} left`)];
}

/** A record, and a button for each part of the game to hear its tune. */
function listenTo(pack) {
  const record = make('div', 'record');
  record.innerHTML = recordPicture(pack);
  const buttons = Object.entries(MOMENTS).map(([moment, name]) => {
    const button = makeButton(name, '', () => {
      const isOn = button.getAttribute('aria-pressed') === 'true';
      for (const other of buttons) other.setAttribute('aria-pressed', !isOn && other === button);
      record.classList.toggle('on', !isOn);
      if (isOn) tryMusic();
      else tryMusic(pack, moment);
    });
    button.setAttribute('aria-pressed', false);
    return button;
  });
  return [record, make('div', 'hear', ...buttons)];
}

/** A grid to swipe on, with the line joining the letters as in a round. Words don't count for anything. */
function tryBoard(skin, lineLook, isStill) {
  const size = 4;
  const grid = board(skin, BIG_WORD, size);
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  line.setAttribute('class', 'line');
  setUpLine(line, lineLook, isStill);
  line.setAttribute('viewBox', `0 0 ${size} ${size}`);
  const box = make('div', 'try', grid, line);
  let trail = [];
  let last = null; // where the finger was
  const draw = () => {
    [...grid.children].forEach((tile, square) => tile.classList.toggle('on', trail.includes(square)));
    moveLine(
      line,
      trail.map(square => middleOf(square, size)),
    );
  };
  /** The square there, or -1. Once it's moving, only the middle of a square counts, so corners aren't picked by accident. */
  const squareAt = (x, y) => {
    const { left, top, width } = grid.getBoundingClientRect();
    const [across, down] = [((x - left) / width) * size, ((y - top) / width) * size];
    const [column, row] = [Math.floor(across), Math.floor(down)];
    if (column < 0 || row < 0 || column >= size || row >= size) return -1;
    if (trail.length && Math.hypot(across - column - 0.5, down - row - 0.5) > 0.4) return -1;
    return row * size + column;
  };
  const reach = square => {
    if (square < 0 || square === trail.at(-1)) return;
    if (trail.length > 1 && square === trail.at(-2)) trail.pop();
    else if (!trail.length || (!trail.includes(square) && neighbours(size)[trail.at(-1)].includes(square))) {
      trail.push(square);
    }
  };
  const clear = () => {
    trail = [];
    last = null;
    draw();
  };
  box.addEventListener('pointerdown', event => {
    event.preventDefault();
    clear();
    box.setPointerCapture(event.pointerId);
    last = [event.clientX, event.clientY];
    reach(squareAt(...last));
    draw();
  });
  box.addEventListener('pointermove', ({ clientX: x, clientY: y }) => {
    if (!last) return;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - last[0], y - last[1]) / 6)); // a quick swipe can jump over a square
    for (let i = 1; i <= steps; i++) {
      reach(squareAt(last[0] + ((x - last[0]) * i) / steps, last[1] + ((y - last[1]) * i) / steps));
    }
    last = [x, y];
    draw();
  });
  box.addEventListener('pointerup', clear);
  box.addEventListener('pointercancel', clear);
  return box;
}

// ---------- coins ----------
function coinsPage() {
  const ways = [
    ['Finish a round', EARN.round],
    ['Win a round', EARN.win, '+'],
    ['Play the daily', EARN.daily],
    [`${STREAK_DAYS} day streak`, EARN.streak],
    ['Go up a level', EARN.level],
  ].map(([what, coins, plus = '']) => {
    const amount = price(coins, 18);
    if (plus) amount.lastChild.before(plus);
    return make('div', 'rw', what, amount);
  });
  return [backButton(), header('Coins'), make('div', 'card', make('h2', '', 'How to earn them'), ...ways)];
}

/** Hears the real amount now and then while the page is open. @param {() => void} openAccount */
export function setUpShop(openAccount) {
  createAccount = openAccount;
}
export const refreshShop = () => {
  if (state.accountId) settleCoins();
};
