// The counting speed slider, in the settings on the home page and in the lobby. It's the same for everyone, so all the phones and
// the TV finish counting together.
import { changeLobbySetting } from '../net/host.js';
import { nextSettings } from '../state/roundInfo.js';
import { save, state } from '../state/store.js';

const NAMES = ['', 'Slowest', 'Slow', 'Normal', 'Fast', 'Fastest'];
const CONTENT =
  '<div>Counting speed<small></small></div><input type="range" min="1" max="5" step="1" aria-label="Counting speed">';
let isMoving = false; // so news from another phone doesn't pull it out from under a finger

const isInLobby = row => !!row.closest('#lobby');

export function setUpCountSpeed() {
  for (const row of document.querySelectorAll('.cs1')) {
    row.innerHTML = CONTENT;
    const slider = row.lastChild;
    slider.oninput = () => {
      isMoving = true;
      show(row, +slider.value);
    };
    slider.onchange = () => {
      isMoving = false;
      const speed = +slider.value;
      if (isInLobby(row)) {
        changeLobbySetting('countSpeed', speed);
      } else {
        state.settings.countSpeed = speed;
        save();
      }
      show(row, speed);
    };
  }
}

export function showCountSpeed() {
  if (isMoving) return;
  for (const row of document.querySelectorAll('.cs1')) {
    show(row, isInLobby(row) ? nextSettings().countSpeed : state.settings.countSpeed);
  }
}

function show(row, speed) {
  const slider = row.lastChild;
  slider.value = speed;
  slider.style.setProperty('--v', `${((speed - 1) / 4) * 100}%`);
  slider.setAttribute('aria-valuetext', NAMES[speed]);
  row.querySelector('small').textContent = NAMES[speed];
}
