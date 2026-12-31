import { saved, startRound, findWords, endRound, untilPodium } from '../lib/players.mjs';
const IBRAHIM = 'uOy48gNjRBVNq6nEVEkVK6gxU2p1', FRIEND = 'friendxxxxxxxxxxxxxxxxxxxxxx', OTHER = 'someoneelsexxxxxxxxxxxxxxxxx', AT = '@outworded-3f5c5.firebaseapp.com';
const round = { i: 2, s: 40, n: 4, ln: { 6: 1, 5: 2, 4: 1 }, w: ['planet', 'plane', 'plant', 'lane'], solo: 0, dy: 0, p: 3, won: 1, pos: 1, tie: 0 };
const old = { hist: { 'BCDFG-1': round, 'BCDFG-2': round }, best: { '4-2-3': { s: 30, n: 12 } }, kwon: { 'BCDFG-1': 1 }, days: { '2026-01-02': { s: 9, n: 1, w: ['plane'], done: 1 } } };
function account(t, uid, name) {
  const { users, docs } = t.world.db;
  users[name.toLowerCase() + AT] = { email: name.toLowerCase() + AT, pw: 'password1', uid };
  Object.assign(docs, { [`codes/${name.toLowerCase()}`]: { uid, name }, [`users/${uid}`]: { name, code: name.toLowerCase(), fm: 1, sent: {}, d: JSON.stringify(old) }, [`users/${uid}/friends/${FRIEND}`]: { name: 'Zoe' }, [`users/${uid}/stats/all`]: { d: '{"n":2}' }, [`daily/2026-01-02/scores/${uid}`]: { name, s: 9, n: 1, w: ['plane'] } });
}
const signIn = async (t, p, name) => { await p.tap('#nav [data-t=account]'); await p.tap('#tin'); await p.fill('#acname', name); await p.fill('#acpass', 'password1'); await p.tap('#acgo'); await t.pass(3500); };
const signedIn = (i, uid, name, more = {}) => ({ ...saved(i, {}, { ...structuredClone(old), uid, email: name.toLowerCase() + AT, fcode: name.toLowerCase(), name, ...more }) });
const stub = (uid, name) => p => p.page.evaluate(v => localStorage.setItem('stub-user', v), JSON.stringify({ uid, email: name.toLowerCase() + AT }));
const online = (t, uid) => { const { look, rwd, rwn, sen, ...d } = JSON.parse(t.world.db.docs[`users/${uid}`].d); return Object.values(d).reduce((n, x) => n + Object.keys(x).length, 0); };
const onPhone = p => p.page.evaluate(() => { const s = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /^rattle/.test(k)))); return ['hist', 'best', 'kwon', 'days'].reduce((n, k) => n + Object.keys(s[k] || {}).length, 0); });
export default {
  'Starting the test accounts’ stats again': async t => {
    account(t, IBRAHIM, 'Ibrahim'); account(t, OTHER, 'Someone');
    const p = await t.phone('Ib', { saved: signedIn(0, IBRAHIM, 'Ibrahim') }), q = await t.phone('Ib2', { saved: signedIn(1, IBRAHIM, 'Ibrahim') }), o = await t.phone('Other', { saved: signedIn(2, OTHER, 'Someone') });
    for (const [phone, uid, name] of [[p, IBRAHIM, 'Ibrahim'], [q, IBRAHIM, 'Ibrahim'], [o, OTHER, 'Someone']]) await stub(uid, name)(phone);
    await t.step('RESET-01', 'Reopen the app on the test account', 'Its stats are gone from the phone and online, and friends are kept', async () => { await p.reload(); await t.pass(4000); await p.tap('#nav [data-t=stats]'); await t.pass(4000); t.check.is('phone', await onPhone(p), 0); t.check.is('online', online(t, IBRAHIM), 0); t.check.that('page', await p.sees('#nostats')); t.check.is('friends see', JSON.parse(t.world.db.docs[`users/${IBRAHIM}/stats/all`].d).n, 0); t.check.that('daily score gone', !t.world.db.docs[`daily/2026-01-02/scores/${IBRAHIM}`]); t.check.that('friend kept', !!t.world.db.docs[`users/${IBRAHIM}/friends/${FRIEND}`]); });
    await t.step('RESET-02', 'Open it on a second phone that still has the old stats', 'They don’t come back', async () => { await q.reload(); await t.pass(4000); await q.tap('#nav [data-t=account]'); await t.pass(4000); t.check.is('phone', await onPhone(q), 0); t.check.is('online', online(t, IBRAHIM), 0); });
    await t.step('RESET-03', 'Play a round, then reopen the app twice', 'The new round is counted and kept', async () => { await p.tap('#nav [data-t=home]'); await p.tap('#create'); await t.pass(300); const code = (await p.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, ''); const z = await t.phone('Zoe', { saved: saved(3), at: '#' + code }); await t.pass(2500); await startRound(t, p); await findWords(t, [p, z], [[0, 1], [2]]); await endRound(t, p); await untilPodium(t, p); await t.pass(4000); for (let i = 0; i < 2; i++) { await p.reload(); await t.pass(4000); } t.check.is('rounds online', Object.keys(JSON.parse(t.world.db.docs[`users/${IBRAHIM}`].d).hist).length, 1); });
    await t.step('RESET-04', 'Open someone else’s account', 'Their stats are untouched', async () => { await o.reload(); await t.pass(4000); await o.tap('#nav [data-t=account]'); await t.pass(4000); t.check.is('online', online(t, OTHER), 5); t.check.that('no mark', !t.world.db.docs[`users/${OTHER}`].r0); });
  },
  'Signing in to a test account on a new phone': async t => {
    account(t, IBRAHIM, 'Ibrahim');
    const p = await t.phone('Ib', { saved: saved(0) });
    await t.step('RESET-05', 'Sign in', 'The old stats aren’t brought back', async () => { await signIn(t, p, 'Ibrahim'); t.check.is('online', online(t, IBRAHIM), 0); t.check.is('marked', t.world.db.docs[`users/${IBRAHIM}`].r0, 1); });
    await t.step('RESET-06', 'Change the username away and back', 'Not cleared a second time', async () => { t.check.is('name', await p.text('#acwho'), 'Ibrahim'); for (const name of ['Ibby', 'Ibrahim']) { await p.tap('#acren'); await p.fill('#shb input', name); await p.press('Enter'); await t.pass(3500); } t.check.is('still marked', t.world.db.docs[`users/${IBRAHIM}`].r0, 1); });
  },
};
