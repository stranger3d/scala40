/* Pagina di gioco: disegna lo stato e trasforma i tocchi in mosse. */
{
  const M = Motore, $ = s => document.querySelector(s), app = $('#app');
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('dc40-' + k)); localStorage.setItem('dc40-' + k, JSON.stringify(v)); } catch (e) { return null; } };
  const NET = !!window.mqtt && typeof Rete === 'function'; // senza rete resta il gioco contro il computer
  const ROOM = NET ? decodeURIComponent(location.hash.slice(1)).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) : '';
  const BOTS = ['Ada', 'Bruno', 'Carla', 'Dino', 'Elsa'];
  const io = store('io') || { id: Math.random().toString(36).slice(2, 12), name: '' }; store('io', io);
  const chi = room => store('id-' + room) || io.id, me = { id: ROOM ? chi(ROOM) : io.id, name: io.name }; // in una stanza posso aver ripreso il posto che avevo su un altro telefono
  const pref = store('pref') || { n: 2, limit: 101 }; pref.modo ??= 0;
  if (!pref.v) { pref.v = 3; pref.sort = 'comb'; } // dalla versione 3 la mano parte ordinata per combinazioni
  for (const [k, v] of Object.entries({ veste: 0, felt: 0, back: 0, felt1: 0, back1: 1, felt2: 0, back2: 4, back3: 0, back4: 0, back5: 0, back6: 0, back7: 0, back8: 0, back9: 0, back10: 0, back11: 0, back12: 0, prot: 1, vive: 1, suono: 1, vibra: 1 })) if (!Number.isInteger(pref[k])) pref[k] = v;
  if (pref.veste < 0 || pref.veste > 2) pref.veste = 0;
  if (![0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].includes(pref.mazzo)) pref.mazzo = pref.veste;
  const own = k => k + (pref[k === 'back' ? 'mazzo' : 'veste'] || ''); // ogni veste ricorda il suo tavolo, ogni mazzo il suo retro
  // colori del tavolo per veste: panno, scuro, testo tenue, centro del panno
  const FELT = [
    [['#17503f', '#103c2f', '#b9d3c8'], ['#1d446e', '#132f4e', '#bccfe3'], ['#7d2632', '#5a1923', '#edc9cd'], ['#7d66ab', '#55437c', '#f7f3fe']],
    [['#0e382d', '#0a281f', '#cfd6bf', '#185341'], ['#10263f', '#0a1a2d', '#c9d0d6', '#1d4167'], ['#451219', '#2f0b10', '#e4cbb9', '#6d212b'], ['#34264f', '#231838', '#d8cfe0', '#54407b']],
    [['#15171b', '#22262d', '#a3a9b4'], ['#111a2b', '#1e2a42', '#a5b1c8'], ['#12201b', '#1f322b', '#a3b8af'], ['#1d1729', '#2e263f', '#b3aac6']]];
  const FELTS = [['Verde', 'Blu', 'Rosso', 'Lilla'], ['Verde', 'Blu', 'Rosso', 'Viola'], ['Antracite', 'Blu', 'Verde', 'Viola']];
  function dress() {
    const n = pref[own('felt')], f = FELT[pref.veste][n] || FELT[pref.veste][0], root = document.documentElement, m = pref.veste * 4 + n;
    root.dataset.veste = pref.veste; root.dataset.mazzo = pref.mazzo; root.classList.toggle('vive', pref.mazzo > 6 && !!pref.vive); ['felt', 'deep', 'soft', 'luce'].forEach((k, i) => root.style.setProperty('--' + k, f[i] || f[0]));
    $('meta[name=theme-color]')?.setAttribute('content', f[0]);
    $('link[rel=manifest]')?.setAttribute('href', m ? `manifest-${m}.webmanifest` : 'manifest.webmanifest'); // nell'app installata Android colora la barra in basso dal manifest, non dalla pagina
  }
  dress();
  const deck = c => pref[own('back')] ? pref[own('back')] - 1 : c > 53 ? 1 : 0; // 0 = due mazzi, blu e rosso
  let audio = null; // il suono si puo' usare solo dopo il primo tocco
  document.addEventListener('pointerdown', () => { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch (e) { } });
  function ring() {
    if (pref.vibra) navigator.vibrate?.([110, 70, 110]);
    if (buffo()) return prot('turno');
    if (!pref.suono || !audio || audio.state !== 'running') return;
    [[660, 0], [880, .14]].forEach(([f, d]) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d; o.frequency.value = f; o.type = 'triangle'; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .3); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .32); });
  }
  const espulso = () => !!net && [io.id, me.id].some(id => net.fuori(id)); // chi organizza mi ha tolto da questa stanza
  const comico = () => pref.mazzo > 6 && pref.mazzo < 10, buffo = () => comico() && !!pref.prot; // con questi mazzi le pernacchie prendono il posto dei suoni di base
  let canto = null;
  function aria(nome, dopo = 0, forza = 1, canzone = false) { // calcolata al momento in pernacchie.js: non ne esce mai una uguale all'altra
    if (!audio || audio.state !== 'running') return;
    const y = canzone ? Pernacchie.canta(nome) : Pernacchie.fai(nome), b = audio.createBuffer(1, y.length, 22050), s = audio.createBufferSource(), g = audio.createGain();
    b.copyToChannel(y, 0); s.buffer = b; g.gain.value = .75 * forza; s.connect(g).connect(audio.destination); s.start(audio.currentTime + dopo); if (canzone) canto = { s, g };
  }
  function finale() { // chiusa la mano: una canzoncina allegra a chi vince, una mogia agli altri; piu' lunga se e' finita la partita
    const fine = G.phase === 'over' && G.winner, bene = (fine || G.closer) === me.id; raffica(2);
    aria((fine ? '' : 'mano') + (fine ? bene ? 'vinta' : 'persa' : bene ? 'Vinta' : 'Persa'), .4, 1, true);
  }
  const raffica = (n, da = 0, k = 'secca') => { for (let i = 0; i < n; i++) aria(k, da + i * .13, .8); };
  const SCARTI = ['secca', 'lunga', 'tromba', 'bolla', 'raffica']; let ultimo = '';
  function prot(mossa) { // ogni mossa ha la sua
    if (!buffo() || document.hidden) return;
    if (canto) { canto.g.gain.setTargetAtTime(0, audio.currentTime, .02); canto.s.stop(audio.currentTime + .15); canto = null; } // una mossa nuova interrompe la canzoncina
    if (mossa === 'discard') { let x; do x = SCARTI[Math.random() * SCARTI.length | 0]; while (x === ultimo); ultimo = x; return x === 'raffica' ? raffica(3) : aria(x); }
    ({ deal: () => { raffica(6); aria('grossa', .9); }, draw: () => aria('soffio', 0, .7), take: () => aria('fischio', 0, .8), meld: () => aria('cala' + (1 + Math.random() * 3 | 0), 0, 1, true), open: () => aria('apre', 0, 1, true), attach: () => aria('bolla'), swap: () => aria('ruba', 0, 1, true), close: finale, turno: () => { aria('secca'); aria('tromba', .24); } })[mossa]?.();
  }
  function sbuffo(lungo) { // mazzi scherzosi: quando la carta e' arrivata sugli scarti esce la nuvoletta
    clearTimeout(sbuffo.t); if (!comico()) return;
    sbuffo.t = setTimeout(() => {
      const r = $('.game .disc')?.getBoundingClientRect(); if (!r || document.hidden) return; prot(lungo ? 'close' : 'discard'); if (calm()) return;
      $('#volo').insertAdjacentHTML('beforeend', Sederi.nuvola(pref.mazzo - 7)); const e = $('#volo').lastElementChild, w = r.width * (lungo ? 1.1 : .75); Object.assign(e.style, { width: w + 'px', left: r.x + r.width / 2 - w / 2 + 'px', top: r.y + r.height / 2 - w * .27 + 'px' });
      e.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: `translateY(${-r.height * .3}px) scale(1.06)`, opacity: 1, offset: .32 }, { transform: `translate(8px,${-r.height * .42}px)`, opacity: 1, offset: .58 }, { transform: `translate(20px,${-r.height * .7}px) scale(1.2)`, opacity: 0 }], { duration: 1000, easing: 'ease-out' }).onfinish = () => e.remove();
    }, 480);
  }
  let byHand = false; // carte spostate a mano: non riordinare da solo
  let G = null, net = null, sel = [], staged = [], order = [], fresh = null, sheet = '', drag = null, late = false, timer, seen = '', ask = null, page = 'home';
  $('#defs').innerHTML = Carte.defs(pref.mazzo);
  document.head.append(Object.assign(document.createElement('style'), { textContent: Carte.backs.map((L, v) => L.map((u, i) => `[data-mazzo="${v}"] .back.d${i}{background-image:${u}}`).join('')).join('') }));
  const dorsiMiei = document.head.appendChild(document.createElement('style'));
  function rivesti() { // rimette vestito, carte e dorsi scelti
    dorsiMiei.textContent = [0, 1].map(i => `[data-mazzo="6"] .back.d${i}{background-image:${Mio.url[54 + i] ? `url("${Mio.url[54 + i]}")` : Carte.backs[0][i]}}`).join('');
    dress(); $('#defs').innerHTML = Carte.defs(pref.mazzo); if ($('.stock .back')) $('.stock .back').className = 'card back d' + deck(G.stock[G.stock.length - 1]);
  }
  if (window.indexedDB) Mio.carica().then(c => { if (!c && pref.mazzo === 6) { pref.mazzo = pref.veste; store('pref', pref); } if (c || pref.mazzo !== 6) rivesti(); if ($('#sheet').dataset.k === 'set') settings(); });

  /* ---------- Pezzi ---------- */
  const card = (c, cls = '', at = '', plus = false) => `<svg class="card ${cls}" data-c="${c}" ${at} ${plus ? 'viewBox="0 0 250 350"' : ''}><use href="#k${c % 54}"/>${plus ? `<g${pref.mazzo === 4 ? ' transform="translate(12 56)"' : ''}><circle cx="33" cy="128" r="25" fill="#1c8a5a" stroke="#fff" stroke-width="4"/><path d="M33 115v26M20 128h26" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>` : ''}</svg>`;
  const NAME = ['', 'Asso', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Sette', 'Otto', 'Nove', 'Dieci', 'Fante', 'Donna', 'Re'];
  const label = c => M.isJ(c) ? 'Jolly' : NAME[M.rank(c)] + ' di ' + M.SUITS[M.suit(c)];
  const red = c => !M.isJ(c) && M.suit(c) < 2 ? 'r' : '';
  function mini(c, m, i, track) { // carta piccola; il jolly mostra anche che carta sostituisce
    const j = M.isJ(c), r = j ? (m.t === 'seq' ? m.lo + i : m.r) : M.rank(c), s = j ? (m.t === 'seq' ? m.s : -1) : M.suit(c);
    return `<span class="mini ${red(c)} q${s} ${j ? 'j' : ''} ${track && G?.ev?.c === c ? 'new' : ''}" ${track ? `data-c="${c}"` : ''}>${j ? '<svg class="st" viewBox="0 0 100 100"><path d="M50 4L62 37 97 38 69 59 79 93 50 73 21 93 31 59 3 38 38 37Z"/></svg>' : M.RANKS[r]}${j ? `<small>${M.RANKS[r]}${s < 0 ? '' : ['♥', '♦', '♣', '♠'][s]}</small>` : `<svg><use href="#s${s}"/></svg>`}</span>`;
  }
  const MANY = ['', 'assi', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'fanti', 'donne', 're'];
  const title = m => m.t === 'seq' ? 'Scala di ' + M.SUITS[m.s] : (m.cards.length > 3 ? 'Poker di ' : 'Tris di ') + MANY[m.r];
  const ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H11l-5 4v-4H4z"/></svg>';
  const FACE = '<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 14.500q4 4 8 0M9 9.500v.1M15 9.500v.1"/></svg>';
  const REACT = ['😂', '😮', '👏', '😡', '🤔', '😭', '🍀', '❤️', 'Bella mossa!', 'Dai, muoviti!', 'Che fortuna!', 'Ci sono quasi!', 'Uffa!', 'Ti ho visto!'];
  const flat = () => innerWidth > innerHeight && innerHeight <= 520; // telefono girato
  const bend = (i, n, w, wide) => { const k = i - (n - 1) / 2, a = wide === 2 ? .8 : wide ? 1.7 : 2.6; return `--r:${(k * a).toFixed(2)}deg;--y:${(k * k * w * (wide === 2 ? .0025 : wide ? .0085 : .016)).toFixed(1)}px`; }; // ventaglio
  const messy = c => { const a = (c * 7919 + 13) % 1000, b = (c * 104729 + 7) % 1000; return `style="transform:translate(${((b % 17 - 8) * 1.3).toFixed(1)}%,${((a % 11 - 5) * 1.1).toFixed(1)}%) rotate(${((a % 27 - 13) * 1.1).toFixed(1)}deg)"`; }; // ogni scarto cade storto a modo suo, sempre uguale
  // Combinazioni piu' grandi possibile nello spazio di ogni giocatore; tall = altezza disponibile
  function fit(box, tall, top, least) {
    const L = [...box.querySelectorAll('.meld')], room = box.clientWidth, n = L.map(e => e.children.length); if (!L.length) return 0;
    for (let m = top; ; m = Math.max(least, m - .05)) {
      const s = n.map(k => Math.min(24 * m, (room - 6 - 31 * m) / (k - 1))); let x = 0, rows = 1;
      s.forEach((q, i) => { const w = 6 + 31 * m + q * (n[i] - 1); if (x && x + w > room + .5) { rows++; x = 0; } x += w + 5; });
      const h = rows * (44 * m + 6) + (rows - 1) * 5;
      if (m <= least || h <= tall && s.every(q => q >= 19 * m)) { box.style.setProperty('--m', m.toFixed(2)); L.forEach((e, i) => e.style.setProperty('--s', s[i] + 'px')); return h; }
    }
  }
  function fitAll() {
    const g = $('.giro'); if (!g) return;
    if (g.classList.contains('lati')) {
      const c = $('.mezzo'), mio = $('.mio .melds'), hd = $('.hand');
      // l'angolo piu' basso del ventaglio sta alla stessa distanza dal bordo degli altri margini
      hd.style.paddingBottom = Math.max(0, 8 + Math.max(0, ...[...hd.querySelectorAll('.hc')].map(e => e.getBoundingClientRect().bottom)) - hd.getBoundingClientRect().bottom) + 'px';
      if (mio) fit(mio, 49, 1, .8);
      document.querySelectorAll('.side').forEach(s => { const S = [...s.querySelectorAll('.melds')], n = s.children.length, tall = (s.clientHeight - parseFloat(getComputedStyle(s).paddingTop) - n * 31) / S.length - 11; S.forEach(b => fit(b, tall, 1.5, .62)); });
      const rest = [...c.children].slice(1).reduce((h, e) => h + e.offsetHeight + 4, 0) + $('.say').offsetHeight + 40;
      g.style.setProperty('--pw', Math.max(44, Math.min(98, (c.clientHeight - rest) / 1.4)) + 'px'); return;
    }
    const t = $('.table'), my = $('.mio .melds'), S = [...t.querySelectorAll('.melds')], big = innerHeight > 850 && innerWidth > 700;
    if (my) fit(my, big ? 100 : 72, big ? 2 : 1.45, 1);
    // mazzo e scarti stanno al centro dello schermo: posto() e' l'altezza che il tavolo degli altri deve avere perche' succeda
    const mid = $('.mid'), pila = $('.stock'), posto = () => { const p = pila.getBoundingClientRect(); return innerHeight / 2 - p.height / 2 - (p.top - mid.getBoundingClientRect().top) - t.getBoundingClientRect().top; };
    if (S.length) fitSeats(g, t, S, big, posto());
    const tutto = t.clientHeight, usato = Math.max(...[...t.children].map(e => e.getBoundingClientRect().bottom)) - t.getBoundingClientRect().top + 4, h = Math.min(tutto, Math.max(usato, posto()));
    const su = Math.min(18, (tutto - h) * .6); // la mano si alza un po' sopra i tasti, se c'e' spazio
    t.style.flex = `0 0 ${h}px`; mid.style.marginBottom = tutto - h - su + 'px'; $('.hand').style.marginBottom = su + 'px';
  }
  function fitSeats(g, t, S, big, centro) {
    const cols = +t.dataset.cols, rows = Math.ceil(t.querySelectorAll('.seat').length / cols), chip = $('.opp').offsetHeight;
    const alto = (centro - 12 - (rows - 1) * 6) / rows - chip - 11;
    if (centro < t.clientHeight && alto > 40 && S.every(b => fit(b, alto, big ? 2 : 1.6, 1.1) <= alto + 1)) return;
    for (let pw = parseFloat(g.style.getPropertyValue('--pw')); ; pw -= 6) { // se non ci sta, cedono un po' di spazio mazzo e scarti
      const tall = (t.clientHeight - 12 - (rows - 1) * 6) / rows - chip - 11, over = S.map(b => fit(b, tall, big ? 2 : 1.6, .8)).some(h => h > tall + 1);
      if (!over || pw < 64) break;
      g.style.setProperty('--pw', pw - 6 + 'px');
    }
  }
  const meldHTML = (m, track) => m.cards.map((c, i) => mini(c, m, i, track)).join('');
  function toast(t, ms = 2400) { const e = $('#toast'); e.textContent = t; e.classList.add('s'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('s'), ms); }

  /* ---------- Stato ---------- */
  const mine = () => G && M.player(G, me.id), cur = () => G.players[G.turn], myTurn = () => G?.phase === 'play' && cur().id === me.id && !cur().bot;
  const hand = () => G.hands[me.id] || [];
  const inStage = () => staged.flatMap(g => g.cards);
  function commit(s) {
    if (net) { if (!net.live()) { toast('Aspetta il collegamento'); return false; } net.setGame(s); }
    setG(s); return true;
  }
  const coiNomi = s => net && s.players.some(p => (net.nomeDi(p.id) || p.name) !== p.name) ? { ...s, players: s.players.map(p => ({ ...p, name: net.nomeDi(p.id) || p.name })) } : s; // chi cambia nome a partita iniziata
  function setG(s) {
    s = coiNomi(s); const old = G; G = s; store(ROOM ? 'stanza-' + ROOM : 'solo', s);
    if (!old || old.gid !== s.gid || old.round !== s.round) { sel = []; staged = []; order = []; fresh = null; sheet = ''; byHand = false; }
    const h = hand(), known = order.filter(c => h.includes(c)), add = h.filter(c => !known.includes(c));
    order = known.length && (byHand || pref.sort !== 'comb') ? [...known, ...add] : sorted(h, pref.sort);
    if (known.length && add.length === 1) fresh = add[0];
    if (s.phase !== 'play' || s.players[s.turn].id !== me.id) fresh = null;
    sel = sel.filter(c => h.includes(c)); staged = staged.filter(g => g.cards.every(c => h.includes(c)));
    if (mine()?.opened) staged = [];
    const k = s.gid + '-' + s.rev, e = s.ev, p = e && M.player(s, e.p);
    if (old && seen !== k && p && p.id !== me.id) {
      if (e.k === 'swap') toast(p.name + ' prende il jolly'); else if (e.k === 'take') toast(p.name + ' prende lo scarto');
    }
    if (old && seen !== k && p && old.gid === s.gid && old.round === s.round && (e.k === 'open' || e.k === 'meld')) flash(s.table.slice(old.table.length), p, e);
    if (old && seen !== k && page === 'game' && (e?.k === 'discard' || e?.k === 'close' && s.closer)) sbuffo(e.k === 'close');
    else if (seen !== k && page === 'game' && e && (old || e.k === 'deal')) prot(e.k);
    if (seen !== k && page === 'game') fx = e?.k === 'deal' && (!old || old.gid !== s.gid || old.round !== s.round) ? { deal: true } : old ? { e, other: p && p.id !== me.id } : null;
    if (old && seen !== k && e?.k === 'close' && s.gain && p) party(p);
    const mineNow = () => s.phase === 'play' && s.players[s.turn].id === me.id && !s.players[s.turn].bot, before = old && old.gid === s.gid && old.round === s.round && old.phase === 'play' && old.players[old.turn].id === me.id;
    if (seen !== k && page === 'game' && mineNow() && !before) setTimeout(ring, buffo() ? fx?.deal ? 2300 : 1300 : fx?.deal ? 1500 : 350);
    if (e?.k === 'deal') { clearTimeout(flash.t); $('#flash').classList.remove('s', 'fest'); }
    record(s);
    seen = k; if (ROOM) remember(); render(); drive();
    if (mine()?.bot && Date.now() < torno) setTimeout(() => { if (mine()?.bot) comeBack(); }, 60); // una mossa del computer partita nello stesso istante aveva scavalcato il rientro
  }
  /* ---------- Animazioni ---------- */
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  let fx = null;
  function fly(html, a, b, wa, wb, delay = 0, ms = 460) { // una carta che vola sopra al tavolo, dal centro di a al centro di b
    if (!a || !b) return;
    const d = document.createElement('div'); d.className = 'fly'; d.style.setProperty('--w', wb + 'px'); d.innerHTML = html; $('#volo').append(d);
    const at = (r, w, turn) => `translate(${r.x + r.width / 2 - wb / 2}px,${r.y + r.height / 2 - wb * .7}px) rotate(${turn}deg) scale(${w / wb})`;
    d.animate([{ transform: at(a, wa, -8), opacity: 1 }, { transform: at(b, wb, 0), opacity: 1 }], { duration: ms, delay, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' }).onfinish = () => d.remove();
  }
  const hide = (e, ms) => e.animate([{ opacity: 0 }, { opacity: 0 }], { duration: ms });
  function animate(old, from, was) {
    const f = fx; fx = null; if (calm()) return;
    const rect = s => $(s)?.getBoundingClientRect(), stock = rect('.stock'), back = `<div class="card back d${deck(G.stock[G.stock.length - 1])}"></div>`;
    if (f?.deal) { // distribuzione: una carta a testa, a giro
      const cards = [...document.querySelectorAll('.hc')];
      cards.forEach((e, i) => { const r = e.getBoundingClientRect(); fly(back, stock, r, stock?.width, e.clientWidth || r.width, i * 85, 380); hide(e, i * 85 + 360); });
      [...document.querySelectorAll('.opp:not(.out)')].forEach((o, k) => { for (let i = 0; i < 13; i += 2) fly(back, stock, o.getBoundingClientRect(), stock?.width, 24, i * 85 + 20 + k * 14, 380); });
      return;
    }
    if (!was) return;
    const k = f?.e?.k, chip = f?.other ? from.p : null;
    if (chip && k === 'draw') fly(back, from.stock, chip, from.stock?.width, 24, 0, 560);
    if (chip && k === 'take') fly(card(f.e.c), from.disc, chip, from.stock?.width, 24, 0, 600);
    document.querySelectorAll('.game [data-c]').forEach(e => {
      const n = e.getBoundingClientRect(), mineCard = e.classList.contains('hc'), o = old.get(e.dataset.c) || (mineCard ? from.stock : null);
      if (!o) { if (chip && +e.dataset.c === f.e.c) { fly(card(f.e.c), chip, n, 24, n.width, 0, 520); hide(e, 500); } return; }
      if (Math.abs(o.x - n.x) + Math.abs(o.y - n.y) < 3) return;
      const end = getComputedStyle(e).transform, z = mineCard && Math.hypot(o.x - n.x, o.y - n.y) < 60 ? 'auto' : 5; // la carta che si solleva non copre la vicina
      e.animate([{ transform: `translate(${o.x + o.width / 2 - n.x - n.width / 2}px,${o.y + o.height / 2 - n.y - n.height / 2}px) scale(${o.width / n.width})`, zIndex: z }, { transform: end === 'none' ? 'none' : end, zIndex: z }], { duration: old.has(e.dataset.c) ? 300 : 460, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  }
  const MOLLA = 'cubic-bezier(.3,1.35,.5,1)';
  function slide(el, o) { // la luce scivola dal vecchio posto (o) al pulsante el
    if (!el || calm()) return;
    if (!o) return void el.animate([{ transform: 'scale(.92)' }, { transform: 'none' }], { duration: 320, easing: MOLLA });
    const box = el.parentElement, p = box.getBoundingClientRect(), n = el.getBoundingClientRect(), s = getComputedStyle(el), g = document.createElement('i'), at = r => ({ left: r.x - p.x + 'px', top: r.y - p.y + 'px', width: r.width + 'px', height: r.height + 'px' });
    g.className = 'scia'; Object.assign(g.style, { backgroundColor: s.backgroundColor, backgroundImage: s.backgroundImage, borderRadius: s.borderRadius }, at(n)); box.append(g);
    g.animate([at(o), at(n)], { duration: 380, easing: MOLLA }).onfinish = () => g.remove();
    const off = { backgroundColor: 'transparent', backgroundImage: 'none', boxShadow: 'none' }; el.animate([off, off], { duration: 370 });
  }
  let turno = ''; // chi aveva il turno all'ultimo disegno: quando cambia, l'alone passa da uno all'altro
  const posto = id => id === me.id ? $('.pil') : $(`.opp[data-p="${id}"]`);
  function halo(o, id) { // la targhetta gialla viaggia piena da un giocatore all'altro; solo quando arriva compaiono testo e contorni
    const el = posto(id), n = el?.getBoundingClientRect(), v = $('#volo .alone'); if (v) { o = v.getBoundingClientRect(); v.remove(); } if (!o || !n || calm()) return;
    const via = 440, d = document.createElement('div'), at = r => ({ left: r.x + 'px', top: r.y + 'px', width: r.width + 'px', height: r.height + 'px' }); d.className = 'alone'; d.style.borderRadius = getComputedStyle(el).borderRadius; $('#volo').append(d);
    d.animate([{ ...at(o), opacity: 1, easing: 'cubic-bezier(.35,1.2,.5,1)' }, { ...at(n), opacity: 1, offset: .72 }, { ...at(n), opacity: 0 }], { duration: via / .72, fill: 'forwards' }).onfinish = () => d.remove();
    document.body.classList.add('viaggio'); clearTimeout(halo.t); halo.t = setTimeout(() => document.body.classList.remove('viaggio'), via); // una classe, cosi' resiste se il tavolo si ridisegna nel frattempo
  }
  let lastReact = 0;
  function bubble(id, x) { // reazione vicino al nome di chi la manda
    if (!REACT[x] || page !== 'game') return;
    const r = (id === me.id ? $('.hand') : $(`[data-p="${id}"]`))?.getBoundingClientRect(); if (!r) return;
    const d = document.createElement('div'); d.className = 'bolla' + (x < 8 ? ' em' : ''); d.textContent = REACT[x]; d.dataset.who = id; $('#volo').append(d);
    const w = d.offsetWidth, left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)); d.style.left = left + 'px'; d.style.top = (id === me.id ? r.top - d.offsetHeight - 6 : r.bottom + 6) + 'px';
    if (!calm()) d.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: .12 }, { transform: 'none', opacity: 1, offset: .2 }, { transform: 'none', opacity: 1, offset: .88 }, { transform: 'translateY(-14px)', opacity: 0 }], 2900);
    setTimeout(() => d.remove(), 2850);
  }
  /* Classifica: ogni telefono ricorda le partite che ha visto e le scambia con chi gioca nella stessa stanza, cosi' risulta uguale per tutti
     anche se un telefono era spento quando la partita e' finita */
  const storia = () => store('storia') || [], nomeK = n => String(n).trim().toLowerCase();
  const rinom = g => g.pl.reduce((a, p) => a + (p.r || 0), 0), meglio = (a, b) => piena(a) > piena(b) || piena(a) === piena(b) && rinom(a) > rinom(b); // r: quando chi organizza ha cambiato quel nome
  const piena = g => (g.win ? 1e6 : 0) + g.pl.reduce((a, p) => a + p.c, 0); // tra due versioni della stessa partita vale la piu' avanti
  const pulita = g => g && Number.isFinite(g.gid) && Array.isArray(g.pl) && g.pl.length > 1 && g.pl.length < 9 && g.pl.every(p => p && typeof p.id === 'string' && typeof p.n === 'string' && Number.isInteger(p.c) && p.c >= 0) ? { gid: g.gid, net: true, win: typeof g.win === 'string' ? g.win : null, pl: g.pl.map(p => ({ id: p.id, n: p.n.slice(0, 14), c: p.c, ...(Number.isFinite(p.r) ? { r: p.r } : {}) })) } : null;
  function unisci(nuove) {
    const T = new Map(storia().map(g => [g.gid, g])), da = store('azzerata') || 0; let cambia = false;
    for (const g of nuove) { const v = g && T.get(g.gid); if (!g || g.gid <= da || v && !meglio(g, v)) continue; T.set(g.gid, { ...g, me: g.me || v?.me }); cambia = true; }
    if (cambia) store('storia', [...T.values()].sort((a, b) => a.gid - b.gid).slice(-500));
    return cambia;
  }
  function record(s) {
    if (!M.player(s, me.id) || s.phase === 'play' || !s.gain) return;
    if (unisci([{ gid: s.gid, net: !!ROOM, win: s.phase === 'over' ? s.winner : null, pl: s.players.map(p => ({ id: p.id, n: p.name, c: p.closed || 0 })), me: me.id }])) spedisci();
  }
  function comuni(soli = true) { // le partite con almeno due di quelli che sono in questa stanza
    const qui = new Set([...(net?.players() || []), ...(G?.players || [])].map(p => nomeK(p.name)));
    return storia().filter(g => g.net && (soli && qui.size < 2 || g.pl.filter(p => qui.has(nomeK(p.n))).length > 1)); // non ancora collegato: le mostra tutte, ma non le spedisce
  }
  let spedita = '', timbro;
  function spedisci() {
    clearTimeout(timbro); if (!ROOM) return;
    timbro = setTimeout(() => {
      if (!net?.live() || espulso() || !(mine() || net.players().some(p => p.id === me.id))) return;
      const L = comuni(false).slice(-150).map(({ gid, win, pl }) => ({ gid, win, pl })), k = JSON.stringify(L); if (!L.length || k === spedita) return;
      spedita = k; net.storia(me.id, L);
    }, 1200);
  }
  function arrivata(L) { if (!unisci(L.map(pulita))) return; spedisci(); rinfresca(); }
  let mostrata = '';
  const contate = () => ROOM ? comuni() : storia().filter(g => g.net), rinfresca = () => { if ($('#sheet').dataset.k === 'rank' && !$('#sheet').hidden && JSON.stringify(contate()) !== mostrata) ranking(); };
  let letta = 0;
  function rileggi() { // dalla schermata iniziale: uno sguardo alle ultime stanze, per le partite finite mentre il telefono era spento
    if (ROOM || !NET || Date.now() - letta < 60000) return; letta = Date.now();
    const niente = () => { }, R = ongoing().slice(0, 4).map(p => Rete(p.room, { status: niente, players: niente, chat: niente, react: niente, game: niente, storia: arrivata }));
    setTimeout(() => R.forEach(r => r.chiudi()), 25000);
  }
  function ranking() {
    const all = storia(), L0 = contate(), T = {}; mostrata = JSON.stringify(L0); rileggi();
    L0.forEach(g => g.pl.forEach(p => { const r = T[nomeK(p.n)] ||= { v: 0, c: 0, g: 0 }; r.n = p.n; r.g++; r.c += p.c; if (g.win === p.id) r.v++; }));
    const L = Object.values(T).sort((a, b) => b.v - a.v || b.c - a.c || a.g - b.g || a.n.localeCompare(b.n)), solo = all.filter(g => !g.net && g.win);
    show(`<h2>Classifica di famiglia</h2>${L.length ? `<table><thead><tr><th>Giocatore</th><th>Vinte</th><th>Mani chiuse</th><th>Giocate</th></tr></thead><tbody>${L.map(r => `<tr><td>${esc(r.n)}</td><td><b>${r.v}</b></td><td>${r.c}</td><td>${r.g}</td></tr>`).join('')}</tbody></table>` : '<p>Qui compariranno partite vinte e mani chiuse di chi gioca con te, dopo la prima mano con gli amici.</p>'}${solo.length ? `<p>Contro il computer: ${solo.filter(g => g.win === g.me).length} vinte su ${solo.length}.</p>` : ''}<p class="small">${ROOM ? 'Conta le partite tra chi è in questa stanza ed è uguale su tutti i telefoni.' : 'Conta le partite con tutti i tuoi amici.'} I giocatori si riconoscono dal nome, quindi usate sempre lo stesso.</p><button class="main" data-a="close">Chiudi</button>${all.length ? '<button data-a="zero">Azzera la classifica</button>' : ''}`, 'rank');
  }
  const MAZZI = [['Attuale', 'Josefin Slab', '#fff'], ['Circolo elegante', 'Cormorant Garamond', '#f7f0de'], ['Moderno pulito', 'Manrope', '#fff'], ['Da circolo', 'Josefin Slab', '#fff'], ['Da casinò', 'Sora', '#fff'], ["D'epoca", 'Cormorant Garamond', '#f5ecd6'], , ['Pesche', 'Fredoka', '#fffaf3'], ['Mutandoni', 'Luckiest Guy', '#fff'], ['Puzzette', 'Figtree', '#fff'], ['Ritratti', 'Vollkorn', '#fbf3e0'], ['Bestiario', 'Almendra', '#fffaf0'], ['Cielo', 'Vollkorn', '#121735']]; // il 6 e' il mazzo caricato da chi gioca
  // mazzo disegnato da chi gioca
  const BASE = 'https://stranger3d.github.io/scala40/base/mazzo-base.zip';
  const conta = m => { const c = m.slice(0, 54).filter(Boolean).length, d = new Set(m.slice(54).filter(Boolean)).size; return [c && (c === 1 ? 'una carta' : c + ' carte'), d && (d === 1 ? 'un dorso' : d + ' dorsi')].filter(Boolean).join(' e '); };
  const mio = () => !window.indexedDB ? '' : !Mio.pezzi ? '<button data-a="mazzo">Carica un mazzo tuo</button>' : `<div class="vesti mio"><button data-set="mazzo" data-v="6" aria-pressed="${pref.mazzo === 6}"><span class="mz"><i class="card" style='background:${Mio.url[54] ? `url("${Mio.url[54]}")` : Carte.backs[0][0]} 0/cover'></i>${[Mio.url[0] ? 0 : Math.max(0, Mio.url.findIndex((u, k) => u && k < 52)), 51 - Math.max(0, Mio.url.slice(0, 52).reverse().findIndex(Boolean))].map(k => `<svg class="card" viewBox="0 0 250 350" style="background:#fff;font-family:Josefin Slab">${Carte.prova(k, 6)}</svg>`).join('')}</span>Il mio mazzo</button><div><button data-a="mazzo">Cambia</button><button data-a="togli">Togli</button></div></div>`;
  let bozza = null, visti = [];
  function mazzo(nota = '') {
    visti.forEach(URL.revokeObjectURL); visti = [];
    show(bozza ? `<h2>Ecco il tuo mazzo</h2><p>Nel tuo mazzo ci sono ${conta(bozza)}.${bozza.slice(0, 54).every(Boolean) ? '' : ' Le carte più chiare restano quelle di base.'}</p><div class="foglio">${bozza.map((b, k) => { if (b) visti.push(b = URL.createObjectURL(b)); return b ? `<i class="card" style="background-image:url('${b}')"></i>` : k > 53 ? `<i class="card no" style='background-image:${Carte.backs[0][k - 54]}'></i>` : `<svg class="card no" viewBox="0 0 250 350" style="background:#fff;font-family:Josefin Slab">${Carte.prova(k, 0)}</svg>`; }).join('')}</div><button class="main" data-a="usa">Usa questo mazzo</button><button data-a="scegli">Scegli un altro file</button><button data-a="settings">Annulla</button>`
      : `<h2>Carica un mazzo tuo</h2><p>Disegna sul file base con Illustrator o Photoshop, esporta tutto il foglio in PNG o SVG e sceglilo qui.</p><p class="small">Le carte che lasci vuote restano quelle di base. Se scegli l'immagine di una carta sola, diventa il dorso. Il mazzo resta su questo telefono: gli altri vedono il loro.</p>${nota ? `<p class="err" role="alert">${nota}</p>` : ''}<button class="main" data-a="scegli">Scegli il file</button>${window.Capacitor ? '' : '<a class="btn" href="crea/">Fotografa le tue carte</a>'}<a class="btn" href="${BASE}" target="_blank" rel="noopener">Scarica i file base</a><button data-a="settings">Annulla</button>`, 'mazzo');
  }
  const ERRORI = { apri: 'Questo file non si apre. Esportalo in PNG, SVG, JPG o WebP.', misure: 'Le misure non corrispondono al file base. Esporta il foglio intero, senza tagliarlo.', vuoto: 'Nel file non ho trovato nessuna carta.' };
  async function leggi(f) { show('<h2>Leggo le carte…</h2><p>Ci vuole qualche secondo.</p>', 'mazzo'); await new Promise(r => setTimeout(r, 60)); let nota = ''; try { bozza = await Mio.leggi(f); } catch (e) { bozza = null; nota = ERRORI[e] || ERRORI.apri; } if ($('#sheet').dataset.k === 'mazzo') mazzo(nota); }
  window.importaMazzo = leggi; // il mazzo che arriva dall'app "Crea mazzo"
  function scegli() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/png,image/svg+xml,image/jpeg,image/webp'; i.hidden = true; $('#sheet').append(i);
    i.onchange = () => i.files[0] && leggi(i.files[0]);
    i.click();
  }
  function settings() {
    const seg = (k, list) => `<div class="seg">${list.map((t, v) => `<button data-set="${k}" data-v="${v}" aria-pressed="${pref[k in { felt: 1, back: 1 } ? own(k) : k] === v}">${t}</button>`).join('')}</div>`;
    show(`<h2>Impostazioni</h2><h3>Veste</h3><div class="vesti">${['Attuale', 'Circolo elegante', 'Moderno pulito'].map((t, v) => `<button data-set="veste" data-v="${v}" aria-pressed="${pref.veste === v}"><span class="v${v}"><i>A<svg viewBox="0 0 100 100"><path d="${Carte.PIP[0]}"/></svg></i><i>K<svg viewBox="0 0 100 100"><path d="${Carte.PIP[3]}"/></svg></i></span>${t}</button>`).join('')}</div><h3>Tavolo</h3>${seg('felt', FELTS[pref.veste])}<h3>Mazzo di carte</h3><div class="vesti">${MAZZI.map(([t, f, c], v) => `<button data-set="mazzo" data-v="${v}" aria-pressed="${pref.mazzo === v}"><span class="mz"><i class="card" style='background:${Carte.backs[v][0]} 0/cover'></i>${[0, 51].map(k => `<svg class="card" viewBox="0 0 250 350" style="background:${c};font-family:${f}">${Carte.prova(k, v)}</svg>`).join('')}</span>${t}</button>`).join('')}</div>${pref.mazzo > 6 ? `<div class="row"><div><p class="small">Carte vive</p>${seg('vive', ['No', 'Sì'])}</div>${comico() ? `<div><p class="small">Pernacchie</p>${seg('prot', ['No', 'Sì'])}</div>` : ''}</div>${comico() ? '<p class="small">Le pernacchie prendono il posto dei suoni di base finché usi questo mazzo.</p>' : ''}` : ''}${mio()}<h3>Retro delle carte</h3><div class="backs ${pref.mazzo === 6 ? 'tre' : ''}">${(pref.mazzo === 6 ? ['Misto', 'Dorso 1', 'Dorso 2'] : ['Misto', 'Blu', 'Rosso', 'Verde', 'Nero']).map((t, v) => `<button data-set="back" data-v="${v}" aria-pressed="${pref[own('back')] === v}"><span>${(v ? [v - 1] : [0, 1]).map(i => `<i class="card back d${i}"></i>`).join('')}</span>${t}</button>`).join('')}</div><h3>Quando tocca a te</h3><div class="row"><div><p class="small">Suono</p>${seg('suono', ['No', 'Sì'])}</div><div><p class="small">Vibrazione</p>${seg('vibra', ['No', 'Sì'])}</div></div>${navigator.vibrate ? '' : '<p class="small">Questo telefono non permette la vibrazione dal browser: usa il suono.</p>'}<h3>Chi organizza</h3>${Capo.sono() ? '<p class="small">Questo telefono può vedere e togliere i giocatori.</p><button data-a="tutti">Giocatori</button><button data-a="capono">Disattiva su questo telefono</button>' : '<button data-a="capo">Inserisci il codice</button>'}<button class="main" data-a="close">Fatto</button>`, 'set');
  }
  function party(p) { // festa per chi chiude la mano
    const f = $('#flash'), mineWin = p.id === me.id, over = G.phase === 'over' && G.winner === p.id;
    clearTimeout(flash.t); f.innerHTML = `<div class="big">${mineWin ? 'Hai chiuso!' : esc(p.name) + ' ha chiuso!'}</div><div class="who1">${over ? mineWin ? 'E hai vinto la partita' : 'E vince la partita' : 'Mano ' + G.round}</div>`;
    f.classList.add('s', 'fest'); flash.t = setTimeout(() => { f.classList.remove('s', 'fest'); f.innerHTML = ''; }, 2300);
    if (calm()) return;
    for (let i = 0; i < (mineWin ? 90 : 45); i++) {
      const d = document.createElement('div'), z = 14 + Math.random() * 20, x = Math.random() * innerWidth, turn = Math.random() * 900 - 450;
      d.className = 'fly conf'; d.style.cssText = `width:${z}px;height:${z}px;color:${['#ff5a5f', '#f2bd4b', '#54d69b', '#6ea8ff', '#fff'][i % 5]}`; d.innerHTML = `<svg viewBox="0 0 100 100"><path d="${Carte.PIP[i % 4]}" fill="currentColor"/></svg>`; $('#volo').append(d);
      d.animate([{ transform: `translate(${x}px,-40px) rotate(0)` }, { transform: `translate(${x + Math.random() * 160 - 80}px,${innerHeight + 40}px) rotate(${turn}deg)` }], { duration: 1500 + Math.random() * 1500, delay: Math.random() * 700, easing: 'cubic-bezier(.3,.1,.7,1)', fill: 'backwards' }).onfinish = () => d.remove();
    }
  }
  // Combinazione appena calata: per un attimo si vede in grande
  function flash(ms, p, e) {
    if (!ms.length || page !== 'game') return;
    const f = $('#flash'), n = Math.max(...ms.map(m => m.cards.length)), room = Math.min(innerWidth - 40, 620), tall = flat() ? innerHeight * .5 - 34 : innerHeight * .5 / ms.length - 34;
    const w = Math.max(36, Math.min(flat() ? 78 : 104, room / (1 + (n - 1) * .62), tall / 1.4));
    f.innerHTML = `<div class="who1">${p.id === me.id ? 'Hai' : esc(p.name) + ' ha'} ${e.k === 'open' ? 'aperto con ' + e.v + ' punti' : 'calato'}</div>` + ms.map((m, k) => `<div class="fm" style="--w:${w}px"><b>${title(m)}</b><div>${m.cards.map((c, i) => `<svg class="card" style="animation-delay:${k * 160 + i * 70}ms"><use href="#k${c % 54}"/></svg>`).join('')}</div></div>`).join('');
    f.classList.remove('s', 'fest'); void f.offsetWidth; f.classList.add('s');
    clearTimeout(flash.t); flash.t = setTimeout(() => { f.classList.remove('s'); f.innerHTML = ''; }, 1700 + ms.length * 250);
  }
  // Le partite a distanza, per ritrovarle tutte nella schermata iniziale: { stanza: ultima volta }, 0 se tolta
  const GIORNI = 90 * 864e5;
  function remember() {
    const here = net?.players().some(p => p.id === me.id);
    if (here || G && G.phase !== 'over' && mine()) { const L = store('partite') || {}; L[ROOM] = Date.now(); store('partite', L); }
  }
  const dimentica = room => { const L = store('partite') || {}; L[room] = 0; store('partite', L); };
  function ongoing() {
    const L = store('partite') || {}, u = store('ultima'); if (u && !(u.room in L)) L[u.room] = u.t;
    for (const k of Object.keys(localStorage)) { const c = k.startsWith('dc40-stanza-') && k.slice(12); if (c && !(c in L)) L[c] = store('stanza-' + c)?.gid || 0; } // giocate prima che ci fosse l'elenco
    return Object.entries(L).filter(([c, t]) => t && /^[A-Z0-9]{1,12}$/.test(c) && Date.now() - t < GIORNI).map(([room, t]) => {
      const g = store('stanza-' + room), id = chi(room); if (!g || !M.valid(g) || !M.player(g, id)) return { room, t, k: 1, con: 'Sala d\'attesa', text: 'Codice ' + room };
      const tocca = g.players[g.turn], w = M.player(g, g.winner), over = g.phase === 'over'; return { room, t, k: over ? 2 : 0, con: 'Con ' + g.players.filter(p => p.id !== id).map(p => p.name).join(', '), text: over ? 'Finita' + (w ? w.id === id ? ', hai vinto' : ', ha vinto ' + w.name : '') : 'Mano ' + g.round + (g.phase === 'play' ? tocca.id === id ? ', tocca a te' : ', tocca a ' + tocca.name : '') };
    }).sort((a, b) => a.k - b.k || b.t - a.t);
  }
  let tutte = false; // elenco delle partite aperto per intero
  let torno = 0; // fino a quando insistere per riprendere il posto dal computer
  /* Giocatori tolti: il computer finisce la partita con le loro carte, cosi' gli altri possono continuare */
  let messi = 0, attesa;
  function mettiComputer() {
    const via = () => G.players.filter(p => !p.bot && net.fuori(p.id)), primo = G.players.find(p => !p.bot && !net.fuori(p.id)); if (!via().length || messi > 20 || !(Capo.sono() || primo?.id === me.id)) return;
    clearTimeout(attesa); attesa = setTimeout(() => {
      const L = via(); if (!L.length || G.phase === 'over' || !net.live()) return; messi++;
      const s = JSON.parse(JSON.stringify(G)); L.forEach(p => { M.player(s, p.id).bot = true; }); s.rev++; s.ev = { k: 'fuori', p: L[0].id }; commit(s);
    }, Capo.sono() ? 60 : 1500);
  }
  let noti = null;
  function onFuori() {
    store('fuori-' + ROOM, net.fuoriData()); store('bloccati', net.ovunqueData()); const L = net.espulsi();
    if (noti) for (const f of L) if (!noti.includes(f.id) && f.id !== me.id) toast(f.n + ' non è più in partita', 4000);
    noti = L.map(f => f.id); if (espulso()) { close(); page = 'home'; clearTimeout(timer); }
    if ($('#sheet').dataset.k === 'gente' && !$('#sheet').hidden) gestisci(); render(); drive();
  }
  function gestisci() {
    if (!Capo.sono() || !net) return; const T = new Map(); [...net.players(), ...(G && G.phase !== 'over' ? G.players : [])].forEach(p => { if (p.id !== me.id && p.id !== io.id && !net.fuori(p.id)) T.set(p.id, p.name); });
    const riga = (id, n, a, t) => `<div class="row"><b>${esc(n)}</b><button class="fit" data-a="${a}" data-r="${esc(id)}" aria-label="${t}: ${esc(n)}">${t}</button></div>`, fuori = net.espulsi();
    show(`<h2>Giocatori</h2>${T.size ? `<div class="gente">${[...T].map(([id, n]) => riga(id, n, 'espelli', 'Togli')).join('')}</div>` : '<p>Per ora ci sei solo tu.</p>'}${fuori.length ? `<h3>Tolti</h3><div class="gente">${fuori.map(f => riga(f.id, f.n, 'riammetti', 'Riammetti')).join('')}</div>` : ''}<button data-a="tutti">Tutti i giocatori</button><button class="main" data-a="close">Fatto</button>`, 'gente');
  }
  /* Presenza: nome, stanza e ora, leggibili solo da chi organizza. Parte solo dopo che l'avviso e' stato mostrato */
  const AVVISO = 'Chi organizza vede il tuo nome, la stanza e quando giochi.';
  let detto = !!store('avviso'), ultimaP = '';
  function presente(subito) {
    if (!NET || document.hidden || !me.name || !detto) return;
    const k = me.name + ROOM + me.id; if (!subito && k === ultimaP) return; ultimaP = k;
    Presenti.manda({ id: io.id, me: me.id, n: mine()?.name || me.name, t: Date.now(), room: ROOM }, nuovoNome).catch(() => { });
  }
  function nuovoNome({ n, t }) { // me l'ha cambiato chi organizza: vale una volta, poi posso sempre riscriverlo
    if (t <= (store('nome-t') || 0)) return; store('nome-t', t); const vecchio = mine()?.name || me.name; if (n === vecchio && n === me.name) return;
    me.name = io.name = n; store('io', io); const campo = $('#name'); if (campo) campo.value = n;
    store('storia', storia().map(g => g.net && g.pl.some(p => nomeK(p.n) === nomeK(vecchio)) ? { ...g, pl: g.pl.map(p => nomeK(p.n) === nomeK(vecchio) ? { ...p, n, r: t } : p) } : g)); // le vittorie restano sotto il nome nuovo
    if (net) { const p = net.players().find(p => p.id === me.id); if (p || mine()) net.setPlayer({ id: me.id, name: n, joined: p?.joined || 0, gone: !p }); spedisci(); }
    toast('Chi organizza ti ha cambiato nome: ora sei ' + n, 5000); render(); presente(true);
  }
  function avvisato() { if (detto) return; detto = true; store('avviso', 1); setTimeout(presente, 1500); }
  /* Pannello di chi organizza: tutti quelli che hanno aperto il gioco, anche in altre stanze */
  let tutti = null, smetti = null, bloccati = [], scelto = null, servizio = null;
  const quando = t => { const m = (Date.now() - t) / 6e4; return m < 3.5 ? 'adesso' : m < 60 ? Math.round(m) + ' min fa' : m < 1440 ? (h => h === 1 ? '1 ora fa' : h + ' ore fa')(Math.round(m / 60)) : (g => g === 1 ? 'ieri' : g + ' giorni fa')(Math.round(m / 1440)); };
  const connesso = p => Date.now() - p.t < 3.5 * 6e4, chiave = p => p.id + '@' + p.room, toltoP = p => !!p.room && (store('tolti') || []).includes(chiave(p)), bloccatoP = p => bloccati.some(f => f.id === p.id || f.id === p.me);
  function pannello() {
    if (!Capo.sono() || !NET) return; scelto = null;
    if (!smetti) { tutti = null; const via = Presenti.guarda(L => { tutti = L; aggiorna(); }), orologio = setInterval(() => aggiorna(), 30000); smetti = () => { via(); clearInterval(orologio); servizio?.chiudi(); servizio = null; smetti = null; };
      const niente = () => { }; servizio = Rete('PANNELLO', { status: niente, players: niente, chat: niente, react: niente, game: niente, fuori: () => { bloccati = servizio?.bloccati() || []; store('bloccati', servizio?.ovunqueData()); aggiorna(); } }); if (store('bloccati')) servizio.seedOvunque(store('bloccati'));
      setTimeout(() => { if (smetti && !tutti) { tutti = []; aggiorna(); } }, 6000); }
    disegna();
  }
  function aggiorna() { const s = $('#sheet'); if (s.hidden || !['tutti', 'uno'].includes(s.dataset.k)) return smetti?.(); if (s.dataset.k === 'tutti') { const y = s.scrollTop; disegna(); s.scrollTop = y; } }
  function disegna() {
    const L = (tutti || []).filter(p => p.id !== io.id && Date.now() - p.t < GIORNI).sort((a, b) => b.t - a.t), ora = L.filter(connesso), prima = L.filter(p => !connesso(p));
    const riga = p => `<button data-a="uno" data-r="${p.id}"><b>${esc(p.n)}</b><small>${bloccatoP(p) ? 'Blocco attivo' : toltoP(p) ? 'Fuori dalla stanza ' + p.room : connesso(p) ? p.room ? 'Nella stanza ' + p.room : 'Nella schermata iniziale o col computer' : 'Visto ' + quando(p.t)}</small></button>`;
    show(`<h2>Giocatori</h2>${!tutti ? '<p>Cerco i giocatori…</p>' : L.length ? '' : '<p>Ancora nessuno. Compaiono qui quando aprono il gioco aggiornato.</p>'}${ora.length ? `<h3>Connessi adesso</h3><div class="tutti ora">${ora.map(riga).join('')}</div>` : ''}${prima.length ? `<h3>Non connessi</h3><div class="tutti">${prima.map(riga).join('')}</div>` : ''}<button class="main" data-a="close">Chiudi</button>`, 'tutti');
  }
  function uno(id) {
    const p = (tutti || []).find(p => p.id === id); if (!p) return pannello(); scelto = p; const b = bloccatoP(p);
    show(`<h2>${esc(p.n)}</h2><p>${connesso(p) ? 'Connesso adesso' : 'Visto ' + quando(p.t)}${p.room ? `, stanza ${p.room}` : ''}.</p><button data-a="nomina">Cambia nome</button>${p.room && !b && !toltoP(p) ? '<button data-a="viastanza">Togli dalla stanza</button>' : ''}${p.room && toltoP(p) ? '<button data-a="ridai">Riammetti nella stanza</button>' : ''}${b ? '<button class="main" data-a="sblocca">Sblocca</button>' : '<button data-a="blocca">Blocca ovunque</button>'}<p class="small">Chi è bloccato può giocare solo contro il computer.</p><button data-a="tutti">Indietro</button>`, 'uno');
  }
  const pronta = async (r, ms = 15000) => { const t0 = Date.now(); while (!r.live()) { if (Date.now() - t0 > ms) return false; await new Promise(k => setTimeout(k, 150)); } await new Promise(k => setTimeout(k, 700)); return true; };
  async function nellaStanza(p, fuori) { // aggiorna l'elenco dei tolti di una stanza, anche se non ci sono dentro
    const niente = () => { }, qui = p.room === ROOM && net, r = qui || Rete(p.room, { status: niente, players: niente, chat: niente, react: niente, game: niente }); toast('Un momento…');
    const ok = await pronta(r); if (ok) { const altri = r.espulsi().filter(f => f.id !== p.id && f.id !== p.me); await r.setFuori(fuori ? [...altri, ...new Set([p.id, p.me])].map(f => typeof f === 'string' ? { id: f, n: p.n, t: Date.now() } : f) : altri); store('tolti', [...(store('tolti') || []).filter(k => k !== chiave(p)), ...fuori ? [chiave(p)] : []].slice(-200)); }
    if (!qui) setTimeout(() => r.chiudi(), 3000); toast(!ok ? 'Non riesco a collegarmi, riprova' : fuori ? p.n + ' non è più nella stanza' : p.n + ' può rientrare nella stanza'); pannello();
  }
  async function ovunque(p, fuori) {
    const r = servizio; toast('Un momento…'); if (!r || !await pronta(r)) return toast('Non riesco a collegarmi, riprova');
    const altri = r.bloccati().filter(f => f.id !== p.id && f.id !== p.me); await r.setOvunque(fuori ? [...altri, ...[...new Set([p.id, p.me])].map(id => ({ id, n: '', t: Date.now() }))] : altri);
    if (net) net.seedOvunque(r.ovunqueData()); toast(fuori ? 'Blocco attivo per ' + p.n : p.n + ' può di nuovo giocare'); pannello();
  }
  const nomeDi = id => M.player(G || { players: [] }, id)?.name || net.players().find(p => p.id === id)?.name || 'Giocatore';
  async function cambiaFuori(L) { if (!Capo.sono()) return; if (!net.live()) return toast('Aspetta il collegamento'); messi = 0; await net.setFuori(L); store('tolti', [...(store('tolti') || []).filter(k => !k.endsWith('@' + ROOM)), ...L.map(f => f.id + '@' + ROOM)].slice(-200)); gestisci(); }
  function comeBack() { const s = JSON.parse(JSON.stringify(G)); M.player(s, me.id).bot = false; s.rev++; s.ev = { k: 'back', p: me.id }; commit(s); }
  function play(a) { try { const s = M.act(G, me.id, a); return commit(s); } catch (e) { toast(e.message); return false; } }
  // Chi muove i giocatori guidati dal computer: in solitario io, a distanza il primo giocatore presente dopo di loro
  function drive() {
    clearTimeout(timer);
    if (espulso()) return;
    if (G && G.phase !== 'over' && net?.live()) mettiComputer();
    if (!G || G.phase !== 'play' || !cur().bot) return;
    let who = me.id;
    if (net) { for (let i = 1; i <= G.players.length; i++) { const p = G.players[(G.turn + i) % G.players.length]; if (!p.bot) { who = p.id; break; } } }
    if (who !== me.id) return;
    timer = setTimeout(() => {
      if (!G || G.phase !== 'play' || !cur().bot) return;
      if (net && !net.live()) return drive();
      const id = cur().id; commit(M.act(G, id, M.bot(G, id)));
    }, window.SCALA_PASSO ?? (G.ev?.k === 'deal' ? 1900 : G.ev?.k === 'open' || G.ev?.k === 'meld' ? 2100 : G.drawn ? 850 : 1000));
  }
  function sorted(h, how) {
    if (how === 'comb') { const g = M.combos(h).flatMap(m => m.cards); const rest = h.filter(c => !g.includes(c)), q = M.almost(rest).flatMap(x => sorted(x, 'suit')); return [...g, ...q, ...sorted(rest.filter(c => !q.includes(c)), 'suit')]; }
    const v = c => M.isJ(c) ? 99 : M.rank(c) === 1 ? 14 : M.rank(c), s = c => M.isJ(c) ? 9 : [0, 2, 1, 3][M.suit(c)];
    return [...h].sort((a, b) => how === 'suit' ? s(a) - s(b) || v(a) - v(b) || a - b : v(a) - v(b) || s(a) - s(b) || a - b);
  }

  /* ---------- Schermate ---------- */
  function render() {
    if (drag) { late = true; return; }
    if (!G || page === 'home') return lobby();
    const old = new Map([...document.querySelectorAll('.game [data-c]')].map(e => [e.dataset.c, e.getBoundingClientRect()])), was = !!$('.game');
    const from = { stock: $('.stock')?.getBoundingClientRect(), disc: $('.disc')?.getBoundingClientRect(), p: $(`[data-p="${G.ev?.p}"]`)?.getBoundingClientRect() };
    const luce = $('.acts .main'), prima = luce && { a: luce.dataset.a, r: luce.getBoundingClientRect() }, alone = turno && posto(turno)?.getBoundingClientRect();
    const scroll = [...document.querySelectorAll('.table,.side')].map(e => e.scrollTop), p = mine(), turn = myTurn(), h = order.filter(c => !inStage().includes(c)), top = G.disc[G.disc.length - 1], under = G.disc[G.disc.length - 2];
    const one = sel.length === 1 ? sel[0] : null, can = turn && !!G.drawn;
    const others = G.players.slice(G.players.indexOf(p) + 1).concat(G.players.slice(0, Math.max(0, G.players.indexOf(p))));
    const land = flat(), good = can ? M.options(sel)[0] : null, wide = innerWidth >= 760 || land, rows = wide || h.length < 7 ? [h] : [h.slice(0, Math.ceil(h.length / 2)), h.slice(Math.ceil(h.length / 2))];
    const pad = getComputedStyle(app), largo = innerWidth - Math.max(28, parseFloat(pad.paddingLeft) + parseFloat(pad.paddingRight)) - 28; // telefono girato: la mano prende tutta la larghezza
    const w = land ? Math.min(innerHeight * [.27, .27, .25, .225, .22, .22][others.length], largo / 7) : wide ? Math.min(100, (Math.min(innerWidth, 1100) - 24) / 8.4) : Math.min(84, (innerWidth - 2 * parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lato')) - 2) / 5.5), lap = land ? Math.max(.28, 1 - (largo / w - 1) / Math.max(1, h.length - 1)).toFixed(3) : wide ? .43 : .29;
    const combs = p && !p.out && G.phase === 'play' ? M.combos(h) : [], tint = c => { const i = combs.findIndex(m => m.cards.includes(c)); if (i >= 0) return 'g' + i % 4; const q = pairs.findIndex(x => x.includes(c)); return q < 0 ? '' : 'q' + q; };
    const pairs = combs.length || p && !p.out && G.phase === 'play' ? M.almost(h.filter(c => !combs.some(m => m.cards.includes(c)))) : [], plus = c => G.phase === 'play' && !!p?.opened && G.table.some(m => M.attach(m, c).length);
    document.title = turn ? 'Tocca a te! Scala 40' : 'Dal Colorato, Scala 40';
    const talk = net ? `<button data-a="chat" aria-label="Chat">${ICON}${badge()}</button><button data-a="smile" aria-label="Reazioni">${FACE}</button>` : '';
    const sum = staged.reduce((t, g) => t + M.value(M.options(g.cards)[g.i]), 0);
    const chip = o => `<div class="opp ${o === cur() && G.phase === 'play' ? 'now' : ''} ${o.out ? 'out' : ''}" data-p="${esc(o.id)}"><b>${esc(o.name)}</b><span title="Carte in mano e punti">${o.out ? 'eliminato' : `<i></i>${G.hands[o.id].length} · ${o.score} pt${o.opened ? '<em class="ap" title="Ha aperto"></em>' : ''}`}</span></div>`;
    const meld = (m, i) => `<div role="button" tabindex="0" class="meld ${can && p?.opened && one !== null && M.attach(m, one).length ? 'ok' : ''}" data-m="${i}">${meldHTML(m, true)}</div>`;
    const empty = '<div class="empty">Il tavolo è vuoto. Per aprire servono combinazioni da almeno 40 punti.</div>', stock = `<button class="pile stock ${turn && !G.drawn ? 'hot' : ''}" data-a="draw" aria-label="Pesca dal mazzo"><div class="card back d${deck(G.stock[G.stock.length - 1])}"></div><span class="n">${G.stock.length}</span></button>`;
    const disc = inner => `<button class="pile disc ${turn && !G.drawn && M.canTake(G, me.id) || can && one !== null ? 'hot' : ''}" data-a="disc" aria-label="Scarti${top === undefined ? '' : ': ' + label(top)}">${inner}</button>`, saying = `<div class="say"><div class="pil ${turn ? !G.drawn || good ? 'pieno' : 'tu' : ''}">${good ? `<b class="yes">${title(good)}</b><span>${M.value(good)} punti: tocca Cala</span>` : say(p, turn)}</div></div>`;
    // tutti intorno al tavolo: ognuno con le sue combinazioni sotto il nome, le mie davanti a me
    const low = `<div class="low">${staged.length ? `<div class="stage"><div class="sum">Apertura<br>${sum} di 40</div>${staged.map((g, i) => `<button class="meld" data-g="${i}" aria-label="Rimetti in mano">${meldHTML(M.options(g.cards)[g.i], false)}</button>`).join('')}<button class="gold" data-a="open" ${sum < 40 ? 'disabled' : ''}>Apri</button></div>` : ''}${combs.length ? `<div class="combs"><span>In mano</span>${combs.map((m, i) => `<button class="g${i % 4}" data-comb="${m.cards}">${title(m)} · ${M.value(m)}</button>`).join('')}</div>` : ''}</div>`;
    let table; {
      const of = id => G.table.map((m, i) => (M.player(G, m.by) ? m.by : '') === id ? meld(m, i) : '').join(''), melds = x => x ? `<div class="melds">${x}</div>` : '', n = others.length, cols = innerWidth >= 760 ? Math.min(n, 5) : n < 3 ? n : n < 5 ? 2 : 3, loose = of(''), my = p ? of(p.id) : '';
      const seat = o => `<div class="seat">${chip(o)}${melds(of(o.id))}</div>`, buttons = `<div class="talk"><button data-a="menu" aria-label="Menu">☰</button>${talk}</div>`;
      const pw = Math.max(58, Math.min(innerWidth >= 760 ? 110 : 90, innerHeight * .118));
      const heap = G.disc.slice(-7).map((c, i, L) => i === L.length - 1 ? card(c, '', messy(c)) : card(c, '', messy(c)).replace(/data-c="\d+"/, '')).join('');
      // telefono girato: avversari ai due lati, in mezzo mazzo, scarti e le mie carte calate
      if (land) table = `<div class="game giro lati" style="--pw:80px"><div class="side">${others.filter((o, i) => i % 2 === 0).map(seat).join('')}</div><div class="mezzo"><div class="mid">${stock}${disc(heap || '<div class="slot"></div>')}${saying}</div></div><div class="side">${others.filter((o, i) => i % 2).map(seat).join('')}</div>${buttons}<div class="fila">${my || loose ? `<div class="seat mio">${melds(my + loose)}</div>` : ''}${low}</div>`;
      else table = `<div class="game giro" style="--pw:${pw}px"><div class="table ${n > cols && cols < 3 ? 'fitti' : ''} ${n === 3 && cols === 2 ? 'tre' : n === 5 && cols === 3 ? 'cinque' : ''}" data-cols="${cols}" style="--cols:${cols}">${others.map(seat).join('')}${loose ? `<div class="seat tutti">${melds(loose)}</div>` : ''}${G.table.length ? '' : empty}</div>
<div class="mid">${stock}${disc(heap || '<div class="slot"></div>')}${buttons}${saying}</div>${my ? `<div class="seat mio">${melds(my)}</div>` : ''}`;
    }
    app.innerHTML = table + `${land ? '' : low}
<div class="hand" style="--w:${w}px;--lap:${lap}">${rows.map(r => `<div class="hrow">${r.map((c, i) => card(c, `hc ${sel.includes(c) ? 'sel' + (good ? ' yes' : '') : ''} ${c === fresh || c === G.took ? 'new' : ''} ${tint(c)}`, `role="button" tabindex="0" aria-label="${label(c)}" style="${bend(i, r.length, w, land ? 2 : wide)}"`, plus(c))).join('')}</div>`).join('')}</div>
<div class="acts">${p && !p.out && G.phase === 'play' ? `<button data-a="sort">${byHand ? 'Riordina' : { comb: 'Per seme', suit: 'Per valore', rank: 'Per tris e scale' }[pref.sort]}</button>${G.snap && can && G.ev.k !== 'draw' && G.ev.k !== 'undo' ? '<button data-a="undo">Annulla</button>' : ''}<button data-a="meld" class="${can && M.options(sel).length ? 'main' : ''}" ${can && M.options(sel).length ? '' : 'disabled'}>Cala</button><button data-a="discard" class="${can && one !== null ? 'main' : ''}" ${can && one !== null ? '' : 'disabled'}>Scarta</button>` : ''}${G.phase !== 'play' ? '<button class="main" data-a="scores">Punteggi</button>' : ''}</div></div>`;
    fitAll(); document.querySelectorAll('.table,.side').forEach((e, i) => { if (scroll[i]) e.scrollTop = scroll[i]; });
    if (fx && ['open', 'meld', 'attach', 'swap'].includes(fx.e?.k)) ($('.game .mini.new') || $(`[data-p="${fx.e.p}"]`)?.parentNode.lastElementChild)?.scrollIntoView({ block: 'nearest' });
    animate(old, from, was);
    const ora = $('.acts .main'); if (was && ora && ora.dataset.a !== prima?.a) slide(ora, prima?.r);
    const di = G.phase === 'play' ? cur().id : ''; if (was && di && turno && di !== turno) halo(alone, di); turno = di;
    if (G.phase !== 'play' && sheet !== 'fine' + G.gid + G.round) { const k = sheet = 'fine' + G.gid + G.round; setTimeout(() => { if (sheet !== k) return; if ($('#sheet').dataset.k === 'chat') after = true; else scores(); }, window.SCALA_PASSO ?? 2300); }
    if (G.phase === 'play' && $('#sheet').dataset.k === 'scores') close();
  }
  function say(p, turn) {
    if (net && !net.live()) return '<b>Mi collego…</b>Un attimo';
    if (G.phase !== 'play') return '<b>Mano finita</b>';
    if (p?.bot) return '<b>Gioca il computer per te</b><button class="gold" data-a="back">Riprendi</button>';
    if (!turn) return `<b>Tocca a ${esc(cur().name)}</b>` + (p?.out ? 'Sei fuori: guardi la partita' : 'Intanto ordina le tue carte');
    if (!G.drawn) return '<b>Tocca a te: pesca</b>' + (p.opened ? 'Dal mazzo o lo scarto' : M.canTake(G, me.id) ? 'Dal mazzo o la scoperta' : 'Tocca il mazzo');
    return p.opened ? '<b>Cala o attacca</b>Poi scarta una carta' : '<b>Prepara i 40 punti</b>o scarta una carta';
  }
  const LOGO = $('#avvio svg').innerHTML; // corona a tratto unico coi quattro semi alla base
  let born = false; // l'animazione del logo si vede solo all'apertura
  function lobby() {
    page = 'home';
    if (espulso()) { app.innerHTML = `<div class="home"><div><div class="logo"><svg viewBox="26 21 148 128" aria-hidden="true">${LOGO}</svg><h1>Dal Colorato</h1><p class="sub">Scala 40</p></div><div class="box">${[io.id, me.id].some(net.bloccato) ? '<h2>Non puoi giocare con gli amici</h2><p class="note">Chi organizza ti ha bloccato. Puoi sempre giocare contro il computer.</p>' : '<h2>Non sei più in questa partita</h2><p class="note">Chi organizza ti ha tolto. Puoi giocare contro il computer o in un\'altra stanza.</p>'}<button class="gold" data-a="alone">Vai alla schermata iniziale</button></div></div></div>`; return; }
    const saved = G && G.phase !== 'over' && !ROOM, back = ROOM ? [] : ongoing(), live = net?.live(), P = net?.players() || [], joined = P.some(p => p.id === me.id), seg = (k, list) => `<div class="seg">${list.map(([v, t]) => `<button data-set="${k}" data-v="${v}" aria-pressed="${pref[k] === v}">${t}</button>`).join('')}</div>`;
    const typed = $('#name')?.value ?? me.name, focus = document.activeElement?.id, code = $('#code')?.value || '', y = $('.home')?.scrollTop;
    const limit = `<div><div class="lab">Si gioca</div>${seg('limit', [[0, 'Mano secca'], [101, 'A 101'], [201, 'A 201']])}</div>`, name = `<div><label class="lab" for="name">Il tuo nome</label><input id="name" maxlength="14" autocomplete="off" placeholder="Scrivi il tuo nome" value="${esc(typed)}"></div>`;
    const amici = `<p class="note">Crea la partita e manda il link: ognuno gioca dal suo telefono.</p><button class="gold" data-a="create">Crea una partita</button><div class="row"><input id="code" maxlength="12" autocapitalize="characters" autocomplete="off" placeholder="Hai un codice?" aria-label="Codice della partita" value="${esc(code)}"><button class="fit" data-a="enter">Vai</button></div>`;
    app.innerHTML = `<div class="home"><div><div class="logo ${born ? '' : 'nasce'}"><svg viewBox="26 21 148 128" aria-hidden="true">${LOGO}</svg><h1>Dal Colorato</h1><p class="sub">Scala 40</p></div>` + (ROOM ? `
<div class="box"><div class="row"><div><div class="lab">Codice della partita</div><div class="code">${ROOM}</div></div><button class="fit main" data-a="invite">Invita</button></div>
${live ? '' : '<p class="note">Mi collego…</p>'}${P.length ? `<div class="who">${P.map(p => `<span>${esc(p.name)}${p.id === me.id ? ' (tu)' : ''}</span>`).join('')}</div>` : live ? '<p class="note">Non è ancora entrato nessuno.</p>' : ''}
${G && G.phase !== 'over' && mine() ? '<button class="gold" data-a="resume">Torna al tavolo</button>' : joined ? limit + `<button class="gold" data-a="start" ${live && P.length > 1 && P.length < 7 ? '' : 'disabled'}>${P.length > 6 ? 'Al massimo 6 giocatori' : P.length > 1 ? 'Dai le carte' : 'Aspetta almeno un altro giocatore'}</button><button data-a="leave">Esci dalla partita</button>` : name + `<button class="gold" data-a="join" ${live ? '' : 'disabled'}>Entra</button>`}
${G && G.phase !== 'over' && !mine() ? `<p class="note">C'è già una partita in corso: entrerai alla prossima. Se la giocavi da un altro telefono, riprendi il tuo posto.</p><div class="who">${G.players.map(p => `<button data-a="posto" data-r="${esc(p.id)}">Sono ${esc(p.name)}</button>`).join('')}</div>` : ''}</div>${Capo.sono() ? '<button data-a="gestisci">Gestisci i giocatori</button>' : ''}<button data-a="chat">Chat${badge()}</button><button data-a="alone">Gioca contro il computer</button>` : `
${back.length ? `<div class="box ${back[0].k ? '' : 'on'}"><h2>Partite con gli amici</h2><div class="partite">${back.slice(0, tutte ? 99 : 3).map(x => `<div class="row"><button data-a="rejoin" data-r="${x.room}"><b>${esc(x.con)}</b><small>${esc(x.text)}</small></button><button class="fit" data-a="forget" data-r="${x.room}" aria-label="Togli la partita: ${esc(x.con)}">×</button></div>`).join('')}</div>${back.length > 3 && !tutte ? `<button data-a="tutte">Mostra tutte (${back.length})</button>` : ''}</div>` : ''}${saved ? `<div class="box on"><h2>Partita in corso</h2><p class="note">Contro il computer. Mano ${G.round}, ${G.players.length - 1} ${G.players.length > 2 ? 'avversari' : 'avversario'}</p><button class="gold" data-a="resume">Rientra</button></div>` : ''}
<div class="box">${name}${NET ? seg('modo', [[0, 'Col computer'], [1, 'Con gli amici']]) : ''}<div class="modo">${NET && pref.modo ? amici : `<div><div class="lab">Avversari</div>${seg('n', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']])}</div>${limit}<button class="${saved ? 'main' : 'gold'}" data-a="solo">${saved ? 'Nuova partita' : 'Gioca'}</button>`}</div></div>
${NET && Capo.sono() ? '<button data-a="tutti">Giocatori</button>' : ''}${NET ? '' : '<p class="note" style="text-align:center">Per giocare da più telefoni il gioco va prima messo online.</p>'}`) + `<div class="row trio"><button data-a="rules">Regole</button><button data-a="ranking">Classifica</button><button data-a="settings">Impostazioni</button>${ask ? '<button data-a="install">Installa</button>' : ''}</div>${NET ? `<p class="note avviso">${AVVISO}</p>` : ''}</div></div>`; if (NET) avvisato();
    if (y) $('.home').scrollTop = y;
    if (!born) setTimeout(() => { born = true; $('.logo')?.classList.remove('nasce'); }, 2100);
    if (focus && ['name', 'code'].includes(focus)) { const e = $('#' + focus); e?.focus(); e?.setSelectionRange(99, 99); }
  }

  /* ---------- Finestre ---------- */
  function show(html, k = '') { const s = $('#sheet'); s.innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`; s.dataset.k = k; s.hidden = false; }
  function close() { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; $('#sheet').dataset.k = ''; if (after) { after = false; if (G && G.phase !== 'play' && page === 'game') scores(); } }
  let after = false, pick = null;
  /* Chat tra i giocatori della stessa partita */
  let read = store('letti-' + ROOM) || {}, told = null;
  const unread = () => (net?.chat() || []).filter(m => m.id !== me.id && m.t > (read[m.id] || 0));
  const badge = () => { const n = unread().length; return n ? `<em class="bad">${n}</em>` : ''; };
  const lines = () => net.chat().map(m => `<div class="msg ${m.id === me.id ? 'my' : ''}">${m.id === me.id ? '' : `<b>${esc(m.name)}</b>`}<span>${esc(m.x)}</span><time>${new Date(m.t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</time></div>`).join('') || '<p class="none">Ancora nessun messaggio.</p>';
  function seenAll() { for (const m of net.chat()) read[m.id] = Math.max(read[m.id] || 0, m.t); store('letti-' + ROOM, read); }
  function openChat() {
    seenAll(); render();
    show(`<div class="ctop"><h2>Chat</h2><button data-a="close">Chiudi</button></div><div class="msgs" aria-live="polite">${lines()}</div><div class="row"><input id="msg" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="Scrivi un messaggio" aria-label="Messaggio"><button class="fit main" data-a="send">Invia</button></div>`, 'chat');
    $('.msgs').scrollTop = 1e6; if (matchMedia('(hover:hover)').matches) $('#msg').focus();
  }
  function onChat() {
    store('chat-' + ROOM, net.chatData());
    if ($('#sheet').dataset.k === 'chat') { seenAll(); $('.msgs').innerHTML = lines(); $('.msgs').scrollTop = 1e6; return; }
    const u = unread(), last = u[u.length - 1];
    if (last && last.t !== told && Date.now() - last.t < 60000) { told = last.t; toast(last.name + ': ' + last.x, 4000); }
    render();
  }
  function choose(title, list, cb) { // letture diverse della stessa giocata
    pick = cb; show(`<h2>${title}</h2>${list.map((o, i) => `<div>${o.t ? `<p style="margin-bottom:6px">${o.t}</p>` : ''}<button class="meld" style="width:100%" data-pick="${i}">${meldHTML(o.m, false)}</button></div>`).join('')}<button data-a="close">Lascia stare</button>`, 'choose');
  }
  function scores() {
    const over = G.phase === 'over', win = over && M.player(G, G.winner), c = M.player(G, G.closer);
    const L = [...G.players].sort((a, b) => a.out - b.out || a.score - b.score);
    show(`<h2>${over ? win.id === me.id ? 'Hai vinto la partita!' : 'Vince ' + esc(win.name) : c ? c.id === me.id ? 'Hai chiuso tu!' : 'Ha chiuso ' + esc(c.name) : 'Carte finite: mano nulla'}</h2><div class="score">${L.map(p => `<div><b>${esc(p.name)}${p.id === me.id && p.name !== 'Tu' ? ' (tu)' : ''}</b><span>${G.gain[p.id] === undefined ? '' : '+' + G.gain[p.id]}</span><strong class="${p.out ? 'out' : ''}">${p.score}</strong>${p.out ? '<span class="out" style="grid-column:1/-1;font-size:14px">Eliminato</span>' : ''}${G.hands[p.id].length ? `<div class="left">${sorted(G.hands[p.id], 'suit').map(x => M.isJ(x) ? '<span>★ Jolly</span>' : `<span class="${red(x)}">${M.RANKS[M.rank(x)]}<svg><use href="#s${M.suit(x)}"/></svg></span>`).join('')}</div>` : ''}</div>`).join('')}</div>${over ? '<button class="main" data-a="again">Nuova partita</button>' : '<button class="main" data-a="next">Prossima mano</button>'}<button data-a="close">Guarda il tavolo</button>`, 'scores');
  }
  const RULES = `<h2>Come si gioca</h2><p>Due mazzi con 4 jolly, 13 carte a testa. Vince la mano chi resta senza carte.</p>
<h3>Il turno</h3><p>A inizio mano una carta è scoperta accanto al mazzo: solo chi gioca per primo può prenderla al posto di pescare, anche se non ha ancora aperto. Poi, a turno, peschi una carta, cali se vuoi, poi ne scarti una. Tocca le carte per sceglierle; puoi anche trascinarle per ordinarle, scartarle o attaccarle.</p>
<h3>Colori in mano</h3><p>Le carte dello stesso colore formano già un tris, un poker o una scala. Tocca il nome sopra la mano per sceglierle tutte insieme. Un colore tenue con il bordo tratteggiato indica due carte a cui ne manca una. Il segno + verde, dopo l'apertura, indica una carta che puoi aggiungere al tavolo.</p>
<h3>Combinazioni</h3><p>Tre o quattro carte uguali di semi diversi, oppure almeno tre carte in fila dello stesso seme. Nelle scale va un solo jolly, in un tris o in un poker anche due. L'asso sta prima del 2 o dopo il re.</p>
<h3>Apertura</h3><p>La prima volta devi calare almeno 40 punti dalla tua mano. Le figure valgono 10, l'asso 11 (1 se sta prima del 2), il jolly quanto la carta che sostituisce.</p>
<h3>Dopo l'apertura</h3><p>Puoi attaccare carte alle combinazioni di tutti, prendere un jolly mettendo al suo posto la carta vera e raccogliere l'ultimo scarto al posto di pescare. La carta raccolta puoi tenerla in mano, ma non scartarla nello stesso turno. In un tris con il jolly va bene uno qualsiasi dei semi che mancano.</p>
<h3>Scarto e chiusura</h3><p>Prima di aprire non puoi scartare un jolly o una carta che si attacca al tavolo. Si chiude scartando l'ultima carta, mai al primo giro. Se scarti e tutto il resto della mano si può calare, il gioco lo cala da solo e chiude.</p>
<h3>Punti</h3><p>Chi non chiude paga le carte rimaste: jolly 25, asso 11, figure 10, le altre il loro valore. Chi arriva al limite è eliminato, l'ultimo rimasto vince.</p>${NET ? '<h3>Partita a distanza</h3><p>Le carte degli altri non si vedono, ma non c\'è un arbitro centrale: un esperto potrebbe riuscire a leggerle dal proprio telefono. Va bene tra amici, non per giocare a soldi.</p>' : ''}<button class="main" data-a="close">Ho capito</button>`;

  /* ---------- Mosse ---------- */
  function doMeld() {
    const cards = [...sel], o = M.options(cards); if (!o.length) return;
    const go = i => {
      if (mine().opened) { if (play({ k: 'meld', groups: [{ cards, i }] })) { sel = []; render(); } return; }
      if (hand().length - inStage().length - cards.length < M.minLeft(mine())) return toast('Tieni almeno una carta da scartare');
      staged.push({ cards, i }); sel = []; render();
    };
    if (o.length > 1) choose('Quale scala?', o.map(m => ({ m })), go); else go(0);
  }
  function doAttach(m, cards) {
    if (!myTurn() || !G.drawn) return toast(myTurn() ? 'Prima pesca una carta' : 'Non è il tuo turno');
    if (!mine().opened) return toast('Prima devi aprire con 40 punti');
    if (cards.length === 1) {
      const c = cards[0], o = M.attach(G.table[m], c); if (!o.length) return toast('Qui questa carta non ci sta');
      const go = i => { if (play({ k: 'attach', m, c, i })) { sel = []; render(); } };
      return o.length > 1 ? choose('Come la metti?', o.map(x => ({ m: x.m, t: x.got !== undefined ? 'Prendi il jolly in mano' : 'Aggiungi alla combinazione' })), go) : go(0);
    }
    let s = G, left = [...cards];
    try { for (let ok = true; left.length && ok;) { ok = false; for (const c of left) if (M.attach(s.table[m], c).length) { s = M.act(s, me.id, { k: 'attach', m, c }); left = left.filter(x => x !== c); ok = true; break; } } } catch (e) { return toast(e.message); }
    if (left.length) return toast('Queste carte non ci stanno tutte');
    if (commit(s)) { sel = []; render(); }
  }
  function doDiscard(c) {
    if (!myTurn() || !G.drawn) return toast(myTurn() ? 'Prima pesca una carta' : 'Non è il tuo turno');
    const fine = M.close(G, me.id, c); // con questo scarto si chiude: cala tutto da solo
    if (fine) { const n = hand().length, s = staged, k = sel; staged = []; sel = []; if (commit(fine)) { if (n > 1) toast('Ho calato tutto io: hai chiuso!', 3200); render(); } else { staged = s; sel = k; } return; }
    const keep = staged; staged = []; if (play({ k: 'discard', c })) { sel = []; render(); } else { staged = keep; render(); }
  }
  const named = () => { const n = ($('#name')?.value ?? me.name).trim().slice(0, 14); me.name = io.name = n; store('io', io); setTimeout(presente, 500); return n; };
  const begin = players => { const s = M.newGame(players, pref.limit, Math.max(Date.now(), (G?.gid || 0) + 1)); page = 'game'; close(); if (!commit(s)) page = 'home'; };
  const solo = () => begin([{ id: me.id, name: me.name || 'Tu' }, ...BOTS.filter(b => b !== me.name).slice(0, pref.n).map((b, i) => ({ id: 'pc' + i, name: b, bot: true }))]);
  const A = {
    menu: () => show(`<h2>Pausa</h2><button class="main" data-a="close">Torna al gioco</button><button data-a="rules">Regole</button><button data-a="ranking">Classifica di famiglia</button><button data-a="settings">Tavolo, carte e avvisi</button>${ROOM ? '<button data-a="invite">Manda il link della partita</button>' : ''}${ROOM && Capo.sono() ? '<button data-a="gestisci">Gestisci i giocatori</button>' : ''}${ROOM ? '<button data-a="restart">Chiudi questa partita per tutti</button>' : ''}<button data-a="home">Vai alla schermata iniziale</button><p style="font-size:14px;color:#5c6461">La partita resta salvata su questo telefono.</p>`),
    restart: () => show('<h2>Chiudere la partita?</h2><p>I punteggi vanno persi per tutti e si torna alla sala d\'attesa.</p><button class="main" data-a="kill">Chiudi la partita</button><button data-a="close">Annulla</button>'),
    kill: () => { const s = JSON.parse(JSON.stringify(G)); s.rev++; s.phase = 'over'; s.winner = [...s.players].sort((a, b) => a.out - b.out || a.score - b.score)[0].id; s.closer = null; s.gain = null; s.snap = null; if (commit(s)) { close(); page = 'home'; render(); } },
    home: () => { close(); page = 'home'; clearTimeout(timer); if (ROOM) drive(); render(); },
    mazzo: () => { bozza = null; mazzo(); }, scegli,
    usa: async () => { try { await Mio.salva(bozza); } catch (e) { bozza = null; return mazzo('Non c\'è spazio per salvare il mazzo su questo telefono.'); } bozza = null; pref.mazzo = 6; store('pref', pref); rivesti(); settings(); $('.mio').scrollIntoView({ block: 'center' }); },
    togli: () => show('<h2>Togliere il tuo mazzo?</h2><p>Si cancella da questo telefono. Per riaverlo dovrai ricaricare il file.</p><button class="main" data-a="togliyes">Togli</button><button data-a="settings">Annulla</button>'),
    togliyes: async () => { await Mio.togli(); if (pref.mazzo === 6) pref.mazzo = pref.veste; store('pref', pref); rivesti(); settings(); },
    chat: openChat, settings, ranking, gestisci,
    tutti: pannello, uno: t => uno(t.dataset.r), viastanza: () => nellaStanza(scelto, true), ridai: () => nellaStanza(scelto, false), sblocca: () => ovunque(scelto, false), bloccasi: () => ovunque(scelto, true),
    nomina: () => { show(`<h2>Cambiare nome a ${esc(scelto.n)}?</h2><input id="nuovo" maxlength="14" autocomplete="off" value="${esc(scelto.n)}" aria-label="Nome nuovo"><p class="small">Lo vedranno tutti. Le vittorie in classifica passano al nome nuovo.</p><button class="main" data-a="nominasi">Cambia</button><button data-a="tutti">Annulla</button>`, 'uno'); $('#nuovo').select(); },
    nominasi: async () => {
      const p = scelto, n = $('#nuovo').value.trim().slice(0, 14); if (!n) return toast('Scrivi il nome'); if (n === p.n) return pannello();
      if (nomeK(n) !== nomeK(p.n) && (nomeK(n) === nomeK(me.name) || (tutti || []).some(x => x.id !== p.id && nomeK(x.n) === nomeK(n)))) return toast('Nome già usato da un altro giocatore');
      toast('Un momento…'); if (!await Presenti.nomina(p.id, n)) return toast('Non riesco a collegarmi, riprova');
      toast(p.n + ' ora si chiama ' + n); const q = (tutti || []).find(x => x.id === p.id); if (q) q.n = n; pannello();
    },
    blocca: () => show(`<h2>Bloccare ${esc(scelto.n)}?</h2><p>Non potrà più giocare con gli amici in nessuna stanza, finché non lo sblocchi. Se sta giocando, le sue carte passano al computer.</p><button class="main" data-a="bloccasi">Blocca</button><button data-a="tutti">Annulla</button>`, 'uno'),
    capo: () => { show('<h2>Codice di chi organizza</h2><p>Chi ha il codice può togliere i giocatori dalle partite.</p><input id="chiave" maxlength="30" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Codice" aria-label="Codice di chi organizza"><button class="main" data-a="caposi">Conferma</button><button data-a="settings">Annulla</button>'); },
    caposi: async () => { const c = Capo.pulisci($('#chiave').value); if (!c) return; if (!await Capo.apri(c)) return toast('Codice sbagliato'); store('capo', c); render(); settings(); toast('Ora puoi togliere i giocatori'); },
    capono: () => { Capo.lascia(); store('capo', ''); render(); settings(); },
    espelli: t => { const id = t.dataset.r, n = esc(nomeDi(id)); show(`<h2>Togliere ${n}?</h2><p>Non potrà più rientrare in questa stanza finché non cambi idea.${G && G.phase !== 'over' && M.player(G, id) ? ' Le sue carte le gioca il computer.' : ''}</p><button class="main" data-a="espellisi" data-r="${esc(id)}">Togli</button><button data-a="gestisci">Annulla</button>`); },
    espellisi: t => { const id = t.dataset.r; return cambiaFuori([...net.espulsi().filter(f => f.id !== id), { id, n: nomeDi(id), t: Date.now() }]); },
    riammetti: t => cambiaFuori(net.espulsi().filter(f => f.id !== t.dataset.r)),
    zero: () => show('<h2>Azzerare la classifica?</h2><p>Si cancella solo su questo telefono, che da qui in poi avrà numeri diversi dagli altri. Non si può recuperare.</p><button class="main" data-a="zeroyes">Azzera</button><button data-a="ranking">Annulla</button>'),
    zeroyes: () => { store('storia', []); store('azzerata', Date.now()); ranking(); },
    smile: () => show(`<div class="ctop"><h2>Reazioni</h2><button data-a="close">Chiudi</button></div><div class="reacts">${REACT.map((x, i) => `<button data-react="${i}" class="${i < 8 ? 'em' : ''}">${x}</button>`).join('')}</div>`, 'smile'),
    send: () => { const i = $('#msg'), x = i.value.trim(); if (!x) return; if (!net.live()) return toast('Aspetta il collegamento'); const name = mine()?.name || me.name; if (!name) return toast('Prima entra con il tuo nome'); i.value = ''; net.say(me.id, name, x); i.focus(); },
    rejoin: t => { location.hash = t.dataset.r; }, tutte: () => { tutte = true; render(); },
    posto: t => { const p = M.player(G, t.dataset.r); if (p) show(`<h2>Sei ${esc(p.name)}?</h2><p>Continui la partita da qui con le sue carte. Non usarla più dall'altro telefono.</p><button class="main" data-a="postosi" data-r="${esc(p.id)}">Riprendi il posto</button><button data-a="close">Annulla</button>`); },
    postosi: t => { const p = M.player(G, t.dataset.r); if (!p) return close(); if (net.players().some(x => x.id === me.id)) net.setPlayer({ id: me.id, name: me.name, joined: 0, gone: true }); if (!io.name) { io.name = p.name; store('io', io); } store('id-' + ROOM, p.id); setTimeout(() => location.reload(), 500); },
    forget: t => { dimentica(t.dataset.r); render(); },
    close, rules: () => show(RULES), scores,
    resume: () => { page = 'game'; sheet = ''; render(); drive(); },
    solo: () => { named(); solo(); },
    again: () => { if (ROOM) { close(); page = 'home'; render(); } else solo(); },
    next: () => { close(); if (G.phase === 'end') commit(M.deal(G)); },
    create: () => { named(); const L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; location.hash = [...crypto.getRandomValues(new Uint32Array(7))].map(x => L[x % L.length]).join(''); },
    enter: () => { const c = $('#code').value.trim(); if (c) location.hash = c; },
    alone: () => { location.hash = ''; },
    join: () => { const n = named(); if (!n) return toast('Scrivi il tuo nome'); if (net.players().some(p => p.id !== me.id && p.name.toLowerCase() === n.toLowerCase())) return toast('Nome già usato'); net.setPlayer({ id: me.id, name: n, joined: Date.now() }); },
    leave: () => { dimentica(ROOM); net.setPlayer({ id: me.id, name: me.name, joined: 0, gone: true }); },
    start: () => begin(net.players().map(p => ({ id: p.id, name: p.name }))),
    invite: async () => { const url = location.href; if (navigator.share) { try { await navigator.share({ title: 'Scala 40', text: 'Giochiamo a Scala 40! Apri il link e scrivi il tuo nome:', url }); } catch (e) { } return; } try { await navigator.clipboard.writeText(url); toast('Link copiato'); } catch (e) { show(`<h2>Copia il link</h2><p style="overflow-wrap:anywhere">${esc(url)}</p><button data-a="close">Chiudi</button>`); } },
    install: () => { ask?.prompt(); ask = null; render(); },
    draw: () => { if (!myTurn()) toast('Non è il tuo turno'); else if (G.drawn) toast('Hai già pescato'); else play({ k: 'draw' }); },
    disc: () => { if (myTurn() && G.drawn && sel.length === 1) doDiscard(sel[0]); else if (!myTurn()) toast('Non è il tuo turno'); else if (G.drawn) toast('Scegli la carta da scartare'); else play({ k: 'take' }); },
    meld: doMeld, open: () => { play({ k: 'meld', groups: staged }); }, discard: () => doDiscard(sel[0]), undo: () => { sel = []; play({ k: 'undo' }); },
    sort: () => { if (!byHand) pref.sort = { comb: 'suit', suit: 'rank', rank: 'comb' }[pref.sort]; byHand = false; store('pref', pref); order = sorted(hand(), pref.sort); render(); },
    back: () => { torno = Date.now() + 8000; comeBack(); }
  };

  /* ---------- Tocchi e trascinamento ---------- */
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-a],[data-m],[data-g],[data-set],[data-pick],[data-comb],[data-react]');
    if (e.target.id === 'sheet') return close();
    if (!t || t.disabled) return; const d = t.dataset;
    if (d.a) d.r ? A[d.a](t) : A[d.a]();
    else if (d.react) { close(); if (!net?.live()) return toast('Aspetta il collegamento'); if (Date.now() - lastReact < 900) return; lastReact = Date.now(); net.react(me.id, +d.react); }
    else if (d.comb) { const c = d.comb.split(',').map(Number); sel = c.length === sel.length && c.every(x => sel.includes(x)) ? [] : c; render(); }
    else if (d.pick) { close(); pick(+d.pick); }
    else if (d.g) { staged.splice(+d.g, 1); render(); }
    else if (d.set) { // si aggiorna sul posto: ridisegnare tutto farebbe saltare la pagina
      if (d.set === 'veste' && pref.mazzo === pref.veste) pref.mazzo = +d.v; // il mazzo segue la veste finche' non se ne sceglie uno a parte
      pref[d.set === 'felt' || d.set === 'back' ? own(d.set) : d.set] = +d.v; store('pref', pref);
      if (d.set === 'veste' || d.set === 'mazzo') { rivesti(); const y = $('#sheet>div').scrollTop; settings(); $('#sheet>div').scrollTop = y; return; }
      const seg = t.closest('.seg'), old = seg?.querySelector('[aria-pressed=true]')?.getBoundingClientRect(), mosso = seg && t.getAttribute('aria-pressed') !== 'true';
      if (d.set === 'modo') { if (mosso) modo(old); return; }
      document.querySelectorAll(`[data-set="${d.set}"]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === d.v));
      if (mosso) slide(t, old);
      if (d.set === 'felt') dress();
      if (d.set === 'back' && $('.stock .back')) $('.stock .back').className = 'card back d' + deck(G.stock[G.stock.length - 1]);
      if (d.set === 'suono' && pref.suono || d.set === 'vibra' && pref.vibra) ring();
      if (d.set === 'prot') prot('discard');
      if (d.set === 'vive') dress();
    }
    else if (d.m && $('.game')?.contains(t)) { if (sel.length) doAttach(+d.m, sel); else if (myTurn() && G.drawn) toast('Scegli prima una carta dalla mano'); }
  });
  function modo(old) { // contro il computer / con gli amici: il riquadro si allunga o si accorcia
    const h = $('.modo').offsetHeight; lobby(); slide($('[data-set=modo][aria-pressed=true]'), old); if (calm()) return;
    const m = $('.modo'), n = m.offsetHeight; m.animate([{ height: h + 'px', overflow: 'hidden' }, { height: n + 'px', overflow: 'hidden' }], { duration: 340, easing: MOLLA });
    [...m.children].forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 45, easing: MOLLA, fill: 'backwards' }));
  }
  const toggle = c => { sel = sel.includes(c) ? sel.filter(x => x !== c) : [...sel, c]; render(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); if (e.key !== 'Enter' && e.key !== ' ') return; const t = e.target; if (t.id === 'name') return e.key === 'Enter' ? $('[data-a=join],[data-a=solo],[data-a=create]')?.click() : undefined; if (t.id === 'code') return e.key === 'Enter' ? A.enter() : undefined; if (t.id === 'msg') return e.key === 'Enter' ? A.send() : undefined; if (t.classList?.contains('hc')) { e.preventDefault(); toggle(+t.dataset.c); } else if (t.dataset?.m) t.click(); });
  app.addEventListener('pointerdown', e => { const t = e.target.closest('.hc'); if (!t || drag || e.button) return; drag = { t, id: e.pointerId, c: +t.dataset.c, x: e.clientX, y: e.clientY, at: e.timeStamp, on: false }; t.setPointerCapture(e.pointerId); });
  app.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on && Math.hypot(dx, dy) < 9) return;
    drag.on = true; drag.t.classList.add('drag'); drag.t.style.transform = `translate(${dx}px,${dy}px) scale(1.05)`;
  });
  function drop(e) {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; late = false;
    if (e.type === 'pointercancel') return render();
    if (!d.on || e.timeStamp - d.at < 400 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 16) return toggle(d.c); // un dito che scivola appena resta un tocco
    const at = document.elementsFromPoint(e.clientX, e.clientY), m = at.find(x => x.dataset?.m), h = $('.hand').getBoundingClientRect();
    if (at.some(x => x.classList?.contains('disc'))) doDiscard(d.c);
    else if (m) doAttach(+m.dataset.m, [d.c]);
    else if (e.clientY > h.top - 20) { // nuova posizione nella mano
      const near = [...document.querySelectorAll('.hc')].filter(x => x !== d.t).map(x => { const r = x.getBoundingClientRect(); return { c: +x.dataset.c, x: r.left, row: x.parentNode }; });
      const rowsEl = [...document.querySelectorAll('.hrow')], gap = x => { const r = x.getBoundingClientRect(); return Math.abs(e.clientY - r.top - r.height * .3); }, row = rowsEl.sort((a, b) => gap(a) - gap(b))[0], line = near.filter(n => n.row === row), step = innerWidth < 760 && !flat() ? .35 : .28, w = d.t.clientWidth || 70;
      const nx = line.find(n => e.clientX < n.x + w * step), last = line[line.length - 1];
      if (last) { byHand = true; order = order.filter(c => c !== d.c); order.splice(nx ? order.indexOf(nx.c) : order.indexOf(last.c) + 1, 0, d.c); }
    }
    render();
  }
  app.addEventListener('pointerup', drop); app.addEventListener('pointercancel', drop);
  addEventListener('resize', () => { if (page === 'game') render(); });
  // App installata su Android: al primo tocco va a schermo intero, cosi' la barra di sistema (col colore fissato all'installazione) sparisce
  if (/Android/.test(navigator.userAgent)) document.addEventListener('click', () => {
    // solo con le icone installate prima del manifest a schermo intero: la richiesta fa comparire l'avviso di Chrome, il manifest no
    if (!document.fullscreenElement && matchMedia('(display-mode: standalone)').matches) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => { });
  });
  // Chrome a volte lascia una fascia nera all'altezza della fotocamera: ridichiarare viewport-fit gli fa rifare i conti
  const rifai = () => {
    const v = $('meta[name=viewport]'), c = v.content; if (!/viewport-fit=cover/.test(c)) return;
    v.content = c.replace('viewport-fit=cover', 'viewport-fit=auto'); setTimeout(() => { v.content = c; }, 60);
  };
  document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) rifai(); });
  if (matchMedia('(display-mode: fullscreen)').matches) rifai();
  addEventListener('hashchange', () => location.reload());
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (page === 'home') render(); });

  /* ---------- Avvio ---------- */
  const saved = store(ROOM ? 'stanza-' + ROOM : 'solo');
  if (saved && M.valid(saved)) { setG(saved); if (saved.phase !== 'over' && ROOM) { page = 'game'; } }
  if (ROOM) {
    net = Rete(ROOM, { status: () => { render(); drive(); spedisci(); }, cassetta: Presenti.cassetta(io.id), nome: async m => { const f = await Presenti.leggiNome(io.id, m); if (f) nuovoNome(f); }, players: () => { remember(); if (G) G = coiNomi(G); render(); spedisci(); rinfresca(); }, chat: onChat, storia: arrivata, fuori: onFuori, react: bubble, game: g => { const nuova = !G || g.gid !== G.gid; if (nuova && M.player(g, me.id) && !espulso()) page = 'game'; if (g.phase === 'over' && !g.gain) page = 'home'; setG(g); } });
    if (store('fuori-' + ROOM)) net.seedFuori(store('fuori-' + ROOM));
    if (store('bloccati')) net.seedOvunque(store('bloccati'));
    if (G) net.seed(G);
    net.seedChat(store('chat-' + ROOM));
  }
  // App installata: la corona dell'apertura di Android scivola al suo posto, invece di sparire e ricomparire
  const velo = $('#avvio'), daIcona = getComputedStyle(velo).display !== 'none'; born ||= daIcona;
  render(); drive();
  if (NET) { setTimeout(() => { if (!detto && page === 'game') { toast(AVVISO, 7000); avvisato(); } else presente(true); }, 2500); setInterval(() => presente(true), 120000); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => presente(true), 800); }); }
  if (store('capo')) Capo.apri(store('capo')).then(si => { if (si) { render(); drive(); } });
  if (!daIcona || calm()) velo.remove();
  else {
    const root = document.documentElement; root.classList.add('arriva');
    Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 700))]).then(() => setTimeout(() => {
      const s = velo.querySelector('svg'), o = s.getBoundingClientRect(), n = $('.logo svg')?.getBoundingClientRect(), fine = () => { root.classList.remove('arriva'); velo.remove(); };
      velo.animate([{ backgroundColor: getComputedStyle(velo).backgroundColor }, { backgroundColor: 'transparent' }], { duration: 420, easing: 'ease-out', fill: 'forwards' });
      s.animate([{ transform: 'none', opacity: 1 }, n ? { transform: `translate(${n.x + n.width / 2 - o.x - o.width / 2}px,${n.y + n.height / 2 - o.y - o.height / 2}px) scale(${n.width / o.width})`, opacity: 1 } : { transform: 'scale(1.15)', opacity: 0 }], { duration: 640, easing: 'cubic-bezier(.3,1.18,.4,1)', fill: 'forwards' }).onfinish = fine;
      document.querySelectorAll('.home h1,.home .sub,.home>div>:not(.logo)').forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 160 + i * 60, easing: MOLLA, fill: 'backwards' }));
      setTimeout(fine, 1500);
    }, 120));
  }
  window.addEventListener('scala-stato', () => { window.SCALA = { G, me, order }; }); // per le prove automatiche
}
