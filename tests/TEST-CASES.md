# Everything the app should do

Made from the files in `cases/` by `list-cases.mjs`. 812 steps. After each one the tests also check that nothing else on the
page, in the sounds, in the saved data or in the messages between phones is different from the recording being compared.

## Home

### First time opening the app

| Case | Do this | This should happen |
|---|---|---|
| HOME-01 | Open the app for the first time | Home page with the logo, Classic chosen, an empty name box, Create lobby, the bottom bar and the version number |
| HOME-02 | Tap Create lobby without a name | “Add your name first.” and the name box is ready to type in |
| HOME-03 | Type in the name box | The bottom bar gets out of the way of the keyboard |
| HOME-04 | Tap away from the name box | The bottom bar comes back |
| HOME-05 | Tap Join with no code | A message says the code doesn’t look right |
| HOME-06 | Type a code with vowels and tap Join | The same message |
| HOME-07 | Type a good code and tap Join | Goes to that lobby and shows it is waiting for the host |
| HOME-08 | Leave the lobby | Back to the home page with no code in the box |
| HOME-09 | Close the app and open it again | It remembers the name |

### Game modes

| Case | Do this | This should happen |
|---|---|---|
| MODE-04 | Tap Daily challenge | The name, colour and line underneath change. The line says “One 2 minute grid a day. You get one try.” and the button says Play |
| MODE-00 | Tap Classic | The name, colour and line underneath change. The line says “Highest score wins.” and the button says Create lobby |
| MODE-02 | Tap Knockouts | The name, colour and line underneath change. The line says “Lowest score each round is out.” and the button says Create lobby |
| MODE-03 | Tap Teams | The name, colour and line underneath change. The line says “The team with the most points wins.” and the button says Create lobby |
| MODE-01 | Tap Time challenge | The name, colour and line underneath change. The line says “Beat the clock on your own.” and the button says Play |
| MODE-10 | Tap Play in Time challenge with no name | It starts anyway, as you play alone |

### Game settings

| Case | Do this | This should happen |
|---|---|---|
| SET-01 | Open Settings | Shows the board, time, shortest word and number of rounds, with the choices in use highlighted |
| SET-02 | Choose board 5 | The highlight moves and the summary says “5 × 5, 1 min, 3 rounds” |
| SET-03 | Choose board 6 | The highlight moves and the summary says “6 × 6, 1 min, 3 rounds” |
| SET-04 | Choose time 2 | The highlight moves and the summary says “6 × 6, 2 min, 3 rounds” |
| SET-05 | Choose time 3 | The highlight moves and the summary says “6 × 6, 3 min, 3 rounds” |
| SET-06 | Choose time 5 | The highlight moves and the summary says “6 × 6, 5 min, 3 rounds” |
| SET-07 | Choose shortest word 4 | The highlight moves and the summary says “6 × 6, 5 min, 4+ letters, 3 rounds” |
| SET-08 | Choose shortest word 5 | The highlight moves and the summary says “6 × 6, 5 min, 5+ letters, 3 rounds” |
| SET-09 | Choose rounds 1 | The highlight moves and the summary says “6 × 6, 5 min, 5+ letters, 1 round” |
| SET-10 | Choose rounds 5 | The highlight moves and the summary says “6 × 6, 5 min, 5+ letters, 5 rounds” |
| SET-11 | Choose rounds 10 | The highlight moves and the summary says “6 × 6, 5 min, 5+ letters, 10 rounds” |
| SET-12 | Choose rounds 0 | The highlight moves and the summary says “6 × 6, 5 min, 5+ letters, No limit” |
| SET-13 | Choose board 4 | The highlight moves and the summary says “4 × 4, 5 min, 5+ letters, No limit” |
| SET-14 | Choose shortest word 3 | The highlight moves and the summary says “4 × 4, 5 min, No limit” |
| SET-20 | Choose Teams | Number of teams and Winning team appear |
| SET-21 | Choose 4 teams | The summary says 4 teams |
| SET-22 | Choose Best average | The line under Teams changes to match |
| SET-23 | Choose Knockouts | Number of rounds goes away, as a knockout ends itself |
| SET-24 | Choose Daily challenge | All the settings fold away, as they’re the same for everyone |
| SET-25 | Choose Classic, then tap “Go up and tap Create lobby” | The page glides back to the top |
| SET-26 | Tap How scoring works | A panel slides up with the points for each length and the doubling rules |
| SET-27 | Press Tab around the panel | Stays inside the panel |
| SET-28 | Tap outside the panel | It closes |
| SET-29 | Open it again and press Escape | It closes |
| SET-30 | Close and reopen the app | Every setting is remembered |

### Invite links

| Case | Do this | This should happen |
|---|---|---|
| LINK-01 | Open an invite link on a phone that has never played | Only a name box, the code and Join game: “You’ve been invited…” |
| LINK-02 | Tap Join game without a name | “Add your name first.” |
| LINK-03 | Add a name and tap Join game | Goes into that lobby |
| LINK-04 | Open a different invite link while in a lobby | Moves to the new lobby |
| LINK-05 | Open a broken link | Stays where it is |

### Names without an account

| Case | Do this | This should happen |
|---|---|---|
| GUEST-01 | Play without an account, then open the app a month later | The name is still there |

### Installing the app

| Case | Do this | This should happen |
|---|---|---|
| INST-01 | Open on an iPhone | An Install app button |
| INST-02 | Tap Install app on an iPhone | Shows the steps for adding it to the Home Screen |
| INST-03 | Tap it again | The steps go away |
| INST-04 | Make a lobby on an iPhone, then join one | Only someone joining is offered “Use the app instead” |
| INST-05 | Tap Use the app instead | Copies the code and explains what to do next |
| INST-06 | Open on Android | No Install button until Chrome says it can be installed |
| INST-07 | Chrome says it can be installed, tap Install app | Opens Chrome’s own install box and hides the button |

### My settings (Profile page)

| Case | Do this | This should happen |
|---|---|---|
| MINE-01 | Open Profile | Rotate button, sound effects, music and vibration settings are there |
| MINE-02 | Turn Rotate button off | The highlight moves to Off and it is remembered |
| MINE-03 | Turn Sound effects off | The highlight moves to Off and it is remembered |
| MINE-04 | Turn Music off | The highlight moves to Off and it is remembered |
| MINE-10 | Slide Vibration to Off | Says “Off” and gives a short buzz at that strength (none when off) |
| MINE-11 | Slide Vibration to Very light | Says “Very light” and gives a short buzz at that strength |
| MINE-12 | Slide Vibration to Light | Says “Light” and gives a short buzz at that strength |
| MINE-14 | Slide Vibration to Strong | Says “Strong” and gives a short buzz at that strength |
| MINE-15 | Slide Vibration to Very strong | Says “Very strong” and gives a short buzz at that strength |
| MINE-13 | Slide Vibration to Medium | Says “Medium” and gives a short buzz at that strength |
| MINE-20 | Go to each page with the bottom bar | Stats, Friends, Profile and Home each open at the top with their button lit |

### Screen sizes

| Case | Do this | This should happen |
|---|---|---|
| SIZE-320 | Open on a screen 320 wide | Everything fits with nothing cut off |
| SIZE-360 | Open on a screen 360 wide | Everything fits with nothing cut off |
| SIZE-412 | Open on a screen 412 wide | Everything fits with nothing cut off |
| SIZE-820 | Open on a screen 820 wide | Everything fits with nothing cut off |

## Time challenge

### A whole round

| Case | Do this | This should happen |
|---|---|---|
| TIME-01 | Tap Play | The round page with a 3, 2, 1 countdown over the grid and a beep for each |
| TIME-02 | Try to swipe during the countdown | Nothing happens |
| TIME-03 | Wait for the countdown | A “go” sound, the grid shows and the clock starts at 1:00 |
| TIME-04 | Swipe a real word | It flashes green, makes a rising sound, buzzes and is added to your words |
| TIME-05 | Swipe the same word again | It flashes yellow with a different sound and isn’t added twice |
| TIME-06 | Swipe letters that aren’t a word | It flashes red with a low buzz |
| TIME-07 | Wait a moment | The colour goes |
| TIME-08 | Hold a finger down part way through a word | The letters so far are highlighted, joined by a line, and spelled out above |
| TIME-09 | Slide back over the last letter | The last letter is let go |
| TIME-10 | Lift the finger, then tap a single letter | One letter on its own is ignored |
| TIME-11 | Tap Rotate | The grid turns a quarter and the letters stay upright |
| TIME-12 | Swipe a word on the turned grid | Works just the same |
| TIME-13 | Rotate three more times, swiping in between | Back to the start after four turns |
| TIME-14 | Type words on a keyboard (computers) | Letters appear as you type and Enter sends them; Backspace removes one |
| TIME-15 | Tap the vibration button, then again | Off with a line through it, then back on at the same strength with a buzz |
| TIME-16 | Tap the music button, then again | The music stops, then starts |
| TIME-17 | Reload the page in the middle | Comes straight back to the round with your words and the grid still turned the same way |
| TIME-18 | Wait until half the time is gone | The bar turns yellow |
| TIME-19 | Wait until the last ten seconds | The bar and clock turn red, a tick each second, faster music, and buzzes for the last three |
| TIME-20 | Let the time run out | An ending sound and a buzz, then “First high score!” with a gold ring, a crown and confetti |
| TIME-21 | Tap Breakdown | Your words with points, the longest possible word on a grid, and good ones you missed |
| TIME-22 | Tap one of your words | A panel with where it was on the grid and what it means |
| TIME-23 | Tap Close, then How scoring works | Closes, then the scoring guide opens |
| TIME-24 | Tap Back to score | Back to the ring |
| TIME-25 | Tap Play again | A new round starts with a new grid |
| TIME-26 | Tap Finish early once and wait | “Tap again to finish”, then it goes back |
| TIME-27 | Tap Finish early twice | The round ends. With no words it says how many more points are needed |
| TIME-28 | Tap Home | Home page, and the line now gives your round choices |

### High score messages

| Case | Do this | This should happen |
|---|---|---|
| TIME-30 | Finish a round above your high score | “New high score!” |
| TIME-31 | Finish a round just under your high score | “So close!” |
| TIME-32 | Finish a round level with your high score | “You matched your best!” |

### Bigger boards and longer words

| Case | Do this | This should happen |
|---|---|---|
| TIME-45 | Play 5 × 5 with at least 4 letters | Shorter words are turned down, the hint says so, and it has its own high score |
| TIME-46 | Play 6 × 6 with at least 5 letters | Shorter words are turned down, the hint says so, and it has its own high score |

### What a word means

