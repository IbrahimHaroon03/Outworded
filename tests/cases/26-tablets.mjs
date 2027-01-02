// The layouts for tablets and iPads: one column upright, two on their side.
import { endRound, findWords, lobby, startRound, untilPodium } from '../lib/players.mjs';

const UPRIGHT = [820, 1180],
  ON_ITS_SIDE = [1180, 820],
  BIG_UPRIGHT = [1156, 1740], // a Galaxy Tab S9 Ultra
  BIG_ON_ITS_SIDE = [1850, 1020];
const TABS = ['home', 'stats', 'friends', 'shop', 'account'];
const turn = async (t, p, [width, height]) => { await p.page.setViewportSize({ width, height }); await t.pass(400); };
const place = (p, sel) => p.page.evaluate(s => { const { left, right, top, bottom } = document.querySelector(s).getBoundingClientRect(); return { left, right, top, bottom }; }, sel);
const sideways = p => p.page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth);
const lettersFit = p => p.page.evaluate(() => { const size = parseFloat(getComputedStyle(document.querySelector('#grid b')).fontSize) / document.querySelector('#tray').offsetWidth; return size > 0.12 && size < 0.14; });
const isLeftOf = async (p, a, b) => (await place(p, a)).right <= (await place(p, b)).left + 1;
const isAbove = async (p, a, b) => (await place(p, a)).bottom <= (await place(p, b)).top + 1;

