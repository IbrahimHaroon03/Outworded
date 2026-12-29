// One person's coins and what they've bought. Each account has its own, which only they can use.
import { DurableObject } from 'cloudflare:workers';
import { buy, earn, newWallet, summary } from './ledger.js';

const MOST_EVENTS = 60;

export class Wallet extends DurableObject {
  async #change(change) {
    const wallet = { ...newWallet(), ...(await this.ctx.storage.get('wallet')) };
    const result = change(wallet);
    await this.ctx.storage.put('wallet', wallet);
    return { ...result, ...summary(wallet) };
  }
  earn(events, level) {
    const real = (Array.isArray(events) ? events : []).slice(0, MOST_EVENTS).filter(event => typeof event === 'string');
    return this.#change(wallet => earn(wallet, real, level, new Date().toISOString().slice(0, 10)));
  }
  buy(id) {
    return this.#change(wallet => ({ bought: buy(wallet, String(id)) }));
  }
  async forget() {
    await this.ctx.storage.deleteAll();
  }
}
