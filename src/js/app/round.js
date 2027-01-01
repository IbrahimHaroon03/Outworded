// Playing a round, from the countdown to the final score. Used by every mode, and by TVs following along.
import { playEffect } from '../audio/effects.js';
import { buzz } from '../audio/vibration.js';
import { COUNTDOWN } from '../config.js';
import { packWords } from '../core/bits.js';
import { dictionary, dictionaryReady } from '../core/dictionary.js';
import { packSettings } from '../core/settings.js';
import { syncSoon } from '../account/sync.js';
import { IS_TV } from '../device.js';
import { clearCount } from '../game/count.js';
import { noteRound } from '../account/coins.js';
import { recordAlone } from '../game/highScores.js';
import { isSittingOut, nextKnockout } from '../game/knockouts.js';
import { scoreRound, storeResult } from '../game/scoring.js';
import { nextGame, startRules } from '../game/startRules.js';
import { recordRound } from '../game/stats.js';
import { teamList } from '../game/teams.js';
import { amHost } from '../net/host.js';
import { friendsHere, isPlaying, listening, nextRound, tell } from '../net/room.js';
import {
  boardFor,
  currentSettings,
  isListed,
  nextSettings,
  playerList,
  resultsOf,
  roundKey,
  settingsOfRound,
} from '../state/roundInfo.js';
import { redraw } from '../state/redraw.js';
import { save, state } from '../state/store.js';
import { myLook } from '../state/levels.js';
import { throwConfetti } from '../ui/confetti.js';
import { scrollToTop } from '../ui/dom.js';
import { showClock } from '../ui/screens/play.js';
import { drawTvClock } from '../tv/tvPlay.js';

const LAST_TICKS = 10;
const LAST_BUZZES = 3; // seconds
let clockTimer = 0;
let lastBeep = -1;
export const stopClock = () => clearInterval(clockTimer);

/** The host taps Start. */
export function startGame() {
  if (startRules().blocked) return;
  scrollToTop();
  const settings = nextSettings();
  const startsAt = Date.now() + COUNTDOWN;
  if (settings.knockout) {
    const knockout = nextKnockout();
    if (knockout) beginRound({ round: knockout.r, startsAt, settings: knockout.i, knockout });
    return;
  }
  const round = nextRound();
  beginRound({
    round,
    startsAt,
    settings: packSettings(settings),
    game: nextGame(),
    teamRound: settings.teams ? { r: round, p: teamList() } : null,
  });
}

/**
 * Starts a round on this phone. On the host's it's from startGame(). On everyone else's it's when they hear about it.
 * @param {Object} start
 * @param {number} start.round
 * @param {number} start.startsAt     when the countdown ends, by this phone's clock
 * @param {number} start.settings     packed
 * @param {number[]} [start.game]     [first round, rounds]
 * @param {Object} [start.knockout]   who's playing, in Knockouts
 * @param {Object} [start.teamRound]  who's playing and their teams, in Teams
 */
export async function beginRound({ round, startsAt, settings, game, knockout, teamRound }) {
  const key = roundKey(round);
  const list = knockout || teamRound;
  const watching = IS_TV || (list && !isListed(list, state.playerId)) ? 1 : 0;
  state.roundSettings[key] = settings;
  if (game) state.roundGames[key] = game;
  if (teamRound) state.teamRounds[key] = teamRound;
  if (knockout) state.knockouts[key] = knockout;
  lastBeep = -1;
  if (isSittingOut(knockout)) {
    // a host who's out can start rounds from the lobby without watching them
    noteUnwatched(round, startsAt);
    save();
    redraw();
    tell({ round: { round, startsAt, watching, settings, game: null } });
    return;
  }
  Object.assign(state, {
    activeRound: { round, startsAt, found: [], watching },
    round,
    view: 'play',
    nameUsedAt: Date.now(),
  });
  save();
  redraw();
  tell({ round: { round, startsAt, watching, settings, game: game || null } });
  await dictionaryReady();
  const isStillOn = () => state.activeRound?.round === round;
  if (isStillOn()) redraw();
  // The TV works out the board early, so a slow one doesn't pause when the count begins.
  if (IS_TV) {
    setTimeout(
      () => {
        if (isStillOn()) boardFor(state.code, round);
      },
      Math.max(0, startsAt - Date.now()) + 1500,
    );
  }
}

