// Runs the notification sender on this computer with a pretend Google and pretend phones, and unlocks what the phones get.
//   npm i --no-save miniflare@4 http_ece && node cloudflare/test.mjs
import { build } from 'esbuild';
import * as ece from 'http_ece';
import { Miniflare } from 'miniflare';
import crypto from 'node:crypto';

let failed = 0;
const is = (what, got, want) => {
  const isRight = JSON.stringify(got) === JSON.stringify(want);
  if (!isRight) failed++;
  console.log(isRight ? 'ok    ' : 'FAILED', what, isRight ? '' : JSON.stringify({ got, want }));
};

const google = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const stranger = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const names = {};
const received = [];
let gone = '';
async function outside(request) {
  const url = new URL(request.url);
  if (url.hostname === 'www.googleapis.com') {
    return Response.json({ keys: [{ ...google.publicKey.export({ format: 'jwk' }), kid: 'k1' }] });
  }
  if (url.hostname === 'firestore.googleapis.com') {
    const uid = names[url.pathname.split('/').at(-1)];
    return uid ? Response.json({ fields: { uid: { stringValue: uid } } }) : new Response('', { status: 404 });
  }
  const phone = phones[url.pathname.slice(1)];
  if (gone === phone.name) return new Response('', { status: 410 });
  const body = Buffer.from(await request.arrayBuffer());
  const text = ece.decrypt(body, { version: 'aes128gcm', privateKey: phone.ecdh, authSecret: phone.auth });
  received.push({
    phone: phone.name,
    ...JSON.parse(text),
    ttl: request.headers.get('ttl'),
    pass: request.headers.get('authorization'),
  });
  return new Response('', { status: 201 });
}

const { outputFiles } = await build({
  entryPoints: ['cloudflare/worker.js'],
  bundle: true,
  format: 'esm',
  external: ['cloudflare:workers'],
  write: false,
});
const mf = new Miniflare({
  modules: true,
  script: outputFiles[0].text,
  compatibilityDate: '2025-10-01',
  durableObjects: { STORE: { className: 'Store', useSQLite: true }, WALLET: { className: 'Wallet', useSQLite: true } },
  outboundService: outside,
});

const part = value => Buffer.from(JSON.stringify(value)).toString('base64url');
function signIn(uid, changes = {}, key = google.privateKey) {
  const project = 'outworded-3f5c5';
  const claims = {
    iss: `https://securetoken.google.com/${project}`,
    aud: project,
    sub: uid,
    exp: Date.now() / 1000 + 3600,
    ...changes,
  };
  const text = `${part({ alg: 'RS256', kid: 'k1' })}.${part(claims)}`;
  return `${text}.${crypto.sign('sha256', Buffer.from(text), key).toString('base64url')}`;
}
const account = name => name.padEnd(28, 'x');
const phones = {};
function phone(name) {
  const ecdh = crypto.createECDH('prime256v1');
  return (phones[name] = { name, p256dh: ecdh.generateKeys('base64url'), auth: crypto.randomBytes(16), ecdh });
}
const say = async (who, action, body, token = signIn(account(who))) => {
  const reply = await mf.dispatchFetch(`https://x/${action}`, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { authorization: `Bearer ${token}` },
  });
  return reply.status === 200 ? (await reply.json()).done : reply.status;
};
const took = () => received.splice(0).sort((a, b) => a.phone.localeCompare(b.phone));
const zoneWhereItIs = hour => {
  const ahead = (hour - new Date().getUTCHours() + 24) % 24;
  return ahead <= 12 ? `Etc/GMT${ahead ? `-${ahead}` : ''}` : `Etc/GMT+${24 - ahead}`;
};
const dayIn = zone => new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(new Date());
const list = (name, friends, more = {}) =>
  say(name, 'phone', {
    endpoint: `https://fcm.googleapis.com/${name}`,
    p256dh: phones[name].p256dh,
    auth: phones[name].auth.toString('base64url'),
    zone: 'Europe/London',
    wants: { invites: true, requests: true, reminder: false, scores: false },
    friends: Object.fromEntries(friends.map(friend => [account(friend), friend])),
    ...more,
  });

