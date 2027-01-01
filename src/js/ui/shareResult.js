// The Share button after a round and after the daily challenge. Its picture is drawn in advance, as phones only open their share
// box straight after a tap.
import { HOME_URL } from '../config.js';
import { countLengths } from '../core/words.js';
import { byLength } from '../core/text.js';
import { IS_TV } from '../device.js';
import { bestFirst, count, placeOf } from '../game/count.js';
import { dailyStreak, dayName } from '../game/daily.js';
import { knockoutHeadline, knockoutResult } from '../game/knockouts.js';
import { overallScores } from '../game/scoring.js';
import { roundKey } from '../state/roundInfo.js';
import { state } from '../state/store.js';
import { $ } from './dom.js';
import { dailyPicture, podiumPicture } from './resultPicture.js';
import { sharePicture } from './share.js';

const ANIMATION = 1800; // milliseconds

let ready = null; // { key, picture: a promise of a file, or of null if it couldn't be drawn, text }

const pause = time => new Promise(then => setTimeout(then, time));
/** Waits for the page's own animation first. */
function prepare(key, draw, text) {
  if (ready?.key === key) return;
  const picture = pause(ANIMATION).then(draw);
  ready = { key, picture: picture.catch(() => null), text };
}
async function share(button) {
  if (!ready) return;
  const { picture, text } = ready;
  sharePicture(button, await picture, text);
}

const nameOf = side => side.name || 'Player';
function headline(round, winners) {
  if (state.knockouts[roundKey(round)]) return knockoutHeadline(round, knockoutResult(round), '');
  const { isFinal, scores } = overallScores(round);
  if (isFinal && scores[0].score > scores[1].score && winners.some(({ id }) => id === scores[0].id)) {
    return `${scores[0].name} wins the game!`;
  }
  return winners.length > 1 ? 'It’s a tie!' : `${nameOf(winners[0])} wins!`;
}

function preparePodium() {
  const { round, sides, words } = count;
  const ranked = bestFirst(sides);
  const winners = ranked.filter(side => side.score === ranked[0].score);
  const isMine = ({ id, members }) => id === state.playerId || !!members?.some(member => member.id === state.playerId);
  const haveWon = winners.length === 1 && isMine(winners[0]);
  const result = {
    label: $('rlabel').textContent,
    title: headline(round, winners),
    top: ranked.slice(0, 3).map(side => ({ side, rank: placeOf(side, sides) })),
    others: Math.max(0, ranked.length - 3),
    longest: [...words].sort(byLength)[0] || '',
    found: words.length,
  };
  prepare(
    `${roundKey(round)} ${ranked.map(({ id, score }) => id + score)}`,
    () => podiumPicture(result),
    `${haveWon ? 'I won a round of Outworded!' : 'We played Outworded!'} Play with me: ${HOME_URL}`,
  );
}

export const canShareRound = () => !!ready?.key.startsWith(`${roundKey(state.round)} `);
/** Call it whenever the page is drawn. It does nothing until the podium's up. */
export function prepareRoundPicture() {
  if (!IS_TV && count?.done && count.sides?.length) preparePodium();
}
export const shareRound = ({ currentTarget }) => {
  prepareRoundPicture();
  share(currentTarget);
};

/** @param {number} possible  how many words there were */
export function prepareDailyPicture(possible) {
  const { s: points, w: words } = state.days[state.dailyDate];
  prepare(
    `daily ${state.dailyDate} ${points}`,
    () =>
      dailyPicture({
        day: dayName(state.dailyDate),
        points,
        lengths: countLengths(words),
        found: words.length,
        possible,
        streak: dailyStreak(),
      }),
    `Can you beat my score on today’s Outworded daily? ${HOME_URL}`,
  );
}
export const shareDaily = button => share(button);
