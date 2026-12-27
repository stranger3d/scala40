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
A.deepEqual(vals(c('c', 5), J, J2), [15]); A.deepEqual(vals(c('c', 5), c('q', 5), J, J2), [20]); A.deepEqual(vals(c('c', 5), c('c', 6), J, J2), []); A.deepEqual(vals(J, J2, J + 54), []); A.deepEqual(vals(c('c', 5), J, J2, J + 54), []);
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
// la carta scoperta: solo il primo che pesca, anche senza aver aperto
{ const s = M.newGame([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], 101, 1), x = s.disc[0], p = s.players[s.turn].id, q = s.players.find(z => z.id !== p).id, t = M.act(s, p, { k: 'take' });
  A(t.hands[p].includes(x) && t.hands[p].length === 14 && !t.disc.length && M.valid(t)); A.throws(() => M.act(t, p, { k: 'discard', c: x }), /appena presa/); const via = t.hands[p].find(z => z !== x && M.canDiscard(t, p, z)), n = M.act(t, p, { k: 'discard', c: via });
  A.equal(n.disc.length, 1); A.throws(() => M.act(n, q, { k: 'take' }), /aprire/); A.deepEqual(M.act(t, p, { k: 'undo' }).disc, [x]); let d = M.act(s, p, { k: 'draw' }); d = M.act(d, p, { k: 'discard', c: d.hands[p].find(z => M.canDiscard(d, p, z)) }); A.throws(() => M.act(d, q, { k: 'take' }), /aprire/); }
// dopo l'apertura lo scarto si prende liberamente, ma non si riscarta subito
{ const b = base([c('c', 2), c('q', 9)]); b.drawn = ''; no(b, { k: 'take' }, /aprire/); b.players[0].opened = true; const x = b.disc.at(-1), t = M.act(b, 'a', { k: 'take' });
  A(t.hands.a.includes(x)); A(M.valid(t)); no(t, { k: 'discard', c: x }, /appena presa/); no(t, { k: 'draw' }, /già pescato/); const f = M.act(t, 'a', { k: 'discard', c: c('q', 9) }); A(f.hands.a.includes(x)); A.equal(f.took, null); A.equal(M.act(t, 'a', { k: 'undo' }).disc.at(-1), x); }
// due jolly in un tris
const due = M.options([c('c', 7), J, J2])[0];
A.deepEqual(M.attach(due, c('q', 7)).map(o => o.got), [J, undefined]); A.equal(M.attach(due, J + 54).length, 0); A.equal(M.attach(set, J2).length, 1);
s = M.act(base([...fig, c('c', 7), J, J2, c('c', 2)]), 'a', { k: 'meld', groups: [{ cards: fig }, { cards: [c('c', 7), J, J2] }] }); A.equal(s.table.length, 2);
// chiusura automatica
const chiude = (mine, x, extra, table = []) => { const b = base(mine.concat(x), extra), via = table.flatMap(m => m.cards); if (table.length) { b.stock = b.stock.filter(y => !via.includes(y)); b.hands.b = b.hands.b.filter(y => !via.includes(y)); b.disc = b.disc.filter(y => !via.includes(y)); b.table = table; } return M.close(b, 'a', x); };
const x = c('c', 2), r = chiude([...fig, c('c', 7), J, J2], x); A.equal(r.closer, 'a'); A.equal(r.gain.a, 0); A.equal(r.table.length, 2); A.equal(r.disc.at(-1), x);
A.equal(chiude([...fig, c('c', 9)], x), null); // avanza una carta
A.equal(chiude([c('c', 7), J, J2], x), null); // 21 punti, non bastano per aprire
A.equal(chiude(fig, x, { turns: 0 }), null); // primo giro
A.equal(chiude([...fig, c('q', 5), c('q', 6), J, c('f', 9), c('p', 9, 1), J2], x).table.length, 3); // un jolly per combinazione
const tav = [{ ...M.options([c('q', 5), c('q', 6), c('q', 7)])[0], by: 'b' }];
A.equal(chiude([...fig, c('q', 9), c('q', 8)], x, {}, tav).closer, 'a'); // il resto si attacca, anche in catena
A.equal(chiude([c('q', 9), c('q', 8)], x, {}, tav), null); // prima di aprire non si attacca e basta
let lento = 0;
for (let g = 0; g < 400; g++) { // mani costruite: combinazioni a caso piu' una carta, deve sempre chiudere
  const d = M.shuffle([...Array(108).keys()]), L = []; let v = 0;
  for (let k = 0; k < 9e3 && L.length < 10; k++) { const n = L.length === 9 ? 4 : 3 + k % 2, y = M.shuffle(d.filter(z => !L.includes(z))).slice(0, 1), a = y[0]; if (M.isJ(a)) continue;
    const free = z => !L.includes(z) && !M.isJ(z), pick = (S, R) => [0, 1].map(e => e * 54 + S * 13 + (R - 1) % 13).find(free);
    const G = k % 3 ? Array.from({ length: n }, (_, i) => M.rank(a) + i < 15 ? pick(M.suit(a), M.rank(a) + i) : undefined) : [0, 1, 2, 3].slice(0, n).map(S => pick(S, M.rank(a)));
    if (G.includes(undefined)) continue; const jk = [52, 53, 106, 107].find(z => !L.includes(z)); if (k % 4 === 0 && jk) G[1] = jk; const o = M.options(G)[0]; if (o && L.length + G.length < 14) { L.push(...G); v += M.value(o); } }
  const z = d.find(q => !L.includes(q) && !M.isJ(q)); if (v < 40) continue;
  const t = Date.now(), f = chiude(M.shuffle(L), z); lento = Math.max(lento, Date.now() - t); A(f && f.closer === 'a' && M.valid(f), L.join());
}
console.log('chiusura automatica ok, piu\' lenta', lento, 'ms');
// partite intere
const N = +process.argv[2] || 300, st = { hands: 0, turns: 0, noclose: 0, max: 0, open: 0, k: {} };
for (let g = 0; g < N; g++) {
  const n = 2 + g % 5; let s = M.newGame(Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, bot: 1 })), [101, 0, 201][g % 3], 1), steps = 0;
  while (s.phase !== 'over') {
    if (s.phase === 'end') { st.hands++; s = M.deal(s); steps = 0; continue; }
    const id = s.players[s.turn].id, t = Date.now(), a = M.bot(s, id); st.max = Math.max(st.max, Date.now() - t); st.k[a.k] = (st.k[a.k] || 0) + 1;
    s = M.act(s, id, a); if (s.ev.k === 'discard') st.turns++;
    if (!M.valid(s)) throw Error('stato non valido');
    for (const m of s.table) { A(m.cards.length >= 3 && m.cards.filter(M.isJ).length < (m.t === 'set' ? 3 : 2)); A(M.options(m.cards).some(o => o.t === m.t && o.lo === m.lo) || m.cards.length === 14, JSON.stringify(m)); }
    if (++steps > 5000) { console.log('mano infinita', n, JSON.stringify(s)); process.exit(1); }
  }
  st.hands++; A(s.winner); if (s.closer === null) st.noclose++;
}
console.log(N + ' partite ok', st);
