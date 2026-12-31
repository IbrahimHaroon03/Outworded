// Shared words against unique ones, as a bar in two colours: for the whole round while it's counted, then for each player.
import { count } from '../game/count.js';
import { labelled, make } from './dom.js';

/** How many of someone's words were shared, and how many unique. @param {Side} side */
const mixOf = ({ words, unique }) => {
  const alone = words.filter(word => unique.has(word)).length;
  return [words.length - alone, alone];
};

/** Each part is as long as its share of the words. @param {[number, number]} mix */
function bar(mix) {
  const parts = mix.map((words, i) => {
    const part = make('i', i ? 'only' : 'both', make('i'));
    part.style.flexGrow = words;
    part.hidden = !words;
    return part;
  });
  return make('div', mix[0] + mix[1] ? 'mixbar' : 'mixbar none', ...parts);
}

/** The whole round's bar, still empty. Call fillRoundMix() as the words are counted. */
export function roundMix() {
  const { words, shared } = count;
  return make(
    'div',
    'mix',
    make(
      'div',
      'mixsays',
      make('span', 'both', make('b', '', '0'), 'shared'),
      make('span', 'only', 'unique', make('b', '', '0')),
    ),
    bar([shared, words.length - shared]),
  );
}
export function fillRoundMix(mix) {
  const { words, shared, next } = count;
  const done = [Math.min(next, shared), Math.max(0, next - shared)];
  const all = [shared, words.length - shared];
  const [says, parts] = mix.children;
  done.forEach((counted, i) => {
    says.children[i].querySelector('b').textContent = counted;
    parts.children[i].firstChild.style.width = `${all[i] ? (counted / all[i]) * 100 : 0}%`;
  });
}

/** One player's or team's: how many shared, the bar, how many unique. */
export function sideMix(side) {
  const [both, only] = mixOf(side);
  return labelled(
    make('div', 'sidemix', make('b', 'both', both), bar([both, only]), make('b', 'only', only)),
    `${side.name}: ${both} shared, ${only} unique`,
  );
}
/** What the colours mean. */
export const mixKey = () => make('div', 'mixkey', make('span', 'both', 'Shared'), make('span', 'only', 'Unique'));
