/** Adds one of Google's casting scripts to the page. */
export const loadScript = address => new Promise((loaded, failed) => {
  const script = document.createElement('script');
  Object.assign(script, { src: address, onload: loaded, onerror: failed });
  document.head.append(script);
});
