// Tests google/emails.gs with stand-ins for Google's parts: node tests/emails-script.mjs
import fs from 'node:fs';
import vm from 'node:vm';

const mails = [];
const store = {};
const world = {}; // accounts, by their sign-in token
const asked = [];
let quota = 100;
let firebaseSays = ({ requestType }) => ({
  oobLink: `https://x.firebaseapp.com/__/auth/action?mode=z&oobCode=c%2Fd${requestType[0]}&apiKey=k`,
});
let refuses = () => false; // whether Firebase turns something down
/** What Firebase does for the project's owner. */
function asOwner(what, { localId, deleteProvider, email, linkProviderUserInfo }) {
  const find = id => Object.entries(world).find(([, user]) => user.localId === id);
  if (what === 'lookup') return { users: [find(localId[0])[1]] };
  const [sign, user] = find(localId);
  if (what === 'delete') return delete world[sign] && {};
  if (refuses(linkProviderUserInfo || {})) return { error: { message: 'NO' } };
  if (deleteProvider) user.providerUserInfo = user.providerUserInfo.filter(({ providerId }) => !deleteProvider.includes(providerId));
  if (email) user.email = email;
  if (linkProviderUserInfo) user.providerUserInfo.push(linkProviderUserInfo);
  return {};
}
const token = (name, signedIn = Date.now()) =>
  `h.${Buffer.from(JSON.stringify({ sub: name, auth_time: signedIn / 1000 })).toString('base64url')}.s`;
const shelf = prefix => ({
  get: key => store[prefix + key] ?? null,
  put: (key, value) => (store[prefix + key] = value),
  remove: key => delete store[prefix + key],
  getProperty: key => store[prefix + key] ?? null,
  setProperty: (key, value) => (store[prefix + key] = value),
  deleteProperty: key => delete store[prefix + key],
  getProperties: () =>
    Object.fromEntries(Object.entries(store).filter(([key]) => key.startsWith(prefix)).map(([key, v]) => [key.slice(prefix.length), v])),
});
const google = vm.createContext({
  console: { log() {}, error() {} },
  ContentService: { createTextOutput: text => text },
  Utilities: {
    DigestAlgorithm: {},
    computeDigest: (_, text) => text,
    base64Encode: text => `short ${text}`,
    base64DecodeWebSafe: text => Buffer.from(text, 'base64url'),
    newBlob: bytes => ({ getDataAsString: () => String(bytes) }),
  },
  ScriptApp: { getOAuthToken: () => 'oauth' },
  Session: { getEffectiveUser: () => ({ getEmail: () => 'me@gmail.com' }) },
  CacheService: { getScriptCache: () => shelf('cache ') },
  PropertiesService: { getScriptProperties: () => shelf('told ') },
  MailApp: { getRemainingDailyQuota: () => quota, sendEmail: mail => mails.push(mail) },
  UrlFetchApp: {
    fetch(address, { payload, headers }) {
      const details = JSON.parse(payload);
      let answer;
      if (address.includes(':sendOobCode')) {
        asked.push([address, headers, details]);
        answer = firebaseSays(details);
      } else if (headers) {
        answer = asOwner(address.split(':').at(-1), details);
      } else {
        const user = world[details.idToken];
        answer = user
          ? { users: [user] }
          : { error: { message: details.idToken === 'test' ? 'INVALID_ID_TOKEN' : 'USER_NOT_FOUND' } };
      }
      return { getContentText: () => JSON.stringify(answer) };
    },
  },
});
vm.runInContext(fs.readFileSync(new URL('../google/emails.gs', import.meta.url), 'utf8'), google);

