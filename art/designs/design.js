import { ITEMS, KIND_NAMES, TITLES, levelNeeded } from '../letter-rattle/src/js/core/shopItems.js';
import { state } from '../letter-rattle/src/js/state/store.js';
import { linePicture } from '../letter-rattle/src/js/ui/lines.js';
import { coinIcon, effectPicture, recordPicture, wearCard } from '../letter-rattle/src/js/ui/shopArt.js';
import { avatarPicture } from '../letter-rattle/src/js/ui/pictures.js';
import { nameAndLevel, titleTag, tryOn } from '../letter-rattle/src/js/ui/playerColours.js';
import { drawExamplePodium } from '../letter-rattle/src/js/ui/screens/examplePodium.js';
import { previewEffect } from '../letter-rattle/src/js/ui/winEffects.js';
import { make } from '../letter-rattle/src/js/ui/dom.js';
import { BY_TYPE, CHECKS, RULES, TIERS, tierOf } from './tiers.js';
import { drawReward, REWARDS } from './rewards.js';

Object.assign(state, { accountId: 'me', name: 'Ibrahim', avatar: 'r1', border: 20, history: { a: { s: 5200 } }, ownedItems: ['a7', 'r1', 'wood', 'snow', 'wordsmith'], extraXp: 0 });
state.settings.borders = 1;
const $ = selector => document.querySelector(selector);
const app = $('#app');
const fill = (box, ...parts) => box.replaceChildren(...parts.flat().filter(Boolean));
const html = (tag, className, inside) => Object.assign(document.createElement(tag), { className, innerHTML: inside });
const button = (className, onclick, ...inside) => { const b = make('button', className, ...inside); b.type = 'button'; b.onclick = onclick; return b; };
const cost = (n, size = 16) => html('span', 'cost', coinIcon(size) + n.toLocaleString('en-GB'));
const gem = tier => html('i', `gem ${tier}`, '');
let coins = 2350;
let view = 'shop', type = 'all', rank = 'all', achTab = 'all';

