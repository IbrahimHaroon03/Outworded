// Screens come in many sizes, so everything grows or shrinks to fit. Ordinary phones held upright are left alone.
import { IS_TV } from '../device.js';
import { isTyping } from './bottomBar.js';
import { make } from './dom.js';

const IS_WIDE = '(min-width: 600px) and (orientation: portrait), (min-width: 560px) and (orientation: landscape)'; // as in css/25-tablet.css
// The room the layouts need, across and down
const UPRIGHT = [760, 1050];
const ON_ITS_SIDE = [1120, 740];
const PHONE = [440, 760];
const NARROWEST = 320; // phones thinner than this, such as the outside of a folding one, shrink a little
const SMALLEST = 0.72; // a page can always scroll, but the writing has to be big enough to read
const TWO_COLUMNS = 1020; // less than this across is too squashed, whatever the height
const BIGGEST = 3;
const BAR = 130; // a browser's own bar, coming and going as the page scrolls, is no taller than this

let zoom = 1;
let fitted = [0, 0];

function fit() {
  const [width, height] = [innerWidth, innerHeight];
  const isOnlyBar = width === fitted[0] && Math.abs(height - fitted[1]) < BAR;
  if (isOnlyBar || (width === fitted[0] && isTyping())) return; // or only the keyboard
  fitted = [width, height];
  const isWide = matchMedia(IS_WIDE).matches;
  const isOnItsSide = width > height;
  const [across, down] = !isWide ? PHONE : isOnItsSide ? ON_ITS_SIDE : UPRIGHT;
  const room = Math.min(width / across, height / down);
  const smallest = !isWide
    ? Math.min(1, width / NARROWEST)
    : isOnItsSide
      ? Math.min(SMALLEST, width / TWO_COLUMNS)
      : SMALLEST;
  zoom = Math.min(BIGGEST, Math.max(smallest, room));
  const { style } = document.documentElement;
  if (zoom === 1) {
    for (const name of ['--grow', '--vh', '--vw', '--cq']) style.removeProperty(name);
    return;
  }
  // Browsers disagree on whether vh and vw count the zoom, so they're given in pixels
  style.setProperty('--grow', zoom);
  style.setProperty('--vh', `${height / 100 / zoom}px`);
  style.setProperty('--vw', `${width / 100 / zoom}px`);
  style.setProperty('--cq', cqwIsOutBy());
}

/** How many times too big this browser makes letters sized in cqw when the page has grown: 1 if it gets it right. */
function cqwIsOutBy() {
  const inside = make('div');
  const box = make('div', '', inside);
  box.style.cssText = 'position:absolute;visibility:hidden;width:200px;container-type:inline-size';
  inside.style.cssText = 'width:1em;font-size:50cqw';
  document.body.append(box);
  const width = inside.offsetWidth;
  box.remove();
  return width / 100 || 1;
}

export function setUpFitScreen() {
  if (IS_TV) return;
  fit();
  addEventListener('resize', fit);
}

/** Pixels on the screen, as pixels in the page's own styles. */
export const inPage = pixels => pixels / zoom;

/** Where something is on the screen, in the same pixels as a finger. Browsers disagree on whether that counts the zoom, so it's
 * checked against the page, whose width is known. */
export function boxOnScreen(element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  if (zoom === 1) return { left, top, width, height };
  const scale = document.documentElement.clientWidth / document.body.getBoundingClientRect().width;
  return { left: left * scale, top: top * scale, width: width * scale, height: height * scale };
}