| Case | Do this | This should happen |
|---|---|---|
| MEAN-01 | Tap your word number 1 | Its meaning, “A form of…” for plurals and the like, or a link to Wiktionary if we don’t have it |
| MEAN-02 | Tap your word number 2 | Its meaning, “A form of…” for plurals and the like, or a link to Wiktionary if we don’t have it |
| MEAN-03 | Tap your word number 3 | Its meaning, “A form of…” for plurals and the like, or a link to Wiktionary if we don’t have it |
| MEAN-04 | Tap your word number 4 | Its meaning, “A form of…” for plurals and the like, or a link to Wiktionary if we don’t have it |
| MEAN-05 | Tap your word number 5 | Its meaning, “A form of…” for plurals and the like, or a link to Wiktionary if we don’t have it |
| MEAN-06 | Tap your word number 6 | Its meaning, “A form of…” for plurals and the like, or a link to Wiktionary if we don’t have it |
| MEAN-07 | Tap your word number 7 | Its meaning, “A form of…” for plurals and the like, or a link to Wiktionary if we don’t have it |
| MEAN-08 | Tap your word number 8 | Its meaning, “A form of…” for plurals and the like, or a link to Wiktionary if we don’t have it |
| MEAN-09 | Tap your word number 9 | Its meaning, “A form of…” for plurals and the like, or a link to Wiktionary if we don’t have it |
| MEAN-10 | Tap your word number 10 | Its meaning, “A form of…” for plurals and the like, or a link to Wiktionary if we don’t have it |
| MEAN-11 | Tap your word number 11 | Its meaning, “A form of…” for plurals and the like, or a link to Wiktionary if we don’t have it |
| MEAN-12 | Tap your word number 12 | Its meaning, “A form of…” for plurals and the like, or a link to Wiktionary if we don’t have it |
| MEAN-20 | Press Enter on a word with the keyboard | Opens it too |
| MEAN-21 | Tap a word with no connection | “Couldn’t load the definition”, or the saved meaning |

### Less movement

| Case | Do this | This should happen |
|---|---|---|
| CALM-01 | With “reduce motion” on, finish a time challenge | The result shows at once with no confetti |

### Sound off, no rotate button

| Case | Do this | This should happen |
|---|---|---|
| QUIET-01 | Play with sounds, music, vibration and the rotate button all off | No sounds, no buzzes, no Rotate button |

## Daily

### Daily challenge

| Case | Do this | This should happen |
|---|---|---|
| DAILY-01 | Two people tap Play on the same day | Both get exactly the same grid, 4 × 4 for 2 minutes |
| DAILY-02 | Close the app in the middle and open it again | You carry on from where you were. You can’t restart |
| DAILY-03 | Open an invite link in the middle | The daily round carries on |
| DAILY-04 | Finish | “Best daily score yet!”, the streak, the words you found out of all there were, and Share result |
| DAILY-05 | Tap Share result on a computer | A picture with the points and how many words of each length, and none of the words. It can be saved |
| DAILY-06 | Tap Home, then Daily challenge again | The button says See result and shows today’s score |
| DAILY-07 | Tap See result | The result again, not another go |
| DAILY-08 | Tap Create account under the leaderboard | Goes to the Profile page |
| DAILY-09 | Finish on a phone with no words found | “Daily challenge done” |
| DAILY-10 | Wait until the next day | Home offers a new daily to play |

## Lobby

### Making and joining

| Case | Do this | This should happen |
|---|---|---|
| LOBBY-01 | Tap Create lobby in Classic | A lobby with a 5-letter code, your name with a Host label, and Start greyed out until someone joins |
| LOBBY-02 | A friend opens the invite link | They land in the lobby; both phones list both players and count “2 in the lobby” |
| LOBBY-03 | Another friend types the code on the home page | They join too |
| LOBBY-03b | Tap the game code | Copies just the code |
| LOBBY-05 | Tap Invite friends on a computer, without an account, then Send a link instead | Copies a message with the link |
| LOBBY-06 | The host taps Change | The game settings open |
| LOBBY-07 | The host changes size to 5 | Everyone’s lobby shows 5 × 5, 1 min, 3 rounds |
| LOBBY-08 | The host changes size to 6 | Everyone’s lobby shows 6 × 6, 1 min, 3 rounds |
| LOBBY-09 | The host changes min to 5 | Everyone’s lobby shows 6 × 6, 5 min, 3 rounds |
| LOBBY-10 | The host changes ml to 4 | Everyone’s lobby shows 6 × 6, 5 min, 4+ letters, 3 rounds |
| LOBBY-11 | The host changes n to 0 | Everyone’s lobby shows 6 × 6, 5 min, 4+ letters, No round limit |
| LOBBY-12 | The host changes mode to 1 | Everyone’s lobby shows 6 × 6, 5 min, 4+ letters |
| LOBBY-13 | The host changes mode to 2 | Everyone’s lobby shows 2 teams, 6 × 6, 5 min, 4+ letters, No round limit |
| LOBBY-14 | The host changes av to 1 | Everyone’s lobby shows 2 teams, Best average, 6 × 6, 5 min, 4+ letters, No round limit |
| LOBBY-15 | The host changes tm to 3 | Everyone’s lobby shows 3 teams, Best average, 6 × 6, 5 min, 4+ letters, No round limit |
| LOBBY-16 | The host changes mode to 0 | Everyone’s lobby shows 6 × 6, 5 min, 4+ letters, No round limit |
| LOBBY-17 | Tap Done | The settings close |
| LOBBY-18 | The host taps ••• beside Zoe | Make host and Remove appear |
| LOBBY-19 | Tap Remove | Zoe goes to the home page with “The host removed you from the game.” and leaves everyone’s list |
| LOBBY-20 | Zoe joins again | She’s allowed back in |
| LOBBY-21 | The host makes Sam the host | Sam gets the Host label and the Start button; Ibrahim loses them |
| LOBBY-22 | Sam (host) taps Leave | “Who should be host?” with everyone who’s here |
| LOBBY-23 | Tap Stay | Nothing changes |
| LOBBY-24 | Leave again and pick Ibrahim | Sam goes home and Ibrahim is host |
| LOBBY-25 | The host leaves and ends the game for everyone | Everyone goes home: “The host left, so the game has ended.” |

### Sharing on a phone

| Case | Do this | This should happen |
|---|---|---|
| SHARE-01 | Tap Invite friends on a phone, without an account, then Send a link instead | Opens the phone’s own share box with the link |
| SHARE-02 | Send the link where copying is blocked | A box with the text to copy by hand |

### Leaving on your own, and reopening

| Case | Do this | This should happen |
|---|---|---|
| BACK-01 | Make a lobby, close the app and reopen it | Back in the same lobby as host |
| BACK-02 | Leave with nobody else there | Goes straight home |

### Different versions

| Case | Do this | This should happen |
|---|---|---|
| VER-01 | Someone on an older version joins | “Needs to update” beside their name and Start turns into “Someone needs to update” |
| VER-02 | A new version is published while the app is open | The app reloads itself within a minute |

### No connection

| Case | Do this | This should happen |
|---|---|---|
| NET-01 | The connection drops | “Connecting…” |
| NET-02 | The other player waits ten seconds | They see Away beside the name |
| NET-03 | The connection comes back | Everything carries on |

### Going away

| Case | Do this | This should happen |
|---|---|---|
| AWAY-01 | Sam switches to another app for a minute | Away beside his name, but he keeps his place |
| AWAY-02 | He comes back | Away goes |
| AWAY-03 | He is away for more than two minutes | He leaves the lobby |
| AWAY-04 | He comes back after that | “You were away for more than 2 minutes…”, with the code ready to rejoin |
| AWAY-05 | The host is away for more than two minutes | Someone else becomes host |
| AWAY-06 | The host comes back | He is host again |
| AWAY-07 | The host’s phone dies without saying goodbye | Someone else becomes host after four minutes |

## Classic

### A three round game with three players

| Case | Do this | This should happen |
|---|---|---|
| ROUND-01 | The host taps Start round 1 | Every phone counts down together |
| ROUND-02 | The countdown ends | Everyone has the same letters, and the same time left |
| ROUND-03 | Everyone finds words | Each phone shows how many words everyone has, most first, but not what they are |
| ROUND-04 | A friend without the lead tries to finish | They have no finish button. Only the host can end it |
| ROUND-05 | The host taps End round for everyone once | “Tap again to end it for everyone” |
| ROUND-06 | Taps again | The round ends on every phone and the count begins with shared words |
| ROUND-07 | Watch the count | Each word shows on the grid with its points, columns climb, and long words get a celebration with sparks and a bigger sound |
| ROUND-08 | Watch the count | Each word shows on the grid with its points, columns climb, and long words get a celebration with sparks and a bigger sound |
| ROUND-09 | Watch the count | Each word shows on the grid with its points, columns climb, and long words get a celebration with sparks and a bigger sound |
| ROUND-10 | Watch the count | Each word shows on the grid with its points, columns climb, and long words get a celebration with sparks and a bigger sound |
| ROUND-11 | Watch the count | Each word shows on the grid with its points, columns climb, and long words get a celebration with sparks and a bigger sound |
| ROUND-12 | Let the count finish | A podium: bars rise from third to first, a crown lands, confetti, and a winning tune |
| ROUND-13 | Tap Breakdown | Unique and shared words, words by length, everyone else’s words, and good ones missed |
| ROUND-14 | Tap Podium | Straight back to the podium without counting again |
| ROUND-15 | The host taps Start next round | Round 2 of 3 starts for everyone, with new letters |
| ROUND-16 | Play it, then skip the count on one phone | Only that phone jumps to the podium; the overall scores are underneath |
| ROUND-17 | The host taps Lobby | Everyone goes back to the lobby together, showing Round 3 of 3 |
| ROUND-18 | Play the last round | “… wins the game! Final scores…” |
| ROUND-19 | Look at Breakdown | “Final scores after 3 rounds” with everyone’s totals |
| ROUND-20 | The host’s button | Start a new game |
| ROUND-21 | A friend taps Home | They leave; the others stay |

### Time runs out, and ties

| Case | Do this | This should happen |
|---|---|---|
| TIE-01 | Both find the same words and time runs out | “The round is a tie!” with two crowns |
| TIE-02 | All words are unique | “All unique words!” and Double points come first |
| TIE-03 | Nobody finds anything | A podium with no crown or confetti |

### Joining late

| Case | Do this | This should happen |
|---|---|---|
| LATE-01 | Someone joins in the middle of a round | They join in with the time that’s left |
| LATE-02 | The round ends | They’re in the count and on the podium |
| LATE-03 | Someone joins while the scores are showing | They go to the lobby and wait |
| LATE-04 | The next round starts | They play too |

### Finishing with nobody else there

| Case | Do this | This should happen |
|---|---|---|
| SOLO-01 | Everyone else leaves in the middle of a round | The button becomes Finish early |
| SOLO-02 | The round ends | The result page gives the score by itself, with no podium |

### Leaving in the middle

| Case | Do this | This should happen |
|---|---|---|
| GONE-01 | A player loses connection during the round | The others wait at “Waiting for…”, then carry on |

### Four and five players

| Case | Do this | This should happen |
|---|---|---|
| MANY-01 | Five people play a round | A smaller podium with 4th and 5th listed underneath with how many words they found |

