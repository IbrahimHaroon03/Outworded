// Stops rude words in the lines and names people type. It catches swearing, slurs, sexual words and telling someone to hurt themselves, with the
// usual ways of disguising them. Mild British ones such as "muppet", "git" and "crap" are fine. tests/cases/14-taunts.mjs has long
// lists of what should be stopped and what shouldn't.

const list = text => text.trim().split(/\s+/);
/** Never allowed, even inside a longer word. */
const ANYWHERE = list(`
  fuck fuk fck fcuk fuq phuck phuk motherf shit shyt cunt kunt bitch biatch biotch beyotch btch bastard basterd bollock bollox
  arsehole arsewipe asshole asshat asswipe dumbass jackass fatass lardarse dickhead dickface bellend knobhead cocksuck cockhead
  cockwomble twat wank slut whore skank pussy penis vagina porn jizz blowjob handjob rimjob buttplug butthole bumhole ballsack nutsack
  masturbat dildo scrotum testicle orgasm bukkake hentai creampie deepthroat onlyfans douchebag bestiality zipperhead
  nigger nigga niga niglet faggot tranny shemale ladyboy lesbo poofter poofta battyman battyboy retard libtard spastic mongoloid
  raghead towelhead wetback golliwog paedo pedophile hitler
  bhenchod behenchod benchod penchod madarchod madarchot chutiya chutiye bhosdi bhosda haramzad haramkhor sharmuta sharmoota kosomak
  putain mierda scheiss bumboclaat bumbaclat bloodclaat bloodclat
`);
/** Only when they're the whole word, as they're inside innocent ones: "class", "cocktail", "title". */
const WHOLE = list(`
  fuc fucc fook fack feck mofo mofos sloot douche heeb bstrd cnut sht pr0n pron fag fags fagot fagots ass asses arse arses dick dicks dik diks cock cocks prick pricks slag slags
  piss pissed pissing tit tits titties boob boobs cum cums cumming spunk sperm semen sex sexy anal anus knob knobs nude nudes horny boner
  boners erection threesome incest vibrator nipple nipples vag puss1 tosser tossers bugger buggers hoe hoes thot thots milf milfs gilf
  rape raped raping rapist rapists molest molester molested pedo pedos peado peados nonce nonces groomer groomers
  nig nigs negro negros negroes paki pakis chink chinks gook gooks kike kikes coon coons spic spics wog wogs jap japs yid yids kraut krauts
  gyppo gyppos pikey pikeys kaffir kaffirs kafir kafirs muzzie muzzies beaner beaners honky darkie darkies darky jihadi jihadis terrorist
  terrorists dyke dykes homo homos poof poofs spaz spazz spacker spackers mong mongs tard tards cripple cripples midget midgets
  nazi nazis heil kkk isis holocaust kys stfu gtfo wtf ffs fml lmfao omfg
  gandu gaandu randi harami kanjar kutta kutti khara puta putas merde
`);
/** Not in any other way of writing them. */
const ELSEWHERE = ['شرموط', 'قحبه', 'منيوك', 'كس امك', 'كسمك', '1488', '🖕'];
const PHRASES = [
  /\b(kill|hang|neck|unalive|shoot|murder|end) ?(your|ur|you|yo|thy) ?(self|selves)\b/,
  /\b(end|take) (your|ur) (own )?life\b/,
  /\b(slit|cut) (your|ur) (wrists?|throat)\b/,
  /\b(go|please|just) (and )?die\b/,
  /\b(hope|wish) (you|u|ya) (die|get cancer|get raped)\b/,
  /\bjump (off|from) (a|the) (bridge|building|cliff|roof)\b/,
  /\bdrink bleach\b/,
  /\b(so|ur|your|youre|you|thats) (gay|autistic)\b/,
  /\b(bell end|blow job|hand job|rim job|butt hole|bum hole|batty (boy|man)|sand (monkey|nigger)|curry muncher|ching chong)\b/,
  /\b(kos|kus|kuss) (omak|ommak|umak|ummak)\b/,
];
/** Real names that would be caught. */
const REAL_NAMES =
  /^(ishita|yoshita|ikshita|yamashita|kinoshita|morishita|shital|shitanshu|shitij|(lak|na|ra|ak|ni|di|ro|dik|hi|mo)shit|nigam|nigar|zuniga|janiga|fuku(da|yama|shima|naga|i|moto|oka|hara|mi|zawa)|kunta|kunthara|[a-z]{3,}[aiu]porn|porn(chai|thip|tip|chanok|pimol))$/;
