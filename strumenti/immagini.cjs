// Terzo passo: PNG a griglia e pezzi per il PSD. node strumenti/immagini.cjs cartella
const { chromium } = require('playwright'), path = require('path'), OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(); await Promise.all([['mazzo-base-illustrator.svg', 'mazzo-base.png'], ['guide.svg', 'guide.png']].map(async ([da, a]) => {
    const p = await b.newPage({ viewport: { width: 3530, height: 1870 }, deviceScaleFactor: 2 }); await p.setContent(`<style>*{margin:0}body{background:transparent}img{display:block}</style><img src="data:image/svg+xml;base64,${require('fs').readFileSync(path.join(OUT, da)).toString('base64')}">`);
    await p.locator('img').evaluate(i => i.decode()); await p.screenshot({ path: path.join(OUT, a), omitBackground: true });
  })); await b.close();
})();
