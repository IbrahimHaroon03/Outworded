// Joins the files in src/ into one index.html, so a phone only ever downloads one page and can't mix two versions.
//   npm run build                          writes index.html and version.txt in the top folder
//   node build/build.mjs --test-page       writes a separate copy to test/, for trying changes on real phones
//   node build/build.mjs --out <folder>    writes them somewhere else, for the automatic tests
import { build, transform } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const top = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  src = path.join(top, 'src'),
  args = process.argv.slice(2);
const option = name => {
  const i = args.indexOf(name);
  return i < 0 ? null : args[i + 1];
};
const read = (...file) => fs.readFileSync(path.join(src, ...file), 'utf8');
const isTestPage = args.includes('--test-page');

// Features every phone and TV that could run the game before can still run. Nothing newer gets through.
const OLDEST_BROWSERS = ['es2021'];

/** Settings a build can change without touching the code. Each replaces `export const NAME = …;` in config.js. */
const overrides = {
  ...(option('--version') ? { VERSION: option('--version') } : {}),
  ...(isTestPage ? { SAVE_KEY: "'rattle-test'", FIREBASE_APP: "'test'" } : {}),
};
const changeConfig = {
  name: 'change-config',
  setup(b) {
    b.onLoad({ filter: /src[\\/]js[\\/]config\.js$/ }, () => {
      let contents = read('js', 'config.js');
      for (const [name, value] of Object.entries(overrides)) {
        const line = new RegExp(`^export const ${name} = .*;`, 'm');
        if (!line.test(contents)) throw new Error(`config.js has no ${name}`);
        contents = contents.replace(line, () => `export const ${name} = ${value};`);
      }
      return { contents, loader: 'js' };
    });
  },
};

/** Imports a file that runs in the background as text, joined with everything it needs. */
const backgroundFiles = {
  name: 'background-files',
  setup(b) {
    b.onLoad({ filter: /\.worker\.js$/ }, async ({ path: file }) => {
      const { outputFiles } = await build({
        entryPoints: [file],
        bundle: true,
        write: false,
        format: 'iife',
        target: OLDEST_BROWSERS,
        minify: true,
      });
      return { contents: outputFiles[0].text, loader: 'text' };
    });
  },
};

const {
  outputFiles: [{ text: game }],
} = await build({
  entryPoints: [path.join(src, 'js/main.js')],
  bundle: true,
  write: false,
  format: 'iife',
  target: OLDEST_BROWSERS,
  charset: 'utf8',
  minify: !args.includes('--readable'),
  plugins: [changeConfig, backgroundFiles],
  logLevel: 'warning',
});

// The page that links in emails open, which is separate from the game.
const {
  outputFiles: [{ text: linkScript }],
} = await build({
  entryPoints: [path.join(src, 'js/emailLinks/main.js')],
  bundle: true,
  write: false,
  format: 'iife',
  target: OLDEST_BROWSERS,
  charset: 'utf8',
  minify: !args.includes('--readable'),
  plugins: [changeConfig],
  logLevel: 'warning',
});

// The numbers in the CSS files' names are their order. Later rules win over earlier ones, so it matters.
const styles = fs
  .readdirSync(path.join(src, 'css'))
  .sort()
  .map(file => read('css', file))
  .join('\n');
const { code: smallStyles } = await transform(styles, { loader: 'css', minifyWhitespace: true, charset: 'utf8' });

const tidyHtml = html =>
  html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\n\s*/g, '')
    .trim();
const parts = {
  styles: smallStyles.trim(),
  words: read('data', 'words.txt').trim(),
  relays: `${read('vendor', 'mqtt.js').trim()}\n`,
  game: game.trim(),
};
for (const file of fs.readdirSync(path.join(src, 'html')))
  if (file !== 'page.html') parts[file.replace('.html', '')] = tidyHtml(read('html', file));
for (const [name, text] of Object.entries(parts))
  if (['game', 'relays'].includes(name) && /<\/script/i.test(text))
    throw new Error(`${name} would end its own script tag`);

const page = tidyHtml(read('html', 'page.html')).replace(/\{\{(\w+)\}\}/g, (_, name) => {
  if (parts[name] === undefined) throw new Error(`page.html asks for ${name}, which isn't there`);
  return parts[name];
});
const version = option('--version') || read('js', 'config.js').match(/VERSION = (\d+)/)[1];

// What the page loads separately.
const OTHER_FILES = [
  'defs',
  'pics',
  'fb.js',
  'qr.js',
  'sw.js',
  'badge-ow.png',
  'awake.mp4',
  'awake-cast.mp4',
  'tv',
  'manifest.webmanifest',
  'favicon-ow.png',
  'icon-ow-192.png',
  'icon-ow-512.png',
  'icon-ow-apple-180.png',
  'icon-ow-maskable-512.png',
];
const out = isTestPage ? path.join(top, 'test') : path.resolve(option('--out') || top);
fs.mkdirSync(out, { recursive: true });
if (out !== top)
  for (const file of OTHER_FILES) fs.cpSync(path.join(top, file), path.join(out, file), { recursive: true });
if (isTestPage) makeSeparate(out);
fs.writeFileSync(path.join(out, 'index.html'), page);
const { code: linkStyles } = await transform(read('css', '01-base.css') + read('emailLinks', 'page.css'), {
  loader: 'css',
  minify: true,
  charset: 'utf8',
});
const linkPage = tidyHtml(read('emailLinks', 'page.html')).replace(/\{\{(\w+)\}\}/g, (_, name) => ({ styles: linkStyles.trim(), script: linkScript.trim() })[name]);
fs.mkdirSync(path.join(out, 'email'), { recursive: true });
fs.writeFileSync(path.join(out, 'email', 'index.html'), linkPage);
fs.writeFileSync(path.join(out, 'version.txt'), `${version}\n`);
console.log(`Version ${version}: ${Math.round(page.length / 1024)} KB in ${path.relative(process.cwd(), out) || '.'}`);

/** Keeps the test page's offline copy and app name apart from the real app's. */
function makeSeparate(folder) {
  const change = (file, from, to) => {
    const name = path.join(folder, file),
      text = fs.readFileSync(name, 'utf8');
    if (!text.includes(from)) throw new Error(`${file} has no ${from}`);
    fs.writeFileSync(name, text.replaceAll(from, to));
  };
  change('sw.js', "'outworded-1'", "'outwordedtest-1'");
  change('sw.js', "'outworded-'", "'outwordedtest-'");
}
