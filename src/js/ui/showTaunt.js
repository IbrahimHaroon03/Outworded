// Shows a taunt from a player. Their circle turns into the emoji for a moment, and lines appear in a strip: inside the taunt bar on
// phones, and at the bottom right on a TV. Neither covers anyone's name.
import { playEffect } from '../audio/effects.js';
import { IS_TV } from '../device.js';
import { $, make, replayClass } from './dom.js';
import { setBadgeEmoji, spareBadge } from './playerColours.js';

const EMOJI_LASTS = 2600;
const LINE_LASTS = 4500; // milliseconds
const POP_HEIGHT = 6;

const emojiTimers = {};
let stripTimer;

/** @param {string} playerId  @param {string} name  @param {{emoji?: string, line?: string}} taunt */
export function showTaunt(playerId, name, { emoji, line }) {
  playEffect('pop', POP_HEIGHT);
  if (line) {
    showStrip(spareBadge(playerId, name), `${name}: ${line}`, LINE_LASTS);
    return;
  }
  setBadgeEmoji(playerId, emoji);
  clearTimeout(emojiTimers[playerId]);
  emojiTimers[playerId] = setTimeout(() => setBadgeEmoji(playerId, ''), EMOJI_LASTS);
  if (canSeeBadge(playerId)) return;
  const badge = spareBadge(playerId, name);
  badge.textContent = emoji;
  badge.classList.add('emo');
  showStrip(badge, name, EMOJI_LASTS);
}

/** Whether the player's circle is on the page, and above the bar. */
function canSeeBadge(playerId) {
  const bottom = $('tbar').hidden ? innerHeight : $('tbar').getBoundingClientRect().top;
  return [...document.querySelectorAll(`[data-p="${playerId}"]`)].some(badge => {
    const box = badge.getBoundingClientRect();
    return box.width && box.top >= 0 && box.bottom <= bottom;
  });
}

/** A new taunt takes the last one's place. */
function showStrip(badge, text, howLong) {
  const strip = $('tstrip');
  const words = make('span', '', text);
  words.dir = 'auto';
  strip.replaceChildren(badge, words);
  strip.hidden = false;
  document.body.classList.add('hasstrip');
  if (IS_TV) sitOnFooter(strip);
  replayClass(strip, 'in');
  clearTimeout(stripTimer);
  stripTimer = setTimeout(hideStrip, howLong);
}
function hideStrip() {
  $('tstrip').hidden = true;
  document.body.classList.remove('hasstrip');
}

/** On a TV it takes the place of the line that says who starts. The page is scaled to fit, so its measurements are scaled back. */
function sitOnFooter(strip) {
  const footer = document.querySelector('#tv .foot');
  if (!footer) return;
  const page = $('tvs').getBoundingClientRect();
  const scale = page.width / $('tvs').offsetWidth;
  const box = footer.getBoundingClientRect();
  strip.style.left = `${(box.left - page.left) / scale}px`;
  strip.style.width = `${box.width / scale}px`;
}

export function clearTaunts() {
  hideStrip();
  for (const playerId in emojiTimers) {
    clearTimeout(emojiTimers[playerId]);
    setBadgeEmoji(playerId, '');
  }
}
