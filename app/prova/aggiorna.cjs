// Prova gli aggiornamenti: pacchetto nuovo, avvio senza rete, pacchetto guasto
const A = require('assert'), { execSync, execFileSync } = require('child_process'), fs = require('fs'), http = require('http'), path = require('path'), P = 'io.github.stranger3d.scala40';
const sh = c => execSync('adb ' + c).toString(), dorme = ms => new Promise(r => setTimeout(r, ms)), S = '/tmp/agg', W = path.join(__dirname, '../www');
function pacchetto(v, cambia) {
  const c = '/tmp/agg-www'; fs.rmSync(c, { recursive: true, force: true }); fs.cpSync(W, c, { recursive: true }); fs.rmSync(S, { recursive: true, force: true }); fs.mkdirSync(S);
  const j = { ...JSON.parse(fs.readFileSync(c + '/versione.json')), v }; fs.writeFileSync(c + '/versione.json', JSON.stringify(j)); cambia(c);
  execFileSync('zip', ['-qrX', S + '/g.zip', '.'], { cwd: c }); fs.writeFileSync(S + '/versione.json', JSON.stringify({ ...j, file: 'g.zip', sha256: require('crypto').createHash('sha256').update(fs.readFileSync(S + '/g.zip')).digest('hex') }));
}
let visite = 0; const server = () => http.createServer((q, r) => { visite++; const f = path.join(S, path.basename(q.url.split('?')[0])); fs.existsSync(f) ? r.end(fs.readFileSync(f)) : r.writeHead(404).end(); }).listen(8099);
async function apri() { sh('shell am force-stop ' + P); sh(`shell am start -W -n ${P}/.MainActivity`); await dorme(4000); return pagina(); }
async function pagina() { sh(`forward tcp:9333 localabstract:webview_devtools_remote_${sh('shell pidof ' + P).trim()}`); return require('./pagina.cjs')(); }
const versione = async x => x.p.evaluate(() => fetch('versione.json').then(r => r.json()).then(j => j.v + ' ' + (document.querySelector('meta[name=prova]')?.content || 'interna')));
async function aspetta(cosa, n = 25) { let v; for (let i = 0; i < n; i++) { try { const x = await pagina(); v = await versione(x); x.chiudi(); if (v === cosa) return v; } catch (e) { v = e.message; } await dorme(1500); } throw Error('aspettavo ' + cosa + ', trovo ' + v); }
(async () => {
  const V = JSON.parse(fs.readFileSync(W + '/versione.json')).v, segna = n => c => fs.writeFileSync(c + '/index.html', fs.readFileSync(c + '/index.html', 'utf8').replace('</title>', `</title><meta name="prova" content="${n}">`));
  let x = await apri(); console.log('senza server:', await versione(x)); await x.p.evaluate(() => { localStorage.provaDati = 'miei'; }); await dorme(12000); /* Chrome scrive su disco con calma */ x.chiudi();
  pacchetto(V + 1, segna('nuova')); let s = server();
  x = await apri(); x.chiudi(); console.log('si aggiorna da sola:', await aspetta(`${V + 1} nuova`)); await dorme(1500);
  x = await pagina(); A.equal(await x.p.evaluate(() => localStorage.provaDati), 'miei'); A(await x.p.evaluate(() => !!document.querySelector('[data-a=solo]'))); x.chiudi(); console.log('i dati restano');
  s.close(); s.closeAllConnections(); x = await apri(); A.equal(await versione(x), `${V + 1} nuova`); x.chiudi(); console.log('senza rete parte con quella nuova');
  // durante una partita non deve ricaricare
  pacchetto(V + 2, segna('piu-nuova')); x = await apri(); await x.p.evaluate(() => document.querySelector('[data-a=solo]').click()); s = server(); await x.p.evaluate(() => { const o = Date.now; Date.now = () => o() + 7e5; document.dispatchEvent(new Event('visibilitychange')); }); await dorme(9000);
  A.equal(await versione(x), `${V + 1} nuova`); A(await x.p.evaluate(() => !!document.querySelector('.game'))); A(visite > 3); x.chiudi(); x = await apri(); A.equal(await versione(x), `${V + 2} piu-nuova`); x.chiudi(); console.log('in partita aspetta la prossima apertura');
  pacchetto(V + 3, c => { segna('guasta')(c); fs.writeFileSync(c + '/gioco.js', 'throw Error("guasta")'); });
  x = await apri(); x.chiudi(); await dorme(12000); console.log('pacchetto guasto, torna a:', await aspetta(`${V} interna`)); x = await apri(); await dorme(6000); x.chiudi(); await aspetta(`${V} interna`); console.log('e non lo riprova');
  s.close(); s.closeAllConnections(); console.log('aggiornamenti ok'); process.exit(0);
})().catch(e => { console.log('ERRORE aggiornamenti', e.message); console.log(sh('logcat -d -s Aggiornamento').slice(-1500)); process.exit(1); });
