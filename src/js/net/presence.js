// Whether friends are online. While someone is looking at a list of friends, their phone asks each of them every few seconds.
// Anyone with Outworded open in front of them answers, so nothing about it is ever stored.
import { state } from '../state/store.js';
import { sendQuestion } from './inviteLink.js';

const ASK_EVERY = 6000;
const TIME_TO_ANSWER = 3000;
const ANSWER_LASTS = 15000;

let askedSince = 0; // when this spell of asking began
let askedAt = 0;
let heard = {}; // { friend: { status, at } }

/** Asks again if it's time to. Call this often while a list of friends is showing. */
export function askWhoIsOnline() {
  const now = Date.now();
  if (now - askedAt < ASK_EVERY) return;
  if (now - askedAt > ANSWER_LASTS) {
    heard = {};
    askedSince = now;
  }
  askedAt = now;
  for (const friend of Object.keys(state.friends)) sendQuestion(friend);
}

/** @param {'online' | 'playing' | 'dnd'} status */
export const noteStatus = (friend, status) => {
  heard[friend] = { status, at: Date.now() };
};

/** 'online', 'playing', 'dnd', 'offline', or '' while waiting for the first answer. */
export function statusOfFriend(friend) {
  const answer = heard[friend];
  if (answer && Date.now() - answer.at < ANSWER_LASTS) return answer.status;
  return Date.now() - askedSince < TIME_TO_ANSWER ? '' : 'offline';
}
