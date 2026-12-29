// The line that joins swiped letters, and the ones from the shop. Each is a few strokes on top of each other, the widest first.
// Sizes are in tiles: a width of 0.1 is a tenth of one. They fade where they pass over a letter, so it can still be read.
import { ANIMATED } from '../core/shopItems.js';
import { wantsLessMovement } from '../device.js';
import { state } from '../state/store.js';

/** By shop item: [colour, width, strength, dashes, distance] for each stroke. The last is how far its dashes go in each turn, on ones that move. */
const LINES = {
  dotted: [['#fff', 0.15, 0.75, '0 0.25']],
  rope: [
    ['#6b4320', 0.17, 0.75],
    ['#d9a566', 0.12, 0.8, '0.09 0.06'],
  ],
  road: [
    ['#2b313d', 0.24, 0.7],
    ['#ffd84a', 0.035, 0.95, '0.14 0.11'],
  ],
  ripple: [
    ['#1a78ab', 0.16, 0.45],
    ['#8fe0ff', 0.07, 0.9],
  ],
  goldline: [
    ['#9a6500', 0.18, 0.5],
    ['#ffc93a', 0.11, 0.75],
    ['#fff6c9', 0.03, 0.95],
  ],
  frost: [
    ['#5cc8ff', 0.2, 0.35],
    ['#dff6ff', 0.09, 0.8],
    ['#fff', 0.17, 0.85, '0 0.33'],
  ],
  cane: [
    ['#fff', 0.15, 0.85],
    ['#e8323f', 0.15, 0.85, '0.11 0.13', 0.24],
  ],
  laser: [
    ['#00e5ff', 0.26, 0.22],
    ['#00e5ff', 0.12, 0.45],
    ['#fff', 0.045, 0.95],
  ],
  flame: [
    ['#ff3d1a', 0.24, 0.4],
    ['#ff8a1f', 0.15, 0.6, '0.2 0.1', 0.3],
    ['#ffe07a', 0.06, 0.95],
  ],
  zigzag: [
    ['#ffd84a', 0.16, 0.35],
    ['#fff9d6', 0.06, 1],
  ],
  rainbow: [
    ['#ff4d4d', 0.27, 0.6],
    ['#ff9d42', 0.21, 0.7],
    ['#ffe14a', 0.15, 0.8],
    ['#4be37a', 0.09, 0.9],
    ['#3a9dff', 0.035, 1],
  ],
  sparks: [
    ['#4be3a4', 0.15, 0.4],
    ['#eafff5', 0.11, 1, '0 0.4', 0.4],
    ['#fff', 0.05, 1, '0 0.2', -0.2],
  ],
};
/** The ones that move, unless someone would rather have the still one above. `bend` is given the time, and which stroke it's for. */
const MOVING = {
  ripple: { strokes: LINES.ripple, bend: (places, time) => wave(places, time * 5) },
  zigzag: { strokes: LINES.zigzag, bend: (places, time) => bolt(places, 1 + Math.floor(time * 9)) },
  flame: {
    strokes: [
      ['#ff3d1a', 0.22, 0.4],
      ['#ff8a1f', 0.13, 0.65],
      ['#ffe07a', 0.05, 0.95],
    ],
    bend: (places, time, stroke) => flicker(places, time, stroke),
  },
  laser: { strokes: [...LINES.laser, ['#fff', 0.1, 0.95, '0.22 1.18', 1.4]] },
  goldline: { strokes: [...LINES.goldline, ['#fff', 0.1, 0.9, '0.16 1.64', 1.8]] },
  rainbow: {
    strokes: ['#ff4d4d', '#ff9d42', '#ffe14a', '#4be37a', '#3ad0ff', '#4d7dff'].map((colour, i) => {
      return [colour, 0.19, 0.85, `0 ${(i * 0.2).toFixed(1)} 0.2 ${(1 - i * 0.2).toFixed(1)}`, 1.2, 'butt'];
    }),
  },
  frost: { strokes: [...LINES.frost.slice(0, 2), ['#fff', 0.17, 0.9, '0 0.33', 0.33]] },
  dotted: { strokes: [['#fff', 0.15, 0.75, '0 0.25', 0.25]] },
  cane: { strokes: LINES.cane },
  sparks: { strokes: LINES.sparks },
};
const SHAPES = { ripple: places => wave(places, 0), zigzag: places => bolt(places, 0) };
const USUAL = [['', 0.13, '']];

let masks = 0;
/** Draws the strokes, ready for `moveLine`.
 * @param {SVGElement} svg  @param {string} id  a line from the shop, or ''  @param {boolean} isStill  the version that doesn't move */
