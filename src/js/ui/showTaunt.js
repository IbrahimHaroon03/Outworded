// Shows a taunt in a strip: inside the taunt bar on phones, and at the bottom right on a TV. It never covers anyone's name.
import { playEffect } from '../audio/effects.js';
import { IS_TV } from '../device.js';
import { $, make, replayClass } from './dom.js';
import { playerBadge } from './playerColours.js';

const EMOJI_LASTS = 3000;
const LINE_LASTS = 4500; // milliseconds
const POP_HEIGHT = 6;

let hideTimer;

/** A new taunt takes the last one's place.
 * @param {string} playerId  @param {string} name  @param {{emoji?: string, line?: string}} taunt */
export function showTaunt(playerId, name, { emoji, line }) {
  playEffect('pop', POP_HEIGHT);
  const strip = $('tstrip');
  const words = line ? make('span', '', `${name}: ${line}`) : make('span', '', `${name} `, make('b', '', emoji));
  words.dir = 'auto';
  strip.replaceChildren(playerBadge(playerId, name), words);
  strip.hidden = false;
  document.body.classList.add('hasstrip');
  if (IS_TV) sitOnFooter(strip);
  replayClass(strip, 'in');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(clearTaunts, line ? LINE_LASTS : EMOJI_LASTS);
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
  clearTimeout(hideTimer);
  $('tstrip').hidden = true;
  document.body.classList.remove('hasstrip');
}
