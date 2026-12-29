// Checks a Firebase sign-in: a token signed by Google that says which account it belongs to and when it runs out.
const PROJECT = 'outworded-3f5c5';
const GOOGLE_KEYS = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const KEYS_LAST = 3600000;

let keys = [];
let loadedAt = 0;
async function googleKey(id) {
  const find = () => keys.find(({ kid }) => kid === id);
  const age = Date.now() - loadedAt;
  if (age > KEYS_LAST || (!find() && age > 60000)) {
    const reply = await fetch(GOOGLE_KEYS);
    if (reply.ok) {
      keys = (await reply.json()).keys;
      loadedAt = Date.now();
    }
  }
  return find();
}

export const fromBase64Url = text =>
  Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), letter => letter.charCodeAt(0));
const readPart = part => JSON.parse(new TextDecoder().decode(fromBase64Url(part)));

/** Gives the account's id, or '' if the sign-in isn't a good one. */
export async function checkSignIn(token) {
  try {
    const [header, claims, signature] = token.split('.');
    const { alg, kid } = readPart(header);
    if (alg !== 'RS256') return '';
    const { iss, aud, sub, exp } = readPart(claims);
    const isOurs = aud === PROJECT && iss === `https://securetoken.google.com/${PROJECT}`;
    if (!isOurs || typeof sub !== 'string' || !sub || !(exp > Date.now() / 1000)) return '';
    const key = await googleKey(kid);
    if (!key) return '';
    const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const { kty, n, e } = key;
    const publicKey = await crypto.subtle.importKey('jwk', { kty, n, e }, algorithm, false, ['verify']);
    const signed = new TextEncoder().encode(`${header}.${claims}`);
    return (await crypto.subtle.verify(algorithm, publicKey, fromBase64Url(signature), signed)) ? sub : '';
  } catch {
    return '';
  }
}
