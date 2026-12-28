// Gives version 67's rules and the new ones the same made-up rounds, thousands of them, and checks the answers match exactly.
//   node tests/compare-rules.mjs <folder with version 67> <folder with a --readable build> [how many]
import fs from 'node:fs';
import path from 'node:path';
import { closeBrowser, World } from './lib/world.mjs';

const [oldApp, newApp, times = '1500'] = process.argv.slice(2),
  TRIES = +times;
/** Makes a copy of the app whose insides can be reached with window.__eval. */
function openUp(folder, end) {
  const to = fs.mkdtempSync('/tmp/open-'),
    html = fs.readFileSync(path.join(folder, 'index.html'), 'utf8'),
    at = html.lastIndexOf(end);
  if (at < 0) throw new Error('end of the code not found');
  fs.cpSync(folder, to, { recursive: true, filter: f => !/\/defs|\.git/.test(f) });
  fs.writeFileSync(path.join(to, 'index.html'), `${html.slice(0, at)}\nwindow.__eval=c=>eval(c);\n${html.slice(at)}`);
  return to;
}
const saved = {
  v: 2,
  dict: 8,
  pid: 'aaaaaa',
  name: 'Ibrahim',
  set: { size: 4, min: 1, ml: 3, solo: 0, n: 3, tn: 2, av: 0, rot: 1, snd: 0, mus: 0, vl: 0 },
};
async function open(folder) {
  const w = new World(folder, ''),
    p = await w.phone('x', { saved });
  await w.pass(200);
  return p.page;
}
const oldPage = await open(openUp(oldApp, '\n}\n</script></body>')),
  newPage = await open(openUp(newApp, '})();</script>'));

// Each side answers the same questions about the same state, in the same words.
const oldSide = `(()=>{const side=x=>({id:x.p,name:x.n,words:x.w,points:x.pt,score:x.s,unique:[...x.uq].sort(),doubles:!!x.dbl,average:x.av||0,members:x.mem&&x.mem.map(side)});
const set=j=>{const s=JSON.parse(j);Object.assign(S,s);S.set={...S.set,...s.set}};
return{load(j,peers){set(j);room={on:()=>true,peers:()=>peers.map(q=>({...q,up:q.up,g:q.g&&{r:q.g.r,t:q.g.t,w:q.g.w?1:0,i:isSet(q.g.i)?q.g.i:0,e:q.g.e?1:0,m:gameOk(q.g.m)?q.g.m:null}})),set(){}};calm=0;hostSeen=Date.now()},
settings:i=>{const u=unpack(i);return[u.size,u.min,u.ko,u.ml,u.tm,u.av,pack(u)]},
board:(c,r)=>{const b=board(c,r);return[b.g,b.words,goodOf(b)]},pathOf:(c,r,w)=>{const b=board(c,r);return[path(b.g,b.n,w),miniGrid(b,w)]},squash:(c,r,k)=>{const b=board(c,r),f=b.words.filter((_,i)=>i%k===0);return[mask(b,f),unmask(b,mask(b,f)).join()===f.join()]},
sides:r=>sides(r).map(side),score:r=>score(r).map(side),overall:r=>{const o=overall(r);return[o.M,o.T.map(t=>[t.p,t.n,t.s]),o.nth,o.fin]},
plan:r=>{rv={r,b:board(S.code,r)};const u=plan(sides(r)),x=[u,rv.L,rv.T,rv.uAt,rv.end,rv.max];rv=null;return x},
ko:r=>{const v=verdict(r);return[v&&{out:v.out,left:v.left,win:v.win},koLine(r,v),S.kwon]},
start:()=>{const s=startState();return[s.txt,s.off,s.hint,!!s.uneven,s.G,s.H,!!s.go,S.ta]},next:()=>[liveRound(),gameNext(),lob().ko?koNext():0,roundName(liveRound(),gameNext()),hostNow(),koPrev()],
labels:ids=>ids.map(i=>[tint(i),koTag(i),absent(i)]),stats:f=>sums(f),friend:o=>sumsClean(o),clean:x=>[koClean(x),tmClean(x),isKick(x),!!isTa(x),gameOk(x)],
small:n=>[ord(n),plural(n,'word'),both(['a','b','c','d'].slice(0,n%5)),streak(),dayCode(dayKey()),dayBest(),dayBest(dayKey()),bkey({size:4+n%3,min:1+n%3,ml:3+n%3})],name:x=>clean(x),code:x=>dec(x)&&dec(x).code,saved:()=>{const c=JSON.parse(JSON.stringify(S));delete c.from;return c}}})()`;
const N = {};
const newCode = fs.readFileSync(path.join(newApp, 'index.html'), 'utf8');
/** A name in the joined file: esbuild adds a number when two files use the same one. */
const from = (file, name) => {
  const part = newCode.slice(newCode.indexOf(`// src/js/${file}\n`)),
    found = part.match(new RegExp(`(?:function|var|let|const) (${name}\\d*)\\b`));
  if (!found) throw new Error(`${name} isn't in ${file}`);
  return found[1];
};
const use = (file, ...names) =>
  names.forEach(name => {
    N[name] = from(file, name);
  });
