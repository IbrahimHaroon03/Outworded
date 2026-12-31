// The result of a round played alone: a ring that fills towards your high score, and turns gold when you beat it.
import { lettersLabel } from '../../core/settings.js';
import { plural } from '../../core/text.js';
import { countLengths } from '../../core/words.js';
import { wantsLessMovement } from '../../device.js';
import { bestDaily, dailyStreak, dayName } from '../../game/daily.js';
import { highScoreFor } from '../../game/highScores.js';
import { currentSettings } from '../../state/roundInfo.js';
import { state } from '../../state/store.js';
import { $ } from '../dom.js';
import { drawLevelCard } from '../levelCard.js';
import { showLengthBars } from '../wordParts.js';
import { drawLeaderboard } from './leaderboard.js';

const FILL_TIME = 900;
const GOLD = '#ffd84a';
const BLUE = '#5cc8ff';
let ringFor = '';
let isFilling = false; // the round the ring was last filled for

/** 'Time challenge, 4 × 4, 2 min' or 'Daily challenge, 28 December' */
export function aloneTitle() {
  if (state.dailyDate) return `Daily challenge, ${dayName(state.dailyDate)}`;
  const settings = currentSettings();
  return [
    'Time challenge',
    `${settings.size} × ${settings.size}`,
    `${settings.minutes} min`,
    ...lettersLabel(settings),
  ].join(', ');
}

export function drawAloneResult(me, possibleWords) {
  const settings = currentSettings();
  const isDaily = !!state.dailyDate;
  const best = isDaily ? { s: bestDaily() } : highScoreFor(settings);
  const last = state.lastAlone || { s: me.score, n: me.words.length, old: best?.s || 0, top: false };
  const beatOld = last.top && !!last.old;
  const howFar = last.top ? 1 : last.old ? last.s / last.old : 0;

  $('sset').textContent = aloneTitle();
  $('stitle').textContent = isDaily
    ? beatOld
      ? 'Best daily score yet!'
      : 'Daily challenge done'
    : titleFor(last, howFar);
  $('smsg').textContent = isDaily ? dailyMessage() : messageFor(last, (best?.s || 0) + 1 - last.s);
  $('scr').hidden = !last.top;
  drawLeaderboard();
  $('next').textContent = isDaily ? 'Share result' : 'Play again';
  $('spl').textContent = last.s === 1 ? 'point' : 'points';
  $('swn').textContent = plural(last.n, 'word');

  // A daily shows this grid's words. An old best could be from a grid with a lot more in it, or a lot fewer
  const [first, possible] = $('sfacts').querySelectorAll('b');
  $('sfacts').querySelector('span').textContent = isDaily ? 'Found' : beatOld ? 'Old best' : 'High score';
  first.textContent = isDaily ? me.words.length : beatOld ? last.old : best?.s || 'None yet';
  possible.textContent = possibleWords;
  showLengthBars('slens', countLengths(me.words), '', settings.minLetters);
  drawLevelCard($('slvl'), state.round);
  $('arc').setAttribute('stroke', last.top ? GOLD : BLUE);
  fillRing(last.s, howFar);
}

function titleFor(last, howFar) {
  if (last.top) return last.old ? 'New high score!' : 'First high score!';
  if (last.old && last.s === last.old) return 'You matched your best!';
  return howFar >= 0.75 ? 'So close!' : 'Round over';
}
function messageFor(last, needed) {
  if (last.top) {
    return last.old
      ? `You beat your old best by ${plural(last.s - last.old, 'point')}`
      : 'That’s the score to beat next time';
  }
  return last.old
    ? `${needed} more ${needed === 1 ? 'point' : 'points'} for a new high score`
    : 'Find a word to set your first high score';
}
function dailyMessage() {
  const streak = dailyStreak();
  return `${streak > 1 ? `${streak} days in a row. ` : ''}A new grid arrives tomorrow.`;
}

/** Fills the ring and counts up the points, once for each round. */
function fillRing(points, howFar) {
  const show = progress => {
    const percent = Math.min(1, howFar) * progress * 100;
    const arc = $('arc');
    arc.style.visibility = percent > 0.2 ? '' : 'hidden';
    arc.setAttribute('stroke-dasharray', percent >= 99.9 ? 'none' : `${percent} 100`);
    $('spts').textContent = Math.round(points * progress);
  };
  const key = state.code + state.round;
  const isSameRound = ringFor === key;
  ringFor = key;
  if (isSameRound || wantsLessMovement()) {
    if (!isSameRound || !isFilling) show(1);
    return;
  }
  isFilling = true;
  const startedAt = performance.now();
  const frame = now => {
    if (ringFor !== key) return;
    const time = Math.min(1, Math.max(0, (now - startedAt) / FILL_TIME));
    show(1 - (1 - time) ** 3);
    if (time < 1) requestAnimationFrame(frame);
    else isFilling = false;
  };
  show(0);
  requestAnimationFrame(frame);
}
