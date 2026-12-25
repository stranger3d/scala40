// Regole e partite intere tra soli giocatori guidati dal computer: node test/motore.cjs [partite]
const M = require('../motore.js'), A = require('assert');
const c = (s, r, d = 0) => d * 54 + 'cqfp'.indexOf(s) * 13 + r - 1, J = 52, J2 = 53;
const vals = (...x) => M.options(x).map(M.value);
A.deepEqual(vals(c('c', 1), c('c', 2), c('c', 3)), [6]);
A.deepEqual(vals(c('c', 12), c('c', 13), c('c', 1)), [31]);
A.deepEqual(vals(c('c', 13), c('c', 1), c('c', 2)), []);
A.deepEqual(vals(c('c', 1), c('q', 1), c('f', 1)), [33]);
A.deepEqual(vals(c('c', 1), c('c', 1, 1), c('f', 1)), []);
A.deepEqual(vals(c('c', 5), c('c', 6), J), [18, 15]);
A.deepEqual(vals(c('c', 5), c('c', 7), J), [18]);
A.deepEqual(vals(c('c', 5), J, J2), []);
A.deepEqual(vals(c('c', 12), c('c', 13), J), [31, 30]);
A.deepEqual(vals(c('c', 7), c('q', 7), c('f', 7), c('p', 7), J), []);
const seq = M.options([c('c', 5), c('c', 7), J])[0];
A.equal(M.attach(seq, c('c', 6))[0].got, J); A.equal(M.attach(seq, c('c', 8))[0].m.cards.length, 4);
A.equal(M.attach(seq, c('c', 4))[0].m.lo, 4); A.equal(M.attach(seq, J2).length, 0); A.equal(M.attach(seq, c('q', 6)).length, 0);
const set = M.options([c('c', 7), c('q', 7), J])[0];
A.equal(M.attach(set, c('f', 7)).length, 2); A.equal(M.attach(set, c('c', 7, 1)).length, 0);
// mosse vietate, su uno stato costruito
const base = (mine, extra = {}) => { const used = new Set(mine), rest = [...Array(108).keys()].filter(x => !used.has(x)); const s = M.newGame([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], 101, 1); s.turn = 0; s.hands = { a: mine, b: rest.splice(0, 13) }; s.disc = [rest.pop()]; s.stock = rest; s.table = []; s.drawn = 'stock'; Object.assign(s.players[0], { turns: 1, ...extra }); return s; };
const no = (s, a, re) => A.throws(() => M.act(s, 'a', a), re);
let s = base([c('c', 2), c('c', 3), c('c', 4), c('p', 9), J]);
no(s, { k: 'meld', groups: [{ cards: [c('c', 2), c('c', 3), c('c', 4)] }] }, /40/);
no(s, { k: 'discard', c: J }, /jolly/); no({ ...s, drawn: '' }, { k: 'take' }, /aprire/); A.throws(() => M.act(s, 'b', { k: 'draw' }), /turno/);
const fig = [10, 11, 12, 13].map(r => c('p', r));
s = base([...fig, c('c', 2), c('c', 3)]); s = M.act(s, 'a', { k: 'meld', groups: [{ cards: fig }] });
A(s.players[0].opened); no(s, { k: 'attach', m: 0, c: c('c', 2) }, /non ci sta/);
no(base([...fig]), { k: 'meld', groups: [{ cards: fig }] }, /scartare/);
no(base([...fig, c('c', 2)], { turns: 0 }), { k: 'meld', groups: [{ cards: fig }] }, /primo giro/);
s = M.act(base([...fig, c('c', 2)]), 'a', { k: 'meld', groups: [{ cards: fig }] }); s = M.act(s, 'a', { k: 'discard', c: c('c', 2) });
A.equal(s.closer, 'a'); A.equal(s.gain.a, 0); A(s.gain.b > 0);
// partite intere
const N = +process.argv[2] || 300, st = { hands: 0, turns: 0, noclose: 0, max: 0, open: 0, k: {} };
for (let g = 0; g < N; g++) {
  const n = 2 + g % 5; let s = M.newGame(Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, bot: 1 })), [101, 0, 201][g % 3], 1), steps = 0;
  while (s.phase !== 'over') {
    if (s.phase === 'end') { st.hands++; s = M.deal(s); steps = 0; continue; }
    const id = s.players[s.turn].id, t = Date.now(), a = M.bot(s, id); st.max = Math.max(st.max, Date.now() - t); st.k[a.k] = (st.k[a.k] || 0) + 1;
    s = M.act(s, id, a); if (s.ev.k === 'discard') st.turns++;
    if (!M.valid(s)) throw Error('stato non valido');
    for (const m of s.table) { A(m.cards.length >= 3 && m.cards.filter(M.isJ).length < 2); A(M.options(m.cards).some(o => o.t === m.t && o.lo === m.lo) || m.cards.length === 14, JSON.stringify(m)); }
    if (++steps > 5000) { console.log('mano infinita', n, JSON.stringify(s)); process.exit(1); }
  }
  st.hands++; A(s.winner); if (s.closer === null) st.noclose++;
}
console.log(N + ' partite ok', st);