let wrong = 0;
const is = (what, got, want) => {
  const isRight = JSON.stringify(got) === JSON.stringify(want);
  if (!isRight) wrong++;
  if (!isRight) console.log(`WRONG ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
};
const post = (action, details) => google.doPost({ postData: { contents: JSON.stringify({ action, ...details }) } });
const takeMails = () => mails.splice(0).map(({ to, subject }) => [to, subject]);
const now = Date.now();
const account = (name, more) => {
  const sign = token(name);
  world[sign] = {
    localId: name,
    email: `${name}@b.com`,
    emailVerified: true,
    createdAt: '5',
    passwordUpdatedAt: now - 5000,
    ...more,
  };
  return { token: sign };
};

// news
const ib = account('ib');
is('changed', post('changed', ib), 'yes');
is('only once', post('changed', ib), 'no');
is('sent', takeMails(), [['ib@b.com', 'Your Outworded password was changed']]);
is('new account', post('changed', account('new', { createdAt: String(now - 5200) })), 'no');
is('old change', post('changed', account('old', { passwordUpdatedAt: 99999999 })), 'no');
is('unverified', post('changed', account('un', { emailVerified: false })), 'no');
is('left too early', post('left', ib), 'no');
is('leaving', post('leaving', ib), 'yes');
is('not gone yet', post('left', ib), 'no');
delete world[ib.token];
is('left', post('left', ib), 'yes');
is('left once', post('left', ib), 'no');
const linked = account('linked', {
  emailVerified: false,
  providerUserInfo: [{ providerId: 'google.com', email: 'g@gmail.com' }],
});
post('leaving', linked);
delete world[linked.token];
post('left', linked);
is('deleted', takeMails(), [
  ['ib@b.com', 'Your Outworded account was deleted'],
  ['g@gmail.com', 'Your Outworded account was deleted'],
]);

// links
const sam = account('sam', { emailVerified: false });
is('verify', post('verify', { ...sam, isTest: true }), 'yes');
const [mail] = mails;
is(
  'its link',
  mail.body.split('\n').at(-1),
  'https://ibrahimharoon03.github.io/Outworded/email/?mode=verifyEmail&oobCode=c%2FdV&continueUrl=https%3A%2F%2Fibrahimharoon03.github.io%2FOutworded%2Ftest%2F',
);
is('the long link is hidden', mail.htmlBody.replace(/<[^>]*>/g, ' ').includes('http'), false);
is('asked with its own sign-in', [asked[0][1].Authorization, asked[0][2].returnOobLink], ['Bearer oauth', true]);
is('verify sent', takeMails(), [['sam@b.com', 'Verify your email for Outworded']]);
is('already verified', [post('verify', account('done')), mails.length], ['yes', 0]);
is('verify with a made-up sign-in', post('verify', { token: 'x' }), 'no');
is('add', post('add', { ...sam, email: 'new@b.com' }), 'yes');
is('add sent', takeMails(), [['new@b.com', 'Verify your email for Outworded']]);
const kim = account('kim', { passwordUpdatedAt: 5 });
store['told old email gone'] = JSON.stringify({ email: 'x@b.com', at: 5 });
is('change email', post('add', { ...kim, email: 'kim2@b.com' }), 'yes');
is('old notes go', 'told old email gone' in store, false);
is('link not tapped', post('changed', kim), 'no');
takeMails();
world[kim.token].email = 'kim2@b.com';
is('email changed', [post('changed', kim), post('changed', kim)], ['yes', 'no']);
is('the old address is told once', takeMails(), [['kim@b.com', 'Your Outworded email was changed']]);

// swapping a Google account
const withGoogle = (name, more) =>
  account(name, {
    email: `${name}@gmail.com`,
    createdAt: String(now - 3000),
    passwordUpdatedAt: undefined,
    providerUserInfo: [{ providerId: 'google.com', rawId: `id ${name}`, email: `${name}@gmail.com` }],
    ...more,
  }).token;
const googleNow = sign => [world[sign].email, ...world[sign].providerUserInfo.map(({ rawId }) => rawId)];
const ann = withGoogle('ann', { createdAt: '5' });
const swap = newToken => post('google', { token: ann, newToken });
is('one with its own account', swap(withGoogle('bob', { createdAt: '5' })), 'no');
is('the same one', swap(ann), 'no');
is('no second sign-in', swap(undefined), 'no');
is('untouched', googleNow(ann), ['ann@gmail.com', 'id ann']);
const long = token('long', now - 3600000);
world[long] = { ...world[ann], localId: 'long' };
is('long after signing in', post('google', { token: long, newToken: withGoogle('cat') }), 'no');
refuses = ({ rawId }) => rawId === 'id dan';
is('Firebase says no', swap(withGoogle('dan')), 'no');
is('put back', googleNow(ann), ['ann@gmail.com', 'id ann']);
refuses = () => false;
is('none sent', takeMails(), []);
const eve = withGoogle('eve');
is('swapped', swap(eve), 'yes');
is('has the new one', [googleNow(ann), eve in world], [['eve@gmail.com', 'id eve'], false]);
is('the old one is told', takeMails(), [['ann@gmail.com', 'Your Outworded email was changed']]);
const early = withGoogle('fay', { createdAt: '5', email: 'fay@outworded-3f5c5.firebaseapp.com', emailVerified: false });
is('an older account', post('google', { token: early, newToken: withGoogle('gus') }), 'yes');
is('keeps its username', googleNow(early), ['fay@outworded-3f5c5.firebaseapp.com', 'id gus']);
is('and is told', takeMails(), [['fay@gmail.com', 'Your Outworded email was changed']]);
const hal = withGoogle('hal', { createdAt: '5' });
post('add', { token: hal, email: 'hal@b.com' });
takeMails();
Object.assign(world[hal], { email: 'hal@b.com', passwordUpdatedAt: now });
is('leaving Google', [post('changed', { token: hal }), post('changed', { token: hal })], ['yes', 'no']);
is('one email', takeMails(), [['hal@gmail.com', 'Your Outworded email was changed']]);

const stale = token('stale', now - 3600000);
world[stale] = { localId: 'stale', email: 's@b.com' };
is('add long after signing in', post('add', { token: stale, email: 'new2@b.com' }), 'no');
is('add a bad address', post('add', { ...sam, email: 'a@b.com,z@b.com' }), 'no');
is('reset', post('reset', { email: 'ib@b.com' }), 'yes');
is('reset sent', takeMails(), [['ib@b.com', 'Choose a new Outworded password']]);
for (const answer of [{ error: { message: 'EMAIL_NOT_FOUND' } }, {}]) {
  firebaseSays = () => answer;
  is(
    'reset with no account says the same',
    [post('reset', { email: `who${JSON.stringify(answer).length}@b.com` }), mails.length],
    ['yes', 0],
  );
}
firebaseSays = () => ({ error: { message: 'PERMISSION_DENIED : no' } });
is('not allowed', post('reset', { email: 'p@b.com' }), 'no');
let isStopped = false;
try {
  google.tryIt();
} catch (problem) {
  isStopped = problem.message.includes('PERMISSION_DENIED');
}
is('tryIt says so', isStopped, true);
firebaseSays = () => ({ oobLink: 'https://x/?oobCode=c' });
is('six in an hour', [1, 2, 3, 4, 5, 6].map(() => post('reset', { email: 'many@b.com' })).at(-1), 'no');
is('five sent', takeMails().length, 5);
quota = 10;
is('nearly out for the day', post('reset', { email: 'late@b.com' }), 'no');
is(
  'odd',
  [post('constructor', ib), post('reset', {}), post('verify', {}), google.doPost({})],
  ['no', 'no', 'no', 'no'],
);
google.tryIt();
is('tryIt', mails.length, 5);
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(mails));
console.log(wrong ? `${wrong} wrong` : 'all right');
process.exit(wrong ? 1 : 0);
