// One game's connection to the public relays. Every phone sends its small state to everyone with the same game code every two
// seconds, and straight away when something changes. Nobody is in charge, so any phone can drop out.
import { AWAY_LIMIT, GAME_TOPIC, RELAYS, RELAY_OPTIONS } from '../config.js';
import { isPlayerId } from './checks.js';
import { readPhoneState } from './messages.js';

const REPEAT_EVERY = 2000;
const ONLINE_FOR = 9000;
// Phones hear their own messages back. If one's connected but hears nothing, the connection has died without saying so, which often
// happens while the screen's off, so a new one is opened
const DEAF_AFTER = 8000;
const DEAF_AFTER_WAKING = 3000;
const MOST_PATIENT = 60000; // if that keeps happening
// The relays aren't joined up, and sometimes two phones can't reach the same one. Anyone on both passes messages across
const PASS_ON_AFTER = 300;
const PASS_ON_SPREAD = 600; // so they don't all do it at once
const BIGGEST_MESSAGE = 20000;

/**
 * @param {string} code    the game code
 * @param {string} myId    this phone's player ID, so it can ignore its own messages
 * @param {Object} on      what to do: change(), tvStop(id), tvState(message), goodbye(peer, endsGame)
 */
export function openRelay(code, myId, on) {
  const topic = GAME_TOPIC + code;
  const seen = {};
  const left = {}; // when each phone or TV that's gone said goodbye, by its own clock
  const newest = {}; // when the latest message from each was sent, by its own clock
  let mine = null;
  let closed = false;

  const write = extra => JSON.stringify({ ...mine, now: Date.now(), ...extra });
  const publish = (to, text) => {
    for (const { client } of relays) if (client.connected) client.publish(to, text);
  };
  const send = extra => {
    if (mine && !closed) publish(topic, write(extra));
  };

  // Messages with `hi` ask everyone to answer at once, which is how a phone that's just joined learns who's here.
  function receive(m) {
    if (!m || typeof m !== 'object') return;
    if (m.stop) {
      on.tvStop(m.stop);
      return;
    }
    if (hasLeftSince(m)) return;
    if (m.tv) {
      if (!on.tvState(m)) return;
      if (m.hi) send();
      on.change();
      return;
    }
    if (!isPlayerId(m.pid) || m.pid === myId || !Number.isFinite(m.now)) return;
    const phone = (seen[m.pid] ||= { clockGap: Infinity, sentAt: 0 });
    phone.clockGap = Math.min(phone.clockGap, Date.now() - m.now); // the quickest message shows the difference in clocks best
    if (m.bye) {
      if (on.goodbye(readPhoneState(m, phone.clockGap), !!m.close)) return;
      delete seen[m.pid];
      on.change();
      return;
    }
    if (m.now < phone.sentAt) return; // an old message arriving late
    const isNew = !phone.heardAt;
    Object.assign(phone, { sentAt: m.now, heardAt: Date.now(), message: m });
    if (m.hi || isNew) send();
    on.change();
  }

  const senderOf = m => (m?.tv ? m.id : m?.pid);
  /** A message from before they said goodbye, arriving late. */
  function hasLeftSince(m) {
    const sender = senderOf(m);
    if (m.now <= left[sender]) return true;
    if (m.bye) left[sender] = m.now;
    return false;
  }

  const waiting = {}; // messages some relays may not have had: { key: the relays that have }
  /** Passes a message on to any relay it hasn't come from, unless someone else does first. */
  function passOn(relay, m, text) {
    const sender = senderOf(m);
    if (relays.length < 2 || !sender || sender === myId || !Number.isFinite(m.now)) return;
    newest[sender] = Math.max(newest[sender] || 0, m.now);
    const key = `${sender} ${m.now}`;
    if (waiting[key]) {
      waiting[key].add(relay);
      return;
    }
    if (m.now < newest[sender]) return;
    const had = (waiting[key] = new Set([relay]));
    setTimeout(
      () => {
        if (!closed && m.now === newest[sender]) {
          for (const other of relays) if (!had.has(other) && other.client.connected) other.client.publish(topic, text);
        }
        setTimeout(() => delete waiting[key], DEAF_AFTER); // what was passed on comes back to us too
      },
      PASS_ON_AFTER + Math.random() * PASS_ON_SPREAD,
    );
  }

  /** One relay: { client, heardAt, patience: how long it can go without hearing anything } */
  const relays = RELAYS.map(address => ({ address, client: null, heardAt: 0, patience: DEAF_AFTER }));
  function open(relay) {
    const client = mqtt.connect(relay.address, RELAY_OPTIONS);
    relay.client = client;
    client.on('connect', () => {
      relay.heardAt = Date.now();
      client.subscribe(topic, () => {
        send({ hi: 1 });
        on.change();
      });
    });
    client.on('close', () => on.change());
    client.on('error', () => {});
    client.on('message', (_, data) => {
      if (closed || relay.client !== client) return;
      Object.assign(relay, { heardAt: Date.now(), patience: DEAF_AFTER });
      if (data.length > BIGGEST_MESSAGE) return;
      let message;
      try {
        message = JSON.parse(data.toString());
        passOn(relay, message, data.toString());
      } catch {
        return;
      }
      receive(message);
    });
  }
  relays.forEach(open);

  function replaceDeadOnes() {
    for (const relay of relays) {
      if (!mine || !relay.client.connected || Date.now() - relay.heardAt < relay.patience) continue;
      relay.patience = Math.min(MOST_PATIENT, relay.patience * 2);
      relay.client.end(true);
      open(relay);
    }
  }
  const repeat = setInterval(() => {
    replaceDeadOnes();
    send();
    on.change();
  }, REPEAT_EVERY);

  return {
    /** Replaces what this phone tells everyone, and sends it. */
    set(phoneState) {
      mine = phoneState;
      send();
    },
    sendTo(otherTopic, message) {
      publish(otherTopic, JSON.stringify(message));
    },
    isOn: () => relays.some(({ client }) => client.connected),
    /** Everyone heard from lately. `online` means in the last few seconds, not just still in the lobby. */
    peers: () =>
      Object.values(seen)
        .filter(phone => phone.message && Date.now() - phone.heardAt < AWAY_LIMIT)
        .map(phone => ({
          ...readPhoneState(phone.message, phone.clockGap),
          online: Date.now() - phone.heardAt < ONLINE_FOR,
        })),
    /** Call when the page comes back into view: phones cut connections in the background. */
    wake() {
      for (const relay of relays) {
        if (!relay.client.connected) relay.client.reconnect();
        relay.patience = DEAF_AFTER_WAKING;
        relay.heardAt = Date.now();
      }
      send({ hi: 1 });
    },
    /** Says goodbye and hangs up. With `endGame` it tells everyone the game is over, a few times to be sure. */
    close(endGame) {
      const goodbye = () => {
        if (mine) publish(topic, write(endGame ? { bye: 1, close: 1 } : { bye: 1 }));
      };
      goodbye();
      closed = true;
      clearInterval(repeat);
      if (endGame) for (const wait of [250, 600]) setTimeout(goodbye, wait);
      setTimeout(() => relays.forEach(({ client }) => client.end(true)), endGame ? 900 : 300);
    },
  };
}
