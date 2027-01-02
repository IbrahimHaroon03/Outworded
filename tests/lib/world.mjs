// One sealed test world: some phones and TVs, one clock that only moves when told to, and one set of messages between them.
import { buy, earn, newWallet, refundGone, summary } from '../../cloudflare/ledger.js';
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeDatabase } from './firebase-db.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const stubs = fs.readFileSync(path.join(here, 'page-stubs.js'), 'utf8');
const firebaseStub = fs.readFileSync(path.join(here, 'firebase-stub.js'), 'utf8');
const ORIGIN = 'https://outworded.test',
  ROOT = '/Outworded/';
export const HOME = ORIGIN + ROOT;
const TYPES = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  json: 'application/json',
  png: 'image/png',
  webp: 'image/webp',
  txt: 'text/plain',
  mp4: 'video/mp4',
  webmanifest: 'application/json',
};
const STEP = 50;
let browser;
export const openBrowser = async () =>
  (browser ||= await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--no-proxy-server', '--font-render-hinting=none'],
  }));
export const closeBrowser = () => browser?.close();

const sorted = v =>
  Array.isArray(v)
    ? v.map(sorted)
    : v && typeof v === 'object'
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map(k => [k, sorted(v[k])]),
        )
      : v;

// With COVERAGE set, notes which parts of the code each test ran (see coverage.mjs).
export const coverage = [];
async function saveCoverage(phone) {
  if (!process.env.COVERAGE) return;
  for (const { source, functions } of await phone.page.coverage.stopJSCoverage())
    if (source?.includes('src/js/main.js')) coverage.push({ source, functions });
}

export class World {
  constructor(appDir, fontCss) {
    this.appDir = appDir;
    this.fontCss = fontCss;
    this.phones = [];
    this.now = Date.UTC(2026, 11, 28, 12, 0, 0);
    this.db = makeDatabase(() => this.now);
    this.version = null;
    this.messages = [];
    this.seeds = 1;
  }