## Knockouts

### A knockout with four players

| Case | Do this | This should happen |
|---|---|---|
| KO-01 | Two people are in a Knockouts lobby | “Knockouts needs at least 3 players. 1 more to go.” and Start is off |
| KO-02 | Two more join | Start knockouts is on |
| KO-03 | Start, and everyone plays | “Round 1, 4 left” on every phone |
| KO-04 | The round ends | “Maryam is knocked out!” with her name in red |
| KO-05 | The host goes back to the lobby | Out beside her name, “Round 2, 3 left”, and “Still in: …” |
| KO-06 | Round 2 starts | Maryam watches: “You’re not in this round…” |
| KO-07 | Two people tie for last | “Tie for last. Nobody goes out!” |
| KO-08 | Someone new joins | They can only watch until a new knockout starts |
| KO-09 | Round 3: Zoe comes last | She goes out and two are left |
| KO-10 | The final | “You win the knockout!” for the winner, and it counts in their stats |
| KO-11 | Tap Breakdown | The page starts with who won |
| KO-12 | Go back to the lobby | Winner beside Ibrahim and Start a new knockout |

### Leaving a knockout

| Case | Do this | This should happen |
|---|---|---|
| KO-20 | Someone disappears in the middle of a round | They are knocked out |
| KO-21 | Everyone but the host is removed or gone | The host wins |

## Teams

### Two teams

| Case | Do this | This should happen |
|---|---|---|
| TEAM-01 | Make a Teams lobby | Blue team and Orange team boxes, you in one of them, and “2 teams need at least 2 players” |
| TEAM-02 | Three friends join | Each is dealt into the smaller team, so it’s two and two on every phone |
| TEAM-03 | Tap Shuffle teams | Dealt again, still two and two |
| TEAM-04 | Tap ••• and Move to the other team | They move, and the hint suggests best average as teams are uneven |
| TEAM-05 | Tap Use best average | The setting changes for everyone |
| TEAM-06 | Play a round | Everyone’s counter is outlined in their team’s colour |
| TEAM-07 | The round ends | Two team columns climb to the average |
| TEAM-08 | The podium | “… team wins the round!”, average scores, and every player listed underneath in team colours |
| TEAM-09 | Tap Breakdown | Words that score double are the ones nobody else found, teammates included |
| TEAM-10 | Second round with most points | Scores are added up instead |
| TEAM-11 | Someone moves everyone out of a team | Start is off: “Every team needs at least one player.” |

### Three to five teams

| Case | Do this | This should happen |
|---|---|---|
| TEAM-23 | 3 teams | 3 coloured boxes, and it needs 3 players |
| TEAM-24 | 4 teams | 4 coloured boxes, and it needs 4 players |
| TEAM-25 | 5 teams | 5 coloured boxes, and it needs 5 players |

### Three teams, a round

| Case | Do this | This should happen |
|---|---|---|
| TEAM-30 | Play with one player in each of three teams | Short team names under the columns |

## Accounts

### Creating an account

| Case | Do this | This should happen |
|---|---|---|
| ACC-01 | Open Profile signed out | Create account and Sign in, with what an account is for |
| ACC-02 | Tap Create account with a bad username | Asks for 3 to 16 letters or numbers |
| ACC-03 | A short password | “Your password needs at least 8 characters.” |
| ACC-04 | Type two passwords that don’t match | “Passwords don’t match” in red, and it won’t go on |
| ACC-05 | Make them match | “Passwords match” in green |
| ACC-06 | Tap Show, then Hide | Shows both passwords, then hides them |
| ACC-07 | Tap Create account | Signed in: the username, “Stats saved just now”, and earlier rounds are kept |
| ACC-08 | Go Home | No name box any more, as your username is your name |
| ACC-09 | Change username | The new name shows everywhere |
| ACC-10 | Tap Sign out, then Sign out again to confirm | Signed out, and this phone’s stats are cleared as they’re saved online |
| ACC-11 | Sign in with the wrong password | “That email or password isn’t right.” |
| ACC-12 | Tap Forgot your password? | Explains what to do |
| ACC-13 | Sign in with the changed username and right password | Signed in and the stats come back |
| ACC-14 | Reopen the app | Still signed in |
| ACC-15 | Sign out while offline | Won’t sign out, as new stats would be lost |
| ACC-16 | Tap Delete my account, with nothing typed, then the wrong password | Asks for the password and won’t go on |
| ACC-17 | Type the right password and confirm | The account is gone; stats stay on the phone |
| ACC-18 | Create an account with a name someone has | “That username is taken…” |
| ACC-19 | New account, keep my stats | Signs out but keeps the stats, ready for a new username |

### Stats

| Case | Do this | This should happen |
|---|---|---|
| STAT-01 | Open Stats signed out | “Sign in to see your stats” |
| STAT-02 | Tap Create account, make one, open Stats | Ten boxes, words by length, high scores and longest words |
| STAT-03 | Tap a longest word | Its meaning |
| STAT-04 | Open Stats on a new account | “Nothing here yet…” |

### Friends

| Case | Do this | This should happen |
|---|---|---|
| FR-01 | Open Friends signed out | Explains and offers an account |
| FR-02 | Both create accounts and open Friends | “No friends yet.” |
| FR-03 | Add a username that doesn’t exist, a bad one, and your own | A clear message for each |
| FR-04 | Add Sam | “Request sent to Sam…”, and “Sam hasn’t replied yet” with Cancel |
| FR-05 | Cancel it, then send it again | Goes, then comes back |
| FR-06 | Sam looks at Friends | A red 1 on the bar and a request from Ibrahim |
| FR-07 | Sam taps Reject, Ibrahim asks again, Sam taps Accept | They are friends on both phones |
| FR-08 | Look at the leaderboard before playing | “Play today’s challenge to see how everyone did.” |
| FR-09 | Both play the daily | The result page shows the leaderboard, 1st and 2nd |
| FR-10 | Tap a friend’s row | Their words, with the ones you missed in bright blue |
| FR-11 | Tap a friend’s name on Friends | Your stats side by side, the better one coloured |
| FR-12 | Tap Friends at the top | Back to the list |
| FR-12b | Tap the stats icon beside a friend, then go back | The same comparison opens |
| FR-12c | Look at Friends, put on an avatar, and go straight back | It’s on your row of the leaderboard at once, and Ibrahim sees it within 20 seconds |
| FR-13 | Tap Invite a friend | Copies an invitation with your username |
| FR-14 | Change username | The friend sees the new name after their next update |
| FR-15 | Remove a friend, first Cancel, then for real | Asks first, then both lose each other |
| FR-16 | Open Friends with no connection | Keeps what it had, with no error page |

### Playing together with accounts

| Case | Do this | This should happen |
|---|---|---|
| FR-20 | Play a round with someone who isn’t your friend yet | They’re under “Recently played with” on Friends |
| FR-21 | Tap Add beside them | “Request sent” |

### When the online database isn’t set up

| Case | Do this | This should happen |
|---|---|---|
| OLD-01 | Use Friends before the newest rules are pasted in | Says it isn’t switched on yet, and nothing breaks |

## Tv

### TV: Classic

| Case | Do this | This should happen |
|---|---|---|
| TV-DF1 | Open the TV address and join with the code | The TV shows the Classic lobby: settings, QR code, game code and everyone’s names |
| TV-DF2 | The host starts a round | A big countdown, then a clock and a box for each player |
| TV-DF3 | Players find words | Their numbers go up and glow. The words stay secret |
| TV-DF4 | The round ends | Phones say “Look at the TV!” and the TV counts, with the grid beside it |
| TV-DF5 | Watch the TV count | Letters in tiles, who found it, columns climbing, long words celebrated |
| TV-DF6 | Watch the TV count | Letters in tiles, who found it, columns climbing, long words celebrated |
| TV-DF7 | Watch the TV count | Letters in tiles, who found it, columns climbing, long words celebrated |
| TV-DF8 | The TV finishes | A podium with a crown, confetti, the rest listed, and the longest possible word; phones move on to Breakdown with their buttons at the top |
| TV-DF9 | The host goes back to the lobby | The TV does too |

### TV: Knockouts

| Case | Do this | This should happen |
|---|---|---|
| TV-KO1 | Open the TV address and join with the code | The TV shows the Knockouts lobby: settings, QR code, game code and everyone’s names |
| TV-KO2 | The host starts a round | A big countdown, then a clock and a box for each player |
| TV-KO3 | Players find words | Their numbers go up and glow. The words stay secret |
| TV-KO4 | The round ends | Phones say “Look at the TV!” and the TV counts, with the grid beside it |
| TV-KO5 | Watch the TV count | Letters in tiles, who found it, columns climbing, long words celebrated |
| TV-KO6 | Watch the TV count | Letters in tiles, who found it, columns climbing, long words celebrated |
| TV-KO7 | Watch the TV count | Letters in tiles, who found it, columns climbing, long words celebrated |
| TV-KO8 | The TV finishes | A podium with a crown, confetti, the rest listed, and the longest possible word; phones move on to Breakdown with their buttons at the top |
| TV-KO9 | The host goes back to the lobby | The TV does too |

### TV: Teams

| Case | Do this | This should happen |
|---|---|---|
| TV-TM1 | Open the TV address and join with the code | The TV shows the Teams lobby: settings, QR code, game code and everyone’s names |
| TV-TM2 | The host starts a round | A big countdown, then a clock and a box for each player |
| TV-TM3 | Players find words | Their numbers go up and glow. The words stay secret |
| TV-TM4 | The round ends | Phones say “Look at the TV!” and the TV counts, with the grid beside it |
| TV-TM5 | Watch the TV count | Letters in tiles, who found it, columns climbing, long words celebrated |
| TV-TM6 | Watch the TV count | Letters in tiles, who found it, columns climbing, long words celebrated |
| TV-TM7 | Watch the TV count | Letters in tiles, who found it, columns climbing, long words celebrated |
| TV-TM8 | The TV finishes | A podium with a crown, confetti, the rest listed, and the longest possible word; phones move on to Breakdown with their buttons at the top |
| TV-TM9 | The host goes back to the lobby | The TV does too |

### TV: Teams, best average

| Case | Do this | This should happen |
|---|---|---|
| TV-AV1 | Open the TV address and join with the code | The TV shows the Teams lobby: settings, QR code, game code and everyone’s names |
| TV-AV2 | The host starts a round | A big countdown, then a clock and a box for each player |
| TV-AV3 | Players find words | Their numbers go up and glow. The words stay secret |
| TV-AV4 | The round ends | Phones say “Look at the TV!” and the TV counts, with the grid beside it |
| TV-AV5 | Watch the TV count | Letters in tiles, who found it, columns climbing, long words celebrated |
| TV-AV6 | Watch the TV count | Letters in tiles, who found it, columns climbing, long words celebrated |
| TV-AV7 | Watch the TV count | Letters in tiles, who found it, columns climbing, long words celebrated |
| TV-AV8 | The TV finishes | A podium with a crown, confetti, the rest listed, and the longest possible word; phones move on to Breakdown with their buttons at the top |
| TV-AV9 | The host goes back to the lobby | The TV does too |

