// Draws a result as a picture to send: the podium after a round, or the daily challenge without giving any words away.
import { HOME_URL } from '../config.js';
import { plural } from '../core/text.js';
import { shapePath } from './barShape.js';
import { $ } from './dom.js';
import { reachFor, showsBorder, sourceOf } from './pictures.js';
import { colourOf, lookOf } from './playerColours.js';

const WIDTH = 360; // everything's measured as on a phone, then drawn bigger
const SCALE = 3;
const EDGE = 18;
const INSIDE = WIDTH - 2 * EDGE;
const [INK, DARK, BOX, PALE, GOLD, BLUE] = ['#fff', '#081630', '#1d3863', '#a9c2ee', '#ffd84a', '#5cc8ff'];
const big = size => `${size}px "Lilita One", Rubik, sans-serif`;
const small = (size, weight = 700) => `${weight} ${size}px Rubik, sans-serif`;
/** The game's address, as people would type it. */
const ADDRESS = HOME_URL.replace(/^https?:\/\/|\/$/g, '');

/** Gives null if it can't be had, so the picture can do without it. */
const load = source =>
  new Promise(done => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => done(null);
    image.src = source;
  });
const loadFonts = () =>
  Promise.all(
    ['400 30px "Lilita One"', '700 15px Rubik', '500 15px Rubik'].map(font => document.fonts.load(font)),
  ).catch(
    () => {}, // it's drawn in the phone's own letters instead
  );
function loadLogo() {
  const logo = $('logo').cloneNode(true);
  logo.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  logo.setAttribute('width', 584);
  logo.setAttribute('height', 296);
  return load(`data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(logo))}`);
}

// ---------- drawing ----------
/** @param {number} height  @param {CanvasImageSource | null} logo  @returns {CanvasRenderingContext2D} */
function startPicture(height, logo) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  const pen = canvas.getContext('2d');
  pen.scale(SCALE, SCALE);
  pen.fillStyle = '#0a1a38';
  pen.fillRect(0, 0, WIDTH, height);
  for (const [x, y, colour, size] of [
    [0, 0, '63,40,133', 0.75],
    [WIDTH, height * 0.4, '23,96,90', 0.6],
    [WIDTH * 0.1, height * 1.05, '21,73,160', 0.7],
  ]) {
    const glow = pen.createRadialGradient(x, y, 0, x, y, height * size);
    glow.addColorStop(0, `rgb(${colour})`);
    glow.addColorStop(1, `rgba(${colour},0)`);
    pen.fillStyle = glow;
    pen.fillRect(0, 0, WIDTH, height);
  }
  pen.textAlign = 'center';
  if (logo) pen.drawImage(logo, (WIDTH - 156) / 2, 16, 156, 79);
  write(pen, ADDRESS, WIDTH / 2, height - 19, small(13), PALE, INSIDE);
  return pen;
}

/** Writes a line, smaller if it has to be to fit `room`. */
function write(pen, text, x, y, font, colour, room) {
  pen.font = font;
  const width = pen.measureText(text).width;
  if (width > room) pen.font = font.replace(/[\d.]+(?=px)/, size => (size * room) / width);
  pen.fillStyle = colour;
  pen.fillText(text, x, y);
}

function box(pen, x, y, width, height, colour, [top, bottom] = [16, 16]) {
  pen.beginPath();
  pen.moveTo(x + top, y);
  pen.arcTo(x + width, y, x + width, y + height, top);
  pen.arcTo(x + width, y + height, x, y + height, bottom);
  pen.arcTo(x, y + height, x, y, bottom);
  pen.arcTo(x, y, x + width, y, top);
  pen.closePath();
  pen.fillStyle = colour;
  pen.fill();
}

/** Two facts side by side. */
function drawFacts(pen, y, facts) {
  const width = (INSIDE - 8) / 2;
  for (const [i, [label, value]] of facts.entries()) {
    const x = EDGE + i * (width + 8);
    box(pen, x, y, width, 62, BOX);
    write(pen, label, x + width / 2, y + 22, small(13), PALE, width - 16);
    write(pen, value, x + width / 2, y + 49, big(23), INK, width - 16);
  }
}

