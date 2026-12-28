// What a word means. The files in defs/ hold short definitions by first letter. A word that isn't there is looked up on Wiktionary.
import { findPath } from '../core/grid.js';
import { dictionary } from '../core/dictionary.js';
import { lengthClass } from '../core/words.js';
import { boardFor } from '../state/roundInfo.js';
import { state } from '../state/store.js';
import { make, makeButton } from './dom.js';
import { gridPicture } from './gridPicture.js';
import { closeSheet, isSheetOpen, onSheetClosed, openSheet, setSheetContent } from './sheet.js';

const KINDS = { n: 'noun', v: 'verb', a: 'adjective', r: 'adverb' };
const files = {};
let wordOnShow = '';

function definitionFile(letter) {
  return (files[letter] ||= fetch(`defs/${letter}.json`)
    .then(reply => {
      if (!reply.ok) throw reply.status;
      return reply.json();
    })
    .catch(problem => {
      delete files[letter];
      throw problem;
    }));
}

/** Gives { base, meanings: [[kind, text], …], isFromWiktionary }. `base` is the word this is a form of: "stone" for "stones". */
async function lookUp(word) {
  let entry = (await definitionFile(word[0]))[word];
  let base = '';
  if (typeof entry === 'string') {
    // points to another word
    base = entry;
    entry = (await definitionFile(base[0]))[base];
  }
  if (entry) return { base, meanings: entry };
  return { base: '', meanings: await askWiktionary(word), isFromWiktionary: true };
}

async function askWiktionary(word) {
  const reply = await fetch(`https://en.wiktionary.org/api/rest_v1/page/definition/${word}`)
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null);
  const meanings = [];
  for (const entry of Array.isArray(reply?.en) ? reply.en : []) {
    for (const { definition } of (entry.definitions || []).slice(0, 2)) {
      const text = new DOMParser().parseFromString(String(definition || ''), 'text/html').body.textContent.trim();
      if (text && meanings.length < 3) {
        meanings.push([String(entry.partOfSpeech || '').toLowerCase(), text.slice(0, 260)]);
      }
    }
  }
  return meanings;
}

function wiktionaryLink(word) {
  const link = make('a', '', 'See it on Wiktionary');
  Object.assign(link, { href: `https://en.wiktionary.org/wiki/${word}`, target: '_blank', rel: 'noopener' });
  return make('p', '', link);
}

/** After a round: where the word was on that round's grid. */
function whereItWas(word) {
  const box = make('div', `wgrid ${lengthClass(word)}`);
  const isAfterRound = state.view === 'results' || state.view === 'reveal';
  const board = isAfterRound && dictionary ? boardFor(state.code, state.round) : null;
  if (board && findPath(board.letters, board.size, word)) box.innerHTML = gridPicture(board, word, true);
  else box.hidden = true;
  return box;
}

export async function showDefinition(word) {
  wordOnShow = word;
  const ending = [whereItWas(word), makeButton('Close', '', closeSheet)];
  openSheet(word, [make('p', '', 'Looking it up…'), ...ending]);
  const found = await lookUp(word).catch(() => null);
  if (wordOnShow !== word || !isSheetOpen()) return; // they've moved on
  setSheetContent([...describe(word, found), ...ending]);
}

function describe(word, found) {
  if (!found) return [make('p', '', 'Couldn’t load the definition. Check your internet connection.')];
  const { base, meanings, isFromWiktionary } = found;
  if (!meanings.length) return [make('p', '', 'We don’t have a definition for this one.'), wiktionaryLink(word)];
  const list = make(
    'ol',
    '',
    ...meanings.map(([kind, text]) =>
      make('li', '', ...(kind ? [make('em', '', `${KINDS[kind] || kind} `)] : []), text),
    ),
  );
  if (meanings.length === 1) list.style.cssText = 'list-style:none;padding:0';
  return [
    ...(base ? [make('p', '', `A form of “${base}”.`)] : []),
    list,
    ...(isFromWiktionary ? [wiktionaryLink(word)] : []),
  ];
}

/** Any word made with tappable() opens its meaning, wherever it is on the page. */
export function setUpDefinitions() {
  onSheetClosed(() => {
    wordOnShow = '';
  });
  document.addEventListener('click', event => {
    const word = event.target.closest?.('[data-w]')?.dataset.w;
    if (word) showDefinition(word);
  });
  document.addEventListener('keydown', event => {
    const word = event.target.dataset?.w;
    if (!word || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    showDefinition(word);
  });
}
