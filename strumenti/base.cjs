// Primo passo dei file base per disegnare un mazzo: carte e dorsi in SVG semplice (senza simboli ne' motivi). node strumenti/base.cjs cartella
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.setContent('<svg id="d" width="0" height="0"></svg>');
  for (const f of ['motore.js', 'carte.js', 'mazzi.js']) await p.addScriptTag({ content: fs.readFileSync(path.join(R, f), 'utf8') });
  const pezzi = await p.evaluate(() => {
    const d = document.querySelector('#d'), NS = 'http://www.w3.org/2000/svg'; d.innerHTML = Carte.defs(0);
    const piatto = (svg, dove) => { // al posto dei riferimenti mette i disegni
      for (let u; (u = svg.querySelector('use'));) { const o = dove.querySelector(u.getAttribute('href')), g = document.createElementNS(NS, 'g'); g.setAttribute('transform', `${u.getAttribute('transform') || ''}`); g.append(o.cloneNode(true)); g.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); u.replaceWith(g); }
      return svg.innerHTML;
    };
    const carte = Array.from({ length: 54 }, (_, k) => piatto(d.querySelector('#k' + k), d));
    const dorsi = [0, 1].map(i => {
      const t = document.createElement('div'); const u = Carte.backs[0][i]; t.innerHTML = decodeURIComponent(u.slice(u.indexOf(',') + 1, -2)); const s = t.querySelector('svg');
      const tinta = s.querySelector('pattern path').getAttribute('stroke'); let r = '';
      for (let x = -250; x < 500; x += 7) r += `M${x} 0L${x + 245} 350M${x + 245} 0L${x} 350`; // lo stesso reticolo, con linee vere
      const fondo = [...s.querySelectorAll('rect')].find(e => /url\(#p\)/.test(e.getAttribute('fill'))); fondo.outerHTML = `<g><rect width="250" height="350" fill="#fff"/><path d="${r}" stroke="${tinta}" stroke-width="1.7" fill="none"/></g>`; s.querySelector('defs').remove();
      return piatto(s, s).replaceAll(' id="q"', '');
    });
    return { carte, dorsi };
  });
  fs.writeFileSync(path.join(OUT, 'pezzi.json'), JSON.stringify(pezzi)); console.log(pezzi.carte.length, pezzi.dorsi.map(x => x.length)); await b.close();
})();
