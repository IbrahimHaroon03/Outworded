// Rounds played alone: Time challenge high scores and the day's result.
import { totalPoints } from '../core/words.js';
import { currentSettings } from '../state/roundInfo.js';
import { state } from '../state/store.js';
import { bestDaily } from './daily.js';

/** Each board size, time and shortest word has its own high score: '4-3', or '4-3-5' for 5 letters or more. */
export const highScoreKey = ({ size, minutes, minLetters }) =>
  `${size}-${minutes}${(minLetters || 3) > 3 ? `-${minLetters}` : ''}`;
export const highScoreFor = settings => state.bestScores[highScoreKey(settings)];

/** Records a finished round played alone, and how it compares with before. */
export function recordAlone(words) {
  const s = totalPoints(words);
  const n = words.length;
  if (state.dailyDate) {
    const old = bestDaily(state.dailyDate);
    state.days[state.dailyDate] = { s, n, w: [...words], done: 1 };
    state.lastAlone = { s, n, old, top: s > old };
    return;
  }
  const key = highScoreKey(currentSettings());
  const best = state.bestScores[key];
  const top = s > (best?.s || 0);
  if (top) state.bestScores[key] = { s, n };
  state.lastAlone = { s, n, old: best?.s || 0, oldn: best?.n || 0, top };
}
