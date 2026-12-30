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

// ---------- more that fall ----------
function feathers(width, height) {
  return many(Math.min(50, 20 + width / 20), () => {
    const size = random(9, 15);
    return falling(width, height, {
      speed: [34, 66],
      sway: [26, 58],
      paint(pen, time) {
        pen.scale(0.5 + 0.5 * Math.abs(Math.cos(time * 1.2)), 1);
        pen.fillStyle = '#eef4ff';
        pen.beginPath();
        pen.ellipse(0, 0, size * 0.36, size, 0, 0, 7);
        pen.fill();
        pen.strokeStyle = '#a9bcd8';
        pen.lineWidth = 1.2;
        pen.beginPath();
        pen.moveTo(0, -size * 0.7);
        pen.lineTo(0, size * 1.4);
        pen.stroke();
      },
    });
  });
}
function hearts(width, height) {
  return many(Math.min(50, 20 + width / 20), () => {
    const size = random(6, 11);
    return falling(width, height, {
      speed: [50, 95],
      sway: [8, 26],
      turns: false,
      paint(pen) {
        pen.fillStyle = '#ff5a78';
        pen.beginPath();
        pen.moveTo(0, size);
        pen.bezierCurveTo(-size * 1.9, -size * 0.2, -size * 0.8, -size * 1.5, 0, -size * 0.5);
        pen.bezierCurveTo(size * 0.8, -size * 1.5, size * 1.9, -size * 0.2, 0, size);
        pen.fill();
      },
    });
  });
}
function petals(width, height) {
  return many(Math.min(100, 45 + width / 10), () => {
    const [size, flip, colour] = [random(7, 13), random(1, 2.6), pick(['#e8415f', '#d42e4e', '#f56a82'])];
    return falling(width, height, {
      speed: [42, 88],
      sway: [26, 62],
      paint(pen, time) {
        pen.scale(0.3 + 0.7 * Math.abs(Math.cos(time * flip)), 1);
        pen.fillStyle = colour;
        pen.beginPath();
        pen.moveTo(0, -size);
        pen.bezierCurveTo(size, -size, size * 1.1, size * 0.4, 0, size);
        pen.bezierCurveTo(-size * 1.1, size * 0.4, -size, -size, 0, -size);
        pen.fill();
      },
    });
  });
}
function starShape(pen, size) {
  pen.beginPath();
  for (let i = 0; i < 10; i++) {
    const [angle, far] = [(i * Math.PI) / 5 - Math.PI / 2, i % 2 ? size * 0.45 : size];
    pen.lineTo(Math.cos(angle) * far, Math.sin(angle) * far);
  }
  pen.closePath();
  pen.fill();
}
function stars(width, height) {
  return many(Math.min(90, 40 + width / 11), () => {
    const [size, twinkle, colour] = [random(6, 14), random(2, 5), pick(['#ffd84a', '#ffe99a', '#ffc02e'])];
    return falling(width, height, {
      speed: [60, 140],
      sway: [4, 18],
      paint(pen, time) {
        pen.globalAlpha *= 0.7 + 0.3 * Math.sin(time * twinkle);
        pen.fillStyle = colour;
        starShape(pen, size);
      },
    });
  });
}

