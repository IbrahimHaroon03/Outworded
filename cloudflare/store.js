// What has to be remembered to send notifications: each phone's address, which ones it wants, who its owner's friends are, and the
// last daily they finished. It's all deleted when someone signs out or deletes their account.
import { DurableObject } from 'cloudflare:workers';
import { hasBadWord } from '../src/js/core/badWords.js';
import { clean, cleanName } from './text.js';
import { isPushAddress, makeKeys, push } from './webPush.js';

const MINUTE = 60;
const HOUR = 3600;
const DAY = 86400;
const REMIND_AT = 12; // o'clock, by the phone's own time
const PHONES_EACH = 5;
const MOST_FRIENDS = 500;
const AT_ONCE = 40; // Cloudflare's free plan allows 50 requests out at a time
const REQUESTS_A_DAY = 20;
const isDay = day => /^\d{4}-\d{2}-\d{2}$/.test(day);
const now = () => Math.floor(Date.now() / 1000);

export class Store extends DurableObject {
  constructor(context, env) {
    super(context, env);
    this.sql = context.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS keys (pair TEXT);
      CREATE TABLE IF NOT EXISTS phones (endpoint TEXT PRIMARY KEY, account TEXT, p256dh TEXT, auth TEXT, zone TEXT, reminded TEXT,
        invites INT, requests INT, reminder INT, scores INT, savedAt INT);
      CREATE INDEX IF NOT EXISTS phonesOf ON phones (account);
      CREATE TABLE IF NOT EXISTS friends (account TEXT, friend TEXT, name TEXT, PRIMARY KEY (account, friend));
      CREATE INDEX IF NOT EXISTS friendsOf ON friends (friend);
      CREATE TABLE IF NOT EXISTS dailies (account TEXT PRIMARY KEY, day TEXT, streak INT);
      CREATE TABLE IF NOT EXISTS limits (what TEXT PRIMARY KEY, until INT);
    `);
  }
  all(query, ...values) {
    return this.sql.exec(query, ...values).toArray();
  }

  async keys() {
    if (!this.pair) {
      const [saved] = this.all('SELECT pair FROM keys');
      if (saved) this.pair = JSON.parse(saved.pair);
      else {
        // two phones asking at once must get the same one
        this.making ||= makeKeys();
        const pair = await this.making;
        if (!this.pair) {
          this.pair = pair;
          this.sql.exec('INSERT INTO keys VALUES (?)', JSON.stringify(pair));
        }
      }
    }
    return this.pair;
  }
  async publicKey() {
    return (await this.keys()).publicKey;
  }

  // ---------- phones ----------
  savePhone(account, { endpoint, p256dh, auth, zone, wants, friends, day, streak }) {
    const isKey = (text, length) => typeof text === 'string' && new RegExp(`^[A-Za-z0-9_-]{${length}}=*$`).test(text);
    if (!isPushAddress(endpoint) || endpoint.length > 1000 || !isKey(p256dh, 87) || !isKey(auth, 22)) return false;
    if (localTime(zone) === null || !wants || !friends || typeof friends !== 'object') return false;
    const on = name => (wants[name] ? 1 : 0);
    const [old] = this.all('SELECT reminded FROM phones WHERE endpoint = ? AND account = ?', endpoint, account);
    this.sql.exec(
      'INSERT OR REPLACE INTO phones VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      ...[endpoint, account, p256dh, auth, zone, old?.reminded || ''],
      ...[on('invites'), on('requests'), on('reminder'), on('scores'), now()],
    );
    this.sql.exec(
      `DELETE FROM phones WHERE account = ? AND endpoint NOT IN
        (SELECT endpoint FROM phones WHERE account = ? ORDER BY savedAt DESC LIMIT ${PHONES_EACH})`,
      account,
      account,
    );
    this.sql.exec('DELETE FROM friends WHERE account = ?', account);
    for (const [friend, name] of Object.entries(friends).slice(0, MOST_FRIENDS)) {
      this.sql.exec('INSERT INTO friends VALUES (?,?,?)', account, clean(friend, 40), cleanName(name));
    }
    this.noteDaily(account, day, streak);
    return true;
  }
  forgetPhone(account, endpoint) {
    this.sql.exec('DELETE FROM phones WHERE endpoint = ? AND account = ?', endpoint, account);
    if (!this.all('SELECT 1 FROM phones WHERE account = ?', account).length) this.forgetAccount(account);
    return true;
  }
  forgetAccount(account) {
    for (const table of ['phones', 'friends', 'dailies'])
      this.sql.exec(`DELETE FROM ${table} WHERE account = ?`, account);
    return true;
  }
  /** Keeps the latest daily someone has finished. */
  noteDaily(account, day, streak) {
    if (!isDay(day)) return;
    const [known] = this.all('SELECT day, streak FROM dailies WHERE account = ?', account);
    if (known?.day > day) return;
    const days = Math.min(Math.max(Math.trunc(streak) || 1, 1), 9999);
    if (known?.day !== day || known.streak !== days) {
      this.sql.exec('INSERT OR REPLACE INTO dailies VALUES (?,?,?)', account, day, days);
    }
  }

  // ---------- notifications ----------
  /** True if this hasn't happened too recently, and notes that it now has. */
  allow(what, seconds) {
    this.sql.exec('DELETE FROM limits WHERE until <= ?', now());
    if (this.all('SELECT 1 FROM limits WHERE what = ?', what).length) return false;
    this.sql.exec('INSERT INTO limits VALUES (?,?)', what, now() + seconds);
    return true;
  }
  nameFor(account, friend) {
    return this.all('SELECT name FROM friends WHERE account = ? AND friend = ?', account, friend)[0]?.name;
  }
  async send(phones, message, options) {
    const keys = await this.keys();
    const results = await Promise.all(
      phones.slice(0, AT_ONCE).map(async phone => {
        const result = await push(phone, message(phone), { ...options, keys });
        if (result === 'gone') this.sql.exec('DELETE FROM phones WHERE endpoint = ?', phone.endpoint);
        return result === 'sent';
      }),
    );
    return results.some(Boolean);
  }

  /** Someone can only be invited by the friends their own phone has listed. */
  async invite(from, to, code, about) {
    const name = this.nameFor(to, from);
    if (!name || !/^[A-Z]{5}$/.test(code) || !this.allow(`invite ${from} ${to}`, 8)) return false;
    const message = {
      title: `${name} wants to play`,
      body: [hasBadWord(about) ? '' : clean(about, 60), 'Tap to join.'].filter(Boolean).join('. '),
      tag: `invite-${from}`,
      open: `#${code}`,
      until: Date.now() + 5 * MINUTE * 1000,
    };
    const phones = this.all('SELECT * FROM phones WHERE account = ? AND invites = 1', to);
    return this.send(phones, () => message, { lasts: MINUTE, isUrgent: true });
  }

  async request(from, to, name) {
    if (from === to || this.nameFor(to, from) || !this.allow(`request ${from} ${to}`, 6 * HOUR)) return false;
    const today = Math.floor(now() / DAY);
    const spare = [...Array(REQUESTS_A_DAY).keys()].some(n => this.allow(`requests ${from} ${today} ${n}`, DAY));
    if (!spare) return false;
    const message = {
      title: 'New friend request',
      body: `${name} wants to be your friend.`,
      tag: `request-${from}`,
      open: '?open=friends',
    };
    return this.send(this.all('SELECT * FROM phones WHERE account = ? AND requests = 1', to), () => message, {
      lasts: DAY,
    });
  }

  /** Someone has finished a daily: tells everyone who has them as a friend and wants to know. */
  async finished(from, day, streak) {
    const isRecent = isDay(day) && Math.abs(Date.parse(`${day}T12:00:00Z`) / 1000 - now()) < 2 * DAY;
    if (!isRecent || !this.allow(`finished ${from} ${day}`, 3 * DAY)) return false;
    this.noteDaily(from, day, streak);
    const phones = this.all(
      `SELECT phones.*, friends.name, dailies.day FROM friends JOIN phones ON phones.account = friends.account
        LEFT JOIN dailies ON dailies.account = friends.account WHERE friends.friend = ? AND phones.scores = 1`,
      from,
    ).filter(({ zone }) => localTime(zone).day === day);
    const message = phone => ({
      title: `${phone.name} finished today’s challenge`,
      body: phone.day === day ? 'See how you compare.' : 'Play yours to see how they did.',
      tag: `daily-${from}`,
      open: phone.day === day ? '?open=friends' : '?open=daily',
    });
    return this.send(phones, message, { lasts: 6 * HOUR });
  }

  /** Anyone whose clock says it's 12 something, who hasn't been reminded or played today. */
  async remindPlayers() {
    const phones = this.all(
      `SELECT phones.*, dailies.day, dailies.streak FROM phones
        LEFT JOIN dailies ON dailies.account = phones.account WHERE phones.reminder = 1`,
    )
      .map(phone => ({ ...phone, local: localTime(phone.zone) }))
      .filter(({ local, reminded, day }) => local.hour === REMIND_AT && reminded !== local.day && !(day >= local.day))
      .slice(0, AT_ONCE);
    for (const { endpoint, local } of phones) {
      this.sql.exec('UPDATE phones SET reminded = ? WHERE endpoint = ?', local.day, endpoint);
    }
    const message = ({ day, streak, local }) => ({
      title: 'Today’s challenge is waiting',
      body:
        day === dayBefore(local.day) && streak > 1
          ? `Keep your ${streak} day streak going.`
          : 'You get one try. How high can you score?',
      tag: 'reminder',
      open: '?open=daily',
    });
    return this.send(phones, message, { lasts: 6 * HOUR });
  }
}

/** { day: '2026-12-29', hour: 12 } in a time zone such as 'Europe/London', or null if there's no such place. */
function localTime(zone) {
  try {
    const options = {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    };
    if (typeof zone !== 'string') return null;
    const parts = new Intl.DateTimeFormat('en-GB', options).formatToParts(new Date());
    const get = type => parts.find(part => part.type === type).value;
    return { day: `${get('year')}-${get('month')}-${get('day')}`, hour: +get('hour') };
  } catch {
    return null;
  }
}
const dayBefore = day => new Date(Date.parse(`${day}T00:00:00Z`) - DAY * 1000).toISOString().slice(0, 10);
