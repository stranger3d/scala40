// Il pannello Giocatori: chi organizza vede tutti, anche fuori dalla sua stanza, e puo' togliere o bloccare. Con CODICE usa le chiavi vere (solo su server locale);
// senza, ne crea di finte e canali a parte, cosi' si puo' provare anche sul sito e con i server veri. BASE, BROKER e FOTO come in partita.cjs
const { chromium } = require('playwright'), assert = require('assert');
const { BASE = 'http://localhost:8123/', BROKER, FOTO } = process.env; let CODICE = process.env.CODICE, finte;
const b64 = x => Buffer.from(x).toString('base64');
async function chiavi() {
  const c = require('crypto').webcrypto, S = c.subtle, codice = 'PROVA' + Math.random().toString(36).slice(2, 12).toUpperCase();
  const busta = async k => { const sale = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12)), m = await S.importKey('raw', new TextEncoder().encode(codice), 'PBKDF2', false, ['deriveKey']), w = await S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sale, iterations: 200000 }, m, { name: 'AES-GCM', length: 256 }, false, ['encrypt']); return `{ sale: '${b64(sale)}', iv: '${b64(iv)}', ct: '${b64(await S.encrypt({ name: 'AES-GCM', iv }, w, await S.exportKey('pkcs8', k.privateKey)))}' }`; };
  const f = await S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), l = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']), j = await S.exportKey('jwk', f.publicKey);
  return { codice, chiave: `const CHIAVE = { x: '${j.x}', y: '${j.y}' }, BUSTA = ${await busta(f)};`, lettere: `const LETTERE = '${b64(await S.exportKey('raw', l.publicKey))}', BUSTA2 = ${await busta(l)};` };
}
(async () => {
  if (!CODICE) { finte = await chiavi(); CODICE = finte.codice; }
  const b = await chromium.launch(), errs = [], sfx = Math.random().toString(36).slice(2, 7), room = 'PN' + Date.now().toString(36).toUpperCase().slice(-7), spediti = [];
  const phone = async (n, hash) => {
    const c = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', e => errs.push(n + ' ' + e.stack));
    p.on('websocket', w => w.on('framesent', f => spediti.push(f.payload.toString('latin1'))));
    if (finte) for (const [file, cambi] of [['capo', [[/const CHIAVE = .*;/, finte.chiave], [/const LETTERE = [^;]*;/, finte.lettere]]], ['rete', [['scala40/bloccati', 'scala40/prova-bloccati-' + sfx]]], ['presenti', [['scala40/presenti/', `scala40/prova-presenti-${sfx}/`], ['scala40/nomi/', `scala40/prova-nomi-${sfx}/`]]]])
      await p.route('**/' + file + '.js*', async r => { const a = await r.fetch(); let s = await a.text(); for (const [da, x] of cambi) { const y = s.replace(da, x); assert(y !== s, file); s = y; } await r.fulfill({ response: a, body: s }); });
    await p.addInitScript(([x, n, id]) => { window.SCALA_PASSO = 150; if (x) window.SCALA_BROKERS = [x]; if (n === 'Bruno' && !localStorage.getItem('dc40-storia')) localStorage.setItem('dc40-storia', JSON.stringify([{ gid: 1e12, net: true, win: id, pl: [{ id, n, c: 3 }, { id: 'x', n: 'Carla', c: 1 }] }])); if (!localStorage.getItem('dc40-io')) localStorage.setItem('dc40-io', JSON.stringify({ id, name: n })); }, [BROKER, n, n.toLowerCase() + sfx]); await p.goto(BASE + hash); return p;
  };
  const tap = (p, s) => p.locator(s).first().click({ timeout: 15000 }), foto = (p, n) => FOTO && p.screenshot({ path: `${FOTO}/${n}.png` });
  const fino = async (f, che, ms = 30000) => { const t = Date.now(); while (!await f()) { if (Date.now() - t > ms) throw Error('non succede: ' + che); await new Promise(r => setTimeout(r, 120)); } console.log('ok', che); };
  const G = p => p.evaluate(() => { dispatchEvent(new Event('scala-stato')); return SCALA.G; });
  const [luca, bruno, carla, dino] = await Promise.all([phone('Luca', ''), phone('Bruno', '#' + room), phone('Carla', '#' + room), phone('Dino', '')]);
  assert(/Chi organizza vede/.test(await dino.textContent('.avviso'))); assert.equal(await dino.locator('[data-a=tutti]').count(), 0);
  for (const p of [bruno, carla]) await p.locator('[data-a=join]:enabled').click({ timeout: 30000 });
  await fino(async () => (await bruno.locator('.who span').count()) === 2, 'in sala'); await tap(bruno, '[data-a=start]');
  await tap(luca, '[data-a=settings]'); await tap(luca, '[data-a=capo]'); await luca.fill('#chiave', CODICE.trim()); await tap(luca, '[data-a=caposi]'); await luca.locator('[data-a=capono]').waitFor(); await foto(luca, 'p1'); await tap(luca, '#sheet [data-a=close]'); await foto(luca, 'p2');
  const riga = n => luca.locator(`#sheet [data-a=uno][data-r=${n}${sfx}]`), testo = async n => await riga(n).count() ? riga(n).textContent() : '';
  await tap(luca, '[data-a=tutti]'); await fino(async () => (await testo('bruno')).includes(room) && (await testo('carla')).includes(room) && /iniziale/.test(await testo('dino')), 'Luca vede tutti, con la stanza'); await foto(luca, 'p3');
  assert(!spediti.some(x => x.includes('presenti') && /Bruno|Carla|Dino/.test(x)), 'nomi in chiaro'); console.log('ok nomi illeggibili sui server');
  // un nome nuovo a partita iniziata: lo vedono tutti e le vittorie lo seguono; chi non ha il codice non puo'
  await riga('bruno').click(); await tap(luca, '[data-a=nomina]'); await luca.fill('#nuovo', 'Dino'); await tap(luca, '[data-a=nominasi]'); await fino(async () => /già usato/.test(await luca.textContent('#toast')), 'nome doppio rifiutato');
  await luca.fill('#nuovo', 'Brunone'); await foto(luca, 'n1'); await tap(luca, '[data-a=nominasi]'); await fino(async () => (await bruno.evaluate(() => JSON.parse(localStorage['dc40-io']).name)) === 'Brunone', 'nome arrivato a Bruno'); await foto(bruno, 'n2');
  await fino(async () => (await G(carla)).players.some(p => p.name === 'Brunone'), 'nome nuovo sul tavolo di Carla'); await foto(carla, 'n3'); await fino(async () => /Brunone/.test(await testo('bruno')), 'nome nuovo nel pannello');
  await tap(carla, '[data-a=menu]'); await tap(carla, '[data-a=ranking]'); await fino(async () => /Brunone1/.test(await carla.textContent('#sheet')) && !/Bruno\d/.test(await carla.textContent('#sheet')), 'vittorie sotto il nome nuovo'); await foto(carla, 'n4'); await tap(carla, '#sheet [data-a=close]');
  assert.equal(await dino.evaluate(async id => { try { await Presenti.nomina(id, 'Finto'); return 'riuscito'; } catch (e) { return 'no'; } }, 'bruno' + sfx), 'no'); console.log('ok senza codice non si puo\'');
  await riga('bruno').click(); await foto(luca, 'p4'); await tap(luca, '[data-a=viastanza]'); await fino(async () => /Non sei più/.test(await bruno.textContent('.home').catch(() => '')), 'Bruno tolto da fuori'); await fino(async () => (await G(carla)).players.find(p => p.id.startsWith('bruno')).bot, 'le sue carte al computer');
  await fino(() => riga('carla').count(), 'elenco'); await riga('carla').click(); await tap(luca, '[data-a=blocca]'); await foto(luca, 'p5'); await tap(luca, '[data-a=bloccasi]'); await fino(async () => /Non puoi giocare con gli amici/.test(await carla.textContent('.home').catch(() => '')), 'Carla bloccata'); await foto(carla, 'p6');
  await fino(async () => /Blocco/.test(await testo('carla')), 'segnata nel pannello'); await foto(luca, 'p7');
  await carla.goto(BASE + '#ALTRA' + sfx.toUpperCase()); await carla.waitForTimeout(1500); await fino(async () => /Non puoi giocare/.test(await carla.textContent('.home').catch(() => '')), 'bloccata anche in un\'altra stanza');
  await dino.goto(BASE + '#' + room); await dino.waitForTimeout(1500); await fino(async () => (await dino.locator('[data-a=join]:enabled').count()) === 1, 'gli altri entrano lo stesso');
  await riga('carla').click(); await tap(luca, '[data-a=sblocca]'); await fino(async () => (await carla.locator('[data-a=join]').count()) === 1, 'Carla sbloccata');
  await fino(() => riga('bruno').count(), 'elenco'); assert(/Fuori/.test(await testo('bruno'))); await riga('bruno').click(); await tap(luca, '[data-a=ridai]'); await fino(async () => !/Non sei più/.test(await bruno.textContent('#app').catch(() => 'Non sei più')), 'Bruno riammesso');
  assert.deepEqual(errs, []); await b.close(); console.log('pannello ok');
})().catch(e => { console.error(e); process.exit(1); });
