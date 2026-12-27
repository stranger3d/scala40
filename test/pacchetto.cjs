// I pacchetti con cui le app Android si aggiornano devono essere rifatti a ogni modifica (vedi README)
const A = require('assert'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), impronta = require('./impronta.cjs');
for (const [dir, pagina, L] of [['aggiorna', 'index.html'], ['crea/aggiorna', 'crea/index.html', impronta.CREA]]) {
  const j = JSON.parse(fs.readFileSync(path.join(R, dir, 'versione.json')));
  A.equal(j.fonti, impronta(R, L), dir + ' e\' indietro: rifare il pacchetto dell\'app');
  A.equal(j.v, +fs.readFileSync(path.join(R, pagina), 'utf8').match(/(?:gioco|crea)\.js\?v=(\d+)/)[1]);
  A.equal(j.sha256, require('crypto').createHash('sha256').update(fs.readFileSync(path.join(R, dir, j.file))).digest('hex')); console.log(dir, 'ok, versione', j.v);
}
