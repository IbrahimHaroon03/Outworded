// What this phone does when it hears from the others. Runs on every message and every two seconds.
import { MOST_IN_LOBBY } from '../config.js';
import { rememberPlayer } from '../account/friends.js';
import { dictionary } from '../core/dictionary.js';
import { areSettings, isCountSpeed, NORMAL_SPEED, unpackSettings } from '../core/settings.js';
import { cleanName } from '../core/text.js';
import { IS_TV } from '../device.js';
import { count } from '../game/count.js';
import { isSittingOut, knockoutResult } from '../game/knockouts.js';
import { storeResult } from '../game/scoring.js';
import {
  areNewerSettings,
  areTeamChoices,
  isGame,
  isPlayerId,
  isRemovedList,
  readKnockout,
  readTeamRound,
} from '../net/checks.js';
import { hostId, keepToLimit, learnHost, wasFull } from '../net/host.js';
import { friendsHere, isRemoved, listening, nextRound, onOldVersion, room, tell } from '../net/room.js';
import { allTvs, hearTv, isTvOn } from '../net/tvLink.js';
import { lastRound, myResult, roundKey } from '../state/roundInfo.js';
import { redraw } from '../state/redraw.js';
import { save, state } from '../state/store.js';
import { drawShowOnTv } from '../tv/showOnTv.js';
import { resetTv, TV_ID } from '../tv/tvPage.js';
import { drawTvPlay } from '../tv/tvPlay.js';
import { drawRoundButtons } from '../ui/roundButtons.js';
import { drawCounters } from '../ui/screens/play.js';
import { showNewTaunts } from '../ui/tauntBar.js';
import { openLobby, sendHome } from './navigation.js';
import { beginRound, finishRound, noteUnwatched } from './round.js';

let lastPicture = ''; // what the page was last drawn from

/** For setUpRoom(). */
export const roomEvents = {
  reset() {
    lastPicture = '';
  },
  change: catchUp,
  tvStop(id) {
    if (IS_TV && id === TV_ID) resetTv('stop');
  },
  tvState: hearTv,
  /** Someone has left. Gives true if that ended the game. */
  goodbye(peer, endsGame) {
    if (learnHost(peer)) save();
    if (endsGame && peer.id === hostId()) {
      hostLeft();
      return true;
    }
    if (peer.id === state.hostId) listening.hostAt = 0; // no need to wait two minutes for them
    return false;
  },
};
function hostLeft() {
  if (IS_TV) resetTv('host');
  else sendHome('The host left, so the game has ended.');
}

/** Learns anything new from everyone's latest state, joins or ends a round if the others have, then redraws if it matters. */
function catchUp() {
  if (!state.code) return;
  if (!IS_TV) keepToLimit();
  let hasChanged = false;
  let shouldPassOn = false; // pass on what we learn, so our own messages are never out of date
  const learned = ({ passOn } = {}) => {
    hasChanged = true;
    if (passOn) shouldPassOn = true;
  };
  const friends = friendsHere();
  for (const friend of friends) {
    if (learnHost(friend)) learned({ passOn: true });
    rememberPlayer(friend);
    if (!state.hostId && isPlayerId(friend.hostId)) {
      state.hostId = friend.hostId;
      learned();
    }
    if (friend.id === state.hostId) listening.hostAt = Date.now();
    if (friend.id === hostId() && friend.hostVersion === state.hostVersion) {
      if (obeyHost(friend, learned) === 'removed') return;
    }
    if (hasGoneToLobby(friend)) {
      openLobby();
      hasChanged = false;
    } // openLobby() has just saved
    learnRounds(friend, learned);
    if (
      friend.round?.ended &&
      friend.id === hostId() &&
      state.activeRound?.round === friend.round.round &&
      dictionary
    ) {
      finishRound();
      continue;
    }
    if (shouldJoin(friend)) {
      const { round, startsAt, settings, game } = friend.round;
      const { knockout, teams } = unpackSettings(settings);
      beginRound({
        round,
        startsAt,
        settings,
        game,
        knockout: knockout ? readKnockout(friend.knockout) : null,
        teamRound: teams ? readTeamRound(friend.teamRound) : null,
      });
    }
  }
  if (hasChanged) save();
  if (shouldPassOn) tell({});
  redrawIfNeeded(friends, hasChanged);
  showNewTaunts(friends);
}

const isDifferent = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
/** Takes the host's word for who's been removed and who's on which team. */
function obeyHost(host, learned) {
  if (isRemovedList(host.removedPlayers) && isDifferent(host.removedPlayers, state.removedPlayers)) {
    state.removedPlayers = host.removedPlayers;
    learned({ passOn: true });
    if (isRemoved({ id: state.playerId, visitId: state.visitId })) {
      sendHome(wasFull() ? `That lobby is full. ${MOST_IN_LOBBY} is the most.` : 'The host removed you from the game.');
      return 'removed';
    }
  }
  if (areTeamChoices(host.teamChoices) && isDifferent(host.teamChoices, state.teamChoices)) {
    state.teamChoices = host.teamChoices;
    learned({ passOn: true });
  }
  return '';
}

