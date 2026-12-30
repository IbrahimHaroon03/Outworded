// The achievements: what each one takes, and what it gives. An ID is saved once its reward is claimed, so it can't change.
// Easy ones give something common, medium ones rare or epic, and hard ones legendary.

/** While this is off everyone can look at the list, but nothing can be claimed, and nobody's told when they complete one. */
export const CAN_CLAIM = false;

export const DIFFICULTIES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

/** Each is [ID, name, how to get it, which count from game/achievements.js, what it has to reach, the reward's ID in core/shopItems.js]. */
const LISTS = {
  easy: [
    ['first-win', 'First Win', 'Win a round', 'wins', 1, 'rising-star'],
    ['word-finder', 'Word Finder', 'Find 100 words', 'words', 100, 'word-finder'],
    ['big-talker', 'Big Talker', 'Find a 7-letter word', 'sevens', 1, 'big-talker'],
    ['early-bird', 'Early Bird', 'Play the daily 3 days in a row', 'daysInARow', 3, 'chick'],
    ['full-house', 'Full House', 'Play a round with 4 or more people', 'fullRounds', 1, 'party-starter'],
    ['beat-the-clock', 'Beat the Clock', 'Play 5 Time challenges', 'timeChallenges', 5, 'alarm'],
    ['bright-spark', 'Bright Spark', 'Score 40 points in a round', 'bestScore', 40, 'bulb'],
    ['settling-in', 'Settling In', 'Play 25 rounds', 'rounds', 25, 'bubbleline'],
    ['team-player', 'Team Player', 'Win a round in Teams', 'teamWins', 1, 'team-player'],
    ['survivor', 'Survivor', 'Win a Knockout', 'knockouts', 1, 'camo'],
  ],
  medium: [
    ['word-hunter', 'Word Hunter', 'Find 1,000 words', 'words', 1000, 'bookworm'],
    ['machine', 'Machine', 'Find 25 words in one round', 'mostWords', 25, 'robot'],
    ['champion', 'Champion', 'Win 25 rounds', 'wins', 25, 'trophy'],
    ['master', 'Master', 'Win 50 rounds', 'wins', 50, 'master'],
    ['high-flyer', 'High Flyer', 'Score 100 points in a round', 'bestScore', 100, 'rocket'],
    ['last-standing', 'Last One Standing', 'Win 10 Knockouts', 'knockouts', 10, 'last-standing'],
    ['regular', 'Regular', 'Play 100 rounds', 'rounds', 100, 'word-addict'],
    ['full-week', 'Full Week', 'Play the daily 7 days in a row', 'daysInARow', 7, 'vine'],
    ['mouthful', 'Mouthful', 'Find an 8-letter word', 'eights', 1, 'splash'],
    ['treasure-hunter', 'Treasure Hunter', 'Find 200 words of 6 letters or more', 'sixes', 200, 'solidgold'],
  ],
  hard: [
    ['sharp-mind', 'Sharp Mind', 'Win 100 rounds', 'wins', 100, 'border-blades'],
    ['grandmaster', 'Grandmaster', 'Win 500 rounds', 'wins', 500, 'grand-master'],
    ['green-fingers', 'Green Fingers', 'Play the daily 30 days in a row', 'daysInARow', 30, 'border-roses'],
    ['clockwork', 'Clockwork', 'Play 100 Time challenges', 'timeChallenges', 100, 'border-clockwork'],
    ['guardian', 'Guardian', 'Win 50 Knockouts', 'knockouts', 50, 'border-angel'],
    ['word-dragon', 'Word Dragon', 'Find 10,000 words', 'words', 10000, 'border-dragon'],
    ['reborn', 'Reborn', 'Play the daily 100 days in a row', 'daysInARow', 100, 'phoenix'],
    ['big-brain', 'Big Brain', 'Score 200 points in a round', 'bestScore', 200, 'brain'],
    ['climber', 'Climber', 'Reach level 50', 'level', 50, 'storm'],
    ['lifer', 'Lifer', 'Play 1,000 rounds', 'rounds', 1000, 'cave'],
  ],
};

export const ACHIEVEMENTS = Object.entries(LISTS).flatMap(([difficulty, list]) =>
  list.map(([id, name, how, counts, needed, reward]) => ({ id, difficulty, name, how, counts, needed, reward })),
);