use('core/settings.js', 'packSettings', 'unpackSettings', 'readGameCode');
use('state/roundInfo.js', 'boardFor', 'everydayWords', 'roundName', 'nextSettings');
use('core/grid.js', 'findPath');
use('ui/gridPicture.js', 'gridPicture');
use('core/bits.js', 'packWords', 'unpackWords');
use('game/scoring.js', 'scoreRound', 'sidesOf', 'overallScores');
use('game/count.js', 'planCount', 'openCount', 'clearCount');
use('game/knockouts.js', 'knockoutResult', 'knockoutHeadline', 'knockoutLabel', 'nextKnockout', 'knockoutInProgress');
use('game/startRules.js', 'startRules', 'nextGame');
use('net/room.js', 'room', 'listening', 'nextRound', 'isGoneForGood');
use('net/host.js', 'hostId');
use('ui/playerColours.js', 'colourOf');
use('game/stats.js', 'summariseStats', 'readFriendStats');
use('net/checks.js', 'readKnockout', 'readTeamRound', 'isRemovedList', 'areTeamChoices', 'isGame');
use('net/messages.js', 'readPhoneState');
use('core/text.js', 'ordinal', 'plural', 'joinNames', 'cleanName');
use('game/daily.js', 'dailyStreak', 'dailyCode', 'dateKey', 'bestDaily');
use('game/highScores.js', 'highScoreKey');
use('state/store.js', 'state');
use('state/savedNames.js', 'fromSaved', 'toSaved');
const COUNT = newCode.match(/^ {2}var (count\d*) = null;$/m)[1];
const newSide = `(()=>{const side=x=>({id:x.id,name:x.name,words:x.words,points:x.points,score:x.score,unique:[...x.unique].sort(),doubles:!!x.doubles,average:x.average||0,members:x.members&&x.members.map(side)});
const N={${Object.entries(N)
  .filter(([k]) => k !== 'room')
  .map(([k, v]) => `${k}:${v}`)
  .join(',')}},S=N.state;
return{load(j,peers){const s=N.fromSaved(JSON.parse(j)),set=s.settings;Object.assign(S,s);S.settings={...S.settings,...set};${N.room}={isOn:()=>true,peers:()=>peers.map(q=>({...N.readPhoneState(q,0),online:q.up})),set(){}};N.listening.since=0;N.listening.hostAt=Date.now()},
settings:i=>{const u=N.unpackSettings(i);return[u.size,u.minutes,u.knockout,u.minLetters,u.teams,u.average,N.packSettings(u)]},
board:(c,r)=>{const b=N.boardFor(c,r);return[b.letters,b.words,N.everydayWords(b)]},pathOf:(c,r,w)=>{const b=N.boardFor(c,r);return[N.findPath(b.letters,b.size,w),N.gridPicture(b,w)]},squash:(c,r,k)=>{const b=N.boardFor(c,r),f=b.words.filter((_,i)=>i%k===0);return[N.packWords(b,f),N.unpackWords(b,N.packWords(b,f)).join()===f.join()]},
sides:r=>N.sidesOf(r).map(side),score:r=>N.scoreRound(r).map(side),overall:r=>{const o=N.overallScores(r);return[o.game,o.scores.map(t=>[t.id,t.name,t.score]),o.roundInGame,o.isFinal]},
plan:r=>{S.round=r;N.openCount();const u=N.planCount(N.sidesOf(r)),c=${COUNT},x=[u,c.words,c.times,c.doubleAt,c.endsAt,c.highest];N.clearCount();return x},
ko:r=>{const v=N.knockoutResult(r);return[v&&{out:v.out,left:v.left,win:v.winner},N.knockoutHeadline(r,v),S.knockoutsWon]},
start:()=>{const s=N.startRules();return[s.label,!!s.blocked,s.hint,s.suggestAverage,s.game,s.host,!!s.goesOn,S.teamChoices]},next:()=>[N.nextRound(),N.nextGame(),N.nextSettings().knockout?N.nextKnockout():0,N.roundName(N.nextRound(),N.nextGame()),N.hostId(),N.knockoutInProgress()],
labels:ids=>ids.map(i=>[N.colourOf(i),N.knockoutLabel(i),N.isGoneForGood(i)]),stats:f=>N.summariseStats(f),friend:o=>N.readFriendStats(o),clean:x=>[N.readKnockout(x),N.readTeamRound(x),N.isRemovedList(x),!!N.areTeamChoices(x),N.isGame(x)],
small:n=>[N.ordinal(n),N.plural(n,'word'),N.joinNames(['a','b','c','d'].slice(0,n%5)),N.dailyStreak(),N.dailyCode(N.dateKey()),N.bestDaily(),N.bestDaily(N.dateKey()),N.highScoreKey({size:4+n%3,minutes:1+n%3,minLetters:3+n%3})],name:x=>N.cleanName(x),code:x=>N.readGameCode(x),saved:()=>JSON.parse(JSON.stringify(N.toSaved(S)))}})()`;
await oldPage.evaluate(c => {
  window.side = __eval(c);
}, oldSide);
await newPage.evaluate(c => {
  window.side = __eval(c);
}, newSide);

