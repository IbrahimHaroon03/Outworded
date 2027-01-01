# How Outworded is built

This page is the map. Read it first, then open the one file you need.

## The big picture

The game is a web page. Everything a phone needs is in **one file, `index.html`**, so a phone can never end up with half of an
old version and half of a new one, and it opens without a connection.

Nobody edits `index.html` by hand. It is **made from the small files in `src/`** by one command:

```
npm install        (first time only)
npm run build      (writes index.html and version.txt)
npm test           (plays the whole game through and checks every step)
npm run format     (tidies the layout of the code)
```

GitHub Pages then serves the files in the top folder exactly as they are.

## The folders

| Folder | What is in it |
|---|---|
| `src/html/` | The page itself, one file per screen |
| `src/css/` | How it looks, one file per screen, joined in the order listed in `build/build.mjs` |
| `src/js/` | How it behaves (see below) |
| `src/data/` | The word list |
| `src/vendor/` | Other people's code: the message relay library (MQTT.js) |
| `build/` | The script that joins it all into `index.html` |
| `tests/` | The automatic tests, and `TEST-CASES.md`, the list of everything the app should do |
| `pics/` | The avatars and borders, as small pictures. `art/` has the drawings they're made from |
| `link-picture.jpg` | What chats show with a link to the game. `art/generators/link-picture.mjs` draws it |
| `defs/`, `fb.js`, `qr.js`, `sw.js`, `awake.mp4`, `awake-cast.mp4`, `tv/` | Loaded separately, only when needed |

## The layers in `src/js/`

Each layer may use the ones above it in this list, down to `account/`, and none of those ever reach down into `ui/`, `tv/` or
`app/`. Those last three work together, as a button on a screen has to be able to start a round.

| Layer | Job | Knows about |
|---|---|---|
| `config.js`, `device.js` | Version number, addresses, fixed limits, and whether this is a phone or a TV | nothing |
| `core/` | Pure rules: letters, words, points, settings, game codes | config |
| `state/` | What this phone remembers, saving it, and looking up which round is which | core |
| `net/` | Talking to the other phones: relays, messages, who is here, who is host | core, state |
| `game/` | Scoring, knockouts, teams, the count's timing, daily, high scores, stats | core, state, net |
| `audio/` | Sound effects, music, vibration | state, net, game |
| `account/` | Sign in, saving stats online, friends, the leaderboard (Firebase) | core, state, game |
| `ui/` | Drawing on phones: one file per screen in `ui/screens/`, shared pieces beside it | everything above |
| `tv/` | The big screen, casting, and a phone's link to a TV | everything above |
| `app/` | What happens: starting and finishing rounds, moving between pages, reacting to other phones | everything |
| `main.js` | Starts everything, in order | everything |

Two things keep this tidy:

* **Nothing happens just because a file is loaded.** Files that listen for taps or timers have a `setUp…()` function, and
  `main.js` calls them in order. To see everything that starts when the app opens, read `main.js`.
* **Any part can ask for a redraw** with `redraw()` from `state/redraw.js`. It ends up in `app/draw.js`, which looks at
  `state.view` and draws that screen, so the rules never need to know how a screen looks.

## How a round travels through the app

1. The host taps Start: `startGame()` in `app/round.js` works out which round is next and calls `beginRound()`.
2. `beginRound()` stores it as `state.activeRound` and tells the other phones (`net/room.js`).
3. Every other phone hears it (`app/heard.js`) and calls `beginRound()` too, with the same start time.
4. Each phone makes the same letters from the game code and round number (`core/grid.js`). Letters are never sent.
5. When time is up, `finishRound()` stores this phone's words, packs them small and sends them.
6. Every phone now has the same results, so each works out the same scores (`game/scoring.js`) and plays the same count
   (`game/count.js`, drawn by `ui/screens/count.js` on phones and `tv/tvCount.js` on TVs).

## Things that must not change by accident

* **The saved data.** Phones already hold people's stats under the short names listed in `state/savedNames.js`. The code uses
  readable names; the names are swapped as data is saved and loaded.
* **The messages between phones.** The same idea: `net/messages.js`.
* **The board maker.** `makeBoard()` in `core/grid.js` must give the same letters for the same code on every phone.
* **The order of the CSS files.** Later rules win over earlier ones.
* **The page's `id` names.** The tests and the CSS use them.

## Changing something

