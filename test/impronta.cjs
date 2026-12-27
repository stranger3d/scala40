const fs = require('fs'), path = require('path');
const GIOCO = ['index.html', 'stile.css', 'motore.js', 'carte.js', 'mazzi.js', 'sederi.js', 'maghi.js', 'pernacchie.js', 'capo.js', 'presenti.js', 'mio.js', 'rete.js', 'gioco.js', 'mqtt.min.js'];
module.exports = (da, L = GIOCO) => { const h = require('crypto').createHash('sha256'); for (const f of L) h.update(fs.readFileSync(path.join(da, f))); return h.digest('hex').slice(0, 16); };
module.exports.CREA = ['crea/index.html', 'crea/crea.css', 'crea/crea.js', 'crea/trova.js'];
