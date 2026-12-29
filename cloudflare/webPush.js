// Sending one notification to one phone. The phone's browser company passes it on (Google for Chrome, Apple for iPhones), so it's
// locked with the phone's own key first and they can't read it. The steps are set by the Web Push standards (RFC 8291 and 8292).
import { fromBase64Url } from './signIn.js';

const CONTACT = 'https://ibrahimharoon03.github.io/Outworded/';
const ALLOWED =
  /^(fcm\.googleapis\.com|web\.push\.apple\.com|([a-z0-9-]+\.)+(push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com))$/;
const CURVE = { name: 'ECDH', namedCurve: 'P-256' };
const SIGNING = { name: 'ECDSA', namedCurve: 'P-256' };
const PASS_LASTS = 12 * 3600;
const RECORD_SIZE = 4096;

const bytes = text => new TextEncoder().encode(text);
const join = (...parts) => {
  const all = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
};
const toBase64Url = data =>
  btoa(String.fromCharCode(...new Uint8Array(data)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

/** Only the browser companies' own addresses, so this can't be used to reach anywhere else. */
export function isPushAddress(address) {
  try {
    const { protocol, hostname, port } = new URL(address);
    return protocol === 'https:' && !port && ALLOWED.test(hostname);
  } catch {
    return false;
  }
}

/** The pair of keys that shows a notification really comes from Outworded. Made once, and never leaves Cloudflare. */
export async function makeKeys() {
  const pair = await crypto.subtle.generateKey(SIGNING, true, ['sign', 'verify']);
  return {
    privateKey: await crypto.subtle.exportKey('jwk', pair.privateKey),
    publicKey: toBase64Url(await crypto.subtle.exportKey('raw', pair.publicKey)),
  };
}

async function makePass(address, { privateKey, publicKey }) {
  const claims = { aud: new URL(address).origin, exp: Math.floor(Date.now() / 1000) + PASS_LASTS, sub: CONTACT };
  const text = [{ typ: 'JWT', alg: 'ES256' }, claims].map(part => toBase64Url(bytes(JSON.stringify(part)))).join('.');
  const key = await crypto.subtle.importKey('jwk', privateKey, SIGNING, false, ['sign']);
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, bytes(text));
  return `vapid t=${text}.${toBase64Url(signature)}, k=${publicKey}`;
}

async function stretch(salt, secret, info, length) {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

async function lock(message, { p256dh, auth }) {
  const phoneKey = fromBase64Url(p256dh);
  const pair = await crypto.subtle.generateKey(CURVE, true, ['deriveBits']);
  const ourKey = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const theirs = await crypto.subtle.importKey('raw', phoneKey, CURVE, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirs }, pair.privateKey, 256));
  const secret = await stretch(fromBase64Url(auth), shared, join(bytes('WebPush: info\0'), phoneKey, ourKey), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const contentKey = await stretch(salt, secret, bytes('Content-Encoding: aes128gcm\0'), 16);
  const iv = await stretch(salt, secret, bytes('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', contentKey, 'AES-GCM', false, ['encrypt']);
  const locked = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, join(bytes(message), new Uint8Array([2])));
  const size = new Uint8Array(4);
  new DataView(size.buffer).setUint32(0, RECORD_SIZE);
  return join(salt, size, new Uint8Array([ourKey.length]), ourKey, new Uint8Array(locked));
}

/** Sends it. `lasts` is how many seconds it may wait for a phone that's off. Gives 'sent', 'gone' or 'failed'. */
export async function push(phone, message, { lasts, isUrgent, keys }) {
  try {
    const reply = await fetch(phone.endpoint, {
      method: 'POST',
      headers: {
        authorization: await makePass(phone.endpoint, keys),
        'content-encoding': 'aes128gcm',
        'content-type': 'application/octet-stream',
        ttl: String(lasts),
        urgency: isUrgent ? 'high' : 'normal',
      },
      body: await lock(JSON.stringify(message), phone),
    });
    if (reply.status === 404 || reply.status === 410) return 'gone';
    return reply.ok ? 'sent' : 'failed';
  } catch {
    return 'failed';
  }
}
