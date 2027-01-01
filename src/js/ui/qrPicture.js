// Draws QR codes. The maker is a separate file (qr.js) that's only fetched when one's needed.
import { FOLDER_URL, VERSION } from '../config.js';

let makeQr = null;
export const canDrawQr = () => !!makeQr;
export async function loadQrMaker() {
  if (!makeQr) makeQr = (await import(`${FOLDER_URL}qr.js?v=${VERSION}`)).qr;
}

/** Draws a QR code as one shape, joining up squares that are side by side. */
export function qrPicture(address, light, dark) {
  if (!makeQr) return '';
  const code = makeQr(address);
  const size = code.n;
  const margin = 2;
  const full = size + 2 * margin;
  let shape = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!code.on(x, y)) continue;
      let width = 1;
      while (x + width < size && code.on(x + width, y)) width++;
      shape += `M${x + margin} ${y + margin}h${width}v1h-${width}z`;
      x += width - 1;
    }
  }
  return `<svg viewBox="0 0 ${full} ${full}" shape-rendering="crispEdges" role="img" aria-label="Scan to join"><path fill="${light}" d="M0 0h${full}v${full}H0z"/><path fill="${dark}" d="${shape}"/></svg>`;
}
