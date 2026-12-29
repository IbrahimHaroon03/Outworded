// What falls, rises or bursts when someone wins. Confetti is what everyone has; the others come from the shop. Each one is made of
// pieces that work out where they are from the time alone, so any screen size and speed looks the same.
import { wantsLessMovement } from '../device.js';

const random = (from, to) => from + Math.random() * (to - from);
const pick = list => list[Math.trunc(Math.random() * list.length)];
const many = (count, make) => Array.from({ length: Math.round(count) }, (_, i) => make(i));

// ---------- things that fall ----------
/** Most start early on, then a few late ones. */
const startTime = () => Math.min(9, -Math.log(1 - Math.random() * 0.995) * 1.9);

/** A piece's path down the screen, with its own speed and sway. `paint` draws it at 0, 0. */
function falling(width, height, { speed, sway, turns = true, paint }) {
  const piece = {
    x: random(0, width),
    y: random(-80, -20),
    startsAt: startTime(),
    speed: random(...speed),
    sway: random(...sway),
    swaySpeed: random(0.5, 1.6),
    phase: random(0, 7),
    spin: random(-2, 2),
    fadesAt: height * (0.25 + Math.random() ** 0.6 * 0.8),
  };
  return (pen, now) => {
    const time = now - piece.startsAt;
    if (time < 0) return true;
    const y = piece.y + piece.speed * time;
    const visible = Math.min(1, 1 - (y - piece.fadesAt) / (height * 0.3));
    if (y > height + 30 || visible <= 0) return false;
    const swing = time * piece.swaySpeed + piece.phase;
    pen.globalAlpha = visible;
    pen.translate(
      piece.x + Math.sin(swing) * piece.sway + Math.sin(swing * 2.3) * piece.sway * 0.3,
      y + Math.sin(swing * 1.7) * 7,
    );
    if (turns) pen.rotate(piece.phase + time * piece.spin + Math.sin(swing) * 0.6);
    paint(pen, time + piece.phase);
    return true;
  };
}
const circle = (pen, radius, colour) => {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.arc(0, 0, radius, 0, 7);
  pen.fill();
};

const CONFETTI = ['#c08cff', '#4be3a4', '#ffd84a', '#ff6f91', '#5cc8ff', '#ff9d42'];
function confetti(width, height) {
  return many(Math.min(170, 80 + width / 6), () => {
    const near = Math.random();
    const [wide, tall, flip] = [5 + near * 6, 8 + near * 9, random(1.5, 5)];
    const colour = pick(CONFETTI);
    const isRound = Math.random() < 0.25;
    return falling(width, height, {
      speed: [44 + near * 52, 102 + near * 52],
      sway: [14, 48],
      paint(pen, time) {
        pen.scale(1, Math.cos(time * flip));
        if (isRound) circle(pen, wide * 0.6, colour);
        else {
          pen.fillStyle = colour;
          pen.fillRect(-wide / 2, -tall / 2, wide, tall);
        }
      },
    });
  });
}
function gold(width, height) {
  return many(Math.min(110, 50 + width / 9), () => {
    const [size, flip] = [random(6, 12), random(3, 7)];
    return falling(width, height, {
      speed: [110, 210],
      sway: [2, 12],
      paint(pen, time) {
        pen.scale(Math.max(0.12, Math.abs(Math.cos(time * flip))), 1);
        circle(pen, size, '#e0a008');
        circle(pen, size * 0.74, '#ffe07a');
      },
    });
  });
}
function snow(width, height) {
  return many(Math.min(150, 70 + width / 7), () => {
    const size = random(1.8, 5.5);
    return falling(width, height, {
      speed: [26 + size * 6, 50 + size * 9],
      sway: [10, 34],
      paint: pen => circle(pen, size, '#eef8ff'),
    });
  });
}
const LEAVES = ['#f08a3c', '#e0532f', '#ffc04a', '#c8772a'];
function leaves(width, height) {
  return many(Math.min(90, 40 + width / 11), () => {
    const [size, flip, colour] = [random(8, 15), random(1, 2.6), pick(LEAVES)];
    return falling(width, height, {
      speed: [48, 100],
      sway: [30, 70],
      paint(pen, time) {
        pen.scale(0.35 + 0.65 * Math.abs(Math.cos(time * flip)), 1);
        pen.fillStyle = colour;
        pen.beginPath();
        pen.moveTo(0, -size);
        pen.bezierCurveTo(size * 0.75, -size * 0.5, size * 0.75, size * 0.5, 0, size);
        pen.bezierCurveTo(-size * 0.75, size * 0.5, -size * 0.75, -size * 0.5, 0, -size);
        pen.fill();
        pen.strokeStyle = '#7a3413';
        pen.lineWidth = 1.2;
        pen.beginPath();
        pen.moveTo(0, -size * 0.6);
        pen.lineTo(0, size * 1.35);
        pen.stroke();
      },
    });
  });
}

