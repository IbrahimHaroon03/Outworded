// Sends every email about Outworded accounts: verifying an email, choosing a new password, and saying that a password or an email
// was changed, or an account was deleted. It also swaps the
// Google account someone signs in with, as the game can't do that by itself. It runs as Outworded's own Gmail. google/appsscript.json goes with it.
// If it can't send one of the first two, it replies "no" and the game has Firebase send its plain one instead.
const KEY = 'AIzaSyBrk96RxR-BY09ulTMeyypTJka4MGYq7q0'; // the same public one that's in the game
const PROJECT = 'outworded-3f5c5';
const GAME = 'https://ibrahimharoon03.github.io/Outworded/';

const MINUTE = 60 * 1000;
const RECENT = 30 * 24 * 60 * MINUTE; // a password changed longer ago than this isn't news
const JUST_SIGNED_IN = 5 * MINUTE;
const MOST_AN_HOUR = 5; // links to one person
const KEPT_BACK = 15; // of the emails Gmail allows each day, for the ones that Firebase can't send instead

const IGNORE = 'If this wasn’t you, you can ignore this email.';
const EMAILS = {
  verify: {
    subject: 'Verify your email for Outworded',
    title: 'Welcome to Outworded!',
    lines: ['Tap the button to verify your email and finish making your account.', IGNORE],
    button: 'Verify my email',
  },
  add: {
    subject: 'Verify your email for Outworded',
    title: 'Verify your email',
    lines: ['Tap the button to add this email to your Outworded account.', IGNORE],
    button: 'Verify my email',
  },
  reset: {
    subject: 'Choose a new Outworded password',
    title: 'Choose a new password',
    lines: [
      'Tap the button to choose a new password for Outworded. The link works for one hour.',
      'If you didn’t ask for this, you can ignore it. Your password stays the same.',
    ],
    button: 'Choose a new password',
  },
  changed: {
    subject: 'Your Outworded password was changed',
    title: 'Your password was changed',
    lines: [
      'If this was you, there’s nothing to do.',
      'If it wasn’t, open Outworded and tap Profile, Sign in, then “Forgot your password?” to choose a new one. Change the password for this email too, as someone may be able to read your emails.',
    ],
  },
  moved: {
    subject: 'Your Outworded email was changed',
    title: 'Your email was changed',
    lines: [
      'You now sign in to Outworded with a different email. If this was you, there’s nothing to do.',
      'If it wasn’t, reply to this email straight away. Change the password for this email too, as someone may be able to read your emails.',
    ],
  },
  deleted: {
    subject: 'Your Outworded account was deleted',
    title: 'Your account was deleted',
    lines: [
      'Your username, friends and daily scores are gone, and we can’t bring them back. You’re welcome to make a new account any time.',
      'If this wasn’t you, someone else may know your password. Change it anywhere else you use it.',
    ],
  },
};

function doPost(request) {
  let reply = 'no';
  try {
    const asked = JSON.parse(request.postData.contents);
    const answers = new Map([
      ['verify', sendVerifyLink],
      ['add', sendAddLink],
      ['reset', sendResetLink],
      ['changed', signedIn],
      ['leaving', aboutToDelete],
      ['left', accountDeleted],
      ['google', swapGoogle],
    ]);
    const isShort = [asked.token, asked.newToken, asked.email].every(text => String(text || '').length < 4000);
    if (answers.has(asked.action) && isShort && answers.get(asked.action)(asked)) reply = 'yes';
  } catch (problem) {
    console.error(problem);
  }
  return ContentService.createTextOutput(reply);
}

// ---------- links ----------

function sendVerifyLink({ token, isTest }) {
  const { user } = findAccount(token);
  if (!user || !user.email) return false;
  if (user.emailVerified) return true;
  return sendLink('verify', user.email, isTest, { requestType: 'VERIFY_EMAIL', email: user.email });
}
/** Swaps an account's email for a new one, once its link's been tapped. Like Firebase, this needs them to have just signed in. */
function sendAddLink({ token, email, isTest }) {
  const { user } = findAccount(token);
  if (!user || !isEmail(email) || Date.now() - signedInAt(token) > JUST_SIGNED_IN) return false;
  if (isOverLimit(user.localId)) return false;
  const old = confirmedEmail(user);
  if (old) noteOldEmail(user.localId, old);
  return sendLink('add', email, isTest, { requestType: 'VERIFY_AND_CHANGE_EMAIL', email: user.email, newEmail: email });
}
/** Always says yes if it worked, whether or not there's an account, so nobody can use it to find out who has one. */
function sendResetLink({ email, isTest }) {
  return isEmail(email) && sendLink('reset', email, isTest, { requestType: 'PASSWORD_RESET', email });
}

