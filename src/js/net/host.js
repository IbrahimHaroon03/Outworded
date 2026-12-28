// Who the host is. Whoever made the lobby is. If they leave or go quiet, someone else stands in until they're back.
import { AWAY_LIMIT } from '../config.js';
import { packSettings } from '../core/settings.js';
import { state, save } from '../state/store.js';
import { nextSettings } from '../state/roundInfo.js';
import { redraw } from '../state/redraw.js';
import { isPlayerId } from './checks.js';
import { friendsHere, listening, tell } from './room.js';

const SETTLING_IN = 5000;

/** The host's player ID, worked out the same way on every phone. '' for the first few seconds, until we've been told. */
export function hostId() {
  if (state.hostId === state.playerId) return state.playerId;
  if (!state.hostId && Date.now() - listening.since < SETTLING_IN) return '';
  const friends = friendsHere();
  const hostIsHere = friends.some(({ id }) => id === state.hostId) || Date.now() - listening.hostAt < AWAY_LIMIT;
  if (state.hostId && hostIsHere) return state.hostId;
  return [state.playerId, ...friends.map(({ id }) => id)].sort()[0];
}
export const amHost = () => hostId() === state.playerId;

/** Hands the job to someone in the lobby. The highest host version wins, so every phone ends up agreeing. */
export function passHostTo(id) {
  if (!amHost() || !friendsHere().some(friend => friend.id === id)) return false;
  state.hostId = id;
  state.hostVersion++;
  listening.hostAt = Date.now();
  save();
  tell({});
  return true;
}

/** Takes on a newer host if another phone knows of one. */
export function learnHost({ hostId: id, hostVersion: version }) {
  if (!Number.isInteger(version) || version <= state.hostVersion || version > 1e6 || !isPlayerId(id)) return false;
  state.hostId = id;
  state.hostVersion = version;
  listening.hostAt = Date.now();
  return true;
}

/** The host changes one of the lobby's settings. It applies from the next round. `mode` is 0 Classic, 1 Knockouts or 2 Teams. */
export function changeLobbySetting(name, value) {
  if (!amHost()) return;
  const { settings } = state;
  const next = nextSettings();
  if (name === 'mode') {
    next.knockout = value === 1 ? 1 : 0;
    next.teams = value === 2 ? settings.teamCount || 2 : 0;
    next.average = settings.average;
  } else {
    next[name] = value;
  }
  if (name === 'teams') {
    settings.teamCount = value;
    state.teamChoices = {};
  }
  if (name === 'average') settings.average = value;
  state.lobbySettings = {
    v: (state.lobbySettings?.v || 0) + 1,
    i: packSettings(next),
    n: next.rounds,
    c: next.countSpeed,
  };
  save();
  tell({});
  redraw();
}

const MOST_REMOVED = 30;
export function removePlayer({ id, visitId }) {
  if (!amHost() || id === state.playerId) return false;
  state.removedPlayers = [...state.removedPlayers.filter(([player]) => player !== id), [id, visitId || '']].slice(
    -MOST_REMOVED,
  );
  save();
  tell({});
  return true;
}
