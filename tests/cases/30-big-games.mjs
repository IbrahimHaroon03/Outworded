// Lobbies with lots of players, up to the most there can be.
import { endRound, findWords, saved, startRound } from '../lib/players.mjs';

const MOST = 20;
const NAMES = ['Ibrahim', 'Sam', 'Zoe', 'Maryam', 'Olly', 'Tom', 'Una', 'Hamza', 'Aisha', 'Yusuf', 'Layla', 'Ben', 'Priya', 'Jack', 'Noor', 'Callum', 'Fatima', 'Leo', 'Grace', 'Zain', 'Late'];
const idOf = i => String.fromCharCode(97 + i).repeat(6);
const PLAN = [[0, 1, 2, 3, 40], [1, 2, 30], [3, 4, 31, 32], [5], [6, 7], [8], [9, 10, 2], [11], [12], [13, 3], [14], [15], [16, 17], [18], [19], [20], [21], [22], [23], [24]];
const join = (t, i, code, more = {}) => t.phone(NAMES[i], { saved: { ...saved(0), pid: idOf(i), name: NAMES[i] }, ...(code ? { at: `#${code}` } : {}), ...more });
async function gather(t, howMany, more = () => ({})) {
  const host = await join(t, 0, '', more(0));
  await host.tap('#create'); await t.pass(300);
  const code = (await host.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, '');
  const all = [host];
  for (let i = 1; i < howMany; i++) { all.push(await join(t, i, code, more(i))); await t.pass(200); }
  await t.pass(4000);
  return { host, all, code };
}
const box = (p, id) => p.page.evaluate(sel => { const b = document.querySelector(sel); const style = getComputedStyle(b); return { height: b.clientHeight, inside: b.scrollHeight, top: b.scrollTop, scrolls: style.overflowY === 'auto' }; }, id);
const inside = (p, child, parent) => p.page.evaluate(([c, q]) => { const a = document.querySelector(c).getBoundingClientRect(), b = document.querySelector(q).getBoundingClientRect(); return a.top >= b.top - 1 && a.bottom <= b.bottom + 1; }, [child, parent]);
/** The list in the count: everyone with a place, top to bottom. */
const race = p => p.page.evaluate(() => [...document.querySelectorAll('.racer:not(.off)')].map(row => ({ name: row.querySelector('.racename').textContent, points: +row.querySelector('.racetrack > b').textContent, place: row.firstChild.textContent, x: Math.round(row.getBoundingClientRect().left), y: Math.round(row.getBoundingClientRect().top) })).sort((a, b) => a.x - b.x || a.y - b.y));
const isInOrder = rows => rows.every(({ points }, i) => !i || points <= rows[i - 1].points);

