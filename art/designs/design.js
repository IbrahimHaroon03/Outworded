import { KIND_NAMES } from '../letter-rattle/src/js/core/shopItems.js';
import { TIERS } from '../letter-rattle/src/js/core/tiers.js';
import { state } from '../letter-rattle/src/js/state/store.js';
import { coinIcon } from '../letter-rattle/src/js/ui/shopArt.js';
import { make } from '../letter-rattle/src/js/ui/dom.js';
import { previewEffect } from '../letter-rattle/src/js/ui/winEffects.js';
import { EXAMPLES, NEEDS } from './examples.js';

Object.assign(state, { accountId: 'me', name: 'Ibrahim', avatar: 'r1', border: 20, history: { a: { s: 9200 } }, extraXp: 0 });
state.settings.borders = 1;
const $ = selector => document.querySelector(selector);
const html = (tag, className, inside) => Object.assign(document.createElement(tag), { className, innerHTML: inside });
const button = (className, onclick, ...inside) => { const b = make('button', className, ...inside); b.type = 'button'; b.onclick = onclick; return b; };
const gem = tier => html('i', `gem t-${tier}`, '');
const cost = n => html('span', 'cost', coinIcon(17) + n.toLocaleString('en-GB'));
const RULES = { common: 'Still and simple', rare: 'Still, but detailed or glowing', epic: 'It moves', legendary: 'It moves, gives off light and bursts out of its shape' };
const CHECKS = [
  ['Is it detailed?', [0, 1, '~', 1]],
  ['Does it move?', [0, 0, 1, 1]],
  ['Do two or more things move on their own?', [0, 0, '~', 1]],
  ['Does it give off light?', [0, '~', '~', 1]],
  ['Does it burst out of its shape, or do something special?', [0, 0, 0, 1]],
];
const TICK = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#4be3a4" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13l5 5L20 6"/></svg>';

let playing = null;
const sound = new Audio();
sound.onended = () => { playing?.classList.remove('on'); playing = null; };
function listen(example, b) {
  const again = playing === b;
  sound.pause(); playing?.classList.remove('on'); playing = null;
  if (again) return;
  sound.src = SONGS[example.song]; sound.play(); playing = b; b.classList.add('on');
}
function box(example, kind, tier) {
  const b = button(`ex k-${kind} t-${tier}`, () => (kind === 'music' ? listen(example, b) : open(example, kind, tier)), make('span', 'pic', example.small()), make('b', 'nm', example.name));
  if (example.isNew) b.append(make('span', 'new', 'New'));
  if (kind === 'music') b.append(html('i', 'play2', '<svg viewBox="0 0 24 24"><path class="a" d="M7 4l13 8-13 8z"/><path class="b" d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>'));
  return b;
}
let stop = () => {};
const shade = $('#shade');
function open(example, kind, tier) {
  stop();
  const big = make('div', `trial ${kind} t-${tier}`, ...[example.big()].flat());
  shade.replaceChildren(make('div', 'panel', make('h2', '', example.name), big, make('p', `pill t-${tier}`, gem(tier), TIERS[tier].name), make('p', 'why', NEEDS[kind][Object.keys(TIERS).indexOf(tier)]), button('wide', close, 'Close')));
  shade.className = 'on';
  if (example.effect) requestAnimationFrame(() => { stop = previewEffect(big.querySelector('canvas'), example.effect); });
}
function close() { stop(); stop = () => {}; shade.className = ''; shade.replaceChildren(); }
shade.onclick = event => { if (event.target === shade) close(); };
addEventListener('keydown', event => { if (event.key === 'Escape') close(); });

function checks() {
  const cell = v => (v === '~' ? make('td', 'may', 'Maybe') : html('td', v ? 'yes' : 'no', v ? TICK : '–'));
  const head = make('tr', '', make('th', '', ''), ...Object.entries(TIERS).map(([tier, { name }]) => make('th', `t-${tier}`, gem(tier), name)));
  return make('table', 'chk', make('thead', '', head), make('tbody', '', ...CHECKS.map(([question, answers]) => make('tr', '', make('th', '', question), ...answers.map(cell)))));
}
const chips = make('nav', 'jump');
const sections = Object.entries(EXAMPLES).map(([kind, tiers]) => {
  const chip = button('', () => section.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), KIND_NAMES[kind]);
  chips.append(chip);
  const rows = Object.entries(tiers).map(([tier, examples], i) => make('div', `tr t-${tier}`, make('div', 'what', make('b', '', gem(tier), TIERS[tier].name), make('p', '', NEEDS[kind][i])), make('div', 'two', ...examples.map(example => box(example, kind, tier)))));
  const section = make('section', '', make('h2', '', KIND_NAMES[kind]), ...rows);
  section.chip = chip;
  return section;
});
$('#app').replaceChildren(
  make('h1', '', 'Item tiers'),
  make('div', 'sum', ...Object.entries(TIERS).map(([tier, { name, price }]) => make('div', `t-${tier}`, gem(tier), make('b', '', name), cost(price), make('p', '', RULES[tier])))),
  make('h2', 'gap', 'Which tier is it?'), checks(),
  chips, ...sections,
);
// Lights the kind that's on the screen
const seen = new IntersectionObserver(entries => { for (const { target, isIntersecting } of entries) if (isIntersecting) { for (const { chip } of sections) chip.removeAttribute('aria-current'); target.chip.setAttribute('aria-current', true); chips.scrollTo({ left: target.chip.offsetLeft - 60, behavior: 'smooth' }); } }, { rootMargin: '-20% 0px -75%' });
sections.forEach(section => seen.observe(section));
// Win effects only play while they're on the screen
const plays = new WeakMap();
const near = new IntersectionObserver(entries => { for (const { target, isIntersecting } of entries) { plays.get(target)?.(); plays.delete(target); if (isIntersecting) plays.set(target, previewEffect(target, target.effect)); } });
for (const [tier, examples] of Object.entries(EXAMPLES.effect)) examples.forEach((example, i) => { const canvas = document.querySelectorAll(`.tr.t-${tier} .k-effect canvas`)[i]; canvas.effect = example.effect; near.observe(canvas); });
