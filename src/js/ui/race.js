// The count when there are too many players for columns: a list in order, where rows slide past each other as points come in. Used on
// phones and the TV. Everyone has a row, and the ones without a place on the list are hidden.
import { oneDecimal, ordinal } from '../core/text.js';
import { lengthClass } from '../core/words.js';
import { make } from './dom.js';

const LONGEST = 86; // % of the track, for anyone who isn't winning, so their bar stays clear of their points

/**
 * @param {HTMLElement} box
 * @param {Side[]} sides
 * @param {{ badge: (side: Side) => HTMLElement, nameOf?: (side: Side) => string, colourOf?: (side: Side) => string, mine?: string,
 *   places: number, across?: number }} options  `mine` is the ID of a side that always has a place
 */
export function drawRace(box, sides, { badge, nameOf = side => side.name, colourOf, mine, places, across = 1 }) {
  const shown = Math.min(places, sides.length);
  const down = Math.ceil(shown / across);
  const rows = sides.map(side => {
    const name = nameOf(side);
    const overBar = make('span', 'racename', name); // the same name again in dark, where the bar is behind it
    overBar.setAttribute('aria-hidden', 'true');
    const track = make(
      'div',
      'racetrack',
      make('span', 'racename', name),
      make('i', '', overBar),
      make('span', 'pop'),
      make('b', '', '0'),
    );
    const row = make('div', side.id === mine ? 'racer mine' : 'racer', make('small'), badge(side), track);
    if (colourOf) row.style.setProperty('--c', colourOf(side));
    return row;
  });
  const extra = sides.length - shown;
  box.classList.add('race');
  box.classList.toggle('cut', extra > 0);
  box.style.setProperty('--down', down);
  box.style.setProperty('--across', across);
  box.replaceChildren(...rows, ...(extra ? [make('p', '', `and ${extra} more`)] : []));
  box.race = { rows, sides, mine, shown, down };
}

/** Moves everyone to where their points put them. `word` is the one just counted. */
export function moveRace(box, totals, word) {
  const { rows, sides, mine, shown, down } = box.race;
  const best = Math.max(...totals);
  const order = sides.map((_, i) => i).sort((a, b) => totals[b] - totals[a] || a - b);
  const mySpot = order.findIndex(i => sides[i].id === mine);
  if (mySpot >= shown) order.splice(shown - 1, 0, ...order.splice(mySpot, 1)); // you get the last place on the list
  order.forEach((i, spot) => {
    const row = rows[i];
    const total = totals[i];
    const [place, , track] = row.children;
    const [, bar, pop, points] = track.children;
    const isLeading = best > 0 && total === best;
    const isFinder = word && sides[i].words.includes(word);
    row.classList.toggle('off', spot >= shown);
    row.classList.toggle('lead', isLeading);
    row.style.setProperty('--at-row', spot < shown ? spot % down : down - 1);
    row.style.setProperty('--at-column', spot < shown ? Math.floor(spot / down) : 0);
    bar.style.width = `${isLeading ? 100 : best ? (LONGEST * total) / best : 0}%`;
    place.textContent = best ? ordinal(1 + totals.filter(other => other > total).length) : '';
    points.textContent = oneDecimal(total);
    pop.className = `pop ${word ? lengthClass(word) : ''}`;
    pop.replaceChildren(...(isFinder ? [make('span', '', `+${oneDecimal(sides[i].points[word])}`)] : []));
  });
}