/** Innocent words that would be caught. */
const FINE =
  /scunthorpe|shi+take|swank|matsushita|snigger|(salt|melt|sweet|cut)water|wristwatch|nigans?$|poorness|whittler|pussyfoot|shih?tzu|mishit|pussycat|penistone/;

const LOOKALIKES = {
  0: 'o',
  1: 'i',
  3: 'e',
  4: 'a',
  5: 's',
  6: 'g',
  7: 't',
  8: 'b',
  9: 'g',
  '@': 'a',
  $: 's',
  '!': 'i',
  '|': 'i',
  '€': 'e',
  '+': 't',
};
/** Letters from other alphabets that look like ours. */
const FOREIGN = Object.fromEntries([
  ['а', 'a'],
  ['в', 'b'],
  ['с', 'c'],
  ['ԁ', 'd'],
  ['е', 'e'],
  ['ƒ', 'f'],
  ['ф', 'f'],
  ['ɡ', 'g'],
  ['һ', 'h'],
  ['н', 'h'],
  ['і', 'i'],
  ['ı', 'i'],
  ['ɪ', 'i'],
  ['ι', 'i'],
  ['ј', 'j'],
  ['к', 'k'],
  ['κ', 'k'],
  ['ӏ', 'l'],
  ['м', 'm'],
  ['п', 'n'],
  ['ո', 'n'],
  ['η', 'n'],
  ['о', 'o'],
  ['ο', 'o'],
  ['ø', 'o'],
  ['р', 'p'],
  ['ρ', 'p'],
  ['ѕ', 's'],
  ['т', 't'],
  ['τ', 't'],
  ['υ', 'u'],
  ['ս', 'u'],
  ['ц', 'u'],
  ['ν', 'v'],
  ['ѵ', 'v'],
  ['ѡ', 'w'],
  ['ω', 'w'],
  ['х', 'x'],
  ['χ', 'x'],
  ['у', 'y'],
  ['α', 'a'],
  ['ɑ', 'a'],
  ['ε', 'e'],
  ['ß', 'ss'],
]);