for (const name of ['Ib', 'Sam', 'Zoe']) names[name.toLowerCase()] = account(phone(name).name);
const key = async () => (await (await mf.dispatchFetch('https://x/key')).json()).key;
const [firstKey, secondKey] = await Promise.all([key(), key()]);
is('one key for everyone', [firstKey === secondKey, firstKey.length], [true, 87]);

is('no sign-in', await say('Ib', 'phone', {}, ''), 401);
is('signed by someone else', await say('Ib', 'phone', {}, signIn(account('Ib'), {}, stranger.privateKey)), 401);
is('run out', await say('Ib', 'phone', {}, signIn(account('Ib'), { exp: 5 })), 401);
is('for another app', await say('Ib', 'phone', {}, signIn(account('Ib'), { aud: 'other' })), 401);
is('phone saved', await list('Sam', ['Ib']), true);
is('an address that isn’t a phone’s', await list('Ib', [], { endpoint: 'https://example.com/x' }), false);
is('no such time zone', await list('Ib', [], { zone: 'Moon/Crater' }), false);

is('invite', await say('Ib', 'invite', { to: account('Sam'), code: 'BCDFG', about: 'Classic, 4 × 4' }), true);
const [invite] = took();
is(
  'what it says',
  [invite.phone, invite.title, invite.body, invite.open, invite.ttl],
  ['Sam', 'Ib wants to play', 'Classic, 4 × 4. Tap to join.', '#BCDFG', '60'],
);
const [head, claims, signature] = invite.pass.match(/t=([^,]+)/)[1].split('.');
const raw = Buffer.from(firstKey, 'base64url');
const jwk = {
  kty: 'EC',
  crv: 'P-256',
  x: raw.subarray(1, 33).toString('base64url'),
  y: raw.subarray(33).toString('base64url'),
};
is(
  'its pass is really ours',
  crypto.verify(
    'sha256',
    Buffer.from(`${head}.${claims}`),
    { key: crypto.createPublicKey({ key: jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' },
    Buffer.from(signature, 'base64url'),
  ),
  true,
);
is('and for Google', JSON.parse(Buffer.from(claims, 'base64url')).aud, 'https://fcm.googleapis.com');
is('again straight away', await say('Ib', 'invite', { to: account('Sam'), code: 'BCDFG' }), false);
is('invite from someone who isn’t a friend', await say('Zoe', 'invite', { to: account('Sam'), code: 'BCDFG' }), false);

is('friend request', await say('Zoe', 'request', { to: account('Sam'), name: 'Zoe' }), true);
is(
  'it says who',
  took().map(x => x.body),
  ['Zoe wants to be your friend.'],
);
is('twice', await say('Zoe', 'request', { to: account('Sam'), name: 'Zoe' }), false);
await list('Ib', ['Sam']);
is(
  'pretending to be Sam',
  [await say('Zoe', 'request', { to: account('Ib'), name: 'Sam' }), took()[0].body],
  [true, 'Someone wants to be your friend.'],
);

const noon = zoneWhereItIs(12);
const day = dayIn(noon);
const yesterday = new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);
const wants = { invites: false, requests: false, reminder: true, scores: true };
await list('Sam', ['Ib', 'Zoe'], { zone: noon, wants, day: yesterday, streak: 5 });
await list('Zoe', ['Sam', 'Ib'], { zone: zoneWhereItIs(11), wants });
is('invites switched off', await say('Ib', 'invite', { to: account('Sam'), code: 'BCDFG' }), false);
const remind = async () => (await mf.getWorker()).scheduled({ cron: '*/15 * * * *' });
await remind();
is(
  'reminder at 12, but not where it’s 11',
  took().map(x => [x.phone, x.body]),
  [['Sam', 'Keep your 5 day streak going.']],
);
await remind();
is('only once', took(), []);

is('a friend finishes the daily', await say('Ib', 'finished', { day, streak: 1 }), true);
is(
  'friends hear',
  took()
    .filter(x => x.phone === 'Sam')
    .map(x => [x.title, x.body, x.open]),
  [['Ib finished today’s challenge', 'Play yours to see how they did.', '?open=daily']],
);
is('twice', await say('Ib', 'finished', { day, streak: 1 }), false);
await list('Zoe', ['Sam', 'Ib'], { zone: noon, wants, day, streak: 1 });
is(
  'finishing still counts after the phone has been saved with that day',
  await say('Zoe', 'finished', { day, streak: 1 }),
  true,
);
took();
await remind();
is('no reminder for someone who’s played', took(), []);
is('a day that isn’t near', await say('Zoe', 'finished', { day: '2030-01-01', streak: 1 }), false);

await list('Sam', ['Ib', 'Zoe']);
gone = 'Sam';
await new Promise(then => setTimeout(then, 8500));
await say('Ib', 'invite', { to: account('Sam'), code: 'BCDFG' });
gone = '';
await new Promise(then => setTimeout(then, 8500));
is('a phone that’s gone is forgotten', await say('Ib', 'invite', { to: account('Sam'), code: 'BCDFG' }), false);
await list('Sam', ['Ib']);
await say('Zoe', 'forget', { endpoint: 'https://fcm.googleapis.com/Sam' });
await new Promise(then => setTimeout(then, 8500));
is('someone else can’t forget your phone', await say('Ib', 'invite', { to: account('Sam'), code: 'BCDFG' }), true);
took();
await say('Sam', 'forget', { endpoint: 'https://fcm.googleapis.com/Sam' });
await new Promise(then => setTimeout(then, 8500));
is('but you can', await say('Ib', 'invite', { to: account('Sam'), code: 'BCDFG' }), false);

// ---------- coins ----------
const ask = async (who, action, body) => {
  const headers = { authorization: `Bearer ${signIn(account(who))}` };
  const reply = await mf.dispatchFetch(`https://x/${action}`, { method: 'POST', body: JSON.stringify(body), headers });
  const { coins, owned, bought } = await reply.json();
  return bought === undefined ? [coins, owned] : [coins, owned, bought];
};
const now = new Date().toISOString().slice(0, 10);
is('everyone starts from 0, whatever their level', await ask('Ib', 'coins', { events: [], level: 23 }), [0, []]);
is(
  'a round with 15 words, and a win',
  await ask('Ib', 'coins', { events: ['round:BCDFG-1:15', 'win:BCDFG-1'], level: 23 }),
  [18, []],
);
is('the same again', await ask('Ib', 'coins', { events: ['round:BCDFG-1:15', 'win:BCDFG-1'], level: 23 }), [18, []]);
is(
  'a win without its round, and nonsense',
  await ask('Ib', 'coins', { events: ['win:BCDFG-2', 'coins:999', 5, null, 'daily:2030-01-01'], level: 'x' }),
  [18, []],
);
is('today’s daily with 9 words, once', await ask('Ib', 'coins', { events: [`daily:${now}:9`, `daily:${now}:9`] }), [
  38,
  [],
]);
is('up a level', await ask('Ib', 'coins', { events: [], level: 24 }), [68, []]);
is('a lower level, from a phone that’s behind', await ask('Ib', 'coins', { events: [], level: 3 }), [68, []]);
is('not enough to buy', await ask('Ib', 'buy', { item: 'wood' }), [68, [], false]);
is(
  'sixty rounds a day at most',
  await ask('Ib', 'coins', { events: Array.from({ length: 60 }, (_, n) => `round:BCDFH-${n}:10`) }),
  [363, []],
);
is('buy', await ask('Ib', 'buy', { item: 'wood' }), [163, ['wood'], true]);
is('buy it twice', await ask('Ib', 'buy', { item: 'wood' }), [163, ['wood'], true]);
is('something that isn’t for sale', await ask('Ib', 'buy', { item: 'toString' }), [163, ['wood'], false]);
is('someone else’s is separate', await ask('Zoe', 'coins', {}), [0, []]);
await ask('Ib', 'forget', { endpoint: 'x' });
is('signing out keeps them', await ask('Ib', 'coins', {}), [163, ['wood']]);
await ask('Ib', 'forgetAll', {});
is('deleting the account doesn’t', await ask('Ib', 'coins', {}), [0, []]);

const { buy, earn, keepBothWays, newWallet, payBack, refundGone } = await import('./ledger.js');
const lines = { ...newWallet(), coins: 2000 };
is(
  'an animated line comes with the still one',
  [buy(lines, 'laser+'), lines.coins, lines.owned],
  [true, 1200, ['laser', 'laser+']],
);
is('or it’s the rest of the price', [buy(lines, 'dotted'), buy(lines, 'dotted+'), lines.coins], [true, true, 400]);
is(
  'others have no animated one',
  [buy(lines, 'rope+'), buy(lines, 'tank+'), buy(lines, 'wood+'), buy(lines, '+')],
  [false, false, false, false],
);
const early = { ...newWallet(), keptBothWays: false, owned: ['wood', 'laser', 'rope'] };
keepBothWays(early);
is('early buyers keep both', early.owned, ['wood', 'laser', 'rope', 'laser+']);
const low = { ...newWallet(), coins: 5000, level: 29 };
is(
  'an animated border needs its level',
  [buy(low, 'border-30'), buy({ ...low, owned: [], level: 30 }, 'border-30')],
  [false, true],
);
const jazz = { ...newWallet(), coins: 5, owned: ['jazz', 'wood'] };
refundGone(jazz);
refundGone(jazz);
is('coins back for something that’s gone, once', [jazz.coins, jazz.owned], [805, ['wood']]);
const listener = { ...newWallet(), coins: 0, owned: ['fiddle', 'synthduo', 'synth', 'islandrising', 'wood'] };
refundGone(listener);
refundGone(listener);
is('coins back for music, once', [listener.coins, listener.owned], [200 + 400 + 800 + 1500, ['wood']]);
is('it can’t be bought', [buy(listener, 'fiddle'), listener.coins], [false, 2900]);
const paid = {
  ...newWallet(),
  paidBack: false,
  coins: 10,
  owned: ['wood', 'fireworks', 'rainbow', 'rainbow+', 'grandmaster', 'dotted', 'laser', 'border-30'],
};
refundGone(paid);
payBack(paid);
payBack(paid);
is(
  'the difference back for what’s cheaper now, once, and all of it for Grandmaster',
  [paid.coins, paid.owned.includes('grandmaster')],
  [10 + 100 + 400 + 800 + 50, false],
);
const packs = { ...newWallet(), coins: 5000, owned: ['k4'] };
is(
  'a pack is 20% off what they don’t have, once',
  [buy(packs, 'pack-knights'), packs.coins, packs.owned.length],
  [true, 2280, 10],
);
is(
  'again',
  [buy(packs, 'pack-knights'), buy(packs, 'pack-assassins'), packs.coins, packs.owned.length],
  [true, false, 2280, 10],
);
const { cleanName } = await import('./text.js');
is('rude names in notifications', ['BigDick', 'Sam', 'Ishita', ''].map(cleanName), [
  'Someone',
  'Sam',
  'Ishita',
  'Someone',
]);
const achiever = newWallet();
const claimed = ['double-digits', 'double-digits', 'first-win', 'x', 'curator'].map(id => `achievement:${id}`);
earn(achiever, claimed, 5, '2026-12-30');
earn(achiever, claimed, 5, '2027-03-30');
is('coins from achievements, once each', [achiever.coins, achiever.achievements], [1100, ['double-digits', 'curator']]);
is('achievement rewards aren’t for sale', buy({ ...newWallet(), coins: 9000, level: 99 }, 'border-angel'), false);
const words = { ...newWallet(), level: 5 };
earn(words, ['round:BCDFG-1:9999', 'round:BCDFG-1:5', 'round:BCDFG-2', 'round:BCDFG-3:0'], 5, '2026-12-30');
is('200 words at most, once a round, and 5 coins for a round from before words counted', words.coins, 105);
const wallet = newWallet();
for (let day = 1; day <= 15; day++) {
  const date = `2026-12-${String(day).padStart(2, '0')}`;
  earn(wallet, [`daily:${date}`], 5, date);
}
is('fifteen days in a row has two streak bonuses', wallet.coins, 15 * 15 + 2 * 50);

await mf.dispose();
console.log(failed ? `${failed} FAILED` : 'all right');
process.exit(failed ? 1 : 0);
