// Keeps the TV's screen on. TVs turn it off, or go back to their own screen, when no video is playing, even with music on. So a
// silent, plain video plays behind the game the whole time.
import { FOLDER_URL } from '../config.js';
import { IS_CAST } from '../device.js';
import { setVideoClock } from './tvReport.js';

// Some Cast devices only let one thing use the speaker, and even a silent sound track would hush the game, so theirs has none.
export const AWAKE_VIDEO_URL = `${FOLDER_URL}${IS_CAST ? 'awake-cast' : 'awake'}.mp4`;
let video = null;

export function awakeVideo() {
  if (video) return video;
  video = document.createElement('video');
  Object.assign(video, { id: 'awk', loop: true, playsInline: true });
  video.setAttribute('aria-hidden', 'true');
  document.body.prepend(video);
  setVideoClock(() => (video.paused ? '-' : Math.round(video.currentTime)));
  return video;
}

/** In a TV's own browser the video starts muted, which is always allowed, and is unmuted once someone presses OK on the remote.
 * Chromecasts open it through Google's player instead (castReceiver.js). */
export async function stayAwake(wasPressed) {
  if (IS_CAST) return;
  const player = awakeVideo();
  if (!player.src) { player.muted = true; player.src = AWAKE_VIDEO_URL; }
  if (wasPressed) player.muted = false;
  if (player.paused || wasPressed) {
    player.play().catch(() => { if (wasPressed) { player.muted = true; player.play().catch(() => {}); } });
  }
  try { await navigator.wakeLock?.request('screen'); } catch {}
}
