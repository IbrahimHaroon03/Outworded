// Customise: every kind, on a normal and a very small phone.
import { saved } from '../lib/players.mjs';

const OWNED = ['wood', 'galaxy', 'crystal', 'rainbow', 'rainbow+', 'line-pink', 'vowel-thief', 'golden-touch', 'reef', 'tide', 'bubbles', 'hearts', 'fiddle', 'island', 'n1', 'r1', 'border-30'];
const make = async (t, p, name) => {
  await p.tap('#nav [data-t=account]');
  await p.fill('#acmail', `${name.toLowerCase()}@mail.com`);  await p.fill('#acname', name);
  await p.fill('#acpass', 'password1');
  await p.fill('#acpass2', 'password1');
  await p.tap('#acgo');
  await t.pass(6000);
};
const record = { i: 2, s: 8000, n: 15, ln: { 3: 15 }, w: ['plant'], solo: 0, dy: 0, p: 3, won: 1, pos: 1, tie: 0 };
const go = (p, name) => p.tap(`#pick .chs button:text-is("${name}")`);
const names = p => p.page.evaluate(() => [...document.querySelectorAll('.custall [data-is]')].map(x => x.getAttribute('aria-label')));

export default {
  'Everything you own': async t => {
    const p = await t.phone('Ib', { saved: saved(0, {}, { name: '', hist: { 'BCDFG-1': record } }), push: { phone: 'Ib' } });
    await make(t, p, 'Ibrahim');
    await t.pass(3000);
    const { uid } = await p.saved_();
    await t.step('CUST-01', 'Get some things on another phone, then open Profile', 'Customise says how many are new', async () => {
      t.check.that('nothing at first', !(await p.sees('#cust b')));
      t.world.wallets[uid].owned = OWNED;
      await p.tap('#nav [data-t=shop]'); await t.pass(65000); await p.tap('#nav [data-t=home]'); await p.tap('#nav [data-t=shop]'); await t.pass(3000); await p.tap('#nav [data-t=account]'); await t.pass(3000);
      t.check.is('number', await p.text('#cust b'), '16');
    }, { picture: true });
    await t.step('CUST-02', 'Tap Customise', 'It opens on Avatars, with the new ones first and dots on the other kinds', async () => {
      await p.tap('#cust'); await t.pass(300);
      t.check.is('kind', await p.text('#pick .chs [aria-pressed=true]'), 'Avatars');
      t.check.is('dots', await p.texts('#pick .custnew'), ['Borders', 'Titles', 'Name cards', 'Tiles', 'Lines', 'Win effects', 'Music']);
      t.check.is('new', await p.count('.custall .newtag'), 2);
    }, { picture: true });
    const lists = {
      Borders: null,
      Titles: ['No title', 'Golden Touch, new', 'Vowel Thief, new'],
      'Name cards': ['Plain', 'Under the sea, new', 'Rolling sea, new'],
      Tiles: ['Plain', 'Wood, new', 'Galaxy, new', 'Crystal, new'],
      Lines: ['Plain', 'Pink, new', 'Rainbow, new', 'Rainbow, animated, new'],
      'Win effects': ['Confetti', 'Hearts, new', 'Bubbles, new'],
      Music: ['Usual', 'Fiddle, new', 'Island, new'],
    };
    const wear = { Borders: 'Ocean border, new', Titles: 'Golden Touch, new', 'Name cards': 'Under the sea, new', Tiles: 'Galaxy, new', Lines: 'Rainbow, animated, new', 'Win effects': 'Hearts, new', Music: 'Island, new' };
    for (const [i, kind] of Object.keys(lists).entries()) {
      await t.step(`CUST-1${i}`, `Open ${kind}, pick one and tap Use it`, 'It shows at the top, then has the tick', async () => {
        await go(p, kind); await t.pass(300);
        if (lists[kind]) t.check.is('all there', (await names(p)).sort(), [...lists[kind]].sort());
        await p.tap(`.custall [aria-label="${wear[kind]}"]`); await t.pass(500);
        t.check.is('ringed', await p.count('.custall [data-is][aria-pressed=true]'), 1);
        if (kind === 'Tiles' || kind === 'Lines') { t.check.is('a word joined up', await p.count('.custsee .tb .on'), 4); }
        if (kind === 'Name cards') { const look = () => p.page.evaluate(() => getComputedStyle(document.querySelector('.custsee .ncard')).background); const reef = await look(); await p.tap('.custall [data-is="tide"]'); const tide = await look(); await p.tap('.custall [data-is=""]'); const plain = await look(); t.check.is('each card looks different at the top', new Set([reef, tide, plain]).size, 3); await p.tap('.custall [data-is="reef"]'); }
        t.check.that('the picture is there', await p.sees('.custsee > *'));
        if (kind === 'Borders') { t.check.is('switch', await p.text('.pickof [aria-pressed=true]'), 'Still'); await p.tap('.pickof button >> nth=1'); } await p.tap('#pick .sure button'); await t.pass(300);
        t.check.is('ticks', await p.page.evaluate(() => [...document.querySelectorAll('.custall .owntick')].map(x => x.parentNode.getAttribute('aria-label'))), [wear[kind]]);
        t.check.that('no button', !(await p.sees('#pick .sure button')));
        t.check.that('fits', await p.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }, { picture: true });
    }
    await t.step('CUST-19', 'Scroll down Avatars and pick one near the end', 'The picture at the top stays on the screen and changes', async () => {
      await go(p, 'Avatars'); await p.page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await t.pass(300); await p.page.waitForTimeout(300);
      t.check.that('still there', await p.page.evaluate(() => { const { top, bottom } = document.querySelector('.custsee').getBoundingClientRect(); return scrollY > 200 && !!document.querySelector('.custsee.pinned') && top >= 0 && bottom < innerHeight / 2; }));
      const last = p.page.locator('.faces button').last(); await last.click(); const id = await last.getAttribute('data-is'); await p.page.waitForTimeout(400);
      t.check.is('shows it', await p.count(`.custsee .face[src*="/${id}.webp"]`), 1);
    }, { picture: true });
    await t.step('CUST-20', 'Look at what’s saved', 'All of them are on', async () => {
      const s = await p.saved_();
      t.check.is('on', [s.bdr, s.bds, s.ttl, s.crd, s.skin, s.lin, s.lis, s.eff, s.mpk], [30, 0, 'golden-touch', 'reef', 'galaxy', 'rainbow', 0, 'hearts', 'island']);
    });
    await t.step('CUST-21', 'Pick the still Rainbow and use it, then go back to Plain', 'The tick moves', async () => {
      await go(p, 'Lines'); await p.tap('.custall [data-is="rainbow"]'); await p.tap('#pick .sure button'); t.check.is('still', (await p.saved_()).lis, 1); t.check.is('tick', await p.count('.custall [data-is="rainbow"] .owntick'), 1);
      await p.tap('.custall [data-is=""]'); await p.tap('#pick .sure button'); t.check.is('off', (await p.saved_()).lin, '');
    });
    await t.step('CUST-22', 'Listen to some music, then open Home', 'It goes back to the usual tune', async () => {
      await go(p, 'Music'); await p.tap('.custsee .hear button >> nth=1'); t.check.is('listening', await p.count('.custsee .hear [aria-pressed=true]'), 1); await p.tap('#nav [data-t=home]'); await p.tap('#nav [data-t=account]'); t.check.that('Profile again', await p.sees('#mecard')); t.check.that('nothing new', !(await p.sees('#cust b')));
    });
    await t.step('CUST-23', 'Sign in on another phone', 'Nothing is marked as new there', async () => {
      const q = await t.phone('Other', { size: [320, 568], saved: saved(1, {}, { name: '' }), push: { phone: 'Ib2' } }); await q.tap('#nav [data-t=account]'); await q.tap('#tin'); await q.fill('#acmail', 'ibrahim@mail.com'); await q.fill('#acpass', 'password1'); await q.tap('#acgo'); await t.pass(9000);
      t.check.that('no number', !(await q.sees('#cust b'))); await q.tap('#cust'); await go(q, 'Name cards'); t.check.is('cards', (await names(q)).length, 3); t.check.that('fits', await q.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (process.env.SHOTS) for (const kind of ['Avatars', 'Borders', 'Titles', 'Name cards', 'Tiles', 'Win effects', 'Music']) { await go(q, kind); await q.page.waitForTimeout(600); await q.page.screenshot({ path: `${process.env.SHOTS}/small-${kind.split(' ')[0]}.png` }); }
    }, { picture: true });
  },
};
