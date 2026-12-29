// The Notifications part of My settings: a button to turn them on, then a switch for each kind.
import { hasCloud } from '../account/cloud.js';
import { notificationStatus, turnOnNotifications } from '../account/notifications.js';
import { isIPhoneBrowser } from './install.js';

/** The switches: [short setting name, title, note] */
export const NOTIFICATION_SWITCHES = [
  ['nin', 'Game invites', ''],
  ['nrq', 'Friend requests', ''],
  ['nrm', 'Daily challenge reminder', 'At 12 pm, if you haven’t played'],
  ['nsc', 'Friends’ daily scores', 'When a friend finishes'],
];

export const notificationPanel = rows =>
  hasCloud()
    ? `<div class="nots"><h3>Notifications</h3><p></p><button class="wide">Turn on notifications</button><div class="nsw">${rows}</div></div>`
    : '';

export function setUpNotificationSettings() {
  for (const panel of document.querySelectorAll('.nots')) {
    const button = panel.querySelector('.wide');
    button.onclick = async () => {
      button.disabled = true;
      const isOn = await turnOnNotifications();
      button.disabled = false;
      drawNotificationSettings();
      if (!isOn && notificationStatus() === 'off') {
        panel.querySelector('p').textContent = 'That didn’t work. Check your internet and try again.';
      }
    };
  }
}

export function drawNotificationSettings() {
  const status = notificationStatus();
  const says =
    status === 'blocked'
      ? 'They’re blocked for Outworded in your phone’s settings. Allow them there first.'
      : status === 'none' && isIPhoneBrowser
        ? 'On an iPhone, add Outworded to your Home Screen and open it from there first.'
        : '';
  for (const panel of document.querySelectorAll('.nots')) {
    panel.hidden = status === 'none' && !isIPhoneBrowser;
    panel.querySelector('p').textContent = says;
    panel.querySelector('.wide').hidden = status !== 'off';
    panel.querySelector('.nsw').hidden = status !== 'on';
  }
}
