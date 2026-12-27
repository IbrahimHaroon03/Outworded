# Letter Rattle

A live multiplayer word-hunt game for phones. Everyone in a lobby gets the same letters and the same timer.

Modes: **Default** (live with friends, unique words score double), **Knockouts** (live, lowest score each round is out) and **Time challenge** (solo, beat your high score).

Play: https://ibrahimharoon03.github.io/letter-rattle/

Everything is in `index.html`. Live play uses free public MQTT relays, so names and scores are not private.
Includes [MQTT.js](https://github.com/mqttjs/MQTT.js) (MIT) and a word list from [word-list](https://github.com/sindresorhus/word-list) (MIT).
