// Borders that move. Each is a few pictures from pics/ on top of each other, moving on their own, with a drawing over them for the
// small things like sparks and bubbles. How they move is in 16-moving-borders.css.

const point = (angle, radius) => {
  const turn = (angle * Math.PI) / 180;
  return [100 + radius * Math.cos(turn), 100 + radius * Math.sin(turn)].map(n => +n.toFixed(1));
};
const wait = seconds => `animation-delay:calc((var(--t) + ${seconds}) * -1s)`;

function star(angle, radius, size, seconds, colour = '#fff') {
  const [x, y] = point(angle, radius);
  const near = size * 0.22;
  const shape = [
    [0, -size],
    [near, -near],
    [size, 0],
    [near, near],
    [0, size],
    [-near, near],
    [-size, 0],
    [-near, -near],
  ];
  const path = shape.map(([a, b]) => `${(x + a).toFixed(1)} ${(y + b).toFixed(1)}`).join('L');
  return `<path class="twinkle" style="transform-origin:${x}px ${y}px;${wait(seconds)}" d="M${path}Z" fill="${colour}"/>`;
}
const dot = (way, x, y, radius, colour, seconds) =>
  `<circle class="${way}" cx="${x}" cy="${y}" r="${radius}" fill="${colour}" style="${wait(seconds)}"/>`;

const BUBBLES = [
  [200, 142, 6, 0],
  [250, 145, 4, 0.9],
  [300, 142, 7, 1.7],
  [340, 144, 5, 0.4],
  [20, 142, 6, 2.2],
  [160, 142, 4, 1.3],
];
const bubbles = BUBBLES.map(([angle, radius, size, seconds]) => {
  const [x, y] = point(angle, radius);
  return `<circle class="rise" cx="${x}" cy="${y}" r="${size}" fill="none" stroke="#b8fff0" stroke-width="3" style="${wait(seconds)}"/>`;
}).join('');

const snow =
  star(-90, 142, 16, 0) +
  star(-30, 130, 11, 0.8) +
  star(30, 140, 13, 1.6) +
  star(150, 138, 12, 0.4) +
  star(210, 130, 10, 1.2) +
  [
    [-20, 20, 4, 0],
    [10, -30, 5, 1.1],
    [205, -10, 5, 2],
    [226, 40, 4, 0.6],
    [-26, 80, 3.5, 2.6],
    [214, 90, 4, 3.1],
  ]
    .map(([x, y, radius, seconds]) => dot('fall', x, y, radius, '#fff', seconds))
    .join('');

/** Three jagged rings that take turns, and bolts that jump off the edge. */
function lightning() {
  const ring = which =>
    Array.from({ length: 41 }, (_, i) => {
      const random = Math.abs(Math.sin((i % 40) * 12.9 + which * 78.2) * 43758.5) % 1;
      return point((i % 40) * 9, 113 + random * 18).join();
    }).join(' ');
  const rings = [0, 1, 2].map(
    which =>
      `<polyline class="zap" style="${wait(which * 0.18)}" points="${ring(which)}" fill="none" stroke="#eaffff" stroke-width="5" stroke-linejoin="round"/>`,
  );
  const bolts = [
    [-70, 0],
    [10, 0.7],
    [100, 1.3],
    [190, 0.4],
    [240, 1.7],
  ].map(([angle, seconds]) => {
    const points = [point(angle, 132), point(angle + 5, 150), point(angle - 3, 154), point(angle + 3, 182)];
    return `<polyline class="bolt" style="${wait(seconds)}" points="${points.map(p => p.join()).join(' ')}" fill="none" stroke="#bff6ff" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`;
  });
  return rings.join('') + bolts.join('');
}

const embers = [
  [-10, 40, 6, '#ffb03a', 0],
  [30, -8, 5, '#ffe07a', 0.6],
  [80, -26, 7, '#ff8a2a', 1.2],
  [130, -24, 5, '#ffe07a', 0.3],
  [176, -2, 6, '#ffb03a', 0.9],
  [210, 44, 5, '#ff8a2a', 1.5],
  [-28, 100, 5, '#ffe07a', 1.1],
  [230, 104, 6, '#ffb03a', 0.2],
]
  .map(([x, y, radius, colour, seconds]) => dot('ember', x, y, radius, colour, seconds))
  .join('');

const stars =
  star(-120, 126, 15, 0) +
  star(-40, 146, 18, 0.7, '#ffd0ff') +
  star(20, 124, 12, 1.4) +
  star(75, 140, 14, 0.3, '#d0c8ff') +
  star(150, 126, 16, 1) +
  star(200, 150, 13, 1.8, '#ffd0ff');

