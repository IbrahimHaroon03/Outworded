# Outworded

A live multiplayer word-hunt game for phones. Everyone in a lobby gets the same letters and the same timer.

Modes: **Default** (live with friends, unique words score double), **Knockouts** (live, lowest score each round is out) and **Time challenge** (solo, beat your high score).

Play: https://ibrahimharoon03.github.io/Outworded/

The game is in `index.html`. `manifest.webmanifest`, `sw.js` and the icons let phones install it as an app and play Time challenge offline. Live play uses free public MQTT relays, so names and scores are not private.
Includes [MQTT.js](https://github.com/mqttjs/MQTT.js) (MIT). The word list is British English: [SCOWL](http://wordlist.aspell.net/) plus words from [word-list](https://github.com/sindresorhus/word-list) (MIT) that also appear in [WordNet](https://wordnet.princeton.edu/) or in [wordfreq](https://github.com/rspeer/wordfreq) usage data. See `WORDLIST-COPYRIGHT.txt`.
