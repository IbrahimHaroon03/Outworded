// Short ways to find and make parts of the page.

export const $ = id => document.getElementById(id);

/** Makes an element. `content` can be text, numbers and other elements. */
export function make(tag, className, ...content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...content.filter(part => part !== undefined));
  return element;
}

export function makeButton(text, className, onClick) {
  const button = make('button', className, text);
  button.onclick = onClick;
  return button;
}

export const labelled = (element, label) => { element.setAttribute('aria-label', label); return element; };

/** Adds a class again even if it's already there, so its animation starts from the beginning. */
export function replayClass(element, className) {
  element.classList.remove(className);
  element.offsetWidth;                                                   // makes the browser notice it went
  element.classList.add(className);
}

export const scrollToTop = () => scrollTo(0, 0);
