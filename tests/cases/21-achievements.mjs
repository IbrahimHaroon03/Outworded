import { saved, startRound, findWords, endRound, untilPodium } from '../lib/players.mjs';
import { ACHIEVEMENTS, CAN_CLAIM, DIFFICULTIES } from '../../src/js/core/achievements.js';
import { itemById, ITEMS, priceOf, REWARDS } from '../../src/js/core/shopItems.js';

const make = async (t, p, name) => {
  await p.tap('#nav [data-t=account]');
  await p.fill('#acname', name);
  await p.fill('#acpass', 'password1');
  await p.fill('#acpass2', 'password1');
  await p.tap('#acgo');
  await t.pass(6000);
};
const round = more => ({ i: 2, s: 20, n: 10, ln: { 3: 10 }, w: ['plant'], solo: 0, dy: 0, p: 2, won: 0, pos: 2, tie: 0, ...more });
/** 24 rounds, 9 of them won. The best has 45 points, 26 words, a 7-letter word and four people. */
const HISTORY = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [`BCDFG-${i + 1}`, round(i ? { won: i < 9 ? 1 : 0 } : { won: 1, s: 45, n: 26, ln: { 3: 24, 6: 1, 7: 1 }, p: 4 })]));
const DAYS = Object.fromEntries(['2026-01-01', '2026-01-02', '2026-01-03', '2026-02-10'].map(day => [day, { s: 5, n: 3, w: [], done: 1 }]));
const phone = (t, name, i, more = {}) => t.phone(name, { saved: saved(i, {}, { name: '', ...more }), push: { phone: name } });
const open = async (t, p) => { await p.tap('#nav [data-t=account]'); await p.tap('#acach'); await t.pass(200); };
const row = name => `.arow:has(.tx b:text-is("${name}"))`;
const close = async (t, p) => { await p.tap('#shb button:text-is("Close")'); await t.pass(300); };
const claim = async (t, p, name) => { await p.tap(`${row(name)} .claim`); await t.pass(300); };

