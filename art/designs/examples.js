// Two examples of every kind of thing at every tier. Ones that aren't in the game yet are marked as new and drawn here.
import { itemById, itemOf } from '../letter-rattle/src/js/core/shopItems.js';
import { make } from '../letter-rattle/src/js/ui/dom.js';
import { bigPicture, smallPicture } from '../letter-rattle/src/js/ui/itemPictures.js';
import { recordPicture, wearCard } from '../letter-rattle/src/js/ui/shopArt.js';
import { avatarPicture } from '../letter-rattle/src/js/ui/pictures.js';
import { tryOn, nameAndLevel, accountBadge } from '../letter-rattle/src/js/ui/playerColours.js';
import { board } from '../letter-rattle/src/js/ui/tryItem.js';
import { drawExamplePodium } from '../letter-rattle/src/js/ui/screens/examplePodium.js';
import EPICS from './epics.json';

const html = (tag, className, inside) => Object.assign(document.createElement(tag), { className, innerHTML: inside });
const FLAME = '<svg viewBox="0 0 60 40" preserveAspectRatio="none"><path d="M2 40Q-2 22 8 10Q10 20 15 22Q14 8 24 0Q26 12 32 18Q36 8 44 4Q43 16 49 20Q54 14 56 10Q63 26 58 40Z" fill="#ff5a1a"/><path d="M8 40Q5 28 13 20Q16 28 20 28Q21 18 27 12Q30 22 35 27Q39 20 45 16Q45 26 50 28Q55 34 52 40Z" fill="#ffc23a"/><path d="M17 40Q17 32 24 27Q30 34 34 33Q38 30 42 27Q46 34 43 40Z" fill="#fff3b0"/></svg>';
function inferno(big) {
  const size = big ? 4 : 2;
  const grid = board('magma', big ? 'PLANSOTERIDGEAMK' : 'WORD', size);
  grid.classList.add('inferno');
  [...grid.children].forEach((tile, i) => { const f = html('i', 'fl', FLAME); f.style.animationDelay = `-${(i * 0.37) % 1}s`; tile.append(f); });
  return grid;
}
/** Bolts jump between neighbouring tiles, which light up. */
function tempest(big) {
  const size = big ? 4 : 2;
  const grid = board('', big ? 'PLANSOTERIDGEAMK' : 'WORD', size);
  grid.classList.add('tempest');
  const bolts = [];
  const add = (x1, y1, x2, y2, n) => {
    const points = Array.from({ length: 7 }, (_, i) => { const s = i / 6, r = i % 6 ? ((Math.abs(Math.sin((n + 1) * 12.9 + i * 78.2) * 43758.5) % 1) - 0.5) * 0.34 : 0; const f = Math.hypot(x2 - x1, y2 - y1); return `${(x1 + (x2 - x1) * s - ((y2 - y1) / f) * r).toFixed(2)},${(y1 + (y2 - y1) * s + ((x2 - x1) / f) * r).toFixed(2)}`; }).join(' ');
    bolts.push(`<g class="jump" style="animation-delay:-${((n * 0.61) % 2.4).toFixed(2)}s"><polyline points="${points}" stroke="#4ad8ff" stroke-width=".13" stroke-opacity=".6"/><polyline points="${points}" stroke="#fff" stroke-width=".05"/></g>`);
  };
  let n = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { if (x < size - 1) add(x + 0.5, y + 0.25, x + 1.5, y + 0.25, n++); if (y < size - 1) add(x + 0.8, y + 0.5, x + 0.8, y + 1.5, n++); }
  const over = html('span', 'over', `<svg viewBox="0 0 ${size} ${size}" fill="none" stroke-linejoin="round" stroke-linecap="round">${bolts.join('')}</svg>`);
  return make('span', 'withover', grid, over);
}
const live = id => big => { const face = html('span', 'face art', EPICS[id]); if (!big) return make('span', 'av', face); const a = tryOn({ avatar: '' }); a.classList.add('pic'); a.prepend(face); return a; };
function thunder() {
  const tag = make('span', 'ttag moves-electric thunder', 'Thunderstruck');
  const bolt = 'M9 0L2 12h6L4 24 16 9H9l5-9z';
  tag.append(...[[-7, -75, -25, 0], [30, -110, 10, 0.7], [70, -105, -12, 1.3], [101, -60, 30, 0.4], [16, 88, 200, 1], [84, 84, 160, 1.7]].map(([x, y, turn, wait]) => { const b = html('i', 'leap', `<svg viewBox="0 0 18 24"><path d="${bolt}" fill="#ffe14a" stroke="#fff" stroke-width="1.4"/></svg>`); b.style.cssText = `left:${x}%;top:${y}%;--turn:${turn}deg;animation-delay:-${wait}s`; return b; }));
  return tag;
}
const ROCKET = '<svg viewBox="0 0 60 90"><g class="burn"><path d="M20 62Q14 80 30 90Q46 80 40 62Z" fill="#ff6a1a"/><path d="M24 62Q21 74 30 82Q39 74 36 62Z" fill="#ffe07a"/></g><path d="M14 44L4 62L18 58ZM46 44L56 62L42 58Z" fill="#e8435a"/><path d="M30 0Q50 18 44 60H16Q10 18 30 0Z" fill="#f0f6ff"/><path d="M30 0Q42 10 45 24H15Q18 10 30 0Z" fill="#e8435a"/><circle cx="30" cy="34" r="8" fill="#5cc8ff" stroke="#8a9ab8" stroke-width="3"/><path d="M18 60h24v5H18z" fill="#66738e"/></svg>';
const launch = () => html('span', 'launch', `<svg class="sky" viewBox="0 0 320 76" preserveAspectRatio="xMidYMid slice"><path d="M0 0h320v76H0z" fill="#14205a"/><path d="M0 40h320v36H0z" fill="#2a3a86"/>${[[40, 12], [90, 26], [130, 9], [176, 20], [216, 10], [300, 16], [282, 34], [20, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#fff"/>`).join('')}<path d="M0 66q80-10 160-4t160-2v16H0z" fill="#4a5a9a"/><path d="M236 56h40v4h-40zM270 14h5v44h-5z" fill="#8a9ab8"/></svg><i class="rocket">${ROCKET}</i>${[[0, 0], [1, 0.1], [2, 0.2], [3, 0.05], [4, 0.15], [5, 0.25], [6, 0.12]].map(([n, d]) => `<i class="puff" style="--n:${n};animation-delay:${d}s"></i>`).join('')}`);
function rocketCard(big) {
  const words = big ? nameAndLevel(make('b', '', 'Ibrahim'), { level: 27, title: '' }) : make('b', '', 'Rocket launch');
  return make('span', 'pr ncard moving rocketcard', launch(), ...(big ? [accountBadge('me', 'Ibrahim')] : []), words);
}
const row = tag => make('span', 'pr ncard', accountBadge('me', 'Ibrahim'), make('div', 'nlv', make('div', 'nl', make('b', '', 'Ibrahim'), make('small', 'lvl', 'Lvl 27')), tag));
const still = level => () => tryOn({ border: level, moving: false });
const effect = id => ({ id, effect: id, small: () => make('span', 'mini', drawExamplePodium(), make('canvas')), big: () => make('div', 'stage', drawExamplePodium(), make('canvas')) });
const song = (file, icon, moving) => { const draw = () => html('span', `disc ${moving ? 'glows' : ''}`, recordPicture(icon)); return { song: file, small: draw, big: draw }; };

const game = (id, isMoving) => { const item = itemById(id); return { name: item.name, small: () => smallPicture(item, !isMoving), big: () => bigPicture(item, !isMoving) }; };
const fresh = (name, small, big = small) => ({ name, isNew: true, small: () => small(false), big: () => big(true) });
const named = (name, more, isNew = false) => ({ name, isNew, ...more });

const TILES = { common: [game('wood'), game('brick')], rare: [game('galaxy'), game('royal')], epic: [game('solidgold'), fresh('Crystal', big => board('crystal', big ? 'PLANSOTERIDGEAMK' : 'WORD', big ? 4 : 2))], legendary: [fresh('Inferno', inferno), fresh('Thunder', tempest)] };
export const EXAMPLES = {
  tiles: TILES,
  line: { common: [game('rope'), game('cane')], rare: [game('laser'), game('rainbow')], epic: [game('sparks', true), game('vine', true)], legendary: [game('flame', true), game('zigzag', true)] },
  avatar: { common: [game('a7'), game('r9')], rare: [game('r1'), game('m1')], epic: [fresh('Ghost', live('ghost')), fresh('Goldfish bowl', live('bowl'))], legendary: [game('phoenix'), game('brain')] },
  title: { common: [game('sore-loser'), game('speed-swiper')], rare: [game('night-owl'), game('professor')], epic: [game('on-fire'), game('true-colours')], legendary: [game('grand-master'), fresh('Thunderstruck', thunder, () => row(thunder()))] },
  border: { common: [named('Bronze', { small: still(5), big: still(5) }), named('Silver', { small: still(10), big: still(10) })], rare: [named('Gold', { small: still(20), big: still(20) }), named('Ocean, still', { small: still(30), big: still(30) })], epic: [game('border-40'), game('border-30')], legendary: [game('border-65'), game('border-angel')] },
  card: { common: [game('waves'), game('forest')], rare: [game('reef'), game('city')], epic: [game('tank'), game('drive')], legendary: [game('cave'), fresh('Rocket launch', rocketCard)] },
  effect: { common: [named('Feathers', effect('feathers'), true), named('Hearts', effect('hearts'), true)], rare: [named('Autumn leaves', effect('leaves')), named('Rose petals', effect('petals'))], epic: [named('Butterflies', effect('butterflies')), named('Lanterns', effect('lanterns'))], legendary: [named('Fireworks', effect('fireworks')), named('Thunderstorm', effect('storm'))] },
  music: { common: [named('Fiddle', song('lute', 'medieval'), true), named('Whistle', song('harmonica', 'west'), true)], rare: [named('Steel drum and bass', song('islandduo', 'island'), true), named('Synth duo', song('synthduo', 'synth'), true)], epic: [named('Arcade', song('arcade', 'arcade')), named('Wild West', song('west', 'west'))], legendary: [named('Medieval that builds', song('medievalbuild', 'medieval', true), true), named('Island that builds', song('islandbuild', 'island', true), true)] },
};
/** What puts each kind in each tier: common, rare, epic, legendary. */
export const NEEDS = {
  tiles: ['One material or pattern', 'Shading, gems or a glow', 'A shine or colours move across them', 'Fire or lightning leaps off them'],
  line: ['One or two flat colours', 'It glows, or has three or more colours', 'Something moves or grows along it', 'The line itself keeps changing shape'],
  avatar: ['An object, or a person with one costume piece', 'A full character or creature', 'One part moves', 'It moves, and its light spreads past the circle'],
  title: ['A plain coloured tag', 'It has a small picture', 'Its colour or pattern moves', 'Sparks or bolts fly off it'],
  border: ['Plain metal', 'Detailed, but still', 'Small things move around its edge', 'The whole outline moves and glows'],
  card: ['A simple scene', 'A detailed scene', 'The scene moves', 'Something happens in it, like a rocket taking off'],
  effect: ['A few plain shapes fall', 'One detailed thing falls', 'Things fly or glow, each going its own way', 'It lights up the whole screen'],
  music: ['One instrument', 'Two instruments', 'A full band', 'A full band that builds up as the round goes on, then speeds up'],
};
