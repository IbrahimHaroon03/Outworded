// Confetti. Every piece has its own size, speed, sway and start, so it never falls as one sheet. Near pieces are bigger and quicker.
import { IS_TV, wantsLessMovement } from '../device.js';
import { tvShowingScores } from '../net/tvLink.js';
import { $ } from './dom.js';

const COLOURS = ['#c08cff', '#4be3a4', '#ffd84a', '#ff6f91', '#5cc8ff', '#ff9d42'];
let frame = 0;

export function stopConfetti() {
  cancelAnimationFrame(frame);
  $('conf').hidden = true;
}

/** Starts it falling. Not for anyone who's asked for less movement, or on a phone whose TV is showing it. */
export function throwConfetti() {
  stopConfetti();
  if (tvShowingScores() || wantsLessMovement()) return;
  const canvas = $('conf');
  const width = innerWidth;
  const height = innerHeight;
  const sharpness = IS_TV ? 1 : Math.min(2, devicePixelRatio || 1);
  const pen = canvas.getContext('2d');
  const pieces = Array.from({ length: Math.min(170, 80 + width / 6) }, () => makePiece(width, height));
  canvas.hidden = false;
  canvas.width = width * sharpness;
  canvas.height = height * sharpness;
  const startedAt = performance.now();
  const draw = now => {
    pen.setTransform(sharpness, 0, 0, sharpness, 0, 0);
    pen.clearRect(0, 0, width, height);
    let isFalling = false;
    for (const piece of pieces) {
      if (drawPiece(pen, piece, (now - startedAt) / 1000 - piece.startsAt, height)) isFalling = true;
    }
    if (isFalling) frame = requestAnimationFrame(draw);
    else canvas.hidden = true;
  };
  frame = requestAnimationFrame(draw);
}

function makePiece(width, height) {
  const random = Math.random;
  const near = random();
  return {
    x: random() * width,
    y: -20 - random() * 60,
    startsAt: Math.min(9, -Math.log(1 - random() * 0.995) * 1.9), // seconds. Most early on, then a few late ones
    speed: 44 + near * 52 + random() * 58,
    width: 5 + near * 6,
    height: 8 + near * 9,
    sway: 14 + random() * 34,
    swaySpeed: 0.5 + random() * 1.1,
    phase: random() * 7,
    spin: (random() - 0.5) * 4,
    flip: 1.5 + random() * 3.5,
    colour: COLOURS[Math.trunc(random() * COLOURS.length)],
    fadesAt: height * (0.25 + random() ** 0.6 * 0.8),
    isRound: random() < 0.25,
  };
}

/** Draws one piece `time` seconds into its fall. Gives false once it's gone. */
function drawPiece(pen, piece, time, screenHeight) {
  if (time < 0) return true; // hasn't started yet
  const y = piece.y + piece.speed * time;
  const visible = Math.min(1, 1 - (y - piece.fadesAt) / (screenHeight * 0.3));
  if (y > screenHeight + 30 || visible <= 0) return false;
  const swing = time * piece.swaySpeed;
  pen.save();
  pen.globalAlpha = visible;
  pen.translate(
    piece.x + Math.sin(swing + piece.phase) * piece.sway + Math.sin(swing * 2.3 + piece.phase) * piece.sway * 0.3,
    y + Math.sin(swing * 1.7 + piece.phase) * 7,
  );
  pen.rotate(piece.phase + time * piece.spin + Math.sin(swing + piece.phase) * 0.6);
  pen.scale(1, Math.cos(time * piece.flip + piece.phase));
  pen.fillStyle = piece.colour;
  if (piece.isRound) {
    pen.beginPath();
    pen.arc(0, 0, piece.width * 0.6, 0, 7);
    pen.fill();
  } else {
    pen.fillRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height);
  }
  pen.restore();
  return true;
}
