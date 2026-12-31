// The box after a round: the XP you earned and how far it is to the next level, or the border you've just unlocked.
import { coinsFrom, noteWin } from '../account/coins.js';
import { syncSoon } from '../account/sync.js';
import { playEffect } from '../audio/effects.js';
import { BORDERS, levelFor } from '../core/looks.js';
import { EARN } from '../core/shopItems.js';
import { withCommas } from '../core/text.js';
import { wantsLessMovement } from '../device.js';
import { myLook, myXp } from '../state/levels.js';
import { tell } from '../net/room.js';
import { roundKey } from '../state/roundInfo.js';
import { save, state } from '../state/store.js';
import { make, makeButton, replayClass } from './dom.js';
import { coinIcon } from './shopArt.js';
import { redrawMyBadges, tryOn } from './playerColours.js';

/** Puts something on: { avatar }, { border }, or a shop item as { tiles }, { line }, { card }, { winEffect } or { musicPack }. */
export function changeLook(change) {
  Object.assign(state, change, { lookChangedAt: Date.now() });
  save();
  tell({});
  syncSoon();
}

/**
 * The bar for how far through a level you are, and the words that go with it.
 * @param {{ level: number, done: number, needed: number }} now
 * @param {{ level: number, done: number, needed: number }} [before]  where you were: what you've earned since is in green
 */
export function levelProgress(now, before) {
  const { level, done, needed } = now;
  const bar = make('div', 'xpbar', make('i'), make('i'));
  fillBar(bar, now, before);
  return [
    bar,
    make('small', '', needed ? `${withCommas(needed - done)} XP to lvl ${level + 1}` : 'You’ve reached the top level'),
  ];
}
/** The first part is everything so far in this level. The second, on top of it, is what was there before. */
function fillBar(bar, now, before) {
  const share = ({ done, needed }) => `${needed ? (done / needed) * 100 : 100}%`;
  const [all, old] = bar.children;
  all.style.width = share(now);
  all.className = before ? 'got' : '';
  old.style.width = before?.level === now.level ? share(before) : '0%';
}

const LEVEL_TAKES = 3600; // milliseconds to fill a whole level
const SHORTEST = 2600;
const LONGEST = 7000;
const AFTERWARDS = 500; // the full bar stays a moment before any new border takes its place
const POP_HEIGHT = 7;
const played = new Set(); // the rounds whose XP has been counted up already
let counting = ''; // the one that's going up now

/**
 * Draws the box. The first time for each round, once it's on screen, the bar fills by what you earned.
 * @param {HTMLElement} box  @param {number} round
 * @param {number} [wait]  milliseconds before it can start, so it doesn't talk over the podium
 */
export function drawLevelCard(box, round, wait = 0) {
  const record = state.history[roundKey(round)];
  const key = `${box.id} ${roundKey(round)}`; // a phone showing the podium on a TV has two of these, and only sees one
  box.hidden = !state.accountId || !record;
  if (box.hidden || counting === key) return;
  noteWin(roundKey(round));
  const to = myXp();
  const from = to - record.s;
  const coins = coinsFrom(roundKey(round), levelFor(to).level - levelFor(from).level);
  if (played.has(key) || !record.s || wantsLessMovement()) {
    drawResult(box, from, to, coins);
    return;
  }
  counting = key;
  // As tall as it'll end up from the start, or it would push the buttons down when there's a new border to show
  drawResult(box, from, to, coins);
  box.style.minHeight = `${box.offsetHeight}px`;
  const show = drawCounting(box, from, to, coins);
  setTimeout(() => {
    whenOnScreen(box, () => {
      if (counting === key) countUp(from, to, show, () => finish(box, key, from, to, coins));
    });
  }, wait);
}
function finish(box, key, from, to, coins) {
  if (counting !== key) return;
  counting = '';
  played.add(key);
  box.style.minHeight = '';
  drawResult(box, from, to, coins);
}

/** The bar partway through going up. Gives a function that shows any amount of XP. */
function drawCounting(box, from, to, coins) {
  const heading = make('b');
  const progress = make('div');
  let shown = 0;
  box.className = 'lvc counting';
  box.replaceChildren(make('div', 't', heading, ...earned(coins), make('span', 'xp', `+${to - from} XP`)), progress);
  const before = levelFor(from);
  const [bar, words] = levelProgress(before, before);
  progress.append(bar, words);
  const show = xp => {
    const now = levelFor(xp);
    heading.textContent = `Lvl ${now.level}`;
    fillBar(bar, now, before);
    words.textContent = levelProgress(now)[1].textContent;
    if (shown && now.level > shown) {
      box.classList.add('up');
      replayClass(heading, 'pop');
      playEffect('pop', POP_HEIGHT);
    }
    shown = now.level;
  };
  show(from);
  return show;
}

/** Counts from one amount to the other, taking longer the more levels it goes through. */
function countUp(from, to, show, then) {
  const levels = levelPosition(to) - levelPosition(from);
  const takes = Math.min(LONGEST, Math.max(SHORTEST, levels * LEVEL_TAKES));
  const startedAt = performance.now();
  const frame = now => {
    const time = Math.min(1, Math.max(0, (now - startedAt) / takes));
    show(Math.round(from + (to - from) * (1 - (1 - time) ** 2)));
    if (time < 1) requestAnimationFrame(frame);
    else setTimeout(then, AFTERWARDS);
  };
  requestAnimationFrame(frame);
}
/** 23.5 is halfway through level 23. */
const levelPosition = xp => {
  const { level, done, needed } = levelFor(xp);
  return level + (needed ? done / needed : 0);
};

/** Waits until most of the box can be seen, above the bar at the bottom. */
function whenOnScreen(box, then) {
  if (!window.IntersectionObserver) {
    then();
    return;
  }
  const watcher = new IntersectionObserver(
    entries => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
      watcher.disconnect();
      then();
    },
    { threshold: 0.6, rootMargin: '0px 0px -90px' },
  );
  watcher.observe(box);
}

/** The coins a round earned, if any. */
function earned(coins) {
  if (!coins) return [];
  const element = make('span', 'cost', `+${coins}`);
  element.insertAdjacentHTML('afterbegin', coinIcon(18));
  return [element];
}

/** So a bigger amount than usual makes sense. */
const includes = coins => (coins ? [make('small', '', `Includes ${coins} coins for levelling up`)] : []);

function drawResult(box, from, to, coins) {
  const now = levelFor(to);
  const before = levelFor(from);
  const forLevels = coins ? (now.level - before.level) * EARN.level : 0;
  const unlocked = BORDERS.filter(({ level }) => level > before.level && level <= now.level).pop();
  const wentUp = now.level > before.level;
  box.className = `lvc${wentUp ? ' up' : ''}`;
  if (unlocked) {
    box.classList.add('new');
    box.replaceChildren(
      tryOn({ border: unlocked.level, moving: false }),
      make(
        'div',
        '',
        make('b', '', `Lvl ${now.level}!`),
        make('small', '', `${unlocked.name} border unlocked`),
        ...earned(coins),
        ...includes(forLevels),
      ),
      useButton(unlocked.level),
    );
    return;
  }
  box.replaceChildren(
    make(
      'div',
      't',
      make('b', '', `Lvl ${now.level}${wentUp ? '!' : ''}`),
      ...earned(coins),
      make('span', 'xp', `+${to - from} XP`),
    ),
    make('div', '', ...levelProgress(now, before), ...includes(forLevels)),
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
