// The achievements: what each one takes, and what it gives. An ID is saved once its reward is claimed, so it can't change.
// Easy ones give something common, medium ones rare or epic, and hard ones legendary. Or any of them can give coins. The app and the
// program on Cloudflare both use this.

/** If this is off everyone can look at the list, but nothing can be claimed, and nobody's told when they complete one. */
export const CAN_CLAIM = true;

/** What one that gives coins is worth. */
export const COINS = { easy: 100, medium: 300, hard: 1000 };
export const DIFFICULTIES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

/**
 * Each is [ID, name, how to get it, which count from game/achievements.js, what it has to reach, the reward's ID in core/shopItems.js
 * or 'coins'].
 */
const LISTS = {
  easy: [
    ['getting-started', 'Getting Started', 'Play 5 rounds', 'rounds', 5, 'coins'],
    ['first-win', 'First Win', 'Win a round', 'wins', 1, 'rising-star'],
    ['daily-debut', 'Daily Debut', 'Play the daily', 'dailies', 1, 'daily-player'],
    ['double-digits', 'Double Digits', 'Find 10 words in one round', 'mostWords', 10, 'coins'],
    ['word-finder', 'Word Finder', 'Find 100 words', 'words', 100, 'word-finder'],
    ['big-talker', 'Big Talker', 'Find a 7-letter word', 'sevens', 1, 'big-talker'],
    ['early-bird', 'Early Bird', 'Play the daily 3 days in a row', 'daysInARow', 3, 'coins'],
    ['runner-up', 'Runner-up', 'Come second in a round with 3 or more people', 'seconds', 1, 'so-close'],
    ['think-bigger', 'Think Bigger', 'Play a round on a 5 × 5 grid', 'biggerGrids', 1, 'clay'],
    ['full-house', 'Full House', 'Play a round with 4 or more people', 'fullRounds', 1, 'party-starter'],
    ['six-appeal', 'Sixth Sense', 'Find 10 words of 6 letters or more', 'sixes', 10, 'coins'],
    ['good-company', 'Good Company', 'Add 3 friends', 'friends', 3, 'popular'],
    ['window-shopper', 'Window Shopper', 'Own 3 things from the shop', 'bought', 3, 'coins'],
    ['beat-the-clock', 'Beat the Clock', 'Play 5 Time challenges', 'timeChallenges', 5, 'alarm'],
    ['bright-spark', 'Bright Spark', 'Score 40 points in a round', 'bestScore', 40, 'bulb'],
    ['on-the-up', 'On the Up', 'Reach level 10', 'level', 10, 'rocket'],
    ['settling-in', 'Settling In', 'Play 25 rounds', 'rounds', 25, 'midnight'],
    ['team-player', 'Team Player', 'Win a round in Teams', 'teamWins', 1, 'team-player'],
    ['survivor', 'Survivor', 'Win a Knockout', 'knockouts', 1, 'trophy'],
    ['dead-heat', 'Dead Heat', 'Draw for first place', 'draws', 1, 'coins'],
  ],
  medium: [
    ['halfway-there', 'Halfway There', 'Reach level 25', 'level', 25, 'coins'],
    ['word-hunter', 'Word Hunter', 'Find 1,000 words', 'words', 1000, 'bookworm'],
    ['chatterbox', 'Chatterbox', 'Find 5,000 words', 'words', 5000, 'comic'],
    ['machine', 'Machine', 'Find 25 words in one round', 'mostWords', 25, 'robot'],
    ['crowd-pleaser', 'Crowd Pleaser', 'Win a round with 4 or more people', 'fullWins', 1, 'crowd-pleaser'],
    ['champion', 'Champion', 'Win 25 rounds', 'wins', 25, 'camo'],
    ['master', 'Master', 'Win 50 rounds', 'wins', 50, 'master'],
    ['high-flyer', 'High Flyer', 'Score 100 points in a round', 'bestScore', 100, 'bubbleline'],
    ['high-roller', 'High Roller', 'Score 150 points in a round', 'bestScore', 150, 'suits'],
    ['last-standing', 'Last One Standing', 'Win 10 Knockouts', 'knockouts', 10, 'last-standing'],
    ['dream-team', 'Dream Team', 'Win 10 rounds in Teams', 'teamWins', 10, 'dream-team'],
    ['regular', 'Regular', 'Play 100 rounds', 'rounds', 100, 'word-addict'],
    ['daily-regular', 'Daily Regular', 'Play 30 dailies', 'dailies', 30, 'chick'],
    ['full-week', 'Full Week', 'Play the daily 7 days in a row', 'daysInARow', 7, 'vine'],
    ['fortnight', 'Fortnight', 'Play the daily 14 days in a row', 'daysInARow', 14, 'fireflies'],
    ['clock-watcher', 'Clock Watcher', 'Play 25 Time challenges', 'timeChallenges', 25, 'coins'],
    ['mouthful', 'Mouthful', 'Find an 8-letter word', 'eights', 1, 'splash'],
    ['lucky-sevens', 'Lucky Sevens', 'Find 50 words of 7 letters or more', 'sevens', 50, 'coins'],
    ['treasure-hunter', 'Treasure Hunter', 'Find 200 words of 6 letters or more', 'sixes', 200, 'solidgold'],
    ['collector', 'Collector', 'Own 15 things from the shop', 'bought', 15, 'coins'],
  ],
  hard: [
    ['sharp-mind', 'Sharp Mind', 'Win 100 rounds', 'wins', 100, 'border-blades'],
    ['untouchable', 'Untouchable', 'Win 250 rounds', 'wins', 250, 'untouchable'],
    ['grandmaster', 'Grandmaster', 'Win 500 rounds', 'wins', 500, 'grand-master'],
    ['green-fingers', 'Green Fingers', 'Play the daily 30 days in a row', 'daysInARow', 30, 'border-roses'],
    ['reborn', 'Reborn', 'Play the daily 100 days in a row', 'daysInARow', 100, 'phoenix'],
    ['full-year', 'Full Year', 'Play 365 dailies', 'dailies', 365, 'nova'],
    ['clockwork', 'Clockwork', 'Play 100 Time challenges', 'timeChallenges', 100, 'border-clockwork'],
    ['time-bender', 'Time Bender', 'Play 250 Time challenges', 'timeChallenges', 250, 'coins'],
    ['guardian', 'Guardian', 'Win 50 Knockouts', 'knockouts', 50, 'border-angel'],
    ['captain', 'Captain', 'Win 100 rounds in Teams', 'teamWins', 100, 'coins'],
    ['word-dragon', 'Word Dragon', 'Find 10,000 words', 'words', 10000, 'border-dragon'],
    ['lexicon', 'Lexicon', 'Find 25,000 words', 'words', 25000, 'word-titan'],
    ['wordstorm', 'Wordstorm', 'Find 50 words in one round', 'mostWords', 50, 'stardust'],
    ['big-brain', 'Big Brain', 'Score 200 points in a round', 'bestScore', 200, 'brain'],
    ['off-the-charts', 'Off the Charts', 'Score 300 points in a round', 'bestScore', 300, 'coins'],
    ['nine-lives', 'Nine Lives', 'Find a 9-letter word', 'nines', 1, 'coins'],
    ['climber', 'Climber', 'Reach level 50', 'level', 50, 'storm'],
    ['summit', 'Summit', 'Reach level 100', 'level', 100, 'living-legend'],
    ['lifer', 'Lifer', 'Play 1,000 rounds', 'rounds', 1000, 'cave'],
    ['curator', 'Curator', 'Own 50 things from the shop', 'bought', 50, 'coins'],
  ],
};

/** Each has either a reward, which is an item's ID, or coins. */
export const ACHIEVEMENTS = Object.entries(LISTS).flatMap(([difficulty, list]) =>
  list.map(([id, name, how, counts, needed, gives]) => {
    const coins = gives === 'coins' ? COINS[difficulty] : 0;
    return { id, difficulty, name, how, counts, needed, coins, reward: coins ? '' : gives };
  }),
);
