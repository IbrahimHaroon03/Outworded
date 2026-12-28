// Shows a taunt beside whoever sent it: emojis float up, and lines appear in a speech bubble. Used on phones and on the TV.
import { playEffect } from '../audio/effects.js';
import { IS_TV } from '../device.js';
import { $, make } from './dom.js';

const EMOJI_LASTS = 2400;
const LINE_LASTS = 3800; // milliseconds
const COPIES = 3;
const EDGE = 8;
const POP_HEIGHT = 6;

/** The parts already showing for each player, so a new line takes the place of their last one. */
const lines = {};

/** @param {string} playerId  @param {string} name  @param {{emoji?: string, line?: string}} taunt */
export function showTaunt(playerId, name, { emoji, line }) {
  const stage = stageArea();
  const badge = findBadge(playerId);
  const isInRow = !!badge?.closest('.pr,.r,.rr,#rest');
  playEffect('pop', POP_HEIGHT);
  if (line) showLine(playerId, badge ? line : `${name}: ${line}`, badge, isInRow, stage);
  else floatEmoji(emoji, badge ? '' : name, badge, isInRow, stage);
}

/** Where taunts are drawn. The TV's page is scaled to fit the screen, so its measurements are scaled back. */
function stageArea() {
  const box = $('taunts');
  if (!IS_TV) return { box, left: -scrollX, top: -scrollY, scale: 1, width: document.documentElement.clientWidth };
  const { left, top, width } = $('tvs').getBoundingClientRect();
  return { box, left, top, scale: width / $('tvs').offsetWidth, width: $('tvs').offsetWidth };
}
const place = (element, { left, top, scale }) => {
  const box = element.getBoundingClientRect();
  return {
    left: (box.left - left) / scale,
    top: (box.top - top) / scale,
    right: (box.right - left) / scale,
    width: box.width / scale,
    height: box.height / scale,
  };
};

/** The player's circle, if it's on the page and can be seen above the bar. */
function findBadge(playerId) {
  const bottom = $('tbar').hidden ? innerHeight : $('tbar').getBoundingClientRect().top;
  return [...document.querySelectorAll(`[data-p="${playerId}"]`)].find(badge => {
    const box = badge.getBoundingClientRect();
    return box.width && box.top >= 0 && box.bottom <= bottom;
  });
}

function showLine(playerId, text, badge, isInRow, stage) {
  lines[playerId]?.remove();
  const bubble = make('div', `tline${badge ? (isInRow ? ' side' : ' below') : ''}`, text);
  lines[playerId] = bubble;
  stage.box.append(bubble);
  const { offsetWidth: width, offsetHeight: height } = bubble;
  const spot = badge ? place(badge, stage) : overBar(stage);
  let left = spot.left + spot.width / 2 - width / 2;
  let top = badge ? spot.top + spot.height + 8 : spot.top - height - 8; // on the podium, on the player's own bar
  if (isInRow) {
    left = place(badge.parentNode, stage).right - width - 10;
    top = spot.top + spot.height / 2 - height / 2;
  }
  left = Math.max(EDGE, Math.min(stage.width - width - EDGE, left));
  bubble.style.left = `${left}px`;
  bubble.style.top = `${top}px`;
  bubble.style.setProperty('--tail', `${spot.left + spot.width / 2 - left}px`);
  setTimeout(() => {
    bubble.remove();
    if (lines[playerId] === bubble) delete lines[playerId];
  }, LINE_LASTS);
}

function floatEmoji(emoji, name, badge, isInRow, stage) {
  const spot = badge ? place(badge, stage) : overBar(stage);
  const middle = isInRow ? place(badge.parentNode, stage).right - spot.width * 1.6 : spot.left + spot.width / 2;
  const group = make(
    'div',
    `temoji${isInRow ? ' side' : ''}`,
    ...Array.from({ length: COPIES }, () => make('i', '', emoji)),
  );
  if (name) group.append(make('b', '', name));
  group.style.left = `${middle}px`;
  group.style.top = `${spot.top}px`;
  stage.box.append(group);
  setTimeout(() => group.remove(), EMOJI_LASTS);
}

/** For someone whose circle can't be seen: just above the bar, or near the bottom of a TV. */
function overBar(stage) {
  if (IS_TV) return { left: stage.width / 2, top: $('tvs').offsetHeight - 80, width: 0, height: 0 };
  const bar = $('tbar');
  const top = bar.hidden ? innerHeight - 60 : bar.getBoundingClientRect().top;
  return { left: stage.width / 2, top: top + scrollY - 6, width: 0, height: 0 };
}

export function clearTaunts() {
  $('taunts').replaceChildren();
}