export default {
  'A game on a tablet, turned over during it': async t => {
    const [a, b, c, d] = await lobby(t, 4, {}, { options: { size: UPRIGHT } });
    await t.step('TAB-01', 'Turn the tablet in the lobby', 'Upright, players are under the code. On its side, they’re beside it', async () => {
      t.check.that('under', await isAbove(a, '.lcard', '#here')); await turn(t, a, ON_ITS_SIDE); t.check.that('beside', await isLeftOf(a, '.lcard', '#here')); t.check.is('fits', await sideways(a), 0); t.check.that('code tiles look right', await a.page.evaluate(() => / 0px 5px 0px 0px$/.test(getComputedStyle(document.querySelector('#lcode b')).boxShadow)));
    }, { picture: true });
    await startRound(t, a);
    await t.step('TAB-02', 'Find words with it on its side, then upright', 'The timer and everyone’s words are on the left of the grid, or around it upright. Swiping works both ways', async () => {
      t.check.that('timer on the left', await isLeftOf(a, '#low', '#tray')); await findWords(t, [a, b, c, d], [[0, 1, 2, 3], [0, 4], [5], [0]]); t.check.that('words on the left', await isLeftOf(a, '#riv', '#tray')); t.check.that('names', (await a.texts('#riv .rn')).includes('Sam')); t.check.is('on its side', await a.count('#found span'), 4);
      t.check.that('all on one screen', (await place(a, '#finish')).bottom <= 820 && (await place(a, '#pbtns')).bottom <= 820);
      await turn(t, a, UPRIGHT); await findWords(t, [a], [[6, 7]]); t.check.is('upright', await a.count('#found span'), 6); t.check.that('timer above', await isAbove(a, '#low', '#tray')); t.check.that('words below', await isAbove(a, '#tray', '#riv')); await turn(t, a, ON_ITS_SIDE);
    }, { picture: true });
    await endRound(t, a); await untilPodium(t, a);
    await t.step('TAB-03', 'See the podium', '4th place and the shared words are beside the podium, with the buttons along the bottom, all on one screen', async () => {
      t.check.that('beside', (await isLeftOf(a, '#stand', '#rest')) && (await isLeftOf(a, '#stand', '#mixes'))); t.check.that('buttons at the bottom', (await isAbove(a, '#stand', '#podium .ends')) && (await isAbove(a, '#mixes', '#podium .ends'))); t.check.that('one screen', (await place(a, '#podium .ends')).bottom <= 740); t.check.is('fits', await sideways(a), 0);
      await turn(t, b, UPRIGHT); t.check.that('upright, one under another', (await isAbove(b, '#stand', '#rest')) && (await isAbove(b, '#rest', '#mixes')));
    }, { picture: true });
    await t.step('TAB-04', 'Open the breakdown', 'Your words are on the left and everyone else’s on the right', async () => {
      await a.tap('#podium .allwords'); await t.pass(3000); t.check.that('beside', await isLeftOf(a, '#mine', '#others')); t.check.is('fits', await sideways(a), 0);
    }, { picture: true });
  },
  'A very big tablet': async t => {
    const p = await t.phone('Ib', { size: BIG_ON_ITS_SIDE });
    await p.tap('.ms [data-v="1"]'); await p.fill('#name', 'Ib'); await p.press('Enter'); await p.tap('#create'); await t.pass(3700);
    await t.step('TAB-07', 'Play a Time challenge, turning it halfway', 'Everything has grown to fill the screen, and swiping still picks the right letters', async () => {
      const first = await place(p, '#tray'); t.check.that(`grid is big (${Math.round(first.right - first.left)})`, first.right - first.left > 650); await findWords(t, [p], [[0, 1, 2]]); t.check.is('on its side', await p.count('#found span'), 3);
      t.check.that('letters fit', await lettersFit(p));
      await turn(t, p, BIG_UPRIGHT); t.check.that('letters fit upright', await lettersFit(p)); const then = await place(p, '#tray'); t.check.that(`and upright (${Math.round(then.right - then.left)})`, then.right - then.left > 900); await findWords(t, [p], [[3, 4, 5]]); t.check.is('upright', await p.count('#found span'), 6); t.check.is('fits', await sideways(p), 0);
    }, { picture: true });
  },
  'The main pages at every size of tablet': async t => {
    const p = await t.phone('Ib', { size: UPRIGHT });
    await t.step('TAB-05', 'Open every page on small and large tablets, both ways up', 'Nothing goes off the edge, and the bar names every page', async () => {
      for (const size of [[744, 1133], [768, 1024], UPRIGHT, [1024, 1366], [1024, 768], [1133, 744], ON_ITS_SIDE, [1280, 752], [1366, 1024], BIG_UPRIGHT, BIG_ON_ITS_SIDE]) {
        await turn(t, p, size);
        for (const tab of TABS) { await p.tap(`#nav [data-t=${tab}]`); await t.pass(700); t.check.is(`${tab} at ${size}`, await sideways(p), 0); }
        const { left, right } = await place(p, '#account > h1'); t.check.that(`fills ${size} (${Math.round(((right - left) / size[0]) * 100)}%)`, (right - left) / size[0] > 0.83);
        t.check.that(`names at ${size}`, await p.page.evaluate(() => [...document.querySelectorAll('#nav b')].every(x => x.offsetWidth > 30)));
        await p.tap('#nav [data-t=home]'); await t.pass(700); t.check.is(`two columns at ${size}`, await isLeftOf(p, '#logo', '#create'), size[0] > size[1]);
      }
    }, { picture: true });
    await t.step('TAB-06', 'Turn phones on their side, and open it on folding phones and small tablets', 'Two columns whenever it’s wider than it’s tall, filling the screen, with nothing off the edge', async () => {
      for (const size of [[568, 320], [740, 360], [915, 412], [717, 512], [841, 673], [960, 600], [280, 653], [320, 568], [540, 720], [600, 960], [673, 841]]) {
        await turn(t, p, size);
        for (const tab of TABS) { await p.tap(`#nav [data-t=${tab}]`); await t.pass(700); t.check.is(`${tab} at ${size}`, await sideways(p), 0); }
        const { left, right } = await place(p, '#account > h1'); t.check.that(`fills ${size} (${Math.round(((right - left) / size[0]) * 100)}%)`, (right - left) / size[0] > 0.8);
        await p.tap('#nav [data-t=home]'); await t.pass(700); t.check.is(`two columns at ${size}`, await isLeftOf(p, '#logo', '#create'), size[0] > size[1]);
      }
    });
    await t.step('TAB-08', 'Play on a phone on its side', 'The whole grid is on the screen, and swiping picks the right letters', async () => {
      await turn(t, p, [740, 360]); await p.tap('.ms [data-v="1"]'); await p.fill('#name', 'Ib'); await p.press('Enter'); await p.tap('#create'); await t.pass(3700); const { top, bottom } = await place(p, '#tray'); t.check.that(`grid from ${Math.round(top)} to ${Math.round(bottom)}`, top >= 0 && bottom <= 360 && bottom - top > 240); await findWords(t, [p], [[0, 1, 2]]); t.check.is('found', await p.count('#found span'), 3);
    }, { picture: true });
  },
};
