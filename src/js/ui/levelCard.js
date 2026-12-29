// The box after a round: the XP you earned and how far it is to the next level, or the border you've just unlocked.
import { syncSoon } from '../account/sync.js';
import { BORDERS, levelFor } from '../core/looks.js';
import { withCommas } from '../core/text.js';
import { myLook, myXp } from '../state/levels.js';
import { tell } from '../net/room.js';
import { roundKey } from '../state/roundInfo.js';
import { save, state } from '../state/store.js';
import { make, makeButton } from './dom.js';
import { redrawMyBadges, tryOnBorder } from './playerColours.js';

/** Puts on an avatar or border: { avatar } or { border }. */
export function changeLook(change) {
  Object.assign(state, change, { lookChangedAt: Date.now() });
  save();
  tell({});
  syncSoon();
}

/** The bar for how far through a level you are, and the words that go with it. */
export function levelProgress({ level, done, needed }) {
  const fill = make('i');
  fill.style.width = `${needed ? (done / needed) * 100 : 100}%`;
  return [
    make('div', 'xpbar', fill),
    make('small', '', needed ? `${withCommas(needed - done)} XP to lvl ${level + 1}` : 'You’ve reached the top level'),
  ];
}

export function drawLevelCard(box, round) {
  const record = state.history[roundKey(round)];
  box.hidden = !state.accountId || !record;
  if (box.hidden) return;
  const xp = myXp();
  const now = levelFor(xp);
  const before = levelFor(xp - record.s);
  const unlocked = BORDERS.filter(({ level }) => level > before.level && level <= now.level).pop();
  const wentUp = now.level > before.level;
  box.className = `lvc${wentUp ? ' up' : ''}`;
  if (unlocked) {
    box.classList.add('new');
    box.replaceChildren(
      tryOnBorder(unlocked.level),
      make('div', '', make('b', '', `Lvl ${now.level}!`), make('small', '', `${unlocked.name} border unlocked`)),
      useButton(unlocked.level),
    );
    return;
  }
  box.replaceChildren(
    make('div', 't', make('b', '', `Lvl ${now.level}${wentUp ? '!' : ''}`), make('span', '', `+${record.s} XP`)),
    ...levelProgress(now),
  );
}

function useButton(border) {
  const button = makeButton('Use it', '', () => {
    changeLook({ border });
    redrawMyBadges();
    showInUse();
  });
  const showInUse = () => {
    button.textContent = 'In use';
    button.disabled = true;
  };
  if (myLook().border === border) showInUse();
  return button;
}
