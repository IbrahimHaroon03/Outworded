// The panel for one thing: a big picture to try it with, its tier, and a button to buy it or use it. The shop and achievements share it.
import { tryMusic } from '../audio/music.js';
import { buyItem } from '../account/coins.js';
import { comesBothWays, KINDS, levelNeeded, priceOf } from '../core/shopItems.js';
import { withCommas } from '../core/text.js';
import { TIERS } from '../core/tiers.js';
import { myLook } from '../state/levels.js';
import { owns } from '../state/owned.js';
import { state } from '../state/store.js';
import { $, make, makeButton } from './dom.js';
import { bigPicture } from './itemPictures.js';
import { coinIcon } from './shopArt.js';
import { closeSheet, isSheetOpen, onSheetClosed, openSheet } from './sheet.js';
import { isInUse, putOn, takeOff, wareOf } from './wearing.js';
import { previewEffect } from './winEffects.js';

let open = null; // { item, isAnimated, message, whenChanged }
let stopPreview = () => {};

export function price(coins, size = 17) {
  const element = make('span', 'cost', withCommas(coins));
  element.insertAdjacentHTML('afterbegin', coinIcon(size));
  return element;
}
export const gem = tier => make('i', `gem t-${tier}`);
export const tierPill = (tier, text) => make('p', `pill t-${tier}`, gem(tier), text);

/**
 * @param {boolean} isAnimated  which one to start on, for a line that comes both ways
 * @param {() => void} whenChanged  after it's bought, used or taken off, so the page behind can keep up
 */
export function openItem(item, isAnimated, whenChanged) {
  open = { item, isAnimated: isAnimated && comesBothWays(item), message: '', whenChanged };
  draw();
}
/** Draws it again if it's on show, as when coins arrive. */
export const refreshItem = () => {
  if (open && isSheetOpen()) drawActions();
};

const tierNow = ({ item, isAnimated }) => (isAnimated ? item.movingTier : item.tier);

function draw() {
  const { item, isAnimated } = open;
  stopPreview();
  openSheet(item.name, [
    make('div', `trial ${item.kind} t-${tierNow(open)}`, ...bigPicture(item, !isAnimated)),
    tierPill(tierNow(open), `${TIERS[tierNow(open)].name} ${KINDS[item.kind].toLowerCase()}`),
    ...(comesBothWays(item) ? [stillOrAnimated()] : []),
    make('div', 'acts'),
    makeButton('Close', '', closeSheet),
  ]);
  drawActions();
  startPreview(item);
}
/** Plays a win effect on the podium in the panel, or somewhere else. Call it with {} to stop whatever's playing. */
export function startPreview({ id, kind }, place = $('shb')) {
  stopPreview();
  stopPreview = () => {};
  if (kind === 'effect') stopPreview = previewEffect(place.querySelector('canvas'), id);
  if (kind === 'music') stopPreview = () => tryMusic();
}

/** Picks which one to look at. It's only worn once they use it. */
function stillOrAnimated() {
  const row = make('div', 'pickof');
  for (const [animated, name] of ['Still', 'Animated'].entries()) {
    const button = makeButton(name, '', () => {
      Object.assign(open, { isAnimated: !!animated, message: '' });
      draw();
    });
    button.setAttribute('aria-pressed', open.isAnimated === !!animated);
    row.append(button);
  }
  return row;
}

const drawActions = () =>
  $('shb')
    .querySelector('.acts')
    ?.replaceChildren(...actions());

/** Use it or Take it off. @param {() => void} then  once it's done */
export function useButton(item, isAnimated, then) {
  const isOn = isInUse(item, isAnimated);
  return makeButton(isOn ? 'Take it off' : 'Use it', `buy${isOn ? ' off' : ''}`, () => {
    if (isOn) takeOff(item);
    else putOn(item, isAnimated);
    then();
  });
}

function actions() {
  const { item, isAnimated, message, whenChanged } = open;
  const says = make('p', 'says', message);
  says.setAttribute('role', 'status');
  const ware = wareOf(item, isAnimated);
  if (owns(ware)) {
    const then = () => {
      open.message = '';
      drawActions();
      whenChanged();
    };
    return [useButton(item, isAnimated, then), says];
  }
  const cost = priceOf(ware, state.ownedItems);
  if (!state.accountId) return [make('p', 'says', price(cost, 20))];
  const level = levelNeeded(item.id);
  if (level > (myLook()?.level || 1)) {
    const locked = makeButton(`Unlocks at lvl ${level}`, 'buy', () => {});
    locked.disabled = true;
    return [locked, make('p', 'says', `Then it costs ${withCommas(cost)}`)];
  }
  const missing = cost - state.coins;
  const button = makeButton('', 'buy', async () => {
    button.disabled = true;
    const mine = open;
    mine.message = await buyItem(ware);
    if (open !== mine || !isSheetOpen()) return;
    drawActions();
    whenChanged();
  });
  if (missing > 0) {
    button.disabled = true;
    button.append('You need ', price(missing, 20), ' more');
    return [button, make('p', 'says', `It costs ${withCommas(cost)}`), says];
  }
  button.append('Buy for ', price(cost, 22));
  return [button, message ? says : make('p', 'says', `You’ll have ${withCommas(-missing)} left`)];
}

export function setUpItemPanel() {
  onSheetClosed(() => {
    stopPreview();
    stopPreview = () => {};
    open = null;
  });
}
