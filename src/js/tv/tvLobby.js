// The lobby on a TV: the settings, a QR code and game code for joining, and everyone who's here.
import { HOME_URL, MODE_NAMES, MOST_IN_LOBBY, TEAM_COLOURS, TEAM_NAMES } from '../config.js';
import { cleanName } from '../core/text.js';
import { knockoutInProgress, knockoutLabel, knockoutResult, stillIn } from '../game/knockouts.js';
import { hostId } from '../net/host.js';
import { friendsHere, isPlaying, nextRound } from '../net/room.js';
import { nextSettings } from '../state/roundInfo.js';
import { unpackSettings } from '../core/settings.js';
import { state } from '../state/store.js';
import { $, make } from '../ui/dom.js';
import { lookOf, markOut, nameAndLevel } from '../ui/playerColours.js';
import { wearCard } from '../ui/shopArt.js';
import { lobbyMode, modeIcon, settingChips } from '../ui/screens/lobby.js';
import { isNewPicture, showOnTvPage, tvBadge, whoStarts } from './tvParts.js';
import { currentStep, markStep } from './tvReport.js';

/** The mode card's colours: main, background, text, and the QR code's light and dark. */
const COLOURS = {
  Classic: ['#c08cff', '#3a2570', '#e6d1ff', '#d9b8ff', '#1c0d3f'],
  Knockouts: ['#ffd84a', '#4a3d14', '#ffefb6', '#ffe38a', '#2b2205'],
  Teams: ['#4be3a4', '#0f4a40', '#c5f7e2', '#b4f3d6', '#04261d'],
};
const MOST_ROWS = 21;
const LIST_ENDS = 604; // how far down the 720-high page the teams can go

let makeQr = null;
/** The QR code maker is a separate file (qr.js) that arrives a moment after the page. */
export const setQrMaker = maker => { makeQr = maker; };

export function drawTvLobby() {
  if (currentStep() !== 'lobby') markStep('lobby');
  const settings = nextSettings(); const players = listPlayers(settings);
  const knockout = settings.knockout ? knockoutInProgress() : null; const result = knockout && knockoutResult(knockout.r);
  const goesOn = result && !result.winner && stillIn(result).length > 1;
  const footer = footerText(settings, players, goesOn);
  if (!isNewPicture(JSON.stringify(['lobby', state.code, settings, players, footer, !!makeQr, goesOn && knockout.s]))) return;
  const heading = make('div', 'top', make('h2', '', settings.teams ? 'Teams' : 'Players'), make('span', '', players.length ? `${Math.min(players.length, MOST_IN_LOBBY)} / ${MOST_IN_LOBBY}` : 'Connecting…'));
  const list = settings.teams ? drawTeams(players, settings.teams) : drawList(players);
  showOnTvPage(make('div', 'lob', drawModeCard(settings), make('div', 'who', heading, list, make('p', 'foot', footer))));
  if (settings.teams) fitTeams(list);
}

/** Lots of people in lots of teams: makes the boxes smaller until there's room for the line underneath. */
function fitTeams(list) {
  const page = $('tvs').getBoundingClientRect(); const perPixel = page.height / $('tvs').offsetHeight;
  const isTooTall = () => (list.getBoundingClientRect().bottom - page.top) / perPixel > LIST_ENDS;
  for (let size = 0.95; isTooTall() && size > 0.5; size -= 0.05) {
    Object.assign(list.style, { width: `${100 / size}%`, transform: `scale(${size})`, transformOrigin: '0 0' });
    list.style.marginBottom = `${list.offsetHeight * (size - 1)}px`; // a scaled box still takes up its full height
  }
}

/** Everyone here, the host first. */
function listPlayers({ teams }) {
  const host = hostId(); const now = Date.now();
  const isInRound = friend => friend.online && friend.round && isPlaying(friend, friend.round.round) && !friend.results?.[friend.round.round]
    && friend.round.startsAt + unpackSettings(friend.round.settings).minutes * 60000 > now;
  return friendsHere().map(friend => ({
    id: friend.id, name: cleanName(friend.name), online: friend.online, isHost: friend.id === host, label: knockoutLabel(friend.id),
    team: teams ? state.teamChoices[friend.id] : undefined, isInRound: isInRound(friend), look: lookOf(friend.id),
  })).sort((a, b) => b.isHost - a.isHost || (a.id < b.id ? -1 : 1));
}

