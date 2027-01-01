import { saved } from '../lib/players.mjs';

// A finger going across the page, in steps, as touches.
const finger = (p, from, to, { hold = 0, on = 'main', lift = true, quick = false, holding = null, steps = 10 } = {}) =>
  p.page.evaluate(async ([from, to, on, hold, lift, quick, holding, steps]) => {
    const target = document.querySelector(on);
    let time = performance.now();
    const other = holding ? [new Touch({ identifier: 9, target, clientX: holding[0], clientY: holding[1] })] : [];
    const say = (type, x, y) => {
      const touch = new Touch({ identifier: 1, target, clientX: x, clientY: y });
      const event = new TouchEvent(type, { touches: [...other, ...(type === 'touchend' ? [] : [touch])], changedTouches: [touch], bubbles: true, cancelable: true });
      Object.defineProperty(event, 'timeStamp', { value: time });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    };
    say('touchstart', ...from);
    let stopped = false;
    for (let i = 1; i <= steps; i++) { time += quick ? 6 : 40; stopped = say('touchmove', from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps); }
    time += hold;
    if (lift) say('touchend', ...to);
    return stopped;
  }, [from, to, on, hold, lift, quick, holding, steps]);
const view = p => p.attr('#nav [aria-current]', 'data-t');
const place = p => p.page.evaluate(() => document.querySelector('main > section:not([hidden])').style.transform);

export default {
  'Swiping between pages': async t => {
    const p = await t.phone('Ib', { saved: saved(0) });
    await t.step('SWIPE-01', 'Swipe left four times from Home', 'Stats, Friends, Shop, then Profile, each lit on the bar', async () => { for (const tab of ['stats', 'friends', 'shop', 'account']) { await finger(p, [300, 400], [120, 410]); await p.settle(); await t.pass(200); t.check.is(tab, await view(p), tab); t.check.is('in place', await place(p), ''); } });
    await t.step('SWIPE-02', 'Swipe left again', 'Profile is the last, so it stays', async () => { await finger(p, [300, 400], [60, 400]); await p.settle(); t.check.is('page', await view(p), 'account'); t.check.is('in place', await place(p), ''); });
    await t.step('SWIPE-03', 'Swipe right twice', 'Friends', async () => { await finger(p, [80, 400], [280, 400]); await p.settle(); await finger(p, [80, 400], [280, 400]); await p.settle(); t.check.is('page', await view(p), 'friends'); });
    await t.step('SWIPE-04', 'Hold the page partway across', 'It follows the finger, with the next page beside it', async () => { await finger(p, [300, 400], [200, 400], { lift: false }); t.check.has('moved', await place(p), /translate3d\(-(8|9)\d/); t.check.is('the next page beside it', await p.page.evaluate(() => [...document.querySelectorAll('main > .beside')].map(x => [x.id, x.hidden, x.getBoundingClientRect().left > 200])), [['shop', false, true]]); }, { picture: true });
    await t.step('SWIPE-05', 'Move a little and let go slowly', 'It goes back', async () => { await finger(p, [300, 400], [250, 400], { hold: 200 }); await p.settle(); t.check.is('page', await view(p), 'friends'); t.check.is('in place', await place(p), ''); });
    await t.step('SWIPE-06', 'A short quick flick', 'Changes page', async () => { await finger(p, [300, 400], [240, 400], { quick: true }); await p.settle(); t.check.is('page', await view(p), 'shop'); await p.tap('#nav [data-t=account]'); });
    await t.step('SWIPE-07', 'Scroll down, and go diagonally', 'Stays, and the page can scroll', async () => { t.check.is('left to scroll', await finger(p, [200, 500], [180, 200]), false); t.check.is('diagonal', await finger(p, [300, 500], [180, 350]), false); t.check.is('page', await view(p), 'account'); });
    await t.step('SWIPE-08', 'Swipe on the vibration slider, and on the bar', 'Left to the slider and the bar', async () => { await finger(p, [100, 400], [300, 400], { on: '#account .vs1 input' }); await finger(p, [100, 400], [300, 400], { on: '#nav' }); t.check.is('page', await view(p), 'account'); });
    await t.step('SWIPE-08b', 'Swipe on the avatar packs in the shop', 'Left to the packs, which go sideways', async () => { await p.tap('#nav [data-t=shop]'); await p.tap('#shop .chs button:text-is("Avatars")'); await t.pass(300); t.check.is('stopped', await finger(p, [300, 300], [60, 300], { on: '#shop .packs .pack' }), false); t.check.is('page', await view(p), 'shop'); t.check.that('there’s more to see', await p.page.evaluate(() => { const x = document.querySelector('.packs'); return x.scrollWidth > x.clientWidth * 2; })); await p.tap('#nav [data-t=account]'); });
    await t.step('SWIPE-10', 'Swipe from close to the edge, then in a curve as a thumb does, then short and slow', 'Changes page each time', async () => { await finger(p, [6, 400], [200, 400]); await p.settle(); t.check.is('edge', await view(p), 'shop'); await finger(p, [80, 400], [200, 310]); await p.settle(); t.check.is('curve', await view(p), 'friends'); await finger(p, [100, 400], [175, 405], { hold: 300 }); await p.settle(); t.check.is('short', await view(p), 'stats'); });
    await t.step('SWIPE-09', 'Swipe with a panel open, and in the lobby', 'Nothing happens', async () => { await p.tap('#nav [data-t=home]'); await p.tap('#create'); await t.pass(300); await finger(p, [300, 400], [100, 400]); t.check.that('lobby', await p.sees('#lobby')); });
  },
  'Swiping on a tablet': async t => {
    for (const [name, size] of [['Upright', [924, 1400]], ['Sideways', [1480, 844]], ['Small', [744, 1133]]]) {
      const p = await t.phone(name, { saved: saved(0), size }), [w, h] = size, y = h / 2, go = async (what, want, ...a) => { await finger(p, ...a); await p.settle(); await t.pass(200); t.check.is(what, await view(p), want); };
      await t.step('SWIPE-20-' + name, 'Swipe no further than on a phone, slowly, then quickly enough to be noticed only once', 'Changes page each time', async () => { await go('slow', 'stats', [w / 2, y], [w / 2 - 65, y], { hold: 300 }); await go('quick', 'friends', [w / 2, y], [w / 2 - 50, y], { quick: true, steps: 1 }); });
      await t.step('SWIPE-21-' + name, 'Swipe with a thumb holding the side of the tablet', 'Changes page', async () => { await go('left', 'shop', [w / 2, y], [w / 2 - 200, y], { holding: [15, y] }); await go('right', 'friends', [w / 2, y], [w / 2 + 200, y], { holding: [w - 15, y] }); });
      await t.step('SWIPE-22-' + name, 'Move one of two fingers that are both in the middle', 'Nothing, as they’re zooming in', async () => { await go('page', 'friends', [w / 2, y], [w / 2 - 200, y], { holding: [w / 2 + 50, y] }); });
    }
  },
};
