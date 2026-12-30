import { build } from '/home/claude/letter-rattle/node_modules/esbuild/lib/main.js';
import fs from 'node:fs';
const src = '/home/claude/letter-rattle/src/', picsDir = '/home/claude/letter-rattle/pics/';
const read = f => fs.readFileSync(f, 'utf8');
const NEW_TITLES = `
  'daily-player': ['Daily Player', '#7fe9ff'], 'so-close': ['So Close', '#c8d6ee'], popular: ['Popular', '#ffe07a'],
  'crowd-pleaser': ['Crowd Pleaser', 'still-confetti'], 'dream-team': ['Dream Team', 'dream'],
  'living-legend': ['Living Legend', 'living'], untouchable: ['Untouchable', 'untouch'], 'word-titan': ['Word Titan', 'titan'],
};
const titles =`;
const NEW_REWARDS = `export const REWARDS = [
  ...titles('common', 'daily-player so-close popular'), ...titles('rare', 'crowd-pleaser'), ...titles('epic', 'dream-team'), ...titles('legendary', 'living-legend untouchable word-titan'),
  ['clay', 'tiles', 'Clay', 'common'], ['midnight', 'card', 'Midnight', 'common'], ['fireflies', 'card', 'Fireflies', 'epic'], ['comic', 'tiles', 'Comic', 'rare'], ['suits', 'card', 'Card shark', 'rare'], ['stardust', 'tiles', 'Stardust', 'legendary'], ['nova', 'card', 'Supernova', 'legendary'],`;
const swap = (filter, change) => b => b.onLoad({ filter }, ({ path }) => ({ contents: change(read(path)) }));
const plugins = [{ name: 'x', setup(b) {
  swap(/src\/js\/ui\/pictures\.js$/, s => s.replace('`${FOLDER_URL}pics/${file}.webp`', 'PICS[file]'))(b);
  swap(/src\/js\/core\/shopItems\.js$/, s => s.replace('};\nconst titles =', NEW_TITLES).replace('export const REWARDS = [', NEW_REWARDS))(b);
  swap(/src\/js\/ui\/shopArt\.js$/, s => s.replace('const MOVING = {', "const MOVING = { nova: ['edge', 'sun', 'ring1', 'ring2'], fireflies: ['u'],"))(b);
  b.onLoad({ filter: /\.worker\.js$/ }, () => ({ contents: '', loader: 'text' }));
} }];
const js = (await build({ entryPoints: ['design.js'], bundle: true, write: false, format: 'iife', charset: 'utf8', minify: true, plugins })).outputFiles[0].text;
const css = fs.readdirSync(`${src}css`).sort().filter(f => !/tv|home|lobby|invites|taunts/.test(f)).map(f => read(`${src}css/${f}`)).join('\n') + read('design.css');
const wanted = ['r1', ...fs.readdirSync(picsDir).map(f => f.replace('.webp', '')).filter(f => /^(phoenix|brain|chick|alarm|bulb|bookworm|robot|trophy|rocket|border-(20|blades|roses|clockwork|angel|dragon))/.test(f))];
const pics = Object.fromEntries([...new Set(wanted)].map(f => [f, `data:image/webp;base64,${fs.readFileSync(`${picsDir}${f}.webp`, 'base64')}`]));
fs.writeFileSync('index.html', `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Outworded designs</title><meta name="claude:search" content="Achievements for the word game Outworded: 30 new ones with their rewards, and all 60 together. Dark blue, made for a phone."><style>${read('/home/claude/letter-rattle/tests/lib/fonts.css') + css}</style></head><body><main id="achs"><div id="app"></div></main><div id="shade"></div><script>const PICS=${JSON.stringify(pics)};</script><script>${js.replace(/<\/script/g, '<\\/script')}</script></body></html>`);
console.log(Math.round(fs.statSync('index.html').size / 1024), 'KB');