export function setUpLine(svg, id, isStill) {
  const moving = isStill || wantsLessMovement() ? null : MOVING[id];
  svg.look = { bend: moving ? moving.bend : SHAPES[id], isBending: !!moving?.bend, places: [] };
  const strokes = (moving?.strokes || LINES[id] || USUAL).map(([colour, width, strength, dashes, by, cap]) => {
    const moves = moving && by;
    const style = colour
      ? `stroke:${colour};stroke-opacity:${strength};stroke-width:${width}${cap ? `;stroke-linecap:${cap}` : ''}`
      : '';
    return `<polyline style="${style}${dashes ? `;stroke-dasharray:${dashes}` : ''}${moves ? `;--by:${moves}` : ''}"${moves ? ' class="moves"' : ''}/>`;
  });
  svg.classList.toggle('bought', !!LINES[id]);
  if (!LINES[id]) {
    svg.innerHTML = strokes.join('');
    return;
  }
  const name = `line-mask-${++masks}`;
  svg.innerHTML =
    `<defs><radialGradient id="${name}-g"><stop offset=".72" stop-color="#000" stop-opacity=".78"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>` +
    `<mask id="${name}" maskUnits="userSpaceOnUse" x="-1" y="-1" width="9" height="9"><path d="M-1-1h9v9h-9z" fill="#fff"/><g class="gaps" fill="url(#${name}-g)"></g></mask></defs>` +
    `<g mask="url(#${name})">${strokes.join('')}</g>`;
}
const LETTER = 0.34; // how far from the middle of a tile a line starts to fade
/** @param {number[][]} places  the middle of each letter so far, in tiles: [x, y] */
export function moveLine(svg, places) {
  const wasShown = svg.look.places.length > 1;
  svg.look.places = places;
  drawStrokes(svg, performance.now() / 1000);
  const gaps = svg.querySelector('.gaps');
  if (gaps) gaps.innerHTML = places.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${LETTER}"/>`).join('');
  if (svg.look.isBending && places.length > 1 && !wasShown) keepBending(svg, svg.look);
}
function drawStrokes(svg, time) {
  const { places, bend } = svg.look;
  const write = points => points.map(([x, y]) => `${+x.toFixed(3)},${+y.toFixed(3)}`).join(' ');
  svg.querySelectorAll('polyline').forEach((stroke, i) => {
    stroke.setAttribute('points', places.length > 1 ? write(bend ? bend(places, time, i) : places) : '');
  });
}
/** Redraws a line that changes shape, for as long as there's one to see. The shop draws its lines again when it's opened. */
function keepBending(svg, look) {
  requestAnimationFrame(now => {
    if (svg.look !== look || look.places.length < 2 || !svg.getClientRects().length) return;
    drawStrokes(svg, now / 1000);
    keepBending(svg, look);
  });
}
export const middleOf = (square, size) => [(square % size) + 0.5, Math.trunc(square / size) + 0.5];

/** Goes along each part, moving off to the side by however much `offset` says for that share of the way. */
function along(places, steps, offset) {
  const points = [places[0]];
  for (let i = 1; i < places.length; i++) {
    const [[x1, y1], [x2, y2]] = [places[i - 1], places[i]];
    const far = Math.hypot(x2 - x1, y2 - y1);
    for (let step = 1; step <= steps; step++) {
      const share = step / steps;
      const side = offset(share, step, i);
      points.push([
        x1 + (x2 - x1) * share - ((y2 - y1) / far) * side,
        y1 + (y2 - y1) * share + ((x2 - x1) / far) * side,
      ]);
    }
  }
  return points;
}
/** A wave running along it. It's worked out from how far along each point is, so it flows through the corners. */
function wave(places, moved) {
  return along(places, 14, (share, step, part) => Math.sin((part + share) * Math.PI * 4 - moved) * 0.075);
}
/** Jagged, and a different shape for each `turn`. */
function bolt(places, turn) {
  return along(places, 5, (share, step, part) => {
    if (step === 5) return 0;
    const random = Math.abs(Math.sin(part * 12.9 + step * 78.2 + turn * 37.7) * 43758.5) % 1;
    return (step % 2 ? 1 : -1) * (turn ? 0.04 + random * 0.1 : 0.1);
  });
}
/** Licks from side to side, the inside less than the outside. */
function flicker(places, time, stroke) {
  const size = [0.05, 0.035, 0.015][stroke];
  return along(places, 9, (share, step, part) => {
    const place = (part + share) * 9;
    return (Math.sin(place - time * 13 + stroke) + Math.sin(place * 1.9 - time * 21 + stroke * 2)) * 0.5 * size;
  });
}

/** Whether the line this phone uses is the still one. */
export const isMyLineStill = () => !!state.lineStill || !state.ownedItems.includes(state.line + ANIMATED);

/** A small one for the shop. */
export function linePicture(id, isStill) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 3 2.15');
  svg.setAttribute('class', 'line');
  setUpLine(svg, id, isStill);
  moveLine(svg, [
    [0.4, 1.7],
    [1.1, 0.5],
    [1.9, 1.6],
    [2.6, 0.45],
  ]);
  svg.querySelector('.gaps').remove(); // no letters here
  return svg;
}
