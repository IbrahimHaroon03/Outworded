// Lists that could get very long stop growing and scroll instead.
import { saved } from '../lib/players.mjs';

const PEOPLE = 16;
const make = async (t, p, name) => { await p.tap('#nav [data-t=account]'); await p.fill('#acmail', `${name.toLowerCase()}@mail.com`); await p.fill('#acname', name); await p.fill('#acpass', 'password1'); await p.fill('#acpass2', 'password1'); await p.tap('#acgo'); await t.pass(6000); };
const look = (p, id) => p.page.evaluate(sel => { const box = document.querySelector(sel); return { height: box.offsetHeight, inside: box.scrollHeight, top: box.scrollTop, above: box.hasAttribute('data-above'), below: box.hasAttribute('data-below') }; }, id);
const BOARD = '#fboard .bw > div';

export default {
  'Lots of friends': async t => {
    const day = new Date(t.world.now).toISOString().slice(0, 10);
    const p = await t.phone('Ib', { saved: saved(0, {}, { name: '', days: { [day]: { s: 3, n: 2, w: ['garden', 'grade'], done: 1 } } }), push: { phone: 'Ib' } });
    await make(t, p, 'Ibrahim');
    const { uid } = await p.saved_();
    const docs = t.world.db.docs;
    for (let i = 0; i < PEOPLE; i++) {
      docs[`users/${uid}/friends/friend${i}`] = { name: `Friend ${String.fromCharCode(65 + i)}` };
      docs[`users/friend${i}/friends/${uid}`] = { name: 'Ibrahim' };
      docs[`daily/${day}/scores/friend${i}`] = { name: `Friend ${String.fromCharCode(65 + i)}`, s: 60 - i, n: 3, w: ['garden', 'grade', 'range'] };
    }
    docs[`daily/${day}/scores/${uid}`] = { name: 'Ibrahim', s: 3, n: 2, w: ['garden', 'grade'] };
    await p.reload(); await t.pass(65000);
    await t.step('LONG-01', 'Open Friends with 16 friends who have all played', 'Neither box takes over the page. The leaderboard starts at 1st, with your row kept in view', async () => {
      await p.tap('#nav [data-t=friends]'); await t.pass(4000); await p.page.waitForTimeout(700);
      t.check.is('scores', await p.count(`${BOARD} .r`), PEOPLE + 1); t.check.is('friends', await p.count('#frl .fr'), PEOPLE);
      const board = await look(p, BOARD); const friends = await look(p, '#frl');
      t.check.that(`leaderboard stops (${board.height} of ${board.inside})`, board.height < 370 && board.inside > 700);
      t.check.that(`friends stops (${friends.height} of ${friends.inside})`, friends.height < 400 && friends.inside > 700);
      t.check.that('you’re on show', await p.page.evaluate(sel => { const box = document.querySelector(sel).getBoundingClientRect(); const me = document.querySelector(`${sel} .mine`).getBoundingClientRect(); return me.top >= box.top && me.bottom <= box.bottom + 1; }, BOARD));
      t.check.is('more to see', [board.above, board.below, friends.above, friends.below], [false, true, false, true]); t.check.that('1st is too', await p.sees(`${BOARD} .r >> nth=0`));
    }, { picture: true });
    await t.step('LONG-02', 'Scroll the friends box to the end', 'The last friend is there and works, and the page hasn’t moved', async () => {
      await p.page.locator('#frl').scrollIntoViewIfNeeded(); const before = await p.page.evaluate(() => scrollY);
      await p.page.evaluate(() => { document.querySelector('#frl').scrollTop = 9999; }); await p.page.waitForTimeout(200);
      const box = await look(p, '#frl'); t.check.is('fades', [box.above, box.below], [true, false]); t.check.is('page', await p.page.evaluate(() => scrollY), before);
      await t.pass(3000); t.check.that('stays there', (await look(p, '#frl')).top > 300);
    }, { picture: true });
    await t.step('LONG-03', 'Open the last friend’s stats and come back', 'The box is where it was', async () => {
      await p.tap('#frl .fr:last-child .cmp'); await t.pass(1500); await p.tap('#fone .fback'); await t.pass(500);
      t.check.that('same place', (await look(p, '#frl')).top > 300);
    });
  },
  'Only a few friends': async t => {
    const p = await t.phone('Ib', { saved: saved(0, {}, { name: '' }), push: { phone: 'Ib' } });
    await make(t, p, 'Ibrahim');
    const { uid } = await p.saved_();
    for (let i = 0; i < 3; i++) t.world.db.docs[`users/${uid}/friends/friend${i}`] = { name: `Friend ${i}` };
    await p.reload(); await t.pass(5000);
    await t.step('LONG-10', 'Open Friends with 3 friends', 'The box is only as tall as it needs to be', async () => {
      await p.tap('#nav [data-t=friends]'); await t.pass(3000); const box = await look(p, '#frl'); t.check.that('fits', box.inside <= box.height + 1); t.check.is('fades', [box.above, box.below], [false, false]);
    }, { picture: true });
  },
};
