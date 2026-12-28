// The 4-digit TV code. A phone in a lobby sends its game code to the TV code's topic, and the TV joins that game.
import { RELAYS, RELAY_OPTIONS, TV_TOPIC } from '../config.js';
import { randomBelow } from '../core/random.js';
import { readGameCode } from '../core/settings.js';
import { setTvCode, TV_ID } from './tvReport.js';

export let tvCode = '';
let hangUp = null;

export function stopPairing() { hangUp?.(); }

/** Picks a code and listens for a phone. If another TV is already using it, that one says so and this one picks again.
 * @param {(gameCode: string) => void} join
 * @param {() => void} showCode  called each time a code is picked */
export function startPairing(join, showCode) {
  stopPairing();
  tvCode = String(1000 + randomBelow(9000));
  setTvCode(tvCode);
  const mine = tvCode; const topic = TV_TOPIC + mine;
  let isOver = false;
  const clients = RELAYS.map(address => {
    const client = mqtt.connect(address, RELAY_OPTIONS); const say = message => client.publish(topic, JSON.stringify({ id: TV_ID, ...message }));
    client.on('connect', () => client.subscribe(topic, () => { if (!isOver) say({ new: 1 }); }));
    client.on('error', () => {});
    client.on('message', (_, data) => {
      if (isOver || data.length > 500 || tvCode !== mine) return;
      let message;
      try { message = JSON.parse(data.toString()); } catch { return; }
      if (!message || message.id === TV_ID) return;
      if (message.new) say({ taken: message.id });
      else if (message.taken === TV_ID) startPairing(join, showCode);
      else if (readGameCode(message.join)) join(readGameCode(message.join));
    });
    return client;
  });
  hangUp = () => {
    isOver = true;
    hangUp = null;
    setTimeout(() => clients.forEach(client => client.end(true)), 300);
  };
  showCode();
}
