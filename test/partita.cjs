// Partite vere toccando lo schermo. BASE = indirizzo, BROKER = server locale (vuoto: quelli veri), FOTO = cartella per le schermate
const { chromium } = require('playwright'), assert = require('assert');
const BASE = process.env.BASE || 'http://localhost:8123/', BROKER = process.env.BROKER, FOTO = process.env.FOTO, N = +process.env.GIOCATORI || 3;
(async () => {
  const b = await chromium.launch(), errs = [];
  const phone = async (hash = '', vp = { width: 390, height: 780 }) => {
    const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce' }), p = await c.newPage();
    p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => m.type() === 'error' && !/WebSocket|404/.test(m.text()) && errs.push(m.text()));
    await p.addInitScript(x => { window.SCALA_PASSO = 5; window.VIBRA = 0; navigator.vibrate = () => ++window.VIBRA; if (x) window.SCALA_BROKERS = [x]; }, BROKER); await p.addInitScript(() => { // ultimi eventi, per capire un tocco perso
      const L = window.EVENTI = [], add = s => { L.push(Math.round(performance.now()) + ' ' + s); if (L.length > 45) L.shift(); };
      for (const k of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture', 'click', 'resize', 'scroll']) addEventListener(k, e => add(k + ' ' + (e.target?.dataset?.c || e.target?.className || e.target?.nodeName) + ' ' + Math.round(e.clientX) + ',' + Math.round(e.clientY)), true);
      addEventListener('DOMContentLoaded', () => new MutationObserver(() => add('ridisegno ' + [...document.querySelectorAll('.hc.sel')].map(e => e.dataset.c) + ' / ' + [...document.querySelectorAll('.hc')].map(e => e.dataset.c))).observe(document.querySelector('#app'), { childList: true }));
    }); await p.goto(BASE + hash); return p;
  };
  const state = p => p.evaluate(() => { dispatchEvent(new Event('scala-stato')); return window.SCALA; });
  const foto = (p, n) => FOTO && p.screenshot({ path: `${FOTO}/${n}.png` });
  const shot = new Set(), once = async (p, n) => { if (!shot.has(n)) { shot.add(n); await foto(p, n); } };
  const tap = (p, s) => p.locator(s).first().click({ timeout: 5000 });
  const punto = (p, c) => p.locator(`.hc[data-c="${c}"]`).evaluate(e => { const r = e.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(e).transform), x = -e.clientWidth / 2 + 10, y = -e.clientWidth * .7 + 14; return { x: r.x + r.width / 2 + m.a * x + m.c * y, y: r.y + r.height / 2 + m.b * x + m.d * y }; }); // angolo col numero, anche a carta inclinata
  const tapCard = async (p, c) => { const q = await punto(p, c); await p.mouse.click(q.x, q.y); };
  const quadro = p => p.evaluate(() => ({ eventi: window.EVENTI, scelte: [...document.querySelectorAll('.hc.sel')].map(e => +e.dataset.c), mano: [...document.querySelectorAll('.hc')].map(e => { const r = e.getBoundingClientRect(); return [+e.dataset.c, Math.round(r.x), Math.round(r.y)]; }), scritta: document.querySelector('.say')?.textContent, avviso: document.querySelector('#toast').textContent, riordino: document.querySelector('[data-a=sort]')?.textContent, foglio: document.querySelector('#sheet').dataset.k })); // per capire una scelta andata storta
  async function turn(p) { // una mossa, scelta dal motore ma eseguita con i tocchi
    const a = await p.evaluate(() => { dispatchEvent(new Event('scala-stato')); const { G, me } = SCALA; return Motore.bot(G, me.id); }), before = (await state(p)).G.rev;
    if (a.k === 'draw') { await once(p, 'pesca'); await tap(p, '.stock'); } else if (a.k === 'take') await tap(p, '.disc');
    else if (a.k === 'undo') await tap(p, '[data-a=undo]');
    else if (a.k === 'discard') { await tapCard(p, a.c); await tap(p, '[data-a=discard]'); }
    else if (a.k === 'attach') { await tapCard(p, a.c); await once(p, 'attacca'); await tap(p, `.game [data-m="${a.m}"]`); if (await p.locator('[data-pick]').count()) { await once(p, 'scelta'); await tap(p, `[data-pick="${a.i}"]`); } }
    else { for (const g of a.groups) { for (const c of g.cards) await tapCard(p, c); if (await p.locator('[data-a=meld]').first().isDisabled()) throw Error('Cala spento: ' + JSON.stringify({ voluto: g.cards, ...await quadro(p) })); await tap(p, '[data-a=meld]'); if (await p.locator('[data-pick]').count()) await tap(p, '[data-pick="0"]'); } if (await p.locator('[data-a=open]').count()) { await once(p, 'apertura'); await tap(p, '[data-a=open]'); } }
    const after = (await state(p)).G.rev; assert(after > before, 'mossa non riuscita ' + JSON.stringify(a) + ' ' + await p.locator('#toast').textContent());
  }
  async function playAll(ps, hands) {
    let done = 0; const t0 = Date.now();
    for (;;) {
      if (Date.now() - t0 > 400000) throw Error('troppo tempo');
      let moved = false;
      for (const p of ps) {
        const { G, me } = await state(p);
        if (G.phase !== 'play') continue;
        if (G.players[G.turn].id === me.id) { if (G.table.length > 6) await once(p, 'tavolo-pieno'); await turn(p); moved = true; }
      }
      const s = await Promise.all(ps.map(state));
      if (s.every(x => x.G.phase !== 'play')) {
        await ps[0].waitForSelector('.score'); await once(ps[0], 'punteggi'); done++;
        assert(new Set(s.map(x => JSON.stringify(x.G.players))).size === 1, 'punteggi diversi');
        if (s[0].G.phase === 'over' || done >= hands) return { done, G: s[0].G };
        await tap(ps[done % ps.length], '[data-a=next]'); await ps[0].waitForTimeout(200);
      } else if (!moved) await ps[0].waitForTimeout(20);
    }
  }
  try {
    const p = await phone(); await foto(p, 'inizio'); await p.fill('#name', 'Luca'); await tap(p, '[data-set=n][data-v="3"]'); await tap(p, '[data-a=solo]');
    if (!process.env.REMOTO) { const r = await playAll([p], 99); console.log('contro il computer: partita finita in', r.done, 'mani, vince', r.G.players.find(x => x.id === r.G.winner).name); await foto(p, 'vittoria'); }
    if (process.env.SOLO) return;
    const room = 'PROVA' + Math.floor(Math.random() * 1e6), names = ['Luca', 'Marta', 'Piero', 'Gina', 'Ugo', 'Lia'], ps = [];
    for (let i = 0; i < N; i++) { const q = await phone('#' + room); await q.fill('#name', names[i]); await q.locator('[data-a=join]:not([disabled])').click({ timeout: 40000 }); ps.push(q); }
    await ps[0].waitForFunction(n => document.querySelectorAll('.who span').length === n, N); await foto(ps[0], 'sala');
    await tap(ps[0], '[data-a=start]'); for (const q of ps) await q.waitForSelector('.game');
    const m = await playAll(ps, 2); console.log('a distanza:', m.done, 'mani,', N, 'telefoni, punteggi uguali');
    if (m.G.phase === 'end') {
      await tap(ps[1], '[data-a=next]'); await ps[0].waitForFunction(() => document.querySelector('.game') && document.querySelector('#sheet').hidden);
      await ps[1].reload(); await ps[1].waitForSelector('.game'); await ps[1].waitForTimeout(2500); // ricarica a partita in corso
      const s = await Promise.all(ps.map(state)); assert(new Set(s.map(x => x.G.rev)).size === 1);
      for (const q of ps) assert.equal(await q.locator('[data-a=sub]').count(), 0);
      const e = await playAll(ps, 1); console.log('ricarica ok');
    }
    // avviso di turno, reazioni, classifica, impostazioni
    assert(await ps[0].evaluate(() => window.VIBRA) > 3, 'nessun avviso di turno');
    await ps[0].waitForTimeout(400); for (const q of ps) if (await q.locator('#sheet:not([hidden])').count()) await tap(q, '#sheet [data-a=close]');
    const over = (await state(ps[0])).G.phase === 'over'; if (!over) { await tap(ps[0], '[data-a=scores]'); await tap(ps[0], '[data-a=next]'); await ps[1].waitForSelector('.stock'); await ps[1].waitForTimeout(300); }
    await tap(ps[0], '[data-a=smile]'); await foto(ps[0], 'reazioni'); await tap(ps[0], '[data-react="8"]'); const mio = (await state(ps[0])).me.id;
    for (const q of ps) await q.waitForSelector(`.bolla[data-who="${mio}"]`); assert.equal(await ps[1].locator('.bolla').count(), 1); await foto(ps[1], 'reazione');
    await tap(ps[1], '[data-a=menu]'); await tap(ps[1], '[data-a=ranking]'); await foto(ps[1], 'classifica'); assert.equal(await ps[1].locator('#sheet tbody tr').count(), N);
    const chiuse = await ps[1].locator('#sheet tbody td:nth-child(3)').allTextContents(); assert(chiuse.reduce((a, x) => a + +x, 0) >= 2, 'classifica ' + chiuse); await tap(ps[1], '#sheet [data-a=close]');
    await tap(ps[1], '[data-a=menu]'); await tap(ps[1], '[data-a=settings]'); for (const v of ['1', '2']) { await tap(ps[1], `[data-set=veste][data-v="${v}"]`); assert.equal(await ps[1].evaluate(() => document.documentElement.dataset.veste), v); await foto(ps[1], 'veste' + v); }
    await tap(ps[1], '[data-set=felt][data-v="1"]'); await tap(ps[1], '[data-set=back][data-v="4"]'); await foto(ps[1], 'impostazioni'); await tap(ps[1], '#sheet [data-a=close]'); await foto(ps[1], 'tavolo-blu');
    console.log('avviso, reazioni, classifica e impostazioni ok');
    // chat, uscita e rientro
    await ps[0].waitForTimeout(400);
    const say = async (q, x) => { if (await q.locator('#sheet:not([hidden])').count()) await tap(q, '[data-a=close]'); await tap(q, '[data-a=chat]'); await q.fill('#msg', x); await q.keyboard.press('Enter'); };
    await say(ps[0], 'Ciao <b>a tutti</b> & buona partita'); await ps[1].waitForFunction(() => document.querySelector('.bad')?.textContent === '1' || document.querySelector('#toast').textContent.includes('Ciao <b>'));
    await say(ps[1], 'Ciao Luca!'); await ps[0].waitForFunction(() => document.querySelectorAll('.msg').length === 2); await foto(ps[0], 'chat'); await tap(ps[0], '[data-a=close]');
    const ctx = ps[1].context(); await ps[1].close(); const back = await ctx.newPage(); back.on('pageerror', e => errs.push(e.stack)); await back.addInitScript(x => { window.SCALA_PASSO = 5; if (x) window.SCALA_BROKERS = [x]; }, BROKER);
    await back.goto(BASE); await back.waitForSelector('[data-a=rejoin]'); await foto(back, 'in-corso'); await tap(back, '[data-a=rejoin]'); await back.waitForSelector('.game,[data-a=resume],[data-a=start]'); await back.locator('[data-a=chat]').first().waitFor();
    await back.waitForTimeout(2500); if (await back.locator('#sheet:not([hidden])').count()) await tap(back, '#sheet [data-a=close]'); await tap(back, '[data-a=chat]'); assert.equal(await back.locator('.msg').count(), 2); console.log('chat e rientro ok');
  } finally { console.log(errs.length ? 'ERRORI\n' + errs.slice(0, 5).join('\n') : 'nessun errore nella pagina'); await b.close(); if (errs.length) process.exitCode = 1; }
})().catch(e => { console.error(e); process.exit(1); });
