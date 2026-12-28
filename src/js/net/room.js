// The game this phone is in: who else is here, and telling them what we're doing.
import { VERSION } from '../config.js';
import { packSettings } from '../core/settings.js';
import { IS_TV } from '../device.js';
import { lastRound, roundKey, settingsOfRound } from '../state/roundInfo.js';
import { state } from '../state/store.js';
import { writePhoneState } from './messages.js';
import { openRelay } from './relay.js';
import { forgetTvs } from './tvLink.js';

/** The open connection, or null when not in a game with others. */
export let room = null;

/** When this phone last started listening for results, and when it last heard from the host. */
export const listening = { since: Date.now(), hostAt: Date.now() };

const extra = {}; // see writePhoneState()
let events = null;
let tellAsTv = null;
/** Set once at the start: what to do with news from the relay, and how a TV describes itself. */
export function setUpRoom(relayEvents, tvReport) {
  events = relayEvents;
  tellAsTv = tvReport;
}

/** Joins the relay for the current game code. Leaves any earlier one. */
export function connect() {
  disconnect();
  events.reset();
  forgetTvs();
  if (!state.code || state.playingAlone) return;
  room = openRelay(state.code, state.playerId, events);
  const playing = state.activeRound;
  tell({
    round: playing
      ? {
          round: playing.round,
          startsAt: playing.startsAt,
          watching: playing.watching,
          settings: packSettings(settingsOfRound(playing.round)),
          game: state.roundGames[roundKey(playing.round)] || null,
        }
      : null,
  });
}

export function disconnect(endGame) {
  closeRoom(endGame);
  for (const key in extra) delete extra[key];
}
/** Hangs up but remembers what we were telling people, for when connect() isn't coming straight after. */
export function closeRoom(endGame) {
  room?.close(endGame);
  room = null;
}

/** Tells everyone this phone's latest state, with any extra parts that have changed. */
export function tell(more) {
  if (IS_TV) {
    tellAsTv();
    return;
  }
  Object.assign(extra, more);
  room?.set(writePhoneState(extra));
}
/** Marks the round as over, so everyone's phone ends it. */
export const markRoundEnded = () => {
  extra.round = { ...extra.round, ended: 1 };
};

// ---------- who's here ----------
// Someone the host has removed is ignored until they join again, which gives them a new visit ID.
export const isRemoved = ({ id, visitId }) =>
  state.removedPlayers.some(([player, visit]) => player === id && visit === (visitId || ''));
export const everyoneElse = () => (room ? room.peers().filter(peer => !isRemoved(peer)) : []);
/** The other players on the same version, including any who are away for a moment. */
export const friendsHere = () => everyoneElse().filter(peer => peer.version === VERSION);
export const friendsOnline = () => friendsHere().filter(peer => peer.online);
export const onOldVersion = () => everyoneElse().filter(peer => peer.version !== VERSION && peer.online);
/** Removed and not back again. */
export const isGoneForGood = id =>
  state.removedPlayers.some(([player]) => player === id) &&
  id !== state.playerId &&
  !friendsHere().some(peer => peer.id === id);

/** The number the next round will have. */
export const nextRound = () =>
  Math.max(
    lastRound(),
    ...friendsHere().map(({ lastRound: last }) => (Number.isInteger(last) && last >= 0 && last < 999 ? last : 0)),
  ) + 1;

/** Is this player in that round, and not just watching? */
export const isPlaying = (peer, round) => peer.round?.round === round && !peer.round.watching;
/** Players online whose result for this round hasn't come yet. */
export const stillPlaying = round => friendsOnline().filter(peer => isPlaying(peer, round) && !peer.results?.[round]);
