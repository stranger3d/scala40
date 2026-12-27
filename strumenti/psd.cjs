// Quarto passo: PSD per Photoshop con un livello per carta. node strumenti/psd.cjs cartella (servono ag-psd e pngjs)
const { writePsdBuffer, readPsd, initializeCanvas } = require('ag-psd'), { PNG } = require('pngjs'), fs = require('fs'), path = require('path'), A = require('assert'), OUT = process.argv[2], f = n => path.join(OUT, n);
initializeCanvas(() => { throw Error('non serve'); }, (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }));
const leggi = n => { const p = PNG.sync.read(fs.readFileSync(f(n))); return { width: p.width, height: p.height, data: new Uint8ClampedArray(p.data.buffer, p.data.byteOffset, p.data.length) }; };
const g = leggi('mazzo-base.png'), guide = leggi('guide.png'), nomi = JSON.parse(fs.readFileSync(f('nomi.json'))), gruppi = {};
const pezzo = (x, y, w, h) => { const d = new Uint8ClampedArray(w * h * 4); for (let r = 0; r < h; r++) d.set(g.data.subarray(((y + r) * g.width + x) * 4, ((y + r) * g.width + x + w) * 4), r * w * 4); return { width: w, height: h, data: d }; };
nomi.forEach((n, i) => { const x = 40 + i % 13 * 540, y = 40 + Math.floor(i / 13) * 740, s = n.split(' ')[0]; (gruppi[s === 'Dorso' ? 'Dorsi' : s] ||= []).push({ name: n, left: x, top: y, imageData: pezzo(x, y, 500, 700) }); });
const b = writePsdBuffer({ width: g.width, height: g.height, imageData: g, children: [...Object.entries(gruppi).map(([name, children]) => ({ name, children, opened: false })), { name: 'Guide da nascondere', hidden: true, imageData: guide }] });
fs.writeFileSync(f('mazzo-base-photoshop.psd'), b);
const r = readPsd(b, { useImageData: true, skipThumbnail: true }); let n = 0; // riletto, ogni livello dev'essere identico alla carta
for (const G of r.children) for (const l of G.children || []) { A.deepEqual(Buffer.compare(Buffer.from(l.imageData.data), Buffer.from(pezzo(l.left, l.top, 500, 700).data)), 0, l.name); n++; }
console.log('PSD', r.width, r.height, n, 'carte uguali,', Math.round(b.length / 1048576), 'MB');
