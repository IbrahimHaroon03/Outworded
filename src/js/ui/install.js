// The Install app button. Android offers its own install box, which the button opens. iPhones have no such box, so it shows the steps.
import { IS_IPHONE, IS_TV } from '../device.js';
import { $ } from './dom.js';

export const isInstalled = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
/** An iPhone's browser, where the app might also be installed: links always open here, so the lobby offers to swap. */
export const isIPhoneBrowser = IS_IPHONE && !isInstalled;

export function setUpInstall() {
  const button = $('install');
  const steps = $('ios');
  let androidBox = null;
  if (!IS_TV && 'serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  button.hidden = isInstalled || !IS_IPHONE;
  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    androidBox = event;
    button.hidden = isInstalled;
  });
  addEventListener('appinstalled', () => {
    androidBox = null;
    button.hidden = true;
  });
  button.onclick = async () => {
    if (IS_IPHONE) {
      steps.hidden = !steps.hidden;
      if (!steps.hidden) steps.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (!androidBox) return;
    const box = androidBox;
    androidBox = null;
    button.hidden = true;
    box.prompt();
    await box.userChoice;
  };
}