  // Opens the game on a new phone. `saved` is what's already stored on it. `at` is what follows the address, such as '#BCDFG'.
  async phone(name, { saved, at = '', size = process.env.SIZE ? process.env.SIZE.split("x").map(Number) : [390, 780], context = {}, ...options } = {}) {
    const b = await openBrowser();
    const ctx = await b.newContext({
      viewport: { width: size[0], height: size[1] },
      deviceScaleFactor: 1,
      serviceWorkers: 'block',
      locale: 'en-GB',
      timezoneId: 'Europe/London',
      ...context,
    });
    const page = await ctx.newPage(),
      phone = new Phone(this, page, name);
    page.setDefaultTimeout(4000);
    if (process.env.COVERAGE) await page.coverage.startJSCoverage({ resetOnNavigation: false });
    page.on('pageerror', e => {
      phone.errors.push(String(e.stack || e).slice(0, 400));
    });
    page.on('console', m => {
      if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) phone.errors.push(m.text().slice(0, 400));
    });
    await page.exposeFunction('__firebase', j => this.db.run(j));
    await page.route('**/*', r => this.serve(r));
    phone.seed = this.seeds++;
    phone.options = options;
    phone.saved = saved;
    await page.addInitScript({
      content: `(()=>{try{const go=${stubs};go({seed:${phone.seed * 1000},start:${this.now},storage:${JSON.stringify(saved || null)},relays:${JSON.stringify(options.relays || ['wss://relay.test/mqtt'])},options:${JSON.stringify(options)}})}catch(e){window.__stubError=String(e.stack)}})()`,
    });
    this.phones.push(phone);
    await page.goto(HOME + at);
    await phone.settle();
    return phone;
  }

  async serve(r) {
    const u = new URL(r.request().url());
    if (u.hostname === 'fonts.googleapis.com') return r.fulfill({ contentType: 'text/css', body: this.fontCss });
    if (u.hostname === 'en.wiktionary.org') {
      const w = u.pathname.split('/').at(-1),
        d = this.wiktionary?.[w];
      return d
        ? r.fulfill({
            contentType: 'application/json',
            headers: { 'access-control-allow-origin': '*' },
            body: JSON.stringify(d),
          })
        : r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' } });
    }
    if (u.hostname === 'firestore.googleapis.com' && !this.noTimes) {
      const uid = (await r.request().headerValue('authorization'))?.slice(7);
      return r.fulfill({
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization' },
        body: JSON.stringify(this.db.listTimes(uid, u.pathname.split('/documents/')[1])),
      });
    }
    if (u.hostname === 'identitytoolkit.googleapis.com') {
      // what the page that links in emails open asks Google for directly
      const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
      if (this.db.set.down) return r.abort();
      const answer = this.db.ask(u.pathname.split(':')[1], r.request().postDataJSON());
      const status = answer.error ? 400 : 200;
      return r.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(answer) });
    }
    if (u.hostname === 'emails.test') {
      // the script in google/emails.gs: tests/emails-script.mjs tests the real one
      const { action, token, email, newToken } = r.request().postDataJSON();
      if (this.emailsDown) return r.abort();
      const user = Object.values(this.db.users).find(({ uid }) => uid === token);
      if (['verify', 'add', 'reset'].includes(action)) {
        const kind = { verify: 'confirm', add: 'change', reset: 'reset' }[action];
        this.db.run(JSON.stringify(['mail', token || null, kind, email || user.email, null, true]));
      } else if (action === 'google' && !this.emailsAreOld) {
        this.db.run(JSON.stringify(['swapGoogle', token, newToken]));
      } else (this.confirmations ||= []).push([action, !!user]);
      return r.fulfill({ contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: 'yes' });
    }
    if (u.hostname === 'push.test') {
      // the program on Cloudflare: cloudflare/test.mjs tests the real one
      const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization' };
      if (this.pushDown) return r.abort();
      if (r.request().method() === 'POST') {
        const from = (await r.request().headerValue('authorization')).slice(7);
        const [what, body] = [u.pathname.slice(1), r.request().postDataJSON()];
        (this.pushed ||= []).push([what, from, body]);
        const wallet = ((this.wallets ||= {})[from] ||= newWallet());
        refundGone(wallet);
        if (what === 'coins') earn(wallet, body.events, body.level, new Date(this.now).toISOString().slice(0, 10));
        const bought = what === 'buy' ? { bought: buy(wallet, body.item) } : {};
        if (what === 'coins' || what === 'buy') {
          const reply = JSON.stringify({ done: true, ...bought, ...summary(wallet) });
          return r.fulfill({ contentType: 'application/json', headers, body: reply });
        }
      }
      return r.fulfill({ contentType: 'application/json', headers, body: '{"key":"KEY","done":true}' });
    }
    if (u.origin !== ORIGIN)
      return this.outside?.[u.href]
        ? r.fulfill({ contentType: 'text/javascript', body: this.outside[u.href] })
        : r.abort();
    if (this.offline) return r.abort();
    let f = u.pathname.slice(ROOT.length) || 'index.html';
    if (f.endsWith('/')) f += 'index.html';
    if (f === 'fb.js') return r.fulfill({ contentType: TYPES.js, body: firebaseStub });
    if (f === 'version.txt' && this.version !== null)
      return r.fulfill({ contentType: TYPES.txt, body: String(this.version) });
    const full = path.join(this.appDir, f);
    if (!fs.existsSync(full)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({
      contentType: TYPES[f.split('.').at(-1)] || 'application/octet-stream',
      body: fs.readFileSync(full),
    });
  }

  // Lets time pass on every phone together, passing messages between them as it goes.
  async pass(ms) {
    for (let left = ms; left > 0; left -= STEP) {
      const by = Math.min(STEP, left);
      this.now += by;
      const sent = [];
      for (const p of this.phones)
        if (!p.closed && !p.frozen) {
          const out = await p.page.evaluate(ms => window.__advance(ms), by + (p.behind || 0));
          p.behind = 0;
          for (const [t, m, url] of out) {
            sent.push([t, m, url]);
            this.messages.push([p.name, t, sorted(JSON.parse(m))]);
          }
        } else if (p.frozen) p.behind = (p.behind || 0) + by;
      if (sent.length)
        for (const p of this.phones) if (!p.closed && !p.frozen) await p.page.evaluate(l => window.__deliver(l), sent);
    }
  }

  async snapshot() {
    const o = {};
    for (const p of this.phones)
      if (!p.closed) {
        await p.settle();
        const s = await p.page.evaluate(() => window.__snapshot());
        o[p.name] = { ...s, saved: sorted(s.saved), errors: p.errors.splice(0) };
      }
    // Everyone repeats their state every 2 seconds, so only messages that differ from that phone's last one are worth keeping.
    const last = (this.lastMessage ||= {}),
      news = [];
    for (const [who, t, m] of this.messages.splice(0)) {
      const key = who + t,
        x = JSON.stringify({ ...m, now: 0, d: 0 });
      if (last[key] !== x) {
        last[key] = x;
        news.push([who, t, { ...m, now: m.now && 0 }]);
      }
    }
    o.messages = news;
    o.database = this.db.takeWrites();
    return o;
  }
  async close() {
    for (const p of this.phones)
      if (!p.closed) {
        await saveCoverage(p);
        await p.page.context().close();
      }
  }
}

