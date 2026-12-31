// Choosing an avatar, a border or a title: pages that open from Profile.
import { ACHIEVEMENTS } from '../../core/achievements.js';
import { BORDERS, THEMES } from '../../core/looks.js';
import { borderItem, ITEMS, REWARDS } from '../../core/shopItems.js';
import { owns } from '../../state/owned.js';
import { myLook } from '../../state/levels.js';
import { state } from '../../state/store.js';
import { $, labelled, make, makeButton, scrollToTop } from '../dom.js';
import { borderOf } from '../itemPictures.js';
import { changeLook } from '../levelCard.js';
import { avatarPicture } from '../pictures.js';
import { titleTag, tryOn } from '../playerColours.js';

const BACK_ARROW =
  '<svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2L2 10l8 8"/></svg>';
const PADLOCK =
  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

let open = ''; // 'avatar', 'border', 'title' or ''
let chosen = null; // the one tapped: an avatar's or title's ID, or a border's level
let isStill = false; // which version of the border, for one that also moves
let whenClosed = () => {};
let openShopAt = () => {};
/** @param {(category: string) => void} openShop */
export function setUpPicker(openShop) {
  openShopAt = openShop;
}
export const isPicking = () => !!open;
export const forgetPicker = () => {
  open = '';
};

/** @param {'avatar' | 'border' | 'title'} what  @param {() => void} drawProfile */
export function openPicker(what, drawProfile) {
  open = what;
  chosen = inUse();
  isStill = !myLook().moving;
  whenClosed = drawProfile;
  drawPicker();
  drawProfile();
  scrollToTop();
}
export function closePicker() {
  open = '';
  whenClosed();
  scrollToTop();
}

const inUse = () => (open === 'border' ? myLook().border : state[open]);

function drawPicker() {
  const back = labelled(makeButton('Profile', 'fback', closePicker), 'Back to profile');
  back.insertAdjacentHTML('afterbegin', BACK_ARROW);
  const pages = { avatar: avatarPage, border: borderPage, title: titlePage };
  $('pick').replaceChildren(
    back,
    make('h1', '', { avatar: 'Avatar', border: 'Border', title: 'Title' }[open]),
    ...pages[open](),
    make('div', 'sure hid', make('div', 'got'), makeButton(`Change ${open}`, 'wide hid', change)),
  );
  showButton();
}

const toShop = (name, kind) => makeButton(name, 'wide', () => openShopAt(kind));
const avatarPage = () => [
  toShop('More avatars in the shop', 'avatar'),
  ...drawMine('avatar', drawTheme),
  ...THEMES.flatMap(({ name, avatars }) => drawTheme({ name, items: avatars })),
];
const borderPage = () => [
  toShop('Animated borders in the shop', 'border'),
  make('div', 'moving-choice', ...movingChoice()),
  ...wonBorders(),
  make('div', 'bords', ...BORDERS.map(drawBorder)),
];
function titlePage() {
  const mine = drawMine('title', drawTitles);
  const none = choice('');
  none.append('No title');
  return [
    toShop(mine.length ? 'More titles in the shop' : 'Titles in the shop', 'title'),
    ...(mine.length ? [make('div', 'ttls', none), ...mine] : [make('p', 'none', 'You don’t have any titles yet')]),
  ];
}

function change() {
  changeLook(
    open === 'border' && ownsMoving(chosen) ? { border: chosen, borderStill: isStill ? 1 : 0 } : { [open]: chosen },
  );
  closePicker();
}

const ownsMoving = border => owns(borderItem(border));
const isNew = () => chosen !== inUse() || (open === 'border' && ownsMoving(chosen) && isStill === !!myLook().moving);
/** Shows the button for a new one, and above it the achievement a title came from. Ones from the shop don't have one. */
function showButton() {
  const from = open === 'title' && chosen && ACHIEVEMENTS.find(({ reward }) => reward === chosen);
  const box = $('pick').querySelector('.got');
  $('pick')
    .querySelector('.sure')
    .classList.toggle('hid', !isNew() && !from);
  $('pick').querySelector('.sure button').classList.toggle('hid', !isNew());
  box.hidden = !from;
  box.replaceChildren(...(from ? [make('b', '', from.name), make('span', '', from.how)] : []));
}

/** Above the borders: Still or Animated. It's greyed out for a border they only have still, so the page doesn't jump. */
function movingChoice() {
  if (![...ITEMS, ...REWARDS].some(({ id, kind }) => kind === 'border' && owns(id))) return [];
  const hasBoth = ownsMoving(chosen);
  const row = make('div', 'pickof');
  for (const [still, name] of [
    [true, 'Still'],
    [false, 'Animated'],
  ]) {
    const button = makeButton(name, '', () => {
      isStill = still;
      drawMovingChoice();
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

/** Borders they've been given by achievements, which come before the ones from levels. */
function wonBorders() {
  const won = REWARDS.filter(({ id, kind }) => kind === 'border' && owns(id));
  if (!won.length) return [];
  const buttons = won.map(item => {
    const button = choice(borderOf(item));
    button.append(tryOn({ border: borderOf(item), moving: true }), make('b', '', item.name));
    return labelled(button, `${item.name} border`);
  });
  return [make('h2', '', 'From achievements'), make('div', 'bords won', ...buttons), make('h2', '', 'From levels')];
}

/**
 * The ones that are theirs, from achievements and then the shop.
 * @param {(group: { name: string, items: Object[] }) => HTMLElement[]} draw
 */
function drawMine(kind, draw) {
  const mine = items => items.filter(item => item.kind === kind && owns(item.id));
  return [
    ['From achievements', mine(REWARDS)],
    ['From the shop', mine(ITEMS)],
  ].flatMap(([name, items]) => (items.length ? draw({ name, items }) : []));
}

/** A choice that shows as picked when it's tapped. Nothing changes until the button at the bottom is, which only shows for a new one. */
function choice(value) {
  const button = makeButton('', '', () => {
    chosen = value;
    showButton();
    if (open === 'border') drawMovingChoice();
    for (const other of $('pick').querySelectorAll('[aria-pressed]')) {
      other.setAttribute('aria-pressed', other === button);
    }
  });
  button.setAttribute('aria-pressed', value === chosen);
  return button;
}

function drawTheme({ name, items }) {
  const buttons = items.map(avatar => {
    const button = choice(avatar.id);
    button.append(avatarPicture(avatar.id));
    return labelled(button, avatar.name);
  });
  return [make('h2', '', name), make('div', 'faces', ...buttons)];
}

function drawTitles({ name, items: titles }) {
  const buttons = titles.map(title => {
    const button = choice(title.id);
    button.append(titleTag(title.id));
    return labelled(button, title.name);
  });
  return [make('h2', '', name), make('div', 'ttls', ...buttons)];
}

function drawBorder({ level, name }) {
  const mine = myLook();
  const button = choice(level);
  button.append(
    tryOn({ border: level, moving: ownsMoving(level) }),
    make('b', '', name),
    make('small', '', `Lvl ${level}`),
  );
  if (level <= mine.level) return labelled(button, `${name} border`);
  button.disabled = true;
  button.removeAttribute('aria-pressed');
  button.insertAdjacentHTML('beforeend', `<span class="pl">${PADLOCK}</span>`);
  return labelled(button, `${name} border, unlocks at level ${level}`);
}
