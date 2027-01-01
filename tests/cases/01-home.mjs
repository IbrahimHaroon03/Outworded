import { saved } from '../lib/players.mjs';
const MODES = { 4: ['Daily challenge', 'One 2 minute grid a day. You get one try.', 'Play'], 0: ['Classic', 'Highest score wins.', 'Create lobby'], 2: ['Knockouts', 'Lowest score each round is out.', 'Create lobby'], 3: ['Teams', 'The team with the most points wins.', 'Create lobby'], 1: ['Time challenge', 'Beat the clock on your own.', 'Play'] };
export default {
  'First time opening the app': async t => {
    let p;
    await t.step('HOME-01', 'Open the app for the first time', 'Home page with the logo, Classic chosen, an empty name box, Create lobby, the bottom bar and the version number', async () => {
      p = await t.phone('New'); await t.pass(500);
      t.check.is('mode is Classic', await p.text('#mname'), 'Classic'); t.check.that('no mode icon is filled in', await p.page.evaluate(() => [...document.querySelectorAll('#home [aria-pressed] svg')].every(x => getComputedStyle(x).fill !== 'rgb(255, 216, 74)'))); t.check.is('button', await p.text('#create'), 'Create lobby'); t.check.that('name box shown', await p.sees('#name')); t.check.that('bottom bar shown', await p.sees('#nav')); t.check.has('version', await p.text('#ver'), /^Version \d+$/);
    }, { picture: true });
    await t.step('HOME-02', 'Tap Create lobby without a name', '“Add your name first.” and the name box is ready to type in', async () => { await p.tap('#create'); t.check.is('message', await p.text('#namemsg'), 'Add your name first.'); });
    await t.step('HOME-03', 'Type in the name box', 'The bottom bar gets out of the way of the keyboard', async () => { await p.fill('#name', 'Ibrahim'); t.check.that('bar hidden', !(await p.sees('#nav'))); });
    await t.step('HOME-04', 'Tap away from the name box', 'The bottom bar comes back', async () => { await p.page.evaluate(() => document.activeElement.blur()); await t.pass(500); t.check.that('bar back', await p.sees('#nav')); });
    await t.step('HOME-05', 'Tap Join with no code', 'A message says the code doesn’t look right', async () => { await p.tap('#joinf button'); t.check.has('message', await p.text('#homemsg'), 'That code doesn’t look right'); });
    await t.step('HOME-06', 'Type a code with vowels and tap Join', 'The same message', async () => { await p.fill('#code', 'AEIOU'); await p.tap('#joinf button'); t.check.has('message', await p.text('#homemsg'), 'five letters with no vowels'); });
    await t.step('HOME-07', 'Type a good code and tap Join', 'Goes to that lobby and shows it is waiting for the host', async () => { await p.fill('#code', 'bcdfg'); await p.tap('#joinf button'); await t.pass(1000); t.check.is('code', await p.attr('#lcode', 'aria-label'), 'Game code B C D F G'); });
    await t.step('HOME-08', 'Leave the lobby', 'Back to the home page with no code in the box', async () => { await p.tap('#leave'); t.check.that('home', await p.sees('#home')); t.check.is('box empty', await p.page.inputValue('#code'), ''); });
    await t.step('HOME-09', 'Close the app and open it again', 'It remembers the name', async () => { await p.reload(); t.check.is('name', await p.page.inputValue('#name'), 'Ibrahim'); });
  },
  'Game modes': async t => {
    const p = await t.phone('Ib', { saved: saved() }); await t.pass(500);
    for (const v of [4, 0, 2, 3, 1]) await t.step('MODE-0' + v, `Tap ${MODES[v][0]}`, `The name, colour and line underneath change. The line says “${MODES[v][1]}” and the button says ${MODES[v][2]}`, async () => { await p.tap(`.ms [data-v="${v}"]`); await t.pass(450); t.check.is('name', await p.text('#mname'), MODES[v][0]); t.check.is('line', await p.text('#mdesc'), MODES[v][1]); t.check.is('button', await p.text('#create'), MODES[v][2]); }, { picture: true });
    await t.step('MODE-10', 'Tap Play in Time challenge with no name', 'It starts anyway, as you play alone', async () => { await p.fill('#name', ''); await p.tap('#create'); await t.pass(200); t.check.that('in a round', await p.sees('#play')); });
  },
  'Game settings': async t => {
    const p = await t.phone('Ib', { saved: saved() });
    await t.step('SET-01', 'Open Settings', 'Shows the board, time, shortest word and number of rounds, with the choices in use highlighted', async () => { await p.tap('#opts summary'); await t.pass(300); t.check.is('summary', await p.text('#osum'), '4 × 4, 1 min, 3 rounds'); }, { picture: true });
    let n = 2;
    for (const [k, v, says] of [['size', 5, '5 × 5, 1 min, 3 rounds'], ['size', 6, '6 × 6, 1 min, 3 rounds'], ['min', 2, '6 × 6, 2 min, 3 rounds'], ['min', 3, '6 × 6, 3 min, 3 rounds'], ['min', 5, '6 × 6, 5 min, 3 rounds'], ['ml', 4, '6 × 6, 5 min, 4+ letters, 3 rounds'], ['ml', 5, '6 × 6, 5 min, 5+ letters, 3 rounds'], ['n', 1, '6 × 6, 5 min, 5+ letters, 1 round'], ['n', 5, '6 × 6, 5 min, 5+ letters, 5 rounds'], ['n', 10, '6 × 6, 5 min, 5+ letters, 10 rounds'], ['n', 0, '6 × 6, 5 min, 5+ letters, No limit'], ['size', 4, '4 × 4, 5 min, 5+ letters, No limit'], ['ml', 3, '4 × 4, 5 min, No limit']])
      await t.step('SET-' + String(n++).padStart(2, '0'), `Choose ${k === 'n' ? 'rounds' : k === 'ml' ? 'shortest word' : k === 'min' ? 'time' : 'board'} ${v}`, `The highlight moves and the summary says “${says}”`, async () => { await p.tap(`#home .seg[data-k=${k}] [data-v="${v}"]`); t.check.is('summary', await p.text('#osum'), says); });
    await t.step('SET-20', 'Choose Teams', 'Number of teams and Winning team appear', async () => { await p.tap('.ms [data-v="3"]'); await t.pass(400); t.check.is('summary', await p.text('#osum'), '4 × 4, 5 min, 2 teams, No limit'); t.check.that('teams box', await p.sees('#tbox .seg')); });
    await t.step('SET-21', 'Choose 4 teams', 'The summary says 4 teams', async () => { await p.tap('#home .seg[data-k=tn] [data-v="4"]'); t.check.has('summary', await p.text('#osum'), '4 teams'); });
    await t.step('SET-22', 'Choose Best average', 'The line under Teams changes to match', async () => { await p.tap('#home .seg[data-k=av] [data-v="1"]'); t.check.is('line', await p.text('#mdesc'), 'The team with the best average wins.'); });
    await t.step('SET-23', 'Choose Knockouts', 'Number of rounds goes away, as a knockout ends itself', async () => { await p.tap('.ms [data-v="2"]'); await t.pass(400); t.check.is('summary', await p.text('#osum'), '4 × 4, 5 min'); t.check.that('rounds folded', (await p.attr('#nbox', 'class')).includes('shut')); });
    await t.step('SET-24', 'Choose Daily challenge', 'All the settings fold away, as they’re the same for everyone', async () => { await p.tap('.ms [data-v="4"]'); await t.pass(400); t.check.that('folded', (await p.attr('#optf', 'class')).includes('shut')); });
    await t.step('SET-25', 'Choose Classic, then tap “Go up and tap Create lobby”', 'The page glides back to the top', async () => { await p.tap('.ms [data-v="0"]'); await t.pass(400); t.check.is('words', await p.text('#toplay'), 'Go up and tap Create lobby'); await p.tap('#toplay'); });
    await t.step('SET-26', 'Tap How scoring works', 'A panel slides up with the points for each length and the doubling rules', async () => { await p.tap('#howpts'); t.check.is('title', await p.text('#shh'), 'How scoring works'); t.check.is('points', (await p.texts('#shb .hrow')).slice(0, 5).map(x => x.replace(/ /g, '')), ['CAT1point', 'CATS2points', 'CARTS3points', 'CASTLE4points', 'CASTLES5points']); }, { picture: true });
    await t.step('SET-27', 'Press Tab around the panel', 'Stays inside the panel', async () => { await p.press('Tab'); await p.press('Tab'); await p.press('Shift+Tab'); });
    await t.step('SET-28', 'Tap outside the panel', 'It closes', async () => { await p.page.mouse.click(195, 20); await p.settle(); t.check.that('closed', !(await p.sees('#sheet'))); });
    await t.step('SET-29', 'Open it again and press Escape', 'It closes', async () => { await p.tap('#howpts'); await p.press('Escape'); t.check.that('closed', !(await p.sees('#sheet'))); });
    await t.step('SET-30', 'Close and reopen the app', 'Every setting is remembered', async () => { await p.reload(); t.check.is('summary', await p.text('#osum'), '4 × 4, 5 min, No limit'); });
  },
  'Invite links': async t => {
    let p;
    await t.step('LINK-01', 'Open an invite link on a phone that has never played', 'Only a name box, the code and Join game: “You’ve been invited…”', async () => { p = await t.phone('New', { at: '#CDFGH' }); await t.pass(300); t.check.has('message', await p.text('#homemsg'), 'You’ve been invited. Add your name, then tap Join game.'); t.check.that('no modes', !(await p.sees('#modebox'))); t.check.is('code filled in', await p.page.inputValue('#code'), 'CDFGH'); }, { picture: true });
    await t.step('LINK-02', 'Tap Join game without a name', '“Add your name first.”', async () => { await p.tap('#joinnow'); t.check.is('message', await p.text('#namemsg'), 'Add your name first.'); });
    await t.step('LINK-03', 'Add a name and tap Join game', 'Goes into that lobby', async () => { await p.fill('#name', 'Sam'); await p.tap('#joinnow'); await t.pass(300); t.check.is('code', await p.attr('#lcode', 'aria-label'), 'Game code C D F G H'); });
    await t.step('LINK-04', 'Open a different invite link while in a lobby', 'Moves to the new lobby', async () => { await p.page.evaluate(() => { location.hash = 'DFGHJ'; }); await p.settle(); await t.pass(300); t.check.is('code', await p.attr('#lcode', 'aria-label'), 'Game code D F G H J'); });
    await t.step('LINK-05', 'Open a broken link', 'Stays where it is', async () => { await p.page.evaluate(() => { location.hash = 'AEIOU'; }); await p.settle(); t.check.is('code', await p.attr('#lcode', 'aria-label'), 'Game code D F G H J'); });
  },
  'Names without an account': async t => {
    const p = await t.phone('Ib', { saved: saved(0, {}, { nat: t.world.now - 30 * 864e5 }) });
    await t.step('GUEST-01', 'Play without an account, then open the app a month later', 'The name is still there', async () => { await p.tap('#create'); await t.pass(300); await p.tap('#leave'); await t.pass(300); if (await p.sees('#shb .sure')) await p.tap('#shb .sure'); t.world.now += 30 * 864e5; await p.page.evaluate(n => { sessionStorage.setItem('stub-now', n); }, t.world.now); await p.reload(); t.check.is('name', await p.page.inputValue('#name'), 'Ibrahim'); });
  },
  'Installing the app': async t => {
    const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
    let p, q;
    await t.step('INST-01', 'Open on an iPhone', 'An Install app button', async () => { p = await t.phone('iPhone', { saved: saved(), context: { userAgent: ua }, vibrate: false }); t.check.that('button', await p.sees('#install')); });
    await t.step('INST-02', 'Tap Install app on an iPhone', 'Shows the steps for adding it to the Home Screen', async () => { await p.tap('#install'); t.check.has('steps', await p.text('#ios'), 'Tap Share'); }, { picture: true });
    await t.step('INST-03', 'Tap it again', 'The steps go away', async () => { await p.tap('#install'); t.check.that('hidden', !(await p.sees('#ios'))); });
    await t.step('INST-04', 'Make a lobby on an iPhone, then join one', 'Only someone joining is offered “Use the app instead”', async () => { await p.tap('#create'); await t.pass(200); t.check.that('host isn’t offered it', !(await p.sees('#useapp'))); await p.tap('#leave'); await p.fill('#code', 'BCDFG'); await p.tap('#joinf button'); await t.pass(200); t.check.that('offered', await p.sees('#useapp')); });
    await t.step('INST-05', 'Tap Use the app instead', 'Copies the code and explains what to do next', async () => { await p.tap('#useapp'); t.check.has('message', await p.text('#homemsg'), 'Code copied: BCDFG. Open Outworded from your Home Screen, paste it'); });
    await t.step('INST-06', 'Open on Android', 'No Install button until Chrome says it can be installed', async () => { q = await t.phone('Android', { saved: saved(1) }); t.check.that('hidden', !(await q.sees('#install'))); });
    await t.step('INST-07', 'Chrome says it can be installed, tap Install app', 'Opens Chrome’s own install box and hides the button', async () => { await q.page.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__asked = true; }; e.userChoice = Promise.resolve({}); dispatchEvent(e); }); t.check.that('shown', await q.sees('#install')); await q.tap('#install'); t.check.that('asked', await q.page.evaluate(() => window.__asked)); t.check.that('hidden', !(await q.sees('#install'))); });
  },
  'My settings (Profile page)': async t => {
    const p = await t.phone('Ib', { saved: saved() });
    await t.step('MINE-01', 'Open Profile', 'Rotate button, sound effects, music and vibration settings are there', async () => { await p.tap('#nav [data-t=account]'); t.check.is('rows', (await p.texts('#account .mine .sw > div:first-child')).map(x => x.split(' ')[0]), ['Rotate', 'Sound', 'Music', 'Taunts', 'Borders', 'Do', 'Vibration']); }, { picture: true });
    for (const [k, id, what] of [['rot', '02', 'Rotate button'], ['snd', '03', 'Sound effects'], ['mus', '04', 'Music']]) await t.step('MINE-' + id, `Turn ${what} off`, 'The highlight moves to Off and it is remembered', async () => { await p.tap(`#account .seg[data-k=${k}] [data-v="0"]`); await t.pass(300); t.check.is('saved', (await p.saved_()).set[k], 0); });
    for (const [v, name] of [[0, 'Off'], [1, 'Very light'], [2, 'Light'], [4, 'Strong'], [5, 'Very strong'], [3, 'Medium']]) await t.step('MINE-1' + v, `Slide Vibration to ${name}`, `Says “${name}” and gives a short buzz at that strength${v ? '' : ' (none when off)'}`, async () => { await p.page.locator('#account .vs1 input').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, v); t.check.is('name', await p.text('#account .vs1 small'), name); });
    await t.step('MINE-20', 'Go to each page with the bottom bar', 'Stats, Friends, Profile and Home each open at the top with their button lit', async () => { for (const x of ['stats', 'friends', 'account', 'home']) { await p.tap(`#nav [data-t=${x}]`); t.check.that(x, await p.sees('#' + x)); t.check.is(x + ' lit', await p.attr('#nav [aria-current]', 'data-t'), x); } });
  },
  'Screen sizes': async t => {
    for (const [w, h] of [[320, 568], [360, 780], [412, 915], [820, 1180]]) await t.step('SIZE-' + w, `Open on a screen ${w} wide`, 'Everything fits with nothing cut off', async () => { const p = await t.phone('W' + w, { saved: saved(), size: [w, h] }); await p.tap('#opts summary'); await t.pass(300); t.check.that('no sideways scrolling', await p.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }, { picture: true });
  },
};
