// Stands in for fb.js (Google's Firebase library). Every read and write goes to the test's own small database, which follows the
// same rules as firestore.rules.
const call = async (...a) => {
  window.__busy(1);
  try {
    const r = await window.__firebase(JSON.stringify(a));
    const x = JSON.parse(r);
    if (x.error) throw Object.assign(new Error(x.error), { code: x.error });
    return x.value;
  } finally {
    window.__busy(-1);
  }
};
const KEY = 'stub-user';
let auth;
const user = v => (v ? { uid: v.uid, email: v.email, getIdToken: async () => v.uid } : null);
const remember = v => {
  v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY);
  auth.currentUser = user(v);
  return { user: auth.currentUser };
};
const me = () => auth?.currentUser?.uid || null;
export const indexedDBLocalPersistence = 1,
  browserLocalPersistence = 2;
export const initializeApp = x => ({ x });
export const initializeAuth = () =>
  (auth = { currentUser: user(JSON.parse(localStorage.getItem(KEY) || 'null')), authStateReady: async () => {} });
export const initializeFirestore = () => ({});
export const doc = (db, ...p) => ({ path: p.join('/'), id: p.at(-1) });
export const collection = doc;
const snap = (path, v) => ({
  id: path.split('/').at(-1),
  ref: { path },
  exists: () => v !== null && v !== undefined,
  data: () => v ?? undefined,
});
export const getDoc = async r => snap(r.path, await call('get', me(), r.path));
export const setDoc = async (r, v) => {
  await call('set', me(), r.path, v);
};
export const deleteDoc = async r => {
  await call('delete', me(), r.path);
};
export const getDocs = async r => ({ docs: (await call('list', me(), r.path)).map(([p, v]) => snap(p, v)) });
export const createUserWithEmailAndPassword = async (a, email, pw) => remember(await call('signUp', null, email, pw));
export const signInWithEmailAndPassword = async (a, email, pw) => remember(await call('signIn', null, email, pw));
export const signOut = async () => {
  remember(null);
};
export const deleteUser = async u => {
  await call('deleteUser', u.uid);
  remember(null);
};
