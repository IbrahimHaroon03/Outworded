// Runs inside the page before the game does. It swaps everything unpredictable (time, chance, sound, network) for a version the
// test controls and can write down, so the same actions always give exactly the same result.
({ seed, start, storage, relays, options }) => {
  const log = (window.__log = []);
  const note = (kind, ...data) => log.push([kind, ...data]);

  // ----- chance -----
  let s = seed >>> 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  Math.random = rand;
  let c = (seed * 7919) >>> 0;
  Crypto.prototype.getRandomValues = function (a) {
    for (let i = 0; i < a.length; i++) {
      c = (Math.imul(c, 1664525) + 1013904223) >>> 0;
      a[i] = c ^ (c >>> 13);
    }
    return a;
  };

  // ----- time -----
  const RealDate = Date,
    realTimeout = setTimeout.bind(window),
    channel = new MessageChannel(),
    waiting = [];
  channel.port1.onmessage = () => waiting.shift()?.();
  const breathe = () =>
    new Promise(r => {
      waiting.push(r);
      channel.port2.postMessage(0);
    });
  let now = start,
    id = 1;
  try {
    now = Math.max(start, +sessionStorage.getItem('stub-now') || 0);
  } catch {} // carries on from here if the page is opened again
  const timers = new Map();
  class FakeDate extends RealDate {
    constructor(...a) {
      a.length ? super(...a) : super(now);
    }
    static now() {
      return now;
    }
  }
  window.Date = FakeDate;
  const opened = now;
  performance.now = () => now - opened;
  const add = (fn, ms, every, args) => {
    timers.set(id, { at: now + Math.max(every ? 1 : 0, +ms || 0), fn, every: every ? Math.max(1, +ms) : 0, args, id });
    return id++;
  };
  window.setTimeout = (fn, ms, ...a) => add(fn, ms, false, a);
  window.setInterval = (fn, ms, ...a) => add(fn, ms, true, a);
  window.clearTimeout = window.clearInterval = i => {
    timers.delete(i);
  };
  window.requestAnimationFrame = fn => add(() => fn(now - opened), 16 - ((now - opened) % 16), false, []);
  window.cancelAnimationFrame = i => {
    timers.delete(i);
  };
  let busy = 0;
  const realFetch = window.fetch.bind(window);
  window.fetch = async (...a) => {
    note('fetch', String(a[0]).replace(/\?t=\d+/, '?t'));
    busy++;
    try {
      const r = await realFetch(...a),
        body = await r.clone().arrayBuffer();
      return new Response(r.status === 204 ? null : body, { status: r.status, headers: r.headers });
    } finally {
      busy--;
    }
  };
  window.__busy = d => {
    busy += d;
  };
  // Anything that slides is taken to have finished by the time the test looks.
  const animations = new Set();
  window.__settle = async () => {
    for (let i = 0; i < 4; i++) await breathe();
    for (const a of animations) {
      animations.delete(a);
      a.onfinish?.();
    }
    while (busy) await new Promise(r => realTimeout(r, 2));
    for (let i = 0; i < 4; i++) await breathe();
  };
  window.__advance = async ms => {
    const end = now + ms;
    for (;;) {
      let next = null;
      for (const t of timers.values())
        if (t.at <= end && (!next || t.at < next.at || (t.at === next.at && t.id < next.id))) next = t;
      if (!next) break;
      now = Math.max(now, next.at);
      if (next.every) next.at = now + next.every;
      else timers.delete(next.id);
      try {
        next.fn(...next.args);
      } catch (e) {
        note('error', String(e));
        console.error(e);
      }
      await breathe();
      while (busy) {
        await new Promise(r => realTimeout(r, 2));
        await breathe();
      }
    }
    now = end;
    try {
      sessionStorage.setItem('stub-now', now);
    } catch {}
    await breathe();
    return window.__out.splice(0);
  };

  // ----- the other phones: messages wait in __out until the test passes them on -----
  window.__out = [];
  const clients = [];
  const fakeMqtt = {
    connect(url) {
      const on = {},
        topics = new Set();
      const c = {
        url,
        connected: false,
        dead: false,
        topics,
        on(name, fn) {
          (on[name] ||= []).push(fn);
          return c;
        },
        fire(name, ...a) {
          for (const f of on[name] || []) f(...a);
        },
        subscribe(t, cb) {
          topics.add(t);
          setTimeout(() => cb?.(), 5);
        },
        publish(t, m) {
          if (c.connected && !c.isDeaf) window.__out.push([t, String(m), url]);
        },
        reconnect() {
          if (!c.dead && !c.connected && !window.__offline) open();
        },
        end() {
          c.dead = true;
          c.connected = false;
        },
      };
      const open = () =>
        setTimeout(() => {
          if (c.dead || c.connected) return;
          c.isDeaf = false;
          if (window.__offline) {
            open2();
            return;
          }
          c.connected = true;
          c.fire('connect');
        }, 40);
      const open2 = () => setTimeout(open, 2500);
      clients.push(c);
      note('relay', url);
      open();
      return c;
    },
  };
  Object.defineProperty(window, 'mqtt', { get: () => fakeMqtt, set() {}, configurable: false });
  window.__deliver = async list => {
    for (const [t, m, url] of list)
      for (const c of clients)
        if (c.connected && !c.isDeaf && (!url || c.url === url) && c.topics.has(t)) {
          c.fire('message', t, { length: m.length, toString: () => m });
          await breathe();
        }
  };
  // The connections look fine but nothing gets through, as after a phone's been asleep
  window.__goDeaf = () => {
    for (const c of clients) c.isDeaf = true;
  };
  window.__setOffline = off => {
    window.__offline = off;
    if (off)
      for (const c of clients)
        if (c.connected) {
          c.connected = false;
          c.fire('close');
          const again = () =>
            setTimeout(() => {
              if (c.dead) return;
              if (window.__offline) again();
              else c.reconnect();
            }, 2500);
          again();
        }
  };
  window.RELAYS = relays;

  // ----- sound: every note is written down instead of played -----
  const r4 = x => (typeof x === 'number' ? Math.round(x * 1e4) / 1e4 : x);
  let ctx = 0;
  class Param {
    constructor(v) {
      this._v = v;
      this.calls = [];
    }
    get value() {
      return this._v;
    }
    set value(v) {
      this._v = v;
      this.calls.push(['=', r4(v)]);
    }
  }
  for (const m of [
    'setValueAtTime',
    'linearRampToValueAtTime',
    'exponentialRampToValueAtTime',
    'setTargetAtTime',
    'cancelScheduledValues',
  ])
    Param.prototype[m] = function (...a) {
      this.calls.push([m.slice(0, 6), ...a.map(r4)]);
      if (this.live) note('volume', m, ...a.map(r4));
      return this;
    };
  class AudioThing {
    constructor(k) {
      this.kind = k;
    }
    disconnect() {}
    connect(o) {
      this.to = o;
      return o;
    }
    chain() {
      const o = [];
      for (let n = this; n; n = n.to) {
        o.push([
          n.kind,
          n.type,
          n.frequency?.calls,
          n.gain && !n.gain.live ? n.gain.calls : n.gain ? 'out' : undefined,
        ]);
        if (n.gain?.live) break;
      }
      return o;
    }
  }
  window.AudioContext = window.webkitAudioContext = class {
    constructor() {
      this.state = 'suspended';
      this.sampleRate = 8000;
      this.destination = new AudioThing('speaker');
      this.t0 = now;
      this.gains = 0;
      note('audio on');
      window.__audio = this;
    }
    get currentTime() {
      return (now - this.t0) / 1000;
    }
    resume() {
      if (this.state !== 'running') {
        this.state = 'running';
        note('resume');
        this.onstatechange?.();
      }
      return Promise.resolve();
    }
    close() {
      this.state = 'closed';
      note('close');
      return Promise.resolve();
    }
    suspend() {
      this.state = 'suspended';
      note('suspend');
      this.onstatechange?.();
      return Promise.resolve();
    }
    createOscillator() {
      const n = new AudioThing('osc');
      n.frequency = new Param(440);
      n.start = t => note('tone', r4(t), n.chain());
      n.stop = () => {};
      return n;
    }
    createGain() {
      const n = new AudioThing('gain');
      n.gain = new Param(1);
      if (this.gains++ < 2) n.gain.live = true;
      return n;
    }
    createDynamicsCompressor() {
      return new AudioThing('comp');
    }
    createBiquadFilter() {
      const n = new AudioThing('filter');
      n.frequency = new Param(350);
      return n;
    }
    createBuffer(a, b, sampleRate) {
      return { length: b, sampleRate, getChannelData: () => new Float32Array(b) };
    }
    createBufferSource() {
      const n = new AudioThing('noise');
      n.start = t => note('noise', r4(t), n.chain());
      n.stop = () => {};
      return n;
    }
  };

  // The tests' clock can't hurry anything that runs in the background.
  delete window.Worker;

  // ----- things a phone does -----
  if (options.vibrate !== false)
    navigator.vibrate = x => {
      note('buzz', x);
      return true;
    };
  else delete Navigator.prototype.vibrate;
  if (options.share)
    navigator.share = async x => {
      note('share', x);
      if (options.share === 'cancel') throw Object.assign(new Error('no'), { name: 'AbortError' });
    };
  Object.defineProperty(navigator, 'clipboard', {
    value: {
      writeText: async t => {
        if (options.noClipboard) throw new Error('blocked');
        note('copy', t);
        navigator.clipboard.last = t;
      },
    },
    configurable: true,
  });
  Element.prototype.animate = function (frames, opts) {
    note('animate', this.className || this.id, frames, opts);
    const a = { cancel: () => animations.delete(a), onfinish: null };
    animations.add(a);
    return a;
  };
  Element.prototype.getAnimations = () => [];
  const realScroll = window.scrollTo.bind(window);
  window.scrollTo = (...a) => {
    note('scrollTo', ...a.map(x => (typeof x === 'object' ? x : Math.round(x))));
    typeof a[0] === 'object' ? realScroll({ ...a[0], behavior: 'auto' }) : realScroll(...a);
  };
  HTMLMediaElement.prototype.play = function () {
    note('video', this.src.split('/').pop(), this.muted);
    return Promise.resolve();
  };
  window.EMAILS_URL = options.emails ? 'https://emails.test/' : '';
  window.PUSH_URL = '';
  if (options.push) {
    const answers = { permission: options.push.permission || 'default' };
    window.PUSH_URL = 'https://push.test/';
    window.PushManager = function () {};
    window.Notification = {
      get permission() {
        return answers.permission;
      },
      requestPermission: async () => (answers.permission = options.push.answer || 'granted'),
    };
  }
  navigator.serviceWorker &&
    Object.defineProperty(navigator, 'serviceWorker', {
      value: {
        register: async u => {
          note('worker', u);
        },
        addEventListener: (what, then) => {
          if (what === 'message') window.__tapNotification = open => then({ data: { open } });
        },
        ready: Promise.resolve({
          pushManager: {
            getSubscription: async () => window.__subscription || null,
            subscribe: async ({ applicationServerKey }) => {
              const endpoint = `https://fcm.googleapis.com/${options.push?.phone}`;
              const about = { endpoint, keys: { p256dh: applicationServerKey, auth: 'secret' } };
              const unsubscribe = async () => {
                window.__subscription = null;
              };
              return (window.__subscription = { endpoint, toJSON: () => about, unsubscribe });
            },
          },
        }),
      },
      configurable: true,
    });
  Object.defineProperty(performance, 'memory', { get: () => ({ usedJSHeapSize: 20 << 20 }), configurable: true });
  Element.prototype.requestFullscreen = async () => {
    note('fullscreen');
  };
  if (navigator.wakeLock)
    navigator.wakeLock.request = async x => {
      note('stay awake', x);
    };
  window.__hide = hidden => {
    Object.defineProperty(document, 'hidden', { get: () => hidden, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  };

  if (
    storage &&
    location.protocol.startsWith('http') &&
    !localStorage.getItem('rattle') &&
    !sessionStorage.getItem('seeded')
  ) {
    localStorage.setItem('rattle', JSON.stringify(storage));
  }
  try {
    sessionStorage.setItem('seeded', '1');
  } catch {}

  // Slides and fades run on the real clock, so they're switched off here. Their rules are compared separately (css.mjs).
  addEventListener('DOMContentLoaded', () => {
    const e = document.createElement('style');
    e.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
    document.documentElement.append(e);
  });

  // ----- a picture of the page in words: what is there, and where -----
  window.__snapshot = () => {
    const boxes = [];
    const walk = n => {
      if (n.nodeType === 3) {
        const t = n.data.replace(/\s+/g, ' ');
        return t.trim() ? t : '';
      }
      if (n.nodeType !== 1 || /^(STYLE|SCRIPT|LINK|META)$/.test(n.tagName)) return '';
      if (n.id === 'tv' && n.hidden) return '';
      const b = n.getBoundingClientRect();
      if (b.width || b.height)
        boxes.push([
          n.id ||
            n.tagName.toLowerCase() + (n.className?.baseVal === undefined && n.className ? '.' + n.className : ''),
          ...[b.x, b.y + (n.closest('#nav,#sheet,#tv') ? 0 : scrollY), b.width, b.height].map(
            x => Math.round(x * 10) / 10,
          ),
        ]);
      const a = [...n.attributes]
        .map(x => `${x.name}="${x.value}"`)
        .sort()
        .join(' ');
      return `<${n.tagName.toLowerCase()}${a ? ' ' + a : ''}>${[...n.childNodes].map(walk).join('')}</>\n`;
    };
    const html = walk(document.body),
      typed = [...document.querySelectorAll('input')].map(i => i.id + '=' + i.value).join(' ');
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem('rattle'));
    } catch {}
    const others = {};
    for (const st of [localStorage, sessionStorage])
      for (let i = 0; i < st.length; i++) {
        const k = st.key(i);
        if (!/^(rattle|seeded|stub-)/.test(k) || k === 'rattle-v') others[k] = st.getItem(k);
      }
    return {
      html,
      typed,
      boxes,
      saved,
      others,
      url: location.href.replace(/^.*Outworded/, ''),
      focus: document.activeElement?.id || document.activeElement?.tagName,
      scroll: Math.round(scrollY),
      log: log.splice(0),
    };
  };
};
