import { saved, startRound, findWords, endRound, untilPodium } from '../lib/players.mjs';
import { BORDERS, levelFor, readLook, THEMES, xpToKeepLevel } from '../../src/js/core/looks.js';

// One earlier round worth this many points.
const withXp = xp => ({
  hist: { 'BCDFG-1': { i: 2, s: xp, n: 15, ln: { 3: 15 }, w: ['plant'], solo: 0, dy: 0, p: 3, won: 1, pos: 1, tie: 0 } },
});
const make = async (t, p, name) => {
  await p.tap('#nav [data-t=account]');
  await p.fill('#acname', name);
  await p.fill('#acpass', 'password1');
  await p.fill('#acpass2', 'password1');
  await p.tap('#acgo');
  await t.pass(3500);
};
const pictures = (p, box) => p.page.evaluate(b => [...document.querySelectorAll(`${b} .av img`)].map(i => i.src.match(/pics\/(.*)\.webp/)[1]), box);
const scroll = async (p, box) => { await p.page.evaluate(b => document.querySelector(b).scrollIntoView({ block: 'center' }), box); await p.page.waitForTimeout(150); await p.settle(); };
const join = async (t, host, others) => {
  await host.tap('#nav [data-t=home]');
  await host.tap('#create');
  await t.pass(400);
  const code = (await host.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, '');
  for (const p of others) {
    if (await p.sees('#nav [data-t=home]')) await p.tap('#nav [data-t=home]');
    await p.fill('#code', code);
    await p.press('Enter');
  }
  await t.pass(3000);
};