### TV: seven players

| Case | Do this | This should happen |
|---|---|---|
| TV-7P1 | Open the TV address and join with the code | The TV shows the Classic lobby: settings, QR code, game code and everyone’s names |
| TV-7P2 | The host starts a round | A big countdown, then a clock and a box for each player |
| TV-7P3 | Players find words | Their numbers go up and glow. The words stay secret |
| TV-7P4 | The round ends | Phones say “Look at the TV!” and the TV counts, with the grid beside it |
| TV-7P5 | Watch the TV count | Letters in tiles, who found it, columns climbing, long words celebrated |
| TV-7P6 | Watch the TV count | Letters in tiles, who found it, columns climbing, long words celebrated |
| TV-7P7 | Watch the TV count | Letters in tiles, who found it, columns climbing, long words celebrated |
| TV-7P8 | The TV finishes | A podium with a crown, confetti, the rest listed, and the longest possible word; phones move on to Breakdown with their buttons at the top |
| TV-7P9 | The host goes back to the lobby | The TV does too |

### TV: joining, stopping and losing it

| Case | Do this | This should happen |
|---|---|---|
| TV-01 | Open Show on TV in the lobby | A Cast button (or why there isn’t one), a box for a TV code, and the address |
| TV-02 | Type too few numbers and tap Join | “The TV code is 4 numbers.” Letters can’t be typed |
| TV-03 | Type a code no TV has | Joining… then “No TV is showing that code.” |
| TV-04 | Open the game on a TV | The logo and a 4-digit code |
| TV-05 | Type the right code | The TV joins; both phones say Showing on TV; phones go quiet for the music |
| TV-06 | Press OK on the TV’s remote | Fills the screen and the sound starts |
| TV-07 | Refresh the TV page | Back in the same game by itself |
| TV-08 | Tap Stop on a phone | The TV goes back to showing a code |
| TV-09 | Join again, start, and refresh the TV in the middle of the count | It doesn’t show the old round again |
| TV-10 | The host taps Skip to the end | Everyone jumps to the podium |
| TV-11 | The TV is switched off | The lobby says “The TV stopped after…” |
| TV-12 | Everyone leaves | The phones go home |

### TV: everyone leaves

| Case | Do this | This should happen |
|---|---|---|
| TV-20 | The only phone closes the game | The TV goes back to a code |

### Casting to a Chromecast

| Case | Do this | This should happen |
|---|---|---|
| CAST-01 | Open Show on TV with no Chromecast nearby | The button is there, with “No Chromecast found yet…” |
| CAST-02 | A Chromecast is found | The note changes |
| CAST-03 | Tap Cast to TV and close Chrome’s box | Nothing said |
| CAST-04 | Casting fails | Says why |
| CAST-05 | Cast for real | “Connecting…”, the TV opens and goes straight to the lobby without a code |
| CAST-06 | Play a round | The TV never vibrates and keeps itself awake with a silent video |
| CAST-07 | Tap Stop | The Chromecast closes the game |
| CAST-08 | The Chromecast closes by itself | “The TV stopped after … You can cast again.” |
| CAST-09 | Nobody sends a code to an open Chromecast page | It closes itself after two minutes |

## Old data

### Updating from older versions

| Case | Do this | This should happen |
|---|---|---|
| OLDER-01 | Open with data from before stats were kept | Opens without a problem and keeps whatever still makes sense |
| OLDER-02 | Open with data from an older word list | Opens without a problem and keeps whatever still makes sense |
| OLDER-03 | Open with data from the old vibration switch on | Opens without a problem and keeps whatever still makes sense |
| OLDER-04 | Open with data from the old vibration switch off | Opens without a problem and keeps whatever still makes sense |
| OLDER-05 | Open with data from a broken strength | Opens without a problem and keeps whatever still makes sense |
| OLDER-06 | Open with data from a broken code | Opens without a problem and keeps whatever still makes sense |
| OLDER-07 | Open with data from closed on Friends | Opens without a problem and keeps whatever still makes sense |
| OLDER-08 | Open with data from closed in a round that’s gone | Opens without a problem and keeps whatever still makes sense |
| OLDER-09 | Open with data from away too long in a lobby | Opens without a problem and keeps whatever still makes sense |
| OLDER-10 | Open with data from no player ID | Opens without a problem and keeps whatever still makes sense |
| OLDER-11 | Open with data from nonsense | Opens without a problem and keeps whatever still makes sense |

### Stats worked out for rounds saved before word lengths were kept

| Case | Do this | This should happen |
|---|---|---|
| OLDER-20 | Open Stats with a mixture of old rounds | Lengths are filled in where they can be, and a note says how many can’t |

## Less common

### Skipping a count on the TV

| Case | Do this | This should happen |
|---|---|---|
| SKIP-01 | The host taps Skip to the end under “Look at the TV!” | The TV goes straight to its podium. Only the host has the button |
| SKIP-02 | Start the next round from the phone | The TV follows |
| SKIP-03 | Refresh the TV during a round | Back in the round with the right time |
| SKIP-04 | Nobody finds a word | The TV still gets to a podium |
| SKIP-05 | Look at both phones while the TV shows the podium | They’ve moved on to Breakdown by themselves. No Podium button, as that’s on the TV |
| SKIP-06 | Turn the TV off | The Podium button comes back |

### A three round game on the TV

| Case | Do this | This should happen |
|---|---|---|
| TVG-01 | Round 1 | The round’s winner, with overall scores from round 2 |
| TVG-02 | Round 2 | The round’s winner, with overall scores from round 2 |
| TVG-03 | Round 3 | “… wins the game!” with final scores, and “next game” |

### A tie on the TV, and one player

| Case | Do this | This should happen |
|---|---|---|
| TVT-01 | Both find the same words | “The round is a tie!” |
| TVT-02 | The other player’s phone dies during a round | The TV waits, then shows “Ibrahim scored …” |

### Knockouts on the TV with someone missing

| Case | Do this | This should happen |
|---|---|---|
| TVK-01 | Someone disappears in the middle | “Waiting for Zoe…”, then she’s knocked out |
| TVK-02 | Back to the lobby | Out in red and Away on the TV |

### TV lobby with lots of people

| Case | Do this | This should happen |
|---|---|---|
| TVL-01 | 8 people in the lobby | The rows get smaller, then go into two columns, then three |
| TVL-02 | 13 people in the lobby | The rows get smaller, then go into two columns, then three |
| TVL-03 | 20 people in the lobby | The rows get smaller, then go into two columns, then three |
| TVL-04 | One of them is in the middle of a round | Playing beside their name, “The round has already started”, and Start is off |
| TVL-05 | All of them play | Small boxes, seven in a row |

### TV codes and sound

| Case | Do this | This should happen |
|---|---|---|
| PAIR-01 | Another TV picks the same code | This TV says it’s taken |
| PAIR-02 | This TV is told its code is taken | It picks another |
| PAIR-03 | Rubbish is sent to it | Ignored |
| PAIR-04 | Click the page, hide it and come back | Keeps itself awake and stays on the code |
| PAIR-05 | Everyone in its game leaves without a word | It tries the connection again, then goes back to a code after two minutes |

### Casting problems

| Case | Do this | This should happen |
|---|---|---|
| CASTP-01 | The Chromecast opens but never joins | “The TV opened but didn’t join the game. Try again.” after half a minute |
| CASTP-02 | Google’s player refuses the silent video | It’s played directly instead |
| CASTP-03 | The host ends the game for everyone | The Chromecast closes |
| CASTP-04 | Google’s script won’t load on the Chromecast | It still opens, and closes after two minutes |

### Meanings from Wiktionary

| Case | Do this | This should happen |
|---|---|---|
| WIKI-01 | Tap a word we have no definition for | Up to three meanings from Wiktionary with a link |
| WIKI-02 | Close it before it has loaded | Nothing pops up afterwards |
| WIKI-03 | A word nobody knows | “We don’t have a definition for this one.” |

### Bad messages

| Case | Do this | This should happen |
|---|---|---|
| BAD-01 | Rubbish arrives from the relay | Nothing changes |
| BAD-02 | Someone pretends to have a better result for us | Ours is kept |
| BAD-03 | Two people tap Start at the same moment | Everyone goes by the earlier start |

### Going away in the middle of a round

| Case | Do this | This should happen |
|---|---|---|
| MID-01 | Someone leaves the app in a round and comes back within it | Their round carries on |
| MID-02 | They leave and don’t come back | Their round is finished for them, then they leave the lobby |
| MID-03 | An iPhone brings back a page it had kept | Reconnects |

### High scores when signed in

| Case | Do this | This should happen |
|---|---|---|
| MODE-20 | Choose Time challenge signed in, with and without a high score | “Your high score is …” or “Set your first high score.” |
| MODE-21 | Leave the home page open on Daily for a while | It stays up to date by itself |

### Less movement with friends

| Case | Do this | This should happen |
|---|---|---|
| CALM-02 | With “reduce motion” on, play a round | The podium appears finished, with no confetti |

### Teams over more than one round

| Case | Do this | This should happen |
|---|---|---|
| TEAM-41 | Teams round 1 | Team podium |
| TEAM-42 | Teams round 2 | Overall scores for the teams, with “(your team)” in Breakdown |

## Back gesture

### Back on the main pages

| Case | Do this | This should happen |
|---|---|---|
| BACK-10 | Go to Stats, Friends, then Profile, and go back three times | Friends, Stats, then Home |
| BACK-11 | Look at what’s left to go back through on Home | Nothing, so back closes the app as usual |
| BACK-12 | Open How scoring works and go back | The panel closes and Home stays |

### Back in a game

| Case | Do this | This should happen |
|---|---|---|
| BACK-20 | A friend goes back in the lobby | “Leave the lobby?” with Leave and Stay |
| BACK-21 | Go back again | The question closes and they’re still in the lobby |
| BACK-22 | The host goes back with settings open, then again | The settings close, then “Who should be host?” |
| BACK-23 | Everyone goes back in the middle of a round, six times | Nothing happens. The round carries on |
| BACK-24 | Swipe a word afterwards | Still works |
| BACK-25 | Go back during the count and on the podium | Nothing happens, for the host or anyone else |
| BACK-26 | Tap Breakdown and go back | The podium again, without counting |
| BACK-27 | In Breakdown, tap a word and go back twice | The meaning closes, then the podium |
| BACK-28 | Leave from the lobby using back | Home, with nothing left to go back through and no code in the address |
| BACK-29 | A new version arrives while in a lobby | It updates and stays in the lobby |

### Back after playing alone

| Case | Do this | This should happen |
|---|---|---|
| BACK-30 | Finish a Time challenge, tap Breakdown, and go back twice | The score, then Home |

