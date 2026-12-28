// Compares two sets of recordings, one from each copy of the app, and lists every difference.
//   node tests/compare.mjs <recordings A> <recordings B>
import fs from 'node:fs';
import path from 'node:path';
const [a, b] = process.argv.slice(2);
let bad = 0,
  same = 0;
const show = x => {
  const s = typeof x === 'string' ? x : JSON.stringify(x);
  return s === undefined ? '(nothing)' : s.length > 260 ? s.slice(0, 260) + '…' : s;
};
// The page's letters can arrive a moment before or after a row is measured, which moves a highlight by a pixel.
const steady = x =>
  typeof x === 'string' ? x.replace(/--h[wx]: \d+px/g, m => m.replace(/\d+/, n => Math.round(n / 8) * 8)) : x;
function diff(x, y, where, found) {
  if (where.endsWith('.saved.from')) return; // saved by version 67 but never used
  x = steady(x);
  y = steady(y);
  if (found.length > 5 || JSON.stringify(x) === JSON.stringify(y)) return;
  if (typeof x === 'string' && typeof y === 'string') {
    let i = 0;
    while (x[i] === y[i]) i++;
    found.push(
      `${where}\n      A …${show(x.slice(Math.max(0, i - 60), i + 160))}\n      B …${show(y.slice(Math.max(0, i - 60), i + 160))}`,
    );
    return;
  }
  if (x && y && typeof x === 'object' && typeof y === 'object') {
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) diff(x[k], y[k], where + '.' + k, found);
    return;
  }
  found.push(`${where}\n      A ${show(x)}\n      B ${show(y)}`);
}
for (const f of fs.readdirSync(a).filter(f => f.endsWith('.json'))) {
  if (!fs.existsSync(path.join(b, f))) {
    console.log(`${f}: not in B`);
    bad++;
    continue;
  }
  const A = JSON.parse(fs.readFileSync(path.join(a, f))),
    B = JSON.parse(fs.readFileSync(path.join(b, f)));
  if (A.length !== B.length) {
    console.log(`${f}: ${A.length} steps against ${B.length}`);
    bad++;
  }
  let shown = 0;
  A.forEach((x, i) => {
    const y = B[i];
    if (!y) return;
    const found = [];
    diff(x.state, y.state, '', found);
    diff(x.checks, y.checks, 'checks', found);
    if (!found.length) {
      same++;
      return;
    }
    bad++;
    if (shown++ < 3) console.log(`${f} ${x.id} ${x.action}\n    ${found.join('\n    ')}`);
  });
}
console.log(`${same} steps identical, ${bad} different`);
process.exit(bad ? 1 : 0);
