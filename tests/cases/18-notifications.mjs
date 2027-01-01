import { saved } from '../lib/players.mjs';

const make = async (t, p, name) => {
  await p.tap('#nav [data-t=account]');
  await p.fill('#acmail', `${name.toLowerCase()}@mail.com`);  await p.fill('#acname', name);
  await p.fill('#acpass', 'password1');
  await p.fill('#acpass2', 'password1');
  await p.tap('#acgo');
  await t.pass(3500);
};
const phone = (t, name, i, push = {}, set = {}, at = '') => t.phone(name, { saved: saved(i, set, { name: '' }), push: { phone: name, ...push }, at });
const took = (t, what) => (t.world.pushed || []).splice(0).filter(([kind]) => (what ? kind === what : kind !== 'coins'));
const on = '#account .nots';

export default {
  'Turning notifications on': async t => {
    const p = await phone(t, 'Ib', 0);
    await t.step('NOTE-01', 'Open Profile without an account', 'No Notifications in My settings', async () => { await p.tap('#nav [data-t=account]'); t.check.that('hidden', !(await p.sees(on))); });
    await t.step('NOTE-02', 'Create an account', 'One button, and no switches yet', async () => { await make(t, p, 'Ibrahim'); t.check.is('button', await p.text(`${on} .wide`), 'Turn on notifications'); t.check.that('no switches', !(await p.sees(`${on} .nsw`))); }, { picture: true });
    await t.step('NOTE-03', 'Tap it while Cloudflare can’t be reached', 'Says it didn’t work, and it stays off', async () => { t.world.pushDown = true; await p.tap(`${on} .wide`); await t.pass(300); t.world.pushDown = false; t.check.has('says', await p.text(`${on} p`), 'That didn’t work.'); t.check.is('off', (await p.saved_()).ntf, 0); });
    await t.step('NOTE-04', 'Tap it again', 'Four switches, with only Friends’ daily scores off, and the phone is listed', async () => { await p.tap(`${on} .wide`); await t.pass(300); await p.page.evaluate(() => document.querySelector('#account .nots').scrollIntoView({ block: 'center' })); t.check.is('switches', await p.texts(`${on} .sw > div:first-child`), ['Game invites', 'Friend requests', 'Daily challenge reminder At 12 pm, if you haven’t played', 'Friends’ daily scores When a friend finishes']); const [[, , body]] = took(t, 'phone'); t.check.is('wants', body.wants, { invites: true, requests: true, reminder: true, scores: false }); t.check.is('zone', body.zone, 'Europe/London'); }, { picture: true });
    await t.step('NOTE-05', 'Turn Daily challenge reminder off and Friends’ daily scores on', 'Cloudflare is told once', async () => { await p.tap('#account [data-k=nrm] [data-v="0"]'); await p.tap('#account [data-k=nsc] [data-v="1"]'); await t.pass(2000); const all = took(t, 'phone'); t.check.is('once', all.length, 1); t.check.is('wants', all[0][2].wants, { invites: true, requests: true, reminder: false, scores: true }); await t.pass(20000); t.check.is('nothing more', took(t, 'phone').length, 0); });
    await t.step('NOTE-06', 'Turn Do not disturb on', 'No invites by notification either', async () => { await p.tap('#account [data-k=dnd] [data-v="1"]'); await t.pass(2000); t.check.is('invites', took(t, 'phone')[0][2].wants.invites, false); });
    await t.step('NOTE-07', 'Sign out', 'This phone is forgotten', async () => { await p.tap('#acsignout'); await p.tap('#shb .end'); await t.pass(3000); t.check.is('forgotten', took(t, 'forget').map(x => x[2].endpoint), ['https://fcm.googleapis.com/Ib']); t.check.is('off', (await p.saved_()).ntf, 0); });
  },
  'When they can’t be turned on': async t => {
    const p = await phone(t, 'Ib', 0, { answer: 'denied' });
    await t.step('NOTE-10', 'Say no when the phone asks', 'Explains where to allow them', async () => { await make(t, p, 'Ibrahim'); await p.tap(`${on} .wide`); await t.pass(300); t.check.has('says', await p.text(`${on} p`), 'They’re blocked for Outworded in your phone’s settings.'); t.check.that('no button', !(await p.sees(`${on} .wide`))); }, { picture: true });
  },
  'What friends hear about': async t => {
    const p = await phone(t, 'Ib', 0), q = await phone(t, 'Sam', 1);
    await make(t, p, 'Ibrahim'); await make(t, q, 'Sam'); took(t);
    const mine = (await p.saved_()).uid, his = (await q.saved_()).uid;
    await t.step('NOTE-20', 'Send a friend request', 'Cloudflare is told', async () => { await p.tap('#nav [data-t=friends]'); await p.fill('#fin', 'Sam'); await p.tap('#addf button'); await t.pass(500); t.check.is('told', took(t), [['request', mine, { to: his, name: 'Ibrahim' }]]); });
    await q.tap('#nav [data-t=friends]'); await t.pass(3000); await q.tap('#freq .yes'); await t.pass(47000);
    await t.step('NOTE-21', 'Invite him while he has the app open', 'Only the app asks him', async () => { await p.tap('#nav [data-t=home]'); await p.tap('#create'); await t.pass(500); took(t); await p.tap('#invite'); await p.tap('.iv [aria-label="Invite Sam"]'); await t.pass(500); t.check.is('told', took(t), []); await q.settle(); await q.tap('.asked .off'); await t.pass(11000); });
    await t.step('NOTE-22', 'He puts his phone away, and gets invited again', 'He gets a notification with the game in it', async () => { await q.page.evaluate(() => window.__hide(true)); await t.pass(1000); await p.tap('.iv [aria-label="Invite Sam"]'); await t.pass(500); const [[kind, from, body]] = took(t); t.check.is('told', [kind, from, body.to, body.about], ['invite', mine, his, 'Classic, 4 × 4, 1 min, 3 rounds']); t.check.has('code', body.code, /^[A-Z]{5}$/); });
    await t.step('NOTE-23', 'He taps it', 'He goes into the lobby', async () => { const code = (await p.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, ''); await q.page.evaluate(() => window.__hide(false)); await q.page.evaluate(c => window.__tapNotification('#' + c), code); await t.pass(3000); t.check.that('lobby', await q.sees('#lobby')); t.check.has('list', (await p.texts('.iv'))[0], 'In the lobby'); }, { picture: true });
    await t.step('NOTE-24', 'Tap a friend request notification while in a lobby', 'It doesn’t pull him out', async () => { await q.page.evaluate(() => window.__tapNotification('?open=friends')); await t.pass(300); t.check.that('lobby', await q.sees('#lobby')); });
  },
  'Finishing the daily, and opening from a notification': async t => {
    const p = await phone(t, 'Ib', 0, {}, { solo: 4 });
    await make(t, p, 'Ibrahim'); await p.tap(`${on} .wide`); await t.pass(300); await p.tap('#nav [data-t=home]'); took(t);
    await t.step('NOTE-30', 'Finish today’s daily', 'Cloudflare hears once, with the streak', async () => { await p.tap('#create'); await t.pass(3600); await p.type((await p.words(t.dictionary)).slice(0, 2).map(x => x.w)); await p.tap('#finish'); await p.tap('#finish'); await t.pass(6000); t.check.is('told', took(t, 'finished').map(x => x[2]), [{ day: '2026-12-28', streak: 1 }]); });
    const q = await phone(t, 'Sam', 1, {}, {}, '?open=daily');
    await t.step('NOTE-31', 'Tap a daily reminder with the app closed', 'It opens on Home with Daily picked, and the address is tidied', async () => { t.check.is('daily', (await q.saved_()).set.solo, 4); t.check.that('home', await q.sees('#home')); t.check.is('address', await q.page.evaluate(() => location.search), ''); }, { picture: true });
    await t.step('NOTE-32', 'Tap one about friends with the app open', 'Friends opens', async () => { await q.page.evaluate(() => window.__tapNotification('?open=friends')); await t.pass(300); t.check.that('friends', await q.sees('#friends')); });
  },
  'Without a sender': async t => {
    const p = await t.phone('Ib', { saved: saved(0, {}, { name: '' }) });
    await t.step('NOTE-40', 'Use a version that has no address for Cloudflare', 'Nothing about notifications shows', async () => { await make(t, p, 'Ibrahim'); t.check.is('none', await p.count('.nots'), 0); });
  },
};
