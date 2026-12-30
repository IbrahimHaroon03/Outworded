// Plays the test cases and looks at every screen for cut-off text, overlaps, missing pictures and anything off the edge.
// SIZE=320x568 changes the phones, and NAMES="…" the players. A page caught while sliding, and "…" on long names, are fine.
//   node tests/run.mjs --app <folder with index.html> --out <folder for the recordings> [names of case files]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { World, closeBrowser, coverage } from './lib/world.mjs';
import { readWords } from './lib/words.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)),
  args = process.argv.slice(2);
const option = (n, d) => {
  const i = args.indexOf('--' + n);
  return i < 0 ? d : args.splice(i, 2)[1];
};
const app = path.resolve(option('app', path.join(here, '..'))),
  out = path.resolve(option('out', path.join(here, 'recordings/latest')));
const fonts = fs.existsSync(path.join(here, 'lib/fonts.css'))
  ? fs.readFileSync(path.join(here, 'lib/fonts.css'), 'utf8')
  : '';
const dictionary = readWords(path.join(app, 'index.html')).filter(w => w.length < 9);
const files = fs
  .readdirSync(path.join(here, 'cases'))
  .filter(f => f.endsWith('.mjs') && (!args.length || args.some(a => f.includes(a))))
  .sort();
fs.mkdirSync(out, { recursive: true });
const seen = new Map();
const LOOK = () => {
  const out = [], tv = document.body.classList.contains('tv'), W = innerWidth, H = innerHeight;
  const vis = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const d = e.closest('details:not([open])'); if (d && !e.closest('summary')) return false; const f = e.closest('.fold'); if (f && f.offsetHeight < 4) return false; for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity < .05) return false; } return true; };
  const name = e => { const c = x => x.tagName.toLowerCase() + (x.id ? '#' + x.id : '') + (typeof x.className === 'string' && x.className ? '.' + x.className.trim().split(/\s+/).join('.') : ''); return (e.parentElement ? c(e.parentElement) + ' > ' : '') + c(e); };
  const scroller = e => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (/auto|scroll/.test(c.overflowX) && x.scrollWidth > x.clientWidth + 1) return true; } return false; };
  const text = e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  if (!tv && document.scrollingElement.scrollWidth > W + 1) out.push('page scrolls sideways ' + document.scrollingElement.scrollWidth);
  const ids = {}; for (const e of document.querySelectorAll('[id]')) { if (e.closest('svg')) continue; ids[e.id] = (ids[e.id] || 0) + 1; } for (const i in ids) if (ids[i] > 1) out.push('two of #' + i);
  const root = tv ? document.querySelector('#tvs') : document.body; if (!root) return out; const box = tv ? root.getBoundingClientRect() : { left: 0, right: W, top: 0, bottom: H };
  const moving = e => e.closest('.cardfilm,.alive,.live,.spk,[class*=moves-],#conf,.edge,.aura') || e.getAnimations({ subtree: false }).length;
  for (const e of root.querySelectorAll('*')) {
    if (e.closest('svg') || moving(e) || (e.parentElement && moving(e.parentElement))) continue;
    if (e.tagName === 'IMG') { if (e.complete && !e.naturalWidth && vis(e)) out.push('missing picture ' + e.src.split('/').pop()); continue; }
    if (!text(e) && e.tagName !== 'BUTTON' && e.tagName !== 'INPUT') continue; if (!vis(e)) continue;
    const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    if (!scroller(e) && (r.right > box.right + 2 || r.left < box.left - 2)) out.push('off the side: ' + name(e) + ' "' + e.textContent.slice(0, 24) + '"');
    if (tv && (r.bottom > box.bottom + 3 || r.top < box.top - 3)) out.push('off the TV: ' + name(e) + ' "' + e.textContent.slice(0, 24) + '"');
    if (text(e)) {
      const tx = e.textContent.trim(); if (tx.length > 5 && !/\s/.test(tx) && r.height > 1.7 * parseFloat(c.lineHeight || 20) * (tv ? r.width / (e.offsetWidth || 1) : 1)) out.push('name broken over lines: ' + name(e) + ' "' + tx + '"');
      const range = document.createRange(); range.selectNodeContents(e); const t = range.getBoundingClientRect(); const k = tv ? r.width / (e.offsetWidth || 1) : 1;
      for (let x = e; x && x !== root; x = x.parentElement) { const s = getComputedStyle(x); if (s.overflow === 'visible' && s.overflowX === 'visible') continue; if (/auto|scroll/.test(s.overflowX + s.overflowY)) break; if (s.textOverflow === 'ellipsis') { if (t.width > x.getBoundingClientRect().width + 2) out.push('shortened: ' + name(x) + ' "' + e.textContent.slice(0, 30) + '"'); break; } const b = x.getBoundingClientRect(); if (t.right > b.right + 2 * k || t.left < b.left - 2 * k || t.bottom > b.bottom + 5 * k || t.top < b.top - 5 * k) { out.push('cut off: ' + name(e) + ' in ' + name(x) + ' "' + e.textContent.slice(0, 24) + '"'); break; } }
      const own = e.closest('button,.pill,.ttag') || e; const o = own.getBoundingClientRect(); if (own.tagName === 'BUTTON' && (t.right > o.right + 1 || t.left < o.left - 1 || t.bottom > o.bottom + 2 || t.top < o.top - 2) && !e.matches('.ms button')) out.push('text spills out of button: ' + name(own) + ' "' + own.textContent.slice(0, 24) + '"');
    }
  }
  const fixed = e => { for (let x = e; x && x !== document.body; x = x.parentElement) if (/fixed|sticky/.test(getComputedStyle(x).position)) return true; return false; };
  const bs = [...root.querySelectorAll('button,input,a,h1,h2,p,label')].filter(e => vis(e) && !fixed(e) && !e.closest('svg') && !moving(e) && (e.tagName === 'BUTTON' || e.tagName === 'INPUT' || e.textContent.trim())).slice(0, 260).map(e => [e, e.getBoundingClientRect()]);
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const [a, r] = bs[i], [b, q] = bs[j]; if (a.contains(b) || b.contains(a) || b.id === 'acshow') continue; const w = Math.min(r.right, q.right) - Math.max(r.left, q.left), h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); if (w > 5 && h > 5) out.push('overlap: ' + name(a) + ' × ' + name(b)); }
  return [...new Set(out)];
};
let failed = 0,
  done = 0;
