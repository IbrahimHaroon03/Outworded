// The Chromecast's side of casting. The phone sends the game code straight to this page, so there's no TV code.
// Closing the game closes the page.
import { CAST_CHANNEL } from '../config.js';
import { isAudioRunning, unlockAudio } from '../audio/player.js';
import { readGameCode } from '../core/settings.js';
import { disconnectTv } from './tvPage.js';
import { loadScript } from './loadScript.js';
import { AWAKE_VIDEO_URL, awakeVideo } from './stayAwake.js';
import { addNote, reportToPhones, setStopReason } from './tvReport.js';

const GOOGLE_SCRIPT = 'https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js';
const KEEP_AWAKE_EVERY = 20000; const TRY_SOUND_EVERY = 2000; const IDLE_LIMIT = 3600;                       // milliseconds, seconds
let receiver = null;
const short = (problem, length) => String(problem?.message || problem?.type || problem).slice(0, length);

/** @param {(code: string) => void} join */
export async function startCastReceiver(join) {
  try {
    await loadScript(GOOGLE_SCRIPT);
    const Google = cast.framework; const { system } = Google; const options = new Google.CastReceiverOptions();
    receiver = Google.CastReceiverContext.getInstance();
    receiver.addCustomMessageListener(CAST_CHANNEL, ({ data }) => {
      let message = data;
      if (typeof message === 'string') try { message = JSON.parse(message); } catch {}
      const code = readGameCode(message?.code);
      if (code) join(code);
    });
    Object.assign(options, {
      disableIdleTimeout: true,
      maxInactivity: IDLE_LIMIT,
      skipPlayersLoad: true,
      mediaElement: awakeVideo(),
      customNamespaces: { [CAST_CHANNEL]: system.MessageType.JSON },
    });
    receiver.addEventListener(system.EventType.SENDER_DISCONNECTED, ({ reason }) => addNote(`d:${reason}`));
    receiver.addEventListener(system.EventType.SHUTDOWN, () => { setStopReason('shutdown', true); reportToPhones(); disconnectTv(); });
    receiver.start(options);
    keepAwake();
    setInterval(keepAwake, KEEP_AWAKE_EVERY);
    setInterval(() => { if (!isAudioRunning()) unlockAudio(); }, TRY_SOUND_EVERY);
  } catch (problem) {
    addNote(`c:${short(problem, 60)}`);
    console.error(problem);
  }
}

/** Opens the silent video through Google's player, so the TV knows something is playing. If that fails, plays it directly. */
function keepAwake() {
  const video = awakeVideo();
  if (!video.paused && !video.error && video.currentTime > 0) return;
  const playDirectly = problem => {
    addNote(`l:${short(problem, 40)}`);
    if (!video.paused) return;
    video.src = AWAKE_VIDEO_URL;
    video.play().catch(({ name }) => addNote(`v:${String(name).slice(0, 20)}`));
  };
  try {
    const { messages } = cast.framework; const request = new messages.LoadRequestData(); const media = new messages.MediaInformation();
    media.contentId = media.contentUrl = AWAKE_VIDEO_URL;
    media.contentType = 'video/mp4';
    media.streamType = messages.StreamType.BUFFERED;
    media.metadata = new messages.GenericMediaMetadata();
    media.metadata.title = 'Outworded';
    Object.assign(request, { autoplay: true, requestId: 0, media });
    Promise.resolve(receiver.getPlayerManager().load(request)).catch(playDirectly);
  } catch (problem) {
    addNote(`l:${short(problem, 40)}`);
  }
}

export function closeCastPage() { if (receiver) receiver.stop(); else window.close(); }
