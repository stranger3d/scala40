// Mette www/ in uno zip con la sua scheda, da pubblicare sul sito: node pacchetto.cjs <main>, prepara sia aggiorna/ sia crea/aggiorna/
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), MAIN = path.resolve(process.argv[2]);
for (const [W, OUT] of [[path.join(__dirname, 'www'), path.join(MAIN, 'aggiorna')], [path.join(__dirname, 'android/app/src/mazzo/assets/public'), path.join(MAIN, 'crea/aggiorna')]]) {
const j = JSON.parse(fs.readFileSync(path.join(W, 'versione.json'))); fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/^gioco-.*\.zip$/.test(f)) fs.rmSync(path.join(OUT, f));
const t = path.join(OUT, 'gioco.tmp.zip'); fs.rmSync(t, { force: true }); execFileSync('zip', ['-qrX9', t, '.'], { cwd: W });
const h = require('crypto').createHash('sha256').update(fs.readFileSync(t)).digest('hex'), file = `gioco-${j.v}-${h.slice(0, 8)}.zip`; fs.renameSync(t, path.join(OUT, file));
fs.writeFileSync(path.join(OUT, 'versione.json'), JSON.stringify({ ...j, file, sha256: h })); console.log(file, fs.statSync(path.join(OUT, file)).size);
}
