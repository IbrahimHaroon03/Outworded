// Lists the lines of the game's code that no test ran. Needs a build made with --readable.
//   COVERAGE=1 node tests/run.mjs --app <folder>
export function report(runs) {
  const { source } = runs[0],
    hits = new Uint8Array(source.length);
  for (const run of runs) {
    if (run.source !== source) continue;
    const ran = new Uint8Array(source.length);
    for (const { ranges } of run.functions)
      for (const { startOffset, endOffset, count } of ranges) ran.fill(count ? 1 : 0, startOffset, endOffset);
    for (let i = 0; i < hits.length; i++) if (ran[i]) hits[i] = 1;
  }
  let at = 0,
    file = '',
    all = 0,
    missed = 0;
  const lines = {};
  for (const line of source.split('\n')) {
    if (/^ *\/\/ src\/js\//.test(line)) file = line.trim().slice(10);
    const from = at + line.length - line.trimStart().length,
      to = at + line.length;
    if (line.trim().length > 2 && !line.trim().startsWith('//') && file) {
      all++;
      let unseen = 0;
      for (let i = from; i < to; i++) if (!hits[i]) unseen++;
      if (unseen > 3) {
        missed++;
        (lines[file] ||= []).push(line.trim().slice(0, 150));
      }
    }
    at += line.length + 1;
  }
  for (const [name, list] of Object.entries(lines)) console.log(`\n${name}\n  ${list.join('\n  ')}`);
  console.log(`\n${all - missed} of ${all} lines were run (${(((all - missed) / all) * 100).toFixed(1)}%)`);
}
