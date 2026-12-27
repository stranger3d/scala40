// Copia il gioco web in www/ e lo adatta all'app: node prepara.cjs
const fs = require('fs'), path = require('path'), da = path.join(__dirname, '..'), a = path.join(__dirname, 'www');
fs.rmSync(a, { recursive: true, force: true }); fs.mkdirSync(a);
for (const f of ['gioco.js', 'motore.js', 'carte.js', 'mazzi.js', 'sederi.js', 'maghi.js', 'pernacchie.js', 'capo.js', 'presenti.js', 'mio.js', 'rete.js', 'mqtt.min.js', 'mqtt.LICENSE.md']) fs.copyFileSync(path.join(da, f), path.join(a, f));
fs.cpSync(path.join(da, 'font'), path.join(a, 'font'), { recursive: true }); fs.copyFileSync(path.join(__dirname, 'app.js'), path.join(a, 'app.js'));
// l'app e' sempre a schermo intero: valgono le regole che il sito usa quando e' installato
const css = fs.readFileSync(path.join(da, 'stile.css'), 'utf8').replaceAll(/@media\(display-mode:\w+\),\(display-mode:\w+\)\{/g, '@media all{').replaceAll(/ and \(display-mode:\w+\)/g, '');
let html = fs.readFileSync(path.join(da, 'index.html'), 'utf8').split('\n').filter(r => !/rel="(manifest|icon|apple-touch-icon)"|og:|name="robots"|claude:search/.test(r)).join('\n');
const prima = '<script src="mqtt.min.js"></script>';
if (css.includes('display-mode') || !css.includes('@media all{') || !html.includes(prima)) throw Error('Il gioco web e\' cambiato: aggiornare prepara.cjs');
html = html.replace(prima, '<script src="app.js"></script>\n' + prima);
fs.writeFileSync(path.join(a, 'stile.css'), css); fs.writeFileSync(path.join(a, 'index.html'), html);
// che versione e': l'app la confronta con quella del sito. "fonti" serve alla prova che il pacchetto sia rifatto a ogni modifica
const v = +html.match(/gioco\.js\?v=(\d+)/)[1], impronta = require('../test/impronta.cjs');
fs.writeFileSync(path.join(a, 'versione.json'), JSON.stringify({ v, ponte: 1, fonti: impronta(da) }));
console.log('www pronta, versione', v);

// "Crea mazzo": la pagina crea/ del sito, nella cartella che l'app omonima mette al posto del gioco
const m = path.join(__dirname, 'android/app/src/mazzo/assets/public'), daM = path.join(da, 'crea'); fs.rmSync(m, { recursive: true, force: true }); fs.mkdirSync(path.join(m, 'font'), { recursive: true });
for (const f of ['crea.css', 'crea.js', 'trova.js']) fs.copyFileSync(path.join(daM, f), path.join(m, f));
for (const f of ['sora-latin-800-normal.woff2', 'figtree-latin-500-normal.woff2', 'figtree-latin-700-normal.woff2']) fs.copyFileSync(path.join(da, 'font', f), path.join(m, 'font', f));
fs.copyFileSync(path.join(__dirname, 'app.js'), path.join(m, 'app.js')); const h2 = fs.readFileSync(path.join(daM, 'index.html'), 'utf8'), primaM = '<script src="trova.js'; if (!h2.includes(primaM)) throw Error('crea/ e\' cambiata: aggiornare prepara.cjs');
fs.writeFileSync(path.join(m, 'index.html'), h2.replace(/<link rel="icon"[^>]*>/, '').replace(primaM, '<script src="app.js"></script>\n' + primaM)); const vm = +h2.match(/crea\.js\?v=(\d+)/)[1];
fs.writeFileSync(path.join(m, 'versione.json'), JSON.stringify({ v: vm, ponte: 1, fonti: impronta(da, impronta.CREA) })); console.log('Crea mazzo pronta, versione', vm);
