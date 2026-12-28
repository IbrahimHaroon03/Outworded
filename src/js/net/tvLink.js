// The TVs following this game, as seen from a phone. While one shows the scores, phones say to look at it and stay quiet.
import { IS_TV } from '../device.js';
import { state } from '../state/store.js';

const HEARD_WITHIN = 10000;
const IGNORE_FOR = 6000;
let tvs = {};
let ignored = [];
let inRoom = () => false;
export const setUpTvLink = isInRoom => {
  inRoom = isInRoom;
};

/** The TV we had before, so the lobby can say so if it goes off by itself: { code, details, why, since } */
export const lastTv = { current: null };

/** Notes what a TV says about itself. Gives false if it should be ignored. */
export function hearTv(m) {
  if (IS_TV || !/^\d{4}$/.test(m.tv) || !/^[a-z2-7]{8}$/.test(m.id) || ignored.includes(m.id)) return false;
  if (m.bye) {
    delete tvs[m.id];
    if (m.y === 'stop' || m.y === 'host') {
      lastTv.current = null;
    } // it was asked to, so nothing to explain
    else if (lastTv.current) lastTv.current.why = m.y || 'bye';
  } else {
    tvs[m.id] = {
      id: m.id,
      details: String(m.d || '').slice(0, 200),
      round: m.r,
      view: m.w,
      finished: m.dn ? 1 : 0,
      hasSound: m.snd ? 1 : 0,
      heardAt: Date.now(),
    };
  }
  return true;
}
export const forgetTvs = () => {
  tvs = {};
};
export const allTvs = () => Object.values(tvs);
export const isTvOn = tv => Date.now() - tv.heardAt < HEARD_WITHIN;

/** Forgets every TV and ignores their last few messages. Gives back their IDs. */
export function dropTvs() {
  const ids = Object.keys(tvs);
  tvs = {};
  lastTv.current = null;
  ignored = ids;
  setTimeout(() => {
    ignored = [];
  }, IGNORE_FOR);
  return ids;
}

export const currentTv = () =>
  !IS_TV && inRoom()
    ? allTvs()
        .filter(isTvOn)
        .sort((a, b) => b.heardAt - a.heardAt)[0]
    : undefined;
/** A TV can only play sound once someone has pressed OK on its remote. */
export const tvHasSound = () => !!currentTv()?.hasSound;
/** The TV, if it's showing the podium for the round this phone is on. Phones show Breakdown meanwhile. */
export function tvOnPodium() {
  const tv = (state.view === 'reveal' || state.view === 'results') && currentTv();
  return tv && tv.view !== 'lobby' && tv.round === state.round && tv.finished ? tv : null;
}
/** The TV, if it's showing the count or podium this phone would be showing. */
export function tvShowingScores() {
  const tv = state.view === 'reveal' && currentTv();
  return tv && tv.view !== 'lobby' && tv.round === state.round ? tv : null;
}
