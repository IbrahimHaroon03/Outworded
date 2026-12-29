// The test's own small database, with the rules in firestore.rules written out by hand.
/** @param {() => number} now */
export function makeDatabase(now) {
  const users = {},
    docs = {},
    made = {},
    writes = [],
    set = { down: false, oldRules: false, noStats: false };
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
      return (users[email] = { email, pw, uid: ('user' + ++n).padEnd(28, 'x') });
    },
    signIn: (_, email, pw) => (users[email]?.pw === pw ? users[email] : fail('auth/invalid-credential')),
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
