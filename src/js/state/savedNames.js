// Saved data uses short names, and phones already hold people's stats under them, so they can't change. The code uses the readable
// names on the left. Data is translated as it's loaded and saved, and nowhere else.

export const STATE_NAMES = {
  playerId: 'pid', // six letters or numbers, made once per phone
  name: 'name',
  saveVersion: 'v',
  dictionaryVersion: 'dict', // the word list the saved results were made with
  settings: 'set', // see SETTING_NAMES
  view: 'view', // the page that's open: home, lobby, play, reveal, results, stats, account or friends

  // The game being played
  code: 'code', // the game code, or '' when not in a game
  round: 'round', // the round on show
  activeRound: 'act', // the round being played right now, or null (see ACTIVE_ROUND_NAMES)
  playingAlone: 'solo', // true in Time challenge and Daily
  dailyDate: 'daily', // '2026-12-28' while playing or looking at that day's challenge
  lobbySettings: 'cf', // { v: version, i: packed settings, n: rounds in a game, c: counting speed }, set by the host
  hostId: 'cr',
  hostVersion: 'hv', // goes up each time the host changes; the highest one wins
  removedPlayers: 'kick', // [[player, their visit], …] removed by the host
  visitId: 'se', // new each time you join, so someone removed can come back
  teamChoices: 'ta', // { player: team number }
  awaySince: 'away', // when the page was last left, or 0
  watchedRound: 'wr', // the last round this phone only watched
  watchedUntil: 'wu', // when that round's time runs out
  sittingOut: 'so', // the first round of a knockout we're waiting out in the lobby, or ''

  // Taunts
  favouriteLines: 'tl', // bookmarked lines, the newest first
  myEmojis: 'te', // the five on the bar, or null for the usual ones

  // How you look to others
  avatar: 'pic', // see core/looks.js, or ''
  border: 'bdr', // the level that unlocks it, or 0 before the first one is given
  extraXp: 'xpx', // what keeps someone at the level they had before version 94, or null until it's been worked out
  lookChangedAt: 'lkt', // when any of these was last chosen, so the newest choice wins between phones
  tiles: 'skin', // the ones from the shop in use (see core/shopItems.js), or ''
  card: 'crd',
  winEffect: 'eff',
  line: 'lin',
  title: 'ttl',
  borderStill: 'bds', // 1 for the version that doesn't move
  lineStill: 'lis', // 1 for the version that doesn't move

  // Coins (see account/coins.js)
  coins: 'coin', // as last heard from Cloudflare
  ownedItems: 'own',
  seenItems: 'seen', // the ones they've looked at in Customise, or null until it's known what they already had
  waitingCoins: 'cw', // what's earned some, until Cloudflare has been told
  coinNotes: 'cn', // the last few of those, told or not

  // Achievements, by ID (see core/achievements.js)
  claimedRewards: 'rwd',
  toldAchievements: 'rwn', // the ones this person has been told they've completed
  paidAchievements: 'rwp', // the ones Cloudflare has given the coins for

  // By round. The key is 'CODE-round'
  roundSettings: 'rset', // packed settings
  roundGames: 'mt', // [first round of its game, rounds in the game]
  knockouts: 'ko', // { r: round, s: first round of the knockout, i: packed settings, p: [[player, name], …] }
  teamRounds: 'tm', // { r: round, p: [[player, name, team], …] }
  results: 'res', // results[code][round][player] = { n: name, m: packed words }

  // Stats
  history: 'hist', // one small record per round played (see game/stats.js)
  bestScores: 'best', // Time challenge high scores, by board, time and shortest word: { s: points, n: words }
  days: 'days', // daily challenges, by date: { s: points, n: how many words, w: words, done }
  knockoutsWon: 'kwon',
  lastAlone: 'last', // how the last round on your own went: { s, n, old, oldn, top }

  // Account
  accountId: 'uid',
  email: 'email', // the one they sign in with. Older accounts have one made from their username instead (see account/firebase.js)
  emailState: 'eml', // see EMAIL in account/email.js
  emailChange: 'emc', // a new one they've asked to swap to: { to, at: when, leavesGoogle }, until its link is tapped, or null
  emailPending: 'emp', // the one a link has been sent to, until it's tapped, or ''
  friendCode: 'fcode',
  friends: 'fr', // { account: name }
  friendLooks: 'fl', // { account: [avatar, border, level] }, as last heard
  friendRequests: 'req',
  sentRequests: 'sent',
  requestTimes: 'reqt', // { account: when they sent it }
  sentTimes: 'sentt', // { account: when you sent it }
  recentPlayers: 'recent', // [{ id, n: name }, …]
  postedDays: 'posted', // daily scores already on the leaderboard
  syncedAt: 'synced',
  wantsNotifications: 'ntf', // 1 once they've been turned on here
  phoneListed: 'ntl', // { text, at }: what the notification sender was last told
  statsResetFor: 'r0', // see account/testStatsReset.js
  publishedStats: 'pub', // the summary friends can see, as last sent
};

export const SETTING_NAMES = {
  mode: 'solo', // see MODE in config.js
  size: 'size',
  minutes: 'min',
  minLetters: 'ml',
  rounds: 'n',
  teamCount: 'tn',
  average: 'av',
  rotateButton: 'rot',
  sound: 'snd',
  music: 'mus',
  vibration: 'vl', // 0 (off) to 5
  taunts: 'tau',
  borders: 'bor', // whether to show anyone's
  doNotDisturb: 'dnd', // 1 stops invites
  notifyInvites: 'nin',
  notifyRequests: 'nrq',
  notifyReminder: 'nrm',
  notifyScores: 'nsc',
  countSpeed: 'cs', // 1 (slowest) to 5
  vibrationBefore: 'vp', // the strength to go back to when it's turned on again
};

export const ACTIVE_ROUND_NAMES = {
  round: 'r',
  startsAt: 't', // when the countdown ends
  found: 'f', // your words so far
  watching: 'w', // 1 if this phone isn't playing
  turns: 'q', // how many times the grid has been turned
};

const flip = names => Object.fromEntries(Object.entries(names).map(([readable, short]) => [short, readable]));
const rename = (object, names) =>
  Object.fromEntries(Object.entries(object).map(([key, value]) => [names[key] || key, value]));
const READABLE_STATE = flip(STATE_NAMES);
const READABLE_SETTINGS = flip(SETTING_NAMES);
const READABLE_ROUND = flip(ACTIVE_ROUND_NAMES);

export function toSaved(state) {
  const saved = rename(state, STATE_NAMES);
  saved.set = rename(state.settings, SETTING_NAMES);
  if (state.activeRound) saved.act = rename(state.activeRound, ACTIVE_ROUND_NAMES);
  return saved;
}

export function fromSaved(saved) {
  const state = rename(saved, READABLE_STATE);
  if (saved.set) state.settings = rename(saved.set, READABLE_SETTINGS);
  if (saved.act) state.activeRound = rename(saved.act, READABLE_ROUND);
  return state;
}

/** The readable name for a setting's short one, which the buttons on the page also use (data-k). */
export const settingName = short => READABLE_SETTINGS[short];
