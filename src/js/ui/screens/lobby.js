// The lobby: the game's settings and code, who's here, and the Start button.
import { changeLobbySetting, passHostTo, removePlayer } from '../../net/host.js';
import { MODE, MODE_NAMES, MOST_IN_LOBBY, TEAM_COLOURS, TEAM_NAMES, TEAM_SHORT_NAMES } from '../../config.js';
import { lettersLabel } from '../../core/settings.js';
import { cleanName, plural } from '../../core/text.js';
import { isSittingOut, knockoutLabel, stillIn } from '../../game/knockouts.js';
import { startRules } from '../../game/startRules.js';
import { moveToTeam, shuffleTeams, teamChoice } from '../../game/teams.js';
import { nextRound, onOldVersion } from '../../net/room.js';
import { lastRound, roundName } from '../../state/roundInfo.js';
import { settingName } from '../../state/savedNames.js';
import { redraw } from '../../state/redraw.js';
import { state } from '../../state/store.js';
import { showCountSpeed } from '../countSpeed.js';
import { $, labelled, make, makeButton } from '../dom.js';
import { isIPhoneBrowser } from '../install.js';
import { showVibration } from '../mySettings.js';
import { lookOf, markOut, nameAndLevel, playerBadge } from '../playerColours.js';
import { wearCard } from '../shopArt.js';
import { placeTaunts } from '../showTaunt.js';
import { rowsChanged, scrollWhen } from '../scrollBox.js';
import { showChoices } from '../segments.js';
import { copyCode } from '../share.js';

let openRow = ''; // whose options are showing on the host's phone
export const closeOptions = () => {
  openRow = '';
};
export const areOptionsOpen = () => !!openRow;
export const isEditingLobby = () => $('edit').open;
export const closeLobbySettings = () => {
  $('edit').open = false;
};

/** The words on a lobby's settings chips. Used on the TV too. */
export const settingChips = settings => [
  ...(settings.teams ? [`${settings.teams} teams`, ...(settings.average ? ['Best average'] : [])] : []),
  `${settings.size} × ${settings.size}`,
  `${settings.minutes} min`,
  ...lettersLabel(settings),
  ...(settings.knockout ? [] : [settings.rounds ? plural(settings.rounds, 'round') : 'No round limit']),
];
export const lobbyMode = settings => (settings.knockout ? MODE.KNOCKOUTS : settings.teams ? MODE.TEAMS : MODE.CLASSIC);
/** The icon on a mode's button on the home page. */
export const modeIcon = mode => document.querySelector(`.ms [data-v="${mode}"]`).innerHTML;

/** How many are here, out of the most there can be. 0 means it isn't connected yet. */
export function showHowMany(element, here) {
  const text = here ? `${here} / ${MOST_IN_LOBBY}` : 'Connecting…';
  if (element.textContent === text) return;
  element.replaceChildren(
    ...(here ? [labelled(make('span', '', text), `${here} of ${MOST_IN_LOBBY} players`)] : [text]),
  );
  if (here) element.firstChild.setAttribute('role', 'img'); // so the label is what's read aloud
}

export function drawLobby() {
  const rules = startRules();
  const { settings, isHost } = rules;
  drawSettingsCard(rules);
  drawSettingsPanel(settings, isHost);
  showHowMany($('net'), rules.isOnline ? Math.min(rules.friends.length + 1, MOST_IN_LOBBY) : 0);
  $('useapp').hidden = !isIPhoneBrowser || state.hostId === state.playerId;
  $('start').textContent = rules.label;
  $('start').disabled = rules.blocked;
  $('lhint').textContent = rules.hint;
  $('useav').hidden = !rules.suggestAverage;
  $('watch').hidden = !isSittingOut(rules.knockout) || !(rules.busy.length || rules.goesOn);
  $('lph').textContent = settings.teams ? 'Teams' : 'Players';
  drawPlayers(rules);
}

function drawSettingsCard({ settings, knockout, result, goesOn, game }) {
  const mode = lobbyMode(settings);
  $('lobby').dataset.mode = settings.knockout ? 'ko' : settings.teams ? 'tm' : '';
  $('lname').textContent = MODE_NAMES[mode];
  $('licon').innerHTML = modeIcon(mode);
  $('lset').replaceChildren(...settingChips(settings).map(text => make('span', '', text)));
  labelled($('lcode'), `Game code ${[...state.code].join(' ')}`).replaceChildren(
    ...[...state.code].map(letter => make('b', '', letter)),
  );
  $('lround').textContent = settings.knockout
    ? goesOn
      ? `Round ${lastRound() + 2 - knockout.s}, ${stillIn(result).length} left`
      : ''
    : lastRound()
      ? roundName(nextRound(), game)
      : '';
}

// The controls in the page use short names (data-l).
const CONTROLS = {
  mode: 'mode',
  size: 'size',
  min: 'minutes',
  ml: 'minLetters',
  tm: 'teams',
  av: 'average',
  n: 'rounds',
};
const CONTROL_MODES = { [MODE.CLASSIC]: 0, [MODE.KNOCKOUTS]: 1, [MODE.TEAMS]: 2 };

function drawSettingsPanel(settings, isHost) {
  $('edit').hidden = $('change').hidden = !isHost;
  $('change').textContent = $('edit').open ? 'Done' : 'Change';
  $('lobby').classList.toggle('editing', $('edit').open);
  showVibration();
  showCountSpeed();
  showChoices('#edit', ({ l }) => (l === 'mode' ? CONTROL_MODES[lobbyMode(settings)] : settings[CONTROLS[l]]));
  showChoices('#lobby .mine', ({ k }) => state.settings[settingName(k)]);
  $('lnbox').hidden = !!settings.knockout;
  $('ltbox').hidden = !settings.teams;
}

