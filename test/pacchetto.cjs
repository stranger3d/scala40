// Il pacchetto per l'app Android dev'essere rifatto a ogni modifica del gioco (vedi README)
const A = require('assert'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), j = JSON.parse(fs.readFileSync(path.join(R, 'aggiorna/versione.json')));
A.equal(j.fonti, require('./impronta.cjs')(R), 'aggiorna/ e\' indietro: rifare il pacchetto dell\'app');
A.equal(j.v, +fs.readFileSync(path.join(R, 'index.html'), 'utf8').match(/gioco\.js\?v=(\d+)/)[1]);
A.equal(j.sha256, require('crypto').createHash('sha256').update(fs.readFileSync(path.join(R, 'aggiorna', j.file))).digest('hex')); console.log('pacchetto dell\'app ok, versione', j.v);