// ---------- made-up situations ----------
let seed = 12345;
const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed >>> 8) / 2 ** 24;
  },
  below = n => Math.floor(random() * n),
  pick = list => list[below(list.length)],
  maybe = chance => random() < chance;
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ',
  IDS = ['aaaaaa', 'bbbbbb', 'cccccc', 'dddddd', 'eeeeee', 'ffffff', 'a1b2c3', 'zz9zz9'],
  NAMES = ['Ibrahim', 'Sam', 'Zoe', 'Maryam', 'Olly', 'Tom', 'Una', 'Vi'];
const code = () => LETTERS[below(16)] + Array.from({ length: 4 }, () => pick([...LETTERS])).join('');
let asked = 0,
  wrong = 0;
async function ask(name, ...args) {
  asked++;
  const run = ([n, a]) => {
    try {
      return JSON.stringify(window.side[n](...a));
    } catch (e) {
      return `error ${e.message}`;
    }
  };
  const [x, y] = await Promise.all([oldPage.evaluate(run, [name, args]), newPage.evaluate(run, [name, args])]);
  const same =
    x === y || (name === 'saved' && JSON.stringify(sorted(JSON.parse(x))) === JSON.stringify(sorted(JSON.parse(y))));
  if (same) return x && !x.startsWith('error') ? JSON.parse(x) : null;
  if (wrong++ < 12) {
    let i = 0;
    while (x?.[i] === y?.[i]) i++;
    console.log(
      `DIFFERENT ${name} ${JSON.stringify(args).slice(0, 160)}\n   v67 …${x?.slice(Math.max(0, i - 80), i + 160)}\n   new …${y?.slice(Math.max(0, i - 80), i + 160)}`,
    );
  }
  return null;
}
const sorted = v =>
  Array.isArray(v)
    ? v.map(sorted)
    : v && typeof v === 'object'
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map(k => [k, sorted(v[k])]),
        )
      : v;
