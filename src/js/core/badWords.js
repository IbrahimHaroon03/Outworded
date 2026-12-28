// Stops rude words in the lines people type. It catches the common ones and the usual ways of disguising them.

/** Never allowed, even inside a longer word. */
const ANYWHERE =
  'fuck fuk fck phuck motherf shit cunt nigger nigga niga faggot wank twat bitch biatch bastard bollock arsehole asshole dickhead bellend knobhead slut whore pussy penis vagina porn jizz retard spastic paedo pedophile tranny hitler'.split(
    ' ',
  );
/** Only when they're the whole word, as they're inside innocent ones: "class", "cocktail", "title". */
const WHOLE =
  'fag fags ass asses arse arses dick dicks cock cocks prick pricks slag slags piss pissed pissing tit tits titties boob boobs cum rape raped raping rapist rapists nonce nonces paki pakis chink chinks gook kike coon coons dyke dykes spaz sex sexy anal anus knob knobs nazi nazis kys stfu gtfo milf wtf'.split(
    ' ',
  );
const PHRASES = ['kill yourself', 'kill urself', 'kill ur self', 'kill your self', 'hang yourself', 'go die'];
/** Innocent words that would be caught. */
const FINE =
  /scunthorpe|shi+take|swank|matsushita|snigger|(salt|melt|sweet|cut)water|wristwatch|nigans?$|poorness|whittler|pussyfoot|shih?tzu|mishit/;

const LOOKALIKES = {
  0: 'o',
  1: 'i',
  3: 'e',
  4: 'a',
  5: 's',
  7: 't',
  8: 'b',
  '@': 'a',
  $: 's',
  '!': 'i',
  '|': 'i',
  '€': 'e',
};
const RUDE_EMOJI = '🖕';

const plain = text =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const swapLookalikes = text => text.replace(/[01345780@$!|€]/g, sign => LOOKALIKES[sign] || sign);
/** "fuuuuck" → "fuck" */
const squeeze = word => word.replace(/(.)\1+/g, '$1');
const SQUEEZED_ANYWHERE = ANYWHERE.map(squeeze);

function isBadWord(word) {
  if (!word || FINE.test(word)) return false;
  if (WHOLE.includes(word) || ANYWHERE.some(bad => word.includes(bad))) return true;
  if (!/(.)\1/.test(word)) return false;
  // Only a letter three or more times counts as disguise for the short ones, or "coon" would match "con"
  const isShort = ['$1', '$1$1'].some(letters => WHOLE.includes(word.replace(/(.)\1{2,}/g, letters)));
  return isShort || SQUEEZED_ANYWHERE.some(bad => squeeze(word).includes(bad));
}

/** "sh*t", "f**k": each hidden letter could be anything. */
function isMasked(word) {
  if (!/[a-z]/.test(word) || !/[*#_]/.test(word)) return false;
  const pattern = new RegExp(`^${word.replace(/[^a-z*#_]/g, '').replace(/[*#_]/g, '.')}(?:s|ed|er|ing)?$`);
  return (
    word.replace(/[^a-z]/g, '').length > 1 && [...ANYWHERE, ...WHOLE].some(bad => bad.length > 3 && pattern.test(bad))
  );
}

/** "f u c k", "s.h.i.t": single letters in a row, joined up. */
const joinSpacedOut = text =>
  (text.match(/(?:^|[^a-z])[a-z](?:[^a-z]+[a-z](?![a-z])){2,}/g) || []).map(run => run.replace(/[^a-z]/g, ''));

export function hasBadWord(text) {
  if (text.includes(RUDE_EMOJI)) return true;
  const letters = plain(text);
  const swapped = swapLookalikes(letters);
  const words = [...letters.split(/[^a-z]+/), ...swapped.split(/[^a-z]+/), ...joinSpacedOut(swapped)];
  if (words.some(isBadWord)) return true;
  if (letters.split(/\s+/).some(isMasked)) return true;
  const sentence = ` ${swapped.split(/[^a-z]+/).join(' ')} `;
  return PHRASES.some(phrase => sentence.includes(` ${phrase} `));
}
