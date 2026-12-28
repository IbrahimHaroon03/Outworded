# Outworded

A live multiplayer word-hunt game for phones. Everyone in a lobby gets the same letters and the same timer.

Modes: **Classic** (live with friends, unique words score double), **Knockouts** (live, lowest score each round is out), **Teams** (live, two to five teams) and **Time challenge** (solo, beat your high score). There is also a **Daily challenge**: one grid a day, the same for everyone.

Play: https://ibrahimharoon03.github.io/Outworded/

The game is one page, `index.html`, made from the files in `src/` by `npm run build`. Start with [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). What it should do, step by step, is in [tests/TEST-CASES.md](tests/TEST-CASES.md). `manifest.webmanifest`, `sw.js` and the icons let phones install it as an app and play Time challenge offline. Live play uses free public MQTT relays, so names and scores are not private.
Includes [MQTT.js](https://github.com/mqttjs/MQTT.js) (MIT). The word list is British English: [SCOWL](http://wordlist.aspell.net/) plus words from [word-list](https://github.com/sindresorhus/word-list) (MIT) that also appear in [WordNet](https://wordnet.princeton.edu/) or in [wordfreq](https://github.com/rspeer/wordfreq) usage data. See `WORDLIST-COPYRIGHT.txt`.

Definitions in `defs/` come from [WordNet 3.1](https://wordnet.princeton.edu/) (Princeton University) and Webster's Unabridged Dictionary of 1913 (public domain), with spellings changed to British English. Words missing from both are looked up on [Wiktionary](https://en.wiktionary.org/) (CC BY-SA) when tapped. The sounds and music are generated in code.

Accounts, saved stats and the daily leaderboard use Firebase. `fb.js` is the bundled [Firebase JS SDK](https://github.com/firebase/firebase-js-sdk) (Apache 2.0). The settings in `src/js/config.js` are public by design; access is controlled by `firestore.rules`, which has to be pasted into the Firebase console whenever it changes.
