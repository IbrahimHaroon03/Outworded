// The settings that only change your own phone. The same panel is in the lobby and on the Profile page.
import { buzz, STRENGTH_NAMES } from '../audio/vibration.js';
import { canVibrate } from '../device.js';
import { redraw } from '../state/redraw.js';
import { settingName } from '../state/savedNames.js';
import { save, state } from '../state/store.js';
import { NOTIFICATION_SWITCHES, notificationPanel, setUpNotificationSettings } from './notificationSettings.js';
import { watchHighlight } from './segments.js';

const SWITCHES = [
  ['rot', 'Rotate button', 'Turns the grid during a round'],
  ['snd', 'Sound effects', ''],
  ['mus', 'Music', ''],
  ['tau', 'Taunts', ''],
  ['bor', 'Borders', ''],
  ['dnd', 'Do not disturb', 'Stops invites'], // only shown with an account
];
const ICON =
  '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 8h12M22 8h4M4 22h4M14 22h12"/><circle cx="19" cy="8" r="3"/><circle cx="11" cy="22" r="3"/></svg>';

const switchRow = ([key, title, note]) =>
  `<div class="sw is-${key}"><div>${title}${note ? `<small>${note}</small>` : ''}</div>` +
  `<div class="seg" data-k="${key}"><button data-v="1">On</button><button data-v="0">Off</button></div></div>`;
const VIBRATION_ROW =
  '<div class="sw vs1"><div>Vibration<small></small></div><input type="range" min="0" max="5" step="1" aria-label="Vibration strength"></div>';

/** Fills in each panel (class `mine`). */
export function setUpMySettings() {
  const content = `<summary>${ICON}<span>My settings</span><small>Only on this device</small></summary>${SWITCHES.map(switchRow).join('')}${canVibrate() ? VIBRATION_ROW : ''}${notificationPanel(NOTIFICATION_SWITCHES.map(switchRow).join(''))}`;
  for (const panel of document.querySelectorAll('.mine')) panel.innerHTML = content;
  setUpNotificationSettings();
  for (const slider of document.querySelectorAll('.vs1 input')) {
    slider.oninput = () => {
      state.settings.vibration = +slider.value;
      save();
      showVibration();
      buzz([60, 80, 110]); // a try of the new strength
    };
  }
}

/** Makes every row of choices work: these ones, the game settings on the home page, and its game mode buttons. */
export function setUpChoices() {
  for (const row of document.querySelectorAll('.seg')) watchHighlight(row);
  for (const row of document.querySelectorAll('.seg[data-k],.ms')) {
    row.onclick = ({ target }) => {
      if (!target.dataset?.v) return;
      state.settings[settingName(row.dataset.k)] = +target.dataset.v;
      save();
      redraw();
    };
  }
}

/** Puts every vibration slider at the current strength. */
export function showVibration() {
  const strength = state.settings.vibration;
  for (const row of document.querySelectorAll('.vs1')) {
    const slider = row.lastChild;
    slider.value = strength;
    slider.style.setProperty('--v', `${(strength / 5) * 100}%`);
    slider.setAttribute('aria-valuetext', STRENGTH_NAMES[strength]);
    row.querySelector('small').textContent = STRENGTH_NAMES[strength];
  }
}
