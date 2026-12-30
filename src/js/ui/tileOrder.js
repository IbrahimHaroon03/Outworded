// Some tiles have things that hang down over the one below, so earlier ones have to be drawn on top. The CSS uses this to do it.
/** @param {HTMLElement} tile  @param {number} place  from the top left */
export function inOrder(tile, place) {
  tile.style.setProperty('--i', `${place}`);
  return tile;
}
