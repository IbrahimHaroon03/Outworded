// Pictures for the shop: the coin, a small still of each win effect, a record for each music pack, and putting a name card behind a row.
import { make } from './dom.js';

export const coinIcon = size =>
  `<svg class="cn" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="10.500" fill="#b97a00"/><circle cx="12" cy="11.500" r="10.500" fill="#ffc93a"/><circle cx="12" cy="11.500" r="7.500" fill="#ffe07a"/><path d="M7.800 8.500l1.900 6 2.300-5 2.300 5 1.900-6" fill="none" stroke="#a86a00" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** For Grandmaster and Supernova: [across, down, seconds] in shares of the tag. */
const TITLE_SPARKS = [
  [-6, -20, 0],
  [18, -45, 0.3],
  [44, -34, 0.8],
  [68, -48, 1.2],
  [92, -28, 0.5],
  [106, 10, 1.5],
  [103, 74, 0.9],
  [66, 108, 0.2],
  [28, 104, 1.1],
  [-5, 78, 1.6],
];
export const titleSparks = () =>
  TITLE_SPARKS.map(([x, y, seconds]) => {
    const spark = make('b');
    spark.style.cssText = `left:${x}%;top:${y}%;animation-delay:-${seconds}s`;
    spark.setAttribute('aria-hidden', true);
    return spark;
  });

/** For Thunderstruck: [across, down, which way it points, seconds]. */
const TITLE_BOLTS = [
  [-7, -75, -25, 0],
  [30, -110, 10, 0.7],
  [70, -105, -12, 1.3],
  [101, -60, 30, 0.4],
  [16, 88, 200, 1],
  [84, 84, 160, 1.7],
];
export const titleBolts = () =>
  TITLE_BOLTS.map(([x, y, turn, seconds]) => {
    const bolt = make('b');
    bolt.innerHTML = `<svg viewBox="0 0 18 24" aria-hidden="true"><path d="M9 0L2 12h6L4 24 16 9H9l5-9z" fill="#ffe14a" stroke="#fff" stroke-width="1.400"/></svg>`;
    bolt.style.cssText = `left:${x}%;top:${y}%;--turn:${turn}deg;animation-delay:-${seconds}s`;
    return bolt;
  });

/** The layers of each name card that moves, and how each one goes: l and r across, d and u down and up. See 15-moving-cards.css. */
const MOVING = {
  tide: ['l', 'r', 'l'],
  rain: ['l', 'd'],
  snowy: ['still', 'd', 'd'],
  embers: ['l', 'u', 'u'],
  sky: ['l', 'l'],
  tank: ['still', 'l', 'r', 'u'],
  warp: ['l', 'l', 'l'],
  drive: ['l', 'l', 'bob'],
  shine: ['glint', 'sweep'],
  volcano: ['edge', 'glare', 'smoke', 'smoke', 'smoke', 'cone', 'bomb', 'bomb', 'bomb', 'bomb', 'bomb', 'bomb'],
  tentacles: ['edge', 'arm', 'arm', 'arm', 'l', 'l'],
  strike: ['edge', 'l', 'd', 'hills', 'bolt', 'bolt', 'flash'],
  launch: ['edge', 'pad', 'puff', 'puff', 'puff', 'puff', 'puff', 'puff', 'puff', 'burn', 'rocket'],
  fireflies: ['u'],
  nova: ['edge', 'sun', 'shock', 'shock late'],
  cave: ['edge', 'flicker', 'drake', 'gleam', 'roar', 'hoard', 'glint'],
};
/** Shows a name card behind an element, if there is one. The pictures are in the CSS. */
export function wearCard(element, card) {
  if (!card) return element;
  element.dataset.card = card;
  if (!MOVING[card]) return element;
  const layers = make(
    'span',
    'cardfilm',
    ...MOVING[card].map(way => make('s', way, ...(way === 'edge' ? [make('u')] : []))),
  );
  layers.setAttribute('aria-hidden', true);
  layers.style.setProperty('--t', (performance.now() / 1000).toFixed(2));
  element.classList.add('moving');
  element.append(layers);
  return element;
}

const DISC = (label, detail) =>
  `<circle cx="60" cy="40" r="31" fill="#0a1226"/><circle cx="60" cy="40" r="25" fill="none" stroke="#24355e" stroke-width="1.500"/><circle cx="60" cy="40" r="20" fill="none" stroke="#24355e" stroke-width="1.500"/><circle cx="60" cy="40" r="15" fill="${label}"/>${detail}`;
/** A record for each music pack. */
const RECORDS = {
  '': [
    '#7f93b8',
    '<path d="M57 47V32l10-3v14" stroke="#fff" stroke-width="2.200" fill="none" stroke-linejoin="round"/><circle cx="54.500" cy="47" r="3" fill="#fff"/><circle cx="64.500" cy="43.500" r="3" fill="#fff"/>',
  ],
  fiddle: [
    '#a5522d',
    '<path d="M60 28v20" stroke="#ffe0b0" stroke-width="2"/><path d="M60 34c-5 0-5 4-3 6-3 2-3 9 3 9s6-7 3-9c2-2 2-6-3-6z" fill="#ffb45c"/><path d="M69 31L55 49" stroke="#fff" stroke-width="1.500"/>',
  ],
  whistle: [
    '#5a86c4',
    '<path d="M48 42l22-9 2 4-22 9z" fill="#ffe07a"/><path d="M56 39.500l.1 0M61 37.500l.1 0M66 35.500l.1 0" stroke="#5a3a10" stroke-width="2.400" stroke-linecap="round"/>',
  ],
  steelduo: [
    '#ffb45c',
    '<path d="M49 36v5q0 7 11 7t11-7v-5z" fill="#7f93b5"/><ellipse cx="60" cy="36" rx="11" ry="4.500" fill="#dfe9fa"/><path d="M56 35.500h2M62 36.500h2" stroke="#7f93b5" stroke-width="1.800"/>',
  ],
  synthduo: [
    '#8a4fd0',
    '<path d="M48 34h24v13H48z" fill="#fff"/><path d="M54 34v13M60 34v13M66 34v13" stroke="#8a4fd0" stroke-width="1"/><path d="M52.500 34h3v7h-3zM58.500 34h3v7h-3zM64.500 34h3v7h-3z" fill="#1a1040"/>',
  ],
  arcade: [
    '#ff6f91',
    '<path d="M50 46h20v5H50z" fill="#fff"/><path d="M60 46V36" stroke="#fff" stroke-width="3"/><circle cx="60" cy="34" r="4.500" fill="#ffe07a"/>',
  ],
  west: [
    '#d98a45',
    '<path d="M46 45q14 5 28 0-2-3-7-3-1-10-4-10-2 0-3 1-1-1-3-1-3 0-4 10-5 0-7 3z" fill="#5a2f16"/><path d="M53 41q7 2 14 0" stroke="#ffe0a0" stroke-width="1.800" fill="none"/>',
  ],
  medieval: [
    '#4e8f5b',
    '<path d="M52 31h16v9c0 5-4 8-8 10-4-2-8-5-8-10z" fill="#f3e7c4"/><path d="M60 32v16M53 38h14" stroke="#4e8f5b" stroke-width="2.200"/>',
  ],
  synth: [
    '#2b2f7a',
    '<circle cx="60" cy="39" r="9" fill="#ff9d42"/><path d="M50 40h20M50 43.500h20M51 47h18" stroke="#2b2f7a" stroke-width="1.600"/>',
  ],
  island: [
    '#5cc8ff',
    '<path d="M59 50q0-8 3-13" stroke="#7a4a1e" stroke-width="2.600" fill="none"/><path d="M62 37q-9-6-13 1 7-2 13-1zq-3-8-9-8 4 4 9 8zq4-8 9-6-5 2-9 6zq8-4 11 3-5-4-11-3z" fill="#1f8f4e"/>',
  ],
};
/** The ones that rise look like the pack they came from, with a gold edge that glows. */
const RISES_FROM = { medievalrising: 'medieval', islandrising: 'island' };
const GOLD_EDGE =
  '<circle cx="60" cy="40" r="35" fill="none" stroke="#ffb42a" stroke-width="6" opacity=".3"/><circle cx="60" cy="40" r="32" fill="none" stroke="#ffc93a" stroke-width="2.500"/><path d="M36 12l1.800 4.200 4.200 1.800-4.200 1.800L36 24l-1.800-4.200L30 18l4.200-1.800zM86 56l1.500 3.500L91 61l-3.500 1.500L86 66l-1.500-3.500L81 61l3.500-1.500z" fill="#fff3b0"/>';
export function recordPicture(id) {
  const from = RISES_FROM[id];
  return `<svg viewBox="0 0 120 80" aria-hidden="true">${DISC(...RECORDS[from || id])}${from ? GOLD_EDGE : ''}</svg>`;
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
const STAR = 'M0-9l2.700 5.700 6.200.8-4.600 4.300 1.200 6.200L0 4l-5.500 3 1.200-6.200L-8.900-2.500l6.200-.8z';
const WING = 'M0 0C4-10 15-11 14-3 13 2 6 2 0 0 6 1 11 6 8 9 4 12 1 6 0 0z';
const PICTURES = {
  confetti: () =>
    each(
      [
        [20, 20, 20, '#5cc8ff'],
        [45, 14, -30, '#ffd84a'],
        [70, 24, 45, '#ff6f91'],
        [96, 16, 10, '#4be5a4'],
        [30, 46, 60, '#ff9f43'],
        [58, 42, -15, '#4be5a4'],
        [86, 48, 30, '#c08bff'],
        [104, 40, 70, '#ffd84a'],
        [16, 62, 5, '#ff6f91'],
        [46, 66, 40, '#5cc8ff'],
        [76, 68, -40, '#ff9f43'],
      ],
      (x, y, turn, colour) =>
        `<rect x="${x}" y="${y}" width="9" height="6" rx="1.500" fill="${colour}" transform="rotate(${turn} ${x} ${y})"/>`,
    ),
  meteors: () =>
    '<path d="M0 0h120v80H0z" fill="#140f33"/>' +
    each(
      [
        [38, 44, 1.2],
        [84, 30, 0.8],
        [92, 62, 1],
        [22, 20, 0.6],
      ],
      (x, y, size) =>
        `<g transform="translate(${x} ${y}) scale(${size})"><path d="M-3 8Q14-14 34-30Q18-4 8 6Z" fill="#ff7a1f" opacity=".8"/><path d="M-1 6Q12-8 24-19Q14-2 5 5Z" fill="#ffe07a"/><circle cx="1" cy="4" r="9" fill="#8a4a2a"/><circle cx="-2" cy="2" r="2.500" fill="#5a2a18"/><circle cx="4" cy="7" r="1.800" fill="#5a2a18"/></g>`,
    ),
  lights: () =>
    '<path d="M0 0h120v80H0z" fill="#1a1040"/><path d="M60 20L4 80H34ZM60 20L42 80H66ZM60 20L78 80H104ZM60 20L118 66V80Z" fill="#ff5ad0" opacity=".5"/><path d="M60 20L34 80H48ZM60 20L64 80H82ZM60 20L-8 56V74Z" fill="#5ad8ff" opacity=".5"/><path d="M60 0v10" stroke="#dfe9fa" stroke-width="1.500"/><circle cx="60" cy="23" r="14" fill="#b8c8ea"/><path d="M47 18h26M46 24h28M49 31h22M53 11q-5 12 0 24M60 9v28M67 11q5 12 0 24" stroke="#6a7ab0" stroke-width="1.200" fill="none"/><circle cx="55" cy="18" r="3" fill="#fff"/>',
  jackpot: () =>
    '<circle cx="60" cy="62" r="44" fill="#ffb42a" opacity=".25"/>' +
    each(
      [
        [60, 16],
        [38, 26],
        [82, 24],
        [22, 48],
        [98, 46],
        [50, 44],
        [72, 48],
        [60, 68],
        [40, 66],
        [80, 68],
      ],
      (x, y) =>
        `<circle cx="${x}" cy="${y}" r="8.500" fill="#d8901a"/><circle cx="${x}" cy="${y - 1.2}" r="8" fill="#ffd45a"/><circle cx="${x}" cy="${y - 1.2}" r="4.600" fill="#fff0a8"/>`,
    ),
  feathers: () =>
    each(
      [
        [22, 22, 30],
        [54, 18, 120],
        [92, 26, 60],
        [36, 56, 150],
        [70, 50, 20],
        [102, 62, 110],
      ],
      (x, y, turn) =>
        `<g transform="translate(${x} ${y}) rotate(${turn})"><ellipse rx="4.500" ry="12" fill="#eef4ff"/><path d="M0-9V17" stroke="#a9bcd8" stroke-width="1.400"/></g>`,
    ),
  hearts: () =>
    each(
      [
        [22, 24, 1],
        [54, 18, 0.7],
        [92, 26, 1.1],
        [38, 54, 0.8],
        [70, 50, 1.2],
        [104, 62, 0.7],
      ],
      (x, y, size) =>
        `<path transform="translate(${x} ${y}) scale(${size})" d="M0 9C-17-2-7-13.500 0-4.500 7-13.500 17-2 0 9z" fill="#ff5a78"/>`,
    ),
  storm: () =>
    '<path d="M0 0h120v80H0z" fill="#101a3a"/><g stroke="#8ab8ff" stroke-width="1.400" opacity=".7">' +
    each(
      Array.from({ length: 22 }, (_, i) => [(i * 37) % 124, 26 + ((i * 53) % 50)]),
      (x, y) => `<path d="M${x} ${y}l-3 9"/>`,
    ) +
    '</g><path d="M8 20q0-12 14-11 6-10 20-5 10-7 20 1 14-5 20 5 14-6 20 5 12 1 11 11-4 8-18 6-10 7-22 2-12 6-24 0-14 5-22-2-18 2-19-12z" fill="#46578c"/><path d="M44 24l-9 20h9l-7 24 21-29H48l7-15zM84 24l-8 17h8l-6 21 18-25h-9l6-13z" fill="#ffe14a" stroke="#fff" stroke-width="1.400"/>',
  petals: () =>
    each(
      [
        [20, 20, 40],
        [48, 14, 120],
        [78, 22, 10],
        [104, 16, 80],
        [32, 48, 150],
        [62, 44, 60],
        [92, 50, 130],
        [18, 68, 20],
        [74, 68, 100],
      ],
      (x, y, turn) =>
        `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M0-8C7-8 9 3 0 9-9 3-7-8 0-8z" fill="#e8415f"/><path d="M0-4C4-3 4 3 0 6" fill="none" stroke="#ff8fa3" stroke-width="1.500"/></g>`,
    ),
  bubbles: () =>
    each(
      [
        [24, 24, 11],
        [58, 18, 7],
        [90, 30, 13],
        [42, 54, 9],
        [74, 62, 6],
        [106, 62, 8],
        [16, 62, 5],
      ],
      (x, y, r) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="#8fdcff33" stroke="#bfeaff" stroke-width="1.600"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.22}" fill="#fff"/>`,
    ),
  stars: () =>
    each(
      [
        [24, 24, 1.1],
        [58, 16, 0.8],
        [92, 26, 1.3],
        [42, 54, 1.4],
        [76, 58, 0.9],
        [106, 60, 0.8],
        [14, 60, 0.7],
      ],
      (x, y, size) => `<path transform="translate(${x} ${y}) rotate(${x}) scale(${size})" d="${STAR}" fill="#ffd84a"/>`,
    ),
  planes: () =>
    each(
      [
        [30, 28, 1.2, -14],
        [84, 22, 0.9, -8],
        [62, 56, 1.4, -18],
        [104, 58, 0.8, -10],
      ],
      (x, y, size, turn) =>
        `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})"><path d="M15 0L-13-9l5 9z" fill="#fff"/><path d="M15 0L-8 0l-5 9z" fill="#b9cdea"/><path d="M-8 0l-2 8 5-5z" fill="#8aa5cf"/></g>`,
    ),
  butterflies: () =>
    each(
      [
        [32, 26, '#ff9d42', 10],
        [86, 24, '#5cc8ff', -15],
        [56, 56, '#ffd84a', -5],
        [102, 60, '#ff7a6b', 20],
      ],
      (x, y, colour, turn) =>
        `<g transform="translate(${x} ${y}) rotate(${turn})"><g fill="${colour}"><path d="${WING}"/><path transform="scale(-1 1)" d="${WING}"/></g><path d="M0-5V8" stroke="#081630" stroke-width="2" stroke-linecap="round"/></g>`,
    ),
  lanterns: () =>
    each(
      [
        [26, 34, 1.1],
        [62, 24, 0.9],
        [94, 42, 1.3],
        [54, 62, 0.8],
      ],
      (x, y, size) =>
        `<g transform="translate(${x} ${y}) scale(${size})"><circle r="17" fill="#ffb34a" opacity=".22"/><path d="M-9-11H9L7 10H-7z" fill="#ff9a3c"/><path d="M-5-11H5L4 10H-4z" fill="#ffd27a"/><path d="M-7 10H7v3H-7z" fill="#a8501a"/></g>`,
    ),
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
