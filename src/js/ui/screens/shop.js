// The Shop: everything for sale, sorted by tier, and a page about coins. Tapping something opens its panel (ui/itemPanel.js).
import { settleCoins } from '../../account/coins.js';
import {
  avatarTheme,
  AVATAR_THEMES,
  EARN,
  KIND_NAMES,
  levelNeeded,
  REWARDS,
  STREAK_DAYS,
  WARES,
} from '../../core/shopItems.js';
import { TIER_ORDER, TIERS } from '../../core/tiers.js';
import { owns } from '../../state/owned.js';
import { state } from '../../state/store.js';
import { $, labelled, make, makeButton, scrollToTop } from '../dom.js';
import { gem, openItem, price, refreshItem } from '../itemPanel.js';
import { smallPicture } from '../itemPictures.js';
import { packShelf } from '../packs.js';
import { TICK } from '../tick.js';
import { isInUse } from '../wearing.js';

const BACK_ARROW =
  '<svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2L2 10l8 8"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>';
const ON_A_SHELF = 9;
const ON_SCREEN = 4; // shelves

let isCoinsOpen = false;
let category = 'all'; // or 'owned', or a kind
let tierShown = 'all';
let scrollBefore = 0;
let createAccount = () => {};

export const isShopPageOpen = () => isCoinsOpen;
export function forgetShopPage() {
  isCoinsOpen = false;
}
function openCoins() {
  scrollBefore = scrollY;
  isCoinsOpen = true;
  drawShop();
  scrollToTop();
}
/** Opens the shop on one kind of thing. */
export function showInShop(kind) {
  category = kind;
  tierShown = 'all';
  drawShop();
  $('shop').querySelector('.chs [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
export function closeShopPage() {
  forgetShopPage();
  drawShop();
  scrollTo(0, scrollBefore);
}

/** For while it's sliding in. As it was left will do if there's something there, as it's drawn properly once it's open. */
export function peekAtShop() {
  if (!$('shop').querySelector('.shelf')) drawShop(true);
}
/** @param {boolean} [isPeek]  only what fits on the screen, while it's sliding in */
export function drawShop(isPeek) {
  refreshItem();
  if (!state.accountId) {
    $('shop').replaceChildren(make('h1', '', 'Shop'), accountCard(), ...filters(), ...shelves(isPeek));
    return;
  }
  // Each shelf stays as far along as it was
  const along = [...$('shop').querySelectorAll('.side')].map(({ dataset, scrollLeft }) => [dataset.kind, scrollLeft]);
  const packsAlong = $('shop').querySelector('.packs')?.scrollLeft;
  $('shop').replaceChildren(...(isCoinsOpen ? coinsPage() : [header('Shop'), ...filters(), ...shelves(isPeek)]));
  for (const [kind, scrolled] of along) {
    const shelf = scrolled && $('shop').querySelector(`.side[data-kind=${kind}]`);
    if (shelf) shelf.scrollLeft = scrolled;
  }
  const packs = packsAlong && $('shop').querySelector('.packs');
  if (packs) packs.scrollLeft = packsAlong;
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
function header(title) {
  const coins = labelled(makeButton('', 'bal', openCoins), `${state.coins} coins`);
  coins.append(price(state.coins, 20));
  if (isCoinsOpen) {
    coins.disabled = true;
    return make('div', 'hd', make('h1', '', title), coins);
  }
  const help = labelled(makeButton('?', 'qm', openCoins), 'How to earn coins');
  return make('div', 'hd', make('h1', '', title), help, coins);
}

// ---------- which ones to show ----------
function filters() {
  const chips = make('div', 'chs');
  for (const [id, name] of Object.entries({ all: 'All', owned: 'Owned', ...KIND_NAMES })) {
    if (id === 'owned' && !owned().length) continue;
    const chip = makeButton(name, '', () => choose(id));
    chip.setAttribute('aria-pressed', category === id);
    chips.append(chip);
  }
  const tiers = make('div', 'tiers');
  for (const [id, name] of [['all', 'All'], ...TIER_ORDER.map(tier => [tier, TIERS[tier].name])]) {
    const button = makeButton('', id === 'all' ? '' : `t-${id}`, () => {
      tierShown = id;
      drawKeepingChips();
    });
    button.append(...(id === 'all' ? [] : [gem(id)]), name);
    button.setAttribute('aria-pressed', tierShown === id);
    tiers.append(button);
  }
  return [chips, tiers];
}
function choose(kind) {
  category = kind;
  drawKeepingChips();
}
function drawKeepingChips() {
  const { scrollLeft } = $('shop').querySelector('.chs');
  drawShop();
  const chips = $('shop').querySelector('.chs');
  chips.scrollLeft = scrollLeft;
  chips.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

const asWare = item => ({ ...item, ware: item.id, isAnimated: false });
const byTier = (a, b) => TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier);
/** Everything that's theirs, with rewards from achievements. */
const owned = () => [...WARES, ...REWARDS.map(asWare)].filter(({ ware }) => owns(ware));
const inTier = wares => wares.filter(({ tier }) => tierShown === 'all' || tier === tierShown).sort(byTier);

// ---------- everything for sale ----------
function shelves(isPeek) {
  if (category === 'all') return everyKind(isPeek);
  if (category === 'owned') return yours();
  const wares = inTier(WARES.filter(({ kind }) => kind === category));
  if (!wares.length) return [nothing()];
  const packs = category === 'avatar' && tierShown === 'all' ? [packHeading(), packShelf(drawShop)] : [];
  const tiers = TIER_ORDER.flatMap(tier => {
    const these = wares.filter(ware => ware.tier === tier);
    if (!these.length) return [];
    const heading = make(
      'div',
      `tierh t-${tier}`,
      gem(tier),
      make('h2', '', TIERS[tier].name),
      price(TIERS[tier].price, 19),
    );
    return [heading, ...(category === 'avatar' ? byTheme(these) : [shelf(category, these)])];
  });
  return [...packs, ...tiers];
}
const packHeading = () => make('div', 'tierh', make('h2', '', 'Packs'), make('span', 'off', '20% off'));
const A_ROW = 4;
/** Avatars have a heading for each theme. Themes with only one or two share a row. */
const byTheme = wares => [
  make(
    'div',
    'thms',
    ...AVATAR_THEMES.flatMap(theme => {
      const these = wares.filter(({ id }) => avatarTheme(id) === theme);
      if (!these.length) return [];
      const group = make('div', '', make('h3', '', theme), shelf('avatar', these));
      group.style.setProperty('--n', `${Math.min(A_ROW, these.length)}`);
      return [group];
    }),
  ),
];
function nothing() {
  const what = category === 'all' || category === 'owned' ? 'things' : KIND_NAMES[category].toLowerCase();
  return make('p', 'none', `No ${TIERS[tierShown].name.toLowerCase()} ${what} yet`);
}
const shelf = (kind, wares, className = '') => make('div', `shelf k-${kind}${className}`, ...wares.map(box));

/** A row of each kind that goes sideways, with the best first. */
function everyKind(isPeek) {
  return Object.keys(KIND_NAMES)
    .slice(0, isPeek ? ON_SCREEN : undefined)
    .flatMap(kind => {
      const wares = inTier(WARES.filter(ware => ware.kind === kind));
      if (!wares.length) return [];
      const seeAll = makeButton(`See all ${wares.length}`, 'all', () => {
        choose(kind);
        scrollToTop();
      });
      labelled(seeAll, `See all ${wares.length} ${KIND_NAMES[kind].toLowerCase()}`);
      const row = shelf(kind, wares.reverse().slice(0, ON_A_SHELF), ' side');
      row.dataset.kind = kind;
      return [make('div', 'sh', make('h2', '', KIND_NAMES[kind]), seeAll), row];
    });
}
function yours() {
  const wares = inTier(owned());
  if (!wares.length) return [nothing()];
  return Object.keys(KIND_NAMES).flatMap(kind => {
    const these = wares.filter(ware => ware.kind === kind);
    return these.length ? [make('div', 'sh', make('h2', '', KIND_NAMES[kind])), shelf(kind, these)] : [];
  });
}

/** One thing. Its shape suits what it is, which the CSS decides. An avatar's name is only in its panel. */
function box(ware) {
  const { id, kind, name, tier, isAnimated } = ware;
  const isMine = owns(ware.ware);
  const isOn = isMine && isInUse(ware, isAnimated);
  const button = makeButton('', `it t-${tier}${isOn ? ' on' : ''}`, () => openItem(ware, isAnimated, drawShop));
  button.append(make('span', 'ph', smallPicture(ware, !isAnimated)));
  if (!['title', 'card', 'avatar'].includes(kind)) button.append(make('b', '', name));
  if (levelNeeded(id)) button.append(make('small', '', `Lvl ${levelNeeded(id)}`));
  if (kind === 'music') button.insertAdjacentHTML('beforeend', `<i class="musicdot">${PLAY}</i>`);
  if (isMine) button.insertAdjacentHTML('beforeend', `<i class="owntick">${TICK}</i>`);
  const about = [name, isAnimated && 'animated', TIERS[tier].name, isOn ? 'in use' : isMine && 'owned'];
  return labelled(button, about.filter(Boolean).join(', '));
}

// ---------- coins ----------
function coinsPage() {
  const back = labelled(makeButton('Shop', 'fback', closeShopPage), 'Back to the shop');
  back.insertAdjacentHTML('afterbegin', BACK_ARROW);
  const ways = [
    ['Find a word', EARN.word],
    ['Win a round', EARN.win],
    ['Play the daily', EARN.daily],
    [`${STREAK_DAYS} day streak`, EARN.streak],
    ['Go up a level', EARN.level],
  ].map(([what, coins]) => make('div', 'rw', what, price(coins, 18)));
  return [back, header('Coins'), make('div', 'card', make('h2', '', 'How to earn them'), ...ways)];
}

/** @param {() => void} openAccount */
export function setUpShop(openAccount) {
  createAccount = openAccount;
}
/** Hears the real amount now and then while the page is open. */
export const refreshShop = () => {
  if (state.accountId) settleCoins();
};