/** The host has gone back to the lobby from the round we're looking at. */
function hasGoneToLobby({ id, backToLobby }) {
  const isLooking = state.view === 'reveal' || state.view === 'results';
  return backToLobby && backToLobby === state.round && id === hostId() && !state.activeRound && isLooking;
}

/** Settings, player lists and results this phone doesn't have yet. */
function learnRounds(friend, learned) {
  if (areNewerSettings(friend.lobbySettings, state.lobbySettings)) {
    const { v, i, n, c } = friend.lobbySettings;
    state.lobbySettings = { v, i, n, c: isCountSpeed(c) ? c : NORMAL_SPEED };
    learned();
  }
  const knockout = readKnockout(friend.knockout);
  const teamRound = readTeamRound(friend.teamRound);
  if (knockout && !state.knockouts[roundKey(knockout.r)] && !myResult(knockout.r)) {
    state.knockouts[roundKey(knockout.r)] = knockout;
    state.roundSettings[roundKey(knockout.r)] = knockout.i;
    learned();
  }
  if (teamRound && !state.teamRounds[roundKey(teamRound.r)] && !myResult(teamRound.r)) {
    state.teamRounds[roundKey(teamRound.r)] = teamRound;
    learned();
  }
  if (!friend.results || typeof friend.results !== 'object') return;
  for (const round of Object.keys(friend.results).slice(0, 10)) {
    const used = friend.resultSettings?.[round];
    if (!myResult(round) && Array.isArray(used) && areSettings(used[0])) {
      state.roundSettings[roundKey(round)] = used[0];
      if (isGame(used[1])) state.roundGames[roundKey(round)] = used[1];
    }
    if (storeResult(state.code, +round, friend.id, cleanName(friend.name), String(friend.results[round]))) learned();
  }
}

const LATEST_START = 15000;
const LEAST_TIME_LEFT = 3000;
const CLEARLY_EARLIER = 700; // milliseconds
/** Is this friend in a round we should be in too? */
function shouldJoin(friend) {
  const { round: theirs } = friend;
  const now = Date.now();
  if (!theirs || theirs.ended || hasHostEnded(theirs.round) || (IS_TV && friend.results?.[theirs.round])) return false;
  const { round, startsAt } = theirs;
  const settings = unpackSettings(theirs.settings);
  if (!Number.isInteger(round) || round <= 0 || round >= 1000) return false;
  if (startsAt >= now + LATEST_START || startsAt + settings.minutes * 60000 <= now + LEAST_TIME_LEFT) return false;
  if (myResult(round) || state.watchedRound === roundKey(round)) return false; // done it already
  if (settings.knockout) {
    const knockout = readKnockout(friend.knockout);
    if (knockout?.r !== round) return false; // need its list of players first
    if (isSittingOut(knockout)) {
      noteUnwatched(round, startsAt);
      save();
      return false;
    }
  }
  if (settings.teams && readTeamRound(friend.teamRound)?.r !== round) return false;
  // If two people tapped Start at once, everyone goes by the earlier one.
  const mine = state.activeRound;
  return !mine || (mine.round === round && startsAt < mine.startsAt - CLEARLY_EARLIER && mine.startsAt > now);
}
const hasHostEnded = round =>
  friendsHere().some(({ id, round: theirs }) => id === hostId() && theirs?.ended && theirs.round === round);

/** Messages come every two seconds from everyone, so the page is only drawn again if something on it would be different. */
function redrawIfNeeded(friends, hasChanged) {
  const picture = JSON.stringify([
    room?.isOn(),
    allTvs().map(tv => [tv.id, tv.round, tv.view, tv.finished, tv.hasSound, isTvOn(tv)]),
    friends.map(({ id, name, lastRound: last, wordCount, points, round, online }) => [
      id,
      name,
      last,
      wordCount,
      points,
      round?.round,
      online,
    ]),
    state.activeRound ? 0 : knockoutResult(lastRound()),
    state.lobbySettings,
    hostId(),
    onOldVersion().map(({ id }) => id),
  ]);
  if (picture === lastPicture && !hasChanged) return;
  lastPicture = picture;
  if (!IS_TV) drawShowOnTv();
  const { view } = state;
  if (view === 'play' && state.activeRound) {
    if (IS_TV) drawTvPlay();
    else drawCounters();
  } else if (view === 'reveal' && !IS_TV) {
    if (count) drawRoundButtons();
    else redraw();
  } else if (view !== 'stats' && view !== 'home') {
    if (view === 'lobby') state.round = nextRound();
    redraw();
  }
}
