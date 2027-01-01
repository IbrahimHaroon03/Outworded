// Plays the test cases against one copy of the app and writes down everything that happened.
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
          if (!p.closed && (picture === true || picture.includes(p.name)))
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
