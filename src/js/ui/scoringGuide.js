// "How scoring works". Any button with `data-how` opens it.
import { pointsFor } from '../core/words.js';
import { make, makeButton } from './dom.js';
import { closeSheet, openSheet } from './sheet.js';

const RULES = [
  [
    'Double points',
    'If nobody else finds your word, it scores double. A 5 letter word would get you 6 points instead of 3.',
  ],
  [
    'In the count',
    '+6 is how many points a word scored. ×2 means it was doubled, and that’s already included in the points.',
  ],
  [
    'In Teams',
    'A word only scores double if nobody else finds it, and that includes your teammates. If two teammates find the same word, they both score.',
  ],
  ['On your own', 'There are no double points in Daily or Time challenge.'],
];

function showScoringGuide() {
  const table = make(
    'div',
    'how',
    ...[3, 4, 5, 6, 7].map(length => {
      const points = pointsFor('x'.repeat(length));
      return make(
        'div',
        `l${length}`,
        make('b', '', points),
        points === 1 ? 'point' : 'points',
        make('span', '', `${length} letters`),
      );
    }),
  );
  openSheet('How scoring works', [
    make('p', '', 'Longer words are worth more points. Each extra letter adds 1 more.'),
    table,
    ...RULES.flatMap(([title, text]) => [make('h3', '', title), make('p', '', text)]),
    makeButton('Close', '', closeSheet),
  ]);
}

export function setUpScoringGuide() {
  document.addEventListener('click', event => {
    if (event.target.closest?.('[data-how]')) showScoringGuide();
  });
}
