import { saved, startRound, findWords, endRound, untilPodium } from '../lib/players.mjs';
import { levelFor } from '../../src/js/core/looks.js';
import { MOMENTS, PACKS } from '../../src/js/audio/packs.js';
import { makeNote } from '../../src/js/audio/instruments.js';
import { ITEMS, WARES } from '../../src/js/core/shopItems.js';
import { TIERS } from '../../src/js/core/tiers.js';

const make = async (t, p, name) => {
  await p.tap('#nav [data-t=account]');
  await p.fill('#acname', name);
  await p.fill('#acpass', 'password1');
  await p.fill('#acpass2', 'password1');
  await p.tap('#acgo');
  await t.pass(3500);
};
const phone = (t, name, i, set = {}, more = {}) => t.phone(name, { saved: saved(i, set, { name: '', ...more }), push: { phone: name } });
const withXp = xp => ({ hist: { 'BCDFG-1': { i: 2, s: xp, n: 15, ln: { 3: 15 }, w: ['plant'], solo: 0, dy: 0, p: 3, won: 1, pos: 1, tie: 0 } } });
const coins = async p => +(await p.text('#shop .bal')).replace(/\D/g, '');
const wallet = async (t, p) => t.world.wallets[(await p.saved_()).uid];
const open = async (t, p) => { await p.tap('#nav [data-t=shop]'); await t.pass(300); };
const item = (p, name, more = '') => p.tap(`#shop .it[aria-label^="${name}, ${more}"]`);
const close = async (t, p) => { await p.tap('#shb button:text-is("Close")'); await t.pass(300); };
const tier = (p, name) => p.tap(`#shop .tiers button:text-is("${name}")`);

