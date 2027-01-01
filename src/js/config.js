// Fixed values used across the app. Nothing here changes while it runs.

// Raise this with every update. The build writes it into version.txt too, and phones only play together on the same version.
export const VERSION = 131;

export const HOME_URL = location.origin + location.pathname;
export const INVITE_URL = `${HOME_URL}?v=${VERSION}`;
export const FOLDER_URL = HOME_URL.replace(/[^/]*$/, '');

// Where phones and TVs pass messages to each other: free public relays, all used at once, so one being down is fine.
// Tests set window.RELAYS and window.AWAY before the page loads.
export const RELAYS = window.RELAYS || [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://mqtt.eclipseprojects.io:443/mqtt',
];
export const RELAY_OPTIONS = { reconnectPeriod: 2500, connectTimeout: 8000, keepalive: 20, clean: true };
export const GAME_TOPIC = 'letter-rattle-7qx2/v1/';
export const TV_TOPIC = GAME_TOPIC + 'tv/';
export const INVITE_TOPIC = GAME_TOPIC + 'invite/';

// The program on Cloudflare that sends notifications and looks after coins (cloudflare/). If this is empty, there are none. Tests set
// window.PUSH_URL before the page loads.
export const PUSH_URL = window.PUSH_URL ?? 'https://outworded.ibrahim-haroon03.workers.dev/';

// The script that sends the "password changed" and "account deleted" emails (google/emails.gs). If this is empty, none are sent. Tests
// set window.EMAILS_URL before the page loads.
export const EMAILS_URL =
  window.EMAILS_URL ??
  'https://script.google.com/macros/s/AKfycbyc8u6xGDlfwZuggXZnhcyY2f6b04Y4aZRIQVdXegyZYQJeSe4HHtvkGUxLJHyJNmDg/exec';

// The most players in a lobby. All of them fit on the TV, and the phones can keep up with that many.
export const MOST_IN_LOBBY = 20;

// How long someone can be off the page before they leave the lobby.
export const AWAY_LIMIT = window.AWAY || 122000;
// From Start being tapped to the letters showing.
export const COUNTDOWN = 3500;

// Where the phone keeps its saved data. The test page uses its own, so trying it out never touches the real app's stats.
export const SAVE_KEY = 'rattle';

// Casting. The ID belongs to the "Outworded" app in the Google Cast console, which opens HOME_URL + '?cast' on the TV.
export const CAST_APP_ID = 'E4BC3A98';
export const CAST_CHANNEL = 'urn:x-cast:outworded';

// Firebase. These settings are meant to be public: what people can read or change is decided by firestore.rules.
// The name keeps the test page's sign-in apart from the real app's.
export const FIREBASE_APP = '[DEFAULT]';
export const FIREBASE = {
  apiKey: 'AIzaSyBrk96RxR-BY09ulTMeyypTJka4MGYq7q0',
  authDomain: 'outworded-3f5c5.firebaseapp.com',
  projectId: 'outworded-3f5c5',
  storageBucket: 'outworded-3f5c5.firebasestorage.app',
  messagingSenderId: '1064815515',
  appId: '1:1064815515:web:1030825ba41cf858cbef3e',
};

// Game modes, as they're saved in `state.settings.mode` and used by the buttons on the home page.
export const MODE = { CLASSIC: 0, TIME: 1, KNOCKOUTS: 2, TEAMS: 3, DAILY: 4 };
export const MODE_NAMES = { 0: 'Classic', 1: 'Time challenge', 2: 'Knockouts', 3: 'Teams', 4: 'Daily challenge' };

export const TEAM_SHORT_NAMES = ['Blue', 'Orange', 'Green', 'Pink', 'Yellow'];
export const TEAM_NAMES = TEAM_SHORT_NAMES.map(name => `${name} team`);
export const TEAM_COLOURS = ['#5cc8ff', '#ff9d42', '#4be3a4', '#f58cf0', '#ffd84a'];