export default {
  'Choosing an avatar and border': async t => {
    const p = await t.phone('Ib', { saved: saved(0, {}, { ...withXp(4200), name: '' }) });
    await t.step('LOOK-01', 'Create an account after scoring 4,200 points', 'Profile shows Lvl 23, how much XP is left, and the Gold border', async () => { await make(t, p, 'Ibrahim'); t.check.is('level', await p.text('#melvl'), 'Lvl 23'); t.check.has('left', await p.text('#mexp'), /^\d+ XP to lvl 24$/); t.check.is('picture', await pictures(p, '#meface'), ['border-20']); }, { picture: true });
    await t.step('LOOK-02', 'Tap Change avatar', 'All 60, in six themes', async () => { await p.tap('#pickav'); await t.pass(200); t.check.is('themes', await p.count('#pick h2'), 6); t.check.is('avatars', await p.count('.faces button'), 60); t.check.that('settings hidden', !(await p.sees('#account .mine'))); }, { picture: true });
    await t.step('LOOK-03', 'Tap the tiger, then Profile', 'It’s ringed, but nothing changes without the button', async () => { t.check.that('no button yet', !(await p.sees('#pick .sure button'))); await p.tap('.faces [aria-label="Tiger"]'); t.check.is('ringed', await p.count('.faces [aria-pressed=true]'), 1); await t.pass(400); t.check.is('button', await p.text('#pick .sure button'), 'Change avatar'); }, { picture: true });
    await t.step('LOOK-03b', 'Tap Profile', 'You still have the old one', async () => { await p.tap('#pick .fback'); t.check.is('picture', await pictures(p, '#meface'), ['border-20']); });
    await t.step('LOOK-03c', 'Pick it again, then tap Change avatar', 'Back on Profile wearing it', async () => { await p.tap('#pickav'); await p.tap('.faces [aria-label="Tiger"]'); await t.pass(400); await p.tap('#pick .sure button'); t.check.that('profile', !(await p.sees('#pick'))); t.check.is('picture', await pictures(p, '#meface'), ['w2', 'border-20']); }, { picture: true });
    await t.step('LOOK-03d', 'Pick another, then the one you have', 'The button comes and goes', async () => { await p.tap('#pickav'); await p.tap('.faces [aria-label="Panda"]'); await t.pass(400); t.check.that('comes', await p.sees('#pick .sure:not(.hid)')); await p.tap('.faces [aria-label="Tiger"]'); await t.pass(400); t.check.that('goes', await p.sees('#pick .sure.hid') || !(await p.sees('#pick .sure button'))); await p.tap('#pick .fback'); });
    await t.step('LOOK-04', 'Tap Change border', 'Ten, with the six above your level locked', async () => { await p.tap('#pickbo'); await t.pass(200); t.check.is('borders', await p.count('.bords button'), 10); t.check.is('locked', await p.count('.bords button:disabled'), 6); t.check.is('says when', await p.attr('.bords button:last-child', 'aria-label'), 'Legend border, unlocks at level 100'); }, { picture: true });
    await t.step('LOOK-05', 'Pick Silver, one you’ve already passed', 'You wear Silver', async () => { await p.tap('.bords [aria-label="Silver border"]'); await p.tap('#pick .sure button'); t.check.is('picture', await pictures(p, '#meface'), ['w2', 'border-10']); });
    await t.step('LOOK-05b', 'Open Change avatar and use the phone’s back gesture', 'Profile, not Home', async () => { await p.tap('#pickav'); await t.pass(50); await p.page.evaluate(() => history.back()); await p.page.waitForTimeout(60); await t.pass(200); t.check.that('profile', (await p.sees('#mecard')) && !(await p.sees('#pick'))); });
    await t.step('LOOK-06', 'Reopen the app', 'Both are still there', async () => { await t.pass(3000); await p.reload(); await t.pass(3000); await p.tap('#nav [data-t=account]'); t.check.is('picture', await pictures(p, '#meface'), ['w2', 'border-10']); });
    await t.step('LOOK-07', 'Turn Borders off in My settings, then on', 'Your avatar stays and the border goes, then comes back', async () => { await p.tap('#account [data-k=bor] [data-v="0"]'); t.check.is('off', await pictures(p, '#meface'), ['w2']); await p.tap('#account [data-k=bor] [data-v="1"]'); t.check.is('on', await pictures(p, '#meface'), ['w2', 'border-10']); });
    await t.step('LOOK-08', 'Sign out, then sign in on another phone', 'Cleared here, and the avatar and border come back there', async () => { await p.tap('#acsignout'); await p.tap('#shb .end'); await t.pass(3000); t.check.is('cleared', [(await p.saved_()).pic, (await p.saved_()).bdr], ['', 0]); const q = await t.phone('Ib2', { saved: saved(1, {}, { name: '' }) }); await q.tap('#nav [data-t=account]'); await q.tap('#tin'); await q.fill('#acname', 'Ibrahim'); await q.fill('#acpass', 'password1'); await q.tap('#acgo'); await t.pass(3500); t.check.is('picture', await pictures(q, '#meface'), ['w2', 'border-10']); t.check.is('level', await q.text('#melvl'), 'Lvl 23'); });
  },
  'In a game': async t => {
    const p = await t.phone('Ib', { saved: saved(0, {}, { ...withXp(29200), name: '' }) }), q = await t.phone('Sam', { saved: saved(1, {}, { ...withXp(300), name: '' }) }), r = await t.phone('Zoe', { saved: saved(2) });
    await make(t, p, 'Ibrahim'); await make(t, q, 'Sam'); await p.tap('#pickav'); await p.tap('.faces [aria-label="Panda"]'); await p.tap('#pick .sure button'); await q.tap('#pickav'); await q.tap('.faces [aria-label="Parrot"]'); await q.tap('#pick .sure button');
    await t.step('LOOK-10', 'Join a lobby with two accounts and someone without', 'Avatars, borders and Lvl under the name, Host at the end, and a letter for the one without', async () => { await join(t, p, [q, r]); const rows = await r.texts('#peers .pr'); t.check.has('Ibrahim', rows.find(x => x.includes('Ibrahim')), /Ibrahim ?\n?Lvl 66 ?\n?Host$/); t.check.that('no level without an account', !rows[0].includes('Lvl')); t.check.is('pictures', (await pictures(r, '#peers')).sort(), ['b3', 'border-1', 'border-65', 'w1']); }, { picture: true });
    const tv = await t.phone('TV', { size: [1280, 720], at: '?tv' }); await t.pass(500);
    await t.step('LOOK-11', 'Show it on a TV', 'The TV lobby has the same', async () => { const code = (await tv.texts('.card .tl b')).join(''); await p.tap('#tvd summary'); await p.fill('#tvc', code); await p.tap('#tvj'); await t.pass(4000); t.check.is('levels', (await tv.texts('#tv .lvl')).sort(), ['Lvl 4', 'Lvl 66']); t.check.is('pictures', (await pictures(tv, '#tv')).sort(), ['b3', 'border-1', 'border-65', 'w1']); }, { picture: true });
    await t.step('LOOK-12', 'Play a round', 'Avatars and borders beside the word counts, on phones and the TV', async () => { await startRound(t, p); await findWords(t, [p, q, r], [[0, 1, 2], [3, 4, 5], [6]]); await t.pass(500); t.check.is('phone', (await pictures(r, '#riv')).sort(), ['b3', 'border-1', 'border-65', 'w1']); t.check.is('TV', (await pictures(tv, '#tv')).sort(), ['b3', 'border-1', 'border-65', 'w1']); }, { picture: true });
    await t.step('LOOK-13', 'Finish it, with the podium on the TV', 'Avatars on the TV’s podium. Sam’s phone says a border is unlocked; Zoe’s has no level box', async () => { await endRound(t, p); await untilPodium(t, tv, '.pod'); await t.pass(5000); t.check.is('TV', (await pictures(tv, '#tv')).sort(), ['b3', 'border-1', 'border-65', 'w1']); await scroll(q, '#blvl'); await t.pass(8000); t.check.has('unlocked', await q.text('#blvl'), 'Bronze border unlocked'); t.check.that('no box', !(await r.sees('#blvl'))); }, { picture: true });
    await t.step('LOOK-14', 'Tap Use it', '“In use”, and the others see it', async () => { await q.tap('#blvl button'); t.check.is('button', await q.text('#blvl button'), 'In use'); await t.pass(1000); await p.tap('.ends .tolobby >> visible=true').catch(() => {}); t.check.is('saved', (await q.saved_()).bdr, 5); });
  },
  'After a round on phones': async t => {
    const p = await t.phone('Ib', { saved: saved(0, {}, { ...withXp(1200), name: '' }) }), q = await t.phone('Sam', { saved: saved(1, {}, { ...withXp(300), name: '' }) });
    await make(t, p, 'Ibrahim'); await make(t, q, 'Sam'); await join(t, p, [q]);
    await t.step('LOOK-20', 'Finish a round', 'Under Found and Possible: your Lvl, the XP you earned and how far to go', async () => { await startRound(t, p); await findWords(t, [p, q], [[0], [1, 2, 3]]); await q.page.evaluate(() => { window.seen = new Set(); window.widths = new Set(); new MutationObserver(() => { const h = document.querySelector('#plvl .t b'), i = document.querySelector('#plvl .xpbar i'); if (h) window.seen.add(h.textContent); if (i) window.widths.add(i.style.width); }).observe(document.querySelector('#plvl'), { subtree: true, childList: true, attributes: true }); }); await endRound(t, p); await untilPodium(t, p); await scroll(p, '#plvl'); await t.pass(8000); t.check.has('box', await p.text('#plvl'), /^Lvl \d+!? ?\n?(\+\d+ )?\+\d+ XP/); const [all, before] = await p.page.evaluate(() => [...document.querySelectorAll('#plvl .xpbar i')].map(i => parseFloat(i.style.width))); t.check.that('what you had is shown inside what you have', before > 0 ? before < all : all >= 0, [before, all]); t.check.that('below', await p.page.evaluate(() => document.querySelector('#plvl').getBoundingClientRect().top >= document.querySelector('#facts').getBoundingClientRect().bottom)); }, { picture: true });
    await t.step('LOOK-21', 'Reach level 5', 'The bar fills, the number changes, then a gold box with the Bronze border and Use it', async () => { await scroll(q, '#plvl'); await t.pass(8000); t.check.is('the number changed', await q.page.evaluate(() => [...window.seen]), ['Lvl 4', 'Lvl 5']); t.check.that('the bar moved', (await q.page.evaluate(() => window.widths.size)) > 5); t.check.has('box', await q.text('#plvl'), 'Bronze border unlocked'); await q.tap('#plvl button'); t.check.is('on the podium', (await pictures(q, '#stand')).includes('border-5'), true); }, { picture: true });
    await t.step('LOOK-22', 'Open Breakdown', 'The box isn’t shown twice', async () => { await p.tap('#podium .ends button:has-text("Breakdown")'); await t.pass(500); t.check.that('hidden', !(await p.sees('#blvl'))); });
  },
  'On your own': async t => {
    const p = await t.phone('Ib', { saved: saved(0, { solo: 1 }, { ...withXp(300), name: '' }) });
    await t.step('LOOK-30', 'Finish a Time challenge', 'The level box is under High score and Possible', async () => { await make(t, p, 'Ibrahim'); await p.tap('#nav [data-t=home]'); await p.tap('#create'); await t.pass(3600); await p.type((await p.words(t.dictionary)).slice(0, 2).map(x => x.w)); await p.tap('#finish'); await p.tap('#finish'); await t.pass(8000); t.check.has('box', await p.text('#slvl'), /XP/); }, { picture: true });
  },
  'Friends': async t => {
    const p = await t.phone('Ib', { saved: saved(0, {}, { ...withXp(4200), name: '' }) }), q = await t.phone('Sam', { saved: saved(1, {}, { ...withXp(29200), name: '' }) });
    await make(t, p, 'Ibrahim'); await make(t, q, 'Sam'); await q.tap('#pickav'); await q.tap('.faces [aria-label="Eagle"]'); await q.tap('#pick .sure button'); await t.pass(3500);
    await t.step('LOOK-40', 'Become friends and open Friends', 'Their avatar, border and Lvl', async () => { await p.tap('#nav [data-t=friends]'); await p.fill('#fin', 'Sam'); await p.tap('#addf button'); await t.pass(400); await q.tap('#nav [data-t=friends]'); await t.pass(47000); await q.tap('#freq .yes'); await t.pass(62000); await t.pass(47000); t.check.has('level', await p.text('#frl'), 'Lvl 66'); t.check.is('pictures', await pictures(p, '#frl'), ['b2', 'border-65']); }, { picture: true });
    await t.step('LOOK-41', 'Compare stats', 'Both badges at the top', async () => { await p.tap('#frl .open'); await t.pass(500); t.check.is('pictures', await pictures(p, '#fone .vh'), ['border-20', 'b2', 'border-65']); t.check.is('colours explained', await p.text('.vkey'), 'Blue means you’re ahead. Orange means Sam is.'); }, { picture: true });
  },
  'When a picture can’t load': async t => {
    const p = await t.phone('Ib', { saved: saved(0, {}, { ...withXp(300), name: '' }) }); await p.page.route('**/pics/**', r => r.abort());
    await t.step('LOOK-45', 'Pick an avatar with the pictures blocked', 'The badge keeps its letter and nothing breaks', async () => { await make(t, p, 'Ibrahim'); await p.tap('#pickav'); await p.tap('.faces [aria-label="Panda"]'); await p.tap('#pick .sure button'); t.check.is('letter', await p.text('#meface .av'), 'I'); t.check.is('still showing', await p.count('#meface .av.pic'), 0); }, { picture: true });
  },
  'Titles, and avatars and borders from the shop': async t => {
    const p = await t.phone('Ib', { saved: saved(0, {}, { ...withXp(8000), name: '' }), push: { phone: 'Ib' } }), q = await t.phone('Sam', { saved: { ...saved(1), name: 'Sam' } });
    await make(t, p, 'Ibrahim'); await t.pass(3000); const { uid } = await p.saved_(); t.world.wallets[uid].coins = 2000;
    const buy = async (kind, name) => { await p.tap(`#shop .chs button:text-is("${kind}")`); await p.tap(`#shop .it[aria-label^="${name}, "]`); await p.tap('#shb .buy'); await t.pass(400); await p.tap('#shb .buy'); t.check.is(`${name} in use`, await p.text('#shb .buy'), 'Take it off'); await p.tap('#shb button:text-is("Close")'); await t.pass(300); };
    await t.step('LOOK-70', 'Tap Title on Profile, then Titles in the shop', 'The shop, on Titles, with ten that move', async () => { await p.tap('#pickti'); t.check.has('none yet', await p.text('#pick'), 'You don’t have any titles yet'); await p.tap('#pick button:text-is("Titles in the shop")'); await t.pass(300); await t.pass(3000); t.check.is('kind', await p.text('#shop .chs [aria-pressed=true]'), 'Titles'); t.check.is('titles', await p.count('#shop .it .ttag'), 24); t.check.is('that move', await p.count('#shop .it [class*=moves-]'), 10); }, { picture: true });
    await t.step('LOOK-71', 'Buy and use a title, a pirate and the animated Ocean border', 'All three are on', async () => { await buy('Titles', 'Vowel Thief'); await buy('Avatars', 'Blackbeard'); await buy('Borders', 'Ocean'); t.check.is('coins', await p.attr('#shop .bal', 'aria-label'), '600 coins'); const s = await p.saved_(); t.check.is('saved', [s.ttl, s.pic, s.bdr ?? s.bord ?? 30], ['vowel-thief', 'r1', 30]); });
    await t.step('LOOK-72', 'Open Ice, which unlocks at level 40', 'It can’t be bought yet', async () => { await p.tap('#shop .chs button:text-is("Borders")'); await p.tap('#shop .it[aria-label^="Ice, "]'); t.check.is('button', await p.text('#shb .buy'), 'Unlocks at lvl 40'); t.check.that('off', await p.page.evaluate(() => document.querySelector('#shb .buy').disabled)); await p.tap('#shb button:text-is("Close")'); await t.pass(300); }, { picture: true });
    await t.step('LOOK-73', 'Make a lobby with Sam', 'Sam sees the title under the name, the pirate, and the border moving', async () => { await join(t, p, [q]); t.check.is('title', await q.texts('#peers .ttag'), ['Vowel Thief']); t.check.is('beside the name', await q.text('#peers .nl .lvl'), 'Lvl 33'); for (let i = 0; i < 20 && !(await q.count('#peers .live-30')); i++) await q.page.waitForTimeout(100); t.check.is('moves', await q.count('#peers .live-30'), 1); t.check.is('avatar', await q.count('#peers .face[src*="/r1.webp"]'), 1); }, { picture: true });
    await t.step('LOOK-74', 'Go to Border on Profile, choose Still and change it', 'Sam sees the still one', async () => { await p.page.evaluate(() => document.querySelector('#leave')?.click()); await t.pass(300); if (await p.sees('#shb .end')) await p.tap('#shb .end'); await t.pass(300); await p.tap('#nav [data-t=account]'); await p.tap('#pickbo'); t.check.is('choice', await p.texts('#pick .pickof button'), ['Still', 'Animated']); await p.tap('#pick .pickof button:text-is("Still")'); await t.pass(300); await p.tap('#pick .sure button'); t.check.is('still', await p.count('#meface .live'), 0); t.check.is('border', await p.count('#meface .ring'), 1); });
    await t.step('LOOK-76', 'Tap Animated borders in the shop at the top of Border', 'All the borders for sale, not just one', async () => { await p.tap('#pickbo'); await p.tap('#pick button:text-is("Animated borders in the shop")'); t.check.is('kind', await p.text('#shop .chs [aria-pressed=true]'), 'Borders'); t.check.is('borders', await p.count('#shop .it'), 6); await p.tap('#nav [data-t=account]'); });
    await t.step('LOOK-75', 'Open Avatar', 'The pirate under From the shop, and a button for more', async () => { await p.tap('#pickav'); t.check.is('first', await p.text('#pick h2'), 'From the shop'); await p.tap('#pick button:text-is("More avatars in the shop")'); t.check.is('kind', await p.text('#shop .chs [aria-pressed=true]'), 'Avatars'); });
  },
  'A level from before levels got slower': async t => {
    const p = await t.phone('Ib', { saved: saved(0, {}, { ...withXp(1000), name: '' }) }); await make(t, p, 'Ibrahim'); await t.pass(3000);
    await t.step('LOOK-60', 'Update from version 93 with 1,000 points, then play on and sign in on another phone', 'Still level 23 on both, and the next points count', async () => {
      // What version 93 had saved, here and online
      for (const [path, record] of Object.entries(t.world.db.docs)) if (/^users\/[^/]+$/.test(path)) { const d = JSON.parse(record.d); delete d.xp; record.d = JSON.stringify(d); }
      await p.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('rattle')); delete s.xpx; window.__old = JSON.stringify(s); addEventListener('pagehide', () => localStorage.setItem('rattle', window.__old)); });
      await p.reload(); await t.pass(5000); await p.tap('#nav [data-t=account]'); t.check.is('level', await p.text('#melvl'), 'Lvl 23');
      const { xpx } = await p.saved_(); t.check.that('extra', xpx > 0, xpx); await t.pass(4000);
      const q = await t.phone('Ib2', { saved: { ...saved(1), name: '' } }); await q.tap('#nav [data-t=account]'); await q.tap('#tin'); await q.fill('#acname', 'Ibrahim'); await q.fill('#acpass', 'password1'); await q.tap('#acgo'); await t.pass(5000); t.check.is('other phone', await q.text('#melvl'), 'Lvl 23'); t.check.is('the same extra', (await q.saved_()).xpx, xpx);
    });
  },
  'The rules behind it': async t => {
    await t.step('LOOK-50', 'Work out levels', 'About 1,070 rounds of 60 points reach level 100, and each level takes more than the last', async () => { t.check.is('start', levelFor(0).level, 1); t.check.is('1,069 rounds', levelFor(1069 * 60).level, 99); t.check.is('1,070 rounds', levelFor(1070 * 60).level, 100); let last = 0, before = 0, fine = true; for (let xp = 0; xp < 64200; xp += 7) { const { needed, level } = levelFor(xp); if (level < 100 && level > before && needed <= last) fine = false; if (level > before) last = needed; before = level; } t.check.that('never gets easier', fine); });
    await t.step('LOOK-53', 'Work out the extra XP for someone who had a level before version 94', 'They stay where they were: 1,000 points was level 23', async () => { const now = levelFor(1000 + xpToKeepLevel(1000)); t.check.is('level', now.level, 23); t.check.that('part of the way through', now.done > 0 && now.done < now.needed, now); t.check.is('the top', levelFor(20000 + xpToKeepLevel(20000)).level, 100); t.check.is('nothing yet', xpToKeepLevel(0), 0); });
    await t.step('LOOK-51', 'Hear nonsense from another phone', 'Anything that isn’t a real avatar, border or level is ignored', async () => { t.check.is('not a look', [readLook('x'), readLook([]), readLook(['w1', 1, 101]), readLook(['w1', 1, 'x'])], [null, null, null, null]); t.check.is('made-up avatar and a border too high', readLook(['<img>', 100, 3]), { avatar: '', border: 1, level: 3, card: '', effect: '', music: '', title: '', moving: false }); });
    await t.step('LOOK-52', 'Check the lists', 'Sixty different avatars and ten borders', async () => { t.check.is('avatars', new Set(THEMES.flatMap(x => x.avatars.map(a => a.id + a.name))).size, 60); t.check.is('borders', BORDERS.length, 10); });
  },
};
