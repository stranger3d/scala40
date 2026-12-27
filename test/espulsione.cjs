// Solo chi ha il codice puo' togliere un giocatore. CODICE = quello vero (non sta nel repo), BASE e BROKER come in partita.cjs, FOTO = cartella
const { chromium } = require('playwright'), assert = require('assert');
const { BASE = 'http://localhost:8123/', BROKER, CODICE, FOTO } = process.env;
(async () => {
  assert(CODICE, 'manca CODICE'); const b = await chromium.launch(), errs = [], room = 'ES' + Date.now().toString(36).toUpperCase().slice(-7);
  const ps = []; for (const n of ['Luca', 'Bruno', 'Carla']) {
    const c = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', e => errs.push(n + ' ' + e.stack));
    await p.addInitScript(([x, n]) => { window.SCALA_PASSO = 150; if (x) window.SCALA_BROKERS = [x]; if (!localStorage.getItem('dc40-io')) localStorage.setItem('dc40-io', JSON.stringify({ id: 'id' + n.toLowerCase(), name: n })); }, [BROKER, n]);
    await p.goto(BASE + '#' + room); await p.locator('[data-a=join]:enabled').click({ timeout: 30000 }); ps.push(p);
  }
  const [luca, bruno, carla] = ps, tap = (p, s) => p.locator(s).first().click({ timeout: 15000 }), foto = (p, n) => FOTO && p.screenshot({ path: `${FOTO}/${n}.png` });
  const G = p => p.evaluate(() => { dispatchEvent(new Event('scala-stato')); return SCALA.G; }), fino = async (f, che, ms = 20000) => { const t = Date.now(); while (!await f()) { if (Date.now() - t > ms) throw Error('non succede: ' + che); await new Promise(r => setTimeout(r, 120)); } console.log('ok', che); };
  await fino(async () => (await luca.locator('.who span').count()) === 3, 'tre in sala');
  assert.equal(await luca.locator('[data-a=gestisci]').count(), 0);
  await tap(luca, '[data-a=settings]'); await luca.locator('[data-a=capo]').scrollIntoViewIfNeeded(); await foto(luca, 'e1'); await tap(luca, '[data-a=capo]'); await luca.fill('#chiave', 'ABCDE-ABCDE-ABCDE-ABCDE'); await tap(luca, '[data-a=caposi]'); await fino(async () => /sbagliato/.test(await luca.textContent('#toast')), 'codice sbagliato rifiutato'); await foto(luca, 'e2');
  await luca.fill('#chiave', ' ' + CODICE.toLowerCase().trim()); await tap(luca, '[data-a=caposi]'); await luca.locator('[data-a=capono]').waitFor(); await tap(luca, '#sheet [data-a=close]');
  await foto(luca, 'e3'); await tap(luca, '[data-a=gestisci]'); await foto(luca, 'e4'); await tap(luca, '[data-a=espelli][data-r=idcarla]'); await foto(luca, 'e5'); await tap(luca, '[data-a=espellisi]');
  await fino(async () => /Non sei più/.test(await carla.textContent('.home')), 'Carla fuori dalla sala'); await foto(carla, 'e6'); await fino(async () => (await bruno.locator('.who span').count()) === 2, 'Bruno non la vede piu\'');
  await foto(luca, 'e7'); await tap(luca, '[data-a=riammetti]'); await tap(luca, '#sheet [data-a=close]'); await fino(async () => (await bruno.locator('.who span').count()) === 3, 'Carla riammessa');
  await tap(luca, '[data-a=start]'); await fino(async () => (await G(carla))?.phase === 'play', 'carte date');
  // chi non ha il codice ci prova: firma inventata, e poi una firma vera presa da un'altra stanza
  assert.equal(await bruno.evaluate(() => Capo.sono()), false);
  await bruno.evaluate(async room => { const n = () => { }, vera = Capo.vera; Capo.vera = async () => true; const r = Rete(room, { status: n, players: n, chat: n, react: n, game: n, storia: n }); while (!r.live()) await new Promise(k => setTimeout(k, 100));
    const firma = Capo.firma; Capo.firma = async (q, fuori, t) => ({ t: t + 1e6, fuori, firma: btoa('x'.repeat(64)) }); await r.setFuori([{ id: 'idluca', n: 'Luca', t: 1 }]); Capo.vera = vera; Capo.firma = firma; }, room);
  await luca.waitForTimeout(2000); assert.equal(await luca.locator('.game').count(), 1); assert.equal(await carla.locator('.game').count(), 1); console.log('ok espulsione falsa ignorata');
  // Bruno viene tolto a meta' del suo turno, dopo aver pescato
  for (let k = 0; k < 6 && (await G(luca)).players[(await G(luca)).turn].id !== 'idbruno'; k++) { const g = await G(luca), p = ps.find((_, i) => ['idluca', 'idbruno', 'idcarla'][i] === g.players[g.turn].id); await tap(p, '.stock'); await p.waitForTimeout(300); const c = (await G(p)).hands[g.players[g.turn].id][0]; await p.locator(`.hc[data-c="${c}"]`).click({ position: { x: 8, y: 14 } }); await tap(p, '[data-a=discard]'); await fino(async () => (await G(luca)).turn !== g.turn, 'mossa di ' + g.players[g.turn].name); }
  await tap(bruno, '.stock'); await fino(async () => (await G(luca)).drawn, 'Bruno ha pescato');
  await tap(luca, '[data-a=menu]'); await foto(luca, 'e8'); await tap(luca, '[data-a=gestisci]'); await tap(luca, '[data-a=espelli][data-r=idbruno]'); await foto(luca, 'e9'); await tap(luca, '[data-a=espellisi]');
  await fino(async () => (await G(luca)).players.find(p => p.id === 'idbruno').bot, 'le carte di Bruno al computer'); await fino(async () => { const g = await G(carla); return g.players[g.turn].id !== 'idbruno'; }, 'il gioco va avanti');
  await fino(async () => /Non sei più/.test(await bruno.textContent('.home')), 'Bruno fuori'); await tap(luca, '#sheet [data-a=close]'); await foto(luca, 'e10');
  await bruno.reload(); await fino(async () => /Non sei più/.test(await bruno.textContent('.home')), 'fuori anche dopo la ricarica');
  await tap(luca, '[data-a=menu]'); await tap(luca, '[data-a=gestisci]'); await tap(luca, '[data-a=riammetti]'); await tap(luca, '#sheet [data-a=close]');
  await fino(async () => (await bruno.locator('[data-a=resume],[data-a=back]').count()) > 0, 'Bruno riammesso'); if (await bruno.locator('[data-a=resume]').count()) await tap(bruno, '[data-a=resume]'); await tap(bruno, '[data-a=back]'); await fino(async () => !(await G(luca)).players.find(p => p.id === 'idbruno').bot, 'Bruno riprende le sue carte');
  await luca.reload(); await tap(luca, '[data-a=menu]'); await fino(async () => await luca.locator('[data-a=gestisci]').count(), 'codice ricordato');
  assert.deepEqual(errs, []); await b.close(); console.log('espulsione ok');
})().catch(e => { console.error(e); process.exit(1); });
