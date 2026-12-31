// Trying something from the shop before it's worn: a grid to swipe on, and a record to listen to.
import { tryMusic } from '../audio/music.js';
import { MOMENTS } from '../audio/packs.js';
import { neighbours } from '../core/grid.js';
import { make, makeButton } from './dom.js';
import { middleOf, moveLine, setUpLine } from './lines.js';
import { inOrder } from './tileOrder.js';
import { recordPicture } from './shopArt.js';
import { boxOnScreen } from './fitScreen.js';

const BIG_WORD = 'PLANSOTERIDGEAMK';

/** A grid of tiles. @param {string} skin  tiles from the shop, or ''  @param {number} size  how many across */
export function board(skin, letters, size) {
  const grid = make(
    'span',
    `grid tb${skin ? ` skin-${skin}` : ''}`,
    ...[...letters].map((letter, i) => inOrder(make('b', '', letter), i)),
  );
  grid.style.gridTemplateColumns = `repeat(${size},1fr)`;
  return grid;
}

/** A record, and a button for each part of the game to hear its tune. */
export function listenTo(pack) {
  const record = make('div', 'record');
  record.innerHTML = recordPicture(pack);
  const buttons = Object.entries(MOMENTS).map(([moment, name]) => {
    const button = makeButton(name, '', () => {
      const isOn = button.getAttribute('aria-pressed') === 'true';
      for (const other of buttons) other.setAttribute('aria-pressed', !isOn && other === button);
      record.classList.toggle('on', !isOn);
      if (isOn) tryMusic();
      else tryMusic(pack || 'usual', moment); // a name it doesn't know plays the usual music
    });
    button.setAttribute('aria-pressed', false);
    return button;
  });
  return [record, make('div', 'hear', ...buttons)];
}

/** A grid to swipe on, with the line joining the letters as in a round. Words don't count for anything. */
export function tryBoard(skin, lineLook, isStill, atRest = []) {
  const size = 4;
  const grid = board(skin, BIG_WORD, size);
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  line.setAttribute('class', 'line');
  setUpLine(line, lineLook, isStill);
  line.setAttribute('viewBox', `0 0 ${size} ${size}`);
  const box = make('div', 'try', grid, line);
  let trail = atRest;
  let last = null; // where the finger was
  const draw = () => {
    [...grid.children].forEach((tile, square) => tile.classList.toggle('on', trail.includes(square)));
    moveLine(
      line,
      trail.map(square => middleOf(square, size)),
    );
  };
  /** The square there, or -1. Once it's moving, only the middle of a square counts, so corners aren't picked by accident. */
  const squareAt = (x, y) => {
    const { left, top, width } = boxOnScreen(grid);
    const [across, down] = [((x - left) / width) * size, ((y - top) / width) * size];
    const [column, row] = [Math.floor(across), Math.floor(down)];
    if (column < 0 || row < 0 || column >= size || row >= size) return -1;
    if (trail.length && Math.hypot(across - column - 0.5, down - row - 0.5) > 0.4) return -1;
    return row * size + column;
  };
  const reach = square => {
    if (square < 0 || square === trail.at(-1)) return;
    if (trail.length > 1 && square === trail.at(-2)) trail.pop();
    else if (!trail.length || (!trail.includes(square) && neighbours(size)[trail.at(-1)].includes(square))) {
      trail.push(square);
    }
  };
  const clear = () => {
    trail = atRest;
    last = null;
    draw();
  };
  box.addEventListener('pointerdown', event => {
    event.preventDefault();
    trail = [];
    box.setPointerCapture(event.pointerId);
    last = [event.clientX, event.clientY];
    reach(squareAt(...last));
    draw();
  });
  box.addEventListener('pointermove', ({ clientX: x, clientY: y }) => {
    if (!last) return;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - last[0], y - last[1]) / 6)); // a quick swipe can jump over a square
    for (let i = 1; i <= steps; i++) {
      reach(squareAt(last[0] + ((x - last[0]) * i) / steps, last[1] + ((y - last[1]) * i) / steps));
    }
    last = [x, y];
    draw();
  });
  box.addEventListener('pointerup', clear);
  box.addEventListener('pointercancel', clear);
  draw();
  return box;
}
