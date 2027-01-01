// The grid, the bars and the buttons mustn't move while the words are counted, or while the podium rises. And tapping titles.
import { levelFor } from '../../src/js/core/looks.js';
import { endRound, findWords, lobby, names as NAMES, saved, startRound, untilPodium } from '../lib/players.mjs';

const tops = (p, parts) => p.page.evaluate(list => list.map(sel => { const box = [...document.querySelectorAll(sel)].find(x => x.offsetHeight); return box ? Math.round(box.getBoundingClientRect().top + scrollY) : null; }), parts);
/** Looks again and again until `isOver`. Gives every part that moved after it was first seen, and by how much. */
async function movedDuring(t, p, parts, isOver, most = 120) {
  const first = {}; const moved = {};
  for (let i = 0; i < most && !(await isOver()); i++) {
    (await tops(p, parts)).forEach((top, k) => { if (top === null) return; first[parts[k]] ??= top; const by = Math.abs(top - first[parts[k]]); if (by > 1) moved[parts[k]] = Math.max(by, moved[parts[k]] || 0); });
    await t.pass(250);
  }
  return moved;
}
const account = async (t, p, name) => { await p.tap('#nav [data-t=account]'); await p.fill('#acmail', `${name.toLowerCase()}@mail.com`); await p.fill('#acname', name); await p.fill('#acpass', 'password1'); await p.fill('#acpass2', 'password1'); await p.tap('#acgo'); await t.pass(3500); await p.tap('#nav [data-t=home]'); };
const heights = (p, sel) => p.page.evaluate(s => [...document.querySelectorAll(s)].map(x => x.offsetHeight), sel);
const COUNT = ['#rgrid', '#cols', '#rmix', '#rnext'];
const PODIUM = ['#rest', '#mixes', '#plvl', '#podium .ends'];
const hist = { 'BCDFG-1': { i: 2, s: 9000, n: 15, ln: { 3: 15 }, w: ['plant'], solo: 0, dy: 0, p: 3, won: 1, pos: 1, tie: 0 } };
const steady = (id, size, players) => async t => {
  const all = await lobby(t, players, {}, { options: { size } }), [a] = all;
  await startRound(t, a); await findWords(t, all, [[0, 1, 2, 3, 4, 5, 20, 21], [0, 1, 30], [6], [7], []].slice(0, players)); await endRound(t, a);
  await t.step(`${id}1`, 'Watch the whole count', 'Columns climb a long way apart, and nothing else moves', async () => {
    for (let i = 0; i < 20 && !(await a.count('#cols .col')); i++) await t.pass(100);
    t.check.is('moved', await movedDuring(t, a, COUNT, () => a.page.evaluate(() => document.querySelector('#counting').hidden || document.querySelector('#counting').classList.contains('leave'))), {});
  });
  await t.step(`${id}2`, 'Watch the podium', 'The bars rise and nothing below them moves', async () => {
    for (let i = 0; i < 20 && !(await a.sees('#podium')); i++) await t.pass(100); await t.pass(700);
    const until = t.world.now + 9000; t.check.is('moved', await movedDuring(t, a, PODIUM, () => t.world.now > until), {});
    t.check.that('words', (await a.texts('#stand small')).every(x => /^\d+ words?$/.test(x)));
  }, { picture: true });
};

