// The four tiers everything in the shop is in, each with one price. What puts something in each is in docs/TIERS.md.
export const TIERS = {
  common: { name: 'Common', price: 200 },
  rare: { name: 'Rare', price: 400 },
  epic: { name: 'Epic', price: 800 },
  legendary: { name: 'Legendary', price: 1500 },
};
export const TIER_ORDER = Object.keys(TIERS);
