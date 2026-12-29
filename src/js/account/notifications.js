// Notifications while the app is closed. A small program on Cloudflare (notifications/) sends them: this tells it where this phone
// is and what it wants, and lets it know about things friends should hear about. If it can't be reached, only notifications stop.
import { PUSH_URL } from '../config.js';
import { dailyStreak, dateKey } from '../game/daily.js';
import { IS_TV } from '../device.js';
import { save, state } from '../state/store.js';
import { firebase } from './firebase.js';

const SOON = 1500;
const TELL_AGAIN_AFTER = 7 * 864e5;

export const hasSender = () => !!PUSH_URL && !IS_TV;
const isPossible = () => 'Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator;
/** 'none' (this browser can't), 'blocked', 'off' or 'on'. */
export function notificationStatus() {
  if (!isPossible()) return 'none';
  if (Notification.permission === 'denied') return 'blocked';
  return state.wantsNotifications && Notification.permission === 'granted' ? 'on' : 'off';
}

/** Sends one thing to Cloudflare. Gives true if it worked. */
async function tell(what, body) {
  if (!hasSender() || !state.accountId) return false;
  try {
    const { auth } = await firebase();
    const reply = await fetch(PUSH_URL + what, {
      method: 'POST',
      headers: { authorization: `Bearer ${await auth.currentUser.getIdToken()}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    return reply.ok && !!(await reply.json()).done;
  } catch {
    return false;
  }
}

// ---------- things friends should hear about ----------
export const notifyInvite = (to, code, about) => tell('invite', { to, code, about });
export const notifyRequest = to => tell('request', { to, name: state.name });
export const notifyFinished = day => tell('finished', { day, streak: dailyStreak() });

// ---------- this phone ----------
async function subscription(mayStart) {
  const { pushManager } = await navigator.serviceWorker.ready;
  const existing = await pushManager.getSubscription();
  if (existing || !mayStart) return existing;
  const { key } = await (await fetch(`${PUSH_URL}key`)).json();
  return pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
}

/** Asks the phone for permission, then starts. Has to come straight from a tap. Gives false if it couldn't be done. */
export async function turnOnNotifications() {
  if ((await Notification.requestPermission()) !== 'granted') return false;
  state.wantsNotifications = 1;
  state.phoneListed = null;
  const isDone = await listPhone();
  if (!isDone) state.wantsNotifications = 0;
  save();
  return isDone;
}

function details() {
  const { settings } = state;
  const lastDay = Object.keys(state.days)
    .filter(day => state.days[day].done && day <= dateKey())
    .sort()
    .at(-1);
  return {
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    wants: {
      invites: !!settings.notifyInvites && !settings.doNotDisturb,
      requests: !!settings.notifyRequests,
      reminder: !!settings.notifyReminder,
      scores: !!settings.notifyScores,
    },
    friends: state.friends,
    ...(lastDay ? { day: lastDay, streak: dailyStreak() } : {}),
  };
}
/** Tells Cloudflare about this phone, if anything has changed since last time. */
async function listPhone() {
  try {
    const phone = await subscription(true);
    const { endpoint, keys } = phone.toJSON();
    const body = { endpoint, p256dh: keys.p256dh, auth: keys.auth, ...details() };
    const text = JSON.stringify([state.accountId, body]);
    const { text: before, at } = state.phoneListed || {};
    if (text === before && Date.now() - at < TELL_AGAIN_AFTER) return true;
    if (!(await tell('phone', body))) return false;
    state.phoneListed = { text, at: Date.now() };
    save();
    return true;
  } catch {
    return false;
  }
}

let timer = 0;
/** Call this whenever something may have changed. */
export function keepPhoneListed() {
  if (!hasSender() || !state.accountId || notificationStatus() !== 'on') return;
  clearTimeout(timer);
  timer = setTimeout(listPhone, SOON);
}

/** Before signing out: this phone stops getting them. */
export async function forgetThisPhone() {
  clearTimeout(timer);
  if (!hasSender() || !state.wantsNotifications || !isPossible()) return;
  try {
    const phone = await subscription(false);
    if (phone) {
      await tell('forget', { endpoint: phone.endpoint });
      await phone.unsubscribe();
    }
  } catch {}
  Object.assign(state, { wantsNotifications: 0, phoneListed: null });
}
/** Before deleting the account: nothing about it is kept. */
export async function forgetEveryPhone() {
  await tell('forgetAll', {});
  await forgetThisPhone();
}