### The scoring guide for each mode

| Case | Do this | This should happen |
|---|---|---|
| GUIDE-00 | Choose mode 0 and tap ? | Only what matters in that mode: Longer words score more; Two people found it; Only you found it |
| GUIDE-01 | Choose mode 1 and tap ? | Only what matters in that mode: Longer words score more; No double points |
| GUIDE-02 | Choose mode 2 and tap ? | Only what matters in that mode: Longer words score more; Two people found it; Only you found it; Going out |
| GUIDE-03 | Choose mode 3 and tap ? | Only what matters in that mode: Longer words score more; Two people found it, even teammates; Only you found it; Team score |
| GUIDE-04 | Choose mode 4 and tap ? | Only what matters in that mode: Longer words score more; No double points |
| GUIDE-10 | Open it in a Teams lobby | Explains both Most points and Best average |

### The pop-up panel

| Case | Do this | This should happen |
|---|---|---|
| POP-01 | Tap ? and Close three times quickly | It opens and closes each time, and ends closed |
| POP-02 | Open it again before it has finished closing | It stays open |
| POP-03 | With “reduce motion” on, open and close it | It appears and goes straight away |

## Test stats reset

### Starting the test accounts’ stats again

| Case | Do this | This should happen |
|---|---|---|
| RESET-01 | Reopen the app on the test account | Its stats are gone from the phone and online, and friends are kept |
| RESET-02 | Open it on a second phone that still has the old stats | They don’t come back |
| RESET-03 | Play a round, then reopen the app twice | The new round is counted and kept |
| RESET-04 | Open someone else’s account | Their stats are untouched |

### Signing in to a test account on a new phone

| Case | Do this | This should happen |
|---|---|---|
| RESET-05 | Sign in | The old stats aren’t brought back |
| RESET-06 | Change the username away and back | Not cleared a second time |

## Taunts

### The filter

| Case | Do this | This should happen |
|---|---|---|
| FILTER-01 | Check 348 rude lines, plain and disguised | All stopped |
| FILTER-02 | Check 268 harmless ones, some that look rude | None stopped |
| FILTER-03 | Check the word list | Hardly any of it is stopped |

### Rude names

| Case | Do this | This should happen |
|---|---|---|
| FILTER-10 | Check 40 rude names, and 104 real ones from around the world | Only the rude ones are stopped |
| FILTER-11 | Type a rude name and tap Create lobby, then a real one | It says so and stays on Home. The real one works |
| FILTER-12 | Create an account with a rude username, then change a real one to a rude one | Neither works |
| FILTER-13 | Someone whose name was already rude, or with a changed copy of the app, is in your lobby and taunts | You see Player instead |

### Taunts

| Case | Do this | This should happen |
|---|---|---|
| TAUNT-01 | Make a lobby with nobody else in it | No Taunt button until someone joins |
| TAUNT-02 | Tap an emoji | It’s in a bubble beside their name on every phone. Their own circle stays as it was |
| TAUNT-03 | Tap two emojis quickly | The second waits until the first has been seen |
| TAUNT-04 | Tap Taunt and pick a line | It’s beside their name on every phone, and covers nobody’s name |
| TAUNT-05 | The host opens the lines, then goes back | A line for hosts, and nothing sent |
| TAUNT-06 | Turn Taunts off in My settings | No bar, and no taunts from anyone |
| TAUNT-07 | Someone joins just after a taunt | Old taunts aren’t shown to them |
| TAUNT-08 | Play a round | No bar during the round or the count, then it’s there on the podium |
| TAUNT-09 | Open the lines on the podium | One set for the winner and one for everyone else |
| TAUNT-10 | Open Breakdown | No bar there |

### Lots of taunts at once

| Case | Do this | This should happen |
|---|---|---|
| MANY-01 | Three people send the longest lines there can be, one straight after another | All three are there, each beside their own name, and nothing is covered |
| MANY-02 | Wait | Each goes by itself, and the names are whole again |
| MANY-03 | Open Taunt, then everyone else taunts | Three stack up above the panel, the newest at the bottom. The fourth waits for room |
| MANY-04 | Close the panel while one is still showing | It moves beside their name |
| MANY-05 | Scroll down until the players are off the page, and Sam taunts | It’s at the bottom. Scrolling back puts it beside Sam |
| MANY-06 | Play a round, and everyone taunts on the podium | Above the bars and beside the others’ names, with nothing covered |

### Taunts in a big lobby

| Case | Do this | This should happen |
|---|---|---|
| MANY-10 | Seven players, two in a row. One sends the longest line and one an emoji | Both are on their own rows, and fit |

### Typing your own taunt

| Case | Do this | This should happen |
|---|---|---|
| TYPE-01 | Open Taunt | A box at the bottom. Send is off until something’s typed |
| TYPE-02 | Type a line | It counts the characters, and hides the ready-made lines to make room |
| TYPE-03 | Send it | Everyone sees it with your name |
| TYPE-04 | Type another and press Enter | It’s sent, and doesn’t go onto a second line |
| TYPE-05 | Type more than 40 characters | It stops at 40 |
| TYPE-06 | Try to send rude words, plain and disguised | It says so and sends nothing |
| TYPE-07 | Try to save one of them | It isn’t saved |
| TYPE-08 | Send lines that only look rude | They’re fine |
| TYPE-09 | Type something, close the panel by mistake and open it again | It’s still there |
| TYPE-10 | Send a line straight after an emoji | It waits its turn, then goes |
| TYPE-11 | Type HTML | It’s shown as plain text |

### Bookmarked lines

| Case | Do this | This should happen |
|---|---|---|
| MARK-01 | Type a line and tap Save | It says Saved, and Sam sees nothing |
| MARK-02 | Bookmark a ready-made line, then open the panel again | Both are under Favourites at the top, and the ready-made one isn’t there twice |
| MARK-03 | Tap a bookmarked line | It’s sent |
| MARK-04 | Close the app and open it again, then go to the panel | The bookmarks are still there |
| MARK-05 | Take a bookmark off | It stays in view until the panel closes, in case it was a mistake. Then it’s gone |

### Your own emojis

| Case | Do this | This should happen |
|---|---|---|
| EMOJI-01 | Tap Taunt, then Change the emojis | The five from the bar |
| EMOJI-02 | Change the third one | Done goes back to the taunts, with the new one |
| EMOJI-03 | Send it | Sam sees it |
| EMOJI-04 | Type a letter instead | It says to use an emoji, and keeps the old one |
| EMOJI-05 | Pick ones made of several parts, then reload | They work and are remembered |
| EMOJI-06 | Use the usual five | Back to the start |

### Taunts on a TV

| Case | Do this | This should happen |
|---|---|---|
| TAUNT-20 | Send a line in the lobby | It’s on the phones, and on the TV in place of who starts the round |
| TAUNT-21 | Finish a round and taunt while the TV shows the podium | It’s on the TV with their name. Other phones just say to look at the TV |
| TAUNT-22 | Send the longest line there can be | It fits on the TV |

### Two taunts on a TV

| Case | Do this | This should happen |
|---|---|---|
| TAUNT-23 | Two people taunt at once | Both are on the TV |

### Taunts that aren’t real

| Case | Do this | This should happen |
|---|---|---|
| TAUNT-30 | Another phone sends made-up taunts, then a real one | Only the real one is shown |
| TAUNT-31 | A changed copy of the app sends rude, huge or fake typed taunts | None are shown, whatever the sender’s phone allowed |

## Leaving and speed

### Asking before you leave

| Case | Do this | This should happen |
|---|---|---|
| ASK-01 | A guest taps Leave in the lobby | “Leave the lobby?” Stay does nothing |
| ASK-02 | A guest taps Home on the podium | “Leave the game?” |
| ASK-03 | The host taps Lobby | Asked first. Nobody moves until it’s confirmed |
| ASK-04 | Tap Stay, then Lobby again and confirm | Everyone goes back together |
| ASK-05 | A guest leaves and confirms | Home |
| ASK-06 | The host leaves while a guest is reading the question | It works out who the host is now |

### Counting speed

| Case | Do this | This should happen |
|---|---|---|
| SPEED-01 | Open the game settings | Counting speed is Normal |
| SPEED-02 | Choose Slowest and play a round | Both phones count at that speed and finish together |
| SPEED-04 | Choose Normal and play a round | Both phones count at that speed and finish together |
| SPEED-06 | Choose Fastest and play a round | Both phones count at that speed and finish together |
| SPEED-10 | Compare them | Slowest takes longest |
| SPEED-11 | Choose Slow on the home page, then make a lobby | The lobby starts on Slow. Time challenge and Daily don’t have it |

### Knocked out and not watching

| Case | Do this | This should happen |
|---|---|---|
| SIT-01 | The one who’s out looks at their buttons | They have Lobby. Someone still in doesn’t |
| SIT-02 | The next round starts | They watch, with Lobby and Home |
| SIT-03 | Tap Lobby | They’re in the lobby and the others carry on |
| SIT-04 | That round ends and another starts | They aren’t pulled in |
| SIT-05 | Refresh, then tap Watch the game | Still in the lobby, then watching again |
| SIT-06 | Tap Lobby again. The knockout is won and a new one starts | They’re playing in the new one |

### The host is knocked out

| Case | Do this | This should happen |
|---|---|---|
| SIT-10 | The host is out. They start the next round, then tap Lobby | The host is in the lobby and the others play |
| SIT-11 | The round ends | The host can start the next one from the lobby and stays there |

### A TV joins a knockout while someone waits in the lobby

| Case | Do this | This should happen |
|---|---|---|
| SIT-20 | Play the next round | The TV follows it to the podium, and the phones move on to Breakdown |

## Avatars levels borders

### Choosing an avatar and border

| Case | Do this | This should happen |
|---|---|---|
| LOOK-01 | Create an account after scoring 4,200 points | Profile shows Lvl 23, how much XP is left, and the Gold border |
| LOOK-02 | Tap Customise, then Avatars | All 60, in six themes |
| LOOK-03 | Tap the tiger | It’s ringed, and in the picture at the top, but nothing changes without the button |
| LOOK-03b | Tap Profile | You still have the old one |
| LOOK-03c | Pick it again, then tap Use it | It has the tick, and you’re wearing it on Profile |
| LOOK-03d | Pick another, then the one you have | The button comes and goes |
| LOOK-04 | Tap Customise, then Borders | Ten, with the six above your level locked |
| LOOK-05 | Pick Silver, one you’ve already passed | You wear Silver |
| LOOK-05b | Open Customise and use the phone’s back gesture | Profile, not Home |
| LOOK-06 | Reopen the app | Both are still there |
| LOOK-07 | Turn Borders off in My settings, then on | Your avatar stays and the border goes, then comes back |
| LOOK-08 | Sign out, then sign in on another phone | Cleared here, and the avatar and border come back there |

### Wearing one that’s in the shop now

