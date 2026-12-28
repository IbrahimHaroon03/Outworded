// Teams: dealing players into teams. The host's phone does it and sends everyone the list.
import { randomBelow } from '../core/random.js';
import { cleanName } from '../core/text.js';
import { amHost } from '../net/host.js';
import { friendsHere, tell } from '../net/room.js';
import { nextSettings } from '../state/roundInfo.js';
import { save, state } from '../state/store.js';

/** The team a player is in for the next round, or undefined. */
export const teamChoice = id => (state.teamChoices[id] < nextSettings().teams ? state.teamChoices[id] : undefined);

const everyoneHere = () => [
  [state.playerId, state.name],
  ...friendsHere().map(({ id, name }) => [id, cleanName(name)]),
];
/** [[player, name, team], …] for everyone who has a team. */
export const teamList = () =>
  everyoneHere()
    .map(([id, name]) => [id, name, teamChoice(id)])
    .filter(([, , team]) => team !== undefined);

/** Puts anyone without a team into one of the smallest teams, at random. */
export function dealTeams() {
  const { teams } = nextSettings();
  if (!teams || state.playingAlone || !amHost()) return;
  const everyone = everyoneHere();
  const sizes = Array(teams).fill(0);
  const waiting = [];
  for (const [id] of everyone) {
    const team = teamChoice(id);
    if (team === undefined) waiting.push(id);
    else sizes[team]++;
  }
  if (!waiting.length) return;
  forgetStrangers(everyone);
  while (waiting.length) {
    const [id] = waiting.splice(randomBelow(waiting.length), 1);
    const smallest = Math.min(...sizes);
    const choices = sizes.flatMap((size, team) => (size === smallest ? [team] : []));
    const team = choices[randomBelow(choices.length)];
    state.teamChoices[id] = team;
    sizes[team]++;
  }
  save();
  tell({});
}

// Keeps the teams of people who are here or have played in this game, so someone who drops out comes back to the same team.
function forgetStrangers(everyone) {
  const rounds = state.results[state.code];
  const hasPlayed = id => rounds && Object.values(rounds).some(results => results[id]);
  state.teamChoices = Object.fromEntries(
    Object.entries(state.teamChoices).filter(([id]) => everyone.some(([other]) => other === id) || hasPlayed(id)),
  );
}

export function moveToTeam(id, team) {
  if (!amHost()) return false;
  state.teamChoices = { ...state.teamChoices, [id]: team };
  save();
  tell({});
  return true;
}

export function shuffleTeams() {
  if (!amHost()) return false;
  state.teamChoices = {};
  dealTeams();
  return true;
}
