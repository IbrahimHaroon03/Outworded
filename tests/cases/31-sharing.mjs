// Sending the result as a picture, and the lobby's QR code.
import { endRound, findWords, lobby, startRound, untilPodium } from '../lib/players.mjs';

/** A phone with a share box. What's sent is kept in window.__sent. @param {boolean} files  whether it can send pictures */
const withShare = (p, files = true) => p.page.evaluate(files => { window.__sent = []; const real = window.matchMedia; window.matchMedia = query => (query.includes('coarse') ? { matches: true, addEventListener() {} } : real.call(window, query)); navigator.share = async data => { window.__sent.push(data); }; navigator.canShare = () => files; }, files);
const sent = p => p.page.evaluate(async () => { const { files, text } = window.__sent.at(-1) || {}; if (!files) return { text }; const image = await createImageBitmap(files[0]); return { text, type: files[0].type, size: [image.width, image.height] }; });
const toPodium = async (t, all, plan) => { await startRound(t, all[0]); await findWords(t, all, plan); await endRound(t, all[0]); await untilPodium(t, all[0]); };
const settle = async (t, p) => { await t.pass(2500); await p.page.waitForTimeout(700); };
const PLAN = [[0, 1, 2], [3, 4], [5], [6], [7]];

export default {
  'The QR code': async t => {
    const [a, b] = await lobby(t, 2);
    await t.step('QR-01', 'Tap the QR button beside Invite friends', 'A big code, with the game code underneath', async () => { await a.tap('#showqr'); await a.page.waitForSelector('.qrbox svg'); t.check.is('code', await a.text('.qrcode'), (await a.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, '')); const box = await a.page.locator('.qrbox svg').boundingBox(); t.check.that('big', box.width > 220 && Math.abs(box.width - box.height) < 2, box); await a.tap('#shb button'); await t.pass(500); }, { picture: ['Ibrahim'] });
    await t.step('QR-02', 'Look at a guest’s lobby', 'They have it too', async () => { t.check.that('there', await b.sees('#showqr')); });
  },
  'Sharing the podium': async t => {
    const all = await lobby(t, 5, {}, { more: { 3: { name: 'MaximilianWalker' } } }), [a, b] = all;
    for (const p of [a, b]) await withShare(p);
    await t.step('PIC-01', 'Play a round', 'Share is on the podium and nowhere before it', async () => { await startRound(t, a); t.check.that('not in the round', !(await a.sees('#sharepod'))); await findWords(t, all, PLAN); await endRound(t, a); await t.pass(1500); t.check.that('not in the count', !(await a.sees('#sharepod'))); await untilPodium(t, a); t.check.that('podium', await a.sees('#sharepod')); }, { picture: ['Ibrahim'] });
    await t.step('PIC-02', 'The winner taps Share', 'A picture of the podium and “I won”, with the address', async () => { await settle(t, a); await a.tap('#sharepod'); await a.page.waitForFunction(() => window.__sent.length); const s = await sent(a); t.check.is('picture', [s.type, s.size], ['image/png', [1080, 1860]]); t.check.has('words', s.text, /^I won a round of Outworded! Play with me: http/); });
    await t.step('PIC-03', 'Someone else taps Share', 'It doesn’t say they won', async () => { await settle(t, b); await b.tap('#sharepod'); await b.page.waitForFunction(() => window.__sent.length); t.check.has('words', (await sent(b)).text, /^We played Outworded!/); });
    await t.step('PIC-04', 'Tap Share on a phone that can’t send pictures', 'It sends the words and the address', async () => { const c = all[2]; await withShare(c, false); await settle(t, c); await c.tap('#sharepod'); await c.page.waitForFunction(() => window.__sent.length); const s = await sent(c); t.check.that('just words', !s.type && s.text.includes('http'), s); });
    await t.step('PIC-05', 'Tap Share on a computer', 'The picture, to save', async () => { const d = all[3]; await settle(t, d); await d.tap('#sharepod'); await d.page.waitForFunction(() => document.querySelector('.shpic')?.naturalWidth); t.check.that('fits', await d.page.evaluate(() => document.querySelector('#shb').scrollWidth <= document.querySelector('#shbox').clientWidth)); }, { picture: ['Maryam'] });
    await t.step('PIC-06', 'Open Breakdown', 'No Share there, as it’s on the podium', async () => { await a.tap('.allwords'); await t.pass(300); t.check.that('none', !(await a.sees('.sharetv')) && !(await a.sees('#sharepod'))); });
  },
  'Sharing with a TV': async t => {
    const all = await lobby(t, 2), [a] = all, tv = await t.phone('TV', { size: [1280, 720], at: '?tv' }); await t.pass(500);
    const code = await tv.page.evaluate(() => document.querySelector('.tl').textContent); await a.tap('#tvd summary'); await a.fill('#tvc', code); await a.tap('#tvj'); await t.pass(4000); await withShare(a);
    await t.step('PIC-10', 'Finish a round with the podium on the TV, and tap Share on the phone', 'The same picture', async () => { await startRound(t, a); await findWords(t, all, [[0, 1], [2]]); await endRound(t, a); await untilPodium(t, tv, '.pod'); await t.pass(4000); await settle(t, a); t.check.that('there', await a.sees('.sharetv')); await a.tap('.sharetv'); await a.page.waitForFunction(() => window.__sent.length); t.check.is('picture', (await sent(a)).type, 'image/png'); }, { picture: ['Ibrahim'] });
  },
};
