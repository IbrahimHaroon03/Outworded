// Talking to our program on Cloudflare (cloudflare/), which sends notifications and looks after coins.
import { PUSH_URL } from '../config.js';
import { IS_TV } from '../device.js';
import { state } from '../state/store.js';
import { firebase } from './firebase.js';

export const hasCloud = () => !!PUSH_URL && !IS_TV;

/** Asks it to do something, as whoever is signed in. Gives its reply, or null if it couldn't be reached. */
export async function askCloud(what, body) {
  if (!hasCloud() || !state.accountId) return null;
  try {
    const { auth } = await firebase();
    const reply = await fetch(PUSH_URL + what, {
      method: 'POST',
      headers: { authorization: `Bearer ${await auth.currentUser.getIdToken()}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    return reply.ok ? await reply.json() : null;
  } catch {
    return null;
  }
}
