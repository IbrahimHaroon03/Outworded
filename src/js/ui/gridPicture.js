// A small drawing of a grid with a word marked on it.
import { findPath, tileText } from '../core/grid.js';

const TILE_ON = '#5cc8ff';
const TILE_OFF = '#29477c';
const LINE = '#1a56c4';
const TEXT_ON = '#081630';
const TEXT_OFF = '#a9c2ee';

/** Gives the drawing as SVG text, 100 units wide. With `byLength` the word's tiles use its length's colour (--lc). */
export function gridPicture({ letters, size }, word, byLength) {
  const cell = 100 / size;
  const path = findPath(letters, size, word) || [];
  const middle = square => [((square % size) + 0.5) * cell, (Math.trunc(square / size) + 0.5) * cell];
  const onColour = byLength ? 'style="fill:var(--lc)"' : `fill="${TILE_ON}"`;
  const tiles = letters.map((_, square) => {
    const [x, y] = middle(square);
    return `<rect x="${x - cell * 0.45}" y="${y - cell * 0.45}" width="${cell * 0.9}" height="${cell * 0.9}" rx="${cell * 0.17}" ${path.includes(square) ? onColour : `fill="${TILE_OFF}"`}/>`;
  });
  const text = letters.map((letter, square) => {
    const [x, y] = middle(square);
    return `<text x="${x}" y="${y + cell * 0.19}" text-anchor="middle" font-family="Lilita One,Rubik,sans-serif" font-size="${cell * (letter === 'q' ? 0.42 : 0.54)}" fill="${path.includes(square) ? TEXT_ON : TEXT_OFF}">${tileText(letter)}</text>`;
  });
  const line = path.map(square => middle(square).join()).join(' ');
  const [startX, startY] = path.length ? middle(path[0]) : [0, 0];
  return (
    `<svg viewBox="0 0 100 100" role="img" aria-label="${word} on the grid">${tiles.join('')}` +
    `<polyline points="${line}" fill="none" stroke="${LINE}" stroke-width="${cell * 0.2}" stroke-linejoin="round" stroke-linecap="round" opacity=".55"/>` +
    `<rect ${path.length ? '' : 'visibility="hidden"'} x="${startX - cell * 0.4}" y="${startY - cell * 0.4}" width="${cell * 0.8}" height="${cell * 0.8}" rx="${cell * 0.14}" fill="none" stroke="#fff" stroke-width="${cell * 0.1}"/>` +
    `${text.join('')}</svg>`
  );
}
