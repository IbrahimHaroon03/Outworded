// Shared set-up for the test cases: phones that already have a name, and lobbies with people in them.
const IDS = ['aaaaaa', 'bbbbbb', 'cccccc', 'dddddd', 'eeeeee', 'ffffff', 'gggggg'],
  NAMES = (process.env.NAMES || 'Ibrahim Sam Zoe Maryam Olly Tom Una').split(' ');
export const saved = (i = 0, set = {}, more = {}) => ({
  v: 2,
  dict: 8,
  pid: IDS[i],
  name: NAMES[i],
  set: { size: 4, min: 1, ml: 3, solo: 0, n: 3, tn: 2, av: 0, rot: 1, snd: 1, mus: 1, vl: 3, ...set },
  ...more,
});
export const names = NAMES;

// Makes a lobby on the first phone and brings the others in by invite link. Gives back the phones, the host first.
export async function lobby(t, players, set = {}, { more = {}, options = {} } = {}) {
  const host = await t.phone(NAMES[0], { saved: saved(0, set, more[0]), ...options });
  await host.tap('#create');
  await t.pass(300);
  const code = (await host.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, ''),
    all = [host];
  for (let i = 1; i < players; i++) {
    all.push(await t.phone(NAMES[i], { saved: saved(i, {}, more[i]), at: '#' + code, ...options }));
    await t.pass(300);
  }
  await t.pass(2500);
  all.code = code;
  return all;
}
// Starts the round and waits for the countdown to finish.
export async function startRound(t, host) {
  await host.tap('#start >> visible=true');
  await t.pass(3700);
}
// Every phone swipes some words: `plan` gives each phone the places in the word list to use, so what's shared and unique is known.
export async function findWords(t, phones, plan) {
  const all = await phones[0].words(t.dictionary),
    used = [];
  for (const [i, picks] of plan.entries()) {
    const w = picks.map(k => all[k < 0 ? all.length + k : k]).filter(Boolean);
    for (const { p } of w) await phones[i].swipe(p);
    used.push(w.map(x => x.w));
    await t.pass(100);
  }
  return { all, used };
}
export async function endRound(t, host) {
  await host.tap('#finish');
  await host.tap('#finish');
  await t.pass(300);
}
export const points = w => w.length - 2;
// Waits for the count to finish and the crown to land.
export async function untilPodium(t, p, sel = '#podium') {
  for (let i = 0; i < 90 && !(await p.sees(sel)); i++) await t.pass(1000);
  await t.pass(2500);
}
