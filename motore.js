/* Regole di Scala 40. Nessun accesso alla pagina: ogni mossa riceve uno stato e ne restituisce uno nuovo.
   Carte: numeri 0-107, due mazzi da 54. Resto 0-51 = seme*13 + valore, 52-53 = jolly. */
const Motore = (() => {
  const isJ = c => c % 54 > 51, suit = c => Math.floor(c % 54 / 13), rank = c => c % 54 % 13 + 1; // semi: cuori quadri fiori picche
  const SUITS = ['cuori', 'quadri', 'fiori', 'picche'];
  const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const points = c => isJ(c) ? 25 : rank(c) === 1 ? 11 : Math.min(10, rank(c)); // carte rimaste in mano
  const posValue = r => r === 14 ? 11 : Math.min(10, r); // valore in una scala: asso 1 all'inizio, 11 in fondo
  const err = t => { throw new Error(t); };
  const copy = o => JSON.parse(JSON.stringify(o));

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const max = Math.floor(2 ** 32 / (i + 1)) * (i + 1); let x;
      do x = crypto.getRandomValues(new Uint32Array(1))[0]; while (x >= max);
      const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* ---------- Combinazioni ---------- */
  // Tutti i modi validi di leggere un gruppo di carte, dal valore piu' alto.
  function options(cards) {
    const n = cards.length, jk = cards.filter(isJ), nat = cards.filter(c => !isJ(c)), out = [];
    if (n < 3 || jk.length > 2 || !nat.length) return out; // due jolly solo in un tris o in un poker, uno solo in una scala
    if (n < 5 && nat.every(c => rank(c) === rank(nat[0])) && new Set(nat.map(suit)).size === nat.length)
      out.push({ t: 'set', r: rank(nat[0]), cards: [...nat].sort((a, b) => suit(a) - suit(b)).concat(jk) });
    if (jk.length < 2 && nat.every(c => suit(c) === suit(nat[0]))) for (const ace of [14, 1]) {
      const v = c => rank(c) === 1 ? ace : rank(c), s = [...nat].sort((a, b) => v(a) - v(b));
      if (ace === 1 && !nat.some(c => rank(c) === 1)) continue;
      if (new Set(s.map(v)).size < s.length) continue;
      const lo = v(s[0]), hi = v(s[s.length - 1]), span = hi - lo + 1;
      const make = (from, j) => out.push({ t: 'seq', s: suit(nat[0]), lo: from, cards: Array.from({ length: n }, (_, i) => from + i === j ? jk[0] : s.find(c => v(c) === from + i)) });
      if (!jk.length) { if (span === n) make(lo); }
      else if (span === n) make(lo, Array.from({ length: n }, (_, i) => lo + i).find(r => !s.some(c => v(c) === r)));
      else if (span === n - 1) { if (hi < 14) make(lo, hi + 1); if (lo > 1) make(lo - 1, lo - 1); }
    }
    return out.sort((a, b) => value(b) - value(a));
  }
  const value = m => m.t === 'set' ? m.cards.length * posValue(m.r === 1 ? 14 : m.r) : m.cards.reduce((t, _, i) => t + posValue(m.lo + i), 0);

  // Modi di aggiungere una carta a una combinazione sul tavolo. "got" e' il jolly che si riprende.
  function attach(m, c) {
    const out = [], ji = m.cards.findIndex(isJ), add = (cards, extra) => out.push({ m: { ...m, cards, ...extra } });
    if (m.t === 'set') {
      const fits = isJ(c) ? m.cards.filter(isJ).length < 2 : rank(c) === m.r && !m.cards.some(x => !isJ(x) && suit(x) === suit(c));
      if (!fits) return out;
      if (ji >= 0 && !isJ(c)) out.push({ m: { ...m, cards: m.cards.map((x, i) => i === ji ? c : x) }, got: m.cards[ji] });
      if (m.cards.length < 4) add([...m.cards, c]);
      return out;
    }
    const hi = m.lo + m.cards.length - 1;
    if (isJ(c)) {
      if (ji < 0 && hi < 14) add([...m.cards, c]);
      if (ji < 0 && m.lo > 1) add([c, ...m.cards], { lo: m.lo - 1 });
      return out;
    }
    if (suit(c) !== m.s) return out;
    for (const r of rank(c) === 1 ? [14, 1] : [rank(c)]) {
      if (ji >= 0 && r === m.lo + ji) out.push({ m: { ...m, cards: m.cards.map((x, i) => i === ji ? c : x) }, got: m.cards[ji] });
      else if (r === hi + 1) add([...m.cards, c]);
      else if (r === m.lo - 1) add([c, ...m.cards], { lo: m.lo - 1 });
    }
    return out;
  }

  /* ---------- Partita ---------- */
  function newGame(players, limit, gid) {
    const s = { gid, rev: 0, limit, round: 0, dealer: Math.floor(Math.random() * players.length), players: players.map(p => ({ id: p.id, name: p.name, bot: !!p.bot, score: 0, out: false })) };
    return deal(s);
  }
  const nextIn = (s, i) => { do i = (i + 1) % s.players.length; while (s.players[i].out); return i; };
  function deal(s) {
    s = copy(s); s.rev++; s.round++; s.phase = 'play'; s.dealer = nextIn(s, s.dealer); s.turn = nextIn(s, s.dealer);
    const deck = shuffle(Array.from({ length: 108 }, (_, i) => i));
    s.hands = {}; s.table = []; s.drawn = ''; s.must = null; s.took = null; s.snap = null; s.gain = null; s.winner = null;
    s.players.forEach(p => { p.opened = false; p.turns = 0; s.hands[p.id] = p.out ? [] : deck.splice(0, 13); });
    s.disc = [deck.pop()]; s.stock = deck; s.ev = { k: 'deal', p: s.players[s.dealer].id };
    return s;
  }
  const player = (s, id) => s.players.find(p => p.id === id);
  const minLeft = p => p.turns ? 1 : 2; // al primo giro non si puo' chiudere
  const scoperta = s => !s.drawn && s.disc.length === 1 && s.players.every(p => p.out || !p.turns); // inizio mano: chi pesca per primo puo' prendere la carta scoperta anche senza aver aperto
  const canTake = (s, id) => player(s, id).opened || scoperta(s);
  const canDiscard = (s, id, c) => {
    if (player(s, id).opened) return true;
    const ok = x => !isJ(x) && !s.table.some(m => attach(m, x).length);
    return ok(c) || !s.hands[id].some(ok);
  };
  const save = s => { const { snap, ...rest } = s; return copy(rest); };

  function act(s0, id, a) {
    if (s0.phase !== 'play' || s0.players[s0.turn].id !== id) err('Non è il tuo turno');
    let s = copy(s0); const p = player(s, id), hand = s.hands[id];
    s.rev++;
    const drop = c => { const i = hand.indexOf(c); if (i < 0) err('Carta non in mano'); hand.splice(i, 1); };
    const room = n => { if (hand.length - n < minLeft(p)) err(p.turns ? 'Tieni almeno una carta da scartare' : 'Non si può chiudere al primo giro'); };
    if (a.k === 'draw') {
      if (s.drawn) err('Hai già pescato');
      if (!s.stock.length) return finish(s, null);
      hand.push(s.stock.pop()); refill(s); s.drawn = 'stock'; s.snap = save(s); s.ev = { k: 'draw', p: id };
    } else if (a.k === 'take') {
      if (s.drawn) err('Hai già pescato');
      if (!canTake(s, id)) err('Prima di aprire si pesca solo dal mazzo');
      if (!s.disc.length) err('Non ci sono scarti');
      const c = s.disc[s.disc.length - 1];
      s.snap = save(s); s.disc.pop(); hand.push(c); s.must = null; s.took = c; s.drawn = 'disc'; s.ev = { k: 'take', p: id, c };
    } else if (a.k === 'undo') {
      if (!s.snap) err('Niente da annullare');
      const rev = s.rev, snap = s.snap; s = copy(snap); s.rev = rev;
      if (s.drawn) s.snap = snap;
      s.ev = { k: 'undo', p: id };
    } else {
      if (!s.drawn) err('Prima pesca una carta');
      if (a.k === 'meld') { // gruppi: elenco di { cards, i } dove i e' la lettura scelta
        const ms = a.groups.map(g => options(g.cards)[g.i || 0] || err('Combinazione non valida')), v = ms.reduce((t, m) => t + value(m), 0);
        if (!p.opened && v < 40) err('Per aprire servono 40 punti, ne hai ' + v);
        room(ms.reduce((t, m) => t + m.cards.length, 0));
        ms.forEach(m => m.cards.forEach(drop)); s.table.push(...ms.map(m => ({ ...m, by: id }))); // by: chi l'ha calata
        s.ev = { k: p.opened ? 'meld' : 'open', p: id, v }; p.opened = true;
      } else if (a.k === 'attach') {
        if (!p.opened) err('Prima devi aprire con 40 punti');
        const o = s.table[a.m] && attach(s.table[a.m], a.c)[a.i || 0]; if (!o) err('Qui questa carta non ci sta');
        if (!o.got) room(1);
        drop(a.c); s.table[a.m] = o.m; if (o.got !== undefined) hand.push(o.got);
        s.ev = { k: o.got !== undefined ? 'swap' : 'attach', p: id, c: a.c };
      } else if (a.k === 'discard') {
        if (!hand.includes(a.c)) err('Carta non in mano');
        if (s.took === a.c && hand.length > 1) err('Non puoi scartare la carta appena presa dagli scarti');
        if (!canDiscard(s, id, a.c)) err(isJ(a.c) ? 'Prima di aprire non si scarta il jolly' : 'Questa carta si attacca al tavolo: prima di aprire non puoi scartarla');
        if (hand.length === 1 && !p.turns) err('Non si può chiudere al primo giro');
        drop(a.c); s.disc.push(a.c); p.turns++; s.drawn = ''; s.took = null; s.snap = null; s.ev = { k: 'discard', p: id, c: a.c };
        if (!hand.length) return finish(s, id);
        refill(s); s.turn = nextIn(s, s.turn);
      } else err('Mossa sconosciuta');
    }
    return s;
  }
  function refill(s) { // mazzo finito: si rimescolano gli scarti, tranne l'ultimo
    if (s.stock.length || s.disc.length < 2) return;
    const top = s.disc.pop(); s.stock = shuffle(s.disc); s.disc = [top];
  }
  function finish(s, id) {
    s.gain = {}; s.snap = null; s.drawn = ''; s.must = null; s.took = null;
    s.players.forEach(p => {
      if (p.out) return;
      const g = id === null ? 0 : s.hands[p.id].reduce((t, c) => t + points(c), 0);
      s.gain[p.id] = g; p.score += g; if (p.id === id) p.closed = (p.closed || 0) + 1;
    });
    s.closer = id; s.ev = { k: 'close', p: id };
    if (s.limit) s.players.forEach(p => { if (p.score >= s.limit) p.out = true; });
    const left = s.players.filter(p => !p.out);
    s.phase = (s.limit ? left.length < 2 : id !== null) ? 'over' : 'end';
    if (s.phase === 'over') s.winner = s.limit ? left[0].id : id;
    return s;
  }

  /* ---------- Avversari guidati dal computer: vedono solo le proprie carte e il tavolo ---------- */
  function melds(cards) { // tutte le combinazioni possibili, come maschere di bit
    const at = {}, js = cards.map((c, i) => isJ(c) ? i : -1).filter(i => i >= 0), out = new Map();
    cards.forEach((c, i) => { if (!isJ(c)) (at[suit(c) + '-' + rank(c)] ||= []).push(i); });
    const get = (s, r) => at[s + '-' + (r === 14 ? 1 : r)] || [];
    const add = ix => { const m = ix.reduce((a, i) => a | 1 << i, 0); if (!out.has(m)) { const o = options(ix.map(i => cards[i]))[0]; if (o) out.set(m, { m, v: value(o), cards: o.cards }); } };
    for (let s = 0; s < 4; s++) for (let lo = 1; lo < 13; lo++) {
      const go = (r, ix, usedJ) => {
        if (ix.length > 2) add(ix);
        if (r > 14 || ix.length > 4) return;
        for (const i of get(s, r)) if (!ix.includes(i)) go(r + 1, [...ix, i], usedJ);
        if (!usedJ) for (const j of js) go(r + 1, [...ix, j], true);
      };
      go(lo, [], false);
    }
    for (let r = 1; r < 14; r++) {
      const go = (s, ix) => {
        if (s < 4) { go(s + 1, ix); for (const i of get(s, r)) go(s + 1, [...ix, i]); return; }
        if (!ix.length) return;
        if (ix.length > 2) add(ix);
        js.forEach((a, k) => { if (ix.length < 4) add([...ix, a]); if (ix.length < 3) js.slice(k + 1).forEach(b => add([...ix, a, b])); });
      };
      go(0, []);
    }
    return [...out.values()];
  }
  function solve(cards, weight) { // gruppi disgiunti di valore massimo
    const ms = melds(cards), by = cards.map((_, i) => ms.filter(x => (x.m & -x.m) === 1 << i)), memo = new Map();
    const w = x => weight === 'open' ? x.v : x.cards.reduce((t, c) => t + points(c), 0);
    const go = (i, used) => {
      if (i >= cards.length) return { v: 0, g: [] };
      if (used >> i & 1) return go(i + 1, used);
      const k = used * 16 + i; if (memo.has(k)) return memo.get(k);
      let best = go(i + 1, used | 1 << i);
      for (const x of by[i]) if (!(x.m & used)) { const n = go(i + 1, used | x.m), v = n.v + w(x); if (v > best.v) best = { v, g: [x, ...n.g] }; }
      memo.set(k, best); return best;
    };
    return go(0, 0);
  }
  function fit(cards, left, weight) { // come solve, ma lascia in mano almeno "left" carte
    let b = solve(cards, weight); const n = x => x.g.reduce((t, g) => t + g.cards.length, 0);
    if (cards.length - n(b) >= left) return b;
    b = { v: -1, g: [] };
    cards.forEach((_, i) => { const x = solve(cards.filter((_, k) => k !== i), weight); while (cards.length - n(x) < left) x.v -= x.g.pop().v; if (x.v > b.v) b = x; });
    return b;
  }
  // Chiusura in un colpo: se scartando c tutto il resto si puo' calare o attaccare, restituisce lo stato a mano chiusa, altrimenti null
  function close(s, id, c) {
    const p = player(s, id), rest = s.hands[id].filter(x => x !== c); if (!s.drawn || !p.turns || !rest.length || rest.length === s.hands[id].length) return null;
    const place = (table, L) => { // attacca al tavolo piu' carte possibile, i jolly per ultimi
      let left = [...L].sort((a, b) => isJ(a) - isJ(b)); const T = [...table], moves = [];
      for (let ok = true; ok;) { ok = false; for (const x of left) { for (let m = 0; m < T.length && !ok; m++) { const i = attach(T[m], x).findIndex(o => o.got === undefined); if (i >= 0) { T[m] = attach(T[m], x)[i].m; moves.push({ k: 'attach', m, c: x, i }); left = left.filter(y => y !== x); ok = true; } } if (ok) break; } }
      return { left, moves };
    };
    const far = place(s.table, rest).left, loose = rest.map(x => isJ(x) || !far.includes(x)), ms = melds(rest), by = rest.map((_, i) => ms.filter(x => (x.m & -x.m) === 1 << i)), seen = new Set();
    const go = (i, used, out, g, v) => { // ogni carta o sta in una combinazione o si attacca al tavolo
      if (i === rest.length) {
        if (!p.opened && v < 40) return null;
        const a = place(s.table, out); if (a.left.length) return null;
        try { let n = s; if (g.length) n = act(n, id, { k: 'meld', groups: g.map(x => ({ cards: x.cards })) }); for (const m of a.moves) n = act(n, id, m); return act(n, id, { k: 'discard', c }); } catch (e) { return null; }
      }
      if (used >> i & 1) return go(i + 1, used, out, g, v);
      const k = [i, used, out, p.opened ? 0 : v].join(); if (seen.has(k)) return null; seen.add(k);
      for (const x of by[i]) if (!(x.m & used)) { const n = go(i + 1, used | x.m, out, [...g, x], v + x.v); if (n) return n; }
      return loose[i] ? go(i + 1, used | 1 << i, [...out, rest[i]], g, v) : null;
    };
    return go(0, 0, [], [], 0);
  }
  function use(s, id, c) { // la mossa che cala subito la carta c, se esiste
    const hand = s.hands[id], left = minLeft(player(s, id));
    for (let m = 0; m < s.table.length; m++) { const o = attach(s.table[m], c), i = o.findIndex(x => x.got === undefined || hand.length >= left); if (i >= 0 && (o[i].got !== undefined || hand.length - 1 >= left)) return { k: 'attach', m, c, i }; }
    const g = melds(hand).filter(x => x.cards.includes(c) && hand.length - x.cards.length >= left).sort((a, b) => b.v - a.v)[0];
    return g ? { k: 'meld', groups: [{ cards: g.cards }] } : null;
  }
  function bot(s, id) { // la prossima mossa del computer
    const p = player(s, id), hand = s.hands[id], left = minLeft(p);
    if (!s.drawn) {
      const c = s.disc[s.disc.length - 1];
      if (!p.opened && scoperta(s)) return { k: isJ(c) || solve([...hand, c], 'hand').v > solve(hand, 'hand').v ? 'take' : 'draw' }; // la scoperta serve se e' un jolly o completa una combinazione
      return p.opened && c !== undefined && use({ ...s, hands: { ...s.hands, [id]: [...hand, c] } }, id, c) ? { k: 'take' } : { k: 'draw' };
    }
    const u = p.opened && hand.includes(s.took) && use(s, id, s.took); if (u) return u; // il computer raccoglie lo scarto solo per usarlo, senno' due avversari se lo passerebbero all'infinito
    const b = fit(hand, left, p.opened ? 'hand' : 'open');
    if (b.g.length && (p.opened || b.g.reduce((t, g) => t + g.v, 0) >= 40)) return { k: 'meld', groups: b.g.map(g => ({ cards: g.cards })) };
    if (p.opened) {
      const last = hand.length - 1 === left && left === 1;
      for (const c of hand) for (let m = 0; m < s.table.length; m++) {
        const o = attach(s.table[m], c);
        for (let i = 0; i < o.length; i++) {
          if (o[i].got !== undefined) { if (fit([...hand.filter(x => x !== c), o[i].got], left, 'hand').g.length) return { k: 'attach', m, c, i }; }
          else if (hand.length - 1 >= left && (!isJ(c) || last)) return { k: 'attach', m, c, i };
        }
      }
    }
    const keep = c => { // quanto conviene tenere la carta
      if (isJ(c)) return 1000;
      let k = 0;
      for (const x of hand) if (x !== c && !isJ(x)) {
        if (rank(x) === rank(c) && suit(x) !== suit(c)) k += 9;
        if (suit(x) === suit(c)) { const d = Math.min(Math.abs(rank(x) - rank(c)), rank(x) === 1 ? 14 - rank(c) : 99, rank(c) === 1 ? 14 - rank(x) : 99); k += d === 1 ? 10 : d === 2 ? 6 : 0; }
      }
      if (s.table.some(m => attach(m, c).length)) k += 5;
      return k - points(c) * (p.opened || s.players.some(q => q.opened) ? .8 : .1);
    };
    return { k: 'discard', c: hand.filter(c => canDiscard(s, id, c) && (c !== s.took || hand.length === 1)).sort((a, b) => keep(a) - keep(b))[0] };
  }

  // Controllo di uno stato arrivato da un altro telefono
  function valid(s) {
    try {
      if (!['gid', 'rev', 'limit', 'round', 'dealer', 'turn'].every(k => Number.isFinite(s[k])) || !['play', 'end', 'over'].includes(s.phase)) return false;
      if (!Array.isArray(s.players) || s.players.length < 2 || s.players.length > 6 || !s.players[s.turn] || !s.players[s.dealer]) return false;
      if (!s.players.every(p => /^[a-z0-9]{1,20}$/.test(p.id) && typeof p.name === 'string' && p.name.length <= 14 && Number.isFinite(p.score))) return false;
      const all = [...s.stock, ...s.disc, ...s.table.flatMap(m => m.cards), ...s.players.flatMap(p => s.hands[p.id])];
      return all.length === 108 && new Set(all).size === 108 && all.every(c => Number.isInteger(c) && c >= 0 && c < 108);
    } catch (e) { return false; }
  }
  // Coppie e scale a cui manca una carta: al massimo tre, senza ripetere le carte
  function almost(cards) {
    const near = (a, b) => Math.min(Math.abs(rank(a) - rank(b)), rank(a) === 1 ? 14 - rank(b) : 99, rank(b) === 1 ? 14 - rank(a) : 99);
    const c = cards.filter(x => !isJ(x)).sort((a, b) => a - b), all = [], used = [], out = [];
    c.forEach((a, i) => c.slice(i + 1).forEach(b => {
      const v = suit(a) === suit(b) ? [0, 4, 2][near(a, b)] || 0 : rank(a) === rank(b) ? 3 : 0;
      if (v) all.push({ v: v + (points(a) + points(b)) / 100, p: [a, b] });
    }));
    for (const x of all.sort((a, b) => b.v - a.v)) if (out.length < 3 && !x.p.some(k => used.includes(k))) { out.push(x.p); used.push(...x.p); }
    return out;
  }
  const combos = cards => solve([...cards].sort((a, b) => a - b), 'hand').g.map(g => options(g.cards)[0]); // le combinazioni gia' pronte in mano
  return { almost, combos, isJ, suit, rank, SUITS, RANKS, points, options, value, attach, newGame, deal, act, close, bot, valid, canDiscard, canTake, player, shuffle, minLeft };
})();
if (typeof module !== 'undefined') module.exports = Motore;
