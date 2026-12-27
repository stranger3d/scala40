/* Mazzo disegnato da chi gioca: legge un foglio fatto sul file base, lo ritaglia e lo tiene su questo telefono. */
const Mio = (() => {
  // foglio base: 13 carte per riga da 250x350, con 20 di margine e di distanza; cuori, quadri, fiori, picche, poi due jolly e due dorsi
  const W = 3530, H = 1870, posto = i => [20 + i % 13 * 270, 20 + Math.floor(i / 13) * 370];
  const base = fn => new Promise((ok, no) => {
    const r = indexedDB.open('dalcolorato', 1); r.onupgradeneeded = () => r.result.createObjectStore('mazzo'); r.onerror = () => no(r.error);
    r.onsuccess = () => { const t = r.result.transaction('mazzo', 'readwrite'), q = fn(t.objectStore('mazzo')); t.oncomplete = () => { r.result.close(); ok(q.result); }; t.onerror = t.onabort = () => { r.result.close(); no(t.error); }; };
  });
  let indirizzi = [];
  function monta(m) { // m: 56 immagini, vuoto dove resta la carta di base
    indirizzi.forEach(u => u && URL.revokeObjectURL(u)); indirizzi = m ? m.map(b => b && URL.createObjectURL(b)) : []; Mio.pezzi = m || null; Mio.url = indirizzi;
  }
  async function apri(file) {
    let b = file;
    if (/svg/.test(file.type) || /\.svg$/i.test(file.name)) { // le misure scritte nel file possono essere in altre unita': conta il foglio
      const x = new DOMParser().parseFromString(await file.text(), 'image/svg+xml'), s = x.documentElement; if (s.localName !== 'svg') throw 'apri';
      const v = (s.getAttribute('viewBox') || `0 0 ${parseFloat(s.getAttribute('width'))} ${parseFloat(s.getAttribute('height'))}`).split(/[\s,]+/).map(Number), k = 5295 / Math.max(v[2], v[3]); if (!(k > 0)) throw 'apri';
      s.setAttribute('viewBox', v.join(' ')); s.setAttribute('width', v[2] * k); s.setAttribute('height', v[3] * k); b = new Blob([new XMLSerializer().serializeToString(x)], { type: 'image/svg+xml' });
    }
    const u = URL.createObjectURL(b), i = new Image(); i.src = u; try { await i.decode(); } catch (e) { URL.revokeObjectURL(u); throw 'apri'; }
    const c = document.createElement('canvas'), k = Math.min(1, 5295 / Math.max(i.naturalWidth, i.naturalHeight)); c.width = i.naturalWidth * k; c.height = i.naturalHeight * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); return c;
  }
  function vuota(c, x, y, w, h) { // trasparente o di una tinta sola: li' non c'e' una carta
    const p = document.createElement('canvas'); p.width = 25; p.height = 35; const g = p.getContext('2d', { willReadFrequently: true }); g.drawImage(c, x + w * .08, y + h * .06, w * .84, h * .88, 0, 0, 25, 35);
    const d = g.getImageData(0, 0, 25, 35).data, min = [255, 255, 255, 255], max = [0, 0, 0, 0]; for (let i = 0; i < d.length; i++) { const k = i % 4; if (d[i] < min[k]) min[k] = d[i]; if (d[i] > max[k]) max[k] = d[i]; }
    return max[3] < 10 || max.every((v, k) => v - min[k] < 8);
  }
  const ritaglia = (c, x, y, w, h) => new Promise((ok, no) => { const p = document.createElement('canvas'); p.width = 400; p.height = 560; const g = p.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, x, y, w, h, 0, 0, 400, 560); p.toBlob(b => b ? ok(b) : no('apri'), 'image/webp', .92); });
  async function leggi(file) {
    const c = await apri(file), r = c.width / c.height, pari = (a, t) => Math.abs(r / a - 1) < t;
    if (pari(5 / 7, .03)) { const b = await ritaglia(c, 0, 0, c.width, c.height), m = (Mio.pezzi || Array(56).fill(null)).slice(); m[54] = m[55] = b; return m; } // una carta sola: e' il dorso
    const stretto = !pari(W / H, .004) && pari((W - 40) / (H - 40), .004); if (!stretto && !pari(W / H, .004)) throw 'misure'; // esportato senza i margini del foglio
    const o = stretto ? 20 : 0, k = c.width / (W - 2 * o), m = [];
    for (let i = 0; i < 56; i++) { const [x, y] = posto(i).map(v => (v - o) * k); m.push(vuota(c, x, y, 250 * k, 350 * k) ? null : await ritaglia(c, x, y, 250 * k, 350 * k)); }
    if (!m.some(Boolean)) throw 'vuoto'; if (!m[55]) m[55] = m[54]; if (!m[54]) m[54] = m[55]; return m;
  }
  return {
    pezzi: null, url: [], monta, leggi,
    carica: async () => { try { monta(await base(s => s.get('mio'))); } catch (e) { } return !!Mio.pezzi; },
    salva: async m => { await base(s => s.put(m, 'mio')); monta(m); },
    togli: async () => { await base(s => s.delete('mio')); monta(null); },
  };
})();
