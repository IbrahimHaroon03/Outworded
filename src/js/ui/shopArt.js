// Pictures for the shop: the coin, a small still of each win effect, and putting a name card behind a row.
export const coinIcon = size =>
  `<svg class="cn" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="10.500" fill="#b97a00"/><circle cx="12" cy="11.500" r="10.500" fill="#ffc93a"/><circle cx="12" cy="11.500" r="7.500" fill="#ffe07a"/><path d="M7.800 8.500l1.900 6 2.300-5 2.300 5 1.900-6" fill="none" stroke="#a86a00" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** Shows a name card behind an element, if there is one. The colours are in 14-shop.css. */
export function wearCard(element, card) {
  if (card) element.dataset.card = card;
  return element;
}

function burst(x, y, radius, colour) {
  let shape = '';
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    const at = (share, turn = 0) =>
      [x + Math.cos(angle + turn) * radius * share, y + Math.sin(angle + turn) * radius * share]
        .map(n => n.toFixed(1))
        .join(' ');
    const [dotX, dotY] = at(1.1, 0.26).split(' ');
    shape += `<path d="M${at(0.4)}L${at(1)}" stroke="${colour}" stroke-width="${radius / 9}" stroke-linecap="round"/><circle cx="${dotX}" cy="${dotY}" r="${radius / 14}" fill="${colour}"/>`;
  }
  return shape;
}
const each = (places, draw) => places.map(place => draw(...place)).join('');
const LEAF = 'M0-9C6-5 6 4 0 9C-6 4-6-5 0-9z';
const PICTURES = {
  fireworks: () => burst(38, 36, 24, '#ffd84a') + burst(84, 28, 19, '#5cc8ff') + burst(72, 60, 14, '#ff7a6b'),
  gold: () =>
    each(
      [
        [22, 20, 9, 0.5],
        [52, 14, 7, 1],
        [84, 24, 10, 0.7],
        [104, 52, 7, 0.4],
        [34, 52, 8, 1],
        [66, 48, 10, 0.45],
        [14, 66, 6, 0.8],
        [90, 68, 7, 1],
      ],
      (x, y, r, flat) =>
        `<g transform="translate(${x} ${y}) scale(${flat} 1)"><circle r="${r}" fill="#e0a008"/><circle r="${r * 0.72}" fill="#ffe07a"/></g>`,
    ),
  snow: () =>
    each(
      [
        [16, 18, 3],
        [34, 40, 4.5],
        [52, 14, 2.5],
        [62, 56, 3.5],
        [80, 26, 5],
        [100, 46, 3],
        [94, 68, 4],
        [22, 64, 3.5],
        [108, 14, 2.5],
        [46, 70, 2.5],
      ],
      (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#eaf6ff"/>`,
    ),
  leaves: () =>
    each(
      [
        [22, 22, 30, '#f08a3c'],
        [54, 16, 110, '#e0532f'],
        [88, 24, 60, '#ffc04a'],
        [36, 56, 150, '#e0532f'],
        [70, 52, 20, '#ffc04a'],
        [102, 60, 130, '#f08a3c'],
      ],
      (x, y, turn, colour) =>
        `<g transform="translate(${x} ${y}) rotate(${turn}) scale(1.200)"><path d="${LEAF}" fill="${colour}"/><path d="M0-6V12" stroke="#7a3413" stroke-width="1"/></g>`,
    ),
  balloons: () =>
    each(
      [
        [28, 32, '#ff6f61'],
        [60, 24, '#5cc8ff'],
        [92, 36, '#ffd84a'],
      ],
      (x, y, colour) =>
        `<path d="M${x} ${y + 16}q-5 12 1 26" fill="none" stroke="#a9c2ee" stroke-width="1.200"/><ellipse cx="${x}" cy="${y}" rx="13" ry="16" fill="${colour}"/><path d="M${x - 3} ${y + 19}h6l-3-5z" fill="${colour}"/><ellipse cx="${x - 4.5}" cy="${y - 6}" rx="3" ry="4.500" fill="#fff" opacity=".5"/>`,
    ),
};
export const effectPicture = id => `<svg viewBox="0 0 120 80" aria-hidden="true">${PICTURES[id]()}</svg>`;
