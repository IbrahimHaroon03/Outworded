// Writes TEST-CASES.md from a set of recordings: every action, and what should happen.
//   node tests/list-cases.mjs <recordings>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const from = process.argv[2];
const here = path.dirname(fileURLToPath(import.meta.url));
const files = fs
  .readdirSync(from)
  .filter(f => f.endsWith('.json'))
  .sort();
let text = '';
let total = 0;
for (const file of files) {
  let group = '';
  text += `\n## ${file.slice(3, -5).replaceAll('-', ' ').replace(/^./, c => c.toUpperCase())}\n`;
  for (const { group: title, id, action, expected } of JSON.parse(fs.readFileSync(path.join(from, file)))) {
    if (title !== group) text += `\n### ${title}\n\n| Case | Do this | This should happen |\n|---|---|---|\n`;
    group = title;
    total++;
    text += `| ${id} | ${action.replaceAll('|', '\\|')} | ${expected.replaceAll('|', '\\|')} |\n`;
  }
}
fs.writeFileSync(
  path.join(here, 'TEST-CASES.md'),
  `# Everything the app should do\n\nMade from the files in \`cases/\` by \`list-cases.mjs\`. ${total} steps. After each one the tests also check that nothing else on the\npage, in the sounds, in the saved data or in the messages between phones is different from the recording being compared.\n${text}`,
);
console.log(`${total} steps written`);
