// Copying and sharing text.
import { canShare } from '../device.js';
import { make, makeButton } from './dom.js';
import { closeSheet, openSheet } from './sheet.js';

const SAY_COPIED_FOR = 2000;
const SHOW_BOX_FOR = 30000;

/** Copies text and says so on the button for two seconds. Where copying is blocked, it shows a box to copy from by hand. */
export async function copyText(button, text) {
  const label = button.querySelector('span') || button;
  const before = (label.dataset.t ||= label.textContent);
  try {
    await navigator.clipboard.writeText(text);
    label.textContent = 'Copied!';
  } catch {
    const box = document.createElement('textarea');
    box.value = text;
    button.parentNode.append(box);
    box.focus();
    box.select();
    label.textContent = 'Copy the text below';
    setTimeout(() => box.remove(), SHOW_BOX_FOR);
  }
  setTimeout(() => {
    label.textContent = before;
  }, SAY_COPIED_FOR);
}

/** Copies the game code when it's tapped. If copying is blocked, the code is right there to read. */
export const copyCode = code => navigator.clipboard?.writeText(code).catch(() => {});

/** Opens the phone's own share box. On a computer, or if that fails, copies the text instead. */
export async function shareText(button, text) {
  if (canShare()) {
    try {
      await navigator.share({ text });
      return;
    } catch (problem) {
      if (problem.name === 'AbortError') return; // they closed the box
    }
  }
  copyText(button, text);
}

/** Sends a picture with some words. Where that can't be done, a phone sends just the words, and a computer shows the picture to save.
 * @param {File | null} file */
export async function sharePicture(button, file, text) {
  if (!canShare()) {
    if (file) showPicture(file, text);
    else copyText(button, text);
    return;
  }
  if (!file || !navigator.canShare?.({ files: [file] })) {
    shareText(button, text);
    return;
  }
  try {
    await navigator.share({ files: [file], text });
  } catch (problem) {
    if (problem.name !== 'AbortError') shareText(button, text);
  }
}

function showPicture(file, text) {
  const address = URL.createObjectURL(file);
  const picture = make('img', 'shpic');
  Object.assign(picture, { src: address, alt: 'Your result' });
  const link = Object.assign(make('a'), { href: address, download: file.name });
  const save = makeButton('Save picture', 'go', () => link.click());
  const copy = makeButton('Copy the link', '', () => copyText(copy, text));
  openSheet('Share', [picture, save, copy, makeButton('Close', '', closeSheet)]);
}