export default {
  'Steady on a phone': steady('STEADY-A', [360, 700], 3),
  'Steady on a small phone': steady('STEADY-B', [320, 568], 5),
  'Steady on a tablet upright': steady('STEADY-C', [820, 1180], 4),
  'Steady on a tablet on its side': steady('STEADY-D', [1180, 820], 5),
  'Steady on a TV': async t => {
    const all = await lobby(t, 5), [a] = all; const tv = await t.phone('TV', { size: [1280, 720], at: '?tv' }); await t.pass(300);
    const code = (await tv.texts('.card .tl b')).join(''); await a.tap('#tvd summary'); await a.fill('#tvc', code); await a.tap('#tvj'); await t.pass(3000);
    await startRound(t, a); await findWords(t, all, [[0, 1, 2, 3, 4, 5, 20, 21], [0, 1, 30], [6], [7], []]); await endRound(t, a);
    await t.step('STEADY-1', 'Watch the TV count', 'The grid and the bar under it stay put', async () => { for (let i = 0; i < 20 && !(await tv.count('.cgrid svg, .cgrid > *')); i++) await t.pass(100); t.check.is('moved', await movedDuring(t, tv, ['.cgrid', '.cmix', '.cols .nm'], () => tv.count('.cwrap.leave')), {}); });
    await t.step('STEADY-2', 'Watch the TV podium', 'Shared and unique words, with how many altogether underneath', async () => { for (let i = 0; i < 20 && !(await tv.sees('.pod')); i++) await t.pass(200); await t.pass(1200); const until = t.world.now + 5000; t.check.is('moved', await movedDuring(t, tv, ['.pi .nm', '.rr', '.lw', '.foot'], () => t.world.now > until), {}); t.check.is('words', await tv.texts('.pi small'), ['3 words', '8 words', '1 word']); }, { picture: true });
  },
  'How far apart the columns are': async t => {
    const all = await lobby(t, 2, {}, { options: { size: [390, 780] } }), [a] = all; await startRound(t, a); await findWords(t, all, [[0, 1, 2, 3, 4, 5, 6, 7], [40]]); await endRound(t, a);
    await t.step('STEADY-20', 'Watch a count with one player far ahead', 'It’s plain from the first few words, and the unique number is after its word', async () => {
      for (let i = 0; i < 60 && !(await a.page.evaluate(() => [...document.querySelectorAll('#cols .big')].some(x => +x.textContent > 20))); i++) await t.pass(200); await a.page.waitForTimeout(500);
      const [tall, short] = (await heights(a, '#cols .pillar')).sort((x, y) => y - x); t.check.that(`apart (${tall} and ${short})`, tall > short * 1.7);
      t.check.has('says', await a.text('.mixsays .only'), /^unique\s*\d+$/); t.check.has('and', await a.text('.mixsays .both'), /^\d+\s*shared$/);
    }, { picture: true });
    await t.step('STEADY-21', 'Open Breakdown and tap the question mark', 'How scoring works', async () => { await a.tap('#rnext'); await t.pass(5000); await a.tap('#podium .allwords'); await a.tap('#rtop .qm'); t.check.is('panel', await a.text('#shh'), 'How scoring works'); }, { picture: true });
  },
  'Steady when you level up': async t => {
    const nearly = { 'BCDFG-1': { ...hist['BCDFG-1'], s: 8999 - 0 } }; const from = levelFor(8999); nearly['BCDFG-1'].s = 8999 + from.needed - from.done - 1;
    const a = await t.phone('Ib', { size: [390, 900], saved: saved(0, {}, { name: '', hist: nearly }), push: { phone: 'Ib' } }); await account(t, a, 'Ibrahim');
    await a.tap('#create'); await t.pass(400); const b = await t.phone('Sam', { saved: saved(1), at: '#' + (await a.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, '') }); await t.pass(2500);
    await startRound(t, a); await findWords(t, [a, b], [[0, 1, 2], [4]]); await endRound(t, a); await a.tap('#rnext'); await t.pass(700); for (let i = 0; i < 20 && !(await a.sees('#podium')); i++) await t.pass(100); await t.pass(700);
    await t.step('STEADY-25', 'Go up a level on the podium', 'The box is ready for what it’ll say, so the buttons don’t move', async () => { await a.page.evaluate(() => scrollTo(0, 9999)); const until = t.world.now + 12000; t.check.is('moved', await movedDuring(t, a, PODIUM, () => t.world.now > until), {}); t.check.has('went up', await a.text('#plvl'), /Lvl \d+!/); }, { picture: true });
  },
  'Avatars and borders on the bars': async t => {
    const all = [];
    for (const [i, border, avatar] of [[0, 65, 'w1'], [1, 30, ''], [2, 10, 'b3']]) { const p = await t.phone(NAMES[i], { size: [360, 740], saved: saved(i, {}, { name: '', hist: { 'BCDFG-1': { ...hist['BCDFG-1'], s: 90000 } } }), push: { phone: NAMES[i] } }); await account(t, p, NAMES[i]); await p.changeSaved({ bdr: border, pic: avatar }); await p.reload(); await t.pass(1500); all.push(p); }
    const [a] = all; await a.tap('#create'); await t.pass(400); const game = (await a.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, ''); for (const p of all.slice(1)) { await p.fill('#code', game); await p.press('Enter'); await t.pass(500); } await t.pass(3000);
    const tv = await t.phone('TV', { size: [1280, 720], at: '?tv' }); await t.pass(300);
    await startRound(t, a); await findWords(t, all, [[0, 1, 2, 3], [0, 4], [5]]); await endRound(t, a); await a.tap('#rnext'); await t.pass(5000);
    await t.step('STEADY-40', 'See the podium', 'Each bar has a gap around the badge, as wide as its border, with the page showing through', async () => { await a.page.evaluate(() => scrollTo(0, 0)); t.check.that('gaps', await a.page.evaluate(() => [...document.querySelectorAll('#stand .on-bar + .b')].length === 3 && [...document.querySelectorAll('#stand .on-bar + .b')].every(x => /radial-gradient/.test(getComputedStyle(x).maskImage || getComputedStyle(x).webkitMaskImage)))); }, { picture: true });
    await a.tap('.tolobby >> visible=true'); await t.pass(800); const code = (await tv.texts('.card .tl b')).join(''); await a.tap('#tvd summary'); await a.fill('#tvc', code); await a.tap('#tvj'); await t.pass(3000); await startRound(t, a); await findWords(t, all, [[0, 1, 2, 3], [0, 4], [5]]); await endRound(t, a); await t.pass(4500);
    await t.step('STEADY-41', 'The same count on a TV', 'The same', async () => { t.check.is('there', await tv.count('.cols .on-bar'), 3); }, { picture: true });
    await untilPodium(t, tv, '.pod'); await t.pass(3000); await t.step('STEADY-42', 'And its podium', 'The same', async () => { t.check.is('there', await tv.count('.pi .on-bar'), 3); }, { picture: true });
  },
  'Tapping a title': async t => {
    const p = await t.phone('Ib', { saved: saved(0, {}, { name: '', hist, own: ['wordsmith'], coin: 5000 }), push: { phone: 'Ib' } }); const q = await t.phone('Sam', { saved: saved(1, {}, { name: '', hist }), push: { phone: 'Sam' } });
    await account(t, p, 'Ibrahim'); await account(t, q, 'Sam'); await p.tap('#nav [data-t=account]');
    await p.tap('#acach'); for (let i = 0; i < 25; i++) { const names = await p.page.evaluate(() => { const row = [...document.querySelectorAll('#achs .arow')].find(x => /First Win/.test(x.textContent)); row?.querySelector('.claim')?.click(); return !!row; }); if (names) break; } await t.pass(500); if (await p.sees('#sheet')) await p.press('Escape'); await t.pass(500);
    await p.tap('#achs .fback'); await p.tap('#cust'); await p.tap('#pick .chs button:text-is("Titles")'); await p.tap('.custall .it[aria-label^="Rising Star"]'); await p.tap('#pick .sure button'); await p.tap('#pick .fback');
    await t.step('STEADY-30', 'Tap your own title on Profile', 'The achievement it came from, and what it took', async () => { await p.tap('#metitle .ttag'); t.check.has('panel', await p.text('#shb'), /First Win.*achievement.*Win a round/s); }, { picture: true });
    await p.tap('#shb button'); await t.pass(500);
    await p.tap('#nav [data-t=home]'); await p.tap('#create'); await t.pass(400); const code = (await p.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, ''); await q.tap('#nav [data-t=home]'); await q.fill('#code', code); await q.press('Enter'); await t.pass(3000);
    await t.step('STEADY-31', 'Tap a friend’s title in the lobby', 'The same', async () => { await q.tap('#peers .ttag'); t.check.is('title', await q.text('#shh'), 'How to get this title'); t.check.has('panel', await q.text('#shb'), 'First Win'); await q.tap('#shb button'); await t.pass(500); });
    for (const x of [q, p]) { await x.tap('#leave'); await t.pass(400); if (await x.sees('#shb .sure')) await x.tap('#shb .sure'); await t.pass(700); } const [ip, iq] = [(await p.saved_()).uid, (await q.saved_()).uid]; t.world.db.docs[`users/${ip}/friends/${iq}`] = { name: 'Sam' }; t.world.db.docs[`users/${iq}/friends/${ip}`] = { name: 'Ibrahim' };
    t.world.wallets[ip].owned = ['wordsmith']; await p.tap('#nav [data-t=shop]'); await t.pass(65000); await p.tap('#nav [data-t=home]'); await p.tap('#nav [data-t=shop]'); await t.pass(3000);
    await p.tap('#nav [data-t=account]'); await p.tap('#cust'); await p.tap('#pick .chs button:text-is("Titles")'); await p.tap('.custall .it[data-is="wordsmith"]'); await p.tap('#pick .sure button'); await t.pass(4000); await q.reload(); await t.pass(20000); await q.tap('#nav [data-t=friends]'); await t.pass(20000);
    await t.step('STEADY-32', 'Tap a friend’s title from the shop, in the friends list', 'It says it’s from the shop, without opening their stats', async () => { await q.tap('#frl .ttag'); t.check.is('title', await q.text('#shh'), 'How to get this title'); t.check.has('panel', await q.text('#shb'), 'Buy it in the shop'); t.check.that('still the list', await q.sees('#frl')); }, { picture: true });
    await t.step('STEADY-33', 'Close it and tap the friend’s name', 'Their stats still open', async () => { await q.tap('#shb button'); await t.pass(500); await q.tap('#frl .open b'); await t.pass(1500); t.check.that('stats', await q.sees('#fone')); });
  },
};
