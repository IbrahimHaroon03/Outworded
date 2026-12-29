// How invites travel between friends. Everyone with an account listens on a topic of their own while the app is open. An invite is
// repeated until it's answered, so it still arrives if they open the app partway through, and nothing has to be stored online.
import { INVITE_TOPIC, RELAYS, RELAY_OPTIONS } from '../config.js';
import { areSettings, isRoundLimit, readGameCode } from '../core/settings.js';
import { randomId } from '../core/random.js';
import { state } from '../state/store.js';

export const INVITE_LASTS = 60000;
const BIGGEST_MESSAGE = 1000;
const ANSWERS = ['yes', 'no', 'busy', 'dnd'];
const STATUSES = ['online', 'playing', 'dnd', 'offline'];

let clients = [];
let listeningAs = '';

/** Listens for this account, or stops after signing out. Can be called as often as you like.
 * @param {{ invited, stopped, answered, asked, heard }} on  each gets a message under readable names */
export function listenForInvites(on) {
  if (listeningAs === state.accountId) return;
  for (const client of clients) client.end(true);
  clients = [];
  listeningAs = state.accountId;
  if (!listeningAs) return;
  const topic = INVITE_TOPIC + listeningAs;
  clients = RELAYS.map(address => {
    const client = mqtt.connect(address, RELAY_OPTIONS);
    client.on('connect', () =>
      client.subscribe(topic, () => {
        client.isListening = true;
      }),
    );
    client.on('close', () => {
      client.isListening = false;
    });
    client.on('error', () => {});
    client.on('message', (_, data) => {
      if (listeningAs === state.accountId && data.length <= BIGGEST_MESSAGE) receive(data.toString(), on);
    });
    return client;
  });
}

/** Only friends are listened to, and everything they say is checked. */
function receive(text, on) {
  let m;
  try {
    m = JSON.parse(text);
  } catch {
    return;
  }
  if (!m || typeof m.from !== 'string' || !Object.keys(state.friends).includes(m.from)) return;
  if (!/^[a-z0-9]{6}$/.test(m.id)) return;
  const { id, from } = m;
  if (m.ask) on.asked({ id, from, status: STATUSES.includes(m.status) ? m.status : 'online' });
  else if (STATUSES.includes(m.status)) on.heard({ from, status: m.status });
  else if (m.stop) on.stopped({ id, from });
  else if (ANSWERS.includes(m.answer)) on.answered({ id, from, answer: m.answer });
  else {
    const code = readGameCode(m.code);
    if (!code || !areSettings(m.i) || !isRoundLimit(m.n) || !(m.left > 0 && m.left <= INVITE_LASTS)) return;
    on.invited({ id, from, code, settings: m.i, rounds: m.n, left: m.left });
  }
}

function send(to, message) {
  const text = JSON.stringify({ ...message, from: state.accountId });
  for (const client of clients) if (client.connected) client.publish(INVITE_TOPIC + to, text);
}
export const sendInvite = (to, { id, code, settings, rounds, left }) =>
  send(to, { id, code, i: settings, n: rounds, left });
export const sendStop = (to, id) => send(to, { id, stop: 1 });
export const sendAnswer = (to, id, answer) => send(to, { id, answer });

/** Asks a friend whether they're online, while saying what this phone is doing. The other only says. */
export const sendQuestion = (to, status) => send(to, { id: randomId(6), ask: 1, status });
export const sendStatus = (to, status) => send(to, { id: randomId(6), status });
/** How many relays could bring an answer right now. */
export const connectionCount = () => clients.filter(client => client.connected && client.isListening).length;

/** Call when the page comes back into view: phones cut connections in the background. */
export function wakeInvites() {
  for (const client of clients) if (!client.connected) client.reconnect();
}
