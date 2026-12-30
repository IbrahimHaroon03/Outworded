// The four tiers, what puts an item in each, and which one every item in the shop would be in.
export const TIERS = {
  common: { name: 'Common', price: 200, colour: '#a9bcd8' },
  rare: { name: 'Rare', price: 400, colour: '#4db2ff' },
  epic: { name: 'Epic', price: 800, colour: '#c77dff' },
  legendary: { name: 'Legendary', price: 1500, colour: '#ffc93a' },
};
export const RULES = {
  common: 'Still and simple. One material, pattern, object or colour.',
  rare: 'Still, but detailed. A full scene or character, or a glow.',
  epic: 'It moves.',
  legendary: 'It moves, gives off light, and bursts out of its own shape.',
};
export const CHECKS = [
  ['Is it detailed?', [0, 1, '~', 1]],
  ['Does it move?', [0, 0, 1, 1]],
  ['Do two or more things move on their own?', [0, 0, '~', 1]],
  ['Does it give off light, like a glow, sparks or fire?', [0, '~', '~', 1]],
  ['Does it burst out of its shape, or do something special?', [0, 0, 0, 1]],
];
export const BY_TYPE = [
  ['Tiles', 'One material, like wood or brick', 'Shading, gems or a glow', 'A shine or pattern that moves', 'Sparks fly off as you swipe'],
  ['Lines', 'One or two flat colours', 'Glows, or three or more colours', 'Something travels along it', 'The line itself changes shape'],
  ['Avatars', 'An object, or a person with one costume piece', 'A full character or creature', 'One part moves', 'Moves and glows past the circle'],
  ['Titles', 'A plain coloured tag', 'A tag with a small picture', 'A colour or pattern that moves', 'Sparks fly off the tag'],
  ['Borders', 'Free with levels 1 to 10', 'Free with levels 20 and up', 'Moves around its edge', 'Its whole outline moves, with light'],
  ['Name cards', 'A simple scene', 'A detailed scene', 'A scene that moves', 'Something special happens in it'],
  ['Win effects', 'None, as everyone has confetti', 'One thing falls', 'Things fly or float their own way', 'Lights up the whole screen'],
  ['Music', 'None', 'None', 'Four tunes with their own instruments', 'Not yet'],
];
const list = text => text.split(' ');
const IN = {
  common: list(
    'wood stone brick denim news chalk grass dotted rope road ripple cane a2 a7 a9 a10 r2 r3 r5 r7 r9 r10 m5 m9 m10 beginners-luck vowel-thief sore-loser speed-swiper couch-champion quiet-genius wordsmith sunset waves forest beach peaks honey race',
  ),
  rare: list(
    'candy ice marble royal galaxy magma neon goldline frost laser flame zigzag rainbow sparks a1 a3 a4 a5 a6 a8 r1 r4 r6 r8 m1 m2 m3 m4 m6 m7 m8 night-owl professor human-dictionary grandmaster night lava blossom city reef aurora crown snow leaves petals bubbles',
  ),
  epic: list(
    'dotted+ ripple+ goldline+ frost+ cane+ laser+ rainbow+ sparks+ ice-cold golden-touch on-fire electric cosmic-mind true-colours border-30 border-40 border-50 tide rain snowy embers sky tank warp drive shine balloons gold stars planes butterflies lanterns arcade west medieval island synth',
  ),
  legendary: list('flame+ zigzag+ border-65 border-80 border-100 fireworks'),
};
export const tierOf = id => Object.keys(IN).find(tier => IN[tier].includes(id));