function footerText({ knockout, teams }, players, goesOn) {
  if (!players.length) return '';
  if (players.some(({ isInRound }) => isInRound)) return 'The round has already started';
  const needed = knockout ? (goesOn ? 0 : 3) : teams || 2; const missing = needed - players.length;
  if (needed && missing > 0) return `${knockout ? 'Knockouts needs 3 players' : teams ? `${teams} teams need ${teams} players` : 'You need 2 players'}. ${missing} more to go`;
  return whoStarts(nextRound() > 1 ? 'next round' : 'round');
}

function drawModeCard(settings) {
  const mode = lobbyMode(settings); const name = MODE_NAMES[mode]; const [main, background, text, light, dark] = COLOURS[name];
  const heading = make('div', 'hd'); const qr = make('div', 'q');
  heading.innerHTML = modeIcon(mode);
  heading.replaceChildren(...heading.querySelectorAll('svg'), make('h1', '', name));
  qr.innerHTML = qrPicture(`${HOME_URL}#${state.code}`, light, dark);
  const card = make('div', 'mode',
    heading,
    make('div', 'ch', ...settingChips(settings).map(chip => make('span', '', chip))),
    make('hr'),
    make('div', 'join', qr, make('div', 'gc', make('span', '', 'Game code'), make('b', '', state.code))),
    make('p', '', 'Scan with your phone camera to join'));
  for (const [property, colour] of [['--c', main], ['--d', background], ['--t', text]]) card.style.setProperty(property, colour);
  return card;
}

/** Draws a QR code as one shape, joining up squares that are side by side. */
function qrPicture(address, light, dark) {
  if (!makeQr) return '';
  const code = makeQr(address); const size = code.n; const margin = 2; const full = size + 2 * margin;
  let shape = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!code.on(x, y)) continue;
      let width = 1;
      while (x + width < size && code.on(x + width, y)) width++;
      shape += `M${x + margin} ${y + margin}h${width}v1h-${width}z`;
      x += width - 1;
    }
  }
  return `<svg viewBox="0 0 ${full} ${full}" shape-rendering="crispEdges" role="img" aria-label="Scan to join"><path fill="${light}" d="M0 0h${full}v${full}H0z"/><path fill="${dark}" d="${shape}"/></svg>`;
}

function drawRow({ id, name, label, isHost, online, isInRound, look }) {
  const nameText = make('b', '', name); const row = wearCard(make('div', 'r', tvBadge(id, name), nameAndLevel(nameText, look)), look?.card); const add = (text, className) => row.append(make('em', className, text));
  if (label === 'Out') markOut(nameText, name);
  if (label === 'Winner') add('Winner');
  if (!online) add('Away', 'aw'); else if (isInRound) add('Playing', 'aw');
  if (isHost) add('Host');
  return row;
}

function drawTeams(players, teams) {
  const boxes = TEAM_NAMES.slice(0, teams).map((name, team) => {
    const members = players.filter(player => player.team === team);
    const box = make('div', 'tm', make('h3', '', name), make('div', 'mem', ...(members.length ? members.map(drawRow) : [make('p', '', 'Nobody yet')])));
    box.style.setProperty('--c', TEAM_COLOURS[team]);
    return box;
  });
  return make('div', `teams n${teams}`, ...boxes);
}

/** Rows get smaller as more people join, then go into two columns, and then three. */
function drawList(players) {
  const shown = players.slice(0, players.length > MOST_ROWS ? MOST_ROWS - 1 : MOST_ROWS); const extra = players.length - shown.length;
  const size = players.length > 16 ? ' three' : players.length > 8 ? ' two sm' : players.length > 6 ? ' sm' : '';
  return make('div', `list${size}`, ...shown.map(drawRow), ...(extra ? [make('div', 'r', make('b', '', `and ${extra} more`))] : []));
}
