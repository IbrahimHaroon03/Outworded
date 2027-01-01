// Lists that could get very long stop growing after a few rows, and scroll inside their own box instead.

const NEARLY = 12; // pixels from the end that count as there, as the border on the last row's picture can stick out

const watcher = new ResizeObserver(entries => {
  for (const { target } of entries) rowsChanged(target);
});

/** Call this whenever the rows change. The end that has more to see fades out. */
export function rowsChanged(box) {
  const { scrollTop, scrollHeight, clientHeight } = box;
  box.toggleAttribute('data-above', scrollTop > NEARLY);
  box.toggleAttribute('data-below', scrollTop + clientHeight < scrollHeight - NEARLY);
}

/** For a list that's only sometimes long enough to need it. */
export function scrollWhen(box, isLong) {
  if (box.hasAttribute('data-scrolls') === isLong) return;
  if (isLong) {
    letScroll(box);
    return;
  }
  for (const name of ['data-scrolls', 'data-above', 'data-below']) box.removeAttribute(name);
  box.onscroll = null;
  watcher.unobserve(box);
}

/** @param {HTMLElement} box  holds the rows, and nothing else */
export function letScroll(box) {
  box.setAttribute('data-scrolls', '');
  box.onscroll = () => rowsChanged(box);
  watcher.observe(box);
}