const MODES = { verify: 'verifyEmail', add: 'verifyAndChangeEmail', reset: 'resetPassword' };
function sendLink(kind, to, isTest, request) {
  if (isOverLimit(to) || MailApp.getRemainingDailyQuota() <= KEPT_BACK) return false;
  const { code, problem } = makeCode(request);
  if (!code) return /^(EMAIL_NOT_FOUND|EMAIL_EXISTS|USER_DISABLED|)$/.test(problem); // there's nothing to send
  const back = GAME + (isTest === true ? 'test/' : '');
  const asks = ['mode=' + MODES[kind], 'oobCode=' + encodeURIComponent(code), 'continueUrl=' + encodeURIComponent(back)];
  send(to, EMAILS[kind], GAME + 'email/?' + asks.join('&'));
  return true;
}
/** Asks Firebase for something only the project's owner can have. */
function askAsOwner(what, request) {
  const reply = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/projects/' + PROJECT + '/accounts:' + what, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': PROJECT },
    payload: JSON.stringify(request),
    muteHttpExceptions: true,
  });
  return JSON.parse(reply.getContentText());
}
/** Has Firebase make the code that goes in a link, without sending its own email. */
function makeCode(request) {
  const { oobLink, error } = askAsOwner('sendOobCode', { ...request, returnOobLink: true });
  if (error && !/^(EMAIL_NOT_FOUND|EMAIL_EXISTS)/.test(error.message)) console.error(error.message);
  const code = /[?&]oobCode=([^&]+)/.exec(oobLink || '');
  return { code: code ? decodeURIComponent(code[1]) : '', problem: error ? error.message.split(' ')[0] : '' };
}
function isOverLimit(who) {
  const cache = CacheService.getScriptCache();
  const key = shorten('links ' + String(who).toLowerCase());
  const count = Number(cache.get(key)) + 1;
  cache.put(key, String(count), 3600);
  return count > MOST_AN_HOUR;
}
const isEmail = text => typeof text === 'string' && text.length < 200 && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@.,;<>"]{2,}$/.test(text);

// ---------- news ----------

/** Asked after every sign-in with a password. */
function signedIn({ token }) {
  const { user, email } = findAccount(token);
  if (!email) return false;
  if (emailMoved(user)) {
    noteNewPassword(user); // someone leaving Google has just chosen their first one, so that isn't news
    return true;
  }
  return passwordChanged(user, email);
}
const OLD_EMAIL = 'old email ';
const KEPT_FOR = 7 * 24 * 60 * MINUTE; // longer than a link works
/** Remembers the address an account might be about to leave, as it can't be looked up afterwards. */
function noteOldEmail(id, email) {
  const notes = PropertiesService.getScriptProperties();
  const all = notes.getProperties();
  Object.keys(all).forEach(key => {
    if (key.indexOf(OLD_EMAIL) === 0 && Date.now() - JSON.parse(all[key]).at > KEPT_FOR) notes.deleteProperty(key);
  });
  notes.setProperty(OLD_EMAIL + id, JSON.stringify({ email, at: Date.now() }));
}
/** Tells the old address, once, when the account has a new one. */
function emailMoved(user) {
  const notes = PropertiesService.getScriptProperties();
  const old = JSON.parse(notes.getProperty(OLD_EMAIL + user.localId) || 'null');
  if (!old || !user.emailVerified || user.email === old.email) return false;
  notes.deleteProperty(OLD_EMAIL + user.localId);
  send(old.email, EMAILS.moved);
  return true;
}
/** Sends one email the first time a new password is used. */
function passwordChanged(user, email) {
  const changedAt = Number(user.passwordUpdatedAt);
  const isFirstOne = !(changedAt - Number(user.createdAt) > MINUTE);
  if (isFirstOne || !(Date.now() - changedAt < RECENT)) return false;
  if (Number(PropertiesService.getScriptProperties().getProperty(user.localId)) >= changedAt) return false;
  noteNewPassword(user);
  send(email, EMAILS.changed);
  return true;
}

const noteNewPassword = ({ localId, passwordUpdatedAt }) =>
  PropertiesService.getScriptProperties().setProperty(localId, String(Number(passwordUpdatedAt) || 0));

/** Notes the address before the account goes, as it can't be looked up afterwards. */
function aboutToDelete({ token }) {
  const { email } = findAccount(token);
  if (email) CacheService.getScriptCache().put(shorten(token), email, 900);
  return !!email;
}
function accountDeleted({ token }) {
  const cache = CacheService.getScriptCache();
  const email = cache.get(shorten(token));
  if (!email || findAccount(token).problem.indexOf('USER_NOT_FOUND') !== 0) return false;
  cache.remove(shorten(token));
  send(email, EMAILS.deleted);
  return true;
}

// ---------- a different Google account ----------

