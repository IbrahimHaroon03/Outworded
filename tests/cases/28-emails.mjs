// Emails and Google: new accounts, the ones made before emails were needed, and forgotten passwords.
import { saved } from '../lib/players.mjs';
const AT = '@outworded-3f5c5.firebaseapp.com';
const UID = 'oldplayerxxxxxxxxxxxxxxxxxxx';
const FRIEND = 'friendxxxxxxxxxxxxxxxxxxxxxx';
const round = { i: 2, s: 40, n: 4, ln: { 6: 1, 5: 2, 4: 1 }, w: ['planet', 'plane', 'plant', 'lane'], solo: 0, dy: 0, p: 3, won: 1, pos: 1, tie: 0 };
const old = { hist: { 'BCDFG-1': round, 'BCDFG-2': round }, best: { '4-2-3': { s: 30, n: 12 } }, ttl: 'nightowl' };

const isCovered = p => p.sees('#mailpage');
const heading = p => p.text('#mailpage h1, #mailpage h2');
const stored = (t, uid) => JSON.parse(t.world.db.docs[`users/${uid}`]?.d || '{}');
const openAccount = async p => (await p.sees('#acform')) || p.tap('#nav [data-t=account]'); // the bar hides while typing
async function make(t, p, name, email, password = 'password1') {
  await openAccount(p);
  await p.tap('#tnew');
  await p.fill('#acmail', email);
  await p.fill('#acname', name);
  await p.fill('#acpass', password);
  await p.fill('#acpass2', password);
  await p.tap('#acgo');
  await t.pass(3500);
}
async function signIn(t, p, login, password = 'password1') {
  await openAccount(p);
  await p.tap('#tin');
  await p.fill('#acmail', login);
  await p.fill('#acpass', password);
  await p.tap('#acgo');
  await t.pass(3500);
}
/** Someone who made their account with only a username, on a phone that's signed in. */
async function existing(t, i = 0, name = 'Ibrahim') {
  const { users, docs } = t.world.db;
  const email = name.toLowerCase() + AT;
  users[email] ||= { email, pw: 'password1', uid: UID };
  docs[`codes/${name.toLowerCase()}`] ||= { uid: UID, name };
  docs[`users/${UID}`] ||= { name, code: name.toLowerCase(), fm: 1, sent: {}, d: JSON.stringify(old) };
  docs[`users/${UID}/friends/${FRIEND}`] ||= { name: 'Zoe' };
  const p = await t.phone(name + i, { saved: saved(i, {}, { ...structuredClone(old), uid: UID, email, fcode: name.toLowerCase(), name }) });
  await p.page.evaluate(v => localStorage.setItem('stub-user', v), JSON.stringify({ uid: UID, email }));
  await p.reload();
  await t.pass(4000);
  return p;
}
const openProfile = async (t, p) => { if (!(await p.sees('#acwho'))) { await p.tap('#nav [data-t=account]'); await t.pass(300); } };
const google = (p, email) => p.page.evaluate(e => (window.__google = e), email);
/** Everything they had is still there. */
async function checkKept(t, p) {
  const now = await p.saved_();
  t.check.is('same account', now.uid, UID);
  t.check.is('name', now.name, 'Ibrahim');
  t.check.is('rounds', Object.keys(now.hist).length, 2);
  t.check.is('high score', now.best['4-2-3'].s, 30);
  t.check.is('title', now.ttl, 'nightowl');
  t.check.is('friend', t.world.db.docs[`users/${UID}/friends/${FRIEND}`]?.name, 'Zoe');
  t.check.is('username', t.world.db.docs['codes/ibrahim'].uid, UID);
  t.check.that('online too', Object.keys(stored(t, UID).hist || {}).length === 2);
}

