// "Show on TV" in a phone's lobby: casting, joining a TV by its code, and stopping.
import { GAME_TOPIC, TV_TOPIC } from '../config.js';
import { IS_TV } from '../device.js';
import { room } from '../net/room.js';
import { currentTv, dropTvs, lastTv } from '../net/tvLink.js';
import { redraw } from '../state/redraw.js';
import { state } from '../state/store.js';
import { $ } from '../ui/dom.js';
import { canCast, castNote, lastCast, prepareCasting, setCastMessage, setUpCastButton, stopCasting } from './castSender.js';

const SEND_EVERY = 1000; const MOST_TRIES = 9;
let sendTimer = 0;

/** Shows the drop-down, or "Showing on TV" while one is. */
export function drawShowOnTv() {
  if (IS_TV) return;
  prepareCasting(drawShowOnTv);
  const tv = currentTv();
  noticeTv(tv);
  $('castb').hidden = !canCast();
  $('castx').textContent = castNote();
  $('tvd').hidden = !!tv;
  $('tvon').hidden = !tv;
  if (!tv) return;
  stopSending();
  $('tvmsg').textContent = '';
  setCastMessage('');
  $('tvd').open = false;
  $('tvc').value = '';
}

/** Remembers the TV that's on. If it goes without being asked to, says so, with details that help work out why. */
function noticeTv(tv) {
  const before = lastTv.current;
  if (tv) {
    if (!before) lastCast.ending = '';
    lastTv.current = { code: state.code, details: tv.details, why: '', since: before?.code === state.code ? before.since : Date.now() };
  } else if (before && room) {
    lastTv.current = null;
    if (before.code !== state.code) return;
    const seconds = Math.round((Date.now() - before.since) / 1000); const details = [before.why, lastCast.ending, before.details].filter(Boolean).join(', ');
    setCastMessage(`The TV stopped after ${Math.trunc(seconds / 60)} min ${seconds % 60} s. You can cast again. (${details})`);
    $('tvd').open = true;
  }
}

function stopSending() {
  clearInterval(sendTimer);
  $('tvj').disabled = false;
  $('tvj').textContent = 'Join';
}

/** Sends the game code to the TV showing this code, a few times, until it joins. */
function joinTv(event) {
  event.preventDefault();
  const tvCode = $('tvc').value.trim();
  if (!/^\d{4}$/.test(tvCode)) { $('tvmsg').textContent = 'The TV code is 4 numbers.'; return; }
  $('tvc').blur();
  $('tvmsg').textContent = '';
  $('tvj').disabled = true;
  $('tvj').textContent = 'Joining…';
  clearInterval(sendTimer);
  let tries = 0;
  const send = () => {
    if (tries++ < MOST_TRIES && state.view === 'lobby') { room?.sendTo(TV_TOPIC + tvCode, { id: state.playerId, join: state.code }); return; }
    stopSending();
    if (state.view === 'lobby') $('tvmsg').textContent = 'No TV is showing that code. Check it and try again.';
  };
  send();
  sendTimer = setInterval(send, SEND_EVERY);
}

/** Tells every TV to stop, a few times to be sure. */
function stopTvs() {
  stopCasting();
  const topic = GAME_TOPIC + state.code; const ids = dropTvs();
  const tellThem = () => { for (const id of ids) room?.sendTo(topic, { stop: id }); };
  tellThem();
  let times = 0;
  const timer = setInterval(() => { tellThem(); if (++times > 2) clearInterval(timer); }, 500);
  redraw();
}

export function setUpShowOnTv() {
  setUpCastButton();
  $('tvf').onsubmit = joinTv;
  $('tvc').oninput = () => {
    $('tvc').value = $('tvc').value.replace(/\D/g, '');
    $('tvmsg').textContent = '';
  };
  $('tvstop').onclick = stopTvs;
}