/**
 * Moves the Google account that `newToken` is for onto the account that `token` is for. Both have to have just signed in with Google,
 * and the new one's own account has to have just been made, by picking it.
 */
function swapGoogle({ token, newToken }) {
  const { user } = findAccount(token);
  const picked = findAccount(newToken).user;
  const from = user && googleOf(user);
  const to = picked && googleOf(picked);
  if (!from || !to || user.localId === picked.localId) return false;
  if ([token, newToken].some(one => Date.now() - signedInAt(one) > JUST_SIGNED_IN)) return false;
  if (Date.now() - Number(picked.createdAt) > 2 * JUST_SIGNED_IN || picked.providerUserInfo.length !== 1) return false;
  if (isOverLimit('google ' + user.localId)) return false;

  const id = user.localId;
  askAsOwner('delete', { localId: picked.localId });
  // the account's own email only changes if it was the old Google one
  const usesItsEmail = same(user.email, from.email);
  if (moveGoogle(id, to, usesItsEmail)) {
    send(from.email, EMAILS.moved);
    return true;
  }
  if (!moveGoogle(id, from, usesItsEmail)) console.error('Account ' + id + ' has lost its Google account, ' + from.email);
  return false;
}
const same = (one, other) => String(one).toLowerCase() === String(other).toLowerCase();
/** Gives an account this Google account instead of the one it has, then checks that it worked. */
function moveGoogle(localId, { rawId, email }, isItsEmail) {
  const steps = [
    { deleteProvider: ['google.com'] },
    ...(isItsEmail ? [{ email, emailVerified: true }] : []),
    { linkProviderUserInfo: { providerId: 'google.com', rawId, email } },
  ];
  steps.forEach(step => {
    const { error } = askAsOwner('update', { localId, ...step });
    if (error) console.error(error.message);
  });
  const { users } = askAsOwner('lookup', { localId: [localId] });
  const now = users && users[0];
  const google = now && googleOf(now);
  return !!google && google.rawId === rawId && (!isItsEmail || same(now.email, email));
}

// ---------- shared ----------

/** Asks Google whose sign-in this is. */
function findAccount(token) {
  const reply = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + KEY, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ idToken: String(token) }),
    muteHttpExceptions: true,
  });
  const { users, error } = JSON.parse(reply.getContentText());
  const user = users && users[0];
  return { user, email: user ? confirmedEmail(user) : '', problem: error ? error.message : '' };
}
/** Their own confirmed address. Older accounts that added Google have it there instead. */
function confirmedEmail(user) {
  if (user.email && user.emailVerified) return user.email;
  const google = googleOf(user);
  return (google && google.email) || '';
}
const googleOf = ({ providerUserInfo }) => (providerUserInfo || []).find(({ providerId }) => providerId === 'google.com');
/** When they last signed in. Only for a token that findAccount() has had Google check. */
function signedInAt(token) {
  const middle = Utilities.base64DecodeWebSafe(token.split('.')[1]);
  return JSON.parse(Utilities.newBlob(middle).getDataAsString()).auth_time * 1000;
}
const shorten = text => Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text));

function send(email, { subject, title, lines, button = 'Open Outworded' }, link = GAME) {
  const words = lines.map(line => '<p style="margin:0 0 16px;font-size:16px;line-height:1.5">' + line + '</p>').join('');
  MailApp.sendEmail({
    to: email,
    subject,
    name: 'Outworded',
    body: [title, ...lines, link].join('\n\n'),
    htmlBody:
      '<div style="max-width:440px;margin:0 auto;padding:28px;border-radius:20px;background:#0b1a3a;color:#eef4ff;font-family:Arial,sans-serif">' +
      '<h1 style="margin:0 0 16px;font-size:24px">' + title + '</h1>' + words +
      '<a href="' + link.replace(/&/g, '&amp;') + '" style="display:inline-block;padding:12px 24px;border-radius:14px;background:#4be8a4;color:#0b1a3a;font-weight:bold;text-decoration:none">' + button + '</a></div>',
  });
}

/** Run this once by hand. It asks for permission, checks it can make links, then emails you one of each. */
function tryIt() {
  const { problem } = findAccount('test');
  if (problem.indexOf('INVALID_ID_TOKEN') !== 0) throw new Error('Something is wrong: ' + problem);
  const answer = makeCode({ requestType: 'PASSWORD_RESET', email: 'nobody@outworded.invalid' });
  if (!/^(EMAIL_NOT_FOUND|)$/.test(answer.problem)) throw new Error('It can’t make links yet: ' + answer.problem);
  const me = Session.getEffectiveUser().getEmail();
  ['verify', 'reset', 'changed', 'moved', 'deleted'].forEach(kind => send(me, EMAILS[kind]));
  console.log('It all works. Five emails are on their way to ' + me);
}