export default {
  'New accounts with an email': async t => {
    const { db } = t.world;
    db.set.checksEmail = true;
    const p = await t.phone('Ib', { saved: saved(0, {}, { ...structuredClone(old), name: '' }) });
    await t.step('MAIL-01', 'Open Create account', 'Google, email, username and two passwords', async () => { await p.tap('#nav [data-t=account]'); await p.tap('#tnew'); t.check.that('google', await p.sees('#acgoogle')); t.check.that('username', await p.sees('#acname')); t.check.is('private', await p.text('#mailhint'), 'Other players can’t see this.'); }, { picture: true });
    await t.step('MAIL-02', 'Type something that isn’t an email', 'Says so', async () => { for (const bad of ['', 'ibrahim', 'ib@mail', 'a b@mail.com', `ib${AT}`]) { await p.fill('#acmail', bad); await p.tap('#acgo'); t.check.has(bad || 'empty', await p.text('#acerr'), 'Type your email.'); } });
    await t.step('MAIL-03', 'Make an account', 'A link is sent and the game is covered', async () => { await make(t, p, 'Ibrahim', ' Ibrahim@Mail.com '); t.check.that('covered', await isCovered(p)); t.check.is('heading', await heading(p), 'Check your email'); t.check.has('address', await p.text('#mailpage'), 'ibrahim@mail.com'); t.check.is('sent', db.mails.map(m => [m.kind, m.email]), [['confirm', 'ibrahim@mail.com']]); }, { picture: true });
    await t.step('MAIL-04', 'Try to get past it: back, Escape and reopening', 'Still covered', async () => { await p.page.evaluate(() => history.back()); await t.pass(300); t.check.that('back', await isCovered(p)); await p.press('Escape'); t.check.that('escape', await isCovered(p)); await p.reload(); t.check.that('at once', await isCovered(p)); await t.pass(4000); t.check.that('later', await isCovered(p)); t.check.that('can’t use the page behind', await p.page.evaluate(() => document.querySelector('main').inert && document.getElementById('nav').inert)); });
    await t.step('MAIL-05', 'Tap Send it again', 'Another is sent', async () => { await p.tap('#mailpage .card .wide:nth-of-type(1)'); t.check.is('sent', db.mails.length, 2); t.check.is('button', await p.text('#mailpage .card .wide:nth-of-type(1)'), 'Sent again'); });
    await t.step('MAIL-06', 'Tap the link', 'The page moves on by itself and the stats are kept', async () => { db.tapLink(); await t.pass(4000); t.check.that('open', !(await isCovered(p))); t.check.is('rounds', Object.keys((await p.saved_()).hist).length, 2); await p.tap('#nav [data-t=account]'); t.check.is('name', await p.text('#acwho'), 'Ibrahim'); t.check.is('their email', await p.text('#acmail2'), 'ibrahim@mail.com'); }, { picture: true });
    await t.step('MAIL-07', 'Look at what other players can read', 'The email isn’t in it', async () => { t.check.is('username record', Object.keys(db.docs['codes/ibrahim']).sort(), ['name', 'uid']); t.check.that('nowhere online', !JSON.stringify(db.docs).includes('mail.com')); });
    await t.step('MAIL-08', 'Reopen', 'Not covered', async () => { await p.reload(); await t.pass(4000); t.check.that('open', !(await isCovered(p))); });
    const q = await t.phone('Sam', { saved: saved(1, {}, { name: '' }) });
    await t.step('MAIL-09', 'Someone else uses the same email', 'Turned down', async () => { await make(t, q, 'Sam', 'ibrahim@mail.com', 'different1'); t.check.is('message', await q.text('#acerr'), 'There’s already an account with that email. Sign in instead.'); await make(t, q, 'Sam', 'ibrahim@mail.com'); t.check.is('even with the same password', await q.text('#acerr'), 'There’s already an account with that email. Sign in instead.'); t.check.is('no account', (await q.saved_()).uid, ''); });
    await t.step('MAIL-10', 'Someone else uses the same username', 'Turned down, and no account is made', async () => { await make(t, q, 'IBRAHIM', 'sam@mail.com'); t.check.is('message', await q.text('#acerr'), 'That username is taken. Try another one.'); t.check.that('none made', !db.users['sam@mail.com']); });
    await t.step('MAIL-11', 'Type the wrong email, then tap Use a different email', 'The link goes to the new one, and the old one is free again', async () => { await make(t, q, 'Sam', 'smm@mail.com'); await q.tap('#mailpage .card .wide:nth-of-type(2)'); t.check.is('heading', await heading(q), 'Add your email'); await q.fill('#mailpage input[type=email]', 'sam@mail.com'); await q.fill('#mailpage input[type=password]', 'password1'); await q.tap('#mailpage .go'); t.check.has('waits', await q.text('#mailpage'), 'sam@mail.com'); db.tapLink(); await t.pass(4000); t.check.that('open', !(await isCovered(q))); t.check.is('old', Object.keys(db.users).includes('smm@mail.com'), false); t.check.is('name', (await q.saved_()).name, 'Sam'); });
    await t.step('MAIL-12', 'Sign out and back in with the email', 'Straight in', async () => { await q.tap('#nav [data-t=account]'); await q.tap('#acsignout'); await q.tap('#shb .end'); await t.pass(3000); await signIn(t, q, 'Sam@mail.com'); t.check.that('open', !(await isCovered(q))); t.check.is('name', await q.text('#acwho'), 'Sam'); });
  },
  'Making an account is interrupted': async t => {
    const { db } = t.world;
    db.set.checksEmail = true;
    db.set.badAddress = true;
    const p = await t.phone('Ib', { saved: saved(0, {}, { name: '' }) });
    await t.step('MAIL-20', 'Make an account where the email exists but never got a username', 'It carries on from there', async () => { db.users['ib@mail.com'] = { email: 'ib@mail.com', pw: 'password1', uid: UID }; await make(t, p, 'Ibrahim', 'ib@mail.com'); t.check.is('heading', await heading(p), 'Check your email'); t.check.is('username', db.docs['codes/ibrahim'].uid, UID); t.check.is('sent without the way back', db.mails.length, 1); });
    await t.step('MAIL-21', 'Sign out instead of waiting', 'Back to playing without an account', async () => { await p.tap('#mailpage > .link'); await p.tap('#shb .end'); await t.pass(3000); t.check.that('open', !(await isCovered(p))); t.check.is('no account', (await p.saved_()).uid, ''); });
    await t.step('MAIL-22', 'Sign in before confirming', 'Still has to confirm it', async () => { await signIn(t, p, 'ib@mail.com'); t.check.is('heading', await heading(p), 'Check your email'); db.tapLink(); await t.pass(4000); t.check.that('open', !(await isCovered(p))); });
    const q = await t.phone('Sam', { saved: saved(1, {}, { name: '' }) });
    await t.step('MAIL-23', 'Sign in to one that never got a username', 'Asks for one', async () => { db.users['s@mail.com'] = { email: 's@mail.com', pw: 'password1', uid: 'sxxxxxxxxxxxxxxxxxxxxxxxxxxx', verified: true }; await signIn(t, q, 's@mail.com'); t.check.that('asks', await q.sees('#acpick')); await q.fill('#acpickname', 'Ibrahim'); await q.tap('#acpickgo'); await t.pass(500); t.check.is('taken', await q.text('#acpickerr'), 'That username is taken. Try another one.'); await q.fill('#acpickname', 'Sam'); await q.tap('#acpickgo'); await t.pass(3500); t.check.is('in', await q.text('#acwho'), 'Sam'); });
  },
  'Google accounts': async t => {
    const { db } = t.world;
    db.set.checksEmail = true;
    const p = await t.phone('Ib', { saved: saved(0, {}, { ...structuredClone(old), name: '' }) });
    await t.step('MAIL-30', 'Tap Continue with Google, then close its window', 'Nothing happens', async () => { await p.tap('#nav [data-t=account]'); await p.tap('#acgoogle'); await t.pass(300); t.check.is('no message', await p.text('#acerr'), ''); t.check.that('form', await p.sees('#acform')); t.check.that('can tap again', await p.page.evaluate(() => !document.getElementById('acgoogle').disabled)); });
    await t.step('MAIL-31', 'Pick a Google account', 'Asks for a username only', async () => { await google(p, 'ib@gmail.com'); await p.tap('#acgoogle'); await t.pass(500); t.check.that('asks', await p.sees('#acpick')); t.check.that('form gone', !(await p.sees('#acform'))); t.check.is('who', await p.text('#acpickwho'), 'Signed in as ib@gmail.com'); t.check.is('nothing saved yet', (await p.saved_()).uid, ''); }, { picture: true });
    await t.step('MAIL-32', 'Cancel', 'The unfinished account goes', async () => { await p.tap('#acpickno'); await t.pass(300); t.check.that('form', await p.sees('#acform')); t.check.is('accounts', Object.keys(db.users).length, 0); });
    await t.step('MAIL-33', 'Do it again and pick a username', 'Straight in with no email to confirm, and the stats are kept', async () => { await p.tap('#acgoogle'); await t.pass(500); await p.fill('#acpickname', 'a b'); await p.tap('#acpickgo'); t.check.has('bad', await p.text('#acpickerr'), 'Pick a username'); await p.fill('#acpickname', 'Ibrahim'); await p.tap('#acpickgo'); await t.pass(3500); t.check.is('in', await p.text('#acwho'), 'Ibrahim'); t.check.that('open', !(await isCovered(p))); t.check.is('mails', db.mails.length, 0); t.check.is('rounds', Object.keys((await p.saved_()).hist).length, 2); t.check.is('username', db.docs['codes/ibrahim'].name, 'Ibrahim'); });
    await t.step('MAIL-34', 'Sign out and back in with Google', 'No username asked, and everything comes back', async () => { await p.tap('#acsignout'); await p.tap('#shb .end'); await t.pass(3000); await p.tap('#nav [data-t=account]'); await p.tap('#acgoogle'); await t.pass(3500); t.check.is('in', await p.text('#acwho'), 'Ibrahim'); t.check.is('rounds', Object.keys((await p.saved_()).hist).length, 2); });
    await t.step('MAIL-35', 'Delete the account', 'Google checks it’s them, with no password box', async () => { await p.tap('#acdel'); t.check.that('no box', !(await p.sees('#shb input'))); await google(p, ''); await p.tap('#shb .end'); await t.pass(500); t.check.that('still there', !!db.docs['codes/ibrahim']); await google(p, 'ib@gmail.com'); await p.tap('#shb .end'); await t.pass(2000); t.check.is('gone', Object.keys(db.docs).filter(k => !k.startsWith('daily')).length, 0); });
  },
  'Changing an email': async t => {
    const { db } = t.world;
    db.set.checksEmail = true;
    const p = await t.phone('Ib', { saved: saved(0, {}, { ...structuredClone(old), name: '' }) }), box = '#shb input[type=email]', pass = '#shb input[type=password], #shb .pw input';
    await make(t, p, 'Ibrahim', 'ib@mail.com'); db.tapLink(); await t.pass(5000); await openProfile(t, p);
    await t.step('SWAP-01', 'Tap Change email in Profile', 'It shows the email now, and asks for the new one and the password', async () => { await p.tap('#acmailch'); t.check.has('now', await p.text('#shb'), 'Your email now is ib@mail.com'); }, { picture: true });
    await t.step('SWAP-02', 'Send it empty, misspelt, the same, without a password and with the wrong one', 'Each says what’s wrong, and nothing is sent', async () => { const before = db.mails.length, says = async () => { await p.tap('#shb .go'); await t.pass(300); return p.text('#shb .wrong'); }; t.check.has('empty', await says(), 'doesn’t look like an email'); await p.fill(box, 'ib@mail'); t.check.has('misspelt', await says(), 'doesn’t look like an email'); await p.fill(box, 'IB@mail.com'); t.check.is('same', await says(), 'That’s already your email.'); await p.fill(box, 'new@mail.com'); t.check.has('no password', await says(), 'Type your password too'); await p.fill(pass, 'wrongpass'); t.check.is('wrong', await says(), 'That password isn’t right.'); t.check.is('sent', db.mails.length, before); });
    await t.step('SWAP-03', 'Type the right password', 'A link goes to the new one. The old one still works, and the game isn’t covered', async () => { await p.fill(pass, 'password1'); await p.tap('#shb .go'); await t.pass(500); t.check.has('says', await p.text('#shb'), 'We’ve sent a link to new@mail.com'); t.check.is('sent', [db.mails.at(-1).kind, db.mails.at(-1).email], ['change', 'new@mail.com']); await t.pass(7000); t.check.is('still', (await p.saved_()).mail ?? (await p.text('#acmail2')), 'ib@mail.com'); t.check.that('open', !(await isCovered(p))); }, { picture: true });
    await t.step('SWAP-04', 'Close it and tap Change email again', 'It remembers the link that was sent', async () => { await p.tap('#shb button:text-is("Close")'); await t.pass(500); await p.tap('#acmailch'); await t.pass(200); t.check.has('says', await p.text('#shb'), 'We’ve sent a link to new@mail.com'); });
    await t.step('SWAP-05', 'Tap the link', 'The panel says it’s changed, and they’re still signed in with everything the same', async () => { db.tapLink(); await t.pass(5000); t.check.has('says', await p.text('#shb'), 'Your email is now new@mail.com'); await p.tap('#shb button'); await t.pass(500); t.check.is('profile', await p.text('#acmail2'), 'new@mail.com'); t.check.that('open', !(await isCovered(p))); t.check.is('rounds', Object.keys((await p.saved_()).hist).length, 2); }, { picture: true });
    await t.step('SWAP-06', 'Ask to change it, close the app, tap the link and open the app again', 'It asks for the password, with the new email filled in', async () => { await p.tap('#acmailch'); await p.fill(box, 'third@mail.com'); await p.fill(pass, 'password1'); await p.tap('#shb .go'); await t.pass(500); db.tapLink(); await p.reload(); await t.pass(6000); t.check.is('heading', await heading(p), 'Sign in again'); t.check.is('filled in', await p.page.inputValue('#mp-username'), 'third@mail.com'); await p.fill('#mailpage input[type=password]', 'password1'); await p.tap('#mailpage .go'); await t.pass(4000); t.check.that('open', !(await isCovered(p))); t.check.is('rounds', Object.keys((await p.saved_()).hist).length, 2); }, { picture: true });
    await t.step('SWAP-07', 'Ask to change it, then use a different email instead', 'The form again, and a link to the one after', async () => { await openProfile(t, p); await p.tap('#acmailch'); await p.fill(box, 'wrnog@mail.com'); await p.fill(pass, 'password1'); await p.tap('#shb .go'); await t.pass(500); await p.tap('#shb button >> nth=0'); t.check.that('form', await p.sees(box)); await p.fill(box, 'right@mail.com'); await p.fill(pass, 'password1'); await p.tap('#shb .go'); await t.pass(500); db.tapLink(); await t.pass(5000); t.check.is('profile', await p.text('#acmail2'), 'right@mail.com'); await p.tap('#shb button'); });
  },
  'Changing from a Google account': async t => {
    const { db } = t.world;
    db.set.checksEmail = true;
    const q = await t.phone('Goo', { saved: saved(1, {}, { ...structuredClone(old), name: '' }), emails: true }), tap = text => q.tap(`#shb button:has-text("${text}")`), says = () => q.text('#shb');
    await openAccount(q); await google(q, 'goo@gmail.com'); await q.tap('#acgoogle'); await t.pass(500); await q.fill('#acpickname', 'Goo'); await q.tap('#acpickgo'); await t.pass(3500); await openProfile(t, q);
    const { uid } = await q.saved_(), same = async () => { const now = await q.saved_(); t.check.is('same account', [now.uid, now.fcode, Object.keys(now.hist).length], [uid, 'goo', 2]); t.check.that('open', !(await isCovered(q))); };
    await t.step('SWAP-10', 'Tap Change email', 'It says which Google account it is, and gives two choices', async () => { await q.tap('#acmailch'); await t.pass(200); t.check.has('now', await says(), 'You sign in with Google as goo@gmail.com'); }, { picture: true });
    await t.step('SWAP-11', 'Tap Use a different Google account', 'It checks it’s them first', async () => { await tap('Use a different Google'); t.check.has('says', await says(), 'First, let’s check it’s you. Pick goo@gmail.com'); }, { picture: true });
    await t.step('SWAP-12', 'Close Google’s page, then pick the wrong one', 'It doesn’t go on', async () => { await google(q, ''); await tap('Continue'); await t.pass(300); t.check.has('still', await says(), 'First'); db.users['x@gmail.com'] = { email: 'x@gmail.com', google: 'x@gmail.com', uid: FRIEND, verified: true }; await google(q, 'x@gmail.com'); await tap('Continue'); await t.pass(300); t.check.has('says', await q.text('#shb .wrong'), 'That’s a different Google account'); });
    await t.step('SWAP-13', 'Pick the right one, then the same one again, then one with its own account', 'The next step, then each is turned down', async () => { await google(q, 'goo@gmail.com'); await tap('Continue'); await t.pass(300); t.check.has('next', await says(), 'Now pick the Google account'); await tap('Continue'); await t.pass(300); t.check.has('same', await q.text('#shb .wrong'), 'the one you already use'); await google(q, 'x@gmail.com'); await tap('Continue'); await t.pass(300); t.check.has('taken', await q.text('#shb .wrong'), 'already has an Outworded account'); await same(); }, { picture: true });
    await t.step('SWAP-14', 'Pick a new one before the script has been updated', 'It says it didn’t work, and nothing’s left behind', async () => { t.world.emailsAreOld = true; await google(q, 'new@gmail.com'); await tap('Continue'); await t.pass(500); t.check.has('says', await q.text('#shb .wrong'), 'nothing’s changed'); t.check.that('no stray', !db.users['new@gmail.com']); t.world.emailsAreOld = false; await same(); });
    await t.step('SWAP-15', 'Pick it again', 'It’s swapped, and they’re still in the same account', async () => { await tap('Continue'); await t.pass(500); t.check.has('says', await says(), 'You now sign in with Google as new@gmail.com'); t.check.is('accounts', Object.keys(db.users).sort(), ['new@gmail.com', 'x@gmail.com']); await tap('OK'); await t.pass(500); t.check.is('profile', await q.text('#acmail2'), 'new@gmail.com'); await same(); }, { picture: true });
    await t.step('SWAP-16', 'Reopen, sign out, and sign in with the new one', 'The same account', async () => { await q.reload(); await t.pass(4000); await same(); await openProfile(t, q); await q.tap('#acsignout'); await q.tap('#shb .end'); await t.pass(3000); await openAccount(q); await google(q, 'new@gmail.com'); await q.tap('#acgoogle'); await t.pass(3500); await same(); });
    const box = '#shb input[type=email]', pass = '#shb .pw input';
    await t.step('SWAP-17', 'Tap Use another email, with a short password', 'It asks for a longer one', async () => { await openProfile(t, q); await q.tap('#acmailch'); await t.pass(200); await tap('Use another email'); await q.fill(box, 'goo@mail.com'); await q.fill(pass, 'short'); await q.tap('#shb .go'); await t.pass(300); t.check.has('says', await q.text('#shb .wrong'), 'at least 8 characters'); }, { picture: true });
    await t.step('SWAP-18', 'Choose a longer one', 'A link is sent, and Google still works until it’s tapped', async () => { await q.fill(pass, 'password1'); await q.tap('#shb .go'); await t.pass(500); t.check.has('says', await says(), 'We’ve sent a link to goo@mail.com'); t.check.has('until', await says(), 'you still sign in with Google'); t.check.is('sent', [db.mails.at(-1).kind, db.mails.at(-1).email], ['change', 'goo@mail.com']); await same(); }, { picture: true });
    await t.step('SWAP-19', 'Tap the link', 'The new email is in use, and the Google account has gone', async () => { db.tapLink(); await t.pass(5000); t.check.has('says', await says(), 'Your email is now goo@mail.com'); t.check.is('google', db.users['goo@mail.com'].google, undefined); await tap('OK'); await t.pass(500); t.check.is('profile', await q.text('#acmail2'), 'goo@mail.com'); await same(); }, { picture: true });
    await t.step('SWAP-20', 'Tap Change email again', 'The ordinary form, with a password', async () => { await q.tap('#acmailch'); await t.pass(200); t.check.has('says', await says(), 'Your email now is goo@mail.com'); await tap('Cancel'); await t.pass(500); });
  },
  'Changing from Google on an account from before emails': async t => {
    const { db } = t.world;
    db.set.checksEmail = true;
    const p = await existing(t), tap = text => p.tap(`#shb button:has-text("${text}")`);
    await google(p, 'ib@gmail.com'); await p.tap('#mailpage .google'); await t.pass(3000);
    await t.step('SWAP-21', 'Use another email, close the app, tap the link and sign in with it', 'Everything’s the same, and the Google account has gone', async () => { await openProfile(t, p); await p.tap('#acmailch'); await t.pass(200); await tap('Use another email'); await p.fill('#shb input[type=email]', 'real@mail.com'); await p.fill('#shb .pw input', 'password2'); await p.tap('#shb .go'); await t.pass(500); db.tapLink(); await p.reload(); await t.pass(6000); t.check.is('heading', await heading(p), 'Sign in again'); await p.fill('#mailpage input[type=password]', 'password2'); await p.tap('#mailpage .go'); await t.pass(4000); t.check.that('open', !(await isCovered(p))); await checkKept(t, p); t.check.is('google', db.users['real@mail.com'].google, undefined); });
  },
  'Accounts from before emails': async t => {
    const { db } = t.world;
    db.set.checksEmail = true;
    const p = await existing(t);
    await t.step('MAIL-40', 'Open the game', 'Covered until they add an email', async () => { t.check.is('heading', await heading(p), 'Add your email'); await checkKept(t, p); }, { picture: true });
    await t.step('MAIL-41', 'Send it empty, misspelt and with the wrong password', 'Each says what’s wrong', async () => { const message = () => p.text('#mailpage .wrong'); await p.tap('#mailpage .go'); t.check.has('empty', await message(), 'doesn’t look like an email'); await p.fill('#mailpage input[type=email]', 'ib@mail.com'); await p.tap('#mailpage .go'); t.check.has('no password', await message(), 'Type your password too'); await p.fill('#mailpage input[type=password]', 'wrong'); await p.tap('#mailpage .go'); t.check.is('wrong', await message(), 'That password isn’t right.'); t.check.is('none sent', db.mails.length, 0); });
    await t.step('MAIL-42', 'Type a made-up email and the right password', 'Still covered until the link is tapped, even after reopening', async () => { await p.fill('#mailpage input[type=password]', 'password1'); await p.tap('#mailpage .go'); t.check.is('heading', await heading(p), 'Check your email'); await t.pass(10000); t.check.that('covered', await isCovered(p)); await p.reload(); await t.pass(5000); t.check.is('reopened', await heading(p), 'Check your email'); }, { picture: true });
    await t.step('MAIL-43', 'Use a different email and tap its link', 'Straight back in with everything the same', async () => { await p.tap('#mailpage .card .wide:nth-of-type(2)'); await p.fill('#mailpage input[type=email]', 'real@mail.com'); await p.fill('#mailpage input[type=password]', 'password1'); await p.tap('#mailpage .go'); db.tapLink(); await t.pass(5000); t.check.that('open', !(await isCovered(p))); await checkKept(t, p); t.check.is('email', (await p.saved_()).email, 'real@mail.com'); });
    await t.step('MAIL-44', 'Play on', 'New stats still save', async () => { await t.pass(4000); await p.tap('#nav [data-t=account]'); await p.tap('#acsync').catch(() => {}); await t.pass(3000); t.check.has('saved', await p.text('#acsync'), 'Stats saved'); });
    await t.step('MAIL-45', 'Sign in with the old username', 'Says to use the email', async () => { await p.tap('#acsignout'); await p.tap('#shb .end'); await t.pass(3000); await signIn(t, p, 'Ibrahim'); t.check.has('message', await p.text('#acerr'), 'If you’ve added an email, sign in with that.'); await signIn(t, p, 'real@mail.com'); await checkKept(t, p); });
  },
  'Accounts from before emails, in other ways': async t => {
    const { db } = t.world;
    db.set.checksEmail = true;
    const p = await existing(t), q = await existing(t, 1);
    await t.step('MAIL-50', 'Close the game before tapping the link, then open it again', 'Only has to sign in with the new email', async () => { await p.fill('#mailpage input[type=email]', 'real@mail.com'); await p.fill('#mailpage input[type=password]', 'password1'); await p.tap('#mailpage .go'); await p.reload(); db.tapLink(); await t.pass(6000); t.check.is('heading', await heading(p), 'Email confirmed'); await checkKept(t, p); }, { picture: true });
    await t.step('MAIL-51', 'Type the password', 'Back in with everything the same', async () => { await p.fill('#mailpage input[type=password]', 'password1'); await p.tap('#mailpage .go'); await t.pass(4000); t.check.that('open', !(await isCovered(p))); await checkKept(t, p); });
    await t.step('MAIL-52', 'Look at their other phone', 'It asks them to sign in again', async () => { await q.reload(); await t.pass(5000); t.check.is('heading', await heading(q), 'Sign in again'); await q.fill('#mailpage input[type=text]', 'real@mail.com'); await q.fill('#mailpage input[type=password]', 'password1'); await q.tap('#mailpage .go'); await t.pass(4000); t.check.that('open', !(await isCovered(q))); await checkKept(t, q); }, { picture: true });
    const r = await existing(t, 2, 'Ibrahim');
    await t.step('MAIL-53', 'On a third, use a Google account that isn’t theirs', 'Turned down, and no stray account is left', async () => { const before = Object.keys(db.users).length; await google(r, 'other@gmail.com'); await r.tap('#mailpage .google'); await t.pass(1000); t.check.has('message', await r.text('#mailpage .wrong'), 'isn’t an Outworded account yet'); t.check.is('accounts', Object.keys(db.users).length, before); });
    await t.step('MAIL-54', 'Play without an account', 'Open, with the stats still on the phone', async () => { await r.tap('#mailpage > .link'); await t.pass(1000); t.check.that('open', !(await isCovered(r))); const now = await r.saved_(); t.check.is('no account', now.uid, ''); t.check.is('rounds', Object.keys(now.hist).length, 2); });
  },
  'Accounts from before emails, with Google': async t => {
    const { db } = t.world;
    db.set.checksEmail = true;
    const p = await existing(t);
    await t.step('MAIL-60', 'Tap Continue with Google with one that has its own account', 'Turned down', async () => { db.users['x@gmail.com'] = { email: 'x@gmail.com', google: 'x@gmail.com', uid: FRIEND, verified: true }; await google(p, 'x@gmail.com'); await p.tap('#mailpage .google'); await t.pass(300); t.check.has('message', await p.text('#mailpage .wrong'), 'already has an Outworded account'); });
    await t.step('MAIL-61', 'Pick their own', 'Straight in, without a password, with everything the same', async () => { await google(p, 'ib@gmail.com'); await p.tap('#mailpage .google'); await t.pass(3000); t.check.that('open', !(await isCovered(p))); await checkKept(t, p); });
    await t.step('MAIL-62', 'Reopen, then sign out and in with Google, then with the username', 'Each works', async () => { await p.reload(); await t.pass(4000); t.check.that('open', !(await isCovered(p))); const out = async () => { await p.tap('#nav [data-t=account]'); await p.tap('#acsignout'); await p.tap('#shb .end'); await t.pass(3000); }; await out(); await p.tap('#nav [data-t=account]'); await google(p, 'ib@gmail.com'); await p.tap('#acgoogle'); await t.pass(3500); await checkKept(t, p); await out(); await signIn(t, p, 'Ibrahim'); t.check.that('still open', !(await isCovered(p))); await checkKept(t, p); });
  },
  'When accounts can’t be checked': async t => {
    const { db } = t.world;
    db.set.checksEmail = true;
    db.set.down = true;
    const p = await existing(t);
    await t.step('MAIL-70', 'Open the game with no internet', 'Not covered, as it can’t tell', async () => { t.check.that('open', !(await isCovered(p))); await checkKept2(t, p); });
    await t.step('MAIL-71', 'Open it again with internet', 'Covered', async () => { db.set.down = false; await p.reload(); await t.pass(3000); t.check.is('heading', await heading(p), 'Add your email'); });
    await t.step('MAIL-72', 'Open it with no internet after that', 'Still covered', async () => { db.set.down = true; await p.reload(); await t.pass(3000); t.check.is('heading', await heading(p), 'Add your email'); db.set.down = false; });
    const q = await t.phone('Guest', { saved: saved(1) });
    await t.step('MAIL-73', 'Play without an account', 'Never covered', async () => { await t.pass(4000); t.check.that('open', !(await isCovered(q))); await q.tap('#create'); await t.pass(500); t.check.that('lobby', await q.sees('#lcode')); });
  },
  'Forgotten passwords': async t => {
    const { db } = t.world;
    db.set.checksEmail = true;
    const p = await t.phone('Ib', { saved: saved(0, {}, { ...structuredClone(old), name: '' }) });
    await make(t, p, 'Ibrahim', 'ib@mail.com');
    db.tapLink();
    await t.pass(4000);
    const q = await t.phone('Ib2', { saved: saved(1, {}, { name: '' }) });
    await t.step('MAIL-80', 'Tap Forgot your password? and send the link', 'It goes to their email', async () => { await q.tap('#nav [data-t=account]'); await q.tap('#tin'); await q.fill('#acmail', 'ib@mail.com'); await q.tap('#acforgot'); t.check.is('filled in', await q.page.inputValue('#shb input'), 'ib@mail.com'); await q.tap('#shb .go'); t.check.has('sent', await q.text('#shb'), 'we’ve sent it a link'); t.check.is('mail', db.mails.at(-1).kind, 'reset'); await q.tap('#shb button'); }, { picture: true });
    await t.step('MAIL-81', 'Send one to an email with no account', 'Says the same, and sends nothing', async () => { const before = db.mails.length; await q.tap('#acforgot'); await q.fill('#shb input', 'who@mail.com'); await q.tap('#shb .go'); t.check.has('same words', await q.text('#shb'), 'If there’s an account'); t.check.is('none', db.mails.length, before); await q.tap('#shb button'); });
    await t.step('MAIL-82', 'Choose a new password and sign in with it', 'In, with the stats', async () => { db.tapLink('newpassword'); await signIn(t, q, 'ib@mail.com'); t.check.is('old one fails', await q.text('#acerr'), 'That email or password isn’t right.'); await signIn(t, q, 'ib@mail.com', 'newpassword'); t.check.is('in', await q.text('#acwho'), 'Ibrahim'); t.check.is('rounds', Object.keys((await q.saved_()).hist).length, 2); });
  },
};
async function checkKept2(t, p) {
  const now = await p.saved_();
  t.check.is('same account', now.uid, UID);
  t.check.is('rounds', Object.keys(now.hist).length, 2);
}
