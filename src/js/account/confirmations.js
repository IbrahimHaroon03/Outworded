// Asks the script in google/emails.gs to email someone that their password was changed, or that their account was deleted. It works
// out who to email from their sign-in, so it can't be used to email anyone else.
import { EMAILS_URL } from '../config.js';

const LONGEST_WAIT = 10000; // milliseconds

/**
 * @param {'changed' | 'leaving' | 'left'} what  'changed' goes after signing in with a password, and
 *   the script works out whether it's a new one. The other two go before and after an account's deleted
 * @param {string} token  from their sign-in
 * @returns {Promise<boolean>} whether it was sent, or noted
 */
export async function confirmByEmail(what, token) {
  if (!EMAILS_URL) return false;
  const tooLong = new Promise(resolve => setTimeout(resolve, LONGEST_WAIT, false));
  const ask = async () => {
    // sent as plain text, because Google's scripts can't answer the question a browser asks before sending anything else
    const reply = await fetch(EMAILS_URL, { method: 'POST', body: JSON.stringify({ action: what, token }) });
    return (await reply.text()) === 'yes';
  };
  return Promise.race([ask().catch(() => false), tooLong]);
}
