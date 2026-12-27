const A = require('assert'), { execSync } = require('child_process');
const sh = c => execSync('adb ' + c).toString(), dorme = ms => new Promise(r => setTimeout(r, ms)), foto = n => sh(`exec-out screencap -p > foto/${n}.png`);
(async () => {
  // la WebView parla il protocollo di Chrome ma non accetta Playwright: bastano due comandi
  const t = (await (await fetch('http://localhost:9333/json')).json()).find(x => x.type === 'page'), ws = new WebSocket(t.webSocketDebuggerUrl), errori = [], attese = {}; let n = 0;
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(Error('WebView non raggiungibile')); });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) attese[m.id](m); else if (m.method === 'Runtime.exceptionThrown') errori.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
  const manda = (method, params = {}) => new Promise(r => { attese[++n] = r; ws.send(JSON.stringify({ id: n, method, params })); });
  await manda('Runtime.enable');
  const p = {
    evaluate: async (f, a) => { const { result: r } = await manda('Runtime.evaluate', { expression: `(${f})(${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; },
    locator: s => ({ count: () => p.evaluate(s => document.querySelectorAll(s).length, s), isVisible: () => p.evaluate(s => !!document.querySelector(s)?.checkVisibility(), s) }),
  };
  const misure = () => p.evaluate(() => ({ finestra: [innerWidth, innerHeight], schermo: [screen.width, screen.height], margini: ['st', 'sr', 'sb', 'sl'].map(k => getComputedStyle(document.documentElement).getPropertyValue('--' + k)).join(' '), vibra: !!navigator.vibrate, rete: !!window.mqtt, motore: navigator.userAgent.match(/Chrome\/\d+/)[0] }));
  const m = await misure(); console.log('home', JSON.stringify(m)); A(Math.abs(m.finestra[1] - m.schermo[1]) <= 1, 'non e\' a schermo intero');
  const tocca = s => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw Error('manca ' + s); e.click(); }, s);
  await p.evaluate(() => { const i = document.querySelector('#name'); i.value = 'Luca'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await tocca('[data-a=solo]'); await dorme(7000); foto('3-tavolo');
  const quadri = () => p.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(), f = () => performance.now() - t < 2000 ? (n++, requestAnimationFrame(f)) : r(n); f(); }));
  console.log('computer: quadri in 2 secondi', await quadri()); foto('3b');
  sh('shell service call SurfaceFlinger 1008 i32 1'); await dorme(1500); foto('3c-senza-hwc'); // la composizione dell'emulatore a volte resta indietro
 A.equal(await p.locator('.hc').count(), 13); console.log('contro il computer: 13 carte in mano');
  await tocca('[data-a=menu]'); await dorme(700); A(await p.locator('#sheet').isVisible()); sh('shell input keyevent 4'); await dorme(900); A(!await p.locator('#sheet').isVisible(), 'Indietro non chiude la finestra'); console.log('Indietro chiude la finestra');
  sh('shell settings put system accelerometer_rotation 0'); sh('shell settings put system user_rotation 1'); await dorme(5000); foto('4-orizzontale'); console.log('orizzontale', JSON.stringify(await misure())); A(await p.locator('.lati').count());
  sh('shell settings put system user_rotation 0'); await dorme(2500);
  sh('shell input keyevent 4'); await dorme(1500); A(!/mResumedActivity.*scala40|topResumedActivity.*scala40/.test(sh('shell dumpsys activity activities')), 'Indietro non mette l\'app da parte'); sh('shell am start -n io.github.stranger3d.scala40/.MainActivity'); await dorme(2500); A.equal(await p.locator('.hc').count(), 13); console.log('uscita e rientro: partita ancora li\'');
  foto('8-tavolo-dopo');
  // la scelta del file apre quella di Android
  await tocca('[data-a=menu]'); await dorme(600); await tocca('#sheet [data-a=settings]'); await dorme(900); await tocca('#sheet [data-a=mazzo]'); await dorme(600); sh('shell input keyevent 4'); await dorme(1200); A.equal(await p.evaluate(() => document.querySelector('#sheet').dataset.k), 'set', 'Indietro da Carica mazzo'); await tocca('#sheet [data-a=mazzo]'); await dorme(600); await tocca('#sheet [data-a=scegli]'); await dorme(3500); foto('8b-file');
  A(/documentsui|photopicker|mediaprovider/i.test(sh('shell dumpsys activity activities').match(/topResumedActivity.*/)?.[0] || ''), 'la scelta del file non si apre'); console.log('scelta del file aperta'); sh('shell input keyevent 4'); await dorme(1200); sh('shell am start -n io.github.stranger3d.scala40/.MainActivity'); await dorme(800);
  // stanza con gli amici sulla rete vera
  await p.evaluate(() => { location.hash = 'PROVA' + Math.random().toString(36).slice(2, 7).toUpperCase(); }); await dorme(9000); foto('5-stanza');
  const nota = await p.evaluate(() => document.querySelector('.home').innerText); console.log('stanza collegata', !/Mi collego|collegamento/i.test(nota)); A(!/Mi collego/i.test(nota), nota);
  sh('shell pm grant io.github.stranger3d.scala40 android.permission.POST_NOTIFICATIONS'); await dorme(500); sh('shell input keyevent 4'); await dorme(1200); sh('shell input keyevent 3'); await dorme(1500);
  await p.evaluate(() => { document.title = 'Tocca a te! prova'; }); await dorme(2000); const avvisi = sh('shell dumpsys notification --noredact'); A(/Tocca a te!/.test(avvisi), 'manca la notifica'); console.log('notifica del turno arrivata');
  sh('shell cmd statusbar expand-notifications'); await dorme(1500); foto('6-notifica'); sh('shell cmd statusbar collapse');
  sh('shell am start -n io.github.stranger3d.scala40/.MainActivity'); await dorme(1500); await p.evaluate(() => document.querySelector('[data-a=invite]').click()); await dorme(2500); foto('7-invito'); sh('shell input keyevent 4');
  A.deepEqual(errori, []); console.log('nessun errore nella pagina'); process.exit(0);
})().catch(e => { console.log('ERRORE', e.message); try { foto('errore'); } catch (x) { } process.exit(1); });