| Case | Do this | This should happen |
|---|---|---|
| LOOK-90 | Open the app wearing a knight you never bought | You’re one of the everyday people instead, and it stays that way |
| LOOK-91 | Do the same having bought it | You keep it |

### In a game

| Case | Do this | This should happen |
|---|---|---|
| LOOK-10 | Join a lobby with two accounts and someone without | Avatars, borders and Lvl under the name, Host at the end, and a letter for the one without |
| LOOK-11 | Show it on a TV | The TV lobby has the same |
| LOOK-12 | Play a round | Avatars and borders beside the word counts, on phones and the TV |
| LOOK-13 | Finish it, with the podium on the TV | Avatars on the TV’s podium. Sam’s phone says a border is unlocked; Zoe’s has no level box |
| LOOK-14 | Tap Use it | “In use”, and the others see it |

### After a round on phones

| Case | Do this | This should happen |
|---|---|---|
| LOOK-20 | Finish a round | Under everyone’s shared and unique words: your Lvl, the XP you earned and how far to go |
| LOOK-21 | Reach level 5 | The bar fills, the number changes, then a gold box with the Bronze border and Use it |
| LOOK-22 | Open Breakdown | The box isn’t shown twice |

### On your own

| Case | Do this | This should happen |
|---|---|---|
| LOOK-30 | Finish a Time challenge | The level box is under Found and Possible |

### Friends

| Case | Do this | This should happen |
|---|---|---|
| LOOK-40 | Become friends and open Friends | Their avatar, border and Lvl |
| LOOK-41 | Compare stats | Both badges at the top |

### When a picture can’t load

| Case | Do this | This should happen |
|---|---|---|
| LOOK-45 | Pick an avatar with the pictures blocked | The badge keeps its letter and nothing breaks |

### Titles, and avatars and borders from the shop

| Case | Do this | This should happen |
|---|---|---|
| LOOK-70 | Open Titles in Customise, then More in the shop | The shop, on Titles, with ten that move |
| LOOK-71 | Buy and use a title, a pirate and the animated Ocean border | All three are on |
| LOOK-72 | Open Ice, which unlocks at level 40 | It can’t be bought yet |
| LOOK-73 | Make a lobby with Sam | Sam sees the title under the name, the pirate, and the border moving |
| LOOK-74 | Go to Borders in Customise, choose Still and use it | Sam sees the still one |
| LOOK-76 | Tap More in the shop on Borders | All the borders for sale, not just one |
| LOOK-75 | Open Avatars | The pirate under From the shop, and a button for more |

### A level from before levels got slower

| Case | Do this | This should happen |
|---|---|---|
| LOOK-60 | Update from version 93 with 1,000 points, then play on and sign in on another phone | Still level 23 on both, and the next points count |

### The rules behind it

| Case | Do this | This should happen |
|---|---|---|
| LOOK-50 | Work out levels | About 1,070 rounds of 60 points reach level 100, and each level takes more than the last |
| LOOK-53 | Work out the extra XP for someone who had a level before version 94 | They stay where they were: 1,000 points was level 23 |
| LOOK-51 | Hear nonsense from another phone | Anything that isn’t a real avatar, border or level is ignored |
| LOOK-52 | Check the lists | Sixty different avatars and ten borders |

## Invites

### Inviting friends

| Case | Do this | This should happen |
|---|---|---|
| INV-01 | Create a lobby and tap Invite friends | Your friends, each Online, with Invite beside them, and Send a link instead |
| INV-02 | Invite Sam | Sam’s phone asks if he wants to join, with the mode, settings and a bar going down, and no countdown |
| INV-03 | Sam taps Join | He’s in the lobby, and Ibrahim’s list says so |
| INV-04 | Invite Zoe, close the list, and Zoe taps Not now | “Zoe can’t play right now” at the top of Ibrahim’s phone for a few seconds |
| INV-05 | Open the list again | Zoe’s answer is there, counting down to when she can be asked again, then Try again |
| INV-06 | Sam, who isn’t the host, invites a friend | He can. Only Ibrahim is his friend, and he’s in the lobby |
| INV-07 | Invite Maryam, who doesn’t answer for a minute | The question goes from her phone, and the list says No answer with Try again |
| INV-08 | Try again, then Cancel | It shows on her phone, then goes |
| INV-09 | Maryam taps the page behind the question instead of answering | That counts as Not now |
| INV-10 | Invite someone whose phone has no connection for the first 20 seconds | They still get it |
| INV-11 | Ibrahim leaves the lobby while an invite is waiting | The invite goes from the other phone |

### Inviting someone who’s busy

| Case | Do this | This should happen |
|---|---|---|
| INV-20 | Invite Sam while he’s playing a Time challenge | He isn’t interrupted, and the list still says In a game, and that he’ll see it after |
| INV-21 | Sam finishes | Ibrahim’s open list goes back to Online with Invite |
| INV-22 | Ibrahim invites him again | It shows over his score, and he can join |

### Missed invites, Do not disturb and who’s online

| Case | Do this | This should happen |
|---|---|---|
| ON-01 | Open Friends | Online beside each friend straight away |
| ON-02 | Sam starts a Time challenge and Zoe puts her phone away | In a game, and Offline, within a second |
| ON-03 | Invite Sam during his round, then close the list | Nothing on his phone yet |
| ON-04 | Sam finishes | “Ibrahim invited you 1 min ago, while you were in a game” at the top, once |
| ON-05 | Zoe comes back and turns on Do not disturb | Ibrahim sees it, with no Invite button |
| ON-06 | An invite reaches her anyway | She isn’t asked, and the sender hears why |
| ON-06b | Her phone dies, so it can’t say it’s going | Offline within 20 seconds of looking |
| ON-07 | Turn it off | She can be invited again |
| ON-08 | Reopen the app and go straight to Friends | Checking…, never a gap, then who’s online |

### Inviting with no friends yet

| Case | Do this | This should happen |
|---|---|---|
| INV-40 | Tap Invite friends without an account | Says an account lets you invite people, and still offers the link. My settings has no Do not disturb |
| INV-41 | Tap it with an account but no friends | Says so, with a box to add one |
| INV-42 | Add a name that doesn’t exist, then Sam | A clear message for each |
| INV-43 | Look at Friends on both phones, then again two minutes later | Both say how long ago it was sent |
| INV-44 | Google doesn’t say when it was sent | The request still shows, without a time |
| INV-45 | Sam accepts | They’re friends |

### Invites that aren’t real

| Case | Do this | This should happen |
|---|---|---|
| INV-30 | Hear invites from a stranger, with a bad code, bad settings or too long to answer | Nothing shows |
| INV-31 | Hear a proper one | It shows |

## Notifications

### Turning notifications on

| Case | Do this | This should happen |
|---|---|---|
| NOTE-01 | Open Profile without an account | No Notifications in My settings |
| NOTE-02 | Create an account | One button, and no switches yet |
| NOTE-03 | Tap it while Cloudflare can’t be reached | Says it didn’t work, and it stays off |
| NOTE-04 | Tap it again | Four switches, with only Friends’ daily scores off, and the phone is listed |
| NOTE-05 | Turn Daily challenge reminder off and Friends’ daily scores on | Cloudflare is told once |
| NOTE-06 | Turn Do not disturb on | No invites by notification either |
| NOTE-07 | Sign out | This phone is forgotten |

### When they can’t be turned on

| Case | Do this | This should happen |
|---|---|---|
| NOTE-10 | Say no when the phone asks | Explains where to allow them |

### What friends hear about

| Case | Do this | This should happen |
|---|---|---|
| NOTE-20 | Send a friend request | Cloudflare is told |
| NOTE-21 | Invite him while he has the app open | Only the app asks him |
| NOTE-22 | He puts his phone away, and gets invited again | He gets a notification with the game in it |
| NOTE-23 | He taps it | He goes into the lobby |
| NOTE-24 | Tap a friend request notification while in a lobby | It doesn’t pull him out |

### Finishing the daily, and opening from a notification

| Case | Do this | This should happen |
|---|---|---|
| NOTE-30 | Finish today’s daily | Cloudflare hears once, with the streak |
| NOTE-31 | Tap a daily reminder with the app closed | It opens on Home with Daily picked, and the address is tidied |
| NOTE-32 | Tap one about friends with the app open | Friends opens |

### Without a sender

| Case | Do this | This should happen |
|---|---|---|
| NOTE-40 | Use a version that has no address for Cloudflare | Nothing about notifications shows |

## Swiping

### Swiping between pages

| Case | Do this | This should happen |
|---|---|---|
| SWIPE-01 | Swipe left four times from Home | Stats, Friends, Shop, then Profile, each lit on the bar |
| SWIPE-02 | Swipe left again | Profile is the last, so it stays |
| SWIPE-03 | Swipe right twice | Friends |
| SWIPE-04 | Hold the page partway across | It follows the finger, with the next page beside it |
| SWIPE-05 | Move a little and let go slowly | It goes back |
| SWIPE-06 | A short quick flick | Changes page |
| SWIPE-07 | Scroll down, and go diagonally | Stays, and the page can scroll |
| SWIPE-08 | Swipe on the vibration slider, and on the bar | Left to the slider and the bar |
| SWIPE-08b | Swipe on the avatar packs in the shop | Left to the packs, which go sideways |
| SWIPE-10 | Swipe from close to the edge, then in a curve as a thumb does, then short and slow | Changes page each time |
| SWIPE-09 | Swipe with a panel open, and in the lobby | Nothing happens |

### Swiping on a tablet

| Case | Do this | This should happen |
|---|---|---|
| SWIPE-20-Upright | Swipe no further than on a phone, slowly, then quickly enough to be noticed only once | Changes page each time |
| SWIPE-21-Upright | Swipe with a thumb holding the side of the tablet | Changes page |
| SWIPE-22-Upright | Move one of two fingers that are both in the middle | Nothing, as they’re zooming in |
| SWIPE-20-Sideways | Swipe no further than on a phone, slowly, then quickly enough to be noticed only once | Changes page each time |
| SWIPE-21-Sideways | Swipe with a thumb holding the side of the tablet | Changes page |
| SWIPE-22-Sideways | Move one of two fingers that are both in the middle | Nothing, as they’re zooming in |
| SWIPE-20-Small | Swipe no further than on a phone, slowly, then quickly enough to be noticed only once | Changes page each time |
| SWIPE-21-Small | Swipe with a thumb holding the side of the tablet | Changes page |
| SWIPE-22-Small | Move one of two fingers that are both in the middle | Nothing, as they’re zooming in |

## Shop

### Looking round the shop