// ---------- the podium ----------
const COLUMN = 104;
const COLUMN_GAP = 6;
const HEIGHTS = [164, 128, 104]; // of the bars, for first, second and third
const FOOT = 53; // the name and words under each
const FLOOR = 434;
const BADGE = 25; // half as wide
const MIDDLE = -15; // from the top of the bar to the middle of the badge. These three match PHONE in barShape.js
const GAP = 4;

async function loadBadge({ id }) {
  const look = lookOf(id);
  const hasBorder = !!look && showsBorder(look);
  const [face, ring] = await Promise.all([
    look?.avatar ? load(sourceOf(look.avatar)) : null,
    hasBorder ? load(sourceOf(`border-${look.border}`)) : null,
  ]);
  return { face, ring, reach: ring ? reachFor(look.border) : 1 };
}

function drawBadge(pen, x, y, name, colour, { face, ring }) {
  pen.save();
  pen.beginPath();
  pen.arc(x, y, BADGE, 0, 2 * Math.PI);
  pen.fillStyle = colour;
  pen.fill();
  if (face) {
    pen.clip();
    pen.drawImage(face, x - BADGE, y - BADGE, 2 * BADGE, 2 * BADGE);
  }
  pen.restore();
  if (!face) write(pen, ([...name][0] || '?').toUpperCase(), x, y + 9, small(26), DARK, 2 * BADGE);
  if (ring) pen.drawImage(ring, x - BADGE * 2.18, y - BADGE * 2.24, BADGE * 4.36, BADGE * 4.48);
}

function drawBar(pen, x, side, badge, height, hasCrown) {
  const colour = colourOf(side.id);
  const top = FLOOR - height;
  const middle = x + COLUMN / 2;
  const radius = badge.reach * BADGE + GAP;
  // Its top dips around the badge and is partly see-through there
  pen.save();
  pen.translate(middle, top);
  pen.beginPath();
  pen.rect(-COLUMN / 2, 0, COLUMN, height);
  pen.clip();
  pen.clip(new Path2D(shapePath(radius, MIDDLE, 0)));
  const shade = pen.createLinearGradient(0, 0, 0, radius + MIDDLE + 14);
  shade.addColorStop(0, `${colour}66`);
  shade.addColorStop(1, colour);
  box(pen, -COLUMN / 2, 0, COLUMN, height + 20, shade, [12, 0]);
  pen.restore();
  box(pen, x, FLOOR, COLUMN, FOOT, BOX, [0, 14]);

  drawBadge(pen, middle, top + MIDDLE, side.name, colour, badge);
  const textAt = top + Math.max(30, radius + MIDDLE + 4);
  write(pen, String(side.score), middle, textAt + 30, big(34), DARK, COLUMN - 10);
  const unit = side.average ? 'average' : side.score === 1 ? 'point' : 'points';
  write(pen, unit, middle, textAt + 48, small(15), DARK, COLUMN - 10);
  write(pen, side.name, middle, FLOOR + 23, small(16), INK, COLUMN - 10);
  write(pen, plural(side.words.length, 'word'), middle, FLOOR + 42, small(14, 500), PALE, COLUMN - 10);
  if (!hasCrown) return;
  pen.save();
  pen.translate(middle - 22, top + MIDDLE - badge.reach * BADGE - 41);
  pen.scale(44 / 30, 44 / 30);
  pen.fillStyle = GOLD;
  pen.fill(new Path2D('M3 22L1 7l8 6 6-11 6 11 8-6-2 15z'));
  pen.restore();
}

/** @param {{ label: string, title: string, top: { side: Side, rank: number }[], others: number, longest: string, found: number }} result
 * `top` is the first three, best first */
