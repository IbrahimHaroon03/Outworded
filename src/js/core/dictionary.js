// The word list. It's in the page itself (<script id="words">), squashed so that each word only stores what differs from the
// one before: how many letters they share, the new letters, and a dot if it's an everyday word.

/** `words` is every allowed word. For each, `letters` has a bit per letter it uses, and `everyday` is 1 if it's a common word. */
export let dictionary = null;
let loading;

export const dictionaryReady = () => loading;

export function loadDictionary() {
  loading = (async () => {
    const words = [];
    const letters = [];
    const everyday = [];
    let word = '';
    for (const [, shared, ending, dot] of document
      .getElementById('words')
      .textContent.matchAll(/([0-9A-F])([a-z]*)(\.?)/g)) {
      word = word.slice(0, parseInt(shared, 16)) + ending;
      words.push(word);
      letters.push(letterBits(word));
      everyday.push(dot ? 1 : 0);
    }
    dictionary = { words, letters: Int32Array.from(letters), everyday };
  })();
}

/** One bit for each different letter, so words that can't possibly be on a grid are skipped quickly. */
export function letterBits(word) {
  let bits = 0;
  for (let i = 0; i < word.length; i++) bits |= 1 << (word.charCodeAt(i) - 97);
  return bits;
}