// ---------- more that rise ----------
/** Goes up from the bottom, swaying. `paint` draws it at 0, 0. */
function rising(width, height, { size, speed, sway, late, paint }) {
  const [x, startsAt, pace, phase] = [
    random(0, width),
    random(0, late),
    random(...speed) * Math.max(1, height / 760),
    random(0, 7),
  ];
  return (pen, now) => {
    const time = now - startsAt;
    if (time < 0) return true;
    const y = height + size * 2 - pace * time;
    if (y < -size * 3) return false;
    pen.translate(x + Math.sin(time * 1.2 + phase) * sway, y);
    paint(pen, time + phase);
    return true;
  };
}
function bubbles(width, height) {
  return many(Math.min(90, 34 + width / 14), () => {
    const size = random(5, 22);
    return rising(width, height, {
      size,
      speed: [80, 170],
      sway: 16,
      late: 5,
      paint(pen, time) {
        pen.scale(1 + Math.sin(time * 4) * 0.05, 1 - Math.sin(time * 4) * 0.05);
        circle(pen, size, '#8fdcff2e');
        pen.strokeStyle = '#c9eeff';
        pen.lineWidth = 1.6;
        pen.stroke();
        pen.translate(-size * 0.35, -size * 0.4);
        circle(pen, size * 0.2, '#fff');
      },
    });
  });
}
function lanterns(width, height) {
  return many(Math.min(40, 15 + width / 36), () => {
    const size = random(11, 20) * (width > 900 ? 1.5 : 1);
    return rising(width, height, {
      size: size * 1.5,
      speed: [60, 115],
      sway: 10,
      late: 6,
      paint(pen, time) {
        const glow = 0.18 + 0.07 * Math.sin(time * 5);
        for (const reach of [2.1, 1.5]) circle(pen, size * reach, `rgba(255,170,70,${glow * 0.7})`);
        const trapezium = (top, bottom, colour) => {
          pen.fillStyle = colour;
          pen.beginPath();
          pen.moveTo(-top, -size);
          pen.lineTo(top, -size);
          pen.lineTo(bottom, size);
          pen.lineTo(-bottom, size);
          pen.fill();
        };
        trapezium(size * 0.85, size * 0.65, '#ff9a3c');
        trapezium(size * 0.48, size * 0.36, '#ffd27a');
        pen.fillStyle = '#a8501a';
        pen.fillRect(-size * 0.65, size, size * 1.3, size * 0.25);
      },
    });
  });
}

// ---------- things that fly across ----------
/** Crosses from one side to the other. `paint` draws it facing right. */
function crossing(width, height, { size, speed, wave, late, paint }) {
  const [side, startsAt, pace, phase] = [
    pick([-1, 1]),
    random(0, late),
    random(...speed) * Math.max(1, width / 420),
    random(0, 7),
  ];
  const [from, climbs] = [random(height * 0.12, height * 0.8), random(-0.05, 0.2)];
  return (pen, now) => {
    const time = now - startsAt;
    if (time < 0) return true;
    const gone = pace * time - size * 2;
    if (gone > width + size * 2) return false;
    const swing = time * 1.7 + phase;
    pen.translate(side > 0 ? gone : width - gone, from - gone * climbs + Math.sin(swing) * wave);
    pen.scale(side, 1);
    pen.rotate(-climbs + (Math.cos(swing) * wave) / 130);
    paint(pen, time + phase);
    return true;
  };
}
function planes(width, height) {
  return many(Math.min(44, 22 + width / 45), () => {
    const size = random(14, 26) * (width > 900 ? 1.4 : 1);
    const fold = (pen, colour, ...points) => {
      pen.fillStyle = colour;
      pen.beginPath();
      for (const [x, y] of points) pen.lineTo(x * size, y * size);
      pen.fill();
    };
    return crossing(width, height, {
      size,
      speed: [95, 190],
      wave: 18,
      late: 5.5,
      paint(pen) {
        fold(pen, '#8aa5cf', [-0.5, 0], [-0.62, 0.5], [-0.3, 0.18]);
        fold(pen, '#b9cdea', [1, 0], [-0.5, 0], [-0.85, 0.58]);
        fold(pen, '#ffffff', [1, 0], [-0.85, -0.58], [-0.5, 0]);
      },
    });
  });
}
function butterflies(width, height) {
  return many(Math.min(40, 16 + width / 40), () => {
    const size = random(10, 19) * (width > 900 ? 1.4 : 1);
    const [colour, flaps] = [pick(['#ff9d42', '#5cc8ff', '#ffd84a', '#ff7a6b', '#4be3a4']), random(9, 14)];
    return crossing(width, height, {
      size,
      speed: [50, 105],
      wave: 34,
      late: 4,
      paint(pen, time) {
        pen.rotate(Math.PI / 2.6);
        const open = 0.25 + 0.75 * Math.abs(Math.cos(time * flaps * 0.5));
        pen.fillStyle = colour;
        for (const wing of [-open, open]) {
          pen.save();
          pen.scale(wing, 1);
          pen.beginPath();
          pen.moveTo(0, 0);
          pen.bezierCurveTo(size * 0.35, -size, size * 1.3, -size * 1.05, size * 1.2, -size * 0.25);
          pen.bezierCurveTo(size * 1.1, size * 0.2, size * 0.5, size * 0.15, 0, 0);
          pen.bezierCurveTo(size * 0.6, size * 0.1, size, size * 0.55, size * 0.65, size * 0.85);
          pen.bezierCurveTo(size * 0.3, size * 1.05, size * 0.08, size * 0.5, 0, 0);
          pen.fill();
          pen.restore();
        }
        pen.strokeStyle = '#0b1d42';
        pen.lineWidth = size * 0.16;
        pen.lineCap = 'round';
        pen.beginPath();
        pen.moveTo(0, -size * 0.45);
        pen.lineTo(0, size * 0.6);
        pen.stroke();
      },
    });
  });
}

