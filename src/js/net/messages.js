// The messages phones send each other. They use short names to stay small. This is the only file that knows those names.
import { VERSION } from '../config.js';
import { areSettings, packSettings } from '../core/settings.js';
import { totalPoints } from '../core/words.js';
import { lastKnockout, lastRound, lastTeamRound, myResult, roundKey, settingsOfRound } from '../state/roundInfo.js';
import { myLook } from '../state/levels.js';
import { state } from '../state/store.js';
import { packLook, readLook } from '../core/looks.js';
import { readTaunt } from '../core/taunts.js';
import { isGame, isTaunt } from './checks.js';

const RESULTS_SENT = 10; // a phone that missed some can catch up this far

/**
 * What this phone tells everyone. `extra` holds the parts that aren't in `state`:
 *   round        the round it's in: { round, startsAt, watching, settings, game, ended }
 *   backToLobby  the round the host has just gone back to the lobby from
 *   skipCount    the round whose count the host wants to skip on the TV
 *   taunt        the last one sent: [ID, when, their own words]
 */
export function writePhoneState(extra) {
  const results = {};
  const resultSettings = {};
  for (const round of Object.keys(state.results[state.code] || {})
    .filter(myResult)
    .slice(-RESULTS_SENT)) {
    results[round] = myResult(round).m;
    resultSettings[round] = [packSettings(settingsOfRound(round)), state.roundGames[roundKey(round)] || null];
  }
  const found = state.activeRound?.found || [];
  const { round } = extra;
  return {
    pid: state.playerId,
    name: state.name,
    se: state.visitId,
    u: state.accountId,
    v: VERSION,
    cr: state.hostId,
    hv: state.hostVersion,
    cf: state.lobbySettings,
    k: state.removedPlayers,
    ta: state.teamChoices,
    ko: lastKnockout(),
    tm: lastTeamRound(),
    rs: results,
    rc: resultSettings,
    lr: lastRound(),
    n: found.length,
    s: totalPoints(found),
    g: round && {
      r: round.round,
      t: round.startsAt,
      w: round.watching,
      i: round.settings,
      m: round.game,
      e: round.ended,
    },
    lb: extra.backToLobby,
    sk: extra.skipCount,
    tt: extra.taunt,
    lk: packLook(myLook()),
  };
}

/** A message from another phone, under readable names. `clockGap` is how far its clock is behind ours. */
export function readPhoneState(m, clockGap) {
  const round =
    m.g && Number.isFinite(m.g.t)
      ? {
          round: m.g.r,
          startsAt: m.g.t + clockGap,
          watching: m.g.w ? 1 : 0,
          settings: areSettings(m.g.i) ? m.g.i : 0,
          ended: m.g.e ? 1 : 0,
          game: isGame(m.g.m) ? m.g.m : null,
        }
      : null;
  return {
    id: m.pid,
    name: m.name,
    visitId: m.se,
    accountId: m.u,
    version: m.v,
    hostId: m.cr,
    hostVersion: m.hv,
    lobbySettings: m.cf,
    removedPlayers: m.k,
    teamChoices: m.ta,
    knockout: m.ko,
    teamRound: m.tm,
    results: m.rs,
    resultSettings: m.rc,
    lastRound: m.lr,
    wordCount: m.n,
    points: m.s,
    round,
    backToLobby: m.lb,
    skipCount: m.sk,
    look: readLook(m.lk),
    taunt: isTaunt(m.tt) ? { ...readTaunt(m.tt[0], m.tt[2]), sentAt: m.tt[1], at: m.tt[1] + clockGap } : null,
  };
}
