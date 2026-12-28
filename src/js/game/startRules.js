// Can the next round start, and what should the Start button and the line above it say?
import { cleanName, joinNames } from '../core/text.js';
import { unpackSettings } from '../core/settings.js';
import { hostId } from '../net/host.js';
import { friendsHere, nextRound, onOldVersion, room } from '../net/room.js';
import { lastRound, nextSettings, roundKey } from '../state/roundInfo.js';
import { state } from '../state/store.js';
import { knockoutHeadline, knockoutInProgress, knockoutResult, stillIn } from './knockouts.js';
import { dealTeams, teamList } from './teams.js';

/** The game the next round belongs to, as [its first round, how many rounds]. Carries on with the last one unless it's finished,
 * or the host has changed the number of teams or how they're scored. */
export function nextGame() {
  const last = nextRound() - 1;
  const key = roundKey(last);
  const next = nextSettings();
  const [first, rounds] = state.roundGames[key] || [];
  const before = unpackSettings(state.roundSettings[key] ?? 0);
  const played = last - first + 1;
  const sameTeams = before.teams === next.teams && before.average === next.average;
  const finished = rounds && played >= rounds;
  const canCarryOn =
    first && !state.knockouts[key] && sameTeams && !finished && (next.rounds === 0 || played < next.rounds);
  return canCarryOn ? [first, next.rounds] : [last + 1, next.rounds];
}

/** Is this friend in the middle of a round? */
const isBusy = ({ online, round, results }) =>
  online &&
  round &&
  !round.watching &&
  !results?.[round.round] &&
  round.startsAt + unpackSettings(round.settings).minutes * 60000 > Date.now();

/** Everything the lobby and the buttons after a round need to know. */
export function startRules() {
  dealTeams();
  const settings = nextSettings();
  const friends = friendsHere();
  const isOnline = room?.isOn();
  const host = hostId();
  const isHost = host === state.playerId;
  const busy = friends.filter(isBusy);
  const outdated = onOldVersion().map(({ name }) => cleanName(name));
  const game = nextGame();
  const knockout = settings.knockout ? knockoutInProgress() : null;
  const result = knockout && knockoutResult(knockout.r);
  const goesOn = result && !result.winner && stillIn(result).length > 1; // this knockout has more rounds to come

  const facts = { settings, friends, isOnline, host, isHost, busy, outdated, game, knockout, result, goesOn };
  const rule = roundRule(facts);
  if (settings.teams && !rule.blocked) Object.assign(rule, teamRule(facts));
  if (goesOn && !friends.length) rule.blocked = true;
  if (!isHost) Object.assign(rule, waitingForHost(facts, rule));
  return { ...facts, ...rule, suggestAverage: !!rule.uneven && isHost };
}

// `label` goes on the Start button, `hint` is the line of text, and `blocked` turns the button off.
function roundRule({ settings, friends, isOnline, busy, outdated, game, knockout, result, goesOn }) {
  const blocked = true;
  if (outdated.length) {
    return {
      blocked,
      label: 'Someone needs to update',
      hint: `${joinNames(outdated)} ${outdated.length > 1 ? 'are' : 'is'} on an old version of the game. Ask them to close the page and open your invite link again.`,
    };
  }
  if (busy.length) {
    return {
      blocked,
      label: 'Round in progress',
      hint: `Waiting for ${joinNames(busy.map(({ name }) => cleanName(name)))} to finish.`,
    };
  }
  if (knockout && !result) {
    return { blocked, label: 'Waiting for results', hint: 'The last round is still being counted.' };
  }

  const label = startLabel(settings, game, knockout, goesOn);
  if (settings.knockout) {
    const lastWinner = result?.winner ? `${knockoutHeadline(knockout.r, result)} ` : '';
    const missing = goesOn ? 0 : 2 - friends.length;
    if (missing > 0) {
      return { blocked, label, hint: `${lastWinner}Knockouts needs at least 3 players. ${missing} more to go.` };
    }
    if (goesOn) {
      return {
        label,
        hint: `Still in: ${joinNames(stillIn(result).map(([id, name]) => (id === state.playerId ? 'you' : name)))}. Everyone else watches.`,
      };
    }
    return {
      label,
      hint: `${lastWinner}The lowest score goes out each round. If there’s a tie for last, nobody goes out.`,
    };
  }
  if (!friends.length && !settings.teams) {
    return {
      blocked,
      label,
      hint: isOnline
        ? 'You need at least 2 players. Send the invite to get someone in.'
        : 'If this takes long, check your internet connection.',
    };
  }
  return { label, hint: 'Everyone gets the same letters and the same timer.' };
}

function startLabel(settings, game, knockout, goesOn) {
  if (settings.knockout) return goesOn ? 'Start next round' : knockout ? 'Start a new knockout' : 'Start knockouts';
  if (!lastRound()) return 'Start round 1';
  return game[0] === nextRound() ? 'Start a new game' : 'Start next round';
}

function teamRule({ settings: { teams, average }, friends, isHost }) {
  const list = teamList();
  const missing = teams - 1 - friends.length;
  if (missing > 0) {
    return { blocked: true, hint: `${teams} teams need at least ${teams} players. ${missing} more to go.` };
  }
  if (new Set(list.map(([, , team]) => team)).size < teams) {
    return { blocked: true, hint: `Every team needs at least one player.${isHost ? ' Tap ••• to move someone.' : ''}` };
  }
  const sizes = Array(teams).fill(0);
  for (const [, , team] of list) sizes[team]++;
  if (!average && new Set(sizes).size > 1) {
    return { uneven: true, hint: 'Teams are uneven. Best average would be fairer.' };
  }
  return { hint: average ? 'The team with the best average wins.' : 'The team with the most points wins.' };
}

function waitingForHost({ friends, host, busy, outdated }, { label, hint }) {
  const hostFriend = friends.find(({ id }) => id === host);
  const hostName = hostFriend ? cleanName(hostFriend.name) : 'the host';
  return {
    blocked: true,
    label: busy.length || outdated.length ? label : host ? `Waiting for ${hostName} to start` : 'Joining…',
    hint: host && !outdated.length ? `Only the host can start. ${hint}` : hint,
  };
}
