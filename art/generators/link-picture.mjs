// Draws link-picture.jpg, which chats show with a link to the game. Run: node art/generators/link-picture.mjs
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const read = file => fs.readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
const logo = read('src/html/home.html').match(/<svg viewBox="-146[\s\S]*?<\/svg>/)[0].replace('id="logo"', 'class="logo"');
const LETTERS = 'OUTSROWADEDINLPG';
const WORD = [0, 1, 2, 6, 5, 4, 8, 9, 10]; // the squares that spell OUTWORDED
const TILE = 92;
const GAP = 12;
const middle = square => [(square % 4) * (TILE + GAP) + TILE / 2, (square >> 2) * (TILE + GAP) + TILE / 2];
const tiles = [...LETTERS].map((letter, i) => `<b class="${WORD.includes(i) ? 'on' : ''}"><span>${letter}</span></b>`).join('');
const line = `<svg viewBox="0 0 404 404"><polyline points="${WORD.map(square => middle(square).join()).join(' ')}"/></svg>`;
const css = `${read('tests/lib/fonts.css')}
* { box-sizing: border-box; margin: 0 }
body { width: 1200px; height: 630px; padding: 0 72px; display: flex; align-items: center; justify-content: space-between; font-family: Rubik;
  background: radial-gradient(circle at 0 0, #3f2885, transparent 52%), radial-gradient(circle at 100% 40%, #17605a, transparent 50%),
    radial-gradient(circle at 10% 110%, #1549a0, transparent 55%), #0a1a38 }
.logo { display: block; overflow: visible; width: 520px; height: auto }
p { margin-top: 22px; font-weight: 700; font-size: 46px; line-height: 1.15; text-align: center; color: #e4eeff }
.tray { padding: 28px; border-radius: 44px; background: #1d5fd0; box-shadow: 0 12px 0 #123f92 }
.g { position: relative; display: grid; grid-template-columns: repeat(4, ${TILE}px); gap: ${GAP}px }
.g b { height: ${TILE}px; display: grid; place-items: center; border-radius: 20px; background: #eaf2ff; color: #081630; font: 400 64px/1 "Lilita One"; box-shadow: 0 8px 0 #9db9ea }
.g .on { background: #ffd84a; box-shadow: 0 8px 0 #c79a12 }
.g span { position: relative; z-index: 2 }
.g svg { position: absolute; inset: 0; z-index: 1; width: 404px; height: 404px; fill: none; stroke: #ff6f91; stroke-width: 16; stroke-linecap: round; stroke-linejoin: round }`;

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>${css}</style><div>${logo}<p>Find more words<br>than your friends</p></div><div class="tray"><div class="g">${tiles}${line}</div></div>`);
await page.waitForTimeout(500);
await page.screenshot({ path: 'link-picture.jpg', type: 'jpeg', quality: 90 });
await browser.close();