let halves = 0;
/** Half of the path that Legend's comets fly round: the far half goes behind the ring, the near half in front. */
function orbit(isNear) {
  const id = `orbit-${++halves}`;
  const path = 'M-96 100A196 116 0 0 1 296 100A196 116 0 0 1 -96 100Z';
  const comet = seconds =>
    [
      [26, '#ff9a2f', 0.35, 26],
      [15, '#ffcf5a', 0.75, 17],
      [7, '#fff', 1, 9],
    ]
      .map(
        ([width, colour, strength, length]) =>
          `<path class="comet" pathLength="100" d="${path}" stroke="${colour}" stroke-opacity="${strength}" stroke-width="${width}" style="stroke-dasharray:${length} ${100 - length};--from:${length}px;${wait(seconds)}"/>`,
      )
      .join('');
  return (
    `<clipPath id="${id}"><path d="M-160 ${isNear ? '100V320H360V100' : '-120V100H360V-120'}Z"/></clipPath>` +
    `<g fill="none" stroke-linecap="round" transform="rotate(-14 100 100)"><g clip-path="url(#${id})">` +
    `<path d="${path}" stroke="#060b18" stroke-width="13"/><path d="${path}" stroke="#c9801c" stroke-width="7"/><path d="${path}" stroke="#ffe9a0" stroke-width="2.500"/>${comet(0)}${comet(1.5)}</g></g>`
  );
}
const waves = [0, 1.5]
  .map(
    seconds =>
      `<circle class="shock" cx="100" cy="100" r="140" fill="none" stroke="#ffe9a0" style="${wait(seconds)}"/>`,
  )
  .join('');
const goldDust = Array.from({ length: 12 }, (_, i) => {
  const [x, y] = point(i * 30 + 8, 150);
  const [toX, toY] = point(i * 30 + 38, 72).map(n => n - 100);
  return `<circle class="fling" cx="${x}" cy="${y}" r="${4 + (i % 3)}" fill="${['#fff', '#ffd84a', '#ff9a2f'][i % 3]}" style="--x:${toX}px;--y:${toY}px;${wait(((i * 7) % 12) * 0.2)}"/>`;
}).join('');
const crownGlints =
  star(-90, 126, 26, 0) +
  star(-117, 205, 15, 0.8, '#fff6d8') +
  star(-63, 205, 15, 1.5, '#fff6d8') +
  star(-130, 226, 13, 2, '#fff6d8') +
  star(-50, 226, 13, 0.4, '#fff6d8');

/** By level: the layers from the back. Each is [picture, how it moves], [null, drawing] or [null, '', class] for a glow. */
const LAYERS = {
  30: () => [
    ['30a', 'spin slow'],
    ['30b', 'spin'],
    ['30c', 'spin back'],
    [null, bubbles],
  ],
  40: () => [
    [null, '', 'glow'],
    ['40', ''],
    [null, '', 'sheen'],
    [null, snow],
  ],
  50: () => [
    [null, '', 'glow'],
    ['50', ''],
    [null, lightning()],
  ],
  65: () => [
    [null, '', 'glow'],
    ['65a', 'lick'],
    ['65b', 'lick two'],
    ['65c', 'lick three'],
    ['65d', ''],
    [null, embers],
  ],
  80: () => [
    [null, '', 'glow'],
    ['80a', 'spin'],
    ['80b', 'spin quick'],
    ['80c', 'spin back'],
    [null, stars],
  ],
  100: () => [
    [null, '', 'glow'],
    [null, waves],
    ['100b', 'spin back'],
    ['100a', 'spin'],
    [null, orbit(false)],
    ['100c', 'spin slow'],
    ['100d', ''],
    ['100e', 'spin quick'],
    [null, goldDust],
    [null, orbit(true)],
    ['100f', 'float'],
    [null, `<g class="float">${crownGlints}</g>`],
  ],
};
export const canBorderMove = level => !!LAYERS[level];

/** All its layers, for the ring around a badge. @param {(file: string) => HTMLElement} picture  makes one of the pictures */
export function movingBorder(level, picture) {
  const ring = document.createElement('span');
  ring.className = `ring live live-${level}`;
  ring.setAttribute('aria-hidden', true);
  ring.style.setProperty('--t', (performance.now() / 1000).toFixed(2)); // carries on from where it was if it's drawn again
  for (const [file, moves, glow] of LAYERS[level]()) {
    let layer;
    if (file) {
      layer = picture(`border-${file}`);
      layer.className = moves;
    } else if (glow) {
      layer = document.createElement('div');
      layer.className = glow;
    } else {
      layer = document.createElement('span');
      layer.innerHTML = `<svg viewBox="-118 -124 436 448">${moves}</svg>`;
      layer = layer.firstChild;
    }
    ring.append(layer);
  }
  return ring;
}
