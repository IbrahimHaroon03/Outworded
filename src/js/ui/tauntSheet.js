// The panel behind the Taunt button: bookmarked lines, ready-made ones, a box to type your own, and choosing the bar's emojis.
import {
  cleanLine,
  emojiName,
  EMOJIS,
  isLineAllowed,
  lastEmoji,
  lineLength,
  LONGEST_LINE,
  readTaunt,
  writeEmoji,
} from '../core/taunts.js';
import { save, state } from '../state/store.js';
import { labelled, make, makeButton } from './dom.js';
import { closeSheet, openSheet } from './sheet.js';

const BOOKMARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12v17l-6-4.7-6 4.7z"/></svg>';
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V4M5 11l7-7 7 7"/></svg>';
const NOT_ALLOWED = 'That has a word that isn’t allowed. Try another.';

let draft = ''; // what was typed but not sent, in case the panel is closed by mistake

export const barEmojis = () => state.myEmojis || Object.values(EMOJIS).map(([emoji]) => emoji);

const isFavourite = line => state.favouriteLines.includes(line);
function toggleFavourite(line) {
  state.favouriteLines = isFavourite(line)
    ? state.favouriteLines.filter(other => other !== line)
    : [line, ...state.favouriteLines];
  save();
}

/** Tapping a button would close the keyboard, move everything, and miss the button. This stops it. */
const keepKeyboard = element => element.addEventListener('pointerdown', event => event.preventDefault());

/**
 * @param {string[]} readyMade  the lines that suit this moment
 * @param {(line: string) => void} send
 * @param {() => void} onEmojisChanged
 */
export function openTauntSheet(readyMade, send, onEmojisChanged) {
  const sendLine = line => {
    closeSheet();
    send(line);
  };
  const row = line => makeRow(line, sendLine);
  const favourites = state.favouriteLines.filter(line => isLineAllowed(line));
  const others = readyMade.filter(line => !isFavourite(line));
  const list = make('div', 'tlist');
  if (favourites.length) list.append(make('section', '', make('h3', '', 'Favourites'), ...favourites.map(row)));
  const ready = make('section', 'tready');
  if (others.length) ready.append(...(favourites.length ? [make('h3', '', 'Ready-made')] : []), ...others.map(row));
  ready.append(makeButton('Change the emojis', 'tchange', () => openEmojiSheet(onEmojisChanged)));
  list.append(ready);
  const typing = makeTypingBox(sendLine);
  openSheet('Taunt', [make('div', 'tpick', list, ...typing.parts)]);
  typing.update(); // now it's on the page and can be measured
}

function makeRow(line, sendLine) {
  const text = makeButton(line, 'tsay', () => sendLine(line));
  text.dir = 'auto';
  const mark = makeButton('', 'tmark', () => {
    toggleFavourite(line);
    show();
  });
  mark.innerHTML = BOOKMARK;
  const show = () => {
    mark.setAttribute('aria-pressed', isFavourite(line));
    labelled(mark, `Bookmark “${line}”`);
  };
  show();
  const element = make('div', 'tline', text, mark);
  keepKeyboard(element);
  return element;
}

function makeTypingBox(sendLine) {
  const input = labelled(make('textarea'), 'Your own taunt');
  Object.assign(input, { rows: 1, placeholder: 'Type your own', value: draft, enterKeyHint: 'send', dir: 'auto' });
  const sendButton = labelled(
    makeButton('', '', () => trySending()),
    'Send',
  );
  sendButton.innerHTML = ARROW;
  const saveText = make('span');
  const saveButton = makeButton('', 'tsave', () => {
    if (isAllowed()) toggleFavourite(cleanLine(input.value));
    update();
  });
  saveButton.innerHTML = BOOKMARK;
  saveButton.append(saveText);
  const length = make('span');
  const problem = make('p', 'tno');
  problem.setAttribute('role', 'alert');
  const under = make('div', 'tunder', saveButton, length);

  /** Checks the words, and says so if they can't be sent. */
  const isAllowed = () => {
    const isFine = isLineAllowed(cleanLine(input.value));
    problem.textContent = isFine ? '' : NOT_ALLOWED;
    return isFine;
  };
  const trySending = () => {
    const line = cleanLine(input.value);
    if (!line || !isAllowed()) return;
    draft = '';
    sendLine(line);
  };
  const update = () => {
    const line = cleanLine(input.value);
    draft = input.value;
    sendButton.disabled = !line;
    under.hidden = !line;
    saveButton.setAttribute('aria-pressed', isFavourite(line));
    saveText.textContent = isFavourite(line) ? 'Saved' : 'Save';
    length.textContent = `${lineLength(line)} of ${LONGEST_LINE}`;
    input.style.height = 'auto';
    input.style.height = `${input.scrollHeight}px`;
  };
  let lastValue = input.value;
  input.oninput = () => {
    if (lineLength(cleanLine(input.value)) > LONGEST_LINE) input.value = shorten(input.value, lastValue);
    lastValue = input.value;
    problem.textContent = '';
    update();
  };
  input.onkeydown = event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    trySending();
  };
  const setWriting = isWriting => input.closest('.tpick')?.classList.toggle('writing', isWriting);
  input.onfocus = () => setWriting(true);
  input.onblur = () => setWriting(false);
  keepKeyboard(sendButton);
  keepKeyboard(saveButton);
  return { parts: [make('div', 'tbox', input, sendButton), problem, under], update };
}
/** Too long: leaves out what was just added, or cuts it if it was pasted into an empty box. */
function shorten(value, lastValue) {
  if (lastValue) return lastValue;
  const letters = [...value];
  while (lineLength(cleanLine(letters.join(''))) > LONGEST_LINE) letters.pop();
  return letters.join('');
}

function openEmojiSheet(onChanged) {
  const note = make('p', 'tno');
  note.setAttribute('role', 'alert');
  const change = emojis => {
    state.myEmojis = emojis;
    save();
    onChanged();
  };
  const slots = barEmojis().map((emoji, place) => {
    const slot = make('input', 'tslot');
    const describe = () => labelled(slot, `Emoji ${place + 1}: ${emojiName(slot.value)}`);
    slot.value = emoji;
    describe();
    slot.onfocus = slot.onclick = () => slot.select();
    slot.oninput = () => {
      const picked = lastEmoji(slot.value);
      const isAllowed = !!picked && !!readTaunt(...writeEmoji(picked));
      note.textContent =
        isAllowed || !slot.value
          ? ''
          : picked
            ? 'That one isn’t allowed. Try another.'
            : 'Use the emojis on your keyboard.';
      if (!isAllowed) {
        if (slot.value) slot.value = barEmojis()[place];
        slot.select();
        return;
      }
      slot.value = picked;
      describe();
      change(barEmojis().map((other, i) => (i === place ? picked : other)));
      slot.select();
    };
    slot.onblur = () => {
      slot.value = barEmojis()[place];
    };
    return slot;
  });
  const reset = makeButton('Use the usual five', '', () => {
    change(null);
    slots.forEach((slot, place) => {
      slot.value = barEmojis()[place];
    });
  });
  openSheet('Your emojis', [
    make('p', 'tidy', 'Tap one, then pick another from your keyboard.'),
    make('div', 'tslots', ...slots),
    note,
    reset,
    makeButton('Done', 'go', closeSheet),
  ]);
}
