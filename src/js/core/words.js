// What a word is worth.

export const pointsFor = word => Math.max(0, word.length - 2);
export const totalPoints = words => words.reduce((sum, word) => sum + pointsFor(word), 0);

/** How many words there are of each length: { 3: 8, 4: 2 } */
export function countLengths(words) {
  const counts = {};
  for (const word of words) counts[word.length] = (counts[word.length] || 0) + 1;
  return counts;
}

/** The class that gives a word its length's colour. 8 letters and more share one. */
export const lengthClass = word => `l${Math.min(8, word.length)}`;

/** How big a celebration a word gets in the count: 0 (none), 1 (5 letters), 2 (6 letters) or 3 (7 or more). */
export const celebrationLevel = word => Math.max(0, Math.min(3, word.length - 4));