const settle = async (state, peers = []) => {
  await Promise.all(
    [oldPage, newPage].map(p => p.evaluate(([s, q]) => window.side.load(s, q), [JSON.stringify(state), peers])),
  );
};

for (let i = 0; i < 720; i++) await ask('settings', i);
for (let i = 0; i < 130; i++) await ask('small', i);
for (const name of ['  Sam ', '', null, 'x'.repeat(40), 'a\u200bb\u0001c', '😀 Zoë', 5]) await ask('name', name);
for (const text of ['bcdfg', 'AEIOU', 'BCDF', ' bcdfg ', 'ZBCDF', 'WBCDF', null, 'BCDFGH']) await ask('code', text);
console.log(`settings and text: ${asked} asked, ${wrong} different`);

const boards = [];
for (let i = 0; i < Math.min(400, TRIES); i++) {
  const c = code(),
    r = maybe(0.2) ? 900 : 1 + below(30),
    n = below(720);
  await settle({ code: c, rset: maybe(0.5) ? { [`${c}-${r}`]: n } : {}, res: {} });
  const board = await ask('board', c, r);
  if (!board) continue;
  boards.push([c, r]);
  await ask('squash', c, r, 1 + below(7));
  for (const word of [pick(board[1]), pick(board[1]), 'zebra', 'quit']) if (word) await ask('pathOf', c, r, word);
}
console.log(`boards: ${asked} asked, ${wrong} different`);

const B32 = 'abcdefghijklmnopqrstuvwxyz234567',
  packed = () =>
    Array.from({ length: 1 + below(60) }, () => pick(maybe(0.5) ? [...B32] : ['a', 'a', 'a', 'b', 'e'])).join('');
