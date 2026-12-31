// Customise, a page that opens from Profile: everything someone owns, one kind at a time, with a picture of how it will look.
import { ACHIEVEMENTS } from '../../core/achievements.js';
import { BORDERS, THEMES } from '../../core/looks.js';
import { ANIMATED, borderItem, comesBothWays, itemById, KIND_NAMES, REWARDS, WARES } from '../../core/shopItems.js';
import { TIER_ORDER } from '../../core/tiers.js';
import { syncSoon } from '../../account/sync.js';
import { markSeen, newItems, owns } from '../../state/owned.js';
import { myLook } from '../../state/levels.js';
import { save, state } from '../../state/store.js';
import { $, labelled, make, makeButton, scrollToTop } from '../dom.js';
import { startPreview } from '../itemPanel.js';
import { bigPicture, borderOf, myRow, smallPicture, usualPicture } from '../itemPictures.js';
import { changeLook } from '../levelCard.js';
import { avatarPicture } from '../pictures.js';
import { tryOn } from '../playerColours.js';
import { TICK } from '../tick.js';
import { SLOTS } from '../wearing.js';

const BACK_ARROW =
  '<svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2L2 10l8 8"/></svg>';
const PADLOCK =
  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const KIND_ORDER = ['avatar', 'border', 'title', 'card', 'tiles', 'line', 'effect', 'music'];
/** What everyone has to start with. */
const USUAL = {
  title: 'No title',
  card: 'Plain',
  tiles: 'Plain',
  line: 'Plain',
  effect: 'Confetti',
  music: 'Usual',
};

const A_WORD = [8, 5, 6, 11]; // squares with the line through them, to show both together

let isOpen = false;
let kind = 'avatar'; // the one on show
let chosen = null; // the one tapped: a border's level or name, or the ID anything else is owned by. '' is the usual one
let isStill = false; // which version of the border, for one that also moves
let justGot = new Set(); // what's marked as new for as long as the page is open
let whenClosed = () => {};
let openShopAt = () => {};
/** @param {(category: string) => void} openShop */
export function setUpCustomise(openShop) {
  openShopAt = openShop;
}
export const isCustomising = () => isOpen;
export function forgetCustomise() {
  watcher?.disconnect();
  if (isOpen) startPreview({}); // stops the one that's playing
  isOpen = false;
}

/** Opens on whatever's new, or where it was left. @param {() => void} drawProfile */
export function openCustomise(drawProfile) {
  isOpen = true;
  justGot = new Set();
  whenClosed = drawProfile;
  show(KIND_ORDER.find(other => newItems(other).length) || kind);
  drawProfile();
  scrollToTop();
}
export function closeCustomise() {
  forgetCustomise();
  whenClosed();
  scrollToTop();
}

/** The line's other version is owned by another ID. */
function inUse() {
  if (kind === 'border') return myLook().border;
  const id = state[SLOTS[kind]];
  const item = itemById(id);
  return item && comesBothWays(item) && owns(id + ANIMATED) && !state.lineStill ? id + ANIMATED : id;
}

function show(next) {
  kind = next;
  const fresh = newItems(kind);
  if (fresh.length) {
    for (const { id } of fresh) justGot.add(id);
    markSeen(fresh.map(({ id }) => id));
    save();
    syncSoon();
  }
  startAgain();
  const page = $('pick');
  const along = page.querySelector('.chs')?.scrollLeft || 0;
  draw();
  const chips = page.querySelector('.chs');
  chips.scrollLeft = along;
  // Once Profile has shown the page
  requestAnimationFrame(() =>
    chips.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }),
  );
}
function startAgain() {
  chosen = inUse();
  isStill = !myLook().moving;
}

function draw() {
  const back = labelled(makeButton('Profile', 'fback', closeCustomise), 'Back to profile');
  back.insertAdjacentHTML('afterbegin', BACK_ARROW);
  const shop = makeButton('More in the shop', '', () => openShopAt(kind));
  $('pick').replaceChildren(
    back,
    make('div', 'custh', make('h1', '', 'Customise'), shop),
    make('i', 'custtop'),
    make('div', `custsee see-${kind}`),
    chips(),
    make('div', 'custall', ...LISTS[kind]()),
    make('div', 'sure hid', make('div', 'got'), makeButton('Use it', 'wide hid', use)),
  );
  watchTop();
  drawPreview();
  showButton();
}

