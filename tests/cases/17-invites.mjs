import { saved, startRound } from '../lib/players.mjs';

const make = async (t, p, name) => {
  await p.tap('#nav [data-t=account]');
  await p.fill('#acmail', `${name.toLowerCase()}@mail.com`);  await p.fill('#acname', name);
  await p.fill('#acpass', 'password1');
  await p.fill('#acpass2', 'password1');
  await p.tap('#acgo');
  await t.pass(3500);
  await p.tap('#nav [data-t=home]');
};
/** Accounts that are all friends with the first. */
const friends = async (t, names, set = {}) => {
  const phones = [];
  for (const [i, name] of names.entries()) {
    const p = await t.phone(name, { saved: saved(i, i ? {} : set, { name: '' }) });
    await make(t, p, name);
    phones.push(p);
  }
  const [me, ...others] = phones;
  const uid = async p => (await p.saved_()).uid;
  const mine = await uid(me);
  for (const [i, p] of others.entries()) {
    const theirs = await uid(p);
    t.world.db.docs[`users/${mine}/friends/${theirs}`] = { name: names[i + 1] };
    t.world.db.docs[`users/${theirs}/friends/${mine}`] = { name: names[0] };
  }
  for (const p of phones) {
    await p.tap('#nav [data-t=friends]');
    await t.pass(3000);
    await p.tap('#nav [data-t=home]');
  }
  return phones;
};
const rows = async p => (await p.texts('.iv')).map(x => x.slice(2)); // without the letter on the badge
const asking = async p => { await p.settle(); return p.sees('.asked'); };
const row = async (p, name) => (await rows(p)).find(x => x.includes(name));
const invite = (p, name) => p.tap(`.iv [aria-label="Invite ${name}"]`);
const title = p => p.text('#shh');