for (let i = 0; i < TRIES; i++) {
  const c = pick(boards)[0],
    rounds = 1 + below(4),
    kind = pick(['classic', 'classic', 'ko', 'teams', 'teams']),
    people = 1 + below(IDS.length - 1),
    teams = 2 + below(4),
    average = below(2),
    limit = pick([0, 1, 3, 5]);
  const S = {
    code: c,
    solo: false,
    daily: '',
    act: null,
    res: { [c]: {} },
    rset: {},
    mt: {},
    ko: {},
    tm: {},
    ta: {},
    kick: maybe(0.2) ? [[pick(IDS), maybe(0.5) ? 'v1' : '']] : [],
    cr: maybe(0.6) ? 'aaaaaa' : pick(IDS),
    hv: 1,
    kwon: {},
    round: rounds,
    hist: {},
    days: {},
    best: {},
    view: 'lobby',
    cf: maybe(0.9) ? { v: 1, i: below(720), n: pick([0, 1, 3, 5, 10]) } : null,
    pid: 'aaaaaa',
    set: { tn: 2, av: average },
  };
  if (S.cf && kind === 'ko') S.cf.i -= S.cf.i % 2 ? 0 : -1;
  const packedSettings =
    (kind === 'ko' ? 1 : 0) + 24 * (kind === 'teams' ? 3 * (teams - 1) : 0) + (kind === 'teams' && average ? 360 : 0);
  if (S.cf && kind === 'teams' && maybe(0.7)) S.cf.i = packedSettings + 2 * below(4);
  for (let r = 1; r <= rounds; r++) {
    const key = `${c}-${r}`,
      playing = IDS.slice(0, people).filter(() => maybe(0.95));
    S.res[c][r] = Object.fromEntries(
      playing.filter(() => maybe(0.95)).map(id => [id, { n: NAMES[IDS.indexOf(id)], m: maybe(0.1) ? 'a' : packed() }]),
    );
    if (maybe(0.1) && S.res[c][r].aaaaaa && playing[1]) S.res[c][r][playing[1]] = { ...S.res[c][r].aaaaaa, n: 'Twin' };
    S.rset[key] = packedSettings;
    if (maybe(0.9)) S.mt[key] = [1, limit];
    if (kind === 'ko')
      S.ko[key] = { r, s: maybe(0.8) ? 1 : r, i: 1, p: playing.map(id => [id, NAMES[IDS.indexOf(id)]]) };
    if (kind === 'teams') S.tm[key] = { r, p: playing.map(id => [id, NAMES[IDS.indexOf(id)], below(teams)]) };
    S.hist[key] = {
      i: packedSettings,
      s: below(90),
      n: 1 + below(30),
      w: ['late', 'tale', 'steal'].slice(0, below(4)),
      p: 1 + below(4),
      solo: below(2),
      dy: maybe(0.1) ? 1 : 0,
      ...(maybe(0.5) ? { ln: { 3: 2, 5: 1 } } : {}),
    };
  }
  for (const id of IDS) if (maybe(0.7)) S.ta[id] = below(5);
  for (let d = 0; d < 6; d++) if (maybe(0.6)) S.days[`2026-12-${28 - d}`] = { s: below(60), n: 3, w: ['late'] };
  for (const k of ['4-1', '5-3-4', '6-5-5']) if (maybe(0.5)) S.best[k] = { s: below(99), n: 9 };
  const now = Date.UTC(2026, 11, 28, 12),
    others = IDS.slice(1, people)
      .filter(() => maybe(0.85))
      .map(id => ({
        pid: id,
        name: NAMES[IDS.indexOf(id)],
        v: maybe(0.95) ? 67 : 66,
        up: maybe(0.9),
        se: maybe(0.5) ? 'v1' : undefined,
        lr: rounds,
        n: below(9),
        s: below(30),
        rs: maybe(0.8) ? { [rounds]: 'abc' } : {},
        g: maybe(0.6)
          ? { r: rounds, t: now - below(100000), w: maybe(0.1) ? 1 : 0, i: below(720), e: 0, m: [1, 3] }
          : null,
      }));
  await settle(S, others);
  await ask('ko', rounds);
  await ask('next');
  await ask('labels', IDS);
  if (!maybe(0.2) || kind !== 'teams') await ask('start');
  if (Object.keys(S.res[c][rounds]).length) {
    await ask('score', rounds);
    await ask('sides', rounds);
    await ask('overall', rounds);
    await ask('plan', rounds);
  }
  await ask('stats', maybe(0.5));
  await ask('saved');
}
console.log(`rounds: ${asked} asked, ${wrong} different`);

const odd = [
  null,
  1,
  'x',
  [],
  {},
  [1, 3],
  [0, 3],
  [5, 4],
  { r: 1, s: 1, i: 3, p: [['aaaaaa', 'Sam', 1]] },
  { r: 2, s: 3, i: 3, p: [['aaaaaa', 'Sam']] },
  { r: 1, s: 1, i: 900, p: [] },
  {
    r: 1,
    p: [
      ['bad', 'Sam', 1],
      ['bbbbbb', ' Zoe ', 9],
    ],
  },
  [['aaaaaa', '']],
  [['aaaaaa', 'TOOLONGX']],
  { aaaaaa: 1 },
  { aaaaaa: 7 },
  { bad: 1 },
];
for (const x of odd) await ask('clean', x);
for (const x of [
  {},
  {
    hm: 'Default',
    hs: '12',
    ln: { 3: 4, 99: 1, 5: 'x' },
    tc: [[4, 1, 3, 9, 2], [1], 'x'],
    lw: ['late', 'BAD', 5],
    sd: '2026-12-27',
    st: 4,
  },
  { hm: 'Rude', st: 4, sd: '2026-12-20', n: -5, w: 1e12 },
])
  await ask('friend', x);
console.log(`${asked} questions asked, ${wrong} answered differently`);
await closeBrowser();
process.exit(wrong ? 1 : 0);
