// Choosing an avatar or a border: two pages that open from Profile.
import { BORDERS, THEMES } from '../../core/looks.js';
import { borderItem, ITEMS } from '../../core/shopItems.js';
import { myLook } from '../../state/levels.js';
import { state } from '../../state/store.js';
import { $, labelled, make, makeButton, scrollToTop } from '../dom.js';
import { changeLook } from '../levelCard.js';
import { avatarPicture } from '../pictures.js';
import { canBorderMove } from '../movingBorders.js';
import { tryOn } from '../playerColours.js';

const BACK_ARROW =
  '<svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2L2 10l8 8"/></svg>';
const PADLOCK =
  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

let open = ''; // 'avatar', 'border' or ''
let chosen = null; // the one tapped: an avatar's id or a border's level
let isStill = false; // which version of the border, for one that also moves
let whenClosed = () => {};
let openShopAt = () => {};
/** @param {(category: string, item?: string) => void} openShop */
export function setUpPicker(openShop) {
  openShopAt = openShop;
}
export const isPicking = () => !!open;
export const forgetPicker = () => {
  open = '';
};

/** @param {'avatar' | 'border'} what  @param {() => void} drawProfile */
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

const inUse = () => (open === 'avatar' ? state.avatar : myLook().border);

function drawPicker() {
  const back = labelled(makeButton('Profile', 'fback', closePicker), 'Back to profile');
  back.insertAdjacentHTML('afterbegin', BACK_ARROW);
  $('pick').replaceChildren(
    back,
    ...(open === 'avatar'
      ? [make('h1', '', 'Avatar'), ...drawBought(), ...THEMES.flatMap(drawTheme)]
      : [
          make('h1', '', 'Border'),
          make('div', 'bords', ...BORDERS.map(drawBorder)),
          make('div', '', ...movingChoice()),
        ]),
    make('div', 'sure hid', makeButton(open === 'avatar' ? 'Change avatar' : 'Change border', 'wide', change)),
  );
}

function change() {
  changeLook(
    open === 'border' && ownsMoving(chosen) ? { border: chosen, borderStill: isStill ? 1 : 0 } : { [open]: chosen },
  );
  closePicker();
}

const ownsMoving = level => state.ownedItems.includes(borderItem(level));
const isNew = () => chosen !== inUse() || (open === 'border' && ownsMoving(chosen) && isStill === !!myLook().moving);
const showButton = () => $('pick').querySelector('.sure').classList.toggle('hid', !isNew());

/** Under the borders: Still or Animated if they have both, or the way to the shop. */
function movingChoice() {
  if (!canBorderMove(chosen)) return [];
  if (!ownsMoving(chosen)) {
    return [makeButton('See it animated in the shop', 'wide', () => openShopAt('border', borderItem(chosen)))];
  }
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
    button.setAttribute('aria-pressed', isStill === still);
    row.append(button);
  }
  return [row];
}
const drawMovingChoice = () =>
  $('pick')
    .querySelector('.bords')
    .nextSibling.replaceChildren(...movingChoice());

/** Avatars they've bought, and the way to more. */
function drawBought() {
  const bought = ITEMS.filter(({ id, kind }) => kind === 'avatar' && state.ownedItems.includes(id));
  return [
    ...(bought.length ? drawTheme({ name: 'From the shop', avatars: bought }) : []),
    makeButton('More avatars in the shop', 'wide', () => openShopAt('avatar')),
  ];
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

function drawTheme({ name, avatars }) {
  const buttons = avatars.map(avatar => {
    const button = choice(avatar.id);
    button.append(avatarPicture(avatar.id));
    return labelled(button, avatar.name);
  });
  return [make('h2', '', name), make('div', 'faces', ...buttons)];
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