// ---------- everything for sale, with the two versions of each line apart ----------
const WARES = ITEMS.flatMap(item => (item.kind === 'line' && item.moves ? [{ ...item, ware: item.id }, { ...item, ware: `${item.id}+`, moving: true }] : [{ ...item, ware: item.id, moving: item.moves }])).map(w => ({ ...w, tier: tierOf(w.ware) }));
const missing = WARES.filter(w => !w.tier); if (missing.length) console.error('no tier', missing.map(w => w.ware));
const PLURAL = KIND_NAMES;
const ICON = { 'night-owl': 'M12 4c-5 0-7 3-7 8s3 8 7 8 7-3 7-8-2-8-7-8zM9 11.500a1 1 0 1 0 .1 0M15 11.500a1 1 0 1 0 .1 0M11 14.500l1 1.500 1-1.500', professor: 'M2 9.500l10-5 10 5-10 5zM6 12v4.500c3 3 9 3 12 0V12M22 9.500v6', 'human-dictionary': 'M12 6.500c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1v-13c-3-1-6-1-9 1zM12 6.500v13', grandmaster: 'M3 18L2 7l6 4 4-7 4 7 6-4-1 11z' };
function tag(id) {
  const t = titleTag(id);
  if (ICON[id]) t.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON[id]}"/></svg>`);
  return t;
}
const tiles = (skin, letters) => make('span', `grid tb skin-${skin}`, ...[...letters].map(l => make('b', '', l)));
const badge = look => tryOn(look);
const lobbyRow = (card, title) => { const words = nameAndLevel(make('b', '', 'Ibrahim'), { level: 27, title: '' }); if (title) { words.className = 'nlv'; words.replaceChildren(make('div', 'nl', make('b', '', 'Ibrahim'), make('small', 'lvl', 'Lvl 27')), tag(title)); } return wearCard(make('span', 'pr ncard', badge({}), words), card); };
const STOP = [];
function podium(effect) {
  const box = make('div', 'stage', drawExamplePodium(), make('canvas'));
  if (effect === 'storm') box.append(html('span', 'stormy', storm()));
  else requestAnimationFrame(() => STOP.push(previewEffect(box.querySelector('canvas'), effect)));
  return box;
}
function storm() {
  const rain = Array.from({ length: 80 }, (_, i) => `<path d="M${(i * 47) % 380 - 10} ${(i * 83) % 420 - 60}l-5 17"/>`).join('');
  return `<svg viewBox="0 0 340 330" preserveAspectRatio="xMidYMin slice"><g class="rain" stroke="#9cc4ff" stroke-width="2" opacity=".7">${rain}</g><path class="fl" d="M0 0h340v330H0z" fill="#cfe2ff" fill-opacity=".5"/><path class="fl" style="animation-delay:-1.1s" d="M0 0h340v330H0z" fill="#cfe2ff" fill-opacity=".4"/><g transform="translate(0 -34)"><path d="M-10-10h360v44q-18 26-46 14-20 26-50 10-26 24-56 4-24 22-54 2-28 20-54-2-28 18-50-6-34 8-50-22z" fill="#33426e"/><path d="M-10-10h360v26q-26 20-52 8-26 20-58 4-30 18-62 0-28 16-58-2-30 14-56-4-40 14-74-12z" fill="#46578c"/></g><path class="boltz" d="M96 40l-22 62h22l-20 78 58-92h-26l22-48z" fill="#ffe14a" stroke="#fff" stroke-width="3"/><path class="boltz" style="animation-delay:-1.1s" d="M250 36l-18 54h20l-14 66 50-80h-24l16-40z" fill="#ffe14a" stroke="#fff" stroke-width="3"/></svg>`;
}
function picture(w, big) {
  const { kind, id, moving } = w;
  if (kind === 'tiles') return tiles(id, big ? 'WORDPLAYSINFULLY' : 'WORD');
  if (kind === 'line') return linePicture(id, !moving);
  if (kind === 'avatar') return big ? badge({ avatar: id }) : make('span', 'av', avatarPicture(id));
  if (kind === 'title') return big ? lobbyRow('', id) : tag(id);
  if (kind === 'border') return badge({ border: levelNeeded(id), moving: true });
  if (kind === 'card') return big ? lobbyRow(id) : wearCard(make('span', 'pr ncard', make('b', '', w.name)), id);
  if (kind === 'effect') return big ? podium(id) : html('span', 'efp', effectPicture(id));
  return html('span', 'rec', recordPicture(id));
}
const owned = w => state.ownedItems.includes(w.ware);
const TICK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#081630" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13l5 5L20 6"/></svg>';
/** One item. Its box is the shape that suits what it is. */
function box(w) {
  const b = button(`bx k-${w.kind} t-${w.tier}`, () => openItem(w), make('span', 'pc', picture(w)));
  if (w.kind !== 'title' && w.kind !== 'card') b.append(make('span', 'nm', w.name));
  if (w.kind === 'border') b.append(make('small', '', `Lvl ${levelNeeded(w.id)}`));
  if (w.kind === 'music') b.append(html('i', 'play', '<svg width="15" height="15" viewBox="0 0 24 24"><path d="M6 3l15 9-15 9z" fill="#081630"/></svg>'));
  if (owned(w)) b.append(html('i', 'mine', TICK));
  b.setAttribute('aria-label', `${w.name}, ${TIERS[w.tier].name}${owned(w) ? ', yours' : ''}`);
  return b;
}
const shown = kind => WARES.filter(w => w.kind === kind && (rank === 'all' || w.tier === rank)).sort((a, b) => Object.keys(TIERS).indexOf(a.tier) - Object.keys(TIERS).indexOf(b.tier));
const heading = (tier, count) => make('div', `th-${tier} tierh`, gem(tier), make('b', '', TIERS[tier].name), cost(TIERS[tier].price), make('small', '', `${count}`));

function chips(entries, now, pick, className = '') {
  return make('div', `chips2 ${className}`, ...entries.map(([id, name, extra]) => { const c = button('', () => pick(id), ...(extra ? [extra] : []), name); c.setAttribute('aria-pressed', now === id); return c; }));
}
function shop() {
  const top = make('div', 'hd', make('h1', '', 'Shop'), make('span', 'coins', html('span', 'cost', coinIcon(20) + coins.toLocaleString('en-GB'))));
  const kinds = chips([['all', 'All'], ...Object.entries(PLURAL)], type, id => { type = id; draw(); }, 'scroll');
  const ranks = make('div', 'ranks', ...[['all', 'All'], ...Object.entries(TIERS).map(([id, t]) => [id, t.name])].map(([id, name]) => { const r = button(`t-${id}`, () => { rank = id; draw(); }, ...(id === 'all' ? [] : [gem(id)]), make('span', '', name)); r.setAttribute('aria-pressed', rank === id); return r; }));
  if (type !== 'all') {
    const items = shown(type);
    const groups = Object.keys(TIERS).map(tier => [tier, items.filter(w => w.tier === tier)]).filter(([, l]) => l.length);
    return [top, kinds, ranks, ...groups.flatMap(([tier, l]) => [heading(tier, l.length), make('div', `shelf g-${type}`, ...l.map(box))]), groups.length ? null : make('p', 'none', `No ${TIERS[rank].name.toLowerCase()} ${PLURAL[type].toLowerCase()} yet`)];
  }
  return [top, kinds, ranks, ...Object.keys(PLURAL).flatMap(kind => {
    const items = shown(kind);
    if (!items.length) return [];
    const all = button('seeall', () => { type = kind; draw(); scrollTo(0, 0); }, `See all ${items.length}`);
    // A few from each tier, the best first
    const best = rank === 'all' ? [...items].sort((a, b) => Object.keys(TIERS).indexOf(b.tier) - Object.keys(TIERS).indexOf(a.tier)) : items;
    return [make('div', 'sh', make('h2', '', PLURAL[kind]), all), make('div', `shelf side s-${kind}`, ...best.slice(0, 9).map(box))];
  })];
}

