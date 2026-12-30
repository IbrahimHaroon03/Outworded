// One person's coins and what they've bought. Each account has its own, which only they can use.
import { DurableObject } from 'cloudflare:workers';
import { buy, earn, keepBothWays, newWallet, payBack, refundGone, summary } from './ledger.js';

const MOST_EVENTS = 100;

export class Wallet extends DurableObject {
  async #change(change) {
    const saved = await this.ctx.storage.get('wallet');
    const wallet = saved ? { ...newWallet(), keptBothWays: false, paidBack: false, ...saved } : newWallet();
    keepBothWays(wallet);
    refundGone(wallet);
    payBack(wallet);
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
