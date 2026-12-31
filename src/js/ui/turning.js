// Which way up the app may be, once it's installed. In a browser, it's up to the browser.
import { isInstalled } from './install.js';

const TABLET = 600; // a tablet's short side is at least this

/** Phones stay upright. Tablets can be turned, even if the app was installed back when it was only ever upright. */
export function setUpTurning() {
  if (!isInstalled) return;
  const isTablet = Math.min(screen.width, screen.height) >= TABLET;
  screen.orientation?.lock?.(isTablet ? 'any' : 'portrait').catch(() => {}); // not every phone lets an app choose
}