// ---------- the panel ----------
const shade = $('#shade');
function sheet(tier, won, big, ...inside) {
  const s = make('div', `sheet t-${tier}`, make('div', `bigb ${won ? 'got' : ''}`, big), ...inside.flat().filter(Boolean));
  s.setAttribute('role', 'dialog');
  fill(shade, s);
  shade.className = 'on';
}
function close() { while (STOP.length) STOP.pop()?.(); shade.className = ''; shade.replaceChildren(); }
shade.onclick = event => { if (event.target === shade) close(); };
addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
const pill = (tier, kind) => make('p', `pill t-${tier}`, gem(tier), `${TIERS[tier].name} ${kind}`);
const ONE = { tiles: 'tiles', line: 'line', avatar: 'avatar', title: 'title', border: 'border', card: 'name card', effect: 'win effect', music: 'music pack' };
function openItem(w) {
  while (STOP.length) STOP.pop()?.();
  const price = TIERS[w.tier].price;
  const other = w.kind === 'line' && WARES.find(x => x.id === w.id && x.ware !== w.ware);
  const both = other && make('div', 'two2', ...[w.moving ? other : w, w.moving ? w : other].map(v => { const b = button('', () => openItem(v), v.moving ? 'Animated' : 'Still'); b.setAttribute('aria-pressed', v === w); return b; }));
  const locked = w.kind === 'border' && levelNeeded(w.id) > 27;
  const big = make('div', `bigp k-${w.kind}`, picture(w, true));
  let buy;
  if (owned(w)) buy = button('wide go2', close, 'Use it');
  else if (locked) { buy = button('wide', () => {}, `Unlocks at lvl ${levelNeeded(w.id)}`); buy.disabled = true; }
  else { buy = button('wide go2', () => { if (coins < price) return; coins -= price; state.ownedItems.push(w.ware); draw(); openItem(w); }, coins < price ? 'You need ' : 'Buy for ', cost(coins < price ? price - coins : price, 20), coins < price ? ' more' : ''); buy.disabled = coins < price; }
  const hear = w.kind === 'music' && make('div', 'hear2', ...['Home and lobby', 'Round', 'Counting', 'Podium'].map(part => button('', () => {}, part)));
  sheet(w.tier, false, big, make('h2', '', w.name), pill(w.tier, ONE[w.kind]), both, hear, buy, button('wide', close, 'Close'));
}

// ---------- the rules ----------
function rules() {
  const mark = v => (v === '~' ? html('td', 'may', 'Maybe') : html('td', v ? 'yes' : 'no', v ? TICK.replace('#081630', '#4be3a4').replaceAll('13"', '18"') : '–'));
  const heads = Object.keys(TIERS).map(tier => make('th', `t-${tier}`, gem(tier), TIERS[tier].name));
  const row = (cells, tagName = 'tr') => make(tagName, '', ...cells);
  const tableOf = (first, body) => { const t = make('table', 'chk', make('thead', '', row([make('th', '', first), ...heads.map(h => h.cloneNode(true))])), make('tbody', '', ...body)); return t; };
  const cards = Object.entries(TIERS).map(([tier, t]) => {
    const some = { common: ['wood', 'rope', 'a7'], rare: ['galaxy', 'laser', 'm3'], epic: ['ripple+', 'border-40', 'cosmic-mind'], legendary: ['flame+', 'border-100', 'fireworks'] }[tier].map(id => WARES.find(w => w.ware === id));
    return make('div', `rule t-${tier}`, make('div', 'rt2', gem(tier), make('b', '', t.name), cost(t.price, 18)), make('p', '', RULES[tier]), make('div', 'eg', ...some.map(box)));
  });
  const types = BY_TYPE.map(([name, ...needs]) => make('details', 'type', make('summary', '', name), ...Object.keys(TIERS).map((tier, i) => make('p', `t-${tier}`, gem(tier), make('b', '', TIERS[tier].name), make('span', '', needs[i])))));
  const count = Object.keys(PLURAL).map(kind => row([make('th', '', PLURAL[kind]), ...Object.keys(TIERS).map(tier => { const n = WARES.filter(w => w.kind === kind && w.tier === tier).length; return make('td', n ? '' : 'no', n || '–'); })]));
  return [make('h1', '', 'Item tiers'), ...cards,
    make('h2', '', 'Which tier is it?'), make('p', 'sub', 'Answer these about any new item. The furthest column it fits is its tier.'), tableOf('', CHECKS.map(([q, a]) => row([make('th', '', q), ...a.map(mark)]))),
    make('h2', '', 'What each type needs'), ...types,
    make('h2', '', 'Achievement rewards'), ...[['easy', 'Easy', ['common']], ['medium', 'Medium', ['rare', 'epic']], ['hard', 'Hard', ['legendary']]].map(([id, name, tiers]) => make('div', 'map', make('b', id, name), make('span', '', ...tiers.map(tier => make('i', `pill t-${tier}`, gem(tier), TIERS[tier].name))))),
    make('h2', '', 'What’s in the shop now'), tableOf('', count)];
}