export async function podiumPicture({ label, title, top, others, longest, found }) {
  const [logo, badges] = await Promise.all([
    loadLogo(),
    Promise.all(top.map(({ side }) => loadBadge(side))),
    loadFonts(),
  ]);
  const pen = startPicture(others ? 620 : 600, logo);
  write(pen, label, WIDTH / 2, 120, small(15), GOLD, INSIDE);
  write(pen, title, WIDTH / 2, 152, big(30), INK, INSIDE);
  const order = top.length > 2 ? [1, 0, 2] : top.length > 1 ? [1, 0] : [0]; // second, first, third
  const width = order.length * COLUMN + (order.length - 1) * COLUMN_GAP;
  for (const [column, place] of order.entries()) {
    const { side, rank } = top[place];
    const x = (WIDTH - width) / 2 + column * (COLUMN + COLUMN_GAP);
    drawBar(pen, x, side, badges[place], HEIGHTS[Math.min(rank, 3) - 1], rank === 1 && side.score > 0);
  }
  if (others) write(pen, `and ${others} more`, WIDTH / 2, FLOOR + FOOT + 20, small(14), PALE, INSIDE);
  drawFacts(pen, FLOOR + FOOT + (others ? 32 : 12), [
    ['Longest word', longest ? longest.toUpperCase() : 'None'],
    ['Words found', String(found)],
  ]);
  return toFile(pen);
}

// ---------- the daily challenge ----------
const MOST_LENGTHS = 5; // the last row takes in everything longer
const ROW = 23;

/** @param {{ day: string, points: number, lengths: Object<number, number>, found: number, possible: number, streak: number }} result */
export async function dailyPicture({ day, points, lengths, found, possible, streak }) {
  const [logo] = await Promise.all([loadLogo(), loadFonts()]);
  const rows = lengthRows(lengths);
  const boxHeight = rows.length * ROW + 20;
  const pen = startPicture(422 + boxHeight, logo);
  write(pen, `Daily challenge, ${day}`, WIDTH / 2, 122, small(16), GOLD, INSIDE);
  write(pen, String(points), WIDTH / 2, 206, big(84), INK, INSIDE);
  write(pen, points === 1 ? 'point' : 'points', WIDTH / 2, 232, small(16), '#cfe0ff', INSIDE);
  box(pen, EDGE, 248, INSIDE, boxHeight, BOX, [18, 18]);
  const most = Math.max(1, ...rows.map(([, n]) => n));
  pen.textAlign = 'left';
  for (const [i, [label, n]] of rows.entries()) {
    const y = 248 + 10 + i * ROW;
    write(pen, label, EDGE + 16, y + 16.5, small(14), PALE, 80);
    const width = n ? Math.max(17, (176 * n) / most) : 0;
    if (n) box(pen, EDGE + 92, y + 3, width, 17, BLUE, [7, 7]);
    write(pen, String(n), EDGE + 92 + width + (n ? 9 : 0), y + 16.5, small(14), INK, 40);
  }
  pen.textAlign = 'center';
  drawFacts(pen, 256 + boxHeight, [
    ['Words found', `${found} of ${possible}`],
    ['Streak', plural(Math.max(1, streak), 'day')],
  ]);
  write(pen, 'Can you beat me?', WIDTH / 2, 256 + boxHeight + 62 + 42, big(24), INK, INSIDE);
  return toFile(pen);
}

/** [label, how many] from 3 letters up to the longest they found. */
function lengthRows(lengths) {
  const longest = Math.max(4, ...Object.keys(lengths).map(Number));
  const last = Math.min(longest, 3 + MOST_LENGTHS - 1);
  const rows = [];
  for (let length = 3; length <= last; length++) rows.push([`${length} letters`, lengths[length] || 0]);
  for (let length = last + 1; length <= longest; length++) rows.at(-1)[1] += lengths[length] || 0;
  if (longest > last) rows.at(-1)[0] = `${last} or more`;
  return rows;
}

/** @returns {Promise<File>} */
const toFile = pen =>
  new Promise((done, failed) => {
    pen.canvas.toBlob(
      blob => (blob ? done(new File([blob], 'outworded.png', { type: 'image/png' })) : failed(new Error('No picture'))),
      'image/png',
    );
  });