// ---------- a thunderstorm ----------
const STORM_LASTS = 9;
const STRIKES = [1, 2.4, 3.6, 5, 6.3, 7.4];
/** 0 to 1: how strong the whole storm is, as it gathers and clears. */
const strength = time => Math.max(0, Math.min(1, time / 0.7, (STORM_LASTS - time) / 1.2));
function storm(width, height) {
  const reach = Math.min(height * 0.13, 120);
  const rain = many(Math.min(140, 50 + width / 8), () => {
    const [x, from, speed, length] = [random(0, width * 1.15), random(0, height), random(620, 900), random(14, 24)];
    return (pen, time) => {
      if (time > STORM_LASTS) return false;
      const y = ((from + speed * time) % (height + 40)) - 20;
      pen.globalAlpha = strength(time) * 0.55;
      pen.strokeStyle = '#a9ccff';
      pen.lineWidth = 1.8;
      pen.beginPath();
      pen.moveTo(x - y * 0.12, y);
      pen.lineTo(x - (y + length) * 0.12, y + length);
      pen.stroke();
      return true;
    };
  });
  const strikes = STRIKES.map((startsAt, i) => {
    const x = width * (i % 2 ? random(0.62, 0.92) : random(0.08, 0.38));
    const bottom = height * random(0.42, 0.66);
    const points = many(9, n => [
      x + (n ? random(-1, 1) * reach * 0.34 : 0),
      reach * 0.7 + ((bottom - reach * 0.7) * n) / 8,
    ]);
    return (pen, now) => {
      const time = now - startsAt;
      if (time < 0) return true;
      if (time > 0.55) return false;
      const light = time > 0.08 && time < 0.14 ? 0.25 : 1 - Math.max(0, time - 0.2) / 0.35;
      pen.globalAlpha = light * 0.24;
      pen.fillStyle = '#cfe2ff';
      pen.fillRect(0, 0, width, height);
      pen.lineJoin = 'round';
      pen.lineCap = 'round';
      for (const [wide, colour, shown] of [
        [reach * 0.16, '#ffd84a', 0.35],
        [reach * 0.075, '#ffe98a', 1],
        [reach * 0.03, '#fff', 1],
      ]) {
        pen.globalAlpha = light * shown;
        pen.strokeStyle = colour;
        pen.lineWidth = wide;
        pen.beginPath();
        for (const [a, b] of points) pen.lineTo(a, b);
        pen.stroke();
      }
      return true;
    };
  });
  const clouds = ['#33426e', '#46578c'].map((colour, layer) => {
    const puffs = many(Math.ceil(width / (reach * 0.8)) + 3, n => [(n - 1) * reach * 0.8, random(0.5, 0.75)]);
    return (pen, time) => {
      if (time > STORM_LASTS) return false;
      pen.globalAlpha = 0.94;
      pen.translate(
        Math.sin(time * 0.5 + layer * 2) * reach * 0.2,
        (strength(time) - 1) * reach * 1.6 - layer * reach * 0.36,
      );
      for (const [x, size] of puffs) {
        pen.save();
        pen.translate(x, reach * 0.28);
        circle(pen, reach * size, colour);
        pen.restore();
      }
      return true;
    };
  });
  return [...rain, ...strikes, ...clouds];
}

