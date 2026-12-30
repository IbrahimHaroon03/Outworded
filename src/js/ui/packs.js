// Avatar packs in the shop: every avatar in a theme, for less than buying each one. Any they already have aren't paid for again.
import { buyItem } from '../account/coins.js';
import { itemById, packPrice, PACKS } from '../core/shopItems.js';
import { withCommas } from '../core/text.js';
import { TIER_ORDER } from '../core/tiers.js';
import { state } from '../state/store.js';
import { $, labelled, make, makeButton } from './dom.js';
import { price } from './itemPanel.js';
import { avatarPicture } from './pictures.js';
import { closeSheet, isSheetOpen, openSheet } from './sheet.js';
import { TICK } from './tick.js';

const ON_THE_BOX = 3;
const bestFirst = ids => ids.map(itemById).sort((a, b) => TIER_ORDER.indexOf(b.tier) - TIER_ORDER.indexOf(a.tier) || 0);
const face = id => make('span', 'av', avatarPicture(id));

/** @param {() => void} whenBought */
export const packShelf = whenBought => make('div', 'packs', ...PACKS.map(pack => box(pack, whenBought)));

function box(pack, whenBought) {
  const { missing, price: cost } = packPrice(pack, state.ownedItems);
  const button = makeButton('', 'pack', () => openPack(pack, whenBought));
  const faces = bestFirst(pack.ids).slice(0, ON_THE_BOX);
  button.append(
    make('span', 'heads', ...faces.map(({ id }) => face(id))),
    make('b', '', pack.name),
    make('small', '', `${pack.ids.length} avatars`),
  );
  if (missing.length) button.append(price(cost, 17));
  else button.insertAdjacentHTML('beforeend', `<i class="owntick">${TICK}</i>`);
  return labelled(button, `${pack.name} pack, ${missing.length ? `${withCommas(cost)} coins` : 'owned'}`);
}

let open = null;
function openPack(pack, whenBought) {
  open = pack;
  const faces = bestFirst(pack.ids).map(({ id, name, tier }) => {
    const picture = labelled(make('span', `t-${tier}`, face(id)), name);
    picture.setAttribute('role', 'img');
    if (state.ownedItems.includes(id)) picture.insertAdjacentHTML('beforeend', `<i class="owntick">${TICK}</i>`);
    return picture;
  });
  openSheet(`${pack.name} pack`, [
    make('div', 'packed', ...faces),
    make('div', 'acts', ...actions(pack, whenBought)),
    makeButton('Close', '', closeSheet),
  ]);
}

function actions(pack, whenBought, message = '') {
  const { missing, full, price: cost } = packPrice(pack, state.ownedItems);
  if (!missing.length) return [make('p', 'says', 'You have all of these')];
  const was = make('s', '', withCommas(full));
  const says = make('p', 'says', ...(message ? [message] : [was, ' if you bought them one at a time']));
  says.setAttribute('role', 'status');
  if (!state.accountId) return [make('p', 'says', price(cost, 20)), says];
  const button = makeButton('', 'buy', async () => {
    button.disabled = true;
    const problem = await buyItem(pack.id);
    whenBought();
    if (open !== pack || !isSheetOpen() || !$('shb').querySelector('.packed')) return;
    if (problem) {
      const acts = $('shb').querySelector('.acts');
      acts.replaceChildren(...actions(pack, whenBought, problem));
    } else {
      openPack(pack, whenBought);
    }
  });
  if (cost > state.coins) {
    button.disabled = true;
    button.append('You need ', price(cost - state.coins, 20), ' more');
    return [button, make('p', 'says', `It costs ${withCommas(cost)}`), says];
  }
  button.append('Buy for ', price(cost, 22));
  return [button, says];
}