let watcher = null;
/** Notices when the picture has stuck to the top, which is once the mark above it has gone. */
function watchTop() {
  watcher?.disconnect();
  watcher = new IntersectionObserver(([{ isIntersecting, boundingClientRect }]) =>
    $('pick')
      .querySelector('.custsee')
      ?.classList.toggle('pinned', !isIntersecting && boundingClientRect.top < 0),
  );
  watcher.observe($('pick').querySelector('.custtop'));
}

function chips() {
  const row = make('div', 'chs');
  for (const other of KIND_ORDER) {
    const hasNew = newItems(other).length > 0;
    const chip = makeButton(KIND_NAMES[other], hasNew ? 'custnew' : '', () => show(other));
    if (hasNew) labelled(chip, `${KIND_NAMES[other]}, something new`);
    chip.setAttribute('aria-pressed', other === kind);
    row.append(chip);
  }
  return row;
}

// ---------- how it will look ----------
const itemOfWare = ware => itemById(ware.replace(ANIMATED, ''));
function drawPreview() {
  $('pick')
    .querySelector('.custsee')
    .replaceChildren(...preview());
  startPreview({ kind, id: chosen }, $('pick'));
}
function preview() {
  if (kind === 'border') return [myRow(state.card, { border: chosen, moving: ownsMoving(chosen) && !isStill })];
  if (kind === 'avatar') return [myRow(state.card, { avatar: chosen })];
  if (kind === 'title') return [myRow(state.card, { title: chosen })];
  return bigPicture({ kind, id: chosen.replace(ANIMATED, '') }, !chosen.endsWith(ANIMATED), A_WORD);
}

// ---------- putting it on ----------
function use() {
  if (kind === 'border') {
    changeLook({ border: chosen, ...(ownsMoving(chosen) ? { borderStill: isStill ? 1 : 0 } : {}) });
  } else {
    const item = itemOfWare(chosen);
    changeLook({
      [SLOTS[kind]]: item?.id || chosen,
      ...(item && comesBothWays(item) ? { lineStill: chosen.endsWith(ANIMATED) ? 0 : 1 } : {}),
    });
  }
  showButton();
  markInUse();
  if (kind !== 'music') drawPreview(); // music carries on
}

const ownsMoving = border => owns(borderItem(border));
const isChange = () => chosen !== inUse() || (kind === 'border' && ownsMoving(chosen) && isStill === !!myLook().moving);
/** Shows the button for a different one, and above it the achievement a title came from. */
function showButton() {
  const from = kind === 'title' && chosen && ACHIEVEMENTS.find(({ reward }) => reward === chosen);
  const [bar, box, button] = ['.sure', '.got', '.sure button'].map(part => $('pick').querySelector(part));
  bar.classList.toggle('hid', !isChange() && !from);
  button.classList.toggle('hid', !isChange());
  box.hidden = !from;
  box.replaceChildren(...(from ? [make('b', '', from.name), make('span', '', from.how)] : []));
}
/** Puts the tick on the one that's on now. */
function markInUse() {
  for (const button of $('pick').querySelectorAll('.custall [data-is]')) {
    button.querySelector('.owntick')?.remove();
    if (button.dataset.is === `${inUse()}`) button.insertAdjacentHTML('beforeend', `<i class="owntick">${TICK}</i>`);
  }
}

// ---------- everything to pick from ----------
/** Shows as picked when it's tapped. Nothing changes until the button at the bottom is, which only shows for a different one. */
function choice(value, name, id, className = '') {
  const button = labelled(
    makeButton('', className, () => {
      chosen = value;
      for (const other of $('pick').querySelectorAll('.custall [data-is]')) {
        other.setAttribute('aria-pressed', other === button);
      }
      if (kind === 'border') {
        isStill = value === inUse() && !myLook().moving;
        drawMovingChoice();
      }
      drawPreview();
      showButton();
    }),
    justGot.has(id) ? `${name}, new` : name,
  );
  button.dataset.is = value;
  button.setAttribute('aria-pressed', value === chosen);
  if (value === inUse()) button.insertAdjacentHTML('beforeend', `<i class="owntick">${TICK}</i>`);
  if (justGot.has(id)) button.append(make('i', 'newtag', 'New'));
  return button;
}

