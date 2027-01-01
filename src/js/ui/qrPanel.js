// The lobby's QR code: friends in the same room scan it with their camera and go straight to this lobby.
import { HOME_URL } from '../config.js';
import { state } from '../state/store.js';
import { $, make, makeButton } from './dom.js';
import { loadQrMaker, qrPicture } from './qrPicture.js';
import { closeSheet, openSheet } from './sheet.js';

async function openQrPanel() {
  const code = make('div', 'qrbox');
  openSheet('Scan to join', [code, make('p', 'qrcode', state.code), makeButton('Close', '', closeSheet)]);
  try {
    await loadQrMaker();
    code.innerHTML = qrPicture(`${HOME_URL}#${state.code}`, '#eaf2ff', '#081630');
  } catch {
    code.textContent = 'You need to be online to get the QR code. The game code works too.';
  }
}
export function setUpQrPanel() {
  $('showqr').onclick = openQrPanel;
}