export default {
  'Inviting friends': async t => {
    const [a, b, c, d] = await friends(t, ['Ibrahim', 'Sam', 'Zoe', 'Maryam']);
    await t.step('INV-01', 'Create a lobby and tap Invite friends', 'Your friends, each Online, with Invite beside them, and Send a link instead', async () => { await a.tap('#create'); await t.pass(300); await a.tap('#invite'); await t.pass(700); t.check.is('rows', await rows(a), ['Maryam Online Invite', 'Sam Online Invite', 'Zoe Online Invite']); t.check.that('link', await a.sees('.sharelink')); }, { picture: true });
    await t.step('INV-02', 'Invite Sam', 'Sam’s phone asks if he wants to join, with the mode, settings and a bar going down, and no countdown', async () => { await invite(a, 'Sam'); await t.pass(500); t.check.is('title', await title(b), 'Ibrahim wants to play'); t.check.is('chips', await b.texts('.asked .chips span'), ['Classic', '4 × 4', '1 min', '3 rounds']); t.check.that('bar', await b.sees('.timeleft')); t.check.that('no numbers', !/\d:\d\d/.test(await b.text('#shb'))); t.check.has('waiting', await row(a, 'Sam'), /^Sam Waiting, (1:00|0:59) left Cancel$/); t.check.that('nobody else', !(await c.sees('#sheet'))); }, { picture: true });
    await t.step('INV-03', 'Sam taps Join', 'He’s in the lobby, and Ibrahim’s list says so', async () => { await b.tap('.asked .yes'); await t.pass(3000); t.check.that('lobby', await b.sees('#lobby')); t.check.is('list', await row(a, 'Sam'), 'Sam In the lobby'); }, { picture: true });
    await t.step('INV-04', 'Invite Zoe, close the list, and Zoe taps Not now', '“Zoe can’t play right now” at the top of Ibrahim’s phone for a few seconds', async () => { await invite(a, 'Zoe'); await t.pass(500); await a.press('Escape'); await t.pass(400); await c.tap('.asked .off'); await t.pass(300); t.check.has('notice', await a.text('#notice'), 'Zoe can’t play right now'); t.check.that('home', (await c.sees('#home')) && !(await asking(c))); await t.pass(4500); t.check.that('gone', !(await a.sees('#notice'))); }, { picture: true });
    await t.step('INV-05', 'Open the list again', 'Zoe’s answer is there, counting down to when she can be asked again, then Try again', async () => { await a.tap('#invite'); t.check.has('row', await row(a, 'Zoe'), /^Zoe Can’t play\. Ask again in [4-6]s$/); await t.pass(6000); t.check.is('after ten seconds', await row(a, 'Zoe'), 'Zoe Can’t play right now Try again'); });
    await t.step('INV-06', 'Sam, who isn’t the host, invites a friend', 'He can. Only Ibrahim is his friend, and he’s in the lobby', async () => { await b.tap('#invite'); t.check.is('row', await rows(b), ['Ibrahim In the lobby']); await b.press('Escape'); });
    await t.step('INV-07', 'Invite Maryam, who doesn’t answer for a minute', 'The question goes from her phone, and the list says No answer with Try again', async () => { await invite(a, 'Maryam'); await t.pass(30000); t.check.that('still asking', await asking(d)); const left = await d.page.evaluate(() => parseFloat(document.querySelector('.timeleft i').style.width)); t.check.that('the bar is about halfway', left > 45 && left < 55, left); await t.pass(31000); t.check.that('gone', !(await asking(d))); t.check.is('row', await row(a, 'Maryam'), 'Maryam No answer Try again'); }, { picture: true });
    await t.step('INV-08', 'Try again, then Cancel', 'It shows on her phone, then goes', async () => { await invite(a, 'Maryam'); await t.pass(500); t.check.that('asking', await asking(d)); await a.tap('.iv .off'); await t.pass(500); t.check.that('gone', !(await asking(d))); t.check.is('row', await row(a, 'Maryam'), 'Maryam Online Invite'); await t.pass(5000); t.check.that('stays away', !(await asking(d))); });
    await t.step('INV-09', 'Maryam taps the page behind the question instead of answering', 'That counts as Not now', async () => { await invite(a, 'Maryam'); await t.pass(500); await d.press('Escape'); await t.pass(1000); t.check.has('row', await row(a, 'Maryam'), /^Maryam Can’t play\. Ask again in \d+s$/); t.check.that('doesn’t come back', !(await asking(d))); });
    await t.step('INV-10', 'Invite someone whose phone has no connection for the first 20 seconds', 'They still get it', async () => { await t.pass(61000); await c.offline(true); await invite(a, 'Zoe'); await t.pass(20000); t.check.that('nothing yet', !(await asking(c))); await c.offline(false); await t.pass(6000); t.check.is('title', await title(c), 'Ibrahim wants to play'); await c.tap('.asked .yes'); await t.pass(3000); t.check.that('lobby', await c.sees('#lobby')); });
    await t.step('INV-11', 'Ibrahim leaves the lobby while an invite is waiting', 'The invite goes from the other phone', async () => { await invite(a, 'Maryam'); await t.pass(500); t.check.that('asking', await asking(d)); await a.press('Escape'); await a.tap('#leave'); await a.tap('#shb .who2'); await t.pass(1500); t.check.that('gone', !(await asking(d))); });
  },
  'Inviting someone who’s busy': async t => {
    const [a, b] = await friends(t, ['Ibrahim', 'Sam']);
    await t.step('INV-20', 'Invite Sam while he’s playing a Time challenge', 'He isn’t interrupted, and the list still says In a game, and that he’ll see it after', async () => { await b.tap('.ms [data-v="1"]'); await b.tap('#create'); await t.pass(3700); await a.tap('#create'); await t.pass(300); await a.tap('#invite'); await invite(a, 'Sam'); await t.pass(1000); t.check.that('not interrupted', !(await asking(b))); t.check.is('row', await row(a, 'Sam'), 'Sam In a game They’ll see your invite after'); await t.pass(6000); t.check.is('stays', await row(a, 'Sam'), 'Sam In a game They’ll see your invite after'); }, { picture: true });
    await t.step('INV-21', 'Sam finishes', 'Ibrahim’s open list goes back to Online with Invite', async () => { await b.tap('#finish'); await b.tap('#finish'); await t.pass(1500); t.check.is('row', await row(a, 'Sam'), 'Sam Online Invite'); }, { picture: true });
    await t.step('INV-22', 'Ibrahim invites him again', 'It shows over his score, and he can join', async () => { await invite(a, 'Sam'); await t.pass(1000); await b.tap('.asked .yes'); await t.pass(3000); t.check.that('lobby', await b.sees('#lobby')); await a.press('Escape'); await startRound(t, a); t.check.that('plays', await b.sees('#play')); });
  },
  'Missed invites, Do not disturb and who’s online': async t => {
    const [a, b, c] = await friends(t, ['Ibrahim', 'Sam', 'Zoe']);
    const line = async (p, name) => (await p.texts('#frl .fr')).map(x => x.slice(2).trim()).find(x => x.includes(name));
    await t.step('ON-01', 'Open Friends', 'Online beside each friend straight away', async () => { await a.tap('#nav [data-t=friends]'); t.check.has('Sam', await line(a, 'Sam'), /Lvl 1 ?\n?Online/); t.check.has('Zoe', await line(a, 'Zoe'), 'Online'); }, { picture: true });
    await t.step('ON-02', 'Sam starts a Time challenge and Zoe puts her phone away', 'In a game, and Offline, within a second', async () => { await b.tap('.ms [data-v="1"]'); await b.tap('#create'); await t.pass(3700); await c.page.evaluate(() => window.__hide(true)); await t.pass(1000); t.check.has('Sam', await line(a, 'Sam'), 'In a game'); t.check.has('Zoe', await line(a, 'Zoe'), 'Offline'); }, { picture: true });
    await t.step('ON-03', 'Invite Sam during his round, then close the list', 'Nothing on his phone yet', async () => { await a.tap('#nav [data-t=home]'); await a.tap('#create'); await t.pass(300); await a.tap('#invite'); await t.pass(700); t.check.is('row', await row(a, 'Sam'), 'Sam In a game Invite'); await invite(a, 'Sam'); await t.pass(2000); await a.press('Escape'); await t.pass(400); t.check.that('nothing', !(await b.sees('#notice')) && !(await asking(b))); });
    await t.step('ON-04', 'Sam finishes', '“Ibrahim invited you 1 min ago, while you were in a game” at the top, once', async () => { await t.pass(40000); t.check.that('still playing', await b.sees('#play')); await b.tap('#finish'); await b.tap('#finish'); await t.pass(1500); t.check.has('notice', await b.text('#notice'), /Ibrahim invited you just now, while you were in a game$/); t.check.has('the one who sent it hears too', await a.text('#notice'), /Sam has finished their game$/); await a.tap('#invite'); t.check.is('row', await row(a, 'Sam'), 'Sam Online Invite'); await t.pass(9000); t.check.that('gone', !(await b.sees('#notice'))); }, { picture: true });
    await t.step('ON-05', 'Zoe comes back and turns on Do not disturb', 'Ibrahim sees it, with no Invite button', async () => { await c.page.evaluate(() => window.__hide(false)); await t.pass(500); await c.tap('#nav [data-t=account]'); await c.tap('#account [data-k=dnd] [data-v="1"]'); await t.pass(8000); t.check.is('row', await row(a, 'Zoe'), 'Zoe Do not disturb'); }, { picture: true });
    await t.step('ON-06', 'An invite reaches her anyway', 'She isn’t asked, and the sender hears why', async () => { const mine = (await a.saved_()).uid, hers = (await c.saved_()).uid; await c.page.evaluate(l => window.__deliver(l), [[`letter-rattle-7qx2/v1/invite/${hers}`, JSON.stringify({ id: 'abc123', from: mine, code: 'BCDFG', i: 0, n: 3, left: 50000 })]]); await t.pass(500); t.check.that('not asked', !(await asking(c)) && !(await c.sees('#notice'))); });
    await t.step('ON-06b', 'Her phone dies, so it can’t say it’s going', 'Offline within 20 seconds of looking', async () => { c.frozen = true; await t.pass(20000); t.check.is('row', await row(a, 'Zoe'), 'Zoe Offline Invite'); c.frozen = false; await t.pass(3000); });
    await t.step('ON-07', 'Turn it off', 'She can be invited again', async () => { await c.tap('#account [data-k=dnd] [data-v="0"]'); await t.pass(8000); await invite(a, 'Zoe'); await t.pass(500); t.check.that('asked', await asking(c)); });
    await t.step('ON-08', 'Reopen the app and go straight to Friends', 'Checking…, never a gap, then who’s online', async () => { await b.tap('#back'); await b.reload(); await b.tap('#nav [data-t=friends]'); t.check.has('at once', await line(b, 'Ibrahim'), /Checking…|In a game|Online/); await t.pass(1500); t.check.has('soon', await line(b, 'Ibrahim'), /In a game|Online/); });
  },
  'Inviting with no friends yet': async t => {
    const a = await t.phone('Ib', { saved: saved(0, {}, { name: '' }) }), b = await t.phone('Sam', { saved: saved(1, {}, { name: '' }) });
    const c = await t.phone('Zoe', { saved: saved(2) });
    await make(t, a, 'Ibrahim'); await make(t, b, 'Sam');
    await t.step('INV-40', 'Tap Invite friends without an account', 'Says an account lets you invite people, and still offers the link. My settings has no Do not disturb', async () => { await c.tap('#create'); await t.pass(300); t.check.that('no switch', !(await c.sees('#lobby .is-dnd'))); await c.tap('#invite'); t.check.has('says', await c.text('#shb'), 'Create an account and add friends'); t.check.that('link', await c.sees('.sharelink')); }, { picture: true });
    await t.step('INV-41', 'Tap it with an account but no friends', 'Says so, with a box to add one', async () => { await a.tap('#create'); await t.pass(300); await a.tap('#invite'); t.check.has('says', await a.text('#shb'), 'You haven’t added any friends yet.'); }, { picture: true });
    await t.step('INV-42', 'Add a name that doesn’t exist, then Sam', 'A clear message for each', async () => { await a.fill('.addone input', 'Nobody1'); await a.tap('.addone button'); await t.pass(300); t.check.has('none', await a.text('.said'), 'There’s no account called Nobody1.'); await a.fill('.addone input', 'sam'); await a.tap('.addone button'); await t.pass(500); t.check.has('sent', await a.text('.said'), 'Request sent to Sam.'); }, { picture: true });
    await t.step('INV-43', 'Look at Friends on both phones, then again two minutes later', 'Both say how long ago it was sent', async () => { await a.press('Escape'); await a.tap('#leave'); await a.tap('#nav [data-t=friends]'); await b.tap('#nav [data-t=friends]'); await t.pass(3000); t.check.has('receiver, straight away', await b.text('#freq'), 'Sent just now'); t.check.has('sender, straight away', await a.text('#fsent'), 'Sent just now'); await t.pass(125000); t.check.has('receiver', await b.text('#freq'), 'Sent 2 mins ago'); t.check.has('sender', await a.text('#fsent'), 'Sent 2 mins ago'); }, { picture: true });
    await t.step('INV-44', 'Google doesn’t say when it was sent', 'The request still shows, without a time', async () => { t.world.noTimes = true; await b.reload(); await t.pass(3000); await b.tap('#nav [data-t=friends]'); await t.pass(3000); t.check.has('request', await b.text('#freq'), 'Ibrahim'); t.check.that('no time', !(await b.text('#freq')).includes('Sent')); t.world.noTimes = false; });
    await t.step('INV-45', 'Sam accepts', 'They’re friends', async () => { await b.tap('#freq .yes'); await t.pass(1000); t.check.has('friend', await b.text('#frl'), 'Ibrahim'); });
  },
  'Invites that aren’t real': async t => {
    const [a, b] = await friends(t, ['Ibrahim', 'Sam']);
    const mine = (await a.saved_()).uid, theirs = (await b.saved_()).uid;
    const say = async m => { await a.page.evaluate(l => window.__deliver(l), [[`letter-rattle-7qx2/v1/invite/${mine}`, JSON.stringify(m)]]); await t.pass(200); };
    const good = { id: 'abc123', from: theirs, code: 'BCDFG', i: 0, n: 3, left: 50000 };
    await t.step('INV-30', 'Hear invites from a stranger, with a bad code, bad settings or too long to answer', 'Nothing shows', async () => { for (const change of [{ from: 'stranger' }, { code: '<b>' }, { i: 9999 }, { left: 9e9 }, { id: 'x' }, { from: 'constructor' }]) { await say({ ...good, ...change }); t.check.that(JSON.stringify(change), !(await asking(a))); } });
    await t.step('INV-31', 'Hear a proper one', 'It shows', async () => { await say(good); t.check.that('shows', await asking(a)); });
  },
};
