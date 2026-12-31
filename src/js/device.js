// What this page is running on.

// Opened by a Chromecast (?cast), or in a TV's own browser (?tv). Either way it's a big screen that follows a game, not a player.
export const IS_CAST = /[?&]cast\b/.test(location.search);
export const IS_TV = IS_CAST || /[?&]tv\b/.test(location.search);

/** iPads say they're Macs, but Macs don't have a touch screen. */
export const IS_IPHONE =
  /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const canVibrate = () => !!navigator.vibrate;
export const wantsLessMovement = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// Phones have their own box for sharing. Computers copy the text instead.
export const canShare = () => navigator.share && matchMedia('(pointer:coarse)').matches;

// Older Chromecasts don't have at().
if (![].at) {
  Array.prototype.at = String.prototype.at = function (i) {
    return this[i < 0 ? this.length + i : i];
  };
}
