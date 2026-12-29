// Inviting friends from the lobby, and being invited.
import { loadFriendLooks } from '../account/friends.js';
import { notifyInvite } from '../account/notifications.js';
import { playEffect } from '../audio/effects.js';
import { buzz } from '../audio/vibration.js';
import { INVITE_URL, MODE_NAMES } from '../config.js';
import { randomId } from '../core/random.js';
import { timeAgo } from '../core/text.js';
import { packSettings, unpackSettings } from '../core/settings.js';
import { IS_TV } from '../device.js';
import { INVITE_LASTS, listenForInvites, sendAnswer, sendInvite, sendStatus, sendStop } from '../net/inviteLink.js';
import { friendsHere, friendsOnline } from '../net/room.js';
import { keepUpWithFriends, noteStatus, statusOfFriend } from '../net/presence.js';
import { nextSettings } from '../state/roundInfo.js';
import { state } from '../state/store.js';
import { isTyping } from '../ui/bottomBar.js';
import { $ } from '../ui/dom.js';
import { isListOpen, openInviteList, openNoFriends, showInvitation, updateInviteList } from '../ui/invites.js';
import { showNotice } from '../ui/notice.js';
import { lobbyMode, settingChips } from '../ui/screens/lobby.js';
import { refreshFriends } from '../ui/screens/friends.js';
import { shareText } from '../ui/share.js';
import { closeSheet } from '../ui/sheet.js';
import { joinInvite } from './navigation.js';

const REPEAT_EVERY = 2000;
const CHECK_EVERY = 500;
const TIME_TO_ARRIVE = 20000; // after saying yes, before they can be invited again
const WAIT_AFTER_NO = 10000; // in case they tapped Not now by accident
const MISSED_SHOWS_FOR = 8000;
const POP_HEIGHT = 7;

// ---------- the ones this phone has sent ----------
/** By friend: { id, code, endsAt, sentAt, answer: '' | 'yes' | 'no' | 'busy' | 'dnd' | 'none', answeredAt } */
let sent = {};

const isHere = friend => friendsHere().some(({ accountId }) => accountId === friend);

const TIME_TO_HEAR = 3000; // that they're in a game, in case the invite got there first
const isStillPlaying = (friend, since) => statusOfFriend(friend) === 'playing' || since < TIME_TO_HEAR;

/** What to show beside a friend: { status, left, wait, canAsk }, where status is one of the answers, 'waiting', 'here' or ''. */
function statusOf(friend) {
  if (isHere(friend)) return { status: 'here' };
  const invite = sent[friend];
  if (!invite || invite.code !== state.code) return { status: '', canAsk: true };
  if (!invite.answer) return { status: 'waiting', left: Math.max(0, invite.endsAt - Date.now()) };
  const { answer, answeredAt } = invite;
  const since = Date.now() - answeredAt;
  if (answer === 'yes') return since > TIME_TO_ARRIVE ? { status: '', canAsk: true } : { status: answer };
  if (answer === 'dnd' && since > WAIT_AFTER_NO) return { status: '', canAsk: true };
  if (answer === 'no') {
    const wait = Math.max(0, WAIT_AFTER_NO - since);
    return { status: answer, wait, canAsk: !wait };
  }
  // Their phone tells them when their game ends, and then they can be asked again
  if (answer === 'busy') return isStillPlaying(friend, since) ? { status: answer } : { status: '', canAsk: true };
  return { status: answer, canAsk: answer !== 'dnd' };
}

function invite(friend) {
  sent[friend] = { id: randomId(6), code: state.code, endsAt: Date.now() + INVITE_LASTS, sentAt: 0, answer: '' };
  repeatInvites();
  updateInviteList();
  if (['', 'offline'].includes(statusOfFriend(friend))) {
    const settings = nextSettings();
    notifyInvite(friend, state.code, [MODE_NAMES[lobbyMode(settings)], ...settingChips(settings)].join(', '));
  }
}
function cancel(friend) {
  if (sent[friend] && !sent[friend].answer) sendStop(friend, sent[friend].id);
  delete sent[friend];
  updateInviteList();
}
const waiting = () => Object.entries(sent).filter(([, { answer }]) => !answer);

function repeatInvites() {
  const now = Date.now();
  for (const [friend, { id, code, endsAt }] of waiting()) {
    if (code !== state.code || state.playingAlone) cancel(friend);
    else if (isHere(friend) || now >= endsAt) {
      sendStop(friend, id);
      settle(friend, isHere(friend) ? 'yes' : 'none');
    } else if (now - sent[friend].sentAt >= REPEAT_EVERY) {
      sent[friend].sentAt = now;
      const settings = nextSettings();
      sendInvite(friend, { id, code, settings: packSettings(settings), rounds: settings.rounds, left: endsAt - now });
    }
  }
}

const SAYINGS = {
  yes: name => `${name} is joining`,
  no: name => `${name} can’t play right now`,
  busy: name => `${name} is in a game. They’ll see your invite after`,
  dnd: name => `${name} has Do not disturb on`,
  none: name => `${name} didn’t answer`,
};
/** Tells whoever sent an invite when a friend who was in a game has finished it. */
function checkBusy() {
  for (const [friend, { code, answer, answeredAt }] of Object.entries(sent)) {
    if (answer !== 'busy' || isStillPlaying(friend, Date.now() - answeredAt)) continue;
    delete sent[friend];
    const canCome = statusOfFriend(friend) === 'online' && !isHere(friend);
    if (!canCome || code !== state.code || state.view !== 'lobby' || isListOpen()) continue;
    playEffect('pop', POP_HEIGHT);
    showNotice(friend, `${state.friends[friend]} has finished their game`);
  }
}

