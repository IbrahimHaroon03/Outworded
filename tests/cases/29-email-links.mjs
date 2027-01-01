// The page that links in emails open, and the emails that confirm a changed password or a deleted account.
import { saved } from '../lib/players.mjs';

const link = (mail, mode, more = '') => `email/?mode=${mode}&oobCode=${mail.code}&apiKey=x${more}`;
const heading = p => p.text('#box h1');
async function make(t, p, name, email) {
  if (!(await p.sees('#acform'))) await p.tap('#nav [data-t=account]');
  await p.tap('#tnew');
  await p.fill('#acmail', email);
  await p.fill('#acname', name);
  await p.fill('#acpass', 'password1');
  await p.fill('#acpass2', 'password1');
  await p.tap('#acgo');
  await t.pass(3500);
}
const open = (t, name, at) => t.phone(name, { at, emails: true });

export default {
  'Links in emails': async t => {
    const { db } = t.world;
    db.set.checksEmail = true;
    const p = await t.phone('Ib', { saved: saved(0, {}, { name: '' }), emails: true });
    await make(t, p, 'Ibrahim', 'ib@mail.com');
    const first = db.mails[0];
    const l = await open(t, 'Link', link(first, 'verifyEmail', '&continueUrl=https%3A%2F%2Foutworded.test%2FOutworded%2Ftest%2F'));
    await t.step('LINK-01', 'Tap the link that confirms an email', 'Says it’s confirmed, and the game moves on', async () => { await t.pass(4000); t.check.is('heading', await heading(l), 'Email confirmed'); t.check.is('button', await l.attr('#box .go', 'href'), 'https://outworded.test/Outworded/test/'); t.check.that('game open', !(await p.sees('#mailpage'))); }, { picture: true });
    await t.step('LINK-02', 'Tap it again', 'Says it’s run out', async () => { await l.reload(); await t.pass(500); t.check.is('heading', await heading(l), 'This link has run out'); }, { picture: true });
    await t.step('LINK-03', 'Open the page with a bad link or none, or one that leads somewhere else', 'Nothing breaks, and the button only goes to Outworded', async () => { await l.reload('email/'); t.check.is('none', await heading(l), 'Something’s missing'); await l.reload('email/?mode=constructor&oobCode=x'); t.check.that('odd', await l.sees('#box h1')); await l.reload('email/?mode=verifyEmail&oobCode=x&continueUrl=https%3A%2F%2Fbad.example%2F'); await t.pass(300); t.check.is('bad', await heading(l), 'This link has run out'); t.check.is('button', await l.attr('#box .go', 'href'), 'https://outworded.test/Outworded/'); });
    await t.step('LINK-04', 'Ask for a new password and open the link', 'Says whose it is and asks for it twice', async () => { db.run(JSON.stringify(['mail', null, 'reset', 'ib@mail.com'])); await l.reload(link(db.mails.at(-1), 'resetPassword')); await t.pass(300); t.check.is('heading', await heading(l), 'Choose a new password'); t.check.has('who', await l.text('#box'), 'ib@mail.com'); }, { picture: true });
    await t.step('LINK-05', 'Type one that’s too short, two that differ, and one that’s too easy', 'Each says what’s wrong, and nothing’s changed or sent', async () => { const type = async (a, b) => { await l.fill('#password', a); await l.fill('#again', b); await l.tap('#box .go'); await t.pass(300); return l.text('.wrong'); }; t.check.has('short', await type('abc', 'abc'), 'at least 8'); t.check.has('differ', await type('newpassword', 'newpasswore'), 'don’t match'); t.check.has('easy', await type('password', 'password'), 'too easy'); t.check.is('same', db.users['ib@mail.com'].pw, 'password1'); t.check.is('none', t.world.confirmations, undefined); });
    await t.step('LINK-06', 'Try with no internet', 'Says so, and it can be tried again', async () => { db.set.down = true; await l.fill('#password', 'newpassword'); await l.fill('#again', 'newpassword'); await l.tap('#box .go'); await t.pass(300); t.check.has('message', await l.text('.wrong'), 'Couldn’t connect'); db.set.down = false; });
    await t.step('LINK-07', 'Save a good one', 'It’s changed, and the confirmation is asked for once', async () => { await l.tap('#box .go'); await t.pass(1000); await l.page.waitForTimeout(200); t.check.is('heading', await heading(l), 'Password changed'); t.check.is('changed', db.users['ib@mail.com'].pw, 'newpassword'); t.check.is('asked', t.world.confirmations, [['changed', true]]); }, { picture: true });
    await t.step('LINK-08', 'Undo a change of email from the old address', 'It’s put back, and a link for a new password can be sent', async () => { db.mails.push({ kind: 'change', email: 'old@mail.com', uid: db.users['ib@mail.com'].uid, code: 'undo' }); await l.reload(link({ code: 'undo' }, 'recoverEmail')); await t.pass(300); t.check.is('heading', await heading(l), 'Your email’s been put back'); t.check.that('back', !!db.users['old@mail.com']); await l.tap('#box .go'); await t.pass(300); t.check.is('sent', [db.mails.at(-1).kind, db.mails.at(-1).email], ['reset', 'old@mail.com']); t.check.is('then', await heading(l), 'Check your email'); }, { picture: true });
  },
  'Emails from the script, or from Firebase if it can’t': async t => {
    const { db } = t.world;
    db.set.checksEmail = true;
    const sent = () => db.mails.map(m => [m.kind, m.isNice]);
    const p = await t.phone('Ib', { saved: saved(0, {}, { name: '' }), emails: true });
    await t.step('LINK-30', 'Make an account', 'The nice email is sent, and not Firebase’s as well', async () => { await make(t, p, 'Ibrahim', 'wrong@mail.com'); await p.page.waitForTimeout(200); t.check.is('sent', sent(), [['confirm', true]]); });
    await t.step('LINK-31', 'Use a different email', 'The same', async () => { await p.tap('#mailpage .card .wide:nth-of-type(2)'); await p.fill('#mailpage input[type=email]', 'ib@mail.com'); await p.fill('#mailpage input[type=password]', 'password1'); await p.tap('#mailpage .go'); await p.page.waitForTimeout(200); t.check.is('sent', sent().slice(1), [['change', true]]); db.tapLink(); await t.pass(4000); t.check.that('open', !(await p.sees('#mailpage'))); });
    await t.step('LINK-32', 'Ask for a new password', 'The same', async () => { await p.tap('#nav [data-t=account]'); await p.tap('#acsignout'); await p.tap('#shb .end'); await t.pass(3000); await p.tap('#nav [data-t=account]'); await p.tap('#tin'); await p.tap('#acforgot'); await p.fill('#shb input', 'ib@mail.com'); await p.tap('#shb .go'); await p.page.waitForTimeout(200); await p.settle(); t.check.is('sent', sent().slice(2), [['reset', true]]); t.check.has('says', await p.text('#shb'), 'we’ve sent it a link'); await p.tap('#shb button'); });
    await t.step('LINK-33', 'Do each while the script isn’t working', 'Firebase’s plain ones are sent instead', async () => { t.world.emailsDown = true; db.mails.length = 0; await p.tap('#acforgot'); await p.fill('#shb input', 'ib@mail.com'); await p.tap('#shb .go'); await p.page.waitForTimeout(200); await p.settle(); await p.tap('#shb button'); await make(t, p, 'Second', 'second@mail.com'); await p.page.waitForTimeout(200); t.check.is('sent', sent(), [['reset', false], ['confirm', false]]); });
  },
  'Confirming that a password was changed': async t => {
    const { db } = t.world;
    const p = await t.phone('Ib', { saved: saved(0, {}, { name: '' }), emails: true });
    const signIn = async password => { await p.tap('#nav [data-t=account]').catch(() => {}); await p.tap('#tin'); await p.fill('#acmail', 'ib@mail.com'); await p.fill('#acpass', password); await p.tap('#acgo'); await t.pass(3500); await p.page.waitForTimeout(200); };
    await t.step('LINK-10', 'Make an account', 'Nothing is asked for, as it’s the first password', async () => { await make(t, p, 'Ibrahim', 'ib@mail.com'); t.check.is('none', t.world.confirmations, undefined); });
    await t.step('LINK-11', 'Choose a new password from the email, then sign in with it', 'The script is asked, so it can send the email', async () => { await p.tap('#acsignout'); await p.tap('#shb .end'); await t.pass(3000); db.run(JSON.stringify(['mail', null, 'reset', 'ib@mail.com'])); db.tapLink('newpassword'); await signIn('password1'); t.check.is('not for a wrong one', t.world.confirmations, undefined); await p.fill('#acpass', 'newpassword'); await p.tap('#acgo'); await t.pass(3500); await p.page.waitForTimeout(200); t.check.is('in', await p.text('#acwho'), 'Ibrahim'); t.check.is('asked', t.world.confirmations, [['changed', true]]); });
    await t.step('LINK-12', 'Sign in while the emails aren’t working', 'Still signed in', async () => { t.world.emailsDown = true; await p.tap('#acsignout'); await p.tap('#shb .end'); await t.pass(3000); await signIn('newpassword'); t.check.is('in', await p.text('#acwho'), 'Ibrahim'); });
  },
  'Confirming that an account was deleted': async t => {
    const { db } = t.world;
    const p = await t.phone('Ib', { saved: saved(0, {}, { name: '' }), emails: true });
    await make(t, p, 'Ibrahim', 'ib@mail.com');
    const remove = async password => { await p.tap('#acdel'); await p.fill('#shb input', password); await p.tap('#shb .end'); await t.pass(2000); await p.page.waitForTimeout(200); await t.pass(200); };
    await t.step('LINK-20', 'Try to delete it with the wrong password', 'Nothing is asked for', async () => { await remove('wrong'); t.check.is('none', t.world.confirmations, undefined); await p.press('Escape'); });
    await t.step('LINK-21', 'Delete it', 'Asked for before it goes and again once it’s gone', async () => { await remove('password1'); t.check.is('gone', Object.keys(db.users).length, 0); t.check.is('asked', t.world.confirmations, [['leaving', true], ['left', false]]); });
    await t.step('LINK-22', 'Delete one while the emails aren’t working', 'It’s still deleted', async () => { t.world.emailsDown = true; await make(t, p, 'Ibrahim', 'ib@mail.com'); await remove('password1'); t.check.is('gone', Object.keys(db.users).length, 0); });
  },
};