// ---------- balloons, which rise ----------
const BALLOONS = ['#ff6f61', '#5cc8ff', '#ffd84a', '#4be3a4', '#ff9d42'];
function balloons(width, height) {
  return many(Math.min(34, 12 + width / 40), () => {
    const size = random(15, 27) * (width > 900 ? 1.6 : 1);
    const [x, startsAt, speed, phase, colour] = [
      random(0, width),
      random(0, 4.5),
      random(85, 160) * Math.max(1, height / 760),
      random(0, 7),
      pick(BALLOONS),
    ];
    return (pen, now) => {
      const time = now - startsAt;
      if (time < 0) return true;
      const y = height + size * 2 - speed * time;
      if (y < -size * 4) return false;
      pen.translate(x + Math.sin(time * 1.1 + phase) * 14, y);
      pen.rotate(Math.sin(time * 1.1 + phase) * 0.09);
      pen.strokeStyle = '#a9c2ee';
      pen.lineWidth = 1.3;
      pen.beginPath();
      pen.moveTo(0, size * 1.2);
      pen.quadraticCurveTo(Math.sin(time * 2 + phase) * 7, size * 2, 0, size * 2.8);
      pen.stroke();
      pen.fillStyle = colour;
      pen.beginPath();
      pen.moveTo(-size * 0.2, size * 1.42);
      pen.lineTo(size * 0.2, size * 1.42);
      pen.lineTo(0, size * 1.05);
      pen.fill();
      pen.scale(1, 1.2);
      circle(pen, size, colour);
      pen.translate(-size * 0.35, -size * 0.38);
      pen.scale(0.6, 1);
      pen.globalAlpha = 0.45;
      circle(pen, size * 0.28, '#fff');
      return true;
    };
  });
}

// ---------- fireworks ----------
const FIREWORKS = ['#ffd84a', '#5cc8ff', '#ff7a6b', '#4be3a4', '#fff2b0', '#ff9d42'];
const RISES = 0.55;
const BURNS = 1.5;
function fireworks(width, height) {
  const reach = Math.min(width, height);
  return many(15, i => {
    const [x, y] = [random(width * 0.1, width * 0.9), random(height * 0.08, height * 0.48)];
    const [startsAt, radius, colour] = [i < 3 ? i * 0.3 : random(0.8, 7), reach * random(0.14, 0.29), pick(FIREWORKS)];
    const sparks = many(30, n => ({ angle: (n * Math.PI) / 15 + random(-0.06, 0.06), far: random(0.72, 1) }));
    return (pen, now) => {
      const time = now - startsAt;
      if (time < 0) return true;
      if (time > RISES + BURNS) return false;
      pen.lineCap = 'round';
      pen.strokeStyle = colour;
      if (time < RISES) {
        const up = 1 - (1 - time / RISES) ** 2;
        const top = height - (height - y) * up;
        pen.globalAlpha = 0.8;
        pen.lineWidth = 3;
        pen.beginPath();
        pen.moveTo(x, top);
        pen.lineTo(x, Math.min(height, top + 34 * (1 - time / RISES) + 4));
        pen.stroke();
        return true;
      }
      const share = (time - RISES) / BURNS;
      const out = 1 - (1 - share) ** 3;
      pen.globalAlpha = Math.min(1, (1 - share) * 1.6);
      pen.lineWidth = Math.max(1.5, reach / 170) * (1.2 - share * 0.7);
      pen.translate(x, y + share * share * radius * 0.35);
      pen.beginPath();
      for (const { angle, far } of sparks) {
        const [end, start] = [radius * far * out, radius * far * Math.max(0, out - 0.22 * (1 - share) - 0.04)];
        pen.moveTo(Math.cos(angle) * start, Math.sin(angle) * start);
        pen.lineTo(Math.cos(angle) * end, Math.sin(angle) * end);
      }
      pen.stroke();
      return true;
    };
  });
}

const EFFECTS = { gold, snow, leaves, balloons, fireworks };

/** Plays one on a canvas. Gives a function that stops it. */
export function playOn(canvas, effect, { width, height, sharpness, whenDone }) {
  const pen = canvas.getContext('2d');
  const pieces = (EFFECTS[effect] || confetti)(width, height);
  canvas.width = width * sharpness;
  canvas.height = height * sharpness;
  const startedAt = performance.now();
  let frame = 0;
  const draw = now => {
    pen.setTransform(sharpness, 0, 0, sharpness, 0, 0);
    pen.clearRect(0, 0, width, height);
    let isGoing = false;
    for (const piece of pieces) {
      pen.save();
      if (piece(pen, (now - startedAt) / 1000)) isGoing = true;
      pen.restore();
    }
    if (isGoing) frame = requestAnimationFrame(draw);
    else whenDone();
  };
  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}

/** Plays one over and over in the shop. Gives a function that stops it. */
export function previewEffect(canvas, effect) {
  if (wantsLessMovement()) return () => {};
  let stop = () => {};
  const play = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !canvas.isConnected) return;
    stop = playOn(canvas, effect, {
      width,
      height,
      sharpness: Math.min(2, devicePixelRatio || 1),
      whenDone: () => setTimeout(play, 300),
    });
  };
  play();
  return () => stop();
}
