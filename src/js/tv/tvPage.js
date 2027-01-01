// The big screen. `?tv` or `?cast` turns this page into one. It follows a game like a phone that's watching, so the letters, scores
// and winners always match, but it never counts as a player: its messages carry no player ID and it saves nothing.
import { updateMusic } from '../audio/music.js';
import { isAudioRunning } from '../audio/player.js';
import { FOLDER_URL, VERSION } from '../config.js';
import { readGameCode } from '../core/settings.js';
import { IS_CAST } from '../device.js';
import { clearCount, stopCountTimer } from '../game/count.js';
import { closeRoom, connect, everyoneElse, friendsOnline, listening } from '../net/room.js';
import { state } from '../state/store.js';
import { stopClock } from '../app/round.js';
import { checkVersion } from '../app/version.js';
import { stopConfetti } from '../ui/confetti.js';
import { $, make } from '../ui/dom.js';
import { closeCastPage, startCastReceiver } from './castReceiver.js';
import { stayAwake } from './stayAwake.js';
import { drawTvCount } from './tvCount.js';
import { drawTvLobby, setQrMaker } from './tvLobby.js';
import { drawTvPlay } from './tvPlay.js';
import { startPairing, stopPairing, tvCode } from './tvPairing.js';
import { forgetPicture, isNewPicture, letterTiles, showOnTvPage } from './tvParts.js';
import { addNote, reportToPhones, setStopReason } from './tvReport.js';

export { TV_ID } from './tvReport.js';

const WIDTH = 1280; const HEIGHT = 720; const GAME_KEY = 'ow-tv';
const CHECK_EVERY = 1000;
const CAST_WAITS_FOR_CODE = 120000; const LEAVES_AFTER = IS_CAST ? 600000 : 120000;            // with nobody there
const JOIN_GRACE = 15000; const QUIET = 8000; const TRY_AGAIN_EVERY = 12000;
const openedAt = Date.now();
let someoneAt = 0; let triedAgainAt = 0;                                     // when a player was last here, and when we last reconnected

export function startTv() {
  document.body.classList.add('tv');
  $('tv').hidden = false;
  $('tvs').append($('tstack')); // so they're scaled with everything else
  Object.assign(state, { playerId: 'zzzzzz', name: 'TV', view: 'lobby' });
  state.settings.sound = state.settings.music = 1;
  fitScreen();
  addEventListener('resize', fitScreen);
  addEventListener('pagehide', disconnectTv);
  addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
  addEventListener('click', okPressed);
  addEventListener('keydown', event => { if (event.key === 'Enter') okPressed(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) stayAwake(); });
  import(`${FOLDER_URL}qr.js?v=${VERSION}`).then(({ qr }) => { setQrMaker(qr); drawAfresh(); }).catch(() => {});

  let lastGame = null;
  try { lastGame = readGameCode(sessionStorage.getItem(GAME_KEY)); } catch {}
  if (IS_CAST) {
    startCastReceiver(code => { if (code !== state.code) joinGame(code); });
    if (!/[?&]v=/.test(location.search)) lastGame = null;                // only carry on with a game after updating itself
  }
  setInterval(checkTv, CHECK_EVERY);
  if (lastGame) joinGame(lastGame); else resetTv();
  stayAwake();
  checkVersion();
}

const fitScreen = () => { $('tvs').style.transform = `translate(-50%,-50%) scale(${Math.min(innerWidth / WIDTH, innerHeight / HEIGHT)})`; };
export const disconnectTv = () => closeRoom();

/** The remote's OK button is the only thing a TV can press. It allows sound and fills the screen. */
function okPressed() {
  if (!IS_CAST && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  stayAwake(true);
  setTimeout(() => { drawSoundNote(); reportToPhones(); }, 400);
}
function drawSoundNote() {
  $('tvok').hidden = IS_CAST || state.view === 'play' || state.view === 'reveal' || isAudioRunning();
}

/** Stops following the game and goes back to showing a TV code. A Chromecast closes instead. */
export function resetTv(reason = '') {
  if (IS_CAST && state.code) {
    setStopReason(reason);
    reportToPhones();
    closeRoom();
    state.code = '';
    closeCastPage();
    return;
  }
  stopRound();
  closeRoom();
  Object.assign(state, { code: '', activeRound: null, view: 'lobby' });
  try { sessionStorage.removeItem(GAME_KEY); } catch {}
  if (IS_CAST) drawAfresh(); else startPairing(joinGame, drawAfresh);
}
const drawAfresh = () => { forgetPicture(); drawTv(); };
function stopRound() { stopClock(); stopCountTimer(); clearCount(); }

function joinGame(code) {
  stopPairing();
  stopRound();
  Object.assign(state, {
    code, knockouts: {}, teamRounds: {}, roundSettings: {}, roundGames: {}, results: {}, lobbySettings: null, hostId: '', hostVersion: 0,
    removedPlayers: [], teamChoices: {}, watchedRound: '', round: 1, view: 'lobby', activeRound: null,
  });
  listening.since = listening.hostAt = Date.now();
  someoneAt = Date.now() + JOIN_GRACE;
  try { sessionStorage.setItem(GAME_KEY, code); } catch {}
  forgetPicture();                                                       // connecting can draw the page too
  connect();
  drawTv();
}

/** Every second: leaves if everyone has gone, reconnects if it's gone quiet, and keeps the lobby up to date. */
function checkTv() {
  const now = Date.now();
  if (!state.code) {
    if (IS_CAST && now - openedAt > CAST_WAITS_FOR_CODE) closeCastPage();
    drawSoundNote();
    return;
  }
  const quietFor = now - someoneAt;
  if (friendsOnline().length) someoneAt = Math.max(someoneAt, now);
  else if (quietFor > LEAVES_AFTER && !state.activeRound) { resetTv('empty'); return; }
  else if (quietFor > QUIET && now - triedAgainAt > TRY_AGAIN_EVERY) {
    triedAgainAt = now;
    addNote(`re${Math.round(performance.now() / 1000)}`);
    connect();
  }
  if (everyoneElse().some(({ version }) => version > VERSION)) checkVersion();
  if (state.view === 'lobby') drawTv(); else if (now % 4000 < 1000) reportToPhones();
  drawSoundNote();
}

/** Draws whatever should be on the TV now. */
export function drawTv() {
  updateMusic();
  if (state.view !== 'reveal') stopConfetti();
  drawSoundNote();
  if (state.code) reportToPhones();
  if (!state.code) drawCodePage();
  else if (state.view === 'play') drawTvPlay();
  else if (state.view === 'reveal') drawTvCount();
  else drawTvLobby();
}

function drawCodePage() {
  if (!isNewPicture(`code${tvCode}`)) return;
  const logo = document.importNode($('logo'), true);
  logo.removeAttribute('id');
  if (IS_CAST) { showOnTvPage(make('div', 'start one', logo, make('p', '', 'Connecting…'))); return; }
  showOnTvPage(make('div', 'start', logo,
    make('div', 'card', make('h2', '', 'TV code'), letterTiles(tvCode, 104), make('p', '', 'Type this into “Show on TV” in your lobby'))));
}
