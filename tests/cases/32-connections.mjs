// Connections that go wrong without saying so, and relays that not everyone can reach.
import { lobby, saved, startRound, findWords, endRound, untilPodium } from '../lib/players.mjs';
const [ONE, TWO] = ['wss://one.test/mqtt', 'wss://two.test/mqtt'];
const names = p => p.texts('#peers .pr b');
const goDeaf = p => p.page.evaluate(() => window.__goDeaf());

export default {
  'A phone whose connection has died': async t => {
    const all = await lobby(t, 3), [a] = all;
    await startRound(t, a); await findWords(t, all, [[0, 1], [2], [3]]); await endRound(t, a); await untilPodium(t, a);
    await t.step('LINK-01', 'The host’s connection dies for three minutes while they look at the podium, then they go back to the lobby', 'Everyone’s still there, and Start works', async () => { await goDeaf(a); await t.pass(180000); await a.tap('.tolobby'); await t.pass(3000); t.check.is('players', (await names(a)).length, 3); await a.tap('#start'); await t.pass(4000); for (const p of all) t.check.that('playing', await p.sees('#grid')); });
  },
  'A phone that’s just been woken up': async t => {
    const all = await lobby(t, 2), [a] = all;
    await t.step('LINK-02', 'The screen goes off for five minutes, which cuts the connection, then comes back on', 'The other player’s back within seconds', async () => { await a.page.evaluate(() => window.__hide?.(true)); await goDeaf(a); a.frozen = true; await t.pass(300000); a.frozen = false; await a.page.evaluate(() => window.__hide?.(false)); await t.pass(7000); t.check.is('players', (await names(a)).length, 2); });
  },
  'Relays that not everyone can reach': async t => {
    const a = await t.phone('Ibrahim', { saved: saved(0), relays: [ONE] }); await a.tap('#create'); await t.pass(300);
    const code = (await a.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, '');
    const b = await t.phone('Sam', { saved: saved(1), at: '#' + code, relays: [TWO] }); await t.pass(4000);
    await t.step('LINK-03', 'Two phones with no relay in common', 'They can’t see each other', async () => { t.check.is('players', (await names(a)).length, 1); });
    const tv = await t.phone('TV', { size: [1280, 720], at: '?tv', relays: [ONE, TWO] }); await t.pass(300);
    await t.step('LINK-04', 'A TV that can reach both joins', 'It passes messages on, so they see each other and can play', async () => { const number = (await tv.texts('.card .tl b')).join(''); await a.tap('#tvd summary'); await a.fill('#tvc', number); await a.tap('#tvj'); await t.pass(6000); t.check.is('host sees', (await names(a)).length, 2); t.check.is('friend sees', (await names(b)).length, 2); await a.tap('#start'); await t.pass(6000); for (const p of [a, b]) t.check.that('playing', await p.sees('#grid')); });
    await t.step('LINK-05', 'The friend leaves', 'They go, and don’t come back', async () => { await endRound(t, a); await t.pass(20000); await b.page.evaluate(() => 0); await b.tap('.gohome').catch(() => {}); await t.pass(300); if (await b.sees('#shb .end')) await b.tap('#shb .end'); await t.pass(5000); const seen = await a.page.evaluate(() => document.body.innerText.includes('Away')); t.check.is('away', seen, false); });
  },
  'Music on a TV': async t => {
    const tv = await t.phone('TV', { size: [1280, 720], at: '?tv' }); await tv.page.mouse.click(600, 400); await t.pass(1000);
    await t.step('LINK-06', 'The TV’s too busy to do anything for two seconds', 'The music was already written further ahead than that', async () => { const ahead = await tv.page.evaluate(() => Math.max(...window.__log.filter(([what]) => what === 'tone').map(([, at]) => at)) - window.__audio.currentTime); t.check.that(`seconds ahead: ${ahead}`, ahead > 2.5); });
  },
};
