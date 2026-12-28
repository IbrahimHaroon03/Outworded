# How Outworded is built

This page is the map. Read it first, then open the one file you need.

## The big picture

The game is a web page. Everything a phone needs is in **one file, `index.html`**, so a phone can never end up with half of an
old version and half of a new one, and it opens without a connection.

Nobody edits `index.html` by hand. It is **made from the small files in `src/`** by one command:

```
npm install        (first time only)
npm run build      (writes index.html and version.txt)
npm test           (plays the whole game through and compares it with the saved recordings)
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
| `defs/`, `fb.js`, `qr.js`, `sw.js`, `awake.mp4`, `tv/` | Loaded separately, only when needed |

## The layers in `src/js/`

Each layer may use the ones above it in this list. Lower ones are never needed by higher ones.

| Layer | Job | Knows about |
|---|---|---|
| `config.js` | Version number, addresses, fixed limits | nothing |
| `core/` | Pure rules: letters, words, points, settings, game codes | config |
| `state/` | What this phone remembers, and saving it | core |
| `net/` | Talking to the other phones: relays, messages, who is here, who is host | core, state |
| `game/` | Rounds, results, knockouts, teams, daily, time challenge, stats | core, state, net |
| `audio/` | Sound effects, music, vibration | state |
| `account/` | Sign in, saving stats online, friends (Firebase) | core, state, game |
| `ui/` | Drawing: one file per screen in `ui/screens/`, shared pieces beside it | everything above |
| `tv/` | The big screen, casting, and a phone's link to a TV | everything above |
| `main.js` | Starts everything, in order | everything |

Two things keep this tidy:

* **Nothing happens just because a file is loaded.** Files that listen for taps or timers have a `setUp…()` function, and
  `main.js` calls them in order. To see everything that starts when the app opens, read `main.js`.
* **Any part can ask for a redraw** with `draw()` from `ui/draw.js`, which looks at `state.view` and draws that screen. Screens
  sign up with it in `main.js`, so the rules never need to know how a screen looks.

## How a round travels through the app

1. The host taps Start: `game/startGame.js` decides which round is next and calls `beginRound()`.
2. `game/round.js` stores it as `state.activeRound` and tells the other phones (`net/room.js`).
3. Every other phone hears it (`net/heard.js`) and calls `beginRound()` too, with the same start time.
4. Each phone makes the same letters from the game code and round number (`core/grid.js`). Letters are never sent.
5. When time is up, `finishRound()` stores this phone's words, packs them small and sends them.
6. Every phone now has the same results, so each works out the same scores (`game/scoring.js`) and plays the same count
   (`game/countPlan.js`, drawn by `ui/screens/count.js` on phones and `tv/tvCount.js` on TVs).

## Things that must not change by accident

* **The saved data.** Phones already hold people's stats under the short names listed in `state/savedNames.js`. The code uses
  readable names; the names are swapped as data is saved and loaded.
* **The messages between phones.** The same idea: `net/messageNames.js`.
* **The board maker.** `makeBoard()` in `core/grid.js` must give the same letters for the same code on every phone.
* **The order of the CSS files.** Later rules win over earlier ones.
* **The page's `id` names.** The tests and the CSS use them.

## Changing something

| To change… | Look in… |
|---|---|
| Points for a word | `core/words.js` |
| When words count double | `game/scoring.js` |
| What a mode needs before it can start | `game/startGame.js` |
| Colours | `src/css/01-base.css`, and `ui/playerColours.js` for players |
| Text on a screen | the screen's file in `src/html/` or `ui/screens/` |
| A sound | `audio/effects.js` or `audio/tunes.js` |
| The speed of the count | `game/countPlan.js` |
| The TV's pages | `tv/` |

After any change: raise `VERSION` in `src/js/config.js`, run the build and the tests, then publish. Phones only play together
when they are on the same version, and they update themselves within a minute.
