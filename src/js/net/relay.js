// One game's connection to the public relays. Every phone sends its small state to everyone with the same game code every two
// seconds, and straight away when something changes. Nobody is in charge, so any phone can drop out.
import { AWAY_LIMIT, GAME_TOPIC, RELAYS, RELAY_OPTIONS } from '../config.js';
import { isPlayerId } from './checks.js';
import { readPhoneState } from './messages.js';

const REPEAT_EVERY = 2000;
const ONLINE_FOR = 9000;
const BIGGEST_MESSAGE = 20000;

/**
 * @param {string} code    the game code
 * @param {string} myId    this phone's player ID, so it can ignore its own messages
 * @param {Object} on      what to do: change(), tvStop(id), tvState(message), goodbye(peer, endsGame)
 */
export function openRelay(code, myId, on) {
  const topic = GAME_TOPIC + code;
  const seen = {};
  let mine = null;
  let closed = false;

  const write = extra => JSON.stringify({ ...mine, now: Date.now(), ...extra });
  const publish = (to, text) => {
    for (const client of clients) if (client.connected) client.publish(to, text);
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

  const clients = RELAYS.map(address => {
    const client = mqtt.connect(address, RELAY_OPTIONS);
    client.on('connect', () =>
      client.subscribe(topic, () => {
        send({ hi: 1 });
        on.change();
      }),
    );
    client.on('close', () => on.change());
    client.on('error', () => {});
    client.on('message', (_, data) => {
      if (closed || data.length > BIGGEST_MESSAGE) return;
      let message;
      try {
        message = JSON.parse(data.toString());
      } catch {
        return;
      }
      receive(message);
    });
    return client;
  });
  const repeat = setInterval(() => {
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
    isOn: () => clients.some(client => client.connected),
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
      for (const client of clients) if (!client.connected) client.reconnect();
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
      setTimeout(() => clients.forEach(client => client.end(true)), endGame ? 900 : 300);
    },
  };
}