/** Counts a round as watched, so this phone isn't pulled into it. */
export function noteUnwatched(round, startsAt) {
  state.watchedRound = roundKey(round);
  state.watchedUntil = startsAt + settingsOfRound(round).minutes * 60000;
}
// A guest who was only watching stops mentioning the round, or a TV or phone joining later could be drawn into an old one.
const roundOver = watching => (watching && !amHost() ? { round: null } : {});
/** Someone who's only watching goes to the lobby. In a knockout they stay there until the next one, or until they tap Watch. */
export function sitOut() {
  const { activeRound } = state;
  const knockout = state.knockouts[roundKey(activeRound?.round ?? state.round)];
  if (activeRound) noteUnwatched(activeRound.round, activeRound.startsAt);
  state.activeRound = null;
  state.sittingOut = knockout ? roundKey(knockout.s) : '';
  stopClock();
  clearCount();
  Object.assign(state, { round: nextRound(), view: 'lobby' });
  tell(roundOver(true));
  save();
  redraw();
  scrollToTop();
}
export function watchAgain() {
  Object.assign(state, { sittingOut: '', watchedRound: '', watchedUntil: 0 }); // the next message brings us in
  save();
  redraw();
}

/** Ends the round on this phone: stores what was found, tells everyone, and shows the count or the result. */
export function finishRound() {
  const playing = state.activeRound;
  if (!playing || !dictionary) return;
  const { round, found, watching } = playing;
  listening.since = Date.now();
  lastBeep = -1;
  playEffect('end');
  buzz([140, 70, 140]);
  if (watching) state.watchedRound = roundKey(round);
  else keepResult(round, found);
  state.activeRound = null;
  state.round = round;
  state.view = watching || playedWithOthers(round) ? 'reveal' : 'results';
  clearCount();
  if (!watching) {
    recordRound(state.code, round);
    noteRound(roundKey(round));
  }
  save();
  if (!watching) syncSoon();
  tell(roundOver(watching));
  stopClock();
  redraw();
  scrollToTop();
  if (!watching && state.playingAlone && state.lastAlone?.top && state.lastAlone.old) {
    // beat an earlier high score
    throwConfetti(myLook()?.effect);
    setTimeout(() => playEffect('win'), 700);
  }
}

function keepResult(round, found) {
  const board = boardFor(state.code, round);
  if (state.playingAlone) recordAlone(found);
  storeResult(state.code, round, state.playerId, state.name, packWords(board, found));
}
const playedWithOthers = round =>
  playerList(roundKey(round)) ||
  friendsHere().some(friend => friend.round?.round === round) ||
  scoreRound(round).length > 1;

/** Starts the clock ticking on the round page. */
export function runClock() {
  stopClock();
  clockTimer = setInterval(tick, 200);
  tick();
}

function tick() {
  const playing = state.activeRound;
  if (!playing) return;
  const length = currentSettings().minutes * 60000;
  const now = Date.now();
  const left = playing.startsAt + length - now;
  const untilStart = playing.startsAt - now;
  if (left <= 0 || everyoneIsDone(playing, now)) {
    finishRound();
    return;
  }
  const seconds = Math.ceil(Math.min(left, length) / 1000);
  showClock({ left, length, untilStart, seconds });
  if (dictionary) beep(untilStart, seconds);
  if (IS_TV) drawTvClock();
}

// A phone that's only watching stops as soon as every result is in. So does a TV.
function everyoneIsDone({ round, startsAt, watching }, now) {
  const results = resultsOf(round);
  if (watching && playerList(roundKey(round))?.p.every(([id]) => results[id])) return true;
  if (!IS_TV || now <= startsAt) return false;
  const players = friendsHere().filter(friend => isPlaying(friend, round));
  return players.length > 0 && players.every(friend => friend.results?.[round]);
}

// One sound each second: beeps in the countdown, a higher one to go, then ticks for the last ten.
const COUNTING_DOWN = 1000; // added to the number, to tell the countdown from the clock
function beep(untilStart, seconds) {
  const moment = untilStart > 0 ? COUNTING_DOWN + Math.ceil(untilStart / 1000) : seconds;
  if (moment === lastBeep) return;
  if (moment > COUNTING_DOWN) playEffect('beep');
  else if (lastBeep > COUNTING_DOWN) playEffect('go');
  else if (seconds <= LAST_TICKS) {
    playEffect('tick');
    if (seconds <= LAST_BUZZES) buzz(70);
  }
  lastBeep = moment;
}
