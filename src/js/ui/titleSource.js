// Tapping someone's title says how they got it.
import { ACHIEVEMENTS } from '../core/achievements.js';
import { KINDS, itemById, TITLES } from '../core/shopItems.js';
import { TIERS } from '../core/tiers.js';
import { make, makeButton } from './dom.js';
import { boxOnScreen } from './fitScreen.js';
import { tierPill } from './itemPanel.js';
import { titleTag } from './playerColours.js';
import { closeSheet, openSheet } from './sheet.js';

const AROUND = 10; // titles are small, so a tap this close counts
const WHERE = '.nlv, #metitle'; // beside a name, or on your own profile. Not in the shop or Customise, where a tap picks it
const NOT_IN = '#shop, #pick, #sheet, #tv';

/** The title at a tap, if there is one. @param {MouseEvent} event */
function titleAt({ target, clientX: x, clientY: y }) {
  const place = target.closest?.(WHERE);
  const tag = !target.closest?.(NOT_IN) && place?.querySelector('.ttag');
  if (!tag) return null;
  const { left, top, width, height } = boxOnScreen(tag);
  const isThere = x > left - AROUND && x < left + width + AROUND && y > top - AROUND && y < top + height + AROUND;
  return isThere ? tag : null;
}

function showSource(id) {
  const from = ACHIEVEMENTS.find(({ reward }) => reward === id);
  const { tier } = itemById(id);
  openSheet('How to get this title', [
    make('div', 'tsrc', titleTag(id)),
    ...(from
      ? [make('p', 'how', 'Complete the ', make('b', '', from.name), ' achievement'), make('p', 'how small', from.how)]
      : [make('p', 'how', 'Buy it in the shop'), tierPill(tier, `${TIERS[tier].name} ${KINDS.title.toLowerCase()}`)]),
    makeButton('Close', '', closeSheet),
  ]);
}

export function setUpTitleSource() {
  // Before anything else hears it, as in the friends list the whole row is a button
  document.addEventListener(
    'click',
    event => {
      const tag = titleAt(event);
      if (!tag || !TITLES[tag.dataset.title]) return;
      event.stopPropagation();
      event.preventDefault();
      showSource(tag.dataset.title);
    },
    true,
  );
}