| Case | Do this | This should happen |
|---|---|---|
| SHOP-01 | Tap Shop, second to last on the bar, without an account | Everything’s there to look at, with a button to create an account |
| SHOP-02 | Create an account and open it again | 0 coins |
| SHOP-03 | Tap each kind | Only those show |
| SHOP-60 | Tap each tier under Titles, then All | Only those, with one price for them all at the top |
| SHOP-61 | Tap All, then See all beside Avatars | Every avatar |
| SHOP-04 | Tap the question mark beside the coins | How to earn them |
| SHOP-05 | Use the phone’s back gesture | The shop, not Profile |
| SHOP-06 | Open an item you can’t afford | Says how much more you need, and can’t be bought |
| SHOP-07 | Swipe across its letters | Nothing is lit until then. They light up with a line joining them, then go back |
| SHOP-08 | Swipe to a letter and back | It’s let go of, as in a round |

### Earning coins

| Case | Do this | This should happen |
|---|---|---|
| SHOP-10 | Open the shop at level 24, having played before | Everyone starts from 0 |
| SHOP-11 | Win a round against Sam | +12 in the level box, and 12 in the shop: 10 for winning and 2 for three words |
| SHOP-12 | Look at Sam’s | 1 for one word, and 30 for each level he went up |

### Earning on your own

| Case | Do this | This should happen |
|---|---|---|
| SHOP-20 | Finish a Time challenge with no words | No coins |
| SHOP-21 | Finish one with three words, while Cloudflare can’t be reached | They’re kept, and arrive later |
| SHOP-22 | Play the daily and find two words | 16 more |

### Buying and using

| Case | Do this | This should happen |
|---|---|---|
| SHOP-30 | Open Wood with 1,400 coins | Buy for 200, leaving 1,200 |
| SHOP-31 | Buy it while Cloudflare can’t be reached | Says so, and nothing is spent |
| SHOP-32 | Buy it, then Use it | Use it, then Take it off. It’s in Customise, and not marked as new, as it’s been used |
| SHOP-33 | Buy and use Sunset and Snowfall | 400 left |
| SHOP-34 | Play with Sam and a TV | Sam and the TV see the name card in the lobby |
| SHOP-35 | Start the round | Only Ibrahim’s grid is wood |
| SHOP-36 | Reopen the app on another phone | Everything bought is there and in use |

### Lines and moving cards

| Case | Do this | This should happen |
|---|---|---|
| SHOP-50 | Tap Name cards, then Epic and Common | Every epic one moves, and no common one does |
| SHOP-51 | Open a win effect | A podium with you on top, and the effect over it |
| SHOP-52 | Open a line and swipe | The letters are joined with it |
| SHOP-57 | Open Lightning and swipe, then choose Still and swipe again | It changes shape by itself, then it doesn’t. The animated one is in a higher tier |
| SHOP-59 | Buy the still Dots, look at Animated, buy that too, then swap back | The rest of the price, and each can be used |
| SHOP-58 | Tap Lines, then each tier | Still and animated ones are apart, each in its own tier |
| SHOP-53 | Look for music, and come back owning some from before | None is sold, the coins are back, and the rest is still owned |
| SHOP-80 | Buy the Knights pack with one of them bought already | 20% off the rest, and all ten are theirs |
| SHOP-62 | Buy and use Inferno, Ghost, Thunderstruck and Rocket launch | All on |
| SHOP-54 | Buy and use Laser and Fish tank, then make a lobby with Sam | Sam sees the card move |
| SHOP-55 | Start the round | Only Ibrahim has the laser line |

### Shop sizes

| Case | Do this | This should happen |
|---|---|---|
| SHOP-40 | Open it on a small phone | Nothing runs off the side |

## Achievements

### What there is

| Case | Do this | This should happen |
|---|---|---|
| ACH-01 | Read the list | Twenty of each. Every reward is coins, or something different, in the right tier, that can’t be bought |

### Completing and claiming

| Case | Do this | This should happen |
|---|---|---|
| ACH-10 | Create an account after playing for a while | It says what they’ve completed already, and the button on Profile says how many to claim |
| ACH-11 | Tap Achievements | The ones to claim are first, and the reward is at the end of each |
| ACH-12 | Tap each tab | Twenty each, and twelve completed |
| ACH-13 | Tap Claim on Machine | The robot is theirs, with a button to use it |
| ACH-19 | Claim one that gives coins | The coins are added, once |
| ACH-14 | Tap the reward of one that isn’t completed, a win effect | It plays on the podium, and says how far they’ve got |
| ACH-15 | Use the back gesture | Profile, wearing the robot, with 10 left to claim |
| ACH-16 | Look at Avatars in Customise, then the shop | The robot is yours, but it isn’t for sale |
| ACH-20 | Claim a title, then tap Customise | It opens on Titles with the new one marked, and it’s on once they tap Use it |
| ACH-17 | Finish the 25th round | It says so, but only once the round’s over. Tapping it on a main page opens Achievements |
| ACH-18 | Sign in on another phone | The robot and the coins are claimed there too, and it isn’t told again about the others |

### Wearing the hard ones

| Case | Do this | This should happen |
|---|---|---|
| ACH-30 | Put on Grandmaster, Phoenix, Angel, Dragon’s cave, Flowering vine, Solid gold and Thunderstorm | All on |
| ACH-31 | Make a lobby with Sam and a TV | Both see all of it |
| ACH-32 | Play a round | Gold tiles and leaves along the line |
| ACH-33 | Go to Borders in Customise | The five from achievements are there. Taking Angel off goes back to the best from a level |

## Customise

### Everything you own

| Case | Do this | This should happen |
|---|---|---|
| CUST-01 | Get some things on another phone, then open Profile | Customise says how many are new |
| CUST-02 | Tap Customise | It opens on Avatars, with the new ones first and dots on the other kinds |
| CUST-10 | Open Borders, pick one and tap Use it | It shows at the top, then has the tick |
| CUST-11 | Open Titles, pick one and tap Use it | It shows at the top, then has the tick |
| CUST-12 | Open Name cards, pick one and tap Use it | It shows at the top, then has the tick |
| CUST-13 | Open Tiles, pick one and tap Use it | It shows at the top, then has the tick |
| CUST-14 | Open Lines, pick one and tap Use it | It shows at the top, then has the tick |
| CUST-15 | Open Win effects, pick one and tap Use it | It shows at the top, then has the tick |
| CUST-19 | Scroll down Avatars and pick one near the end | The picture at the top stays on the screen and changes |
| CUST-20 | Look at what’s saved | All of them are on |
| CUST-21 | Pick the still Rainbow and use it, then go back to Plain | The tick moves |
| CUST-22 | Open Home, then Profile again | Customise is closed and nothing is new |
| CUST-23 | Sign in on another phone | Nothing is marked as new there |

## Long lists

### Lots of friends

| Case | Do this | This should happen |
|---|---|---|
| LONG-01 | Open Friends with 16 friends who have all played | Neither box takes over the page. The leaderboard starts at 1st, with your row kept in view |
| LONG-02 | Scroll the friends box to the end | The last friend is there and works, and the page hasn’t moved |
| LONG-03 | Open the last friend’s stats and come back | The box is where it was |

### Only a few friends

| Case | Do this | This should happen |
|---|---|---|
| LONG-10 | Open Friends with 3 friends | The box is only as tall as it needs to be |

## Tablets

### A game on a tablet, turned over during it

| Case | Do this | This should happen |
|---|---|---|
| TAB-01 | Turn the tablet in the lobby | Upright, players are under the code. On its side, they’re beside it |
| TAB-02 | Find words with it on its side, then upright | The timer and everyone’s words are on the left of the grid, or around it upright. Swiping works both ways |
| TAB-03 | See the podium | 4th place and the shared words are beside the podium, with the buttons along the bottom, all on one screen |
| TAB-04 | Open the breakdown | Your words are on the left and everyone else’s on the right |

### A very big tablet

| Case | Do this | This should happen |
|---|---|---|
| TAB-07 | Play a Time challenge, turning it halfway | Everything has grown to fill the screen, and swiping still picks the right letters |

### The main pages at every size of tablet

| Case | Do this | This should happen |
|---|---|---|
| TAB-05 | Open every page on small and large tablets, both ways up | Nothing goes off the edge, and the bar names every page |
| TAB-06 | Turn phones on their side, and open it on folding phones and small tablets | Two columns whenever it’s wider than it’s tall, filling the screen, with nothing off the edge |
| TAB-08 | Play on a phone on its side | The whole grid is on the screen, and swiping picks the right letters |

## Steady count

### Steady on a phone

| Case | Do this | This should happen |
|---|---|---|
| STEADY-A1 | Watch the whole count | Columns climb a long way apart, and nothing else moves |
| STEADY-A2 | Watch the podium | The bars rise and nothing below them moves |

### Steady on a small phone

| Case | Do this | This should happen |
|---|---|---|
| STEADY-B1 | Watch the whole count | Columns climb a long way apart, and nothing else moves |
| STEADY-B2 | Watch the podium | The bars rise and nothing below them moves |

### Steady on a tablet upright

| Case | Do this | This should happen |
|---|---|---|
| STEADY-C1 | Watch the whole count | Columns climb a long way apart, and nothing else moves |
| STEADY-C2 | Watch the podium | The bars rise and nothing below them moves |

### Steady on a tablet on its side

| Case | Do this | This should happen |
|---|---|---|
| STEADY-D1 | Watch the whole count | Columns climb a long way apart, and nothing else moves |
| STEADY-D2 | Watch the podium | The bars rise and nothing below them moves |

### Steady on a TV

| Case | Do this | This should happen |
|---|---|---|
| STEADY-1 | Watch the TV count | The grid and the bar under it stay put |
| STEADY-2 | Watch the TV podium | Shared and unique words, with how many altogether underneath |

### How far apart the columns are

| Case | Do this | This should happen |
|---|---|---|
| STEADY-20 | Watch a count with one player far ahead | It’s plain from the first few words, and the unique number is after its word |
| STEADY-21 | Open Breakdown and tap the question mark | How scoring works |

### Steady when you level up

| Case | Do this | This should happen |
|---|---|---|
| STEADY-25 | Go up a level on the podium | The box is ready for what it’ll say, so the buttons don’t move |

### Avatars and borders on the bars

| Case | Do this | This should happen |
|---|---|---|
| STEADY-40 | See the podium | Each bar has a gap around the badge, as wide as its border, with the page showing through |
| STEADY-41 | The same count on a TV | The same |
| STEADY-42 | And its podium | The same |

### Tapping a title

| Case | Do this | This should happen |
|---|---|---|
| STEADY-30 | Tap your own title on Profile | The achievement it came from, and what it took |
| STEADY-31 | Tap a friend’s title in the lobby | The same |
| STEADY-32 | Tap a friend’s title from the shop, in the friends list | It says it’s from the shop, without opening their stats |
| STEADY-33 | Close it and tap the friend’s name | Their stats still open |

## Emails

### New accounts with an email