const isReward = ({ id }) => REWARDS.some(reward => reward.id === id);
/** Everything of this kind that's theirs, with what's new first and then the best. */
function mine() {
  const all = [...WARES, ...REWARDS.map(item => ({ ...item, ware: item.id, isAnimated: false }))];
  const rank = ({ id, tier }) => (justGot.has(id) ? TIER_ORDER.length : TIER_ORDER.indexOf(tier));
  return all.filter(item => item.kind === kind && owns(item.ware)).sort((a, b) => rank(b) - rank(a));
}
/** From achievements, then from the shop, with a heading for each. */
const bySource = draw =>
  [
    ['From achievements', mine().filter(isReward)],
    ['From the shop', mine().filter(item => !isReward(item))],
  ].flatMap(([name, items]) => (items.length ? [make('h2', '', name), draw(items)] : []));

function box(item) {
  const { id, name, tier, isAnimated, ware } = item;
  const button = choice(ware, isAnimated ? `${name}, animated` : name, id, `it t-${tier}`);
  button.prepend(
    make('span', 'ph', smallPicture(item, !isAnimated)),
    ...(kind === 'title' || kind === 'card' ? [] : [make('b', '', name)]),
  );
  return button;
}
function usualBox() {
  const button = choice('', USUAL[kind], '', 'it t-common');
  button.prepend(
    make('span', 'ph', usualPicture(kind, USUAL[kind])),
    ...(kind === 'title' || kind === 'card' ? [] : [make('b', '', USUAL[kind])]),
  );
  return button;
}
const shelf = (boxes, className = '') => make('div', `shelf k-${kind}${className}`, ...boxes);

const faces = avatars =>
  make(
    'div',
    'faces',
    ...avatars.map(({ id, name }) => {
      const button = choice(id, name, id);
      button.prepend(avatarPicture(id));
      return button;
    }),
  );

const plainList = () => [shelf([usualBox(), ...mine().map(box)])];
const LISTS = {
  avatar: () => [...bySource(faces), ...THEMES.flatMap(({ name, avatars }) => [make('h2', '', name), faces(avatars)])],
  border: () => [make('div', 'moving-choice', ...movingChoice()), ...borders()],
  title: () => [shelf([usualBox()], ' custone'), ...bySource(titles => shelf(titles.map(box)))],
  card: plainList,
  tiles: plainList,
  line: plainList,
  effect: plainList,
  music: plainList,
};

// ---------- borders ----------
/** Still or Animated. It's greyed out for a border they only have still, so the page doesn't jump. */
function movingChoice() {
  if (!mine().length) return [];
  const hasBoth = ownsMoving(chosen);
  const row = make('div', 'pickof');
  for (const [still, name] of [
    [true, 'Still'],
    [false, 'Animated'],
  ]) {
    const button = makeButton(name, '', () => {
      isStill = still;
      drawMovingChoice();
      drawPreview();
      showButton();
    });
    button.disabled = !hasBoth;
    button.setAttribute('aria-pressed', (isStill || !hasBoth) === still);
    row.append(button);
  }
  return [row];
}
const drawMovingChoice = () =>
  $('pick')
    .querySelector('.moving-choice')
    .replaceChildren(...movingChoice());

/** The ones from achievements, then the ones from levels. */
function borders() {
  const won = mine().filter(isReward);
  const levels = make('div', 'bords', ...BORDERS.map(levelBorder));
  if (!won.length) return [levels];
  const buttons = won.map(item => {
    const button = choice(borderOf(item), `${item.name} border`, item.id);
    button.prepend(tryOn({ border: borderOf(item), moving: true }), make('b', '', item.name));
    return button;
  });
  return [
    make('h2', '', 'From achievements'),
    make('div', 'bords won', ...buttons),
    make('h2', '', 'From levels'),
    levels,
  ];
}
function levelBorder({ level, name }) {
  const isLocked = level > myLook().level;
  const button = choice(level, `${name} border${isLocked ? `, unlocks at level ${level}` : ''}`, borderItem(level));
  button.prepend(
    tryOn({ border: level, moving: ownsMoving(level) }),
    make('b', '', name),
    make('small', '', `Lvl ${level}`),
  );
  if (!isLocked) return button;
  button.disabled = true;
  button.removeAttribute('aria-pressed');
  button.insertAdjacentHTML('beforeend', `<span class="pl">${PADLOCK}</span>`);
  return button;
}