// ---------- meteors, which burst where they land ----------
const METEOR_FALLS = 0.75;
function meteors(width, height) {
  const reach = Math.min(width, height);
  const all = many(Math.round(Math.min(26, 13 + width / 70)), n => ({
    startsAt: 0.2 + n * 0.3 + random(0, 0.2),
    lands: [random(0.02, 0.92) * width, random(0.5, 1) * height],
    size: random(0.022, 0.045) * reach + 5,
    sparks: many(14, () => [random(-Math.PI, 0), random(0.25, 1), random(1.5, 4)]),
  }));
  return all.map(({ startsAt, lands: [x, y], size, sparks }) => (pen, now) => {
    const time = now - startsAt;
    if (time < 0) return true;
    if (time < METEOR_FALLS) {
      const left = 1 - time / METEOR_FALLS;
      pen.translate(x + left * height * 0.62, y - left * height * 1.08);
      for (const [wide, long, colour] of [
        [1.5, 9, '#ff5a1f55'],
        [1, 6.5, '#ff9a2f'],
        [0.6, 4, '#ffe98a'],
      ]) {
        pen.fillStyle = colour;
        pen.beginPath();
        pen.moveTo(-size * wide * 0.87, -size * wide * 0.5);
        pen.lineTo(size * long * 0.5, -size * long * 0.87);
        pen.lineTo(size * wide * 0.87, size * wide * 0.5);
        pen.arc(0, 0, size * wide, Math.PI / 6, (7 * Math.PI) / 6);
        pen.fill();
      }
      circle(pen, size * 0.8, '#7a3a20');
      return true;
    }
    const after = (time - METEOR_FALLS) / 0.9;
    if (after > 1) return false;
    if (after < 0.18) {
      pen.globalAlpha = 0.2 * (1 - after / 0.18);
      pen.fillStyle = '#ffd9a0';
      pen.fillRect(0, 0, width, height);
    }
    pen.translate(x, y);
    pen.globalAlpha = (1 - after) ** 2;
    circle(pen, size * (1.5 + after * 5), '#ff7a1f66');
    circle(pen, size * (1 + after * 2.4), '#ffe98a');
    pen.globalAlpha = 1 - after;
    for (const [angle, far, radius] of sparks) {
      const gone = size * 9 * far * (1 - (1 - after) ** 2);
      pen.save();
      pen.translate(Math.cos(angle) * gone, Math.sin(angle) * gone + after * after * size * 5);
      circle(pen, radius, radius > 2.7 ? '#ffd84a' : '#ff7a1f');
      pen.restore();
    }
    return true;
  });
}

