// Pieces about words that several screens share.
import { withCommas } from '../core/text.js';
import { longestWord } from '../state/roundInfo.js';
import { $, make } from './dom.js';
import { gridPicture } from './gridPicture.js';

/** Makes an element open a word's meaning when tapped (see definitions.js). */
export function tappable(element, word) {
  element.dataset.w = word;
  element.setAttribute('role', 'button');
  element.tabIndex = 0;
  return element;
}

/** The box with the longest word there was, drawn on the grid. */
export function showLongestWord(boxId, board) {
  const box = $(boxId);
  const word = longestWord(board);
  box.hidden = !word;
  if (!word) return;
  box.innerHTML = gridPicture(board, word);
  box.append(
    make(
      'div',
      '',
      make('span', '', 'Longest possible word'),
      tappable(make('b', '', word), word),
      make('small', '', `${word.length} letters`),
    ),
  );
}

/** A bar for each word length, from `shortest` up to at least 6. `counts` is { length: how many }. */
export function showLengthBars(boxId, counts, note, shortest = 3) {
  const longest = Math.max(6, ...Object.keys(counts).filter(length => counts[length]));
  const most = Math.max(1, ...Object.values(counts));
  const rows = [];
  for (let length = shortest; length <= longest; length++) {
    const amount = counts[length] || 0;
    const bar = make('i', amount ? '' : 'none');
    if (amount) bar.style.width = `${(amount / most) * 100}%`;
    rows.push(
      make(
        'div',
        `l${Math.min(8, length)}`,
        make('span', '', `${length} letters`),
        make('span', '', bar),
        make('b', '', withCommas(amount)),
      ),
    );
  }
  if (note) rows.push(make('p', '', note));
  $(boxId).replaceChildren(...rows);
}

/** One word and what it earned, for the lists in Breakdown. */
export const wordChip = (word, points, className) => tappable(make('span', className, `${word} +${points}`), word);