/** An invite has its answer: tells whoever sent it, unless they're in the middle of a round. */
function settle(friend, answer) {
  Object.assign(sent[friend], { answer, answeredAt: Date.now() });
  updateInviteList();
  if (isListOpen() || state.view === 'play' || isHere(friend)) return;
  playEffect('pop', POP_HEIGHT);
  showNotice(friend, SAYINGS[answer](state.friends[friend]));
}

/** The lobby's Invite friends button. Without any friends to pick from, it says how to add some. */
function openInvites() {
  const text = `Play Outworded with me! ${INVITE_URL}#${state.code}`;
  if (!state.accountId || !Object.keys(state.friends).length) {
    openNoFriends(target => shareText(target, text));
    return;
  }
  openInviteList({ statusOf, invite, cancel, share: target => shareText(target, text) });
  loadFriendLooks();
}

// ---------- the ones this phone has been sent ----------
let current = null; // the one on show: { id, from, endsAt, panel }
const replies = {}; // what was said to each one, in case it's asked again because the answer got lost

function reply(from, id, answer) {
  replies[id] = answer;
  sendAnswer(from, id, answer);
}
const isMidRound = () => state.view === 'play' || state.view === 'reveal';
const isBusy = () => isMidRound() || (!state.playingAlone && !!state.code && friendsOnline().length > 0);

const missed = new Map(); // friends who invited this phone during a game, and when
let nextMissedAt = 0;
/** Says who, as soon as there isn't a round in the way, one after another. */
function showMissed() {
  if (!missed.size || isMidRound() || document.hidden || Date.now() < nextMissedAt) return;
  const [friend, at] = missed.entries().next().value;
  missed.delete(friend);
  if (!state.friends[friend]) return;
  nextMissedAt = Date.now() + MISSED_SHOWS_FOR + 500;
  playEffect('pop', POP_HEIGHT);
  showNotice(friend, `${state.friends[friend]} invited you ${timeAgo(at)}, while you were in a game`, MISSED_SHOWS_FOR);
}

const myStatus = () =>
  document.hidden ? 'offline' : state.settings.doNotDisturb ? 'dnd' : isBusy() ? 'playing' : 'online';
let lastAsked = ''; // each question arrives once from every relay
const events = {
  asked({ id, from, status }) {
    if (document.hidden || id === lastAsked) return;
    lastAsked = id;
    noteStatus(from, status);
    sendStatus(from, myStatus());
  },
  heard: ({ from, status }) => noteStatus(from, status),
  invited({ id, from, code, settings, rounds, left }) {
    if (replies[id]) {
      if (replies[id] !== 'stopped') sendAnswer(from, id, replies[id]);
      return;
    }
    if (code === state.code && !state.playingAlone) {
      reply(from, id, 'yes');
      return;
    }
    if (state.settings.doNotDisturb) {
      reply(from, id, 'dnd');
      return;
    }
    if (isBusy()) {
      missed.set(from, Date.now());
      reply(from, id, 'busy');
      return;
    }
    if (current || isTyping()) return; // it comes again in two seconds
    const panel = showInvitation({
      from,
      settings: { ...unpackSettings(settings), rounds },
      timeLeft: left / INVITE_LASTS,
      join() {
        current = null;
        reply(from, id, 'yes');
        closeSheet();
        joinInvite(code);
      },
      refuse() {
        current = null;
        reply(from, id, 'no');
        closeSheet();
      },
    });
    current = { id, from, endsAt: Date.now() + left, panel };
    playEffect('pop', POP_HEIGHT);
    buzz([60, 80, 110]);
  },
  stopped({ id }) {
    replies[id] ||= 'stopped';
    if (current?.id === id) takeAway();
  },
  answered({ id, from, answer }) {
    if (sent[from]?.id === id && !sent[from].answer) settle(from, answer);
  },
};
function takeAway() {
  replies[current.id] ||= 'stopped';
  current = null;
  closeSheet();
}
/** Runs out of time, or notices it's been closed without an answer, which means no. */
function checkCurrent() {
  if (!current) return;
  if (!current.panel.isOpen()) {
    const { from, id } = current;
    current = null;
    reply(from, id, 'no');
  } else if (Date.now() >= current.endsAt) takeAway();
  else current.panel.setTimeLeft((current.endsAt - Date.now()) / INVITE_LASTS);
}

/** Starts or stops listening to suit whoever is signed in. */
export const updateInvites = () => {
  if (!IS_TV) listenForInvites(events);
};

const keepUp = () => keepUpWithFriends(myStatus(), state.view === 'friends' || isListOpen());

export function setUpInvites() {
  if (IS_TV) return;
  for (const event of ['visibilitychange', 'pagehide']) document.addEventListener(event, keepUp); // timers may stop straight after
  $('invite').onclick = openInvites;
  setInterval(() => {
    checkCurrent();
    showMissed();
    keepUp();
    if (!document.hidden && state.view === 'friends') refreshFriends();
    repeatInvites();
    checkBusy();
    updateInviteList();
  }, CHECK_EVERY);
}
