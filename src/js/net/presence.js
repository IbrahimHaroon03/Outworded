// Whether friends are online. Phones with Outworded open in front of them tell their friends when that starts, ends or changes,
// and ask everyone now and then in case a message was lost. It starts as soon as the app opens, so the Friends page already
// knows. Nothing about it is ever stored.
import { state } from '../state/store.js';
import { connectionCount, sendQuestion, sendStatus } from './inviteLink.js';

const ASK_EVERY = { watching: 6000, otherwise: 20000 };
const TIME_TO_ANSWER = 3000;
const CHANCES = 2; // questions in a row without an answer before someone counts as offline
const FORGET_AFTER = 60000; // without being able to ask

let askedAt = 0;
let connectedTo = 0; // how many relays there were last time
let told = ''; // the last status friends were told
let heard = {}; // { friend: { status: '' | 'online' | 'playing' | 'dnd' | 'offline', at, missed } }

/** Call this often. It tells friends about any change, and asks them about theirs when it's time to.
 * @param {string} status  this phone's own  @param {boolean} isWatching  whether a list of friends is showing */
export function keepUpWithFriends(status, isWatching) {
  const now = Date.now();
  const connections = connectionCount();
  if (now - askedAt > FORGET_AFTER) heard = {};
  if (!connections) connectedTo = 0;
  if (!connections || status === 'offline') {
    if (told !== status && connections) tellFriends(status);
    return;
  }
  const isNewConnection = connections > connectedTo;
  connectedTo = connections;
  const wait = isWatching ? ASK_EVERY.watching : ASK_EVERY.otherwise;
  if (isNewConnection || now - askedAt >= wait) {
    askedAt = now;
    for (const friend of Object.keys(state.friends)) {
      const known = (heard[friend] ||= { status: '', at: 0, missed: 0 });
      if (!isNewConnection || !known.missed) known.missed++;
      sendQuestion(friend, status);
    }
    told = status;
  } else if (told !== status) tellFriends(status);
}
function tellFriends(status) {
  told = status;
  for (const friend of Object.keys(state.friends)) sendStatus(friend, status);
}

export const noteStatus = (friend, status) => {
  heard[friend] = { status, at: Date.now(), missed: 0 };
};

/** 'online', 'playing', 'dnd' or 'offline', or '' for the moment it takes to find out after the app opens. */
export function statusOfFriend(friend) {
  const known = heard[friend];
  if (!known) return '';
  const hasHadTime = Date.now() - askedAt > TIME_TO_ANSWER;
  if (known.status) {
    return known.missed > CHANCES || (known.missed === CHANCES && hasHadTime) ? 'offline' : known.status;
  }
  return known.missed > 1 || hasHadTime ? 'offline' : '';
}
