// Tests google/emails.gs with stand-ins for Google's parts: node tests/emails-script.mjs
import fs from 'node:fs';
import vm from 'node:vm';
const mails = [],
  cache = {};
let world = {};
const c = vm.createContext({
  console,
  ContentService: { createTextOutput: x => x },
  Utilities: { DigestAlgorithm: {}, computeDigest: (a, t) => t, base64Encode: t => 'h' + t },
  Session: { getEffectiveUser: () => ({ getEmail: () => 'me' }) },
  CacheService: {
    getScriptCache: () => ({
      get: k => cache[k] ?? null,
      put: (k, v) => {
        cache[k] = v;
      },
      remove: k => {
        delete cache[k];
      },
    }),
  },
  PropertiesService: {
    getScriptProperties: () => ({
      getProperty: k => cache['p' + k] ?? null,
      setProperty: (k, v) => (cache['p' + k] = v),
    }),
  },
  MailApp: { sendEmail: m => mails.push(m) },
  UrlFetchApp: {
    fetch: (u, o) => {
      const t = JSON.parse(o.payload).idToken;
      const r = world[t];
      return {
        getContentText: () =>
          JSON.stringify(
            r ? { users: [r] } : { error: { message: t === 'test' ? 'INVALID_ID_TOKEN' : 'USER_NOT_FOUND' } },
          ),
      };
    },
  },
});
vm.runInContext(fs.readFileSync(new URL('../google/emails.gs', import.meta.url), 'utf8'), c);
const post = (action, token) => c.doPost({ postData: { contents: JSON.stringify({ action, token }) } });
const a = (n, x, y) => console.log(x === y ? 'ok' : 'BAD', n, x);
world.t = { localId: 'u', email: 'a@b.c', emailVerified: true, passwordUpdatedAt: Date.now() - 5000, createdAt: '5' };
a('changed', post('changed', 't'), 'yes');
a('twice', post('changed', 't'), 'no');
a('mails', mails.length, 1);
world.n = { ...world.t, localId: 'n', createdAt: String(Date.now() - 5200) };
a('new account', post('changed', 'n'), 'no');
world.o = { ...world.t, localId: 'o', passwordUpdatedAt: 1 };
a('old', post('changed', 'o'), 'no');
world.v = { ...world.t, localId: 'v', emailVerified: false };
a('unconfirmed', post('changed', 'v'), 'no');
a('left early', post('left', 't'), 'no');
a('leaving', post('leaving', 't'), 'yes');
a('not gone', post('left', 't'), 'no');
delete world.t;
a('left', post('left', 't'), 'yes');
a('again', post('left', 't'), 'no');
a('mails', mails.length, 2);
a('to', mails[1].to, 'a@b.c');
world.g = { localId: 'g', email: 'ib@x', providerUserInfo: [{ providerId: 'google.com', email: 'g@g' }] };
a('g', post('leaving', 'g'), 'yes');
delete world.g;
post('left', 'g');
a('gmail', mails.pop().to, 'g@g');
a('odd', post('constructor', 't'), 'no');
a('junk', c.doPost({}), 'no');
c.tryIt();
a('try', mails.length, 4);
