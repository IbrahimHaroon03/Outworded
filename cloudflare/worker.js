// Sends notifications to phones that don't have Outworded open, and looks after coins. It runs on Cloudflare; everything else
// about accounts stays in Firebase. Each request comes with the Firebase sign-in of whoever is sending it, which is checked here before anything happens.
import { checkSignIn } from './signIn.js';
import { cleanName } from './text.js';
export { Store } from './store.js';
export { Wallet } from './wallet.js';

const SITE = 'https://ibrahimharoon03.github.io';
const NAMES = 'https://firestore.googleapis.com/v1/projects/outworded-3f5c5/databases/(default)/documents/codes/';
const BIGGEST_REQUEST = 50000;
const HEADERS = {
  'access-control-allow-origin': SITE,
  'access-control-allow-headers': 'authorization, content-type',
  'access-control-max-age': '86400',
};

const answer = (body, status = 200) => Response.json(body, { status, headers: HEADERS });
const isAccount = id => typeof id === 'string' && /^[A-Za-z0-9]{20,40}$/.test(id);

const actions = {
  phone: (store, me, body) => store.savePhone(me, body),
  forget: (store, me, { endpoint }) => store.forgetPhone(me, String(endpoint)),
  forgetAll: async (store, me, body, wallet) => {
    await wallet.forget();
    return store.forgetAccount(me);
  },
  coins: (store, me, { events, level }, wallet) => wallet.earn(events, level),
  buy: (store, me, { item }, wallet) => wallet.buy(item),
  invite: (store, me, { to, code, about }) => isAccount(to) && store.invite(me, to, String(code), String(about || '')),
  request: async (store, me, { to, name }) => isAccount(to) && store.request(me, to, await provenName(me, name)),
  finished: (store, me, { day, streak }) => store.finished(me, String(day), streak),
};

/** A stranger sees this name, so it has to be the username this account really has. */
async function provenName(account, name) {
  const clean = cleanName(name);
  const reply = await fetch(NAMES + encodeURIComponent(clean.toLowerCase()));
  const owner = reply.ok ? (await reply.json()).fields?.uid?.stringValue : '';
  return owner === account ? clean : 'Someone';
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: HEADERS });
    const store = env.STORE.get(env.STORE.idFromName('everyone'));
    const action = new URL(request.url).pathname.slice(1);
    if (request.method === 'GET') {
      return action === 'key' ? answer({ key: await store.publicKey() }) : answer({ outworded: 'ready' });
    }
    if (request.method !== 'POST' || !Object.hasOwn(actions, action)) return answer({ error: 'not found' }, 404);
    const me = await checkSignIn(request.headers.get('authorization')?.replace('Bearer ', ''));
    if (!me) return answer({ error: 'sign in first' }, 401);
    let body;
    try {
      const text = await request.text();
      if (text.length > BIGGEST_REQUEST) return answer({ error: 'too big' }, 413);
      body = JSON.parse(text);
    } catch {}
    if (!body || typeof body !== 'object') return answer({ error: 'not understood' }, 400);
    const wallet = env.WALLET.get(env.WALLET.idFromName(me));
    const result = await actions[action](store, me, body, wallet);
    return answer({ done: !!result, ...(typeof result === 'object' ? result : {}) });
  },

  async scheduled(event, env) {
    await env.STORE.get(env.STORE.idFromName('everyone')).remindPlayers();
  },
};
