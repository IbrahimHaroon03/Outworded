import { build } from '/home/claude/letter-rattle/node_modules/esbuild/lib/main.js';
import fs from 'node:fs';
const src = '/home/claude/letter-rattle/src/', picsDir = '/home/claude/letter-rattle/pics/';
const read = f => fs.readFileSync(f, 'utf8');
const NEW_EFFECTS = `
function feathers(width, height) { return many(Math.min(50, 20 + width / 20), () => { const size = random(9, 15); return falling(width, height, { speed: [34, 66], sway: [26, 58], paint(pen, time) { pen.scale(0.5 + 0.5 * Math.abs(Math.cos(time * 1.2)), 1); pen.fillStyle = '#eef4ff'; pen.beginPath(); pen.ellipse(0, 0, size * 0.36, size, 0, 0, 7); pen.fill(); pen.strokeStyle = '#a9bcd8'; pen.lineWidth = 1.2; pen.beginPath(); pen.moveTo(0, -size * 0.7); pen.lineTo(0, size * 1.4); pen.stroke(); } }); }); }
function hearts(width, height) { return many(Math.min(50, 20 + width / 20), () => { const s = random(6, 11); return falling(width, height, { speed: [50, 95], sway: [8, 26], turns: false, paint(pen) { pen.fillStyle = '#ff5a78'; pen.beginPath(); pen.moveTo(0, s); pen.bezierCurveTo(-s * 1.9, -s * 0.2, -s * 0.8, -s * 1.5, 0, -s * 0.5); pen.bezierCurveTo(s * 0.8, -s * 1.5, s * 1.9, -s * 0.2, 0, s); pen.fill(); } }); }); }
const EFFECTS = { feathers, hearts,`;
const swap = (filter, change) => b => b.onLoad({ filter }, ({ path }) => ({ contents: change(read(path)) }));
const plugins = [{ name: 'x', setup(b) {
  swap(/src\/js\/ui\/pictures\.js$/, s => s.replace('`${FOLDER_URL}pics/${file}.webp`', 'PICS[file]'))(b);
  swap(/src\/js\/ui\/winEffects\.js$/, s => s.replace('const EFFECTS = {', NEW_EFFECTS))(b);
  b.onLoad({ filter: /\.worker\.js$/ }, () => ({ contents: '', loader: 'text' }));
} }];
const js = (await build({ entryPoints: ['design.js'], bundle: true, write: false, format: 'iife', charset: 'utf8', minify: true, plugins })).outputFiles[0].text;
const css = fs.readdirSync(`${src}css`).sort().filter(f => !/tv|home|lobby|invites|taunts/.test(f)).map(f => read(`${src}css/${f}`)).join('\n') + read('design.css');
const wanted = ['a7', 'r9', 'r1', 'm1', ...fs.readdirSync(picsDir).map(f => f.replace('.webp', '')).filter(f => /^(phoenix|brain|border-(5|10|20|30|40|65|angel))/.test(f))];
const pics = Object.fromEntries([...new Set(wanted)].map(f => [f, `data:image/webp;base64,${fs.readFileSync(`${picsDir}${f}.webp`, 'base64')}`]));
const songs = Object.fromEntries(fs.readdirSync('music').map(f => [f.replace('.mp3', ''), `data:audio/mpeg;base64,${fs.readFileSync(`music/${f}`, 'base64')}`]));
fs.writeFileSync('index.html', `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Outworded designs</title><meta name="claude:search" content="Item tiers for the word game Outworded: what makes something common, rare, epic or legendary, with two examples of every kind at each tier. Dark blue, made for a phone."><style>${read('/home/claude/letter-rattle/tests/lib/fonts.css') + css}</style></head><body><main id="app"></main><div id="shade"></div><script>const PICS=${JSON.stringify(pics)},SONGS=${JSON.stringify(songs)};</script><script>${js.replace(/<\/script/g, '<\\/script')}</script></body></html>`);
console.log(Math.round(fs.statSync('index.html').size / 1024), 'KB');