| Case | Do this | This should happen |
|---|---|---|
| MAIL-01 | Open Create account | Google, email, username and two passwords |
| MAIL-02 | Type something that isn’t an email | Says so |
| MAIL-03 | Make an account | A link is sent and the game is covered |
| MAIL-04 | Try to get past it: back, Escape and reopening | Still covered |
| MAIL-05 | Tap Send it again | Another is sent |
| MAIL-06 | Tap the link | The page moves on by itself and the stats are kept |
| MAIL-07 | Look at what other players can read | The email isn’t in it |
| MAIL-08 | Reopen | Not covered |
| MAIL-09 | Someone else uses the same email | Turned down |
| MAIL-10 | Someone else uses the same username | Turned down, and no account is made |
| MAIL-11 | Type the wrong email, then tap Use a different email | The link goes to the new one, and the old one is free again |
| MAIL-12 | Sign out and back in with the email | Straight in |

### Making an account is interrupted

| Case | Do this | This should happen |
|---|---|---|
| MAIL-20 | Make an account where the email exists but never got a username | It carries on from there |
| MAIL-21 | Sign out instead of waiting | Back to playing without an account |
| MAIL-22 | Sign in before confirming | Still has to confirm it |
| MAIL-23 | Sign in to one that never got a username | Asks for one |

### Google accounts

| Case | Do this | This should happen |
|---|---|---|
| MAIL-30 | Tap Continue with Google, then close its window | Nothing happens |
| MAIL-31 | Pick a Google account | Asks for a username only |
| MAIL-32 | Cancel | The unfinished account goes |
| MAIL-33 | Do it again and pick a username | Straight in with no email to confirm, and the stats are kept |
| MAIL-34 | Sign out and back in with Google | No username asked, and everything comes back |
| MAIL-35 | Delete the account | Google checks it’s them, with no password box |

### Changing an email

| Case | Do this | This should happen |
|---|---|---|
| SWAP-01 | Tap Change email in Profile | It shows the email now, and asks for the new one and the password |
| SWAP-02 | Send it empty, misspelt, the same, without a password and with the wrong one | Each says what’s wrong, and nothing is sent |
| SWAP-03 | Type the right password | A link goes to the new one. The old one still works, and the game isn’t covered |
| SWAP-04 | Close it and tap Change email again | It remembers the link that was sent |
| SWAP-05 | Tap the link | The panel says it’s changed, and they’re still signed in with everything the same |
| SWAP-06 | Ask to change it, close the app, tap the link and open the app again | It asks for the password, with the new email filled in |
| SWAP-07 | Ask to change it, then use a different email instead | The form again, and a link to the one after |

### Changing from a Google account

| Case | Do this | This should happen |
|---|---|---|
| SWAP-10 | Tap Change email | It says which Google account it is, and gives two choices |
| SWAP-11 | Tap Use a different Google account | It checks it’s them first |
| SWAP-12 | Close Google’s page, then pick the wrong one | It doesn’t go on |
| SWAP-13 | Pick the right one, then the same one again, then one with its own account | The next step, then each is turned down |
| SWAP-14 | Pick a new one before the script has been updated | It says it didn’t work, and nothing’s left behind |
| SWAP-15 | Pick it again | It’s swapped, and they’re still in the same account |
| SWAP-16 | Reopen, sign out, and sign in with the new one | The same account |
| SWAP-17 | Tap Use another email, with a short password | It asks for a longer one |
| SWAP-18 | Choose a longer one | A link is sent, and Google still works until it’s tapped |
| SWAP-19 | Tap the link | The new email is in use, and the Google account has gone |
| SWAP-20 | Tap Change email again | The ordinary form, with a password |

### Changing from Google on an account from before emails

| Case | Do this | This should happen |
|---|---|---|
| SWAP-21 | Use another email, close the app, tap the link and sign in with it | Everything’s the same, and the Google account has gone |

### Accounts from before emails

| Case | Do this | This should happen |
|---|---|---|
| MAIL-40 | Open the game | Covered until they add an email |
| MAIL-41 | Send it empty, misspelt and with the wrong password | Each says what’s wrong |
| MAIL-42 | Type a made-up email and the right password | Still covered until the link is tapped, even after reopening |
| MAIL-43 | Use a different email and tap its link | Straight back in with everything the same |
| MAIL-44 | Play on | New stats still save |
| MAIL-45 | Sign in with the old username | Says to use the email |

### Accounts from before emails, in other ways

| Case | Do this | This should happen |
|---|---|---|
| MAIL-50 | Close the game before tapping the link, then open it again | Only has to sign in with the new email |
| MAIL-51 | Type the password | Back in with everything the same |
| MAIL-52 | Look at their other phone | It asks them to sign in again |
| MAIL-53 | On a third, use a Google account that isn’t theirs | Turned down, and no stray account is left |
| MAIL-54 | Play without an account | Open, with the stats still on the phone |

### Accounts from before emails, with Google

| Case | Do this | This should happen |
|---|---|---|
| MAIL-60 | Tap Continue with Google with one that has its own account | Turned down |
| MAIL-61 | Pick their own | Straight in, without a password, with everything the same |
| MAIL-62 | Reopen, then sign out and in with Google, then with the username | Each works |

### When accounts can’t be checked

| Case | Do this | This should happen |
|---|---|---|
| MAIL-70 | Open the game with no internet | Not covered, as it can’t tell |
| MAIL-71 | Open it again with internet | Covered |
| MAIL-72 | Open it with no internet after that | Still covered |
| MAIL-73 | Play without an account | Never covered |

### Forgotten passwords

| Case | Do this | This should happen |
|---|---|---|
| MAIL-80 | Tap Forgot your password? and send the link | It goes to their email |
| MAIL-81 | Send one to an email with no account | Says the same, and sends nothing |
| MAIL-82 | Choose a new password and sign in with it | In, with the stats |

## Email links

### Links in emails

| Case | Do this | This should happen |
|---|---|---|
| LINK-01 | Tap the link that confirms an email | Says it’s confirmed, and the game moves on |
| LINK-02 | Tap it again | Says it’s run out |
| LINK-03 | Open the page with a bad link or none, or one that leads somewhere else | Nothing breaks, and the button only goes to Outworded |
| LINK-04 | Ask for a new password and open the link | Says whose it is and asks for it twice |
| LINK-05 | Type one that’s too short, two that differ, and one that’s too easy | Each says what’s wrong, and nothing’s changed or sent |
| LINK-06 | Try with no internet | Says so, and it can be tried again |
| LINK-07 | Save a good one | It’s changed, and the confirmation is asked for once |
| LINK-08 | Undo a change of email from the old address | It’s put back, and a link for a new password can be sent |

### Emails from the script, or from Firebase if it can’t

| Case | Do this | This should happen |
|---|---|---|
| LINK-30 | Make an account | The nice email is sent, and not Firebase’s as well |
| LINK-31 | Use a different email | The same |
| LINK-32 | Ask for a new password | The same |
| LINK-33 | Do each while the script isn’t working | Firebase’s plain ones are sent instead |

### Confirming that a password was changed

| Case | Do this | This should happen |
|---|---|---|
| LINK-10 | Make an account | Nothing is asked for, as it’s the first password |
| LINK-11 | Choose a new password from the email, then sign in with it | The script is asked, so it can send the email |
| LINK-12 | Sign in while the emails aren’t working | Still signed in |

### Confirming that an account was deleted

| Case | Do this | This should happen |
|---|---|---|
| LINK-20 | Try to delete it with the wrong password | Nothing is asked for |
| LINK-21 | Delete it | Asked for before it goes and again once it’s gone |
| LINK-22 | Delete one while the emails aren’t working | It’s still deleted |

## Big games

### How many can join

| Case | Do this | This should happen |
|---|---|---|
| BIG-00 | Make a lobby | It says 1 / 20 before anyone joins, and it’s read aloud in words |

### Twenty players and a TV

| Case | Do this | This should happen |
|---|---|---|
| BIG-01 | Fill a lobby with 20 | Two in a row, scrolling in their own box, with Start still on screen |
| BIG-02 | Scroll down, then wait | It stays where it was |
| BIG-03 | Open someone’s options | They all fit, across both columns |
| BIG-04 | A 21st tries to join | Sent home and told why. Nobody else is affected |
| BIG-05 | Someone leaves, and the 21st tries again | In this time |
| BIG-06 | Look at the TV | All 20 names fit |
| BIG-07 | Play a round | All 20 are on the TV |
| BIG-08 | Count the words | All 20 in order, with whole names |
| BIG-09 | See the podium | The rest are listed, and how many more |

### Eleven players on phones

| Case | Do this | This should happen |
|---|---|---|
| BIG-19 | Look at the lobby on a small phone and tablets | Start is on screen on all of them |
| BIG-20 | Start the count | The first five and you, and how many more |
| BIG-21 | Watch it | They’re in order, and nothing overlaps or moves the page |
| BIG-22 | Look at the winner’s phone | They’re in the list once |
| BIG-23 | See the podium | 4th to 7th and you, with a button for the rest |
| BIG-24 | Tap See all 11 | Everyone, scrolling in the same space with your row in view |
| BIG-25 | Tap Show less | Back to five |

### Nine players in teams

| Case | Do this | This should happen |
|---|---|---|
| BIG-30 | Switch to Teams | Two in a row inside each team |
| BIG-31 | Count the words | Still columns, as there are only two teams |
| BIG-32 | See the podium | Five of the nine players, and a button |

## Sharing

### The QR code

| Case | Do this | This should happen |
|---|---|---|
| QR-01 | Tap the QR button beside Invite friends | A big code, with the game code underneath |
| QR-02 | Look at a guest’s lobby | They have it too |

### Sharing the podium

| Case | Do this | This should happen |
|---|---|---|
| PIC-01 | Play a round | Share is on the podium and nowhere before it |
| PIC-02 | The winner taps Share | A picture of the podium and “I won”, with the address |
| PIC-03 | Someone else taps Share | It doesn’t say they won |
| PIC-04 | Tap Share on a phone that can’t send pictures | It sends the words and the address |
| PIC-05 | Tap Share on a computer | The picture, to save |
| PIC-06 | Open Breakdown | No Share there, as it’s on the podium |

### Sharing with a TV

| Case | Do this | This should happen |
|---|---|---|
| PIC-10 | Finish a round with the podium on the TV, and tap Share on the phone | The same picture |

## Connections

### A phone whose connection has died

| Case | Do this | This should happen |
|---|---|---|
| LINK-01 | The host’s connection dies for three minutes while they look at the podium, then they go back to the lobby | Everyone’s still there, and Start works |

### A phone that’s just been woken up

| Case | Do this | This should happen |
|---|---|---|
| LINK-02 | The screen goes off for five minutes, which cuts the connection, then comes back on | The other player’s back within seconds |

### Relays that not everyone can reach

| Case | Do this | This should happen |
|---|---|---|
| LINK-03 | Two phones with no relay in common | They can’t see each other |
| LINK-04 | A TV that can reach both joins | It passes messages on, so they see each other and can play |
| LINK-05 | The friend leaves | They go, and don’t come back |

### Music on a TV

| Case | Do this | This should happen |
|---|---|---|
| LINK-06 | The TV’s too busy to do anything for two seconds | The music was already written further ahead than that |
