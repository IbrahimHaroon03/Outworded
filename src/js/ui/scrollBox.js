// Lists that could get very long stop growing after a few rows, and scroll inside their own box instead.

const NEARLY = 3; // pixels from the end that count as there

const watcher = new ResizeObserver(entries => {
  for (const { target } of entries) rowsChanged(target);
});

/** Call this whenever the rows change. The end that has more to see fades out. */
export function rowsChanged(box) {
  const { scrollTop, scrollHeight, clientHeight } = box;
  box.toggleAttribute('data-above', scrollTop > NEARLY);
  box.toggleAttribute('data-below', scrollTop + clientHeight < scrollHeight - NEARLY);
}

/** @param {HTMLElement} box  holds the rows, and nothing else */
export function letScroll(box) {
  box.setAttribute('data-scrolls', '');
  box.addEventListener('scroll', () => rowsChanged(box), { passive: true });
  watcher.observe(box);
}