for (const f of files) {
  const { default: groups } = await import('./cases/' + f),
    record = [];
  for (const [title, play] of Object.entries(groups)) {
    const world = new World(app, fonts),
      shots = path.join(out, 'pictures');
    fs.mkdirSync(shots, { recursive: true });
    const check = {
      list: [],
      that(what, ok, got) {
        this.list.push([what, !!ok]);
        if (!ok) {
          failed++;
          console.log(`  FAILED ${f} · ${title} · ${what}`, got === undefined ? '' : JSON.stringify(got));
        }
      },
      is(what, got, want) {
        this.that(what, JSON.stringify(got) === JSON.stringify(want), { got, want });
      },
      has(what, got, want) {
        this.that(what, want instanceof RegExp ? want.test(got) : String(got).includes(want), {
          got,
          want: String(want),
        });
      },
    };
    const step = async (id, action, expected, fn, { picture } = {}) => {
      check.list = [];
      try {
        await fn?.();
      } catch (e) {
        failed++;
        console.log(`  FAILED ${id} ${action}: ${String(e.message).split('\n').slice(0, 6).join(' | ')}`);
        check.list.push(['could be done', false]);
      }
      // Whatever a TV shows has to fill its screen, which is laid out at 1280 by 720
      for (const p of world.phones) {
        if (p.closed) continue;
        const width = await p.page.evaluate(() => document.querySelector('body.tv #tvb')?.firstElementChild?.offsetWidth).catch(() => 0);
        if (width && width < 1280) check.that(`${id}: the TV’s page fills the screen`, false, width);
      }
      for (const p of world.phones) {
        if (p.closed) continue;
        const found = await p.page.evaluate(LOOK).catch(e => ['CRASH ' + String(e.message).slice(0, 80)]);
        for (const f of found) { const k = f.replace(/\d+/g, 'N'); if (!seen.has(k)) { seen.set(k, 1); console.log(`HEALTH ${id} ${p.name} | ${f}`); await p.page.screenshot({ path: path.join(shots, `H${seen.size}-${id}-${p.name}.png`) }).catch(() => {}); } }
      }
      const s = await world.snapshot();
      done++;
      for (const p of world.phones)
        if (s[p.name]?.errors.length) {
          failed++;
          console.log(`  PAGE ERROR ${id} ${p.name}: ${s[p.name].errors.join(' | ')}`);
        }
      record.push({ group: title, id, action, expected, checks: check.list, state: s });
      if (picture)
        for (const p of world.phones)
          if (!p.closed)
            await p.page.screenshot({
              path: path.join(shots, `${id}-${p.name}.png`),
              animations: 'disabled',
              fullPage: false,
            });
    };
    const t0 = Date.now();
    try {
      await play({ world, step, check, dictionary, pass: ms => world.pass(ms), phone: (...a) => world.phone(...a) });
    } catch (e) {
      failed++;
      console.log(`  FAILED ${f} · ${title}: ${e.stack?.slice(0, 700)}`);
    }
    await world.close();
    console.log(`${f} · ${title} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  }
  fs.writeFileSync(path.join(out, f.replace('.mjs', '.json')), JSON.stringify(record));
}
await closeBrowser();
if (coverage.length) (await import('./lib/coverage.mjs')).report(coverage);
console.log(`${done} steps, ${failed} failed`);
process.exit(failed ? 1 : 0);
