// Sends Outworded's "password changed" and "account deleted" emails.
// It only ever emails the confirmed address of the account that asked.
const KEY = 'AIzaSyBrk96RxR-BY09ulTMeyypTJka4MGYq7q0'; // the same public one that's in the game
const GAME = 'https://ibrahimharoon03.github.io/Outworded/';
const RECENT = 30 * 24 * 60 * 60 * 1000; // a change older than this isn't news
const JUST_MADE = 60 * 1000;

const CHANGED = {
  subject: 'Your Outworded password was changed',
  title: 'Your password was changed',
  lines: [
    'If this was you, there’s nothing to do.',
    'If it wasn’t, open Outworded and tap Profile, Sign in, then “Forgot your password?” to choose a new one. Change the password for this email too, as someone may be able to read your emails.',
  ],
};
const DELETED = {
  subject: 'Your Outworded account was deleted',
  title: 'Your account was deleted',
  lines: [
    'Your username, friends and daily scores are gone, and we can’t bring them back. You’re welcome to make a new account any time.',
    'If this wasn’t you, someone else may know your password. Change it anywhere else you use it.',
  ],
};

function doPost(request) {
  let reply = 'no';
  try {
    const { action, token } = JSON.parse(request.postData.contents);
    const answers = new Map([['changed', passwordChanged], ['leaving', aboutToDelete], ['left', accountDeleted]]);
    const isRight = answers.has(action) && typeof token === 'string' && token.length < 4000;
    if (isRight && answers.get(action)(token)) reply = 'yes';
  } catch (problem) {
    console.error(problem);
  }
  return ContentService.createTextOutput(reply);
}

/** Asks Google whose sign-in this is. */
function findAccount(token) {
  const reply = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + KEY, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ idToken: token }),
    muteHttpExceptions: true,
  });
  const { users, error } = JSON.parse(reply.getContentText());
  const user = users && users[0];
  return { user, email: user ? confirmedEmail(user) : '', problem: error ? error.message : '' };
}

/** Their own confirmed address. Older accounts that added Google have it there instead. */
function confirmedEmail({ email, emailVerified, providerUserInfo }) {
  if (email && emailVerified) return email;
  const google = (providerUserInfo || []).find(({ providerId }) => providerId === 'google.com');
  return (google && google.email) || '';
}

/** Asked after every sign-in with a password. Sends one email the first time a new password is used. */
function passwordChanged(token) {
  const { user, email } = findAccount(token);
  if (!email) return false;
  const changedAt = Number(user.passwordUpdatedAt);
  const isFirstOne = !(changedAt - Number(user.createdAt) > JUST_MADE);
  if (isFirstOne || !(Date.now() - changedAt < RECENT)) return false;
  const told = PropertiesService.getScriptProperties();
  if (Number(told.getProperty(user.localId)) >= changedAt) return false;
  told.setProperty(user.localId, String(changedAt));
  send(email, CHANGED);
  return true;
}

/** Notes the address before the account goes, as it can't be looked up afterwards. */
function aboutToDelete(token) {
  const { email } = findAccount(token);
  if (email) CacheService.getScriptCache().put(shorten(token), email, 900);
  return !!email;
}
function accountDeleted(token) {
  const cache = CacheService.getScriptCache();
  const email = cache.get(shorten(token));
  if (!email || findAccount(token).problem.indexOf('USER_NOT_FOUND') !== 0) return false;
  cache.remove(shorten(token));
  send(email, DELETED);
  return true;
}
const shorten = token =>
  Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token));

function send(email, { subject, title, lines }) {
  const words = lines.map(line => '<p style="margin:0 0 16px;font-size:16px;line-height:1.5">' + line + '</p>').join('');
  MailApp.sendEmail({
    to: email,
    subject,
    name: 'Outworded',
    body: [title, ...lines, GAME].join('\n\n'),
    htmlBody:
      '<div style="max-width:440px;margin:0 auto;padding:28px;border-radius:20px;background:#0b1a3a;color:#eef4ff;font-family:Arial,sans-serif">' +
      '<h1 style="margin:0 0 16px;font-size:24px">' + title + '</h1>' + words +
      '<a href="' + GAME + '" style="display:inline-block;padding:12px 24px;border-radius:14px;background:#4be8a4;color:#0b1a3a;font-weight:bold;text-decoration:none">Open Outworded</a></div>',
  });
}

/** Run this once by hand. It asks for permission, then emails you one of each. */
function tryIt() {
  const { problem } = findAccount('test');
  if (problem.indexOf('INVALID_ID_TOKEN') !== 0) throw new Error('Something is wrong: ' + problem);
  const me = Session.getEffectiveUser().getEmail();
  send(me, CHANGED);
  send(me, DELETED);
}