// ---------- achievements ----------
const T = { easy: ['Easy', '#4be3a4'], medium: ['Medium', '#5cc8ff'], hard: ['Hard', '#ff8a70'] };
const RT = { easy: () => 'common', hard: () => 'legendary', medium: a => (a.tier || 'rare') };
const A = REWARDS;
const ready = a => a.done >= a.need && !a.claimed;
const finished = a => a.done >= a.need;
const count = n => n.toLocaleString('en-GB');
const tierFor = a => RT[a.level](a);
function achRow(a) {
  const thumb = html('span', `thumb t-${tierFor(a)}`, drawReward(a.reward));
  const words = make('span', 'tx', make('b', '', a.name), make('small', '', a.how));
  if (!finished(a)) { const bar = html('span', 'prog', `<span class="bar"><i style="width:${Math.max(3, (a.done / a.need) * 100)}%"></i></span>${count(a.done)} / ${count(a.need)}`); words.append(bar); }
  const r = button(`row ${a.claimed ? 'done' : ready(a) ? 'ready' : ''}`, event => (event.target.classList.contains('claim') ? claim(a) : openReward(a)), words, ...(ready(a) ? [make('span', 'claim', 'Claim')] : a.claimed ? [html('span', 'tick', TICK)] : []), thumb);
  r.style.setProperty('--c', T[a.level][1]);
  return r;
}
function achievements() {
  const tabs = [['all', 'All', '#ffd84a', A], ...Object.entries(T).map(([id, [name, c]]) => [id, name, c, A.filter(a => a.level === id)]), ['completed', 'Completed', '#c8d6ee', A.filter(finished)]];
  const list = tabs.find(([id]) => id === achTab)[3];
  const bar = make('div', 'chs', ...tabs.map(([id, name, c, l]) => { const b = button('', () => { achTab = id; draw(); }, name, make('small', '', id === 'completed' ? `${l.length}` : `${l.filter(finished).length} / ${l.length}`)); b.style.setProperty('--c', c); b.setAttribute('aria-pressed', achTab === id); return b; }));
  return [button('goback', () => {}, 'Profile'), make('div', 'hd', make('h1', '', 'Achievements')), bar, ...[...list].sort((a, b) => ready(b) - ready(a) || !!a.claimed - !!b.claimed).map(achRow)];
}
const KIND = { title: 'title', avatar: 'avatar', border: 'border', live: 'avatar', tiles: 'tiles', line: 'line', card: 'name card', effect: 'win effect' };
function openReward(a, won) {
  while (STOP.length) STOP.pop()?.();
  const [kind, name, look] = a.reward;
  const big = kind === 'effect' ? podium(look) : html('span', 'pic2', drawReward(a.reward, true));
  sheet(tierFor(a), won, big, make('h2', '', won ? `${name} is yours!` : a.name), won ? null : make('p', '', a.how), pill(tierFor(a), won ? KIND[kind] : `${KIND[kind]}: ${name}`),
    finished(a) ? null : html('span', 'prog', `<span class="bar"><i style="width:${Math.max(3, (a.done / a.need) * 100)}%"></i></span>${count(a.done)} / ${count(a.need)}`),
    ready(a) ? button('wide claimb', () => claim(a), 'Claim') : a.claimed ? button('wide go2', close, 'Use it') : null, button('wide', close, 'Close'));
}
function claim(a) { a.claimed = true; draw(); openReward(a, true); }

const VIEWS = { shop: ['Shop', shop], achievements: ['Achievements', achievements], tiers: ['Tier rules', rules] };
function draw() {
  const kindsAt = $('.chips2')?.scrollLeft || 0;
  fill($('#tabs'), Object.entries(VIEWS).map(([id, [name]]) => { const b = button('', () => { view = id; draw(); scrollTo(0, 0); }, name); b.setAttribute('aria-pressed', view === id); return b; }));
  fill(app, VIEWS[view][1]());
  app.className = `v-${view}`;
  if ($('.chips2')) { $('.chips2').scrollLeft = kindsAt; $('.chips2 [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
}
draw();
