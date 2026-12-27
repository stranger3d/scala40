/* Crea mazzo: fotografa le carte un seme per volta, sistema quelle venute male e manda il mazzo al gioco. */
{
  const $ = s => document.querySelector(s), app = $('#app'), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, dorme = ms => new Promise(r => setTimeout(r, ms));
  const APP = !!window.Capacitor?.nativePromise, nativo = (m, d = {}) => window.Capacitor.nativePromise('Ponte', m, d);
  const PIP = ['M50 95C38 72 8 55 8 29 8 13 19 5 30 5 40 5 47 11 50 21 53 11 60 5 70 5 81 5 92 13 92 29 92 55 62 72 50 95Z', 'M50 3C60 22 74 38 91 50 74 62 60 78 50 97 40 78 26 62 9 50 26 38 40 22 50 3Z', 'M50 4A22 22 0 0 1 66 41 22 22 0 1 1 55 66C56 78 60 88 66 96H34C40 88 44 78 45 66A22 22 0 1 1 34 41 22 22 0 0 1 50 4Z', 'M50 3C62 26 92 42 92 64 92 77 82 84 72 84 64 84 57 80 54 73 55 83 58 90 63 97H37C42 90 45 83 46 73 43 80 36 84 28 84 18 84 8 77 8 64 8 42 38 26 50 3Z', 'M50 4L62 37 97 38 69 59 79 93 50 73 21 93 31 59 3 38 38 37Z'];
  const SEMI = ['cuori', 'quadri', 'fiori', 'picche'], VAL = ['Asso', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Fante', 'Donna', 'Re'];
  const nome = k => k < 52 ? `${VAL[k % 13]} di ${SEMI[k / 13 | 0]}` : ['Jolly rosso', 'Jolly nero', 'Primo dorso', 'Secondo dorso'][k - 52];
  const inizio = s => s * 13, quante = s => s < 4 ? 13 : 4, posti = s => Array.from({ length: quante(s) }, (_, i) => inizio(s) + i);

  /* ---------- Il mazzo, salvato a ogni passo ---------- */
  const base = (nomeDb, tab, fn) => new Promise((ok, no) => {
    const r = indexedDB.open(nomeDb, 1); r.onupgradeneeded = () => r.result.createObjectStore(tab); r.onerror = () => no(r.error);
    r.onsuccess = () => { const t = r.result.transaction(tab, 'readwrite'), q = fn(t.objectStore(tab)); t.oncomplete = () => { r.result.close(); ok(q.result); }; t.onerror = t.onabort = () => { r.result.close(); no(t.error); }; };
  });
  const C = Array(56).fill(null); // { img: la carta finita, sorg: l'immagine che ci sta dentro, v: zoom e posizione, file: il file intero se la carta e' stata ritagliata da li', male: foto mossa }
  const url = []; const salva = k => base('creamazzo', 'carte', s => s.put(C[k], k)).catch(() => toast('Non c\'è più spazio sul telefono'));
  function metti(k, c) { if (url[k]) URL.revokeObjectURL(url[k]); C[k] = c; url[k] = c && URL.createObjectURL(c.img); salva(k); }
  const fatte = () => C.filter(Boolean).length, piene = s => posti(s).every(k => C[k]), prossimo = () => [0, 1, 2, 3, 4].find(s => !piene(s)) ?? -1;
  const posto = (k, tag = 'i', at = '') => `<${tag} class="p ${C[k] ? 'c' : ''} ${C[k]?.male ? 'male' : ''}" data-k="${k}" ${C[k] ? `style="background-image:url('${url[k]}')"` : ''} ${at}></${tag}>`;

  /* ---------- Pezzi ---------- */
  function toast(t, ms = 2600) { const e = $('#toast'); e.textContent = t; e.classList.add('s'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('s'), ms); }
  const show = h => { const s = $('#sheet'); s.innerHTML = `<div role="dialog" aria-modal="true">${h}</div>`; s.hidden = false; };
  const chiudi = () => { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; };
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
  const blob = (c, q = .92) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('immagine')), 'image/webp', q));
  const lettera = i => `<svg viewBox="0 0 100 100"><path d="${PIP[i]}"/></svg>`;
  let vista = 'scatta', seme = 0, sola = null, video = null, giro = 0, occupato = false; // sola: la carta che si sta rifacendo

  /* ---------- Dalla foto alla carta ---------- */
  // un filo piu' stretta dei bordi trovati, per non portarsi dietro il tavolo
  const stringi = (p, t = .006) => { const m = p.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]); return p.map(q => [q[0] + (m[0] - q[0]) * t * 2, q[1] + (m[1] - q[1]) * t * 2]); };
  async function carta(cv, dati, p, k) {
    const o = pulisci(raddrizza(dati, stringi(p)), k > 53), c = tela(400, 560), g = c.getContext('2d'); g.putImageData(o, 0, 0);
    g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.roundRect(0, 0, 400, 560, 28); g.fill();
    return { img: await blob(c), male: k < 54 && nitida(o) < .3 };
  }
  async function daFile(file) { // un file: la carta gia' ritagliata oppure la foto di una carta
    const u = URL.createObjectURL(file), i = new Image(); i.src = u; try { await i.decode(); } finally { URL.revokeObjectURL(u); }
    const z = Math.min(1, 2400 / Math.max(i.naturalWidth, i.naturalHeight)) || 1, c = tela((i.naturalWidth || 500) * z, (i.naturalHeight || 700) * z), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, c.width, c.height); return c;
  }
  async function unaDaTela(c, k) { // se nella foto si vede la carta su un tavolo la ritaglia, altrimenti tiene il file intero
    const b = tela(c.width, c.height), g = b.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, b.width, b.height); g.drawImage(c, 0, 0);
    const q = trova(b, null, k > 53).sort((a, b) => area(b.p) - area(a.p))[0], z = Math.min(1, 1200 / Math.max(c.width, c.height)), f = tela(c.width * z, c.height * z); f.getContext('2d').drawImage(c, 0, 0, f.width, f.height); const file = await blob(f);
    return q ? { ...await carta(b, g.getImageData(0, 0, b.width, b.height), q.p, k), file } : intera(file);
  }
  /* La cornice della carta e' fissa: dentro l'immagine si ingrandisce e si sposta, il resto prende il colore del suo bordo. */
  const FERMA = { z: 1, x: 0, y: 0 };
  async function interno(b) {
    const i = await createImageBitmap(b), c = tela(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); i.close();
    const W = 50, H = 70, m = tela(W, H), n = m.getContext('2d', { willReadFrequently: true }); n.drawImage(c, 0, 0, W, H); const d = n.getImageData(0, 0, W, H).data, px = (x, y) => [...d.subarray((y * W + x) * 4, (y * W + x) * 4 + 4)], orlo = [];
    for (let x = 6; x < W - 6; x++) orlo.push(px(x, 1), px(x, H - 2)); for (let y = 8; y < H - 8; y++) orlo.push(px(1, y), px(W - 2, y));
    const pieni = orlo.filter(q => q[3] > 200), col = pieni.length ? [0, 1, 2].map(j => pieni.map(q => q[j]).sort((a, b) => a - b)[pieni.length >> 1]) : [255, 255, 255];
    if (c.width / c.height > .6 && c.width / c.height < .8 && [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]].every(([x, y]) => { const q = px(x, y); return q[3] > 200 && Math.hypot(q[0] - col[0], q[1] - col[1], q[2] - col[2]) > 60; })) { g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.roundRect(0, 0, c.width, c.height, c.width * .1); g.fill(); } // angoli tondi su sfondo di un altro colore
    return { c, col: `rgb(${col})`, s: Math.min(400 / c.width, 560 / c.height), pieno: Math.max(400 / c.width, 560 / c.height) / Math.min(400 / c.width, 560 / c.height) };
  }
  function componi(g, n, v) { const w = n.c.width * n.s * v.z, h = n.c.height * n.s * v.z; g.fillStyle = n.col; g.fillRect(0, 0, 400, 560); g.imageSmoothingQuality = 'high'; g.drawImage(n.c, 200 + v.x - w / 2, 280 + v.y - h / 2, w, h); }
  async function finita(n, v) { const c = tela(400, 560), g = c.getContext('2d'); g.beginPath(); g.roundRect(0, 0, 400, 560, 28); g.clip(); componi(g, n, v); return blob(c); }
  const intera = async sorg => ({ img: await finita(await interno(sorg), FERMA), sorg, v: FERMA, male: false });
  const area = p => Math.abs(p.reduce((a, q, i) => a + q[0] * p[(i + 1) % 4][1] - p[(i + 1) % 4][0] * q[1], 0)) / 2;
  // dal nome del file: "cuori_5.png", "5H.jpg", "re di picche", "QS", "jolly2", "dorso"
  function indovina(n) {
    n = ' ' + n.toLowerCase().replace(/\.\w+$/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_\-.()]+/g, ' ') + ' '; const due = /2|ner|secondo|ross[oa]? 2|black/.test(n);
    if (/jol|joker|matta/.test(n)) return due ? 53 : 52; if (/dors|retro|back/.test(n)) return /2|ross|secondo|red/.test(n) ? 55 : 54;
    const corto = n.match(/ (a|k|q|j|10|[1-9]|1[1-3])\s?([hdcs]) /) || n.match(/ ([hdcs])\s?(a|k|q|j|10|[1-9]|1[1-3]) /)?.map((x, i, a) => [a[0], a[2], a[1]][i]);
    const s = corto ? 'hdcs'.indexOf(corto[2]) : [/cuor|heart/, /quadr|denar|diamond/, /fior|club/, /picch|spade/].findIndex(r => r.test(n)); if (s < 0) return -1;
    const t = corto ? corto[1] : null, v = { a: 1, j: 11, q: 12, k: 13 }[t] || +t || [[/ass[oi]| ace | a /, 1], [/fante|jack| j /, 11], [/donna|regina|queen| q /, 12], [/ re |king| k /, 13]].find(([r]) => r.test(n))?.[1] || +(n.match(/\d+/)?.[0] || 0); return v > 0 && v < 14 ? s * 13 + v - 1 : -1;
  }
  const scegli = (tanti, fn) => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = tanti; i.hidden = true; document.body.append(i); i.onchange = () => { const f = [...i.files]; i.remove(); if (f.length) fn(f); }; i.click(); };

  /* ---------- Scatto ---------- */
  function scatta(s = Math.max(0, prossimo()), una = null) {
    vista = 'scatta'; seme = s; sola = una; const g = ++giro, attesi = una === null ? quante(s) : 1;
    app.innerHTML = `<header><div><h1></h1><p></p></div><div class="n" aria-live="polite"></div></header>${una === null ? `<div class="semi">${PIP.map((_, i) => `<button data-seme="${i}" class="${piene(i) ? 'ok' : ''}" aria-current="${i === s}" aria-label="${[...SEMI, 'jolly e dorsi'][i]}">${lettera(i)}</button>`).join('')}</div>` : ''}<div class="cam"><video playsinline muted autoplay></video><canvas></canvas><div class="lampo"></div></div>${una === null ? `<div class="posti">${posti(s).map(k => posto(k)).join('')}</div>` : ''}<div class="sotto"><button class="tondo" data-a="tavola" aria-label="${una === null ? 'Tutto il mazzo' : 'Annulla'}">${una === null ? '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'}</button><button class="scatto" data-a="scatto" aria-label="Scatta" disabled><svg viewBox="0 0 72 72"><circle cx="36" cy="36" r="33"/><circle cx="36" cy="36" r="33" pathLength="1"/></svg></button><button class="tondo" data-a="foto" aria-label="Scegli una foto"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M4 18l5.5-5 3.5 3 3-2.5 5 4"/></svg></button></div>`;
    titolo(attesi); conta(0, attesi); accendi(g).then(ok => { if (ok && g === giro) guarda(g, attesi); });
  }
  function titolo() {
    $('header h1').textContent = sola !== null ? nome(sola) : seme < 4 ? 'Stendi ' + ['i cuori', 'i quadri', 'i fiori', 'le picche'][seme] : 'Jolly e dorsi';
    $('header p').textContent = sola !== null ? 'Inquadra solo questa carta' : seme < 4 ? 'Dall\'asso al re, staccate tra loro' : 'Jolly rosso, jolly nero, i due dorsi';
  }
  const conta = (n, t) => { const e = $('.n'); if (e) e.innerHTML = `<b>${n}</b> / ${t}`; };
  async function accendi(g) {
    const v = $('.cam video'); if (video?.active) { v.srcObject = video; await v.play().catch(() => { }); return true; }
    try { video = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } }); }
    catch (e) { if (g === giro) $('.cam').insertAdjacentHTML('beforeend', `<div class="vuoto"><p>${e.name === 'NotAllowedError' ? 'Serve il permesso di usare la fotocamera.' : 'Non trovo la fotocamera.'}<br>Puoi anche scegliere le foto già fatte.</p><button data-a="riprova">Riprova</button></div>`); return false; }
    if (g !== giro) return false; v.srcObject = video; await v.play().catch(() => { }); return true;
  }
  const spegni = () => { video?.getTracks().forEach(t => t.stop()); video = null; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { giro++; spegni(); } else if (vista === 'scatta') scatta(seme, sola); });
  // la parte di video che si vede davvero (riempie il riquadro, il resto e' tagliato)
  function visibile(v, box) { const W = v.videoWidth, H = v.videoHeight, k = Math.max(box.width / W, box.height / H), w = box.width / k, h = box.height / k; return [(W - w) / 2, (H - h) / 2, w, h, k]; }
  const scure = () => sola !== null ? sola > 53 : seme === 4;
  let trovate = [], ferme = 0, attesiOra = 0, riprovata = false;
  async function guarda(g, attesi) {
    attesiOra = attesi; ferme = 0; let prima = null; const v = $('.cam video'), c = $('.cam canvas'), x = c.getContext('2d'), anello = $('.scatto circle+circle');
    while (g === giro) {
      if (v.videoWidth && !occupato) {
        const box = v.getBoundingClientRect(), [X, Y, w, h, k] = visibile(v, box); let q = ordina(trova({ width: v.videoWidth, height: v.videoHeight, video: v }, [X, Y, w, h], scure())); if (sola !== null) q = q.sort((a, b) => area(b.p) - area(a.p)).slice(0, 1);
        trovate = q; $('.scatto').disabled = !q.length; conta(q.length, attesi); const giuste = q.length === attesi, r = devicePixelRatio; if (c.width !== Math.round(box.width * r)) { c.width = Math.round(box.width * r); c.height = Math.round(box.height * r); }
        x.clearRect(0, 0, c.width, c.height); x.lineWidth = 3 * r; x.lineJoin = 'round'; x.strokeStyle = giuste ? '#54d69b' : '#ffffffd9';
        for (const { p } of q) { x.beginPath(); stringi(p, -.02).forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo']((a - X) * k * r, (b - Y) * k * r)); x.closePath(); x.stroke(); }
        const cen = q.map(o => o.p.reduce((a, b) => [a[0] + b[0] / 4, a[1] + b[1] / 4], [0, 0])), fermo = giuste && prima?.length === cen.length && cen.every((a, i) => Math.hypot(a[0] - prima[i][0], a[1] - prima[i][1]) < w * .012); prima = cen;
        ferme = fermo ? ferme + 1 : 0; anello.style.strokeDashoffset = 1 - Math.min(1, ferme / 6); if (ferme >= 7) { ferme = 0; prendi(g); }
      }
      await dorme(150);
    }
  }
  async function prendi(g) {
    if (occupato) return; if (trovate.length !== attesiOra) return toast(trovate.length < attesiOra ? `Ne vedo ${trovate.length} su ${attesiOra}. Allontana le carte tra loro e inquadrale tutte.` : `Ne vedo ${trovate.length}: ne servono ${attesiOra}.`);
    occupato = true; navigator.vibrate?.(30); const v = $('.cam video'), box = v.getBoundingClientRect(), L = $('.lampo');
    try {
      let c = tela(v.videoWidth, v.videoHeight), q = trovate; c.getContext('2d', { willReadFrequently: true }).drawImage(v, 0, 0); if (!calmo) L.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 360 });
      const [X, Y, w, h, k] = visibile(v, box); q = ordina(trova(c, [X, Y, w, h], scure())); if (sola !== null) q = q.sort((a, b) => area(b.p) - area(a.p)).slice(0, 1); if (q.length !== attesiOra) q = trovate; const daDove = q.map(o => o.p.map(([a, b]) => [box.x + (a - X) * k, box.y + (b - Y) * k]));
      const f = await grande(); if (f) { let z = ordina(trova(f, null, scure())); if (sola !== null) z = z.sort((a, b) => area(b.p) - area(a.p)).slice(0, 1); if (z.length === attesiOra && area(z[0].p) > area(q[0].p)) { c = f; q = z; } } // la foto vera e' piu' definita del video
      await arrivano(c, q, daDove, g);
    } catch (e) { console.error(e); toast('Non è venuta. Riprova.'); } finally { occupato = false; }
  }
  async function grande() { // foto a piena risoluzione, se il telefono la concede in fretta
    try { const t = video.getVideoTracks()[0]; if (typeof ImageCapture !== 'function') return null; const b = await Promise.race([new ImageCapture(t).takePhoto(), dorme(3500)]); if (!b) return null; const i = await createImageBitmap(b), z = Math.min(1, 4096 / Math.max(i.width, i.height)), c = tela(i.width * z, i.height * z); c.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0, c.width, c.height); i.close(); return c; } catch (e) { return null; }
  }
  async function arrivano(c, q, daDove, g) { // ritaglia, poi le carte volano al loro posto
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height), K = sola !== null ? [sola] : posti(seme); const nuove = [];
    for (let i = 0; i < K.length; i++) { nuove.push(await carta(c, d, q[i].p, K[i])); if (i % 4 === 3) await dorme(0); }
    if (g !== giro) return;
    if (sola === null && !riprovata && nuove.filter(c => c.male).length > K.length / 2) { riprovata = true; toast('È venuta mossa: tieni fermo il telefono.'); return dorme(1200); } // una volta sola: se la fotocamera e' poco nitida si va avanti lo stesso
    riprovata = false; K.forEach((k, i) => metti(k, nuove[i]));
    if (sola !== null) { const k = sola; tavola(); return apriCarta(k); }
    if (daDove && !calmo) await Promise.all(K.map((k, i) => {
      const P = daDove[i], a = Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0]), w = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), h = Math.hypot(P[3][0] - P[0][0], P[3][1] - P[0][1]), t = $(`.posti [data-k="${k}"]`).getBoundingClientRect(), e = document.createElement('div'); e.className = 'vola'; e.style.cssText = `width:${t.width}px;height:${t.height}px;background-image:url('${url[k]}')`; document.body.append(e);
      return e.animate([{ transform: `translate(${P[0][0]}px,${P[0][1]}px) rotate(${a}rad) scale(${w / t.width},${h / t.height})` }, { transform: `translate(${t.x}px,${t.y}px)` }], { duration: 420, delay: i * 45, easing: 'cubic-bezier(.3,1.2,.45,1)', fill: 'both' }).finished.then(() => { const s = $(`.posti [data-k="${k}"]`); if (s) s.outerHTML = posto(k); e.remove(); });
    })); else $('.posti').innerHTML = K.map(k => posto(k)).join('');
    if (g !== giro) return; $(`[data-seme="${seme}"]`).classList.add('ok'); const n = K.filter(k => C[k].male).length; if (n) toast(n === 1 ? 'Una carta è mossa: la rifai dopo, dalla tavola.' : `${n} carte sono mosse: le rifai dopo, dalla tavola.`);
    await dorme(n ? 1500 : 900); if (g !== giro) return; const p = [1, 2, 3, 4].map(i => (seme + i) % 5).find(s => !piene(s)); p === undefined || fatte() === 56 ? tavola() : scatta(p);
  }
  async function daFoto([f]) { // la foto di un seme gia' fatta
    const g = giro; if (sola !== null) { const k = sola; try { metti(k, await unaDaTela(await daFile(f), k)); tavola(); await zoom(k); } catch (e) { toast('Questa immagine non si apre.'); } return; }
    occupato = true; try { toast('Cerco le carte…'); const c = await daFile4k(f), q = ordina(trova(c, null, scure())), n = quante(seme); if (q.length !== n) return toast(`Nella foto vedo ${q.length} carte su ${n}. Devono essere staccate tra loro.`, 3600); await arrivano(c, q, null, g); } catch (e) { toast('Questa immagine non si apre.'); } finally { occupato = false; }
  }
  async function daFile4k(f) { const i = await createImageBitmap(f), z = Math.min(1, 4096 / Math.max(i.width, i.height)), c = tela(i.width * z, i.height * z); c.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0, c.width, c.height); i.close(); return c; }

  /* ---------- Tavola completa ---------- */
  function tavola() {
    vista = 'tavola'; giro++; sola = null; spegni(); const n = fatte(), male = C.filter(c => c?.male).length;
    app.innerHTML = `<header><div><h1>Il tuo mazzo</h1><p>${male ? male === 1 ? 'Una carta è venuta mossa' : male + ' carte sono venute mosse' : n ? 'Tocca una carta per rifarla' : 'Parti da una foto o dai tuoi file'}</p></div><div class="n"><b>${n}</b> / 56</div></header><div class="tavola">${[0, 1, 2, 3, 4].map(s => `<div class="fila ${s === 4 ? 'quattro' : ''}">${posti(s).map(k => posto(k, 'button', `aria-label="${nome(k)}${C[k] ? '' : ', manca'}"`)).join('')}</div>`).join('')}</div>${n === 56 ? '<div class="uno"><button class="oro" data-a="manda">Manda al gioco</button></div><div class="due"><button class="nudo" data-a="file">Scegli i file</button><button class="nudo" data-a="nuovo">Ricomincia</button></div>' : `<div class="due"><button class="${n ? '' : 'oro'}" data-a="scatta">Scatta</button><button data-a="file">Scegli i file</button></div>${n ? '<div class="uno"><button class="oro" data-a="manda">Manda al gioco</button></div>' : ''}`}`;
  }
  async function tantiFile(L) {
    L.sort((a, b) => a.name.localeCompare(b.name, 'it', { numeric: true })); const presi = new Set(), resto = []; let ok = 0, no = 0;
    const metti1 = async (f, k) => { try { metti(k, await unaDaTela(await daFile(f), k)); ok++; } catch (e) { no++; } if (vista === 'tavola' && ok % 6 === 0) { tavola(); await dorme(0); } };
    toast('Metto le carte al loro posto…', 6e4); for (const f of L) { const k = indovina(f.name); if (k >= 0 && !presi.has(k)) { presi.add(k); await metti1(f, k); } else resto.push(f); }
    for (const f of resto) { const k = C.findIndex((c, i) => !c && !presi.has(i)); if (k < 0) { no++; continue; } presi.add(k); await metti1(f, k); } // nomi che non dicono la carta: riempiono i posti vuoti in ordine
    tavola(); toast(`${ok === 1 ? 'Una carta' : ok + ' carte'} al loro posto${resto.length && ok ? '. Controlla l\'ordine' : ''}${no ? `, ${no} non lette` : ''}.`, 3400);
  }
  function apriCarta(k) {
    const c = C[k]; $('#sheet').dataset.k = k;
    show(`<div class="testa"><h2>${nome(k)}</h2><div><button data-a="prima" aria-label="Carta precedente">‹</button><button data-a="dopo" aria-label="Carta successiva">›</button><button data-a="chiudi" aria-label="Chiudi">×</button></div></div>${c?.male ? '<p>È venuta mossa.</p>' : ''}<div class="una">${posto(k).replace(' male', '')}<div><button class="blu" data-a="uno">Scegli un file</button><button data-a="rifai">${c ? 'Rifai la foto' : 'Scatta la foto'}</button>${c ? `<button data-a="zoom">Zoom e posizione</button>${c.male ? '<button data-a="tieni">Tienila così</button>' : ''}` : ''}</div></div>${posti(Math.min(4, k / 13 | 0)).filter(i => C[i]?.male).length > 2 ? '<button data-a="seme">Rifai tutto il seme</button>' : ''}`);
  }
  async function zoom(k) {
    let c = C[k], n = await interno(c.sorg || c.img), v = { ...(c.v || FERMA) }, moto = 0; 
    show(`<h2>${nome(k)}</h2><p>Ingrandisci e sposta con le dita.</p><div class="vassoio"><canvas width="400" height="560" aria-label="${nome(k)}"></canvas></div><input type="range" min="-1" max="2" step=".01" aria-label="Zoom"><div class="due"><button data-a="zintera">Intera</button><button data-a="zpiena">Riempi</button></div>${c.file ? '<button data-a="zfile">Usa tutta l\'immagine</button>' : ''}<div class="due"><button data-a="zannulla">Annulla</button><button class="blu" data-a="zfatto">Va bene</button></div>`);
    const q = $('.vassoio'), t = q.firstChild, g = t.getContext('2d'), barra = $('#sheet input'), dita = new Map();
    const pezzi = () => { const r = $('[data-a=zintera]')?.parentNode; if (r) r.hidden = n.pieno < 1.02; }; pezzi();
    const dis = () => { v.z = Math.min(4, Math.max(.5, v.z)); const X = (400 + n.c.width * n.s * v.z) * .4, Y = (560 + n.c.height * n.s * v.z) * .4; v.x = Math.min(X, Math.max(-X, v.x)); v.y = Math.min(Y, Math.max(-Y, v.y)); barra.value = Math.log2(v.z); componi(g, n, v); }; dis();
    const verso = (f, ms = 300) => { const da = { ...v }, id = ++moto, t0 = performance.now(); if (calmo) { v = { ...f }; return dis(); } const passo = o => { if (id !== moto) return; const u = Math.min(1, Math.max(0, (o - t0) / ms)), e = u === 1 ? 1 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; for (const a of ['z', 'x', 'y']) v[a] = da[a] + (f[a] - da[a]) * e; dis(); if (u < 1) requestAnimationFrame(passo); }; requestAnimationFrame(passo); }; // molla morbida
    const xy = e => { const b = t.getBoundingClientRect(), r = 400 / b.width; return [(e.clientX - b.x) * r - 200, (e.clientY - b.y) * r - 280]; }, ingrandisci = (z, [x, y]) => { z = Math.min(4, Math.max(.5, z)); const r = z / v.z; v.x = x - (x - v.x) * r; v.y = y - (y - v.y) * r; v.z = z; }; // il punto sotto le dita resta sotto le dita
    q.onpointerdown = e => { moto++; q.setPointerCapture(e.pointerId); dita.set(e.pointerId, xy(e)); };
    q.onpointermove = e => { if (!dita.has(e.pointerId)) return; const P = [...dita.values()], m = L => L.reduce((a, b) => [a[0] + b[0] / L.length, a[1] + b[1] / L.length], [0, 0]), a = m(P); dita.set(e.pointerId, xy(e)); const Q = [...dita.values()], b = m(Q); v.x += b[0] - a[0]; v.y += b[1] - a[1]; if (Q.length > 1) { const l = L => Math.hypot(L[0][0] - L[1][0], L[0][1] - L[1][1]); ingrandisci(v.z * l(Q) / Math.max(1, l(P)), b); } dis(); };
    q.onpointerup = q.onpointercancel = e => { dita.delete(e.pointerId); if (!dita.size && (v.x || v.y) && Math.abs(v.x) < 9 && Math.abs(v.y) < 9) verso({ z: v.z, x: 0, y: 0 }, 180); }; // quasi al centro: si centra da sola
    q.onwheel = e => { e.preventDefault(); moto++; ingrandisci(v.z * 2 ** (-e.deltaY / 500), xy(e)); dis(); }; barra.oninput = () => { moto++; ingrandisci(2 ** +barra.value, [0, 0]); dis(); };
    zoom.vai = z => verso({ z: z ? n.pieno : 1, x: 0, y: 0 }); zoom.file = async () => { c = await intera(c.file); n = await interno(c.sorg); v = { ...FERMA }; $('[data-a=zfile]').remove(); pezzi(); dis(); };
    zoom.fatto = async () => { moto++; const N = { ...c, sorg: c.sorg || c.img, v, male: false }; N.img = await finita(n, v); metti(k, N); tavola(); apriCarta(k); };
  }

  /* ---------- Al gioco ---------- */
  async function foglio() { // lo stesso foglio che il gioco sa leggere: 13 per riga, 20 di margine e di distanza
    const z = 1.6, c = tela(3530 * z, 1870 * z), g = c.getContext('2d'); for (let k = 0; k < 56; k++) if (C[k]) { const b = await createImageBitmap(C[k].img); g.drawImage(b, (20 + k % 13 * 270) * z, (20 + (k / 13 | 0) * 370) * z, 250 * z, 350 * z); b.close(); } return blob(c, .93);
  }
  async function manda() {
    toast('Preparo il mazzo…', 3e4); await dorme(50);
    try {
      if (APP) { const b = await foglio(), t = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(b); }); const r = await nativo('manda', { dati: t }); toast(r?.stato === 'manca' ? 'Prima installa Dal Colorato su questo telefono.' : 'Conferma nel gioco'); return; }
      const m = C.map(c => c && c.img); m[55] ||= m[54]; m[54] ||= m[55]; await base('dalcolorato', 'mazzo', s => s.put(m, 'mio')); const p = JSON.parse(localStorage['dc40-pref'] || '{"n":2,"limit":101}'); p.mazzo = 6; localStorage['dc40-pref'] = JSON.stringify(p); location.href = '../'; // nel browser il gioco e' lo stesso sito: basta salvarlo
    } catch (e) { console.error(e); toast('Non sono riuscito a mandarlo. Riprova.'); }
  }

  /* ---------- Tocchi ---------- */
  const A = {
    tavola, scatta: () => scatta(), riprova: () => scatta(seme, sola), scatto: () => prendi(giro), foto: () => scegli(false, daFoto), file: () => scegli(true, tantiFile), manda, chiudi,
    rifai: k => { chiudi(); scatta(Math.min(4, k / 13 | 0), k); }, uno: k => scegli(false, async ([f]) => { try { metti(k, await unaDaTela(await daFile(f), k)); tavola(); await zoom(k); } catch (e) { toast('Questa immagine non si apre.'); } }),
    seme: k => { chiudi(); scatta(Math.min(4, k / 13 | 0)); }, zoom, zintera: () => zoom.vai(0), zpiena: () => zoom.vai(1), zfile: () => zoom.file(), zfatto: () => zoom.fatto(), zannulla: apriCarta, tieni: k => { metti(k, { ...C[k], male: false }); chiudi(); tavola(); }, prima: k => apriCarta((k + 55) % 56), dopo: k => apriCarta((k + 1) % 56),
    nuovo: () => show('<h2>Ricominciare da capo?</h2><p>Le carte fotografate si cancellano da qui. Il mazzo già mandato al gioco resta.</p><button class="blu" data-a="nuovosi">Ricomincia</button><button data-a="chiudi">Annulla</button>'),
    nuovosi: async () => { url.forEach(u => u && URL.revokeObjectURL(u)); url.length = 0; C.fill(null); await base('creamazzo', 'carte', s => s.clear()); chiudi(); scatta(0); },
  };
  document.addEventListener('click', e => { if (e.target.id === 'sheet') return chiudi(); const t = e.target.closest('[data-a],[data-seme],button[data-k]'); if (!t || t.disabled) return; const d = t.dataset; if (d.seme) { if (!occupato) scatta(+d.seme); } else if (d.a) { if (d.a === 'tavola' && occupato) return; A[d.a](+$('#sheet').dataset.k); } else apriCarta(+d.k); });
  window.indietro = () => { if (!$('#sheet').hidden) { $('[data-a=zannulla]') ? apriCarta(+$('#sheet').dataset.k) : chiudi(); return true; } if (vista === 'scatta' && fatte()) { tavola(); return true; } return false; };

  /* ---------- Avvio ---------- */
  base('creamazzo', 'carte', s => { const r = { result: [] }, q = s.openCursor(); q.onsuccess = () => { const c = q.result; if (c) { r.result.push([c.key, c.value]); c.continue(); } }; return r; }).then(L => L.forEach(([k, c]) => { if (c) { C[k] = c; url[k] = URL.createObjectURL(c.img); } })).catch(() => { }).then(() => fatte() ? tavola() : scatta(0));
}
