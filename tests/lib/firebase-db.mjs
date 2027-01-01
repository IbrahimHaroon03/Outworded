// The test's own small database, with the rules in firestore.rules written out by hand.
/** @param {() => number} now */
export function makeDatabase(now) {
  const users = {},
    docs = {},
    made = {},
    writes = [],
    mails = [],
    // `checksEmail` is off for the cases that aren't about emails, so that every account counts as confirmed
    set = { down: false, oldRules: false, noStats: false, checksEmail: false, badAddress: false };
  let n = 0;
  const good = d => typeof d.name === 'string' && d.name.length > 0 && d.name.length <= 16;
  const only = (d, k) => Object.keys(d).every(x => k.includes(x));
  function allowed(uid, op, path, nw) {
    const s = path.split('/'),
      me = x => !!uid && uid === x,
      old = docs[path],
      write = op === 'create' || op === 'update';
    if (s[0] === 'users' && s.length === 2) return me(s[1]);
    if (s[0] === 'users' && s[2] === 'inbox')
      return op === 'get' || op === 'list'
        ? me(s[1])
        : op === 'delete'
          ? me(s[1]) || (!set.oldRules && me(s[3]))
          : me(s[3]) && good(nw) && only(nw, ['name']);
    if (!set.oldRules && s[0] === 'users' && s[2] === 'friends')
      return write
        ? good(nw) && only(nw, ['name']) && (me(s[1]) || (me(s[3]) && (!!old || !!docs[`users/${s[3]}/inbox/${s[1]}`])))
        : op === 'delete'
          ? me(s[1]) || me(s[3])
          : me(s[1]);
    if (!set.oldRules && !set.noStats && s[0] === 'users' && s[2] === 'stats')
      return write || op === 'delete' ? me(s[1]) : me(s[1]) || (!!uid && !!docs[`users/${s[1]}/friends/${uid}`]);
    if (s[0] === 'codes') {
      const mine = d => me(d.uid) && good(d) && only(d, ['uid', 'name', 'login']);
      return op === 'get'
        ? true
        : op === 'create'
          ? mine(nw)
          : op === 'update'
            ? me(old.uid) && mine(nw)
            : op === 'delete'
              ? !!old && me(old.uid)
              : false;
    }
    if (s[0] === 'daily' && s[2] === 'scores')
      return op === 'get'
        ? me(s[3]) || (!!uid && !!docs[`users/${s[3]}/friends/${uid}`] && !!docs[`daily/${s[1]}/scores/${uid}`])
        : op === 'create'
          ? me(s[3]) && good(nw) && only(nw, ['name', 's', 'n', 'w']) && nw.s < 5000 && nw.w.length === nw.n
          : op === 'delete'
            ? me(s[3])
            : false;
    return false;
  }
  const fail = c => {
    throw c;
  };
  const byId = uid => Object.values(users).find(u => u.uid === uid);
  /** What a phone's told about an account. */
  const seen = u => ({
    uid: u.uid,
    email: u.email,
    google: u.google,
    session: u.session || 0,
    verified: !set.checksEmail || !!u.verified,
    providers: [...(u.pw ? ['password'] : []), ...(u.google || !set.checksEmail ? ['google.com'] : [])],
  });
  const ops = {
    get: (uid, p) => (allowed(uid, 'get', p) ? (docs[p] ?? null) : fail('permission-denied')),
    set: (uid, p, v) => {
      if (!allowed(uid, docs[p] ? 'update' : 'create', p, v)) fail('permission-denied');
      if (!docs[p]) made[p] = now();
      docs[p] = v;
      writes.push(['set', p, v]);
      return null;
    },
    delete: (uid, p) => {
      if (docs[p] && !allowed(uid, 'delete', p)) fail('permission-denied');
      delete docs[p];
      writes.push(['delete', p]);
      return null;
    },
    list: (uid, p) =>
      allowed(uid, 'list', p + '/x')
        ? Object.keys(docs)
            .filter(k => k.startsWith(p + '/') && k.split('/').length === p.split('/').length + 1)
            .sort()
            .map(k => [k, docs[k]])
        : fail('permission-denied'),
    signUp: (_, email, pw) => {
      if (users[email]) fail('auth/email-already-in-use');
      return seen((users[email] = { email, pw, uid: ('user' + ++n).padEnd(28, 'x') }));
    },
    signIn: (_, email, pw) => (pw && users[email]?.pw === pw ? seen(users[email]) : fail('auth/invalid-credential')),
    look: (uid, session) => {
      const user = byId(uid);
      if (!user) return set.checksEmail ? fail('auth/user-not-found') : seen({ uid, email: '' });
      return (user.session || 0) === (session || 0) ? seen(user) : fail('auth/user-token-expired');
    },
    google: (uid, email) => {
      if (!email) fail('auth/popup-closed-by-user');
      const owner = Object.values(users).find(u => u.google === email);
      if (!uid) {
        const isNew = !owner && !users[email];
        const user = owner || users[email] || (users[email] = { email, uid: ('user' + ++n).padEnd(28, 'x') });
        Object.assign(user, { google: email, verified: true });
        return { ...seen(user), isNew };
      }
      if (owner && owner.uid !== uid) fail('auth/credential-already-in-use');
      byId(uid).google = email;
      return seen(byId(uid));
    },
    leaveGoogle: uid => {
      delete byId(uid).google;
      return seen(byId(uid));
    },
    setPassword: (uid, pw) => {
      const user = byId(uid);
      Object.assign(user, { pw, session: (user.session || 0) + 1 });
      return seen(user);
    },
    /** What swapGoogle() in google/emails.gs does. */
    swapGoogle: (uid, newUid) => {
      const user = byId(uid);
      const { google } = byId(newUid);
      ops.deleteUser(newUid);
      if (user.email === user.google) {
        delete users[user.email];
        users[google] = Object.assign(user, { email: google, session: (user.session || 0) + 1 });
      }
      user.google = google;
      return null;
    },
    mail: (uid, kind, email, back, isNice) => {
      if (set.badAddress && back) fail('auth/unauthorized-continue-uri');
      const isPointless = kind === 'change' ? !!users[email] : kind === 'reset' && !users[email];
      if (!isPointless) mails.push({ kind, email, uid: uid || users[email].uid, code: `code${mails.length}`, isNice: !!isNice }); // the real one doesn't say either
      return null;
    },
    deleteUser: uid => {
      for (const e in users) if (users[e].uid === uid) delete users[e];
      writes.push(['deleteUser', uid]);
      return null;
    },
  };
  return {
    users,
    docs,
    set,
    mails,
    /** The same things the links do, when they're opened on Outworded's own page. */
    ask(what, { oobCode, newPassword, email, password }) {
      const wrong = message => ({ error: { message } });
      if (what === 'signInWithPassword') {
        return users[email]?.pw === password ? { idToken: users[email].uid } : wrong('INVALID_LOGIN_CREDENTIALS');
      }
      if (what === 'sendOobCode') {
        ops.mail(null, 'reset', email);
        return { email };
      }
      const mail = mails.find(({ code }) => code === oobCode);
      if (!mail || mail.isUsed) return wrong('INVALID_OOB_CODE');
      const user = byId(mail.uid);
      if (what === 'resetPassword' && !newPassword) return { email: mail.email };
      if (newPassword === 'password') return wrong('WEAK_PASSWORD : Password should be stronger');
      mail.isUsed = true;
      if (newPassword) user.pw = newPassword;
      else if (mail.email !== user.email) {
        delete users[user.email];
        users[mail.email] = user;
      }
      if (mail.kind !== 'confirm') user.session = (user.session || 0) + 1;
      Object.assign(user, { email: mail.email, verified: true });
      return { email: mail.email };
    },
    /** Taps the link in the newest email. `newPassword` is what they choose, if it's that kind. */
    tapLink(newPassword) {
      const { kind, email, uid } = mails.at(-1);
      const user = byId(uid);
      if (kind === 'change') {
        delete users[user.email];
        users[email] = user;
      }
      if (kind === 'reset') user.pw = newPassword;
      if (kind !== 'confirm') user.session = (user.session || 0) + 1; // ends every sign-in
      Object.assign(user, { email, verified: true });
    },
    takeWrites: () => writes.splice(0),
    /** What Google's own address gives for a collection: just enough to say when each record was made. */
    listTimes(uid, p) {
      return {
        documents: ops.list(uid, p).map(([k]) => ({ name: `x/${k}`, createTime: new Date(made[k]).toISOString() })),
      };
    },
    run(json) {
      const [op, ...a] = JSON.parse(json);
      try {
        if (set.down) fail('unavailable');
        return JSON.stringify({ value: ops[op](...a) });
      } catch (e) {
        return JSON.stringify({ error: typeof e === 'string' ? e : String(e) });
      }
    },
  };
}
