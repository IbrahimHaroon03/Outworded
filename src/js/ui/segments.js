// The rows of choices with a sliding highlight (class `seg`, and `tabs` on the leaderboard), and the round game mode buttons (`ms`).

const NORMAL_TEXT = 15;
const SMALLEST_TEXT = 10;

/** Puts the highlight on the chosen button. Its place and width are measured, as buttons aren't all the same width. The text
 * shrinks a little if the row can't fit, so nothing is cut off on a narrow screen or with larger phone text. */
export function fitHighlight(row) {
  if (!row.offsetWidth) return;
  row.style.fontSize = '';
  for (let size = NORMAL_TEXT; row.scrollWidth > row.clientWidth && size > SMALLEST_TEXT; size--) {
    row.style.fontSize = `${size}px`;
  }
  const chosen = row.querySelector('[aria-pressed=true]');
  if (!chosen) return;
  const isFirst = !row.style.getPropertyValue('--hw');
  row.classList.toggle('still', isFirst); // the first time, it's just there
  row.style.setProperty('--hx', `${chosen.offsetLeft}px`);
  row.style.setProperty('--hw', `${chosen.offsetWidth}px`);
  if (!isFirst) return;
  getComputedStyle(row, '::before').width; // makes the browser place it now, without sliding
  row.classList.remove('still');
}

const watcher =
  'ResizeObserver' in window ? new ResizeObserver(rows => rows.forEach(({ target }) => fitHighlight(target))) : null;
/** Keeps a row's highlight in place when its size changes, such as when it first appears. */
export const watchHighlight = row => watcher?.observe(row);

/** Shows which choice is on in every row inside `box`. `valueOf` gets a row's data-… names and gives its value. */
export function showChoices(box, valueOf) {
  for (const row of document.querySelectorAll(`${box} :is(.seg,.ms)`)) {
    const value = String(valueOf(row.dataset));
    const buttons = [...row.children];
    row.style.setProperty('--n', buttons.length);
    buttons.forEach((button, i) => {
      const isOn = button.dataset.v === value;
      button.setAttribute('aria-pressed', isOn);
      if (isOn) row.style.setProperty('--i', i);
    });
    if (row.classList.contains('seg')) fitHighlight(row);
  }
}
