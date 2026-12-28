// Compares two copies of the app before any code runs: every style rule in order, every element and its text, and the word list.
//   node tests/compare-page.mjs <folder A> <folder B>
import fs from 'node:fs';
import path from 'node:path';
import { closeBrowser, openBrowser } from './lib/world.mjs';
import { readWords } from './lib/words.mjs';

const [a, b] = process.argv.slice(2);
async function describe(folder) {
  const html = fs
    .readFileSync(path.join(folder, 'index.html'), 'utf8')
    .replace(/<script(?! type)[\s\S]*?<\/script>/g, '')
    .replace(/<link rel="stylesheet"[^>]*>/, '');
  const page = await (await openBrowser()).newPage();
  await page.setContent(html);
  const found = await page.evaluate(() => {
    const rules = [...document.styleSheets].flatMap(sheet =>
      [...sheet.cssRules].map(rule => rule.cssText.replace(/\s+/g, '').replace(/([^\d])0\./g, '$1.')),
    ); // spacing doesn't matter
    const walk = n =>
      n.nodeType === 3
        ? n.data.trim() && n.data
        : n.nodeType !== 1 || /^(STYLE|SCRIPT)$/.test(n.tagName)
          ? ''
          : `<${n.tagName} ${[...n.attributes]
              .map(x => `${x.name}="${x.value}"`)
              .sort()
              .join(' ')}>${[...n.childNodes].map(walk).join('')}</>`;
    return { rules, head: walk(document.head), body: walk(document.body) };
  });
  return { ...found, words: readWords(path.join(folder, 'index.html')).join() };
}
const A = await describe(a),
  B = await describe(b);
let bad = 0;
for (const part of Object.keys(A)) {
  const x = JSON.stringify(A[part]),
    y = JSON.stringify(B[part]),
    same = x === y;
  console.log(
    `${same ? 'same' : 'DIFFERENT'}  ${part}${Array.isArray(A[part]) ? ` (${A[part].length} and ${B[part].length})` : ''}`,
  );
  if (same) continue;
  bad++;
  let i = 0;
  while (x[i] === y[i]) i++;
  console.log(`  A …${x.slice(Math.max(0, i - 80), i + 200)}\n  B …${y.slice(Math.max(0, i - 80), i + 200)}`);
}
await closeBrowser();
process.exit(bad ? 1 : 0);
