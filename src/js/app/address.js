// The game code after the # in the page's address, which is what makes invite links work.
import { readGameCode } from '../core/settings.js';

export const codeInAddress = () => readGameCode(location.hash.slice(1));
export function clearAddress() {
  try {
    history.replaceState(null, '', '#');
  } catch {}
}
export function putCodeInAddress(code) {
  try {
    location.hash = code;
  } catch {}
}
