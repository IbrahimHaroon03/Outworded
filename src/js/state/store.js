// Everything this phone remembers, in one object. Change `state`, then call save(). What each part means is in savedNames.js.
import { SAVE_KEY } from '../config.js';
import { IS_TV } from '../device.js';
import { fromSaved, toSaved } from './savedNames.js';

export const state = {
  playerId: '',
  name: '',
  saveVersion: 2,
  playingAlone: false,
  knockouts: {},
  roundSettings: {},
  roundGames: {},
  lobbySettings: null,
  hostId: '',
  knockoutsWon: {},
  removedPlayers: [],
  visitId: '',
  awaySince: 0,
  watchedRound: '',
  watchedUntil: 0,
  sittingOut: '',
  bestScores: {},
  favouriteLines: [],
  myEmojis: null,
  avatar: '',
  border: 0,
  lookChangedAt: 0,
  extraXp: null,
  tiles: '',
  card: '',
  winEffect: '',
  line: '',
  lineStill: 0,
  title: '',
  borderStill: 1,
  coins: 0,
  ownedItems: [],
  seenItems: null,
  waitingCoins: [],
  coinNotes: [],
  claimedRewards: [],
  toldAchievements: [],
  paidAchievements: [],
  teamRounds: {},
  teamChoices: {},
  accountId: '',
  email: '',
  emailState: 0,
  emailPending: '',
  emailChange: null,
  friendCode: '',
  friends: {},
  friendLooks: {},
  friendRequests: {},
  sentRequests: {},
  requestTimes: {},
  sentTimes: {},
  recentPlayers: [],
  postedDays: {},
  syncedAt: 0,
  publishedStats: '',
  wantsNotifications: 0,
  phoneListed: null,
  statsResetFor: '',
  hostVersion: 0,
  dailyDate: '',
  days: {},
  settings: {
    size: 4,
    minutes: 3,
    minLetters: 3,
    mode: 0,
    rounds: 3,
    teamCount: 2,
    average: 0,
    rotateButton: 1,
    sound: 1,
    music: 1,
    vibration: 3,
    taunts: 1,
    borders: 1,
    doNotDisturb: 0,
    notifyInvites: 1,
    notifyRequests: 1,
    notifyReminder: 1,
    notifyScores: 0,
    countSpeed: 3,
  },
  code: '',
  round: 1,
  view: 'home',
  activeRound: null,
  results: {},
  history: {},
};

/** Writes everything to the phone. A TV follows other people's games, so it keeps nothing. */
export function save() {
  if (IS_TV) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(toSaved(state)));
  } catch {}
}

/** Reads back what was saved, filling in anything newer versions have added. */
export function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!saved) return;
    if (!saved.v) {
      saved.v = 2;
      saved.hist = {};
    } // from before stats were kept properly
    const old = fromSaved(saved);
    Object.assign(state, old, { settings: { ...state.settings, ...old.settings } });
    fixVibration(old.settings);
  } catch {}
}

const STRONGEST_VIBRATION = 5;
// Vibration used to be a plain on or off, saved as `vib`.
function fixVibration(saved) {
  const { settings } = state;
  if (!(saved?.vibration >= 0)) settings.vibration = saved?.vib === 0 ? 0 : 3;
  const known =
    Number.isInteger(settings.vibration) && settings.vibration >= 0 && settings.vibration <= STRONGEST_VIBRATION;
  if (!known) settings.vibration = 3;
  delete settings.vib;
}

const DICTIONARY_VERSION = 8;
/** Results are stored as places in the word list, so when the list changes the saved rounds can't be read any more. Stats stay. */
export function dropOldResults() {
  if (state.dictionaryVersion === DICTIONARY_VERSION) return;
  if (state.dictionaryVersion !== undefined || state.playerId) {
    state.history = Object.fromEntries(Object.entries(state.history).map(([key, record]) => [`${key}-old`, record]));
    Object.assign(state, {
      results: {},
      activeRound: null,
      knockouts: {},
      teamRounds: {},
      roundSettings: {},
      roundGames: {},
      watchedRound: '',
      round: 1,
    });
    if (state.playingAlone) {
      state.playingAlone = false;
      state.code = '';
    }
    state.view = state.code ? 'lobby' : 'home';
  }
  state.dictionaryVersion = DICTIONARY_VERSION;
}
