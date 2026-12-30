import { ACHIEVEMENTS, DIFFICULTIES } from '../letter-rattle/src/js/core/achievements.js';
import { itemById, KINDS } from '../letter-rattle/src/js/core/shopItems.js';
import { TIERS } from '../letter-rattle/src/js/core/tiers.js';
import { state } from '../letter-rattle/src/js/state/store.js';
import { make } from '../letter-rattle/src/js/ui/dom.js';
import { bigPicture, smallPicture } from '../letter-rattle/src/js/ui/itemPictures.js';
import { coinIcon } from '../letter-rattle/src/js/ui/shopArt.js';
import { previewEffect } from '../letter-rattle/src/js/ui/winEffects.js';
Object.assign(state, { accountId: 'me', name: 'Ibrahim', avatar: 'r1', border: 20, history: { a: { s: 2300 } }, extraXp: 0 });
state.settings.borders = 1;
const COINS = { easy: 100, medium: 300, hard: 1000 };
const NEW = {
  easy: [
    ['Getting Started', 'Play 5 rounds', 5, 5, 'coins'],
    ['Daily Debut', 'Play the daily', 1, 1, 'daily-player', 'claimed'],
    ['Double Digits', 'Find 10 words in one round', 10, 10, 'coins', 'claimed'],
    ['Runner-up', 'Come second in a round with 3 or more people', 0, 1, 'so-close'],
    ['Think Bigger', 'Play a round on a 5 × 5 grid', 0, 1, 'clay'],
    ['Sixth Sense', 'Find 10 words of 6 letters or more', 7, 10, 'coins'],
    ['Good Company', 'Add 3 friends', 2, 3, 'popular'],
    ['Window Shopper', 'Own 3 things from the shop', 1, 3, 'coins'],
    ['On the Up', 'Reach level 10', 10, 10, 'midnight'],
    ['Dead Heat', 'Draw for first place', 0, 1, 'coins'],
  ],
  medium: [
    ['Halfway There', 'Reach level 25', 16, 25, 'coins'],
    ['Fortnight', 'Play the daily 14 days in a row', 4, 14, 'fireflies'],
    ['Daily Regular', 'Play 30 dailies', 9, 30, 'coins'],
    ['Crowd Pleaser', 'Win a round with 4 or more people', 0, 1, 'crowd-pleaser'],
    ['Clock Watcher', 'Play 25 Time challenges', 11, 25, 'coins'],
    ['Dream Team', 'Win 10 rounds in Teams', 3, 10, 'dream-team'],
    ['Chatterbox', 'Find 5,000 words', 1041, 5000, 'comic'],
    ['Lucky Sevens', 'Find 50 words of 7 letters or more', 12, 50, 'coins'],
    ['Collector', 'Own 15 things from the shop', 1, 15, 'coins'],
    ['High Roller', 'Score 150 points in a round', 112, 150, 'suits'],
  ],
  hard: [
    ['Summit', 'Reach level 100', 16, 100, 'living-legend'],
    ['Untouchable', 'Win 250 rounds', 16, 250, 'untouchable'],
    ['Lexicon', 'Find 25,000 words', 1041, 25000, 'word-titan'],
    ['Wordstorm', 'Find 50 words in one round', 26, 50, 'stardust'],
    ['Off the Charts', 'Score 300 points in a round', 112, 300, 'coins'],
    ['Nine Lives', 'Find a 9-letter word', 0, 1, 'coins'],
    ['Full Year', 'Play 365 dailies', 9, 365, 'nova'],
    ['Time Bender', 'Play 250 Time challenges', 11, 250, 'coins'],
    ['Captain', 'Win 100 rounds in Teams', 3, 100, 'coins'],
    ['Curator', 'Own 50 things from the shop', 1, 50, 'coins'],
  ],
};
const HAVE = { rounds: 46, wins: 16, words: 1041, sevens: 12, daysInARow: 4, fullRounds: 1, timeChallenges: 11, bestScore: 112, teamWins: 1, knockouts: 3, mostWords: 26, eights: 0, sixes: 47, level: 16 };
const list = [
  ...Object.entries(NEW).flatMap(([difficulty, rows]) => rows.map(([name, how, done, needed, reward, claimed]) => ({ difficulty, name, how, done, needed, reward, isClaimed: !!claimed, isNew: true }))),
  ...ACHIEVEMENTS.map(a => ({ ...a, done: Math.min(a.needed, HAVE[a.counts]), isClaimed: ['word-finder', 'first-win'].includes(a.id) })),
];
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13l5 5L20 6"/></svg>';
const $ = s => document.querySelector(s);
const button = (className, onclick, ...inside) => { const b = make('button', className, ...inside); b.type = 'button'; b.onclick = onclick; return b; };
const isDone = a => a.done >= a.needed;
let tab = 'all', onlyNew = true, stop = () => {};
const n = x => x.toLocaleString('en-GB');
const progress = a => { const bar = make('span', 'xpbar', make('i')); bar.firstChild.style.width = `${(a.done / a.needed) * 100}%`; return make('span', 'prog', bar, `${n(a.done)} / ${n(a.needed)}`); };
const coinsOf = a => COINS[a.difficulty];
function row(a) {
  const words = button('tx', () => open(a), make('b', '', a.name, ...(a.isNew && !onlyNew ? [make('span', 'fresh', 'New')] : [])), make('small', '', a.how), ...(isDone(a) ? [] : [progress(a)]));
  const el = make('div', `arow d-${a.difficulty}${isDone(a) && !a.isClaimed ? ' ready' : a.isClaimed ? ' done' : ''}`, words);
  if (a.isClaimed) { const t = button('got-it', () => open(a)); t.innerHTML = `<i class="owntick">${TICK}</i>`; t.setAttribute('aria-label', 'Completed'); el.append(t); }
  else if (isDone(a)) el.append(button('claim', () => claim(a), 'Claim'));
  else if (a.reward === 'coins') { const t = button('thumb coinr', () => open(a)); t.innerHTML = coinIcon(24) + n(coinsOf(a)); el.append(t); }
  else { const item = itemById(a.reward); const t = button(`thumb k-${item.kind} t-${item.tier}`, () => open(a), smallPicture(item)); t.setAttribute('aria-label', item.name); el.append(t); }
  return el;
}
function claim(a) { a.isClaimed = true; draw(); open(a, true); }
function open(a, fresh) {
  stop();
  const item = a.reward === 'coins' ? null : itemById(a.reward);
  let trial, pill;
  if (item) { trial = make('div', `trial ${item.kind} t-${item.tier}`, ...bigPicture(item)); pill = make('p', `pill t-${item.tier}`, make('i', `gem t-${item.tier}`), `${TIERS[item.tier].name} ${KINDS[item.kind].toLowerCase()}: ${item.name}`); }
  else { const pile = make('div', 'pile'); pile.innerHTML = `${coinIcon(92)}${n(coinsOf(a))}`; trial = make('div', 'trial', pile); pill = make('p', 'pill gold', `${n(coinsOf(a))} coins`); }
  if (fresh) trial.classList.add('got');
  const title = fresh ? (item ? `${item.name} is yours!` : `${n(coinsOf(a))} coins are yours!`) : a.name;
  $('#shade').replaceChildren(make('div', 'panel', make('h2', '', title), trial, ...(fresh ? [] : [make('p', 'how', a.how)]), ...(isDone(a) ? [] : [progress(a)]), pill, ...(isDone(a) && !a.isClaimed ? [button('buy gold', () => claim(a), 'Claim')] : []), ...(a.isClaimed && item ? [button('buy', () => {}, 'Use it')] : []), button('wide', close, 'Close')));
  $('#shade').className = 'on';
  if (item?.kind === 'effect') requestAnimationFrame(() => { stop = previewEffect(trial.querySelector('canvas'), item.id); });
}
function close() { stop(); stop = () => {}; $('#shade').className = ''; $('#shade').replaceChildren(); }
$('#shade').onclick = e => { if (e.target === $('#shade')) close(); };
addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
function draw() {
  const all = list.filter(a => !onlyNew || a.isNew);
  const shows = { all: () => true, complete: isDone, ...Object.fromEntries(Object.keys(DIFFICULTIES).map(id => [id, a => a.difficulty === id])) };
  const which = make('div', 'which', ...[[true, '30 new ones'], [false, 'All 60']].map(([v, name]) => { const b = button('', () => { onlyNew = v; draw(); }, name); b.setAttribute('aria-pressed', onlyNew === v); return b; }));
  const tabs = make('div', 'atabs', ...Object.entries({ all: 'All', ...DIFFICULTIES, complete: 'Completed' }).map(([id, name]) => { const these = all.filter(shows[id]), done = these.filter(isDone).length; const b = button(`d-${id}`, () => { tab = id; draw(); }, name, make('small', '', id === 'complete' ? `${done}` : `${done} / ${these.length}`)); b.setAttribute('aria-pressed', tab === id); return b; }));
  const order = a => (a.isClaimed ? 2 : isDone(a) ? 0 : 1);
  $('#app').replaceChildren(make('h1', '', 'Achievements'), which, tabs, ...all.filter(shows[tab]).sort((a, b) => order(a) - order(b)).map(row));
}
draw();
