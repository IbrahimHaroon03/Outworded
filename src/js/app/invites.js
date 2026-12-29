// Inviting friends from the lobby, and being invited.
import { loadFriendLooks } from '../account/friends.js';
import { playEffect } from '../audio/effects.js';
import { buzz } from '../audio/vibration.js';
import { INVITE_URL } from '../config.js';
import { randomId } from '../core/random.js';
import { joinNames } from '../core/text.js';
import { packSettings, unpackSettings } from '../core/settings.js';
import { IS_TV } from '../device.js';
import { INVITE_LASTS, listenForInvites, sendAnswer, sendInvite, sendStatus, sendStop } from '../net/inviteLink.js';
import { friendsHere, friendsOnline } from '../net/room.js';
import { askWhoIsOnline, noteStatus } from '../net/presence.js';
import { nextSettings } from '../state/roundInfo.js';
import { state } from '../state/store.js';
import { isTyping } from '../ui/bottomBar.js';
import { $ } from '../ui/dom.js';
import { isListOpen, openInviteList, openNoFriends, showInvitation, updateInviteList } from '../ui/invites.js';
import { showNotice } from '../ui/notice.js';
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

/** What to show beside a friend: { status, left, canAsk }, where status is one of the answers, 'waiting', 'here' or ''. */
function statusOf(friend) {
  if (isHere(friend)) return { status: 'here' };
  const invite = sent[friend];
  if (!invite || invite.code !== state.code) return { status: '', canAsk: true };
  if (!invite.answer) return { status: 'waiting', left: Math.max(0, invite.endsAt - Date.now()) };
  const { answer, answeredAt } = invite;
  const since = Date.now() - answeredAt;
  if (answer === 'yes') return since > TIME_TO_ARRIVE ? { status: '', canAsk: true } : { status: answer };
  if (answer === 'dnd' && since > WAIT_AFTER_NO) return { status: '', canAsk: true };
  return { status: answer, canAsk: answer !== 'dnd' && (answer !== 'no' || since > WAIT_AFTER_NO) };
}

function invite(friend) {
  sent[friend] = { id: randomId(6), code: state.code, endsAt: Date.now() + INVITE_LASTS, sentAt: 0, answer: '' };
  repeatInvites();
  updateInviteList();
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
  busy: name => `${name} is in another game`,
  dnd: name => `${name} has Do not disturb on`,
  none: name => `${name} didn’t answer`,
};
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
  askWhoIsOnline();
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

let missed = []; // friends who invited this phone during a game
/** Says who, as soon as there isn't a round in the way. */
function showMissed() {
  if (!missed.length || isMidRound() || document.hidden) return;
  const friends = missed.filter(friend => state.friends[friend]);
  missed = [];
  if (!friends.length) return;
  playEffect('pop', POP_HEIGHT);
  const names = joinNames(friends.map(friend => state.friends[friend]));
  showNotice(friends.at(-1), `${names} invited you to play`, MISSED_SHOWS_FOR);
}

let lastAsked = ''; // each question arrives once from every relay
const events = {
  asked({ id, from }) {
    if (document.hidden || id === lastAsked) return;
    lastAsked = id;
    sendStatus(from, id, state.settings.doNotDisturb ? 'dnd' : isBusy() ? 'playing' : 'online');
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
      if (!missed.includes(from)) missed.push(from);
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

export function setUpInvites() {
  if (IS_TV) return;
  $('invite').onclick = openInvites;
  setInterval(() => {
    checkCurrent();
    showMissed();
    if (!document.hidden && isListOpen()) askWhoIsOnline();
    if (!document.hidden && state.view === 'friends') refreshFriends();
    repeatInvites();
    updateInviteList();
  }, CHECK_EVERY);
}
