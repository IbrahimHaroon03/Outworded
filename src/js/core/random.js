// Chance. Used for codes and dealing teams, never for the letters: those come from core/grid.js.

export const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';                       // no vowels, so a game code can't spell anything
export const ID_LETTERS = 'abcdefghijklmnopqrstuvwxyz234567';

export const randomBelow = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
export const randomId = length => Array.from({ length }, () => ID_LETTERS[randomBelow(32)]).join('');
export const randomCode = length => Array.from({ length }, () => CODE_LETTERS[randomBelow(20)]).join('');