const whenOn = {
  'What there is': async t => {
    await t.step('ACH-01', 'Read the list', 'Twenty of each. Every reward is coins, or something different, in the right tier, that can’t be bought', async () => {
      const tiers = { easy: ['common'], medium: ['rare', 'epic'], hard: ['legendary'] }, coins = { easy: 100, medium: 300, hard: 1000 };
      for (const id in DIFFICULTIES) { const these = ACHIEVEMENTS.filter(x => x.difficulty === id); t.check.is(id, these.length, 20); for (const x of these) t.check.that(x.name, x.coins ? !x.reward && x.coins === coins[id] : tiers[id].includes(itemById(x.reward)?.tier), x.reward); }
      t.check.is('IDs', new Set(ACHIEVEMENTS.map(x => x.id)).size, 60);
      t.check.is('rewards', ACHIEVEMENTS.map(x => x.reward).filter(Boolean).sort(), REWARDS.map(x => x.id).sort());
      t.check.is('for sale', REWARDS.filter(x => priceOf(x.id) !== null || ITEMS.some(y => y.id === x.id)).map(x => x.id), []);
    });
  },
  'Completing and claiming': async t => {
    const p = await phone(t, 'Ib', 0, { hist: HISTORY, days: DAYS });
    await t.step('ACH-10', 'Create an account after playing for a while', 'It says what they’ve completed already, and the button on Profile says how many to claim', async () => { await make(t, p, 'Ibrahim'); t.check.is('told', (await p.text('#notice b')).trim(), 'Getting Started and 11 more'); t.check.is('number', await p.text('#acach b'), '12'); t.check.is('order', await p.page.evaluate(() => [...document.querySelectorAll('#mecard button')].map(x => x.id)), ['pickav', 'pickbo', 'pickti', 'acach', 'acren']); }, { picture: true });
    await t.step('ACH-11', 'Tap Achievements', 'The ones to claim are first, and the reward is at the end of each', async () => { await p.tap('#acach'); t.check.is('to claim', await p.page.evaluate(() => [...document.querySelectorAll('.arow.ready .tx b')].map(x => x.textContent)), ['Getting Started', 'First Win', 'Daily Debut', 'Double Digits', 'Word Finder', 'Big Talker', 'Early Bird', 'Runner-up', 'Full House', 'Bright Spark', 'Machine', 'Crowd Pleaser']); t.check.is('all', await p.count('.arow'), 60); t.check.that('reward or claim last', await p.page.evaluate(() => [...document.querySelectorAll('.arow')].every(x => x.lastChild.matches(x.matches('.ready') ? '.claim' : '.thumb')))); t.check.is('how far', await p.text(`${row('Settling In')} .prog`), '24 / 25'); }, { picture: true });
    await t.step('ACH-12', 'Tap each tab', 'Twenty each, and twelve completed', async () => { t.check.is('tabs', (await p.texts('.atabs button')).map(x => x.replace(/\s+/g, ' ')), ['All 12 / 60', 'Easy 10 / 20', 'Medium 2 / 20', 'Hard 0 / 20', 'Completed 12']); for (const [id, n] of [['easy', 20], ['medium', 20], ['hard', 20], ['complete', 12], ['all', 60]]) { await p.tap(`.atabs .d-${id}`); t.check.is(id, await p.count('.arow'), n); } });
    await t.step('ACH-13', 'Tap Claim on Machine', 'The robot is theirs, with a button to use it', async () => { await claim(t, p, 'Machine'); t.check.is('says', await p.text('#shh'), 'Robot is yours!'); await p.tap('#shb .buy'); t.check.is('in use', await p.text('#shb .buy'), 'Take it off'); await close(t, p); t.check.is('now last', await p.page.evaluate(() => document.querySelector('.arow:last-child .tx b').textContent), 'Machine'); t.check.is('ticked, with no reward beside it', [await p.count(`${row('Machine')} .got-it .owntick`), await p.count(`${row('Machine')} .thumb`)], [1, 0]); t.check.is('saved', [(await p.saved_()).pic, (await p.saved_()).rwd], ['robot', ['machine']]); }, { picture: true });
    await t.step('ACH-19', 'Claim one that gives coins', 'The coins are added, once', async () => { const { uid, coin = 0 } = await p.saved_(); await claim(t, p, 'Double Digits'); t.check.is('says', await p.text('#shh'), '100 coins are yours!'); t.check.is('nothing to use', await p.count('#shb .buy'), 0); await close(t, p); await t.pass(4000); const s = await p.saved_(); t.check.is('coins', [s.coin - coin, t.world.wallets[uid].coins, s.rwp], [100, coin + 100, ['double-digits']]); await t.pass(4000); t.check.is('still', (await p.saved_()).coin, coin + 100); }, { picture: true });
    await t.step('ACH-14', 'Tap the reward of one that isn’t completed, a win effect', 'It plays on the podium, and says how far they’ve got', async () => { await p.tap(`${row('Climber')} .thumb`); await t.pass(1500); t.check.is('podium', await p.texts('#shb .podex .f span'), ['Sam', 'You', 'Zoe']); t.check.is('reward', await p.text('#shb .pill'), 'Win effect: Thunderstorm'); t.check.is('nothing to claim', await p.count('#shb .buy'), 0); await close(t, p); }, { picture: true });
    await t.step('ACH-15', 'Use the back gesture', 'Profile, wearing the robot, with 10 left to claim', async () => { await p.page.evaluate(() => history.back()); await p.page.waitForTimeout(60); await t.pass(200); t.check.that('profile', (await p.sees('#mecard')) && !(await p.sees('#achs'))); t.check.is('number', await p.text('#acach b'), '10'); t.check.is('avatar', await p.count('#meface .face[src*="/robot.webp"]'), 1); });
    await t.step('ACH-16', 'Look at Avatar, then Yours in the shop', 'The robot is in both. It isn’t for sale', async () => { await p.tap('#pickav'); t.check.is('heading', await p.text('#pick h2'), 'From achievements'); await p.tap('#nav [data-t=shop]'); await t.pass(300); await p.tap('#shop .chs button:text-is("Avatars")'); t.check.is('for sale', await p.count('#shop .it[aria-label^="Robot"]'), 0); await p.tap('#shop .chs button:text-is("Owned")'); t.check.is('yours', await p.page.evaluate(() => [...document.querySelectorAll('#shop .it')].map(x => x.getAttribute('aria-label'))), ['Robot, Rare, in use']); });
    await t.step('ACH-17', 'Finish the 25th round', 'It says so, but only once the round’s over. Tapping it on a main page opens Achievements', async () => { await t.pass(5000); await p.tap('#nav [data-t=home]'); await p.tap('.ms [data-v="1"]'); await p.tap('#create'); await t.pass(3700); await p.type((await p.words(t.dictionary)).slice(-3).map(x => x.w)); t.check.that('not during it', !(await p.sees('#notice'))); await p.tap('#finish'); await p.tap('#finish'); await t.pass(1500); t.check.is('told', await p.text('#notice small + b'), 'Settling In'); await p.tap('#notice'); await p.tap('#back'); await t.pass(300); }, { picture: true });
    await t.step('ACH-18', 'Sign in on another phone', 'The robot and the coins are claimed there too, and it isn’t told again about the others', async () => { await t.pass(6000); const r = await phone(t, 'Ib2', 1); await r.tap('#nav [data-t=account]'); await r.tap('#tin'); await r.fill('#acname', 'Ibrahim'); await r.fill('#acpass', 'password1'); await r.tap('#acgo'); await t.pass(6000); const s = await r.saved_(); t.check.is('claimed', [s.rwd, s.rwp], [['machine', 'double-digits'], ['double-digits']]); t.check.that('quiet', !(await r.sees('#notice'))); t.check.is('to claim', await r.text('#acach b'), '11'); await r.tap('#acsignout'); await r.tap('#shb .end'); await t.pass(3000); t.check.is('cleared on signing out', [(await r.saved_()).rwd, (await r.saved_()).rwp], [[], []]); });
  },
  'Wearing the hard ones': async t => {
    const all = ACHIEVEMENTS.map(x => x.id);
    const p = await phone(t, 'Ib', 0, { hist: { ...HISTORY, 'BCDFG-99': round({ s: 9000 }) } }), q = await phone(t, 'Sam', 1); await make(t, p, 'Ibrahim'); await make(t, q, 'Sam');
    const { uid } = await p.saved_(); const record = t.world.db.docs[`users/${uid}`]; const d = JSON.parse(record.d); record.d = JSON.stringify({ ...d, rwd: all, rwn: all });
    await p.tap('#nav [data-t=home]'); await p.tap('#nav [data-t=account]'); await t.pass(4000); await p.tap('#acach');
    const wear = async name => { await p.tap(`${row(name)} .got-it`); await t.pass(200); await p.tap('#shb .buy'); await close(t, p); };
    await t.step('ACH-30', 'Put on Grandmaster, Phoenix, Angel, Dragon’s cave, Flowering vine, Solid gold and Thunderstorm', 'All on', async () => { for (const name of ['Grandmaster', 'Reborn', 'Guardian', 'Lifer', 'Full Week', 'Treasure Hunter', 'Climber']) await wear(name); const s = await p.saved_(); t.check.is('saved', [s.ttl, s.pic, s.bdr, s.crd, s.lin, s.skin, s.eff], ['grand-master', 'phoenix', 'angel', 'cave', 'vine', 'solidgold', 'storm']); }, { picture: true });
    const tv = await t.phone('TV', { size: [1280, 720], at: '?tv' }); await t.pass(500);
    await t.step('ACH-31', 'Make a lobby with Sam and a TV', 'Both see all of it', async () => {
      await p.tap('#nav [data-t=home]'); await p.tap('#create'); await t.pass(400); const code = (await p.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, ''); await q.tap('#nav [data-t=home]'); await q.fill('#code', code); await q.press('Enter'); await t.pass(3000); const tvCode = (await tv.texts('.card .tl b')).join(''); await p.tap('#tvd summary'); await p.fill('#tvc', tvCode); await p.tap('#tvj'); await t.pass(4000);
      for (const [name, on, list] of [['Sam', q, '#peers'], ['TV', tv, '#tv']]) { for (let i = 0; i < 30 && !((await on.count(`${list} .live-angel`)) && (await on.count(`${list} .alive-phoenix`))); i++) await on.page.waitForTimeout(100); t.check.is(name, [await on.count(`${list} .live-angel`), await on.count(`${list} .alive-phoenix`), await on.count(`${list} [data-card=cave] > .cardfilm`), await on.count(`${list} .moves-grand`)], [1, 1, 1, 1]); }
    }, { picture: true });
    await t.step('ACH-32', 'Play a round', 'Gold tiles and leaves along the line', async () => { await startRound(t, p); t.check.is('tiles', await p.count('#grid.skin-solidgold'), 1); t.check.is('line', await p.count('#line.bought .sprouts'), 1); await findWords(t, [p, q], [[0, 1, 2], [3]]); await endRound(t, p); await untilPodium(t, p); await t.pass(3000); }, { picture: true });
    await t.step('ACH-33', 'Go to Border on Profile', 'The five from achievements are there. Taking Angel off goes back to the best from a level', async () => { await p.page.evaluate(() => document.querySelector('#lobby')); await p.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('rattle')); s.code = ''; s.view = 'home'; window.__s = JSON.stringify(s); addEventListener('pagehide', () => localStorage.setItem('rattle', window.__s)); }); await p.page.goto(p.page.url().split('#')[0]); await t.pass(3000); await p.tap('#nav [data-t=account]'); await p.tap('#pickbo'); t.check.is('won', await p.texts('#pick .won b'), ['Blades', 'Roses', 'Clockwork', 'Angel', 'Dragon']); await p.tap('#pick .fback'); await p.tap('#acach'); await p.tap(`${row('Guardian')} .got-it`); await p.tap('#shb .buy'); t.check.is('off', await p.text('#shb .buy'), 'Use it'); await close(t, p); await p.tap('#achs .fback'); t.check.is('border', await p.count('#meface .ring[src*="/border-30.webp"]'), 1); }, { picture: true });
  },
};

