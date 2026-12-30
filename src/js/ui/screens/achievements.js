// Achievements: a page that opens from Profile, and the message when one's completed.
import { syncSoon } from '../../account/sync.js';
import { playEffect } from '../../audio/effects.js';
import { CAN_CLAIM, DIFFICULTIES } from '../../core/achievements.js';
import { itemById, KINDS } from '../../core/shopItems.js';
import { withCommas } from '../../core/text.js';
import { TIERS } from '../../core/tiers.js';
import { achievementsNow, claimReward, newlyCompleted } from '../../game/achievements.js';
import { state } from '../../state/store.js';
import { TABS } from '../bottomBar.js';
import { $, labelled, make, makeButton, replayClass, scrollToTop } from '../dom.js';
import { startPreview, tierPill, useButton } from '../itemPanel.js';
import { bigPicture, smallPicture } from '../itemPictures.js';
import { showMessage } from '../notice.js';
import { closeSheet, openSheet } from '../sheet.js';
import { TICK } from './shop.js';

const BACK_ARROW =
  '<svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2L2 10l8 8"/></svg>';

let isOpen = false;
let tab = 'all'; // or a difficulty, or 'complete'
let whenClosed = () => {};
let openProfile = () => {};
/** @param {() => void} openProfileTab */
export function setUpAchievements(openProfileTab) {
  openProfile = openProfileTab;
}
export const areAchievementsOpen = () => isOpen;
export const forgetAchievements = () => {
  isOpen = false;
};
/** How many rewards are waiting. */
export const rewardsWaiting = () => (CAN_CLAIM ? waitingNow() : 0);
const waitingNow = () => achievementsNow().filter(({ isReady }) => isReady).length;

/** @param {() => void} drawProfile */
export function openAchievements(drawProfile) {
  isOpen = true;
  tab = 'all';
  whenClosed = drawProfile;
  drawProfile();
  scrollToTop();
}
export function closeAchievements() {
  isOpen = false;
  whenClosed();
  scrollToTop();
}

export function drawAchievements() {
  const all = achievementsNow();
  const back = labelled(makeButton('Profile', 'fback', closeAchievements), 'Back to profile');
  back.insertAdjacentHTML('afterbegin', BACK_ARROW);
  const isShown = {
    all: () => true,
    complete: ({ isComplete }) => isComplete,
    ...Object.fromEntries(Object.keys(DIFFICULTIES).map(id => [id, ({ difficulty }) => difficulty === id])),
  };
  const tabs = make('div', 'atabs');
  for (const [id, name] of Object.entries({ all: 'All', ...DIFFICULTIES, complete: 'Completed' })) {
    const these = all.filter(isShown[id]);
    const complete = these.filter(({ isComplete }) => isComplete).length;
    const button = makeButton(name, `d-${id}`, () => {
      tab = id;
      drawAchievements();
    });
    button.append(make('small', '', id === 'complete' ? `${complete}` : `${complete} / ${these.length}`));
    button.setAttribute('aria-pressed', tab === id);
    tabs.append(button);
  }
  const shown = all.filter(isShown[tab]);
  // Rewards that are waiting go first, and ones that are done with go last
  const order = ({ isReady, isClaimed }) => (isReady ? 0 : isClaimed ? 2 : 1);
  const rows = shown.sort((a, b) => order(a) - order(b)).map(row);
  $('achs').replaceChildren(
    back,
    make('h1', '', 'Achievements'),
    ...(CAN_CLAIM ? [] : [make('p', 'soon', 'You’ll be able to claim these soon')]),
    tabs,
    ...(rows.length ? rows : [make('p', 'none', 'None completed yet')]),
  );
}

function progress({ done, needed }) {
  const bar = make('span', 'xpbar', make('i'));
  bar.firstChild.style.width = `${(done / needed) * 100}%`;
  return make('span', 'prog', bar, `${withCommas(done)} / ${withCommas(needed)}`);
}

/** Its name and how to get it, then the reward, which turns into Claim once it's completed and a tick once it's theirs. */
function row(achievement) {
  const { name, how, difficulty, isComplete, isReady, isClaimed } = achievement;
  const item = itemById(achievement.reward);
  const open = () => openReward(achievement);
  const words = makeButton('', 'tx', open);
  words.append(make('b', '', name), make('small', '', how), ...(isComplete ? [] : [progress(achievement)]));
  const element = make('div', `arow d-${difficulty}${isReady ? ' ready' : isClaimed ? ' done' : ''}`, words);
  const about = `Reward: ${rewardName(item)}`;
  if (isReady) {
    const button = makeButton('Claim', 'claim', () => claim(achievement));
    button.disabled = !CAN_CLAIM;
    element.append(labelled(button, `Claim ${name}`));
  } else if (isClaimed) {
    const tick = labelled(makeButton('', 'got-it', open), `Completed. ${about}`);
    tick.innerHTML = `<i class="owntick">${TICK}</i>`;
    element.append(tick);
  } else {
    const thumb = labelled(makeButton('', `thumb k-${item.kind} t-${item.tier}`, open), about);
    thumb.append(smallPicture(item));
    element.append(thumb);
  }
  return element;
}
const rewardName = ({ kind, name }) => `${KINDS[kind]}: ${name}`;

function claim(achievement) {
  claimReward(achievement);
  syncSoon();
  playEffect('win');
  drawAchievements();
  openReward(
    achievementsNow().find(({ id }) => id === achievement.id),
    true,
  );
}

/** The reward, big. @param {boolean} [isNew]  it's just been claimed */
function openReward(achievement, isNew) {
  const { name, how, isComplete, isReady, isClaimed } = achievement;
  const item = itemById(achievement.reward);
  const about = isNew
    ? [tierPill(item.tier, `${TIERS[item.tier].name} ${KINDS[item.kind].toLowerCase()}`)]
    : [make('p', 'how', how), ...(isComplete ? [] : [progress(achievement)]), tierPill(item.tier, rewardName(item))];
  const actions = make('div', 'acts');
  const drawActions = () => {
    if (isReady && CAN_CLAIM) actions.replaceChildren(makeButton('Claim', 'buy gold', () => claim(achievement)));
    if (isClaimed) actions.replaceChildren(useButton(item, true, drawActions));
  };
  drawActions();
  openSheet(isNew ? `${item.name} is yours!` : name, [
    make('div', `trial ${item.kind} t-${item.tier}`, ...bigPicture(item)),
    ...about,
    actions,
    makeButton('Close', '', closeSheet),
  ]);
  if (isNew) replayClass($('shb').querySelector('.trial'), 'got');
  startPreview(item);
}

/** Says so if any have been completed since the last time. Not during a round or the count, or it'd give away who won. */
export function tellCompleted() {
  const fresh = newlyCompleted();
  if (!fresh.length) return;
  if (isOpen && state.view === 'account') drawAchievements();
  const [first] = fresh;
  const item = itemById(first.reward);
  const picture = make('span', `thumb k-${item.kind} t-${item.tier}`, smallPicture(item));
  const isOne = fresh.length === 1;
  const words = make(
    'span',
    '',
    make('small', '', isOne ? 'Achievement completed' : 'Achievements completed'),
    make('b', '', isOne ? first.name : `${first.name} and ${fresh.length - 1} more`),
  );
  showMessage([picture, words], () => {
    if (!TABS.includes(state.view)) return; // they're in a game
    if (state.view !== 'account') openProfile();
    if (!isOpen) $('acach').click();
  });
}
