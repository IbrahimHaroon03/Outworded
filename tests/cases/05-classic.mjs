import { saved, lobby, startRound, findWords, endRound, points } from '../lib/players.mjs';
export default {
  'A three round game with three players': async t => {
    const all = await lobby(t, 3), [a, b, c] = all; let w;
    await t.step('ROUND-01', 'The host taps Start round 1', 'Every phone counts down together', async () => { t.check.is('button', await a.text('#start'), 'Start round 1'); await a.tap('#start'); await t.pass(700); for (const p of all) t.check.that(p.name + ' counting', await p.sees('#count')); }, { picture: true });
    await t.step('ROUND-02', 'The countdown ends', 'Everyone has the same letters, and the same time left', async () => { await t.pass(3000); const g = await Promise.all(all.map(p => p.texts('#grid b'))); t.check.that('same letters', g.every(x => x.join() === g[0].join())); t.check.is('label', await b.text('#pround'), 'Round 1 of 3'); }, { picture: true });
    await t.step('ROUND-03', 'Everyone finds words', 'Each phone shows how many words everyone has, most first, but not what they are', async () => { w = await findWords(t, all, [[0, 1, 2, 3, 4], [0, 1, 5], [0, 6]]); await t.pass(300); t.check.is('counts', await b.texts('#riv div'), ['I 5', 'S 3', 'Z 2']); }, { picture: true });
    await t.step('ROUND-04', 'A friend without the lead tries to finish', 'They have no finish button. Only the host can end it', async () => { t.check.that('no button', !(await b.sees('#finish'))); t.check.is('host’s says', await a.text('#finish'), 'End round for everyone'); });
    await t.step('ROUND-05', 'The host taps End round for everyone once', '“Tap again to end it for everyone”', async () => { await a.tap('#finish'); t.check.is('asks', await a.text('#finish'), 'Tap again to end it for everyone'); });
    await t.step('ROUND-06', 'Taps again', 'The round ends on every phone and the count begins with shared words', async () => { await a.tap('#finish'); await t.pass(2500); for (const p of all) t.check.that(p.name, await p.sees('#counting')); }, { picture: true });
    for (let i = 7; i < 12; i++) await t.step('ROUND-' + String(i).padStart(2, '0'), 'Watch the count', 'Each word shows on the grid with its points, columns climb, and long words get a celebration with sparks and a bigger sound', async () => { await t.pass(1600); }, { picture: true });
    await t.step('ROUND-12', 'Let the count finish', 'A podium: bars rise from third to first, a crown lands, confetti, and a winning tune', async () => { await t.pass(14000); t.check.has('headline', await a.text('#rhead'), 'You win the round!'); t.check.has('others', await b.text('#rhead'), 'Ibrahim wins the round!'); const s = k => w.used[k].reduce((n, x) => n + points(x) * (w.used.flat().filter(y => y === x).length === 1 ? 2 : 1), 0); t.check.is('scores', await a.page.$$eval('#stand .st', x => x.map(e => e.querySelector('.f span').textContent + ' ' + e.querySelector('.b b').textContent)), ['Sam ' + s(1), 'You ' + s(0), 'Zoe ' + s(2)]); t.check.is('found', await a.text('#facts b'), String(new Set(w.used.flat()).size)); }, { picture: true });
    await t.step('ROUND-13', 'Tap Breakdown', 'Unique and shared words, words by length, everyone else’s words, and good ones missed', async () => { await b.tap('.allwords'); t.check.has('unique', await b.text('#ut'), 'Your unique words (1)'); t.check.has('shared', await b.text('#mt'), 'Words you shared (2)'); t.check.is('others', await b.texts('#others h2'), ['Ibrahim’s words', 'Zoe’s words']); }, { picture: true });
    await t.step('ROUND-14', 'Tap Podium', 'Straight back to the podium without counting again', async () => { await b.tap('.topodium'); await t.pass(3000); t.check.that('podium', await b.sees('#podium')); });
    await t.step('ROUND-15', 'The host taps Start next round', 'Round 2 of 3 starts for everyone, with new letters', async () => { await a.tap('.ends .go'); await t.pass(3700); t.check.is('label', await c.text('#pround'), 'Round 2 of 3'); });
    await t.step('ROUND-16', 'Play it, then skip the count on one phone', 'Only that phone jumps to the podium; the overall scores are underneath', async () => { await findWords(t, all, [[0], [1, 2, 3], [4]]); await endRound(t, a); await t.pass(1500); await b.tap('#rnext'); await t.pass(2500); t.check.that('Sam at podium', await b.sees('#podium')); t.check.that('Ibrahim still counting', await a.sees('#counting')); t.check.has('overall', await b.text('#rtot'), /^Overall: /); }, { picture: true });
    await t.step('ROUND-17', 'The host taps Lobby', 'Everyone goes back to the lobby together, showing Round 3 of 3', async () => { await t.pass(24000); await a.tap('.tolobby'); await t.pass(700); for (const p of all) t.check.that(p.name, await p.sees('#lobby')); t.check.is('round', await b.text('#lround'), 'Round 3 of 3'); });
    await t.step('ROUND-18', 'Play the last round', '“… wins the game! Final scores…”', async () => { await startRound(t, a); await findWords(t, all, [[0, 1, 2, 3], [], [4]]); await endRound(t, a); await t.pass(24000); t.check.has('final', await c.text('#rtot'), /wins? the game! Final scores: /); }, { picture: true });
    await t.step('ROUND-19', 'Look at Breakdown', '“Final scores after 3 rounds” with everyone’s totals', async () => { await c.tap('.allwords'); t.check.is('title', await c.text('#toth'), 'Final scores after 3 rounds'); }, { picture: true });
    await t.step('ROUND-20', 'The host’s button', 'Start a new game', async () => { t.check.is('button', await a.text('.ends .go >> visible=true'), 'Start a new game'); });
    await t.step('ROUND-21', 'A friend taps Home', 'They leave; the others stay', async () => { await b.page.locator('#podium .gohome').click(); await t.pass(700); t.check.that('home', await b.sees('#home')); });
  },
  'Time runs out, and ties': async t => {
    const all = await lobby(t, 2, { n: 0 }), [a, b] = all;
    await t.step('TIE-01', 'Both find the same words and time runs out', '“The round is a tie!” with two crowns', async () => { await startRound(t, a); await findWords(t, all, [[0, 1], [0, 1]]); await t.pass(60000); await t.pass(9000); t.check.is('headline', await a.text('#rhead'), 'The round is a tie!'); t.check.is('crowns', await a.count('#stand .st svg'), 2); }, { picture: true });
    await t.step('TIE-02', 'All words are unique', '“All unique words!” and Double points come first', async () => { await a.tap('.ends .go'); await t.pass(3700); await findWords(t, all, [[0, 1], [2]]); await endRound(t, a); await t.pass(1000); }, { picture: true });
    await t.step('TIE-03', 'Nobody finds anything', 'A podium with no crown or confetti', async () => { await t.pass(14000); await a.tap('.ends .go'); await t.pass(3700); await endRound(t, a); await t.pass(4000); t.check.is('no crown', await a.count('#stand .st svg'), 0); }, { picture: true });
  },
  'Joining late': async t => {
    const all = await lobby(t, 2), [a, b] = all; let c;
    await t.step('LATE-01', 'Someone joins in the middle of a round', 'They join in with the time that’s left', async () => { await startRound(t, a); await t.pass(10000); c = await t.phone('Zoe', { saved: saved(2), at: '#' + all.code }); await t.pass(1500); t.check.is('label', await c.text('#pn'), 'Your words'); t.check.is('same clock', await c.text('#clock'), await a.text('#clock')); }, { picture: true });
    await t.step('LATE-02', 'The round ends', 'They’re in the count and on the podium', async () => { await findWords(t, [...all, c], [[0, 1], [2], [3]]); await endRound(t, a); await t.pass(14000); t.check.that('sees podium', await c.sees('#podium')); t.check.is('three on it', await c.count('#stand .st'), 3); }, { picture: true });
    let d;
    await t.step('LATE-03', 'Someone joins while the scores are showing', 'They go to the lobby and wait', async () => { d = await t.phone('Maryam', { saved: saved(3), at: '#' + all.code }); await t.pass(800); t.check.that('lobby', await d.sees('#lobby')); });
    await t.step('LATE-04', 'The next round starts', 'They play too', async () => { await a.tap('.ends .go'); await t.pass(3700); t.check.is('playing', await d.text('#pn'), 'Your words'); });
  },
  'Finishing with nobody else there': async t => {
    const [a] = await lobby(t, 2); const b = t.world.phones[1]; let c;
    await t.step('SOLO-01', 'Everyone else leaves in the middle of a round', 'The button becomes Finish early', async () => { await startRound(t, a); await b.close(); await t.pass(130000 - 75000); });
    await t.step('SOLO-02', 'The round ends', 'The result page gives the score by itself, with no podium', async () => { await t.pass(20000); });
  },
  'Leaving in the middle': async t => {
    const all = await lobby(t, 3), [a, b, c] = all;
    await t.step('GONE-01', 'A player loses connection during the round', 'The others wait at “Waiting for…”, then carry on', async () => { await startRound(t, a); await findWords(t, all, [[0, 1], [2], [3]]); await b.offline(true); b.frozen = true; await endRound(t, a); await t.pass(1500); t.check.has('waiting', await a.text('#rhead'), 'Waiting for Sam'); await t.pass(20000); t.check.that('carried on', await a.sees('#podium')); }, { picture: true });
  },
  'Four and five players': async t => {
    const all = await lobby(t, 5), [a] = all;
    await t.step('MANY-01', 'Five people play a round', 'A smaller podium with 4th and 5th listed underneath with how many words they found', async () => { await startRound(t, a); await findWords(t, all, [[0, 1, 2, 3], [0, 1, 4], [5, 6], [7], []]); await endRound(t, a); await a.tap('#rnext >> visible=true').catch(() => {}); await t.pass(25000); t.check.is('listed', await a.count('#rest > div'), 2); t.check.that('4th', (await a.text('#rest')).startsWith('4th')); }, { picture: true });
  },
};
