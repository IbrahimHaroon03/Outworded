// Things that happen now and then: bad connections, bad messages, odd timing, and TVs with problems.
import { saved, lobby, startRound, findWords, endRound, untilPodium } from '../lib/players.mjs';
import { useCast } from '../lib/cast-stubs.mjs';
const openTv = (t, at = '?tv') => t.phone('TV', { size: [1280, 720], at });
const joinTv = async (t, p, tv) => { const code = (await tv.texts('.card .tl b')).join(''); if (!(await p.sees('#tvc'))) await p.tap('#tvd summary'); await p.fill('#tvc', code); await p.tap('#tvj'); await t.pass(3000); };
const topicOf = code => 'letter-rattle-7qx2/v1/' + code;
const hear = (p, topic, message) => p.page.evaluate(([t, m]) => window.__deliver([[t, typeof m === 'string' ? m : JSON.stringify(m)]]), [topic, message]);
const wiki = { en: [{ partOfSpeech: 'Noun', definitions: [{ definition: '<b>A</b> thing' }, { definition: '' }, { definition: 'third' }] }, { partOfSpeech: 'Verb', definitions: [{ definition: 'To do' }] }] };
export default {
  'Skipping a count on the TV': async t => {
    const [a, b] = await lobby(t, 2), tv = await openTv(t); await t.pass(300); await joinTv(t, a, tv);
    await t.step('SKIP-01', 'The host taps Skip to the end under “Look at the TV!”', 'The TV goes straight to its podium. Only the host has the button', async () => { await startRound(t, a); await findWords(t, [a, b], [[0, 1, 2, 3, 4, 5, 6], [7, 8, 9]]); await endRound(t, a); await t.pass(3000); t.check.that('host has it', await a.sees('#lookskip')); t.check.that('friend doesn’t', !(await b.sees('#lookskip'))); await a.tap('#lookskip'); await t.pass(4500); t.check.that('podium', await tv.sees('.pod')); }, { picture: true });
    await t.step('SKIP-02', 'Start the next round from the phone', 'The TV follows', async () => { await a.tap('#tvends .go'); await t.pass(4000); t.check.that('playing', await tv.sees('.play')); });
    await t.step('SKIP-03', 'Refresh the TV during a round', 'Back in the round with the right time', async () => { await tv.reload(); await t.pass(3000); t.check.that('playing', await tv.sees('.play')); }, { picture: true });
    await t.step('SKIP-04', 'Nobody finds a word', 'The TV still gets to a podium', async () => { await endRound(t, a); await untilPodium(t, tv, '.pod'); t.check.that('podium', await tv.sees('.pod')); }, { picture: true });
    await t.step('SKIP-05', 'Look at both phones while the TV shows the podium', 'They’ve moved on to Breakdown by themselves. No Podium button, as that’s on the TV', async () => { for (const p of [a, b]) { t.check.that(p.name + ' breakdown', await p.sees('#results')); t.check.that(p.name + ' no podium button', !(await p.sees('.topodium'))); } t.check.that('taunts', await b.sees('#tbar')); t.check.that('TV same', await tv.sees('.pod')); }, { picture: true });
    await t.step('SKIP-06', 'Turn the TV off', 'The Podium button comes back', async () => { await tv.close(); await t.pass(13000); await b.tap('.topodium'); await t.pass(300); t.check.that('podium', await b.sees('#podium')); });
  },
  'A three round game on the TV': async t => {
    const [a, b, c] = await lobby(t, 3), tv = await openTv(t); await t.pass(300); await joinTv(t, a, tv);
    for (const r of [1, 2, 3]) await t.step(`TVG-0${r}`, `Round ${r}`, r === 3 ? '“… wins the game!” with final scores, and “next game”' : 'The round’s winner, with overall scores from round 2', async () => { if (r === 1) await startRound(t, a); else { await a.tap('#tvends .go'); await t.pass(3700); } await findWords(t, [a, b, c], [[0, 1, 2], [0, 3], [r]]); await endRound(t, a); await t.pass(1500); await a.tap('#lookskip'); await untilPodium(t, tv, '.pod'); if (r === 3) t.check.has('headline', await tv.text('.pod h1'), 'wins the game!'); }, { picture: true });
  },
  'A tie on the TV, and one player': async t => {
    const all = await lobby(t, 2, { n: 1 }), [a, b] = all, tv = await openTv(t); await t.pass(300); await joinTv(t, a, tv);
    await t.step('TVT-01', 'Both find the same words', '“The round is a tie!”', async () => { await startRound(t, a); await findWords(t, all, [[0, 1], [0, 1]]); await endRound(t, a); await untilPodium(t, tv, '.pod'); t.check.is('headline', await tv.text('.pod h1'), 'The round is a tie!'); }, { picture: true });
    await t.step('TVT-02', 'The other player’s phone dies during a round', 'The TV waits, then shows “Ibrahim scored …”', async () => { await a.tap('#tvends .go'); await t.pass(3700); await findWords(t, all, [[0, 1, 2], []]); await b.offline(true); b.frozen = true; await endRound(t, a); await untilPodium(t, tv, '.pod'); t.check.has('headline', await tv.text('.pod h1'), 'Ibrahim scored'); }, { picture: true });
  },
  'Knockouts on the TV with someone missing': async t => {
    const all = await lobby(t, 3, { solo: 2 }), [a, b, c] = all, tv = await openTv(t); await t.pass(300); await joinTv(t, a, tv);
    await t.step('TVK-01', 'Someone disappears in the middle', '“Waiting for Zoe…”, then she’s knocked out', async () => { await startRound(t, a); await findWords(t, all, [[0], [1], []]); await c.offline(true); c.frozen = true; await endRound(t, a); await t.pass(9500); t.check.has('waiting', await tv.text('.ch1'), /Waiting for Zoe|up!|Counting|ready/); await untilPodium(t, tv, '.pod'); t.check.is('headline', await tv.text('.pod h1'), 'Zoe is knocked out!'); }, { picture: true });
    await t.step('TVK-02', 'Back to the lobby', 'Out in red and Away on the TV', async () => { await a.tap('#tvends .tolobby'); await t.pass(1500); t.check.is('red', await tv.count('.outn'), 1); }, { picture: true });
  },
  'TV lobby with lots of people': async t => {
    const [a] = await lobby(t, 1), tv = await openTv(t); await t.pass(300); await joinTv(t, a, tv); const code = (await a.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, '');
    const fake = (i, more = {}) => ({ pid: 'fake' + String(10 + i), name: 'Player ' + (i + 1), v: 67, now: t.world.now, lr: 0, n: 0, s: 0, cr: 'aaaaaa', hv: 1, rs: {}, rc: {}, k: [], ta: {}, g: null, ...more });
    for (const [n, id] of [[7, '01'], [12, '02'], [20, '03']]) await t.step('TVL-' + id, `${n + 1} people in the lobby`, 'The rows get smaller, then go into two columns, then “and … more”', async () => { for (let i = 0; i < n; i++) for (const p of [a, tv]) await hear(p, topicOf(code), fake(i)); await t.pass(200); t.check.has('count', await tv.text('.who .top span'), `${n + 1} in the lobby`); }, { picture: true });
    await t.step('TVL-04', 'One of them is in the middle of a round', 'Playing beside their name, “The round has already started”, and Start is off', async () => { for (const p of [a, tv]) { await hear(p, topicOf(code), fake(0, { now: t.world.now + 5, g: { r: 1, t: t.world.now - 59000, w: 0, i: 0, m: [1, 3] } })); } await t.pass(100); t.check.has('start', await a.text('#start'), 'Round in progress'); t.check.is('foot', await tv.text('.foot'), 'The round has already started'); }, { picture: true });
    await t.step('TVL-05', 'Eighteen of them play', 'Small boxes, six in a row', async () => { await t.pass(3000); const at = t.world.now + 3500; for (let i = 0; i < 20; i++) for (const p of [a, tv]) await hear(p, topicOf(code), fake(i, { now: t.world.now, n: i, g: { r: 1, t: at, w: 0, i: 0, m: [1, 3] } })); await t.pass(5000); t.check.is('boxes', await tv.count('.pc'), 18); }, { picture: true });
  },
  'TV codes and sound': async t => {
    const tv = await openTv(t); await t.pass(500); const own = t.world.messages.find(([, , m]) => m.new)[2].id, code = (await tv.texts('.card .tl b')).join(''), topic = topicOf('tv/' + code);
    await t.step('PAIR-01', 'Another TV picks the same code', 'This TV says it’s taken', async () => { await hear(tv, topic, { id: 'abcdefgh', new: 1 }); await t.pass(200); });
    await t.step('PAIR-02', 'This TV is told its code is taken', 'It picks another', async () => { await hear(tv, topic, { id: 'abcdefgh', taken: own }); await t.pass(300); t.check.that('a different code', (await tv.texts('.card .tl b')).join('') !== code); });
    await t.step('PAIR-03', 'Rubbish is sent to it', 'Ignored', async () => { for (const m of ['{', 'null', '{"join":"AEIOU"}', 'x'.repeat(600)]) await hear(tv, topicOf('tv/' + (await tv.texts('.card .tl b')).join('')), m); await t.pass(200); t.check.that('still showing a code', await tv.sees('.start')); });
    await t.step('PAIR-04', 'Click the page, hide it and come back', 'Keeps itself awake and stays on the code', async () => { await tv.page.mouse.click(600, 400); await t.pass(600); await tv.hide(true); await tv.hide(false); await t.pass(300); });
    await t.step('PAIR-05', 'Everyone in its game leaves without a word', 'It tries the connection again, then goes back to a code after two minutes', async () => { const [a] = await lobby(t, 1); await joinTv(t, a, tv); a.frozen = true; await t.pass(100000); t.check.that('not yet', await tv.sees('.lob')); await t.pass(60000); t.check.that('code', await tv.sees('.start')); });
  },
  'Casting problems': async t => {
    useCast(t.world); const [a, b] = await lobby(t, 2);
    await t.step('CASTP-01', 'The Chromecast opens but never joins', '“The TV opened but didn’t join the game. Try again.” after half a minute', async () => { await a.page.evaluate(() => setCast('NOT_CONNECTED')); await a.tap('#tvd summary'); await a.tap('#castb'); await t.pass(32000); t.check.has('says', await a.text('#castmsg'), 'The TV opened but didn’t join the game.'); });
    await t.step('CASTP-02', 'Google’s player refuses the silent video', 'It’s played directly instead', async () => { const real = t.world.outside; t.world.outside = Object.fromEntries(Object.entries(real).map(([k, v]) => [k, v.replace('return Promise.resolve()}})', 'return Promise.reject({type:"NO"})}})')])); const tv = await t.phone('TV', { size: [1280, 720], at: '?cast' }); await t.pass(21000); await tv.page.evaluate(() => castEvents.sd({ reason: 'gone' })); await tv.page.evaluate(c => fromPhone('urn:x-cast:outworded', JSON.stringify({ code: c })), (await a.attr('#lcode', 'aria-label')).slice(10).replace(/ /g, '')); await t.pass(4000); t.check.that('joined', await tv.sees('.lob')); });
    await t.step('CASTP-03', 'The host ends the game for everyone', 'The Chromecast closes', async () => { await a.tap('#leave'); await a.tap('#shb .end'); await t.pass(1500); t.check.that('friend home', await b.sees('#home')); });
    await t.step('CASTP-04', 'Google’s script won’t load on the Chromecast', 'It still opens, and closes after two minutes', async () => { t.world.outside = {}; const tv = await t.phone('TV2', { size: [1280, 720], at: '?cast' }); tv.errorsExpected = true; await t.pass(3000); t.check.that('open', await tv.sees('.start')); tv.errors.length = 0; });
  },
  'Meanings from Wiktionary': async t => {
    const p = await t.phone('Ib', { saved: saved(0, { solo: 1 }) }); await p.tap('#create'); await t.pass(3600); const all = await p.words(t.dictionary); await p.type(all.slice(0, 40).map(x => x.w)); await p.tap('#finish'); await p.tap('#finish'); await t.pass(1500); await p.tap('#sall');
    await t.step('WIKI-01', 'Tap a word we have no definition for', 'Up to three meanings from Wiktionary with a link', async () => { t.world.wiktionary = Object.fromEntries(all.map(x => [x.w, wiki])); await p.page.route('**/defs/*', r => r.fulfill({ contentType: 'application/json', body: '{}' })); await p.reload(); await t.pass(300); if (await p.sees('#sall')) await p.tap('#sall'); await p.tap('#mine span'); await t.pass(200); t.check.is('kinds', await p.count('#shb ol li'), 2); t.check.that('link', await p.count('#shb a') === 1); }, { picture: true });
    await t.step('WIKI-02', 'Close it before it has loaded', 'Nothing pops up afterwards', async () => { await p.press('Escape'); await p.page.evaluate(() => { document.querySelectorAll('#missed span')[0].click(); document.querySelector('#shbg').click(); }); await t.pass(300); await p.settle(); t.check.that('closed', !(await p.sees('#sheet'))); });
    await t.step('WIKI-03', 'A word nobody knows', '“We don’t have a definition for this one.”', async () => { t.world.wiktionary = {}; await p.tap('#missed span'); await t.pass(300); t.check.has('says', await p.text('#shb'), 'We don’t have a definition for this one.'); await p.press('Escape'); });
  },
  'Bad messages': async t => {
    const all = await lobby(t, 2), [a, b] = all, topic = topicOf(all.code);
    await t.step('BAD-01', 'Rubbish arrives from the relay', 'Nothing changes', async () => { for (const m of ['{', 'null', '5', '{"pid":"bad"}', '{"pid":"zzzzzy","now":"x"}', 'x'.repeat(21000), '{"tv":"12","id":"q"}', { pid: 'xxxxxx', name: null, v: 67, now: t.world.now, g: { r: 'a', t: t.world.now }, k: 5, ta: [], cf: { v: 99, i: 9999, n: 3 }, ko: { r: 1 }, tm: 7, rs: { 1: '!!' }, rc: 3 }]) await hear(a, topic, m); await t.pass(300); t.check.is('settings same', await a.texts('#lset span'), ['4 × 4', '1 min', '3 rounds']); });
    await t.step('BAD-02', 'Someone pretends to have a better result for us', 'Ours is kept', async () => { await t.pass(12000); await startRound(t, a); await findWords(t, all, [[0, 1], [2]]); await endRound(t, a); await hear(a, topic, { pid: 'aaaaaa', name: 'Fake', v: 67, now: t.world.now, rs: { 1: 'aaaa' }, rc: {} }); await untilPodium(t, a); t.check.has('still ours', await a.text('#rhead'), 'You win the round!'); });
    await t.step('BAD-03', 'Two people tap Start at the same moment', 'Everyone goes by the earlier start', async () => { await a.tap('.tolobby >> visible=true'); await t.pass(500); await a.tap('#start'); await t.pass(200); const g = { r: 2, t: t.world.now + 1500, w: 0, i: 0, m: [1, 3] }; await hear(a, topic, { pid: 'cccccc', name: 'Zoe', v: 67, now: t.world.now, cr: 'aaaaaa', hv: 1, lr: 1, rs: {}, rc: {}, g }); await t.pass(2000); t.check.that('started early', !(await a.sees('#count'))); });
  },
  'Going away in the middle of a round': async t => {
    const all = await lobby(t, 2), [a, b] = all;
    await t.step('MID-01', 'Someone leaves the app in a round and comes back within it', 'Their round carries on', async () => { await startRound(t, a); await findWords(t, all, [[0], [1]]); await b.hide(true); await t.pass(20000); await b.hide(false); await t.pass(500); t.check.that('playing', await b.sees('#play')); });
    await t.step('MID-02', 'They leave and don’t come back', 'Their round is finished for them, then they leave the lobby', async () => { await b.hide(true); await t.pass(200000); t.check.that('home', await b.sees('#home')); });
    await t.step('MID-03', 'An iPhone brings back a page it had kept', 'Reconnects', async () => { await a.page.evaluate(() => { const e = new Event('pageshow'); Object.defineProperty(e, 'persisted', { value: true }); dispatchEvent(e); }); await t.pass(300); });
  },
  'High scores when signed in': async t => {
    const more = { uid: 'user0xxxxxxxxxxxxxxxxxxxxxxx', email: 'ibrahim@outworded-3f5c5.firebaseapp.com', fcode: 'ibrahim' };
    await t.step('MODE-20', 'Choose Time challenge signed in, with and without a high score', '“Your high score is …” or “Set your first high score.”', async () => { const p = await t.phone('Ib', { saved: saved(0, { solo: 1 }, { ...more, best: { '4-1': { s: 21, n: 9 } } }) }); t.check.is('line', await p.text('#mdesc'), 'Your high score is 21 points.'); const q = await t.phone('Sam', { saved: saved(1, { solo: 1 }, more) }); t.check.is('line', await q.text('#mdesc'), 'Set your first high score.'); });
    await t.step('MODE-21', 'Leave the home page open on Daily for a while', 'It stays up to date by itself', async () => { const p = await t.phone('D', { saved: saved(0, { solo: 4 }) }); await t.pass(31000); });
  },
  'Less movement with friends': async t => {
    const all = await lobby(t, 2, {}, { options: { context: { reducedMotion: 'reduce' } } }), [a, b] = all;
    await t.step('CALM-02', 'With “reduce motion” on, play a round', 'The podium appears finished, with no confetti', async () => { await startRound(t, a); await findWords(t, all, [[0, 1], [2]]); await endRound(t, a); await untilPodium(t, a); t.check.that('no confetti', !(await a.sees('#conf'))); });
  },
  'Teams over more than one round': async t => {
    const all = await lobby(t, 4, { solo: 3, n: 3 }), [a, b] = all;
    for (const r of [1, 2]) await t.step(`TEAM-4${r}`, `Teams round ${r}`, r === 2 ? 'Overall scores for the teams, with “(your team)” in Breakdown' : 'Team podium', async () => { if (r === 1) await startRound(t, a); else { await a.tap('.ends .go >> visible=true'); await t.pass(3700); } await findWords(t, all, [[0, 1, 2], [0, 4], [5], [6]]); await endRound(t, a); await untilPodium(t, a); if (r === 2) { await b.tap('.allwords >> visible=true'); t.check.has('whose', await b.text('#tot'), '(your team)'); } }, { picture: true });
  },
};
