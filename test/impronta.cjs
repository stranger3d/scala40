const fs = require('fs'), path = require('path');
module.exports = da => { const h = require('crypto').createHash('sha256'); for (const f of ['index.html', 'stile.css', 'motore.js', 'carte.js', 'mazzi.js', 'mio.js', 'rete.js', 'gioco.js', 'mqtt.min.js']) h.update(fs.readFileSync(path.join(da, f))); return h.digest('hex').slice(0, 16); };