| To change… | Look in… |
|---|---|
| Points for a word | `core/words.js` |
| When words count double | `game/scoring.js` |
| What a mode needs before it can start, and the words on Start | `game/startRules.js` |
| Colours | `src/css/01-base.css`, and `ui/playerColours.js` for players |
| What the back gesture does | `goBack()` in `app/backGesture.js` |
| Text on a screen | the screen's file in `src/html/` or `ui/screens/` |
| A sound or the music | `audio/effects.js` or `audio/tunes.js` |
| The speed of the count | `game/count.js` |
| The TV's pages | `tv/` |
| The shop: items, each one's tier, and what earns coins | `core/shopItems.js` |
| The tiers: their prices, and what puts something in each | `core/tiers.js` and `docs/TIERS.md` |
| The shop's page, the panel for one thing, and the pictures in both | `ui/screens/shop.js`, `ui/itemPanel.js`, `ui/itemPictures.js`, `ui/tryItem.js`, `ui/shopArt.js` and `14-shop.css` |
| Achievements: what there is, and how far along someone is | `core/achievements.js` and `game/achievements.js` |
| Achievements: the page and the message | `ui/screens/achievements.js` and `18-achievements.css` |
| Avatar packs | `ui/packs.js` and `22-packs-and-titles.css`, with what's in each in `core/shopItems.js` |
| How most of the newer tiles, titles, name cards and avatars look | `19-new-in-the-shop.css` and `20-tiers.css` |
| How things from achievements look | `17-rewards.css` and `21-more-rewards.css`, and `ui/movingAvatars.js` for avatars that move |
| Coins on this phone, and the rules for them on Cloudflare | `account/coins.js`, `cloudflare/ledger.js` and `cloudflare/wallet.js` |
| Lines from the shop | `ui/lines.js` |
| Name cards that move | `wearCard` in `ui/shopArt.js`, and `15-moving-cards.css` |
| Win effects | `ui/winEffects.js` and `ui/confetti.js` |
| Borders that move | `ui/movingBorders.js`, `16-moving-borders.css` and the layers in `pics/` |
| Titles | `TITLES` in `core/shopItems.js`, and `titleTag` in `ui/playerColours.js` |
| Swiping between the main pages, with two side by side | `app/swipePages.js` and `beside` in `ui/glide.js` |
| Whether friends are online | `net/presence.js` and `ui/friendStatus.js` |
| Notifications: this phone's side, the switches, and tapping one | `account/notifications.js`, `ui/notificationSettings.js`, `app/opened.js` and the end of `sw.js` |
| Notifications: the program on Cloudflare that sends them, and its test | `cloudflare/` and `wrangler.jsonc` |
| Inviting friends: how invites travel, what happens, and the two panels | `net/inviteLink.js`, `app/invites.js` and `ui/invites.js` |
| Avatars, borders, what level unlocks each, and how much XP a level takes | `core/looks.js` |
| Avatars, borders and everything else someone owns: Customise, and the box after a round | `ui/screens/customise.js` and `ui/levelCard.js` |
| Sharing: the pictures, and the buttons that send them | `ui/resultPicture.js`, `ui/shareResult.js` and `ui/share.js` |
| The lobby's QR code | `ui/qrPanel.js` and `ui/qrPicture.js` |
| Taunts: the ready-made lines, and what's allowed in lines and names | `core/taunts.js` and `core/badWords.js` |
| Taunts: the bar, the panel and how they appear | `ui/taunting.js`, `ui/tauntSheet.js` and `ui/showTaunt.js` |

## The tests

The tests play the game in a sealed world with its own clock, fixed chance, pretend relays and a pretend Firebase, so the same
actions always give exactly the same result. They write down everything: the page, where things are, sounds, vibrations, messages
and saved data.

| Command | What it does |
|---|---|
| `node tests/run.mjs --app <folder> --out <folder>` | Plays every case in `tests/cases/` and records it |
| `node tests/compare.mjs <recording> <recording>` | Lists every difference between two recordings |
| `node tests/compare-page.mjs <folder> <folder>` | Compares the styles, elements and word list of two copies |
| `node tests/compare-rules.mjs <version 67> <new>` | Asks both versions' rules thousands of made-up questions |
| `COVERAGE=1 node tests/run.mjs --app <--readable build>` | Lists code that no test reaches |

To change how something works without breaking anything else: record before, make the change, record after, and compare. Only what
you meant to change should be on the list.

Version 67, from before the code was split up, is kept on the branch `saved-version-67`.

## Publishing

After any change: raise `VERSION` in `src/js/config.js`, run the build and the tests, then publish. Phones only play together
when they are on the same version, and they update themselves within a minute.
