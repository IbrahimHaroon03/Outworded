// Avatars that move: a few pictures from pics/ on top of each other, inside the circle, with a glow behind it that spreads past the
// edge. How they move is in 17-rewards.css.
import { make } from './dom.js';

/** From the back: [picture, how it moves]. */
const LAYERS = {
  phoenix: [
    ['phoenix-a', ''],
    ['phoenix-b', 'wings'],
    ['phoenix-c', 'crest'],
    ['phoenix-d', ''],
  ],
  ghost: [
    ['ghost-a', ''],
    ['ghost-b', 'bob'],
  ],
  bowl: [
    ['bowl-a', ''],
    ['bowl-b', 'swim'],
    ['bowl-c', 'blow'],
    ['bowl-d', ''],
  ],
  brain: [
    ['brain-a', ''],
    ['brain-b', 'beat'],
    ['brain-c', 'orbit'],
  ],
};
export const canAvatarMove = id => !!LAYERS[id];

/** @param {(file: string) => HTMLElement} picture  makes one of the pictures */
export function movingAvatar(id, picture) {
  const layers = LAYERS[id].map(([file, moves]) => {
    const layer = picture(file);
    layer.className = moves;
    return layer;
  });
  const whole = make(
    'span',
    `alive alive-${id}`,
    make('span', 'aura'),
    make('span', 'rim', ...layers),
    make('span', 'wave'),
  );
  whole.style.setProperty('--t', (performance.now() / 1000).toFixed(2)); // carries on from where it was if it's drawn again
  return whole;
}