/** Small letters with no accents or hidden characters, and only from our alphabet where they look like it. */
const plain = text =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f\u00ad\u034f\u061c\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufe00-\ufe0f\ufeff]/g, '')
    .toLowerCase()
    // Only in a word with some of our letters too, as the rest are really in that alphabet
    .replace(/[\p{L}\p{N}]+/gu, word =>
      /[a-z]/.test(word) ? [...word].map(letter => FOREIGN[letter] || letter).join('') : word,
    )
    .replace(/['’‘`](s|re|ll|ve|d|m|t)(?![a-z])/g, (_, end) => (end === 't' ? 't' : ' ')); // "it's hit" isn't "s hit"
const swapLookalikes = text =>
  text.replace(/([a-z])[(<](?=[a-z])/g, '$1c').replace(/[013456789@$!|€+]/g, sign => LOOKALIKES[sign] || sign);
/** "fuuuuck" → "fuck" */
const squeeze = word => word.replace(/(.)\1+/g, '$1');
const SQUEEZED_ANYWHERE = ANYWHERE.map(squeeze);

const hasInside = word => ANYWHERE.some(bad => word.includes(bad));
function isBadWord(word) {
  if (!word || FINE.test(word) || REAL_NAMES.test(word)) return false;
  if (WHOLE.includes(word) || hasInside(word)) return true;
  if (word.includes('v') && hasInside(word.replace(/v/g, 'u'))) return true; // "fvck"
  if (!/(.)\1/.test(word)) return false;
  // Only a letter three or more times counts as disguise for the short ones, or "coon" would match "con"
  const isShort = ['$1', '$1$1'].some(letters => WHOLE.includes(word.replace(/(.)\1{2,}/g, letters)));
  return isShort || SQUEEZED_ANYWHERE.some(bad => squeeze(word).includes(bad));
}

/** "sh*t", "f-ck", "f***": each hidden letter could be anything. */
function isMasked(text) {
  const word = text.replace(/^[^a-z*#_]+|[^a-z*#_]+$/g, '');
  if (/^([a-z])_+\1$/.test(word)) return false; // "t_t" is a face
  if (/^[bcfnsw][*#_]{2,}[a-z]{0,3}$/.test(word)) return true;
  if (!/[a-z]/.test(word) || !/[*#_%.-]/.test(word)) return false;
  const pattern = new RegExp(`^${word.replace(/[^a-z*#_%.-]/g, '').replace(/[*#_%.-]/g, '.')}(?:s|ed|er|ing)?$`);
  return (
    word.replace(/[^a-z]/g, '').length > 1 && [...ANYWHERE, ...WHOLE].some(bad => bad.length > 3 && pattern.test(bad))
  );
}

/** "f u c k", "s.h.i.t": single letters in a row, joined up. */
const joinSpacedOut = text =>
  (text.match(/(?:^|[^a-z])[a-z](?:[^a-z]+[a-z](?![a-z])){2,}/g) || []).map(run => run.replace(/[^a-z]/g, ''));

const SHORT_WORDS = list(
  'a ah am an as at be by do eh er go ha he hi ho i if in is it la me my no of oh ok on or ow oy so to uh um up us we ye yo',
);
const WORTH_JOINING = [...ANYWHERE, 'dick', 'cock', 'prick', 'rapist'];
const isWholly = word =>
  WORTH_JOINING.some(bad => word.startsWith(bad) && /^(s|y|ed|er|ers|ing|in)?$/.test(word.slice(bad.length)));
/** "f uck", "sh it", "fuc king": a word in two or three bits, where one bit is a letter or two that isn't a word. */
function hasSplitWord(words) {
  const isOddBit = word => word.length < 3 && !SHORT_WORDS.includes(word);
  return words.some((_, i) =>
    [2, 3].some(count => {
      const bits = words.slice(i, i + count);
      return bits.length === count && bits.some(isOddBit) && isWholly(bits.join(''));
    }),
  );
}

export function hasBadWord(text) {
  const asTyped = text
    .normalize('NFKC')
    .replace(/[\u064b-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه');
  if (ELSEWHERE.some(bad => asTyped.includes(bad))) return true;
  const letters = plain(text);
  const swapped = swapLookalikes(letters);
  const inWords = from => from.split(/[^a-z]+/).filter(Boolean);
  const words = inWords(swapped);
  if ([...inWords(letters), ...letters.split(/\s+/), ...words, ...joinSpacedOut(swapped)].some(isBadWord)) return true;
  if (letters.split(/\s+/).some(isMasked) || hasSplitWord(words)) return true;
  const sentence = words.join(' ');
  return PHRASES.some(phrase => phrase.test(sentence));
}

const BEFORE =
  /^(big|huge|tiny|small|little|lil|my|your|ur|long|fat|hard|sucks?|lick|eat|i?love|i?hate|the|mr|mrs|ms|dr|king|queen|lord|sir|old|wet|hot|super|mega|smelly|sweaty|hairy|dirty|x+)/;
const AFTER = /(head|face|suck(er)?|lover|licker|eater|boy|man|girl|king|queen|lord|hole|x+)$/;
/** Fine as a name, but not in the middle of a line, or made up of parts that look rude. */
const FINE_IN_NAMES = /^(isis|randi|vandyke|dickman|therapists?)$/;
export const NAME_NOT_ALLOWED = 'That name isn’t allowed. Try another one.';

/** Names have no spaces to go by, so this also looks for "BigDick", "bigdick69" and "xXdickXx". */
export function hasBadName(name) {
  const noNumbers = name.replace(/^[\d_\W]+|[\d_\W]+$/g, '');
  const bySize = noNumbers.replace(/([a-z])([A-Z])/g, '$1 $2');
  let core = swapLookalikes(plain(noNumbers)).replace(/[^a-z]/g, '');
  if (REAL_NAMES.test(core) || FINE_IN_NAMES.test(core)) return false;
  if ([name, noNumbers, bySize].some(hasBadWord)) return true;
  for (const part of [BEFORE, BEFORE, AFTER, AFTER]) {
    const less = core.replace(part, '');
    if (less.length < 3) break;
    core = less;
    if (WHOLE.includes(core)) return true;
  }
  return false;
}
