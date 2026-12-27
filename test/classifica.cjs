// La classifica deve risultare uguale su tutti i telefoni, anche se uno era spento quando la partita e' finita. BASE e BROKER come in partita.cjs
const { chromium } = require('playwright'), assert = require('assert');
const BASE = process.env.BASE || 'http://localhost:8123/', BROKER = process.env.BROKER;
(async () => {
  const b = await chromium.launch(), errs = [], room = 'CL' + Math.random().toString(36).slice(2, 7).toUpperCase().replace(/[^A-Z0-9]/g, 'X'), ora = Date.now();
  const pl = c => ['Ada', 'Bruno', 'Carla'].map((n, i) => ({ id: 'id' + n.toLowerCase(), n, c: c[i] })), gara = (k, win, c) => ({ gid: ora - k * 6e4, net: true, win, pl: pl(c) });
  const altra = { gid: ora - 9e6, net: true, win: 'zz', pl: [{ id: 'idada', n: 'Ada', c: 1 }, { id: 'zz', n: 'Zia', c: 3 }] }; // un'altra compagnia: qui non deve contare
  const phone = async (nome, storia, hash = '#' + room, extra = {}) => {
    const c = await b.newContext({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.stack)); const t0 = Date.now(), nota = (w, x) => p.diario.push(`${((Date.now() - t0) / 1000).toFixed(1)}s ${new URL(w.url()).hostname} ${x}`); p.diario = [];
    p.on('websocket', w => { nota(w, 'apre'); w.on('framereceived', f => nota(w, 'riceve ' + f.payload.length)); w.on('close', () => nota(w, 'chiude')); w.on('socketerror', e => nota(w, 'errore ' + e)); });
    await p.addInitScript(([x, d]) => { if (x) window.SCALA_BROKERS = [x]; if (!localStorage.getItem('dc40-io')) for (const [k, v] of Object.entries(d)) localStorage.setItem('dc40-' + k, JSON.stringify(v)); }, [BROKER, { io: { id: 'id' + nome.toLowerCase(), name: nome }, storia, ...extra }]);
    await p.goto(BASE + hash); return p;
  };
  const tabella = async (p, attese) => { // aspetta che la classifica dica quello che deve
    await p.locator('[data-a=ranking]').first().click(); const leggi = () => p.locator('#sheet tbody tr').evaluateAll(L => L.map(r => [...r.cells].map(c => c.textContent).join(' ')).join(' | '));
    const t0 = Date.now(); let t; while ((t = await leggi()) !== attese && Date.now() - t0 < 25000) await p.waitForTimeout(200); if (t !== attese) console.log(p.diario.join('\n')); assert.equal(t, attese); console.log('classifica giusta dopo', ((Date.now() - t0) / 1000).toFixed(1), 's'); return t;
  };
  const ps = [await phone('Ada', [altra, gara(3, 'idada', [3, 1, 0]), gara(2, null, [1, 0, 0])]), await phone('Bruno', [gara(2, 'idbruno', [1, 4, 0])]), await phone('Carla', [])];
  for (const p of ps) { const j = p.locator('[data-a=join]').first(); await j.waitFor({ timeout: 30000 }); await j.click(); await p.waitForTimeout(300); }
  const giusta = 'Bruno 1 5 2 | Ada 1 4 2 | Carla 0 0 2';
  for (const p of ps) await tabella(p, giusta);
  const d = await phone('Dino', [], '', { partite: { [room]: ora } }); await tabella(d, giusta); // dalla schermata iniziale, senza rientrare nella stanza
  await ps[2].waitForTimeout(1500); // ricaricata, la apre prima ancora di essere collegata
  await ps[2].reload(); await ps[2].locator('[data-a=ranking]').first().waitFor(); await tabella(ps[2], giusta);
  assert.deepEqual(errs, []); await b.close(); console.log('classifica uguale su tutti i telefoni');
})().catch(e => { console.error(e); process.exit(1); });
