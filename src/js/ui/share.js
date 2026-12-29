// Copying and sharing text.
import { canShare } from '../device.js';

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

const SHOW_GREEN_FOR = 1200;
let greenTimer = 0;
/** Copies the game code when it's tapped. The tiles turn green for a moment. */
export async function copyCode(tiles, code) {
  try {
    await navigator.clipboard.writeText(code);
  } catch {
    return; // the code is right there to read
  }
  tiles.classList.add('done');
  clearTimeout(greenTimer);
  greenTimer = setTimeout(() => tiles.classList.remove('done'), SHOW_GREEN_FOR);
}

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