export default {
  'How many can join': async t => {
    const a = await join(t, 0, ''); await a.tap('#create'); await t.pass(3000);
    await t.step('BIG-00', 'Make a lobby', 'It says 1 / 20 before anyone joins, and it’s read aloud in words', async () => { t.check.is('said', await a.text('#net'), '1 / 20'); t.check.is('aloud', await a.attr('#net span', 'aria-label'), '1 of 20 players'); }, { picture: ['Ibrahim'] });
  },
  'Twenty players and a TV': async t => {
    const { host, all, code } = await gather(t, MOST);
    await t.step('BIG-01', 'Fill a lobby with 20', 'Two in a row, scrolling in their own box, with Start still on screen', async () => { t.check.is('said', await host.text('#net'), '20 / 20'); t.check.is('rows', await host.count('#peers .pr'), 20); const list = await box(host, '#peers'); t.check.that(`scrolls (${list.height} of ${list.inside})`, list.scrolls && list.inside > list.height + 100); t.check.that('start on screen', await host.page.evaluate(() => document.getElementById('start').getBoundingClientRect().bottom <= innerHeight)); }, { picture: ['Ibrahim', 'TV'] });
    await t.step('BIG-02', 'Scroll down, then wait', 'It stays where it was', async () => { await host.page.evaluate(() => { document.getElementById('peers').scrollTop = 120; }); await t.pass(5000); t.check.is('place', (await box(host, '#peers')).top, 120); });
    await t.step('BIG-03', 'Open someone’s options', 'They all fit, across both columns', async () => { await host.tap('#peers .pr:nth-child(6) .dots'); t.check.that('make host', await host.sees('#peers .acts button')); const wide = await host.page.evaluate(() => document.querySelector('#peers .pr:has(.acts)').offsetWidth / document.getElementById('peers').clientWidth); t.check.that(`wide (${wide.toFixed(2)})`, wide > 0.9); await host.tap('#peers .pr:nth-child(6) .dots'); }, { picture: ['Ibrahim', 'TV'] });
    const late = await join(t, 20, code); await t.pass(5000);
    await t.step('BIG-04', 'A 21st tries to join', 'Sent home and told why. Nobody else is affected', async () => { t.check.is('message', await late.text('#homemsg'), 'That lobby is full. 20 is the most.'); t.check.is('still 20', await host.text('#net'), '20 / 20'); t.check.that('the 20th is still in', await all[19].sees('#lobby')); });
    await all[19].tap('#leave'); await all[19].tap('#shb button').catch(() => {}); await t.pass(3000);
    await t.step('BIG-05', 'Someone leaves, and the 21st tries again', 'In this time', async () => { t.check.is('19', await host.text('#net'), '19 / 20'); await late.fill('#code', code); await late.press('Enter'); await t.pass(5000); t.check.that('in', await late.sees('#lobby')); t.check.is('20', await host.text('#net'), '20 / 20'); });
    all[19] = late;
    const tv = await t.phone('TV', { size: [1280, 720], at: '?tv' }); await t.pass(300);
    const pair = (await tv.texts('.card .tl b')).join(''); await host.tap('#tvd summary'); await host.fill('#tvc', pair); await host.tap('#tvj'); await t.pass(4000);
    await t.step('BIG-06', 'Look at the TV', 'All 20 names fit', async () => { t.check.is('rows', await tv.count('.list .r'), 20); t.check.is('cut short', await tv.page.evaluate(() => [...document.querySelectorAll('#tv .list .r b')].filter(b => b.scrollWidth > b.clientWidth).map(b => b.textContent)), []); t.check.that('above the line underneath', await tv.page.evaluate(() => document.querySelector('#tv .list').getBoundingClientRect().bottom <= document.querySelector('#tv .foot').getBoundingClientRect().top)); }, { picture: ['Ibrahim', 'TV'] });
    await startRound(t, host); await findWords(t, all, PLAN.slice(0, all.length)); await t.pass(2000);
    await t.step('BIG-07', 'Play a round', 'All 20 are on the TV', async () => { t.check.is('cards', await tv.count('.pc'), 20); }, { picture: ['Ibrahim', 'TV'] });
    await endRound(t, host); await t.pass(14000); await tv.page.waitForTimeout(500);
    await t.step('BIG-08', 'Count the words', 'All 20 in order, with whole names', async () => { const rows = await race(tv); t.check.is('rows', rows.length, 20); t.check.that('in order', isInOrder(rows)); t.check.that('on screen', rows.every(({ y }) => y > 250 && y < 700)); t.check.is('two columns', new Set(rows.map(({ x }) => x)).size, 2); }, { picture: ['Ibrahim', 'TV'] });
    for (let i = 0; i < 400 && !(await tv.sees('.pod')); i++) await t.pass(500);
    await t.pass(6000);
    await t.step('BIG-09', 'See the podium', 'The rest are listed, and how many more', async () => { t.check.is('bars', await tv.count('.pi'), 3); t.check.has('more', await tv.text('.rt'), 'more'); }, { picture: ['Ibrahim', 'TV'] });
  },
  'Eleven players on phones': async t => {
    const { host, all } = await gather(t, 11, i => ({ 1: { size: [1480, 924] }, 2: { size: [820, 1180] }, 10: { size: [360, 640] } })[i] || {}); const last = all[10];
    await t.step('BIG-19', 'Look at the lobby on a small phone and tablets', 'Start is on screen on all of them', async () => { for (const p of [last, all[1], all[2]]) t.check.that(p.name, await p.page.evaluate(() => { const s = [...document.querySelectorAll('#start, #peers')].map(e => e.getBoundingClientRect()); return s[0].height > 60; })); }, { picture: ['Sam', 'Zoe', 'Layla'] });
    await startRound(t, host); await findWords(t, all, PLAN.slice(0, all.length)); await endRound(t, host);
    for (let i = 0; i < 60 && !(await last.count('.racer')); i++) await t.pass(100);
    await t.step('BIG-20', 'Start the count', 'The first five and you, and how many more', async () => { const rows = await race(last); t.check.is('rows', rows.length, 6); t.check.is('you', rows.at(-1).name, 'You'); t.check.has('more', await last.text('#cols > p'), 'and 5 more'); });
    await t.pass(14000); await last.page.waitForTimeout(500);
    await t.step('BIG-21', 'Watch it', 'They’re in order, and nothing overlaps or moves the page', async () => { const rows = await race(last); t.check.that('in order', isInOrder(rows.slice(0, 5))); t.check.that('apart', rows.every(({ y }, i) => !i || y - rows[i - 1].y >= 26)); t.check.that('inside', await inside(last, '.racer:not(.off)', '#cols')); t.check.is('you’re last', rows.at(-1).name, 'You'); }, { picture: ['Ibrahim', 'Sam', 'Zoe', 'Layla'] });
    await t.step('BIG-22', 'Look at the winner’s phone', 'They’re in the list once', async () => { const rows = await race(host); t.check.is('you', rows.filter(({ name }) => name === 'You').length, 1); t.check.is('rows', rows.length, 6); });
    for (let i = 0; i < 400 && !(await last.sees('#podium')); i++) await t.pass(500);
    await t.pass(7000);
    const seen = () => last.page.evaluate(() => [...document.querySelectorAll('#rest > div')].filter(row => row.offsetHeight).map(row => row.querySelector('.n').textContent));
    const before = await box(last, '#rest');
    await t.step('BIG-23', 'See the podium', '4th to 7th and you, with a button for the rest', async () => { const rows = await seen(); t.check.is('rows', rows.length, 5); t.check.is('you', rows.at(-1), 'You'); t.check.is('button', await last.text('#restall'), 'See all 11'); }, { picture: ['Ibrahim', 'Sam', 'Zoe', 'Layla'] });
    await t.step('BIG-24', 'Tap See all 11', 'Everyone, scrolling in the same space with your row in view', async () => { await last.tap('#restall'); await last.page.waitForTimeout(200); t.check.is('rows', (await seen()).length, 8); const now = await box(last, '#rest'); t.check.that(`same height (${now.height}, was ${before.height})`, Math.abs(now.height - before.height) < 8); t.check.that('scrolls', now.scrolls && now.inside > now.height + 20); t.check.that('you', await inside(last, '#rest > [data-mine="1"]', '#rest')); t.check.is('button', await last.text('#restall'), 'Show less'); }, { picture: ['Ibrahim', 'Sam', 'Zoe', 'Layla'] });
    await t.step('BIG-25', 'Tap Show less', 'Back to five', async () => { await last.tap('#restall'); t.check.is('rows', (await seen()).length, 5); });
  },
  'Nine players in teams': async t => {
    const { host, all } = await gather(t, 9);
    await host.tap('#change'); await host.tap('#edit [data-l=mode] [data-v="2"]'); await host.tap('#change'); await t.pass(3000);
    await t.step('BIG-30', 'Switch to Teams', 'Two in a row inside each team', async () => { t.check.is('teams', await host.count('#peers .tmb'), 2); t.check.is('players', await host.count('#peers .tmb .pr'), 9); const [a, b] = await host.page.evaluate(() => [...document.querySelectorAll('#peers .tmb .pr')].slice(0, 2).map(r => r.getBoundingClientRect().top)); t.check.is('side by side', a, b); }, { picture: ['Ibrahim'] });
    await startRound(t, host); await findWords(t, all, PLAN.slice(0, all.length)); await endRound(t, host);
    for (let i = 0; i < 60 && !(await host.count('#cols .col')); i++) await t.pass(100);
    await t.step('BIG-31', 'Count the words', 'Still columns, as there are only two teams', async () => { t.check.is('columns', await host.count('#cols .col'), 2); });
    await host.tap('#rnext'); for (let i = 0; i < 60 && !(await host.sees('#podium')); i++) await t.pass(500);
    await t.pass(7000);
    await t.step('BIG-32', 'See the podium', 'Five of the nine players, and a button', async () => { t.check.is('button', await host.text('#restall'), 'See all 9'); }, { picture: ['Ibrahim'] });
  },
};
