// A podium with you on top, for trying win effects in the shop. It's built from the same parts as the real one.
import { plural } from '../../core/text.js';
import { state } from '../../state/store.js';
import { make } from '../dom.js';
import { BAR, onBar } from '../barShape.js';
import { accountBadge } from '../playerColours.js';
import { CROWN } from './podium.js';

const OTHERS = { Sam: ['#ff9d42', 31, 11, 128], Zoe: ['#4be3a4', 22, 9, 104] };
const MINE = ['#5cc8ff', 46, 15, 154];

function bar(name, [colour, points, words, height], badge) {
  const block = make('div', 'b', make('b', '', points), 'points');
  block.style.height = `${height}px`;
  const element = make(
    'div',
    'st',
    badge,
    block,
    make('div', 'f', make('span', '', name), make('small', '', plural(words, 'word'))),
  );
  element.style.setProperty('--c', colour);
  onBar(badge, element, BAR.PHONE, colour);
  return element;
}
function letterBadge(name) {
  const badge = make('span', 'av', name[0]);
  badge.style.setProperty('--c', OTHERS[name][0]);
  return badge;
}

export function drawExamplePodium() {
  const badge = state.accountId ? accountBadge(state.accountId, state.name) : make('span', 'av', 'Y');
  badge.style.setProperty('--c', MINE[0]);
  const me = bar('You', MINE, badge);
  me.classList.add('crowned');
  me.insertAdjacentHTML('afterbegin', CROWN);
  return make(
    'div',
    'podex',
    bar('Sam', OTHERS.Sam, letterBadge('Sam')),
    me,
    bar('Zoe', OTHERS.Zoe, letterBadge('Zoe')),
  );
}