export default {
  'Looking round the shop': async t => {
    const p = await phone(t, 'Ib', 0);
    await t.step('SHOP-01', 'Tap Shop, second to last on the bar, without an account', 'Everything’s there to look at, with a button to create an account', async () => { t.check.is('order', await p.page.evaluate(() => [...document.querySelectorAll('#nav button')].map(b => b.dataset.t)), ['home', 'stats', 'friends', 'shop', 'account']); await open(t, p); t.check.is('a row of each kind, up to nine long', await p.page.evaluate(() => [...document.querySelectorAll('#shop .side')].map(x => x.children.length)), [9, 9, 9, 9, 6, 9, 9, 5]); t.check.has('account', await p.text('#shop .card'), 'Create an account to start earning.'); await p.tap('#shop .card button'); t.check.that('profile', await p.sees('#account')); }, { picture: true });
    await t.step('SHOP-02', 'Create an account and open it again', '0 coins', async () => { await make(t, p, 'Ibrahim'); await open(t, p); t.check.is('coins', await coins(p), 0); }, { picture: true });
    await t.step('SHOP-03', 'Tap each kind', 'Only those show', async () => { for (const [name, kind] of [['Tiles', 'tiles'], ['Name cards', 'card'], ['Win effects', 'effect']]) { await p.tap(`#shop .chs button:text-is("${name}")`); t.check.is(name, await p.count('#shop .it'), WARES.filter(x => x.kind === kind).length); } });
    await t.step('SHOP-60', 'Tap each tier under Titles, then All', 'Only those, with one price for them all at the top', async () => { await p.tap('#shop .chs button:text-is("Titles")'); for (const [id, { name, price }] of Object.entries(TIERS)) { await tier(p, name); const n = WARES.filter(x => x.kind === 'title' && x.tier === id).length; t.check.is(name, await p.count('#shop .it'), n); if (n) t.check.is(`${name} price`, (await p.text('#shop .tierh')).replace(/\s+/g, ' ').trim(), `${name} ${price.toLocaleString('en-GB')}`); else t.check.is('none', await p.text('#shop .none'), 'No legendary titles yet'); } await tier(p, 'All'); t.check.is('headings', await p.count('#shop .tierh'), 3); }, { picture: true });
    await t.step('SHOP-61', 'Tap All, then See all beside Avatars', 'Every avatar', async () => { await p.tap('#shop .chs button:text-is("All")'); await p.tap('#shop .all:text-is("See all 30")'); t.check.is('avatars', await p.count('#shop .it'), 30); });
    await t.step('SHOP-04', 'Tap the question mark beside the coins', 'How to earn them', async () => { await p.tap('#shop .bal'); t.check.that('the coins open it too', await p.sees('#shop .rw')); t.check.is('no question mark there', await p.count('#shop .qm'), 0); await p.tap('#shop .fback'); await p.tap('#shop .qm'); t.check.is('ways', (await p.texts('#shop .rw')).map(x => x.replace(/\s+/g, ' ')), ['Finish a round 5', 'Win a round +5', 'Play the daily 15', '7 day streak 50', 'Go up a level 30']); }, { picture: true });
    await t.step('SHOP-05', 'Use the phone’s back gesture', 'The shop, not Profile', async () => { await p.page.evaluate(() => history.back()); await p.page.waitForTimeout(60); await t.pass(200); t.check.that('shop', await p.sees('#shop .shelf')); });
    await t.step('SHOP-06', 'Open an item you can’t afford', 'Says how much more you need, and can’t be bought', async () => { await p.tap('#shop .chs button:text-is("Tiles")'); await item(p, 'Wood'); t.check.has('button', await p.text('#shb .buy'), /You need ?200 ?more/); t.check.is('tier', await p.text('#shb .pill'), 'Common tiles'); t.check.that('off', await p.page.locator('#shb .buy').isDisabled()); }, { picture: true });
    await t.step('SHOP-07', 'Swipe across its letters', 'Nothing is lit until then. They light up with a line joining them, then go back', async () => { t.check.is('before', await p.count('#shb .try .on'), 0); const box = await p.page.locator('#shb .try').boundingBox(); await p.page.mouse.move(box.x + 20, box.y + box.height - 30); await p.page.mouse.down(); await p.page.mouse.move(box.x + box.width - 20, box.y + box.height - 30, { steps: 12 }); t.check.is('lit', await p.count('#shb .try .on'), 4); t.check.is('line', await p.attr('#shb .try .line polyline', 'points'), '0.5,3.5 1.5,3.5 2.5,3.5 3.5,3.5'); await p.page.mouse.up(); t.check.is('after', [await p.count('#shb .try .on'), await p.attr('#shb .try .line polyline', 'points')], [0, '']); });
    await t.step('SHOP-08', 'Swipe to a letter and back', 'It’s let go of, as in a round', async () => { const box = await p.page.locator('#shb .try').boundingBox(), at = n => box.x + (box.width * (n + 0.5)) / 4, y = box.y + box.height / 8; await p.page.mouse.move(at(0), y); await p.page.mouse.down(); await p.page.mouse.move(at(2), y, { steps: 8 }); t.check.is('three', await p.count('#shb .try .on'), 3); await p.page.mouse.move(at(1), y, { steps: 6 }); t.check.is('two', await p.count('#shb .try .on'), 2); }, { picture: true });
  },
  'Earning coins': async t => {
    const { needed, done } = levelFor(1000); // just into level 10, so one round won't reach the next
    const p = await phone(t, 'Ib', 0, {}, withXp(1000 + needed - done)), q = await phone(t, 'Sam', 1);
    await make(t, p, 'Ibrahim'); await make(t, q, 'Sam');
    await t.step('SHOP-10', 'Open the shop at level 24, having played before', 'Everyone starts from 0', async () => { await open(t, p); t.check.is('coins', await coins(p), 0); });
    await t.step('SHOP-11', 'Win a round against Sam', '+10 in the level box, and 10 in the shop. Sam gets 5', async () => { await p.tap('#nav [data-t=home]'); await p.tap('#create'); await t.pass(400); const code = (await p.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, ''); await q.tap('#nav [data-t=home]'); await q.fill('#code', code); await q.press('Enter'); await t.pass(3000); await startRound(t, p); await findWords(t, [p, q], [[0, 1, 2], [3]]); await endRound(t, p); await untilPodium(t, p); await p.page.evaluate(() => document.querySelector('#plvl').scrollIntoView({ block: 'center' })); await t.pass(9000); t.check.is('box', await p.text('#plvl .cost'), '+10'); t.check.is('Ibrahim', (await wallet(t, p)).coins, 10); t.check.is('told once', (await p.saved_()).cw, []); }, { picture: true });
    await t.step('SHOP-12', 'Look at Sam’s', '5, or 55 if he went up a level', async () => { const { coins } = await wallet(t, q); t.check.that('coins', coins === 5 || coins === 55 || coins === 105, coins); });
  },
  'Earning on your own': async t => {
    const p = await phone(t, 'Ib', 0, { solo: 1 }); await make(t, p, 'Ibrahim'); await p.tap('#nav [data-t=home]');
    const play = async words => { await p.tap('#create'); await t.pass(3700); if (words) await p.type((await p.words(t.dictionary)).slice(-words).map(x => x.w)); await p.tap('#finish'); await p.tap('#finish'); await t.pass(3000); await p.tap('#shome >> visible=true').catch(() => {}); if (!(await p.sees('#home'))) await p.tap('#back'); };
    await t.step('SHOP-20', 'Finish a Time challenge with no words', 'No coins, or it would be the quickest way to earn', async () => { await play(0); t.check.is('coins', (await wallet(t, p)).coins, 0); });
    await t.step('SHOP-21', 'Finish one with three words, while Cloudflare can’t be reached', 'They’re kept, and arrive later', async () => { t.world.pushDown = true; await play(3); t.check.is('not yet', (await wallet(t, p)).coins, 0); t.check.is('waiting', (await p.saved_()).cw.length, 1); t.world.pushDown = false; await open(t, p); await t.pass(500); t.check.that('there', (await coins(p)) >= 5); });
    await t.step('SHOP-22', 'Play the daily', '15 more', async () => { const before = (await wallet(t, p)).coins, level = (await wallet(t, p)).level; await p.tap('#nav [data-t=home]'); await p.tap('.ms [data-v="4"]'); await play(2); await t.pass(3000); const now = await wallet(t, p); t.check.is('coins', now.coins - before - 50 * (now.level - level), 15); });
  },
  'Buying and using': async t => {
    const p = await phone(t, 'Ib', 0), q = await phone(t, 'Sam', 1);
    await make(t, p, 'Ibrahim'); await make(t, q, 'Sam'); (await wallet(t, p)).coins = 1400;
    await t.step('SHOP-30', 'Open Wood with 1,400 coins', 'Buy for 200, leaving 1,200', async () => { await open(t, p); t.check.is('coins', await coins(p), 1400); await p.tap('#shop .chs button:text-is("Tiles")'); await item(p, 'Wood'); t.check.has('button', await p.text('#shb .buy'), /Buy for ?200/); t.check.is('left', await p.text('#shb .says'), 'You’ll have 1,200 left'); }, { picture: true });
    await t.step('SHOP-31', 'Buy it while Cloudflare can’t be reached', 'Says so, and nothing is spent', async () => { t.world.pushDown = true; await p.tap('#shb .buy'); await t.pass(300); t.world.pushDown = false; t.check.has('says', await p.text('#shb .says'), 'Couldn’t connect.'); t.check.is('coins', await coins(p), 1400); });
    await t.step('SHOP-32', 'Buy it, then Use it', 'Use it, then Take it off. It’s under Yours', async () => { await p.tap('#shb .buy'); await t.pass(300); t.check.is('bought', await p.text('#shb .buy'), 'Use it'); t.check.is('coins', await coins(p), 1200); await p.tap('#shb .buy'); t.check.is('in use', await p.text('#shb .buy'), 'Take it off'); await close(t, p); await p.tap('#shop .chs button:text-is("Yours")'); t.check.is('yours', await p.page.evaluate(() => [...document.querySelectorAll('#shop .it')].map(x => x.getAttribute('aria-label'))), ['Wood, Common, in use']); }, { picture: true });
    await t.step('SHOP-33', 'Buy and use Sunset and Snowfall', '600 left', async () => { for (const [kind, name] of [['Name cards', 'Sunset'], ['Win effects', 'Snowfall']]) { await p.tap(`#shop .chs button:text-is("${kind}")`); await item(p, name); await t.pass(200); await p.tap('#shb .buy'); await t.pass(300); await p.tap('#shb .buy'); await close(t, p); } t.check.is('coins', await coins(p), 600); }, { picture: true });
    const tv = await t.phone('TV', { size: [1280, 720], at: '?tv' }); await t.pass(500);
    await t.step('SHOP-34', 'Play with Sam and a TV', 'Sam and the TV see the name card in the lobby', async () => { await p.tap('#nav [data-t=home]'); await p.tap('#create'); await t.pass(400); const code = (await p.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, ''); await q.tap('#nav [data-t=home]'); await q.fill('#code', code); await q.press('Enter'); await t.pass(3000); const tvCode = (await tv.texts('.card .tl b')).join(''); await p.tap('#tvd summary'); await p.fill('#tvc', tvCode); await p.tap('#tvj'); await t.pass(4000); t.check.is('Sam', await q.count('#peers [data-card=sunset]'), 1); t.check.is('TV', await tv.count('#tv [data-card=sunset]'), 1); }, { picture: true });
    await t.step('SHOP-35', 'Start the round', 'Only Ibrahim’s grid is wood', async () => { await startRound(t, p); t.check.is('Ibrahim', await p.count('#grid.skin-wood'), 1); t.check.is('Sam', await q.count('#grid[class*=skin]'), 0); await findWords(t, [p, q], [[0, 1, 2], [3]]); }, { picture: true });
    await t.step('SHOP-36', 'Reopen the app on another phone', 'Everything bought is there and in use', async () => { await endRound(t, p); await t.pass(6000); const r = await phone(t, 'Ib2', 2); await r.tap('#nav [data-t=account]'); await r.tap('#tin'); await r.fill('#acname', 'Ibrahim'); await r.fill('#acpass', 'password1'); await r.tap('#acgo'); await t.pass(5000); const s = await r.saved_(); t.check.is('wearing', [s.skin, s.crd, s.eff], ['wood', 'sunset', 'snow']); t.check.is('owned', [...s.own].sort(), ['snow', 'sunset', 'wood']); await r.tap('#acsignout'); await r.tap('#shb .end'); await t.pass(3000); const after = await r.saved_(); t.check.is('cleared on signing out', [after.skin, after.own, after.coin], ['', [], 0]); });
  },
  'Lines, moving cards and music': async t => {
    const p = await phone(t, 'Ib', 0), q = await phone(t, 'Sam', 1);
    await make(t, p, 'Ibrahim'); await make(t, q, 'Sam'); (await wallet(t, p)).coins = 5000; await open(t, p);
    const get = async (kind, name, more) => { await p.tap(`#shop .chs button:text-is("${kind}")`); await item(p, name, more); await t.pass(200); await p.tap('#shb .buy'); await t.pass(300); await p.tap('#shb .buy'); await close(t, p); };
    /** Which notes play in the next few seconds. Every one should be a note from that tune, on that pack's instruments. */
    const heard = async (phone, moment) => {
      await phone.page.evaluate(() => { window.__heard = []; window.__tones = 0; const real = AudioContext.prototype.createBufferSource, tone = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { window.__tones++; return tone.call(this); }; AudioContext.prototype.createBufferSource = function () { const n = real.call(this), start = n.start; n.start = at => { window.__heard.push(n.buffer.length); start(at); }; return n; }; });
      await t.pass(5000);
      const [lengths, tones] = await phone.page.evaluate(() => [window.__heard, window.__tones]);
      const tune = PACKS.west[moment];
      const real = new Set(tune.steps.flat().map(([instrument, key, lasts]) => makeNote(instrument, key, (lasts * 60) / tune.bpm / tune.perBeat).length));
      t.check.that(`${moment}: it’s the Wild West one`, lengths.length > 8 && lengths.every(x => real.has(x)) && tones < 4, [lengths.length, tones]);
    };
    await t.step('SHOP-50', 'Tap Name cards, then Epic and Common', 'Every epic one moves, and no common one does', async () => { await p.tap('#shop .chs button:text-is("Name cards")'); for (const [name, id, moves] of [['Epic', 'epic', 1], ['Common', 'common', 0]]) { await tier(p, name); const n = WARES.filter(x => x.kind === 'card' && x.tier === id).length; t.check.is(name, [await p.count('#shop .it'), await p.count('#shop .it .cardfilm')], [n, n * moves]); } await tier(p, 'All'); });
    await t.step('SHOP-51', 'Open a win effect', 'A podium with you on top, and the effect over it', async () => { await p.tap('#shop .chs button:text-is("Win effects")'); await item(p, 'Balloons'); await t.pass(2500); t.check.is('names', await p.texts('.podex .f span'), ['Sam', 'You', 'Zoe']); await close(t, p); }, { picture: true });
    await t.step('SHOP-52', 'Open a line and swipe', 'The letters are joined with it', async () => { await p.tap('#shop .chs button:text-is("Lines")'); await item(p, 'Rainbow', 'animated'); const box = await p.page.locator('#shb .try').boundingBox(), y = box.y + box.height / 8; await p.page.mouse.move(box.x + 20, y); await p.page.mouse.down(); await p.page.mouse.move(box.x + box.width - 20, y, { steps: 12 }); t.check.is('strokes', await p.page.evaluate(() => [...document.querySelectorAll('#shb .try .line polyline')].map(l => l.getAttribute('points').split(' ').length)), [4, 4, 4, 4, 4, 4]); await p.page.mouse.up(); await close(t, p); });
    await t.step('SHOP-57', 'Open Lightning and swipe, then choose Still and swipe again', 'It changes shape by itself, then it doesn’t. The animated one is in a higher tier', async () => {
      await item(p, 'Lightning', 'animated'); t.check.is('choices', await p.texts('#shb .pickof button'), ['Still', 'Animated']);
      const shapes = async () => { const box = await p.page.locator('#shb .try').boundingBox(), y = box.y + box.height / 8; await p.page.mouse.move(box.x + 20, y); await p.page.mouse.down(); await p.page.mouse.move(box.x + box.width - 20, y, { steps: 12 }); const seen = new Set(); for (let i = 0; i < 6; i++) { await t.pass(200); seen.add(await p.page.evaluate(() => document.querySelector('#shb .try .line polyline').getAttribute('points'))); } await p.page.mouse.up(); return seen.size; };
      t.check.that('animated', (await shapes()) > 2); t.check.has('animated price', await p.text('#shb .buy'), /Buy for ?1,500/); await p.tap('#shb .pickof button:text-is("Still")'); t.check.is('still', await shapes(), 1); t.check.has('still price', await p.text('#shb .buy'), /Buy for ?400/);
      await close(t, p);
    }, { picture: true });
    await t.step('SHOP-59', 'Buy the still Dots, look at Animated, buy that too, then swap back', 'The rest of the price, and each can be used', async () => {
      const before = await coins(p), line = async () => { const s = await p.saved_(); return [s.lin, s.lis]; };
      await item(p, 'Dots', 'Common'); await p.tap('#shb .buy'); await t.pass(300); await p.tap('#shb .buy'); t.check.is('still in use', [await p.text('#shb .buy'), ...(await line())], ['Take it off', 'dotted', 1]); t.check.is('coins', await coins(p), before - 200);
      await p.tap('#shb .pickof button:text-is("Animated")'); t.check.has('the rest', await p.text('#shb .buy'), /Buy for ?600/); t.check.is('still on', await line(), ['dotted', 1]); await p.tap('#shb .buy'); await t.pass(300); await p.tap('#shb .buy'); t.check.is('animated in use', [await p.text('#shb .buy'), ...(await line())], ['Take it off', 'dotted', 0]); t.check.is('coins', await coins(p), before - 800);
      await p.tap('#shb .pickof button:text-is("Still")'); t.check.is('yours', await p.text('#shb .buy'), 'Use it'); await close(t, p); (await wallet(t, p)).coins = 5000; await p.tap('#nav [data-t=home]'); await open(t, p); await t.pass(2500); await p.tap('#shop .chs button:text-is("Lines")');
    });
    await t.step('SHOP-58', 'Tap Lines, then each tier', 'Still and animated ones are apart, each in its own tier', async () => { const labels = () => p.page.evaluate(() => [...document.querySelectorAll('#shop .it')].map(x => x.getAttribute('aria-label'))); await tier(p, 'Common'); t.check.that('common are still', (await labels()).every(x => !x.includes('animated'))); await tier(p, 'Legendary'); t.check.is('legendary', await labels(), ['Flame, animated, Legendary', 'Lightning, animated, Legendary']); await tier(p, 'Epic'); t.check.that('epic all move', (await labels()).every(x => x.includes('animated'))); await tier(p, 'All'); });
    await t.step('SHOP-53', 'Open a music pack and tap each part, with Music off in My settings', 'You hear it anyway, and tapping again stops it', async () => { await p.page.evaluate(() => { document.querySelector('#account [data-k=mus] [data-v="0"]').click(); }); await p.tap('#shop .chs button:text-is("Music")'); await item(p, 'Wild West'); t.check.is('parts', await p.texts('.hear button'), ['Home and lobby', 'Round', 'Counting', 'Podium']); await p.tap('.hear button:text-is("Counting")'); await heard(p, 'count'); await p.tap('.hear button:text-is("Counting")'); t.check.is('off', await p.count('.hear [aria-pressed=true]'), 0); await close(t, p); await p.page.evaluate(() => { document.querySelector('#account [data-k=mus] [data-v="1"]').click(); }); }, { picture: true });
    await t.step('SHOP-54', 'Buy and use Laser, Fish tank and Wild West, then make a lobby with Sam', 'Sam sees the card move, and Ibrahim hears the Wild West lobby music', async () => { await get('Lines', 'Laser', 'animated'); await get('Name cards', 'Fish tank'); await get('Music', 'Wild West'); t.check.is('coins', await coins(p), 5000 - 800 - 800 - 800); await p.tap('#nav [data-t=home]'); await p.tap('#create'); await t.pass(400); const code = (await p.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, ''); await q.tap('#nav [data-t=home]'); await q.fill('#code', code); await q.press('Enter'); await t.pass(3000); t.check.is('Sam', await q.count('#peers [data-card=tank] > .cardfilm'), 1); await heard(p, 'home'); }, { picture: true });
    await t.step('SHOP-55', 'Start the round', 'Only Ibrahim has the laser line', async () => { await startRound(t, p); t.check.is('lines', [await p.count('#line.bought polyline'), await q.count('#line.bought polyline')], [4, 0]); });
    await t.step('SHOP-56', 'Read every music pack', 'A tune for each moment, eight whole bars, and no instrument in two packs', async () => {
      const used = {};
      for (const [pack, tunes] of Object.entries(PACKS)) {
        t.check.is(pack, Object.keys(tunes), Object.keys(MOMENTS));
        for (const [moment, { steps, perBeat }] of Object.entries(tunes)) {
          t.check.is(`${pack} ${moment}`, steps.length, 8 * (perBeat === 4 ? 16 : 12));
          for (const [instrument, key, lasts] of steps.flat()) { if (key && instrument !== 'churchBell') t.check.that(`${pack} ${moment} ${instrument}`, Number.isInteger(key) && lasts > 0, [key, lasts]); (used[instrument] ||= new Set()).add(pack); }
        }
      }
      t.check.is('shared', Object.keys(used).filter(x => used[x].size > 1), []);
    });
  },
  'Shop sizes': async t => {
    await t.step('SHOP-40', 'Open it on a small phone', 'Nothing runs off the side', async () => { const p = await t.phone('Ib', { saved: saved(0), size: [320, 640] }); await open(t, p); t.check.is('width', await p.page.evaluate(() => document.scrollingElement.scrollWidth), 320); t.check.that('tiers fit', await p.page.evaluate(() => { const box = document.querySelector('.tiers').getBoundingClientRect(); return [...document.querySelectorAll('.tiers button')].every(x => x.scrollWidth <= x.clientWidth + 1 && x.getBoundingClientRect().right <= box.right); })); }, { picture: true });
  },
};