export class Phone {
  constructor(world, page, name) {
    this.world = world;
    this.page = page;
    this.name = name;
    this.errors = [];
  }
  async settle() {
    const e = await this.page.evaluate(() => window.__stubError);
    if (e) throw new Error('stub: ' + e);
    await this.page.waitForFunction(() => window.__settle, null, { polling: 5 });
    await this.page.evaluate(() => window.__settle());
    await this.page.waitForTimeout(35);
    await this.page.evaluate(() => window.__settle());
  }
  async tap(sel) {
    await this.page.locator(sel).locator('visible=true').first().click();
    await this.settle();
    // Home, Lobby and Leave ask first. Say yes, unless the test is about the question itself (then it clicks the page directly)
    if (!/tolobby|gohome|#leave|whome/.test(sel) || !(await this.sees('#shb .sure'))) return;
    await this.page.locator('#shb .sure').click();
    await this.settle();
  }
  async fill(sel, text) {
    await this.page.locator(sel).locator('visible=true').first().fill(text);
    await this.settle();
  }
  async press(key) {
    await this.page.keyboard.press(key);
    await this.settle();
  }
  async type(words) {
    for (const w of words) {
      await this.page.keyboard.type(w);
      await this.page.keyboard.press('Enter');
    }
    await this.settle();
  }
  async text(sel) {
    return (await this.page.locator(sel).first().innerText()).replace(/\s+/g, ' ').trim();
  }
  async texts(sel) {
    return (await this.page.locator(sel).allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim());
  }
  async sees(sel) {
    return (await this.page.locator(sel).locator('visible=true').count()) > 0;
  }
  async attr(sel, a) {
    return this.page.locator(sel).first().getAttribute(a);
  }
  async count(sel) {
    return this.page.locator(sel).count();
  }
  async saved_() {
    return this.page.evaluate(() => JSON.parse(localStorage.getItem('rattle')));
  }
  async hide(h) {
    await this.page.evaluate(h => window.__hide(h), h);
    await this.settle();
  }
  async offline(off) {
    await this.page.evaluate(o => window.__setOffline(o), off);
  }
  // Reopens the page, as if the app had been closed and opened again.
  async reload(at) {
    if (at !== undefined) {
      await this.page.goto('about:blank');
      await this.page.goto(HOME + at);
    } else await this.page.reload();
    await this.settle();
  }
  // Changes what's stored on this phone. The app saves as it closes, so this is written straight after that, ready for reload().
  async changeSaved(more) {
    await this.page.evaluate(
      m =>
        addEventListener('pagehide', () => {
          localStorage.rattle = JSON.stringify({ ...JSON.parse(localStorage.rattle), ...m });
        }),
      more,
    );
  }
  async close() {
    this.closed = true;
    await saveCoverage(this);
    await this.page.context().close();
  }
  // The words on this phone's grid, longest first, worked out by the test and not by the game.
  async words(dictionary, min = 3) {
    const g = await this.page.$$eval('#grid b', x => x.map(e => e.textContent.toLowerCase())),
      n = Math.sqrt(g.length);
    const near = i =>
        [...g.keys()].filter(
          j => j !== i && Math.abs((i % n) - (j % n)) < 2 && Math.abs(((i / n) | 0) - ((j / n) | 0)) < 2,
        ),
      N = g.map((_, i) => near(i));
    const find = w => {
      let hit = null;
      const go = (i, k, u) => {
        if (u.includes(i) || !w.startsWith(g[i], k)) return false;
        k += g[i].length;
        u = [...u, i];
        if (k === w.length) {
          hit = u;
          return true;
        }
        return N[i].some(j => go(j, k, u));
      };
      g.some((_, i) => go(i, 0, []));
      return hit;
    };
    const have = new Set(g.join('')),
      out = [];
    for (const w of dictionary)
      if (w.length >= min && [...w].every(c => have.has(c))) {
        const p = find(w);
        if (p) out.push({ w, p });
      }
    return out.sort((a, b) => b.w.length - a.w.length || (a.w < b.w ? -1 : 1));
  }
  // Swipes a finger through these squares of the grid.
  async swipe(squares, { lift = true } = {}) {
    const box = await this.page.locator('#grid').boundingBox(),
      n = Math.sqrt(await this.page.locator('#grid b').count()),
      q =
        ((await this.page.evaluate(
          () => +(document.querySelector('#tray').style.transform.match(/rotate\((\d+)/)?.[1] || 0),
        )) /
          90) %
        4;
    const at = i => {
      let x = (i % n) + 0.5,
        y = ((i / n) | 0) + 0.5;
      for (let k = 0; k < q; k++) [x, y] = [n - y, x];
      return [box.x + (x * box.width) / n, box.y + (y * box.height) / n];
    };
    await this.page.mouse.move(...at(squares[0]));
    await this.page.mouse.down();
    for (const i of squares.slice(1)) await this.page.mouse.move(...at(i), { steps: 4 });
    if (lift) await this.page.mouse.up();
    await this.settle();
  }
}