const MOST_FULL_ROWS = 6; // more than this go two in a row, in a box that scrolls
function drawPlayers(rules) {
  const box = $('peers');
  const {
    settings: { teams },
    friends,
    isHost,
  } = rules;
  const rows = [
    { id: state.playerId, name: state.name },
    ...friends.map(friend => ({ id: friend.id, name: cleanName(friend.name), friend })),
  ].map(player => ({ ...player, element: drawPlayer(player, rules) }));
  const outdated = onOldVersion().map(friend =>
    drawPlayer({ id: '', name: cleanName(friend.name), friend, isOutdated: true }, rules),
  );
  const isBig = rows.length + outdated.length > MOST_FULL_ROWS;
  box.classList.toggle('two', isBig);
  scrollWhen(box, isBig);
  setTimeout(rowsChanged, 0, box);
  setTimeout(placeTaunts);
  if (!teams) {
    box.replaceChildren(...rows.map(({ element }) => element), ...outdated);
    return;
  }

  const undealt = rows.filter(({ id }) => teamChoice(id) === undefined).map(({ element }) => element);
  const boxes = TEAM_NAMES.slice(0, teams).map((name, team) =>
    drawTeam(
      name,
      team,
      rows.filter(({ id }) => teamChoice(id) === team),
    ),
  );
  const shuffle =
    isHost && friends.length
      ? [
          makeButton('Shuffle teams', 'wide', () => {
            if (shuffleTeams()) {
              closeOptions();
              drawLobby();
            }
          }),
        ]
      : [];
  box.replaceChildren(...undealt, ...boxes, ...shuffle, ...outdated);
}

function drawTeam(name, team, members) {
  const heading = make('h3', '', name);
  const box = make('div', 'tmb', heading);
  for (const element of [heading, box]) element.style.setProperty('--c', TEAM_COLOURS[team]);
  for (const { element } of members) element.dataset.t = team;
  box.append(...(members.length ? members.map(({ element }) => element) : [make('p', '', 'Nobody yet')]));
  return box;
}

/** One player's row, with their labels. The host also gets a ••• button with options for them. */
function drawPlayer({ id, name, friend, isOutdated }, { settings, host, isHost, busy }) {
  const nameText = make('b', '', name);
  const look = lookOf(id);
  const row = wearCard(make('div', 'pr', playerBadge(id, name), nameAndLevel(nameText, look)), look?.card);
  const label = knockoutLabel(id);
  const add = (text, className) => row.append(make('i', className, text));
  if (isOutdated) add('Needs to update', 'x');
  else if (friend && !friend.online) add('Away');
  if (label === 'Out') markOut(nameText, name);
  else if (label) add(label, 'h');
  if (busy.some(player => player.id === id)) add('Playing');
  if (id === host) add('Host', 'h');

  const canMove = settings.teams && !isOutdated && teamChoice(id) !== undefined;
  if (!isHost || !(friend || canMove)) return row;
  const key = id || friend.id;
  const isOpen = openRow === key;
  const button = labelled(
    makeButton('•••', 'dots', () => {
      openRow = isOpen ? '' : key;
      drawLobby();
    }),
    `Options for ${name}`,
  );
  button.setAttribute('aria-expanded', isOpen);
  row.append(button);
  if (isOpen) row.append(drawOptions({ id, friend, isOutdated, canMove }, settings.teams));
  return row;
}

function drawOptions({ id, friend, isOutdated, canMove }, teams) {
  const options = make('div', 'acts');
  const then = (change, show) => () => {
    if (change()) {
      closeOptions();
      show();
    }
  };
  if (canMove) {
    for (let team = 0; team < teams; team++) {
      if (team === teamChoice(id)) continue;
      const button = makeButton(
        `Move to ${TEAM_SHORT_NAMES[team]}`,
        'mv',
        then(() => moveToTeam(id, team), drawLobby),
      );
      button.style.setProperty('--c', TEAM_COLOURS[team]);
      options.append(button);
    }
  }
  if (friend && !isOutdated) {
    options.append(
      makeButton('Make host', '', () => {
        giveHostTo(friend.id);
        redraw();
      }),
    );
  }
  if (friend) {
    options.append(
      makeButton(
        'Remove',
        'x',
        then(() => removePlayer(friend), drawLobby),
      ),
    );
  }
  return options;
}

/** Makes someone else the host and tidies away the host's controls. */
export function giveHostTo(id) {
  if (!passHostTo(id)) return false;
  closeOptions();
  closeLobbySettings();
  return true;
}

export function setUpLobby({ start, leave, watch }) {
  for (const row of document.querySelectorAll('.seg[data-l]')) {
    row.onclick = ({ target }) => {
      if (target.dataset?.v) changeLobbySetting(CONTROLS[row.dataset.l], +target.dataset.v);
    };
  }
  $('useav').onclick = () => changeLobbySetting('average', 1);
  $('lcode').onclick = () => copyCode(state.code);
  $('start').onclick = start;
  $('watch').onclick = watch;
  $('change').onclick = () => {
    $('edit').open = !$('edit').open;
    drawLobby();
  };
  $('leave').onclick = leave;
}
