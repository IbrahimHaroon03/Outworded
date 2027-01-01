// Asks the script in google/emails.gs to send an email. It works out who it's for and whether they should have it, so it can't be
// used to send anything else.
import { EMAILS_URL, FOLDER_URL } from '../config.js';

const LONGEST_WAIT = 15000; // milliseconds. It's slow to wake up
const isTest = FOLDER_URL.endsWith('/test/'); // so the button in the email comes back to the test page

/**
 * @param {'verify' | 'add' | 'reset' | 'changed' | 'leaving' | 'left' | 'google'} action
 *   verify, add, reset: a link to verify a new account's email, swap an account's email, or choose a new password
 *   changed: goes after signing in with a password. The script works out whether that or the email is new
 *   leaving, left: go before and after an account's deleted
 *   google: swaps the Google account they sign in with for the one `newToken` belongs to
 * @param {{ token?: string, email?: string, newToken?: string }} details  from their sign-in, and the address that isn't on the
 *   account yet
 * @returns {Promise<boolean>} whether it was done
 */
export async function askScript(action, details, longestWait = LONGEST_WAIT) {
  if (!EMAILS_URL) return false;
  const tooLong = new Promise(resolve => setTimeout(resolve, longestWait, false));
  const ask = async () => {
    // sent as plain text, because Google's scripts can't answer the question a browser asks before sending anything else
    const reply = await fetch(EMAILS_URL, { method: 'POST', body: JSON.stringify({ action, isTest, ...details }) });
    return (await reply.text()) === 'yes';
  };
  return Promise.race([ask().catch(() => false), tooLong]);
}
