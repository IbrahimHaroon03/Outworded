// The burst of coloured sparks around a long word in the count.
import { make } from './dom.js';

const COLOURS = ['#ffd84a', '#4be3a4', '#ff6f91', '#5cc8ff', '#c08cff', '#ff9d42'];
// For celebration levels 1, 2 and 3 (nothing at 0)
const AMOUNT = [0, 10, 22, 42],
  REACH = [0, 0.6, 0.95, 1.35],
  SECONDS = [0, 0.8, 1.1, 1.6];

/** Adds sparks to `box`, flying out about `distance` pixels. */
export function addSparks(box, distance, level) {
  box.style.setProperty('--sd', `${SECONDS[level]}s`);
  for (let i = 0; i < AMOUNT[level]; i++) {
    const spark = make('i', 'spk'),
      angle = (i * 360) / AMOUNT[level] + Math.random() * 14,
      far = distance * REACH[level] * (0.5 + Math.random() * 0.6);
    spark.style.cssText = `--a:${angle}deg;--d:${far}px;--k:${COLOURS[i % 6]}`;
    box.append(spark);
  }
}