// ---------- a mirror ball with beams that sweep across everything ----------
const LIGHTS_LAST = 9;
const BEAMS = ['#ff5ad0', '#5ad8ff', '#ffe14a', '#7aff9a', '#b07aff', '#ff8a4a'];
function lights(width, height) {
  const ball = Math.max(18, Math.min(width * 0.085, height * 0.07, 60));
  const down = time => (strengthOf(time) - 1) * ball * 4 + ball * 1.2;
  const strengthOf = time => Math.max(0, Math.min(1, time / 0.8, (LIGHTS_LAST - time) / 0.9));
  const beams = BEAMS.map((colour, i) => (pen, time) => {
    if (time > LIGHTS_LAST) return false;
    const angle = Math.PI / 2 + Math.sin(time * (0.9 + i * 0.13) + i * 1.1) * 1.15;
    const far = Math.hypot(width, height) * 1.1;
    pen.translate(width / 2, down(time));
    pen.rotate(angle);
    pen.globalAlpha = strengthOf(time) * 0.42;
    const fade = pen.createLinearGradient(0, 0, far, 0);
    fade.addColorStop(0, colour);
    fade.addColorStop(1, `${colour}00`);
    pen.fillStyle = fade;
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.lineTo(far, -far * 0.13);
    pen.lineTo(far, far * 0.13);
    pen.fill();
    return true;
  });
  // Spots of light going round the room
  const spots = many(Math.min(70, 30 + width / 14), n => {
    const [row, phase, size] = [random(0.05, 1), random(0, 7), random(0.1, 0.24)];
    return (pen, time) => {
      if (time > LIGHTS_LAST) return false;
      const turn = phase + time * 0.7;
      if (Math.cos(turn) < 0) return true; // round the back
      pen.translate(width / 2 + Math.sin(turn) * width * 0.62, row * height);
      pen.scale(1, 0.7);
      pen.globalAlpha = strengthOf(time) * Math.cos(turn) * 0.85;
      circle(pen, ball * size, n % 3 ? '#fff' : BEAMS[n % 6]);
      return true;
    };
  });
  const mirrorBall = (pen, time) => {
    if (time > LIGHTS_LAST) return false;
    const y = down(time);
    pen.strokeStyle = '#c8d6ee';
    pen.lineWidth = 2;
    pen.beginPath();
    pen.moveTo(width / 2, 0);
    pen.lineTo(width / 2, y);
    pen.stroke();
    pen.translate(width / 2, y);
    pen.beginPath();
    pen.arc(0, 0, ball, 0, 7);
    pen.fillStyle = '#5a6a9a';
    pen.fill();
    pen.clip();
    const tile = ball / 3.5;
    for (let row = -4; row < 4; row++) {
      const across = Math.sqrt(Math.max(0, ball * ball - ((row + 0.5) * tile) ** 2));
      for (let column = 0; column < 14; column++) {
        const turn = (column / 14) * Math.PI * 2 + time * 0.9;
        if (Math.cos(turn) <= 0) continue;
        const shine = (Math.sin(column * 5.3 + row * 3.1 + time * 5) + 1) / 2;
        pen.fillStyle = shine > 0.86 ? '#fff' : shine > 0.45 ? '#c4d4f4' : BEAMS[(column + row + 8) % 6];
        pen.fillRect(
          Math.sin(turn) * across - tile * 0.42 * Math.cos(turn),
          row * tile + 1,
          tile * 0.84 * Math.cos(turn),
          tile - 2,
        );
      }
    }
    return true;
  };
  return [...beams, ...spots, mirrorBall];
}

// ---------- coins that burst up from the bottom, three times ----------
const BURSTS = [0.1, 2.2, 4.3];
function jackpot(width, height) {
  const glows = BURSTS.map(startsAt => (pen, now) => {
    const time = (now - startsAt) / 1.8;
    if (time < 0) return true;
    if (time > 1) return false;
    const glow = pen.createRadialGradient(width / 2, height, 0, width / 2, height, height * 0.95);
    glow.addColorStop(0, '#ffe07a');
    glow.addColorStop(0.35, '#ffb42a99');
    glow.addColorStop(1, '#ffb42a00');
    pen.globalAlpha = Math.min(1, time * 14) * (1 - time) * 0.75;
    pen.fillStyle = glow;
    pen.fillRect(0, 0, width, height);
    return true;
  });
  const gravity = height * 1.15;
  const coins = BURSTS.flatMap(startsAt =>
    many(Math.min(60, 26 + width / 18), () => {
      const waits = startsAt + random(0, 0.45);
      const up = Math.sqrt(2 * gravity * height * random(0.45, 1.02));
      const [across, flip, size] = [random(-0.36, 0.36) * width, random(4, 9), random(9, 15)];
      return (pen, now) => {
        const time = now - waits;
        if (time < 0) return true;
        const y = height + 20 - up * time + (gravity * time * time) / 2;
        if (time > 0.3 && y > height + 30) return false;
        pen.translate(width / 2 + across * time, y);
        const face = Math.cos(time * flip);
        pen.scale(Math.max(0.16, Math.abs(face)), 1);
        circle(pen, size, '#c07a10');
        pen.translate(0, -size * 0.1);
        circle(pen, size * 0.92, face > 0.86 ? '#fff6c4' : '#ffd045');
        circle(pen, size * 0.56, '#ffe88f');
        return true;
      };
    }),
  );
  return [...glows, ...coins];
}

const EFFECTS = {
  gold,
  snow,
  leaves,
  balloons,
  fireworks,
  petals,
  stars,
  bubbles,
  lanterns,
  planes,
  butterflies,
  storm,
  feathers,
  hearts,
  meteors,
  lights,
  jackpot,
};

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
