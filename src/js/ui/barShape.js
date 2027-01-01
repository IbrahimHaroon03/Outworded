// The shape of the bars that have a badge on top, on the podium and in the TV's count. The top dips around the badge, with a gap as
// wide as its border and rounded corners either side, and it's partly see-through there so there's no hard edge.
import { reachOf } from './pictures.js';

const CORNER = 9; // how round the dip's corners are
const FADE_PAST = 14; // pixels below the dip where the bar becomes solid
const WIDEST = 500; // wider and taller than any bar, so one picture covers it with no joins
const TALLEST = 900;
const FAINT = '66'; // added to a colour, this makes it 40% solid

/** How badges sit on each kind of bar, in pixels: the gap, and for a round badge and one with a border, half its width and how far
 * its middle is below the top of the bar. The badges in the CSS have to match. */
const PHONE = { gap: 4, round: [25, -15], bordered: [25, -15] };
const onTv = size => ({ gap: 6, round: [size * 0.5, size * -0.09], bordered: [size * 0.41, 0] });
export const BAR = { PHONE, TV_PODIUM: onTv(92), TV_COUNT: onTv(88), TV_THIN: onTv(56) };

/** @param {HTMLElement} badge  @param {HTMLElement} column  what holds the badge and the bar  @param {Object} kind  one of BAR
 * @param {string} colour  the bar's */
export function onBar(badge, column, kind, colour) {
  const isBordered = badge.classList.contains('rg');
  const [half, middle] = isBordered ? kind.bordered : kind.round;
  const radius = (isBordered ? reachOf(badge) : 1) * half + kind.gap;
  const { width, picture } = drawShape(radius, middle);
  badge.classList.add('on-bar');
  for (const [name, value] of Object.entries({
    '--shape': `url("${picture}")`,
    '--dip-width': `${width}px`,
    '--solid-from': `${radius + middle + FADE_PAST}px`,
    '--faint': colour + FAINT,
  })) {
    column.style.setProperty(name, value);
  }
  return badge;
}

/** From the centre to where a corner of the dip starts. */
const reachOfDip = (radius, middle) => Math.sqrt((radius + CORNER) ** 2 - (CORNER - middle) ** 2);

/** The outline of a bar with a dip in its top, for SVG or a canvas. The dip is part of a circle whose middle is at `middle`.
 * @param {number} centre  how far across the dip is */
export function shapePath(radius, middle, centre) {
  const reach = reachOfDip(radius, middle);
  const share = radius / (radius + CORNER);
  const across = reach * share; // where the corner meets the circle
  const down = middle + (CORNER - middle) * share;
  const at = (x, y) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  const left = centre - WIDEST / 2;
  return [
    `M${left} 0H${(centre - reach).toFixed(2)}`,
    `A${CORNER} ${CORNER} 0 0 1 ${at(centre - across, down)}`,
    `A${at(radius, radius)} 0 0 0 ${at(centre + across, down)}`,
    `A${CORNER} ${CORNER} 0 0 1 ${at(centre + reach, 0)}`,
    `H${left + WIDEST}V${TALLEST}H${left}z`,
  ].join('');
}

/** The same, as a picture for a CSS mask. */
function drawShape(radius, middle) {
  const path = shapePath(radius, middle, WIDEST / 2);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDEST}" height="${TALLEST}"><path d="${path}"/></svg>`;
  return { width: reachOfDip(radius, middle) * 2, picture: `data:image/svg+xml,${encodeURIComponent(svg)}` };
}