/** While claiming is paused. The ones above run again once CAN_CLAIM is on. */
const whenPaused = {
  'What there is': whenOn['What there is'],
  'While claiming is paused': async t => {
    const p = await phone(t, 'Ib', 0, { hist: HISTORY, days: DAYS });
    await t.step('ACH-40', 'Create an account after playing for a while', 'Nothing about achievements, and no number on the button', async () => { await make(t, p, 'Ibrahim'); t.check.that('quiet', !(await p.sees('#notice')) && !(await p.sees('#acach b'))); });
    await t.step('ACH-41', 'Tap Achievements', 'It says they can be claimed soon. Completed ones have Claim where the reward was, but it’s off', async () => { await p.tap('#acach'); t.check.is('says', await p.text('#achs .soon'), 'You’ll be able to claim these soon'); t.check.is('off', await p.page.evaluate(() => [...document.querySelectorAll('.arow.ready')].map(x => [x.querySelector('.claim').disabled, !!x.querySelector('.thumb')])), Array(7).fill([true, false])); }, { picture: true });
    await t.step('ACH-42', 'Open one that’s completed', 'The reward, with no button to claim it', async () => { await p.tap(`${row('Machine')} .tx`); t.check.is('reward', await p.text('#shb .pill'), 'Avatar: Robot'); t.check.is('buttons', await p.count('#shb .buy'), 0); await close(t, p); });
    await t.step('ACH-43', 'Open the app having claimed and worn rewards before', 'They’ve gone, and what came from the shop stays', async () => { const q = await phone(t, 'Sam', 1, { rwc: ['machine', 'lifer', 'word-dragon'], pic: 'robot', crd: 'cave', ttl: 'grand-master', bdr: 'dragon', lin: 'rope', own: ['rope'] }); await make(t, q, 'Sam'); const s = await q.saved_(); t.check.is('wearing', [s.pic, s.crd, s.ttl, s.lin], ['', '', '', 'rope']); t.check.is('border', await q.count('#meface .live-dragon'), 0); });
  },
};
export default CAN_CLAIM ? whenOn : whenPaused;
