// The panel that slides up from the bottom, for questions and extra details.
import { $ } from './dom.js';

let openedFrom = null, whenClosed = () => {};
export const onSheetClosed = then => { whenClosed = then; };
export const isSheetOpen = () => !$('sheet').hidden;

export function openSheet(title, content) {
  if (!isSheetOpen()) openedFrom = document.activeElement;
  $('shh').textContent = title;
  setSheetContent(content);
  $('sheet').hidden = false;
  $('shbox').scrollTop = 0;
  $('shbox').focus();
}
export const setSheetContent = content => $('shb').replaceChildren(...content);

export function closeSheet() {
  if (!isSheetOpen()) return;
  $('sheet').hidden = true;
  whenClosed();
  openedFrom?.focus?.({ preventScroll: true });                          // back to whatever was tapped
}

export function setUpSheet() {
  $('shbg').onclick = closeSheet;
  addEventListener('keydown', event => {
    if (!isSheetOpen()) return;
    if (event.key === 'Escape') closeSheet();
    else if (event.key === 'Tab') keepTabInside(event);
  });
}

// Tab goes round and round the panel's own buttons, not the page behind it.
function keepTabInside(event) {
  const stops = [...$('shbox').querySelectorAll('button,a')], now = document.activeElement;
  if (!stops.length) return;
  if (event.shiftKey && (now === stops[0] || now === $('shbox'))) {
    event.preventDefault();
    stops.at(-1).focus();
  } else if (!event.shiftKey && now === stops.at(-1)) {
    event.preventDefault();
    stops[0].focus();
  }
}
