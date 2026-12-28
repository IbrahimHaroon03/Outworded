// Swiping in from the side of the phone (or its back button), and the scoring guide for each mode.
import { saved, lobby, startRound, findWords, endRound, untilPodium } from '../lib/players.mjs';
const back = async (t, p) => { await p.page.evaluate(() => history.back()); await p.page.waitForTimeout(60); await p.settle(); await t.pass(200); };
const spares = p => p.page.evaluate(() => history.state?.spare);
export default {
  'Back on the main pages': async t => {
    const p = await t.phone('Ib', { saved: saved() });
    await t.step('BACK-10', 'Go to Stats, Friends, then Profile, and go back three times', 'Friends, Stats, then Home', async () => { for (const x of ['stats', 'friends', 'account']) { await p.tap(`#nav [data-t=${x}]`); await t.pass(50); } for (const x of ['friends', 'stats', 'home']) { await back(t, p); t.check.that(x, await p.sees('#' + x)); } });
    await t.step('BACK-11', 'Look at what’s left to go back through on Home', 'Nothing, so back closes the app as usual', async () => { await t.pass(100); t.check.is('spares', await spares(p), 0); });
    await t.step('BACK-12', 'Open How scoring works and go back', 'The panel closes and Home stays', async () => { await p.tap('.qm'); await t.pass(50); await back(t, p); t.check.that('closed', !(await p.sees('#sheet'))); t.check.that('home', await p.sees('#home')); await t.pass(100); t.check.is('spares', await spares(p), 0); });
  },
  'Back in a game': async t => {
    const all = await lobby(t, 3), [a, b, c] = all;
    await t.step('BACK-20', 'A friend goes back in the lobby', '“Leave the lobby?” with Leave and Stay', async () => { await b.tap('#lobby .lt h2'); await t.pass(50); await back(t, b); t.check.is('asks', await b.text('#shh'), 'Leave the lobby?'); }, { picture: true });
    await t.step('BACK-21', 'Go back again', 'The question closes and they’re still in the lobby', async () => { await back(t, b); t.check.that('closed', !(await b.sees('#sheet'))); t.check.that('lobby', await b.sees('#lobby')); });
    await t.step('BACK-22', 'The host goes back with settings open, then again', 'The settings close, then “Who should be host?”', async () => { await a.tap('#change'); await t.pass(50); await back(t, a); t.check.is('closed', await a.text('#change'), 'Change'); await back(t, a); t.check.is('asks', await a.text('#shh'), 'Who should be host?'); await back(t, a); });
    await t.step('BACK-23', 'Everyone goes back in the middle of a round, six times', 'Nothing happens. The round carries on', async () => { await c.tap('#lobby .lt h2'); await startRound(t, a); for (const p of all) for (let i = 0; i < 6; i++) await back(t, p); for (const p of all) t.check.that(p.name, await p.sees('#play')); });
    await t.step('BACK-24', 'Swipe a word afterwards', 'Still works', async () => { await findWords(t, all, [[0, 1], [2], [3]]); t.check.is('score', await a.text('#pscore'), '2'); });
    await t.step('BACK-25', 'Go back during the count and on the podium', 'Nothing happens, for the host or anyone else', async () => { await endRound(t, a); await t.pass(2500); for (const p of all) { await back(t, p); t.check.that(p.name + ' counting', await p.sees('#counting')); } await untilPodium(t, a); for (const p of all) { await back(t, p); t.check.that(p.name + ' podium', await p.sees('#podium')); } });
    await t.step('BACK-26', 'Tap Breakdown and go back', 'The podium again, without counting', async () => { await b.tap('.allwords'); await t.pass(50); await back(t, b); await t.pass(2500); t.check.that('podium', await b.sees('#podium')); });
    await t.step('BACK-27', 'In Breakdown, tap a word and go back twice', 'The meaning closes, then the podium', async () => { await b.tap('.allwords'); await b.tap('#others span'); await t.pass(100); await back(t, b); t.check.that('breakdown', await b.sees('#results')); await back(t, b); await t.pass(2500); t.check.that('podium', await b.sees('#podium')); });
    await t.step('BACK-28', 'Leave from the lobby using back', 'Home, with nothing left to go back through and no code in the address', async () => { await a.tap('.tolobby >> visible=true'); await t.pass(700); await b.tap('#lobby .lt h2'); await t.pass(50); await back(t, b); await b.tap('#shb .end'); await t.pass(300); t.check.that('home', await b.sees('#home')); t.check.is('spares', await spares(b), 0); t.check.that('address', !/[A-Z]{5}/.test(b.page.url().split('#')[1] || ''), b.page.url()); t.check.is('others see', await a.count('#peers .pr'), 2); });
    await t.step('BACK-29', 'A new version arrives while in a lobby', 'It updates and stays in the lobby', async () => { t.world.version = 99; await c.tap('#lobby .lt h2'); await t.pass(50); await c.page.evaluate(() => { window.__advance(61000).catch(() => {}); }); await c.page.waitForTimeout(1200); await c.settle(); t.check.has('address', c.page.url(), 'v=99'); t.check.that('lobby', await c.sees('#lobby')); });
  },
  'Back after playing alone': async t => {
    const p = await t.phone('Ib', { saved: saved(0, { solo: 1 }) });
    await t.step('BACK-30', 'Finish a Time challenge, tap Breakdown, and go back twice', 'The score, then Home', async () => { await p.tap('#create'); await t.pass(3600); const all = await p.words(t.dictionary); await p.swipe(all[0].p); await back(t, p); t.check.that('still playing', await p.sees('#play')); await p.tap('#finish'); await p.tap('#finish'); await t.pass(1500); await p.tap('#sall'); await t.pass(50); await back(t, p); t.check.that('score', await p.sees('#ring')); await back(t, p); t.check.that('home', await p.sees('#home')); });
  },
  'The scoring guide for each mode': async t => {
    const headings = p => p.texts('#shb h3');
    const p = await t.phone('Ib', { saved: saved() }), want = { 0: ['Double points', 'In the count'], 1: ['Double points'], 2: ['Double points', 'Going out', 'In the count'], 3: ['Double points', 'Team score', 'In the count'], 4: ['Double points'] };
    for (const [mode, list] of Object.entries(want)) await t.step('GUIDE-0' + mode, `Choose mode ${mode} and tap ?`, `Only what matters in that mode: ${list.join(', ')}`, async () => { await p.tap(`.ms [data-v="${mode}"]`); await t.pass(450); await p.tap('.qm'); t.check.is('headings', await headings(p), list); t.check.is('teammates mentioned', /teammate/.test(await p.text('#shb')), mode === '3'); await p.press('Escape'); }, { picture: false });
    await t.step('GUIDE-10', 'Open it in a Teams lobby, with average scoring', 'Teams, with how the average works', async () => { const [a] = await lobby(t, 1, { solo: 3, av: 1 }); await a.tap('#lobby [data-how]'); t.check.is('headings', await headings(a), want[3]); t.check.has('average', await a.text('#shb'), 'divided by the number of players'); }, { picture: true });
  },
  'The pop-up panel': async t => {
    const p = await t.phone('Ib', { saved: saved() }), q = await t.phone('Calm', { saved: saved(1), context: { reducedMotion: 'reduce' } });
    await t.step('POP-01', 'Tap ? and Close three times quickly', 'It opens and closes each time, and ends closed', async () => { for (let i = 0; i < 3; i++) { await p.tap('.qm'); t.check.that('open', await p.sees('#sheet')); await p.tap('#shb button'); t.check.that('closed', !(await p.sees('#sheet'))); } });
    await t.step('POP-02', 'Open it again before it has finished closing', 'It stays open', async () => { await p.page.evaluate(() => { document.querySelector('.qm').click(); document.querySelector('#shb button').click(); document.querySelector('.qm').click(); }); await p.settle(); t.check.that('open', await p.sees('#sheet')); await p.press('Escape'); t.check.that('closed', !(await p.sees('#sheet'))); });
    await t.step('POP-03', 'With “reduce motion” on, open and close it', 'It appears and goes straight away', async () => { await q.tap('.qm'); t.check.that('open', await q.sees('#sheet')); await q.tap('#shb button'); t.check.that('closed', !(await q.sees('#sheet'))); });
  },
};
